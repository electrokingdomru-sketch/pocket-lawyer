export type ImportErrorCode='IMAGE_INVALID'|'IMAGE_PIXELS'|'IMAGE_COUNT'|'IMAGE_SIZE'|'IMAGE_NO_TEXT'|'COUNT'|'FORMAT'|'OLD_DOC'|'EMPTY'|'SIZE'|'PDF_SIGNATURE'|'PDF_ENGINE'|'PDF_PASSWORD'|'PDF_PARSE'|'PDF_NO_TEXT'|'PDF_PAGES'|'TEXT_LIMIT'|'TXT_ENCODING'|'TXT_INVALID'|'DOCX_INVALID'|'WORKER'|'TIMEOUT'|'ANALYSIS'|'OCR_ENGINE'|'OCR_TIMEOUT'|'OCR_UNAVAILABLE'|'OCR_LIMIT'|'CANCELLED';
export class ImportError extends Error {
  code:ImportErrorCode; constructor(code:ImportErrorCode){super(code);this.code=code;}
}
export type ImportProgress={stage:'opening'|'page'|'reading'|'ocr-loading'|'ocr',page?:number,total?:number,percent?:number};
export type ImportFormat='pdf'|'docx'|'txt'|'image';
export async function detectFormat(f:File):Promise<ImportFormat>{
  if(f.size===0)throw new ImportError('EMPTY');
  const ext=f.name.match(/\.([^./]+)$/)?.[1]?.toLowerCase();
  const mime=f.type.split(';')[0].toLowerCase();
  if(ext==='doc'||mime==='application/msword')throw new ImportError('OLD_DOC');
  const bytes=new Uint8Array(await f.slice(0,1024).arrayBuffer());
  if((bytes[0]===255&&bytes[1]===216&&bytes[2]===255)||[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))return 'image';
  const head=new TextDecoder().decode(bytes);
  if(head.includes('%PDF-'))return 'pdf';
  if(bytes[0]===0xd0&&bytes[1]===0xcf&&bytes[2]===0x11&&bytes[3]===0xe0)throw new ImportError('OLD_DOC');
  if(bytes[0]===0x50&&bytes[1]===0x4b&&bytes[2]===3&&bytes[3]===4 && (ext==='docx'||mime==='application/vnd.openxmlformats-officedocument.wordprocessingml.document'||!ext))return 'docx';
  if(ext==='pdf'||mime==='application/pdf')return 'pdf';
  if(ext==='docx'||mime==='application/vnd.openxmlformats-officedocument.wordprocessingml.document')return 'docx';
  if(ext==='txt'||mime==='text/plain')return 'txt';
  throw new ImportError('FORMAT');
}
