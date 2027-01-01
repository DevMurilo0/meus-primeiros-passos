-- Synthetic local-only fixtures, simulated claims, transaction rolled back.
begin;
select '1..1';
do $$
declare y uuid; previous_y uuid; t uuid; rule_id uuid; d date:=date_trunc('year',private.today())::date;
 last date:=(d+interval '1 year')::date; p text:='60000000-0000-4000-8000-0000000000'; i int;
begin
 select id into y from public.academic_years where year=extract(year from d);
 if y is null then
  insert into public.academic_years(year,starts_on,ends_on) values(extract(year from d),d,last-1) returning id into y;
  for i in 1..4 loop insert into public.terms(academic_year_id,number,starts_on,ends_on)
    values(y,i,(d+(i-1)*interval '3 months')::date,(d+i*interval '3 months'-interval '1 day')::date);end loop;
 end if;
 update public.academic_years set status='open' where id=y;
 update public.terms set status='open' where academic_year_id=y;
 select id into t from public.terms where academic_year_id=y and number=1;
 -- Approval values are synthetic fixtures only, not school policy.
 insert into public.academic_rules(academic_year_id,version,activity_weight,exam_weight,grade_minimum,attendance_minimum,rounding_policy,status)
 values(y,998,0.5,0.5,5,75,'Synthetic test only','approved') returning id into rule_id;
 insert into public.classes(id,academic_year_id,grade_level_id,shift_id,name) values
 ((p||'10')::uuid,y,'10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003','Synthetic class A'),
 ((p||'11')::uuid,y,'10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003','Synthetic class C');
 insert into public.subjects(id,code,label) values
 ((p||'12')::uuid,'FAM-TEST-1','Synthetic subject published'),((p||'13')::uuid,'FAM-TEST-2','Synthetic subject annual draft'),((p||'14')::uuid,'FAM-TEST-3','Synthetic draft-only subject');
 insert into public.class_subjects(id,class_id,academic_year_id,subject_id) values
 ((p||'15')::uuid,(p||'10')::uuid,y,(p||'12')::uuid),((p||'16')::uuid,(p||'10')::uuid,y,(p||'13')::uuid),((p||'17')::uuid,(p||'10')::uuid,y,(p||'14')::uuid),((p||'18')::uuid,(p||'11')::uuid,y,(p||'12')::uuid);
 for i in 40..46 loop
  insert into auth.users(id) values((p||i)::uuid);
  insert into public.profiles(id,display_name) values((p||i)::uuid,'Synthetic account '||i);
 end loop;
 insert into private.account_roles(user_id,role,active) values
 ((p||'40')::uuid,'guardian',true),((p||'41')::uuid,'guardian',true),((p||'42')::uuid,'student',true),
 ((p||'43')::uuid,'direction',true),((p||'44')::uuid,'guardian',true),((p||'45')::uuid,'teacher',true),((p||'46')::uuid,'teacher',true);
 insert into public.students(id,full_name,birth_date) values
 ((p||'20')::uuid,'Synthetic child A','2018-01-01'),((p||'21')::uuid,'Synthetic child B','2018-01-01'),((p||'22')::uuid,'Synthetic child C','2018-01-01'),((p||'23')::uuid,'Synthetic child no enrollment','2018-01-01');
 insert into public.enrollments(id,student_id,class_id,academic_year_id,starts_on,ends_on) values
 ((p||'25')::uuid,(p||'20')::uuid,(p||'10')::uuid,y,d,last),
 ((p||'26')::uuid,(p||'21')::uuid,(p||'10')::uuid,y,d,last),
 ((p||'27')::uuid,(p||'22')::uuid,(p||'11')::uuid,y,d,last);
 -- An old-year enrollment remains in the database but is not accessible
 -- through the current-year family portal pending school policy.
 select id into previous_y from public.academic_years where year=extract(year from d)-1;
 if previous_y is null then
  insert into public.academic_years(year,starts_on,ends_on) values(extract(year from d)-1,(d-interval '1 year')::date,d-1) returning id into previous_y;
 end if;
 insert into public.classes(id,academic_year_id,grade_level_id,shift_id,name) values
 ((p||'19')::uuid,previous_y,'10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003','Synthetic prior year class');
 insert into public.enrollments(student_id,class_id,academic_year_id,starts_on,ends_on)
 select (p||'20')::uuid,(p||'19')::uuid,previous_y,starts_on,ends_on+1 from public.academic_years where id=previous_y;
 insert into private.guardians(id,user_id,full_name,contact_email) values
 ((p||'30')::uuid,(p||'40')::uuid,'Synthetic guardian A','synthetic-a@example.invalid'),
 ((p||'31')::uuid,(p||'41')::uuid,'Synthetic guardian B','synthetic-b@example.invalid'),
 ((p||'32')::uuid,(p||'44')::uuid,'Synthetic pending guardian',null);
 insert into private.student_guardians(student_id,guardian_id,relationship,access_status,verified_at,verified_by,effective_from) values
 ((p||'20')::uuid,(p||'30')::uuid,'Test','verified',now(),(p||'43')::uuid,d),
 ((p||'22')::uuid,(p||'30')::uuid,'Test','verified',now(),(p||'43')::uuid,d),
 ((p||'21')::uuid,(p||'31')::uuid,'Test','verified',now(),(p||'43')::uuid,d),
 ((p||'23')::uuid,(p||'31')::uuid,'Test','verified',now(),(p||'43')::uuid,d);
 insert into private.student_guardians(student_id,guardian_id,relationship,effective_from) values
 ((p||'21')::uuid,(p||'30')::uuid,'Test pending',d),((p||'20')::uuid,(p||'32')::uuid,'Test pending',d);
 insert into private.student_accounts(student_id,user_id,active,verified_at,verified_by) values((p||'20')::uuid,(p||'42')::uuid,true,now(),(p||'43')::uuid);
 -- Four published periods for A on two subjects so annual constraints are exercised.
 insert into public.term_grades(enrollment_id,class_id,academic_year_id,term_id,class_subject_id,activity_score,exam_score,publication_state,published_at,published_by)
 select (p||'25')::uuid,(p||'10')::uuid,y,term.id,cs.id,0,8,'published',now(),(p||'43')::uuid
 from public.terms term cross join public.class_subjects cs where term.academic_year_id=y and cs.id in ((p||'15')::uuid,(p||'16')::uuid);
 insert into public.term_grades(enrollment_id,class_id,academic_year_id,term_id,class_subject_id,activity_score,exam_score,publication_state,published_at,published_by) values
 ((p||'26')::uuid,(p||'10')::uuid,y,t,(p||'15')::uuid,9,9,'published',now(),(p||'43')::uuid),
 ((p||'27')::uuid,(p||'11')::uuid,y,t,(p||'18')::uuid,3,4,'published',now(),(p||'43')::uuid);
 insert into public.term_grades(enrollment_id,class_id,academic_year_id,term_id,class_subject_id,activity_score) values
 ((p||'25')::uuid,(p||'10')::uuid,y,t,(p||'17')::uuid,6);
 insert into public.annual_subject_results(student_id,academic_year_id,subject_id,approved_rule_id,final_score,outcome,publication_state,approved_by,approved_at) values
 ((p||'20')::uuid,y,(p||'12')::uuid,rule_id,4,'Synthetic published outcome','published',(p||'43')::uuid,now()),
 ((p||'20')::uuid,y,(p||'13')::uuid,rule_id,4,'Synthetic draft outcome','draft',null,null);
 insert into public.calendar_events(academic_year_id,term_id,class_id,starts_on,ends_on,type,title,publication_state) values
 (y,t,(p||'10')::uuid,d,d,'school_day','Synthetic public day A','published'),
 (y,t,(p||'11')::uuid,d,d,'school_day','Synthetic public day C','published'),
 (y,t,(p||'10')::uuid,d,d,'event','Synthetic secret calendar draft','draft');
 insert into public.attendance_sessions(id,class_id,academic_year_id,term_id,session_date) values
 ((p||'50')::uuid,(p||'10')::uuid,y,t,d),((p||'51')::uuid,(p||'11')::uuid,y,t,d);
 insert into public.attendance_records(session_id,enrollment_id,class_id,academic_year_id,status) values
 ((p||'50')::uuid,(p||'25')::uuid,(p||'10')::uuid,y,'justified'),
 ((p||'50')::uuid,(p||'26')::uuid,(p||'10')::uuid,y,'present'),
 ((p||'51')::uuid,(p||'27')::uuid,(p||'11')::uuid,y,'absent');
 insert into private.attendance_justifications(session_id,enrollment_id,reason) values
 ((p||'50')::uuid,(p||'25')::uuid,'Synthetic private reason');
 update public.attendance_sessions set status='finalized' where id=(p||'50')::uuid;
 insert into private.student_notes(student_id,enrollment_id,academic_year_id,term_id,author_id,category,body) values
 ((p||'20')::uuid,(p||'25')::uuid,y,t,(p||'43')::uuid,'observation','Synthetic internal observation');
 insert into public.teachers(id,user_id,full_name) values((p||'33')::uuid,(p||'45')::uuid,'Synthetic teacher'),((p||'34')::uuid,(p||'46')::uuid,'Synthetic other teacher');
 insert into public.teacher_class_assignments(teacher_id,class_id,starts_on,ends_on,active,all_subjects) values
 ((p||'33')::uuid,(p||'10')::uuid,d,last,true,true),((p||'34')::uuid,(p||'11')::uuid,d,last,true,true);
 insert into public.lesson_plans(id,class_id,academic_year_id,term_id,class_subject_id,plan_date,title,kind,owner_teacher_id) values
 ((p||'52')::uuid,(p||'10')::uuid,y,t,(p||'15')::uuid,d,'Synthetic private plan','Class',(p||'33')::uuid);
 insert into public.assignments(id,class_id,academic_year_id,term_id,class_subject_id,lesson_plan_id,title,instructions,due_on,publication_state,published_at) values
 ((p||'53')::uuid,(p||'10')::uuid,y,t,(p||'15')::uuid,(p||'52')::uuid,'Synthetic task A','Synthetic public instructions',d,'published',now()),
 ((p||'54')::uuid,(p||'10')::uuid,y,t,(p||'15')::uuid,null,'Synthetic secret task draft','Draft',d,'draft',null),
 ((p||'55')::uuid,(p||'11')::uuid,y,t,(p||'18')::uuid,null,'Synthetic task C','Other class',d,'published',now());
 insert into public.assignment_statuses(assignment_id,enrollment_id,class_id,academic_year_id,status) values
 ((p||'53')::uuid,(p||'25')::uuid,(p||'10')::uuid,y,'pending'),
 ((p||'53')::uuid,(p||'26')::uuid,(p||'10')::uuid,y,'completed');
 insert into public.announcements(academic_year_id,class_id,title,body,category,publication_state,published_at) values
 (y,(p||'10')::uuid,'Synthetic notice A','Public','Test','published',now()),
 (y,(p||'11')::uuid,'Synthetic notice C','Public','Test','published',now()),
 (y,(p||'10')::uuid,'Synthetic private notice draft','Draft','Test','draft',null),
 (y,null,'Synthetic school notice','Public','Test','published',now());
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub','60000000-0000-4000-8000-000000000045',true);
select set_config('request.jwt.claims','{"sub":"60000000-0000-4000-8000-000000000045","role":"authenticated"}',true);
do $$ declare c uuid:='60000000-0000-4000-8000-000000000010'; t uuid; begin
 select id into t from public.my_teacher_terms(c) where number=1;
 if (select count(*) from public.annual_subject_results where student_id='60000000-0000-4000-8000-000000000020')<>1
 or exists(select 1 from public.annual_subject_results where publication_state='draft')
 or jsonb_array_length(public.teacher_records(c,t)->'annual')<>1 then raise exception 'teacher annual disclosure mismatch';end if;
end $$;
select set_config('request.jwt.claim.sub','60000000-0000-4000-8000-000000000046',true);
select set_config('request.jwt.claims','{"sub":"60000000-0000-4000-8000-000000000046","role":"authenticated"}',true);
do $$ begin
 if exists(select 1 from public.annual_subject_results where student_id='60000000-0000-4000-8000-000000000020') then raise exception 'teacher other class annual leak';end if;
end $$;
select set_config('request.jwt.claim.sub','60000000-0000-4000-8000-000000000043',true);
select set_config('request.jwt.claims','{"sub":"60000000-0000-4000-8000-000000000043","role":"authenticated"}',true);
do $$ begin
 if (select count(*) from public.annual_subject_results where student_id='60000000-0000-4000-8000-000000000020')<>2 then raise exception 'direction review unavailable';end if;
end $$;
select set_config('request.jwt.claim.sub','60000000-0000-4000-8000-000000000040',true);
select set_config('request.jwt.claims','{"sub":"60000000-0000-4000-8000-000000000040","role":"authenticated"}',true);
do $$
declare p text:='60000000-0000-4000-8000-0000000000'; a uuid:=(p||'20')::uuid;b uuid:=(p||'21')::uuid;c uuid:=(p||'22')::uuid; j jsonb; k jsonb; term_id uuid; filtered jsonb;
begin
 if (select count(*) from public.get_family_students('guardian'))<>2 or exists(select 1 from public.get_family_students('guardian') where id=b) then raise exception 'guardian list leaked pending child';end if;
 if exists(select 1 from public.get_family_students('student')) then raise exception 'role substitution';end if;
 j:=public.get_family_summary(a,'guardian');k:=public.get_family_summary(c,'guardian');
 select (r->>'id')::uuid into term_id from jsonb_array_elements(j->'terms') r where r->>'number'='1';
 filtered:=public.get_family_summary(a,'guardian',term_id);
 if jsonb_array_length(filtered->'grades')<>2 or jsonb_array_length(filtered->'attendance')<>1 or jsonb_array_length(filtered->'annual')<>1 then raise exception 'term scope failed';end if;
 begin perform public.get_family_summary(a,'guardian',gen_random_uuid());raise exception 'forged bimestre accepted';exception when insufficient_privilege then null;end;
 if j->>'student_id'<>a::text or k->>'student_id'<>c::text or jsonb_array_length(j->'grades')<>8 or jsonb_array_length(k->'grades')<>1 then raise exception 'published grades mixed/omitted';end if;
 if jsonb_array_length(j->'enrollments')<>1 or j::text like '%Synthetic prior year class%' or exists(select 1 from jsonb_array_elements(j->'grades') r where r->>'enrollment_id'<>(p||'25')) or exists(select 1 from jsonb_array_elements(k->'grades') r where r->>'enrollment_id'<>(p||'27')) then raise exception 'foreign or historical enrollment leaked';end if;
 if not exists(select 1 from jsonb_array_elements(j->'grades') r where (r->>'activity_score')::numeric=0) or j::text like '%draft-only%' then raise exception 'zero or draft filtering';end if;
 if jsonb_array_length(j->'attendance')<>1 or j->'attendance'->0->>'status'<>'justified' or jsonb_array_length(k->'attendance')<>0 then raise exception 'finalized attendance filtering';end if;
 if jsonb_array_length(j->'annual')<>1 or j->'annual'->0->>'outcome'<>'Synthetic published outcome' or jsonb_array_length(k->'annual')<>0 then raise exception 'annual publication filtering';end if;
 if jsonb_array_length(j->'tasks')<>1 or j->'tasks'->0->>'status'<>'pending' or jsonb_array_length(k->'tasks')<>1 or k->'tasks'->0->'status'<>'null'::jsonb then raise exception 'task isolation';end if;
 if jsonb_array_length(j->'notices')<>2 or jsonb_array_length(k->'notices')<>2 or j::text like '%Synthetic notice C%' or k::text like '%Synthetic notice A%' then raise exception 'notice isolation';end if;
 if jsonb_array_length(j->'calendar')<>1 or jsonb_array_length(k->'calendar')<>1 or j::text like '%Synthetic public day C%' then raise exception 'calendar isolation';end if;
 if j::text ~ 'Synthetic private reason|Synthetic internal observation|Synthetic private plan|synthetic-a@example.invalid|lesson_plan_id|prior_values|Synthetic secret|Synthetic private notice' then raise exception 'private data leaked';end if;
 begin perform public.get_family_summary(b,'guardian');raise exception 'other child accepted';exception when insufficient_privilege then null;end;
 begin perform public.get_family_summary(a,'student');raise exception 'forged role accepted';exception when insufficient_privilege then null;end;
 if exists(select 1 from public.term_grades where enrollment_id=(p||'26')::uuid or publication_state='draft')
 or exists(select 1 from public.attendance_records where enrollment_id=(p||'26')::uuid)
 or exists(select 1 from public.lesson_plans where id=(p||'52')::uuid)
 or exists(select 1 from public.read_student_notes((p||'25')::uuid))
 or exists(select 1 from public.read_justification((p||'50')::uuid,(p||'25')::uuid))
 then raise exception 'direct RLS leak';end if;
 begin update public.assignment_statuses set status='completed' where assignment_id=(p||'53')::uuid;raise exception 'family write accepted';exception when insufficient_privilege then null;end;
 begin perform reason from private.attendance_justifications;raise exception 'private schema readable';exception when insufficient_privilege then null;end;
end $$;
-- Student must see only their own record, even when the guardian has siblings.
select set_config('request.jwt.claim.sub','60000000-0000-4000-8000-000000000042',true);
select set_config('request.jwt.claims','{"sub":"60000000-0000-4000-8000-000000000042","role":"authenticated"}',true);
do $$ declare a uuid:='60000000-0000-4000-8000-000000000020';begin
 if (select count(*) from public.get_family_students('student'))<>1 or (public.get_family_summary(a,'student')->>'student_id')<>a::text then raise exception 'student self access';end if;
 begin perform public.get_family_summary('60000000-0000-4000-8000-000000000022','student');raise exception 'student received sibling';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','60000000-0000-4000-8000-000000000041',true);
select set_config('request.jwt.claims','{"sub":"60000000-0000-4000-8000-000000000041","role":"authenticated"}',true);
do $$ declare j jsonb;begin
 j:=public.get_family_summary('60000000-0000-4000-8000-000000000023','guardian');
 if jsonb_array_length(j->'enrollments')<>0 or jsonb_array_length(j->'grades')<>0 or jsonb_array_length(j->'calendar')<>0 then raise exception 'empty enrollment leaked';end if;
end $$;
select set_config('request.jwt.claim.sub','60000000-0000-4000-8000-000000000044',true);
select set_config('request.jwt.claims','{"sub":"60000000-0000-4000-8000-000000000044","role":"authenticated"}',true);
do $$ begin
 if exists(select 1 from public.get_family_students('guardian')) then raise exception 'pending linked list';end if;
 begin perform public.get_family_summary('60000000-0000-4000-8000-000000000020','guardian');raise exception 'pending summary';exception when insufficient_privilege then null;end;
end $$;
-- Revocation with exactly the same claims as guardian A above.
reset role;
update private.student_guardians set access_status='revoked',revoked_at=now() where guardian_id='60000000-0000-4000-8000-000000000030' and student_id='60000000-0000-4000-8000-000000000020';
set local role authenticated;
select set_config('request.jwt.claim.sub','60000000-0000-4000-8000-000000000045',true);
select set_config('request.jwt.claims','{"sub":"60000000-0000-4000-8000-000000000045","role":"authenticated"}',true);
do $$ declare c uuid:='60000000-0000-4000-8000-000000000010'; t uuid; begin
 select id into t from public.my_teacher_terms(c) where number=1;
 if (select count(*) from public.annual_subject_results where student_id='60000000-0000-4000-8000-000000000020')<>1
 or exists(select 1 from public.annual_subject_results where publication_state='draft')
 or jsonb_array_length(public.teacher_records(c,t)->'annual')<>1 then raise exception 'teacher annual disclosure mismatch';end if;
end $$;
select set_config('request.jwt.claim.sub','60000000-0000-4000-8000-000000000046',true);
select set_config('request.jwt.claims','{"sub":"60000000-0000-4000-8000-000000000046","role":"authenticated"}',true);
do $$ begin
 if exists(select 1 from public.annual_subject_results where student_id='60000000-0000-4000-8000-000000000020') then raise exception 'teacher other class annual leak';end if;
end $$;
select set_config('request.jwt.claim.sub','60000000-0000-4000-8000-000000000043',true);
select set_config('request.jwt.claims','{"sub":"60000000-0000-4000-8000-000000000043","role":"authenticated"}',true);
do $$ begin
 if (select count(*) from public.annual_subject_results where student_id='60000000-0000-4000-8000-000000000020')<>2 then raise exception 'direction review unavailable';end if;
end $$;
select set_config('request.jwt.claim.sub','60000000-0000-4000-8000-000000000040',true);
select set_config('request.jwt.claims','{"sub":"60000000-0000-4000-8000-000000000040","role":"authenticated"}',true);
do $$ begin
 if (select count(*) from public.get_family_students('guardian'))<>1 then raise exception 'revoked child still listed';end if;
 begin perform public.get_family_summary('60000000-0000-4000-8000-000000000020','guardian');raise exception 'revoked summary';exception when insufficient_privilege then null;end;
 if (public.get_family_summary('60000000-0000-4000-8000-000000000022','guardian')->>'student_id')<>'60000000-0000-4000-8000-000000000022' then raise exception 'other verified child lost';end if;
end $$;
reset role;
set local role anon;
do $$ begin
 begin perform public.get_family_students('guardian');raise exception 'anon list';exception when insufficient_privilege then null;end;
 begin perform public.get_family_summary('60000000-0000-4000-8000-000000000020','guardian');raise exception 'anon summary';exception when insufficient_privilege then null;end;
end $$;
reset role;
select 'ok 1 - family published projections, sibling isolation, revocation, no writes';
rollback;
