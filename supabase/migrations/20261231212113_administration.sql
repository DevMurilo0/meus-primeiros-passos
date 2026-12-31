-- Stage 4: administrator-only school management. No dynamic SQL or direct
-- client writes. Existing school rules, verification, role granting, closing /
-- reopening and retroactive corrections are not decided by this migration.
-- Monotonic per-row revision, including two edits inside one transaction.
create or replace function private.stamp_actor() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then
  new.created_at:=clock_timestamp(); new.created_by:=auth.uid();
  new.updated_at:=new.created_at;
 else
  new.created_at:=old.created_at; new.created_by:=old.created_by;
  new.updated_at:=greatest(clock_timestamp(),old.updated_at+interval '1 microsecond');
 end if;
 new.updated_by:=auth.uid(); return new;
end $$;

create function private.admin_keys(payload jsonb, wanted text[]) returns void
language plpgsql set search_path='' as $$
begin
 if payload is null or jsonb_typeof(payload)<>'object' or not(payload ?& wanted)
 or (select count(*) from jsonb_object_keys(payload))<>cardinality(wanted)
 then raise exception 'invalid administrative fields' using errcode='22023';end if;
end $$;
create function private.admin_begin(request uuid) returns void language plpgsql set search_path='' as $$
begin
 perform private.require_direction();
 if request is null then raise exception 'request id required' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||request::text,302));
 if exists(select 1 from private.audit_events where actor_id=auth.uid() and request_id=request)
 then raise exception 'request already committed; reload' using errcode='40001';end if;
end $$;
create function private.admin_expected(actual timestamptz, expected timestamptz) returns void
language plpgsql set search_path='' as $$
begin
 if actual is null or expected is null or actual<>expected then raise exception 'record changed; reload' using errcode='40001';end if;
end $$;
-- All inputs are explicit, exact-key payloads. The UUID is a resource id, not
-- the actor. Create uses expected=NULL; updates require actual updated_at.
create function private.admin_save(kind text,target uuid,expected timestamptz,payload jsonb,request uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actual timestamptz; revision timestamptz; y uuid; c uuid; e uuid; linked uuid; d1 date; d2 date;
 old_status text; old_year uuid; subjects uuid[]; entity uuid:=target;
begin
 perform private.admin_begin(request);
 if target is null then raise exception 'resource id required' using errcode='22023';end if;
 case kind
 when 'academic_years' then
  perform private.admin_keys(payload,array['year','starts_on','ends_on','status']);
  if payload->>'status' not in ('draft','open') then raise exception 'closure/reopening requires approved procedure' using errcode='42501';end if;
  if expected is null then
   insert into public.academic_years(id,year,starts_on,ends_on,status) values(target,(payload->>'year')::integer,(payload->>'starts_on')::date,(payload->>'ends_on')::date,nullif(btrim(payload->>'status'),'')) returning updated_at into revision;
  else
   select updated_at into actual from public.academic_years where id=target for update;
   perform private.admin_expected(actual,expected);
   select status into old_status from public.academic_years where id=target;
   if old_status='closed' or (old_status='open' and payload->>'status'<>'open') then raise exception 'closure/reopening requires approved procedure' using errcode='42501';end if;
   if old_status='open' and exists(select 1 from public.academic_years where id=target and (starts_on,ends_on) is distinct from ((payload->>'starts_on')::date,(payload->>'ends_on')::date)) then raise exception 'open calendar requires reviewed correction' using errcode='42501';end if;
   if exists(select 1 from public.academic_years where id=target and year<>(payload->>'year')::integer) then raise exception 'year identity immutable' using errcode='23514';end if;
   update public.academic_years set year=(payload->>'year')::integer,starts_on=(payload->>'starts_on')::date,ends_on=(payload->>'ends_on')::date,status=nullif(btrim(payload->>'status'),'') where id=target returning updated_at into revision;
  end if;
  y:=target;
 when 'terms' then
  perform private.admin_keys(payload,array['academic_year_id','number','starts_on','ends_on','status']);
  if payload->>'status' not in ('draft','open') then raise exception 'closure/reopening requires approved procedure' using errcode='42501';end if;
  y:=(payload->>'academic_year_id')::uuid;
  perform 1 from public.academic_years where id=y and status in ('draft','open') for update; if not found then raise exception 'year inaccessible or closed' using errcode='42501';end if;
  if payload->>'status'='open' and not exists(select 1 from public.academic_years where id=y and status='open') then raise exception 'open year first' using errcode='23514';end if;
  if expected is null then
   insert into public.terms(id,academic_year_id,number,starts_on,ends_on,status) values(target,(payload->>'academic_year_id')::uuid,(payload->>'number')::smallint,(payload->>'starts_on')::date,(payload->>'ends_on')::date,nullif(btrim(payload->>'status'),'')) returning updated_at into revision;
  else
   select updated_at into actual from public.terms where id=target for update;
   perform private.admin_expected(actual,expected);
   select status into old_status from public.terms where id=target;
   if old_status='closed' or (old_status='open' and payload->>'status'<>'open') then raise exception 'closure/reopening requires approved procedure' using errcode='42501';end if;
   if old_status='open' and exists(select 1 from public.terms where id=target and (starts_on,ends_on) is distinct from ((payload->>'starts_on')::date,(payload->>'ends_on')::date)) then raise exception 'open calendar requires reviewed correction' using errcode='42501';end if;
   if exists(select 1 from public.terms where id=target and (academic_year_id,number) is distinct from (y,(payload->>'number')::smallint)) then raise exception 'period identity immutable' using errcode='23514';end if;
   update public.terms set academic_year_id=(payload->>'academic_year_id')::uuid,number=(payload->>'number')::smallint,starts_on=(payload->>'starts_on')::date,ends_on=(payload->>'ends_on')::date,status=nullif(btrim(payload->>'status'),'') where id=target returning updated_at into revision;
  end if;
 when 'grade_levels' then
  perform private.admin_keys(payload,array['code','label','education_stage','evaluation_mode','sort_order']);
  if expected is null then
   insert into public.grade_levels(id,code,label,education_stage,evaluation_mode,sort_order) values(target,nullif(btrim(payload->>'code'),''),nullif(btrim(payload->>'label'),''),nullif(btrim(payload->>'education_stage'),''),nullif(btrim(payload->>'evaluation_mode'),''),(payload->>'sort_order')::integer) returning updated_at into revision;
  else
   select updated_at into actual from public.grade_levels where id=target for update;
   perform private.admin_expected(actual,expected);
   update public.grade_levels set code=nullif(btrim(payload->>'code'),''),label=nullif(btrim(payload->>'label'),''),education_stage=nullif(btrim(payload->>'education_stage'),''),evaluation_mode=nullif(btrim(payload->>'evaluation_mode'),''),sort_order=(payload->>'sort_order')::integer where id=target returning updated_at into revision;
  end if;
 when 'shifts' then
  perform private.admin_keys(payload,array['code','label','active']);
  if expected is null then
   insert into public.shifts(id,code,label,active) values(target,nullif(btrim(payload->>'code'),''),nullif(btrim(payload->>'label'),''),(payload->>'active')::boolean) returning updated_at into revision;
  else
   select updated_at into actual from public.shifts where id=target for update;
   perform private.admin_expected(actual,expected);
   update public.shifts set code=nullif(btrim(payload->>'code'),''),label=nullif(btrim(payload->>'label'),''),active=(payload->>'active')::boolean where id=target returning updated_at into revision;
  end if;
 when 'subjects' then
  perform private.admin_keys(payload,array['code','label','active']);
  if expected is null then
   insert into public.subjects(id,code,label,active) values(target,nullif(btrim(payload->>'code'),''),nullif(btrim(payload->>'label'),''),(payload->>'active')::boolean) returning updated_at into revision;
  else
   select updated_at into actual from public.subjects where id=target for update;
   perform private.admin_expected(actual,expected);
   update public.subjects set code=nullif(btrim(payload->>'code'),''),label=nullif(btrim(payload->>'label'),''),active=(payload->>'active')::boolean where id=target returning updated_at into revision;
  end if;
 when 'classes' then
  perform private.admin_keys(payload,array['academic_year_id','grade_level_id','shift_id','name']);
  y:=(payload->>'academic_year_id')::uuid; c:=target;
  perform 1 from public.academic_years where id=y and status in ('draft','open') for share; if not found then raise exception 'year inaccessible or closed' using errcode='42501';end if;
  if expected is null then
   insert into public.classes(id,academic_year_id,grade_level_id,shift_id,name) values(target,(payload->>'academic_year_id')::uuid,(payload->>'grade_level_id')::uuid,(payload->>'shift_id')::uuid,nullif(btrim(payload->>'name'),'')) returning updated_at into revision;
  else
   select updated_at into actual from public.classes where id=target for update;
   perform private.admin_expected(actual,expected);
   if exists(select 1 from public.classes where id=target and academic_year_id<>y) then raise exception 'class year immutable' using errcode='23514';end if;
   update public.classes set academic_year_id=(payload->>'academic_year_id')::uuid,grade_level_id=(payload->>'grade_level_id')::uuid,shift_id=(payload->>'shift_id')::uuid,name=nullif(btrim(payload->>'name'),'') where id=target returning updated_at into revision;
  end if;
 when 'teachers' then
  perform private.admin_keys(payload,array['full_name']);
  if expected is null then
   insert into public.teachers(id,full_name) values(target,nullif(btrim(payload->>'full_name'),'')) returning updated_at into revision;
  else
   select updated_at into actual from public.teachers where id=target for update;
   perform private.admin_expected(actual,expected);
   update public.teachers set full_name=nullif(btrim(payload->>'full_name'),'') where id=target returning updated_at into revision;
  end if;
 when 'students' then
  perform private.admin_keys(payload,array['registration_number','full_name','birth_date']);
  if expected is null then
   insert into public.students(id,registration_number,full_name,birth_date) values(target,nullif(btrim(payload->>'registration_number'),''),nullif(btrim(payload->>'full_name'),''),(payload->>'birth_date')::date) returning updated_at into revision;
  else
   select updated_at into actual from public.students where id=target for update;
   perform private.admin_expected(actual,expected);
   update public.students set registration_number=nullif(btrim(payload->>'registration_number'),''),full_name=nullif(btrim(payload->>'full_name'),''),birth_date=(payload->>'birth_date')::date where id=target returning updated_at into revision;
  end if;
 when 'guardians' then
  perform private.admin_keys(payload,array['full_name','contact_email','contact_phone']);
  if expected is null then
   insert into private.guardians(id,full_name,contact_email,contact_phone) values(target,nullif(btrim(payload->>'full_name'),''),nullif(btrim(payload->>'contact_email'),''),nullif(btrim(payload->>'contact_phone'),'')) returning updated_at into revision;
  else
   select updated_at into actual from private.guardians where id=target for update;
   perform private.admin_expected(actual,expected);
   update private.guardians set full_name=nullif(btrim(payload->>'full_name'),''),contact_email=nullif(btrim(payload->>'contact_email'),''),contact_phone=nullif(btrim(payload->>'contact_phone'),'') where id=target returning updated_at into revision;
  end if;

 when 'class_subjects' then
  perform private.admin_keys(payload,array['class_id','subject_id']);
  if expected is not null then raise exception 'class subject identity immutable' using errcode='42501';end if;
  c:=(payload->>'class_id')::uuid; linked:=(payload->>'subject_id')::uuid;
  select academic_year_id into y from public.classes where id=c and status='active' for update;
  if not found or not exists(select 1 from public.academic_years where id=y and status<>'closed')
   or not exists(select 1 from public.subjects where id=linked and active) then raise exception 'invalid class or subject' using errcode='23514';end if;
  insert into public.class_subjects(id,class_id,academic_year_id,subject_id) values(target,c,y,linked) returning updated_at into revision;
 when 'enrollments' then
  perform private.admin_keys(payload,array['student_id','class_id','starts_on','ends_on','call_number']);
  if expected is not null then raise exception 'enrollment identity immutable; end and create' using errcode='42501';end if;
  c:=(payload->>'class_id')::uuid; e:=(payload->>'student_id')::uuid;
  d1:=(payload->>'starts_on')::date; d2:=(payload->>'ends_on')::date;
  select academic_year_id into y from public.classes where id=c and status='active' for update;
  if not found or not exists(select 1 from public.academic_years where id=y and status<>'closed')
   or not exists(select 1 from public.students where id=e and status='active') then raise exception 'invalid student or class' using errcode='23514';end if;
  -- Do not change an existing daily roster retroactively. Reviewed transfer rules are pending.
  if exists(select 1 from public.attendance_sessions where class_id=c and session_date>=d1 and session_date<d2)
  then raise exception 'existing attendance roster requires reviewed correction' using errcode='23514';end if;
  insert into public.enrollments(id,student_id,class_id,academic_year_id,starts_on,ends_on,call_number)
   values(target,e,c,y,d1,d2,(payload->>'call_number')::integer) returning updated_at into revision;
 when 'teacher_assignments' then
  perform private.admin_keys(payload,array['teacher_id','class_id','starts_on','ends_on','can_manage_students','can_record_attendance','can_edit_notes','all_subjects','subject_ids']);
  if expected is not null then raise exception 'assignment scope immutable; end and create' using errcode='42501';end if;
  c:=(payload->>'class_id')::uuid; e:=(payload->>'teacher_id')::uuid;
  d1:=(payload->>'starts_on')::date; d2:=(payload->>'ends_on')::date;
  select academic_year_id into y from public.classes where id=c and status='active' for update;
  if not found or not exists(select 1 from public.academic_years where id=y and status<>'closed')
   or not exists(select 1 from public.teachers where id=e and status='active') then raise exception 'invalid teacher or class' using errcode='23514';end if;
  if jsonb_typeof(payload->'subject_ids') is distinct from 'array' then raise exception 'invalid subject list' using errcode='22023';end if;
  select coalesce(array_agg(value::uuid),'{}'::uuid[]) into subjects from jsonb_array_elements_text(payload->'subject_ids');
  if cardinality(subjects)<>(select count(distinct unnest_id) from unnest(subjects) unnest_id)
   or exists(select 1 from unnest(subjects) sub where not exists(select 1 from public.class_subjects cs join public.subjects s on s.id=cs.subject_id where cs.id=sub and cs.class_id=c and s.active))
   or ((payload->>'all_subjects')::boolean and cardinality(subjects)>0)
   then raise exception 'invalid or duplicated subject link' using errcode='23514';end if;
  insert into public.teacher_class_assignments(id,teacher_id,class_id,starts_on,ends_on,active,can_manage_students,can_record_attendance,can_edit_notes,all_subjects)
   values(target,e,c,d1,d2,true,(payload->>'can_manage_students')::boolean,(payload->>'can_record_attendance')::boolean,(payload->>'can_edit_notes')::boolean,(payload->>'all_subjects')::boolean) returning updated_at into revision;
  insert into public.teacher_subject_assignments(teacher_class_assignment_id,class_subject_id,class_id) select target,sub,c from unnest(subjects) sub;
 when 'guardian_links' then
  perform private.admin_keys(payload,array['student_id','relationship','effective_from']);
  if expected is not null then raise exception 'relationship identity immutable' using errcode='42501';end if;
  e:=(payload->>'student_id')::uuid;
  if not exists(select 1 from private.guardians where id=target and status='active') or not exists(select 1 from public.students where id=e and status='active')
  then raise exception 'invalid guardian or student' using errcode='23514';end if;
  -- Pending only. Account verification/provisioning is a separate reviewed RPC.
  insert into private.student_guardians(guardian_id,student_id,relationship,effective_from)
  values(target,e,nullif(btrim(payload->>'relationship'),''),(payload->>'effective_from')::date) returning updated_at into revision;
  entity:=e;
 else raise exception 'unknown administrative resource' using errcode='22023';
 end case;
 insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,class_id,request_id)
 values(auth.uid(),case when expected is null then 'admin_create' else 'admin_edit' end,
 case when kind='guardian_links' then kind||':'||target::text else kind end,entity,y,c,request);
 return jsonb_build_object('id',target,'updated_at',revision);
end $$;
create function public.admin_save(kind text,target uuid,expected timestamptz,payload jsonb,request uuid)
returns jsonb language sql security invoker set search_path='' begin atomic
 select private.admin_save(kind,target,expected,payload,request);
end;

-- End a relationship, never DELETE it. Existing references and the original
-- teacher discipline set stay in place. A different discipline set is a new
-- nonoverlapping teacher-class assignment (no retroactive subject grants).
create function private.admin_end(kind text,target uuid,expected timestamptz,payload jsonb,request uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actual timestamptz; revision timestamptz; c uuid; y uuid; e uuid; old_start date; old_end date; ending date; st text; enabled boolean;
begin
 perform private.admin_begin(request);
 case kind
 when 'enrollments' then
  perform private.admin_keys(payload,array['ends_on']);
  ending:=(payload->>'ends_on')::date;
  select class_id into c from public.enrollments where id=target;
  perform 1 from public.classes where id=c for update;
  select updated_at,academic_year_id,starts_on,ends_on,status into actual,y,old_start,old_end,st from public.enrollments where id=target for update;
  perform private.admin_expected(actual,expected);
  if st<>'active' or ending is null or ending<=old_start or ending>old_end or ending>private.today()+1 then raise exception 'invalid end date' using errcode='23514';end if;
  if exists(select 1 from public.attendance_sessions s where s.class_id=c and s.session_date>=ending and s.session_date<old_end)
  or exists(select 1 from public.term_grades g join public.terms t on t.id=g.term_id where g.enrollment_id=target and t.ends_on>=ending)
  or exists(select 1 from private.student_notes n left join public.terms t on t.id=n.term_id where n.enrollment_id=target and (t.id is null or t.ends_on>=ending))
  then raise exception 'historical records require reviewed transfer/correction' using errcode='23514';end if;
  update public.enrollments set status='ended',ends_on=ending where id=target returning updated_at into revision;
 when 'teacher_assignments' then
  perform private.admin_keys(payload,array['ends_on']);
  ending:=(payload->>'ends_on')::date;
  select class_id into c from public.teacher_class_assignments where id=target;
  select academic_year_id into y from public.classes where id=c for update;
  select updated_at,starts_on,ends_on,active into actual,old_start,old_end,enabled from public.teacher_class_assignments where id=target for update;
  perform private.admin_expected(actual,expected);
  if not enabled or ending is null or ending<=old_start or ending>old_end or ending>private.today()+1 then raise exception 'invalid end date' using errcode='23514';end if;
  update public.teacher_class_assignments set active=false,ends_on=ending where id=target returning updated_at into revision;
 when 'guardian_links' then
  perform private.admin_keys(payload,array['student_id']);
  e:=(payload->>'student_id')::uuid;
  select updated_at,access_status into actual,st from private.student_guardians where guardian_id=target and student_id=e for update;
  perform private.admin_expected(actual,expected);
  if st='revoked' then raise exception 'relationship already revoked' using errcode='40001';end if;
  update private.student_guardians set access_status='revoked',revoked_at=clock_timestamp() where guardian_id=target and student_id=e returning updated_at into revision;
 else raise exception 'unknown end operation' using errcode='22023';
 end case;
 insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,class_id,request_id)
 values(auth.uid(),'admin_end',case when kind='guardian_links' then kind||':'||target::text else kind end,coalesce(e,target),y,c,request);
 return jsonb_build_object('id',target,'updated_at',revision);
end $$;
create function public.admin_end(kind text,target uuid,expected timestamptz,payload jsonb,request uuid)
returns jsonb language sql security invoker set search_path='' begin atomic
 select private.admin_end(kind,target,expected,payload,request);
end;

-- Explicit minimum administrative projections, including unlinked people.
-- No account ids, role metadata, passwords, audit actor ids, grades, private
-- reasons or contact data of children. No direct private table grants.
create function private.admin_snapshot() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not private.is_active_role('direction') then raise exception 'access denied' using errcode='42501';end if;
 return jsonb_build_object(
  'academic_years',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select id,year,starts_on,ends_on,status,updated_at from public.academic_years order by 1,2) x),
  'terms',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select id,academic_year_id,number,starts_on,ends_on,status,updated_at from public.terms order by 1,2) x),
  'grade_levels',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select id,code,label,education_stage,evaluation_mode,sort_order,updated_at from public.grade_levels order by 1,2) x),
  'shifts',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select id,code,label,active,updated_at from public.shifts order by 1,2) x),
  'subjects',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select id,code,label,active,updated_at from public.subjects order by 1,2) x),
  'classes',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select id,academic_year_id,grade_level_id,shift_id,name,updated_at,status from public.classes order by 1,2) x),
  'teachers',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select id,full_name,updated_at,status from public.teachers order by 1,2) x),
  'students',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select id,registration_number,full_name,birth_date,updated_at,status from public.students order by 1,2) x),
  'guardians',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select id,full_name,contact_email,contact_phone,updated_at,status from private.guardians order by 1,2) x),
  'class_subjects',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select id,class_id,academic_year_id,subject_id,updated_at from public.class_subjects order by 1,2) x),
  'enrollments',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select id,student_id,class_id,academic_year_id,starts_on,ends_on,status,call_number,updated_at from public.enrollments order by 1,2) x),
  'teacher_assignments',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select id,teacher_id,class_id,starts_on,ends_on,active,can_manage_students,can_record_attendance,can_edit_notes,all_subjects,updated_at from public.teacher_class_assignments order by 1,2) x),
  'teacher_subjects',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select teacher_class_assignment_id,class_subject_id,class_id from public.teacher_subject_assignments order by 1,2) x),
  'guardian_links',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select guardian_id,student_id,relationship,access_status,effective_from,effective_to,updated_at from private.student_guardians order by 1,2) x)
 );
end $$;
create function public.admin_snapshot() returns jsonb language sql stable security invoker set search_path='' begin atomic
 select private.admin_snapshot();
end;
revoke execute on function private.admin_keys(jsonb,text[]),private.admin_begin(uuid),private.admin_expected(timestamptz,timestamptz),
 private.admin_save(text,uuid,timestamptz,jsonb,uuid),private.admin_end(text,uuid,timestamptz,jsonb,uuid),private.admin_snapshot(),
 public.admin_save(text,uuid,timestamptz,jsonb,uuid),public.admin_end(text,uuid,timestamptz,jsonb,uuid),public.admin_snapshot()
 from public,anon,authenticated;
grant execute on function private.admin_save(text,uuid,timestamptz,jsonb,uuid),private.admin_end(text,uuid,timestamptz,jsonb,uuid),private.admin_snapshot(),
 public.admin_save(text,uuid,timestamptz,jsonb,uuid),public.admin_end(text,uuid,timestamptz,jsonb,uuid),public.admin_snapshot() to authenticated;

-- Teacher-selected role must not inherit the direction/family projection if
-- the same Auth account holds additional roles. Resolve the teacher by auth.uid.
create function private.my_teacher_classes() returns table(id uuid,name text,academic_year_id uuid,year integer,grade text,shift text)
language sql stable security definer set search_path='' as $$
 select c.id,c.name,c.academic_year_id,y.year,g.label,s.label
 from public.classes c join public.academic_years y on y.id=c.academic_year_id
 join public.grade_levels g on g.id=c.grade_level_id join public.shifts s on s.id=c.shift_id
 where c.status='active' and private.teacher_scope(c.id)
 order by y.year desc,c.name,c.id
$$;
create function public.my_teacher_classes() returns table(id uuid,name text,academic_year_id uuid,year integer,grade text,shift text)
language sql stable security invoker set search_path='' begin atomic
 select * from private.my_teacher_classes();
end;
create function private.my_teacher_terms(c uuid) returns table(id uuid,number smallint,starts_on date,ends_on date,status text)
language sql stable security definer set search_path='' as $$
 select t.id,t.number,t.starts_on,t.ends_on,t.status from public.classes cl
 join public.terms t on t.academic_year_id=cl.academic_year_id
 where cl.id=c and cl.status='active' and private.teacher_scope(cl.id) order by t.number
$$;
create function public.my_teacher_terms(c uuid) returns table(id uuid,number smallint,starts_on date,ends_on date,status text)
language sql stable security invoker set search_path='' begin atomic
 select * from private.my_teacher_terms(c);
end;
revoke execute on function private.my_teacher_classes(),private.my_teacher_terms(uuid),public.my_teacher_classes(),public.my_teacher_terms(uuid) from public,anon,authenticated;
grant execute on function private.my_teacher_classes(),private.my_teacher_terms(uuid),public.my_teacher_classes(),public.my_teacher_terms(uuid) to authenticated;
