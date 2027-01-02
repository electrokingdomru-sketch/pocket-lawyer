import {countDays,deadline,charge,debt,type WorkingCalendar} from "../packages/legal-calculators/explicit.ts";
export const calculatorKinds=["count-days","deadline","charge","debt"] as const;
export type CalculatorKind=typeof calculatorKinds[number];
export type CalculatorFields={
 kind:CalculatorKind;start:string;end:string;days:string;unit:string;bounds:string;countFrom:string;
 weekdays:number[];closed:string;opened:string;principal:string;rate:string;basis:string;cap:string;other:string;payments:string;
};
export type CalculatorField=keyof CalculatorFields|"form";
export type CalculatorIssue={field:CalculatorField;code:"required"|"format"|"choice"|"limit"|"period"|"calendar"|"core"};
export function emptyCalculator(kind:CalculatorKind="count-days"):CalculatorFields{
 return {kind,start:"",end:"",days:"",unit:"",bounds:"",countFrom:"",weekdays:[],closed:"",opened:"",principal:"",rate:"",basis:"",cap:"",other:"",payments:""};
}
type Result=
 |{kind:"count-days";input:Parameters<typeof countDays>[0];result:ReturnType<typeof countDays>}
 |{kind:"deadline";input:Parameters<typeof deadline>[0];result:ReturnType<typeof deadline>}
 |{kind:"charge";input:Parameters<typeof charge>[0];result:ReturnType<typeof charge>}
 |{kind:"debt";input:Parameters<typeof debt>[0];result:ReturnType<typeof debt>};
export type CalculatorOutcome={ok:true;scenario:Result}|{ok:false;issues:CalculatorIssue[]};
const iso=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!s.startsWith("0000");
const decimal=(s:string,places:number)=>new RegExp("^\\d{1,12}([.,]\\d{1,"+places+"})?$").test(s);
const allowed=<T extends string>(value:string,options:readonly T[]):value is T=>options.includes(value as T);
// UI input adapter only. Arithmetic and semantic calendar validation stay in the shared core.
export function calculateScenario(f:CalculatorFields):CalculatorOutcome {
 const issues:CalculatorIssue[]=[];
 const issue=(field:CalculatorField,code:CalculatorIssue["code"])=>{if(!issues.some(x=>x.field===field))issues.push({field,code})};
 const value=(k:Exclude<keyof CalculatorFields,"weekdays">)=>typeof f[k]==="string"?f[k].trim():"";
 const require=(k:Exclude<keyof CalculatorFields,"weekdays">,rule:(s:string)=>boolean,code:CalculatorIssue["code"]="format")=>{
  const s=value(k);if(!s)issue(k,"required");else if(!rule(s))issue(k,code);return s;
 };
 const dayCount=(min:number)=>{
  const s=require("days",s=>/^\d{1,5}$/.test(s));const n=Number(s);
  if(!issues.some(x=>x.field==="days")&&(n<min||n>36500))issue("days","limit");
  return n;
 };
 const money=(k:"principal"|"other"|"cap",optional=false)=>{
  const s=value(k);if(optional&&!s)return undefined;
  if(!s)issue(k,"required");else if(!decimal(s,2))issue(k,"format");return s;
 };
 const list=(k:"closed"|"opened"|"payments",max:number,rule:(s:string)=>boolean)=>{
  const raw=typeof f[k]==="string"?f[k]:"";
  if(raw.length>(k==="payments"?17000:45000)){issue(k,"limit");return [];}
  const values=raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  if(values.length>max){issue(k,"limit");return [];}
  if(values.some(x=>!rule(x)))issue(k,"format");
  return values;
 };
 const failure=():CalculatorOutcome=>({ok:false,issues});
 try{
  if(f.kind==="count-days"||f.kind==="deadline"){
   const start=require("start",iso);
   const unit=require("unit",s=>allowed(s,["calendar","working"] as const),"choice") as "calendar"|"working";
   let calendar:WorkingCalendar|undefined;
   if(unit==="working"){
    const weekdays=Array.isArray(f.weekdays)?[...f.weekdays]:[];
    if(!weekdays.length||weekdays.length>7||new Set(weekdays).size!==weekdays.length||weekdays.some(x=>!Number.isInteger(x)||x<1||x>7))issue("weekdays","choice");
    const closed=list("closed",3660,iso),opened=list("opened",3660,iso);
    const closedSet=new Set(closed);
    if(closedSet.size!==closed.length)issue("closed","calendar");
    if(new Set(opened).size!==opened.length||opened.some(x=>closedSet.has(x)))issue("opened","calendar");
    calendar={weekdays,closed,opened};
   }
   const common={start,unit,...(calendar?{calendar}:{})};
   if(f.kind==="count-days"){
    const end=require("end",iso);
    const bounds=require("bounds",s=>allowed(s,["inclusive","exclusive-start","exclusive-end","exclusive-both"] as const),"choice") as Parameters<typeof countDays>[0]["bounds"];
    if(issues.length)return failure();
    const input={...common,end,bounds};
    return {ok:true,scenario:{kind:f.kind,input,result:countDays(input)}};
   }else{
    const days=dayCount(1),countFrom=require("countFrom",s=>allowed(s,["include-start","after-start"] as const),"choice") as Parameters<typeof deadline>[0]["countFrom"];
    if(issues.length)return failure();
    const input={...common,days,countFrom};
    return {ok:true,scenario:{kind:f.kind,input,result:deadline(input)}};
   }
  }else if(f.kind==="charge"){
   const principal=money("principal")!,cap=money("cap",true),ratePercent=require("rate",s=>decimal(s,4)),days=dayCount(0);
   const rateBasis=require("basis",s=>allowed(s,["daily","annual-365","annual-366"] as const),"choice") as Parameters<typeof charge>[0]["rateBasis"];
   if(issues.length)return failure();
   const input={principal,ratePercent,days,rateBasis,...(cap===undefined?{}:{cap})};
   return {ok:true,scenario:{kind:f.kind,input,result:charge(input)}};
  }else if(f.kind==="debt"){
   const principal=money("principal")!,otherCharge=money("other")!,payments=list("payments",1000,s=>decimal(s,2));
   if(issues.length)return failure();
   const input={principal,otherCharge,payments};
   return {ok:true,scenario:{kind:f.kind,input,result:debt(input)}};
  }
  issue("kind","choice");
 }catch(e){
  // Core refuses invalid Gregorian dates, periods, conflicts, rates and unsupported fields.
  const reason=e instanceof Error?e.message:"";
  if(reason==="Rate too large")issue("rate","limit");
  else if(reason==="Period"||reason==="Period too long for this calendar")issue("form","period");
  else if(reason==="Date")issue("form","calendar");
  else if(reason.includes("calendar")||reason.includes("exception"))issue("form","calendar");
  else issue("form","core");
 }
 return failure();
}
