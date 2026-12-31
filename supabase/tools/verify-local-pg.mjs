// Optional alternative when no Docker/Podman. Uses in-memory PostgreSQL WASM,
// not Supabase Auth, JWT verification, PostgREST, official advisors or typegen.
// Install @electric-sql/pglite@0.3.14 in a temporary folder; copy this script
// beside its node_modules and pass the absolute repo path.
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const base = resolve(process.argv[2] || '.');
assert.match(readFileSync(join(base,'supabase/config.jsonc'),'utf8'), /"project_id":\s*"mpp-backend-local"/);
const db = new PGlite({ extensions: { btree_gist } });
try {
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema extensions; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select coalesce(nullif(current_setting('request.jwt.claim.sub',true),''),
        nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
    grant usage on schema auth to anon,authenticated;
    grant execute on function auth.uid() to anon,authenticated;`);
  for (const file of readdirSync(join(base,'supabase/migrations')).filter(f=>f.endsWith('.sql')).sort()) {
    await db.exec('begin;\n'+readFileSync(join(base,'supabase/migrations',file),'utf8')+'\ncommit;');
    console.log('OK migration', file);
  }
  await db.exec(readFileSync(join(base,'supabase/seed.sql'),'utf8'));
  console.log('OK synthetic seed');
  for (const file of readdirSync(join(base,'supabase/tests')).filter(f=>f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(base,'supabase/tests',file),'utf8'));
    console.log('OK SQL assertions', file);
  }
  console.log((await db.query('select version()')).rows[0].version);
  const tables = (await db.query("select schemaname,tablename,rowsecurity from pg_tables where schemaname in ('public','private')")).rows;
  assert.equal(tables.length, 30);
  assert(tables.every(t=>t.rowsecurity));
  const fks = (await db.query(`select n.nspname,c.relname,f.conname from pg_constraint f join pg_class c on c.oid=f.conrelid join pg_namespace n on n.oid=c.relnamespace
    where f.contype='f' and n.nspname in ('public','private') and not exists(select 1 from pg_index i
    join pg_class ix on ix.oid=i.indexrelid join pg_am am on am.oid=ix.relam
    where i.indrelid=c.oid and i.indisvalid and i.indpred is null and am.amname='btree'
    and (i.indkey::smallint[])[0:cardinality(f.conkey)-1] @> f.conkey)`)).rows;
  assert.equal(fks.length,0);
  const bad = (await db.query(`select n.nspname,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname in ('private','public') and p.prokind='f' and (p.prosecdef and n.nspname='public'
    or p.prosecdef and (has_function_privilege('anon',p.oid,'EXECUTE') or not coalesce(array_to_string(p.proconfig,','),'') like 'search_path=%'))`)).rows;
  assert.deepEqual(bad,[]);
  console.log('OK 30/30 RLS; FKs indexed; no public SECURITY DEFINER; no anon EXECUTE on definer helpers');
} catch (error) {
  console.error(error.message, error.where || '');
  process.exitCode = 1;
} finally {
  await db.close();
}
