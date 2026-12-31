-- Local-only simulated JWT tests; auth.users entries are deliberately NOT logins.
-- No passwords or real accounts; all changes roll back.
begin;
select '1..1';
-- Create a deterministic test model in the current civil year. If seed already
-- provides this year, use it; test-generated records remain transactional.
do $$
declare y uuid; t uuid; d date:=make_date(extract(year from (now() at time zone 'America/Recife'))::int,1,1);
 last date:=(d+interval '1 year - 1 day')::date; today date:=(now() at time zone 'America/Recife')::date;
 prefix text:='30000000-0000-4000-8000-0000000000'; i int;
begin
 select id into y from public.academic_years where year=extract(year from d);
 if y is null then
  insert into public.academic_years(id,year,starts_on,ends_on) values((prefix||'01')::uuid,extract(year from d),d,last) returning id into y;
  for i in 1..4 loop insert into public.terms(academic_year_id,number,starts_on,ends_on)
   values(y,i,(d+(i-1)*interval '3 months')::date,(d+i*interval '3 months - 1 day')::date); end loop;
 end if;
 update public.academic_years set status='open' where id=y;
 update public.terms set status='open' where academic_year_id=y;
 select id into t from public.terms where academic_year_id=y and number=1;
 -- Synthetic criterion ONLY in this rollback test to make published fixtures.
 insert into public.academic_rules(id,academic_year_id,version,activity_weight,exam_weight,grade_minimum,attendance_minimum,rounding_policy,status)
 values((prefix||'02')::uuid,y,999,0.5,0.5,5,75,'TEST ONLY','approved');
 insert into public.classes(id,academic_year_id,grade_level_id,shift_id,name) values
 ((prefix||'10')::uuid,y,'10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003','Auth test A'),
 ((prefix||'11')::uuid,y,'10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003','Auth test B');
 insert into public.subjects(id,code,label) values((prefix||'03')::uuid,'AUTH-TEST-2','Other subject test');
 insert into public.class_subjects(id,class_id,academic_year_id,subject_id) values
 ((prefix||'12')::uuid,(prefix||'10')::uuid,y,'10000000-0000-4000-8000-000000000004'),
 ((prefix||'13')::uuid,(prefix||'11')::uuid,y,'10000000-0000-4000-8000-000000000004'),
 ((prefix||'14')::uuid,(prefix||'10')::uuid,y,(prefix||'03')::uuid);
 for i in 40..49 loop
  insert into auth.users(id) values((prefix||i)::uuid);
  insert into public.profiles(id,display_name) values((prefix||i)::uuid,'Synthetic auth '||i);
 end loop;
 insert into private.account_roles(user_id,role,active) values
 ((prefix||'40')::uuid,'direction',true),((prefix||'41')::uuid,'teacher',true),((prefix||'42')::uuid,'teacher',true),
 ((prefix||'43')::uuid,'guardian',true),((prefix||'44')::uuid,'guardian',true),((prefix||'46')::uuid,'student',true),
 ((prefix||'47')::uuid,'teacher',true);
 insert into public.teachers(id,user_id,full_name) values
 ((prefix||'21')::uuid,(prefix||'41')::uuid,'Synthetic teacher A'),((prefix||'22')::uuid,(prefix||'42')::uuid,'Synthetic teacher B'),
 ((prefix||'23')::uuid,(prefix||'47')::uuid,'Synthetic teacher without link'),((prefix||'24')::uuid,null,'Provision test');
 insert into public.teacher_class_assignments(id,teacher_id,class_id,starts_on,ends_on,active,can_record_attendance,can_edit_notes) values
 ((prefix||'25')::uuid,(prefix||'21')::uuid,(prefix||'10')::uuid,d,last+1,true,true,true),
 ((prefix||'26')::uuid,(prefix||'22')::uuid,(prefix||'11')::uuid,d,last+1,true,false,false);
 insert into public.teacher_subject_assignments(teacher_class_assignment_id,class_subject_id,class_id) values
 ((prefix||'25')::uuid,(prefix||'12')::uuid,(prefix||'10')::uuid),
 ((prefix||'26')::uuid,(prefix||'13')::uuid,(prefix||'11')::uuid);
 insert into public.students(id,full_name,birth_date) values
 ((prefix||'30')::uuid,'Synthetic child A','2018-01-01'),((prefix||'31')::uuid,'Synthetic child B','2018-01-01');
 insert into public.enrollments(id,student_id,class_id,academic_year_id,starts_on,ends_on) values
 ((prefix||'32')::uuid,(prefix||'30')::uuid,(prefix||'10')::uuid,y,d,last+1),
 ((prefix||'33')::uuid,(prefix||'31')::uuid,(prefix||'11')::uuid,y,d,last+1);
 insert into private.guardians(id,user_id,full_name) values
 ((prefix||'34')::uuid,(prefix||'43')::uuid,'Synthetic guardian A'),((prefix||'35')::uuid,(prefix||'44')::uuid,'Synthetic guardian B'),((prefix||'37')::uuid,null,'Synthetic pending guardian');
 insert into private.student_guardians(student_id,guardian_id,relationship,access_status,verified_at,verified_by,effective_from)
 values ((prefix||'30')::uuid,(prefix||'34')::uuid,'Test','verified',now(),(prefix||'40')::uuid,d),
 ((prefix||'31')::uuid,(prefix||'35')::uuid,'Test','verified',now(),(prefix||'40')::uuid,d);
 insert into private.student_guardians(student_id,guardian_id,relationship,effective_from) values((prefix||'31')::uuid,(prefix||'37')::uuid,'Test pending',d);
 insert into private.student_accounts(student_id,user_id,active,verified_at,verified_by) values
 ((prefix||'30')::uuid,(prefix||'46')::uuid,true,now(),(prefix||'40')::uuid);
 insert into public.term_grades(id,enrollment_id,class_id,academic_year_id,term_id,class_subject_id,activity_score,exam_score,publication_state,published_at,published_by) values
 ((prefix||'50')::uuid,(prefix||'32')::uuid,(prefix||'10')::uuid,y,t,(prefix||'12')::uuid,8,7,'published',now(),(prefix||'40')::uuid),
 ((prefix||'51')::uuid,(prefix||'33')::uuid,(prefix||'11')::uuid,y,t,(prefix||'13')::uuid,8,7,'published',now(),(prefix||'40')::uuid);
 insert into public.term_grades(id,enrollment_id,class_id,academic_year_id,term_id,class_subject_id,activity_score) values
 ((prefix||'52')::uuid,(prefix||'32')::uuid,(prefix||'10')::uuid,y,t,(prefix||'14')::uuid,5);
 -- Separate draft within the teacher's discipline.
 insert into public.term_grades(id,enrollment_id,class_id,academic_year_id,term_id,class_subject_id,activity_score)
 values((prefix||'53')::uuid,(prefix||'32')::uuid,(prefix||'10')::uuid,y,
 (select id from public.terms where academic_year_id=y and number=2),(prefix||'12')::uuid,6);
 insert into public.attendance_sessions(id,class_id,academic_year_id,term_id,session_date)
 values((prefix||'60')::uuid,(prefix||'10')::uuid,y,t,d),((prefix||'61')::uuid,(prefix||'11')::uuid,y,t,d);
 insert into public.attendance_records(session_id,enrollment_id,class_id,academic_year_id,status) values
 ((prefix||'60')::uuid,(prefix||'32')::uuid,(prefix||'10')::uuid,y,'justified'),
 ((prefix||'61')::uuid,(prefix||'33')::uuid,(prefix||'11')::uuid,y,'present');
 insert into private.attendance_justifications(session_id,enrollment_id,reason) values((prefix||'60')::uuid,(prefix||'32')::uuid,'Private synthetic justification');
 insert into public.calendar_events(academic_year_id,term_id,starts_on,ends_on,type,title,publication_state)
 values(y,t,d,d,'school_day','Synthetic published day','published');
 update public.attendance_sessions set status='finalized' where id=(prefix||'60')::uuid;
 insert into private.student_notes(student_id,enrollment_id,academic_year_id,term_id,author_id,category,body)
 values((prefix||'30')::uuid,(prefix||'32')::uuid,y,t,(prefix||'40')::uuid,'observation','Private synthetic note');
 insert into public.assignments(id,class_id,academic_year_id,term_id,class_subject_id,title,instructions,due_on,publication_state,published_at)
 values((prefix||'62')::uuid,(prefix||'10')::uuid,y,t,(prefix||'12')::uuid,'Published task','Synthetic',d,'published',now()),
 ((prefix||'63')::uuid,(prefix||'11')::uuid,y,t,(prefix||'13')::uuid,'Other task','Synthetic',d,'published',now());
 insert into public.assignments(id,class_id,academic_year_id,term_id,class_subject_id,title,instructions,due_on)
 values((prefix||'64')::uuid,(prefix||'10')::uuid,y,t,(prefix||'12')::uuid,'Draft task','Synthetic',d);
 insert into public.assignment_statuses(assignment_id,enrollment_id,class_id,academic_year_id)
 values((prefix||'62')::uuid,(prefix||'32')::uuid,(prefix||'10')::uuid,y),
 ((prefix||'63')::uuid,(prefix||'33')::uuid,(prefix||'11')::uuid,y);
end $$;
-- IMPORTANT: SET ROLE + set_config emulate PostgREST verified claims, not JWT authentication.
set local role authenticated;
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000041',true);
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000041","role":"authenticated","user_metadata":{"role":"direction"},"app_metadata":{"role":"direction"}}',true);
do $$
declare p text:='30000000-0000-4000-8000-0000000000'; t uuid; result jsonb; req uuid:=(p||'70')::uuid;
begin
 if (select array_agg(role) from public.my_access()) is distinct from array['teacher'] then raise exception 'teacher role or metadata escalation';end if;
 if (select count(*) from public.classes where id in ((p||'10')::uuid,(p||'11')::uuid))<>1 or not exists(select 1 from public.classes where id=(p||'10')::uuid) then raise exception 'teacher class scope';end if;
 if exists(select 1 from public.students where id=(p||'31')::uuid) or not exists(select 1 from public.students where id=(p||'30')::uuid) then raise exception 'teacher student scope';end if;
 if (select count(*) from public.term_grades where id in ((p||'50')::uuid,(p||'51')::uuid,(p||'52')::uuid,(p||'53')::uuid))<>2 then raise exception 'teacher subject/draft scope';end if;
 if (select count(*) from public.student_details((p||'32')::uuid))<>1 or exists(select 1 from public.student_details((p||'33')::uuid)) then raise exception 'details forged enrollment';end if;
 if (select count(*) from public.read_justification((p||'60')::uuid,(p||'32')::uuid))<>1 then raise exception 'authorized justification missing';end if;
 if (select count(*) from public.read_student_notes((p||'32')::uuid))<>1 then raise exception 'authorized note missing';end if;
 begin perform public.provision_verified_account((p||'48')::uuid,'teacher',(p||'24')::uuid,null,'Forged'); raise exception 'teacher provision allowed'; exception when insufficient_privilege then null; end;
 begin update public.profiles set display_name='Forged'; raise exception 'direct profile write'; exception when insufficient_privilege then null;end;
 begin update public.teacher_class_assignments set all_subjects=true;raise exception 'capability escalation';exception when insufficient_privilege then null;end;
 begin update public.term_grades set publication_state='published';raise exception 'publication escalation';exception when insufficient_privilege then null;end;
 begin delete from public.students;raise exception 'student delete allowed';exception when insufficient_privilege then null;end;
 select term_id into t from public.term_grades where id=(p||'53')::uuid;
 result:=public.save_grade_batch((p||'10')::uuid,t,(p||'12')::uuid,jsonb_build_array(jsonb_build_object('enrollment_id',(p||'32')::uuid,'expected_version',1,'activity_score',9,'exam_score',null)),req);
 if (result->0->>'version')::int<>2 then raise exception 'draft grade version not saved';end if;
 begin perform public.save_grade_batch((p||'10')::uuid,t,(p||'12')::uuid,jsonb_build_array(jsonb_build_object('enrollment_id',(p||'32')::uuid,'expected_version',2,'activity_score',1,'exam_score',null)),req);raise exception 'duplicate request accepted';exception when serialization_failure then null;end;
 begin perform public.save_grade_batch((p||'10')::uuid,t,(p||'14')::uuid,jsonb_build_array(jsonb_build_object('enrollment_id',(p||'32')::uuid,'expected_version',0,'activity_score',5,'exam_score',null)),(p||'71')::uuid);raise exception 'forged subject accepted';exception when insufficient_privilege then null;end;
 begin perform public.save_grade_batch((p||'10')::uuid,t,(p||'12')::uuid,jsonb_build_array(jsonb_build_object('enrollment_id',(p||'32')::uuid,'expected_version',2,'activity_score',1,'exam_score',null),jsonb_build_object('enrollment_id',(p||'33')::uuid,'expected_version',0,'activity_score',1,'exam_score',null)),(p||'72')::uuid);raise exception 'forged enrollment accepted';exception when insufficient_privilege then null;end;
 if (select activity_score from public.term_grades where id=(p||'53')::uuid)<>9 then raise exception 'partial batch persisted';end if;
end $$;
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000043',true);
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000043","role":"authenticated"}',true);
do $$ declare p text:='30000000-0000-4000-8000-0000000000';begin
 if (select array_agg(role) from public.my_access()) is distinct from array['guardian'] then raise exception 'guardian role';end if;
 if (select count(*) from public.students where id in ((p||'30')::uuid,(p||'31')::uuid))<>1 or not exists(select 1 from public.students where id=(p||'30')::uuid) then raise exception 'guardian child scope';end if;
 if (select count(*) from public.term_grades where id in ((p||'50')::uuid,(p||'51')::uuid,(p||'52')::uuid,(p||'53')::uuid))<>1 or not exists(select 1 from public.term_grades where id=(p||'50')::uuid) then raise exception 'guardian grade publication/scope';end if;
 if (select count(*) from public.attendance_records where session_id in ((p||'60')::uuid,(p||'61')::uuid))<>1 then raise exception 'guardian attendance scope';end if;
 if (select count(*) from public.assignments where id in ((p||'62')::uuid,(p||'63')::uuid,(p||'64')::uuid))<>1 or (select count(*) from public.assignment_statuses where assignment_id in ((p||'62')::uuid,(p||'63')::uuid))<>1 then raise exception 'guardian task scope';end if;
 if exists(select 1 from public.read_justification((p||'60')::uuid,(p||'32')::uuid)) or exists(select 1 from public.read_student_notes((p||'32')::uuid)) or exists(select 1 from public.student_details((p||'32')::uuid)) then raise exception 'guardian read private projection';end if;
 begin perform private.is_active_role('direction');raise exception 'direct private helper exposed';exception when insufficient_privilege then null;end;
 begin perform reason from private.attendance_justifications;raise exception 'guardian private table';exception when insufficient_privilege then null;end;
 begin perform birth_date from public.students;raise exception 'guardian demographic column';exception when insufficient_privilege then null;end;
 begin perform published_by from public.term_grades;raise exception 'guardian audit column';exception when insufficient_privilege then null;end;
 begin perform public.revoke_account_role((p||'41')::uuid,'teacher');raise exception 'guardian revoked teacher';exception when insufficient_privilege then null;end;
end $$;
-- Without role and without active teacher assignment: no data, even own profile.
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000045',true);
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000045","role":"authenticated","user_metadata":{"role":"direction"}}',true);
do $$ declare r record; n bigint;begin
 if exists(select 1 from public.my_access()) then raise exception 'roleless role';end if;
 for r in select tablename from pg_tables where schemaname='public' loop
  execute format('select count(*) from public.%I',r.tablename) into n;
  if n<>0 then raise exception 'roleless user read %',r.tablename;end if;
 end loop;
end $$;
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000047',true);
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000047","role":"authenticated"}',true);
do $$ begin if exists(select 1 from public.my_access()) or exists(select 1 from public.classes) or exists(select 1 from public.profiles) then raise exception 'teacher without assignment has access';end if;end $$;
-- Student account can only read own published data.
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000046',true);
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000046","role":"authenticated"}',true);
do $$ declare p text:='30000000-0000-4000-8000-0000000000';begin
 if (select array_agg(role) from public.my_access()) is distinct from array['student'] or not exists(select 1 from public.term_grades where id=(p||'50')::uuid) or exists(select 1 from public.term_grades where id in ((p||'51')::uuid,(p||'53')::uuid)) then raise exception 'student scope';end if;
end $$;
-- Teacher B can read B but cannot write attendance without the capability.
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000042',true);
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000042","role":"authenticated"}',true);
do $$ declare p text:='30000000-0000-4000-8000-0000000000'; d date;begin
 if not exists(select 1 from public.classes where id=(p||'11')::uuid) or exists(select 1 from public.classes where id=(p||'10')::uuid) then raise exception 'teacher B scope';end if;
 select session_date into d from public.attendance_sessions where id=(p||'61')::uuid;
 begin perform public.save_attendance_draft((p||'11')::uuid,d,jsonb_build_array(jsonb_build_object('enrollment_id',(p||'33')::uuid,'status','absent','reason',null)),1,(p||'73')::uuid);raise exception 'teacher without attendance capability wrote';exception when insufficient_privilege then null;end;
end $$;
-- Other guardian positively sees B and does not see A or B's unfinalized attendance.
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000044',true);
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000044","role":"authenticated"}',true);
do $$ declare p text:='30000000-0000-4000-8000-0000000000';begin
 if not exists(select 1 from public.term_grades where id=(p||'51')::uuid) or exists(select 1 from public.term_grades where id=(p||'50')::uuid) or exists(select 1 from public.attendance_records where session_id=(p||'61')::uuid) then raise exception 'guardian B scope/draft';end if;
end $$;
-- Direction provisions account/link (but not a direction role); idempotent retry.
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000040',true);
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000040","role":"authenticated"}',true);
do $$ declare p text:='30000000-0000-4000-8000-0000000000';d date; result jsonb;begin
 if (select array_agg(role) from public.my_access()) is distinct from array['direction'] or (select count(*) from public.classes where id in ((p||'10')::uuid,(p||'11')::uuid))<>2 then raise exception 'direction missing access';end if;
 select session_date into d from public.attendance_sessions where id=(p||'61')::uuid;
 result:=public.save_attendance_draft((p||'11')::uuid,d,jsonb_build_array(jsonb_build_object('enrollment_id',(p||'33')::uuid,'status','absent','reason',null)),1,(p||'74')::uuid);
 if (result->>'version')::int<>2 or (select status from public.attendance_records where session_id=(p||'61')::uuid)<>'absent' then raise exception 'draft attendance not saved';end if;
 begin perform public.save_attendance_draft((p||'11')::uuid,d,'[]',2,(p||'75')::uuid);raise exception 'incomplete attendance accepted';exception when check_violation then null;end;
 begin perform public.save_attendance_draft((p||'11')::uuid,d,jsonb_build_array(jsonb_build_object('enrollment_id',(p||'32')::uuid,'status','present','reason',null)),2,(p||'76')::uuid);raise exception 'forged roster accepted';exception when insufficient_privilege then null;end;
 if (select version from public.attendance_sessions where id=(p||'61')::uuid)<>2 then raise exception 'partial attendance persisted';end if;
 perform public.provision_verified_account((p||'48')::uuid,'teacher',(p||'24')::uuid,null,'Synthetic new teacher');
 perform public.provision_verified_account((p||'48')::uuid,'teacher',(p||'24')::uuid,null,'Synthetic new teacher');
 begin perform public.provision_verified_account((p||'48')::uuid,'direction',(p||'24')::uuid,null,'Forbidden');raise exception 'direction escalation allowed';exception when invalid_parameter_value then null;end;
 perform public.provision_verified_account((p||'48')::uuid,'guardian',(p||'37')::uuid,(p||'31')::uuid,'Synthetic guardian provision');
 perform public.provision_verified_account((p||'49')::uuid,'student',(p||'31')::uuid,(p||'31')::uuid,'Synthetic student provision');
 perform public.revoke_guardian_link((p||'34')::uuid,(p||'30')::uuid);
 perform public.revoke_account_role((p||'41')::uuid,'teacher');
end $$;
-- Provisioned links work immediately under the existing session, no metadata change.
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000048',true);
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000048","role":"authenticated"}',true);
do $$ begin
 if (select array_agg(role) from public.my_access()) is distinct from array['guardian']
 or not exists(select 1 from public.students where id='30000000-0000-4000-8000-000000000031')
 or exists(select 1 from public.students where id='30000000-0000-4000-8000-000000000030') then raise exception 'guardian provisioning failed';end if;
end $$;
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000049',true);
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000049","role":"authenticated"}',true);
do $$ begin
 if (select array_agg(role) from public.my_access()) is distinct from array['student']
 or not exists(select 1 from public.students where id='30000000-0000-4000-8000-000000000031')
 or exists(select 1 from public.students where id='30000000-0000-4000-8000-000000000030') then raise exception 'student provisioning failed';end if;
end $$;
-- A verified guardian + student uses the union of authorized links, not metadata.
reset role;
select set_config('request.jwt.claim.sub','',true);
select set_config('request.jwt.claims','{}',true);
insert into private.account_roles(user_id,role,active) values('30000000-0000-4000-8000-000000000046','guardian',true);
insert into private.guardians(id,user_id,full_name) values('30000000-0000-4000-8000-000000000036','30000000-0000-4000-8000-000000000046','Synthetic multi-role');
insert into private.student_guardians(student_id,guardian_id,relationship,access_status,verified_at,verified_by,effective_from)
values('30000000-0000-4000-8000-000000000031','30000000-0000-4000-8000-000000000036','Test', 'verified',now(),'30000000-0000-4000-8000-000000000040',(now() at time zone 'America/Recife')::date);
set local role authenticated;
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000046',true);
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000046","role":"authenticated"}',true);
do $$ begin
 if (select array_agg(role order by role) from public.my_access()) is distinct from array['guardian','student']
 or (select count(id) from public.students where id in ('30000000-0000-4000-8000-000000000030','30000000-0000-4000-8000-000000000031'))<>2
 then raise exception 'multi-role union incorrect';end if;
end $$;
reset role;
select set_config('request.jwt.claim.sub','',true);
select set_config('request.jwt.claims','{}',true);
update private.student_accounts set active=false where user_id='30000000-0000-4000-8000-000000000046';
set local role authenticated;
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000046',true);
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000046","role":"authenticated"}',true);
do $$ begin
 if (select array_agg(role) from public.my_access()) is distinct from array['guardian']
 or exists(select 1 from public.students where id='30000000-0000-4000-8000-000000000030')
 or not exists(select 1 from public.students where id='30000000-0000-4000-8000-000000000031')
 then raise exception 'disabled student link retained access or removed valid guardian access';end if;
end $$;
-- Same claims as before revocation: access disappears before token refresh.
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000041',true);
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000041","role":"authenticated","user_metadata":{"role":"direction"},"app_metadata":{"role":"direction"}}',true);
do $$ begin if exists(select 1 from public.my_access()) or exists(select 1 from public.classes) or exists(select 1 from public.term_grades) or exists(select 1 from public.profiles) then raise exception 'revoked teacher still has access';end if;end $$;
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000043',true);
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000043","role":"authenticated"}',true);
do $$ begin if exists(select 1 from public.my_access()) or exists(select 1 from public.students) or exists(select 1 from public.term_grades) then raise exception 'revoked guardian still has access';end if;end $$;
reset role;
-- Teacher B's role remains active, assignment revoked: access must disappear.
select set_config('request.jwt.claim.sub','',true);
select set_config('request.jwt.claims','{}',true);
update public.teacher_class_assignments set active=false where id='30000000-0000-4000-8000-000000000026';
set local role authenticated;
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000042',true);
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000042","role":"authenticated"}',true);
do $$ begin if exists(select 1 from public.my_access()) or exists(select 1 from public.classes) then raise exception 'inactive teacher assignment still visible';end if;end $$;
reset role;
set local role anon;
do $$ begin
 begin perform public.my_access();raise exception 'anon RPC';exception when insufficient_privilege then null;end;
 begin perform id from public.students;raise exception 'anon table';exception when insufficient_privilege then null;end;
end $$;
reset role;
select 'ok 1 - role/relationship scopes, private fields, provision, grade RPC and immediate revocations';
rollback;
