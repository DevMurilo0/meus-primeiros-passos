-- MPP: validate attendance justification constraints before leaving the authorized RPC.
-- No grants, trigger disablement, direct client writes or changes to historical data.
create or replace function private.save_attendance_draft(c uuid,d date,records jsonb,expected bigint,request uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare y uuid; t uuid; sess public.attendance_sessions; item jsonb; e uuid; st text; why text; had_reason boolean;
begin
 perform private.lock_actor();
 if c is null or d is null or request is null or expected is null or expected<0 or records is null
 or jsonb_typeof(records)<>'array' then raise exception 'invalid attendance request' using errcode='22023'; end if;
 if not private.can_record_attendance(c,d) then raise exception 'access denied' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||request::text,302));
 if exists(select 1 from private.audit_events where actor_id=auth.uid() and request_id=request) then raise exception 'request already committed; refetch' using errcode='40001'; end if;
 -- Class lock protects one complete roster snapshot from concurrent changes.
 select academic_year_id into y from public.classes where id=c for update;
 perform 1 from public.academic_years where id=y and status='open' for share;
 if not found then raise exception 'year not open' using errcode='42501'; end if;
 select id into t from public.terms where academic_year_id=y and d between starts_on and ends_on and status='open' for share;
 if not found then raise exception 'term not open' using errcode='42501'; end if;
 if not exists(select 1 from public.calendar_events where academic_year_id=y and (class_id is null or class_id=c)
   and d between starts_on and ends_on and type='school_day' and publication_state='published')
 or exists(select 1 from public.calendar_events where academic_year_id=y and (class_id is null or class_id=c)
   and d between starts_on and ends_on and type='holiday' and publication_state='published')
 then raise exception 'date not an authorized school day' using errcode='23514'; end if;
 perform 1 from public.enrollments where class_id=c and d>=starts_on and d<ends_on order by id for share;
 if jsonb_array_length(records)<>(select count(*) from public.enrollments where class_id=c and d>=starts_on and d<ends_on)
 or exists(select 1 from jsonb_array_elements(records) x group by (x->>'enrollment_id')::uuid having count(*)>1)
 then raise exception 'incomplete or duplicate roster' using errcode='23514'; end if;
 select * into sess from public.attendance_sessions where class_id=c and session_date=d for update;
 if found then
  if sess.status<>'draft' or sess.version<>expected then raise exception 'attendance conflict or finalized; refetch' using errcode='40001';end if;
  update public.attendance_sessions set version=version+1 where id=sess.id returning * into sess;
 else
  if expected<>0 then raise exception 'attendance conflict; refetch' using errcode='40001';end if;
  insert into public.attendance_sessions(class_id,academic_year_id,term_id,session_date) values(c,y,t,d) returning * into sess;
 end if;
 for item in select value from jsonb_array_elements(records) order by value->>'enrollment_id' loop
  if jsonb_typeof(item)<>'object' or not(item ?& array['enrollment_id','status','reason'])
  or (select count(*) from jsonb_object_keys(item))<>3 or jsonb_typeof(item->'status')<>'string'
  or jsonb_typeof(item->'reason') not in ('string','null') then raise exception 'invalid attendance item' using errcode='22023';end if;
  e:=(item->>'enrollment_id')::uuid; st:=item->>'status'; why:=item->>'reason';
  if not exists(select 1 from public.enrollments n where n.id=e and n.class_id=c and n.academic_year_id=y and d>=n.starts_on and d<n.ends_on)
  then raise exception 'invalid or unauthorized roster' using errcode='42501'; end if;
  if st not in ('present','absent','justified') or (st='justified')<>(why is not null) or (why is not null and length(btrim(why)) not between 1 and 2000)
  then raise exception 'invalid attendance status or reason' using errcode='22023';end if;
  select exists(select 1 from private.attendance_justifications j where j.session_id=sess.id and j.enrollment_id=e) into had_reason;
  if had_reason and (st<>'justified' or exists(select 1 from private.attendance_justifications j
  where j.session_id=sess.id and j.enrollment_id=e and j.reason is distinct from why))
  then raise exception 'private justification correction requires reviewed procedure' using errcode='42501'; end if;
  insert into public.attendance_records(session_id,enrollment_id,class_id,academic_year_id,status)
  values(sess.id,e,c,y,st) on conflict(session_id,enrollment_id) do update set status=excluded.status,version=attendance_records.version+1;
  if st='justified' and not had_reason then
   insert into private.attendance_justifications(session_id,enrollment_id,reason,recorded_by) values(sess.id,e,why,auth.uid());
  end if;
 end loop;
 insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,class_id,request_id,entity_version)
 values(auth.uid(),'save_attendance_draft','attendance_session',sess.id,y,c,request,sess.version);
 -- Force the two deferred integrity checks while the authorized private RPC
 -- still has its existing owner context. In a REST transaction, COMMIT runs
 -- as authenticated, which deliberately has no USAGE on schema private.
 -- Keep the constraints deferred for the remainder of the transaction.
 set constraints private.justification_status, public.record_justification immediate;
 set constraints private.justification_status, public.record_justification deferred;
 return jsonb_build_object('id',sess.id,'version',sess.version,'status',sess.status);
end $$;
