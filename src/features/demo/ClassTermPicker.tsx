import { ArrowLeft, ArrowRight, CalendarDays, ClipboardCheck } from "lucide-react";
import { Link } from "react-router-dom";
import type { SchoolClass } from "../../shared/academic/types";
import { PageHeading } from "./ui";

export const terms = [1, 2, 3, 4] as const;
export const termNames = ["I Bimestre", "II Bimestre", "III Bimestre", "IV Bimestre"];
export function readTerm(params: URLSearchParams) {
  return terms.find(term => String(term) === params.get("bimestre"));
}
export function classTermUrl(id: string, term?: number) {
  return `/portal/turmas/${encodeURIComponent(id)}${term ? `?bimestre=${term}` : ""}`;
}
export function moduleUrl(path: string, id: string, term?: number) {
  const params = new URLSearchParams({ turma: id, origem: "turma" });
  if (term) params.set("bimestre", String(term));
  return `/portal/${path}?${params}`;
}

export function ClassTermPicker({schoolClass, records = false}: {schoolClass: SchoolClass; records?: boolean}) {
  return <>
    <PageHeading title={schoolClass.name} description={`${schoolClass.grade_level} · ${schoolClass.shift} · Ano letivo ${schoolClass.school_year}`}/>
    <Link className="text-link back-link" to={records ? "/portal/notas" : "/portal/turmas"}><ArrowLeft size={16}/> Escolher outra turma</Link>
    <section className="class-term-picker" aria-labelledby="class-terms-title">
      <div className="class-term-heading">
        <h2 id="class-terms-title">Bimestres</h2>
        <p>Escolha um bimestre para acessar seus módulos.</p>
      </div>
      <div className="class-term-grid">
        {terms.map((term, i) => <Link key={term} className="class-term-card" to={records ? `/portal/notas?turma=${encodeURIComponent(schoolClass.id)}&bimestre=${term}` : classTermUrl(schoolClass.id, term)}>
          <span className="class-term-icon"><CalendarDays size={24} aria-hidden="true"/></span>
          <strong>{termNames[i]}</strong><ArrowRight className="class-term-arrow" size={20} aria-hidden="true"/>
        </Link>)}
      </div>
      <Link className="class-final-card" to={moduleUrl("resultados", schoolClass.id)} aria-label="Resultado final">
        <span className="class-final-icon"><ClipboardCheck size={27} aria-hidden="true"/></span>
        <span><strong>Resultado final</strong><small>Acompanhe os quatro bimestres, a média anual e a situação.</small></span>
        <ArrowRight size={23} aria-hidden="true"/>
      </Link>
    </section>
  </>;
}
