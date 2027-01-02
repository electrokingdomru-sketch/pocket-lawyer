import {readDocx} from './public-docx.ts';
import {ImportError,type ImportProgress} from './public-errors.ts';
import { research } from '../packages/legal-engine/index.ts';
import { Russia } from '../packages/jurisdiction-adapters/index.ts';
const progress=(p:ImportProgress)=>self.postMessage({progress:p});
self.onmessage = async ({ data: { path, body } }) => {
  try {
    let result;
    if(path === 'sources') result = Russia.sources;
    else if(path === 'research') result = research(body.q,body.date);
    else if(path==='file/images'){const {readImages}=await import('./public-image.ts');result=await readImages(body,progress);}
    else if(['file/txt','file/docx','file/pdf'].includes(path) && body instanceof Blob) {
      if(!body.size)throw new ImportError('EMPTY');
      if(body.size>(path==='file/txt'?1000000:5000000))throw new ImportError('SIZE');
      if(path==='file/pdf'){const {readPdf}=await import('./public-pdf.ts');result=await readPdf(await body.arrayBuffer(),progress);}
      else{
        progress({stage:'reading'});
        let text:string;
        try{text=path==='file/docx'?await readDocx(await body.arrayBuffer()):new TextDecoder('utf-8',{fatal:true}).decode(await body.arrayBuffer());}
        catch{throw new ImportError(path==='file/docx'?'DOCX_INVALID':'TXT_ENCODING')}
        if(!text.trim() || text.includes('\0') || text.startsWith('%PDF-'))throw new ImportError('TXT_INVALID');
        if(text.length>250000)throw new ImportError('TEXT_LIMIT');
        const parts=text.replaceAll('\r\n','\n').split('\f');
        if(parts.length>80)throw new ImportError('PDF_PAGES');
        result={pages:parts.map((text,i)=>({text,page:parts.length>1?i+1:null}))};
      }
    } else throw new ImportError('FORMAT');
    self.postMessage({result});
  } catch(e) { self.postMessage({error:true,code:e instanceof ImportError?e.code:'WORKER'}); }
};
