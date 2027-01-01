-- Synthetic local-only regression for historical identity, using real admin RPC
-- with simulated claims, not Auth. No fixture remains after rollback.
begin;
select '1..1';
insert into auth.users(id) values('70000000-0000-4000-8000-000000000001');
insert into public.profiles(id,display_name) values('70000000-0000-4000-8000-000000000001','Synthetic direction');
insert into private.account_roles(user_id,role,active) values('70000000-0000-4000-8000-000000000001','direction',true);
set local role authenticated;
select set_config('request.jwt.claim.sub','70000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"70000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$
declare y uuid; sh uuid; gl uuid:=gen_random_uuid(); other_gl uuid:=gen_random_uuid(); c uuid:=gen_random_uuid(); child uuid:=gen_random_uuid();
 d date; last date; en uuid:=gen_random_uuid(); v timestamptz; gv timestamptz; cp jsonb; gp jsonb; changed jsonb; req uuid:=gen_random_uuid(); violated text;
begin
 select id,starts_on,ends_on+1 into y,d,last from public.academic_years where status<>'closed' order by year limit 1;
 select id into sh from public.shifts limit 1;
 gp:='{"code":"HIST7","label":"Synthetic history level","education_stage":"elementary","evaluation_mode":"numeric","sort_order":1}';
 gv:=(public.admin_save('grade_levels',gl,null,gp,gen_random_uuid())->>'updated_at')::timestamptz;
 changed:=gp||'{"education_stage":"early_childhood","evaluation_mode":"descriptive"}';
 gv:=(public.admin_save('grade_levels',gl,gv,changed,gen_random_uuid())->>'updated_at')::timestamptz;
 gv:=(public.admin_save('grade_levels',gl,gv,gp,gen_random_uuid())->>'updated_at')::timestamptz;
 perform public.admin_save('grade_levels',other_gl,null,changed||'{"code":"HIST7B"}',gen_random_uuid());
 cp:=jsonb_build_object('academic_year_id',y,'grade_level_id',other_gl,'shift_id',sh,'name','Synthetic history class');
 v:=(public.admin_save('classes',c,null,cp,gen_random_uuid())->>'updated_at')::timestamptz;
 cp:=jsonb_set(cp,'{grade_level_id}',to_jsonb(gl));
 v:=(public.admin_save('classes',c,v,cp,gen_random_uuid())->>'updated_at')::timestamptz;
 -- Existing level rule remains conservative once any class references it.
 perform public.admin_save('students',child,null,'{"registration_number":"HIST7","full_name":"Synthetic history pupil","birth_date":"2018-01-01"}',gen_random_uuid());
 perform public.admin_save('enrollments',en,null,jsonb_build_object('student_id',child,'class_id',c,'starts_on',d,'ends_on',last,'call_number',1),gen_random_uuid());
 begin
  perform public.admin_save('grade_levels',gl,gv,changed,req);
  raise exception 'retroactive evaluation change accepted';
 exception when check_violation then
  get stacked diagnostics violated=CONSTRAINT_NAME;
  if violated is distinct from 'mpp_academic_history' then raise; end if;
 end;
 begin
  perform public.admin_save('classes',c,v,jsonb_set(cp,'{grade_level_id}',to_jsonb(other_gl)),req);
  raise exception 'retroactive class reclassification accepted';
 exception when check_violation then
  get stacked diagnostics violated=CONSTRAINT_NAME;
  if violated is distinct from 'mpp_academic_history' then raise; end if;
 end;
 if not exists(select 1 from public.enrollments where id=en and class_id=c)
 or not exists(select 1 from public.grade_levels where id=gl and evaluation_mode='numeric' and updated_at=gv)
 or not exists(select 1 from public.classes where id=c and grade_level_id=gl and updated_at=v) then raise exception 'historical state changed';end if;
 -- Same rejected request can be safely reused: no failed mutation/audit persisted.
 gv:=(public.admin_save('grade_levels',gl,gv,gp||'{"label":"Synthetic renamed grade"}',req)->>'updated_at')::timestamptz;
 perform public.admin_save('classes',c,v,cp||'{"name":"Synthetic renamed class"}',gen_random_uuid());
end $$;
reset role;
-- Direct owner path cannot bypass the protection with an existing curriculum.
do $$
declare c uuid:=gen_random_uuid(); cal uuid:=gen_random_uuid(); gl uuid:=gen_random_uuid(); y uuid; sh uuid; s uuid; d date;
begin
 select id,starts_on into y,d from public.academic_years order by year limit 1;
 select id into sh from public.shifts limit 1;
 select id into s from public.subjects limit 1;
 insert into public.grade_levels(id,code,label,education_stage,evaluation_mode,sort_order) values(gl,'HIST7C','Synthetic curriculum','elementary','numeric',1);
 insert into public.classes(id,academic_year_id,grade_level_id,shift_id,name) values(c,y,gl,sh,'Synthetic curriculum class');
 insert into public.class_subjects(class_id,academic_year_id,subject_id) values(c,y,s);
 begin update public.grade_levels set education_stage='early_childhood',evaluation_mode='descriptive' where id=gl;
  raise exception 'curriculum reclassified';
 exception when check_violation then null;end;
 insert into public.classes(id,academic_year_id,grade_level_id,shift_id,name) values(cal,y,gl,sh,'Synthetic calendar-only class');
 insert into public.calendar_events(academic_year_id,class_id,starts_on,ends_on,type,title) values(y,cal,d,d,'event','Synthetic historic event');
 begin update public.classes set grade_level_id='10000000-0000-4000-8000-000000000001' where id=cal;
  raise exception 'calendar-only class reclassified';
 exception when check_violation then null;end;
 if not exists(select 1 from public.calendar_events where class_id=cal) then raise exception 'calendar lost';end if;
 if not exists(select 1 from public.class_subjects where class_id=c and subject_id=s) then raise exception 'curriculum lost';end if;
end $$;
select 'ok 1 - academic history protected without blocking unused corrections';
rollback;
