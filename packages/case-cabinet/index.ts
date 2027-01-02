// Experimental, in-memory only. No localStorage, IndexedDB, filesystem, network,
// document bodies, account or legal deadline inference. Encryption is explicit.
export type CaseStatus="open"|"paused"|"closed";
type Note={id:string;text:string;createdAt:string};
type Task={id:string;title:string;dueDate:string|null;done:boolean;createdAt:string};
type Version={id:string;createdAt:string};
export type LegalCase={id:string;title:string;status:CaseStatus;createdAt:string;notes:Note[];tasks:Task[];versions:Version[]};
export type CabinetSnapshot={version:1;cases:LegalCase[]};
const plainCap=500_000;
const backupCap=700_000;
const kdfIterations=600_000;
const utf8=new TextEncoder();
const utf8Strict=new TextDecoder("utf-8",{fatal:true});
const idPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
type RecordValue=Record<string,unknown>;
function object(v:unknown,keys:string[]):RecordValue{
  if(!v||typeof v!=="object"||Array.isArray(v))throw Error("Schema");
  const o=v as RecordValue;
  if(Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))throw Error("Fields");
  return o;
}
function list(v:unknown,max:number):unknown[]{
  if(!Array.isArray(v)||v.length>max)throw Error("List");
  return Array.from(v); // reject sparse entries during validation
}
function str(v:unknown,max:number):string{
  if(typeof v!=="string"||!v.trim()||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(v))throw Error("Text");
  return v;
}
function timestamp(v:unknown):string{
  if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)||v.startsWith("0000")||
      !Number.isFinite(Date.parse(v))||new Date(v).toISOString()!==v)throw Error("Timestamp");
  return v;
}
function due(v:unknown):string|null{
  if(v===null)return null;
  if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v)||v.startsWith("0000")||
      !Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)throw Error("Due date");
  return v;
}
function status(v:unknown):CaseStatus{
  if(v!=="open"&&v!=="paused"&&v!=="closed")throw Error("Status");
  return v;
}
function validate(v:unknown):CabinetSnapshot {
  const root=object(v,["version","cases"]);
  if(root.version!==1)throw Error("Version");
  const ids=new Set<string>();
  function id(v:unknown){
    if(typeof v!=="string"||!idPattern.test(v)||ids.has(v))throw Error("Identifier");
    ids.add(v); return v;
  }
  const cases=list(root.cases,100).map(raw=>{
    const c=object(raw,["id","title","status","createdAt","notes","tasks","versions"]);
    const caseId=id(c.id);
    const notes=list(c.notes,50).map(v=>{
      const n=object(v,["id","text","createdAt"]);
      return {id:id(n.id),text:str(n.text,4000),createdAt:timestamp(n.createdAt)};
    });
    const tasks=list(c.tasks,100).map(v=>{
      const t=object(v,["id","title","dueDate","done","createdAt"]);
      if(typeof t.done!=="boolean")throw Error("Done");
      return {id:id(t.id),title:str(t.title,300),dueDate:due(t.dueDate),done:t.done,createdAt:timestamp(t.createdAt)};
    });
    const versions=list(c.versions,100).map(v=>{
      const x=object(v,["id","createdAt"]);
      return {id:id(x.id),createdAt:timestamp(x.createdAt)};
    });
    return {id:caseId,title:str(c.title,200),status:status(c.status),createdAt:timestamp(c.createdAt),notes,tasks,versions};
  });
  return {version:1,cases};
}
function encoded(s:CabinetSnapshot){
  const bytes=utf8.encode(JSON.stringify(s));
  if(bytes.length>plainCap){bytes.fill(0);throw Error("Cabinet capacity");}
  return bytes;
}
function cryptoAPI(){
  const c=globalThis.crypto;
  if(!c||!c.subtle||typeof c.randomUUID!=="function")throw Error("WebCrypto unavailable");
  return c;
}
function newId(){return cryptoAPI().randomUUID();}
function now(){return new Date().toISOString();}
function b64(bytes:Uint8Array){
  let s="";
  for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(s);
}
function decode(s:unknown,max:number,min:number=max):Uint8Array<ArrayBuffer>{
  if(typeof s!=="string"||s.length>4*Math.ceil(max/3)||!/^[A-Za-z0-9+/]*={0,2}$/.test(s)||s.length%4!==0)throw Error("Base64");
  const raw=atob(s);
  if(raw.length<min||raw.length>max)throw Error("Length");
  const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
  if(b64(bytes)!==s)throw Error("Noncanonical encoding");
  return bytes;
}
type Header={format:"PocketLawyerCabinet";version:1;kdf:"PBKDF2-SHA256";iterations:600000;cipher:"AES-256-GCM";salt:string;iv:string};
function header(salt:Uint8Array,iv:Uint8Array):Header{
  return {format:"PocketLawyerCabinet",version:1,kdf:"PBKDF2-SHA256",iterations:kdfIterations,cipher:"AES-256-GCM",salt:b64(salt),iv:b64(iv)};
}
function aad(h:Header){return utf8.encode(JSON.stringify(h));}
async function key(password:string,salt:Uint8Array<ArrayBuffer>,usage:"encrypt"|"decrypt"){
  if(typeof password!=="string"||password.length>256||!password.trim()||Array.from(password).length<12)throw Error("Passphrase length");
  // No normalization; the exact passphrase is needed on recovery. JS string
  // memory/GC cannot be reliably wiped; only our temporary encoded bytes are.
  const bytes=utf8.encode(password);
  try{
    if(utf8Strict.decode(bytes)!==password)throw Error("Malformed passphrase");
    const c=cryptoAPI();
    const material=await c.subtle.importKey("raw",bytes,"PBKDF2",false,["deriveKey"]);
    return await c.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations:kdfIterations},material,
      {name:"AES-GCM",length:256},false,[usage]);
  }finally{bytes.fill(0);}
}
let busy=false;
async function encrypt(s:CabinetSnapshot,password:string){
  if(busy)throw Error("Backup busy");
  busy=true;
  let plain:Uint8Array<ArrayBuffer>|undefined;
  try{
    plain=encoded(s);
    const c=cryptoAPI(),salt=c.getRandomValues(new Uint8Array(16)),iv=c.getRandomValues(new Uint8Array(12)),h=header(salt,iv);
    const secret=await key(password,salt,"encrypt");
    const data=new Uint8Array(await c.subtle.encrypt({name:"AES-GCM",iv,additionalData:aad(h),tagLength:128},secret,plain));
    return JSON.stringify({...h,data:b64(data)});
  }finally{plain?.fill(0);busy=false;}
}
async function decrypt(raw:string,password:string){
  if(busy)throw Error("Backup busy");
  busy=true;
  let plain:Uint8Array<ArrayBuffer>|undefined;
  try{
    if(typeof raw!=="string"||raw.length>backupCap)throw Error("Backup size");
    const parsed:unknown=JSON.parse(raw);
    const o=object(parsed,["format","version","kdf","iterations","cipher","salt","iv","data"]);
    // Reject duplicate/noncanonical fields and unbounded/unrecognized KDF settings
    // before invoking WebCrypto. Envelopes exported by this module are compact JSON.
    if(JSON.stringify(parsed)!==raw||o.format!=="PocketLawyerCabinet"||o.version!==1||o.kdf!=="PBKDF2-SHA256"||
        o.iterations!==kdfIterations||o.cipher!=="AES-256-GCM")throw Error("Header");
    const salt=decode(o.salt,16),iv=decode(o.iv,12),data=decode(o.data,plainCap+16,16);
    const c=cryptoAPI(),h=header(salt,iv),secret=await key(password,salt,"decrypt");
    plain=new Uint8Array(await c.subtle.decrypt({name:"AES-GCM",iv,additionalData:aad(h),tagLength:128},secret,data));
    if(plain.length>plainCap)throw Error("Plaintext size");
    const text=utf8Strict.decode(plain),snapshot:unknown=JSON.parse(text);
    if(JSON.stringify(snapshot)!==text)throw Error("Noncanonical snapshot");
    return validate(snapshot);
  }catch{throw Error("Backup refused: invalid format, damaged data or incorrect passphrase");}
  finally{plain?.fill(0);busy=false;}
}
export class CaseCabinet {
  #state:CabinetSnapshot={version:1,cases:[]};
  snapshot():CabinetSnapshot{return structuredClone(this.#state);}
  #edit<T>(fn:(state:CabinetSnapshot)=>T):T{
    const draft=this.snapshot(), result=fn(draft), validated=validate(draft);
    encoded(validated).fill(0);
    this.#state=validated;
    return result;
  }
  #find(state:CabinetSnapshot,id:string){
    const c=state.cases.find(x=>x.id===id);
    if(!c)throw Error("Unknown case");
    return c;
  }
  createCase(title:string):string{
    return this.#edit(s=>{
      const id=newId();s.cases.push({id,title,status:"open",createdAt:now(),notes:[],tasks:[],versions:[]});return id;
    });
  }
  renameCase(id:string,title:string){this.#edit(s=>{this.#find(s,id).title=title;});}
  setStatus(id:string,value:CaseStatus){this.#edit(s=>{this.#find(s,id).status=value;});}
  addNote(id:string,text:string):string{
    return this.#edit(s=>{const n={id:newId(),text,createdAt:now()};this.#find(s,id).notes.push(n);return n.id;});
  }
  addTask(id:string,title:string,dueDate:string|null):string{
    return this.#edit(s=>{const t={id:newId(),title,dueDate,done:false,createdAt:now()};this.#find(s,id).tasks.push(t);return t.id;});
  }
  setTaskDone(id:string,taskId:string,value:boolean){
    this.#edit(s=>{const t=this.#find(s,id).tasks.find(x=>x.id===taskId);if(!t)throw Error("Unknown task");t.done=value;});
  }
  addVersion(id:string):string{
    return this.#edit(s=>{const v={id:newId(),createdAt:now()};this.#find(s,id).versions.push(v);return v.id;});
  }
  removeItem(id:string,collection:"notes"|"tasks"|"versions",itemId:string){
    if(collection!=="notes"&&collection!=="tasks"&&collection!=="versions")throw Error("Collection");
    this.#edit(s=>{const c=this.#find(s,id);const values=c[collection];const i=values.findIndex(x=>x.id===itemId);
      if(i<0)throw Error("Unknown item");values.splice(i,1);});
  }
  deleteCase(id:string){
    this.#edit(s=>{const index=s.cases.findIndex(x=>x.id===id);if(index<0)throw Error("Unknown case");s.cases.splice(index,1);});
  }
  clear(){this.#state={version:1,cases:[]};}
  exportEncrypted(passphrase:string):Promise<string>{return encrypt(this.snapshot(),passphrase);}
  // Always creates a separate cabinet; never mutates an existing register on
  // failure or even after success. The caller must explicitly adopt the result.
  static async importEncrypted(raw:string,passphrase:string):Promise<CaseCabinet>{
    const recovered=await decrypt(raw,passphrase),cabinet=new CaseCabinet();
    cabinet.#state=recovered;
    return cabinet;
  }
}
