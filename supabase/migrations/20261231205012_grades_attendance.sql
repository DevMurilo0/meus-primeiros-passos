set search_path = public, extensions, pg_catalog;
create table public.term_grades (
 id uuid primary key default gen_random_uuid(), enrollment_id uuid not null, class_id uuid not null, academic_year_id uuid not null,
 term_id uuid not null, class_subject_id uuid not null,
 activity_score numeric check(activity_score between 0 and 10), exam_score numeric check(exam_score between 0 and 10),
 version bigint not null default 1 check(version>0),
 publication_state text not null default 'draft' check(publication_state in ('draft','published')),
 published_at timestamptz, published_by uuid references public.profiles(id) on delete restrict,
 foreign key(enrollment_id,class_id,academic_year_id) references public.enrollments(id,class_id,academic_year_id) on delete restrict,
 foreign key(term_id,academic_year_id) references public.terms(id,academic_year_id) on delete restrict,
 foreign key(class_subject_id,class_id,academic_year_id) references public.class_subjects(id,class_id,academic_year_id) on delete restrict,
 unique(enrollment_id,term_id,class_subject_id),
 check((publication_state='published' and published_at is not null and published_by is not null and activity_score is not null and exam_score is not null)
 or (publication_state='draft' and published_at is null and published_by is null))
);
create table public.annual_subject_results (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references public.students(id) on delete restrict,
 academic_year_id uuid not null references public.academic_years(id) on delete restrict,
 subject_id uuid not null references public.subjects(id) on delete restrict,
 approved_rule_id uuid not null, final_score numeric check(final_score between 0 and 10),
 outcome text check(length(outcome) between 1 and 100), publication_state text not null default 'draft' check(publication_state in ('draft','published')),
 version bigint not null default 1 check(version>0), approved_by uuid references public.profiles(id) on delete restrict, approved_at timestamptz,
 unique(student_id,academic_year_id,subject_id),
 foreign key(approved_rule_id,academic_year_id) references public.academic_rules(id,academic_year_id) on delete restrict,
 check((approved_at is null)=(approved_by is null)),
 check(publication_state<>'published' or (final_score is not null and outcome is not null and approved_at is not null))
);
create function private.numeric_class(c uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select 1 from public.classes cl join public.grade_levels gl on gl.id=cl.grade_level_id where cl.id=c and gl.evaluation_mode='numeric')
$$;
create function private.check_grade() returns trigger language plpgsql set search_path='' as $$
declare e public.enrollments; t public.terms;
begin
 select * into e from public.enrollments where id=new.enrollment_id for share;
 select * into t from public.terms where id=new.term_id for share;
 if not private.numeric_class(new.class_id) then raise exception 'numeric grades not allowed in this stage' using errcode='23514'; end if;
 if e.id is null or t.id is null or not (daterange(e.starts_on,e.ends_on,'[)') && daterange(t.starts_on,t.ends_on,'[]')) then raise exception 'enrollment outside term' using errcode='23514'; end if;
 if new.publication_state='published' and not private.has_approved_rule(new.academic_year_id) then raise exception 'approved academic rule required' using errcode='23514'; end if;
 return new;
end $$;
create trigger grade_integrity before insert or update on public.term_grades for each row execute function private.check_grade();
create function private.check_annual_result() returns trigger language plpgsql set search_path='' as $$
declare total integer; periods integer;
begin
 if not exists(select 1 from public.academic_rules where id=new.approved_rule_id and academic_year_id=new.academic_year_id and status='approved') then raise exception 'approved academic rule required' using errcode='23514'; end if;
 -- No automatic consolidation of transfers or missing grades. Official calculus is stage 5.
 select count(*),count(distinct g.term_id) into total,periods
 from public.term_grades g join public.enrollments e on e.id=g.enrollment_id
 join public.class_subjects cs on cs.id=g.class_subject_id
 where e.student_id=new.student_id and g.academic_year_id=new.academic_year_id and cs.subject_id=new.subject_id and g.publication_state='published';
 if total<>4 or periods<>4 then raise exception 'four unambiguous published periods required' using errcode='23514'; end if;
 return new;
end $$;
create trigger annual_integrity before insert or update on public.annual_subject_results for each row execute function private.check_annual_result();

create table public.attendance_sessions (
 id uuid primary key default gen_random_uuid(), class_id uuid not null, academic_year_id uuid not null, term_id uuid not null,
 session_date date not null, status text not null default 'draft' check(status in ('draft','finalized')),
 version bigint not null default 1 check(version>0),
 foreign key(class_id,academic_year_id) references public.classes(id,academic_year_id) on delete restrict,
 foreign key(term_id,academic_year_id) references public.terms(id,academic_year_id) on delete restrict,
 unique(class_id,session_date), unique(id,class_id,academic_year_id)
);
create table public.attendance_records (
 session_id uuid not null, enrollment_id uuid not null, class_id uuid not null, academic_year_id uuid not null,
 status text not null check(status in ('present','absent','justified')), version bigint not null default 1 check(version>0),
 primary key(session_id,enrollment_id),
 foreign key(session_id,class_id,academic_year_id) references public.attendance_sessions(id,class_id,academic_year_id) on delete restrict,
 foreign key(enrollment_id,class_id,academic_year_id) references public.enrollments(id,class_id,academic_year_id) on delete restrict
);
create table private.attendance_justifications (
 session_id uuid not null,enrollment_id uuid not null, reason text not null check(length(btrim(reason)) between 1 and 2000),
 recorded_by uuid references public.profiles(id) on delete restrict, recorded_at timestamptz not null default now(),
 primary key(session_id,enrollment_id),
 foreign key(session_id,enrollment_id) references public.attendance_records(session_id,enrollment_id) on delete restrict
);
create function private.check_session() returns trigger language plpgsql set search_path='' as $$
declare t public.terms;
begin
 select * into t from public.terms where id=new.term_id for share;
 if t.id is null or new.session_date not between t.starts_on and t.ends_on or new.session_date>(now() at time zone 'America/Recife')::date then raise exception 'invalid attendance date' using errcode='23514'; end if;
 if tg_op='UPDATE' and (new.class_id,new.academic_year_id,new.term_id,new.session_date) is distinct from (old.class_id,old.academic_year_id,old.term_id,old.session_date) then raise exception 'attendance identity is immutable' using errcode='23514'; end if;
 if new.status='finalized' then
  if not private.has_approved_rule(new.academic_year_id) then raise exception 'approved academic rule required' using errcode='23514'; end if;
  if exists(select 1 from public.enrollments e where e.class_id=new.class_id and new.session_date<@daterange(e.starts_on,e.ends_on,'[)') and not exists(select 1 from public.attendance_records r where r.session_id=new.id and r.enrollment_id=e.id)) then raise exception 'incomplete attendance roster' using errcode='23514'; end if;
 end if;
 return new;
end $$;
create trigger session_integrity before insert or update on public.attendance_sessions for each row execute function private.check_session();
create function private.check_record() returns trigger language plpgsql set search_path='' as $$
declare s public.attendance_sessions; e public.enrollments;
begin
 select * into s from public.attendance_sessions where id=case when tg_op='DELETE' then old.session_id else new.session_id end for update;
 if s.status='finalized' then raise exception 'finalized call must be reopened before correction' using errcode='23514'; end if;
 if tg_op='DELETE' then return old; end if;
 select * into e from public.enrollments where id=new.enrollment_id for share;
 if s.id is null or e.id is null or not (s.session_date<@daterange(e.starts_on,e.ends_on,'[)')) then raise exception 'student not enrolled on attendance date' using errcode='23514'; end if;
 return new;
end $$;
create trigger record_integrity before insert or update or delete on public.attendance_records for each row execute function private.check_record();
-- Deferred to permit correction/removal in one transaction without allowing inconsistent committed rows.
create function private.check_justification() returns trigger language plpgsql set search_path='' as $$
declare sid uuid; eid uuid;
begin
 sid:=case when tg_op='DELETE' then old.session_id else new.session_id end;
 eid:=case when tg_op='DELETE' then old.enrollment_id else new.enrollment_id end;
 if exists(select 1 from private.attendance_justifications j where j.session_id=sid and j.enrollment_id=eid)
 and not exists(select 1 from public.attendance_records r where r.session_id=sid and r.enrollment_id=eid and r.status='justified')
 then raise exception 'justification requires justified status' using errcode='23514'; end if;
 return null;
end $$;
create constraint trigger justification_status after insert or update on private.attendance_justifications deferrable initially deferred for each row execute function private.check_justification();
create constraint trigger record_justification after insert or update on public.attendance_records deferrable initially deferred for each row execute function private.check_justification();

select private.secure_new_table('public.term_grades',true);
select private.secure_new_table('public.annual_subject_results',true);
select private.secure_new_table('public.attendance_sessions',true);
select private.secure_new_table('public.attendance_records',true);
select private.secure_new_table('private.attendance_justifications',false);
create index on public.term_grades(class_id,term_id,class_subject_id);
create index on public.term_grades(enrollment_id,class_id,academic_year_id);
create index on public.term_grades(term_id,academic_year_id);
create index on public.term_grades(class_subject_id,class_id,academic_year_id);
create index on public.term_grades(published_by);
create index on public.annual_subject_results(subject_id);
create index on public.annual_subject_results(academic_year_id);
create index on public.annual_subject_results(approved_rule_id,academic_year_id);
create index on public.annual_subject_results(approved_by);
create index on public.attendance_sessions(class_id,academic_year_id);
create index on public.attendance_sessions(term_id,session_date);
create index on public.attendance_sessions(term_id,academic_year_id);
create index on public.attendance_records(session_id,class_id,academic_year_id);
create index on public.attendance_records(enrollment_id,session_id);
create index on public.attendance_records(enrollment_id,class_id,academic_year_id);
create index on private.attendance_justifications(recorded_by);
