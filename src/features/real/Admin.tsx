import SchoolRules from "./SchoolRules";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Plus, RefreshCw, Pencil, Check, X } from "lucide-react";
import type { AcademicRepository, SaveCommand, EndCommand, Snapshot, SaveKind } from "../academic/repository";

type Value = string | number | boolean | null | string[];
type Values = Record<string, Value>;
type Item = Record<string, Value>;
type Option = { value:string; label:string };
type Field = { key:string; label:string; type?:"date"|"number"|"checkbox"|"email"|"multi"; optional?:boolean; options?:Option[]; source?:keyof Snapshot; default?:Value; immutable?:boolean };
const option = (value:string,label:string):Option=>({value,label});
const ref = (key:string,label:string,source:keyof Snapshot,immutable=false):Field=>({key,label,source,immutable});
const text = (key:string,label:string,optional=false):Field=>({key,label,optional});
const date = (key:string,label:string):Field=>({key,label,type:"date"});
const number = (key:string,label:string,optional=false):Field=>({key,label,type:"number",optional});
const check = (key:string,label:string,initial=false):Field=>({key,label,type:"checkbox",default:initial});
const statusOptions=[option("draft","Rascunho"),option("open","Aberto")];
const sections: {key:SaveKind;label:string;fields:Field[];createOnly?:boolean;end?:boolean}[]=[
  {key:"academic_years",label:"Anos letivos",fields:[{...number("year","Ano"),immutable:true},date("starts_on","Início"),date("ends_on","Último dia"),{key:"status",label:"Situação",options:statusOptions,default:"draft"}]},
  {key:"terms",label:"Bimestres",fields:[ref("academic_year_id","Ano letivo","academic_years",true),{key:"number",label:"Bimestre",options:[1,2,3,4].map(n=>option(String(n),n+"º bimestre")),immutable:true},date("starts_on","Início"),date("ends_on","Último dia"),{key:"status",label:"Situação",options:statusOptions,default:"draft"}]},
  {key:"grade_levels",label:"Séries e etapas",fields:[text("code","Código"),text("label","Nome da série"),{key:"education_stage",label:"Etapa",options:[option("early_childhood","Educação infantil"),option("elementary","Ensino fundamental")]},{key:"evaluation_mode",label:"Avaliação",options:[option("descriptive","Descritiva"),option("numeric","Numérica")]},number("sort_order","Ordem")]},
  {key:"shifts",label:"Turnos",fields:[text("code","Código"),text("label","Nome do turno"),check("active","Ativo",true)]},
  {key:"subjects",label:"Disciplinas",fields:[text("code","Código"),text("label","Nome da disciplina"),check("active","Ativa",true)]},
  {key:"classes",label:"Turmas",fields:[ref("academic_year_id","Ano letivo","academic_years",true),ref("grade_level_id","Série","grade_levels"),ref("shift_id","Turno","shifts"),text("name","Nome da turma")]},
  {key:"class_subjects",label:"Disciplinas por turma",fields:[ref("class_id","Turma","classes"),ref("subject_id","Disciplina","subjects")],createOnly:true},
  {key:"teachers",label:"Professores",fields:[text("full_name","Nome completo")]},
  {key:"students",label:"Alunos",fields:[text("full_name","Nome completo"),text("registration_number","Número de matrícula",true),date("birth_date","Data de nascimento")]},
  {key:"guardians",label:"Responsáveis",fields:[text("full_name","Nome completo"),{key:"contact_email",label:"E-mail (opcional)",type:"email",optional:true},text("contact_phone","Telefone (opcional)",true)]},
  {key:"enrollments",label:"Matrículas",fields:[ref("student_id","Aluno","students"),ref("class_id","Turma","classes"),date("starts_on","Primeiro dia"),date("ends_on","Primeiro dia fora da matrícula"),number("call_number","Número na chamada (opcional)",true)],createOnly:true,end:true},
  {key:"teacher_assignments",label:"Professores por turma",fields:[ref("teacher_id","Professor","teachers"),ref("class_id","Turma","classes"),date("starts_on","Primeiro dia"),date("ends_on","Primeiro dia fora do vínculo"),check("all_subjects","Todas as disciplinas da turma"),{key:"subject_ids",label:"Disciplinas autorizadas",source:"class_subjects",type:"multi",optional:true,default:[]},check("can_manage_students","Permitir gestão de alunos"),check("can_record_attendance","Permitir registro de frequência"),check("can_edit_notes","Permitir edição de observações")],createOnly:true,end:true},
  {key:"guardian_links",label:"Responsáveis por aluno",fields:[ref("guardian_id","Responsável","guardians"),ref("student_id","Aluno","students"),text("relationship","Parentesco ou vínculo"),date("effective_from","Início do vínculo")],createOnly:true,end:true},
];
function items(data:Snapshot,key:keyof Snapshot):Item[]{return data[key] as unknown as Item[];}
function label(row:Item){return String(row.full_name??row.name??row.label??row.year??row.id??"Registro");}
function lookup(data:Snapshot,key:keyof Snapshot,id:Value|undefined){return label(items(data,key).find(r=>r.id===id)??{name:"Registro vinculado"});}
function rowLabel(data:Snapshot,kind:SaveKind,row:Item){
  if(kind==="terms") return lookup(data,"academic_years",row.academic_year_id)+" · "+row.number+"º bimestre";
  if(kind==="class_subjects") return lookup(data,"classes",row.class_id)+" · "+lookup(data,"subjects",row.subject_id);
  if(kind==="enrollments") return lookup(data,"students",row.student_id)+" · "+lookup(data,"classes",row.class_id);
  if(kind==="teacher_assignments") return lookup(data,"teachers",row.teacher_id)+" · "+lookup(data,"classes",row.class_id);
  if(kind==="guardian_links") return lookup(data,"guardians",row.guardian_id)+" · "+lookup(data,"students",row.student_id);
  return label(row);
}
function options(data:Snapshot,field:Field,values:Values):Option[]{
  if(field.options)return field.options;
  if(!field.source)return [];
  return items(data,field.source).filter(r=>field.source!=="class_subjects"||r.class_id===values.class_id)
    .map(r=>option(String(r.id),field.source==="class_subjects"?lookup(data,"subjects",r.subject_id):label(r)));
}
function empty(section:typeof sections[number]):Values{return Object.fromEntries(section.fields.map(f=>[f.key,f.default??(f.type==="checkbox"?false:f.type==="multi"?[]:"")]));}
function validStatus(row:Item){return row.status==="closed"||row.status==="ended"||row.status==="transferred"||row.status==="archived"||row.active===false||row.access_status==="revoked";}
function statusLabel(value:Value|undefined){return ({draft:"Rascunho",open:"Aberto",closed:"Fechado",active:"Ativo",inactive:"Inativo",ended:"Encerrado",archived:"Arquivado",transferred:"Transferido",pending:"Aguardando verificação",verified:"Verificado",revoked:"Revogado"} as Record<string,string>)[String(value)]??"";}
function FieldInput({field,data,values,onChange,editing,busy}:{field:Field;data:Snapshot;values:Values;onChange:(key:string,value:Value)=>void;editing:boolean;busy:boolean}){
  const value=values[field.key];
  const opts=options(data,field,values);
  if(field.type==="checkbox")return <label className="manage-check"><input type="checkbox" disabled={busy} checked={Boolean(value)} onChange={e=>onChange(field.key,e.target.checked)}/>{field.label}</label>;
  if(field.type==="multi")return <fieldset className="real-checklist"><legend>{field.label}</legend>{values.all_subjects?<p>Todas as disciplinas selecionadas.</p>:opts.length?opts.map(o=><label className="manage-check" key={o.value}><input type="checkbox" disabled={busy} checked={Array.isArray(value)&&value.includes(o.value)} onChange={e=>onChange(field.key,e.target.checked?[...(Array.isArray(value)?value:[]),o.value]:(Array.isArray(value)?value:[]).filter(v=>v!==o.value))}/>{o.label}</label>):<p>Selecione a turma e cadastre suas disciplinas primeiro.</p>}</fieldset>;
  return <label className="real-field">{field.label}{field.options||field.source?<select required={!field.optional} disabled={busy||(editing&&field.immutable)} value={String(value??"")} onChange={e=>onChange(field.key,field.key==="number"?Number(e.target.value):e.target.value)}>
    <option value="">Selecione</option>{opts.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
  </select>:<input type={field.type??"text"} required={!field.optional} disabled={busy||(editing&&field.immutable)} value={String(value??"")} onChange={e=>onChange(field.key,field.type==="number"?(e.target.value===""?"":Number(e.target.value)):e.target.value)}/>}</label>;
}
function errorMessage(error:unknown){return error instanceof Error?error.message:"Não foi possível concluir a operação.";}

export default function Admin({repo}:{repo:AcademicRepository}){
  const [data,setData]=useState<Snapshot|null>(null),[loadError,setLoadError]=useState(""),[tab,setTab]=useState<SaveKind|"accounts"|"rules">("academic_years");
  const [editing,setEditing]=useState<Item|null>(null),[values,setValues]=useState<Values>(empty(sections[0])),[formOpen,setFormOpen]=useState(false),[ending,setEnding]=useState<Item|null>(null),[endDate,setEndDate]=useState("");
  const [busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState("");
  const active=useRef(true),loadNumber=useRef(0),operation=useRef(false),attempt=useRef<{target:string;request:string}|null>(null);
  const section=sections.find(s=>s.key===tab)??sections[0];
  async function refresh(){
    const n=++loadNumber.current;setLoadError("");
    try{const next=await repo.loadAdministration();if(active.current&&n===loadNumber.current)setData(next);}
    catch(ex){if(active.current&&n===loadNumber.current){setData(null);setLoadError(errorMessage(ex));}}
  }
  useEffect(()=>{active.current=true;void refresh();const invalidate=()=>{loadNumber.current++;};return()=>{active.current=false;invalidate();}; // repo comes from current authenticated session
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[repo]);
  function choose(key:SaveKind|"accounts"|"rules"){setTab(key);setFormOpen(false);setEditing(null);setEnding(null);setError("");setNotice("");attempt.current=null;setValues(empty(sections.find(s=>s.key===key)??sections[0]));}
  function start(row?:Item){setEditing(row??null);setValues(row?Object.fromEntries(section.fields.map(f=>[f.key,row[f.key]??f.default??""])):empty(section));setEnding(null);setError("");setNotice("");attempt.current=null;setFormOpen(true);}
  function change(key:string,value:Value){setValues(v=>({...v,[key]:value,...(key==="class_id"||key==="all_subjects"?{subject_ids:[]}:{}),...(tab==="grade_levels"&&key==="education_stage"?{evaluation_mode:value==="early_childhood"?"descriptive":"numeric"}:{})}));attempt.current=null;setError("");}
  async function mutate(fn:()=>Promise<unknown>,success:string){
    if(operation.current)return;operation.current=true;setBusy(true);setError("");setNotice("");
    try{await fn();if(!active.current)return;setFormOpen(false);setEditing(null);setEnding(null);attempt.current=null;setNotice(success);await refresh();}
    catch(ex){if(active.current)setError(errorMessage(ex));}
    finally{operation.current=false;if(active.current)setBusy(false);}
  }
  function submit(event:FormEvent){event.preventDefault();
    const payload=Object.fromEntries(section.fields.map(f=>[f.key,(f.optional&&values[f.key]==="")?null:values[f.key]]));
    if(section.key==="guardian_links")delete payload.guardian_id;
    const op=attempt.current??{target:section.key==="guardian_links"?String(values.guardian_id):String(editing?.id??crypto.randomUUID()),request:crypto.randomUUID()};attempt.current=op;
    void mutate(()=>repo.save({kind:section.key,target:op.target,expected:editing?String(editing.updated_at):null,payload,request:op.request} as SaveCommand),"Cadastro salvo.");
  }
  function finish(event:FormEvent){event.preventDefault();if(!ending||!section.end)return;
    const kind=section.key as keyof import("../academic/repository").EndFields;
    const payload=kind==="guardian_links"?{student_id:String(ending.student_id)}:{ends_on:endDate};
    const op=attempt.current??{target:String(ending.id??ending.guardian_id),request:crypto.randomUUID()};attempt.current=op;
    void mutate(()=>repo.end({kind,target:op.target,expected:String(ending.updated_at),payload,request:op.request} as EndCommand),"Vínculo encerrado. O histórico foi mantido.");
  }
  if(!data)return <section className="white-panel management-panel" aria-live="polite">{loadError?<><p role="alert">{loadError}</p><button className="secondary-button" onClick={()=>void refresh()}>Tentar novamente</button></>:<p>Carregando cadastros…</p>}</section>;
  const rows=tab==="accounts"||tab==="rules"?[]:items(data,section.key);
  return <>
    <div className="page-heading"><div><h1>Administração</h1><p>Cadastros e vínculos escolares.</p></div><button className="secondary-button" disabled={busy} onClick={()=>void refresh()}><RefreshCw size={17}/> Atualizar</button></div>
    <nav className="real-admin-tabs" aria-label="Cadastros">{sections.map(s=><button disabled={busy} key={s.key} className="secondary-button" aria-pressed={tab===s.key} onClick={()=>choose(s.key)}>{s.label}</button>)}<button disabled={busy} className="secondary-button" aria-pressed={tab==="accounts"} onClick={()=>choose("accounts")}>Vincular conta</button><button disabled={busy} className="secondary-button" aria-pressed={tab==="rules"} onClick={()=>choose("rules")}>Regras e fechamento</button></nav>
    {notice&&<p className="real-notice" role="status"><Check size={17}/>{notice}</p>}
    {error&&<p className="login-error" role="alert">{error}</p>}
    {tab==="rules"?<SchoolRules repo={repo} years={data.academic_years}/>:tab==="accounts"?<AccountLink data={data} repo={repo} onSaved={()=>void refresh()}/>:<section className="white-panel management-panel">
      <div className="real-section-heading"><h2>{section.label}</h2>{!formOpen&&<button className="button" disabled={busy} onClick={()=>start()}><Plus size={18}/> Novo cadastro</button>}</div>
      {formOpen&&<form className="real-form" onSubmit={submit}><h3>{editing?"Editar cadastro":"Novo cadastro"}</h3><div className="real-form-grid">{section.fields.map(f=><FieldInput key={f.key} field={f} data={data} values={values} onChange={change} editing={Boolean(editing)} busy={busy}/>)}</div>
        {section.key==="guardian_links"&&<p className="form-help">O vínculo será cadastrado como pendente. A conta só recebe acesso após confirmação da direção.</p>}
        {section.key==="teacher_assignments"&&<p className="form-help">As permissões são individuais. Para mudar disciplinas de um vínculo vigente, encerre-o antes de criar outro.</p>}
        <div className="manage-inline"><button className="button" disabled={busy} type="submit">{busy?"Salvando…":"Salvar"}</button><button type="button" className="secondary-button" disabled={busy} onClick={()=>{setFormOpen(false);attempt.current=null;}}><X size={17}/> Cancelar</button></div>
      </form>}
      {ending&&<form className="real-form" onSubmit={finish}><h3>Encerrar: {rowLabel(data,section.key,ending)}</h3><p>Os registros anteriores serão preservados. O acesso do vínculo é retirado.</p>{section.key!=="guardian_links"&&<label className="real-field">Primeiro dia fora do vínculo<input required disabled={busy} type="date" value={endDate} onChange={e=>{setEndDate(e.target.value);attempt.current=null;}}/></label>}<div className="manage-inline"><button className="button" disabled={busy} type="submit">Confirmar encerramento</button><button type="button" className="secondary-button" disabled={busy} onClick={()=>{setEnding(null);attempt.current=null;}}>Cancelar</button></div></form>}
      {!rows.length?<p>Nenhum cadastro encontrado.</p>:rows.map(r=><div className="manage-row" key={String(r.id??r.guardian_id)+String(r.student_id??"")}><div><strong>{rowLabel(data,section.key,r)}</strong><p>{statusLabel(r.status??r.access_status??(r.active===true?"active":r.active===false?"inactive":""))}{r.starts_on&&r.ends_on?" · "+r.starts_on+" até "+r.ends_on+" (fim excluído nos vínculos)":""}</p></div>{!section.createOnly&&r.status!=="closed"&&<button className="secondary-button" disabled={busy} onClick={()=>start(r)}><Pencil size={15}/> Editar</button>}{section.end&&!validStatus(r)&&<button className="secondary-button" disabled={busy} onClick={()=>{setEnding(r);setFormOpen(false);setEndDate("");setNotice("");setError("");attempt.current=null;}}>Encerrar</button>}</div>)}
    </section>}
  </>;
}
function AccountLink({data,repo,onSaved}:{data:Snapshot;repo:AcademicRepository;onSaved:()=>void}){
  const [wanted,setWanted]=useState<"teacher"|"guardian"|"student">("teacher"),[target,setTarget]=useState(""),[person,setPerson]=useState(""),[pupil,setPupil]=useState(""),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[msg,setMsg]=useState(""),[failed,setFailed]=useState(false);
  const source=wanted==="teacher"?"teachers":wanted==="guardian"?"guardians":"students";
  const people=items(data,source);
  const pupils=data.guardian_links.filter(g=>g.guardian_id===person&&g.access_status!=="revoked");
  async function submit(event:FormEvent){event.preventDefault();if(!confirmed||busy)return;setBusy(true);setMsg("");setFailed(false);
    try{await repo.linkAccount({target,wanted,person,pupil:wanted==="teacher"?null:wanted==="student"?person:pupil,name:label(people.find(p=>p.id===person)??{})});setMsg("Conta vinculada.");setTarget("");setPerson("");setPupil("");setConfirmed(false);onSaved();}
    catch(e){setFailed(true);setMsg(errorMessage(e));}finally{setBusy(false);}
  }
  return <section className="white-panel management-panel"><h2>Vincular conta Auth existente</h2><p>A criação da conta e a entrega de credenciais são feitas pelo operador autorizado. Este formulário não cria senhas nem contas de direção.</p><form className="real-form" onSubmit={submit}><div className="real-form-grid">
  <label className="real-field">Tipo de conta<select disabled={busy} value={wanted} onChange={e=>{setWanted(e.target.value as typeof wanted);setPerson("");setPupil("");setConfirmed(false);}}><option value="teacher">Professor</option><option value="guardian">Responsável</option><option value="student">Aluno</option></select></label>
  <label className="real-field">Cadastro<select disabled={busy} required value={person} onChange={e=>{setPerson(e.target.value);setPupil("");setConfirmed(false);}}><option value="">Selecione</option>{people.map(p=><option key={String(p.id)} value={String(p.id)}>{label(p)}</option>)}</select></label>
  {wanted==="guardian"&&<label className="real-field">Aluno do vínculo<select disabled={busy} required value={pupil} onChange={e=>{setPupil(e.target.value);setConfirmed(false);}}><option value="">Selecione</option>{pupils.map(g=><option key={g.student_id} value={g.student_id}>{lookup(data,"students",g.student_id)}</option>)}</select></label>}
  <label className="real-field">ID da conta Auth (UUID)<input disabled={busy} required pattern="[0-9a-fA-F-]{36}" value={target} onChange={e=>{setTarget(e.target.value);setConfirmed(false);}} autoComplete="off"/></label>
  </div><label className="manage-check"><input disabled={busy} required type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Confirmo que a identidade e o vínculo foram verificados pela direção.</label>
  <button className="button" type="submit" disabled={busy||!confirmed}>{busy?"Vinculando…":"Confirmar vínculo"}</button>{msg&&<p role={failed?"alert":"status"} className={failed?"login-error":"real-notice"}>{msg}</p>}</form></section>;
}
