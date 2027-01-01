import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
// Local-only in-memory regression: reproduce the old COMMIT failure and verify the migration.
// Run beside temporary @electric-sql/pglite@0.3.14 node_modules; pass the repo root.
// No connection, no actual Auth/JWT, no real data.
const base=process.argv[2], db=new PGlite({extensions:{btree_gist}});
assert.match(readFileSync(join(base,'supabase/config.jsonc'),'utf8'), /"project_id":\s*"mpp-backend-local"/);
const files=readdirSync(join(base,'supabase/migrations')).filter(f=>f.endsWith('.sql')).sort();
const fix=files.find(f=>f.endsWith('_validate_attendance_constraints_before_commit.sql'));
assert(fix);
const role=(r)=>`set local role authenticated; select set_config('request.jwt.claim.sub','80000000-0000-4000-8000-0000000000${r}',true);`;
const call=`select public.save_attendance_draft('80000000-0000-4000-8000-000000000010',(select starts_on from public.my_teacher_terms('80000000-0000-4000-8000-000000000010') where number=1),jsonb_build_array(jsonb_build_object('enrollment_id','80000000-0000-4000-8000-000000000033','status','justified','reason','Synthetic reason'),jsonb_build_object('enrollment_id','80000000-0000-4000-8000-000000000034','status','absent','reason',null),jsonb_build_object('enrollment_id','80000000-0000-4000-8000-000000000035','status','present','reason',null)),0,gen_random_uuid());`;
try {
 await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create schema extensions; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.sub',true),''), nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$; grant usage on schema auth to anon,authenticated; grant execute on function auth.uid() to anon,authenticated;`);
 for(const f of files.filter(f=>f<fix)) await db.exec('begin;'+readFileSync(join(base,'supabase/migrations',f),'utf8')+'commit;');
 await db.exec(readFileSync(join(base,'supabase/seed.sql'),'utf8'));
 const fixtures=readFileSync(join(base,'supabase/tests/08_school_rules.sql'),'utf8').split('set local role authenticated;')[0];
 await db.exec(fixtures+'commit;');
 const before=(await db.query("select count(*)::int n from public.attendance_sessions where class_id='80000000-0000-4000-8000-000000000010'")).rows[0].n; assert.equal(before,0);
 await db.exec('begin;'+role('41')+call);
 try { await db.exec('commit;'); throw Error('Expected commit error'); } catch(e) { assert.equal(e.code,'42501'); console.log('BASELINE confirmed at commit:',e.code,e.message); }
 await db.exec('rollback;');
 assert.equal((await db.query("select count(*)::int n from public.attendance_sessions where class_id='80000000-0000-4000-8000-000000000010'")).rows[0].n,0);
 await db.exec('begin;'+readFileSync(join(base,'supabase/migrations',fix),'utf8')+'commit;');
 console.log('Local migration applied; no change to privileges');
 await db.exec('begin;'+role('41')+call+'commit;');
 const rows=(await db.query("select status from public.attendance_records where class_id='80000000-0000-4000-8000-000000000010' order by status")).rows;
 assert.deepEqual(rows.map(i=>i.status),['absent','justified','present']);
 assert.equal((await db.query("select count(*)::int n from private.attendance_justifications j join public.attendance_sessions s on s.id=j.session_id where s.class_id='80000000-0000-4000-8000-000000000010'")).rows[0].n,1);
 assert.equal((await db.query("select has_schema_privilege('authenticated','private','USAGE') v")).rows[0].v,false);
 console.log('PASS: commit persisted 3 rows and one private reason; private USAGE remains false');
 // No foreign teacher access, same RPC, same class
 try { await db.exec('begin;'+role('42')+call.replace("(select starts_on from public.my_teacher_terms('80000000-0000-4000-8000-000000000010') where number=1)","date_trunc('year',now() at time zone 'America/Recife')::date")+'commit;');throw Error('Expected denial'); }catch(e){assert.equal(e.code,'42501');console.log('PASS: foreign teacher denied');} await db.exec('rollback;');
 // Constraint remains effective for an invalid privileged edit, at COMMIT.
 await db.exec(`begin; update public.attendance_records set status='absent' where enrollment_id='80000000-0000-4000-8000-000000000033';`);
 try { await db.exec('commit;'); throw Error('Expected integrity violation'); } catch(e) { assert.equal(e.code,'23514'); console.log('PASS: inconsistent privileged edit rolled back'); }
 await db.exec('rollback;');
 assert.equal((await db.query("select status from public.attendance_records where enrollment_id='80000000-0000-4000-8000-000000000033'")).rows[0].status,'justified');
 assert.equal((await db.query("select has_function_privilege('anon','public.save_attendance_draft(uuid,date,jsonb,bigint,uuid)','EXECUTE') v")).rows[0].v,false);
 assert.equal((await db.query("select has_table_privilege('authenticated','public.attendance_records','INSERT,UPDATE,DELETE') v")).rows[0].v,false);
 console.log('PASS: integrity and access grants preserved');
} finally {await db.close();}
