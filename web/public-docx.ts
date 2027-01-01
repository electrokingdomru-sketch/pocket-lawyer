import {SaxesParser} from 'saxes';
const decoder=new TextDecoder('utf-8',{fatal:true});
const cap=4_000_000;
async function uncompress(raw:Uint8Array<ArrayBuffer>,expected:number) {
  // Bound actual output, not merely the untrusted declared original length.
  const reader=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const out=new Uint8Array(expected);let pos=0;
  try {while(true){const {value,done}=await reader.read();if(done)break;
    if(pos+value.length>expected)throw Error('Size');out.set(value,pos);pos+=value.length;
  }} finally {await reader.cancel().catch(()=>{});}
  if(pos!==expected)throw Error('Size');return out;
}
export async function readDocx(b:ArrayBuffer) {
  const bytes=new Uint8Array(b),v=new DataView(b),u16=(p:number)=>v.getUint16(p,true),u32=(p:number)=>v.getUint32(p,true);
  if(bytes.length>5_000_000||bytes.length<22||u32(0)!==0x04034b50)throw Error('ZIP');
  let end=bytes.length-22;
  for(;end>=Math.max(0,bytes.length-65557);end--)if(u32(end)===0x06054b50&&end+22+u16(end+20)===bytes.length)break;
  if(end<0||u32(end)!==0x06054b50||u16(end+4)!==0||u16(end+6)!==0||u16(end+8)!==u16(end+10))throw Error('ZIP');
  const count=u16(end+10),first=u32(end+16);let off=first,body='';
  if(count>400||count===0||first+u32(end+12)!==end)throw Error('Directory');
  for(let i=0;i<count;i++){
    if(off+46>end||u32(off)!==0x02014b50||(u16(off+8)&1))throw Error('Entry');
    const n=u16(off+28),name=decoder.decode(bytes.subarray(off+46,off+46+n));
    if(/vbaProject|embeddings\/|activeX|\.bin$|\.\./i.test(name))throw Error('Embedded');
    if(name==='word/document.xml'){
      const pos=u32(off+42),method=u16(off+10),length=u32(off+20),size=u32(off+24);
      if(body||size===0||size>cap||pos+30>first||u32(pos)!==0x04034b50||u16(pos+8)!==method||(u16(pos+6)&1)||![0,8].includes(method))throw Error('Entry');
      const localN=u16(pos+26),start=pos+30+localN+u16(pos+28);
      if(start+length>first||decoder.decode(bytes.subarray(pos+30,pos+30+localN))!==name)throw Error('Entry');
      const raw=bytes.subarray(start,start+length);
      const xml=method===8?await uncompress(raw,size):raw;
      if(xml.length!==size)throw Error('Size');body=decoder.decode(xml);
    }
    off+=46+n+u16(off+30)+u16(off+32);if(off>end)throw Error('Directory');
  }
  if(off!==end||!body||/<!DOCTYPE|<!ENTITY/i.test(body))throw Error('XML');
  const p=new SaxesParser({xmlns:true}), ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  let text='',inText=false,depth=0,document=false;
  p.on('opentag',tag=>{if(++depth>80)throw Error('Depth');
    if(depth===1)document=tag.uri===ns&&tag.local==='document';
    if(tag.uri===ns&&['del','ins','altChunk','moveFrom','moveTo'].includes(tag.local))throw Error('Revisions');
    inText=tag.uri===ns&&tag.local==='t';
    if(tag.uri===ns&&tag.local==='tab')text+='\t';
    if(tag.uri===ns&&tag.local==='br')text+=Object.values(tag.attributes).some(a=>a.uri===ns&&a.local==='type'&&a.value==='page')?'\f':'\n';
  });
  p.on('text',s=>{if(inText)text+=s;if(text.length>250000)throw Error('Length')});
  p.on('closetag',tag=>{depth--;inText=false;if(tag.uri===ns&&tag.local==='p')text+='\n';});
  p.write(body).close();if(!document||!text.trim()||text.length>250000)throw Error('Text');return text;
}
