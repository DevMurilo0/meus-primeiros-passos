-- Synthetic local-only transaction. All fixture changes rolled back.
begin;
select '1..1';
do $$
declare y uuid; t uuid; d date:=date_trunc('year',private.today())::date; last date:=(d+interval '1 year')::date; 
 p text:='50000000-0000-4000-8000-0000000000';
begin
 select id into y from public.academic_years where year=extract(year from d);
 if y is null then insert into public.academic_years(year,starts_on,ends_on) values(extract(year from d),d,last-1) returning id into y;
 insert into public.terms(academic_year_id,number,starts_on,ends_on) select y,i,(d+(i-1)*interval '3 months')::date,(d+i*interval '3 months'-interval '1 day')::date from generate_series(1,4) i;end if;
 update public.academic_years set status='open' where id=y;
 update public.terms set status='open' where academic_year_id=y;
 select id into t from public.terms where academic_year_id=y and number=1;
 insert into public.classes(id,academic_year_id,grade_level_id,shift_id,name) values
 ((p||'10')::uuid,y,'10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003','Synthetic A'),
 ((p||'11')::uuid,y,'10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003','Synthetic B'),
 ((p||'12')::uuid,y,'10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003','Synthetic infant');
 insert into public.class_subjects(id,class_id,academic_year_id,subject_id) values
 ((p||'13')::uuid,(p||'10')::uuid,y,'10000000-0000-4000-8000-000000000004'),
 ((p||'14')::uuid,(p||'12')::uuid,y,'10000000-0000-4000-8000-000000000004');
 insert into auth.users(id) values ((p||'40')::uuid),((p||'41')::uuid),((p||'42')::uuid);
 insert into public.profiles(id,display_name) values ((p||'40')::uuid,'Synthetic teacher'),((p||'41')::uuid,'Synthetic other'),((p||'42')::uuid,'Synthetic direction');
 insert into private.account_roles(user_id,role,active) values((p||'40')::uuid,'teacher',true),((p||'41')::uuid,'teacher',true),((p||'42')::uuid,'direction',true);
 insert into public.teachers(id,user_id,full_name) values((p||'20')::uuid,(p||'40')::uuid,'Synthetic A'),((p||'21')::uuid,(p||'41')::uuid,'Synthetic B');
 insert into public.teacher_class_assignments(teacher_id,class_id,starts_on,ends_on,active,all_subjects,can_record_attendance,can_edit_notes) values
 ((p||'20')::uuid,(p||'10')::uuid,d,last,true,true,true,true),((p||'21')::uuid,(p||'11')::uuid,d,last,true,true,true,false),((p||'20')::uuid,(p||'12')::uuid,d,last,true,true,true,true);
 insert into public.students(id,full_name,birth_date) values((p||'30')::uuid,'Synthetic child A','2018-01-01'),((p||'31')::uuid,'Synthetic child B','2018-01-01'),((p||'32')::uuid,'Synthetic infant','2021-01-01'),((p||'33')::uuid,'Synthetic transfer','2018-01-01');
 insert into public.enrollments(id,student_id,class_id,academic_year_id,starts_on,ends_on) values
 ((p||'34')::uuid,(p||'30')::uuid,(p||'10')::uuid,y,d,last),((p||'35')::uuid,(p||'31')::uuid,(p||'10')::uuid,y,d,last),((p||'36')::uuid,(p||'32')::uuid,(p||'12')::uuid,y,d,last),((p||'37')::uuid,(p||'33')::uuid,(p||'10')::uuid,y,d,last);
 insert into public.calendar_events(academic_year_id,term_id,class_id,starts_on,ends_on,type,title,publication_state) values(y,t,(p||'10')::uuid,d,d,'school_day','Synthetic day','published');
 insert into private.student_notes(student_id,enrollment_id,academic_year_id,term_id,author_id,category,body) values((p||'30')::uuid,(p||'34')::uuid,y,t,(p||'40')::uuid,'observation','Synthetic internal note');
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000040',true);
select set_config('request.jwt.claims','{"sub":"50000000-0000-4000-8000-000000000040","role":"authenticated"}',true);
do $$
declare p text:='50000000-0000-4000-8000-0000000000'; c uuid:=(p||'10')::uuid; s uuid:=(p||'13')::uuid; e uuid:=(p||'34')::uuid; t uuid;
 d date:=date_trunc('year',current_date)::date; a jsonb; req uuid:=gen_random_uuid(); g jsonb; pl jsonb;
begin
 select id,starts_on into t,d from public.my_teacher_terms(c) where number=1;
 a:=public.teacher_records(c,t);
 if jsonb_array_length(a->'roster')<>3 or jsonb_array_length(a->'notes')<>1 or not (a->>'numeric')::boolean then raise exception 'bad scoped snapshot';end if;
 if (public.teacher_attendance(c,t,d)->>'status')<>'missing' then raise exception 'missing day not distinguished';end if;
 g:=jsonb_build_array(jsonb_build_object('enrollment_id',e,'expected_version',0,'activity_score',null,'exam_score',0),jsonb_build_object('enrollment_id',(p||'35')::uuid,'expected_version',0,'activity_score',11,'exam_score',null));
 begin perform public.save_grade_batch(c,t,s,g,gen_random_uuid());raise exception 'invalid grade accepted';exception when check_violation then null;end;
 if exists(select 1 from public.term_grades where class_id=c) then raise exception 'partial write';end if;
 g:=jsonb_build_array(jsonb_build_object('enrollment_id',e,'expected_version',0,'activity_score',null,'exam_score',0));
 perform public.save_grade_batch(c,t,s,g,req);
 begin perform public.save_grade_batch(c,t,s,g,req);raise exception 'replay accepted';exception when serialization_failure then null;end;
 begin perform public.save_grade_batch(c,t,s,g,gen_random_uuid());raise exception 'stale version';exception when serialization_failure then null;end;
 perform public.save_grade_batch(c,t,s,jsonb_build_array(jsonb_build_object('enrollment_id',e,'expected_version',1,'activity_score',7,'exam_score',null)),gen_random_uuid());
 begin perform public.save_grade_batch((p||'12')::uuid,t,(p||'14')::uuid,jsonb_build_array(jsonb_build_object('enrollment_id',(p||'36')::uuid,'expected_version',0,'activity_score',5,'exam_score',null)),gen_random_uuid());raise exception 'infant numeric accepted';exception when check_violation then null;end;
 a:=jsonb_build_array(jsonb_build_object('enrollment_id',e,'status','justified','reason','Synthetic reason'),jsonb_build_object('enrollment_id',(p||'35')::uuid,'status','absent','reason',null),jsonb_build_object('enrollment_id',(p||'37')::uuid,'status','present','reason',null));
 req:=gen_random_uuid();perform public.save_attendance_draft(c,d,a,0,req);
 begin perform public.save_attendance_draft(c,d,a,0,req);raise exception 'duplicate request';exception when serialization_failure then null;end;
 begin perform public.save_attendance_draft(c,d,a,0,gen_random_uuid());raise exception 'stale attendance';exception when serialization_failure then null;end;
 perform public.save_attendance_draft(c,d,jsonb_set(a,'{1,status}','"present"'),1,gen_random_uuid());
 if (public.teacher_attendance(c,t,d)->>'version')::int<>2 then raise exception 'bad session revision';end if;
 pl:=jsonb_build_object('class_subject_id',s,'plan_date',d,'title','Synthetic plan','kind','Class','duration_minutes',40,'description',null,'objectives',null,'materials',null,'procedure',null,'assessment',null,'homework',null,'notes',null,'outcome',null,'status','planned');
 -- Fundamental needs a component; infant may use a general plan.
 begin perform public.save_teacher_plan(c,t,gen_random_uuid(),0,jsonb_set(pl,'{class_subject_id}','null'),gen_random_uuid());raise exception 'numeric plan without subject accepted';exception when check_violation then null;end;
 perform public.save_teacher_plan((p||'12')::uuid,t,gen_random_uuid(),0,jsonb_set(pl,'{class_subject_id}','null'),gen_random_uuid());
 req:=gen_random_uuid();perform public.save_teacher_plan(c,t,(p||'50')::uuid,0,pl,req);
 begin perform public.save_teacher_plan(c,t,(p||'50')::uuid,1,pl,req);raise exception 'plan replay';exception when serialization_failure then null;end;
 perform public.save_teacher_plan(c,t,(p||'50')::uuid,1,jsonb_set(pl,'{status}','"completed"'),gen_random_uuid());
 begin perform public.save_teacher_plan(c,t,(p||'50')::uuid,1,pl,gen_random_uuid());raise exception 'plan stale';exception when serialization_failure then null;end;
 if jsonb_array_length(public.teacher_records(c,t)->'tasks')<>0 then raise exception 'plan leaked as task';end if;
end $$;
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000041',true);
select set_config('request.jwt.claims','{"sub":"50000000-0000-4000-8000-000000000041","role":"authenticated"}',true);
do $$ declare t uuid;d date; c uuid:='50000000-0000-4000-8000-000000000010';begin
 select id,starts_on into t,d from public.my_teacher_terms('50000000-0000-4000-8000-000000000011') where number=1;
 begin perform public.teacher_records(c,t);raise exception 'other class read';exception when insufficient_privilege then null;end;
 begin perform public.teacher_attendance(c,t,d);raise exception 'other roster';exception when insufficient_privilege then null;end;
 begin perform public.save_teacher_plan(c,t,gen_random_uuid(),0,jsonb_build_object('class_subject_id','50000000-0000-4000-8000-000000000013','plan_date',d,'title','Synthetic forbidden','kind','Class','duration_minutes',40,'description',null,'objectives',null,'materials',null,'procedure',null,'assessment',null,'homework',null,'notes',null,'outcome',null,'status','planned'),gen_random_uuid());raise exception 'other writes';exception when insufficient_privilege then null;end;
 begin perform public.save_grade_batch(c,t,'50000000-0000-4000-8000-000000000013','[{"enrollment_id":"50000000-0000-4000-8000-000000000034","expected_version":2,"activity_score":1,"exam_score":null}]',gen_random_uuid());raise exception 'other grade write';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000042',true);
select set_config('request.jwt.claims','{"sub":"50000000-0000-4000-8000-000000000042","role":"authenticated"}',true);
do $$ declare p text:='50000000-0000-4000-8000-0000000000';d date;last date;v timestamptz;begin
 select starts_on+1,ends_on,updated_at into d,last,v from public.enrollments where id=(p||'37')::uuid;
 perform public.admin_end('enrollments',(p||'37')::uuid,v,jsonb_build_object('ends_on',d),gen_random_uuid());
 perform public.admin_save('enrollments',(p||'38')::uuid,null,jsonb_build_object('student_id',(p||'33')::uuid,'class_id',(p||'11')::uuid,'starts_on',d,'ends_on',last,'call_number',null),gen_random_uuid());
end $$;
reset role;
do $$ begin
 if not exists(select 1 from public.attendance_records where enrollment_id='50000000-0000-4000-8000-000000000037' and status='present') or not exists(select 1 from public.enrollments where id='50000000-0000-4000-8000-000000000037' and status='ended') or not exists(select 1 from public.enrollments where id='50000000-0000-4000-8000-000000000038') then raise exception 'transfer history lost';end if;
 if not exists(select 1 from private.audit_events where action='prior_grade' and actor_id='50000000-0000-4000-8000-000000000040' and prior_values->>'exam_score'='0') or not exists(select 1 from private.audit_events where action='prior_attendance' and actor_id='50000000-0000-4000-8000-000000000040' and prior_values->>'status'='absent') then raise exception 'revision history missing';end if;
end $$;
select 'ok 1 - records, rollback, conflicts, isolated scope and historical transfer';
rollback;
