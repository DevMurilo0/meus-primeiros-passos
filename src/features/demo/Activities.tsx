import { useState } from "react";
import { useLocation } from "react-router-dom";
import { ArrowRight, BookOpen, Check, Plus, Search, Copy, Clock } from "lucide-react";
import { Modal } from "../../components/Modal";
import { demoId,useDemo } from "./context";
import { dateLabel, type DemoActivity, type ActivityKind } from "./data";
import { readTerm,termNames } from "./ClassTermPicker";
import { ClassSelect, PageHeading, TermSelect } from "./ui";

const kinds:ActivityKind[]=["Aula","Atividade prática","Revisão","Avaliação","Projeto","Tarefa de casa","Outro"];
const planFields=[
 {key:"objectives",label:"Objetivos de aprendizagem",placeholder:"O que os alunos deverão aprender ou desenvolver?"},
 {key:"materials",label:"Materiais e recursos",placeholder:"Livros, páginas, materiais, recursos digitais..."},
 {key:"procedure",label:"Etapas da aula",placeholder:"Acolhida, explicação, prática e fechamento. Descreva a sequência."},
 {key:"assessment",label:"Acompanhamento e avaliação",placeholder:"Como verificar a aprendizagem?"},
 {key:"homework",label:"Tarefa de casa / continuidade",placeholder:"Atividade complementar ou próximo passo."},
 {key:"notes",label:"Observações e adaptações",placeholder:"Preparação, necessidades da turma e ajustes previstos."},
 {key:"outcome",label:"Registro após a aula",placeholder:"O que funcionou, dificuldades e o que retomar."},
] as const;

export default function Activities() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const { activities, setActivities, setNotice,classes,activeTerm,referenceDate } = useDemo();
  const scopedClass=params.get("origem")==="turma"?classes.find(c=>c.id===params.get("turma")):undefined;
  const scopedTerm=scopedClass?readTerm(params):undefined;
  const [classId, setClassId] = useState(scopedClass?.id??"all"),
    [term, setTerm] = useState(scopedTerm??activeTerm),
    [query,setQuery]=useState(""),
    [subject,setSubject]=useState("all"),
    [status, setStatus] = useState("all"),
    [newOpen, setNewOpen] = useState(params.get("nova") === "1"),
    [selected, setSelected] = useState<DemoActivity | null>(
      () => activities.find((a) => a.id === params.get("atividade")) ?? null,
    );
  const [editing,setEditing]=useState(false);
  const [copyOf,setCopyOf]=useState<DemoActivity|undefined>();
  const [kind,setKind]=useState("all");
  const clearFilters=()=>{setQuery("");setSubject("all");setKind("all");setStatus("all");setClassId(scopedClass?.id??"all");setTerm(scopedTerm??activeTerm);};
  const scoped=activities.filter(a=>(classId==="all"||a.classId===classId)&&a.term===term);
  const planned=scoped.filter(a=>a.status==="Planejada");
  const completed=scoped.filter(a=>a.status==="Concluída");
  const normalize=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const filtered = scoped.filter(
    (a) =>
      (status === "all" || a.status === status) &&
      (subject==="all"||a.subject===subject) && (kind==="all"||(a.kind??"Aula")===kind) && normalize([a.title,a.description,a.subject,a.kind,...planFields.map(field=>a[field.key])].filter(Boolean).join(" ")).includes(normalize(query)),
  ).sort((a,b)=>Number(a.status==="Concluída")-Number(b.status==="Concluída")||a.date.localeCompare(b.date));
  function toggle(a:DemoActivity){const next:DemoActivity={...a,status:a.status==="Planejada"?"Concluída":"Planejada"};setActivities(activities.map(x=>x.id===a.id?next:x));if(selected?.id===a.id)setSelected(next);setNotice(next.status==="Concluída"?"Atividade concluída.":"Atividade reaberta.");}
  return (
    <>
      <PageHeading
        title="Planejamento de aulas"
        description={scopedClass&&scopedTerm?`${scopedClass.name} · ${termNames[scopedTerm-1]}`:"Organize o que será ensinado e registre o que já foi realizado."}
      >
        <button className="button" onClick={() => {setCopyOf(undefined);setNewOpen(true);}}>
          <Plus size={17} />
          Nova atividade
        </button>
      </PageHeading>
      <div className="planning-summary" aria-label="Resumo do planejamento">
        {[{id:"all",label:"Total de atividades",count:scoped.length},{id:"Planejada",label:"A realizar",count:planned.length},{id:"Concluída",label:"Realizadas",count:completed.length}].map(s=><button key={s.id} type="button" aria-pressed={status===s.id} onClick={()=>setStatus(s.id)}><span>{s.label}</span><strong>{s.count}</strong></button>)}
      </div>
      <div className="filter-bar lesson-filters">
        <label className="search-field"><Search size={17} aria-hidden="true"/><input aria-label="Pesquisar atividades" placeholder="Pesquisar atividades" value={query} onChange={e=>setQuery(e.target.value)}/></label>
        {!scopedClass&&<ClassSelect all value={classId} onChange={setClassId} />}
        {!scopedTerm&&<TermSelect value={term} onChange={setTerm} />}
        <label className="filter-field"><span>Componente</span><select value={subject} onChange={e=>setSubject(e.target.value)}><option value="all">Todos</option>{[...new Set(activities.map(a=>a.subject))].sort().map(s=><option key={s}>{s}</option>)}</select></label>
        <label className="filter-field"><span>Tipo</span><select aria-label="Tipo de atividade" value={kind} onChange={e=>setKind(e.target.value)}><option value="all">Todos</option>{kinds.map(k=><option key={k}>{k}</option>)}</select></label>
        <label className="filter-field">
          <span>Situação</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">Todas as atividades</option>
            <option>Planejada</option>
            <option>Concluída</option>
          </select>
        </label>
        {(query||(!scopedClass&&classId!=="all")||(!scopedTerm&&term!==activeTerm)||subject!=="all"||kind!=="all"||status!=="all")&&<button className="secondary-button" onClick={clearFilters}>Limpar filtros</button>}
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
              <p className="lesson-card-description">{a.description}</p>
              <div className="lesson-tags"><span className="subject-tag">{a.subject}</span><span className="lesson-type">{a.kind??"Aula"}</span>{a.duration&&<span className="lesson-type"><Clock size={13} aria-hidden="true"/> {a.duration} min</span>}</div>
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
          initial={copyOf} copying={!!copyOf} fixedClass={scopedClass?.id} fixedTerm={scopedTerm}
          onClose={() => {setNewOpen(false);setCopyOf(undefined);}}
          onCreated={(a) => {
            setActivities([...activities, a]);
            setNewOpen(false);setCopyOf(undefined);
            setTerm(a.term);
            setClassId(scopedClass?.id??"all");
            setStatus("all");setQuery("");setSubject("all");setKind("all");
            setNotice("Atividade criada.");
          }}
        />
      )}
      {selected && editing && <ActivityForm initial={selected} fixedClass={scopedClass?.id} fixedTerm={scopedTerm} onClose={()=>setEditing(false)} onCreated={a=>{setActivities(activities.map(x=>x.id===a.id?a:x));setSelected(a);setEditing(false);setTerm(a.term);setClassId(scopedClass?.id??"all");setStatus("all");setQuery("");setSubject("all");setKind("all");setNotice("Atividade atualizada.");}}/>}
      {selected && !editing && (
        <Modal title="Detalhes da atividade" onClose={() => setSelected(null)}>
          <span className="subject-tag">{selected.subject}</span>
          <h3 className="activity-modal-title">{selected.title}</h3>
          <p className="lesson-description">{selected.description}</p>
          <dl className="activity-details">
            <dt>Turma</dt>
            <dd>{classes.find((c) => c.id === selected.classId)?.name}</dd>
            <dt>Data</dt>
            <dd>{selected.date.split("-").reverse().join("/")}</dd>
            <dt>Período</dt>
            <dd>{selected.term}º bimestre</dd>
            <dt>Situação</dt>
            <dd>{selected.status}</dd>
            <dt>Tipo</dt><dd>{selected.kind??"Aula"}</dd>
            <dt>Duração</dt><dd>{selected.duration?`${selected.duration} min`:"Não informada"}</dd>
          </dl>
          <section className="lesson-detail-sections" aria-label="Plano de aula detalhado">{planFields.map(field=><div key={field.key}><h4>{field.label}</h4><p>{selected[field.key]||"Não informado"}</p></div>)}</section>
          <div className="modal-actions lesson-actions">
            <button className="secondary-button" onClick={()=>{setCopyOf(selected);setSelected(null);setNewOpen(true);}}><Copy size={16}/> Duplicar atividade</button>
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
  onCreated,initial,copying=false,fixedClass,fixedTerm,
}: {
  initial?:DemoActivity;
  fixedClass?:string;
  fixedTerm?:number;
  copying?:boolean;
  onClose: () => void;
  onCreated: (a: DemoActivity) => void;
}) {
  const {classes,activeTerm,referenceDate}=useDemo();
  const [classId, setClassId] = useState(fixedClass??initial?.classId??classes.find(c=>c.active)?.id??""),
    [term, setTerm] = useState(fixedTerm??initial?.term??activeTerm);
  return (
    <Modal title={copying?"Duplicar atividade":initial?"Editar atividade":"Planejar atividade"} onClose={onClose}>
      <form
        className="activity-form lesson-plan-form"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          if(!classes.some(c=>c.id===classId&&c.active))return;
          onCreated({
            id: copying?demoId():initial?.id??demoId(),
            title: String(form.get("title")).trim(),
            description: String(form.get("description")).trim(),
            subject: String(form.get("subject")),
            date: String(form.get("date")),
            classId,
            term,
            kind:String(form.get("kind")) as ActivityKind,
            duration: Number(form.get("duration"))||undefined,
            ...Object.fromEntries(planFields.map(field=>[field.key,copying&&field.key==="outcome"?"":String(form.get(field.key)??"").trim()])),
            status: copying?"Planejada":initial?.status??"Planejada",
          });
        }}
      >
        <label>
          Título da atividade
          <input
            name="title"
            defaultValue={copying?`${initial?.title??""} (cópia)`.slice(0,100):initial?.title}
            required
            maxLength={100}
            pattern=".*\S.*"
            placeholder="O que vamos descobrir?"
          />
        </label>
        <div className="form-columns">
          {fixedClass?<span>{classes.find(c=>c.id===fixedClass)?.name}</span>:<ClassSelect value={classId} onChange={setClassId} />}
          {fixedTerm?<span>{termNames[fixedTerm-1]}</span>:<TermSelect value={term} onChange={setTerm} />}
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
              <option>Educação Física</option><option>Inglês</option><option>Interdisciplinar</option><option>O eu, o outro e o nós</option><option>Corpo, gestos e movimentos</option><option>Traços, sons, cores e formas</option><option>Escuta, fala, pensamento e imaginação</option><option>Espaços, tempos, quantidades, relações e transformações</option><option>Outro</option>
            </select>
          </label>
          <label>
            Data
            <input
              name="date"
              type="date"
              required
              min={`${classes.find(c=>c.id===classId)?.school_year??2026}-01-01`}
              max={`${classes.find(c=>c.id===classId)?.school_year??2026}-12-31`}
              defaultValue={initial?.date??referenceDate}
            />
          </label>
        </div>
        <div className="form-columns"><label>Tipo de atividade<select name="kind" aria-label="Tipo de atividade" defaultValue={initial?.kind??"Aula"}>{kinds.map(k=><option key={k}>{k}</option>)}</select></label><label>Duração (minutos)<input name="duration" type="number" min="1" max="600" defaultValue={initial?.duration} placeholder="Ex.: 50"/></label></div>
        <label>
          Descrição
          <textarea
            name="description"
            defaultValue={initial?.description}
            required
            maxLength={1500}
            rows={4}
            placeholder="Resumo do conteúdo que será trabalhado."
          />
        </label>

        <section className="lesson-form-sections"><h3>Detalhes do planejamento</h3><p className="form-help">Campos opcionais para preparar a aula e registrar o resultado depois.</p>{planFields.map(field=><label key={field.key}>{field.label}<textarea name={field.key} defaultValue={copying&&field.key==="outcome"?"":initial?.[field.key]} rows={field.key==="procedure"?5:3} maxLength={3000} placeholder={field.placeholder}/></label>)}</section>
        <div className="modal-actions">
          <button className="secondary-button" type="button" onClick={onClose}>
            Cancelar
          </button>
          <button className="button" type="submit" disabled={!classes.some(c=>c.id===classId&&c.active)}>
            {initial&&!copying?"Salvar atividade":"Criar atividade"} <ArrowRight size={17} />
          </button>
        </div>
      </form>
    </Modal>
  );
}
