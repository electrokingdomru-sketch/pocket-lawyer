import React,{useState,useRef} from "react";
import {draftKinds,emptyDraft,validateDraft,makeGuidedDraft,type DraftFields,type DraftField,type DraftIssue} from "../packages/document-builder/guided.ts";
type T=(ru:string,en:string)=>string;
type Props={t:T;Export:React.ComponentType<{value:string}>};
const localToday=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
export function GuidedBuilder({t,Export}:Props){
 const [fields,setFields]=useState<DraftFields>(()=>emptyDraft(localToday()));
 const [step,setStep]=useState(0),[errors,setErrors]=useState<DraftIssue[]>([]),[preview,setPreview]=useState(""),[approved,setApproved]=useState(false);
 const heading=useRef<HTMLHeadingElement>(null);
 const go=(n:number)=>{setStep(n);setErrors([]);setApproved(false);setTimeout(()=>heading.current?.focus(),0)};
 const update=(key:DraftField,value:string)=>{
  setFields(f=>({...f,[key]:value,...(key==="kind"?{price:"",complex:"",amount:"",dueDate:"",reference:""}:{})}));
  setPreview("");setApproved(false);setErrors(e=>e.filter(x=>x.field!==key));
 };
 const labels:Record<DraftIssue["code"],[string,string]>={
  required:["Обязательное поле.","Required field."],invalid:["Недопустимый формат или пустые сведения.","Invalid format or content."],
  length:["Слишком длинное значение.","Value is too long."],chronology:["Проверьте последовательность дат. Для требования оплаты срок должен истечь до даты черновика.","Check date order. Payment due date must precede draft date."],
  future:["Дата не может быть позже сегодня.","Date cannot be in the future."],positive:["Введите положительную сумму в рублях без пробелов, до 2 знаков после запятой.","Enter positive RUB amount without spaces, at most 2 decimal places."],choice:["Выберите один из вариантов.","Choose an option."],
 };
 const field=(key:DraftField,ru:string,eng:string,type="text",optional=false,help?:[string,string])=>{
  const error=errors.find(e=>e.field===key),id="guided-"+key;
  const props={id,name:key,value:fields[key],onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>update(key,e.target.value),"aria-invalid":!!error,"aria-describedby":error?id+"-error":help?id+"-help":undefined,required:!optional,maxLength:type==="area"?5000:250};
  return <label className="guided-field" key={key} htmlFor={id}>{t(ru,eng)} {optional?<small>({t("необязательно","optional")})</small>:<span aria-hidden="true">*</span>}
   {type==="area"?<textarea {...props} rows={4}/>:<input {...props} type={type==="money"?"text":type} inputMode={type==="money"?"decimal":undefined}/>}
   {help&&<small id={id+"-help"}>{t(...help)}</small>}
   {error&&<small id={id+"-error"} role="alert" className="guided-error">{t(...labels[error.code])}</small>}
  </label>
 };
 const payment=fields.kind==="Требование об оплате",consumer=fields.kind==="Претензия";
 function advance(){
  const all=validateDraft(fields,localToday());
  const current=all.filter(e=>e.step<=step);
  if(current.length){const earliest=current[0].step;setStep(earliest);setErrors(current);return;}
  if(step<2){go(step+1);return;}
  if(all.length){setStep(all[0].step);setErrors(all);return;}
  try{setPreview(makeGuidedDraft(fields,localToday()).text);go(3)}catch{setErrors([{field:"kind",step:0,code:"invalid"}]);setStep(0)}
 }
 return <section className="panel guided-builder">
  <h2 tabIndex={-1} ref={heading}>{t("Подготовить черновик","Prepare a Russian draft")} · {step+1}/4</h2>
  <p>{t("Заполните сведения по шагам. Это шаблон, не правовая консультация. Сервис не устанавливает применимые нормы, не подписывает и не отправляет документы.","Fill in the facts step by step. This is a template, not legal advice. The service does not establish applicable law, sign or send documents.")}</p>
  <ol className="guided-steps" aria-label={t("Шаги","Steps")}>{[["Стороны","Parties"],["Обстоятельства","Facts"],["Требования","Requests"],["Проверка","Review"]].map((x,i)=><li key={i} aria-current={step===i?"step":undefined}>{i+1}. {t(x[0],x[1])}</li>)}</ol>
  <form noValidate onSubmit={e=>{e.preventDefault();if(step<3)advance()}}>
   {step===0&&<>
    <label>{t("Вид документа","Document type")}
     <select value={fields.kind} onChange={e=>update("kind",e.target.value)}>{draftKinds.map((k,i)=><option value={k} key={k}>{t(k,["Consumer claim","Complaint","Application","Request","Payment demand"][i])}</option>)}</select>
    </label>
    <div className="pair">
     {field("to","Получатель (ФИО / организация)","Recipient (person / organization)")}
     {field("toContact","Адрес или канал обращения","Recipient address or channel","text",false,["Укажите известный адрес, официальный канал или подразделение; не выдумывайте реквизиты.","Enter known address, official channel or department; do not invent details."])}
     {field("from","Отправитель (ФИО / организация)","Sender (person / organization)")}
     {field("fromContact","Контакт для ответа","Reply contact")}
    </div>
   </>}
   {step===1&&<>
    {field("subject",consumer?"Товар и сведения о покупке":"Предмет обращения","Subject / purchase details")}
    <div className="pair">
     {field("date",payment?"Дата возникновения обязательства":"Дата события","Event / obligation date","date")}
     {field("draftedOn","Дата черновика","Draft date","date")}
     {payment&&field("dueDate","Договорный срок оплаты","Contractual due date","date",false,["Для требования просроченной оплаты срок должен предшествовать дате черновика.","For an overdue payment demand the due date must precede the draft date."])}
     {field("reference",payment?"Номер договора, счёта или иное основание":"Номер документа / обязательства","Contract, invoice or other reference","text",!payment)}
     {field("priorDate","Дата предыдущего обращения","Previous contact date","date",true)}
    </div>
    {field("priorDetails","Что сообщили ранее и какой ответ получили","Previous contact and response","area",true,["Если указана дата, опишите обращение; если указано обращение, добавьте его дату.","Provide both date and details if either is entered."])}
    {field("facts","Что произошло: факты, даты и обстоятельства","What happened: facts, dates and circumstances","area")}
    <label>{t("Подтверждение сведений","Evidence status")}
     <select aria-label={t("Подтверждение сведений","Evidence status")} aria-invalid={errors.some(x=>x.field==="evidenceStatus")} value={fields.evidenceStatus} onChange={e=>update("evidenceStatus",e.target.value)}>
      <option value="">{t("Выберите","Choose")}</option><option value="documents">{t("Есть документы (указать какие)","Documents exist (list them)")}</option><option value="statement">{t("Только со слов заявителя","Applicant statement only")}</option><option value="unknown">{t("Наличие доказательств неизвестно","Evidence availability unknown")}</option>
     </select>
     {errors.find(e=>e.field==="evidenceStatus")&&<small role="alert" className="guided-error">{t("Выберите статус доказательств.","Choose evidence status.")}</small>}
    </label>
    {field("evidence","Доказательства / источник сведений","Evidence / source of information","area",fields.evidenceStatus!=="documents")}
   </>}
   {step===2&&<>
    {consumer&&<>
      {field("price","Цена товара, ₽","Product price, RUB","money")}
      {field("complex","Особенности товара, дата передачи и обстоятельства, если применимо","Product characteristics, delivery date and circumstances, if relevant","area",true,["Не утверждаем, что товар юридически относится к технически сложным.","No legal classification as a technically complex product is made."])}
    </>}
    {field("amount",payment?"Сумма задолженности, ₽":"Сумма требования, ₽","Claimed amount, RUB","money",!payment)}
    {field("request","Что конкретно просите сделать","Requested action or remedy","area")}
    {field("deadline","Желаемый срок ответа / исполнения","Requested response / action date","date",true,["Срок предложен заявителем; соответствие закону не проверено.","Applicant-proposed date; compliance with law is not verified."])}
    {field("basis","Правовое основание, если известно","Legal basis, if known","area",true,["Не обязательно. Вводится со слов заявителя, статьи и применимость не проверяются.","Optional. User-provided only; provisions and applicability are not verified."])}
    {field("assumptions","Что пока неизвестно или требует проверки","Unknowns and assumptions","area",true)}
    {field("attach","Перечень приложений (файлы не отправляются)","Attachment list (no files sent)","area",true)}
   </>}
   {step===3&&<>
    <p role="status">{t("Предпросмотр. Проверьте каждую строку по оригинальным документам. Для исправления вернитесь к предыдущим шагам; при изменении согласие сбрасывается.","Preview. Verify every line against the original documents. Go back to edit; changes reset confirmation.")}</p>
    <textarea className="large guided-preview" readOnly aria-label={t("Предпросмотр черновика","Draft preview")} value={preview}/>
    <label className="check"><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/>{t("Я проверил(а) сведения и понимаю, что это неподписанный черновик, не юридическое заключение.","I reviewed the information and understand this is an unsigned draft, not a legal opinion.")}</label>
    {approved&&preview&&<Export value={preview}/>}
   </>}
   {errors.length>0&&<p role="alert" className="guided-error">{t("Исправьте отмеченные поля.","Correct the highlighted fields.")}</p>}
   <div className="actions guided-navigation">
    {step>0&&<button type="button" onClick={()=>go(step-1)}>{t("Назад","Back")}</button>}
    {step<3&&<button className="primary" type="submit">{step===2?t("Предпросмотр","Preview"):t("Далее","Next")}</button>}
    <button type="button" onClick={()=>{setFields(emptyDraft(localToday()));setPreview("");go(0)}}>{t("Очистить черновик","Clear draft")}</button>
   </div>
  </form>
 </section>;
}
