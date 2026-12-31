-- Synthetic local transaction: direction, teacher, guardian. No Auth logins.
begin;
select '1..1';
insert into auth.users(id) values
 ('40000000-0000-4000-8000-000000000001'),('40000000-0000-4000-8000-000000000002'),('40000000-0000-4000-8000-000000000003');
insert into public.profiles(id,display_name) values('40000000-0000-4000-8000-000000000001','Synthetic direction');
insert into private.account_roles(user_id,role,active) values('40000000-0000-4000-8000-000000000001','direction',true);
set local role authenticated;
select set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"40000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$
declare y uuid:=gen_random_uuid(); term uuid:=gen_random_uuid(); gl uuid:=gen_random_uuid(); sh uuid:=gen_random_uuid(); sub uuid:=gen_random_uuid();
 c uuid:='40000000-0000-4000-8000-000000000010'; other_c uuid:=gen_random_uuid(); teacher uuid:='40000000-0000-4000-8000-000000000011';
 student uuid:='40000000-0000-4000-8000-000000000012'; guard uuid:='40000000-0000-4000-8000-000000000013';
 cs uuid:=gen_random_uuid(); asn uuid:='40000000-0000-4000-8000-000000000014'; en uuid:='40000000-0000-4000-8000-000000000015';
 today date:=(now() at time zone 'America/Recife')::date; d date:=make_date(extract(year from today)::int,1,1); last date:=(d+interval '1 year')::date;
 cy uuid; v timestamptz; result jsonb; req uuid:=gen_random_uuid(); payload jsonb;
begin
 payload:=jsonb_build_object('year',9998,'starts_on','9998-01-01','ends_on','9998-12-31','status','draft');
 result:=public.admin_save('academic_years',y,null,payload,req); v:=(result->>'updated_at')::timestamptz;
 result:=public.admin_save('academic_years',y,v,jsonb_set(payload,'{ends_on}','"9998-12-30"'),gen_random_uuid());
 if v=(result->>'updated_at')::timestamptz then raise exception 'revision unchanged';end if;
 begin perform public.admin_save('academic_years',y,v,payload,gen_random_uuid());raise exception 'stale edit accepted';exception when serialization_failure then null;end;
 begin perform public.admin_save('academic_years',gen_random_uuid(),null,payload,req);raise exception 'duplicate request accepted';exception when serialization_failure then null;end;
 result:=public.admin_save('terms',term,null,jsonb_build_object('academic_year_id',y,'number',1,'starts_on','9998-01-01','ends_on','9998-03-31','status','draft'),gen_random_uuid());
 perform public.admin_save('terms',term,(result->>'updated_at')::timestamptz,jsonb_build_object('academic_year_id',y,'number',1,'starts_on','9998-01-01','ends_on','9998-03-30','status','draft'),gen_random_uuid());
 perform public.admin_save('grade_levels',gl,null,'{"code":"TEST4","label":"Synthetic grade","education_stage":"elementary","evaluation_mode":"numeric","sort_order":1}',gen_random_uuid());
 perform public.admin_save('shifts',sh,null,'{"code":"TEST4","label":"Synthetic shift","active":true}',gen_random_uuid());
 result:=public.admin_save('subjects',sub,null,'{"code":"TEST4","label":"Synthetic subject","active":true}',gen_random_uuid());
 perform public.admin_save('subjects',sub,(result->>'updated_at')::timestamptz,'{"code":"TEST4","label":"Edited synthetic subject","active":true}',gen_random_uuid());
 select id into cy from public.academic_years where year=extract(year from today);
 if cy is null then cy:=gen_random_uuid();perform public.admin_save('academic_years',cy,null,jsonb_build_object('year',extract(year from today)::int,'starts_on',d,'ends_on',last-1,'status','draft'),gen_random_uuid());end if;
 if not exists(select 1 from public.terms where academic_year_id=cy) then perform public.admin_save('terms',gen_random_uuid(),null,jsonb_build_object('academic_year_id',cy,'number',1,'starts_on',d,'ends_on',d+89,'status','draft'),gen_random_uuid());end if;
 result:=public.admin_save('classes',c,null,jsonb_build_object('academic_year_id',cy,'grade_level_id',gl,'shift_id',sh,'name','Synthetic A'),gen_random_uuid());
 perform public.admin_save('classes',c,(result->>'updated_at')::timestamptz,jsonb_build_object('academic_year_id',cy,'grade_level_id',gl,'shift_id',sh,'name','Synthetic A edited'),gen_random_uuid());
 perform public.admin_save('classes',other_c,null,jsonb_build_object('academic_year_id',cy,'grade_level_id',gl,'shift_id',sh,'name','Synthetic B'),gen_random_uuid());
 result:=public.admin_save('teachers',teacher,null,'{"full_name":"Synthetic teacher"}',gen_random_uuid());
 perform public.admin_save('teachers',teacher,(result->>'updated_at')::timestamptz,'{"full_name":"Synthetic teacher edited"}',gen_random_uuid());
 result:=public.admin_save('students',student,null,'{"registration_number":"TEST4","full_name":"Synthetic child","birth_date":"2018-01-01"}',gen_random_uuid());
 perform public.admin_save('students',student,(result->>'updated_at')::timestamptz,'{"registration_number":"TEST4","full_name":"Synthetic child edited","birth_date":"2018-01-01"}',gen_random_uuid());
 result:=public.admin_save('guardians',guard,null,'{"full_name":"Synthetic guardian","contact_email":null,"contact_phone":null}',gen_random_uuid());
 perform public.admin_save('guardians',guard,(result->>'updated_at')::timestamptz,'{"full_name":"Synthetic guardian edited","contact_email":null,"contact_phone":null}',gen_random_uuid());
 perform public.admin_save('class_subjects',cs,null,jsonb_build_object('class_id',c,'subject_id',sub),gen_random_uuid());
 payload:=jsonb_build_object('student_id',student,'class_id',c,'starts_on',d,'ends_on',last,'call_number',1);
 perform public.admin_save('enrollments',en,null,payload,gen_random_uuid());
 begin perform public.admin_save('enrollments',gen_random_uuid(),null,jsonb_set(payload,'{class_id}',to_jsonb(other_c)),gen_random_uuid());raise exception 'overlap accepted';exception when exclusion_violation then null;end;
 payload:=jsonb_build_object('teacher_id',teacher,'class_id',c,'starts_on',d,'ends_on',last,'can_manage_students',false,'can_record_attendance',false,'can_edit_notes',false,'all_subjects',false,'subject_ids',jsonb_build_array(cs));
 begin perform public.admin_save('teacher_assignments',asn,null,jsonb_set(payload,'{subject_ids}',jsonb_build_array(gen_random_uuid())),gen_random_uuid());raise exception 'invalid discipline accepted';exception when check_violation then null;end;
 perform public.admin_save('teacher_assignments',asn,null,payload,gen_random_uuid());
 perform public.admin_save('guardian_links',guard,null,jsonb_build_object('student_id',student,'relationship','Synthetic','effective_from',d),gen_random_uuid());
 perform public.provision_verified_account('40000000-0000-4000-8000-000000000002','teacher',teacher,null,'Synthetic teacher');
 perform public.provision_verified_account('40000000-0000-4000-8000-000000000003','guardian',guard,student,'Synthetic guardian');
 if not exists(select 1 from jsonb_array_elements(public.admin_snapshot()->'guardians') r where r->>'id'=guard::text and r->>'full_name'='Synthetic guardian edited')
 or not exists(select 1 from jsonb_array_elements(public.admin_snapshot()->'teacher_subjects') r where r->>'teacher_class_assignment_id'=asn::text and r->>'class_subject_id'=cs::text) then raise exception 'list projection missing';end if;
 begin perform public.admin_save('teachers',gen_random_uuid(),null,'{"full_name":"Synthetic","user_id":"40000000-0000-4000-8000-000000000002"}',gen_random_uuid());raise exception 'injected role/actor field';exception when invalid_parameter_value then null;end;
end $$;
-- Teacher and guardian cannot read admin lists or write any resource.
select set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"40000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$ begin
 if (select count(*) from public.my_teacher_classes())<>1 or not exists(select 1 from public.my_teacher_classes() where id='40000000-0000-4000-8000-000000000010') then raise exception 'teacher scope';end if;
 if not exists(select 1 from public.my_teacher_terms('40000000-0000-4000-8000-000000000010')) or exists(select 1 from public.my_teacher_terms('10000000-0000-4000-8000-000000000011')) then raise exception 'teacher term scope';end if;
 begin perform public.admin_snapshot();raise exception 'teacher admin read';exception when insufficient_privilege then null;end;
 begin perform public.admin_save('students',gen_random_uuid(),null,'{}',gen_random_uuid());raise exception 'teacher admin write';exception when insufficient_privilege then null;end;
 begin perform public.admin_end('enrollments',gen_random_uuid(),now(),'{}',gen_random_uuid());raise exception 'teacher admin end';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"40000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
do $$ begin
 if exists(select 1 from public.my_teacher_classes()) then raise exception 'guardian teacher class leak';end if;
 begin perform public.admin_snapshot();raise exception 'guardian admin read';exception when insufficient_privilege then null;end;
 begin perform public.admin_save('teachers',gen_random_uuid(),null,'{}',gen_random_uuid());raise exception 'guardian admin write';exception when insufficient_privilege then null;end;
 begin perform public.admin_end('teacher_assignments',gen_random_uuid(),now(),'{}',gen_random_uuid());raise exception 'guardian admin end';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"40000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$ declare v timestamptz; d date:=(now() at time zone 'America/Recife')::date+1;begin
 select updated_at into v from public.enrollments where id='40000000-0000-4000-8000-000000000015';
 perform public.admin_end('enrollments','40000000-0000-4000-8000-000000000015',v,jsonb_build_object('ends_on',d),gen_random_uuid());
 select updated_at into v from public.teacher_class_assignments where id='40000000-0000-4000-8000-000000000014';
 perform public.admin_end('teacher_assignments','40000000-0000-4000-8000-000000000014',v,jsonb_build_object('ends_on',d),gen_random_uuid());
 select (r->>'updated_at')::timestamptz into v from jsonb_array_elements(public.admin_snapshot()->'guardian_links') r where r->>'guardian_id'='40000000-0000-4000-8000-000000000013';
 perform public.admin_end('guardian_links','40000000-0000-4000-8000-000000000013',v,'{"student_id":"40000000-0000-4000-8000-000000000012"}',gen_random_uuid());
end $$;
reset role;
do $$ begin
 if not exists(select 1 from public.enrollments where id='40000000-0000-4000-8000-000000000015' and status='ended')
 or not exists(select 1 from public.teacher_class_assignments where id='40000000-0000-4000-8000-000000000014' and not active)
 or not exists(select 1 from public.teacher_subject_assignments where teacher_class_assignment_id='40000000-0000-4000-8000-000000000014')
 or not exists(select 1 from private.student_guardians where guardian_id='40000000-0000-4000-8000-000000000013' and access_status='revoked')
 or (select count(*) from private.audit_events where actor_id='40000000-0000-4000-8000-000000000001' and action='admin_end')<>3 then raise exception 'history/audit lost';end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"40000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$ begin if exists(select 1 from public.my_teacher_classes()) or exists(select 1 from public.my_access()) then raise exception 'teacher still authorized';end if;end $$;
select set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"40000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
do $$ begin if exists(select 1 from public.my_access()) then raise exception 'guardian still authorized';end if;end $$;
reset role;
set local role anon;
do $$ begin
 begin perform public.admin_snapshot();raise exception 'anon admin read';exception when insufficient_privilege then null;end;
 begin perform public.admin_save('students',gen_random_uuid(),null,'{}',gen_random_uuid());raise exception 'anon admin write';exception when insufficient_privilege then null;end;
 begin perform public.my_teacher_classes();raise exception 'anon teacher read';exception when insufficient_privilege then null;end;
end $$;
reset role;
select 'ok 1 - administration, authorization, conflict, history, audit';
rollback;
