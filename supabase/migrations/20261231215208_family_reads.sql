-- Stage 6: family read-only projections. No new publication or write operation.
-- Explicit selected role narrows multi-role accounts; identity always auth.uid().
create function private.family_role_link(s uuid,wanted text) returns boolean
language sql stable security definer set search_path='' as $$
 select private.is_linked_student(s) and case wanted
 when 'guardian' then private.is_active_role('guardian') and exists(
  select 1 from private.guardians g join private.student_guardians l on l.guardian_id=g.id
  where g.user_id=auth.uid() and g.status='active' and l.student_id=s
   and l.access_status='verified' and l.verified_at is not null and l.revoked_at is null
   and l.effective_from<=private.today() and (l.effective_to is null or private.today()<l.effective_to))
 when 'student' then private.is_active_role('student') and exists(
  select 1 from private.student_accounts a where a.user_id=auth.uid() and a.student_id=s
   and a.active and a.verified_at is not null)
 else false end;
$$;
create function private.get_family_students(wanted text)
returns table(id uuid,full_name text)
language sql stable security definer set search_path='' as $$
 select s.id,s.full_name from public.students s
 where private.family_role_link(s.id,wanted) order by s.full_name,s.id;
$$;
create function public.get_family_students(wanted text)
returns table(id uuid,full_name text) language sql stable security invoker set search_path='' begin atomic
 select * from private.get_family_students(wanted);
end;

-- Current civil year only, as in family_enrollment. A linked student without a
-- current-year enrollment can open an empty portal. Past-year data stays blocked.
-- The eligible set pins every projection to the selected student's own enrollment.
create function private.get_family_summary(s uuid,wanted text,wanted_term uuid default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare answer jsonb;
begin
 if not coalesce(private.family_role_link(s,wanted),false) then
  raise exception 'family access denied' using errcode='42501';
 end if;
 if wanted_term is not null and not exists(
  select 1 from public.terms t join public.enrollments e on e.academic_year_id=t.academic_year_id
   where t.id=wanted_term and e.student_id=s and private.family_enrollment(e.id)
    and e.starts_on<=t.ends_on and e.ends_on>t.starts_on) then
  raise exception 'family term access denied' using errcode='42501';
 end if;
 with eligible as materialized (
  select e.id,e.class_id,e.academic_year_id,e.starts_on,e.ends_on,c.name as class_name,
    gl.label as grade_label,gl.evaluation_mode
  from public.enrollments e join public.classes c on c.id=e.class_id
  join public.grade_levels gl on gl.id=c.grade_level_id
  where e.student_id=s and private.family_enrollment(e.id)
 )
 select jsonb_build_object(
  'student_id',s,'year',extract(year from private.today())::integer,
  'enrollments',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
   select id,class_name,grade_label,evaluation_mode,starts_on,ends_on from eligible order by starts_on,id) x),
  'terms',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
   select t.id,t.number,t.starts_on,t.ends_on from public.terms t
   where exists(select 1 from eligible e where e.academic_year_id=t.academic_year_id and e.starts_on<=t.ends_on and e.ends_on>t.starts_on)
   order by t.number,t.id) x),
  'grades',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
   select g.enrollment_id,g.term_id,sub.id as subject_id,sub.label as subject,e.class_name,g.activity_score,g.exam_score
   from public.term_grades g join eligible e on e.id=g.enrollment_id
   join public.class_subjects cs on cs.id=g.class_subject_id join public.subjects sub on sub.id=cs.subject_id
   where g.publication_state='published' and e.evaluation_mode='numeric' and (wanted_term is null or g.term_id=wanted_term)
   order by g.term_id,sub.label,e.starts_on,g.id) x),
  'attendance',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
   select a.enrollment_id,sess.term_id,sess.session_date,e.class_name,a.status
   from public.attendance_records a join eligible e on e.id=a.enrollment_id
   join public.attendance_sessions sess on sess.id=a.session_id
   where sess.status='finalized' and (wanted_term is null or sess.term_id=wanted_term) and sess.session_date>=e.starts_on and sess.session_date<e.ends_on
   order by sess.session_date,a.enrollment_id) x),
  'annual',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
   select sub.id as subject_id,sub.label as subject,r.final_score,r.outcome from public.annual_subject_results r
   join public.subjects sub on sub.id=r.subject_id
   where r.student_id=s and r.publication_state='published' and exists(
    select 1 from eligible e where e.academic_year_id=r.academic_year_id and e.evaluation_mode='numeric')
   order by sub.label,r.id) x),
  'tasks',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
   select a.id,e.id as enrollment_id,a.term_id,sub.label as subject,e.class_name,a.title,a.instructions,a.due_on,st.status
   from public.assignments a join eligible e on e.class_id=a.class_id and e.academic_year_id=a.academic_year_id
    and a.due_on>=e.starts_on and a.due_on<e.ends_on
   left join public.class_subjects cs on cs.id=a.class_subject_id
   left join public.subjects sub on sub.id=cs.subject_id
   left join public.assignment_statuses st on st.assignment_id=a.id and st.enrollment_id=e.id
   where a.publication_state='published' and (wanted_term is null or a.term_id=wanted_term) order by a.due_on,a.id,e.id) x),
  'notices',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
   select a.id,a.title,a.body,a.category,a.published_at from public.announcements a
   where a.publication_state='published' and exists(select 1 from eligible e
    where e.academic_year_id=a.academic_year_id and (a.class_id is null or a.class_id=e.class_id)
      and private.today()>=e.starts_on and private.today()<e.ends_on)
   order by a.published_at desc,a.id) x),
  'calendar',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
   select a.id,a.title,a.description,a.type,a.starts_on,a.ends_on,a.term_id from public.calendar_events a
   where a.publication_state='published' and exists(select 1 from eligible e
    where e.academic_year_id=a.academic_year_id and (a.class_id is null or a.class_id=e.class_id)
      and e.starts_on<=a.ends_on and e.ends_on>a.starts_on)
   order by a.starts_on,a.id) x)
 ) into answer;
 return answer;
end $$;
create function public.get_family_summary(s uuid,wanted text,wanted_term uuid default null) returns jsonb
language sql stable security invoker set search_path='' begin atomic
 select private.get_family_summary(s,wanted,wanted_term);
end;
revoke execute on function private.family_role_link(uuid,text),private.get_family_students(text),
 public.get_family_students(text),private.get_family_summary(uuid,text,uuid),public.get_family_summary(uuid,text,uuid)
 from public,anon,authenticated;
grant execute on function private.get_family_students(text),public.get_family_students(text),
 private.get_family_summary(uuid,text,uuid),public.get_family_summary(uuid,text,uuid) to authenticated;
