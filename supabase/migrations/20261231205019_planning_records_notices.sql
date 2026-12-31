set search_path = public, extensions, pg_catalog;
create table public.lesson_plans (
 id uuid primary key default gen_random_uuid(), class_id uuid not null, academic_year_id uuid not null, term_id uuid not null,
 class_subject_id uuid, plan_date date not null, title text not null check(length(btrim(title)) between 1 and 200),
 description text, kind text not null check(length(kind) between 1 and 80), duration_minutes integer check(duration_minutes>0),
 objectives text, materials text, procedure text, assessment text, homework text, notes text, outcome text,
 status text not null default 'planned' check(status in ('planned','completed')), owner_teacher_id uuid not null references public.teachers(id) on delete restrict,
 foreign key(class_id,academic_year_id) references public.classes(id,academic_year_id) on delete restrict,
 foreign key(term_id,academic_year_id) references public.terms(id,academic_year_id) on delete restrict,
 foreign key(class_subject_id,class_id,academic_year_id) references public.class_subjects(id,class_id,academic_year_id) on delete restrict,
 unique(id,class_id,academic_year_id,term_id),
 check(length(description)<=10000 and length(objectives)<=10000 and length(materials)<=10000 and length(procedure)<=10000 and length(assessment)<=10000 and length(homework)<=10000 and length(notes)<=10000 and length(outcome)<=10000)
);
create table public.assignments (
 id uuid primary key default gen_random_uuid(), class_id uuid not null, academic_year_id uuid not null, term_id uuid not null,
 class_subject_id uuid, lesson_plan_id uuid, title text not null check(length(btrim(title)) between 1 and 200),
 instructions text not null check(length(instructions)<=10000), due_on date not null,
 publication_state text not null default 'draft' check(publication_state in ('draft','published')), published_at timestamptz,
 foreign key(class_id,academic_year_id) references public.classes(id,academic_year_id) on delete restrict,
 foreign key(term_id,academic_year_id) references public.terms(id,academic_year_id) on delete restrict,
 foreign key(class_subject_id,class_id,academic_year_id) references public.class_subjects(id,class_id,academic_year_id) on delete restrict,
 foreign key(lesson_plan_id,class_id,academic_year_id,term_id) references public.lesson_plans(id,class_id,academic_year_id,term_id) on delete restrict,
 unique(id,class_id,academic_year_id),
 check((publication_state='published')=(published_at is not null))
);
create table public.assignment_statuses (
 assignment_id uuid not null,enrollment_id uuid not null,class_id uuid not null,academic_year_id uuid not null,
 status text not null default 'pending' check(status in ('pending','completed')), checked_at timestamptz, checked_by uuid references public.profiles(id) on delete restrict,
 primary key(assignment_id,enrollment_id),
 foreign key(assignment_id,class_id,academic_year_id) references public.assignments(id,class_id,academic_year_id) on delete restrict,
 foreign key(enrollment_id,class_id,academic_year_id) references public.enrollments(id,class_id,academic_year_id) on delete restrict,
 check((checked_at is null)=(checked_by is null))
);
create table public.calendar_events (
 id uuid primary key default gen_random_uuid(), academic_year_id uuid not null references public.academic_years(id) on delete restrict,
 term_id uuid, class_id uuid, starts_on date not null, ends_on date not null, type text not null check(type in ('school_day','holiday','event')),
 title text not null check(length(btrim(title)) between 1 and 200), description text check(length(description)<=10000),
 publication_state text not null default 'draft' check(publication_state in ('draft','published')),
 foreign key(term_id,academic_year_id) references public.terms(id,academic_year_id) on delete restrict,
 foreign key(class_id,academic_year_id) references public.classes(id,academic_year_id) on delete restrict,
 check(ends_on>=starts_on)
);
create table public.announcements (
 id uuid primary key default gen_random_uuid(), academic_year_id uuid not null references public.academic_years(id) on delete restrict,
 class_id uuid, title text not null check(length(btrim(title)) between 1 and 200), body text not null check(length(body) between 1 and 10000),
 category text not null check(length(category) between 1 and 80),
 publication_state text not null default 'draft' check(publication_state in ('draft','published')), published_at timestamptz,
 foreign key(class_id,academic_year_id) references public.classes(id,academic_year_id) on delete restrict,
 check((publication_state='published')=(published_at is not null))
);
create table private.student_notes (
 id uuid primary key default gen_random_uuid(), student_id uuid not null, enrollment_id uuid not null, academic_year_id uuid not null, term_id uuid,
 author_id uuid not null references public.profiles(id) on delete restrict, category text not null check(category in ('observation','support')),
 body text not null check(length(btrim(body)) between 1 and 10000), version bigint not null default 1 check(version>0),
 foreign key(enrollment_id,student_id,academic_year_id) references public.enrollments(id,student_id,academic_year_id) on delete restrict,
 foreign key(term_id,academic_year_id) references public.terms(id,academic_year_id) on delete restrict
);
create function private.check_planning_dates() returns trigger language plpgsql set search_path='' as $$
declare t public.terms; y public.academic_years; d1 date; d2 date;
begin
 if tg_table_name='lesson_plans' then d1:=new.plan_date;d2:=d1;
 elsif tg_table_name='assignments' then d1:=new.due_on;d2:=d1;
 else d1:=new.starts_on;d2:=new.ends_on;end if;
 select * into y from public.academic_years where id=new.academic_year_id for share;
 if y.id is null or d1<y.starts_on or d2>y.ends_on then raise exception 'date outside academic year' using errcode='23514'; end if;
 if new.term_id is not null then
  select * into t from public.terms where id=new.term_id for share;
  if t.id is null or d1<t.starts_on or d2>t.ends_on then raise exception 'date outside term' using errcode='23514'; end if;
 end if;
 if tg_table_name in ('lesson_plans','assignments') then
  if new.class_subject_id is null and private.numeric_class(new.class_id) then raise exception 'subject required for elementary class' using errcode='23514'; end if;
  if tg_table_name='assignments' then
   if new.lesson_plan_id is not null and not exists(select 1 from public.lesson_plans where id=new.lesson_plan_id and class_subject_id is not distinct from new.class_subject_id) then raise exception 'assignment subject differs from plan' using errcode='23514'; end if;
  end if;
 end if;
 return new;
end $$;
create trigger plan_dates before insert or update on public.lesson_plans for each row execute function private.check_planning_dates();
create trigger assignment_dates before insert or update on public.assignments for each row execute function private.check_planning_dates();
create trigger calendar_dates before insert or update on public.calendar_events for each row execute function private.check_planning_dates();
create function private.check_assignment_status() returns trigger language plpgsql set search_path='' as $$
declare a public.assignments; e public.enrollments;
begin
 select * into a from public.assignments where id=new.assignment_id for share;
 select * into e from public.enrollments where id=new.enrollment_id for share;
 if a.id is null or e.id is null or not(a.due_on<@daterange(e.starts_on,e.ends_on,'[)')) then raise exception 'assignment enrollment not eligible' using errcode='23514';end if;
 return new;
end $$;
create trigger assignment_status_scope before insert or update on public.assignment_statuses for each row execute function private.check_assignment_status();
create function private.check_note_term() returns trigger language plpgsql set search_path='' as $$
declare e public.enrollments; t public.terms;
begin
 if new.term_id is not null then
 select * into e from public.enrollments where id=new.enrollment_id for share;
 select * into t from public.terms where id=new.term_id for share;
 if e.id is null or t.id is null or not(daterange(e.starts_on,e.ends_on,'[)') && daterange(t.starts_on,t.ends_on,'[]')) then raise exception 'note outside enrollment period' using errcode='23514'; end if;
 end if;
 return new;
end $$;
create trigger note_term before insert or update on private.student_notes for each row execute function private.check_note_term();

-- Prevent parent date/scope edits from silently invalidating historical records.
create function private.protect_term_dates() returns trigger language plpgsql set search_path='' as $$
begin
 if (new.starts_on,new.ends_on) is distinct from (old.starts_on,old.ends_on) and
 (exists(select 1 from public.term_grades where term_id=old.id) or exists(select 1 from public.attendance_sessions where term_id=old.id) or
 exists(select 1 from public.lesson_plans where term_id=old.id) or exists(select 1 from public.assignments where term_id=old.id) or
 exists(select 1 from public.calendar_events where term_id=old.id) or exists(select 1 from private.student_notes where term_id=old.id))
 then raise exception 'period has records; reviewed calendar change required' using errcode='23514'; end if;
 return new;
end $$;
create trigger term_history before update on public.terms for each row execute function private.protect_term_dates();
create function private.protect_enrollment_history() returns trigger language plpgsql set search_path='' as $$
begin
 if (new.student_id,new.class_id,new.academic_year_id,new.starts_on) is distinct from (old.student_id,old.class_id,old.academic_year_id,old.starts_on) then raise exception 'enrollment identity cannot be reassigned' using errcode='23514'; end if;
 if new.ends_on<>old.ends_on and (
 exists(select 1 from public.attendance_records r join public.attendance_sessions s on s.id=r.session_id where r.enrollment_id=old.id and s.session_date>=new.ends_on)
 or exists(select 1 from public.term_grades g join public.terms t on t.id=g.term_id where g.enrollment_id=old.id and t.starts_on>=new.ends_on)
 or exists(select 1 from private.student_notes n join public.terms t on t.id=n.term_id where n.enrollment_id=old.id and t.starts_on>=new.ends_on)
 or exists(select 1 from public.assignment_statuses st join public.assignments a on a.id=st.assignment_id where st.enrollment_id=old.id and a.due_on>=new.ends_on))
 then raise exception 'enrollment end would orphan historical record' using errcode='23514'; end if;
 return new;
end $$;
create trigger enrollment_history before update on public.enrollments for each row execute function private.protect_enrollment_history();
create function private.check_attendance_calendar() returns trigger language plpgsql set search_path='' as $$
begin
 -- Drafts can be prepared; finalization requires an explicitly published school day and no published holiday.
 if new.status='finalized' and (
 not exists(select 1 from public.calendar_events where academic_year_id=new.academic_year_id and (class_id is null or class_id=new.class_id) and new.session_date between starts_on and ends_on and type='school_day' and publication_state='published')
 or exists(select 1 from public.calendar_events where academic_year_id=new.academic_year_id and (class_id is null or class_id=new.class_id) and new.session_date between starts_on and ends_on and type='holiday' and publication_state='published'))
 then raise exception 'date is not an authorized school day' using errcode='23514'; end if;
 return new;
end $$;
create trigger attendance_calendar before insert or update on public.attendance_sessions for each row execute function private.check_attendance_calendar();
select private.secure_new_table('public.lesson_plans',true);
select private.secure_new_table('public.assignments',true);
select private.secure_new_table('public.assignment_statuses',true);
select private.secure_new_table('public.calendar_events',true);
select private.secure_new_table('public.announcements',true);
select private.secure_new_table('private.student_notes',false);
create index on public.lesson_plans(class_id,term_id,plan_date);
create index on public.lesson_plans(class_id,academic_year_id);
create index on public.lesson_plans(term_id,academic_year_id);
create index on public.lesson_plans(class_subject_id,class_id,academic_year_id);
create index on public.lesson_plans(owner_teacher_id);
create index on public.assignments(class_id,term_id,due_on);
create index on public.assignments(class_id,academic_year_id);
create index on public.assignments(term_id,academic_year_id);
create index on public.assignments(class_subject_id,class_id,academic_year_id);
create index on public.assignments(lesson_plan_id,class_id,academic_year_id,term_id);
create index on public.assignment_statuses(assignment_id,class_id,academic_year_id);
create index on public.assignment_statuses(enrollment_id,assignment_id);
create index on public.assignment_statuses(enrollment_id,class_id,academic_year_id);
create index on public.assignment_statuses(checked_by);
create index on public.calendar_events(academic_year_id,starts_on);
create index on public.calendar_events(term_id,academic_year_id);
create index on public.calendar_events(class_id,academic_year_id);
create index on public.announcements(class_id,published_at);
create index on public.announcements(class_id,academic_year_id);
create index on public.announcements(academic_year_id);
create index on private.student_notes(enrollment_id,created_at);
create index on private.student_notes(enrollment_id,student_id,academic_year_id);
create index on private.student_notes(term_id,academic_year_id);
create index on private.student_notes(author_id);
-- Explicit privilege verification: no policy and no write permissions are provided.
revoke execute on all functions in schema private from public,anon,authenticated;
revoke all on schema private from public,anon,authenticated;

-- Preserve scope in dependent rows; changes to classification with existing records
-- require a reviewed migration, not edits of historical catalog keys.
create function private.protect_class_scope() returns trigger language plpgsql set search_path='' as $$
begin
 if (new.academic_year_id,new.grade_level_id) is distinct from (old.academic_year_id,old.grade_level_id) and
 (exists(select 1 from public.enrollments where class_id=old.id) or exists(select 1 from public.teacher_class_assignments where class_id=old.id)
 or exists(select 1 from public.class_subjects where class_id=old.id) or exists(select 1 from public.lesson_plans where class_id=old.id))
 then raise exception 'class scope already referenced' using errcode='23514'; end if;
 return new;
end $$;
create trigger class_scope before update on public.classes for each row execute function private.protect_class_scope();
create function private.protect_grade_level() returns trigger language plpgsql set search_path='' as $$
begin
 if (new.evaluation_mode,new.education_stage) is distinct from (old.evaluation_mode,old.education_stage)
 and exists(select 1 from public.classes where grade_level_id=old.id)
 then raise exception 'grade level used in class' using errcode='23514'; end if;
 return new;
end $$;
create trigger grade_level_scope before update on public.grade_levels for each row execute function private.protect_grade_level();

create function private.protect_record_scope() returns trigger language plpgsql set search_path='' as $$
begin
 if (new.session_id,new.enrollment_id,new.class_id,new.academic_year_id) is distinct from (old.session_id,old.enrollment_id,old.class_id,old.academic_year_id)
 then raise exception 'attendance record scope is immutable' using errcode='23514';end if;
 return new;
end $$;
create trigger attendance_scope before update on public.attendance_records for each row execute function private.protect_record_scope();
create function private.protect_justification_scope() returns trigger language plpgsql set search_path='' as $$
declare sid uuid;
begin
 if tg_op='UPDATE' and (new.session_id,new.enrollment_id) is distinct from (old.session_id,old.enrollment_id) then raise exception 'justification scope is immutable' using errcode='23514'; end if;
 if tg_op='DELETE' then sid:=old.session_id; else sid:=new.session_id; end if;
 if (select status from public.attendance_sessions where id=sid for update)='finalized' then raise exception 'reopen call before changing justification' using errcode='23514'; end if;
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;
create trigger justification_scope before insert or update or delete on private.attendance_justifications for each row execute function private.protect_justification_scope();
revoke execute on all functions in schema private from public,anon,authenticated;
