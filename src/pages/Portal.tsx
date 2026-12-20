import { classTermUrl, readTerm } from "../features/demo/ClassTermPicker";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Settings,
  ChartNoAxesColumnIncreasing,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Flower2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  Users,
  X,
} from "lucide-react";
import { Brand } from "../components/Brand";
import { Illustration } from "../components/Illustration";
import { Modal } from "../components/Modal";
import { school } from "../config/school";
import { DemoProvider, useDemo } from "../features/demo/context";
import { initials } from "../features/demo/data";
import {isBirthday,useSchoolToday} from "../features/demo/birthdays";
import {demoAccounts,demoPassword} from "../features/demo/accounts";
import {Eye,EyeOff,LockKeyhole,Mail} from "lucide-react";
import "../styles/login.css";
import Administration from "../features/demo/Administration";
import {Calendar,Results} from "../features/demo/AcademicOverview";
import Dashboard from "../features/demo/Dashboard";
import ClassList from "../features/demo/ClassList";
import Students from "../features/demo/Students";
import Records from "../features/demo/Records";
import Activities from "../features/demo/Activities";
import "../styles/portal.css";
import "../styles/management.css";
import {Pending} from "../features/demo/Work";
import {ListChecks} from "lucide-react";
import "../styles/work.css";
const navigation = [
  { to: "/portal/painel", label: "Visão geral", icon: LayoutDashboard },
  { to: "/portal/turmas", label: "Minhas turmas", icon: GraduationCap },
  {to:"/portal/pendencias",label:"Pendências",icon:ListChecks},
  { to: "/portal/alunos", label: "Alunos", icon: Users },
  { to: "/portal/notas", label: "Notas e frequência", icon: ClipboardCheck },
  { to: "/portal/conteudos", label: "Conteúdos e atividades", icon: BookOpen },
  {to:"/portal/calendario",label:"Calendário",icon:CalendarDays},
  {to:"/portal/resultados",label:"Resultados finais",icon:ChartNoAxesColumnIncreasing},
  {to:"/portal/admin",label:"Administração",icon:Settings},
];
export default function Portal() {
  return (
    <DemoProvider>
      <Routes>
        <Route index element={<PortalEntry />} />
        <Route path="*" element={<PortalGate />} />
      </Routes>
    </DemoProvider>
  );
}
function PortalGate(){const {account}=useDemo();const location=useLocation();return account?<PortalShell key={account.id}/>:<Navigate to="/portal" state={{from:location.pathname+location.search}} replace/>;}
function PortalEntry() {
  const {signInCredentials,teachers,account}=useDemo();
  const navigate=useNavigate();const location=useLocation();
  const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[visible,setVisible]=useState(false),[error,setError]=useState(""),[selectedId,setSelectedId]=useState<string|null>(null);
  const from=typeof location.state?.from==="string"&&location.state.from.startsWith("/portal/")?location.state.from:"/portal/painel";
  const enter=(ok:boolean)=>{if(ok)navigate(from,{replace:true});else setError("E-mail ou senha inválidos, ou perfil inativo.");};
  if(account)return <Navigate to={from} replace/>;
  return (
    <main id="main" className="portal-entry">
      <div className="entry-art">
        <Brand />
        <div>
          <h2>
            Mais tempo para
            <br />
            <em>o que importa.</em>
          </h2>
          <p>
            Um olhar atento a cada aluno.
            <br />
            Um novo jeito de acompanhar cada passo.
          </p>
          <Illustration />
        </div>
        <span>Uma proposta para a {school.name}</span>
      </div>
      <div className="entry-content">
        <Link className="text-link" to="/portal-escolar">
          <ArrowLeft size={17} />
          Voltar ao Portal Escolar
        </Link>
        <div className="entry-form">
          <span className="portal-symbol">
            <BookOpen size={30} />
          </span>
          <h1>Portal do Professor</h1>
          <p>Seu espaço para organizar a rotina e acompanhar a aprendizagem.</p>

          <form className="login-form" onSubmit={e=>{e.preventDefault();enter(signInCredentials(email,password));}}>
            <label htmlFor="demo-email">E-mail</label><div className="login-field"><Mail size={18} aria-hidden="true"/><input id="demo-email" type="email" autoComplete="username" placeholder="exemplo@gmail.com" required value={email} onChange={e=>{setEmail(e.target.value);setError("");setSelectedId(null);}}/></div>
            <label htmlFor="demo-password">Senha</label><div className="login-field"><LockKeyhole size={18} aria-hidden="true"/><input id="demo-password" type={visible?"text":"password"} autoComplete="current-password" placeholder="Digite sua senha" required value={password} onChange={e=>{setPassword(e.target.value);setError("");setSelectedId(null);}}/><button type="button" aria-label={visible?"Ocultar senha":"Mostrar senha"} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button></div>
            {error&&<p className="login-error" role="alert">{error}</p>}
            <button className="button login-submit" type="submit">Entrar <ArrowRight size={18}/></button>
          </form>
          <div className="login-separator"><span/>ou escolha um perfil<span/></div>
          <p className="login-hint">Selecione um perfil para preencher os campos e depois clique em Entrar.</p>
          <div className="login-profiles">
            {demoAccounts.map(a=>{const teacher=teachers.find(t=>t.id===a.id);return <button className={`login-profile ${a.role==="master"?"login-direction":""}`} key={a.id} type="button" disabled={a.role==="teacher"&&!teacher?.active} aria-pressed={selectedId===a.id} onClick={()=>{setEmail(a.email);setPassword(demoPassword);setVisible(false);setError("");setSelectedId(a.id);}}><span className="login-avatar">{initials(teacher?.name??a.name)}</span><span><strong>{teacher?.name??a.name}{a.id==="t3"?" — 1º bimestre":""}</strong><small>{a.role==="master"?"Perfil de demonstração":"Professora · "+a.classLabel}</small>{a.id==="t3"&&<small className="login-term">Notas apenas do 1º bimestre</small>}</span>{selectedId===a.id?<Check size={16} aria-hidden="true"/>:<ChevronRight size={16} aria-hidden="true"/>}</button>})}
          </div>
          <p className="entry-footnote">Ambiente de demonstração · senha de teste: <strong>{demoPassword}</strong>. Não use dados reais.</p>
        </div>
        <span className="entry-school">{school.name}</span>
      </div>
    </main>
  );
}

function PortalShell() {
  const [mobile, setMobile] = useState(false),
    [notifications, setNotifications] = useState(false),
    [profile, setProfile] = useState(false),
    [resetOpen, setResetOpen] = useState(false);
  const {notice,setNotice,reset,activities,teachers,setTeachers,role,currentProfile,signOut,schoolYear,students,classes}=useDemo();
  const today=useSchoolToday();const birthdays=students.filter(s=>s.active&&classes.some(c=>c.id===s.classId&&c.active)&&isBirthday(s.birth_date,today));
  const teacher=currentProfile!;
  const navigate=useNavigate();
  const logout=()=>{signOut();navigate("/portal",{replace:true});};
  const sidebarRef = useRef<HTMLElement>(null);
  const [compact, setCompact] = useState(
    () => window.matchMedia("(max-width:760px)").matches,
  );
  useEffect(() => {
    const query = window.matchMedia("(max-width:760px)");
    const update = () => setCompact(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!mobile || !compact) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    sidebarRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const handle = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobile(false);
        return;
      }
      if (event.key !== "Tab") return;
      const controls = sidebarRef.current?.querySelectorAll<HTMLElement>(
        "a,button:not([disabled])",
      );
      if (!controls?.length) return;
      const first = controls[0],
        last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handle);
    return () => {
      document.removeEventListener("keydown", handle);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [mobile, compact]);
  const { pathname, search } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [pathname, search]);
  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(id);
  }, [notice, setNotice]);
  const title =
    navigation.find((n) => pathname.startsWith(n.to))?.label ||
    "Portal do Professor";
  return (
    <div className="portal-app">
      <div className="portal-demo-bar">
        <span className="demo-label">
          <span />
          Ambiente de demonstração
        </span>
        <span>Alterações salvas durante esta sessão</span>
        <Link to="/">
          Conhecer o site <ArrowUpRight size={13} />
        </Link>
      </div>
      <div className="portal-frame">
        {mobile && (
          <button
            className="sidebar-backdrop"
            aria-label="Fechar navegação"
            onClick={() => setMobile(false)}
          />
        )}
        <aside
          ref={sidebarRef}
          inert={compact && !mobile}
          className={`sidebar ${mobile ? "sidebar-open" : ""}`}
        >
          <div className="sidebar-brand">
            <Brand portal />
            <button
              className="icon-btn sidebar-close"
              aria-label="Fechar navegação"
              onClick={() => setMobile(false)}
            >
              <X />
            </button>
          </div>
          <p className="sidebar-title">PORTAL DO PROFESSOR</p>
          <nav aria-label="Navegação do portal">
            {navigation.filter(n=>role==="master"||n.to!=="/portal/admin").map((n) => (
              <NavLink key={n.to} to={n.to} onClick={() => setMobile(false)}>
                <n.icon size={19} />
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-help">
            <Flower2 size={27} />
            <h3>
              Cada registro,
              <br />
              um olhar de cuidado.
            </h3>
            <p>Experimente os recursos e descubra o potencial do portal.</p>
          </div>
          <div className="sidebar-bottom">
            <Link className="text-link" to="/portal-escolar"><ArrowLeft size={17}/> Trocar portal</Link>
            <button onClick={() => setResetOpen(true)}>
              <RotateCcw size={17} />
              Reiniciar demonstração
            </button>
            <button onClick={logout}>
              <LogOut size={17} />
              Sair da conta
            </button>
          </div>
        </aside>
        <div className="portal-main-column" inert={compact && mobile}>
          <header className="portal-header">
            <div className="breadcrumb">
              <button
                className="icon-btn sidebar-toggle"
                aria-label="Abrir navegação"
                aria-expanded={mobile}
                onClick={() => setMobile(true)}
              >
                <Menu />
              </button>
              <span>Portal do Professor</span>
              <ChevronRight size={14} />
              <strong>{title}</strong>
            </div>
            <div className="portal-header-actions">
              <span className="school-year">
                Ano letivo <b>{schoolYear}</b>
              </span>
              <div className="notification-wrap">
                <button
                  className="icon-btn notification-button"
                  aria-label="Notificações"
                  aria-expanded={notifications}
                  onClick={() => setNotifications(!notifications)}
                >
                  <Bell size={19} />
                  {(birthdays.length>0||activities.some(a=>a.status==="Planejada"))&&<i />}
                </button>
                {notifications && (
                  <div className="notifications">
                    <h3>Sua rotina em dia</h3>
                    {birthdays.length>0&&<><p>{birthdays.length} {birthdays.length===1?"aniversariante":"aniversariantes"} hoje.</p><Link onClick={()=>setNotifications(false)} to="/portal/alunos?turma=all&aniversarios=hoje">Ver aniversariantes <ArrowRight size={15}/></Link></>}
                    <p>
                      {
                        activities.filter((a) => a.status === "Planejada")
                          .length
                      }{" "}
                      atividades planejadas.
                    </p>
                    <Link
                      onClick={() => setNotifications(false)}
                      to="/portal/conteudos"
                    >
                      Ver atividades <ArrowRight size={15} />
                    </Link>

                  </div>
                )}
              </div>
              <button
                className="teacher-button"
                onClick={() => setProfile(true)}
                aria-label="Ver perfil"
              >
                <span className="avatar teacher-avatar">{initials(teacher.name)}</span>
                <span>
                  <b>{teacher.name}</b>
                  <small>{role==="master"?"Perfil de demonstração":teacher.id==="t3"?"Professora · 1º bimestre":"Professora"}</small>
                </span>
                <ChevronDown size={15} />
              </button>
            </div>
          </header>
          <main id="main" className="portal-content" key={pathname + search}>
            {(()=>{const params=new URLSearchParams(search);const scoped=classes.find(c=>c.id===params.get("turma"));return params.get("origem")==="turma"&&scoped&&["/portal/conteudos","/portal/calendario","/portal/resultados"].includes(pathname)?<Link className="text-link back-link" to={classTermUrl(scoped.id,readTerm(params))}>← {readTerm(params)?"Voltar aos módulos":"Voltar aos bimestres"}</Link>:null;})()}
            <Routes>
              <Route path="pendencias" element={<Pending/>}/>
              <Route path="painel" element={<Dashboard />} />
              <Route path="turmas" element={<ClassList />} />
              <Route path="turmas/:id" element={<ClassList />} />
              <Route path="alunos" element={<Students />} />
              <Route path="notas" element={<Records />} />
              <Route path="conteudos" element={<Activities />} />
              <Route path="calendario" element={<Calendar/>}/>
              <Route path="resultados" element={<Results/>}/>
              <Route path="admin" element={role==="master"?<Administration/>:<Navigate to="/portal/painel" replace/>}/>
              <Route
                path="*"
                element={
                  <div className="empty-state">
                    <h1>Página não encontrada</h1>
                    <Link to="/portal/painel">Voltar à visão geral</Link>
                  </div>
                }
              />
            </Routes>
          </main>
          <footer className="portal-footer">
            <span>{school.name}</span>
            <span>Portal do Professor</span>
          </footer>
        </div>
      </div>
      {notice && (
        <div className="toast" role="status">
          <Check size={18} />
          {notice}
          <button aria-label="Fechar mensagem" onClick={() => setNotice("")}>
            <X size={16} />
          </button>
        </div>
      )}
      {profile && (
        <Modal title="Meu perfil" onClose={() => setProfile(false)}>
          <div className="profile-detail">
            <span className="avatar teacher-avatar">{initials(teacher.name)}</span>
            <h3>{teacher.name}</h3>
            <p>{role==="master"?"Perfil de demonstração":"Professora"}</p>

          </div>{role==="teacher"&&<form className="activity-form" onSubmit={e=>{e.preventDefault();const name=String(new FormData(e.currentTarget).get("name")).trim();if(!name)return;setTeachers(teachers.map(t=>t.id===teacher.id?{...t,name}:t));setNotice("Perfil atualizado.");setProfile(false);}}><label>Nome de exibição<input name="name" defaultValue={teacher.name} required maxLength={100}/></label><button type="submit" className="button">Salvar perfil</button></form>}<button className="secondary-button" onClick={logout}>Sair e trocar de perfil</button>
        </Modal>
      )}
      {resetOpen && (
        <Modal
          title="Reiniciar a demonstração?"
          onClose={() => setResetOpen(false)}
        >
          <p>
            Os cadastros, perfis, notas, chamadas e atividades desta sessão voltarão aos exemplos
            iniciais.
          </p>
          <div className="modal-actions">
            <button
              className="secondary-button"
              onClick={() => setResetOpen(false)}
            >
              Cancelar
            </button>
            <button
              className="button"
              onClick={() => {
                reset();
                setResetOpen(false);
              }}
            >
              Reiniciar demonstração
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
