import {isEarlyEducation} from "./class-search";
import {useState} from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  CheckCheck,
  ChevronRight,
  GraduationCap,
  Plus,
  Users,
  Search,
} from "lucide-react";
import { Illustration } from "../../components/Illustration";
import { useDemo } from "./context";
import { attendanceKey, gradeKey, dateLabel, defaultSubject } from "./data";
import { average, parseScore } from "../../shared/academic/utils";
import {matchesClass} from "./class-search";
import {BirthdayNotice,SubjectSelect} from "./ui";
import {useSchoolToday} from "./birthdays";

export default function Dashboard() {
  const { activities, attendance, grades,classes:allClasses,students:allStudents,currentProfile,role,activeTerm } = useDemo();
  const classes=allClasses.filter(c=>c.active);
  const students=allStudents.filter(s=>s.active&&classes.some(c=>c.id===s.classId));
  const today=useSchoolToday();
  const teacherName=currentProfile?.name.split(" ")[0]??"";
  const present = students.filter(
    (s) => attendance[attendanceKey(s.id, today)] === "present",
  ).length;
  const recorded=students.filter(s=>attendance[attendanceKey(s.id,today)]!==undefined).length;
  const [classQuery,setClassQuery]=useState("");
  const [chosenClass,setChosenClass]=useState("");
  const [term,setTerm]=useState(activeTerm);
  const [subject,setSubject]=useState<string>(defaultSubject);
  const selectedClass=classes.find(c=>c.id===chosenClass);
  const classStudents=students.filter(s=>s.classId===selectedClass?.id);
  const descriptive=isEarlyEducation(selectedClass?.grade_level??"");
  const scores=descriptive?[]:classStudents.map(s=>grades[gradeKey(s.id,term,subject)]).map(g=>g?average(parseScore(g.activity),parseScore(g.exam)):null).filter((g):g is number=>g!==null);
  const mean=scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:null;
  const visibleClasses=classes.filter(c=>matchesClass(c,classQuery));
  return (
    <>
      <div className="dashboard-date">
        <CalendarDays size={15} />
        {new Intl.DateTimeFormat("pt-BR",{dateStyle:"full",timeZone:"UTC"}).format(new Date(today+"T12:00:00Z"))}<span>{activeTerm}º bimestre</span>
      </div>
      <section className="welcome-panel">
        <div>
          <h1>
            Olá{role==="master"?"!":", professora "+teacherName}<span>Vamos fazer um bom dia?</span>
          </h1>
          <p>
            Cada descoberta merece um olhar atento.
            <br />
            Sua rotina de hoje começa aqui.
          </p>
          <Link className="button" to="/portal/notas">
            Registrar frequência <ArrowRight size={17} />
          </Link> <Link className="secondary-button" to="/portal/pendencias">Ver pendências</Link>
        </div>
        <Illustration kind="plant" />
      </section>
      <BirthdayNotice students={students} today={today} to="/portal/alunos?turma=all&aniversarios=hoje"/>
      <section className="white-panel dashboard-classes" aria-label="Minhas turmas">
          <div className="panel-title">
            <h2>Minhas turmas</h2>
            <Link to="/portal/turmas">
              Ver todas <ArrowRight size={15} />
            </Link>
          </div>
          <label className="search-field dashboard-class-search"><Search size={17} aria-hidden="true"/><input aria-label="Pesquisar minhas turmas" placeholder="Buscar turma" value={classQuery} onChange={e=>setClassQuery(e.target.value)}/></label>
          {!visibleClasses.length&&<p className="class-filter-count">Nenhuma turma encontrada.</p>}
          <div className="dashboard-class-list">{visibleClasses.map((c) => {const i=classes.indexOf(c);return (
            <Link
              key={c.id}
              className="class-row dashboard-class-card"
              to={`/portal/turmas/${c.id}`}
            >
              <span
                className={`dashboard-class-art ${["sage", "peach", "lavender"][i%3]}`}
              >
                <Illustration kind={(["plant","book","boat"] as const)[i%3]}/>
              </span>
              <span className="dashboard-class-info">
                <strong>{c.name}</strong>
                <small>
                  {students.filter((s) => s.classId === c.id).length} alunos ·{" "}
                  {c.shift}
                </small>
                <span className="dashboard-class-action">Acompanhar turma <ArrowRight size={16} aria-hidden="true"/></span>
              </span>
            </Link>
          );})}</div>
        </section>
      <div className="stats-grid dashboard-stats">
        {[
          {
            label: "Minhas turmas",
            value: classes.length,
            detail: "Turmas ativas",
            icon: GraduationCap,
            color: "sage",
          },
          {
            label: "Alunos acompanhados",
            value: students.length,
            detail: "Nas turmas ativas",
            icon: Users,
            color: "peach",
          },
          {
            label: "Frequência do dia",
            value: recorded?`${Math.round(present/recorded*100)}%`:"—",
            detail: recorded?`${present} presentes · ${students.length-recorded} sem registro`:"Nenhuma chamada registrada hoje",
            icon: CheckCheck,
            color: "yellow",
          },

        ].map((stat) => (
          <article className="stat" key={stat.label}>
            <span className={`stat-icon ${stat.color}`}>
              <stat.icon size={19} />
            </span>
            <span className="stat-label">{stat.label}</span>
            <strong>{stat.value}</strong>
            <small>{stat.detail}</small>
          </article>
        ))}

      </div>
      <div className="dashboard-grid dashboard-detail-grid">
        <article className="stat class-average-stat">
          <span className="stat-icon lavender"><ChartNoAxesColumnIncreasing size={19}/></span>
          <span className="stat-label">Média por turma</span>
          <label className="filter-field"><span>Turma</span><select aria-label="Turma" value={selectedClass?.id??""} onChange={e=>setChosenClass(e.target.value)}><option value="" disabled>Selecione uma turma</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="filter-field"><span>Bimestre</span><select aria-label="Bimestre" value={term} onChange={e=>setTerm(Number(e.target.value))}>{[1,2,3,4].map(t=><option key={t} value={t}>{t}º bimestre</option>)}</select></label>
          <SubjectSelect value={subject} onChange={setSubject}/>
          <strong aria-live="polite">{mean?.toFixed(1).replace(".",",")??"—"}</strong>
          <small>{!selectedClass?"Selecione uma turma para consultar":descriptive?"Avaliação descritiva":scores.length?`${scores.length} de ${classStudents.length} alunos com notas completas`:"Nenhuma nota completa neste bimestre"}</small>
          {selectedClass&&!descriptive&&<Link className="text-link" to={`/portal/notas?turma=${selectedClass.id}&bimestre=${term}&disciplina=${subject}`}>Ver notas <ArrowRight size={14}/></Link>}
        </article>
        <section className="white-panel agenda-panel">
          <div className="panel-title">
            <h2>Atividades planejadas</h2>
            <Link to="/portal/conteudos">
              Ver agenda <ArrowRight size={15} />
            </Link>
          </div>
          {!activities.some(a=>a.status==="Planejada")&&<p className="dashboard-empty-agenda">Nenhuma atividade planejada. <Link className="text-link" to="/portal/conteudos?nova=1">Planejar atividade</Link></p>}
          {activities
            .filter((a) => a.status === "Planejada")
            .sort((a,b)=>a.date.localeCompare(b.date))
            .slice(0, 3)
            .map((a) => (
              <Link
                key={a.id}
                to={`/portal/conteudos?atividade=${a.id}`}
                className="agenda-item"
              >
                <span className="date-tile">
                  <strong>{a.date.slice(8)}</strong>
                  <small>{dateLabel(a.date).replace(/^\d+\s*(de\s*)?/,"").replace(".","").toUpperCase()}</small>
                </span>
                <span>
                  <strong>{a.title}</strong>
                  <small>
                    {classes.find((c) => c.id === a.classId)?.grade_level} ·{" "}
                    {a.subject}
                  </small>
                </span>
                <ChevronRight size={16} />
              </Link>
            ))}
        </section>
      </div>
      <section className="quick-link-panel">
        <span className="class-icon sage">
          <BookOpen size={25} />
        </span>
        <div>
          <h2>Uma boa ideia merece espaço.</h2>
          <p>Organize conteúdos e planeje as próximas descobertas da turma.</p>
        </div>
        <Link className="secondary-button" to="/portal/conteudos?nova=1">
          Planejar uma atividade <Plus size={17} />
        </Link>
      </section>
    </>
  );
}
