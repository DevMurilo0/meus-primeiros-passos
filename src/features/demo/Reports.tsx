import {useState} from "react";
import {Printer} from "lucide-react";
import {useDemo} from "./context";
import {type DemoStudent} from "./data";
import {attendanceSummary,formatPercent,formatScore,subjectRows} from "./academic";
import {isEarlyEducation,normalizeSearch} from "./class-search";

export function AttendanceSummaryTable({classId}:{classId:string}){
 const {students,classes,attendance}=useDemo();
 const year=classes.find(c=>c.id===classId)?.school_year;
 const [query,setQuery]=useState(""),[month,setMonth]=useState("");
 const rows=students.filter(s=>s.classId===classId&&s.active&&normalizeSearch(s.full_name).includes(normalizeSearch(query))).map(s=>({s,...attendanceSummary(attendance,s.id,year,month||undefined)}));
 return <><p className="data-caption">Somente chamadas salvas. Dias sem registro não contam como falta.</p><div className="record-search-tools"><label className="filter-field">Pesquisar aluno<input aria-label="Pesquisar aluno na frequência acumulada" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nome do aluno"/></label><label className="filter-field">Mês (opcional)<input aria-label="Mês da frequência acumulada" type="month" value={month} min={year?year+"-01":undefined} max={year?year+"-12":undefined} onChange={e=>setMonth(e.target.value)}/></label>{month&&<button className="secondary-button" onClick={()=>setMonth("")}>Ver ano todo</button>}</div>
 <div className="table-scroll"><table className="accumulated-table"><thead><tr>{["Aluno","Chamadas","Presenças","Faltas","Justificadas","Presença"].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map(row=><tr key={row.s.id}><td>{row.s.full_name}</td><td>{row.total}</td><td>{row.present}</td><td>{row.absent}</td><td>{row.justified}</td><td><strong>{formatPercent(row.percent)}</strong></td></tr>)}</tbody></table></div>{!rows.length&&<p>Nenhum aluno encontrado.</p>}</>;
}

export function ReportContent({student}:{student:DemoStudent}){
 const {grades,attendance,classes,minimum}=useDemo();
 const schoolClass=classes.find(c=>c.id===student.classId);
 const summary=attendanceSummary(attendance,student.id,schoolClass?.school_year);
 const rows=subjectRows(grades,student.id);
 const infant=isEarlyEducation(schoolClass?.grade_level??"");
 const status=(value:number|null)=>!student.active?"Inativo":value===null?"Pendente":value>=minimum?"Na média":"Abaixo da média";
 const print=()=>window.print();
 return <div className="individual-report"><article className="report-sheet">
 <header><p className="report-school">Escola Meus Primeiros Passos</p><h3>Boletim individual</h3><p>Modelo demonstrativo · sem validade escolar</p></header>
 <div className="report-identification"><strong>{student.full_name}</strong><span>{schoolClass?.name} · {schoolClass?.shift}</span><span>Ano letivo: {schoolClass?.school_year} · Matrícula {student.active?"ativa":"inativa"}</span></div>
 {infant?<p>Educação Infantil: avaliação descritiva será implementada posteriormente.</p>:<><div className="table-scroll report-table-wrap"><table className="report-table"><thead><tr>{["Componente curricular","1º bim.","2º bim.","3º bim.","4º bim.","Média anual","Situação"].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map(row=><tr key={row.id}><th scope="row">{row.label}</th>{row.periods.map((v,i)=><td key={i}>{formatScore(v)}</td>)}<td><strong>{formatScore(row.final)}</strong></td><td>{status(row.final)}</td></tr>)}</tbody></table></div><p className="data-caption">Média mínima de referência: {formatScore(minimum)}. — indica nota não registrada; a média anual exige os quatro bimestres.</p></>}
 <h4>Frequência acumulada</h4><div className="report-attendance"><span>Chamadas <strong>{summary.total}</strong></span><span>Presenças <strong>{summary.present}</strong></span><span>Faltas <strong>{summary.absent}</strong></span><span>Justificadas <strong>{summary.justified}</strong></span><span>Presença registrada <strong>{formatPercent(summary.percent)}</strong></span></div>
 <p className="data-caption">Presença = presenças ÷ chamadas registradas. Faltas justificadas são exibidas separadamente. Referência sem faltas justificadas como ausência: {formatPercent(summary.referencePercent)}. A regra oficial da escola precisa ser confirmada.</p>
 </article><div className="modal-actions"><button className="button" onClick={print}><Printer size={17}/> Imprimir / salvar PDF</button></div></div>;
}
