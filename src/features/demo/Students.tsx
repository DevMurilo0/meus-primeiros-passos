import {useState} from "react";
import {Link,useSearchParams} from "react-router-dom";
import {ArrowLeft,ArrowRight,GraduationCap,Users} from "lucide-react";
import {useDemo} from "./context";
import type {DemoStudent} from "./data";
import {StudentForm} from "./ManageForms";
import {PageHeading,StudentTable,StudentModal,ListSearch,BirthdayNotice,GradeFilter,ShiftFilter} from "./ui";
import {matchesClass,normalizeSearch,matchesGrade} from "./class-search";
import {isBirthday,isBirthdayMonth,useSchoolToday} from "./birthdays";

export default function Students(){
 const {students,classes,teachers,links}=useDemo();
 const [params,setParams]=useSearchParams();
 const fromClasses=params.get("origem")==="turmas";
 const requested=params.get("turma");
 const classId=requested==="all"||classes.some(c=>c.id===requested)?requested:null;
 const selected=classes.find(c=>c.id===classId);
 const [newOpen,setNewOpen]=useState(false),[status,setStatus]=useState("all"),[search,setSearch]=useState(""),[classQuery,setClassQuery]=useState(""),[student,setStudent]=useState<DemoStudent|null>(null);
 const [shift,setShift]=useState("all"),[grade,setGrade]=useState("all");
 const clearClassFilters=()=>{setShift("all");setGrade("all");setClassQuery("");};
 const today=useSchoolToday();
 const birthdayFilter=params.get("aniversarios")==="hoje"?"hoje":params.get("aniversarios")==="mes"?"mes":"all";
 const choose=(id:string)=>{setSearch("");setStatus("all");clearClassFilters();setParams(id?{turma:id,...(fromClasses?{origem:"turmas"}:{})}:{});};
 const setBirthday=(value:string)=>{const next=new URLSearchParams(params);if(value==="all")next.delete("aniversarios");else next.set("aniversarios",value);setParams(next);};
 const scoped=students.filter(s=>classId==="all"||classId===null||s.classId===classId);
 const matchesFilters=(id:string)=>classes.some(c=>c.id===id&&(shift==="all"||c.shift===shift)&&matchesGrade(c.grade_level,grade));
 const rows=scoped.filter(s=>(classId!=="all"||matchesFilters(s.classId))&&(status==="all"||(status==="active"?s.active:!s.active))&&normalizeSearch(s.full_name).includes(normalizeSearch(search))&&(birthdayFilter==="all"||(s.active&&(birthdayFilter==="hoje"?isBirthday(s.birth_date,today):isBirthdayMonth(s.birth_date,today)))));
 const visibleClasses=classes.filter(c=>matchesFilters(c.id)&&matchesClass(c,classQuery,teachers.filter(t=>(links[c.id]??[]).includes(t.id)).map(t=>t.name)));
 return <>
  <PageHeading title="Cada aluno, uma história." description={classId===null?"Escolha uma turma ou consulte todos os alunos.":selected?selected.name:"Consulte os alunos de todas as suas turmas."}>
   <button className="button" onClick={()=>setNewOpen(true)} disabled={!classes.some(c=>c.active)}>Cadastrar aluno</button>
  </PageHeading>
  <BirthdayNotice students={scoped} today={today} to={`/portal/alunos?turma=${classId??"all"}&aniversarios=hoje`}/>
  {classId===null?<section aria-label="Escolher turma" className="student-class-picker">
   <div className="white-panel student-all-panel">
    <span className="class-icon sage"><Users size={24}/></span><div><h2>Todos os alunos</h2><p>{students.length} alunos nas suas turmas</p></div>
    <Link className="button" to="/portal/alunos?turma=all" onClick={clearClassFilters}>Ver todos os alunos <ArrowRight size={16}/></Link>
   </div>
   <div className="white-panel management-panel student-chooser">
    <h2>Escolha uma turma</h2>
    <div className="student-stage-filters"><ListSearch label="Pesquisar turma" value={classQuery} onChange={setClassQuery}/><ShiftFilter value={shift} onChange={setShift}/><GradeFilter value={grade} onChange={setGrade}/>{(classQuery||shift!=="all"||grade!=="all")&&<button className="secondary-button" onClick={clearClassFilters}>Limpar filtros</button>}</div>
    <div className="student-choice-grid">
    {visibleClasses.map(c=>{const count=students.filter(s=>s.classId===c.id).length;return <Link key={c.id} className="student-choice-card" to={`/portal/alunos?turma=${c.id}`} aria-label={`Ver alunos de ${c.name}`} onClick={clearClassFilters}><span className="class-icon lavender"><GraduationCap size={21}/></span><span><strong>{c.name}</strong><small>{c.shift} · {count} {count===1?"aluno":"alunos"}{c.active?"":" · Arquivada"}</small><small>{teachers.filter(t=>(links[c.id]??[]).includes(t.id)).map(t=>t.name).join(", ")}</small></span><ArrowRight size={17}/></Link>})}
    </div>
    {!visibleClasses.length&&<p className="list-search-empty">Nenhuma turma encontrada.</p>}
   </div>
  </section>:<>
   <div className="student-view-nav"><div className="student-back-links">{fromClasses&&<Link to="/portal/turmas" className="text-link"><ArrowLeft size={16}/> Voltar para Minhas turmas</Link>}<Link to="/portal/alunos" className="text-link" onClick={clearClassFilters}>{!fromClasses&&<ArrowLeft size={16}/>} Escolher outra turma</Link></div>{classId!=="all"&&<Link to={`/portal/alunos?turma=all${fromClasses?"&origem=turmas":""}`} className="secondary-button" onClick={clearClassFilters}>Ver todos os alunos</Link>}</div>
   <div className="filter-bar student-list-filters">
    <ListSearch label="Pesquisar aluno pelo nome" value={search} onChange={setSearch}/>
    {classId==="all"&&<label className="filter-field"><span>Turma</span><select aria-label="Turma" value={classId} onChange={e=>choose(e.target.value)}><option value="all">Todas as turmas</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
    {classId==="all"&&<><ShiftFilter value={shift} onChange={setShift}/><GradeFilter value={grade} onChange={setGrade}/></>}
    <label className="filter-field"><span>Situação</span><select aria-label="Situação" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">Todas</option><option value="active">Ativos</option><option value="inactive">Inativos</option></select></label>
    <label className="filter-field"><span>Aniversários</span><select aria-label="Aniversários" value={birthdayFilter} onChange={e=>setBirthday(e.target.value)}><option value="all">Todos</option><option value="hoje">Hoje</option><option value="mes">Neste mês</option></select></label>
   </div>
   <StudentTable rows={rows} title={classId==="all"?"Todos os alunos":"Alunos da turma"} onSelect={setStudent}/>
   <p className="data-caption">{rows.length} de {scoped.length} alunos.</p>
  </>}
  {newOpen&&<StudentForm classId={selected?.id} onClose={()=>setNewOpen(false)} onSaved={id=>choose(classId==="all"?"all":id)}/>}
  {student&&<StudentModal student={student} onClose={()=>setStudent(null)}/>}
 </>;
}
