import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import {
  initialActivities, DEMO_DATE, FIRST_TERM_DATE,
  classes as initialClasses, students as initialStudents, gradeKey, subjects, type DemoStudent,
  makeAttendance,
  makeGrades,
  type AttendanceBook,
  type DemoActivity,
  type GradeBook,
} from "./data";
import type { SchoolClass } from "../../shared/academic/types";
import {demoAccounts, demoPassword, getDemoAccount, readDemoSession, writeDemoSession} from "./accounts";
export type DemoTeacher={id:string;name:string;email:string;active:boolean};
const initialTeachers:DemoTeacher[]=demoAccounts.filter(a=>a.role==="teacher").map(a=>({id:a.id,name:a.name,email:a.email,active:true}));
const initialLinks:Record<string,string[]>={c1:["t1"],c2:["t2"],c3:["t3"]};
export const demoId=()=>crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
function useDemoState() {
  const [classes,setClasses]=useState(()=>initialClasses.map(c=>({...c})));
  const [students,setStudents]=useState(()=>initialStudents.map(s=>({...s})));
  const [teachers,setTeachers]=useState(()=>initialTeachers.map(t=>({...t})));
  const [links,setLinks]=useState(initialLinks);
  const [minimum,setMinimum]=useState(6);
  const [schoolYear,setSchoolYear]=useState(2026);
  const [accountId,setAccountId]=useState<string|null>(readDemoSession);
  const account=getDemoAccount(accountId);
  const role=account?.role??"teacher";
  const activeTerm=account?.id==="t3"?1:4;
  const referenceDate=activeTerm===1?FIRST_TERM_DATE:DEMO_DATE;
  const currentProfile=account ? (teachers.find(t=>t.id===account.id)??account) : null;
  const allowedClass=(id:string)=>role==="master"||Boolean(account&&links[id]?.includes(account.id));
  function signIn(id:string){const a=getDemoAccount(id);if(!a||(a.role==="teacher"&&!teachers.some(t=>t.id===id&&t.active)))return false;setAccountId(id);writeDemoSession(id);return true;}
  function signInCredentials(email:string,password:string){const a=demoAccounts.find(x=>x.email===email.trim().toLowerCase());return Boolean(a&&password===demoPassword&&signIn(a.id));}
  function signOut(){setAccountId(null);writeDemoSession(null);setNoticeText("");}
  const [grades, setGrades] = useState<GradeBook>(makeGrades);
  const [attendance, setAttendance] = useState<AttendanceBook>(makeAttendance);
  const [profiles,setProfiles]=useState<Record<string,{guardian:string;contact:string;notes:string;needs:string}>>({});
  const [attendanceNotes, setAttendanceNotes] = useState<Record<string, string>>({});
  const [activities, setActivities] = useState<DemoActivity[]>(() =>
    initialActivities.map((a) => ({ ...a })),
  );
  const [notice,setNoticeText]=useState("");
  const [audit,setAudit]=useState<{id:string;at:string;message:string}[]>([]);
  const [manageStudents,setManageStudents]=useState<Record<string,boolean>>({"c1:t1":true,"c2:t2":true,"c3:t3":true});
  const setNotice=useCallback((message:string)=>{
    setNoticeText(message);
    if(message)setAudit(rows=>[{id:demoId(),at:new Date().toISOString(),message},...rows].slice(0,100));
  },[]);
  const [revision, setRevision] = useState(0);
  function saveStudent(student:DemoStudent){
    if(!allowedClass(student.classId)|| (students.some(s=>s.id===student.id&&!allowedClass(s.classId))))return;
    setStudents(rows=>rows.some(s=>s.id===student.id)?rows.map(s=>s.id===student.id?student:s):[...rows,student]);
    setGrades(old=>{const next={...old};for(const subject of subjects)for(const term of [1,2,3,4])next[gradeKey(student.id,term,subject.id)]??={activity:"",exam:""};return next;});
    setRevision(v=>v+1);setNotice("Aluno atualizado nesta sessão.");
  }
  function saveClass(schoolClass:SchoolClass,responsibleId?:string){
    if(role!=="master"||(responsibleId&&!teachers.some(t=>t.id===responsibleId&&t.active)))return;
    if(responsibleId){setLinks(old=>({...old,[schoolClass.id]:[responsibleId,...(old[schoolClass.id]??[]).filter(id=>id!==responsibleId)]}));setManageStudents(old=>({...old,[`${schoolClass.id}:${responsibleId}`]:old[`${schoolClass.id}:${responsibleId}`]??false}));}
    setClasses(rows=>rows.some(c=>c.id===schoolClass.id)?rows.map(c=>c.id===schoolClass.id?schoolClass:c):[...rows,schoolClass]);
    setRevision(v=>v+1);setNotice("Turma atualizada nesta sessão.");
  }
  function reset() {
    setClasses(initialClasses.map(c=>({...c})));setStudents(initialStudents.map(s=>({...s})));
    setTeachers(initialTeachers.map(t=>({...t})));setLinks(initialLinks);setManageStudents({"c1:t1":true,"c2:t2":true,"c3:t3":true});setAudit([]);setMinimum(6);setSchoolYear(2026);
    setGrades(makeGrades());
    setAttendance(makeAttendance());
    setAttendanceNotes({});setProfiles({});
    setActivities(initialActivities.map((a) => ({ ...a })));
    setRevision((value) => value + 1);
    setNotice("A demonstração voltou aos dados iniciais.");
  }
  return {
    classes:classes.filter(c=>allowedClass(c.id)),students:students.filter(s=>allowedClass(s.classId)),teachers,setTeachers,links,setLinks,audit,manageStudents,setManageStudents,minimum,setMinimum,schoolYear,setSchoolYear,role,account,currentProfile,activeTerm,referenceDate,signIn,signInCredentials,signOut,saveStudent,saveClass,
    profiles,setProfiles,grades,
    setGrades,
    attendance,
    setAttendance,
    attendanceNotes,
    setAttendanceNotes,
    activities:activities.filter(a=>allowedClass(a.classId)),
    setActivities:(next:DemoActivity[])=>setActivities(old=>[...old.filter(a=>!allowedClass(a.classId)),...next.filter(a=>allowedClass(a.classId))]),
    notice,
    revision,
    setNotice,
    reset,
  };
}
const DemoContext = createContext<ReturnType<typeof useDemoState> | null>(null);
export function DemoProvider({ children }: { children: ReactNode }) {
  const state = useDemoState();
  return <DemoContext.Provider value={state}>{children}</DemoContext.Provider>;
}
export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("Demonstração indisponível");
  return ctx;
}
