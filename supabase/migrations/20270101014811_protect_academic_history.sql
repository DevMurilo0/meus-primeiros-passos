-- Preserve academic identity without rewriting or deleting any historical row.
-- Unused classes may still be corrected. A curriculum or assignment is already
-- meaningful history, even before a student is enrolled.
create function private.class_has_academic_history(c uuid) returns boolean
language sql volatile security invoker set search_path='' as $$
 select exists(select 1 from public.enrollments where class_id=c)
 or exists(select 1 from public.class_subjects where class_id=c)
 or exists(select 1 from public.teacher_class_assignments where class_id=c)
 or exists(select 1 from public.attendance_sessions where class_id=c)
 or exists(select 1 from public.lesson_plans where class_id=c)
 or exists(select 1 from public.assignments where class_id=c)
 or exists(select 1 from public.calendar_events where class_id=c)
 or exists(select 1 from public.announcements where class_id=c)
$$;

create or replace function private.protect_class_scope() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if (new.academic_year_id,new.grade_level_id) is distinct from (old.academic_year_id,old.grade_level_id) then
  -- Serialize with FK checks and school RPCs locking the class.
  perform 1 from public.classes where id=old.id for update;
  if private.class_has_academic_history(old.id) then
   raise exception 'class grade history is protected' using errcode='23514', constraint='mpp_academic_history';
  end if;
 end if;
 return new;
end $$;

-- Preserve the existing stricter level rule: once any class references
-- a level, create a new catalog entry rather than reinterpret that class.
create or replace function private.protect_grade_level() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if (new.education_stage,new.evaluation_mode) is distinct from (old.education_stage,old.evaluation_mode) then
  perform 1 from public.grade_levels where id=old.id for update;
  if exists(select 1 from public.classes where grade_level_id=old.id) then
   raise exception 'grade level history is protected' using errcode='23514', constraint='mpp_academic_history';
  end if;
 end if;
 return new;
end $$;
revoke execute on function private.class_has_academic_history(uuid),
 private.protect_class_scope(),private.protect_grade_level() from public,anon,authenticated;

-- Match teacher_records: professors see published annual results only;
-- direction retains administrative review access. Family rules unchanged.
create or replace function private.read_annual(s uuid,y uuid,sub uuid,published boolean) returns boolean
language sql stable security definer set search_path='' as $$
 select private.is_active_role('direction')
 or (published and exists(select 1 from public.enrollments e where e.student_id=s and e.academic_year_id=y and private.family_enrollment(e.id)))
 or (published and exists(select 1 from public.term_grades g join public.enrollments e on e.id=g.enrollment_id
 join public.class_subjects cs on cs.id=g.class_subject_id where e.student_id=s and e.academic_year_id=y and cs.subject_id=sub
 and private.teacher_grade_scope(e.id,g.term_id,g.class_subject_id))
 and not exists(select 1 from public.term_grades g join public.enrollments e on e.id=g.enrollment_id
 join public.class_subjects cs on cs.id=g.class_subject_id where e.student_id=s and e.academic_year_id=y and cs.subject_id=sub
 and not private.teacher_grade_scope(e.id,g.term_id,g.class_subject_id)))
$$;
