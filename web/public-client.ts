export const publicMode = typeof __POCKET_PUBLIC__ !== 'undefined' && __POCKET_PUBLIC__;
declare const __POCKET_PUBLIC__: boolean;
export function localRequest(path:string,body:object):Promise<any>{
  return new Promise((resolve,reject)=>{
    const worker=new Worker('./public-worker.js');
    const end=(fail:boolean,value?:unknown)=>{clearTimeout(timer);worker.terminate();if(fail)reject(Error('Unsupported input'));else resolve(value)};
    const timer=setTimeout(()=>end(true),12000);
    worker.onmessage=e=>end(Boolean(e.data.error),e.data.result);
    worker.onerror=()=>end(true);
    worker.postMessage({path,body});
  });
}
