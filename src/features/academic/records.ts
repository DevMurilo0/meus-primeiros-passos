export type Grade = { id?:string; recovery_score?:number|null; original_score?:number|null; term_score?:number|null; enrollment_id:string; class_subject_id:string; activity_score:number|null; exam_score:number|null; version:number; publication_state:string };
export type GradeChange = Pick<Grade,"enrollment_id"|"activity_score"|"exam_score"> & {expected_version:number};
export type AttendanceStatus = "present"|"absent"|"justified";
export type AttendanceRow = {enrollment_id:string;full_name:string;call_number:number|null;status:AttendanceStatus|null;reason:string|null};
export type AttendanceDay = {version:number;status:"missing"|"draft"|"finalized";editable:boolean;rows:AttendanceRow[]};
export type AttendanceChange = Pick<AttendanceRow,"enrollment_id"|"reason"> & {status:AttendanceStatus};
export type PlanFields = {class_subject_id:string|null;plan_date:string;title:string;kind:string;duration_minutes:number|null;description:string|null;objectives:string|null;materials:string|null;procedure:string|null;assessment:string|null;homework:string|null;notes:string|null;outcome:string|null;status:"planned"|"completed"};
export type Plan = PlanFields & {id:string;version:number;own:boolean};
export type Records = {
 numeric:boolean;editable:boolean;rule?:{grade_minimum:number;attendance_minimum:number;activity_weight:number;exam_weight:number;recovery_mode:string}|null;
 subjects:{id:string;subject_id:string;label:string}[];
 roster:{id:string;student_id:string;full_name:string;registration_number:string|null;birth_date:string;starts_on:string;ends_on:string;call_number:number|null}[];
 grades:Grade[];eligible:{enrollment_id:string;class_subject_id:string}[];
 attendance:{enrollment_id:string;session_date:string;session_status:string;status:AttendanceStatus;counts_as_presence?:boolean}[];
 notes:{enrollment_id:string;category:string;body:string;created_at:string}[];
 annual:{student_id:string;subject_id:string;final_score:number|null;outcome:string|null;attendance_percentage?:number|null;publication_state:string}[];
 plans:Plan[];
 tasks:{id:string;title:string;instructions:string;due_on:string;publication_state:string}[];
 calendar:{id:string;title:string;type:string;starts_on:string;ends_on:string;publication_state:string}[];
};
export function fillPending(rows:AttendanceRow[]):AttendanceRow[]{return rows.map(r=>r.status===null?{...r,status:"present",reason:null}:r);}
export function attendanceChanges(rows:AttendanceRow[]):AttendanceChange[]{
 return rows.map(r=>{if(!r.status||r.status==="justified"&&!r.reason?.trim())throw new Error("Preencha todos os registros e justificativas.");return {enrollment_id:r.enrollment_id,status:r.status,reason:r.status==="justified"?r.reason:null};});
}
export function score(value:string):number|null{
 if(value.trim()==="")return null;
 const n=Number(value);if(!Number.isFinite(n)||n<0||n>10)throw new Error("Nota deve estar entre 0 e 10.");return n;
}
export const displayScore=(value:number|null|undefined)=>value==null?"—":String(value);
export function finalizedSummary(rows:Records["attendance"]){
 const valid=rows.filter(r=>r.session_status==="finalized");
 const present=valid.filter(r=>r.status==="present").length;
 return {present,absent:valid.filter(r=>r.status==="absent").length,justified:valid.filter(r=>r.status==="justified").length,percentage:valid.length?100*valid.filter(r=>r.counts_as_presence??(r.status!=="absent")).length/valid.length:null};
}

export const belowAttendance=(percentage:number|null,minimum:number|null|undefined)=>percentage!==null&&minimum!=null&&percentage<minimum;
