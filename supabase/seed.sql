-- SYNTHETIC LOCAL TEST ONLY. Auto-seed is DISABLED. Run only with local CLI
-- db reset --sql-paths seed.sql on the disposable mpp-backend-local stack.
-- Never execute this file against a hosted project.
begin;
insert into public.grade_levels(id,code,label,education_stage,evaluation_mode,sort_order) values
 ('10000000-0000-4000-8000-000000000001','TEST-J1','Jardim I fictício','early_childhood','descriptive',1),
 ('10000000-0000-4000-8000-000000000002','TEST-F1','Fundamental 1 fictício','elementary','numeric',2);
insert into public.shifts(id,code,label) values ('10000000-0000-4000-8000-000000000003','TEST-AM','Manhã fictícia');
insert into public.subjects(id,code,label) values ('10000000-0000-4000-8000-000000000004','TEST-SUB','Disciplina fictícia');
insert into public.academic_years(id,year,starts_on,ends_on) values
 ('10000000-0000-4000-8000-000000000005',2026,'2026-01-01','2026-12-31');
insert into public.academic_rules(academic_year_id,version) values ('10000000-0000-4000-8000-000000000005',1);
insert into public.terms(id,academic_year_id,number,starts_on,ends_on) values
 ('10000000-0000-4000-8000-000000000006','10000000-0000-4000-8000-000000000005',1,'2026-01-01','2026-03-31'),
 ('10000000-0000-4000-8000-000000000007','10000000-0000-4000-8000-000000000005',2,'2026-04-01','2026-06-30'),
 ('10000000-0000-4000-8000-000000000008','10000000-0000-4000-8000-000000000005',3,'2026-07-01','2026-09-30'),
 ('10000000-0000-4000-8000-000000000009','10000000-0000-4000-8000-000000000005',4,'2026-10-01','2026-12-31');
insert into public.classes(id,academic_year_id,grade_level_id,shift_id,name) values
 ('10000000-0000-4000-8000-000000000010','10000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003','TESTE Fundamental A'),
 ('10000000-0000-4000-8000-000000000011','10000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003','TESTE Infantil B');
insert into public.class_subjects(id,class_id,academic_year_id,subject_id) values
 ('10000000-0000-4000-8000-000000000012','10000000-0000-4000-8000-000000000010','10000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000004'),
 ('10000000-0000-4000-8000-000000000013','10000000-0000-4000-8000-000000000011','10000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000004');
insert into public.students(id,registration_number,full_name,birth_date) values
 ('10000000-0000-4000-8000-000000000014','TEST-001','Aluno Exemplo A','2018-01-01'),
 ('10000000-0000-4000-8000-000000000015','TEST-002','Aluno Exemplo B','2021-01-01');
insert into public.teachers(id,full_name) values ('10000000-0000-4000-8000-000000000016','Professor Exemplo A');
insert into private.guardians(id,full_name) values ('10000000-0000-4000-8000-000000000017','Responsável Exemplo A');
insert into private.student_guardians(student_id,guardian_id,relationship,effective_from) values
 ('10000000-0000-4000-8000-000000000014','10000000-0000-4000-8000-000000000017','Teste','2026-01-01');
insert into public.enrollments(id,student_id,class_id,academic_year_id,starts_on,ends_on,call_number) values
 ('10000000-0000-4000-8000-000000000018','10000000-0000-4000-8000-000000000014','10000000-0000-4000-8000-000000000010','10000000-0000-4000-8000-000000000005','2026-01-01','2027-01-01',1),
 ('10000000-0000-4000-8000-000000000019','10000000-0000-4000-8000-000000000015','10000000-0000-4000-8000-000000000011','10000000-0000-4000-8000-000000000005','2026-01-01','2027-01-01',1);
insert into public.teacher_class_assignments(id,teacher_id,class_id,starts_on,ends_on) values
 ('10000000-0000-4000-8000-000000000020','10000000-0000-4000-8000-000000000016','10000000-0000-4000-8000-000000000010','2026-01-01','2027-01-01');
insert into public.teacher_subject_assignments(teacher_class_assignment_id,class_subject_id,class_id) values ('10000000-0000-4000-8000-000000000020','10000000-0000-4000-8000-000000000012','10000000-0000-4000-8000-000000000010');
insert into public.term_grades(id,enrollment_id,class_id,academic_year_id,term_id,class_subject_id,activity_score) values
 ('10000000-0000-4000-8000-000000000021','10000000-0000-4000-8000-000000000018','10000000-0000-4000-8000-000000000010','10000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000006','10000000-0000-4000-8000-000000000012',8);
insert into public.attendance_sessions(id,class_id,academic_year_id,term_id,session_date) values
 ('10000000-0000-4000-8000-000000000022','10000000-0000-4000-8000-000000000010','10000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000006','2026-02-02');
insert into public.attendance_records(session_id,enrollment_id,class_id,academic_year_id,status,version) values
 ('10000000-0000-4000-8000-000000000022','10000000-0000-4000-8000-000000000018','10000000-0000-4000-8000-000000000010','10000000-0000-4000-8000-000000000005','present',1);
insert into public.lesson_plans(id,class_id,academic_year_id,term_id,class_subject_id,plan_date,title,kind,duration_minutes,owner_teacher_id) values
 ('10000000-0000-4000-8000-000000000023','10000000-0000-4000-8000-000000000010','10000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000006','10000000-0000-4000-8000-000000000012','2026-02-02','Plano fictício','Aula',45,'10000000-0000-4000-8000-000000000016');
insert into public.assignments(id,class_id,academic_year_id,term_id,class_subject_id,lesson_plan_id,title,instructions,due_on) values
 ('10000000-0000-4000-8000-000000000024','10000000-0000-4000-8000-000000000010','10000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000006','10000000-0000-4000-8000-000000000012','10000000-0000-4000-8000-000000000023','Tarefa fictícia','Exemplo sem dados reais','2026-02-03');
insert into public.assignment_statuses(assignment_id,enrollment_id,class_id,academic_year_id) values
 ('10000000-0000-4000-8000-000000000024','10000000-0000-4000-8000-000000000018','10000000-0000-4000-8000-000000000010','10000000-0000-4000-8000-000000000005');
insert into public.calendar_events(academic_year_id,term_id,starts_on,ends_on,type,title) values
 ('10000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000006','2026-02-02','2026-02-02','school_day','Dia fictício (não publicado)');
insert into public.announcements(academic_year_id,title,body,category) values
 ('10000000-0000-4000-8000-000000000005','Aviso fictício','Não publicado: teste local','Teste');
commit;
