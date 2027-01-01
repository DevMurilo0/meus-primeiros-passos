-- Rules confirmed by Murilo 2027-01-01. No real rows/credentials or remote work.
alter table public.academic_rules add column recovery_mode text not null default 'higher' check(recovery_mode in ('higher','replace')),
 add column justified_counts_present boolean not null default true;
alter table public.terms add column rule_id uuid,
 add column published_at timestamptz,
 add check(published_at is null or (status='closed' and rule_id is not null)),
 add foreign key(rule_id,academic_year_id) references public.academic_rules(id,academic_year_id) on delete restrict;
create index on public.terms(rule_id,academic_year_id);
alter table public.term_grades add column recovery_score numeric check(recovery_score between 0 and 10),
 add column frozen_score numeric check(frozen_score between 0 and 10);
alter table public.attendance_sessions add column rule_id uuid,
 add foreign key(rule_id,academic_year_id) references public.academic_rules(id,academic_year_id) on delete restrict;
create index on public.attendance_sessions(rule_id,academic_year_id);
alter table public.annual_subject_results add column attendance_percentage numeric check(attendance_percentage between 0 and 100);

-- New fields have no direct browser grants; only scoped projections below.
create function private.effective_rule(y uuid,t uuid default null) returns public.academic_rules
language sql stable set search_path='' as $$
 select r from public.academic_rules r where r.academic_year_id=y and r.status='approved'
 and (not exists(select 1 from public.terms p where p.id=t and p.rule_id is not null)
 or r.id=(select rule_id from public.terms where id=t))
 order by r.version desc limit 1
$$;
create function private.base_score(a numeric,b numeric,r public.academic_rules) returns numeric
language sql immutable set search_path='' as $$
 select case when a is not null and b is not null then a*r.activity_weight+b*r.exam_weight end
$$;
create function private.effective_score(a numeric,b numeric,recovery numeric,r public.academic_rules) returns numeric
language sql immutable set search_path='' as $$
 select case when a is null or b is null or r.id is null then null
 when recovery is null then private.base_score(a,b,r)
 when r.recovery_mode='higher' then greatest(private.base_score(a,b,r),recovery)
 else recovery end
$$;
create function private.attendance_credit(s public.attendance_sessions,st text) returns boolean
language sql stable set search_path='' as $$
 select st='present' or (st='justified' and coalesce((select justified_counts_present from public.academic_rules where id=s.rule_id),true))
$$;
-- Existing legacy finalized synthetic rows have no pin; use confirmed initial
-- justification rule, not the latest configuration, for these rows only.
create function private.save_school_rule(y uuid,expected bigint,activity numeric,exam numeric,minimum numeric,attendance numeric,recovery text,justified boolean,request uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v bigint; r public.academic_rules;
begin
 perform private.admin_begin(request);
 perform 1 from public.academic_years where id=y and status<>'closed' for update;
 if not found then raise exception 'year unavailable' using errcode='42501';end if;
 select coalesce(max(version),0) into v from public.academic_rules where academic_year_id=y;
 if v is distinct from expected then raise exception 'rule changed; reload' using errcode='40001';end if;
 if activity is null or exam is null or activity<=0 or exam<=0 or activity+exam<>1 or minimum is null or attendance is null or recovery not in ('higher','replace') or justified is null then raise exception 'invalid academic rule' using errcode='22023';end if;
 insert into public.academic_rules(academic_year_id,version,activity_weight,exam_weight,grade_minimum,attendance_minimum,rounding_policy,status,recovery_mode,justified_counts_present)
 values(y,v+1,activity,exam,minimum,attendance,'none','approved',recovery,justified) returning * into r;
 insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,request_id,entity_version)
 values(auth.uid(),'approve_rule_version','academic_rule',r.id,y,request,r.version);
 return jsonb_build_object('id',r.id,'version',r.version);
end $$;

-- Existing grade RPC already locks year/term, checks actor and draft version.
-- Preserve old recovery/base pairing: changing base after recovery needs
-- explicit audited cancellation first (direction only).
create or replace function private.audit_record_revision() returns trigger
language plpgsql set search_path='' as $$
begin
 if tg_table_name='term_grades' then
  if old.version is distinct from new.version then
   insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,class_id,entity_version,prior_values)
   values(auth.uid(),'prior_grade','term_grade',old.id,old.academic_year_id,old.class_id,old.version,
    jsonb_build_object('activity_score',old.activity_score,'exam_score',old.exam_score,'recovery_score',old.recovery_score,'frozen_score',old.frozen_score,'publication_state',old.publication_state,'published_at',old.published_at));
  end if;
 elsif old.version is distinct from new.version then
  insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,class_id,entity_version,prior_values)
  values(auth.uid(),'prior_attendance','attendance_session',old.session_id,old.academic_year_id,old.class_id,old.version,
   jsonb_build_object('enrollment_id',old.enrollment_id,'status',old.status));
 end if;
 return new;
end $$;
-- Defense in depth: raw scores and attendance sessions cannot be changed
-- in a closed term even via a privileged maintenance path. Publication only
-- changes metadata/frozen values; reopening withdraws before opening the term.
create function private.prevent_closed_grade_write() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' or (new.activity_score,new.exam_score,new.recovery_score) is distinct from (old.activity_score,old.exam_score,old.recovery_score) then
  if (select status from public.terms where id=new.term_id for share)='closed' then raise exception 'closed term scores are immutable' using errcode='23514';end if;
 end if;
 return new;
end $$;
create trigger closed_grade_write before insert or update on public.term_grades for each row execute function private.prevent_closed_grade_write();
create function private.prevent_closed_session_write() returns trigger language plpgsql set search_path='' as $$
begin
 if (select status from public.terms where id=new.term_id for share)='closed' then raise exception 'closed term calls are immutable' using errcode='23514';end if;
 return new;
end $$;
create trigger closed_session_write before insert or update on public.attendance_sessions for each row execute function private.prevent_closed_session_write();
revoke execute on function private.prevent_closed_grade_write(),private.prevent_closed_session_write() from public,anon,authenticated;

create function private.protect_recovery_base() returns trigger language plpgsql set search_path='' as $$
begin
 if old.recovery_score is not null and (new.activity_score,new.exam_score) is distinct from (old.activity_score,old.exam_score) then
  raise exception 'review recovery before correcting original scores' using errcode='23514';
 end if;
 return new;
end $$;
create trigger protect_recovery_base before update on public.term_grades for each row execute function private.protect_recovery_base();
create function private.save_recovery(gid uuid,expected bigint,value numeric,request uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare g public.term_grades; p public.terms; r public.academic_rules; y uuid; c uuid;
begin
 perform private.lock_actor();
 if request is null or expected is null or expected<1 or (value is not null and not(value between 0 and 10)) then raise exception 'invalid recovery' using errcode='22023';end if;
 select academic_year_id,class_id into y,c from public.term_grades where id=gid;
 if y is null then raise exception 'access denied' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||request::text,302));
 if exists(select 1 from private.audit_events where actor_id=auth.uid() and request_id=request) then raise exception 'request already committed' using errcode='40001';end if;
 perform 1 from public.classes where id=c for share;
 perform 1 from public.academic_years where id=y and status='open' for share;
 if not found then raise exception 'year not open' using errcode='42501';end if;
 select t.* into p from public.terms t join public.term_grades a on a.term_id=t.id where a.id=gid and t.status='open' for update of t;
 if not found then raise exception 'term not open' using errcode='42501';end if;
 select * into g from public.term_grades where id=gid for update;
 if not private.can_record_grade(g.enrollment_id,g.term_id,g.class_subject_id) or (value is null and not private.is_active_role('direction')) then raise exception 'access denied' using errcode='42501';end if;
 if g.version<>expected or g.publication_state<>'draft' then raise exception 'grade conflict' using errcode='40001';end if;
 if value is null and g.recovery_score is null then raise exception 'no recovery to void' using errcode='23514';end if;
 r:=private.effective_rule(y,p.id);
 if r.id is null or private.base_score(g.activity_score,g.exam_score,r) is null or private.base_score(g.activity_score,g.exam_score,r)>=r.grade_minimum then raise exception 'complete below-minimum grade required' using errcode='23514';end if;
 if p.rule_id is null then update public.terms set rule_id=r.id where id=p.id;end if;
 update public.term_grades set recovery_score=value,version=version+1 where id=gid returning * into g;
 insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,class_id,request_id,entity_version)
 values(auth.uid(),case when value is null then 'void_recovery' else 'save_recovery' end,'term_grade',gid,y,c,request,g.version);
 return jsonb_build_object('id',gid,'version',g.version,'score',private.effective_score(g.activity_score,g.exam_score,g.recovery_score,r));
end $$;

-- Finalize a complete existing call, never synthesize a calendar or absence.
create function private.finalize_school_call(sid uuid,expected bigint,request uuid) returns void
language plpgsql security definer set search_path='' as $$
declare s public.attendance_sessions; r public.academic_rules; y uuid; c uuid;
begin
 perform private.admin_begin(request);
 select academic_year_id,class_id into y,c from public.attendance_sessions where id=sid;
 perform 1 from public.classes where id=c for update;
 perform 1 from public.academic_years where id=y and status='open' for share;
 if not found then raise exception 'year not open' using errcode='42501';end if;
 perform 1 from public.terms t join public.attendance_sessions a on a.term_id=t.id where a.id=sid and t.status='open' for share of t;
 if not found then raise exception 'term not open' using errcode='42501';end if;
 select * into s from public.attendance_sessions where id=sid for update;
 if s.version is distinct from expected or s.status<>'draft' then raise exception 'call conflict' using errcode='40001';end if;
 if s.rule_id is null then r:=private.effective_rule(y,s.term_id);else select * into r from public.academic_rules where id=s.rule_id;end if;
 if r.id is null then raise exception 'rule required' using errcode='23514';end if;
 update public.attendance_sessions set status='finalized',rule_id=r.id,version=version+1 where id=sid;
 insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,class_id,request_id,entity_version)
 values(auth.uid(),'finalize_attendance','attendance_session',sid,y,c,request,s.version+1);
end $$;

-- A finalized call may be reopened only by direction within an open term;
-- keep the pinned credit rule and audit the reason. Existing private reason
-- correction remains blocked pending the separate sensitive-data procedure.
create function private.reopen_school_call(sid uuid,expected bigint,reason text,request uuid) returns void
language plpgsql security definer set search_path='' as $$
declare s public.attendance_sessions; y uuid; c uuid;
begin
 perform private.admin_begin(request);
 if reason is null or length(btrim(reason)) not between 1 and 1000 then raise exception 'reopening requires reason' using errcode='23514';end if;
 select academic_year_id,class_id into y,c from public.attendance_sessions where id=sid;
 perform 1 from public.classes where id=c for update;
 perform 1 from public.academic_years where id=y and status='open' for share;
 if not found then raise exception 'year not open' using errcode='42501';end if;
 perform 1 from public.terms t join public.attendance_sessions a on a.term_id=t.id where a.id=sid and t.status='open' for share of t;
 if not found then raise exception 'reopen term first' using errcode='42501';end if;
 select * into s from public.attendance_sessions where id=sid for update;
 if s.version is distinct from expected or s.status<>'finalized' then raise exception 'call conflict' using errcode='40001';end if;
 update public.attendance_sessions set status='draft',version=version+1 where id=sid;
 insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,class_id,request_id,entity_version,prior_values)
 values(auth.uid(),'reopen_attendance','attendance_session',sid,y,c,request,s.version+1,jsonb_build_object('status',s.status,'rule_id',s.rule_id,'reason',reason));
end $$;
create function public.reopen_school_call(sid uuid,expected bigint,reason text,request uuid) returns void language sql security invoker set search_path='' begin atomic select private.reopen_school_call(sid,expected,reason,request);end;
revoke execute on function private.reopen_school_call(uuid,bigint,text,uuid),public.reopen_school_call(uuid,bigint,text,uuid) from public,anon,authenticated;
grant execute on function private.reopen_school_call(uuid,bigint,text,uuid),public.reopen_school_call(uuid,bigint,text,uuid) to authenticated;

-- Term is year-wide, as in the existing schema. Close and publish separately.
-- Missing/incomplete rows are never turned into zero or published.
create function private.school_term_action(tid uuid,expected timestamptz,action text,reason text,request uuid) returns void
language plpgsql security definer set search_path='' as $$
declare p public.terms; r public.academic_rules; y uuid; a public.annual_subject_results;
begin
 perform private.admin_begin(request);
 select academic_year_id into y from public.terms where id=tid;
 perform 1 from public.academic_years where id=y and status='open' for update;
 if not found then raise exception 'year not open' using errcode='42501';end if;
 select * into p from public.terms where id=tid for update;
 perform private.admin_expected(p.updated_at,expected);
 if action='close' then
  if p.status<>'open' or private.today()<p.ends_on then raise exception 'term not ready to close' using errcode='23514';end if;
  if exists(select 1 from public.attendance_sessions where term_id=tid and status='draft') then raise exception 'finalize existing calls first' using errcode='23514';end if;
  r:=private.effective_rule(y,tid);
  if r.id is null then raise exception 'rule required' using errcode='23514';end if;
  update public.term_grades set frozen_score=private.effective_score(activity_score,exam_score,recovery_score,r),version=version+1 where term_id=tid and publication_state='draft';
  update public.terms set status='closed',rule_id=r.id where id=tid;
 elsif action='publish' then
  if p.status<>'closed' or p.rule_id is null or p.published_at is not null then raise exception 'close term first' using errcode='23514';end if;
  update public.term_grades set publication_state='published',published_at=now(),published_by=auth.uid(),version=version+1 where term_id=tid and frozen_score is not null and publication_state='draft';
  update public.terms set published_at=now() where id=tid;
 elsif action='reopen' then
  if p.status<>'closed' or reason is null or length(btrim(reason)) not between 1 and 1000 then raise exception 'reopening requires reason' using errcode='23514';end if;
  -- Annual results depend on every period. Withdraw visibility but retain
  -- previous result, approval and rule in the append-only audit.
  for a in select * from public.annual_subject_results where academic_year_id=y and publication_state='published' for update loop
   insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,entity_version,prior_values)
   values(auth.uid(),'withdraw_annual','annual_result',a.id,y,a.version,to_jsonb(a));
   update public.annual_subject_results set publication_state='draft',version=version+1 where id=a.id;
  end loop;
  update public.term_grades set publication_state='draft',published_at=null,published_by=null,frozen_score=null,version=version+1 where term_id=tid;
  -- Keep original rule pin, even after reopening.
  update public.terms set status='open',published_at=null where id=tid;
 else raise exception 'invalid term action' using errcode='22023';end if;
 insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,request_id,prior_values)
 values(auth.uid(),action||'_term','term',tid,y,request,jsonb_build_object('status',p.status,'rule_id',p.rule_id,'published_at',p.published_at,'reason',reason));
end $$;

-- Explicit direction approval chooses an immutable rule version for annual
-- thresholds; four frozen unambiguous grades, attendance across the year.
create function private.publish_school_annual(pupil uuid,y uuid,sub uuid,rule uuid,expected bigint,request uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r public.academic_rules; n integer; periods integer; mean numeric; rate numeric; total integer; credits integer; outcome text; result_row public.annual_subject_results;
begin
 perform private.admin_begin(request);
 perform 1 from public.academic_years where id=y and status='open' for update;
 if not found then raise exception 'year not open' using errcode='42501';end if;
 select * into r from public.academic_rules where id=rule and academic_year_id=y and status='approved';
 if not found or (select count(*) from public.terms where academic_year_id=y and status='closed' and published_at is not null)<>4 then raise exception 'four published terms and rule required' using errcode='23514';end if;
 select count(*),count(distinct g.term_id),avg(g.frozen_score) into n,periods,mean
 from public.term_grades g join public.enrollments e on e.id=g.enrollment_id join public.class_subjects c on c.id=g.class_subject_id
 where e.student_id=pupil and g.academic_year_id=y and c.subject_id=sub and g.publication_state='published' and g.frozen_score is not null;
 if n<>4 or periods<>4 then raise exception 'four complete unambiguous grades required' using errcode='23514';end if;
 if exists(select 1 from public.terms t join public.enrollments e on e.academic_year_id=t.academic_year_id and e.starts_on<=t.ends_on and e.ends_on>t.starts_on
 where t.academic_year_id=y and e.student_id=pupil group by t.id having count(*)>1) then raise exception 'mid-term transfer requires reviewed consolidation' using errcode='23514';end if;
 -- Detect incomplete additional transfer grades rather than silently discard.
 if (select count(*) from public.term_grades g join public.enrollments e on e.id=g.enrollment_id join public.class_subjects c on c.id=g.class_subject_id where e.student_id=pupil and g.academic_year_id=y and c.subject_id=sub)<>4 then raise exception 'ambiguous transfer requires review' using errcode='23514';end if;
 select count(*),count(*) filter(where private.attendance_credit(s,a.status)) into total,credits
 from public.attendance_records a join public.attendance_sessions s on s.id=a.session_id join public.enrollments e on e.id=a.enrollment_id
 where e.student_id=pupil and s.academic_year_id=y and s.status='finalized';
 if total=0 then raise exception 'attendance missing' using errcode='23514';end if;
 rate:=100::numeric*credits/total;
 outcome:=case when mean<r.grade_minimum then 'Abaixo da média' when 100::numeric*credits<r.attendance_minimum*total then 'Frequência insuficiente' else 'Aprovado' end;
 select * into result_row from public.annual_subject_results where student_id=pupil and academic_year_id=y and subject_id=sub for update;
 if found then
  if result_row.publication_state='published' or result_row.version is distinct from expected then raise exception 'annual result conflict' using errcode='40001';end if;
  insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,entity_version,prior_values)
  values(auth.uid(),'prior_annual','annual_result',result_row.id,y,result_row.version,to_jsonb(result_row));
  update public.annual_subject_results set approved_rule_id=rule,final_score=mean,attendance_percentage=rate,outcome=publish_school_annual.outcome,publication_state='published',approved_by=auth.uid(),approved_at=now(),version=version+1 where id=result_row.id returning * into result_row;
 else
  if expected is distinct from 0 then raise exception 'annual result conflict' using errcode='40001';end if;
  insert into public.annual_subject_results(student_id,academic_year_id,subject_id,approved_rule_id,final_score,attendance_percentage,outcome,publication_state,approved_by,approved_at)
  values(pupil,y,sub,rule,mean,rate,outcome,'published',auth.uid(),now()) returning * into result_row;
 end if;
 insert into private.audit_events(actor_id,action,entity_type,entity_id,academic_year_id,request_id,entity_version)
 values(auth.uid(),'publish_annual','annual_result',result_row.id,y,request,result_row.version);
 return jsonb_build_object('id',result_row.id,'version',result_row.version,'score',mean,'attendance',rate,'outcome',outcome);
end $$;

-- Direction projection used by the management panel. No private justification
-- content or unrelated family contacts.
create function private.school_rules_snapshot(y uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not private.is_active_role('direction') then raise exception 'access denied' using errcode='42501';end if;
 return jsonb_build_object(
 'rules',(select coalesce(jsonb_agg(to_jsonb(x) order by x.version desc),'[]') from (select id,version,activity_weight,exam_weight,grade_minimum,attendance_minimum,recovery_mode,justified_counts_present from public.academic_rules where academic_year_id=y and status='approved') x),
 'version',(select coalesce(max(version),0) from public.academic_rules where academic_year_id=y),
 'terms',(select coalesce(jsonb_agg(to_jsonb(x) order by x.number),'[]') from (select id,number,status,ends_on,rule_id,published_at,updated_at from public.terms where academic_year_id=y) x),
 'calls',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select s.id,s.version,s.session_date,c.name from public.attendance_sessions s join public.classes c on c.id=s.class_id where s.academic_year_id=y and s.status='draft' order by s.session_date,c.name) x),
 'finalized_calls',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select s.id,s.version,s.session_date,c.name from public.attendance_sessions s join public.classes c on c.id=s.class_id join public.terms t on t.id=s.term_id where s.academic_year_id=y and s.status='finalized' and t.status='open' order by s.session_date,c.name) x),
 'annual',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select distinct e.student_id,st.full_name,cs.subject_id,sub.label,coalesce(a.version,0) as version,a.publication_state,a.final_score,a.outcome,a.attendance_percentage from public.enrollments e join public.students st on st.id=e.student_id join public.class_subjects cs on cs.class_id=e.class_id join public.subjects sub on sub.id=cs.subject_id left join public.annual_subject_results a on a.student_id=e.student_id and a.academic_year_id=y and a.subject_id=cs.subject_id where e.academic_year_id=y and private.numeric_class(e.class_id)) x),
 'recoveries',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select g.id,g.version,g.recovery_score,private.base_score(g.activity_score,g.exam_score,private.effective_rule(y,g.term_id)) as original_score,st.full_name,sub.label,t.number from public.term_grades g join public.terms t on t.id=g.term_id join public.enrollments e on e.id=g.enrollment_id join public.students st on st.id=e.student_id join public.class_subjects cs on cs.id=g.class_subject_id join public.subjects sub on sub.id=cs.subject_id where g.academic_year_id=y and t.status='open' and g.publication_state='draft' and private.base_score(g.activity_score,g.exam_score,private.effective_rule(y,g.term_id))<(private.effective_rule(y,g.term_id)).grade_minimum) x),
 'frequency',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select e.student_id,st.full_name,t.id as term_id,t.number,100::numeric*count(*) filter(where private.attendance_credit(s,a.status))/count(*) as percentage,(private.effective_rule(y,t.id)).attendance_minimum as minimum from public.attendance_records a join public.attendance_sessions s on s.id=a.session_id join public.enrollments e on e.id=a.enrollment_id join public.students st on st.id=e.student_id join public.terms t on t.id=s.term_id where s.academic_year_id=y and s.status='finalized' group by e.student_id,st.full_name,t.id,t.number) x)
 );
end $$;

create function public.save_school_rule(y uuid,expected bigint,activity numeric,exam numeric,minimum numeric,attendance numeric,recovery text,justified boolean,request uuid) returns jsonb language sql security invoker set search_path='' begin atomic select private.save_school_rule(y,expected,activity,exam,minimum,attendance,recovery,justified,request);end;
create function public.save_recovery(gid uuid,expected bigint,value numeric,request uuid) returns jsonb language sql security invoker set search_path='' begin atomic select private.save_recovery(gid,expected,value,request);end;
create function public.finalize_school_call(sid uuid,expected bigint,request uuid) returns void language sql security invoker set search_path='' begin atomic select private.finalize_school_call(sid,expected,request);end;
create function public.school_term_action(tid uuid,expected timestamptz,action text,reason text,request uuid) returns void language sql security invoker set search_path='' begin atomic select private.school_term_action(tid,expected,action,reason,request);end;
create function public.publish_school_annual(pupil uuid,y uuid,sub uuid,rule uuid,expected bigint,request uuid) returns jsonb language sql security invoker set search_path='' begin atomic select private.publish_school_annual(pupil,y,sub,rule,expected,request);end;
create function public.school_rules_snapshot(y uuid) returns jsonb language sql stable security invoker set search_path='' begin atomic select private.school_rules_snapshot(y);end;
revoke execute on function private.effective_rule(uuid,uuid),private.base_score(numeric,numeric,public.academic_rules),private.effective_score(numeric,numeric,numeric,public.academic_rules),private.attendance_credit(public.attendance_sessions,text),private.protect_recovery_base() from public,anon,authenticated;

revoke execute on function private.save_school_rule(uuid,bigint,numeric,numeric,numeric,numeric,text,boolean,uuid),
 public.save_school_rule(uuid,bigint,numeric,numeric,numeric,numeric,text,boolean,uuid),
 private.save_recovery(uuid,bigint,numeric,uuid),
 public.save_recovery(uuid,bigint,numeric,uuid),
 private.finalize_school_call(uuid,bigint,uuid),
 public.finalize_school_call(uuid,bigint,uuid),
 private.school_term_action(uuid,timestamptz,text,text,uuid),
 public.school_term_action(uuid,timestamptz,text,text,uuid),
 private.publish_school_annual(uuid,uuid,uuid,uuid,bigint,uuid),
 public.publish_school_annual(uuid,uuid,uuid,uuid,bigint,uuid),
 private.school_rules_snapshot(uuid),
 public.school_rules_snapshot(uuid) from public,anon,authenticated;
grant execute on function private.save_school_rule(uuid,bigint,numeric,numeric,numeric,numeric,text,boolean,uuid),
 public.save_school_rule(uuid,bigint,numeric,numeric,numeric,numeric,text,boolean,uuid),
 private.save_recovery(uuid,bigint,numeric,uuid),
 public.save_recovery(uuid,bigint,numeric,uuid),
 private.finalize_school_call(uuid,bigint,uuid),
 public.finalize_school_call(uuid,bigint,uuid),
 private.school_term_action(uuid,timestamptz,text,text,uuid),
 public.school_term_action(uuid,timestamptz,text,text,uuid),
 private.publish_school_annual(uuid,uuid,uuid,uuid,bigint,uuid),
 public.publish_school_annual(uuid,uuid,uuid,uuid,bigint,uuid),
 private.school_rules_snapshot(uuid),
 public.school_rules_snapshot(uuid) to authenticated;

create or replace function private.teacher_records(c uuid,t uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare p public.terms; y uuid; numeric_class boolean; actor_teacher uuid; rule_row public.academic_rules;
begin
 select academic_year_id into y from public.classes where id=c and status='active';
 select * into p from public.terms where id=t and academic_year_id=y;
 if p.id is null or not private.teacher_scope(c) then raise exception 'access denied' using errcode='42501';end if;
 select id into actor_teacher from public.teachers where user_id=auth.uid() and status='active';
 numeric_class:=private.numeric_class(c); rule_row:=private.effective_rule(y,t);
 return jsonb_build_object(
 'numeric',numeric_class,'rule',case when rule_row.id is null then null else jsonb_build_object('grade_minimum',rule_row.grade_minimum,'attendance_minimum',rule_row.attendance_minimum,'activity_weight',rule_row.activity_weight,'exam_weight',rule_row.exam_weight,'recovery_mode',rule_row.recovery_mode) end,
 'editable',p.status='open' and exists(select 1 from public.academic_years where id=y and status='open'),
 'subjects',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select cs.id,cs.subject_id,s.label from public.class_subjects cs join public.subjects s on s.id=cs.subject_id where cs.class_id=c and private.teacher_scope(c,cs.id) order by s.label) x),
 'roster',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select e.id,e.student_id,s.full_name,s.registration_number,s.birth_date,e.starts_on,e.ends_on,e.call_number from public.enrollments e join public.students s on s.id=e.student_id where e.class_id=c and e.starts_on<=p.ends_on and e.ends_on>p.starts_on and private.teacher_scope(c,null,greatest(e.starts_on,p.starts_on),least(e.ends_on-1,p.ends_on)) order by s.full_name) x),
 'grades',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select g.id,g.enrollment_id,g.class_subject_id,g.activity_score,g.exam_score,g.version,g.publication_state,g.recovery_score,private.base_score(g.activity_score,g.exam_score,rule_row) as original_score,case when p.status='closed' or g.publication_state='published' then g.frozen_score else private.effective_score(g.activity_score,g.exam_score,g.recovery_score,rule_row) end as term_score from public.term_grades g where g.class_id=c and g.term_id=t and private.teacher_grade_scope(g.enrollment_id,t,g.class_subject_id)) x),
 'eligible',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select e.id as enrollment_id,cs.id as class_subject_id from public.enrollments e cross join public.class_subjects cs where e.class_id=c and cs.class_id=c and numeric_class and private.teacher_grade_scope(e.id,t,cs.id)) x),
 'attendance',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select a.enrollment_id,s.session_date,s.status as session_status,a.status,private.attendance_credit(s,a.status) as counts_as_presence from public.attendance_records a join public.attendance_sessions s on s.id=a.session_id where s.class_id=c and s.term_id=t and private.teacher_scope(c,null,s.session_date,s.session_date)) x),
 'notes',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select n.enrollment_id,n.category,n.body,n.created_at from private.student_notes n join public.enrollments e on e.id=n.enrollment_id where e.class_id=c and n.term_id=t and private.teacher_scope(c,null,greatest(e.starts_on,p.starts_on),least(e.ends_on-1,p.ends_on),'notes') and e.starts_on<=p.ends_on and e.ends_on>p.starts_on order by n.created_at) x),
 'annual',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select r.student_id,r.subject_id,r.final_score,r.outcome,r.attendance_percentage,r.publication_state from public.annual_subject_results r where r.academic_year_id=y and r.publication_state='published' and exists(select 1 from public.enrollments e where e.student_id=r.student_id and e.class_id=c and private.teacher_enrollment(e.id)) and exists(select 1 from public.term_grades g join public.enrollments e on e.id=g.enrollment_id join public.class_subjects cs on cs.id=g.class_subject_id where e.student_id=r.student_id and e.academic_year_id=y and cs.subject_id=r.subject_id and private.teacher_grade_scope(e.id,g.term_id,g.class_subject_id)) and not exists(select 1 from public.term_grades g join public.enrollments e on e.id=g.enrollment_id join public.class_subjects cs on cs.id=g.class_subject_id where e.student_id=r.student_id and e.academic_year_id=y and cs.subject_id=r.subject_id and not private.teacher_grade_scope(e.id,g.term_id,g.class_subject_id))) x),
 'plans',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select l.id,l.class_subject_id,l.plan_date,l.title,l.kind,l.duration_minutes,l.description,l.objectives,l.materials,l.procedure,l.assessment,l.homework,l.notes,l.outcome,l.status,l.version,(l.owner_teacher_id=actor_teacher) as own from public.lesson_plans l where l.class_id=c and l.term_id=t and private.teacher_scope(c,l.class_subject_id,l.plan_date,l.plan_date) order by l.plan_date,l.title) x),
 'tasks',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select a.id,a.title,a.instructions,a.due_on,a.publication_state from public.assignments a where a.class_id=c and a.term_id=t and private.teacher_scope(c,a.class_subject_id,a.due_on,a.due_on) order by a.due_on) x),
 'calendar',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select a.id,a.title,a.type,a.starts_on,a.ends_on,a.publication_state from public.calendar_events a where a.academic_year_id=y and (a.class_id is null or a.class_id=c) and a.starts_on<=p.ends_on and a.ends_on>=p.starts_on and private.teacher_scope(c,null,a.starts_on,a.ends_on) order by a.starts_on) x)
 );
end $$;

create or replace function private.get_family_summary(s uuid,wanted text,wanted_term uuid default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare answer jsonb;
begin
 if not coalesce(private.family_role_link(s,wanted),false) then
  raise exception 'family access denied' using errcode='42501';
 end if;
 if wanted_term is not null and not exists(
  select 1 from public.terms t join public.enrollments e on e.academic_year_id=t.academic_year_id
   where t.id=wanted_term and e.student_id=s and private.family_enrollment(e.id)
    and e.starts_on<=t.ends_on and e.ends_on>t.starts_on) then
  raise exception 'family term access denied' using errcode='42501';
 end if;
 with eligible as materialized (
  select e.id,e.class_id,e.academic_year_id,e.starts_on,e.ends_on,c.name as class_name,
    gl.label as grade_label,gl.evaluation_mode
  from public.enrollments e join public.classes c on c.id=e.class_id
  join public.grade_levels gl on gl.id=c.grade_level_id
  where e.student_id=s and private.family_enrollment(e.id)
 )
 select jsonb_build_object(
  'student_id',s,'year',extract(year from private.today())::integer,
  'enrollments',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
   select id,class_name,grade_label,evaluation_mode,starts_on,ends_on from eligible order by starts_on,id) x),
  'terms',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
   select t.id,t.number,t.starts_on,t.ends_on from public.terms t
   where exists(select 1 from eligible e where e.academic_year_id=t.academic_year_id and e.starts_on<=t.ends_on and e.ends_on>t.starts_on)
   order by t.number,t.id) x),
  'grades',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
   select g.enrollment_id,g.term_id,sub.id as subject_id,sub.label as subject,e.class_name,g.activity_score,g.exam_score,g.recovery_score,g.frozen_score as term_score
   from public.term_grades g join eligible e on e.id=g.enrollment_id
   join public.class_subjects cs on cs.id=g.class_subject_id join public.subjects sub on sub.id=cs.subject_id
   where g.publication_state='published' and e.evaluation_mode='numeric' and (wanted_term is null or g.term_id=wanted_term)
   order by g.term_id,sub.label,e.starts_on,g.id) x),
  'attendance',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
   select a.enrollment_id,sess.term_id,sess.session_date,e.class_name,a.status,private.attendance_credit(sess,a.status) as counts_as_presence
   from public.attendance_records a join eligible e on e.id=a.enrollment_id
   join public.attendance_sessions sess on sess.id=a.session_id
   where sess.status='finalized' and (wanted_term is null or sess.term_id=wanted_term) and sess.session_date>=e.starts_on and sess.session_date<e.ends_on
   order by sess.session_date,a.enrollment_id) x),
  'annual',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
   select sub.id as subject_id,sub.label as subject,r.final_score,r.outcome,r.attendance_percentage from public.annual_subject_results r
   join public.subjects sub on sub.id=r.subject_id
   where r.student_id=s and r.publication_state='published' and exists(
    select 1 from eligible e where e.academic_year_id=r.academic_year_id and e.evaluation_mode='numeric')
   order by sub.label,r.id) x),
  'tasks',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
   select a.id,e.id as enrollment_id,a.term_id,sub.label as subject,e.class_name,a.title,a.instructions,a.due_on,st.status
   from public.assignments a join eligible e on e.class_id=a.class_id and e.academic_year_id=a.academic_year_id
    and a.due_on>=e.starts_on and a.due_on<e.ends_on
   left join public.class_subjects cs on cs.id=a.class_subject_id
   left join public.subjects sub on sub.id=cs.subject_id
   left join public.assignment_statuses st on st.assignment_id=a.id and st.enrollment_id=e.id
   where a.publication_state='published' and (wanted_term is null or a.term_id=wanted_term) order by a.due_on,a.id,e.id) x),
  'notices',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
   select a.id,a.title,a.body,a.category,a.published_at from public.announcements a
   where a.publication_state='published' and exists(select 1 from eligible e
    where e.academic_year_id=a.academic_year_id and (a.class_id is null or a.class_id=e.class_id)
      and private.today()>=e.starts_on and private.today()<e.ends_on)
   order by a.published_at desc,a.id) x),
  'calendar',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
   select a.id,a.title,a.description,a.type,a.starts_on,a.ends_on,a.term_id from public.calendar_events a
   where a.publication_state='published' and exists(select 1 from eligible e
    where e.academic_year_id=a.academic_year_id and (a.class_id is null or a.class_id=e.class_id)
      and e.starts_on<=a.ends_on and e.ends_on>a.starts_on)
   order by a.starts_on,a.id) x)
 ) into answer;
 return answer;
end $$;
