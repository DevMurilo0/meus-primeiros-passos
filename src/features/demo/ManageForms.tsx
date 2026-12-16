import {useState} from "react";
import {Modal} from "../../components/Modal";
import {useDemo,demoId} from "./context";
import type {DemoStudent} from "./data";
import {schoolToday,ageOn} from "./birthdays";
import {canonicalGrade,gradeOptions} from "./class-search";
import type {SchoolClass} from "../../shared/academic/types";
export function StudentForm({student,classId,onClose,onSaved,embedded=false}:{student?:DemoStudent;classId?:string;onClose:()=>void;onSaved?:(classId:string)=>void;embedded?:boolean}){
 const {classes,saveStudent}=useDemo();const [error,setError]=useState("");
 const form=<form className="activity-form" onSubmit={e=>{e.preventDefault();const d=new FormData(e.currentTarget);const name=String(d.get("name")).trim();const target=String(d.get("classId"));const birth=String(d.get("birth"));if(ageOn(birth,schoolToday())===null){setError("Informe uma data de nascimento válida, não futura.");return;}if(!name||!classes.some(c=>c.id===target&&(c.active||c.id===student?.classId))){setError("Informe um nome e uma turma válida.");return;}saveStudent({id:student?.id??demoId(),full_name:name,birth_date:birth,classId:target,active:d.get("active")==="on",color:student?.color??"sage"});onSaved?.(target);onClose();}}>
 <label>Nome completo<input name="name" required maxLength={120} defaultValue={student?.full_name}/></label><label>Data de nascimento<input name="birth" type="date" required max={schoolToday()} defaultValue={student?.birth_date??"2019-01-01"}/></label>
 <label>Turma<select name="classId" required defaultValue={student?.classId??classId??classes.find(c=>c.active)?.id??""}><option value="" disabled>Selecione uma turma</option>{classes.filter(c=>c.active||c.id===student?.classId).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="manage-check"><input name="active" type="checkbox" defaultChecked={student?.active??true}/> Matrícula ativa</label>{error&&<p role="alert">{error}</p>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancelar</button><button className="button" type="submit">Salvar aluno</button></div></form>;
 return embedded?form:<Modal title="Cadastrar aluno" onClose={onClose}>{form}</Modal>;
}
export function ClassForm({schoolClass,onClose}:{schoolClass?:SchoolClass;onClose:()=>void}){
 const {classes,saveClass,schoolYear}=useDemo();
 const [error,setError]=useState("");
 const [grade,setGrade]=useState(schoolClass?canonicalGrade(schoolClass.grade_level):"");
 const [shift,setShift]=useState(schoolClass?.shift??"Manhã");
 const [name,setName]=useState(schoolClass?.name??"");
 const generated=grade?`${grade} · ${shift}`:"";
 const options=gradeOptions(classes);
 return <Modal title={schoolClass?"Editar turma":"Criar turma"} onClose={onClose}>
 <form className="activity-form" onSubmit={e=>{e.preventDefault();const d=new FormData(e.currentTarget);const finalName=name.trim()||generated;const year=Number(d.get("year"));if(!finalName||!grade||classes.some(c=>c.id!==schoolClass?.id&&c.school_year===year&&c.name.toLowerCase()===finalName.toLowerCase())){setError("Selecione uma série e use um nome único por ano letivo.");return;}saveClass({id:schoolClass?.id??demoId(),name:finalName,grade_level:grade,shift,school_year:year,active:d.get("active")==="on"});onClose();}}>
 <label>Etapa / ano<select name="grade" aria-label="Etapa / ano" required value={grade} onChange={e=>setGrade(e.target.value)}><option value="" disabled>Selecione uma série</option><optgroup label="Educação Infantil">{options.filter(g=>/^Jardim|Infantil|Maternal|Creche/i.test(g)).map(g=><option key={g}>{g}</option>)}</optgroup><optgroup label="Ensino Fundamental">{options.filter(g=>!/^Jardim|Infantil|Maternal|Creche/i.test(g)).map(g=><option key={g}>{g}</option>)}</optgroup></select></label>
 <div className="form-columns"><label>Turno<select name="shift" aria-label="Turno" value={shift} onChange={e=>setShift(e.target.value)}>{[...new Set(["Manhã","Tarde",...(schoolClass?.shift?[schoolClass.shift]:[])])].map(s=><option key={s}>{s}</option>)}</select></label><label>Ano letivo<input type="number" name="year" min="2020" max="2100" required defaultValue={schoolClass?.school_year??schoolYear}/></label></div>
 <label>Nome da turma<input name="name" aria-label="Nome da turma" maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder={generated||"Gerado ao selecionar a série"}/><small className="form-help">Opcional. Se deixar em branco, será usado o nome da série e o turno. Acrescente uma letra ou identificação para turmas paralelas.</small></label>
 <label className="manage-check"><input type="checkbox" name="active" defaultChecked={schoolClass?.active??true}/> Turma ativa (desmarcar arquiva sem excluir)</label>
 {error&&<p role="alert">{error}</p>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancelar</button><button type="submit" className="button" disabled={!grade}>Salvar turma</button></div></form></Modal>;
}
