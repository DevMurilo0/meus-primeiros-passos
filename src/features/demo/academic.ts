import {average,parseScore} from "../../shared/academic/utils";
import {gradeKey,subjects,type AttendanceBook,type GradeBook} from "./data";
export const terms=[1,2,3,4] as const;
export function meanOf(grades:GradeBook,id:string,term:number,subject:string){
 const score=grades[gradeKey(id,term,subject)];return score?average(parseScore(score.activity),parseScore(score.exam)):null;
}
export function yearlyMean(grades:GradeBook,id:string,subject:string){
 const values=terms.map(t=>meanOf(grades,id,t,subject));return values.every(v=>v!==null)?values.reduce<number>((sum,v)=>sum+(v??0),0)/4:null;
}
export function subjectRows(grades:GradeBook,id:string){
 return subjects.map(s=>({...s,periods:terms.map(t=>meanOf(grades,id,t,s.id)),final:yearlyMean(grades,id,s.id)}));
}
export function attendanceSummary(book:AttendanceBook,id:string,year?:number,month?:string){
 const records=Object.entries(book).filter(([key])=>key.startsWith(id+":")&&(!year||key.slice(id.length+1).startsWith(year+"-"))&&(!month||key.slice(id.length+1).startsWith(month+"-")));
 const present=records.filter(([,v])=>v==="present").length,absent=records.filter(([,v])=>v==="absent").length,justified=records.filter(([,v])=>v==="justified").length,total=present+absent+justified;
 return {present,absent,justified,total,percent:total?present/total*100:null,referencePercent:total?(present+justified)/total*100:null};
}
export function formatScore(value:number|null){return value===null?"—":value.toFixed(1).replace(".",",");}
export function formatPercent(value:number|null){return value===null?"—":formatScore(value)+"%";}
