// Offline edition registry. No external dependencies, no fetching, no trust in file hashes alone.
import { createHash } from 'node:crypto';
export function hash(bytes){ return createHash('sha256').update(bytes).digest('hex'); }
function fail(reason){ throw new Error(reason); }
function str(v,name,max=4096){ if(typeof v!=='string'||!v.trim()||v.length>max||/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(v))fail(name); }
function day(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)fail('Invalid ISO day');return v}
function source(s){str(s,'source');const u=new URL(s);if(u.protocol!=='https:'||u.port||u.username||u.password||!['pravo.gov.ru','www.pravo.gov.ru','publication.pravo.gov.ru','actual.pravo.gov.ru'].includes(u.hostname)||(u.pathname==='/'&&!u.search))fail('Need official document link, not homepage');}
const fields=['actTitle','actNumber','actDate','article','paragraph','subparagraph','jurisdiction','publishedAt','editionPublishedAt','edition','from','until','checkedThrough','publicationUrl','editionUrl','effectiveBasis','amendmentBasis','reviewer','text','sourceBytesSha256','status','priorDigest'];
export const key=r=>JSON.stringify([r.jurisdiction,r.actDate,r.actNumber,r.article,r.paragraph,r.subparagraph]);
export const fingerprint=r=>hash(JSON.stringify(fields.map(k=>r[k])));
export function validate(r,today=new Date().toISOString().slice(0,10)){
 if(!r||Object.keys(r).length!==fields.length||fields.some(k=>!Object.hasOwn(r,k)))fail('Schema mismatch');
 for(const k of ['actTitle','actNumber','article','effectiveBasis','amendmentBasis','reviewer'])str(r[k],k);
 for(const k of ['paragraph','subparagraph'])if(r[k]!==null)str(r[k],k);
 if(r.subparagraph!==null&&r.paragraph===null)fail('Missing paragraph');
 str(r.text,'fullText',500000);day(today);
 for(const k of ['actDate','publishedAt','editionPublishedAt','edition','from','checkedThrough'])day(r[k]);if(r.until!==null)day(r.until);
 if(r.actDate>r.publishedAt||r.publishedAt>r.editionPublishedAt||r.editionPublishedAt>r.checkedThrough||r.edition>r.checkedThrough||r.edition<r.actDate||r.from<r.editionPublishedAt||r.from<r.edition||r.checkedThrough>today||r.until!==null&&r.from>=r.until) fail('Invalid period or review date');
 if(r.jurisdiction!=='RU'||!['reviewed','unverified'].includes(r.status)||![r.sourceBytesSha256,...(r.priorDigest===null?[]:[r.priorDigest])].every(h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h)))fail('Invalid status, jurisdiction or digest');
 source(r.publicationUrl);source(r.editionUrl);return r;
}
export function history(rows,today){
 if(!Array.isArray(rows)||rows.length>10000)fail('Registry too large or malformed');
 const last=new Map();
 for(const row of rows){validate(row,today);const k=key(row),prev=last.get(k);if(row.priorDigest!==(prev?fingerprint(prev):null))fail('Broken history');
 if(prev&&(row.edition<=prev.edition||row.from<=prev.from))fail('Non-monotonic revision');
 if(prev?.until!==undefined&&prev.until!==null&&row.from<prev.until)fail('Overlapping legal periods');
 last.set(k,row);}
 return rows;
}
// Returns a finding only for intervals reviewed THROUGH the requested day. A newer
// unreviewed edition supersedes older candidates; never silently fall back.
export function at(rows,k,asOf,today){day(asOf);history(rows,today);const r=rows.filter(x=>key(x)===k&&x.from<=asOf).at(-1);
 return r&&r.status==='reviewed'&&r.checkedThrough>=asOf&&(r.until===null||asOf<r.until)?r:null;
}
export function append(rows,row,transcript,today){
 validate(row,today);
 if(!Buffer.isBuffer(transcript)||transcript.length>4_000_000||hash(transcript)!==row.sourceBytesSha256)fail('Source artifact digest mismatch');
 // Require whole reviewed article/unit in a dedicated UTF-8 transcription, not a substring.
 const txt=new TextDecoder('utf-8',{fatal:true}).decode(transcript).replace(/\r\n/g,'\n').trim();
 if(txt!==row.text.replace(/\r\n/g,'\n').trim())fail('Text differs from full supplied transcript');
 return history([...rows,row],today);
}
