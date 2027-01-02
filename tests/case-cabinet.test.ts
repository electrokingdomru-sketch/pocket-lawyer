import { test } from "node:test";
import assert from "node:assert/strict";
import { CaseCabinet } from "../packages/case-cabinet/index.ts";
const password="synthetic unrelated test passphrase";
const fixture=()=>{const c=new CaseCabinet(),id=c.createCase("Synthetic case");return {c,id};};
test("case lifecycle preserves status and distinct IDs",()=>{
  const {c,id}=fixture();const other=c.createCase("Second");assert.notEqual(id,other);
  c.renameCase(id,"Renamed");c.setStatus(id,"paused");c.setStatus(other,"closed");
  assert.deepEqual(c.snapshot().cases.map(x=>[x.title,x.status]),[["Renamed","paused"],["Second","closed"]]);
});
test("notes, tasks and version markers with no document bodies",()=>{
  const {c,id}=fixture();const note=c.addNote(id,"Synthetic note"),task=c.addTask(id,"Check tomorrow","2028-02-29"),v=c.addVersion(id);
  c.setTaskDone(id,task,true);
  const x=c.snapshot().cases[0];
  assert.equal(x.notes[0].id,note);assert.equal(x.tasks[0].done,true);
  assert.deepEqual(Object.keys(x.versions[0]).sort(),["createdAt","id"]);assert.equal(x.versions[0].id,v);
  assert.equal(c.addTask(id,"No date",null).length,36);
});
test("deletion and clear remove entries in memory only",()=>{
  const {c,id}=fixture();const n=c.addNote(id,"Synthetic note");
  c.removeItem(id,"notes",n);assert.equal(c.snapshot().cases[0].notes.length,0);
  c.deleteCase(id);assert.equal(c.snapshot().cases.length,0);
  c.createCase("Another");c.clear();assert.deepEqual(c.snapshot(),{version:1,cases:[]});
});
test("snapshots are detached; failed mutations atomic",()=>{
  const {c,id}=fixture();const before=c.snapshot();const snapshot=c.snapshot();snapshot.cases[0].title="tampered";
  assert.deepEqual(c.snapshot(),before);
  assert.throws(()=>c.renameCase(id," "));
  assert.throws(()=>c.setStatus(id,"unknown" as never));
  assert.throws(()=>c.addTask(id,"Task","2027-02-29"));
  assert.deepEqual(c.snapshot(),before);
});
test("invalid dates, invalid IDs and text/size bounds refuse",()=>{
  const {c,id}=fixture();
  for(const d of ["2024-02-31","0000-01-01","2024-1-01","2024-01-01T00:00:00Z"])
    assert.throws(()=>c.addTask(id,"Task",d));
  assert.throws(()=>c.createCase("x".repeat(201)));
  assert.throws(()=>c.addNote(id,"x".repeat(4001)));
  assert.throws(()=>c.addNote(id,"bad\u0000"));
  assert.throws(()=>c.setTaskDone(id,"missing",true));
  assert.throws(()=>c.deleteCase("missing"));
});
test("case count cap and atomic aggregate UTF-8 byte limit",()=>{
  const c=new CaseCabinet();const a=c.createCase("A"),b=c.createCase("B"),note="я".repeat(4000);
  for(let i=0;i<50;i++)c.addNote(a,note);
  assert.throws(()=>c.addNote(a,note));
  let refused=false;
  for(let i=0;i<50;i++){const before=c.snapshot();try{c.addNote(b,note);}catch{refused=true;assert.deepEqual(c.snapshot(),before);break;}}
  assert.equal(refused,true);
  const many=new CaseCabinet();for(let i=0;i<100;i++)many.createCase("Case "+i);
  assert.throws(()=>many.createCase("Overflow"));
});
test("encrypted round trip preserves exact snapshot without mutating original",async()=>{
  const {c,id}=fixture();c.addNote(id,"Секретный синтетический текст");c.addTask(id,"Synthetic task","2027-12-31");c.addVersion(id);
  const before=c.snapshot(),raw=await c.exportEncrypted(password);
  assert.ok(!raw.includes("Секретный"));assert.ok(!raw.includes(id));
  const recovered=await CaseCabinet.importEncrypted(raw,password);
  assert.deepEqual(recovered.snapshot(),before);recovered.clear();assert.deepEqual(c.snapshot(),before);
});
test("repeat export uses fresh random salt, IV and ciphertext",async()=>{
  const {c}=fixture();
  const a=JSON.parse(await c.exportEncrypted(password)),b=JSON.parse(await c.exportEncrypted(password));
  assert.notEqual(a.salt,b.salt);assert.notEqual(a.iv,b.iv);assert.notEqual(a.data,b.data);
  assert.equal(a.iterations,600000);assert.equal(a.cipher,"AES-256-GCM");
});
test("wrong passphrase and tampered ciphertext refuse, original stays intact",async()=>{
  const {c}=fixture();const before=c.snapshot(),raw=await c.exportEncrypted(password);
  await assert.rejects(CaseCabinet.importEncrypted(raw,"different synthetic passphrase"),/Backup refused/);
  const v=JSON.parse(raw);v.data=(v.data[0]==="A"?"B":"A")+v.data.slice(1);
  await assert.rejects(CaseCabinet.importEncrypted(JSON.stringify(v),password),/Backup refused/);
  assert.deepEqual(c.snapshot(),before);
});
test("malformed header, unexpected fields, wrong version, KDF abuse refuse",async()=>{
  const {c}=fixture();const raw=await c.exportEncrypted(password),obj=JSON.parse(raw);
  for(const replacement of [{version:2},{iterations:1},{iterations:2**31},{kdf:"none"},{cipher:"none"},{salt:"!"},{iv:"AAAA"},{unexpected:"data"}])
    await assert.rejects(CaseCabinet.importEncrypted(JSON.stringify({...obj,...replacement}),password),/Backup refused/);
  await assert.rejects(CaseCabinet.importEncrypted(raw.replace('{"format":','{"format":"duplicate","format":'),password),/Backup refused/);
  await assert.rejects(CaseCabinet.importEncrypted("x".repeat(700001),password),/Backup refused/);
});
test("AAD authenticates salt/IV and bounded passphrase required",async()=>{
  const {c}=fixture();await assert.rejects(c.exportEncrypted("short"));await assert.rejects(c.exportEncrypted("x".repeat(257)));await assert.rejects(c.exportEncrypted(" ".repeat(12)));
  await assert.rejects(c.exportEncrypted("\ud800".repeat(12)));
  const v=JSON.parse(await c.exportEncrypted(password));const iv=Uint8Array.from(atob(v.iv),(x:string)=>x.charCodeAt(0));iv[0]^=1;v.iv=btoa(String.fromCharCode(...iv));
  await assert.rejects(CaseCabinet.importEncrypted(JSON.stringify(v),password),/Backup refused/);
});
test("schema rejects even authenticated untrusted data and duplicate IDs",async()=>{
  const {c}=fixture();
  // Independent synthetic producer with known key: authentic bytes alone do not prove schema.
  const salt=crypto.getRandomValues(new Uint8Array(16)),enc=new TextEncoder();
  const source=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveKey"]);
  const secret=await crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",iterations:600000,salt},source,{name:"AES-GCM",length:256},false,["encrypt"]);
  for(const bad of [{version:1,cases:[c.snapshot().cases[0],c.snapshot().cases[0]]},{version:1,cases:[],documents:[{data:"bad"}]},{version:1,cases:[{...c.snapshot().cases[0],status:"bad"}]}]){
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const h={format:"PocketLawyerCabinet",version:1,kdf:"PBKDF2-SHA256",iterations:600000,cipher:"AES-256-GCM",salt:btoa(String.fromCharCode(...salt)),iv:btoa(String.fromCharCode(...iv))};
    const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:enc.encode(JSON.stringify(h)),tagLength:128},secret,enc.encode(JSON.stringify(bad))));
    await assert.rejects(CaseCabinet.importEncrypted(JSON.stringify({...h,data:btoa(String.fromCharCode(...encrypted))}),password),/Backup refused/);
  }
});
test("only one KDF operation at a time and recovery remains usable",async()=>{
  const {c}=fixture();const pending=c.exportEncrypted(password);
  await assert.rejects(c.exportEncrypted(password),/Backup busy/);const raw=await pending;
  assert.deepEqual((await CaseCabinet.importEncrypted(raw,password)).snapshot(),c.snapshot());
});
