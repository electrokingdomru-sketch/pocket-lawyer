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
test('PNG/JPEG signature, bounded dimensions, malformed and oversized image batches',async()=>{
 const {createCanvas}=await import('@napi-rs/canvas');
 const {imageDimensions,validatePhotos}=await import('../web/public-image.ts');
 const {detectFormat}=await import('../web/public-errors.ts');
 const c=createCanvas(900,600);
 for(const fmt of ['png','jpeg']){
  const b=new Uint8Array(c.toBuffer(fmt==='png'?'image/png':'image/jpeg'));
  assert.deepEqual(imageDimensions(b),{kind:fmt,width:900,height:600});
  assert.equal(await detectFormat(new File([b],'unknown',{type:'application/octet-stream'})),'image');
  assert.throws(()=>imageDimensions(b.slice(0,20)));
  if(fmt==='png'){
   const huge=b.slice();new DataView(huge.buffer).setUint32(16,6501);
   assert.throws(()=>imageDimensions(huge),e=>e.code==='IMAGE_PIXELS');
  }
 }
 await assert.rejects(detectFormat(new File(['fake'],'fake.heic',{type:'image/heic'})),e=>e.code==='FORMAT');
 await assert.rejects(detectFormat(new File(['fake'],'fake.jpg',{type:'image/jpeg'})),e=>e.code==='FORMAT');
 assert.throws(()=>validatePhotos(Array(11).fill(new Blob(['a']))),e=>e.code==='IMAGE_COUNT');
 assert.throws(()=>validatePhotos([new Blob([new Uint8Array(5000001)])]),e=>e.code==='IMAGE_SIZE');
 assert.throws(()=>validatePhotos(Array(5).fill(new Blob([new Uint8Array(5000000)]))),e=>e.code==='IMAGE_SIZE');
 assert.equal((await run('file/images',[new Blob([new Uint8Array(5000001)])])).code,'IMAGE_SIZE');
});
test('duplicate PNG and JPEG frames, unsupported frames, DNL and truncation rejected before decode',async()=>{
 const {createCanvas}=await import('@napi-rs/canvas');
 const {imageDimensions}=await import('../web/public-image.ts');
 const c=createCanvas(900,600);
 const png=c.toBuffer('image/png'),ihdr=Buffer.from(png.subarray(8,33));ihdr.writeUInt32BE(65000,8);ihdr.writeUInt32BE(65000,12);
 assert.throws(()=>imageDimensions(Buffer.concat([png.subarray(0,33),ihdr,png.subarray(33)])),e=>e.code==='IMAGE_INVALID');
 const jpg=c.toBuffer('image/jpeg');
 let p=2;
 while(p<jpg.length&&![0xc0,0xc1,0xc2].includes(jpg[p+1]))p+=2+jpg.readUInt16BE(p+2);
 assert.ok(p<jpg.length);
 const size=jpg.readUInt16BE(p+2),frame=Buffer.from(jpg.subarray(p,p+2+size));
 frame.writeUInt16BE(65000,5);frame.writeUInt16BE(65000,7);
 const unsupported=Buffer.from(frame);unsupported[1]=0xc3;
 for(const x of [Buffer.concat([jpg.subarray(0,p+size+2),frame,jpg.subarray(p+size+2)]),Buffer.concat([jpg.subarray(0,p),unsupported,jpg.subarray(p)]),Buffer.concat([jpg.subarray(0,p+size+2),unsupported,jpg.subarray(p+size+2)]),jpg.subarray(0,jpg.length-2),Buffer.concat([jpg.subarray(0,p+size+2),Buffer.from([255,220,0,4,0,1]),jpg.subarray(p+size+2)])])assert.throws(()=>imageDimensions(x),e=>e.code==='IMAGE_INVALID');
 assert.deepEqual(imageDimensions(jpg),{kind:'jpeg',width:900,height:600});
});
