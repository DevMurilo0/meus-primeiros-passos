import {isEarlyEducation,matchesClass,matchesGrade,normalizeSearch} from "./class-search";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ChartNoAxesColumnIncreasing,
  Check,
  CheckCheck,
  ClipboardCheck,
  ArrowLeft, ArrowRight, GraduationCap, BookOpen, Calculator, FlaskConical, Landmark, Globe, Palette, Dumbbell,
} from "lucide-react";
import { useDemo } from "./context";
import {
  attendanceKey,
  gradeKey, subjects, subjectLabel,
  type Scores,
} from "./data";
import { average, callNumber, parseScore } from "../../shared/academic/utils";
import type { AttendanceRecord } from "../../shared/academic/types";
import { Avatar, PageHeading, TermSelect, ListSearch, ShiftFilter, GradeFilter } from "./ui";
import {ClassTermPicker,classTermUrl,readTerm,termNames} from "./ClassTermPicker";
import {AttendanceSummaryTable} from "./Reports";
import {useSchoolToday} from "./birthdays";


export default function Records() {
  const {classes}=useDemo();
  const {search}=useLocation();
  const params=new URLSearchParams(search);
  const selected=classes.find(c=>c.active&&c.id===params.get("turma"));
  if(!selected)return <RecordClassPicker key={search}/>;
  if(!readTerm(params)&&!["notas","frequencia"].includes(params.get("aba")??"")&&!subjects.some(s=>s.id===params.get("disciplina")))return <ClassTermPicker schoolClass={selected} records/>;
  return <ClassRecords key={search} classId={selected.id}/>;
}

function RecordClassPicker(){
 const {classes,students,teachers,links}=useDemo();
 const [query,setQuery]=useState(""),[shift,setShift]=useState("all"),[grade,setGrade]=useState("all");
 const filtered=classes.filter(c=>c.active&&(shift==="all"||c.shift===shift)&&matchesGrade(c.grade_level,grade)&&matchesClass(c,query,teachers.filter(t=>(links[c.id]??[]).includes(t.id)).map(t=>t.name)));
 return <>
  <PageHeading title="Notas e frequência" description="Escolha a turma."/>
  <section className="white-panel management-panel record-class-picker" aria-label="Escolher turma para registros">
   <h2>Escolha uma turma</h2>
   <div className="student-stage-filters"><ListSearch label="Pesquisar turma" value={query} onChange={setQuery}/><ShiftFilter value={shift} onChange={setShift}/><GradeFilter value={grade} onChange={setGrade}/>{(query||shift!=="all"||grade!=="all")&&<button className="secondary-button" onClick={()=>{setQuery("");setShift("all");setGrade("all");}}>Limpar filtros</button>}</div>
   <p className="class-filter-count" aria-live="polite">{filtered.length} de {classes.filter(c=>c.active).length} turmas</p>
   <div className="student-choice-grid">{filtered.map(c=><Link key={c.id} className="student-choice-card" aria-label={`Abrir registros de ${c.name}`} to={`/portal/notas?turma=${encodeURIComponent(c.id)}`}><span className="class-icon lavender"><GraduationCap size={21} aria-hidden="true"/></span><span><strong>{c.name}</strong><small>{c.shift} · {students.filter(s=>s.classId===c.id&&s.active).length} alunos ativos</small><small>{teachers.filter(t=>(links[c.id]??[]).includes(t.id)).map(t=>t.name).join(", ")}</small></span><ArrowRight size={17} aria-hidden="true"/></Link>)}</div>
   {!filtered.length&&<p className="list-search-empty">Nenhuma turma ativa encontrada.</p>}
  </section>
 </>;
}

function ClassRecords({classId}:{classId:string}) {
  const {revision,classes,activeTerm}=useDemo();
  const {search}=useLocation();
  const params=new URLSearchParams(search);
  const selected=classes.find(c=>c.id===classId)!;
  const [term,setTerm]=useState([1,2,3,4].includes(Number(params.get("bimestre")))?Number(params.get("bimestre")):activeTerm);
  const initialSubject=subjects.some(s=>s.id===params.get("disciplina"))?params.get("disciplina")!:"";
  const [tab,setTab]=useState<""|"notas"|"frequencia">(params.get("aba")==="frequencia"?"frequencia":params.get("aba")==="notas"||initialSubject?"notas":"");
  const scoped=params.get("origem")==="turma";
  const infant=isEarlyEducation(selected.grade_level);
  const [subject,setSubject]=useState<string>(initialSubject);
  const [dirty,setDirty]=useState(false);
  const subjectIcons=[BookOpen,Calculator,FlaskConical,Landmark,Globe,Palette,Dumbbell];
  const switchFilter=(action:()=>void)=>{if(dirty&&!window.confirm("Há registros não salvos. Deseja descartar as alterações?"))return;setDirty(false);action();};
  return (<>
    <PageHeading title={selected.name} description={`${selected.shift} · ${termNames[term-1]} · Notas e frequência`}/>
    <Link className="text-link back-link" to="/portal/notas" onClick={e=>{if(dirty&&!window.confirm("Há registros não salvos. Deseja descartar as alterações?"))e.preventDefault();}}><ArrowLeft size={16}/> Escolher outra turma</Link>
    <Link className="text-link back-link" to={scoped?classTermUrl(classId,term):`/portal/notas?turma=${classId}`} onClick={e=>{if(dirty&&!window.confirm("Há registros não salvos. Deseja descartar as alterações?"))e.preventDefault();}}><ArrowLeft size={16}/> {scoped?"Voltar aos módulos":"Trocar bimestre"}</Link>
    {!tab?<section className="record-mode-picker" aria-label="Escolha o tipo de registro">
      <button type="button" className="record-mode-card" aria-label="Notas" onClick={()=>setTab("notas")}><span className="class-icon lavender"><ChartNoAxesColumnIncreasing size={29} aria-hidden="true"/></span><strong>Notas</strong><span>Consultar e lançar notas por disciplina e bimestre.</span><ArrowRight size={20} aria-hidden="true"/></button>
      <button type="button" className="record-mode-card" aria-label="Frequência" onClick={()=>setTab("frequencia")}><span className="class-icon sage"><ClipboardCheck size={29} aria-hidden="true"/></span><strong>Frequência</strong><span>Realizar a chamada de hoje e consultar registros anteriores.</span><ArrowRight size={20} aria-hidden="true"/></button>
    </section>:<>
    <div className="record-context-nav"><button className="text-link" onClick={()=>switchFilter(()=>{setTab("");setSubject("");})}><ArrowLeft size={15}/> Escolher tipo de registro</button></div>
      <div className="record-tabs" role="tablist" aria-label="Tipo de registro">
        <button
          id="tab-notas"
          role="tab"
          aria-selected={tab === "notas"}
          aria-controls="record-panel"
          onClick={() => {if(tab!=="notas")switchFilter(()=>{setSubject("");setTab("notas");});}}
        >
          <ChartNoAxesColumnIncreasing size={18} />
          Notas
        </button>
        <button
          id="tab-frequencia"
          role="tab"
          aria-selected={tab === "frequencia"}
          aria-controls="record-panel"
          onClick={() => {if(tab!=="frequencia")switchFilter(()=>setTab("frequencia"));}}
        >
          <ClipboardCheck size={18} />
          Frequência
        </button>
      </div>
      <section id="record-panel" key={tab} className="portal-panel-enter" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab==="notas"&&!infant&&subject&&<div className="filter-bar record-context"><button type="button" className="secondary-button" onClick={()=>switchFilter(()=>setSubject(""))}><ArrowLeft size={16}/> Escolher outra disciplina</button>{scoped?<strong>{termNames[term-1]}</strong>:<TermSelect value={term} onChange={v=>switchFilter(()=>setTerm(v))}/>}</div>}
        {tab === "notas" && infant ? <p className="white-panel management-panel">Educação Infantil: avaliação descritiva a definir, sem notas numéricas.</p> : tab === "notas" ? (!subject?<section className="record-subject-picker" aria-labelledby="subject-picker-title"><h2 id="subject-picker-title">Escolha uma disciplina</h2><p>Abra o componente curricular para consultar ou lançar notas.</p><div className="record-subject-grid">{subjects.map((s,i)=>{const Icon=subjectIcons[i];return <button type="button" key={s.id} className="record-subject-card" aria-label={s.label} onClick={()=>setSubject(s.id)}><span className={`class-icon ${["lavender","sage","peach","yellow"][i%4]}`}><Icon size={25} aria-hidden="true"/></span><strong>{s.label}</strong><ArrowRight size={18} aria-hidden="true"/></button>;})}</div></section>:
          <Grades
            key={`${revision}-${classId}-${term}-${subject}`}
            classId={classId}
            term={term} subject={subject} onDirty={setDirty}
          />
        ) : (
          <>{scoped&&<p className="data-caption">A frequência é organizada por data. As datas dos bimestres ainda não foram definidas nesta demonstração.</p>}<Attendance key={`${revision}-${classId}`} classId={classId} onDirty={setDirty}/><details className="white-panel management-panel attendance-accumulated"><summary>Frequência acumulada da turma</summary><AttendanceSummaryTable classId={classId}/></details></>
        )}
      </section>
    </>}
    </>
  );
}

function Grades({classId,term,subject,onDirty}:{classId:string;term:number;subject:string;onDirty:(dirty:boolean)=>void}){
  const { grades, setGrades, setNotice,students,classes } = useDemo();
  const rows = students.filter((s) => s.classId === classId && s.active && classes.some(c=>c.id===classId&&c.active));
  const [draft, setDraft] = useState<Record<string, Scores>>(() =>
      Object.fromEntries(
        rows.map((s) => [s.id, { ...(grades[gradeKey(s.id, term,subject)]??{activity:"",exam:""}) }]),
      ),
    ),
    [dirty, setDirty] = useState(false),
    [error, setError] = useState("");
  const [studentQuery,setStudentQuery]=useState("");
  const scores = rows.map((s) => {
    try {
      return average(
        parseScore(draft[s.id].activity),
        parseScore(draft[s.id].exam),
      );
    } catch {
      return null;
    }
  });
  const visibleRows=rows.map((s,i)=>({s,i})).filter(({s})=>normalizeSearch(s.full_name).includes(normalizeSearch(studentQuery)));
  function save() {
    try {
      const next = { ...grades };
      rows.forEach((s) => {
        const g = draft[s.id];
        next[gradeKey(s.id, term,subject)] = {
          activity: parseScore(g.activity)?.toString() ?? "",
          exam: parseScore(g.exam)?.toString() ?? "",
        };
      });
      setGrades(next);
      setDirty(false);onDirty(false);
      setError("");
      setNotice("Notas salvas.");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <div className="white-panel table-panel">
      <div className="panel-title">
        <div>
          <h2>{subjectLabel(subject)}</h2>
          <p>{term}º bimestre · notas de 0 a 10</p>
        </div>
        <span className="status-pill neutral">{scores.filter(s=>s!==null).length}/{rows.length} completos</span>
      </div>
      <div className="record-search-tools"><ListSearch label="Pesquisar aluno nas notas" placeholder="Buscar aluno" value={studentQuery} onChange={setStudentQuery}/></div>
      {visibleRows.length===0&&<p className="list-search-empty">Nenhum aluno encontrado.</p>}
      <p className="table-swipe-hint">Deslize para ver avaliação e média <span aria-hidden="true">→</span></p>
      <div className="table-scroll" role="region" aria-label="Tabela de notas com rolagem horizontal" tabIndex={0}>
        <table className="grades-table" role="table">
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">Aluno</th>
              <th scope="col" role="columnheader">Atividade</th>
              <th scope="col" role="columnheader">Avaliação</th>
              <th scope="col" role="columnheader">Média</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {visibleRows.map(({s,i}) => (
              <tr key={s.id} role="row">
                <td role="cell">
                  <div className="student-name">
                    <span className="call-number">{callNumber(i)}</span>
                    <Avatar student={s} />
                    <strong>{s.full_name}</strong>
                  </div>
                </td>
                {(["activity", "exam"] as const).map((field, fi) => (
                  <td key={field} role="cell">
                    <span className="mobile-grade-label" aria-hidden="true">{fi?"Avaliação":"Atividade"}</span>
                    <input
                      className="score-input"
                      inputMode="decimal"
                      aria-label={`${fi ? "Avaliação" : "Atividade"} de ${s.full_name}`}
                      value={draft[s.id][field]}
                      onChange={(e) => {
                        setDraft({
                          ...draft,
                          [s.id]: { ...draft[s.id], [field]: e.target.value },
                        });
                        setDirty(true);onDirty(true);
                      }}
                    />
                  </td>
                ))}
                <td role="cell">
                  <span className="mobile-grade-label" aria-hidden="true">Média</span><strong className="grade-average">
                    {scores[i]?.toFixed(1).replace(".", ",") ?? "—"}
                  </strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="save-bar">
        <p>
          {dirty
            ? "Há alterações nesta turma. Salve antes de trocar os filtros."
            : "Média simples entre atividade e avaliação."}
        </p>
        <button className="button" disabled={!dirty} onClick={save}>
          <Check size={17} />
          Salvar nesta sessão
        </button>
      </div>
    </div>
  );
}

function Attendance({classId,onDirty}:{classId:string;onDirty:(dirty:boolean)=>void}) {
  const { attendance, setAttendance, attendanceNotes, setAttendanceNotes, setNotice,students,classes } = useDemo();
  const today=useSchoolToday();
  const year=classes.find(c=>c.id===classId)?.school_year??Number(today.slice(0,4));
  const firstDay=`${year}-01-01`,lastDay=`${year}-12-31`;
  const latest=today<lastDay?today:lastDay;
  const defaultDate=today<firstDay?"":latest;
  const {search}=useLocation();
  const requestedDate=new URLSearchParams(search).get("data");
  const [date, setDate] = useState(requestedDate&&/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)&&requestedDate>=firstDay&&requestedDate<=latest?requestedDate:defaultDate),
    [draft, setDraft] = useState<Record<string, AttendanceRecord["status"]>>(
      {},
    );
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [previous,remember] = useState<{marks:typeof draft;notes:typeof notesDraft}|null>(null);
  function snapshot(){remember({marks:draft,notes:notesDraft});onDirty(true);}
  function undo(){
    if(!previous)return;
    setDraft(previous.marks);setNotesDraft(previous.notes);
    onDirty(!!(Object.keys(previous.marks).length||Object.keys(previous.notes).length));remember(null);
  }
  const hasChanges = Object.keys(draft).length > 0 || Object.keys(notesDraft).length > 0;
  const rows = students.filter((s) => s.classId === classId && s.active && classes.some(c=>c.id===classId&&c.active));
  const status = (id: string) =>
    draft[id] ?? attendance[attendanceKey(id, date)];
  const note = (id: string) => notesDraft[id] ?? attendanceNotes[attendanceKey(id, date)] ?? "";
  const changeDate = (next: string) => {
    if(next===date || next<firstDay || next>latest || (hasChanges && !window.confirm("Há registros não salvos. Deseja descartar as alterações?"))) return;
    remember(null);setDate(next); setDraft({}); setNotesDraft({}); onDirty(false);
  };
  const labels = {
    present: "Presente",
    absent: "Falta",
    justified: "Justificada",
  };
  const [studentQuery,setStudentQuery]=useState("");
  const [presenceFilter,setPresenceFilter]=useState("all");
  const visibleRows=rows.map((s,i)=>({s,i})).filter(({s})=>normalizeSearch(s.full_name).includes(normalizeSearch(studentQuery))&&(presenceFilter==="all"||draft[s.id]==="justified"||(presenceFilter==="pending"?!status(s.id):status(s.id)===presenceFilter)));
  const pending=rows.filter(s=>!status(s.id));
  const absent=rows.filter(s=>status(s.id)==="absent").length;
  const justified=rows.filter(s=>status(s.id)==="justified").length;
  const count = rows.filter((s) => status(s.id) === "present").length;
  return (
    <div className="white-panel table-panel attendance-panel">
      <div className="panel-title">
        <div>
          <h2>Chamada da turma</h2>
          <p>
            {count} presentes · {absent} faltas · {justified} justificadas
          </p>
        </div>
        <label className="filter-field">
          <span>Data da chamada</span>
          <input
            type="date"
            min={firstDay}
            max={latest}
            value={date}
            onChange={(e) => changeDate(e.target.value)}
          />
        </label>
      </div>
      <div className="roll-progress"><progress aria-label="Progresso da chamada" max={rows.length||1} value={rows.length-pending.length}/><strong aria-live="polite">{rows.length-pending.length}/{rows.length} marcados · {pending.length} sem registro</strong></div>
      <div className="attendance-toolbar">
        <span>{rows.length} alunos · {date===today?"Chamada de hoje":"Chamada selecionada"}</span>
        {date!==today&&today>=firstDay&&today<=latest&&<button className="text-link" onClick={()=>changeDate(today)}>Hoje</button>}
        <button
          className="text-link"
          disabled={!date||!pending.length}
          onClick={() => {snapshot();setDraft({...draft,...Object.fromEntries(pending.map(s=>[s.id,"present" as const]))});}}
        >
          <CheckCheck size={16} />
          {pending.length===rows.length?"Todos presentes":"Marcar pendentes como presentes"}
        </button>
      </div>
      <div className="record-search-tools"><ListSearch label="Pesquisar aluno na frequência" placeholder="Buscar aluno" value={studentQuery} onChange={setStudentQuery}/><label className="filter-field"><span>Situação</span><select aria-label="Filtrar frequência" value={presenceFilter} onChange={e=>setPresenceFilter(e.target.value)}><option value="all">Todos</option><option value="pending">Sem registro</option><option value="present">Presentes</option><option value="absent">Faltas</option><option value="justified">Justificadas</option></select></label></div>
      {visibleRows.length===0&&<p className="list-search-empty">Nenhum aluno encontrado.</p>}
      <div className="attendance-list">
        {visibleRows.map(({s,i}) => (
          <div className="attendance-row" key={s.id}>
            <div className="student-name">
              <span className="call-number">{callNumber(i)}</span>
              <Avatar student={s} />
              <strong>{s.full_name}</strong>
            </div>
            <div className="attendance-controls">
            <fieldset>
              <legend className="sr-only">Frequência de {s.full_name}</legend>
              {(Object.keys(labels) as AttendanceRecord["status"][]).map(
                (v) => (
                  <label
                    className={
                      status(s.id) === v
                        ? `attendance-choice selected ${v}`
                        : "attendance-choice"
                    }
                    key={v}
                  >
                    <input
                      type="radio"
                      name={`presence-${s.id}`}
                      checked={status(s.id) === v}
                      disabled={!date}
                      onChange={() => {snapshot();setDraft({ ...draft, [s.id]: v });}}
                    />
                    {labels[v]}
                  </label>
                ),
              )}
            </fieldset>
            {status(s.id) === "justified" && <input
              className="attendance-note"
              type="text"
              maxLength={160}
              aria-label={`Justificativa de ${s.full_name}`}
              placeholder="Motivo da falta (opcional)"
              value={note(s.id)}
              disabled={!date}
              onChange={e => {snapshot();setNotesDraft(old=>({...old,[s.id]:e.target.value}));onDirty(true);}}
            />}
            </div>
          </div>
        ))}
      </div>
      <div className="save-bar">
        <p>
          {date?`Chamada de ${date.split("-").reverse().join("/")}`:"O ano letivo desta turma ainda não começou."}
        </p>
        <button className="text-link" disabled={!previous} onClick={undo}>Desfazer</button>
        <button
          className="button"
          disabled={!date||!hasChanges}
          onClick={() => {
            if (rows.some((s) => !status(s.id))) {
              setNotice(
                "Marque a frequência de todos os alunos antes de salvar.",
              );
              return;
            }
            setAttendance({
              ...attendance,
              ...Object.fromEntries(
                rows.map((s) => [attendanceKey(s.id, date), status(s.id)]),
              ),
            });
            setAttendanceNotes(previous => {
              const next = {...previous};
              for (const s of rows) {
                const key = attendanceKey(s.id,date);
                const value = note(s.id).trim();
                if (status(s.id) === "justified" && value) next[key] = value;
                else delete next[key];
              }
              return next;
            });
            remember(null);setDraft({});setNotesDraft({});onDirty(false);
            setNotice("Frequência salva.");
          }}
        >
          <Check size={17} />
          Salvar nesta sessão
        </button>
      </div>
    </div>
  );
}
