import type {Page} from '../packages/contract-analyzer/index.ts';
import {LocalOCR} from './public-ocr.ts';
import {joinOcrWraps} from './ocr-text.ts';
import {ImportError,type ImportProgress} from './public-errors.ts';
export const IMAGE_BYTES=5000000, IMAGE_TOTAL_BYTES=20000000, IMAGE_PAGES=10;
const pngSig=[137,80,78,71,13,10,26,10];
export function imageSignature(b:Uint8Array):'png'|'jpeg'|undefined{
 if(pngSig.every((v,i)=>b[i]===v))return 'png';
 if(b[0]===255&&b[1]===216&&b[2]===255)return 'jpeg';
}
export function imageDimensions(b:Uint8Array){
 const kind=imageSignature(b),v=new DataView(b.buffer,b.byteOffset,b.byteLength);
 let width=0,height=0;
 if(kind==='png'){
  if(b.length<33||v.getUint32(8)!==13||v.getUint32(12)!==0x49484452)throw new ImportError('IMAGE_INVALID');
  width=v.getUint32(16);height=v.getUint32(20);
  // Deny animated PNG and malformed chunk lengths before decoding.
  let p=8,end=false,idat=false;
  while(p+12<=b.length){const size=v.getUint32(p),type=v.getUint32(p+4);
   if(size>b.length-p-12)throw new ImportError('IMAGE_INVALID');
   if(type===0x49484452&&p!==8)throw new ImportError('IMAGE_INVALID');
   if(type===0x6163544c||type===0x6663544c||type===0x66644154)throw new ImportError('IMAGE_INVALID');
   if(type===0x49444154)idat=true;
   p+=size+12;
   if(type===0x49454e44){end=size===0&&p===b.length;break;}
  }
  if(!end||!idat)throw new ImportError('IMAGE_INVALID');
 }else if(kind==='jpeg'){
  // Walk marker segments and entropy-coded scans (escaped FF and restart markers).
  let p=2,frame=false,scan=false,entropy=false,ended=false;
  const sof=new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
  while(p<b.length){
   if(entropy){while(p<b.length&&b[p]!==255)p++;if(p===b.length)break;}
   if(b[p++]!==255)throw new ImportError('IMAGE_INVALID');
   while(b[p]===255)p++;
   if(p>=b.length)break;
   const m=b[p++];
   if(entropy&&(m===0||(m>=0xd0&&m<=0xd7)))continue;
   entropy=false;
   if(m===0xd9){ended=frame&&scan&&p===b.length;break;}
   if(m===0||m===0xd8||m===1||(m>=0xd0&&m<=0xd7)||p+2>b.length)throw new ImportError('IMAGE_INVALID');
   const size=v.getUint16(p);if(size<2||p+size>b.length)throw new ImportError('IMAGE_INVALID');
   if(sof.has(m)){
    if(frame||![0xc0,0xc1,0xc2].includes(m)||size<11)throw new ImportError('IMAGE_INVALID');
    const components=b[p+7];
    if(components<1||components>4||size!==8+3*components)throw new ImportError('IMAGE_INVALID');
    height=v.getUint16(p+3);width=v.getUint16(p+5);frame=true;
   }else if(m===0xda){
    if(!frame||size<8||size!==6+2*b[p+2]||b[p+2]<1||b[p+2]>4)throw new ImportError('IMAGE_INVALID');
    scan=true;entropy=true;
   }else if(m===0xdc)throw new ImportError('IMAGE_INVALID'); // DNL can redefine height.
   p+=size;
  }
  if(!ended)throw new ImportError('IMAGE_INVALID');
 }else throw new ImportError('IMAGE_INVALID');
 if(!width||!height)throw new ImportError('IMAGE_INVALID');
 if(width>6500||height>6500||width*height>16000000)throw new ImportError('IMAGE_PIXELS');
 return {kind,width,height};
}
export function validatePhotos(files:unknown):asserts files is Blob[]{
 if(!Array.isArray(files)||files.length<1||files.length>IMAGE_PAGES||!files.every(f=>f instanceof Blob))throw new ImportError('IMAGE_COUNT');
 if(files.some(f=>!f.size))throw new ImportError('EMPTY');
 if(files.some(f=>f.size>IMAGE_BYTES)||files.reduce((n,f)=>n+f.size,0)>IMAGE_TOTAL_BYTES)throw new ImportError('IMAGE_SIZE');
}
export async function readImages(files:Blob[],progress:(p:ImportProgress)=>void):Promise<{pages:Page[],missingPages:number[],ocrPages:number[],ocrIssue?:string}>{
 validatePhotos(files);
 if(typeof OffscreenCanvas==='undefined'||typeof createImageBitmap==='undefined')throw new ImportError('OCR_UNAVAILABLE');
 // Preflight every page before allocating any decoded raster.
 const dims=[];
 for(const file of files)dims.push(imageDimensions(new Uint8Array(await file.arrayBuffer())));
 const pages:Page[]=[],missingPages:number[]=[],ocrPages:number[]=[];
 let total=0,ocrIssue:string|undefined,ocr:LocalOCR|undefined;
 try{
  for(let i=0;i<files.length;i++){
   const page=i+1;
   progress({stage:'page',page,total:files.length});
   let bitmap:ImageBitmap|undefined,canvas:OffscreenCanvas|undefined,text='';
   if(!ocrIssue)try{
    const dim=dims[i];
    // Browsers honoring from-image apply JPEG EXIF orientation. Verify resulting dimensions.
    try{bitmap=await createImageBitmap(new Blob([files[i]],{type:dim.kind==='png'?'image/png':'image/jpeg'}),{imageOrientation:'from-image'});}catch{throw new ImportError('IMAGE_INVALID')}
    const w=bitmap.width,h=bitmap.height;
    if(!((w===dim.width&&h===dim.height)||(w===dim.height&&h===dim.width)))throw new ImportError('IMAGE_INVALID');
    const scale=Math.min(1,Math.sqrt(3500000/(w*h)),2500/w,2500/h);
    canvas=new OffscreenCanvas(Math.max(1,Math.floor(w*scale)),Math.max(1,Math.floor(h*scale)));
    const ctx=canvas.getContext('2d');if(!ctx)throw new ImportError('OCR_UNAVAILABLE');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    bitmap.close();bitmap=undefined;
    const blob=await canvas.convertToBlob({type:'image/png'});
    if(blob.size>16000000)throw new ImportError('IMAGE_PIXELS');
    canvas.width=canvas.height=0;canvas=undefined;
    if(!ocr){ocr=new LocalOCR(progress);await ocr.init()}
    text=joinOcrWraps(await ocr.recognize(new Uint8Array(await blob.arrayBuffer()),page,files.length));
   }catch(e){ocrIssue=e instanceof ImportError?e.code:'OCR_ENGINE';ocr?.close();ocr=undefined;}
   finally{bitmap?.close();if(canvas)canvas.width=canvas.height=0;}
   if(total+text.length>250000)throw new ImportError('TEXT_LIMIT');
   total+=text.length;if(text.trim())ocrPages.push(page);else missingPages.push(page);pages.push({page,text});
  }
  if(!ocrPages.length)throw new ImportError((ocrIssue||'IMAGE_NO_TEXT') as any);
  return {pages,missingPages,ocrPages,ocrIssue};
 }finally{ocr?.close()}
}
