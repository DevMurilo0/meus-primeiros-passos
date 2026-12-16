import {useState} from "react";
import {Modal} from "../../components/Modal";
import {useDemo,demoId} from "./context";
import type {DemoStudent} from "./data";
import {schoolToday,ageOn} from "./birthdays";
import {canonicalGrade,schoolGrades} from "./class-search";
import type {SchoolClass} from "../../shared/academic/types";
export function StudentForm({student,classId,onClose,onSaved,embedded=false}:{student?:DemoStudent;classId?:string;onClose:()=>void;onSaved?:(classId:string)=>void;embedded?:boolean}){
 const {classes,saveStudent}=useDemo();const [error,setError]=useState("");
 const form=<form className="activity-form" onSubmit={e=>{e.preventDefault();const d=new FormData(e.currentTarget);const name=String(d.get("name")).trim();const target=String(d.get("classId"));const birth=String(d.get("birth"));if(ageOn(birth,schoolToday())===null){setError("Informe uma data de nascimento válida, não futura.");return;}if(!name||!classes.some(c=>c.id===target&&(c.active||c.id===student?.classId))){setError("Informe um nome e uma turma válida.");return;}saveStudent({id:student?.id??demoId(),full_name:name,birth_date:birth,classId:target,active:d.get("active")==="on",color:student?.color??"sage"});onSaved?.(target);onClose();}}>
 <label>Nome completo<input name="name" required maxLength={120} defaultValue={student?.full_name}/></label><label>Data de nascimento<input name="birth" type="date" required max={schoolToday()} defaultValue={student?.birth_date??"2019-01-01"}/></label>
 <label>Turma<select name="classId" required defaultValue={student?.classId??classId??classes.find(c=>c.active)?.id??""}><option value="" disabled>Selecione uma turma</option>{classes.filter(c=>c.active||c.id===student?.classId).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="manage-check"><input name="active" type="checkbox" defaultChecked={student?.active??true}/> Matrícula ativa</label>{error&&<p role="alert">{error}</p>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancelar</button><button className="button" type="submit">Salvar aluno</button></div></form>;
 return embedded?form:<Modal title="Cadastrar aluno" onClose={onClose}>{form}</Modal>;
}
export function ClassForm({schoolClass,onClose}:{schoolClass?:SchoolClass;onClose:()=>void}){
 const {classes,saveClass,schoolYear,teachers,links}=useDemo();
 const [error,setError]=useState("");
 const [grade,setGrade]=useState(schoolClass?canonicalGrade(schoolClass.grade_level):"");
 const [shift,setShift]=useState(schoolClass?.shift??"Manhã");
 const [name,setName]=useState(schoolClass?.name??"");
 const [teacherId,setTeacherId]=useState("");
 const generated=grade?`${grade} · ${shift}`:"";
 const activeTeachers=teachers.filter(t=>t.active).sort((a,b)=>a.name.localeCompare(b.name,"pt-BR"));
 const extraGrade=schoolClass&&!schoolGrades.some(g=>g===canonicalGrade(schoolClass.grade_level))?canonicalGrade(schoolClass.grade_level):null;
 return <Modal title={schoolClass?"Editar turma":"Criar turma"} onClose={onClose}>
 <form className="activity-form class-create-form" onSubmit={e=>{
  e.preventDefault();const d=new FormData(e.currentTarget);const finalName=name.trim()||generated;const year=Number(d.get("year"));
  if(!grade||!finalName||(!schoolClass&&!activeTeachers.some(t=>t.id===teacherId))){setError("Selecione a série e o professor responsável.");return;}
  if(classes.some(c=>c.id!==schoolClass?.id&&c.school_year===year&&c.name.toLowerCase()===finalName.toLowerCase())){setError("Já existe uma turma com esse nome no ano letivo. Adicione uma identificação, como A ou B.");return;}
  saveClass({id:schoolClass?.id??demoId(),name:finalName,grade_level:grade,shift,school_year:year,active:d.get("active")==="on"},schoolClass?undefined:teacherId);onClose();
 }}>
 <fieldset className="class-choice-fieldset"><legend>1. Selecione a série</legend><p className="form-help">Clique em uma das opções abaixo.</p>
 <h3>Educação Infantil</h3><div className="grade-choice-grid">{schoolGrades.slice(0,3).map(g=><label key={g} className={grade===g?"class-choice selected":"class-choice"}><input type="radio" name="grade" aria-label={g} required checked={grade===g} value={g} onChange={()=>setGrade(g)}/><span>{g}</span></label>)}</div>
 <h3>Ensino Fundamental</h3><div className="grade-choice-grid">{schoolGrades.slice(3).map(g=><label key={g} className={grade===g?"class-choice selected":"class-choice"}><input type="radio" name="grade" aria-label={g} required checked={grade===g} value={g} onChange={()=>setGrade(g)}/><span>{g}</span></label>)}{extraGrade&&<label className={grade===extraGrade?"class-choice selected":"class-choice"}><input type="radio" name="grade" aria-label={extraGrade} checked={grade===extraGrade} value={extraGrade} onChange={()=>setGrade(extraGrade)}/><span>{extraGrade}</span></label>}</div>
 </fieldset>
 <fieldset className="class-choice-fieldset"><legend>2. Escolha o turno</legend><div className="shift-choice-grid">{[...new Set(["Manhã","Tarde",...(schoolClass?.shift?[schoolClass.shift]:[])])].map(s=><label key={s} className={shift===s?"class-choice selected":"class-choice"}><input type="radio" name="shift" aria-label={s} checked={shift===s} value={s} onChange={()=>setShift(s)}/><span>{s}</span></label>)}</div></fieldset>
 {!schoolClass&&<label>3. Professor responsável<select name="teacher" aria-label="Professor responsável" required value={teacherId} onChange={e=>setTeacherId(e.target.value)}><option value="" disabled>Selecione o professor responsável</option>{activeTeachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select><small className="form-help">{activeTeachers.length?"O professor terá acesso à turma assim que ela for criada.":"Cadastre ou reative um professor na Administração antes de criar a turma."}</small></label>}
 {schoolClass&&<p className="form-help">Professores vinculados: {teachers.filter(t=>(links[schoolClass.id]??[]).includes(t.id)).map(t=>t.name).join(", ")||"Nenhum"}. Os vínculos podem ser alterados na gestão da turma.</p>}
 <label>Ano letivo<input type="number" name="year" min="2020" max="2100" required defaultValue={schoolClass?.school_year??schoolYear}/></label>
 <section className="class-name-preview" aria-label="Resumo da nova turma"><span>Nome da turma</span><strong>{name.trim()||generated||"Selecione uma série"}</strong>{!schoolClass&&teacherId&&<small>Responsável: {activeTeachers.find(t=>t.id===teacherId)?.name}</small>}</section>
 <details className="class-custom-name" open={schoolClass?true:undefined}><summary>Personalizar nome (opcional)</summary><label>Nome da turma<input name="name" aria-label="Nome da turma" maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder={generated||"Ex.: 2º ano A · Manhã"}/><small className="form-help">Use apenas se quiser identificar turmas paralelas, como A ou B.</small></label></details>
 <label className="manage-check"><input type="checkbox" name="active" defaultChecked={schoolClass?.active??true}/> Turma ativa (desmarcar arquiva sem excluir)</label>
 {error&&<p role="alert">{error}</p>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancelar</button><button type="submit" className="button" disabled={!grade||(!schoolClass&&!teacherId)}>Salvar turma</button></div></form></Modal>;
}
