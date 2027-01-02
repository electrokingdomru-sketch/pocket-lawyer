import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {calculateScenario,emptyCalculator,type CalculatorFields} from "../web/explicit-calculator-model.ts";
import {countDays,deadline,charge,debt} from "../packages/legal-calculators/explicit.ts";
const run=(kind:CalculatorFields["kind"],f:Partial<CalculatorFields>)=>calculateScenario({...emptyCalculator(kind),...f});
const ok=(r:ReturnType<typeof run>)=>{if(!r.ok)throw Error(JSON.stringify(r.issues));return r.scenario};
const invalid=(r:ReturnType<typeof run>,field:string)=>{assert.equal(r.ok,false);if(r.ok)throw Error("unexpected result");assert.ok(r.issues.some(e=>e.field===field),JSON.stringify(r.issues))};
test("UI adapter requires explicit dates, units and inclusion choices rather than assuming them",()=>{
 const r=run("count-days",{});for(const field of ["start","end","unit","bounds"])invalid(r,field);
 invalid(run("deadline",{start:"2024-01-01",days:"5",unit:"calendar"}),"countFrom");
 invalid(run("charge",{principal:"100",rate:"1",days:"3"}),"basis");
 invalid(run("debt",{principal:"100"}),"other");
});
test("working day input preserves exact user-selected weekdays and exception lists",()=>{
 const f={start:"2024-02-28",end:"2024-03-03",unit:"working",bounds:"inclusive",weekdays:[1,2,3,4,5],closed:"2024-03-01\r\n",opened:"\n 2024-03-02\n"};
 const s=ok(run("count-days",f));
 assert.equal(s.kind,"count-days");if(s.kind!=="count-days")throw Error();
 assert.deepEqual(s.input.calendar,{weekdays:[1,2,3,4,5],closed:["2024-03-01"],opened:["2024-03-02"]});
 assert.deepEqual(s.result,countDays(s.input));assert.equal(s.result.days,3);
 // A later hidden-fields edit cannot mutate previously returned assumptions.
 f.weekdays.push(7);assert.equal(s.input.calendar!.weekdays.length,5);
});
test("working mode with empty weekdays, duplicate or conflicting exceptions refuses instead of guessing",()=>{
 const f={start:"2024-02-28",end:"2024-03-03",unit:"working",bounds:"inclusive"};
 invalid(run("count-days",f),"weekdays");
 invalid(run("count-days",{...f,weekdays:[1,1]}),"weekdays");
 invalid(run("count-days",{...f,weekdays:[1],closed:"2024-03-01\n2024-03-01"}),"closed");
 invalid(run("count-days",{...f,weekdays:[1],closed:"2024-03-01",opened:"2024-03-01"}),"opened");
 invalid(run("count-days",{...f,weekdays:[1],opened:"2024-03-01,2024-03-02"}),"opened");
});
test("calendar mode does not silently carry hidden working calendar params",()=>{
 const s=ok(run("count-days",{start:"2024-02-28",end:"2024-03-03",unit:"calendar",bounds:"exclusive-both",weekdays:[1],closed:"malformed",opened:"bad"}));
 if(s.kind!=="count-days")throw Error();assert.ok(!("calendar" in s.input));assert.equal(s.result.days,3);
});
test("cross-leap date and explicit include/after start forwarded exactly",()=>{
 for(const countFrom of ["include-start","after-start"]){
  const s=ok(run("deadline",{start:"2024-02-28",days:"2",unit:"calendar",countFrom}));
  if(s.kind!=="deadline")throw Error();
  assert.deepEqual(s.result,deadline(s.input));assert.equal(s.result.date,countFrom==="include-start"?"2024-02-29":"2024-03-01");
 }
 invalid(run("deadline",{start:"2024-02-30",days:"2",unit:"calendar",countFrom:"after-start"}),"form");
 invalid(run("deadline",{start:"2024-01-01",days:"0",unit:"calendar",countFrom:"after-start"}),"days");
 invalid(run("deadline",{start:"2024-01-01",days:"1e2",unit:"calendar",countFrom:"after-start"}),"days");
});
test("reversed period refuses; excluded same-day boundaries remain valid zero",()=>{
 const f={start:"2024-03-03",end:"2024-03-02",unit:"calendar",bounds:"inclusive"};
 invalid(run("count-days",f),"form");
 const s=ok(run("count-days",{...f,end:f.start,bounds:"exclusive-both"}));
 if(s.kind!=="count-days")throw Error();assert.equal(s.result.days,0);
});
test("charge forwards exact decimal strings, annual denominator and cap zero, without Number rounding",()=>{
 const f={principal:"999999999999,99",rate:"0,0101",days:"366",basis:"annual-366",cap:"0"};
 const s=ok(run("charge",f));if(s.kind!=="charge")throw Error();
 assert.deepEqual(s.input,{principal:f.principal,ratePercent:f.rate,days:366,rateBasis:"annual-366",cap:"0"});
 assert.deepEqual(s.result,charge(s.input));assert.equal(s.result.charge,"0,00");assert.equal(s.result.total,"999999999999,99");
 const noCap=ok(run("charge",{principal:"1000",rate:"0.5",days:"3",basis:"daily"}));if(noCap.kind!=="charge")throw Error();
 assert.ok(!("cap" in noCap.input));assert.equal(noCap.result.charge,"15,00");
});
test("invalid percentages, amounts, cap and excessive days fail before output",()=>{
 const f={principal:"100",rate:"1",days:"1",basis:"daily"};
 for(const [delta,field] of [[{rate:"1000.0001"},"rate"],[{rate:"1e3"},"rate"],[{principal:"10 000"},"principal"],[{cap:"-1"},"cap"],[{days:"36501"},"days"]] as const)invalid(run("charge",{...f,...delta}),field);
});
test("debt preserves duplicate payments and decimal cents; overpayment is separate",()=>{
 const s=ok(run("debt",{principal:"100",other:"0,01",payments:"50,01\n50,01\n"}));if(s.kind!=="debt")throw Error();
 assert.deepEqual(s.input.payments,["50,01","50,01"]);assert.deepEqual(s.result,debt(s.input));
 assert.equal(s.result.outstanding,"0,00");assert.equal(s.result.overpayment,"0,01");
 const none=ok(run("debt",{principal:"100",other:"10"}));if(none.kind!=="debt")throw Error();
 assert.deepEqual(none.input.payments,[]);assert.equal(none.result.outstanding,"110,00");
});
test("bounded newline-only input rejects too many payments/exceptions and mixed tokens",()=>{
 invalid(run("debt",{principal:"1",other:"0",payments:Array(1001).fill("1").join("\n")}),"payments");
 invalid(run("debt",{principal:"1",other:"0",payments:"1;2"}),"payments");
 const many=ok(run("debt",{principal:"1",other:"0",payments:Array(1000).fill("999999999999,99").join("\r\n")}));assert.equal(many.kind,"debt");if(many.kind==="debt")assert.equal(many.input.payments.length,1000);
 invalid(run("count-days",{start:"2024-01-01",end:"2024-02-01",unit:"working",bounds:"inclusive",weekdays:[1],closed:Array(3661).fill("2024-01-02").join("\n")}),"closed");
});
test("public and loopback entry share same browser-local GUI, retained legacy UI and no network/storage calls",()=>{
 const ui=readFileSync(new URL("../web/explicit-calculator.tsx",import.meta.url),"utf8"),model=readFileSync(new URL("../web/explicit-calculator-model.ts",import.meta.url),"utf8"),app=readFileSync(new URL("../web/app.tsx",import.meta.url),"utf8");
 assert.match(app,/<ExplicitCalculator t=\{t\}\/><CalculatorTool \/>/);
 assert.match(app,/penalty\(f\.amount, f\.rate, f\.start, f\.end, f\.cap\)/);
 assert.match(model,/legal-calculators\/explicit\.ts/);
 assert.doesNotMatch(ui+model,/\b(fetch|XMLHttpRequest|localStorage|sessionStorage|sendBeacon)\s*\(/);
 assert.doesNotMatch(ui,/maxLength:/);assert.match(ui,/aria-live="polite"/);assert.match(ui,/setOutcome\(null\)/);assert.match(ui,/официальный производственный календарь/i);
});
