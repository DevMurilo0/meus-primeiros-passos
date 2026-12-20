import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, ArrowRight, GraduationCap, Users, Search, ClipboardCheck, BookOpen, CalendarDays } from "lucide-react";
import { Illustration } from "../../components/Illustration";
import type {DemoStudent} from "./data";
import {useDemo} from "./context";
import {ClassForm,StudentForm} from "./ManageForms";
import { PageHeading, StudentTable, StudentModal, GradeFilter, ShiftFilter } from "./ui";
import {ClassTermPicker,classTermUrl,moduleUrl,readTerm,termNames} from "./ClassTermPicker";
import {matchesClass,normalizeSearch,matchesGrade} from "./class-search";

export default function ClassList() {
  const {classes,students,teachers,links,setLinks,setNotice,manageStudents,setManageStudents,role}=useDemo();
  const [classForm,setClassForm]=useState(false),[studentForm,setStudentForm]=useState(false),[teacherId,setTeacherId]=useState("");
  const { pathname, search } = useLocation();
  const term = readTerm(new URLSearchParams(search));
  const id = pathname.split("/")[3];
  const selected = classes.find((c) => c.id === id);
  const [student, setStudent] = useState<DemoStudent | null>(null);
  const [query,setQuery]=useState(""),[shift,setShift]=useState("all"),[grade,setGrade]=useState("all"),[year,setYear]=useState("all"),[status,setStatus]=useState("all"),[studentQuery,setStudentQuery]=useState("");
  const filtered=classes.filter(c=>matchesClass(c,query,teachers.filter(t=>(links[c.id]??[]).includes(t.id)).map(t=>t.name))&&(shift==="all"||shift===c.shift)&&matchesGrade(c.grade_level,grade)&&(year==="all"||year===String(c.school_year))&&(status==="all"||(status==="active"?c.active:!c.active)));
  const clear=()=>{setQuery("");setShift("all");setGrade("all");setYear("all");setStatus("all");};
  if(selected && !term)return <ClassTermPicker schoolClass={selected}/>;
  return (
    <>
      <PageHeading
        title={selected ? selected.name : "Minhas turmas"}
        description={
          selected
            ? `${termNames[term!-1]} · ${selected.shift} · ${selected.school_year}`
            : "Organize e acompanhe as suas turmas."
        }
      ><div className="class-heading-actions"><Link className="secondary-button" to="/portal/alunos?turma=all&origem=turmas"><Users size={17} aria-hidden="true"/> Ver todos os meus alunos</Link>{role==="master"&&<button className="button" onClick={()=>setClassForm(true)}>{selected?"Editar turma":"Criar turma"}</button>}</div></PageHeading>
      {classForm&&<ClassForm schoolClass={selected} onClose={()=>setClassForm(false)}/>}
      {studentForm&&<StudentForm classId={selected?.id} onClose={()=>setStudentForm(false)}/>}
      {selected ? (
        <>
          <Link to="/portal/turmas" className="text-link back-link">
            <ArrowLeft size={16} />
            Trocar de turma
          </Link>
          <Link to={classTermUrl(selected.id)} className="text-link back-link"><ArrowLeft size={16}/> Trocar bimestre</Link>
          <section className="class-detail-banner">
            <GraduationCap size={42} />
            <div>
              <h2>{selected.grade_level}</h2>
              <p>
                {selected.shift} · Ano letivo {selected.school_year} ·{" "}
                {students.filter((s) => s.classId === selected.id).length}{" "}
                alunos
              </p>
            </div>
            <div className="class-record-entry"><p>Para consultar ou lançar notas e frequência, abra os registros da turma.</p><Link className="button class-record-button" to={moduleUrl("notas",selected.id,term)}><ClipboardCheck size={22} aria-hidden="true"/><span>Abrir registros</span><ArrowRight size={21} aria-hidden="true"/></Link></div>
          </section>
          <section className="class-period-modules" aria-label="Módulos do bimestre">
            <Link to={moduleUrl("conteudos",selected.id,term)} className="white-panel class-period-module"><BookOpen size={24}/><span><strong>Planejamento de aulas</strong><small>Organize as atividades do bimestre.</small></span><ArrowRight size={20}/></Link>
            <Link to={moduleUrl("calendario",selected.id,term)} className="white-panel class-period-module"><CalendarDays size={24}/><span><strong>Calendário de chamadas</strong><small>Consulte a frequência por data.</small></span><ArrowRight size={20}/></Link>
          </section>
          <section className="class-student-section" aria-label="Lista de alunos da turma">
            <div className="class-student-intro"><p className="class-student-kicker">Lista de alunos</p><p>Consulte os alunos desta turma e abra seus perfis. Para lançar notas ou frequência, use Abrir registros acima.</p></div>
          <div className="filter-bar class-student-search"><label className="search-field"><Search size={18} aria-hidden="true"/><input aria-label="Pesquisar aluno nesta turma" placeholder="Pesquisar aluno pelo nome" value={studentQuery} onChange={e=>setStudentQuery(e.target.value)}/></label>{studentQuery&&<button className="secondary-button" onClick={()=>setStudentQuery("")}>Limpar busca</button>}</div>
          <StudentTable
            rows={students.filter((s) => s.classId === selected.id && normalizeSearch(s.full_name).includes(normalizeSearch(studentQuery)))}
            onSelect={setStudent}
          />
          </section>
          {role==="master"&&<section className="white-panel management-panel"><h2>Gestão da turma</h2><p>{selected.active?"Turma ativa":"Turma arquivada"} · Professores vinculados</p>
          {(links[selected.id]??[]).map(id=><div className="manage-row" key={id}><span>{teachers.find(t=>t.id===id)?.name??id} {teachers.find(t=>t.id===id)?.active===false?"(inativo)":""}</span><label className="manage-check"><input type="checkbox" checked={!!manageStudents[`${selected.id}:${id}`]} disabled={!selected.active} onChange={e=>{setManageStudents({...manageStudents,[`${selected.id}:${id}`]:e.target.checked});setNotice("Permissão atualizada.");}}/> Pode gerenciar alunos</label><button className="secondary-button" onClick={()=>{setLinks({...links,[selected.id]:(links[selected.id]??[]).filter(t=>t!==id)});setNotice("Vínculo removido.");}}>Remover vínculo</button></div>)}
          <form className="manage-inline" onSubmit={e=>{e.preventDefault();if(!teacherId||!teachers.some(t=>t.id===teacherId&&t.active)||(links[selected.id]??[]).includes(teacherId))return;setLinks({...links,[selected.id]:[...(links[selected.id]??[]),teacherId]});setManageStudents({...manageStudents,[`${selected.id}:${teacherId}`]:false});setTeacherId("");setNotice("Professor vinculado.");}}><label className="filter-field">Professor<select value={teacherId} onChange={e=>setTeacherId(e.target.value)} required><option value="">Selecionar professor</option>{teachers.filter(t=>t.active&&!(links[selected.id]??[]).includes(t.id)).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label><button className="secondary-button" type="submit" disabled={!teacherId||!selected.active}>Vincular professor</button></form>
          <div className="manage-inline"><button className="button" disabled={!selected.active} onClick={()=>setStudentForm(true)}>Cadastrar aluno nesta turma</button><Link className="secondary-button" to={moduleUrl("resultados",selected.id)}>Resultados finais</Link></div></section>}

        </>
      ) : (
        <>
        <div className="filter-bar class-filters">
          <label className="search-field"><Search size={18} aria-hidden="true"/><input aria-label="Pesquisar turmas" placeholder="Nome, ano, turno ou professora" value={query} onChange={e=>setQuery(e.target.value)}/></label>
          <ShiftFilter value={shift} onChange={setShift}/><GradeFilter value={grade} onChange={setGrade}/>
          <label className="filter-field"><span>Ano letivo</span><select aria-label="Ano letivo" value={year} onChange={e=>setYear(e.target.value)}><option value="all">Todos</option>{[...new Set(classes.map(c=>c.school_year))].sort((a,b)=>b-a).map(y=><option key={y} value={y}>{y}</option>)}</select></label>
          <label className="filter-field"><span>Situação</span><select aria-label="Situação" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">Todas</option><option value="active">Ativas</option><option value="archived">Arquivadas</option></select></label>
          {(query||shift!=="all"||grade!=="all"||year!=="all"||status!=="all")&&<button className="secondary-button" onClick={clear}>Limpar filtros</button>}
        </div>
        <p className="class-filter-count" aria-live="polite">{filtered.length} de {classes.length} turmas</p>
        {filtered.length===0?<div className="white-panel empty-state"><Search size={28}/><h3>Nenhuma turma encontrada</h3><p>Tente outro nome ou limpe os filtros.</p><button className="secondary-button" onClick={clear}>Mostrar todas</button></div>:<div className="class-cards">
          {filtered.map((c) => {const i=classes.indexOf(c);return (
            <article className="class-card" key={c.id}>
              <div
                className={`class-card-art ${["sage", "peach", "lavender"][i%3]}`}
              >
                <Illustration kind={(["plant", "book", "boat"] as const)[i%3]} />
                <span className="class-shift">{c.shift}</span>
              </div>
              <div className="class-card-body">
                <span className="subtle-label">{c.grade_level} · {c.school_year}</span>
                <h2>{c.name}</h2><span className="class-teacher-label">{teachers.filter(t=>(links[c.id]??[]).includes(t.id)).map(t=>t.name).join(", ")||"Sem professora vinculada"}</span>
                <p>
                  <Users size={16} />
                  {
                    students.filter((s) => s.classId === c.id).length
                  } alunos <span className="status-pill">{c.active?"Em andamento":"Arquivada"}</span>
                </p>
                <Link to={`/portal/turmas/${c.id}`} className="class-card-link">
                  Acompanhar turma <ArrowRight size={18} />
                </Link>
              </div>
            </article>
          );})}
        </div>}
        </>
      )}
      {student && (
        <StudentModal student={student} initialTerm={term||undefined} onClose={() => setStudent(null)} />
      )}

    </>
  );
}
