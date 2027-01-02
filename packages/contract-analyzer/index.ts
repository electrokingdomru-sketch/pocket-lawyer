export const demo = `ДОГОВОР ПОСТАВКИ ОБОРУДОВАНИЯ № 24
1.1. Поставщик передаёт Покупателю станок согласно спецификации № 1.
2.1. Аванс составляет 30% цены оборудования.
2.2. Покупатель оплачивает остаток в течение 90 календарных дней после подписания акта приёмки.
3.1. Поставка осуществляется в течение 40 дней после аванса.
3.2. Срок приёмки не ограничен.
4.1. За каждый день просрочки Поставщик уплачивает неустойку 0,5% от общей цены договора.
4.2. Ответственность Поставщика не ограничена.
5.1. Гарантийный срок составляет 36 месяцев с даты ввода в эксплуатацию.
6.1. Покупатель вправе в одностороннем порядке отказаться от договора без объяснения причин.
7.1. Споры рассматриваются в суде по месту нахождения Покупателя.
8.1. Изменения оформляются письменным соглашением сторон.`;
export type Page = { page: number | null; text: string };
export type Profile = { days: number; rate: number; disabled: string[] };
export const defaults: Profile = { days: 30, rate: 0.1, disabled: [] };
type Rule = [string, string, 1 | 2 | 3, RegExp, string, string, string?];
export const rules: Rule[] = [
  [
    "delay",
    "Длительная отсрочка оплаты",
    3,
    /(?:оплат|оплач|плат[её]ж|отсроч|расч[её]т)/i,
    "Поставщик кредитует покупателя и дольше ждёт деньги за отгруженное оборудование.",
    "Покупатель оплачивает остаток в течение {days} календарных дней с даты передачи оборудования по накладной.",
    "516",
  ],
  [
    "payment",
    "Оплата зависит от третьих лиц",
    3,
    /оплат.{0,100}(?:финансирован|поступлени[яи] средств|конечн.{0,10}заказчик)/i,
    "Момент платежа зависит от события вне контроля поставщика.",
    "Оплата производится в течение 10 рабочих дней после передачи независимо от расчётов с третьими лицами.",
    "516",
  ],
  [
    "advance",
    "Нет аванса",
    2,
    /без (?:аванс|предоплат)|(?:аванс|предоплат)[а-яё]*.{0,20}(?:не предусмотр|не выплач|составляет 0\s*%)/iu,
    "Закупку придётся финансировать самостоятельно.",
    "До размещения заказа покупатель перечисляет аванс 40% цены партии.",
  ],
  [
    "delivery",
    "Неопределённый срок поставки",
    2,
    /поставк.{0,60}(?:незамедлительно|по первому требованию|в кратчайш|по усмотрению)/i,
    "Сложно планировать закупку и логистику.",
    "Поставка осуществляется в течение 45 календарных дней после получения аванса и согласования спецификации.",
    "506",
  ],
  [
    "fine",
    "Фиксированный штраф",
    2,
    /штраф.{0,45}\d/i,
    "Уточните базу штрафа и суммируется ли он с пеней.",
    "За конкретное нарушение применяется одна согласованная санкция в пределах 5% стоимости затронутой партии.",
  ],
  [
    "penalty",
    "Повышенная неустойка",
    3,
    /неустойк|пен[яиюе]|пени/i,
    "Ставка выше выбранного порога. Проверьте период начисления и базу расчёта.",
    "За день задержки поставщик уплачивает {rate}% стоимости просроченной части партии, всего не более 5% её стоимости.",
    "521",
  ],
  [
    "cap",
    "Ответственность без ограничения",
    3,
    /ответственност.{0,60}(?:не огранич|без огранич|в полном объ[её]ме)|все убытки/i,
    "Возможные потери могут превысить цену поставки.",
    "В допустимых законом пределах совокупная ответственность ограничена стоимостью спорной партии. Исключения согласуются с юристом.",
  ],
  [
    "warranty",
    "Начало гарантии зависит от запуска",
    2,
    /гарант.{0,120}(?:ввод|пуск|бессроч|эксплуатац)/i,
    "Покупатель может отложить ввод в эксплуатацию.",
    "Гарантия действует 12 месяцев с ввода, но не более 18 месяцев с передачи, с учётом обязательных требований.",
  ],
  [
    "accept",
    "Открытый срок приёмки",
    2,
    /при[её]мк.{0,65}(?:не огранич|без срока|по усмотрению|не установлен)/i,
    "Подписание акта и расчёт могут затянуться.",
    "В течение 5 рабочих дней с передачи покупатель подписывает акт или направляет мотивированные замечания.",
    "513",
  ],
  [
    "return",
    "Возврат без дефектов",
    2,
    /возвр.{0,65}(?:качественн|надлежащего качества|без причин|нереализован)/i,
    "Поставщик может остаться с невостребованным товаром.",
    "Возврат исправного товара по инициативе покупателя требует письменного согласования, кроме обязательных случаев.",
  ],
  [
    "cancel",
    "Односторонний отказ покупателя",
    2,
    /покупател.{0,140}(?:отказаться|расторгнуть)|односторонн.{0,40}отказ/i,
    "Проверьте основания отмены заказа и судьбу понесённых затрат.",
    "При согласованной отмене заказа стороны фиксируют подтверждённые расходы и порядок их возмещения с учётом обязательных норм.",
    "523",
  ],
  [
    "force",
    "Оговорка о форс-мажоре",
    1,
    /форс[- ]мажор|непреодолим.{0,5} сил/i,
    "Проверьте сроки уведомления и доказательства препятствия.",
    "Сторона сообщает о препятствии при первой возможности, подтверждает его влияние и принимает меры к уменьшению последствий.",
  ],
  [
    "court",
    "Подсудность по адресу покупателя",
    1,
    /суд.{0,90}месту.{0,35}покупател/i,
    "Оцените затраты на ведение спора в другом регионе.",
    "В пределах допустимого споры рассматриваются по месту нахождения ответчика.",
  ],
  [
    "fx",
    "Валютная привязка",
    2,
    /курс[уае]?\s+(?:цб|доллар|евро|валют)|\b(?:usd|eur|cny)\b/i,
    "Курс может измениться между заказом и оплатой.",
    "Стороны фиксируют источник курса, дату пересчёта и предел изменения цены в спецификации.",
  ],
  [
    "import",
    "Особый порядок закупки",
    1,
    /импортн|под заказ|индивидуальн.{0,12}заказ|тамож/i,
    "Проверьте невозвратные затраты и сроки ввоза.",
    "До заказа стороны согласуют логистику, таможенные расходы и последствия отмены.",
  ],
  [
    "price",
    "Ограничение пересмотра цены",
    2,
    /(?:цен|стоимост).{0,80}(?:не подлежит изменению|измен.{0,20}односторонн|неизменн|тв[её]рд)/i,
    "Рост закупочной цены может снизить маржу.",
    "Изменение закупочных затрат более чем на 5% запускает переговоры. Новая цена действует после письменного соглашения.",
  ],
];
// Keep original UTF-16 offsets; no synthetic text is used as a quote.
type Part = { page: number | null; start: number; end: number; quote: string; clause: string };
const clausePrefix = /^\s*(\d+(?:\.\d+)+(?:[.)])?|\d+[.)])(?=\s)/;
function clauseId(text: string) {
  return text.match(clausePrefix)?.[1]?.replace(/[.)]$/, "") ?? "";
}
export function parts(pages: Page[]): Part[] {
  return pages.flatMap(({ page, text }) => {
    const out: Part[] = [];
    let current: Part | undefined;
    for (const m of text.matchAll(/[^\r\n]+/g)) {
      if (!m[0].trim()) { current = undefined; continue; }
      const start = m.index, end = start + m[0].length, id = clauseId(m[0]);
      const gap = current ? text.slice(current.end, start) : "";
      const blank = (gap.match(/\r\n|\r|\n/g)?.length ?? 0) > 1;
      const value=m[0].trim();
      const letters=value.match(/[а-яёa-z]/giu)??[];
      const heading=letters.length>=4&&value===value.toUpperCase() ||
        /^(?:подписи(?:\s+сторон)?|реквизиты(?:\s+сторон)?|адреса(?:\s+сторон)?|(?:поставщик|покупатель)\s*[:_]|м\.п\.|подпись\s*[:_])/iu.test(value);
      const continuation = current && !id && !blank && !heading &&
        (current.clause || (!/[.!?;:]\s*$/.test(current.quote) && (/^[а-яёa-z]/u.test(m[0].trim()) || /^(?:\d+(?:[.,]\d+)?\s*%|\d+\s*(?:(?:календарн|рабоч|банковск)\S*\s*)?(?:дн|ден))/iu.test(m[0].trim()))));
      if (continuation) {
        current!.end = end;
        current!.quote = text.slice(current!.start, end);
      } else {
        current = { page, start, end, quote: text.slice(start, end), clause: id };
        out.push(current);
      }
    }
    return out;
  });
}
const norm = (text: string) => text.replace(clausePrefix, "").replace(/\s+/g," ").trim().toLowerCase().replaceAll("ё","е");
// Split distinct sentences and semicolon-delimited provisions, preserving decimals
// and clause-level evidence. Explicit topical anchors delimit numbers.
function windows(quote: string) {
  const text=norm(quote);
  // Only an explicit conditional continuation is joined across a semicolon.
  return text.replace(/;\s*(?=(?:в таких случаях|в таком случае|при этом|в этом случае)(?=\s|[,:—-]))/gu," ").split(/;|[!?]\s+|\.(?=\s+[а-яa-z])/u).map(x=>x.trim()).filter(Boolean);
}
const payAnchor=/(?:оплат[а-я]*|оплач[а-я]*|платеж[а-я]*|отсроч[а-я]*|расчет[а-я]*)/gu;
type DayUnit="calendar"|"working"|"banking"|"unspecified";
type PaymentTerm={days:number;unit:DayUnit};
const dayValue=/(\d{1,4})\s*(?:\([^)]{1,80}\)\s*)?(?:(календарн|рабоч|банковск)\S*\s*)?(?:дн[а-я]*|ден[а-я]*)/u;
const unitLabel:Record<DayUnit,string>={calendar:"календарные дни",working:"рабочие дни",banking:"банковские дни (проверить определение)",unspecified:"вид дней не указан"};
const stopTopic=/(?:[,;]\s*)(?:поставк|доставк|гарант|приемк|неустойк|штраф|пен[ия]|возврат|ремонт|срок поставки|срок гарантии)/u;
function paymentDays(text:string) {
  const values:PaymentTerm[]=[];
  for(const a of text.matchAll(payAnchor)){
    let tail=text.slice(a.index+a[0].length,a.index+a[0].length+140);
    tail=tail.split(stopTopic)[0];
    const v=tail.match(dayValue);
    if(v)values.push({days:+v[1],unit:v[2]==="календарн"?"calendar":v[2]==="рабоч"?"working":v[2]==="банковск"?"banking":"unspecified"});
  }
  return values;
}
function stage(text:string) {
  if(/аванс|предоплат/.test(text))return "advance";
  if(/остаток|окончательн|финальн|после приемки|после подписания акта/.test(text))return "final";
  if(/этап|транш|партия|по частям|рассрочк/.test(text))return "other";
  return "unspecified";
}
function actor(text:string,role:string,verbs:string){
  const roleWord="(?:"+role+")";
  const action="(?:"+verbs+")";
  return new RegExp(roleWord+"\\s+(?:вправе\\s+|обязан\\s+|имеет право\\s+)?"+action+"|"+action+"\\s+"+roleWord,"u").test(text)
}
const buyerRole="покупатель|заказчик",supplierRole="поставщик|продавец";
const payVerbs="обязан\\s+(?:уплатить|выплатить|заплатить)|уплачивает|платит|несет|обязан|выплачивает|уплатить|выплатить";
function buyerOnly(text:string) {
  return (actor(text,buyerRole,payVerbs)||/(?:с|для)\s+(?:покупателя|заказчика)/u.test(text)) &&
    !(actor(text,supplierRole,payVerbs)||/(?:с|для)\s+(?:поставщика|продавца)/u.test(text));
}
function supplierCancelOnly(text:string){
  const roles=(r:string)=>new RegExp("(?:"+r+")\\s+(?:(?:вправе|может|имеет право)\\s+)?[^.;]{0,80}(?:отказ|расторг)","u").test(text);
  return roles(supplierRole)&&!roles(buyerRole);
}
const exception=/за исключением|кроме|если иное|однако|при условии|в случае/u;
const conditionalCancellation=/за исключением|кроме|если|однако|при условии|в случае|только при|при\s+(?:наличии|отсутствии|существенн)/u;
function suppressed(key:string,text:string){
  if(key==="cancel"&&supplierCancelOnly(text))return true;
  if((key==="penalty"||key==="fine")&&buyerOnly(text))return true;
  if(exception.test(text)&&["cancel","return","payment","penalty","fine"].includes(key))return false;
  const noPenalty=/(?:штраф[а-я]*|неустойк[а-я]*|пен[яиюе][а-я]*)\s+(?:не\s+(?:начисл|взыск|примен|уплач|выплач|предусмотр)[а-я]*|отсутств[а-я]*)|не\s+(?:начисл|взыск|примен|уплач|выплач)[а-я]*\s+(?:штраф|неустойк|пен[яиюе])/u;
  if((key==="penalty"||key==="fine")&&(buyerOnly(text)||noPenalty.test(text)))return true;
  if(key==="cancel"&&/(?:не\s+вправе|не\s+имеет права|не\s+может|запрещено|не допускается)[^.;]{0,80}(?:отказ|расторг)|(?:отказ|расторжен)[^.;]{0,55}не допускается/u.test(text))return true;
  if(key==="return"&&/(?:не\s+подлежит|не\s+допускается|не\s+вправе|запрещен)[^.;]{0,80}возврат|возврат[^.;]{0,80}(?:не допускается|запрещен)/u.test(text))return true;
  if(key==="payment"&&/(?:не\s+зависит|независимо)[^.;]{0,100}(?:финансирован|поступлен|заказчик)|(?:финансирован|поступлен)[^.;]{0,80}не является условием/u.test(text))return true;
  if(key==="warranty"&&/(?:гарант[а-я]*\s+(?:срок[а-я]*\s+)?(?:не зависит от|не обусловлен[а-я]*)(?:[^.;]{0,60})(?:ввод|пуск|эксплуатац))|(?:а не|не с даты)\s+(?:ввод|пуск|эксплуатац)/u.test(text))return true;
  if(key==="cap"&&(buyerOnly(text)||(/ответственност[а-я]*\s+(?:исключительно\s+)?(?:покупателя|заказчика)/u.test(text)&&!/(?:поставщика|продавца)/u.test(text))))return true;
  return false;
}
function matchesRule(key:string,re:RegExp,window:string,p:Profile) {
  if(!re.test(window)||suppressed(key,window))return false;
  if(key==="delay")return paymentDays(window).some(n=>n.days>p.days);
  if(key==="penalty"){
    const anchor=/(?:неустойк[а-я]*|пен[яиюе][а-я]*)/gu;
    for(const a of window.matchAll(anchor)){
      const tail=window.slice(a.index+a[0].length,a.index+a[0].length+100).split(/[,;]\s*(?:аванс|предоплат|оплат|скидк|ндс|гарант|цена)/u)[0];
      let previous=0;
      for(const m of tail.matchAll(/(\d+(?:[.,]\d+)?)\s*%/gu)){
        // An aggregate ceiling is not a periodic accrual rate. If the percentage
        // explicitly has a daily unit, it is still a rate ceiling worth reviewing.
        const prefix=tail.slice(previous,m.index).split(/[,;]/u).at(-1)??"";
        const suffix=tail.slice(m.index+m[0].length,m.index+m[0].length+45).split(/[,;]/u)[0];
        const capOnly=/(?:не более|огранич[а-я]*|максимальн[а-я]*|совокупн[а-я]*|общий предел|предел[а-я]*|предельн[а-я]*)\s*[^%;]{0,35}$/u.test(prefix) &&
          !/(?:в день|за (?:каждый )?день|ежедневно|за сутки)/u.test(suffix);
        previous=m.index+m[0].length;
        if(!capOnly&&Number(m[1].replace(",","."))>p.rate)return true;
      }
    }
    return false;
  }
  return true;
}
export type CoverageItem = { key: string; ru:string; en:string; found:boolean; evidence?:Part };
const coverageRules: [string,string,string,RegExp][]=[
  ["subject","Предмет / номенклатура","Subject / goods",/предмет|номенклатур|спецификац|переда[её]т.{0,80}(?:товар|оборудован|станок)|поставк.{0,80}(?:товар|оборудован|станок)/iu],
  ["quantity","Количество / единицы","Quantity / units",/количеств|комплектност|спецификац|\d+\s*(?:шт\.?|ед\.|комплект)/iu],
  ["price","Цена / НДС","Price / VAT",/цен[аыуе]|стоимост|ндс|рубл|валют/iu],
  ["payment","Оплата / сроки","Payment / deadlines",/оплат|оплач|предоплат|аванс|плат[её]ж/iu],
  ["delivery","Поставка / сроки","Delivery / deadlines",/поставк|доставк|отгрузк|срок передачи/iu],
  ["acceptance","Приёмка / замечания","Acceptance / objections",/при[её]мк|мотивированн.{0,20}замечан|акт.{0,20}передач/iu],
  ["warranty","Гарантия / дефекты","Warranty / defects",/гарант|дефект|недостатк|брак/iu],
  ["liability","Ответственность / санкции","Liability / remedies",/ответственност|неустойк|штраф|пен[яиюе]|убытк/iu],
  ["termination","Изменение / расторжение","Changes / termination",/расторж|отказ|изменени.{0,25}договора/iu],
  ["dispute","Споры / подсудность","Disputes / jurisdiction",/спор|подсудност|арбитраж|суд.{0,50}мест/iu]
];
// A checklist is NOT a finding of legal absence: terms may be in an appendix or unread pages.
export function coverage(pages:Page[]):CoverageItem[]{
  const fragments=parts(pages);
  return coverageRules.map(([key,ru,en,re])=>{
    const evidence=fragments.find(f=>re.test(f.quote));
    return {key,ru,en,found:!!evidence,evidence};
  });
}
export function analyze(pages: Page[], p: Profile = defaults) {
  if (
    !Number.isInteger(p.days) ||
    p.days < 1 ||
    p.days > 365 ||
    !Number.isFinite(p.rate) ||
    p.rate < 0.001 ||
    p.rate > 10 ||
    !Array.isArray(p.disabled) ||
    !p.disabled.every((k) => rules.some((r) => r[0] === k))
  )
    throw Error("Profile");
  if (
    pages.length > 80 ||
    pages.some((x) => typeof x.text !== "string") ||
    pages.reduce((n, x) => n + x.text.length, 0) > 250000
  )
    throw Error("Length");
  const lines = parts(pages);
  if (
    !lines.length ||
    lines.length > 6000 ||
    lines.some((x) => x.quote.length > 6000)
  )
    throw Error("Layout");
  const findings: Finding[] = [];
  // Compare explicit payment deadlines only. Different instalments can be intentional.
  const terms = lines.flatMap(l=>windows(l.quote).flatMap(w=>
    paymentDays(w).map(term=>({l,...term,stage:stage(w),conditional:/(?:при\s+(?:наличии|отсутствии)|если|в случае|при условии|за исключением)/u.test(w)}))
  ));
  // Report only differing unqualified terms. Different instalments are not a conflict.
  const groups=new Map<string,typeof terms>();
  for(const term of terms){
    if(term.stage==="other")continue;
    const group=groups.get(term.stage)||[];group.push(term);groups.set(term.stage,group);
  }
  if(!p.disabled.includes("delay"))for(const group of groups.values()){
    const byUnit=new Map<DayUnit,typeof terms>();
    for(const term of group){const g=byUnit.get(term.unit)||[];g.push(term);byUnit.set(term.unit,g);}
    for(const unitTerms of byUnit.values()){
      const first=unitTerms[0],other=unitTerms.find(t=>t.days!==first.days&&t.l!==first.l);
      if(other)findings.push({...other.l,key:"conflict",title:"Разные сроки оплаты",level:2,category:"negotiation",article:"516",manualOnly:first.conditional||other.conditional,
        why:"В другом фрагменте указан иной срок: «"+first.l.quote+"». Единица: "+unitLabel[first.unit]+". Сравнение без пересчёта; проверьте, относятся ли сроки к одному этапу."+(first.conditional||other.conditional?" Сроки могут относиться к разным условиям, требуется ручная проверка.":""),
        draft:"Для каждого этапа оплаты стороны указывают единый срок, единицу и событие, с которого он исчисляется."});
    }
    const first=group[0],different=group.find(t=>t.unit!==first.unit&&t.l!==first.l);
    if(different)findings.push({...different.l,key:"unit-review",title:"Уточнить единицы срока оплаты",level:1,category:"negotiation",article:"516",
      why:"Сроки: "+first.days+" ("+unitLabel[first.unit]+") и "+different.days+" ("+unitLabel[different.unit]+"). Рабочие, календарные, банковские и неуточнённые дни не пересчитывались и не сравнивались как равнозначные. Проверьте этапы оплаты.",
      draft:"Указать для каждого этапа оплаты точную единицу срока и начальное событие."});
  }
  if(findings.length>200)throw Error("Too many matches");
  // A continuation across physical PDF pages cannot be represented as one exact citation.
  // Emit a manual review signal with the exact preceding excerpt, never a fused quote.
  const boundaryParts:Part[]=[];
  for(let i=0;i<pages.length-1;i++){
    const current=pages[i],next=pages[i+1];
    if(current.page===null||next.page===null)continue;
    const last=parts([current]).at(-1),first=parts([next])[0];
    if(!last||!first||/[.!?;:]\s*$/.test(last.quote)||first.clause)continue;
    if(!/^[а-яёa-z0-9]/u.test(first.quote.trim()))continue;
    if(!last.clause&&!/(?:оплат|поставк|неустойк|ответственност|срок)/iu.test(last.quote))continue;
    boundaryParts.push(last,first);
    findings.push({...last,key:"page-context",title:"Проверить продолжение пункта на следующей странице",level:1,category:"negotiation",manualOnly:true,
      why:"Фрагмент на стр. "+current.page+" возможно продолжается на стр. "+next.page+". Страницы не объединены: точная цитата относится только к первой странице. Проверьте весь пункт вручную.",
      draft:"Проверить исходный текст на обеих страницах перед предложением любых изменений."});
  }
  for (const [key, title, level, re, why, draft, article] of rules) {
    if (p.disabled.includes(key)) continue;
    for (const l of lines) {
      const matching=windows(l.quote).filter(w=>matchesRule(key,re,w,p));
      if (!matching.length) continue;
      const unresolvedCancellation=key==="cancel"&&matching.some(w=>conditionalCancellation.test(w));
      const specificWhy=key==="delay"
        ? why+" Срок: "+matching.flatMap(w=>paymentDays(w)).filter(n=>n.days>p.days).map(n=>n.days+" ("+unitLabel[n.unit]+")").join(", ")+". Порог применён к числу в исходной единице; пересчёт не выполнен."
        : (unresolvedCancellation||matching.some(w=>exception.test(w)))&&["cancel","return","payment","penalty","fine"].includes(key)
          ? why+" В формулировке есть условие или исключение; проверьте границы применимости вручную."
          : why;
      findings.push({
        ...l,
        key,
        title,
        level,
        why:specificWhy,
        manualOnly:unresolvedCancellation||undefined,
        article,
        draft: draft
          .replace("{rate}", String(p.rate).replace(".", ","))
          .replace("{days}", String(p.days)),
        category: "negotiation",
      });
      if (findings.length > 200) throw Error("Too many matches");
    }
  }
  for(const finding of findings)if(boundaryParts.some(b=>b.page===finding.page&&b.start===finding.start&&b.end===finding.end)){
    finding.manualOnly=true;
    if(finding.key!=="page-context")finding.why+=" Возможное продолжение пункта на соседней странице; требуется ручная проверка полного условия.";
  }
  return findings.sort((a, b) => b.level - a.level);
}
export type Finding = ReturnType<typeof parts>[number] & {
  key: string;
  title: string;
  level: 1 | 2 | 3;
  why: string;
  article?: string;
  draft: string;
  category: "negotiation";
  manualOnly?:boolean;
};
export function protocol(name: string, chosen: Finding[]) {
  if (!chosen.length || chosen.some(f=>f.manualOnly)) throw Error("Empty or manual-only finding");
  return [
    "ПРОТОКОЛ РАЗНОГЛАСИЙ · ПРОЕКТ",
    name,
    "Позиция поставщика. Условия для обсуждения, не вывод о незаконности.",
    ...chosen.map((f, i) =>
      [
        String(i + 1) +
          ". " +
          f.title +
          (f.clause ? " · п. " + f.clause : "") +
          (f.page ? " · стр. " + f.page : ""),
        "Исходный текст: " + f.quote,
        "Предлагаемая редакция: " + f.draft,
        "Обоснование: " + f.why,
      ].join("\n"),
    ),
    "Перед подписанием согласуйте итоговый текст, реквизиты и полномочия с юристом.",
    "Поставщик __________________     Покупатель __________________",
  ].join("\n\n");
}
