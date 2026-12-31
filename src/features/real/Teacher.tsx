import {useEffect,useState} from "react";
import {ArrowLeft,ChevronRight,GraduationCap} from "lucide-react";
import RecordsPanel from "./RecordsPanel";
import type {AcademicRepository,TeacherClass,TeacherTerm} from "../academic/repository";
export default function Teacher({repo}:{repo:AcademicRepository}){
 const [dirty,setDirty]=useState(false);
 const canLeave=()=>!dirty||window.confirm("Descartar as alterações locais não salvas?");
 const [classes,setClasses]=useState<TeacherClass[]|null>(null),[selected,setSelected]=useState<TeacherClass|null>(null),[terms,setTerms]=useState<TeacherTerm[]|null>(null),[period,setPeriod]=useState<TeacherTerm|null>(null),[error,setError]=useState(""),[refresh,setRefresh]=useState(0);
 useEffect(()=>{let live=true;repo.listMyClasses().then(v=>{if(live)setClasses(v);},e=>{if(live)setError(e.message);});return()=>{live=false;};},[repo,refresh]);
 useEffect(()=>{if(!selected)return;let live=true;repo.listTerms(selected.id).then(v=>{if(live)setTerms(v);},e=>{if(live)setError(e.message);});return()=>{live=false;};},[repo,selected,refresh]);
 function retry(){setError("");setClasses(null);setTerms(null);setSelected(null);setPeriod(null);setRefresh(x=>x+1);}
 return <><div className="page-heading"><div><h1>{selected?selected.name:"Minhas turmas"}</h1><p>{selected?"Escolha o bimestre para continuar.":"Selecione uma turma vinculada à sua conta."}</p></div>{selected&&<button className="secondary-button" onClick={()=>{if(!canLeave())return;setDirty(false);setSelected(null);setTerms(null);setPeriod(null);setError("");}}><ArrowLeft size={17}/> Minhas turmas</button>}</div>
 {error?<section className="white-panel management-panel"><p role="alert">{error}</p><button className="secondary-button" onClick={retry}>Tentar novamente</button></section>:!selected?(classes===null?<p role="status">Carregando turmas…</p>:classes.length===0?<p>Nenhuma turma vinculada e vigente.</p>:<div className="student-choice-grid">{classes.map(c=><button className="student-choice-card" key={c.id} onClick={()=>{setSelected(c);setTerms(null);setPeriod(null);}}><GraduationCap size={28}/><span><strong>{c.name}</strong><small>{c.year} · {c.grade} · {c.shift}</small></span><ChevronRight size={18}/></button>)}</div>):terms===null?<p role="status">Carregando bimestres…</p>:terms.length===0?<p>Nenhum bimestre cadastrado neste ano.</p>:<><div className="student-choice-grid">{terms.map(t=><button className="student-choice-card" aria-pressed={period?.id===t.id} key={t.id} onClick={()=>{if(period?.id!==t.id&&canLeave()){setDirty(false);setPeriod(t);}}}><span><strong>{t.number}º bimestre</strong><small>{t.status==="open"?"Aberto":t.status==="closed"?"Fechado":"Rascunho"}</small></span><ChevronRight size={18}/></button>)}</div>{period&&<RecordsPanel key={selected.id+period.id} repo={repo} group={selected} period={period} onDirty={setDirty}/>}</>}
 </>;
}
