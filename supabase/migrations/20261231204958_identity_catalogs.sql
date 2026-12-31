-- Stage 2: schema only. No accounts, credentials, policies or production seed.
create schema if not exists private;
create extension if not exists btree_gist with schema extensions;
set search_path = public, extensions, pg_catalog;
revoke all on schema private from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from public, anon, authenticated;
alter default privileges in schema private revoke all on tables from public, anon, authenticated;
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges in schema private revoke execute on functions from anon, authenticated;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete restrict,
 display_name text not null check (length(btrim(display_name)) between 1 and 200)
);
create table private.account_roles (
 user_id uuid not null references public.profiles(id) on delete restrict,
 role text not null check (role in ('direction','teacher','guardian','student')),
 active boolean not null default false,
 granted_by uuid references public.profiles(id) on delete restrict,
 granted_at timestamptz not null default now(),
 revoked_at timestamptz,
 primary key(user_id,role),
 check (not active or revoked_at is null),
 check (revoked_at is null or revoked_at >= granted_at)
);
create table public.teachers (
 id uuid primary key default gen_random_uuid(),
 user_id uuid unique references public.profiles(id) on delete restrict,
 full_name text not null check(length(btrim(full_name)) between 1 and 200),
 status text not null default 'active' check(status in ('active','inactive'))
);
create table public.students (
 id uuid primary key default gen_random_uuid(),
 registration_number text unique check(registration_number is null or length(btrim(registration_number)) between 1 and 80),
 full_name text not null check(length(btrim(full_name)) between 1 and 200),
 birth_date date not null,
 status text not null default 'active' check(status in ('active','inactive'))
);
create function private.validate_birth_date() returns trigger language plpgsql set search_path = '' as $$
begin
 if new.birth_date > (now() at time zone 'America/Recife')::date then raise exception 'future birth date' using errcode='23514'; end if;
 return new;
end $$;
create trigger valid_birth before insert or update on public.students for each row execute function private.validate_birth_date();

create table private.guardians (
 id uuid primary key default gen_random_uuid(),
 user_id uuid unique references public.profiles(id) on delete restrict,
 full_name text not null check(length(btrim(full_name)) between 1 and 200),
 contact_email text check(length(contact_email)<=254),
 contact_phone text check(length(contact_phone)<=40),
 status text not null default 'active' check(status in ('active','inactive'))
);
create table private.student_guardians (
 student_id uuid not null references public.students(id) on delete restrict,
 guardian_id uuid not null references private.guardians(id) on delete restrict,
 relationship text not null check(length(btrim(relationship)) between 1 and 100),
 access_status text not null default 'pending' check(access_status in ('pending','verified','revoked')),
 verified_at timestamptz,
 verified_by uuid references public.profiles(id) on delete restrict,
 revoked_at timestamptz,
 effective_from date not null,
 effective_to date,
 primary key(student_id,guardian_id),
 check(effective_to is null or effective_to>effective_from),
 check((verified_at is null)=(verified_by is null)),
 check(access_status <> 'verified' or (verified_at is not null and revoked_at is null)),
 check(access_status <> 'revoked' or revoked_at is not null)
);
create table private.student_accounts (
 student_id uuid primary key references public.students(id) on delete restrict,
 user_id uuid not null unique references public.profiles(id) on delete restrict,
 active boolean not null default false,
 verified_at timestamptz,
 verified_by uuid references public.profiles(id) on delete restrict,
 check((verified_at is null)=(verified_by is null)),
 check(not active or verified_at is not null)
);
create table private.audit_events (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid references public.profiles(id) on delete restrict,
 action text not null check(length(action) between 1 and 80),
 entity_type text not null check(length(entity_type) between 1 and 80),
 entity_id uuid not null,
 academic_year_id uuid,
 class_id uuid,
 occurred_at timestamptz not null default now(),
 request_id uuid,
 entity_version bigint check(entity_version>0)
);
create function private.reject_audit_change() returns trigger language plpgsql set search_path='' as $$
begin raise exception 'audit events are append-only' using errcode='23514'; end $$;
create trigger audit_no_change before update or delete on private.audit_events for each row execute function private.reject_audit_change();

create table public.grade_levels (
 id uuid primary key default gen_random_uuid(), code text not null unique check(length(code) between 1 and 40),
 label text not null check(length(label) between 1 and 100),
 education_stage text not null check(education_stage in ('early_childhood','elementary')),
 evaluation_mode text not null check(evaluation_mode in ('descriptive','numeric')),
 sort_order integer not null check(sort_order>=0),
 check((education_stage='early_childhood' and evaluation_mode='descriptive') or
       (education_stage='elementary' and evaluation_mode='numeric'))
);
create table public.shifts (
 id uuid primary key default gen_random_uuid(), code text not null unique check(length(code) between 1 and 40),
 label text not null check(length(label) between 1 and 100), active boolean not null default true
);
create table public.subjects (
 id uuid primary key default gen_random_uuid(), code text not null unique check(length(code) between 1 and 40),
 label text not null check(length(label) between 1 and 100), active boolean not null default true
);

-- One internal helper used explicitly at the end of each migration, touching only named new tables.
-- No browser EXECUTE; no SECURITY DEFINER. No role policies until stage 3.
create function private.secure_new_table(target regclass, exposed boolean, mutable boolean default true)
returns void language plpgsql set search_path='' as $$
begin
 execute format('alter table %s enable row level security', target);
 execute format('revoke all on table %s from public, anon, authenticated', target);
 if exposed then execute format('grant select on table %s to authenticated', target); end if;
 if mutable then
   execute format('alter table %s add column created_at timestamptz not null default now(), add column updated_at timestamptz not null default now(), add column created_by uuid references public.profiles(id) on delete restrict, add column updated_by uuid references public.profiles(id) on delete restrict',target);
   execute format('create trigger stamp_actor before insert or update on %s for each row execute function private.stamp_actor()',target);
   execute format('create index on %s (created_by)',target);
   execute format('create index on %s (updated_by)',target);
 end if;
end $$;
create function private.stamp_actor() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then
   new.created_at:=now(); new.created_by:=auth.uid();
 else
   new.created_at:=old.created_at; new.created_by:=old.created_by;
 end if;
 new.updated_at:=now(); new.updated_by:=auth.uid();
 return new;
end $$;
select private.secure_new_table('public.profiles',true);
select private.secure_new_table('private.account_roles',false);
select private.secure_new_table('public.teachers',true);
select private.secure_new_table('public.students',true);
select private.secure_new_table('private.guardians',false);
select private.secure_new_table('private.student_guardians',false);
select private.secure_new_table('private.student_accounts',false);
select private.secure_new_table('private.audit_events',false,false);
select private.secure_new_table('public.grade_levels',true);
select private.secure_new_table('public.shifts',true);
select private.secure_new_table('public.subjects',true);
create index on private.account_roles(granted_by);
create index on private.student_guardians(guardian_id,student_id);
create index on private.student_guardians(verified_by);
create index on private.student_accounts(verified_by);
create index on private.audit_events(actor_id,occurred_at);
create index on private.audit_events(entity_type,entity_id,occurred_at);
