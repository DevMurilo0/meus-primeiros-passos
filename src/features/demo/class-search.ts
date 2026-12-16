import type {SchoolClass} from "../../shared/academic/types";
export const normalizeSearch=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt-BR").trim();
export function matchesClass(c:SchoolClass, query:string, teacherNames:string[]=[]){
 const text=normalizeSearch([c.name,c.grade_level,c.shift,c.school_year,...teacherNames].join(" "));
 return normalizeSearch(query).split(/\s+/).every(word=>text.includes(word));
}
