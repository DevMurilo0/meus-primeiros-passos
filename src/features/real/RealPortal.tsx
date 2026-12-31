import {useEffect,useRef,useState,type FormEvent} from "react";
import {ArrowLeft,ArrowRight,BookOpen,Eye,EyeOff,LockKeyhole,LogOut,Mail} from "lucide-react";
import {Link,useLocation} from "react-router-dom";
import {Brand} from "../../components/Brand";
import {Illustration} from "../../components/Illustration";
import {school} from "../../config/school";
import {createMppClient,type MppClient} from "../../lib/supabase/client";
import {academicRepository,type AcademicRepository,type Role} from "../academic/repository";
import {authorize,login,logout,type SessionState} from "../auth/session";
import Admin from "./Admin";
import Teacher from "./Teacher";
import "../../styles/login.css";
import "../../styles/portal.css";
import "../../styles/management.css";
import "./real.css";

const roleNames:Record<Role,string>={direction:"Direção",teacher:"Professor",guardian:"Responsável",student:"Aluno"};
type Runtime={client:MppClient;repo:AcademicRepository};
export default function RealPortal(){
 const location=useLocation();
 const [runtime,setRuntime]=useState<Runtime|null>(null),[gate,setGate]=useState<SessionState>({status:"loading"}),[role,setRole]=useState<Role|null>(null);
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[visible,setVisible]=useState(false),[busy,setBusy]=useState(false),[loginError,setLoginError]=useState("");
 const generation=useRef(0),identity=useRef<string|null>(null),blocked=useRef(false),mounted=useRef(false);
 function verify(rt:Runtime,userId:string){
  identity.current=userId;const n=++generation.current;setGate({status:"loading"});setRole(null);
  void authorize(rt.repo,userId).then(next=>{if(mounted.current&&!blocked.current&&n===generation.current)setGate(next);});
 }
 useEffect(()=>{
  mounted.current=true;blocked.current=false;
  let client:MppClient;
  try{client=createMppClient();}catch(e){setGate({status:"error",message:e instanceof Error?e.message:"Configuração indisponível."});return()=>{mounted.current=false;};}
  const rt={client,repo:academicRepository(client)};setRuntime(rt);
  let live=true;
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{
   if(!live||blocked.current)return;
   // SDK callbacks run inside the auth lock. Start RPC on the next task.
   const version=++generation.current;
   identity.current=session?.user.id??null;setRole(null);setGate(session?{status:"loading"}:{status:"signed-out"});
   if(session)setTimeout(()=>{if(live&&!blocked.current&&version===generation.current)verify(rt,session.user.id);},0);
  });
  const invalidate=()=>{generation.current++;};
  return()=>{live=false;mounted.current=false;invalidate();identity.current=null;subscription.unsubscribe();void client.auth.stopAutoRefresh();};
  // Runtime is intentionally created only when a real portal is mounted.
 },[]);
 async function submit(e:FormEvent){e.preventDefault();if(!runtime||busy)return;setBusy(true);setLoginError("");blocked.current=false;
  try{const id=await login(runtime.client.auth,email,password);setPassword("");if(mounted.current)verify(runtime,id);}
  catch(ex){if(mounted.current)setLoginError(ex instanceof Error?ex.message:"Não foi possível entrar.");}
  finally{if(mounted.current)setBusy(false);}
 }
 async function signOut(){if(!runtime)return;blocked.current=true;generation.current++;identity.current=null;setGate({status:"loading"});setRole(null);setPassword("");setEmail("");setLoginError("");
  try{await logout(runtime.client.auth);if(mounted.current){blocked.current=false;setGate({status:"signed-out"});}}
  catch(ex){if(mounted.current){void runtime.client.auth.stopAutoRefresh();setGate({status:"error",message:ex instanceof Error?ex.message:"Recarregue para sair."});}}
 }
 const loginTitle=location.pathname.startsWith("/portal-aluno")?"Portal do Aluno":"Portal do Professor";
 if(gate.status==="signed-out")return <main id="main" className="portal-entry"><div className="entry-art"><Brand/><div><h2>Mais tempo para<br/><em>o que importa.</em></h2><p>Um olhar atento a cada aluno.<br/>Um novo jeito de acompanhar cada passo.</p><Illustration/></div><span>Uma proposta para a {school.name}</span></div><div className="entry-content"><Link className="text-link" to="/portal-escolar"><ArrowLeft size={17}/> Voltar ao Portal Escolar</Link><div className="entry-form"><span className="portal-symbol"><BookOpen size={30}/></span><h1>{loginTitle}</h1><p>Acesse com a conta individual fornecida pela escola.</p>
 <form className="login-form" onSubmit={submit}><label htmlFor="real-email">E-mail</label><div className="login-field"><Mail size={18}/><input id="real-email" type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></div><label htmlFor="real-password">Senha</label><div className="login-field"><LockKeyhole size={18}/><input id="real-password" type={visible?"text":"password"} autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" aria-label={visible?"Ocultar senha":"Mostrar senha"} onClick={()=>setVisible(v=>!v)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button></div>{loginError&&<p className="login-error" role="alert">{loginError}</p>}<button disabled={busy} className="button login-submit" type="submit">{busy?"Entrando…":"Entrar"} <ArrowRight size={18}/></button></form></div><span className="entry-school">{school.name}</span></div></main>;
 if(gate.status!=="ready"||!runtime)return <main id="main" className="real-gate standalone"><Brand/><h1>{gate.status==="denied"?"Acesso não autorizado":gate.status==="error"?"Não foi possível acessar":"Verificando acesso…"}</h1>{gate.status==="denied"&&<p>Esta conta não possui papel ou vínculo ativo. Procure a direção.</p>}{gate.status==="error"&&<p role="alert">{gate.message}</p>}{gate.status==="loading"?<p role="status">Aguarde.</p>:<div className="manage-inline">{runtime&&identity.current&&!blocked.current&&<button className="button" onClick={()=>verify(runtime,identity.current!)}>Verificar novamente</button>}{runtime&&!blocked.current&&<button className="secondary-button" onClick={()=>void signOut()}>Sair</button>}<button className="secondary-button" onClick={()=>window.location.reload()}>Recarregar</button><Link className="text-link" to="/portal-escolar">Voltar</Link></div>}</main>;
 const selected=role&&gate.roles.includes(role)?role:gate.roles.length===1?gate.roles[0]:null;
 return <main className="portal-app real-portal" id="main"><header className="portal-header real-header"><Brand portal/><span>{selected?roleNames[selected]:"Portal Escolar"}</span><div className="manage-inline">{selected&&gate.roles.length>1&&<button className="secondary-button" onClick={()=>setRole(null)}>Trocar perfil</button>}<button className="secondary-button" onClick={()=>void signOut()}><LogOut size={17}/> Sair</button></div></header><div className="portal-content real-content" key={gate.userId+":"+(selected??"choose")}>
 {!selected?<section className="white-panel management-panel"><h1>Escolha seu perfil</h1><div className="student-choice-grid">{gate.roles.map(r=><button className="student-choice-card" key={r} onClick={()=>setRole(r)}><strong>{roleNames[r]}</strong><ArrowRight size={18}/></button>)}</div></section>:selected==="direction"?<Admin repo={runtime.repo}/>:selected==="teacher"?<Teacher repo={runtime.repo}/>:<section className="white-panel management-panel"><h1>Portal do Aluno</h1><p>Conta e vínculo autorizados. A consulta real de notas, faltas e atividades será integrada na etapa do portal familiar.</p></section>}
 </div></main>;
}
