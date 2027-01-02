// Bundle adapter for the single synchronous digest used by the original citation validator.
import {sha256} from '@noble/hashes/sha2.js';
import {bytesToHex,utf8ToBytes} from '@noble/hashes/utils.js';
export function createHash(name:string) {
  if(name!=='sha256')throw Error('Unsupported digest');
  return {update:(s:string)=>({digest:(fmt:string)=>{if(fmt!=='hex')throw Error('Unsupported encoding');return bytesToHex(sha256(utf8ToBytes(s)));}})};
}
