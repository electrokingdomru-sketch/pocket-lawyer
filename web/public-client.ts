import {ImportError,type ImportProgress} from './public-errors.ts';
export const publicMode = typeof __POCKET_PUBLIC__ !== 'undefined' && __POCKET_PUBLIC__;
declare const __POCKET_PUBLIC__: boolean;
export function localRequest(path:string,body:object,progress?:(p:ImportProgress)=>void,signal?:AbortSignal):Promise<any>{
  return new Promise((resolve,reject)=>{
    let worker:Worker;
    try{worker=new Worker('./public-worker.js',{type:'module'})}catch{reject(new ImportError('WORKER'));return;}
    const end=(error?:ImportError,value?:unknown)=>{clearTimeout(timer);signal?.removeEventListener('abort',cancel);worker.terminate();if(error)reject(error);else resolve(value)};
    const timer=setTimeout(()=>end(new ImportError('TIMEOUT')),['file/pdf','file/images'].includes(path)?300000:12000);
    const cancel=()=>end(new ImportError('CANCELLED'));
    signal?.addEventListener('abort',cancel,{once:true});if(signal?.aborted){cancel();return;}
    worker.onmessage=e=>{if(!e.data)return;if(e.data.progress){progress?.(e.data.progress);return;}if("result" in e.data || "error" in e.data)end(e.data.error?new ImportError(e.data.code||'WORKER'):undefined,e.data.result)};
    worker.onerror=()=>end(new ImportError('WORKER'));
    worker.onmessageerror=()=>end(new ImportError('WORKER'));
    try{worker.postMessage({path,body})}catch{end(new ImportError('WORKER'));}
  });
}
