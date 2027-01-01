-- Synthetic-only integration. Local transaction, simulated claims and clock.
begin;
select '1..1';
-- Test the end-of-year workflow even when run on Jan 1. Restored by rollback.
create or replace function private.today() returns date language sql stable set search_path='' as $$
 select (date_trunc('year',now() at time zone 'America/Recife')+interval '1 year'-interval '1 day')::date
$$;
do $$
declare p text:='80000000-0000-4000-8000-0000000000'; y uuid; d date:=date_trunc('year',private.today())::date; last date:=private.today()+1;
 t uuid; i int;
begin
 select id into y from public.academic_years where year=extract(year from d);
 if y is null then
  insert into public.academic_years(year,starts_on,ends_on) values(extract(year from d),d,last-1) returning id into y;
  insert into public.terms(academic_year_id,number,starts_on,ends_on)
  select y,q.n,(d+(q.n-1)*interval '3 months')::date,(d+q.n*interval '3 months'-interval '1 day')::date from generate_series(1,4) q(n);
 end if;
 update public.academic_years set status='open' where id=y;
 update public.terms set status='open' where academic_year_id=y;
 select id into t from public.terms where academic_year_id=y and number=1;
 for i in 40..43 loop
  insert into auth.users(id) values((p||i)::uuid);
  insert into public.profiles(id,display_name) values((p||i)::uuid,'Synthetic rule account');
 end loop;
 insert into private.account_roles(user_id,role,active) values((p||'40')::uuid,'direction',true),((p||'41')::uuid,'teacher',true),((p||'42')::uuid,'teacher',true),((p||'43')::uuid,'student',true);
 insert into public.classes(id,academic_year_id,grade_level_id,shift_id,name) values
 ((p||'10')::uuid,y,'10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003','Synthetic rules A'),
 ((p||'11')::uuid,y,'10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003','Synthetic rules B');
 insert into public.subjects(id,code,label) values((p||'12')::uuid,'RULES-8','Synthetic subject');
 insert into public.class_subjects(id,class_id,academic_year_id,subject_id) values((p||'13')::uuid,(p||'10')::uuid,y,(p||'12')::uuid);
 insert into public.teachers(id,user_id,full_name) values((p||'20')::uuid,(p||'41')::uuid,'Synthetic A'),((p||'21')::uuid,(p||'42')::uuid,'Synthetic B');
 insert into public.teacher_class_assignments(teacher_id,class_id,starts_on,ends_on,active,all_subjects,can_record_attendance) values
 ((p||'20')::uuid,(p||'10')::uuid,d,last,true,true,true),((p||'21')::uuid,(p||'11')::uuid,d,last,true,true,true);
 insert into public.students(id,full_name,birth_date) values((p||'30')::uuid,'Synthetic pupil A','2018-01-01'),((p||'31')::uuid,'Synthetic pupil B','2018-01-01'),((p||'32')::uuid,'Synthetic incomplete','2018-01-01');
 insert into public.enrollments(id,student_id,class_id,academic_year_id,starts_on,ends_on) values
 ((p||'33')::uuid,(p||'30')::uuid,(p||'10')::uuid,y,d,last),((p||'34')::uuid,(p||'31')::uuid,(p||'10')::uuid,y,d,last),((p||'35')::uuid,(p||'32')::uuid,(p||'10')::uuid,y,d,last);
 insert into private.student_accounts(student_id,user_id,active,verified_at,verified_by) values((p||'30')::uuid,(p||'43')::uuid,true,now(),(p||'40')::uuid);
 insert into public.calendar_events(academic_year_id,term_id,class_id,starts_on,ends_on,type,title,publication_state) values(y,t,(p||'10')::uuid,d,d,'school_day','Synthetic day','published');
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','80000000-0000-4000-8000-000000000040',true);
select set_config('request.jwt.claims','{"sub":"80000000-0000-4000-8000-000000000040","role":"authenticated"}',true);
do $$ declare y uuid; snap jsonb; begin
 select academic_year_id into y from public.classes where id='80000000-0000-4000-8000-000000000010';
 snap:=public.school_rules_snapshot(y);
 perform public.save_school_rule(y,(snap->>'version')::bigint,0.5,0.5,6,75,'higher',true,gen_random_uuid());
end $$;
select set_config('request.jwt.claim.sub','80000000-0000-4000-8000-000000000041',true);
select set_config('request.jwt.claims','{"sub":"80000000-0000-4000-8000-000000000041","role":"authenticated"}',true);
do $$
declare p text:='80000000-0000-4000-8000-0000000000'; c uuid:=(p||'10')::uuid; s uuid:=(p||'13')::uuid; t uuid; d date; g jsonb; gid uuid; v bigint; j jsonb;
begin
 select id,starts_on into t,d from public.my_teacher_terms(c) where number=1;
 perform public.save_grade_batch(c,t,s,jsonb_build_array(
 jsonb_build_object('enrollment_id',p||'33','expected_version',0,'activity_score',4,'exam_score',6),
 jsonb_build_object('enrollment_id',p||'34','expected_version',0,'activity_score',8,'exam_score',8),
 jsonb_build_object('enrollment_id',p||'35','expected_version',0,'activity_score',0,'exam_score',null)),gen_random_uuid());
 j:=public.teacher_records(c,t);
 select value into g from jsonb_array_elements(j->'grades') where value->>'enrollment_id'=p||'33';
 if (g->>'original_score')::numeric is distinct from 5 or (g->>'term_score')::numeric is distinct from 5 then raise exception 'incorrect average';end if;
 if exists(select 1 from jsonb_array_elements(j->'grades') where value->>'enrollment_id'=p||'35' and value->>'term_score' is not null) then raise exception 'incomplete became numeric';end if;
 gid:=(g->>'id')::uuid;v:=(g->>'version')::bigint;
 j:=public.save_recovery(gid,v,3,gen_random_uuid());
 if (j->>'score')::numeric is distinct from 5 then raise exception 'lower recovery replaced original';end if;
 j:=public.save_recovery(gid,(j->>'version')::bigint,9,gen_random_uuid());
 if (j->>'score')::numeric is distinct from 9 then raise exception 'higher recovery not used';end if;
 perform public.save_attendance_draft(c,d,jsonb_build_array(
 jsonb_build_object('enrollment_id',p||'33','status','justified','reason','Synthetic reason'),
 jsonb_build_object('enrollment_id',p||'34','status','absent','reason',null),
 jsonb_build_object('enrollment_id',p||'35','status','present','reason',null)),0,gen_random_uuid());
 for t in select id from public.my_teacher_terms(c) where number>1 loop
  perform public.save_grade_batch(c,t,s,jsonb_build_array(jsonb_build_object('enrollment_id',p||'33','expected_version',0,'activity_score',7,'exam_score',7),jsonb_build_object('enrollment_id',p||'34','expected_version',0,'activity_score',8,'exam_score',8)),gen_random_uuid());
 end loop;
end $$;
select set_config('request.jwt.claim.sub','80000000-0000-4000-8000-000000000042',true);
select set_config('request.jwt.claims','{"sub":"80000000-0000-4000-8000-000000000042","role":"authenticated"}',true);
do $$ declare gid uuid; begin
 -- Guess a real ID via synthetic owner fixture saved in settings below; scope denial even with valid ID.
 begin perform public.school_rules_snapshot(gen_random_uuid());raise exception 'teacher admin read';exception when insufficient_privilege then null;end;
 begin perform public.save_recovery(gen_random_uuid(),1,9,gen_random_uuid());raise exception 'foreign recovery';exception when insufficient_privilege then null;end;
end $$;
reset role;
select set_config('mpp.test.recovery_id',(select id::text from public.term_grades where enrollment_id='80000000-0000-4000-8000-000000000033' and recovery_score=9),true);
set local role authenticated;
do $$ begin
 begin perform public.save_recovery(current_setting('mpp.test.recovery_id')::uuid,3,10,gen_random_uuid());raise exception 'other teacher recovery';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','80000000-0000-4000-8000-000000000043',true);
select set_config('request.jwt.claims','{"sub":"80000000-0000-4000-8000-000000000043","role":"authenticated"}',true);
do $$ begin
 if jsonb_array_length(public.get_family_summary('80000000-0000-4000-8000-000000000030','student')->'grades')<>0 then raise exception 'draft leaked';end if;
end $$;
select set_config('request.jwt.claim.sub','80000000-0000-4000-8000-000000000040',true);
select set_config('request.jwt.claims','{"sub":"80000000-0000-4000-8000-000000000040","role":"authenticated"}',true);
do $$
declare y uuid; snap jsonb; t jsonb; c jsonb; r uuid; j jsonb; ver bigint;
begin
 select academic_year_id into y from public.classes where id='80000000-0000-4000-8000-000000000010';
 snap:=public.school_rules_snapshot(y);r:=(snap->'rules'->0->>'id')::uuid;
 select value into c from jsonb_array_elements(snap->'calls') where value->>'name'='Synthetic rules A';
 perform public.finalize_school_call((c->>'id')::uuid,(c->>'version')::bigint,gen_random_uuid());
 snap:=public.school_rules_snapshot(y);
 if not exists(select 1 from jsonb_array_elements(snap->'frequency') where value->>'student_id'='80000000-0000-4000-8000-000000000030' and (value->>'percentage')::numeric=100)
 or not exists(select 1 from jsonb_array_elements(snap->'frequency') where value->>'student_id'='80000000-0000-4000-8000-000000000031' and (value->>'percentage')::numeric<(value->>'minimum')::numeric) then raise exception 'frequency wrong';end if;
 for t in select value from jsonb_array_elements(snap->'terms') loop
  perform public.school_term_action((t->>'id')::uuid,(t->>'updated_at')::timestamptz,'close',null,gen_random_uuid());
  if t->>'number'='1' then
   perform set_config('request.jwt.claim.sub','80000000-0000-4000-8000-000000000043',true);
   perform set_config('request.jwt.claims','{"sub":"80000000-0000-4000-8000-000000000043","role":"authenticated"}',true);
   if jsonb_array_length(public.get_family_summary('80000000-0000-4000-8000-000000000030','student',(t->>'id')::uuid)->'grades')<>0 then raise exception 'closed but unpublished grades leaked';end if;
   perform set_config('request.jwt.claim.sub','80000000-0000-4000-8000-000000000040',true);
   perform set_config('request.jwt.claims','{"sub":"80000000-0000-4000-8000-000000000040","role":"authenticated"}',true);
  end if;
  select value into t from jsonb_array_elements(public.school_rules_snapshot(y)->'terms') where value->>'id'=t->>'id';
  perform public.school_term_action((t->>'id')::uuid,(t->>'updated_at')::timestamptz,'publish',null,gen_random_uuid());
 end loop;
 j:=public.publish_school_annual('80000000-0000-4000-8000-000000000030',y,'80000000-0000-4000-8000-000000000012',r,0,gen_random_uuid());
 if (j->>'score')::numeric is distinct from 7.5 or j->>'outcome'<>'Aprovado' then raise exception 'annual mean/outcome wrong';end if;
 j:=public.publish_school_annual('80000000-0000-4000-8000-000000000031',y,'80000000-0000-4000-8000-000000000012',r,0,gen_random_uuid());
 if j->>'outcome'<>'Frequência insuficiente' then raise exception 'annual attendance ignored';end if;
 ver:=(snap->>'version')::bigint;
 perform public.save_school_rule(y,ver,0.8,0.2,9,90,'replace',false,gen_random_uuid());
end $$;
reset role;
do $$ begin
 begin update public.term_grades set activity_score=10 where id=current_setting('mpp.test.recovery_id')::uuid;
  raise exception 'closed raw grade changed by maintenance';exception when check_violation then null;end;
 if has_column_privilege('authenticated','public.term_grades','recovery_score','UPDATE') or has_column_privilege('authenticated','public.terms','rule_id','UPDATE') then raise exception 'direct mutation grant';end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','80000000-0000-4000-8000-000000000041',true);
select set_config('request.jwt.claims','{"sub":"80000000-0000-4000-8000-000000000041","role":"authenticated"}',true);
do $$ declare c uuid:='80000000-0000-4000-8000-000000000010';t uuid;j jsonb;begin
 select id into t from public.my_teacher_terms(c) where number=1;
 j:=public.teacher_records(c,t);
 if not exists(select 1 from jsonb_array_elements(j->'grades') where value->>'enrollment_id'='80000000-0000-4000-8000-000000000033' and (value->>'term_score')::numeric=9 and (value->>'original_score')::numeric=5)
 or (j->'rule'->>'grade_minimum')::numeric<>6 then raise exception 'closed grade reinterpreted';end if;
 begin perform public.save_grade_batch(c,t,'80000000-0000-4000-8000-000000000013',jsonb_build_array(jsonb_build_object('enrollment_id','80000000-0000-4000-8000-000000000033','expected_version',5,'activity_score',10,'exam_score',10)),gen_random_uuid());raise exception 'closed grade editable';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','80000000-0000-4000-8000-000000000043',true);
select set_config('request.jwt.claims','{"sub":"80000000-0000-4000-8000-000000000043","role":"authenticated"}',true);
do $$ declare j jsonb;begin
 j:=public.get_family_summary('80000000-0000-4000-8000-000000000030','student');
 if jsonb_array_length(j->'grades')<>4 or jsonb_array_length(j->'annual')<>1 or (j->'annual'->0->>'final_score')::numeric is distinct from 7.5 or not exists(select 1 from jsonb_array_elements(j->'grades') where (value->>'term_score')::numeric=9)
 or not exists(select 1 from jsonb_array_elements(j->'attendance') where value->>'status'='justified' and (value->>'counts_as_presence')::boolean) then raise exception 'published family projection wrong';end if;
end $$;
select set_config('request.jwt.claim.sub','80000000-0000-4000-8000-000000000040',true);
select set_config('request.jwt.claims','{"sub":"80000000-0000-4000-8000-000000000040","role":"authenticated"}',true);
do $$ declare y uuid;t jsonb;begin
 select academic_year_id into y from public.classes where id='80000000-0000-4000-8000-000000000010';
 select value into t from jsonb_array_elements(public.school_rules_snapshot(y)->'terms') where value->>'number'='1';
 perform public.school_term_action((t->>'id')::uuid,(t->>'updated_at')::timestamptz,'reopen','Synthetic correction',gen_random_uuid());
end $$;
select set_config('request.jwt.claim.sub','80000000-0000-4000-8000-000000000043',true);
select set_config('request.jwt.claims','{"sub":"80000000-0000-4000-8000-000000000043","role":"authenticated"}',true);
do $$ declare j jsonb;begin
 j:=public.get_family_summary('80000000-0000-4000-8000-000000000030','student');
 if jsonb_array_length(j->'grades')<>3 or jsonb_array_length(j->'annual')<>0 then raise exception 'reopen leaked results';end if;
end $$;
select set_config('request.jwt.claim.sub','80000000-0000-4000-8000-000000000040',true);
select set_config('request.jwt.claims','{"sub":"80000000-0000-4000-8000-000000000040","role":"authenticated"}',true);
do $$ declare y uuid;t jsonb;c jsonb;begin
 select academic_year_id into y from public.classes where id='80000000-0000-4000-8000-000000000010';
 select value into c from jsonb_array_elements(public.school_rules_snapshot(y)->'finalized_calls') where value->>'name'='Synthetic rules A';
 perform public.reopen_school_call((c->>'id')::uuid,(c->>'version')::bigint,'Synthetic correction',gen_random_uuid());
 select value into c from jsonb_array_elements(public.school_rules_snapshot(y)->'calls') where value->>'name'='Synthetic rules A';
 perform public.finalize_school_call((c->>'id')::uuid,(c->>'version')::bigint,gen_random_uuid());
 select value into t from jsonb_array_elements(public.school_rules_snapshot(y)->'terms') where value->>'number'='1';
 perform public.school_term_action((t->>'id')::uuid,(t->>'updated_at')::timestamptz,'close',null,gen_random_uuid());
 select value into t from jsonb_array_elements(public.school_rules_snapshot(y)->'terms') where value->>'number'='1';
 perform public.school_term_action((t->>'id')::uuid,(t->>'updated_at')::timestamptz,'publish',null,gen_random_uuid());
end $$;
select set_config('request.jwt.claim.sub','80000000-0000-4000-8000-000000000043',true);
select set_config('request.jwt.claims','{"sub":"80000000-0000-4000-8000-000000000043","role":"authenticated"}',true);
do $$ declare j jsonb;begin
 j:=public.get_family_summary('80000000-0000-4000-8000-000000000030','student');
 if jsonb_array_length(j->'grades')<>4 or jsonb_array_length(j->'annual')<>0 or not exists(select 1 from jsonb_array_elements(j->'attendance') where (value->>'counts_as_presence')::boolean) then raise exception 'republish or pinned credit failed';end if;
end $$;
reset role;
do $$ begin
 if not exists(select 1 from private.audit_events where entity_id=current_setting('mpp.test.recovery_id')::uuid and action='prior_grade' and prior_values->>'recovery_score'='3' and prior_values->>'activity_score'='4')
 or not exists(select 1 from private.audit_events where action='withdraw_annual' and prior_values->>'final_score' is not null)
 then raise exception 'historical audit missing';end if;
end $$;
select 'ok 1 - versioned academic rules, recovery, closure, publication, attendance, annual results and scope';
rollback;
