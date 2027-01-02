// Synthetic regression of the real public artifact, with no external browser network.
// Run after npm run build:public. Never upload real documents. Uses CI's Chrome.
import {chromium,expect} from '@playwright/test';
import {createCanvas,GlobalFonts} from '@napi-rs/canvas';
import {docx} from '../packages/document-builder/index.ts';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';

const root=resolve(process.env.POCKET_PUBLIC_OUT||'dist-public-ocr');
const prefix='/pocket-lawyer/'; // project Pages path, not only domain root
const assets=new Set(['index.html','app.js','app.css','public-worker.js','pdf-lib.mjs','pdf-worker.mjs','manifest.webmanifest','icon.svg','icon192.png','icon512.png','sw.js','LICENSES.txt','ocr/ocr-sandbox.js','ocr/tesseract-worker.min.js','ocr/tesseract-core-lstm.wasm.js','ocr/tesseract-core-simd-lstm.wasm.js','ocr/rus.traineddata.gz','ocr/eng.traineddata.gz']);
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.gz':'application/octet-stream','.txt':'text/plain'};
for(const file of assets) assert.ok((await readFile(resolve(root,file))).length>0,'Missing public asset: '+file);
const forbidden=[],serverErrors=[],requested=new Set();
let gate=null;
const server=createServer(async(req,res)=>{
 try{
  const path=req.url===prefix?'index.html':req.url?.startsWith(prefix)?req.url.slice(prefix.length):'';
  if(req.method!=='GET'||!path||!assets.has(path)||req.headers['transfer-encoding']||Number(req.headers['content-length']||0)>0){
    forbidden.push('Rejected HTTP '+req.method+' '+req.url);res.writeHead(404);res.end();return;
  }
  requested.add(path);
  if(gate&&path==='ocr/ocr-sandbox.js'){gate.seen();await gate.wait;}
  if(res.destroyed)return;
  const b=await readFile(resolve(root,path));
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(b);
 }catch(e){serverErrors.push(String(e));if(!res.headersSent)res.writeHead(500);res.end();}
});
let base;
function allowed(r){return (r.url()===base||[...assets].some(x=>r.url()===base+x))&&r.method()==='GET'&&r.postData()===null;}
const pageErrors=[];
let browser;
const contexts=[];
async function tab(){
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 contexts.push(context);
 context.on('request',r=>{if(!allowed(r))forbidden.push('Unexpected request '+r.method()+' '+r.url());});
 await context.route('**/*',r=>allowed(r.request())?r.continue():r.abort());
 const page=await context.newPage();page.on('pageerror',e=>pageErrors.push(e.message));
 await page.goto(base);
 await expect(page.locator('h1')).toHaveText('Анализ договора',{timeout:15_000});
 return page;
}
const font=GlobalFonts.registerFromPath('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf','PocketSmoke');
assert.ok(font,'Deterministic DejaVu Sans font required (Ubuntu runner)');
function image(lines,kind='image/png'){
 const canvas=createCanvas(1600,1100),ctx=canvas.getContext('2d');
 ctx.fillStyle='white';ctx.fillRect(0,0,1600,1100);ctx.fillStyle='black';ctx.font='44px PocketSmoke';
 lines.forEach((s,i)=>ctx.fillText(s,75,130+i*100));
 return canvas.toBuffer(kind);
}
const first=['ДОГОВОР ПОСТАВКИ','1.1. Покупатель оплачивает товар','в течение 90 календарных дней.','2.1. Товар поставляется в срок.'];
const png=image(first),jpeg=image(['ДОГОВОР ПОСТАВКИ','3.1. Гарантийный срок составляет','36 месяцев с даты ввода в эксплуатацию.'],'image/jpeg');
const blank=image([]);
const fixture=(name,mimeType,buffer)=>({name,mimeType,buffer});
const txt=fixture('synthetic.txt','text/plain',Buffer.from('1.1. Покупатель оплачивает остаток в течение 83 календарных дней.','utf8'));
const word=fixture('synthetic.docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document',Buffer.from(docx('1.2. Аванс не предусмотрен.')));
function pdfObjects(objects){
 const chunks=[Buffer.from('%PDF-1.4\n')],offsets=[0];let length=chunks[0].length;
 objects.forEach((body,i)=>{
  offsets.push(length);const chunk=Buffer.concat([Buffer.from((i+1)+' 0 obj\n'),Buffer.from(body),Buffer.from('\nendobj\n')]);
  chunks.push(chunk);length+=chunk.length;
 });
 chunks.push(Buffer.from('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+length+'\n%%EOF\n'));
 return Buffer.concat(chunks);
}
const catalog='<< /Type /Catalog /Pages 2 0 R >>',pages='<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
const line='BT /F1 14 Tf 50 700 Td (Synthetic PDF exact 123) Tj ET';
const pdf=fixture('synthetic-text.pdf','application/pdf',pdfObjects([catalog,pages,
 '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
 '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+line.length+' >>\nstream\n'+line+'\nendstream']));
const jpg=image(first,'image/jpeg');
const draw='q 800 0 0 550 0 0 cm /Im0 Do Q';
const scan=fixture('synthetic-scan.pdf','application/pdf',pdfObjects([catalog,pages,
 '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 800 550] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>',
 Buffer.concat([Buffer.from('<< /Type /XObject /Subtype /Image /Width 1600 /Height 1100 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n'),jpg,Buffer.from('\nendstream')]),
 '<< /Length '+draw.length+' >>\nstream\n'+draw+'\nendstream']));
async function checkOCR(page,recognized,missing=null){
 const warning=page.getByRole('alert').filter({hasText:'OCR — машинное распознавание'});
 await expect(warning).toHaveText('OCR — машинное распознавание может содержать ошибки. Сверьте цитаты и цифры с оригиналом. Распознаны страницы: '+recognized,{timeout:150_000});
 const partial=page.getByRole('alert').filter({hasText:'Неполный анализ: нераспознанные страницы'});
 if(missing===null)await expect(partial).toHaveCount(0);
 else await expect(partial).toHaveText('Неполный анализ: нераспознанные страницы не проверены. Страницы: '+missing);
 await expect(page.locator('.finding').first()).toBeVisible();
 for(const finding of await page.locator('.finding').all()){
  const row=finding.locator('button[aria-expanded]');
  if(await row.getAttribute('aria-expanded')!=='true')await row.click();
  await expect(finding.locator('.quote strong')).toHaveText('OCR · не сверено с оригиналом');
  await expect(finding.locator('.proposal')).toContainText('Сначала сверьте распознанный текст и цифры с оригиналом. Автоматический протокол недоступен для OCR.');
  await expect(finding.getByRole('button',{name:'В протокол',exact:true})).toHaveCount(0);
 }
 await expect(page.getByRole('button',{name:'В протокол',exact:true})).toHaveCount(0);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Mobile horizontal overflow');
}
async function source(page,match){
 const title=await page.locator('.overview h2').innerText();
 await page.getByRole('button',{name:'Исходный текст',exact:true}).click();
 await expect(page.locator('.panel').filter({has:page.getByRole('heading',{level:2,name:title,exact:true})})).toContainText(match);
 await page.getByRole('button',{name:'К результатам',exact:true}).click();
}
await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
base='http://127.0.0.1:'+server.address().port+prefix;
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'}),headless:true,chromiumSandbox:true});
 const page=await tab();
 const file=page.locator('input[type=file]').nth(0),photos=page.locator('input[type=file]').nth(1);
 await photos.setInputFiles(fixture('synthetic-single.png','image/png',png));
 await checkOCR(page,'1');
 await expect(page.locator('.overview')).toContainText('Фото договора (1)');
 await source(page,/90\s+календарных/u);
 await photos.setInputFiles([fixture('synthetic-1.png','image/png',png),fixture('synthetic-2.jpg','image/jpeg',jpeg),fixture('synthetic-3.png','image/png',blank)]);
 await checkOCR(page,'1, 2','3');
 await expect(page.locator('.overview')).toContainText('Фото договора (3)');
 await source(page,/36\s+месяцев/u);
 await file.setInputFiles(scan);
 await checkOCR(page,'1');
 await expect(page.locator('.overview')).toContainText('synthetic-scan.pdf');
 await source(page,/90\s+календарных/u);
 console.log('PASS real public UI: single PNG, grouped PNG/JPEG+blank, scanned PDF, exact partial and manual-only warnings');
 for(const [sample,match] of [[txt,/83\s+календарных/u],[pdf,/Synthetic PDF exact 123/u],[word,/Аванс не предусмотрен/u]]){
  await file.setInputFiles(sample);
  await expect(page.locator('.overview')).toContainText(sample.name,{timeout:20_000});
  await expect(page.getByRole('alert').filter({hasText:'OCR — машинное распознавание'})).toHaveCount(0);
  await source(page,match);
 }
 await photos.setInputFiles(fixture('invalid.png','image/png',Buffer.from([137,80,78,71,13,10,26,10])));
 await expect(page.getByRole('alert')).toContainText('Изображение повреждено',{timeout:20_000});
 await expect(page.locator('.overview')).toContainText('synthetic.docx');
 console.log('PASS text TXT/PDF/DOCX parsing, exact source and invalid image refusal');
 // Hold a real local worker asset while the action is cancellable. This avoids
 // a timing race with a fast CI runner and exercises actual import cancellation.
 const cancel=await tab();
 let unblock,seen;
 gate={wait:new Promise(r=>unblock=r),seen:()=>seen(),release:()=>unblock()};
 const observed=new Promise(r=>seen=r);
 await cancel.locator('input[type=file]').nth(1).setInputFiles(fixture('cancel.png','image/png',png));
 let timer;
 try{await Promise.race([observed,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('OCR asset gate not reached')),20_000))]);}
 finally{clearTimeout(timer);}
 await cancel.getByRole('button',{name:'Отменить импорт',exact:true}).click();
 await expect(cancel.getByRole('alert')).toContainText('Импорт отменён.',{timeout:15_000});
 await expect(cancel.locator('.overview')).toContainText('Демо');
 await expect(cancel.getByRole('alert').filter({hasText:'OCR — машинное распознавание'})).toHaveCount(0);
 unblock();gate=null;
 console.log('PASS deterministic cancellation before OCR model load');
 assert.ok(requested.has('ocr/rus.traineddata.gz')&&requested.has('ocr/eng.traineddata.gz'),'OCR models were not fetched from the public artifact');
 assert.deepEqual(forbidden,[],'Unexpected browser-visible request or disallowed server request');
 assert.deepEqual(serverErrors,[],'Static asset serving error');
 assert.deepEqual(pageErrors,[],'Unhandled page error');
 console.log('PASS only allowlisted loopback GETs observed; mobile viewport');
}finally{
 // Release held HTTP responses even if an assertion fails; stop all sockets.
 if(gate){gate.release();gate=null;}
 for(const c of contexts)await c.close().catch(()=>{});
 if(browser)await browser.close();
 server.closeAllConnections();await new Promise(r=>server.close(r));
}
