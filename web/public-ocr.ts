import {ImportError,type ImportProgress} from './public-errors.ts';
type WorkerReply={jobId:string,status:string,data:any};
export class LocalOCR{
 private w:Worker;
 private job=0;
 private page=0;
 private total=0;
 private progress:(p:ImportProgress)=>void;
 constructor(progress:(p:ImportProgress)=>void){
  this.progress=progress;
  this.w=new Worker(new URL('./ocr/ocr-sandbox.js',self.location.href));
 }
 private request(action:string,payload:object,ms:number):Promise<any>{
  return new Promise((resolve,reject)=>{
   const w=this.w, id='ocr-'+ (++this.job);
   const finish=(error?:ImportError,value?:unknown)=>{clearTimeout(timer);w.removeEventListener('message',onMessage);w.removeEventListener('error',onError);if(error)reject(error);else resolve(value)};
   const timer=setTimeout(()=>finish(new ImportError('OCR_TIMEOUT')),ms);
   const onError=()=>finish(new ImportError('OCR_ENGINE'));
   const onMessage=(e:MessageEvent<WorkerReply>)=>{
    const d=e.data;if(d?.jobId!==id)return;
    if(d.status==='progress'){const percent=Math.round(Math.max(0,Math.min(1,d.data?.progress||0))*100);this.progress({stage:action==='recognize'?'ocr':'ocr-loading',page:this.page,total:this.total,percent});return;}
    if(d.status==='reject')finish(new ImportError('OCR_ENGINE'));else if(d.status==='resolve')finish(undefined,d.data);
   };
   w.addEventListener('message',onMessage);w.addEventListener('error',onError);
   try{w.postMessage({workerId:'pocket-ocr',jobId:id,action,payload})}catch{finish(new ImportError('OCR_ENGINE'))}
  });
 }
 async init(){
   this.progress({stage:'ocr-loading'});
   const path=new URL('./ocr/',self.location.href).href;
   await this.request('load',{options:{lstmOnly:true,corePath:path,logging:false}},60000);
   await this.request('loadLanguage',{langs:['rus','eng'],options:{langPath:path,cacheMethod:'none',gzip:true,lstmOnly:true}},60000);
   await this.request('initialize',{langs:['rus','eng'],oem:1,config:{}},60000);
   await this.request('setParameters',{params:{tessedit_pageseg_mode:'3',user_defined_dpi:'200'}},12000);
 }
 async recognize(image:Uint8Array,page:number,total:number):Promise<string>{
  this.page=page;this.total=total;
  this.progress({stage:'ocr',page,total,percent:0});
  const result=await this.request('recognize',{image,options:{},output:{text:true}},45000);
  if(typeof result?.text!=='string')throw new ImportError('OCR_ENGINE');
  return result.text;
 }
 close(){this.w.terminate()}
}
