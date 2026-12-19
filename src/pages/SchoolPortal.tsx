import { ArrowLeft, ArrowRight, BookOpen, CalendarCheck, ClipboardList, GraduationCap, Users, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Brand } from '../components/Brand';
import '../styles/school-portal.css';

export default function SchoolPortal() {
  return <main id="main" className="school-access">
    <header className="access-header"><Brand/><Link to="/" className="access-back"><ArrowLeft size={18}/> Voltar ao site</Link></header>
    <section className="access-intro">
      <span className="access-kicker"><GraduationCap size={19}/> Escola Meus Primeiros Passos</span>
      <h1>Portal <em>Escolar.</em></h1>
      <p>Escola e família, juntas em cada descoberta. Escolha seu espaço para continuar.</p>
    </section>
    <section className="access-options" aria-label="Escolha seu tipo de acesso">
      <Link to="/portal" className="access-card access-teacher">
        <span className="access-icon"><BookOpen size={34} aria-hidden="true"/></span>
        <h2>Portal do Professor</h2>
        <p>Organize a rotina escolar e acompanhe a aprendizagem de suas turmas.</p>
        <ul><li><ClipboardList size={18}/> Turmas, notas e frequência</li><li><CalendarCheck size={18}/> Planejamento e atividades</li></ul>
        <span className="access-action">Acessar como professor <ArrowRight size={20}/></span>
      </Link>
      <Link to="/portal-aluno" className="access-card access-family">
        <span className="access-icon"><Users size={35} aria-hidden="true"/></span>
        <h2>Portal do Aluno</h2>
        <p>Um espaço para alunos e responsáveis acompanharem a vida escolar.</p>
        <ul><li><BookOpen size={18}/> Notas e boletim individual</li><li><CalendarCheck size={18}/> Frequência e comunicados</li></ul>
        <span className="access-action">Acessar como aluno ou responsável <ArrowRight size={20}/></span>
      </Link>
    </section>
    <p className="access-demo"><ShieldCheck size={17}/> Ambiente de demonstração. Não utilize informações reais.</p>
  </main>;
}
