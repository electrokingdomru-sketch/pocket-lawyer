import React,{useState} from "react";
import {calculateScenario,emptyCalculator,calculatorKinds,type CalculatorKind,type CalculatorFields,type CalculatorField,type CalculatorIssue,type CalculatorOutcome} from "./explicit-calculator-model.ts";
type T=(ru:string,en:string)=>string;
type Scenario=Extract<CalculatorOutcome,{ok:true}>["scenario"];
const units=[["calendar","Календарные","Calendar"],["working","Рабочие по заданному календарю","Working under supplied calendar"]] as const;
const bounds=[["inclusive","Включить обе даты","Include both dates"],["exclusive-start","Исключить первую дату","Exclude first date"],["exclusive-end","Исключить последнюю дату","Exclude last date"],["exclusive-both","Исключить обе даты","Exclude both dates"]] as const;
const from=[["include-start","От указанной даты включительно","Include start date"],["after-start","Со следующего дня","After start date"]] as const;
const bases=[["daily","В день","Daily"],["annual-365","В год / 365","Annual / 365"],["annual-366","В год / 366","Annual / 366"]] as const;
const weekdays=[["Пн","Mon"],["Вт","Tue"],["Ср","Wed"],["Чт","Thu"],["Пт","Fri"],["Сб","Sat"],["Вс","Sun"]] as const;
type Option=readonly [string,string,string];
const lookup=(v:string,options:readonly Option[],t:T)=>{const a=options.find(x=>x[0]===v);return a?t(a[1],a[2]):v};
function ScenarioResult({s,t}:{s:Scenario;t:T}){
 const row=(ru:string,en:string,v:string|number)=><div key={ru}><dt>{t(ru,en)}</dt><dd>{v}</dd></div>;
 const rub=(n:string)=>n+" ₽";
 const none=t("Нет","None");
 return <section className="scenario-result" aria-live="polite" aria-label={t("Результат сценария","Scenario result")}>
  <h3>{t("Результат расчёта","Calculation result")}</h3>
  {s.kind==="count-days"&&<><strong className="scenario-total">{s.result.days} {t("дн.","days")}</strong><dl>{row("Начало","Start",s.input.start)}{row("Конец","End",s.input.end)}{row("Границы","Bounds",lookup(s.input.bounds,bounds,t))}</dl></>}
  {s.kind==="deadline"&&<><strong className="scenario-total">{s.result.date}</strong><dl>{row("Начало","Start",s.input.start)}{row("Количество дней","Days",s.input.days)}{row("Начало подсчёта","Count from",lookup(s.input.countFrom,from,t))}</dl></>}
  {(s.kind==="count-days"||s.kind==="deadline")&&<>
   <dl>{row("Тип дней","Day unit",lookup(s.input.unit,units,t))}</dl>
   {s.input.calendar&&<details className="scenario-assumptions" open>
    <summary>{t("Заданный календарь","Supplied calendar")}</summary><dl>
     {row("Рабочие дни недели","Working weekdays",s.input.calendar.weekdays.map(n=>t(weekdays[n-1][0],weekdays[n-1][1])).join(", "))}
     {row("Дополнительные нерабочие даты","Closed dates",s.input.calendar.closed.join(", ")||none)}
     {row("Дополнительные рабочие даты","Opened dates",s.input.calendar.opened.join(", ")||none)}
    </dl><p>{t("Указанные исключения имеют приоритет над днями недели. Официальные праздники и переносы не добавляются.","Supplied exceptions override weekdays. Official holidays and transfers are not added.")}</p>
   </details>}
  </>}
  {s.kind==="charge"&&<>
   <strong className="scenario-total">{rub(s.result.charge)}</strong><small>{t("Начисление после ограничения","Charge after cap")}</small>
   <dl>{row("Основная сумма","Principal",rub(s.result.principal))}{row("Заданная ставка","Supplied rate",s.input.ratePercent+"%")}{row("База ставки","Rate basis",lookup(s.input.rateBasis,bases,t))}{row("Дней начисления","Accrual days",s.result.days)}
   {row("Без ограничения","Uncapped",rub(s.result.uncapped))}{row("Абсолютный предел","Absolute cap",s.result.cap===null?none:rub(s.result.cap))}{row("Всего с основной суммой","Principal + applied charge",rub(s.result.total))}</dl>
   <p>{t("Постоянная сумма × процент / 100 × дни / знаменатель (1, 365 или 366). Одно округление до копейки, затем абсолютный предел в рублях. Без капитализации и изменения ставки.","Constant principal × rate / 100 × days / denominator (1, 365 or 366). One rounding to kopeck, then absolute RUB cap. No compounding or changing rate.")}</p>
  </>}
  {s.kind==="debt"&&<>
   <dl>{row("Основная сумма","Principal",rub(s.result.principal))}{row("Прочее начисление","Other charge",rub(s.result.otherCharge))}{row("Оплачено","Paid",rub(s.result.paid))}{row("Остаток долга","Outstanding",rub(s.result.outstanding))}{row("Переплата","Overpayment",rub(s.result.overpayment))}</dl>
   <details className="scenario-assumptions"><summary>{t("Введённые платежи","Entered payments")} ({s.input.payments.length})</summary><p>{s.input.payments.map(x=>rub(x)).join("; ")||none}</p></details>
   <p>{t("Основная сумма + прочее начисление − платежи. Не моделирует распределение платежей по закону/договору или проценты на переменный остаток.","Principal + other charge − payments. No legal payment allocation or interest on a changing balance.")}</p>
  </>}
  <p className="scenario-caution">{t(s.result.caution,"Arithmetic scenario using supplied parameters. No legal rules, official calendar, statutory rates or legal deadlines have been verified.")}</p>
 </section>;
}
export function ExplicitCalculator({t}:{t:T}){
 const [f,setFields]=useState<CalculatorFields>(()=>emptyCalculator());
 const [out,setOutcome]=useState<CalculatorOutcome|null>(null);
 const errors=out&&!out.ok?out.issues:[];
 const update=(k:keyof CalculatorFields,v:string|number[])=>{
  setFields(old=>({...old,[k]:v}));setOutcome(null);
 };
 const messages:Record<CalculatorIssue["code"],[string,string]>={
  required:["Обязательное поле.","Required field."],format:["Неверный формат. Проверьте пример под полем.","Invalid format. Check the example below."],choice:["Выберите допустимый вариант.","Choose a valid option."],
  limit:["Превышен допустимый диапазон или лимит.","Outside the allowed range or limit."],period:["Период обратный или слишком длинный для заданного календаря (до 36 500 дней).","Reversed or excessive period for supplied calendar (up to 36,500 days)."],calendar:["Проверьте реальные календарные даты, повторяющиеся или конфликтующие исключения.","Check Gregorian dates, duplicate or conflicting exceptions."],core:["Вычисление отклонено: проверьте все параметры.","Calculation refused: check all parameters."]
 };
 const error=(k:CalculatorField)=>errors.find(x=>x.field===k);
 const errNode=(k:CalculatorField)=>error(k)?<small id={"scenario-"+k+"-error"} role="alert" className="scenario-error">{t(...messages[error(k)!.code])}</small>:null;
 const described=(k:CalculatorField,help:boolean)=>[help?"scenario-"+k+"-help":"",error(k)?"scenario-"+k+"-error":""].filter(Boolean).join(" ")||undefined;
 const field=(k:Exclude<keyof CalculatorFields,"weekdays"|"kind">,ru:string,en:string,opts:{type?:"date"|"area"|"decimal"|"integer";help?:[string,string];optional?:boolean}={})=>{
  const id="scenario-"+k;
  const props={id,name:id,value:f[k],onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>update(k,e.target.value),"aria-invalid":!!error(k),"aria-describedby":described(k,!!opts.help),required:!opts.optional};
  return <label htmlFor={id} className="scenario-field">{t(ru,en)}{opts.optional?<small> ({t("необязательно","optional")})</small>:<span aria-hidden="true"> *</span>}
   {opts.type==="area"?<textarea {...props} rows={4}/>:<input {...props} type={opts.type==="date"?"date":"text"} inputMode={opts.type==="decimal"?"decimal":opts.type==="integer"?"numeric":undefined}/>}
   {opts.help&&<small id={id+"-help"}>{t(...opts.help)}</small>}{errNode(k)}
  </label>
 };
 const select=(k:"unit"|"bounds"|"countFrom"|"basis",ru:string,en:string,options:readonly Option[])=><label htmlFor={"scenario-"+k}>{t(ru,en)} *
  <select id={"scenario-"+k} name={"scenario-"+k} value={f[k]} aria-invalid={!!error(k)} aria-describedby={described(k,false)} required onChange={e=>update(k,e.target.value)}>
   <option value="">{t("Выберите","Choose")}</option>{options.map(([v,r,g])=><option key={v} value={v}>{t(r,g)}</option>)}
  </select>{errNode(k)}
 </label>;
 const dateMode=f.kind==="count-days"||f.kind==="deadline";
 const moneyHelp:[string,string]=["Рубли, без пробелов; до 2 знаков после запятой, 12 цифр целой части. Например 1250,50.","RUB, no spaces; up to 2 decimals and 12 integer digits, e.g. 1250.50."];
 return <section className="panel scenario-calculator" aria-label={t("Точные сценарные расчёты","Exact scenario calculators")}>
  <h2>{t("Точные сценарные расчёты","Exact scenario calculators")}</h2>
  <p>{t("Выберите расчёт, затем явно задайте правила. Это арифметика, не определение срока по закону или применимой ставки. Официальный производственный календарь не используется.","Choose a calculation and explicitly supply the rules. Arithmetic only, not a statutory deadline or applicable rate. No official production calendar is used.")}</p>
  <form noValidate onSubmit={e=>{e.preventDefault();setOutcome(calculateScenario(f))}}>
   <label htmlFor="scenario-kind">{t("Вид расчёта","Calculation type")}
    <select id="scenario-kind" name="scenario-kind" value={f.kind} onChange={e=>{setFields(emptyCalculator(e.target.value as CalculatorKind));setOutcome(null)}}>
     {calculatorKinds.map((k,i)=><option key={k} value={k}>{t(["Количество дней","Дата по заданному сроку","Проценты / неустойка","Задолженность / переплата"][i],["Count days","Date by supplied duration","Interest / penalty","Debt / overpayment"][i])}</option>)}
    </select>
   </label>
   {dateMode&&<>
    <div className="pair">
     {field("start","Дата начала","Start date",{type:"date"})}
     {f.kind==="count-days"?field("end","Дата конца","End date",{type:"date"}):field("days","Количество дней","Number of days",{type:"integer",help:["Целое число 1–36 500.","Integer 1–36,500."]})}
     {select("unit","Тип дней","Day unit",units)}
     {f.kind==="count-days"?select("bounds","Как считать границы","How to count bounds",bounds):select("countFrom","Откуда начать","Count from",from)}
    </div>
    {f.unit==="working"&&<fieldset className="scenario-calendar">
     <legend>{t("Ваш рабочий календарь","Your working calendar")}</legend>
     <p>{t("Отметьте рабочие дни недели. Даты исключений вводите сами: пустые списки означают отсутствие исключений.","Select working weekdays. Enter exceptions yourself: blank lists mean no exceptions.")}</p>
     <div className="scenario-weekdays" aria-describedby={described("weekdays",false)}>{weekdays.map((day,i)=><label key={i} className="check"><input type="checkbox" checked={f.weekdays.includes(i+1)} onChange={e=>update("weekdays",e.target.checked?[...f.weekdays,i+1]:f.weekdays.filter(x=>x!==i+1))}/>{t(day[0],day[1])}</label>)}</div>
     {errNode("weekdays")}
     <div className="pair">
      {field("closed","Дополнительные нерабочие даты","Additional closed dates",{type:"area",optional:true,help:["Одна дата YYYY-MM-DD на строку, например 2024-03-01.","One YYYY-MM-DD date per line, e.g. 2024-03-01."]})}
      {field("opened","Дополнительные рабочие даты","Additional opened dates",{type:"area",optional:true,help:["Одна дата YYYY-MM-DD на строку, без повторов и конфликтов.","One YYYY-MM-DD date per line, no duplicates or conflicts."]})}
     </div>
    </fieldset>}
   </>}
   {f.kind==="charge"&&<div className="pair">
    {field("principal","Постоянная основная сумма, ₽","Constant principal, RUB",{type:"decimal",help:moneyHelp})}
    {field("rate","Заданная ставка, %","Supplied rate, %",{type:"decimal",help:["От 0 до 1000%, до 4 знаков после запятой. Без автоматического выбора ставки.","0–1000%, up to 4 decimals. No automatic rate selection."]})}
    {select("basis","База ставки","Rate basis",bases)}
    {field("days","Дней начисления","Accrual days",{type:"integer",help:["Целое число 0–36 500; число дней определяете вы.","Integer 0–36,500; user determines day count."]})}
    {field("cap","Абсолютный предел начисления, ₽","Absolute charge cap, RUB",{type:"decimal",optional:true,help:["Пусто = без предела; 0 = нулевое начисление. Не процент.","Blank = no cap; 0 = zero charge. Not a percentage."]})}
   </div>}
   {f.kind==="debt"&&<>
    <div className="pair">
     {field("principal","Основная сумма, ₽","Principal, RUB",{type:"decimal",help:moneyHelp})}
     {field("other","Прочее начисление, ₽","Other charge, RUB",{type:"decimal",help:["Если отсутствует, укажите 0. Не вычисляется автоматически.","Enter 0 if none. Not calculated automatically."]})}
    </div>
    {field("payments","Суммы платежей, ₽","Payment amounts, RUB",{type:"area",optional:true,help:["Одна неотрицательная сумма на строку, до 1000 платежей. Пусто = платежей нет.","One nonnegative amount per line, up to 1,000 payments. Blank = no payments."]})}
   </>}
   {errors.length>0&&<p role="alert" className="scenario-error">{t("Расчёт не выполнен. Исправьте отмеченные поля.","Calculation not performed. Correct highlighted fields.")} {errNode("form")}</p>}
   <div className="actions scenario-actions">
    <button className="primary" type="submit">{t("Рассчитать сценарий","Calculate scenario")}</button>
    <button type="button" onClick={()=>{setFields(emptyCalculator(f.kind));setOutcome(null)}}>{t("Очистить сценарий","Clear scenario")}</button>
   </div>
  </form>
  {out?.ok&&<ScenarioResult s={out.scenario} t={t}/>}
 </section>;
}
