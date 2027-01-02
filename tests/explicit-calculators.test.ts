import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { countDays, deadline, charge, debt, runCalculator } from "../packages/legal-calculators/explicit.ts";
const calendar={weekdays:[1,2,3,4,5],closed:["2024-03-01"],opened:["2024-03-02"]};
const base={start:"2024-02-28",end:"2024-03-03",unit:"calendar"} as const;
test("UTC leap-day count and all endpoint conventions",()=>{
  assert.equal(countDays({...base,bounds:"inclusive"}).days,5);
  assert.equal(countDays({...base,bounds:"exclusive-start"}).days,4);
  assert.equal(countDays({...base,bounds:"exclusive-end"}).days,4);
  assert.equal(countDays({...base,bounds:"exclusive-both"}).days,3);
});
test("same day inclusive/exclusive",()=>{
  for(const bounds of ["exclusive-start","exclusive-end","exclusive-both"] as const)
    assert.equal(countDays({...base,end:base.start,bounds}).days,0);
  assert.equal(countDays({...base,end:base.start,bounds:"inclusive"}).days,1);
});
test("valid civil dates across DST and pre-epoch weekdays; never Date-normalizes invalid dates",()=>{
  assert.equal(countDays({start:"2024-03-30",end:"2024-04-01",unit:"calendar",bounds:"inclusive"}).days,3);
  assert.equal(countDays({start:"1969-12-29",end:"1970-01-04",unit:"working",bounds:"inclusive",calendar:{weekdays:[1,2,3,4,5],opened:[],closed:[]}}).days,5);
  for(const end of ["2023-02-29","2024-02-31","2024-3-01","0000-01-01","2024-03-01T00:00:00Z"])
    assert.throws(()=>countDays({...base,end,bounds:"inclusive"}));
});
test("reject reversed/excessive period and unknown endpoint treatment",()=>{
  assert.throws(()=>countDays({...base,end:"2024-02-27",bounds:"inclusive"}));
  assert.throws(()=>countDays({...base,end:"2124-03-01",bounds:"inclusive"}));
  assert.throws(()=>runCalculator({kind:"count-days",input:{...base,bounds:"default"}}));
});
test("working dates use explicit holiday and working-weekend overrides",()=>{
  assert.equal(countDays({...base,bounds:"inclusive",unit:"working",calendar}).days,3);
  assert.equal(countDays({...base,bounds:"exclusive-start",unit:"working",calendar}).days,2);
});
test("reject unspecified or contradictory calendar and duplicate weekday/date",()=>{
  for(const cal of [undefined,{...calendar,weekdays:[1,1]},{...calendar,closed:[...calendar.closed,...calendar.closed]},
    {...calendar,opened:calendar.closed},{...calendar,weekdays:[0]},{...calendar,weekdays:Array(1)},{...calendar,closed:["2024-02-30"]}])
    assert.throws(()=>countDays({...base,unit:"working",bounds:"inclusive",calendar:cal}));
  assert.throws(()=>countDays({...base,bounds:"inclusive",calendar}));
});
test("calendar deadline explicit count start, leap year and year rollover",()=>{
  assert.equal(deadline({start:"2024-02-28",days:2,countFrom:"include-start",unit:"calendar"}).date,"2024-02-29");
  assert.equal(deadline({start:"2024-02-28",days:2,countFrom:"after-start",unit:"calendar"}).date,"2024-03-01");
  assert.equal(deadline({start:"2024-12-31",days:1,countFrom:"after-start",unit:"calendar"}).date,"2025-01-01");
});
test("working deadline skips closed day and counts declared working Saturday",()=>{
  assert.equal(deadline({start:"2024-02-29",days:1,countFrom:"after-start",unit:"working",calendar}).date,"2024-03-02");
  assert.equal(deadline({start:"2024-03-01",days:2,countFrom:"include-start",unit:"working",calendar}).date,"2024-03-04");
});
test("deadline rejects zero, out-of-range dates and unreachable traversal",()=>{
  for(const days of [0,-1,1.5,36501,NaN]) assert.throws(()=>deadline({start:"2024-02-28",days,countFrom:"after-start",unit:"calendar"}));
  assert.throws(()=>deadline({start:"9999-12-31",days:1,countFrom:"after-start",unit:"calendar"}));
  assert.throws(()=>deadline({start:"2024-01-01",days:36500,countFrom:"after-start",unit:"working",calendar:{weekdays:[1],closed:[],opened:[]}}));
});
test("daily decimal rate and exact half-up once over the whole period",()=>{
  const a=charge({principal:"1000,00",ratePercent:"0.5",days:3,rateBasis:"daily"});
  assert.equal(a.charge,"15,00"); assert.equal(a.total,"1015,00");
  assert.equal(charge({principal:"0.50",ratePercent:"1",days:1,rateBasis:"daily"}).charge,"0,01");
  // Three half-kopecks => 1.5 rounds to 2, not per-day rounding to 3.
  assert.equal(charge({principal:"0.50",ratePercent:"1",days:3,rateBasis:"daily"}).charge,"0,02");
});
test("annual denominator explicitly chosen; no implicit leap-year rate",()=>{
  assert.equal(charge({principal:"1000",ratePercent:"36.5",days:10,rateBasis:"annual-365"}).charge,"10,00");
  assert.equal(charge({principal:"1000",ratePercent:"36.5",days:10,rateBasis:"annual-366"}).charge,"9,97");
});
test("cap and zero days/rate, big-integer principal precision",()=>{
  const r=charge({principal:"1000",ratePercent:"1",days:10,rateBasis:"daily",cap:"50"});
  assert.equal(r.uncapped,"100,00"); assert.equal(r.charge,"50,00"); assert.equal(r.total,"1050,00");
  assert.equal(charge({principal:"1000",ratePercent:"1",days:10,rateBasis:"daily",cap:"0"}).charge,"0,00");
  assert.equal(charge({principal:"1000",ratePercent:"1",days:0,rateBasis:"daily"}).charge,"0,00");
  assert.equal(charge({principal:"999999999999.99",ratePercent:"100",days:1,rateBasis:"daily"}).total,"1999999999999,98");
});
test("reject negative/exponent/unsupported precision/rate and extra JSON fields",()=>{
  const input={principal:"10",ratePercent:"1",days:1,rateBasis:"daily"} as const;
  for(const principal of ["-1","1e3","1.001","1,0.0","9999999999999"]) assert.throws(()=>charge({...input,principal}));
  for(const ratePercent of ["-0.1","0.00001","1000.0001"]) assert.throws(()=>charge({...input,ratePercent}));
  assert.throws(()=>runCalculator({kind:"charge",input:{...input,rateBasis:"by-law"}}));
  assert.throws(()=>runCalculator({kind:"charge",input:{...input,source:"unverified"}}));
});
test("debt arithmetic distinguishes outstanding and overpayment",()=>{
  assert.equal(debt({principal:"1000",payments:["333.33","333.33"],otherCharge:"0.01"}).outstanding,"333,35");
  const over=debt({principal:"100",payments:["150"],otherCharge:"20"});
  assert.equal(over.outstanding,"0,00"); assert.equal(over.overpayment,"30,00");
  assert.throws(()=>debt({principal:"100",payments:["-1"],otherCharge:"0"}));
  assert.throws(()=>debt({principal:"100",payments:Array(1),otherCharge:"0"}));
});
test("standalone JSON CLI and fail-closed dispatch",()=>{
  const input={kind:"debt",input:{principal:"100",otherCharge:"0",payments:["20"]}};
  const result=JSON.parse(execFileSync(process.execPath,["packages/legal-calculators/cli.ts",JSON.stringify(input)],{encoding:"utf8"}));
  assert.equal(result.outstanding,"80,00"); assert.match(result.caution,/не проверялись/);
  assert.throws(()=>runCalculator({kind:"limitation",input:{}}));
  assert.throws(()=>runCalculator({kind:"debt",input:input.input,extra:true}));
});
