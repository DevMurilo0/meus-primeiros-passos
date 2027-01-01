-- Catalog regression: MPP browser roles are read-only except explicit RPCs.
-- Does not inspect or mutate hosted Auth, extensions, data or system schemas.
begin;
do $$
declare t record; p record; col record;
begin
 if has_schema_privilege('anon','private','USAGE,CREATE') or
    has_schema_privilege('authenticated','private','USAGE,CREATE') then
  raise exception 'private schema reachable by browser roles';
 end if;
 for t in select c.oid,n.nspname,c.relname,c.relrowsecurity
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname in ('public','private') and c.relkind in ('r','p')
 loop
  if not t.relrowsecurity then raise exception 'RLS off: %.%',t.nspname,t.relname; end if;
  if has_table_privilege('anon',t.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
     or has_any_column_privilege('anon',t.oid,'SELECT,INSERT,UPDATE,REFERENCES') then
   raise exception 'anonymous table/column privilege: %.%',t.nspname,t.relname;
  end if;
  if has_table_privilege('authenticated',t.oid,'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
     or has_any_column_privilege('authenticated',t.oid,'INSERT,UPDATE,REFERENCES') then
   raise exception 'direct client write privilege: %.%',t.nspname,t.relname;
  end if;
  if t.nspname='private' and (has_table_privilege('authenticated',t.oid,'SELECT')
       or has_any_column_privilege('authenticated',t.oid,'SELECT')) then
   raise exception 'private read privilege: %',t.relname;
  end if;
 end loop;
 for p in select f.oid,n.nspname,f.proname,f.prosecdef,f.proconfig
  from pg_proc f join pg_namespace n on n.oid=f.pronamespace
  where n.nspname in ('public','private') and f.prokind='f'
 loop
  if has_function_privilege('anon',p.oid,'EXECUTE') then
   raise exception 'anonymous execute: %.%',p.nspname,p.proname;
  end if;
  if p.prosecdef and (p.nspname='public' or not coalesce('search_path=""'=any(p.proconfig),false)) then
   raise exception 'unsafe definer: %.%',p.nspname,p.proname;
  end if;
 end loop;
 for col in select c.oid,a.attname,c.relname from pg_class c
  join pg_namespace n on n.oid=c.relnamespace
  join pg_attribute a on a.attrelid=c.oid and a.attnum>0 and not a.attisdropped
  where n.nspname='public' and c.relkind in ('r','p')
   and (a.attname in ('created_by','updated_by','published_by','approved_by','checked_by','user_id')
     or (c.relname='students' and a.attname in ('birth_date','registration_number'))
     or (c.relname='assignments' and a.attname='lesson_plan_id'))
 loop
  if has_column_privilege('authenticated',col.oid,col.attname,'SELECT') then
   raise exception 'sensitive direct column: %.%',col.relname,col.attname;
  end if;
 end loop;
 if exists(select 1 from pg_policy pol join pg_class c on c.oid=pol.polrelid
   join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private')
    and (pol.polcmd<>'r' or pol.polqual is null or pol.polroles<>array[(select oid from pg_roles where rolname='authenticated')]))
 then raise exception 'unexpected write, unqualified or broad policy'; end if;
end $$;
select '1..1';
select 'ok 1 - school RLS/grants/definer/column catalog checks';
rollback;
