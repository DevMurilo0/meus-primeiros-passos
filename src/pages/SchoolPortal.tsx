import { ArrowLeft, ArrowRight, BookOpen, CalendarCheck, ClipboardList, GraduationCap, Users, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Brand } from '../components/Brand';
import { publicAsset } from '../shared/public-assets';
import '../styles/school-portal.css';

export default function SchoolPortal() {
  return <main id="main" className="school-access">
    <header className="access-header"><Link to="/" className="access-back"><ArrowLeft size={18}/> Voltar ao site</Link></header>
    <section className="access-intro">
      <div className="access-brand-stage">
        <img className="access-decoration access-rainbow" src={publicAsset('/assets/decorations/rainbow.webp')} alt="" width="180" height="180"/>
        <div className="access-brand-medallion"><Brand/></div>
        <img className="access-decoration access-kite" src={publicAsset('/assets/decorations/kite.webp')} alt="" width="180" height="180"/>
      </div>
      <h1>Portal <em>Escolar.</em></h1>
      <p>Bem-vindo! Escolha o portal que deseja acessar.</p>
    </section>
    <section className="access-options" aria-label="Escolha seu tipo de acesso">
      <Link to="/portal" className="access-card access-teacher">
        <div className="access-card-top"><span className="access-icon"><GraduationCap size={36} aria-hidden="true"/></span><span className="access-orb" aria-hidden="true"><BookOpen size={68}/></span></div>
        <h2>Portal do Professor</h2>
        <p>Gerencie turmas, notas, frequência e planejamento.</p>
        <ul><li><ClipboardList size={18}/> Turmas, notas e frequência</li><li><CalendarCheck size={18}/> Planejamento e atividades</li></ul>
        <span className="access-action">Entrar como professor <ArrowRight size={20}/></span>
      </Link>
      <Link to="/portal-aluno" className="access-card access-family">
        <div className="access-card-top"><span className="access-icon"><Users size={36} aria-hidden="true"/></span><span className="access-orb" aria-hidden="true"><CalendarCheck size={68}/></span></div>
        <h2>Portal do Aluno</h2>
        <p>Acompanhe notas, faltas, atividades e avisos da escola.</p>
        <ul><li><BookOpen size={18}/> Notas e faltas</li><li><CalendarCheck size={18}/> Atividades e avisos da escola</li></ul>
        <span className="access-action">Entrar como aluno ou responsável <ArrowRight size={20}/></span>
      </Link>
    </section>
    <p className="access-demo"><ShieldCheck size={17}/> {__MPP_REAL__ ? "Acesso restrito às contas autorizadas pela escola." : "Ambiente de demonstração. Não utilize informações reais."}</p>
  </main>;
}
