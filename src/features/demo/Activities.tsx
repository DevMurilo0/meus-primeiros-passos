import { useState } from "react";
import { useLocation } from "react-router-dom";
import { ArrowRight, BookOpen, Check, Plus, Search } from "lucide-react";
import { Modal } from "../../components/Modal";
import { demoId,useDemo } from "./context";
import { dateLabel, type DemoActivity } from "./data";
import { ClassSelect, PageHeading, TermSelect } from "./ui";

export default function Activities() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const { activities, setActivities, setNotice,classes,activeTerm,referenceDate } = useDemo();
  const [classId, setClassId] = useState("all"),
    [term, setTerm] = useState(activeTerm),
    [query,setQuery]=useState(""),
    [subject,setSubject]=useState("all"),
    [status, setStatus] = useState("all"),
    [newOpen, setNewOpen] = useState(params.get("nova") === "1"),
    [selected, setSelected] = useState<DemoActivity | null>(
      () => activities.find((a) => a.id === params.get("atividade")) ?? null,
    );
  const [editing,setEditing]=useState(false);
  const scoped=activities.filter(a=>(classId==="all"||a.classId===classId)&&a.term===term);
  const planned=scoped.filter(a=>a.status==="Planejada");
  const completed=scoped.filter(a=>a.status==="Concluída");
  const normalize=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const filtered = scoped.filter(
    (a) =>
      (status === "all" || a.status === status) &&
      (subject==="all"||a.subject===subject) && normalize(a.title+" "+a.description+" "+a.subject).includes(normalize(query)),
  ).sort((a,b)=>Number(a.status==="Concluída")-Number(b.status==="Concluída")||a.date.localeCompare(b.date));
  function toggle(a:DemoActivity){const next:DemoActivity={...a,status:a.status==="Planejada"?"Concluída":"Planejada"};setActivities(activities.map(x=>x.id===a.id?next:x));if(selected?.id===a.id)setSelected(next);setNotice(next.status==="Concluída"?"Atividade concluída.":"Atividade reaberta.");}
  return (
    <>
      <PageHeading
        title="Planejamento de aulas"
        description="Organize o que será ensinado e registre o que já foi realizado."
      >
        <button className="button" onClick={() => setNewOpen(true)}>
          <Plus size={17} />
          Nova atividade
        </button>
      </PageHeading>
      <div className="planning-summary" aria-label="Resumo do planejamento">
        {[{id:"all",label:"Total de atividades",count:scoped.length},{id:"Planejada",label:"A realizar",count:planned.length},{id:"Concluída",label:"Realizadas",count:completed.length}].map(s=><button key={s.id} type="button" aria-pressed={status===s.id} onClick={()=>setStatus(s.id)}><span>{s.label}</span><strong>{s.count}</strong></button>)}
      </div>
      <div className="filter-bar">
        <label className="search-field"><Search size={17} aria-hidden="true"/><input aria-label="Pesquisar atividades" placeholder="Pesquisar atividades" value={query} onChange={e=>setQuery(e.target.value)}/></label>
        <ClassSelect all value={classId} onChange={setClassId} />
        <TermSelect value={term} onChange={setTerm} />
        <label className="filter-field"><span>Componente</span><select value={subject} onChange={e=>setSubject(e.target.value)}><option value="all">Todos</option>{[...new Set(activities.map(a=>a.subject))].sort().map(s=><option key={s}>{s}</option>)}</select></label>
        <label className="filter-field">
          <span>Situação</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">Todas as atividades</option>
            <option>Planejada</option>
            <option>Concluída</option>
          </select>
        </label>
      </div>
      <div className="activity-list">
        {filtered.map((a) => (
          <article className="activity-card" key={a.id}>
            <span
              className={`activity-icon ${a.subject === "Ciências" ? "sage" : a.subject === "Matemática" ? "yellow" : "peach"}`}
            >
              <BookOpen size={24} />
            </span>
            <div>
              <div className="activity-meta">
                <span>{classes.find((c) => c.id === a.classId)?.name}</span>
                <span>{dateLabel(a.date)}</span>
              </div>
              <h2>
                <button onClick={() => setSelected(a)}>{a.title}</button>
              </h2>
              <p>{a.description}</p>
              <span className="subject-tag">{a.subject}</span>
            </div>
            <div className="activity-side">
              <span
                className={`status-pill ${a.status === "Planejada" ? "attention" : ""}`}
              >
                {a.status}
              </span>
              <button className="text-link" onClick={() => setSelected(a)}>
                Ver detalhes
              </button>
              {a.status==="Planejada"&&a.date<referenceDate&&<small className="planning-overdue">Data prevista passou</small>}
              <button className="secondary-button planning-toggle" aria-label={`${a.status==="Planejada"?"Concluir":"Reabrir"} ${a.title}`} onClick={()=>toggle(a)}>{a.status==="Planejada"?"Concluir":"Reabrir"}</button>
            </div>
          </article>
        ))}
        {!filtered.length && (
          <div className="white-panel empty-state">
            <BookOpen size={30} />
            <h2>Um espaço para novas ideias.</h2>
            <p>
              Nenhuma atividade com esses filtros. Experimente outro período ou
              crie uma atividade.
            </p>
            <button className="button" onClick={() => setNewOpen(true)}>
              Planejar uma atividade <Plus size={16} />
            </button>
          </div>
        )}
      </div>
      {newOpen && (
        <ActivityForm
          onClose={() => setNewOpen(false)}
          onCreated={(a) => {
            setActivities([...activities, a]);
            setNewOpen(false);
            setTerm(a.term);
            setClassId("all");
            setStatus("all");setQuery("");setSubject("all");
            setNotice("Atividade criada.");
          }}
        />
      )}
      {selected && editing && <ActivityForm initial={selected} onClose={()=>setEditing(false)} onCreated={a=>{setActivities(activities.map(x=>x.id===a.id?a:x));setSelected(a);setEditing(false);setTerm(a.term);setClassId("all");setStatus("all");setQuery("");setSubject("all");setNotice("Atividade atualizada.");}}/>}
      {selected && !editing && (
        <Modal title="Detalhes da atividade" onClose={() => setSelected(null)}>
          <span className="subject-tag">{selected.subject}</span>
          <h3 className="activity-modal-title">{selected.title}</h3>
          <p>{selected.description}</p>
          <dl className="activity-details">
            <dt>Turma</dt>
            <dd>{classes.find((c) => c.id === selected.classId)?.name}</dd>
            <dt>Data</dt>
            <dd>{selected.date.split("-").reverse().join("/")}</dd>
            <dt>Período</dt>
            <dd>{selected.term}º bimestre</dd>
            <dt>Situação</dt>
            <dd>{selected.status}</dd>
          </dl>
          <div className="modal-actions">
            <button className="secondary-button" onClick={()=>setEditing(true)}>Editar atividade</button>
            <button className="secondary-button" onClick={()=>{if(window.confirm("Excluir esta atividade?")){setActivities(activities.filter(a=>a.id!==selected.id));setSelected(null);setNotice("Atividade excluída nesta sessão.");}}}>Excluir atividade</button>
            <button
              className="button"
              onClick={() => {
                const next = {
                  ...selected,
                  status:
                    selected.status === "Planejada" ? "Concluída" : "Planejada",
                } as DemoActivity;
                setActivities(
                  activities.map((a) => (a.id === next.id ? next : a)),
                );
                setSelected(next);
                setNotice("Situação atualizada nesta sessão.");
              }}
            >
              {selected.status === "Planejada"
                ? "Marcar como concluída"
                : "Voltar para planejada"}
              <Check size={17} />
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

function ActivityForm({
  onClose,
  onCreated,initial,
}: {
  initial?:DemoActivity;
  onClose: () => void;
  onCreated: (a: DemoActivity) => void;
}) {
  const {classes,activeTerm,referenceDate}=useDemo();
  const [classId, setClassId] = useState(initial?.classId??classes.find(c=>c.active)?.id??""),
    [term, setTerm] = useState(initial?.term??activeTerm);
  return (
    <Modal title={initial?"Editar atividade":"Uma nova descoberta"} onClose={onClose}>
      <form
        className="activity-form"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          if(!classes.some(c=>c.id===classId&&c.active))return;
          onCreated({
            id: initial?.id??demoId(),
            title: String(form.get("title")).trim(),
            description: String(form.get("description")).trim(),
            subject: String(form.get("subject")),
            date: String(form.get("date")),
            classId,
            term,
            status: initial?.status??"Planejada",
          });
        }}
      >
        <label>
          Título da atividade
          <input
            name="title"
            defaultValue={initial?.title}
            required
            maxLength={100}
            pattern=".*\S.*"
            placeholder="O que vamos descobrir?"
          />
        </label>
        <div className="form-columns">
          <ClassSelect value={classId} onChange={setClassId} />
          <TermSelect value={term} onChange={setTerm} />
        </div>
        <div className="form-columns">
          <label>
            Componente
            <select name="subject" defaultValue={initial?.subject}>
              <option>Língua Portuguesa</option>
              <option>Matemática</option>
              <option>Ciências</option>
              <option>História</option>
              <option>Geografia</option>
              <option>Arte</option>
            </select>
          </label>
          <label>
            Data
            <input
              name="date"
              type="date"
              required
              min="2026-01-01"
              max="2026-12-31"
              defaultValue={initial?.date??referenceDate}
            />
          </label>
        </div>
        <label>
          Descrição
          <textarea
            name="description"
            defaultValue={initial?.description}
            required
            maxLength={600}
            rows={4}
            placeholder="Objetivo da aula, materiais e o que será trabalhado."
          />
        </label>

        <div className="modal-actions">
          <button className="secondary-button" type="button" onClick={onClose}>
            Cancelar
          </button>
          <button className="button" type="submit" disabled={!classes.some(c=>c.id===classId&&c.active)}>
            {initial?"Salvar atividade":"Criar atividade"} <ArrowRight size={17} />
          </button>
        </div>
      </form>
    </Modal>
  );
}
