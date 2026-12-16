import {isEarlyEducation,normalizeSearch} from "./class-search";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ChartNoAxesColumnIncreasing,
  Check,
  CheckCheck,
  ClipboardCheck,
  ArrowLeft,
} from "lucide-react";
import { useDemo } from "./context";
import {
  attendanceKey,
  gradeKey,
  type Scores,
} from "./data";
import { average, callNumber, parseScore } from "../../shared/academic/utils";
import type { AttendanceRecord } from "../../shared/academic/types";
import { Avatar, PageHeading, TermSelect, ListSearch } from "./ui";


export default function Records() {
 const {search}=useLocation();
 return <RecordsView key={search}/>;
}

function RecordsView(){
 const {classes}=useDemo();
 const {search}=useLocation();
 const params=new URLSearchParams(search);
 const [classId,setClassId]=useState(()=>classes.find(c=>c.id===params.get("turma"))?.id??"");
 const [initialTab,setInitialTab]=useState<"notas"|"frequencia">(()=>params.get("aba")==="frequencia"?"frequencia":"notas");
 const selected=classes.find(c=>c.id===classId);
 if(selected)return <ClassRecords key={selected.id} classId={selected.id} initialTab={initialTab} onChooseAnother={tab=>{setInitialTab(tab);setClassId("");}}/>;
 const activeClasses=classes.filter(c=>c.active);
 return <>
  <PageHeading title="Cada passo conta." description="Escolha a turma para consultar ou registrar notas e frequência."/>
  <div className="filter-bar record-class-picker">
   <label className="filter-field"><span>Turma</span><select aria-label="Turma" value="" disabled={!activeClasses.length} onChange={e=>setClassId(e.currentTarget.value)}><option value="" disabled>Selecione uma turma</option>{activeClasses.map(c=><option key={c.id} value={c.id}>{c.name} · {c.shift}</option>)}</select></label>
  </div>
  {!activeClasses.length&&<p className="list-search-empty">Nenhuma turma ativa disponível.</p>}
 </>;
}

function ClassRecords({classId,initialTab,onChooseAnother}:{classId:string;initialTab:"notas"|"frequencia";onChooseAnother:(tab:"notas"|"frequencia")=>void}) {
  const {revision,classes,activeTerm}=useDemo();
  const {search}=useLocation();
  const params=new URLSearchParams(search);
  const selected=classes.find(c=>c.id===classId)!;
  const [term,setTerm]=useState([1,2,3,4].includes(Number(params.get("bimestre")))?Number(params.get("bimestre")):activeTerm);
  const [tab,setTab]=useState(initialTab);
  const infant=isEarlyEducation(selected.grade_level);
  return (<>
    <PageHeading title={selected.name} description={`${selected.shift} · Notas e frequência`}/>
    <Link className="text-link back-link" to={`/portal/notas?aba=${tab}`} onClick={()=>onChooseAnother(tab)}><ArrowLeft size={16}/> Escolher outra turma</Link>
    <div className="filter-bar record-context">
      {tab==="notas"&&!infant&&<TermSelect value={term} onChange={setTerm}/>}
      <span className="filter-hint">{infant?"Educação Infantil":"Ensino Fundamental"}{!selected.active?" · Turma arquivada":""}</span>
    </div>
      <div className="record-tabs" role="tablist" aria-label="Tipo de registro">
        <button
          id="tab-notas"
          role="tab"
          aria-selected={tab === "notas"}
          aria-controls="record-panel"
          onClick={() => setTab("notas")}
        >
          <ChartNoAxesColumnIncreasing size={18} />
          Notas
        </button>
        <button
          id="tab-frequencia"
          role="tab"
          aria-selected={tab === "frequencia"}
          aria-controls="record-panel"
          onClick={() => setTab("frequencia")}
        >
          <ClipboardCheck size={18} />
          Frequência
        </button>
      </div>
      <section id="record-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === "notas" && infant ? <p className="white-panel management-panel">Educação Infantil: avaliação descritiva a definir, sem notas numéricas.</p> : tab === "notas" ? (
          <Grades
            key={`${revision}-${classId}-${term}`}
            classId={classId}
            term={term}
          />
        ) : (
          <Attendance key={`${revision}-${classId}`} classId={classId} />
        )}
      </section>
    </>
  );
}

function Grades({ classId, term }: { classId: string; term: number }) {
  const { grades, setGrades, setNotice,students,classes } = useDemo();
  const rows = students.filter((s) => s.classId === classId && s.active && classes.some(c=>c.id===classId&&c.active));
  const [draft, setDraft] = useState<Record<string, Scores>>(() =>
      Object.fromEntries(
        rows.map((s) => [s.id, { ...(grades[gradeKey(s.id, term)]??{activity:"",exam:""}) }]),
      ),
    ),
    [dirty, setDirty] = useState(false),
    [error, setError] = useState("");
  const [studentQuery,setStudentQuery]=useState("");
  const [gradeStatus,setGradeStatus]=useState("all");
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
  const visibleRows=rows.map((s,i)=>({s,i})).filter(({s,i})=>normalizeSearch(s.full_name).includes(normalizeSearch(studentQuery))&&(gradeStatus==="all"||(gradeStatus==="pending"?scores[i]===null:scores[i]!==null)));
  function save() {
    try {
      const next = { ...grades };
      rows.forEach((s) => {
        const g = draft[s.id];
        next[gradeKey(s.id, term)] = {
          activity: parseScore(g.activity)?.toString() ?? "",
          exam: parseScore(g.exam)?.toString() ?? "",
        };
      });
      setGrades(next);
      setDirty(false);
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
          <h2>Registros de aprendizagem</h2>
          <p>{term}º bimestre · notas de 0 a 10</p>
        </div>
        <span className="status-pill neutral">{rows.length} alunos</span>
      </div>
      <div className="record-search-tools"><ListSearch label="Pesquisar aluno nas notas" value={studentQuery} onChange={setStudentQuery}/><label className="filter-field"><span>Registro</span><select aria-label="Filtrar registro de notas" value={gradeStatus} onChange={e=>setGradeStatus(e.target.value)}><option value="all">Todos</option><option value="pending">Incompletos</option><option value="complete">Completos</option></select></label></div>
      {visibleRows.length===0&&<p className="list-search-empty">Nenhum aluno encontrado.</p>}
      <p className="table-swipe-hint">Deslize para ver avaliação, média e registro <span aria-hidden="true">→</span></p>
      <div className="table-scroll" role="region" aria-label="Tabela de notas com rolagem horizontal" tabIndex={0}>
        <table className="grades-table">
          <thead>
            <tr>
              <th scope="col">Aluno</th>
              <th scope="col">Atividade</th>
              <th scope="col">Avaliação</th>
              <th scope="col">Média</th>
              <th scope="col">Registro</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map(({s,i}) => (
              <tr key={s.id}>
                <td>
                  <div className="student-name">
                    <span className="call-number">{callNumber(i)}</span>
                    <Avatar student={s} />
                    <strong>{s.full_name}</strong>
                  </div>
                </td>
                {(["activity", "exam"] as const).map((field, fi) => (
                  <td key={field}>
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
                        setDirty(true);
                      }}
                    />
                  </td>
                ))}
                <td>
                  <strong className="grade-average">
                    {scores[i]?.toFixed(1).replace(".", ",") ?? "—"}
                  </strong>
                </td>
                <td>
                  <span
                    className={`status-pill ${scores[i] === null ? "neutral" : scores[i]! < 7 ? "attention" : ""}`}
                  >
                    {scores[i] === null
                      ? "Incompleto"
                      : scores[i]! < 7
                        ? "Acompanhar"
                        : "Registrado"}
                  </span>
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

function Attendance({ classId }: { classId: string }) {
  const { attendance, setAttendance, setNotice,students,classes,referenceDate } = useDemo();
  const {search}=useLocation();
  const requestedDate=new URLSearchParams(search).get("data");
  const [date, setDate] = useState(requestedDate&&/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)?requestedDate:referenceDate),
    [draft, setDraft] = useState<Record<string, AttendanceRecord["status"]>>(
      {},
    );
  const rows = students.filter((s) => s.classId === classId && s.active && classes.some(c=>c.id===classId&&c.active));
  const status = (id: string) =>
    draft[id] ?? attendance[attendanceKey(id, date)];
  const labels = {
    present: "Presente",
    absent: "Falta",
    justified: "Justificada",
  };
  const [studentQuery,setStudentQuery]=useState("");
  const [presenceFilter,setPresenceFilter]=useState("all");
  const visibleRows=rows.map((s,i)=>({s,i})).filter(({s})=>normalizeSearch(s.full_name).includes(normalizeSearch(studentQuery))&&(presenceFilter==="all"||(presenceFilter==="pending"?!status(s.id):status(s.id)===presenceFilter)));
  const count = rows.filter((s) => status(s.id) === "present").length;
  return (
    <div className="white-panel table-panel">
      <div className="panel-title">
        <div>
          <h2>Um olhar para quem está aqui.</h2>
          <p>
            {count} presentes · {rows.length - count} outros ou sem registro
          </p>
        </div>
        <label className="filter-field">
          <span>Data da chamada</span>
          <input
            type="date"
            min="2026-01-01"
            max={referenceDate}
            value={date}
            onChange={(e) => {
              if (e.target.value) {
                setDate(e.target.value);
                setDraft({});
              }
            }}
          />
        </label>
      </div>
      <div className="attendance-toolbar">
        <span>{rows.length} alunos · ação para toda a turma</span>
        <button
          className="text-link"
          onClick={() =>
            setDraft(Object.fromEntries(rows.map((s) => [s.id, "present"])))
          }
        >
          <CheckCheck size={16} />
          Todos presentes
        </button>
      </div>
      <div className="record-search-tools"><ListSearch label="Pesquisar aluno na frequência" value={studentQuery} onChange={setStudentQuery}/><label className="filter-field"><span>Situação</span><select aria-label="Filtrar frequência" value={presenceFilter} onChange={e=>setPresenceFilter(e.target.value)}><option value="all">Todos</option><option value="pending">Sem registro</option><option value="present">Presentes</option><option value="absent">Faltas</option><option value="justified">Justificadas</option></select></label></div>
      {visibleRows.length===0&&<p className="list-search-empty">Nenhum aluno encontrado.</p>}
      <div className="attendance-list">
        {visibleRows.map(({s,i}) => (
          <div className="attendance-row" key={s.id}>
            <div className="student-name">
              <span className="call-number">{callNumber(i)}</span>
              <Avatar student={s} />
              <strong>{s.full_name}</strong>
            </div>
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
                      onChange={() => setDraft({ ...draft, [s.id]: v })}
                    />
                    {labels[v]}
                  </label>
                ),
              )}
            </fieldset>
          </div>
        ))}
      </div>
      <div className="save-bar">
        <p>
          Chamada de {date.split("-").reverse().join("/")}
        </p>
        <button
          className="button"
          disabled={!Object.keys(draft).length}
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
            setDraft({});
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
