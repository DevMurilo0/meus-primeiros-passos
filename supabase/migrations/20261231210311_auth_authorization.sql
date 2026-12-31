-- Stage 3. MPP only. No Auth metadata is an authority; all identities come from auth.uid().
-- Definer lookups need the existing table owner to avoid recursive RLS. They return
-- booleans or explicit projections, use a fixed empty search_path, and are not Data API endpoints.
create function private.today() returns date language sql stable set search_path='' as $$
 select (now() at time zone 'America/Recife')::date
$$;
create function private.is_active_role(wanted text) returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(
   select 1 from private.account_roles r where r.user_id=auth.uid()
   and r.role=wanted and r.active and r.revoked_at is null)
$$;
create function private.teacher_scope(c uuid, s uuid default null, d1 date default null,
 d2 date default null, capability text default null) returns boolean
language sql stable security definer set search_path='' as $$
 select private.is_active_role('teacher') and exists(
 select 1 from public.teachers t join public.teacher_class_assignments a on a.teacher_id=t.id
 where t.user_id=auth.uid() and t.status='active' and a.class_id=c and a.active
 and private.today()>=a.starts_on and private.today()<a.ends_on
 and (d1 is null or d1>=a.starts_on) and (d2 is null or d2<a.ends_on)
 and (s is null or exists(select 1 from public.class_subjects cs where cs.id=s and cs.class_id=c
   and (a.all_subjects or exists(select 1 from public.teacher_subject_assignments sa
     where sa.teacher_class_assignment_id=a.id and sa.class_subject_id=s and sa.class_id=c))))
 and (capability is null or case capability when 'students' then a.can_manage_students
   when 'attendance' then a.can_record_attendance when 'notes' then a.can_edit_notes else false end))
$$;
create function private.is_linked_student(s uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.students st where st.id=s and st.status='active')
 and (
 (private.is_active_role('guardian') and exists(
 select 1 from private.guardians g join private.student_guardians sg on sg.guardian_id=g.id
 where g.user_id=auth.uid() and g.status='active' and sg.student_id=s and sg.access_status='verified'
 and sg.verified_at is not null and sg.revoked_at is null and sg.effective_from<=private.today()
 and (sg.effective_to is null or private.today()<sg.effective_to)))
 or (private.is_active_role('student') and exists(select 1 from private.student_accounts a
 where a.student_id=s and a.user_id=auth.uid() and a.active and a.verified_at is not null)))
$$;
-- Historical-year access awaits school approval; no implicit grant to prior years.
create function private.family_enrollment(e uuid, d date default null) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.enrollments n join public.academic_years y on y.id=n.academic_year_id
 where n.id=e and private.is_linked_student(n.student_id)
 and y.year=extract(year from private.today()) and (d is null or d>=n.starts_on and d<n.ends_on))
$$;
create function private.family_class(c uuid, y uuid, d1 date default null, d2 date default null)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.enrollments e where e.academic_year_id=y
 and (c is null or e.class_id=c) and private.family_enrollment(e.id)
 and (d1 is null or e.ends_on>d1) and (d2 is null or e.starts_on<=d2))
$$;
create function private.teacher_enrollment(e uuid, capability text default null) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.enrollments n
 join public.teacher_class_assignments a on a.class_id=n.class_id
 join public.teachers t on t.id=a.teacher_id
 where n.id=e and t.user_id=auth.uid() and t.status='active' and a.active
 and private.is_active_role('teacher') and private.today()>=a.starts_on and private.today()<a.ends_on
 and n.starts_on<a.ends_on and n.ends_on>a.starts_on
 and (capability is null or case capability when 'students' then a.can_manage_students
 when 'notes' then a.can_edit_notes else false end))
$$;
create function private.can_read_enrollment(e uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select private.is_active_role('direction') or private.teacher_enrollment(e) or private.family_enrollment(e)
$$;
create function private.can_manage_enrollment(e uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select private.is_active_role('direction') or private.teacher_enrollment(e,'students')
$$;
-- The grade belongs to the intersection of the term and enrollment, entirely
-- within one currently valid teacher assignment. Partial coverage is denied.
create function private.teacher_grade_scope(e uuid, term uuid, subject uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.enrollments n join public.terms t on t.academic_year_id=n.academic_year_id
 where n.id=e and t.id=term and n.starts_on<=t.ends_on and n.ends_on>t.starts_on
 and private.teacher_scope(n.class_id,subject,greatest(n.starts_on,t.starts_on),least(n.ends_on-1,t.ends_on)))
$$;
create function private.can_record_grade(e uuid, term uuid, subject uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.enrollments n join public.terms t on t.academic_year_id=n.academic_year_id
 join public.academic_years y on y.id=n.academic_year_id
 join public.classes cl on cl.id=n.class_id
 join public.class_subjects cs on cs.class_id=n.class_id and cs.academic_year_id=n.academic_year_id
 where n.id=e and t.id=term and cs.id=subject and cl.status='active' and t.status='open' and y.status='open'
 and (private.is_active_role('direction') or private.teacher_grade_scope(e,term,subject)))
$$;
create function private.can_record_attendance(c uuid, d date) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.classes cl join public.academic_years y on y.id=cl.academic_year_id
 join public.terms t on t.academic_year_id=y.id
 where cl.id=c and cl.status='active' and y.status='open' and t.status='open' and d between t.starts_on and t.ends_on
 and d<=private.today() and (private.is_active_role('direction') or private.teacher_scope(c,null,d,d,'attendance')))
$$;
create function private.allowed_role(wanted text) returns boolean
language sql stable security definer set search_path='' as $$
 select private.is_active_role(wanted) and case wanted
 when 'direction' then true
 when 'teacher' then exists(select 1 from public.teachers t join public.teacher_class_assignments a on a.teacher_id=t.id
 where t.user_id=auth.uid() and t.status='active' and a.active and private.today()>=a.starts_on and private.today()<a.ends_on)
 when 'guardian' then exists(select 1 from private.guardians g join private.student_guardians sg on sg.guardian_id=g.id
 join public.students st on st.id=sg.student_id
 where g.user_id=auth.uid() and g.status='active' and st.status='active' and sg.access_status='verified'
 and sg.verified_at is not null and sg.revoked_at is null and sg.effective_from<=private.today()
 and (sg.effective_to is null or private.today()<sg.effective_to))
 when 'student' then exists(select 1 from private.student_accounts sa join public.students st on st.id=sa.student_id
 where sa.user_id=auth.uid() and sa.active and sa.verified_at is not null and st.status='active')
 else false end
$$;
create function private.has_school_access() returns boolean
language sql stable security definer set search_path='' as $$
 select private.allowed_role('direction') or private.allowed_role('teacher')
 or private.allowed_role('guardian') or private.allowed_role('student')
$$;
create function private.read_class(c uuid,y uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select private.is_active_role('direction') or private.teacher_scope(c) or private.family_class(c,y)
$$;
create function private.read_year(y uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select private.is_active_role('direction') or exists(select 1 from public.classes c
 where c.academic_year_id=y and private.read_class(c.id,y))
$$;
create function private.read_student(s uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select private.is_active_role('direction') or private.is_linked_student(s)
 or exists(select 1 from public.enrollments e where e.student_id=s and private.teacher_enrollment(e.id))
$$;
create function private.owns_teacher(t uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select private.allowed_role('teacher') and exists(select 1 from public.teachers x where x.id=t and x.user_id=auth.uid())
$$;
create function private.read_assignment_link(a uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select private.is_active_role('direction') or exists(select 1 from public.teacher_class_assignments x
 where x.id=a and x.active and private.today()>=x.starts_on and private.today()<x.ends_on and private.owns_teacher(x.teacher_id))
$$;
create function private.read_annual(s uuid,y uuid,sub uuid,published boolean) returns boolean
language sql stable security definer set search_path='' as $$
 select private.is_active_role('direction')
 or (published and exists(select 1 from public.enrollments e where e.student_id=s and e.academic_year_id=y and private.family_enrollment(e.id)))
 or (exists(select 1 from public.term_grades g join public.enrollments e on e.id=g.enrollment_id
 join public.class_subjects cs on cs.id=g.class_subject_id where e.student_id=s and e.academic_year_id=y and cs.subject_id=sub
 and private.teacher_grade_scope(e.id,g.term_id,g.class_subject_id))
 and not exists(select 1 from public.term_grades g join public.enrollments e on e.id=g.enrollment_id
 join public.class_subjects cs on cs.id=g.class_subject_id where e.student_id=s and e.academic_year_id=y and cs.subject_id=sub
 and not private.teacher_grade_scope(e.id,g.term_id,g.class_subject_id)))
$$;
create function private.read_session(s uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.attendance_sessions x where x.id=s and
 (private.is_active_role('direction') or private.teacher_scope(x.class_id,null,x.session_date,x.session_date)
 or (x.status='finalized' and exists(select 1 from public.attendance_records r where r.session_id=x.id
 and private.family_enrollment(r.enrollment_id,x.session_date)))))
$$;
create function private.read_attendance(s uuid,e uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.attendance_sessions x where x.id=s and
 (private.is_active_role('direction') or private.teacher_scope(x.class_id,null,x.session_date,x.session_date)
 or (x.status='finalized' and private.family_enrollment(e,x.session_date))))
$$;
create function private.read_task_status(a uuid,e uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.assignments x where x.id=a and
 (private.is_active_role('direction') or private.teacher_scope(x.class_id,x.class_subject_id,x.due_on,x.due_on)
 or (x.publication_state='published' and private.family_enrollment(e,x.due_on))))
$$;

-- Policies resolve these functions by OID; no USAGE on private for browser roles.
-- Helpers invoked by the policies need EXECUTE, not access to private tables.
revoke execute on all functions in schema private from public,anon,authenticated;
grant execute on function private.today(),private.is_active_role(text),private.has_school_access(),
 private.read_class(uuid,uuid),private.read_year(uuid),private.read_student(uuid),
 private.owns_teacher(uuid),private.read_assignment_link(uuid),private.can_read_enrollment(uuid),
 private.teacher_scope(uuid,uuid,date,date,text),private.teacher_grade_scope(uuid,uuid,uuid),
 private.family_enrollment(uuid,date),private.family_class(uuid,uuid,date,date),
 private.read_annual(uuid,uuid,uuid,boolean),private.read_session(uuid),
 private.read_attendance(uuid,uuid),private.read_task_status(uuid,uuid) to authenticated;

create policy profiles_read on public.profiles for select to authenticated using
 ((select private.is_active_role('direction')) or (id=(select auth.uid()) and (select private.has_school_access())));
create policy teachers_read on public.teachers for select to authenticated using
 ((select private.is_active_role('direction')) or private.owns_teacher(id));
create policy students_read on public.students for select to authenticated using (private.read_student(id));
create policy classes_read on public.classes for select to authenticated using (private.read_class(id,academic_year_id));
create policy years_read on public.academic_years for select to authenticated using (private.read_year(id));
create policy terms_read on public.terms for select to authenticated using (private.read_year(academic_year_id));
create policy rules_read on public.academic_rules for select to authenticated using ((select private.is_active_role('direction')));
create policy levels_read on public.grade_levels for select to authenticated using
 ((select private.is_active_role('direction')) or exists(select 1 from public.classes c where c.grade_level_id=grade_levels.id));
create policy shifts_read on public.shifts for select to authenticated using
 ((select private.is_active_role('direction')) or exists(select 1 from public.classes c where c.shift_id=shifts.id));
create policy subjects_read on public.subjects for select to authenticated using
 ((select private.is_active_role('direction')) or exists(select 1 from public.class_subjects cs where cs.subject_id=subjects.id));
create policy class_subjects_read on public.class_subjects for select to authenticated using
 ((select private.is_active_role('direction')) or private.teacher_scope(class_id,id) or private.family_class(class_id,academic_year_id));
create policy teacher_class_read on public.teacher_class_assignments for select to authenticated using (private.read_assignment_link(id));
create policy teacher_subject_read on public.teacher_subject_assignments for select to authenticated using (private.read_assignment_link(teacher_class_assignment_id));
create policy enrollment_read on public.enrollments for select to authenticated using (private.can_read_enrollment(id));
create policy grades_read on public.term_grades for select to authenticated using
 ((select private.is_active_role('direction')) or private.teacher_grade_scope(enrollment_id,term_id,class_subject_id)
 or (publication_state='published' and private.family_enrollment(enrollment_id)));
create policy annual_read on public.annual_subject_results for select to authenticated using
 (private.read_annual(student_id,academic_year_id,subject_id,publication_state='published'));
create policy sessions_read on public.attendance_sessions for select to authenticated using (private.read_session(id));
create policy records_read on public.attendance_records for select to authenticated using (private.read_attendance(session_id,enrollment_id));
create policy plans_read on public.lesson_plans for select to authenticated using
 ((select private.is_active_role('direction')) or private.teacher_scope(class_id,class_subject_id,plan_date,plan_date));
create policy tasks_read on public.assignments for select to authenticated using
 ((select private.is_active_role('direction')) or private.teacher_scope(class_id,class_subject_id,due_on,due_on)
 or (publication_state='published' and private.family_class(class_id,academic_year_id,due_on,due_on)));
create policy task_status_read on public.assignment_statuses for select to authenticated using (private.read_task_status(assignment_id,enrollment_id));
create policy calendar_read on public.calendar_events for select to authenticated using
 ((select private.is_active_role('direction')) or exists(select 1 from public.classes c
 where c.academic_year_id=calendar_events.academic_year_id AND (calendar_events.class_id is null or c.id=calendar_events.class_id)
 and private.teacher_scope(c.id,null,calendar_events.starts_on,calendar_events.ends_on))
 or (publication_state='published' and private.family_class(class_id,academic_year_id,starts_on,ends_on)));
create policy notices_read on public.announcements for select to authenticated using
 ((select private.is_active_role('direction')) or (publication_state='published' and
 (exists(select 1 from public.classes c where c.academic_year_id=announcements.academic_year_id
 and (announcements.class_id is null or c.id=announcements.class_id) and private.teacher_scope(c.id))
 or private.family_class(class_id,academic_year_id,private.today(),private.today()))));

-- RLS is row security, not column security. Do not expose audit actor IDs or
-- private demographics, or internal plan linkage to family via the shared tables.
-- Explicit projections are required by future Data API consumers (not select=*).
do $$ declare t record; cols text;
begin
 for t in select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE'
 and table_name in ('profiles','teachers','students','grade_levels','shifts','subjects','academic_years','academic_rules','terms','classes','class_subjects',
 'teacher_class_assignments','teacher_subject_assignments','enrollments','term_grades','annual_subject_results','attendance_sessions','attendance_records',
 'lesson_plans','assignments','assignment_statuses','calendar_events','announcements')
 loop
  execute format('revoke all on public.%I from public,anon,authenticated',t.table_name);
  select string_agg(format('%I',column_name),', ' order by ordinal_position) into cols from information_schema.columns
  where table_schema='public' and table_name=t.table_name
  and column_name not in ('created_by','updated_by','published_by','approved_by','checked_by','user_id')
  and not (t.table_name='students' and column_name in ('birth_date','registration_number'))
  and not (t.table_name='assignments' and column_name='lesson_plan_id');
  execute format('grant select (%s) on public.%I to authenticated',cols,t.table_name);
 end loop;
end $$;
-- Private data stay inaccessible to browser roles, including schema USAGE.
revoke all on schema private from public,anon,authenticated;
