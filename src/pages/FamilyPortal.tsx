import { ArrowLeft, ArrowRight, Bell, BookOpen, CalendarCheck, ClipboardList, GraduationCap, LayoutDashboard, ShieldCheck, UserRound } from 'lucide-react';
import { Link, NavLink, Navigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { Brand } from '../components/Brand';
import { activities, attendanceRate, average, formatGrade, notices, periods, student, subjects } from '../features/family/data';
import '../styles/school-portal.css';

const sections = [
  { id: '', title: 'Visão geral', icon: LayoutDashboard },
  { id: 'boletim', title: 'Boletim', icon: BookOpen },
  { id: 'frequencia', title: 'Frequência', icon: CalendarCheck },
  { id: 'atividades', title: 'Atividades', icon: ClipboardList },
  { id: 'comunicados', title: 'Comunicados', icon: Bell },
] as const;
const path = (id: string) => '/portal-aluno' + (id ? '/' + id : '');

export default function FamilyPortal() {
  const { section = '' } = useParams();
  const [term, setTerm] = useState(3);
  const period = periods[term];
  const rate = attendanceRate(period.present, period.absent);
  const mean = average(period.grades);
  const current = sections.find(item => item.id === section);
  if (!current) return <Navigate to="/portal-aluno" replace/>;
  const overview = section === '';
  const grades = <div className="family-grades">{subjects.map((subject, index) => <div className="family-grade" key={subject}>
    <span>{subject}</span><meter aria-label={subject} min={0} max={10} value={period.grades[index]}/><strong>{formatGrade(period.grades[index])}</strong>
  </div>)}</div>;
  return <div className="family-portal">
    <header className="family-header">
      <div className="family-brand"><Brand/><div><strong>Portal do Aluno</strong><small>Aluno e responsáveis</small></div></div>
      <Link className="access-back" to="/portal-escolar"><ArrowLeft size={18}/> Trocar portal</Link>
    </header>
    <div className="family-layout">
      <aside className="family-sidebar">
        <div className="family-student"><span className="family-avatar"><UserRound size={24}/></span><div><strong>{student.name}</strong><small>{student.grade} · {student.group}</small></div></div>
        <nav aria-label="Navegação do aluno">{sections.map(({ id, title, icon: Icon }) => <NavLink key={id} to={path(id)} end={!id}><Icon size={20} aria-hidden="true"/>{title}</NavLink>)}</nav>
      </aside>
      <main id="main" className="family-main">
        <div className="family-demo"><ShieldCheck size={18}/><span><strong>Demonstração</strong> · Os dados deste aluno são fictícios.</span></div>
        <div className="family-heading">
          <div><span className="family-kicker">Ano letivo {student.year}</span><h1>{overview ? 'Olá, família!' : current.title}</h1><p>{overview ? 'Acompanhe de perto cada passo da aprendizagem.' : section === 'boletim' ? 'Consulte as notas por disciplina e bimestre.' : section === 'frequencia' ? 'Acompanhe presenças e faltas registradas.' : section === 'atividades' ? 'Veja as atividades e seus prazos.' : 'Acompanhe os avisos da escola.'}</p></div>
          {(overview || section === 'boletim' || section === 'frequencia') && <label className="family-select">Período<select value={term} onChange={e => setTerm(Number(e.target.value))}>{periods.map((item, index) => <option key={item.label} value={index}>{item.label}</option>)}</select></label>}
        </div>
        {(overview || section === 'frequencia' || section === 'boletim') && <div className="family-stats">
          {(overview || section === 'frequencia') && <article className="family-stat stat-green"><span><CalendarCheck size={19}/> Frequência escolar</span><strong>{rate}%</strong><progress value={rate} max={100} aria-label="Taxa de frequência"/><small>{period.present} presenças de {period.present + period.absent} aulas registradas</small></article>}
          {(overview || section === 'boletim') && <article className="family-stat stat-purple"><span><GraduationCap size={20}/> Média geral</span><strong>{formatGrade(mean)}<small> / 10</small></strong><small>Média simples das {subjects.length} disciplinas no período</small></article>}
          {section === 'frequencia' && <article className="family-stat stat-yellow"><span><CalendarCheck size={19}/> Faltas no período</span><strong>{period.absent}</strong><small>Em {period.present + period.absent} aulas registradas</small></article>}
        </div>}
        {overview && <div className="family-shortcuts">{sections.slice(1).map(({ id, title, icon: Icon }) => <Link key={id} to={path(id)}><span><Icon size={23}/></span><strong>{title}</strong><ArrowRight size={17}/></Link>)}</div>}
        {(overview || section === 'boletim') && <section className="family-panel"><div className="family-panel-title"><h2>Desempenho por disciplina</h2>{overview && <Link to={path('boletim')}>Ver boletim <ArrowRight size={16}/></Link>}</div>{grades}</section>}
        {section === 'boletim' && <section className="family-panel"><h2>Notas do ano letivo</h2><div className="family-table-scroll" tabIndex={0} role="region" aria-label="Tabela de notas"><table><thead><tr><th scope="col">Disciplina</th>{periods.map((p,i)=><th key={p.label} scope="col">{i+1}º bim.</th>)}</tr></thead><tbody>{subjects.map((subject,i)=><tr key={subject}><th scope="row">{subject}</th>{periods.map(p=><td key={p.label}>{formatGrade(p.grades[i])}</td>)}</tr>)}</tbody></table></div></section>}
        {section === 'frequencia' && <section className="family-panel"><h2>Frequência por bimestre</h2><div className="family-attendance-list">{periods.map(p=><div key={p.label}><strong>{p.label}</strong><span>{p.present} presenças · {p.absent} faltas</span><b>{attendanceRate(p.present,p.absent)}%</b></div>)}</div></section>}
        {(overview || section === 'atividades') && <section className="family-panel"><div className="family-panel-title"><h2>{overview ? 'Atividades recentes' : 'Atividades escolares'}</h2>{overview && <Link to={path('atividades')}>Todas <ArrowRight size={16}/></Link>}</div><div className="family-records">{(overview ? activities.slice(0,2) : activities).map(item=><article key={item.title}><span className="family-record-icon"><ClipboardList size={21}/></span><div><small>{item.subject} · {item.date}</small><h3>{item.title}</h3><p>{item.detail}</p></div><span className={'family-status '+(item.status === 'Concluída' ? 'done' : 'pending')}>{item.status}</span></article>)}</div></section>}
        {(overview || section === 'comunicados') && <section className="family-panel"><div className="family-panel-title"><h2>Comunicados</h2>{overview && <Link to={path('comunicados')}>Todos <ArrowRight size={16}/></Link>}</div><div className="family-records">{notices.map(item=><article key={item.title}><span className="family-record-icon"><Bell size={21}/></span><div><small>{item.category} · {item.date}</small><h3>{item.title}</h3><p>{item.detail}</p></div></article>)}</div></section>}
      </main>
    </div>
  </div>;
}
