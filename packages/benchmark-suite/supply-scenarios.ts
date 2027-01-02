import {analyze, coverage, defaults, protocol,type Page,type Profile} from "../contract-analyzer/index.ts";
type Expectation = {present?:string[];absent?:string[];manual?:string[];coverageFound?:string[];coverageMissing?:string[];evidence?:{key:string;page:number|null;clause:string;contains:string}};
export type Scenario={id:string;description:string;pages:Page[];expected:Expectation;profile?:Profile;knownIssue?:string;knownErrors?:string[]};
const one=(text:string):Page[]=>[{page:null,text}];
/** Synthetic regression hypotheses, not lawyer-labelled or representative of real files.
 * Assertions target only explicitly listed observations; absence of other findings is not a pass. */
export const supplyScenarios:Scenario[]=[
  {id:"supply/third-party-condition",description:"Buyer conditions payment on its customer’s transfer.",pages:one("3.4. Оплата производится только после поступления средств от конечного заказчика."),expected:{present:["payment"]}},
  {id:"supply/third-party-independence",description:"Explicitly independent payment is not third-party dependency.",pages:one("3.4. Оплата производится независимо от поступления средств от конечного заказчика."),expected:{absent:["payment"]}},
  {id:"supply/banking-units",description:"Banking-day terminology must not be conflated with calendar days.",pages:one("3.2. Оплата в течение 12 банковских дней.\n3.3. Оплата в течение 12 календарных дней."),expected:{present:["unit-review"],absent:["conflict","delay"]}},
  {id:"supply/independent-tranches",description:"Different terms for advance and final instalment are not a conflict.",pages:one("4.1. Аванс оплачивается через 5 рабочих дней.\n4.2. Окончательный платеж производится через 60 календарных дней."),expected:{present:["delay"],absent:["conflict","unit-review"]}},
  {id:"supply/parenthetical-deadline",description:"Numeric day count with a parenthetical spelled-out value is still a deadline.",pages:one("2.1. Оплата производится через 65 (шестьдесят пять) календарных дней."),expected:{present:["delay"],evidence:{key:"delay",page:null,clause:"2.1",contains:"65 (шестьдесят пять) календарных дней"}}},
  {id:"supply/zero-prepayment",description:"Explicit zero prepayment finances procurement at supplier's expense.",pages:one("5.1. Предоплата составляет 0 % стоимости партии."),expected:{present:["advance"]}},
  {id:"supply/positive-prepayment",description:"Positive advance should not be classified as zero.",pages:one("5.1. Аванс составляет 45% цены товара."),expected:{absent:["advance"]}},
  {id:"supply/on-demand-delivery",description:"Delivery timing controlled by buyer is negotiation risk.",pages:one("6.2. Поставка осуществляется по первому требованию Покупателя."),expected:{present:["delivery"]}},
  {id:"supply/acceptance-uncapped",description:"No acceptance window can delay completion.",pages:one("7.3. Срок приемки оборудования не ограничен."),expected:{present:["accept"]}},
  {id:"supply/acceptance-limited",description:"Five-day acceptance window should not be called open-ended.",pages:one("7.3. Приемка оборудования осуществляется в течение 5 рабочих дней."),expected:{absent:["accept"]}},
  {id:"supply/warranty-launch",description:"Warranty beginning at commissioning may defer its start.",pages:one("8.2. Гарантия начинается со дня ввода оборудования в эксплуатацию."),expected:{present:["warranty"]}},
  {id:"supply/warranty-independent",description:"Warranty starting on delivery expressly independent of commissioning.",pages:one("8.3. Гарантийный срок не зависит от ввода оборудования в эксплуатацию."),expected:{absent:["warranty"]}},
  {id:"supply/aggregate-cap-not-rate",description:"Maximum aggregate penalty is not the daily accrual rate.",pages:one("9.1. Неустойка ограничена 10% от стоимости партии, начисляется по 0,05% в день."),expected:{absent:["penalty"]}},
  {id:"supply/above-rate-with-cap",description:"Actual daily rate remains high despite aggregate cap.",pages:one("9.1. Неустойка начисляется по 0,3% в день, но не более 5% стоимости партии."),expected:{present:["penalty"]}},
  {id:"supply/buyer-liability-only",description:"Unlimited buyer liability must not masquerade as supplier liability.",pages:one("9.4. Ответственность Покупателя не ограничена."),expected:{absent:["cap"]}},
  {id:"supply/supplier-liability",description:"Explicit unlimited supplier liability is a supplier-side negotiation risk.",pages:one("9.4. Ответственность Поставщика не ограничена."),expected:{present:["cap"]}},
  {id:"supply/quality-return-prohibition",description:"Prohibited return of conforming goods is not itself a return risk.",pages:one("10.2. Возврат товара надлежащего качества запрещен."),expected:{absent:["return"]}},
  {id:"supply/quantity-evidence",description:"Completeness in an explicit equipment-set specification is evidenced, not certified.",pages:one("1.2. Комплектность: 4 комплекта оборудования. Спецификация № 1."),expected:{coverageFound:["quantity","subject"],coverageMissing:["warranty","payment"]}},
  {id:"supply/missing-annex-reference",description:"An absent attachment reference cannot establish quantity or complete contract.",pages:one("1.2. Количество определяется в Спецификации № 2, которая в предоставленном комплекте документов отсутствует."),expected:{coverageFound:["quantity"],coverageMissing:["payment","price"]}},
  {id:"supply/same-page-quote-utf16",description:"CRLF, emoji and continuation retain exact UTF-16 offsets on one page.",pages:[{page:4,text:"📦 ДОГОВОР\r\n4.2. Покупатель производит окончательный платеж\r\nчерез 75 рабочих дней.\r\nПОДПИСИ СТОРОН"}],expected:{present:["delay"],evidence:{key:"delay",page:4,clause:"4.2",contains:"\r\nчерез 75 рабочих дней."}}},
  {id:"supply/percentage-in-separate-topic",description:"Advance percent in independent window must not elevate a low penalty.",pages:one("6.1. Неустойка 0,05% в день; аванс составляет 80% стоимости партии."),expected:{absent:["penalty"]}},
  {id:"supply/independent-page-clauses",description:"A completed page and a fresh numbered warranty clause must not be joined or falsely blocked.",pages:[{page:9,text:"11.1. Оплата производится через 20 календарных дней."},{page:10,text:"12.3. Гарантия начинается со дня ввода оборудования в эксплуатацию."}],expected:{present:["warranty"],absent:["page-context","delay"],evidence:{key:"warranty",page:10,clause:"12.3",contains:"ввода оборудования в эксплуатацию."}}},
  {id:"supply/word-number-deadline",description:"Written-out Russian duration ideally triggers delay; number-word parsing is not implemented.",pages:one("3.5. Покупатель оплачивает товар через шестьдесят календарных дней."),expected:{present:["delay"]},knownIssue:"Only digit-based deadlines are parsed.",knownErrors:["Missing expected finding: delay"]},
  {id:"supply/implicit-actor-conditional",description:"Vague liability exception requires human review, not an automatic amendment.",pages:one("12.1. Покупатель вправе отказаться от договора только при наличии существенной просрочки поставщика."),expected:{present:["cancel"],manual:["cancel"]}},
];
export type ScenarioOutcome={id:string;description:string;status:"PASS"|"FAIL"|"XFAIL"|"XPASS";errors:string[];knownIssue?:string};
export function evaluateScenario(s:Scenario):ScenarioOutcome{
  const errors:string[]=[];
  try {
    const findings=analyze(s.pages,s.profile??defaults),checks=coverage(s.pages),keys=new Set(findings.map(f=>f.key));
    for(const key of s.expected.present??[])if(!keys.has(key))errors.push("Missing expected finding: "+key);
    for(const key of s.expected.absent??[])if(keys.has(key))errors.push("Unexpected finding: "+key);
    for(const key of s.expected.manual??[]){
      const picked=findings.filter(f=>f.key===key);
      if(!picked.length||!picked.every(f=>f.manualOnly))errors.push("Expected manual-only: "+key);
      else for(const f of picked){let rejected=false;try{protocol("Synthetic test",[f]);}catch{rejected=true;}if(!rejected)errors.push("Manual-only entered protocol: "+key);}
    }
    for(const key of s.expected.coverageFound??[])if(!checks.find(x=>x.key===key)?.found)errors.push("Missing checklist evidence: "+key);
    for(const key of s.expected.coverageMissing??[])if(checks.find(x=>x.key===key)?.found!==false)errors.push("Unexpected checklist evidence: "+key);
    for(const evidence of [...findings,...checks.flatMap(x=>x.evidence?[x.evidence]:[])]){
      const p=s.pages.find(x=>x.page===evidence.page);
      if(!p||evidence.start<0||evidence.end>p.text.length||evidence.end<=evidence.start||p.text.slice(evidence.start,evidence.end)!==evidence.quote)errors.push("Quote offset mismatch");
    }
    if(s.expected.evidence){const x=s.expected.evidence;const f=findings.find(f=>f.key===x.key);if(!f||f.page!==x.page||f.clause!==x.clause||!f.quote.includes(x.contains))errors.push("Expected exact page/clause/quote not found");}
  } catch(e){errors.push("Exception: "+(e instanceof Error?e.message:String(e)))}
  const expectedErrors=s.knownErrors??[];
  const knownMatch=errors.length===expectedErrors.length&&[...errors].sort().every((e,i)=>e===[...expectedErrors].sort()[i]);
  const status=s.knownIssue?(errors.length?(knownMatch?"XFAIL":"FAIL"):"XPASS"):(errors.length?"FAIL":"PASS");
  return {id:s.id,description:s.description,status,errors,knownIssue:s.knownIssue};
}
