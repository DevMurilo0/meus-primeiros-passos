import {useState} from "react";
import {Link} from "react-router-dom";
import {ArrowRight,BookOpen,CalendarDays,ChartColumn,ClipboardCheck,NotebookPen,Users,FileText,ListChecks} from "lucide-react";
import {useDemo} from "./context";
import {useSchoolToday} from "./birthdays";
import {attendanceKey,subjects,type DemoStudent} from "./data";
import {attendanceSummary,meanOf} from "./academic";
import {isEarlyEducation} from "./class-search";
import {moduleUrl,classTermUrl} from "./ClassTermPicker";
import {PageHeading,StudentModal,TermSelect} from "./ui";

function useTasks(term:number){
 const {classes,students,grades,attendance,activities}=useDemo();
 const today=useSchoolToday();
 const weekday=new Date(today+"T12:00:00Z").getUTCDay();
 const tasks:{id:string;kind:string;label:string;to?:string;student?:DemoStudent}[]=[];
 for(const c of classes.filter(c=>c.active)){
 const group=students.filter(s=>s.active&&s.classId===c.id);
 const url=moduleUrl("notas",c.id,term);
 const dates=new Set<string>();
 for(const key of Object.keys(attendance)){
 const [id,d]=key.split(":");
 if(group.some(s=>s.id===id)&&d.startsWith(c.school_year+"-")&&d<=today) dates.add(d);
 }
 if(weekday>0&&weekday<6&&today.startsWith(c.school_year+"-"))dates.add(today);
 for(const date of dates){
 const missing=group.filter(s=>!attendance[attendanceKey(s.id,date)]).length;
 if(missing)tasks.push({id:c.id,kind:"Chamadas",label:date.split("-").reverse().join("/")+" · "+missing+" sem registro",to:url+"&aba=frequencia&data="+date});
 }
 if(!isEarlyEducation(c.grade_level))for(const subject of subjects){
 const missing=group.filter(s=>meanOf(grades,s.id,term,subject.id)===null).length;
 if(missing)tasks.push({id:c.id,kind:"Notas",label:subject.label+" · "+missing+" com nota incompleta",to:url+"&disciplina="+subject.id});
 }
 for(const a of activities.filter(a=>a.classId===c.id&&a.term===term&&a.status==="Planejada"&&a.date<today)){
 tasks.push({id:c.id,kind:"Atividades",label:a.title+" · prevista para "+a.date.split("-").reverse().join("/"),to:moduleUrl("conteudos",c.id,term)+"&atividade="+encodeURIComponent(a.id)});
 }
 for(const s of group){
 const {absent}=attendanceSummary(attendance,s.id,c.school_year);
 if(absent>=2)tasks.push({id:c.id,kind:"Faltas",label:s.full_name+" · "+absent+" faltas no ano",student:s});
 }
 }
 return tasks;
}

export function Pending(){
 const {classes,activeTerm}=useDemo();
 const [term,setTerm]=useState(activeTerm),[group,choose]=useState(""),[kind,filter]=useState("Todas");
 const [student,open]=useState<DemoStudent|null>(null);
 const tasks=useTasks(term).filter(t=>!group||group===t.id);
 const visible=tasks.filter(t=>kind==="Todas"||t.kind===kind);
 return <><PageHeading title="Central de pendências" description="Escolha o que revisar e abra o registro correspondente."/>
 <div className="filter-bar"><label className="filter-field">Turma<select value={group} onChange={e=>choose(e.target.value)}><option value="">Todas as turmas</option>{classes.filter(c=>c.active).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><TermSelect value={term} onChange={setTerm}/></div>
 <div className="work-tabs">{["Todas","Chamadas","Notas","Atividades","Faltas"].map(k=><button key={k} className="secondary-button" aria-pressed={kind===k} onClick={()=>filter(k)}>{k} · {tasks.filter(t=>k==="Todas"||t.kind===k).length}</button>)}</div>
 <p className="data-caption">O bimestre filtra notas e atividades. Confira chamadas parciais do ano e a de hoje em dias úteis. A partir de duas faltas sem justificativa no ano, a ficha aparece para revisão.</p>
 <div className="work-list">{visible.map((t,i)=>{
 const body=<><span><b>{t.kind} · {classes.find(c=>c.id===t.id)?.name}</b><small>{t.label}</small></span><ArrowRight size={18}/></>;
 return t.to?<Link key={i} to={t.to}>{body}</Link>:<button key={i} onClick={()=>open(t.student!)}>{body}</button>
 })}{!visible.length&&<p className="white-panel management-panel">Nenhuma pendência para estes filtros.</p>}</div>
 {student&&<StudentModal student={student} initialTerm={term} onClose={()=>open(null)}/>}</>
}

export function Modules({id,term}:{id:string;term:number}){
 const {students,activities,profiles,attendance}=useDemo();
 const today=useSchoolToday();
 const group=students.filter(s=>s.active&&s.classId===id);
 const plans=activities.filter(a=>a.classId===id&&a.term===term);
 const missing=useTasks(term).filter(t=>t.id===id&&t.kind==="Notas").length;
 const base=classTermUrl(id,term),records=moduleUrl("notas",id,term),lessons=moduleUrl("conteudos",id,term);
 const cards=[
 [ChartColumn,"Notas",missing?missing+" disciplinas com pendências":"Consultar por disciplina",records+"&aba=notas"],
 [ClipboardCheck,"Frequência",group.filter(s=>attendance[attendanceKey(s.id,today)]).length+" de "+group.length+" marcados hoje",records+"&aba=frequencia"],
 [NotebookPen,"Planejamento","Preparar uma nova aula",lessons+"&nova=1"],
 [ListChecks,"Atividades",plans.filter(a=>a.status==="Planejada").length+" a realizar",lessons],
 [Users,"Alunos",group.length+" alunos na turma",base+"&modulo=alunos"],
 [CalendarDays,"Calendário","Chamadas por data",moduleUrl("calendario",id,term)],
 [FileText,"Relatórios","Frequência e boletins",base+"&modulo=relatorios"],
 [BookOpen,"Observações",group.filter(s=>profiles[s.id]?.notes||profiles[s.id]?.needs).length+" fichas com anotações",base+"&modulo=observacoes"]
 ] as const;
 return <section className="work-grid" aria-label="Módulos do bimestre">{cards.map(([Icon,title,detail,to])=><Link key={title} aria-label={title} to={to}><Icon size={26} aria-hidden="true"/><ArrowRight size={18} aria-hidden="true"/><strong>{title}</strong><small>{detail}</small></Link>)}</section>
}
