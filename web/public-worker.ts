import {readDocx} from './public-docx.ts';
import { research } from '../packages/legal-engine/index.ts';
import { Russia } from '../packages/jurisdiction-adapters/index.ts';
self.onmessage = async ({ data: { path, body } }) => {
  try {
    let result;
    if(path === 'sources') result = Russia.sources;
    else if(path === 'research') result = research(body.q,body.date);
    else if(['file/txt','file/docx'].includes(path) && body instanceof Blob && body.size <= (path==='file/txt'?1000000:5000000)) {
      const text = path==='file/docx'?await readDocx(await body.arrayBuffer()):new TextDecoder('utf-8',{fatal:true}).decode(await body.arrayBuffer());
      if(!text.trim() || text.includes('\0') || text.startsWith('%PDF-') || text.length>250000) throw Error();
      const parts=text.replaceAll('\r\n','\n').split('\f');
      if(parts.length>80) throw Error();
      result={pages:parts.map((text,i)=>({text,page:parts.length>1?i+1:null}))};
    } else throw Error();
    self.postMessage({result});
  } catch { self.postMessage({error:true}); }
};
