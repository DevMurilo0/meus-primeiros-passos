-- Stage 5: teacher-scoped projections and internal planning. No publication or
-- closing operations. Existing draft grade/attendance RPCs remain authoritative.
alter table public.lesson_plans add column version bigint not null default 1 check(version>0);
alter table private.audit_events add column prior_values jsonb;
-- Preserve prior numeric scores and attendance status on corrections without
-- duplicating sensitive justification text. The existing RPC audits the request.
create function private.audit_record_revision() returns trigger
language plpgsql set search_path='' as $$
begin
 if tg_table_name='term_grades' then
  if old.version is distinct from new.version then
   insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,class_id,entity_version,prior_values)
   values(auth.uid(),'prior_grade','term_grade',old.id,old.academic_year_id,old.class_id,old.version,
    jsonb_build_object('activity_score',old.activity_score,'exam_score',old.exam_score));
  end if;
 elsif old.version is distinct from new.version then
  insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,class_id,entity_version,prior_values)
  values(auth.uid(),'prior_attendance','attendance_session',old.session_id,old.academic_year_id,old.class_id,old.version,
   jsonb_build_object('enrollment_id',old.enrollment_id,'status',old.status));
 end if;
 return new;
end $$;
revoke execute on function private.audit_record_revision() from public,anon,authenticated;
create trigger grade_revision after update on public.term_grades for each row execute function private.audit_record_revision();
create trigger attendance_revision after update on public.attendance_records for each row execute function private.audit_record_revision();

create function private.teacher_records(c uuid,t uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare p public.terms; y uuid; numeric_class boolean; actor_teacher uuid;
begin
 select academic_year_id into y from public.classes where id=c and status='active';
 select * into p from public.terms where id=t and academic_year_id=y;
 if p.id is null or not private.teacher_scope(c) then raise exception 'access denied' using errcode='42501';end if;
 select id into actor_teacher from public.teachers where user_id=auth.uid() and status='active';
 numeric_class:=private.numeric_class(c);
 return jsonb_build_object(
 'numeric',numeric_class,
 'editable',p.status='open' and exists(select 1 from public.academic_years where id=y and status='open'),
 'subjects',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select cs.id,cs.subject_id,s.label from public.class_subjects cs join public.subjects s on s.id=cs.subject_id where cs.class_id=c and private.teacher_scope(c,cs.id) order by s.label) x),
 'roster',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select e.id,e.student_id,s.full_name,s.registration_number,s.birth_date,e.starts_on,e.ends_on,e.call_number from public.enrollments e join public.students s on s.id=e.student_id where e.class_id=c and e.starts_on<=p.ends_on and e.ends_on>p.starts_on and private.teacher_scope(c,null,greatest(e.starts_on,p.starts_on),least(e.ends_on-1,p.ends_on)) order by s.full_name) x),
 'grades',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select g.enrollment_id,g.class_subject_id,g.activity_score,g.exam_score,g.version,g.publication_state from public.term_grades g where g.class_id=c and g.term_id=t and private.teacher_grade_scope(g.enrollment_id,t,g.class_subject_id)) x),
 'eligible',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select e.id as enrollment_id,cs.id as class_subject_id from public.enrollments e cross join public.class_subjects cs where e.class_id=c and cs.class_id=c and numeric_class and private.teacher_grade_scope(e.id,t,cs.id)) x),
 'attendance',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select a.enrollment_id,s.session_date,s.status as session_status,a.status from public.attendance_records a join public.attendance_sessions s on s.id=a.session_id where s.class_id=c and s.term_id=t and private.teacher_scope(c,null,s.session_date,s.session_date)) x),
 'notes',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select n.enrollment_id,n.category,n.body,n.created_at from private.student_notes n join public.enrollments e on e.id=n.enrollment_id where e.class_id=c and n.term_id=t and private.teacher_scope(c,null,greatest(e.starts_on,p.starts_on),least(e.ends_on-1,p.ends_on),'notes') and e.starts_on<=p.ends_on and e.ends_on>p.starts_on order by n.created_at) x),
 'annual',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select r.student_id,r.subject_id,r.final_score,r.outcome,r.publication_state from public.annual_subject_results r where r.academic_year_id=y and r.publication_state='published' and exists(select 1 from public.enrollments e where e.student_id=r.student_id and e.class_id=c and private.teacher_enrollment(e.id)) and exists(select 1 from public.term_grades g join public.enrollments e on e.id=g.enrollment_id join public.class_subjects cs on cs.id=g.class_subject_id where e.student_id=r.student_id and e.academic_year_id=y and cs.subject_id=r.subject_id and private.teacher_grade_scope(e.id,g.term_id,g.class_subject_id)) and not exists(select 1 from public.term_grades g join public.enrollments e on e.id=g.enrollment_id join public.class_subjects cs on cs.id=g.class_subject_id where e.student_id=r.student_id and e.academic_year_id=y and cs.subject_id=r.subject_id and not private.teacher_grade_scope(e.id,g.term_id,g.class_subject_id))) x),
 'plans',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select l.id,l.class_subject_id,l.plan_date,l.title,l.kind,l.duration_minutes,l.description,l.objectives,l.materials,l.procedure,l.assessment,l.homework,l.notes,l.outcome,l.status,l.version,(l.owner_teacher_id=actor_teacher) as own from public.lesson_plans l where l.class_id=c and l.term_id=t and private.teacher_scope(c,l.class_subject_id,l.plan_date,l.plan_date) order by l.plan_date,l.title) x),
 'tasks',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select a.id,a.title,a.instructions,a.due_on,a.publication_state from public.assignments a where a.class_id=c and a.term_id=t and private.teacher_scope(c,a.class_subject_id,a.due_on,a.due_on) order by a.due_on) x),
 'calendar',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select a.id,a.title,a.type,a.starts_on,a.ends_on,a.publication_state from public.calendar_events a where a.academic_year_id=y and (a.class_id is null or a.class_id=c) and a.starts_on<=p.ends_on and a.ends_on>=p.starts_on and private.teacher_scope(c,null,a.starts_on,a.ends_on) order by a.starts_on) x)
 );
end $$;
create function public.teacher_records(c uuid,t uuid) returns jsonb language sql stable security invoker set search_path='' begin atomic select private.teacher_records(c,t);end;

create function private.teacher_attendance(c uuid,t uuid,d date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare y uuid; sess public.attendance_sessions; editable boolean;
begin
 select academic_year_id into y from public.classes where id=c and status='active';
 if not exists(select 1 from public.terms where id=t and academic_year_id=y and d between starts_on and ends_on)
 or not private.teacher_scope(c,null,d,d,'attendance') then raise exception 'access denied' using errcode='42501';end if;
 select * into sess from public.attendance_sessions where class_id=c and term_id=t and session_date=d;
 editable:=private.can_record_attendance(c,d) and coalesce(sess.status,'draft')='draft'
 and exists(select 1 from public.calendar_events where academic_year_id=y and (class_id is null or class_id=c) and d between starts_on and ends_on and type='school_day' and publication_state='published')
 and not exists(select 1 from public.calendar_events where academic_year_id=y and (class_id is null or class_id=c) and d between starts_on and ends_on and type='holiday' and publication_state='published');
 return jsonb_build_object('version',coalesce(sess.version,0),'status',coalesce(sess.status,'missing'),'editable',editable,
 'rows',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select e.id as enrollment_id,s.full_name,e.call_number,r.status,j.reason
 from public.enrollments e join public.students s on s.id=e.student_id
 left join public.attendance_records r on r.session_id=sess.id and r.enrollment_id=e.id
 left join private.attendance_justifications j on j.session_id=sess.id and j.enrollment_id=e.id
 where e.class_id=c and d>=e.starts_on and d<e.ends_on order by e.call_number nulls last,s.full_name) x));
end $$;
create function public.teacher_attendance(c uuid,t uuid,d date) returns jsonb language sql stable security invoker set search_path='' begin atomic select private.teacher_attendance(c,t,d);end;

-- Save/complete only own internal plan, never publishes a task. Existing scope
-- and date checked on both original and replacement; no reassignment/deletion.
create function private.save_teacher_plan(c uuid,t uuid,target uuid,expected bigint,payload jsonb,request uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare y uuid; teacher uuid; s uuid; d date; p public.lesson_plans;
begin
 perform private.lock_actor();
 perform private.admin_keys(payload,array['class_subject_id','plan_date','title','kind','duration_minutes','description','objectives','materials','procedure','assessment','homework','notes','outcome','status']);
 if request is null or target is null or expected is null or expected<0 then raise exception 'invalid plan request' using errcode='22023';end if;
 s:=(payload->>'class_subject_id')::uuid; d:=(payload->>'plan_date')::date;
 if not private.teacher_scope(c,s,d,d) or d is null then raise exception 'access denied' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||request::text,302));
 if exists(select 1 from private.audit_events where actor_id=auth.uid() and request_id=request) then raise exception 'request already committed; refetch' using errcode='40001';end if;
 select id into teacher from public.teachers where user_id=auth.uid() and status='active';
 select academic_year_id into y from public.classes where id=c and status='active' for share;
 perform 1 from public.academic_years where id=y and status='open' for share;
 if not found then raise exception 'year not open' using errcode='42501';end if;
 perform 1 from public.terms where id=t and academic_year_id=y and status='open' and d between starts_on and ends_on for share;
 if not found then raise exception 'term not open' using errcode='42501';end if;
 if expected=0 then
  insert into public.lesson_plans(id,class_id,academic_year_id,term_id,class_subject_id,plan_date,title,kind,duration_minutes,description,objectives,materials,procedure,assessment,homework,notes,outcome,status,owner_teacher_id)
  values(target,c,y,t,s,d,payload->>'title',payload->>'kind',(payload->>'duration_minutes')::int,payload->>'description',payload->>'objectives',payload->>'materials',payload->>'procedure',payload->>'assessment',payload->>'homework',payload->>'notes',payload->>'outcome',payload->>'status',teacher) returning * into p;
 else
  select * into p from public.lesson_plans where id=target and class_id=c and term_id=t and owner_teacher_id=teacher for update;
  if p.id is null or not private.teacher_scope(c,p.class_subject_id,p.plan_date,p.plan_date) then raise exception 'access denied' using errcode='42501';end if;
  if p.version<>expected then raise exception 'plan conflict' using errcode='40001';end if;
  if p.class_subject_id is distinct from s then raise exception 'plan subject immutable' using errcode='23514';end if;
  insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,class_id,entity_version)
   values(auth.uid(),'prior_plan_revision','lesson_plan',target,y,c,p.version);
  update public.lesson_plans set plan_date=d,title=payload->>'title',kind=payload->>'kind',duration_minutes=(payload->>'duration_minutes')::int,description=payload->>'description',objectives=payload->>'objectives',materials=payload->>'materials',procedure=payload->>'procedure',assessment=payload->>'assessment',homework=payload->>'homework',notes=payload->>'notes',outcome=payload->>'outcome',status=payload->>'status',version=version+1 where id=target returning * into p;
 end if;
 insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,class_id,request_id,entity_version)
 values(auth.uid(),'save_internal_plan','lesson_plan',target,y,c,request,p.version);
 return jsonb_build_object('id',p.id,'version',p.version);
end $$;
create function public.save_teacher_plan(c uuid,t uuid,target uuid,expected bigint,payload jsonb,request uuid) returns jsonb language sql security invoker set search_path='' begin atomic select private.save_teacher_plan(c,t,target,expected,payload,request);end;

revoke execute on function private.teacher_records(uuid,uuid),public.teacher_records(uuid,uuid),private.teacher_attendance(uuid,uuid,date),public.teacher_attendance(uuid,uuid,date),private.save_teacher_plan(uuid,uuid,uuid,bigint,jsonb,uuid),public.save_teacher_plan(uuid,uuid,uuid,bigint,jsonb,uuid) from public,anon,authenticated;
grant execute on function private.teacher_records(uuid,uuid),public.teacher_records(uuid,uuid),private.teacher_attendance(uuid,uuid,date),public.teacher_attendance(uuid,uuid,date),private.save_teacher_plan(uuid,uuid,uuid,bigint,jsonb,uuid),public.save_teacher_plan(uuid,uuid,uuid,bigint,jsonb,uuid) to authenticated;
