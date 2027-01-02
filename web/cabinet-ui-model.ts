import {CaseCabinet,type CabinetSnapshot,type CaseStatus} from "../packages/case-cabinet/index.ts";
export const MAX_BACKUP_BYTES=700_000;
export type CabinetAction=
 |{kind:"create";title:string}
 |{kind:"rename";id:string;title:string}
 |{kind:"status";id:string;status:CaseStatus}
 |{kind:"note";id:string;text:string}
 |{kind:"task";id:string;title:string;dueDate:string}
 |{kind:"done";id:string;taskId:string;done:boolean}
 |{kind:"version";id:string};
export type CabinetDeletion={kind:"case";id:string}|{kind:"item";id:string;collection:"notes"|"tasks"|"versions";itemId:string}|{kind:"all"};
export function applyCabinetAction(cabinet:CaseCabinet,action:CabinetAction){
 switch(action.kind){
  case "create":return cabinet.createCase(action.title);
  case "rename":cabinet.renameCase(action.id,action.title);return;
  case "status":cabinet.setStatus(action.id,action.status);return;
  case "note":cabinet.addNote(action.id,action.text);return;
  case "task":cabinet.addTask(action.id,action.title,action.dueDate===""?null:action.dueDate);return;
  case "done":cabinet.setTaskDone(action.id,action.taskId,action.done);return;
  case "version":cabinet.addVersion(action.id);return;
  default:throw Error("Unsupported action");
 }
}
export function applyCabinetDeletion(cabinet:CaseCabinet,action:CabinetDeletion,confirmed:boolean){
 if(confirmed!==true)throw Error("Deletion requires confirmation");
 switch(action.kind){
  case "case":cabinet.deleteCase(action.id);return;
  case "item":cabinet.removeItem(action.id,action.collection,action.itemId);return;
  case "all":cabinet.clear();return;
  default:throw Error("Unsupported deletion");
 }
}
export function adoptCabinetPreview(current:CaseCabinet,preview:CaseCabinet,confirmed:boolean):CaseCabinet{
 if(confirmed!==true||current===preview)throw Error("Replacement requires distinct preview and confirmation");
 return preview;
}
export function summarizeCabinet(snapshot:CabinetSnapshot){
 return {cases:snapshot.cases.length,notes:snapshot.cases.reduce((n,c)=>n+c.notes.length,0),tasks:snapshot.cases.reduce((n,c)=>n+c.tasks.length,0),versions:snapshot.cases.reduce((n,c)=>n+c.versions.length,0)};
}
export function backupFileAllowed(file:Blob):boolean{return file.size>0&&file.size<=MAX_BACKUP_BYTES;}
/** Strict bounded local read. No extension/MIME trust and no decrypted data is persisted. */
export async function readEncryptedBackup(file:Blob):Promise<string>{
 if(!backupFileAllowed(file))throw Error("Backup size");
 const bytes=new Uint8Array(await file.arrayBuffer());
 try{
  if(bytes.length!==file.size||bytes.length>MAX_BACKUP_BYTES)throw Error("Backup size");
  return new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes);
 }finally{bytes.fill(0)}
}
/** Deliberately mirrors only cheap core passphrase checks, not key derivation. No trimming or normalization. */
export function passphraseAllowed(value:string):boolean{
 return value.length<=256&&!!value.trim()&&Array.from(value).length>=12&&!/[\ud800-\udfff]/u.test(value);
}
