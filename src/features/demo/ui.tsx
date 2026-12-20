import { useState, type ReactNode } from "react";
import { ArrowUpRight, Search, X, Cake } from "lucide-react";
import { Modal } from "../../components/Modal";
import {Link} from "react-router-dom";
import {ageLabel,birthLabel,isBirthday,useSchoolToday} from "./birthdays";
import { useDemo } from "./context";
import {gradeOptions,isEarlyEducation} from "./class-search";
import { gradeKey, initials, subjects,defaultSubject,type DemoStudent } from "./data";
import {ReportContent} from "./Reports";
import {meanOf,terms,formatScore,attendanceSummary,formatPercent} from "./academic";
import {StudentForm} from "./ManageForms";
import { average, parseScore } from "../../shared/academic/utils";
export function PageHeading({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
}

export function ListSearch({label,placeholder,value,onChange}:{label:string;placeholder?:string;value:string;onChange:(value:string)=>void}){
 return <div className="list-search"><label className="search-field"><Search size={18} aria-hidden="true"/><input aria-label={label} placeholder={placeholder??label} value={value} onChange={e=>onChange(e.target.value)}/>{value&&<button type="button" className="icon-btn" aria-label={`Limpar: ${label}`} onClick={()=>onChange("")}><X size={16}/></button>}</label></div>;
}
export function Avatar({ student }: { student: DemoStudent }) {
  return (
    <span className={`avatar ${student.color}`} aria-hidden="true">
      {initials(student.full_name)}
    </span>
  );
}

export function GradeFilter({value,onChange}:{value:string;onChange:(value:string)=>void}){
 const {classes}=useDemo();const options=gradeOptions(classes);
 return <label className="filter-field"><span>Série / etapa</span><select aria-label="Série / etapa" value={value} onChange={e=>onChange(e.target.value)}><option value="all">Todas</option><option value="infantil">Educação Infantil</option><option value="fundamental">Ensino Fundamental</option>{options.map(g=><option key={g} value={g}>{g}</option>)}</select></label>;
}
export function ShiftFilter({value,onChange}:{value:string;onChange:(value:string)=>void}){
 const {classes}=useDemo();const options=[...new Set(["Manhã","Tarde",...classes.map(c=>c.shift)])];
 return <label className="filter-field"><span>Turno</span><select aria-label="Turno" value={value} onChange={e=>onChange(e.target.value)}><option value="all">Todos</option>{options.map(s=><option key={s}>{s}</option>)}</select></label>;
}
export function ClassSelect({
  value,
  onChange,
  all = false,
}: {
  value: string;
  onChange: (value: string) => void;
  all?: boolean;
}) {
  const {classes}=useDemo();
  return (
    <label className="filter-field">
      <span>Turma</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {all && <option value="all">Todas as turmas</option>}
        {classes.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function SubjectSelect({value,onChange,placeholder}:{value:string;onChange:(value:string)=>void;placeholder?:string}){return <label className="filter-field"><span>Componente curricular</span><select aria-label="Componente curricular" value={value} onChange={e=>onChange(e.target.value)}>{placeholder&&<option value="" disabled>{placeholder}</option>}{subjects.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label>;}

export function TermSelect({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="filter-field">
      <span>Período</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {[1, 2, 3, 4].map((t) => (
          <option key={t} value={t}>
            {t}º bimestre
          </option>
        ))}
      </select>
    </label>
  );
}

export function BirthdayNotice({students,today,to}:{students:DemoStudent[];today:string;to:string}){
 const celebrating=students.filter(s=>s.active&&isBirthday(s.birth_date,today));if(!celebrating.length)return null;
 return <section className="birthday-notice" aria-label="Aniversariantes de hoje"><span className="birthday-symbol"><Cake size={24} aria-hidden="true"/></span><div><h2>{celebrating.length===1?"Temos um aniversariante hoje!":`${celebrating.length} aniversariantes hoje!`}</h2><p>{celebrating.slice(0,3).map(s=>s.full_name).join(", ")}{celebrating.length>3?` e mais ${celebrating.length-3}`:""}.</p></div><Link className="secondary-button" to={to}>Ver aniversariantes</Link></section>;
}
export function StudentTable({
  rows,
  onSelect,
  title="Alunos da turma",
}: {
  rows: DemoStudent[];
  onSelect: (s: DemoStudent) => void;
  title?:string;
}) {
  const {classes}=useDemo();
  const today=useSchoolToday();
  return (
    <div className="white-panel table-panel">
      <div className="panel-title">
        <h2>{title}</h2>
        <span>{rows.length} alunos</span>
      </div>
      <div className="table-scroll">
        <table className="student-directory-table" role="table">
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">Aluno</th>
              <th scope="col" role="columnheader">Turma</th>
              <th scope="col" role="columnheader">Situação</th>
              <th scope="col" role="columnheader">
                <span className="sr-only">Detalhes</span>
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {rows.map((s) => (
              <tr key={s.id} role="row">
                <td role="cell">
                  <button className="student-name" onClick={() => onSelect(s)}>
                    <Avatar student={s} />
                    <strong>{s.full_name}</strong>
                  </button>
                  <div className="student-birth-info"><span>{ageLabel(s.birth_date,today)} · {birthLabel(s.birth_date)}</span>{s.active&&isBirthday(s.birth_date,today)&&<span className="birthday-chip"><Cake size={14} aria-hidden="true"/> Aniversário hoje</span>}</div>
                </td>
                <td role="cell">{classes.find((c) => c.id === s.classId)?.name}</td>
                <td role="cell">
                  <span className={`status-pill ${s.active?"":"inactive"}`}>{s.active?"Ativo":"Inativo"}</span>
                </td>
                <td role="cell">
                  <button
                    className="icon-btn"
                    aria-label={`Ver ${s.full_name}`}
                    onClick={() => onSelect(s)}
                  >
                    <ArrowUpRight size={17} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && (
        <div className="empty-state">
          <Search size={28} />
          <h3>Nenhum aluno encontrado</h3>
          <p>Tente outro nome ou selecione uma turma diferente.</p>
        </div>
      )}
    </div>
  );
}

export function StudentModal({
  initialTerm,showNotes,
  student,
  onClose,
}: {
  student: DemoStudent;
  initialTerm?:number;showNotes?:boolean;
  onClose: () => void;
}) {
  const {profiles,setProfiles, grades, attendance,attendanceNotes,classes,students,activeTerm } = useDemo();
  const current=students.find(s=>s.id===student.id)??student;
  const today=useSchoolToday();
  const [editing,setEditing]=useState(false);
  const [term, setTerm] = useState(initialTerm??activeTerm);
  const [saved,setSaved]=useState(false);
  const profile=profiles[current.id];
  const [subject,setSubject]=useState<string>(defaultSubject);
  const [report,setReport]=useState(false);
  const schoolClass=classes.find(c=>c.id===current.classId);
  const summary=attendanceSummary(attendance,current.id,schoolClass?.school_year);
  const grade=grades[gradeKey(current.id,term,subject)]??{activity:"",exam:""};
  const score = average(parseScore(grade.activity), parseScore(grade.exam));
  const records = Object.entries(attendance).filter(([key]) =>
    key.startsWith(`${student.id}:`),
  );
  return (
    <Modal title={report?"Boletim individual":"Acompanhamento do aluno"} onClose={onClose}>
      {report?<><button className="text-link report-back" onClick={()=>setReport(false)}>Voltar ao perfil</button><ReportContent student={current}/></>:editing?<StudentForm student={current} embedded onClose={()=>setEditing(false)}/>:<>
      <div className="student-modal-title">
        <Avatar student={current} />
        <div>
          <h3>{current.full_name}</h3>
          <p>{classes.find((c) => c.id === current.classId)?.name}</p>
        </div>
      </div>
      <p>Nascimento: {birthLabel(current.birth_date)} · {ageLabel(current.birth_date,today)} · <span className={`status-pill ${current.active?"":"inactive"}`}>{current.active?"Matrícula ativa":"Matrícula inativa"}</span></p>
      {current.active&&isBirthday(current.birth_date,today)&&<p className="birthday-chip"><Cake size={16} aria-hidden="true"/> Hoje é aniversário de {current.full_name.split(" ")[0]}!</p>}
      <div className="student-profile-actions"><button className="secondary-button" onClick={()=>setEditing(true)}>Editar aluno / matrícula</button><button className="button" onClick={()=>setReport(true)}>Boletim individual</button></div>
      {isEarlyEducation(classes.find(c=>c.id===current.classId)?.grade_level??"") ? <p>Educação Infantil: avaliação descritiva a definir.</p> : <><div className="form-columns student-record-filters"><SubjectSelect value={subject} onChange={setSubject}/><TermSelect value={term} onChange={setTerm}/></div>
      <div className="student-summary">
        <div>
          <span>Atividade</span>
          <strong>{grade.activity.replace(".", ",") || "—"}</strong>
        </div>
        <div>
          <span>Avaliação</span>
          <strong>{grade.exam.replace(".", ",") || "—"}</strong>
        </div>
        <div>
          <span>Média</span>
          <strong>{score?.toFixed(1).replace(".", ",") ?? "—"}</strong>
        </div>
      </div>
      <h3>Evolução por bimestre</h3><div className="term-trend">{terms.map(t=>{const value=meanOf(grades,current.id,t,subject);return <div key={t}><small>{t}º bim.</small><strong>{formatScore(value)}</strong><progress aria-label={t+"º bimestre · "+formatScore(value)} max={10} value={value??0}/></div>})}</div></>}
      <details className="profile-details" open={showNotes||undefined}><summary>Ficha pedagógica e responsáveis</summary>
      <form onChange={()=>setSaved(false)} onSubmit={event=>{event.preventDefault();const data=new FormData(event.currentTarget);const read=(key:string)=>String(data.get(key)??"").trim();setProfiles(old=>({...old,[current.id]:{guardian:read("guardian"),contact:read("contact"),notes:read("notes"),needs:read("needs")}}));setSaved(true);}}>
      <small>Demonstração · use apenas dados fictícios. As alterações duram até recarregar a página.</small>
      <label>Responsável<input name="guardian" maxLength={100} defaultValue={profile?.guardian}/></label>
      <label>Telefone ou e-mail<input name="contact" maxLength={120} defaultValue={profile?.contact}/></label>
      <label>Observações pedagógicas<textarea name="notes" rows={3} maxLength={1500} defaultValue={profile?.notes}/></label>
      <label>Dificuldades e estratégias de apoio<textarea name="needs" rows={3} maxLength={1500} defaultValue={profile?.needs}/></label>
      <button className="button">Salvar ficha</button>{saved&&<span role="status">Ficha salva nesta sessão.</span>}</form></details>
      <h3>Frequência acumulada</h3>
      <p className="student-frequency-highlight">Presença registrada: <strong>{formatPercent(summary.percent)}</strong> · {summary.total} chamadas registradas</p>
      <p>
        {records.filter(([, v]) => v === "present").length} presenças ·{" "}
        {records.filter(([, v]) => v === "absent").length} faltas ·{" "}
        {records.filter(([, v]) => v === "justified").length} justificativas
      </p>
      {records.length>0&&<div className="table-scroll"><table><thead><tr><th scope="col">Data</th><th scope="col">Frequência</th></tr></thead><tbody>{records.sort(([a],[b])=>b.localeCompare(a)).map(([key,value])=><tr key={key}><td>{key.split(":")[1].split("-").reverse().join("/")}</td><td>{{present:"Presente",absent:"Falta",justified:"Justificada"}[value]}{value==="justified"&&attendanceNotes[key]&&<small className="attendance-history-note">{attendanceNotes[key]}</small>}</td></tr>)}</tbody></table></div>}

      </>}
    </Modal>
  );
}
