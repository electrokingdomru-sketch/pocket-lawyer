import test from "node:test";
import assert from "node:assert/strict";
import {draftKinds,emptyDraft,validateDraft,makeGuidedDraft,parseRubles,type DraftFields} from "../packages/document-builder/guided.ts";
import {docx} from "../packages/document-builder/index.ts";
import {extract} from "../packages/document-builder/read.ts";
import {unzipSync,strFromU8} from "fflate";
const today="2027-01-02";
const base:DraftFields={...emptyDraft(today),to:"ООО Тестовый получатель",toContact:"Тестовый адрес 1",from:"Заявитель Тест",fromContact:"test@example.invalid",subject:"Условный предмет",date:"2026-12-01",facts:"Синтетическое событие, никаких реальных данных.",evidenceStatus:"statement",request:"Просьба рассмотреть обращение."};
const check=(delta:Partial<DraftFields>,field:keyof DraftFields,code?:string)=>assert.ok(validateDraft({...base,kind:"Жалоба",...delta},today).some(x=>x.field===field&&(!code||x.code===code)));
test("all five draft types retain named parties, unsigned note and Russian output",()=>{
 for(const kind of draftKinds){
  const f={...base,kind,price:kind==="Претензия"?"120,50":"",amount:kind==="Требование об оплате"?"112.34":"",reference:kind==="Требование об оплате"?"Счёт TEST-001":"",dueDate:kind==="Требование об оплате"?"2026-12-15":""};
  assert.deepEqual(validateDraft(f,today),[]);
  const r=makeGuidedDraft(f,today);assert.ok(r.text.startsWith(kind.toUpperCase()+" · ЧЕРНОВИК"));assert.match(r.text,/Кому: ООО Тестовый получатель/);assert.match(r.text,/Подпись: _+/);assert.match(r.text,/Правовое основание и применимость норм не установлены/);assert.match(r.text,/сервис ничего не отправляет/);assert.doesNotMatch(r.text,/ст\. \d+|ГК РФ/);
 }
});
test("party name and known recipient channel/sender contact are required",()=>{
 for(const k of ["to","toContact","from","fromContact"] as const)check({[k]:" "},k,"required");
 check({to:"_____"},"to","invalid");check({from:"\n"},"from","required");
});
test("missing subject, circumstances, concrete request fail separately by step",()=>{
 for(const k of ["subject","facts","request"] as const)check({[k]:""},k,"required");
 assert.equal(validateDraft({...base,kind:"Жалоба",facts:""},today).find(x=>x.field==="facts")?.step,1);
});
test("kind and evidence status must be enumerated",()=>{
 check({kind:"Счёт" as any},"kind","choice");check({evidenceStatus:"other"},"evidenceStatus","choice");check({evidenceStatus:""},"evidenceStatus","required");
});
test("documents claimed without identified evidence rejected; applicant-only caveat persists",()=>{
 check({evidenceStatus:"documents",evidence:" "},"evidence","required");
 const r=makeGuidedDraft({...base,kind:"Жалоба",evidenceStatus:"unknown"},today);
 assert.match(r.text,/Наличие доказательств не установлено/);assert.ok(r.warnings.some(w=>w.includes("не подтверждено")));
 const d=makeGuidedDraft({...base,kind:"Жалоба",evidenceStatus:"documents",evidence:"Условная квитанция TEST-001"},today);
 assert.match(d.text,/содержание не проверено/);assert.match(d.text,/Условная квитанция/);
});
test("dates reject invalid calendar values, future and reversed draft date",()=>{
 check({date:"2026-02-29"},"date","invalid");check({date:"2027-01-03"},"date","future");check({draftedOn:"2026-11-30"},"draftedOn","chronology");
 assert.deepEqual(validateDraft({...base,kind:"Жалоба",date:"2024-02-29"},today),[]);
});
test("prior communication requires both fields and chronological date",()=>{
 check({priorDate:"2026-12-10"},"priorDetails","required");
 check({priorDetails:"Запрос направлен"},"priorDate","required");
 check({priorDate:"2026-11-30",priorDetails:"Запрос"},"priorDate","chronology");
 check({priorDate:"2027-01-03",priorDetails:"Запрос"},"priorDate","future");
});
test("consumer price separate from claim amount and unverified technical classification",()=>{
 check({kind:"Претензия",price:""},"price","required");
 const r=makeGuidedDraft({...base,price:"1000,05",amount:"300.20",complex:"Передан 01.12.2026; характеристики указаны заявителем."},today);
 assert.match(r.text,/Заявленная цена товара: 1000,05 ₽/);assert.match(r.text,/Заявленная сумма требования: 300,20 ₽/);assert.match(r.text,/классификация не проверена/);
});
test("currency decimal parsing is exact and rejects zeros, negative, exponent, extra decimals and spaces",()=>{
 for(const s of ["0","0.00","-1","1e3","1,234","1 000","9999999999999","NaN"])assert.equal(parseRubles(s),null);
 assert.equal(parseRubles("999999999999,99"),99999999999999n);
 assert.equal(parseRubles("0.01"),1n);
 check({amount:"0"},"amount","positive");
});
test("overdue payment demand requires due date, obligation reference and positive sum",()=>{
 const pay={kind:"Требование об оплате" as const};
 for(const k of ["amount","dueDate","reference"] as const)check(pay,k,"required");
 const good={...base,...pay,reference:"Договор TEST",dueDate:"2026-12-31",amount:"4200"};
 assert.deepEqual(validateDraft(good,today),[]);
 assert.match(makeGuidedDraft(good,today).text,/Факт просрочки, размер задолженности и наличие возражений требуют проверки/);
 for(const d of ["2026-11-30","2027-01-02","2027-02-01"])check({...good,dueDate:d},"dueDate","chronology");
});
test("requested deadline and user legal basis are not represented as statutory",()=>{
 check({deadline:"2026-12-31"},"deadline","chronology");
 const r=makeGuidedDraft({...base,kind:"Заявление",deadline:"2027-02-01",basis:"Условная ссылка заявителя, не проверена",assumptions:"Неизвестны полномочия."},today);
 assert.match(r.text,/срок предложен заявителем; соответствие закону не проверено/);assert.match(r.text,/Указано заявителем, не проверено/);assert.match(r.text,/Неизвестны полномочия/);
});
test("overlong, control and bidi values refused; source XML markup escaped",()=>{
 check({facts:"x".repeat(5001)},"facts","length");check({to:"A\u0000B"},"to","invalid");check({facts:"A\u202eB"},"facts","invalid");check({to:"Name\nОт: placeholder"},"to","invalid");
 const r=makeGuidedDraft({...base,kind:"Обращение",facts:"Условное <test> & test."},today);
 const xml=strFromU8(unzipSync(docx(r.text))["word/document.xml"]);
 assert.match(xml,/&lt;test&gt; &amp; test\./);assert.match(xml,/ПОМЕТКА К ЧЕРНОВИКУ/);
});
test("invalid draft cannot be rendered even by direct core invocation",()=>{
 assert.throws(()=>makeGuidedDraft(emptyDraft(today),today));
 assert.throws(()=>makeGuidedDraft({...base,kind:"Жалоба",date:"invalid"},today));
});

test("XML-invalid noncharacters and lone surrogates rejected; valid emoji survives DOCX round trip",async()=>{
 for(const bad of ["\ufffe","\uffff","\ud800","\udfff","\u000b","\u000c"])check({facts:"Синтетический факт "+bad},"facts","invalid");
 const f={...base,kind:"Жалоба" as const,facts:"Синтетический факт с emoji 🙂 и переносом\nстроки."};
 assert.deepEqual(validateDraft(f,today),[]);
 const r=makeGuidedDraft(f,today);
 const pages=await extract(Buffer.from(docx(r.text)),"docx");
 assert.match(pages.map(p=>p.text).join("\n"),/emoji 🙂/);
});
