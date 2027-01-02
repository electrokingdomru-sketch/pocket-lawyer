import {openSync,readFileSync,closeSync,fstatSync,constants} from 'node:fs';
import {append} from '../packages/edition-registry/index.mjs';
function read(path,limit){const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK);try{const s=fstatSync(fd);if(!s.isFile()||s.size>limit)throw Error('Not a small regular file');return readFileSync(fd);}finally{closeSync(fd);}}
try{
 const [registry,input,evidence,flag]=process.argv.slice(2);
 if(process.argv.length!==6||flag!=='--manual-review')throw Error('Usage: node scripts/edition-registry.mjs registry.json candidate.json full-unit.txt --manual-review > NEW.json');
 const rows=JSON.parse(read(registry,16_000_000)),row=JSON.parse(read(input,2_000_000));
 process.stdout.write(JSON.stringify(append(rows,row,read(evidence,4_000_000)),null,2)+'\n');
}catch(e){console.error('Import refused:',e.message);process.exitCode=1;}
