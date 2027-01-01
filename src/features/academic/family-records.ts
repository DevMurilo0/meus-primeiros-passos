export type FamilyRole="guardian"|"student";
export type FamilyStudent={id:string;full_name:string};
export type FamilyTerm={id:string;number:number;starts_on:string;ends_on:string};
export type FamilyEnrollment={id:string;class_name:string;grade_label:string;evaluation_mode:"numeric"|"descriptive";starts_on:string;ends_on:string};
export type FamilyGrade={enrollment_id:string;term_id:string;subject_id:string;subject:string;class_name:string;activity_score:number|null;exam_score:number|null;recovery_score?:number|null;term_score?:number|null};
export type FamilyAttendance={enrollment_id:string;term_id:string;session_date:string;class_name:string;status:"present"|"absent"|"justified";counts_as_presence?:boolean};
export type FamilyAnnual={subject_id:string;subject:string;final_score:number|null;outcome:string|null;attendance_percentage?:number|null};
export type FamilyTask={id:string;enrollment_id:string;term_id:string;subject:string|null;class_name:string;title:string;instructions:string;due_on:string;status:"pending"|"completed"|null};
export type FamilyNotice={id:string;title:string;body:string;category:string;published_at:string};
export type FamilyEvent={id:string;title:string;description:string|null;type:"school_day"|"holiday"|"event";starts_on:string;ends_on:string;term_id:string|null};
export type FamilySummary={student_id:string;year:number;enrollments:FamilyEnrollment[];terms:FamilyTerm[];grades:FamilyGrade[];attendance:FamilyAttendance[];annual:FamilyAnnual[];tasks:FamilyTask[];notices:FamilyNotice[];calendar:FamilyEvent[]};
export const singleLinkedStudent=(students:FamilyStudent[])=>students.length===1?students[0].id:null;
export function selectedLinkedStudent(students:FamilyStudent[],id:string|null){return students.find(s=>s.id===id)??null;}
export function familyPeriod<T extends {term_id:string}>(rows:T[],term:string){return term?rows.filter(r=>r.term_id===term):rows;}
export function familyFrequency(rows:FamilyAttendance[]){
 const present=rows.filter(r=>r.status==="present").length,absent=rows.filter(r=>r.status==="absent").length,justified=rows.filter(r=>r.status==="justified").length;
 const total=present+absent+justified;
 return {present,absent,justified,total,rate:total?rows.filter(r=>r.counts_as_presence??r.status!=="absent").length/total*100:null};
}
export const familyScore=(score:number|null|undefined)=>score==null?"—":String(score).replace(".",",");
export const familyDate=(date:string)=>date.slice(0,10).split("-").reverse().join("/");
