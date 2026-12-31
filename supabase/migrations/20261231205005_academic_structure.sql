set search_path = public, extensions, pg_catalog;
create table public.academic_years (
 id uuid primary key default gen_random_uuid(), year integer not null unique check(year between 1 and 9999),
 starts_on date not null, ends_on date not null,
 status text not null default 'draft' check(status in ('draft','open','closed')),
 timezone text not null default 'America/Recife' check(timezone='America/Recife'),
 check(ends_on>=starts_on)
);
create table public.academic_rules (
 id uuid primary key default gen_random_uuid(), academic_year_id uuid not null references public.academic_years(id) on delete restrict,
 version bigint not null check(version>0), activity_weight numeric, exam_weight numeric,
 grade_minimum numeric, attendance_minimum numeric, rounding_policy text,
 status text not null default 'draft' check(status in ('draft','approved')),
 unique(academic_year_id,version), unique(id,academic_year_id),
 check(activity_weight is null or activity_weight between 0 and 1),
 check(exam_weight is null or exam_weight between 0 and 1),
 check(grade_minimum is null or grade_minimum between 0 and 10),
 check(attendance_minimum is null or attendance_minimum between 0 and 100),
 check(rounding_policy is null or length(rounding_policy) between 1 and 100),
 check(status<>'approved' or (activity_weight is not null and exam_weight is not null and activity_weight+exam_weight=1 and grade_minimum is not null and attendance_minimum is not null and rounding_policy is not null))
);
create function private.immutable_approved_rule() returns trigger language plpgsql set search_path='' as $$
begin
 if old.status='approved' then raise exception 'approved rules are immutable' using errcode='23514'; end if;
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;
create trigger approved_rule_immutable before update or delete on public.academic_rules for each row execute function private.immutable_approved_rule();

create table public.terms (
 id uuid primary key default gen_random_uuid(), academic_year_id uuid not null references public.academic_years(id) on delete restrict,
 number smallint not null check(number between 1 and 4), starts_on date not null, ends_on date not null,
 status text not null default 'draft' check(status in ('draft','open','closed')),
 unique(academic_year_id,number), unique(id,academic_year_id), check(ends_on>=starts_on),
 exclude using gist(academic_year_id with =, daterange(starts_on,ends_on,'[]') with &&)
);
create table public.classes (
 id uuid primary key default gen_random_uuid(), academic_year_id uuid not null references public.academic_years(id) on delete restrict,
 grade_level_id uuid not null references public.grade_levels(id) on delete restrict,
 shift_id uuid not null references public.shifts(id) on delete restrict,
 name text not null check(length(btrim(name)) between 1 and 120),
 status text not null default 'active' check(status in ('active','archived')),
 unique(id,academic_year_id)
);
create unique index classes_year_name_unique on public.classes(academic_year_id,lower(btrim(name)));
create table public.class_subjects (
 id uuid primary key default gen_random_uuid(), class_id uuid not null, academic_year_id uuid not null,
 subject_id uuid not null references public.subjects(id) on delete restrict,
 foreign key(class_id,academic_year_id) references public.classes(id,academic_year_id) on delete restrict,
 unique(class_id,subject_id), unique(id,class_id), unique(id,class_id,academic_year_id)
);
create table public.teacher_class_assignments (
 id uuid primary key default gen_random_uuid(), teacher_id uuid not null references public.teachers(id) on delete restrict,
 class_id uuid not null references public.classes(id) on delete restrict,
 starts_on date not null, ends_on date not null, active boolean not null default false,
 can_manage_students boolean not null default false, can_record_attendance boolean not null default false,
 can_edit_notes boolean not null default false, all_subjects boolean not null default false,
 unique(id,class_id), check(ends_on>starts_on),
 exclude using gist(teacher_id with =,class_id with =,daterange(starts_on,ends_on,'[)') with &&)
);
create table public.teacher_subject_assignments (
 teacher_class_assignment_id uuid not null,class_subject_id uuid not null,class_id uuid not null,
 primary key(teacher_class_assignment_id,class_subject_id),
 foreign key(teacher_class_assignment_id,class_id) references public.teacher_class_assignments(id,class_id) on delete restrict,
 foreign key(class_subject_id,class_id) references public.class_subjects(id,class_id) on delete restrict
);
create table public.enrollments (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references public.students(id) on delete restrict,
 class_id uuid not null, academic_year_id uuid not null, starts_on date not null, ends_on date not null,
 status text not null default 'active' check(status in ('active','ended','transferred','archived')),
 call_number integer check(call_number>0),
 foreign key(class_id,academic_year_id) references public.classes(id,academic_year_id) on delete restrict,
 unique(id,class_id,academic_year_id), unique(id,student_id,academic_year_id),check(ends_on>starts_on),
 exclude using gist(student_id with =,academic_year_id with =,daterange(starts_on,ends_on,'[)') with &&),
 exclude using gist(class_id with =,call_number with =,daterange(starts_on,ends_on,'[)') with &&) where(call_number is not null)
);
alter table private.audit_events add foreign key(academic_year_id) references public.academic_years(id) on delete restrict,
 add foreign key(class_id,academic_year_id) references public.classes(id,academic_year_id) on delete restrict,
 add check(class_id is null or academic_year_id is not null);

create function private.check_year_interval() returns trigger language plpgsql set search_path='' as $$
declare y public.academic_years; yid uuid; last_date date;
begin
 if tg_table_name='teacher_class_assignments' then
   select academic_year_id into yid from public.classes where id=new.class_id for share;
 else yid:=new.academic_year_id; end if;
 select * into y from public.academic_years where id=yid for share;
 last_date:=new.ends_on;
 if tg_table_name in ('enrollments','teacher_class_assignments') then last_date:=last_date-1; end if;
 if not found or new.starts_on<y.starts_on or last_date>y.ends_on then raise exception 'interval outside academic year' using errcode='23514'; end if;
 return new;
end $$;
create trigger term_year before insert or update on public.terms for each row execute function private.check_year_interval();
create trigger enrollment_year before insert or update on public.enrollments for each row execute function private.check_year_interval();
create trigger teacher_year before insert or update on public.teacher_class_assignments for each row execute function private.check_year_interval();

create function private.has_approved_rule(y uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select 1 from public.academic_rules where academic_year_id=y and status='approved')
$$;
create function private.check_year_status() returns trigger language plpgsql set search_path='' as $$
begin
 if new.status in ('open','closed') and (select count(*) from public.terms where academic_year_id=new.id)<>4 then
  raise exception 'four periods required' using errcode='23514';
 end if;
 if new.status='closed' and not private.has_approved_rule(new.id) then raise exception 'approved academic rule required' using errcode='23514'; end if;
 if tg_op='UPDATE' and (new.starts_on,new.ends_on,new.year) is distinct from (old.starts_on,old.ends_on,old.year)
   and (exists(select 1 from public.terms where academic_year_id=old.id) or exists(select 1 from public.classes where academic_year_id=old.id))
 then raise exception 'calendar already referenced; reviewed change required' using errcode='23514'; end if;
 return new;
end $$;
create trigger year_status before insert or update on public.academic_years for each row execute function private.check_year_status();
create function private.check_term_status() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='DELETE' then
   if (select status from public.academic_years where id=old.academic_year_id for update)<>'draft' then raise exception 'active calendar cannot lose a period' using errcode='23514'; end if;
   return old;
 end if;
 if tg_op='UPDATE' and (new.id,new.academic_year_id,new.number) is distinct from (old.id,old.academic_year_id,old.number) then raise exception 'period identity is immutable' using errcode='23514'; end if;
 if new.status='closed' and not private.has_approved_rule(new.academic_year_id) then raise exception 'approved academic rule required' using errcode='23514'; end if;
 return new;
end $$;
create trigger term_status before insert or update or delete on public.terms for each row execute function private.check_term_status();

select private.secure_new_table('public.academic_years',true);
select private.secure_new_table('public.academic_rules',true);
select private.secure_new_table('public.terms',true);
select private.secure_new_table('public.classes',true);
select private.secure_new_table('public.class_subjects',true);
select private.secure_new_table('public.teacher_class_assignments',true);
select private.secure_new_table('public.teacher_subject_assignments',true);
select private.secure_new_table('public.enrollments',true);
create index on public.classes(academic_year_id,shift_id,grade_level_id);
create index on public.classes(grade_level_id);
create index on public.classes(shift_id);
create index on public.class_subjects(class_id,academic_year_id);
create index on public.class_subjects(subject_id);
create index on public.teacher_class_assignments(teacher_id,class_id);
create index on public.teacher_class_assignments(class_id,teacher_id);
create index on public.teacher_subject_assignments(teacher_class_assignment_id,class_id);
create index on public.teacher_subject_assignments(class_subject_id,class_id);
create index on public.enrollments(student_id,academic_year_id,starts_on);
create index on public.enrollments(class_id,starts_on,ends_on);
create index on public.enrollments(class_id,academic_year_id);
create index on public.enrollments(academic_year_id);
create index on private.audit_events(academic_year_id);
create index on private.audit_events(class_id,academic_year_id);
