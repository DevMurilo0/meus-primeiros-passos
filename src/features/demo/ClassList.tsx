import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, ArrowRight, GraduationCap, Users } from "lucide-react";
import { Illustration } from "../../components/Illustration";
import type {DemoStudent} from "./data";
import {useDemo} from "./context";
import {ClassForm,StudentForm} from "./ManageForms";
import { PageHeading, StudentTable, StudentModal } from "./ui";

export default function ClassList() {
  const {classes,students,teachers,links,setLinks,setNotice,manageStudents,setManageStudents,role}=useDemo();
  const [classForm,setClassForm]=useState(false),[studentForm,setStudentForm]=useState(false),[teacherId,setTeacherId]=useState("");
  const { pathname } = useLocation();
  const id = pathname.split("/")[3];
  const selected = classes.find((c) => c.id === id);
  const [student, setStudent] = useState<DemoStudent | null>(null);
  return (
    <>
      <PageHeading
        title={selected ? selected.name : "Minhas turmas"}
        description={
          selected
            ? "Um espaço para acompanhar cada descoberta."
            : "Organize e acompanhe as turmas da demonstração."
        }
      >{role==="master"&&<button className="button" onClick={()=>setClassForm(true)}>{selected?"Editar turma":"Criar turma"}</button>}</PageHeading>
      {classForm&&<ClassForm schoolClass={selected} onClose={()=>setClassForm(false)}/>}
      {studentForm&&<StudentForm classId={selected?.id} onClose={()=>setStudentForm(false)}/>}
      {selected ? (
        <>
          <Link to="/portal/turmas" className="text-link back-link">
            <ArrowLeft size={16} />
            Todas as turmas
          </Link>
          <section className="class-detail-banner">
            <GraduationCap size={42} />
            <div>
              <h2>{selected.grade_level}</h2>
              <p>
                {selected.shift} · Ano letivo {selected.school_year} ·{" "}
                {students.filter((s) => s.classId === selected.id).length}{" "}
                alunos fictícios
              </p>
            </div>
            <Link className="button" to={`/portal/notas?turma=${selected.id}`}>
              Abrir registros <ArrowRight size={17} />
            </Link>
          </section>
          {role==="master"&&<section className="white-panel management-panel"><h2>Gestão da turma</h2><p>{selected.active?"Turma ativa":"Turma arquivada"} · Professores vinculados</p><p className="data-caption">Permissões ilustrativas, sem controle de acesso real.</p>
          {(links[selected.id]??[]).map(id=><div className="manage-row" key={id}><span>{teachers.find(t=>t.id===id)?.name??id} {teachers.find(t=>t.id===id)?.active===false?"(inativo)":""}</span><label className="manage-check"><input type="checkbox" checked={!!manageStudents[`${selected.id}:${id}`]} disabled={!selected.active} onChange={e=>{setManageStudents({...manageStudents,[`${selected.id}:${id}`]:e.target.checked});setNotice("Permissão demonstrativa atualizada.");}}/> Pode gerenciar alunos</label><button className="secondary-button" onClick={()=>{setLinks({...links,[selected.id]:(links[selected.id]??[]).filter(t=>t!==id)});setNotice("Vínculo removido.");}}>Remover vínculo</button></div>)}
          <form className="manage-inline" onSubmit={e=>{e.preventDefault();if(!teacherId||!teachers.some(t=>t.id===teacherId&&t.active)||(links[selected.id]??[]).includes(teacherId))return;setLinks({...links,[selected.id]:[...(links[selected.id]??[]),teacherId]});setManageStudents({...manageStudents,[`${selected.id}:${teacherId}`]:false});setTeacherId("");setNotice("Professor vinculado.");}}><label className="filter-field">Professor<select value={teacherId} onChange={e=>setTeacherId(e.target.value)} required><option value="">Selecionar professor</option>{teachers.filter(t=>t.active&&!(links[selected.id]??[]).includes(t.id)).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label><button className="secondary-button" type="submit" disabled={!teacherId||!selected.active}>Vincular professor</button></form>
          <div className="manage-inline"><button className="button" disabled={!selected.active} onClick={()=>setStudentForm(true)}>Cadastrar aluno nesta turma</button><Link className="secondary-button" to={`/portal/resultados?turma=${selected.id}`}>Resultados finais</Link><Link className="secondary-button" to={`/portal/calendario?turma=${selected.id}`}>Calendário</Link></div></section>}
          <StudentTable
            rows={students.filter((s) => s.classId === selected.id)}
            onSelect={setStudent}
          />
        </>
      ) : (
        <div className="class-cards">
          {classes.map((c, i) => (
            <article className="class-card" key={c.id}>
              <div
                className={`class-card-art ${["sage", "peach", "lavender"][i%3]}`}
              >
                <Illustration kind={(["plant", "book", "boat"] as const)[i%3]} />
                <span className="class-shift">{c.shift}</span>
              </div>
              <div className="class-card-body">
                <span className="subtle-label">{c.grade_level} · {c.school_year}</span>
                <h2>{c.name}</h2>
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
          ))}
        </div>
      )}
      {student && (
        <StudentModal student={student} onClose={() => setStudent(null)} />
      )}
      <p className="data-caption">
        Turmas, nomes e registros criados exclusivamente para esta demonstração.
      </p>
    </>
  );
}
