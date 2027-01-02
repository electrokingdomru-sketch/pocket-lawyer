// Run only after npm run build:public. Uses synthetic photos and no external network.
import {chromium} from '@playwright/test';
import {createCanvas} from '@napi-rs/canvas';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve(process.env.POCKET_PUBLIC_OUT||'dist-public-ocr');
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.gz':'application/octet-stream'};
const server=createServer(async(req,res)=>{
 try{
  assert.equal(req.method,'GET');const url=new URL(req.url,'http://127.0.0.1');
  assert.equal(url.search,'');const path=resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));assert.ok(path.startsWith(root+'/'));
  const b=await readFile(path);res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'});res.end(b);
 }catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
const bad=[];context.on('request',r=>{if(!r.url().startsWith(base+'/')||r.method()!=='GET'||r.postData())bad.push(r.url())});
await context.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
try{
 const page=await context.newPage();await page.goto(base);
 const canvas=createCanvas(1600,1100),ctx=canvas.getContext('2d');
 ctx.fillStyle='white';ctx.fillRect(0,0,1600,1100);ctx.fillStyle='black';ctx.font='42px DejaVu Sans';
 ['ДОГОВОР ПОСТАВКИ','1.1. Покупатель оплачивает товар','в течение 90 календарных дней.','2.1. Товар поставляется в срок.'].forEach((s,i)=>ctx.fillText(s,75,130+i*100));
 const png=canvas.toBuffer('image/png');ctx.fillStyle='white';ctx.fillRect(0,0,1600,1100);
 ctx.fillStyle='black';['CONTRACT PAGE TWO','This is a synthetic test.'].forEach((s,i)=>ctx.fillText(s,75,130+i*100));
 const jpeg=canvas.toBuffer('image/jpeg');
 const blank=createCanvas(900,600).toBuffer('image/png');
 await page.locator('input[type=file]').nth(1).setInputFiles([
  {name:'synthetic-1.png',mimeType:'image/png',buffer:png},
  {name:'synthetic-2.jpg',mimeType:'image/jpeg',buffer:jpeg},
  {name:'synthetic-3.png',mimeType:'image/png',buffer:blank}
 ]);
 await page.getByText('OCR — машинное распознавание', {exact:false}).first().waitFor({timeout:300000});
 const body=await page.locator('body').innerText();console.log(body.slice(-6500));
 assert.match(body,/Фото договора \(3\)/);
 assert.match(body,/Неполный анализ/);
 assert.match(body,/Распознаны страницы: 1, 2/);
 assert.match(body,/90/);
 assert.match(body,/не сверено с оригиналом|Автоматический протокол недоступен/);
 assert.equal(await page.getByRole('button',{name:'В протокол',exact:true}).count(),0);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 assert.deepEqual(bad,[]);
 console.log('PASS mobile Chromium UI: grouped PNG/JPEG, blank page, OCR warning/manual only, no outbound payloads, viewport');
}finally{await browser.close();server.close()}
