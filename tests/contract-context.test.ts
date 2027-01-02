import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyze, coverage, parts, protocol} from '../packages/contract-analyzer/index.ts';
const findings=(text:string)=>analyze([{page:7,text}]);
const has=(text:string,key:string)=>findings(text).some(f=>f.key===key);
test('multiline clauses retain exact original offsets and page',()=>{
 const text='Заголовок\r\n1.2. Покупатель оплачивает товар\r\nв течение 90 календарных дней.\r\n1.3. Поставка за 10 дней.';
 const f=findings(text).find(x=>x.key==='delay')!;
 assert.ok(f);assert.equal(f.clause,'1.2');assert.equal(f.page,7);
 assert.equal(f.quote,text.slice(f.start,f.end));assert.match(f.quote,/оплачивает товар\r\nв течение 90/);assert.doesNotMatch(f.quote,/1.3/);
 assert.equal(parts([{page:7,text}]).length,3);assert.match(protocol('test',[f]),/стр. 7/);
});
test('delivery day count is not payment delay',()=>{
 assert.equal(has('1. Оплата через 10 дней, поставка через 90 дней.','delay'),false);
 assert.equal(has('1. Оплата через 10 дней. Поставка через 90 дней.','delay'),false);
 assert.equal(has('1. Оплата не позднее 90 календарных дней.','delay'),true);
});
test('penalty rate is bound to the penalty phrase; buyer-only and waiver do not create supplier risk',()=>{
 assert.equal(has('Покупатель уплачивает неустойку 0,7% в день.','penalty'),false);
 assert.equal(has('Неустойка не начисляется, аванс составляет 50%.','penalty'),false);
 assert.equal(has('Неустойка составляет 0,05%, аванс составляет 50%.','penalty'),false);
 assert.equal(has('Поставщик уплачивает неустойку\n0,7% за день.','penalty'),true);
});
test('explicit prohibition/negation does not reverse meaning',()=>{
 for(const [text,key] of [
 ['Покупатель не вправе отказаться от договора.', 'cancel'],
 ['Покупатель не вправе расторгнуть договор.', 'cancel'],
 ['Возврат товара надлежащего качества не допускается.', 'return'],
 ['Оплата не зависит от поступления средств от конечного заказчика.', 'payment'],
 ['Штраф не применяется, аванс 1000 рублей.', 'fine'],
 ] as const)assert.equal(has(text,key),false,text);
 assert.equal(has('Покупатель вправе отказаться от договора.','cancel'),true);
 assert.equal(has('Оплата после поступления средств от заказчика.','payment'),true);
});
test('different explicitly identified instalments are not conflict, unqualified differing dates are a check',()=>{
 assert.equal(has('1. Аванс оплачивается через 10 дней.\n2. Остаток оплачивается через 90 дней.','conflict'),false);
 assert.equal(has('Оплата через 10 дней.\nОплата через 50 дней.','conflict'),true);
});
test('coverage reports only keyword evidence and gaps; no fabricated quote for missing item',()=>{
 const checks=coverage([{page:1,text:'1. Оплата в течение 10 дней.'}]);
 assert.equal(checks.find(x=>x.key==='payment')?.found,true);
 assert.equal(checks.find(x=>x.key==='warranty')?.found,false);
 assert.equal(checks.find(x=>x.key==='warranty')?.evidence,undefined);
 assert.ok(checks.every(x=>typeof x.en==='string'&&typeof x.ru==='string'));
});
test('calendar, working, banking and unspecified days are not conflated',()=>{
 const f=findings('1. Оплата через 20 календарных дней.\n2. Оплата через 30 рабочих дней.');
 assert.equal(f.some(x=>x.key==='conflict'),false);
 assert.match(f.find(x=>x.key==='unit-review')!.why,/не пересчитывались/);
 assert.match(findings('Оплата через 90 банковских дней.').find(x=>x.key==='delay')!.why,/банковские дни/);
 assert.match(findings('Оплата через 90 дней.').find(x=>x.key==='delay')!.why,/вид дней не указан/);
});
test('exceptions to prohibitions remain visible for manual review',()=>{
 const f=findings('1. Покупатель не вправе отказаться от договора за исключением случаев просрочки.');
 assert.match(f.find(x=>x.key==='cancel')!.why,/исключение/);
});
test('inverted buyer penalty and explicit supplier cancellation are not buyer-side risks',()=>{
 assert.equal(has('4.1. За нарушение срока оплаты неустойку в размере 0,5% уплачивает Покупатель.','penalty'),false);
 assert.equal(has('6.1. Поставщик вправе в одностороннем порядке отказаться от договора при просрочке оплаты.','cancel'),false);
 assert.equal(has('4.1. Неустойка не начисляется, за исключением случаев просрочки поставщика свыше 30 дней; в таких случаях — 0,5% в день.','penalty'),true);
});
test('all stage and unit groups are compared, without cross-unit conversion',()=>{
 assert.equal(has('2.1. Покупатель оплачивает остаток в течение 10 календарных дней.\n2.2. Покупатель оплачивает остаток в течение 90 календарных дней.','conflict'),true);
 assert.equal(has('2.1. Оплата 10 рабочих дней.\n2.2. Оплата 20 календарных дней.\n2.3. Оплата 60 календарных дней.','conflict'),true);
});
test('cross-page continuation produces a manual-only signal with exact first-page quote',()=>{
 const pages=[{page:1,text:'2.1. Покупатель оплачивает остаток в течение'},{page:2,text:'90 календарных дней после подписания акта.'}];
 const f=analyze(pages).find(x=>x.key==='page-context')!;
 assert.ok(f);assert.equal(f.page,1);assert.equal(f.quote,pages[0].text.slice(f.start,f.end));assert.equal(f.manualOnly,true);
 assert.match(f.why,/стр. 2/);assert.throws(()=>protocol('test',[f]));
});
test('headings and signature blocks are not joined to previous clause',()=>{
 const text='1.1. Оплата 90 дней.\nПОДПИСИ СТОРОН\nПоставщик: __________';
 const p=parts([{page:1,text}]);
 assert.equal(p[0].quote,'1.1. Оплата 90 дней.');
 assert.equal(p.length,3);
});
test('modal inverted buyer obligation is not supplier risk and alternatives are manual-only',()=>{
 assert.equal(has('4.1. За нарушение срока оплаты неустойку 0,5% обязан уплатить Покупатель.','penalty'),false);
 const f=findings('1. Оплата через 20 календарных дней при отсутствии возражений.\n2. Оплата через 45 календарных дней при наличии возражений.').find(x=>x.key==='conflict')!;
 assert.ok(f.manualOnly);assert.throws(()=>protocol('test',[f]));
});
test('all findings from uncertain page-boundary portions are blocked for automatic protocol',()=>{
 const pages=[{page:1,text:'4.1. Ответственность Поставщика не ограничена'},{page:2,text:'стоимостью всей поставки, однако общий предел составляет 5% цены партии.'}];
 const f=analyze(pages);assert.ok(f.some(x=>x.key==='cap'));
 assert.ok(f.every(x=>x.manualOnly));
 assert.throws(()=>protocol('test',f));
});
