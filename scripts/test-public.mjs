import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {docx} from '../packages/document-builder/index.ts';
import {research} from '../packages/legal-engine/index.ts';
import {Russia} from '../packages/jurisdiction-adapters/index.ts';
const read=f=>readFile(new URL('../dist-public/'+f,import.meta.url),'utf8');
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
