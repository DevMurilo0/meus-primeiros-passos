-- RPC facade: security invoker, parsed SQL body referencing a non-exposed
-- private function. The definer implementation only executes fixed, checked SQL.
-- No direct INSERT/UPDATE/DELETE on school tables for browser roles.
create function private.my_access() returns table(role text)
language sql stable security definer set search_path='' as $$
 select r.role from private.account_roles r where r.user_id=auth.uid() and private.allowed_role(r.role)
 order by r.role
$$;
create function public.my_access() returns table(role text)
language sql stable security invoker set search_path='' begin atomic
 select * from private.my_access();
end;

-- Explicit private projections; no schema/table access to browser roles.
create function private.student_details(e uuid) returns table(student_id uuid, full_name text, birth_date date, registration_number text)
language sql stable security definer set search_path='' as $$
 select s.id,s.full_name,s.birth_date,s.registration_number
 from public.enrollments n join public.students s on s.id=n.student_id
 where n.id=e and (private.is_active_role('direction') or private.teacher_enrollment(e))
$$;
create function public.student_details(e uuid) returns table(student_id uuid, full_name text,birth_date date,registration_number text)
language sql stable security invoker set search_path='' begin atomic
 select * from private.student_details(e);
end;
create function private.read_student_notes(e uuid) returns table(id uuid,term_id uuid,category text,body text,version bigint,created_at timestamptz)
language sql stable security definer set search_path='' as $$
 select n.id,n.term_id,n.category,n.body,n.version,n.created_at
 from private.student_notes n join public.enrollments en on en.id=n.enrollment_id
 left join public.terms t on t.id=n.term_id
 where n.enrollment_id=e and (private.is_active_role('direction') or
 (n.term_id is not null and private.teacher_scope(en.class_id,null,greatest(en.starts_on,t.starts_on),least(en.ends_on-1,t.ends_on),'notes')))
$$;
create function public.read_student_notes(e uuid) returns table(id uuid,term_id uuid,category text,body text,version bigint,created_at timestamptz)
language sql stable security invoker set search_path='' begin atomic
 select * from private.read_student_notes(e);
end;
create function private.read_justification(s uuid,e uuid) returns table(reason text,recorded_at timestamptz)
language sql stable security definer set search_path='' as $$
 select j.reason,j.recorded_at from private.attendance_justifications j join public.attendance_sessions x on x.id=j.session_id
 where j.session_id=s and j.enrollment_id=e and (private.is_active_role('direction') or
 private.teacher_scope(x.class_id,null,x.session_date,x.session_date,'attendance'))
$$;
create function public.read_justification(s uuid,e uuid) returns table(reason text,recorded_at timestamptz)
language sql stable security invoker set search_path='' begin atomic
 select * from private.read_justification(s,e);
end;

-- Keep roles and links locked through mutations. Revocations cannot race past a
-- checked write. No caller-supplied actor id. Future administrative RPCs must
-- follow the same locking protocol. Direction bootstrap remains an operator act,
-- not a public endpoint, and the actual school's verification workflow is pending.
create function private.lock_actor() returns void language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'access denied' using errcode='42501'; end if;
 perform 1 from private.account_roles where user_id=auth.uid() order by role for share;
 perform 1 from public.teachers where user_id=auth.uid() for share;
 perform 1 from public.teacher_class_assignments a join public.teachers t on t.id=a.teacher_id
 where t.user_id=auth.uid() order by a.id for share of a;
 perform 1 from public.teacher_subject_assignments sa join public.teacher_class_assignments a on a.id=sa.teacher_class_assignment_id
 join public.teachers t on t.id=a.teacher_id where t.user_id=auth.uid()
 order by sa.teacher_class_assignment_id,sa.class_subject_id for share of sa;
end $$;
create function private.require_direction() returns void language plpgsql security invoker set search_path='' as $$
begin
 perform private.lock_actor();
 if not private.is_active_role('direction') then raise exception 'access denied' using errcode='42501'; end if;
end $$;

-- Account must already exist in Auth and person/relationship must be prepared
-- and verified by direction. This RPC cannot create direction roles or re-enable
-- a revoked link, cannot reassign an existing person's account, and never reads
-- metadata to authorize anything. Run on an authenticated direction session.
create function private.provision_verified_account(target uuid, wanted text, person uuid, pupil uuid, name text)
returns void language plpgsql security definer set search_path='' as $$
declare existing uuid; g private.student_guardians; a private.account_roles;
begin
 perform private.require_direction();
 if target is null or target=auth.uid() or wanted not in ('teacher','guardian','student') or wanted is null
 or person is null or name is null or length(btrim(name)) not between 1 and 200
 then raise exception 'invalid provisioning request' using errcode='22023'; end if;
 if not exists(select 1 from auth.users where id=target) then raise exception 'Auth account not found' using errcode='22023'; end if;
 -- Serialize retries/competing assignments for this Auth account.
 perform pg_advisory_xact_lock(hashtextextended(target::text,301));
 select * into a from private.account_roles where user_id=target and role=wanted for update;
 if found and not a.active then raise exception 'revoked or inactive role requires reviewed restoration' using errcode='42501'; end if;
 insert into public.profiles(id,display_name) values(target,name) on conflict(id) do nothing;
 if wanted='teacher' then
  if pupil is not null then raise exception 'invalid link' using errcode='22023'; end if;
  select user_id into existing from public.teachers where id=person and status='active' for update;
  if not found or (existing is not null and existing<>target) then raise exception 'invalid or occupied teacher link' using errcode='42501'; end if;
  if existing is null then update public.teachers set user_id=target where id=person; end if;
 elsif wanted='guardian' then
  select user_id into existing from private.guardians where id=person and status='active' for update;
  if not found or (existing is not null and existing<>target) then raise exception 'invalid or occupied guardian link' using errcode='42501'; end if;
  select * into g from private.student_guardians where guardian_id=person and student_id=pupil for update;
  if not found or g.access_status not in ('pending','verified') or g.effective_from>private.today()
   or (g.effective_to is not null and g.effective_to<=private.today())
   or not exists(select 1 from public.students where id=pupil and status='active')
  then raise exception 'invalid or revoked guardian relationship' using errcode='42501'; end if;
  if existing is null then update private.guardians set user_id=target where id=person; end if;
  if g.access_status='pending' then
   update private.student_guardians set access_status='verified',verified_at=now(),verified_by=auth.uid()
   where guardian_id=person and student_id=pupil;
  end if;
 else
  if pupil is distinct from person or not exists(select 1 from public.students where id=person and status='active')
  then raise exception 'invalid student link' using errcode='42501'; end if;
  if exists(select 1 from private.student_accounts where student_id=person and (user_id<>target or not active))
  then raise exception 'invalid or revoked student account' using errcode='42501'; end if;
  insert into private.student_accounts(student_id,user_id,active,verified_at,verified_by)
   values(person,target,true,now(),auth.uid()) on conflict(student_id) do nothing;
 end if;
 if a.user_id is null then
  insert into private.account_roles(user_id,role,active,granted_by) values(target,wanted,true,auth.uid());
 end if;
 -- No duplicate audit event on an identical successful retry.
 if not exists(select 1 from private.audit_events where action='provision_'||wanted and entity_id=target
  and entity_type=case when wanted='guardian' then 'guardian:'||pupil::text else wanted||':'||person::text end)
 then
  insert into private.audit_events(actor_id,action,entity_type,entity_id)
   values(auth.uid(),'provision_'||wanted,case when wanted='guardian' then 'guardian:'||pupil::text else wanted||':'||person::text end,target);
 end if;
end $$;
create function public.provision_verified_account(target uuid,wanted text,person uuid,pupil uuid,name text)
returns void language sql security invoker set search_path='' begin atomic
 select private.provision_verified_account(target,wanted,person,pupil,name);
end;

create function private.revoke_account_role(target uuid,wanted text) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform private.require_direction();
 -- No management/delegation of direction itself through the client.
 if wanted not in ('teacher','guardian','student') or target=auth.uid() then raise exception 'access denied' using errcode='42501'; end if;
 update private.account_roles set active=false,revoked_at=now() where user_id=target and role=wanted and active;
 if found then insert into private.audit_events(actor_id,action,entity_type,entity_id)
 values(auth.uid(),'revoke_'||wanted,'account_role',target); end if;
end $$;
create function public.revoke_account_role(target uuid,wanted text) returns void
language sql security invoker set search_path='' begin atomic
 select private.revoke_account_role(target,wanted);
end;
create function private.revoke_guardian_link(guardian uuid,pupil uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform private.require_direction();
 update private.student_guardians set access_status='revoked',revoked_at=now()
 where guardian_id=guardian and student_id=pupil and access_status<>'revoked';
 if found then insert into private.audit_events(actor_id,action,entity_type,entity_id)
 values(auth.uid(),'revoke_guardian_link','student',pupil); end if;
end $$;
create function public.revoke_guardian_link(guardian uuid,pupil uuid) returns void
language sql security invoker set search_path='' begin atomic
 select private.revoke_guardian_link(guardian,pupil);
end;
-- All client functions are explicitly allowed; underlying private schema is not
-- exposed or granted USAGE. SQL-standard parsed wrappers avoid runtime lookup.
revoke execute on function private.my_access(),private.student_details(uuid),private.read_student_notes(uuid),
 private.read_justification(uuid,uuid),private.lock_actor(),private.require_direction(),
 private.provision_verified_account(uuid,text,uuid,uuid,text),private.revoke_account_role(uuid,text),
 private.revoke_guardian_link(uuid,uuid) from public,anon,authenticated;
grant execute on function private.my_access(),private.student_details(uuid),private.read_student_notes(uuid),
 private.read_justification(uuid,uuid),private.provision_verified_account(uuid,text,uuid,uuid,text),
 private.revoke_account_role(uuid,text),private.revoke_guardian_link(uuid,uuid) to authenticated;
revoke execute on function public.my_access(),public.student_details(uuid),public.read_student_notes(uuid),
 public.read_justification(uuid,uuid),public.provision_verified_account(uuid,text,uuid,uuid,text),
 public.revoke_account_role(uuid,text),public.revoke_guardian_link(uuid,uuid) from public,anon,authenticated;
grant execute on function public.my_access(),public.student_details(uuid),public.read_student_notes(uuid),
 public.read_justification(uuid,uuid),public.provision_verified_account(uuid,text,uuid,uuid,text),
 public.revoke_account_role(uuid,text),public.revoke_guardian_link(uuid,uuid) to authenticated;

-- Authorized draft grades, atomic batch. Explicit versions: 0 creates, positive
-- versions update; null score means incomplete. No publication or closure here.
-- Reusing a request UUID cannot write again; caller must refetch after conflict.
create index on private.audit_events(actor_id,request_id) where request_id is not null;
create function private.save_grade_batch(c uuid,t uuid,s uuid,changes jsonb,request uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare y uuid; item jsonb; e uuid; expected bigint; g public.term_grades; result jsonb:='[]';
 activity numeric; exam numeric;
begin
 perform private.lock_actor();
 if request is null or c is null or t is null or s is null or changes is null
 or jsonb_typeof(changes)<>'array' then raise exception 'invalid batch' using errcode='22023'; end if;
 if jsonb_array_length(changes) not between 1 and 1000 then raise exception 'invalid batch size' using errcode='22023'; end if;
 if not (private.is_active_role('direction') or private.teacher_scope(c,s)) then raise exception 'access denied' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||request::text,302));
 if exists(select 1 from private.audit_events where actor_id=auth.uid() and request_id=request) then raise exception 'request already committed; refetch' using errcode='40001'; end if;
 select academic_year_id into y from public.classes where id=c for share;
 if y is null then raise exception 'access denied' using errcode='42501'; end if;
 perform 1 from public.academic_years where id=y and status='open' for share;
 if not found then raise exception 'year not open' using errcode='42501'; end if;
 perform 1 from public.terms where id=t and academic_year_id=y and status='open' for share;
 if not found then raise exception 'term not open' using errcode='42501'; end if;
 perform 1 from public.class_subjects where id=s and class_id=c and academic_year_id=y for share;
 if not found then raise exception 'access denied' using errcode='42501'; end if;
 if exists(select 1 from jsonb_array_elements(changes) x group by (x->>'enrollment_id')::uuid having count(*)>1)
 then raise exception 'duplicate enrollment' using errcode='22023'; end if;
 -- Lock in consistent order and rollback the entire batch on any failed item.
 for item in select value from jsonb_array_elements(changes) order by value->>'enrollment_id' loop
  if jsonb_typeof(item)<>'object' or not(item ?& array['enrollment_id','expected_version','activity_score','exam_score'])
   or (select count(*) from jsonb_object_keys(item))<>4
   or jsonb_typeof(item->'expected_version')<>'number'
   or jsonb_typeof(item->'activity_score') not in ('number','null')
   or jsonb_typeof(item->'exam_score') not in ('number','null')
  then raise exception 'invalid grade item' using errcode='22023'; end if;
  e:=(item->>'enrollment_id')::uuid; expected:=(item->>'expected_version')::bigint;
  activity:=(item->>'activity_score')::numeric; exam:=(item->>'exam_score')::numeric;
  if expected is null or expected<0 then raise exception 'invalid version' using errcode='22023'; end if;
  perform 1 from public.enrollments where id=e and class_id=c and academic_year_id=y for share;
  if not found or not private.can_record_grade(e,t,s) then raise exception 'access denied' using errcode='42501'; end if;
  select * into g from public.term_grades where enrollment_id=e and term_id=t and class_subject_id=s for update;
  if found then
   if g.version<>expected or g.publication_state<>'draft' then raise exception 'grade conflict or published; refetch' using errcode='40001'; end if;
   update public.term_grades set activity_score=activity,exam_score=exam,version=version+1 where id=g.id returning * into g;
  else
   if expected<>0 then raise exception 'grade conflict; refetch' using errcode='40001'; end if;
   insert into public.term_grades(enrollment_id,class_id,academic_year_id,term_id,class_subject_id,activity_score,exam_score)
   values(e,c,y,t,s,activity,exam) returning * into g;
  end if;
  insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,class_id,request_id,entity_version)
  values(auth.uid(),'save_grade_draft','term_grade',g.id,y,c,request,g.version);
  result:=result||jsonb_build_array(jsonb_build_object('id',g.id,'enrollment_id',e,'version',g.version));
 end loop;
 return result;
end $$;
create function public.save_grade_batch(c uuid,t uuid,s uuid,changes jsonb,request uuid)
returns jsonb language sql security invoker set search_path='' begin atomic
 select private.save_grade_batch(c,t,s,changes,request);
end;
revoke execute on function private.save_grade_batch(uuid,uuid,uuid,jsonb,uuid),public.save_grade_batch(uuid,uuid,uuid,jsonb,uuid) from public,anon,authenticated;
grant execute on function private.save_grade_batch(uuid,uuid,uuid,jsonb,uuid),public.save_grade_batch(uuid,uuid,uuid,jsonb,uuid) to authenticated;

-- Draft attendance only. One transaction, complete roster, server-generated
-- versions and audit record. Reopen/finalize/corrections of private reasons are
-- intentionally not delegated until the school approves the workflow.
create function private.save_attendance_draft(c uuid,d date,records jsonb,expected bigint,request uuid)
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
 return jsonb_build_object('id',sess.id,'version',sess.version,'status',sess.status);
end $$;
create function public.save_attendance_draft(c uuid,d date,records jsonb,expected bigint,request uuid)
returns jsonb language sql security invoker set search_path='' begin atomic
 select private.save_attendance_draft(c,d,records,expected,request);
end;
revoke execute on function private.save_attendance_draft(uuid,date,jsonb,bigint,uuid),public.save_attendance_draft(uuid,date,jsonb,bigint,uuid) from public,anon,authenticated;
grant execute on function private.save_attendance_draft(uuid,date,jsonb,bigint,uuid),public.save_attendance_draft(uuid,date,jsonb,bigint,uuid) to authenticated;
