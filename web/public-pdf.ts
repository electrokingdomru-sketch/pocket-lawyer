import type {Page} from '../packages/contract-analyzer/index.ts';
import {joinOcrWraps} from './ocr-text.ts';
import {LocalOCR} from './public-ocr.ts';
import {ImportError,type ImportProgress} from './public-errors.ts';
export async function readPdf(bytes:ArrayBuffer,progress:(p:ImportProgress)=>void):Promise<{pages:Page[],missingPages:number[],ocrPages:number[],ocrIssue?:string}>{
  if(!new TextDecoder().decode(bytes.slice(0,1024)).includes('%PDF-'))throw new ImportError('PDF_SIGNATURE');
  progress({stage:'opening'});
  let pdfjs:typeof import('pdfjs-dist');
  try{const path='./pdf-lib.mjs';pdfjs=await import(path);}catch{throw new ImportError('PDF_ENGINE')}
  pdfjs.GlobalWorkerOptions.workerSrc=new URL('./pdf-worker.mjs',self.location.href).href;
  const task=pdfjs.getDocument({data:new Uint8Array(bytes),password:'',verbosity:0,stopAtErrors:true,disableFontFace:true,useSystemFonts:false,useWasm:false,useWorkerFetch:false,disableWorkerRendering:true,isOffscreenCanvasSupported:false,isImageDecoderSupported:false,enableXfa:false,disableRange:true,disableStream:true,disableAutoFetch:true,maxImageSize:16000000,CanvasFactory: class {
      allocated=0;
      check(w:number,h:number,old=0){if(!Number.isFinite(w*h)||w*h>16000000||this.allocated-old+w*h>20000000||w>8000||h>8000||w<1||h<1)throw new ImportError('OCR_LIMIT');}
      create(w:number,h:number){this.check(w,h);const canvas=new OffscreenCanvas(w,h);this.allocated+=w*h;return {canvas,context:canvas.getContext('2d')};}
      reset(v:any,w:number,h:number){const old=v.canvas.width*v.canvas.height;this.check(w,h,old);v.canvas.width=w;v.canvas.height=h;this.allocated+=w*h-old;}
      destroy(v:any){if(v.canvas){this.allocated-=v.canvas.width*v.canvas.height;v.canvas.width=v.canvas.height=0;}v.canvas=null;v.context=null;}
    } as any});
  let passwordRequired=false;
  task.onPassword=()=>{passwordRequired=true;void task.destroy().catch(()=>{})};
  const pages:Page[]=[],missingPages:number[]=[],ocrPages:number[]=[];let total=0,ocrCount=0,ocr:LocalOCR|undefined,ocrIssue:string|undefined;
  try {
    const pdf=await task.promise;
    if(pdf.numPages>80||pdf.numPages===0)throw new ImportError('PDF_PAGES');
    for(let n=1;n<=pdf.numPages;n++){
      progress({stage:'page',page:n,total:pdf.numPages});
      const p=await pdf.getPage(n);let text='',lastY:number|undefined;
      const reader=p.streamTextContent().getReader();
      try{while(true){const {done,value}=await reader.read();if(done)break;
        for(const item of value.items){if(!('str' in item))continue;
          const y=item.transform[5];if(lastY!==undefined&&Math.abs(y-lastY)>3&&!text.endsWith('\n'))text+='\n';text+=item.str+(item.hasEOL?'\n':'');lastY=y;
          if(total+text.length>250000)throw new ImportError('TEXT_LIMIT');
        }
      }}finally{await reader.cancel().catch(()=>{});}
      if(!text.trim()){
        if(typeof OffscreenCanvas==='undefined')ocrIssue='OCR_UNAVAILABLE';
        else if(ocrCount>=16)ocrIssue='OCR_LIMIT';
        else if(!ocrIssue){
          let canvas:OffscreenCanvas|undefined;
          try{
            ocrCount++;
            const v=p.getViewport({scale:1});
            if(!Number.isFinite(v.width*v.height)||v.width<=0||v.height<=0)throw new ImportError('PDF_PARSE');
            // Approx 200dpi, bounded to 3.5MP and 2500px on each axis.
            const scale=Math.min(200/72,Math.sqrt(3500000/(v.width*v.height)),2500/v.width,2500/v.height);
            const viewport=p.getViewport({scale});
            canvas=new OffscreenCanvas(Math.max(1,Math.floor(viewport.width)),Math.max(1,Math.floor(viewport.height)));
            const context=canvas.getContext('2d');if(!context)throw new ImportError('OCR_UNAVAILABLE');
            await p.render({canvas:null,canvasContext:context as any,viewport,annotationMode:0,background:'#fff'}).promise;
            const blob=await canvas.convertToBlob({type:'image/png'});
            if(blob.size>16000000)throw new ImportError('OCR_LIMIT');
            if(!ocr){ocr=new LocalOCR(progress);await ocr.init()}
            text=joinOcrWraps(await ocr.recognize(new Uint8Array(await blob.arrayBuffer()),n,pdf.numPages));
            if(text.trim())ocrPages.push(n);
          }catch(e){ocrIssue=e instanceof ImportError?e.code:'OCR_ENGINE';ocr?.close();ocr=undefined;}
          finally{if(canvas)canvas.width=canvas.height=0;}
        }
        if(!text.trim())missingPages.push(n);
      }
      if(total+text.length>250000)throw new ImportError('TEXT_LIMIT');
      total+=text.length;pages.push({page:n,text});p.cleanup();
    }
    if(missingPages.length===pdf.numPages)throw new ImportError((ocrIssue||'PDF_NO_TEXT') as any);
    return {pages,missingPages,ocrPages,ocrIssue};
  }catch(e){if(e instanceof ImportError)throw e;if(passwordRequired||(e instanceof Error&&e.name==='PasswordException'))throw new ImportError('PDF_PASSWORD');throw new ImportError('PDF_PARSE')}
  finally{ocr?.close();await task.destroy().catch(()=>{});}
}
