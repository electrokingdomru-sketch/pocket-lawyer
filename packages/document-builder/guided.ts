/** Pure local draft builder. User statements are not verified facts or legal advice. */
export const draftKinds = ["Претензия","Жалоба","Заявление","Обращение","Требование об оплате"] as const;
export type DraftKind = typeof draftKinds[number];
export type DraftFields = {
  kind:DraftKind; to:string; toContact:string; from:string; fromContact:string;
  subject:string; date:string; draftedOn:string; priorDate:string; priorDetails:string;
  facts:string; evidenceStatus:string; evidence:string; request:string; deadline:string;
  price:string; complex:string; amount:string; dueDate:string; reference:string; basis:string; assumptions:string; attach:string;
};
export type DraftField = keyof DraftFields;
export type DraftIssue = {field:DraftField; step:0|1|2; code:"required"|"invalid"|"length"|"chronology"|"future"|"positive"|"choice"};
export const draftSteps: Record<DraftField,0|1|2> = {
 kind:0,to:0,toContact:0,from:0,fromContact:0,subject:1,date:1,draftedOn:1,priorDate:1,priorDetails:1,
 facts:1,evidenceStatus:1,evidence:1,request:2,deadline:2,price:2,complex:2,amount:2,dueDate:1,reference:1,basis:2,assumptions:2,attach:2
};
export function emptyDraft(today:string):DraftFields {
 return {kind:"Претензия",to:"",toContact:"",from:"",fromContact:"",subject:"",date:"",draftedOn:today,priorDate:"",priorDetails:"",facts:"",evidenceStatus:"",evidence:"",request:"",deadline:"",price:"",complex:"",amount:"",dueDate:"",reference:"",basis:"",assumptions:"",attach:""};
}
const multiline=new Set<DraftField>(["facts","evidence","priorDetails","request","complex","basis","assumptions","attach"]);
const dates=new Set<DraftField>(["date","draftedOn","priorDate","deadline","dueDate"]);
const amounts=new Set<DraftField>(["price","amount"]);
const requiredBase:DraftField[]=["kind","to","toContact","from","fromContact","subject","date","draftedOn","facts","evidenceStatus","request"];
const clean=(s:string)=>s.replace(/\r\n?/g,"\n").trim();
const meaningful=(s:string)=>/[\p{L}\p{N}]/u.test(s);
function iso(s:string):boolean {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||s<"1900-01-01"||s>"9999-12-31")return false;
 try{return new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s}catch{return false}
}
export function parseRubles(s:string):bigint|null{
 if(!/^\d{1,12}([.,]\d{1,2})?$/.test(s))return null;
 const [r,k=""]=s.replace(",",".").split(".");
 const n=BigInt(r)*100n+BigInt(k.padEnd(2,"0")||"0");
 return n>0n?n:null;
}
export function validateDraft(input:DraftFields,today:string):DraftIssue[]{
 const issues:DraftIssue[]=[];
 const issue=(field:DraftField,code:DraftIssue["code"])=>{if(!issues.some(x=>x.field===field))issues.push({field,step:draftSteps[field],code})};
 const f=Object.fromEntries(Object.keys(draftSteps).map(k=>[k,typeof input?.[k as DraftField]==="string"?clean(input[k as DraftField]):""])) as DraftFields;
 const required=new Set(requiredBase);
 if(f.kind==="Претензия")required.add("price");
 if(f.kind==="Требование об оплате"){required.add("amount");required.add("dueDate");required.add("reference");}
 if(f.priorDate||f.priorDetails){required.add("priorDate");required.add("priorDetails")}
 if(f.evidenceStatus==="documents")required.add("evidence");
 for(const k of Object.keys(draftSteps) as DraftField[]){
  const s=f[k];
  const raw=typeof input?.[k]==="string"?input[k]:"";
  if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069\ufffe\uffff\ud800-\udfff]/u.test(raw)){issue(k,"invalid");continue;}
  if(required.has(k)&&!s){issue(k,"required");continue;}
  if(!s)continue;
  if(s.length>(multiline.has(k)?5000:250)){issue(k,"length");continue;}
  if(!multiline.has(k)&&s.includes("\n")){issue(k,"invalid");continue;}
  if(dates.has(k)){if(!iso(s))issue(k,"invalid");}
  else if(amounts.has(k)){if(parseRubles(s)===null)issue(k,"positive");}
  else if(!meaningful(s))issue(k,"invalid");
 }
 if(!draftKinds.includes(f.kind))issue("kind","choice");
 if(!["documents","statement","unknown"].includes(f.evidenceStatus))issue("evidenceStatus","choice");
 if(!iso(today))issue("draftedOn","invalid");
 for(const k of ["date","draftedOn","priorDate"] as const)if(iso(f[k])&&iso(today)&&f[k]>today)issue(k,"future");
 if(iso(f.date)&&iso(f.draftedOn)&&f.date>f.draftedOn)issue("draftedOn","chronology");
 if(iso(f.priorDate)&&iso(f.date)&&f.priorDate<f.date)issue("priorDate","chronology");
 if(iso(f.priorDate)&&iso(f.draftedOn)&&f.priorDate>f.draftedOn)issue("priorDate","chronology");
 if(iso(f.dueDate)&&iso(f.date)&&f.dueDate<f.date)issue("dueDate","chronology");
 if(iso(f.deadline)&&iso(f.draftedOn)&&f.deadline<f.draftedOn)issue("deadline","chronology");
 if(f.kind==="Требование об оплате"&&iso(f.dueDate)&&iso(f.draftedOn)&&f.dueDate>=f.draftedOn)issue("dueDate","chronology");
 return issues;
}
const fmtDate=(s:string)=>s.split("-").reverse().join(".");
const fmtMoney=(s:string)=>{
 const n=parseRubles(s)!;return (n/100n).toString()+","+String(n%100n).padStart(2,"0")+" ₽";
};
export function makeGuidedDraft(input:DraftFields,today:string):{text:string;warnings:string[]} {
 if(validateDraft(input,today).length)throw Error("Invalid draft fields");
 const f=Object.fromEntries(Object.entries(input).map(([k,v])=>[k,clean(v)])) as DraftFields;
 const evidence=f.evidenceStatus==="documents"?"Документы перечислены заявителем, содержание не проверено.":f.evidenceStatus==="statement"?"Со слов заявителя; документальное подтверждение не представлено.":"Наличие доказательств не установлено.";
 const warnings=[
  "Это неподписанный черновик. Обстоятельства, полномочия адресата, суммы и сроки не проверены.",
  "Правовое основание и применимость норм не установлены. Автоматический подбор статей не выполнялся.",
  "Проверьте комплект приложений, порядок и срок подачи; сервис ничего не отправляет.",
  ...(f.evidenceStatus==="documents"?[]:["Доказательства отсутствуют либо их наличие не подтверждено."]),
 ];
 const body=[
  f.kind.toUpperCase()+" · ЧЕРНОВИК",
  "Кому: "+f.to+"\nАдрес / канал: "+f.toContact+"\nОт: "+f.from+"\nКонтакт отправителя: "+f.fromContact,
  "Дата составления: "+fmtDate(f.draftedOn)+"\nПредмет: "+f.subject,
  "1. Обстоятельства (со слов заявителя)\nДата события: "+fmtDate(f.date)+"\n"+f.facts,
  f.reference?"Документ / обязательство (со слов заявителя): "+f.reference:"",
  f.priorDate?"Предыдущее обращение: "+fmtDate(f.priorDate)+"\n"+f.priorDetails:"",
  f.kind==="Требование об оплате"?"Заявленный срок оплаты: "+fmtDate(f.dueDate)+"\nФакт просрочки, размер задолженности и наличие возражений требуют проверки.":"",
  f.kind==="Претензия"?"Заявленная цена товара: "+fmtMoney(f.price):"",
  f.kind==="Претензия"&&f.complex?"Указанные заявителем особенности товара, дата передачи и обстоятельства (классификация не проверена): "+f.complex:"",
  f.amount?"Заявленная сумма требования: "+fmtMoney(f.amount)+" (расчёт не проверен)":"",
  "2. Доказательства\n"+evidence+(f.evidence?"\n"+f.evidence:""),
  "3. Требование заявителя\n"+f.request+(f.deadline?"\nПредлагаемый заявителем срок ответа / исполнения: "+fmtDate(f.deadline)+" (срок предложен заявителем; соответствие закону не проверено).":""),
  "4. Правовое основание\n"+(f.basis?"Указано заявителем, не проверено: "+f.basis:"Не указано; требует правовой проверки."),
  "5. Допущения и сведения для проверки\n"+(f.assumptions||"Не перечислены; необходимо сверить обстоятельства и доказательства."),
  "Приложения (со слов заявителя): "+(f.attach||"Не указаны."),
  "Подпись: __________________",
  "ПОМЕТКА К ЧЕРНОВИКУ\n"+warnings.join("\n"),
 ].filter(Boolean);
 return {text:body.join("\n\n"),warnings};
}
