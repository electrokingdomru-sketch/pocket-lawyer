/* Dedicated classic worker. Only fixed same-origin assets may be retrieved.
 * No document data is ever a URL, request body, or cache key. */
'use strict';
const base=new URL('./',self.location.href);
const allowedScripts=new Set(['tesseract-worker.min.js','tesseract-core-lstm.wasm.js','tesseract-core-simd-lstm.wasm.js'].map(x=>new URL(x,base).href));
const allowedModels=new Set(['rus.traineddata.gz','eng.traineddata.gz'].map(x=>new URL(x,base).href));
const originalImport=self.importScripts.bind(self), originalFetch=self.fetch.bind(self);
self.importScripts=(...urls)=>{
  const checked=urls.map(x=>new URL(x,base).href);
  if(!checked.every(x=>allowedScripts.has(x)))throw Error('Blocked script');
  originalImport(...checked);
};
self.fetch=(input,init)=>{
  const url=typeof input==='string'||input instanceof URL?new URL(input,base):new URL(input.url);
  const method=String(init?.method??input?.method??'GET').toUpperCase();
  if(method!=='GET'||init?.body||input?.body||!(allowedModels.has(url.href)||url.href.startsWith('data:application/octet-stream;base64,')))throw Error('Blocked network request');
  // Never follow a redirect from the fixed asset URLs; no credentials.
  return originalFetch(url.href,{method:'GET',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
};
self.XMLHttpRequest=class {constructor(){throw Error('XHR disabled')}};
self.WebSocket=class {constructor(){throw Error('WebSocket disabled')}};
self.EventSource=class {constructor(){throw Error('EventSource disabled')}};
self.Worker=class {constructor(){throw Error('Nested workers disabled')}};
self.SharedWorker=class {constructor(){throw Error('Shared workers disabled')}};
self.WebTransport=class {constructor(){throw Error('WebTransport disabled')}};
originalImport(new URL('tesseract-worker.min.js',base).href);
