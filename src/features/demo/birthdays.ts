import {useEffect,useState} from "react";

// Dia civil da escola, independente da data de referência dos cenários acadêmicos.
const formatter=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Recife",year:"numeric",month:"2-digit",day:"2-digit"});
export function schoolToday(now=new Date()){
 const parts=formatter.formatToParts(now);
 const get=(type:string)=>parts.find(p=>p.type===type)?.value??"";
 return [get("year"),get("month"),get("day")].join("-");
}
export function ageOn(birth:string,today:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(birth)||birth>today)return null;
 const date=new Date(birth+"T00:00:00Z");
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==birth)return null;
 return Number(today.slice(0,4))-Number(birth.slice(0,4))-(today.slice(5)<birth.slice(5)?1:0);
}
export function isBirthday(birth:string,today:string){
 return ageOn(birth,today)!==null&&birth.slice(5)===today.slice(5);
}
export function isBirthdayMonth(birth:string,today:string){
 return ageOn(birth,today)!==null&&birth.slice(5,7)===today.slice(5,7);
}
export function ageLabel(birth:string,today:string){
 const age=ageOn(birth,today);return age===null?"Idade não informada":`${age} ${age===1?"ano":"anos"}`;
}
export function birthLabel(birth:string){return /^\d{4}-\d{2}-\d{2}$/.test(birth)?birth.split("-").reverse().join("/"):"Não informado";}
export function useSchoolToday(){
 const [today,setToday]=useState(()=>schoolToday());
 useEffect(()=>{const refresh=()=>setToday(schoolToday());const timer=window.setInterval(refresh,30000);window.addEventListener("focus",refresh);document.addEventListener("visibilitychange",refresh);return()=>{window.clearInterval(timer);window.removeEventListener("focus",refresh);document.removeEventListener("visibilitychange",refresh);};},[]);
 return today;
}
