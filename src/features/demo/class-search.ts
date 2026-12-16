import type {SchoolClass} from "../../shared/academic/types";
export const normalizeSearch=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt-BR").trim();
export function matchesClass(c:SchoolClass, query:string, teacherNames:string[]=[]){
 const text=normalizeSearch([c.name,c.grade_level,canonicalGrade(c.grade_level),isEarlyEducation(c.grade_level)?"Educação Infantil":"Ensino Fundamental",c.shift,c.school_year,...teacherNames].join(" "));
 return normalizeSearch(query).split(/\s+/).every(word=>text.includes(word));
}

// Nomenclatura da lista de materiais da unidade Boa Vista; aliases para cadastros existentes.
export const schoolGrades=["Jardim I","Jardim II","Jardim III","1º ano","2º ano","3º ano","4º ano","5º ano"] as const;
export function canonicalGrade(value:string){
 const text=normalizeSearch(value);
 const garden=text.match(/^(?:jardim|infantil)\s+(iii|ii|i|[123])$/);
 if(garden)return "Jardim "+(({ "1":"I","2":"II","3":"III","i":"I","ii":"II","iii":"III"} as Record<string,string>)[garden[1]]??garden[1]);
 const year=text.match(/^([1-5])\s*[º°o]?\s*ano(?:\b|$)/);
 return year?year[1]+"º ano":value.trim();
}
export function isEarlyEducation(value:string){return /infantil|maternal|creche|pre.escola|jardim/i.test(normalizeSearch(value));}
export function matchesGrade(value:string,filter:string){return filter==="all"||(filter==="infantil"?isEarlyEducation(value):filter==="fundamental"?!isEarlyEducation(value):normalizeSearch(canonicalGrade(value))===normalizeSearch(canonicalGrade(filter)));}
export function gradeOptions(classes:SchoolClass[]){return [...new Set([...schoolGrades,...classes.map(c=>canonicalGrade(c.grade_level)).filter(Boolean)])];}
