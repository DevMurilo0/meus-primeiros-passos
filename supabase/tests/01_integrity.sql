-- Seed explicitly in a fresh local database before executing. Single TAP test
-- composed of SQL assertions; any unexpected success/error fails the test.
begin;
select '1..1';
do $$
declare
 y uuid:='10000000-0000-4000-8000-000000000005';
 t uuid:='10000000-0000-4000-8000-000000000006';
 c uuid:='10000000-0000-4000-8000-000000000010';
 infant uuid:='10000000-0000-4000-8000-000000000011';
 sub uuid:='10000000-0000-4000-8000-000000000012';
 isub uuid:='10000000-0000-4000-8000-000000000013';
 e uuid:='10000000-0000-4000-8000-000000000018';
 ie uuid:='10000000-0000-4000-8000-000000000019';
 g uuid:='10000000-0000-4000-8000-000000000021';
 sess uuid:='10000000-0000-4000-8000-000000000022';
 pupil uuid:='10000000-0000-4000-8000-000000000014';
 teacher uuid:='10000000-0000-4000-8000-000000000016';
begin
 if (select count(*) from pg_tables where schemaname in ('public','private') and not rowsecurity)<>0 then raise exception 'RLS missing'; end if;
 if exists(select 1 from pg_policies where schemaname in ('public','private')) then raise exception 'unexpected stage 2 policy';end if;
 if exists(select 1 from pg_tables where schemaname in ('public','private') and has_table_privilege('anon',format('%I.%I',schemaname,tablename),'SELECT')) then raise exception 'anon grant exists';end if;
 if exists(select 1 from pg_tables where schemaname in ('public','private') and has_table_privilege('authenticated',format('%I.%I',schemaname,tablename),'INSERT,UPDATE,DELETE,TRUNCATE')) then raise exception 'browser can write';end if;
 if exists(select 1 from pg_tables where schemaname='private' and has_table_privilege('authenticated',format('%I.%I',schemaname,tablename),'SELECT')) then raise exception 'private grant exists';end if;
 if (select activity_score from public.term_grades where id=g)<>8 or (select exam_score from public.term_grades where id=g) is not null then raise exception 'missing/null fixture';end if;
 begin update public.term_grades set activity_score=11 where id=g; raise exception 'accepted grade >10'; exception when check_violation then null;end;
 begin update public.term_grades set exam_score='NaN'::numeric where id=g; raise exception 'accepted NaN'; exception when check_violation then null;end;
 begin insert into public.term_grades(enrollment_id,class_id,academic_year_id,term_id,class_subject_id,activity_score) values(ie,infant,y,t,isub,7); raise exception 'accepted infant grade'; exception when check_violation then null;end;
 begin update public.term_grades set class_subject_id=isub where id=g; raise exception 'accepted cross class subject'; exception when foreign_key_violation then null; end;
 begin insert into public.term_grades(enrollment_id,class_id,academic_year_id,term_id,class_subject_id) values(e,c,y,t,sub); raise exception 'accepted duplicate grade'; exception when unique_violation then null;end;
 begin insert into public.enrollments(student_id,class_id,academic_year_id,starts_on,ends_on) values(pupil,infant,y,'2026-03-01','2026-05-01');raise exception 'accepted overlapping enrollment'; exception when exclusion_violation then null;end;
 begin insert into public.teacher_class_assignments(teacher_id,class_id,starts_on,ends_on) values(teacher,c,'2026-03-01','2026-05-01');raise exception 'accepted overlapping teacher assignment'; exception when exclusion_violation then null;end;
 begin update public.terms set ends_on='2026-04-05' where id=t;raise exception 'accepted calendar history change'; exception when exclusion_violation or check_violation then null;end;
 begin insert into public.attendance_sessions(class_id,academic_year_id,term_id,session_date) values(c,y,t,'2026-05-01');raise exception 'accepted date outside term'; exception when check_violation then null;end;
 begin insert into public.attendance_sessions(class_id,academic_year_id,term_id,session_date) values(c,y,t,'2026-02-02');raise exception 'accepted duplicate daily call'; exception when unique_violation then null;end;
 begin update public.attendance_sessions set status='finalized' where id=sess;raise exception 'allowed finalization without rule'; exception when check_violation then null;end;
 begin update public.terms set status='closed' where id=t;raise exception 'allowed closure without rule'; exception when check_violation then null;end;
 begin insert into private.attendance_justifications(session_id,enrollment_id,reason) values(sess,e,'Exemplo');set constraints all immediate;raise exception 'accepted presence justification'; exception when check_violation then null;end;
 begin delete from public.students where id=pupil;raise exception 'deleted enrolled student'; exception when foreign_key_violation or restrict_violation then null;end;
 begin update public.enrollments set ends_on='2026-01-15' where id=e;raise exception 'invalidated historical call'; exception when check_violation then null;end;
 update public.enrollments set ends_on='2026-04-01',status='transferred' where id=e;
 insert into public.enrollments(student_id,class_id,academic_year_id,starts_on,ends_on) values(pupil,infant,y,'2026-04-01','2027-01-01');
 if (select count(*) from public.term_grades where enrollment_id=e)<>1 or (select count(*) from public.attendance_records where enrollment_id=e)<>1 then raise exception 'transfer lost history'; end if;
end $$;
set local role authenticated;
do $$ begin
 if exists(select 1 from public.students) then raise exception 'unauthorized read';end if;
 begin insert into public.students(full_name,birth_date) values('Unauthorized','2020-01-01');raise exception 'unauthorized write';exception when insufficient_privilege then null; end;
 begin perform 1 from private.guardians;raise exception 'unauthorized private access';exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role anon;
do $$ begin
 begin perform 1 from public.students;raise exception 'anon read';exception when insufficient_privilege then null;end;
end $$;
reset role;
select 'ok 1 - stage 2 constraints, history and deny by default';
rollback;
