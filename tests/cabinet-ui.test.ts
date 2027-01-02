import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {CaseCabinet} from "../packages/case-cabinet/index.ts";
import {applyCabinetAction,applyCabinetDeletion,adoptCabinetPreview,summarizeCabinet,backupFileAllowed,readEncryptedBackup,passphraseAllowed,MAX_BACKUP_BYTES} from "../web/cabinet-ui-model.ts";
const password="Synthetic only 🧪 passphrase";
const make=()=>{const c=new CaseCabinet();const id=applyCabinetAction(c,{kind:"create",title:"Synthetic case"})!;return {c,id};};
test("UI lifecycle reuses core and preserves complete synthetic case, note, user date and opaque marker",()=>{
 const {c,id}=make();applyCabinetAction(c,{kind:"rename",id,title:"Renamed"});
 applyCabinetAction(c,{kind:"status",id,status:"paused"});
 applyCabinetAction(c,{kind:"note",id,text:"Synthetic note"});
 applyCabinetAction(c,{kind:"task",id,title:"User task",dueDate:"2027-02-28"});
 applyCabinetAction(c,{kind:"task",id,title:"No date",dueDate:""});
 const first=c.snapshot().cases[0].tasks[0];
 applyCabinetAction(c,{kind:"done",id,taskId:first.id,done:true});
 applyCabinetAction(c,{kind:"version",id});
 const s=c.snapshot(),a=s.cases[0];
 assert.equal(a.title,"Renamed");assert.equal(a.status,"paused");assert.equal(a.notes[0].text,"Synthetic note");assert.equal(a.tasks[0].dueDate,"2027-02-28");assert.equal(a.tasks[0].done,true);assert.equal(a.tasks[1].dueDate,null);
 assert.deepEqual(Object.keys(a.versions[0]).sort(),["createdAt","id"]);assert.deepEqual(summarizeCabinet(s),{cases:1,notes:1,tasks:2,versions:1});
});
test("UI mutations refuse invalid date/title/status and retain original snapshot",()=>{
 const {c,id}=make(),before=c.snapshot();
 assert.throws(()=>applyCabinetAction(c,{kind:"task",id,title:"Invalid date",dueDate:"2027-02-29"}));
 assert.throws(()=>applyCabinetAction(c,{kind:"rename",id,title:"  "}));
 assert.throws(()=>applyCabinetAction(c,{kind:"status",id,status:"invalid" as any}));
 assert.deepEqual(c.snapshot(),before);
});
test("every destructive target needs exact affirmative confirmation",()=>{
 const {c,id}=make();applyCabinetAction(c,{kind:"note",id,text:"Synthetic"});
 const before=c.snapshot(),itemId=before.cases[0].notes[0].id;
 for(const a of [{kind:"case",id},{kind:"item",id,collection:"notes",itemId},{kind:"all"}] as const)assert.throws(()=>applyCabinetDeletion(c,a,false));
 assert.throws(()=>applyCabinetDeletion(c,{kind:"all"},1 as any));
 assert.deepEqual(c.snapshot(),before);
 applyCabinetDeletion(c,{kind:"item",id,collection:"notes",itemId},true);assert.equal(c.snapshot().cases[0].notes.length,0);
 applyCabinetDeletion(c,{kind:"case",id},true);assert.equal(c.snapshot().cases.length,0);
 const {c:other}=make();applyCabinetDeletion(other,{kind:"all"},true);assert.equal(other.snapshot().cases.length,0);
});
test("local file validation rejects empty, oversized and invalid UTF-8 without trusting MIME",async()=>{
 assert.equal(backupFileAllowed(new Blob([])),false);
 assert.equal(backupFileAllowed(new Blob([new Uint8Array(MAX_BACKUP_BYTES+1)])),false);
 await assert.rejects(readEncryptedBackup(new Blob([new Uint8Array(MAX_BACKUP_BYTES+1)])));
 await assert.rejects(readEncryptedBackup(new Blob([Uint8Array.of(0xff)])));
 const input='{"synthetic":true}';assert.equal(await readEncryptedBackup(new Blob([input],{type:"application/octet-stream"})),input);
 assert.equal(await readEncryptedBackup(new Blob(["\ufeff"+input])),"\ufeff"+input);
});
test("passphrase length and Unicode validation preserves exact whitespace, no normalization",()=>{
 assert.ok(passphraseAllowed(password));assert.ok(passphraseAllowed("  synthetic pass  "));
 for(const s of ["","   ","short","x".repeat(257),"synthetic pass \ud800","\udfff synthetic pass"])assert.equal(passphraseAllowed(s),false);
 assert.ok(passphraseAllowed("🙂".repeat(12)));
});
test("encrypted download payload, separate import preview, explicit adoption and failure preserve original",async()=>{
 const {c,id}=make();applyCabinetAction(c,{kind:"note",id,text:"Synthetic private test note"});
 const text=await c.exportEncrypted(password);
 assert.ok(!text.includes("Synthetic private test note"));assert.ok(!text.includes(password));
 const current=new CaseCabinet();current.createCase("Existing synthetic");
 const before=current.snapshot();
 await assert.rejects(CaseCabinet.importEncrypted(await readEncryptedBackup(new Blob([text])),"incorrect synthetic passphrase"));
 assert.deepEqual(current.snapshot(),before);
 const preview=await CaseCabinet.importEncrypted(await readEncryptedBackup(new Blob([text])),password);
 assert.deepEqual(preview.snapshot(),c.snapshot());assert.deepEqual(current.snapshot(),before);
 assert.throws(()=>adoptCabinetPreview(current,preview,false));
 assert.throws(()=>adoptCabinetPreview(current,current,true));
 assert.deepEqual(current.snapshot(),before);
 const adopted=adoptCabinetPreview(current,preview,true);assert.equal(adopted,preview);
 assert.deepEqual(current.snapshot(),before);assert.deepEqual(adopted.snapshot(),c.snapshot());
});
test("UI source keeps cabinet across tab navigation while clearing password DOM inputs and guarding late async results",()=>{
 const ui=readFileSync(new URL("../web/cabinet-ui.tsx",import.meta.url),"utf8"),model=readFileSync(new URL("../web/cabinet-ui-model.ts",import.meta.url),"utf8"),app=readFileSync(new URL("../web/app.tsx",import.meta.url),"utf8");
 assert.match(app,/state\(\(\)=>new CaseCabinet\(\)\)/);
 assert.match(app,/tab === 7 && <CabinetUI/);
 assert.match(ui,/isSecureContext/);assert.match(ui,/crypto\?\.subtle/);
 assert.match(ui,/alive\.current=false;for\(const input of inputs\)if\(input\)input\.value=""/);
 assert.match(ui,/clearPasswords\(\);[\s\S]{0,400}passphraseAllowed\(pass\)/);
 assert.match(ui,/if\(!alive\.current\)return;\s*download\(/);
 assert.match(ui,/CaseCabinet\.importEncrypted\(raw,pass\);\s*if\(!alive\.current\)return;\s*setPreview\(candidate\)/);
 assert.match(ui,/adoptCabinetPreview\(cabinet,preview,true\)/);assert.match(ui,/disabled=\{!confirmRestore\}/);
 assert.doesNotMatch(ui+model,/\b(fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB)\b|dangerouslySetInnerHTML/);
});
