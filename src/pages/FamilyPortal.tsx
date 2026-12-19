import { ArrowLeft, ArrowRight, Bell, BookOpen, CalendarCheck, ClipboardList, GraduationCap, Home, ShieldCheck, UserRound, ChevronDown } from 'lucide-react';
import { Link, NavLink, Navigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { Brand } from '../components/Brand';
import { activities, attendanceRate, average, formatGrade, notices, periods, student, subjects } from '../features/family/data';
import '../styles/school-portal.css';

const sections = [
  { id: '', title: 'Início', icon: Home },
  { id: 'boletim', title: 'Notas', icon: BookOpen },
  { id: 'frequencia', title: 'Faltas', icon: CalendarCheck },
  { id: 'atividades', title: 'Tarefas', icon: ClipboardList },
  { id: 'comunicados', title: 'Avisos', icon: Bell },
] as const;
const path = (id: string) => '/portal-aluno' + (id ? '/' + id : '');
const pending = activities.filter(item => item.status === 'Pendente');

export default function FamilyPortal() {
  const { section = '' } = useParams();
  const [term, setTerm] = useState(3);
  const [activityFilter, setActivityFilter] = useState<'Todas'|'Pendentes'|'Concluídas'>('Todas');
  const period = periods[term];
  const rate = attendanceRate(period.present, period.absent);
  const mean = average(period.grades);
  const current = sections.find(item => item.id === section);
  if (!current) return <Navigate to="/portal-aluno" replace/>;
  const overview = section === '';
  const filteredActivities = activities.filter(item => activityFilter === 'Todas' || (activityFilter === 'Pendentes' ? item.status === 'Pendente' : item.status === 'Concluída'));
  const periodPicker = <label className="family-select">Bimestre<select aria-label="Período" value={term} onChange={e => setTerm(Number(e.target.value))}>{periods.map((item, index) => <option key={item.label} value={index}>{item.label}</option>)}</select></label>;
  return <div className="family-portal">
    <header className="family-header">
      <div className="family-brand"><Brand/><div><strong>Portal do Aluno</strong><small>Aluno e responsáveis</small></div></div>
      <Link className="access-back" to="/portal-escolar"><ArrowLeft size={18}/> Trocar portal</Link>
    </header>
    <nav className="family-nav" aria-label="Navegação do aluno">{sections.map(({ id, title, icon: Icon }) => <NavLink key={id} to={path(id)} end={!id}><Icon size={22} aria-hidden="true"/><span>{title}</span></NavLink>)}</nav>
    <main id="main" className="family-main">
      <div className="family-demo"><ShieldCheck size={17}/><span><strong>Demonstração</strong> · Os dados deste aluno são fictícios.</span></div>
      {overview ? <>
        <section className="family-welcome">
          <div><h1>Olá, família!</h1><p>Veja como está a vida escolar de {student.name.split(' ')[0]}.</p></div>
          <div className="family-student"><span className="family-avatar"><UserRound size={25}/></span><div><strong>{student.name}</strong><small>{student.grade} · {student.group} · {student.year}</small></div></div>
        </section>
        <div className="family-heading family-summary-title"><h2>Acompanhe a escola</h2>{periodPicker}</div>
        <div className="family-overview-grid">
          <Link className="family-tile tile-purple" to={path('boletim')}><span className="family-tile-icon"><BookOpen size={26}/></span><h3>Notas</h3><strong>{formatGrade(mean)}<small> / 10</small></strong><p>Média do bimestre</p><span className="family-tile-action">Ver boletim <ArrowRight size={19}/></span></Link>
          <Link className="family-tile tile-green" to={path('frequencia')}><span className="family-tile-icon"><CalendarCheck size={26}/></span><h3>Faltas</h3><strong>{period.absent}<small> {period.absent === 1 ? 'falta' : 'faltas'}</small></strong><progress value={rate} max={100} aria-label="Taxa de frequência"/><p>{rate}% de presença</p><span className="family-tile-action">Ver frequência <ArrowRight size={19}/></span></Link>
          <Link className="family-tile tile-yellow" to={path('atividades')}><span className="family-tile-icon"><ClipboardList size={26}/></span><h3>Tarefas</h3><strong>{pending.length}<small> {pending.length === 1 ? 'pendente' : 'pendentes'}</small></strong><p>{activities.length-pending.length} concluídas</p><span className="family-tile-action">Ver tarefas <ArrowRight size={19}/></span></Link>
          <Link className="family-tile tile-pink" to={path('comunicados')}><span className="family-tile-icon"><Bell size={26}/></span><h3>Avisos</h3><strong>{notices.length}<small> comunicados</small></strong><p>Recados da escola</p><span className="family-tile-action">Ver avisos <ArrowRight size={19}/></span></Link>
        </div>
        <section className="family-panel family-latest"><div className="family-panel-title"><h2>Último aviso</h2><Link to={path('comunicados')}>Todos os avisos <ArrowRight size={16}/></Link></div><article><span className="family-record-icon"><Bell size={22}/></span><div><small>{notices[0].category} · {notices[0].date}</small><h3>{notices[0].title}</h3><p>{notices[0].detail}</p></div></article></section>
      </> : <>
        <Link className="family-return" to={path('')}><ArrowLeft size={18}/> Voltar ao início</Link>
        <div className="family-heading">
          <div><h1>{section === 'boletim' ? 'Notas e boletim' : section === 'frequencia' ? 'Presenças e faltas' : section === 'atividades' ? 'Tarefas escolares' : 'Avisos da escola'}</h1><p>{student.name} · {student.grade}</p></div>
          {(section === 'boletim' || section === 'frequencia') && periodPicker}
        </div>
        {section === 'boletim' && <>
          <div className="family-stat stat-purple"><span><GraduationCap size={22}/> Média do bimestre</span><strong>{formatGrade(mean)}<small> / 10</small></strong><small>Média das {subjects.length} disciplinas</small></div>
          <section className="family-panel"><h2>Notas por matéria</h2><div className="family-grades">{subjects.map((subject,index)=><div className="family-grade" key={subject}><span>{subject}</span><strong>{formatGrade(period.grades[index])}</strong></div>)}</div></section>
          <details className="family-panel family-year"><summary><span>Notas do ano letivo</span><ChevronDown size={21}/></summary><div className="family-year-list">{subjects.map((subject,i)=><article key={subject}><h3>{subject}</h3><div>{periods.map((p,j)=><span key={p.label}><small>{j+1}º bim.</small><strong>{formatGrade(p.grades[i])}</strong></span>)}</div></article>)}</div></details>
        </>}
        {section === 'frequencia' && <>
          <div className="family-stats"><article className="family-stat stat-green"><span><CalendarCheck size={21}/> Presenças</span><strong>{period.present}<small> aulas</small></strong><progress value={rate} max={100} aria-label="Taxa de frequência"/><small>{rate}% de presença no bimestre</small></article><article className="family-stat stat-yellow"><span><CalendarCheck size={21}/> Faltas</span><strong>{period.absent}<small> aulas</small></strong><small>De {period.present + period.absent} aulas registradas</small></article></div>
          <section className="family-panel"><h2>Frequência por bimestre</h2><div className="family-attendance-list">{periods.map(p=><div key={p.label}><strong>{p.label}</strong><span>{p.present} presenças · {p.absent} faltas</span><b>{attendanceRate(p.present,p.absent)}%</b></div>)}</div></section>
        </>}
        {section === 'atividades' && <section className="family-panel"><div className="family-filters" aria-label="Filtrar tarefas">{(['Todas','Pendentes','Concluídas'] as const).map(filter=><button key={filter} type="button" aria-pressed={activityFilter===filter} onClick={()=>setActivityFilter(filter)}>{filter}</button>)}</div><div className="family-records">{filteredActivities.map(item=><article key={item.title}><span className="family-record-icon"><ClipboardList size={21}/></span><div><small>{item.subject} · Prazo: {item.date}</small><h3>{item.title}</h3><p>{item.detail}</p><span className={'family-status '+(item.status === 'Concluída' ? 'done' : 'pending')}>{item.status}</span></div></article>)}{filteredActivities.length===0&&<p>Nenhuma tarefa neste filtro.</p>}</div></section>}
        {section === 'comunicados' && <section className="family-panel"><div className="family-records">{notices.map(item=><article key={item.title}><span className="family-record-icon"><Bell size={21}/></span><div><small>{item.category} · {item.date}</small><h3>{item.title}</h3><p>{item.detail}</p></div></article>)}</div></section>}
      </>}
    </main>
  </div>;
}
