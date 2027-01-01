// Intentionally server-side, opt-in, LOCAL DISPOSABLE STACK ONLY.
// Secrets enter through environment variables and are never written or logged.
import { execFileSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const origin = 'http://127.0.0.1:54321';
const stack = 'mpp-backend-local';
const admin = process.env.MPP_LOCAL_SERVICE_ROLE_KEY;
const anon = process.env.MPP_LOCAL_ANON_KEY;
if (process.env.MPP_CONFIRM_DISPOSABLE !== stack || !admin || !anon) {
  throw new Error('Set MPP_CONFIRM_DISPOSABLE=mpp-backend-local and the two keys from LOCAL supabase status.');
}
const config = readFileSync('supabase/config.jsonc', 'utf8');
assert.match(config, /"project_id":\s*"mpp-backend-local"/);
assert.match(config, /"enable_signup":\s*false/);
assert.match(config, /"enable_anonymous_sign_ins":\s*false/);
const cli = ['exec', '--yes', '--package=supabase@3.8.0', '--', 'supabase'];
// Never invoke the linked or remote targets. Status output contains secrets.
// CLI 3.8.0 status has no --stack flag; cwd config identifies this local stack.
execFileSync('npm', [...cli, 'status'], { stdio: 'ignore' });
const sql = (statement) => {
  const dir = mkdtempSync(join(tmpdir(), 'mpp-auth-local-'));
  try {
    const path = join(dir, 'bootstrap.sql');
    writeFileSync(path, statement, { mode: 0o600 });
    execFileSync('npm', [...cli, 'db', 'query', '--stack', stack, '--file', path], { stdio: 'ignore' });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};
async function http(path, { token, key = anon, method = 'GET', body, expected = true } = {}) {
  const response = await fetch(origin + path, {
    method, headers: { apikey: key, ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'error',
  });
  if (expected !== response.ok) throw new Error(method + ' ' + path.split('?')[0] + ': unexpected HTTP ' + response.status);
  if (!expected) {
    assert([400, 401, 403, 422].includes(response.status), 'Expected access denial, not server error');
    return response.status;
  }
  if (response.status === 204) return null;
  const raw = await response.text();
  return raw ? JSON.parse(raw) : null;
}
const tag = randomBytes(6).toString('hex');
await http('/auth/v1/signup', { method: 'POST', body: { email: 'mpp-denied-'+tag+'@example.invalid', password: randomBytes(30).toString('base64url')+'Aa1!' }, expected: false });
await http('/auth/v1/signup', { method: 'POST', body: {}, expected: false });
async function account(role) {
  const email = 'mpp-local-' + tag + '-' + role + '@example.invalid';
  const password = randomBytes(30).toString('base64url') + 'Aa1!';
  const user = await http('/auth/v1/admin/users', {
    token: admin, key: admin, method: 'POST', body: { email, password, email_confirm: true,
      user_metadata: { role: 'direction' } },
  });
  const session = await http('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } });
  assert.match(user.id, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  assert.equal(session.user.id, user.id);
  return { id: user.id, token: session.access_token };
}
const rpc = (user, name, body = {}, expected = true) =>
  http('/rest/v1/rpc/' + name, { token: user.token, method: 'POST', body, expected });
const students = (user) => http('/rest/v1/students?select=id,full_name', { token: user.token });
const roles = async (user) => (await rpc(user, 'my_access')).map((r) => r.role);
const [direction, teacher, guardian, student, noRole] = await Promise.all(['direction','teacher','guardian','student','no-role'].map(account));
for (const user of [direction,teacher,guardian,student,noRole]) {
  assert.deepEqual(await roles(user), []);
  assert.deepEqual(await students(user), []);
}
const cA = randomUUID(), cB = randomUUID(), pA = randomUUID(), pB = randomUUID(), teacherEntity = randomUUID(), guardianEntity = randomUUID();
// The Auth users above have no role. Bootstrap direction is a local operator
// step only; no public direction-grant RPC. All other links use direction's JWT.
sql(`
begin;
do $$
declare y uuid; d date:=make_date(extract(year from (now() at time zone 'America/Recife'))::int,1,1);
 last date:=(d+interval '1 year - 1 day')::date; gl uuid; sh uuid; i int;
begin
 select id into gl from public.grade_levels where code='TEST-F1';
 select id into sh from public.shifts where code='TEST-AM';
 if gl is null or sh is null then raise exception 'explicit synthetic seed required'; end if;
 select id into y from public.academic_years where year=extract(year from d);
 if y is null then
  insert into public.academic_years(year,starts_on,ends_on) values(extract(year from d),d,last) returning id into y;
  for i in 1..4 loop insert into public.terms(academic_year_id,number,starts_on,ends_on)
   values(y,i,(d+(i-1)*interval '3 months')::date,(d+i*interval '3 months - 1 day')::date); end loop;
 end if;
 insert into public.profiles(id,display_name) values('${direction.id}','Synthetic direction');
 insert into private.account_roles(user_id,role,active) values('${direction.id}','direction',true);
 insert into private.audit_events(actor_id,action,entity_type,entity_id) values('${direction.id}','local_bootstrap','account_role','${direction.id}');
 insert into public.classes(id,academic_year_id,grade_level_id,shift_id,name) values
 ('${cA}',y,gl,sh,'LOCAL AUTH ${tag} A'),('${cB}',y,gl,sh,'LOCAL AUTH ${tag} B');
 insert into public.students(id,full_name,birth_date) values
 ('${pA}','Synthetic child A','2018-01-01'),('${pB}','Synthetic child B','2018-01-01');
 insert into public.enrollments(student_id,class_id,academic_year_id,starts_on,ends_on) values
 ('${pA}','${cA}',y,d,last+1),('${pB}','${cB}',y,d,last+1);
 insert into public.teachers(id,full_name) values('${teacherEntity}','Synthetic teacher');
 insert into public.teacher_class_assignments(teacher_id,class_id,starts_on,ends_on,active)
 values('${teacherEntity}','${cA}',d,last+1,true);
 insert into private.guardians(id,full_name) values('${guardianEntity}','Synthetic guardian');
 insert into private.student_guardians(student_id,guardian_id,relationship,effective_from)
 values('${pA}','${guardianEntity}','Synthetic',d);
end $$;
commit;
`);
assert.deepEqual(await roles(direction), ['direction']);
await rpc(teacher, 'provision_verified_account', { target: teacher.id, wanted: 'teacher', person: teacherEntity, pupil: null, name: 'Synthetic teacher' }, false);
await rpc(direction, 'provision_verified_account', { target: teacher.id, wanted: 'teacher', person: teacherEntity, pupil: null, name: 'Synthetic teacher' });
await rpc(direction, 'provision_verified_account', { target: guardian.id, wanted: 'guardian', person: guardianEntity, pupil: pA, name: 'Synthetic guardian' });
await rpc(direction, 'provision_verified_account', { target: student.id, wanted: 'student', person: pA, pupil: pA, name: 'Synthetic student' });
assert.deepEqual(await roles(student), ['student']);
assert.deepEqual(await roles(teacher), ['teacher']);
assert.deepEqual(await roles(guardian), ['guardian']);
assert.deepEqual((await students(teacher)).map((r) => r.id), [pA]);
assert.deepEqual((await students(guardian)).map((r) => r.id), [pA]);
assert.deepEqual(await students(noRole), []);
// Family RPCs and scope denial with real signed tokens (no unpublished data).
for (const [user, role] of [[guardian,'guardian'],[student,'student']]) {
  assert.deepEqual((await students(user)).map(r=>r.id), [pA]);
  assert.deepEqual((await rpc(user,'get_family_students',{wanted:role})).map(r=>r.id), [pA]);
  const summary = await rpc(user,'get_family_summary',{s:pA,wanted:role,wanted_term:null});
  assert.equal(summary.student_id,pA);
  for (const name of ['grades','attendance','annual','tasks','notices','calendar']) assert.deepEqual(summary[name],[]);
  await rpc(user,'get_family_summary',{s:pB,wanted:role,wanted_term:null},false);
  await rpc(user,'admin_snapshot',{},false);
}
assert.deepEqual(await rpc(noRole,'get_family_students',{wanted:'guardian'}),[]);
await rpc(noRole,'get_family_summary',{s:pA,wanted:'guardian',wanted_term:null},false);
await http('/rest/v1/students?select=birth_date', { token: guardian.token, expected: false });
await http('/rest/v1/students?select=id', { expected: false });
await rpc(direction, 'revoke_account_role', { target: teacher.id, wanted: 'teacher' });
await rpc(direction, 'revoke_guardian_link', { guardian: guardianEntity, pupil: pA });
await rpc(direction, 'revoke_account_role', { target: student.id, wanted: 'student' });
assert.deepEqual(await roles(teacher), []);
assert.deepEqual(await roles(guardian), []);
assert.deepEqual(await students(teacher), []);
assert.deepEqual(await students(guardian), []);
assert.deepEqual(await roles(student), []);
assert.deepEqual(await students(student), []);
for (const [user, role] of [[guardian,'guardian'],[student,'student']]) {
  assert.deepEqual(await rpc(user,'get_family_students',{wanted:role}),[]);
  await rpc(user,'get_family_summary',{s:pA,wanted:role,wanted_term:null},false);
}
// Reuse SAME access tokens above before logout, then revoke refresh sessions.
for (const user of [direction, teacher, guardian, student, noRole]) {
  await http('/auth/v1/logout?scope=global', { method: 'POST', token: user.token });
}
console.log('OK: local Auth password login, provisioning, REST isolation, same-token revocation, logout; synthetic rows retained.');
