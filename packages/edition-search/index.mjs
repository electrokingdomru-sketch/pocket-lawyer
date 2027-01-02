// Fixed, local lexical retrieval. Does not determine governing law.
import {history,key,fingerprint} from '../edition-registry/index.mjs';
const DAY=/^\d{4}-\d{2}-\d{2}$/;
function date(s){return typeof s==='string'&&DAY.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;}
const fold=s=>s.normalize('NFC').trim().toLowerCase().replace(/ё/g,'е');
const tokens=s=>fold(s).match(/[\p{L}\p{N}]+/gu)||[];
const fields=['jurisdiction','asOf','actNumber','actDate','article','paragraph','subparagraph','query','limit'];
function parse(q,today){
 if(!q||typeof q!=='object'||Array.isArray(q)||Object.keys(q).some(k=>!fields.includes(k)))throw Error('Unknown or malformed search request');
 if(q.jurisdiction!=='RU')throw Error('Unsupported or unspecified jurisdiction');
 if(!date(today)||!date(q.asOf)||q.asOf>today)throw Error('Specify a valid as-of date, not later than today');
 for(const k of ['actNumber','article','paragraph','subparagraph','query'])if(Object.hasOwn(q,k)&&(typeof q[k]!=='string'||!q[k].trim()||q[k].length>256))throw Error('Invalid '+k);
 if(Object.hasOwn(q,'actDate')&&!date(q.actDate))throw Error('Invalid actDate');
 if(!q.query&&!q.actNumber&&!q.article&&!q.actDate)throw Error('Supply explicit citation or search terms');
 if(q.subparagraph&&!q.paragraph||q.paragraph&&!q.article)throw Error('Specify the parent citation levels');
 if(q.limit!==undefined&&(!Number.isInteger(q.limit)||q.limit<1||q.limit>20))throw Error('Invalid limit');
 const ts=q.query?[...new Set(tokens(q.query))]:[];
 if(q.query&&(!ts.length||ts.length>20))throw Error('Supply 1–20 lexical terms');
 return ts;
}
const matches=(r,q)=>['jurisdiction','actNumber','actDate','article','paragraph','subparagraph'].every(k=>!Object.hasOwn(q,k)||(r[k]!==null&&fold(r[k])===fold(q[k])));
const level=r=>r.subparagraph!==null?3:r.paragraph!==null?2:1;
const canonArticle=r=>JSON.stringify([r.jurisdiction,r.actDate,fold(r.actNumber),fold(r.article)]);
const canonUnit=r=>JSON.stringify([canonArticle(r),r.paragraph===null?null:fold(r.paragraph),r.subparagraph===null?null:fold(r.subparagraph)]);
function hierarchyConflict(a,b){
 if(canonArticle(a)!==canonArticle(b))return false;
 if(canonUnit(a)===canonUnit(b))return true; // differently spelled duplicate key
 if(level(a)===level(b))return false;
 if(level(a)===1||level(b)===1)return true;
 return fold(a.paragraph)===fold(b.paragraph);
}
function reject(status,details={}){return {status,results:[],...details};}
export function lookupReviewed(rows,q,{today=new Date().toISOString().slice(0,10)}={}){
 let ts;
 try{ts=parse(q,today);}catch(e){return reject('invalid-query',{reason:e.message});}
 // Bound text before history fingerprints or other expensive operations.
 if(!Array.isArray(rows)||rows.length>10000)return reject('invalid-registry',{reason:'Registry too large or malformed.'});
 let size=0;
 for(const r of rows){if(!r||typeof r.text!=='string')return reject('invalid-registry',{reason:'Registry text malformed.'});
   size+=r.text.length;if(size>16_000_000)return reject('invalid-registry',{reason:'Registry text exceeds retrieval limit.'});}
 try{history(rows,today);}catch{ return reject('invalid-registry',{reason:'Registry metadata/history failed validation; no citations returned.'});}
 const byKey=new Map(),canonicalKeys=new Map();
 for(const r of rows){
   const k=key(r),canonical=canonUnit(r);
   if(canonicalKeys.has(canonical)&&canonicalKeys.get(canonical)!==k)return reject('invalid-registry',{reason:'Ambiguous normalized identity across edition histories; no citations returned.'});
   canonicalKeys.set(canonical,k);
   if(!byKey.has(k))byKey.set(k,[]);byKey.get(k).push(r);
 }
 const active=[],filtered={notYetEffective:0,closed:0,unverified:0,uncheckedDate:0,ambiguousHierarchy:0,lexicalMiss:0};
 for(const chain of byKey.values()){
   const i=chain.findLastIndex(r=>r.from<=q.asOf),r=i<0?null:chain[i];
   if(!r){if(matches(chain[0],q))filtered.notYetEffective++;continue;}
   if(r.until!==null&&q.asOf>=r.until){if(matches(r,q))filtered.closed++;continue;}
   active.push({r,next:chain[i+1]||null});
 }
 const groups=new Map();
 for(const x of active){const k=canonArticle(x.r);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x.r);}
 const results=[];
 for(const {r,next} of active){
   if(!matches(r,q))continue;
   if(r.status!=='reviewed'){filtered.unverified++;continue;}
   if(r.checkedThrough<q.asOf){filtered.uncheckedDate++;continue;}
   if(groups.get(canonArticle(r)).some(other=>other!==r&&hierarchyConflict(r,other))){filtered.ambiguousHierarchy++;continue;}
   // Search in only the latest covering reviewed edition; never match old text.
   const wordSet=new Set(tokens(r.actTitle+' '+r.text));
   if(!ts.every(t=>wordSet.has(t))){filtered.lexicalMiss++;continue;}
   const bodySet=new Set(tokens(r.text)),matchedBodyTokens=ts.filter(t=>bodySet.has(t)).length;
   const untilExclusive=[r.until,next?.from].filter(Boolean).sort()[0]||null;
   results.push({actTitle:r.actTitle,actNumber:r.actNumber,actDate:r.actDate,article:r.article,paragraph:r.paragraph,subparagraph:r.subparagraph,jurisdiction:r.jurisdiction,
     asOf:q.asOf,edition:r.edition,editionPublishedAt:r.editionPublishedAt,publishedAt:r.publishedAt,from:r.from,untilExclusive,checkedThroughInclusive:r.checkedThrough,
     publicationUrl:r.publicationUrl,editionUrl:r.editionUrl,sourceBytesSha256:r.sourceBytesSha256,recordFingerprint:fingerprint(r),quote:r.text,matchedBodyTokens,
     evidenceLevel:'reviewed-metadata-only'});
 }
 const cmp=(a,b)=>a<b?-1:a>b?1:0;
 results.sort((a,b)=>b.matchedBodyTokens-a.matchedBodyTokens||cmp(JSON.stringify([a.actNumber,a.actDate,a.article,a.paragraph,a.subparagraph]),JSON.stringify([b.actNumber,b.actDate,b.article,b.paragraph,b.subparagraph])));
 const total=results.length,limit=q.limit??10;
 return {status:total?'matches':'no-match',results:results.slice(0,limit),total,truncated:total>limit,filtered,
   notice:'Lexical matches in a manually reviewed local registry; not proof of authenticity, completeness, current law or legal applicability.'};
}
