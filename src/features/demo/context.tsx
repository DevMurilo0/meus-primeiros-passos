import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import {
  initialActivities,
  classes as initialClasses, students as initialStudents, gradeKey, type DemoStudent,
  makeAttendance,
  makeGrades,
  type AttendanceBook,
  type DemoActivity,
  type GradeBook,
} from "./data";
import type { SchoolClass } from "../../shared/academic/types";
export type DemoTeacher={id:string;name:string;email:string;active:boolean};
const initialTeachers:DemoTeacher[]=[{id:"t1",name:"Marina Oliveira",email:"marina@example.invalid",active:true}];
const initialLinks:Record<string,string[]>={c1:["t1"],c2:["t1"],c3:["t1"]};
export const demoId=()=>crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
function useDemoState() {
  const [classes,setClasses]=useState(()=>initialClasses.map(c=>({...c})));
  const [students,setStudents]=useState(()=>initialStudents.map(s=>({...s})));
  const [teachers,setTeachers]=useState(()=>initialTeachers.map(t=>({...t})));
  const [links,setLinks]=useState(initialLinks);
  const [minimum,setMinimum]=useState(6);
  const [schoolYear,setSchoolYear]=useState(2026);
  const [role,setRole]=useState<"teacher"|"admin"|"master">("teacher");
  const [grades, setGrades] = useState<GradeBook>(makeGrades);
  const [attendance, setAttendance] = useState<AttendanceBook>(makeAttendance);
  const [activities, setActivities] = useState<DemoActivity[]>(() =>
    initialActivities.map((a) => ({ ...a })),
  );
  const [notice,setNoticeText]=useState("");
  const [audit,setAudit]=useState<{id:string;at:string;message:string}[]>([]);
  const [manageStudents,setManageStudents]=useState<Record<string,boolean>>({"c1:t1":true,"c2:t1":true,"c3:t1":true});
  const setNotice=useCallback((message:string)=>{
    setNoticeText(message);
    if(message)setAudit(rows=>[{id:demoId(),at:new Date().toISOString(),message},...rows].slice(0,100));
  },[]);
  const [revision, setRevision] = useState(0);
  function saveStudent(student:DemoStudent){
    setStudents(rows=>rows.some(s=>s.id===student.id)?rows.map(s=>s.id===student.id?student:s):[...rows,student]);
    setGrades(old=>{const next={...old};for(const term of [1,2,3,4])next[gradeKey(student.id,term)]??={activity:"",exam:""};return next;});
    setRevision(v=>v+1);setNotice("Aluno atualizado nesta sessão.");
  }
  function saveClass(schoolClass:SchoolClass){
    setClasses(rows=>rows.some(c=>c.id===schoolClass.id)?rows.map(c=>c.id===schoolClass.id?schoolClass:c):[...rows,schoolClass]);
    setRevision(v=>v+1);setNotice("Turma atualizada nesta sessão.");
  }
  function reset() {
    setClasses(initialClasses.map(c=>({...c})));setStudents(initialStudents.map(s=>({...s})));
    setTeachers(initialTeachers.map(t=>({...t})));setLinks(initialLinks);setManageStudents({"c1:t1":true,"c2:t1":true,"c3:t1":true});setAudit([]);setMinimum(6);setSchoolYear(2026);setRole("teacher");
    setGrades(makeGrades());
    setAttendance(makeAttendance());
    setActivities(initialActivities.map((a) => ({ ...a })));
    setRevision((value) => value + 1);
    setNotice("A demonstração voltou aos dados iniciais.");
  }
  return {
    classes,students,teachers,setTeachers,links,setLinks,audit,manageStudents,setManageStudents,minimum,setMinimum,schoolYear,setSchoolYear,role,setRole,saveStudent,saveClass,
    grades,
    setGrades,
    attendance,
    setAttendance,
    activities,
    setActivities,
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
