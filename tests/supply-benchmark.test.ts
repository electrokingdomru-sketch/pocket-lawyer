import {test} from "node:test";
import assert from "node:assert/strict";
import {supplyScenarios,evaluateScenario} from "../packages/benchmark-suite/supply-scenarios.ts";
test("synthetic supply scenario identifiers are unique and failures explicitly tracked",()=>{
 assert.ok(supplyScenarios.length>=15&&supplyScenarios.length<=25);
 assert.equal(new Set(supplyScenarios.map(s=>s.id)).size,supplyScenarios.length);
 for(const s of supplyScenarios){
   const out=evaluateScenario(s);
   assert.equal(out.status,s.knownIssue?"XFAIL":"PASS",s.id+": "+out.errors.join("; "));
   if(s.knownIssue)assert.ok(out.errors.length>0,s.id+" requires re-evaluation after unexpected pass");
 }
});
