import {useEffect,useState} from "react";
import {ArrowLeft,ArrowRight,Bell,BookOpen,CalendarCheck,ClipboardList,Home,RefreshCw,UserRound} from "lucide-react";
import {useLocation} from "react-router-dom";
import {AcademicError,type AcademicRepository} from "../academic/repository";
import {familyDate,familyFrequency,familyPeriod,familyScore,selectedLinkedStudent,singleLinkedStudent,type FamilyRole,type FamilyStudent,type FamilySummary} from "../academic/family-records";
import "../../styles/school-portal.css";

type Repo=Pick<AcademicRepository,"getFamilyStudents"|"getFamilySummary">;
type Load<T>={status:"loading"}|{status:"ready";data:T}|{status:"error";denied:boolean;message:string};
function failure(error:unknown):Load<never>{const denied=error instanceof AcademicError&&error.code==="access";return {status:"error",denied,message:denied?"O vínculo com este aluno não está ativo. Procure a direção.":"Não foi possível consultar os dados. Tente novamente."};}
const navigation=[{id:"home",label:"Início",icon:Home},{id:"grades",label:"Notas",icon:BookOpen},{id:"attendance",label:"Faltas",icon:CalendarCheck},{id:"tasks",label:"Tarefas",icon:ClipboardList},{id:"notices",label:"Avisos",icon:Bell}] as const;
type Section=typeof navigation[number]["id"];
const initialSection=(path:string):Section=>({boletim:"grades",frequencia:"attendance",atividades:"tasks",comunicados:"notices"} as Record<string,Section>)[path.split("/").at(-1)??""]??"home";
const attendanceLabels={present:"Presente",absent:"Falta",justified:"Justificada"};
const taskLabels={pending:"Pendente",completed:"Concluída"};
const percent=(rate:number|null)=>rate===null?"—":rate.toLocaleString("pt-BR",{maximumFractionDigits:1})+"%";
function ErrorPanel({state,retry}:{state:Extract<Load<never>,{status:"error"}>;retry:()=>void}){
 return <section className="family-panel"><h2>{state.denied?"Acesso não autorizado":"Não foi possível acessar"}</h2><p role="alert">{state.message}</p><button className="secondary-button" onClick={retry}><RefreshCw size={17}/> Tentar novamente</button></section>;
}
export default function FamilyReal({repo,role}:{repo:Repo;role:FamilyRole}){
 const [linked,setLinked]=useState<Load<FamilyStudent[]>>({status:"loading"}),[selected,setSelected]=useState<string|null>(null),[refresh,setRefresh]=useState(0);
 useEffect(()=>{let live=true;repo.getFamilyStudents(role).then(students=>{if(live){setLinked({status:"ready",data:students});setSelected(singleLinkedStudent(students));}},e=>{if(live){setSelected(null);setLinked(failure(e));}});return()=>{live=false;};},[repo,role,refresh]);
 function reloadList(){setSelected(null);setLinked({status:"loading"});setRefresh(n=>n+1);}
 if(linked.status==="loading")return <section className="family-panel"><p role="status">Verificando alunos vinculados…</p></section>;
 if(linked.status==="error")return <ErrorPanel state={linked} retry={reloadList}/>;
 if(!linked.data.length)return <section className="family-panel"><h1>Acesso não autorizado</h1><p role="alert">Nenhum aluno com vínculo ativo e verificado. Procure a direção da escola.</p><button className="secondary-button" onClick={reloadList}>Verificar novamente</button></section>;
 const student=selectedLinkedStudent(linked.data,selected);
 if(!student)return <section className="family-panel"><h1>Escolha o aluno</h1><p>Selecione o aluno que deseja acompanhar.</p><div className="student-choice-grid">{linked.data.map(s=><button className="student-choice-card" key={s.id} onClick={()=>setSelected(s.id)}><UserRound size={24}/><strong>{s.full_name}</strong><ArrowRight size={18}/></button>)}</div></section>;
 return <Dashboard key={role+":"+student.id} repo={repo} role={role} student={student} multiple={linked.data.length>1} chooseAnother={reloadList}/>;
}
function Dashboard({repo,role,student,multiple,chooseAnother}:{repo:Repo;role:FamilyRole;student:FamilyStudent;multiple:boolean;chooseAnother:()=>void}){
 const location=useLocation();
 const [section,setSection]=useState<Section>(()=>initialSection(location.pathname)),[period,setPeriod]=useState(""),[revision,setRevision]=useState(0);
 const [result,setResult]=useState<{request:string;state:Load<FamilySummary>}|null>(null);
 const request=section+":"+period+":"+revision;
 useEffect(()=>{let live=true;repo.getFamilySummary(student.id,role,period||null).then(data=>{if(live)setResult({request,state:{status:"ready",data}});},e=>{if(live)setResult({request,state:failure(e)});});return()=>{live=false;};},[repo,student.id,role,period,request]);
 const state=result?.request===request?result.state:{status:"loading"} as const;
 function navigate(next:Section){if(next!==section){setSection(next);setRevision(n=>n+1);}}
 function retry(){setRevision(n=>n+1);}
 if(state.status==="error")return <div className="real-family"><ErrorPanel state={state} retry={state.denied?chooseAnother:retry}/>{multiple&&!state.denied&&<button className="secondary-button" onClick={chooseAnother}>Trocar aluno</button>}</div>;
 return <div className="real-family">
 <div className="real-family-top"><div className="family-student"><span className="family-avatar"><UserRound size={24}/></span><div><strong>{student.full_name}</strong><small>Portal do Aluno · somente consulta</small></div></div><div className="manage-inline">{multiple&&<button className="secondary-button" onClick={chooseAnother}>Trocar aluno</button>}<button className="secondary-button" onClick={retry} aria-label="Atualizar dados"><RefreshCw size={17}/> Atualizar</button></div></div>
 <nav className="family-nav real-family-nav" aria-label="Navegação do aluno">{navigation.map(({id,label,icon:Icon})=><button className={section===id?"active":""} aria-pressed={section===id} key={id} onClick={()=>navigate(id)}><Icon size={21} aria-hidden="true"/><span>{label}</span></button>)}</nav>
 {state.status==="loading"?<section className="family-panel"><p role="status">Carregando dados publicados…</p></section>:<Contents data={state.data} section={section} period={period} setPeriod={id=>{setPeriod(id);setRevision(n=>n+1);}} navigate={navigate}/>}
 </div>;
}
type ContentsProps={data:FamilySummary;section:Section;period:string;setPeriod:(id:string)=>void;navigate:(s:Section)=>void};
function Contents({data,section,period,setPeriod,navigate}:ContentsProps){
 const term=period&&data.terms.some(t=>t.id===period)?period:"";
 const grades=familyPeriod(data.grades,term),calls=familyPeriod(data.attendance,term),tasks=familyPeriod(data.tasks,term),stats=familyFrequency(calls);
 const periodPicker=<label className="family-select">Bimestre<select value={term} onChange={e=>setPeriod(e.target.value)}><option value="">Todos os bimestres</option>{data.terms.map(t=><option key={t.id} value={t.id}>{t.number}º bimestre</option>)}</select></label>;
 const title=section==="grades"?"Notas e boletim":section==="attendance"?"Presenças e faltas":section==="tasks"?"Tarefas escolares":"Avisos da escola";
 const termLabel=(id:string)=>{const n=data.terms.find(t=>t.id===id)?.number;return n? n+"º bimestre":"Bimestre não disponível";};
 const groupLabel=data.enrollments.length===1?data.enrollments[0].grade_label+" · "+data.enrollments[0].class_name:data.enrollments.length>1?"Matrículas no ano letivo":"Sem matrícula neste ano";
 if(section==="home"){
  const cards=[{id:"grades" as const,label:"Notas",icon:BookOpen,color:"purple",value:grades.length?String(grades.length):"—",detail:"Registros publicados",action:"Ver boletim"},{id:"attendance" as const,label:"Faltas",icon:CalendarCheck,color:"green",value:stats.total?String(stats.absent):"—",detail:stats.total?percent(stats.rate)+" de presença":"Sem chamada finalizada",action:"Ver frequência"},{id:"tasks" as const,label:"Tarefas",icon:ClipboardList,color:"yellow",value:String(tasks.length),detail:"Tarefas publicadas",action:"Ver tarefas"},{id:"notices" as const,label:"Avisos",icon:Bell,color:"pink",value:String(data.notices.length),detail:"Comunicados da escola",action:"Ver avisos"}];
  return <><section className="family-welcome"><div><h1>Acompanhe a escola</h1><p>{groupLabel} · {data.year}</p></div>{periodPicker}</section><div className="family-overview-grid">{cards.map(({id,label,icon:Icon,color,value,detail,action})=><button className={"family-tile tile-"+color} key={id} onClick={()=>navigate(id)}><span className="family-tile-icon"><Icon size={26}/></span><h3>{label}</h3><strong>{value}</strong><p>{detail}</p><span className="family-tile-action">{action}<ArrowRight size={19}/></span></button>)}</div>{!data.enrollments.length&&<section className="family-panel"><p>Nenhuma matrícula disponível no ano autorizado.</p></section>}<section className="family-panel family-latest"><h2>Último aviso</h2>{data.notices[0]?<article><Bell size={20}/><div><h3>{data.notices[0].title}</h3><p>{data.notices[0].body}</p></div></article>:<p>Nenhum aviso publicado.</p>}</section></>;
 }
 return <><button className="family-return" onClick={()=>navigate("home")}><ArrowLeft size={18}/> Voltar ao início</button><div className="family-heading"><div><h1>{title}</h1><p>{groupLabel} · {data.year}</p></div>{section!=="notices"&&periodPicker}</div>
 {section==="grades"&&<><section className="family-panel"><h2>Notas publicadas por disciplina</h2>{!grades.length?<p>{data.enrollments.length>0&&data.enrollments.every(e=>e.evaluation_mode==="descriptive")?"Educação Infantil não possui notas numéricas.":"Nenhuma nota publicada neste período."}</p>:<div className="family-grades">{grades.map(g=><div className="family-grade real-family-grade" key={g.enrollment_id+g.term_id+g.subject_id}><div><span>{g.subject}</span><small>{termLabel(g.term_id)} · {g.class_name}</small></div><div className="real-family-scores"><span>Atividade<strong>{familyScore(g.activity_score)}</strong></span><span>Prova<strong>{familyScore(g.exam_score)}</strong></span></div></div>)}</div>}</section><section className="family-panel"><h2>Resultado final</h2>{!data.annual.length?<p>— Nenhum resultado final publicado.</p>:data.annual.map(a=><div className="family-grade" key={a.subject_id}><span>{a.subject}<small className="real-family-subtitle">{a.outcome??"—"}</small></span><strong>{familyScore(a.final_score)}</strong></div>)}</section></>}
 {section==="attendance"&&<><div className="family-stats"><article className="family-stat stat-green"><span>Presença registrada</span><strong>{percent(stats.rate)}</strong>{stats.rate!==null&&<progress value={stats.rate} max={100} aria-label="Presença registrada"/>}<small>{stats.total?stats.present+" presenças de "+stats.total+" chamadas finalizadas":"Sem chamada finalizada"}</small></article><article className="family-stat stat-yellow"><span>Faltas e justificativas</span><strong>{stats.total?stats.absent:"—"}<small> faltas</small></strong><small>{stats.total?stats.justified+" justificadas":"Sem registro"}</small></article></div><section className="family-panel"><h2>Chamadas finalizadas</h2>{!calls.length?<p>Nenhuma chamada finalizada neste período.</p>:<div className="family-attendance-list">{calls.map(a=><div key={a.enrollment_id+a.session_date}><strong>{familyDate(a.session_date)}</strong><span>{termLabel(a.term_id)} · {a.class_name}</span><b>{attendanceLabels[a.status]}</b></div>)}</div>}</section></>}
 {section==="tasks"&&<section className="family-panel"><h2>Tarefas publicadas</h2>{!tasks.length?<p>Nenhuma tarefa publicada neste período.</p>:<div className="family-records">{tasks.map(a=><article key={a.id+a.enrollment_id}><span className="family-record-icon"><ClipboardList size={21}/></span><div><small>{a.subject??"Tarefa escolar"} · Prazo: {familyDate(a.due_on)} · {a.class_name}</small><h3>{a.title}</h3><p>{a.instructions}</p><span className={"family-status "+(a.status==="completed"?"done":"pending")}>{a.status?taskLabels[a.status]:"Sem status registrado"}</span></div></article>)}</div>}</section>}
 {section==="notices"&&<><section className="family-panel"><h2>Comunicados</h2>{!data.notices.length?<p>Nenhum aviso publicado.</p>:<div className="family-records">{data.notices.map(a=><article key={a.id}><span className="family-record-icon"><Bell size={21}/></span><div><small>{a.category} · {familyDate(a.published_at)}</small><h3>{a.title}</h3><p>{a.body}</p></div></article>)}</div>}</section><section className="family-panel"><h2>Calendário escolar</h2>{!data.calendar.length?<p>Nenhum evento publicado.</p>:<div className="family-records">{data.calendar.map(a=><article key={a.id}><span className="family-record-icon"><CalendarCheck size={21}/></span><div><small>{familyDate(a.starts_on)}{a.ends_on!==a.starts_on?" a "+familyDate(a.ends_on):""} · {a.type==="school_day"?"Dia letivo":a.type==="holiday"?"Feriado":"Evento"}</small><h3>{a.title}</h3>{a.description&&<p>{a.description}</p>}</div></article>)}</div>}</section></>}
 </>;
}
