// OCR preserves paragraph breaks and joins only a likely lowercase continuation.
// The source is recognized text, not an exact verbatim original.
export function joinOcrWraps(text:string){
 const lines=text.replace(/\r\n?/g,"\n").split("\n");
 let out:string[]=[];
 for(const raw of lines){
  const line=raw.trim(),prev=out.at(-1);
  if(prev&&line&&!/[.!?;:]$/.test(prev)&&/^[а-яёa-z]/u.test(line)){
    out[out.length-1]=prev+" "+line;
  }else out.push(line);
 }
 return out.join("\n");
}
