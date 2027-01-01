import {useEffect,useRef,useState,type FormEvent} from "react";
import type {AcademicRepository,SchoolSnapshot,Snapshot} from "../academic/repository";
import {belowAttendance,displayScore} from "../academic/records";

export default function SchoolRules({repo,years}:{repo:AcademicRepository;years:Snapshot["academic_years"]}){
 const [year,setYear]=useState("");
 return <section className="white-panel management-panel"><h2>Regras escolares e fechamento</h2>
 <label className="real-field">Ano letivo<select value={year} onChange={e=>setYear(e.target.value)}><option value="">Selecione</option>{years.map(y=><option key={y.id} value={y.id}>{y.year}</option>)}</select></label>
 {year&&<YearRules key={year} repo={repo} year={year}/>}</section>;
}
function YearRules({repo,year}:{repo:AcademicRepository;year:string}){
 const [data,setData]=useState<SchoolSnapshot|null>(null),[err,setErr]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
 const [activity,setActivity]=useState("50"),[minimum,setMinimum]=useState("6"),[attendance,setAttendance]=useState("75"),[recovery,setRecovery]=useState<"higher"|"replace">("higher"),[justified,setJustified]=useState(true),[annualRule,setAnnualRule]=useState(""),[reason,setReason]=useState("");
 const active=useRef(true),operation=useRef(false);
 async function load(){
  const next=await repo.schoolRules(year);if(!active.current)return;
  setData(next);const r=next.rules[0];setActivity(String(r?r.activity_weight*100:50));setMinimum(String(r?.grade_minimum??6));setAttendance(String(r?.attendance_minimum??75));setRecovery(r?.recovery_mode??"higher");setJustified(r?.justified_counts_present??true);
  setAnnualRule(v=>next.rules.some(r=>r.id===v)?v:"");
 }
 useEffect(()=>{active.current=true;load().catch(e=>{if(active.current)setErr(e.message);});return()=>{active.current=false;}; // session/year keyed
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[repo,year]);
 async function mutate(fn:()=>Promise<unknown>,success:string){
  if(operation.current)return;operation.current=true;setBusy(true);setErr("");setNotice("");
  try{await fn();if(active.current){setNotice(success);await load();}}
  catch(e){if(active.current)setErr(e instanceof Error?e.message:"Falha. Recarregue antes de tentar novamente.");}
  finally{operation.current=false;if(active.current)setBusy(false);}
 }
 if(!data)return <p role={err?"alert":"status"}>{err||"Carregando regras…"}</p>;
 function save(e:FormEvent){e.preventDefault();if(!data)return;const weight=Number(activity)/100;
  void mutate(()=>repo.saveSchoolRule({y:year,expected:data.version,activity:weight,exam:(100-Number(activity))/100,minimum:Number(minimum),attendance:Number(attendance),recovery,justified,request:crypto.randomUUID()}),"Nova versão aprovada; histórico mantido.");}
 return <>
 <form className="real-form" onSubmit={save}><h3>Configuração versionada</h3><p>{data.rules.length?"Versão atual: "+data.rules[0].version:"Valores iniciais propostos por Murilo. Salve para ativar a regra."} Bimestres já vinculados mantêm sua versão.</p>
 <div className="real-form-grid">
 <label className="real-field">Peso da atividade (%)<input type="number" min="1" max="99" step="1" disabled={busy} required value={activity} onChange={e=>setActivity(e.target.value)}/></label>
 <label className="real-field">Peso da avaliação (%)<input readOnly value={100-Number(activity)}/></label>
 <label className="real-field">Média mínima<input type="number" min="0" max="10" step="any" disabled={busy} required value={minimum} onChange={e=>setMinimum(e.target.value)}/></label>
 <label className="real-field">Frequência mínima (%)<input type="number" min="0" max="100" step="any" disabled={busy} required value={attendance} onChange={e=>setAttendance(e.target.value)}/></label>
 <label className="real-field">Recuperação<select disabled={busy} value={recovery} onChange={e=>setRecovery(e.target.value as typeof recovery)}><option value="higher">Manter a maior nota</option><option value="replace">Substituir pela recuperação</option></select></label>
 <label className="manage-check"><input type="checkbox" disabled={busy} checked={justified} onChange={e=>setJustified(e.target.checked)}/> Justificada conta como presença</label></div>
 <button className="button" disabled={busy}>Salvar nova versão</button></form>
 {notice&&<p role="status">{notice}</p>}{err&&<p role="alert">{err}</p>}
 <button className="secondary-button" disabled={busy} onClick={()=>void mutate(load,"Dados atualizados.")}>Atualizar</button>
 <h3>Chamadas aguardando finalização</h3>{!data.calls.length&&<p>Nenhuma chamada pendente.</p>}{data.calls.map(c=><div className="manage-row" key={c.id}><span>{c.name} · {c.session_date}</span><button className="secondary-button" disabled={busy} onClick={()=>{if(window.confirm("Finalizar esta chamada?"))void mutate(()=>repo.finalizeSchoolCall(c.id,c.version,crypto.randomUUID()),"Chamada finalizada.");}}>Finalizar</button></div>)}
 <h3>Chamadas finalizadas em bimestres abertos</h3>{!data.finalized_calls.length&&<p>Nenhuma chamada elegível para reabertura.</p>}{data.finalized_calls.map(c=><div className="manage-row" key={c.id}><span>{c.name} · {c.session_date}</span><button className="secondary-button" disabled={busy} onClick={()=>{const why=window.prompt("Motivo da reabertura da chamada");if(why?.trim())void mutate(()=>repo.reopenSchoolCall(c.id,c.version,why,crypto.randomUUID()),"Chamada reaberta.");}}>Reabrir chamada</button></div>)}
 <h3>Bimestres</h3><label className="real-field">Motivo da reabertura<input disabled={busy} maxLength={1000} value={reason} onChange={e=>setReason(e.target.value)}/></label>
 {data.terms.map(t=><div className="manage-row" key={t.id}><div><strong>{t.number}º bimestre</strong><p>{t.published_at?"Publicado":t.status==="closed"?"Fechado":t.status==="open"?"Aberto":"Rascunho"} · {t.rule_id?"Regra v"+(data.rules.find(r=>r.id===t.rule_id)?.version??"—"):"Sem versão vinculada"} · {t.ends_on}</p></div><div className="manage-inline">
 {t.status==="open"&&<button className="secondary-button" disabled={busy} onClick={()=>{if(window.confirm("Fechar todo este bimestre? Notas incompletas não serão publicadas."))void mutate(()=>repo.schoolTermAction(t.id,t.updated_at,"close",null,crypto.randomUUID()),"Bimestre fechado.");}}>Fechar</button>}
 {t.status==="closed"&&!t.published_at&&<button className="button" disabled={busy} onClick={()=>{if(window.confirm("Publicar todas as notas completas deste bimestre?"))void mutate(()=>repo.schoolTermAction(t.id,t.updated_at,"publish",null,crypto.randomUUID()),"Bimestre publicado.");}}>Publicar</button>}
 {t.status==="closed"&&<button className="secondary-button" disabled={busy||!reason.trim()} onClick={()=>{if(window.confirm("Reabrir e ocultar as notas e resultados anuais até nova publicação?"))void mutate(()=>repo.schoolTermAction(t.id,t.updated_at,"reopen",reason,crypto.randomUUID()),"Bimestre reaberto.");}}>Reabrir</button>}</div></div>)}
 <h3>Recuperações dos bimestres abertos</h3>{!data.recoveries.length&&<p>Nenhum registro elegível.</p>}{data.recoveries.map(g=><div className="manage-row" key={g.id}><div><strong>{g.full_name} · {g.label} · {g.number}º bimestre</strong><p>Original {displayScore(g.original_score)} · Recuperação {displayScore(g.recovery_score)}</p></div><div className="manage-inline"><button className="secondary-button" disabled={busy} onClick={()=>{const raw=window.prompt("Nota da recuperação (0 a 10)",g.recovery_score==null?"":String(g.recovery_score));if(raw===null||!raw.trim())return;const value=Number(raw);if(!Number.isFinite(value)||value<0||value>10){setErr("Nota inválida.");return;}void mutate(()=>repo.saveRecovery(g.id,g.version,value,crypto.randomUUID()),"Recuperação registrada.");}}>Registrar / corrigir</button>{g.recovery_score!=null&&<button className="secondary-button" disabled={busy} onClick={()=>{if(window.confirm("Anular recuperação para corrigir a nota original? O histórico será preservado."))void mutate(()=>repo.saveRecovery(g.id,g.version,null,crypto.randomUUID()),"Recuperação anulada com histórico.");}}>Anular recuperação</button>}</div></div>)}
 <h3>Alertas de frequência</h3>{!data.frequency.some(f=>belowAttendance(f.percentage,f.minimum))&&<p>Nenhum alerta nos registros finalizados com regra configurada.</p>}{data.frequency.filter(f=>belowAttendance(f.percentage,f.minimum)).map(f=><p key={f.student_id+f.term_id}>{f.full_name} · {f.number}º bimestre · {f.percentage.toFixed(1)}% (mínimo {f.minimum}%)</p>)}
 <h3>Resultado anual por disciplina</h3><p>Exige quatro bimestres publicados, notas completas e frequência registrada. Escolha a versão dos critérios anuais.</p>
 <label className="real-field">Versão da regra anual<select disabled={busy} value={annualRule} onChange={e=>setAnnualRule(e.target.value)}><option value="">Selecione</option>{data.rules.map(r=><option key={r.id} value={r.id}>Versão {r.version} · média {r.grade_minimum} · frequência {r.attendance_minimum}%</option>)}</select></label>
 {data.annual.map(a=><div className="manage-row" key={a.student_id+a.subject_id}><div><strong>{a.full_name} · {a.label}</strong><p>{a.publication_state==="published"?displayScore(a.final_score)+" · "+a.outcome+(a.attendance_percentage==null?"":" · "+a.attendance_percentage.toFixed(1)+"% de presença"):"— Aguardando publicação"}</p></div>{a.publication_state!=="published"&&<button className="secondary-button" disabled={busy||!annualRule||data.terms.filter(t=>t.published_at).length!==4} onClick={()=>{if(window.confirm("Calcular e publicar este resultado anual?"))void mutate(()=>repo.publishSchoolAnnual({pupil:a.student_id,y:year,sub:a.subject_id,rule:annualRule,expected:a.version,request:crypto.randomUUID()}),"Resultado anual publicado.");}}>Calcular e publicar</button>}</div>)}
 </>;
}
