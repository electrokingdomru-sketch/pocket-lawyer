import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {docx} from '../packages/document-builder/index.ts';
import {research} from '../packages/legal-engine/index.ts';
import {Russia} from '../packages/jurisdiction-adapters/index.ts';
const read=f=>readFile(new URL('../'+(process.env.POCKET_PUBLIC_OUT||'dist-public-ocr')+'/'+f,import.meta.url),'utf8');
const code=await read('public-worker.js');
const run=async(path,body)=>{let response;const self={postMessage:r=>response=r};
runInNewContext(code,{self,TextEncoder,TextDecoder,URL,Blob,DataView,ArrayBuffer,Uint8Array,DecompressionStream,structuredClone});
await self.onmessage({data:{path,body}});return JSON.parse(JSON.stringify(response));};
test('bundled worker has same eight source records and research response as original',async()=>{
assert.deepEqual((await run('sources',{})).result,Russia.sources);
assert.deepEqual((await run('research',{q:'ст. 516',date:'2027-01-01'})).result,research('ст. 516','2027-01-01'));
});
test('TXT and DOCX in memory, reject unsupported file, blank and oversized input',async()=>{
const sample='Поставка по договору, тест 123.';
for(const [path,input] of [['file/txt',new Blob([sample])],['file/docx',new Blob([docx(sample)])]]) assert.equal((await run(path,input)).result.pages[0].text.trim(),sample);
for(const [path,input] of [['file/pdf',new Blob(['%PDF-'])],['file/txt',new Blob([' '])],['file/txt',new Blob(['A'.repeat(250001)])]])assert.equal((await run(path,input)).error,true);
});
test('published entry enforces no document uploads or external SDK, mobile viewport, existing install assets',async()=>{
const html=await read('index.html'); assert.match(html,/connect-src 'none'/);assert.match(html,/width=device-width/);assert.doesNotMatch(html,/https?:\/\//);
const manifest=JSON.parse(await read('manifest.webmanifest'));assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'./');for(const icon of manifest.icons)assert.ok((await read(icon.src)).length>0);
const sw=await read('sw.js');assert.match(sw,/request.method!=='GET'/);assert.match(sw,/files.includes\(u.href\)/);
});
test('iOS filenames/MIME fallbacks and precise limits',async()=>{
const {detectFormat}=await import('../web/public-errors.ts');
assert.equal(await detectFormat(new File(['%PDF-1.4\n'],'document',{type:'application/octet-stream'})),'pdf');
assert.equal(await detectFormat(new File(['garbage'],'test',{type:'application/pdf'})),'pdf');
assert.equal(await detectFormat(new File([docx('Synthetic test')],'document',{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})),'docx');
await assert.rejects(detectFormat(new File(['legacy'],'old.doc')),e=>e.code==='OLD_DOC');
await assert.rejects(detectFormat(new File(['raw'],'unknown.bin')),e=>e.code==='FORMAT');
assert.equal((await run('file/txt',new Blob(['A'.repeat(250001)]))).code,'TEXT_LIMIT');
assert.equal((await run('file/pdf',new Blob([new Uint8Array(5000001)]))).code,'SIZE');
assert.equal((await run('file/txt',new Blob([]))).code,'EMPTY');
});

test('OCR soft wrapping preserves separate clauses, blank lines and words',async()=>{
 const {joinOcrWraps}=await import('../web/ocr-text.ts');
 assert.equal(joinOcrWraps('1.1. Покупатель оплачивает товар\nв течение 90 календарных дней.\n2.2. Новая строка.'),'1.1. Покупатель оплачивает товар в течение 90 календарных дней.\n2.2. Новая строка.');
 assert.equal(joinOcrWraps('оплата\n\nпоставка'),'оплата\n\nпоставка');
});
test('OCR static asset guard only allows local model/script GETs and rejects network bodies',async()=>{
 let urls=[];const fake={location:{href:'https://example.test/ocr/ocr-sandbox.js'},importScripts:(...x)=>urls.push(...x),fetch:(u,init)=>({u,init})};
 runInNewContext(await read('ocr/ocr-sandbox.js'),{self:fake,URL,Set,Error,String});
 assert.equal(urls[0],'https://example.test/ocr/tesseract-worker.min.js');
 assert.equal(fake.fetch('rus.traineddata.gz').init.credentials,'omit');
 assert.throws(()=>fake.fetch('https://outside.test/rus.traineddata.gz'));
 assert.throws(()=>fake.fetch('rus.traineddata.gz',{method:'POST',body:'synthetic data'}));
 assert.throws(()=>fake.fetch('rus.traineddata.gz?document=synthetic'));
 assert.throws(()=>fake.importScripts('https://outside.test/code.js'));
 assert.throws(()=>new fake.XMLHttpRequest());
});
