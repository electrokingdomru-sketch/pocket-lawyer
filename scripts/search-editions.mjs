import {openSync,readFileSync,closeSync,fstatSync,constants} from 'node:fs';
import {lookupReviewed} from '../packages/edition-search/index.mjs';
function read(path,limit){const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK);try{const s=fstatSync(fd);if(!s.isFile()||s.size>limit)throw Error('Not a small regular file');const bytes=readFileSync(fd);if(bytes.length>limit)throw Error('File exceeds limit');return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}finally{closeSync(fd);}}
try{
 const [registry,query]=process.argv.slice(2);
 if(process.argv.length!==4)throw Error('Usage: node scripts/search-editions.mjs registry.json query.json');
 const result=lookupReviewed(JSON.parse(read(registry,16_000_000)),JSON.parse(read(query,16_000)));
 process.stdout.write(JSON.stringify(result,null,2)+'\n');
 if(result.status.startsWith('invalid-'))process.exitCode=2;
}catch(e){console.error('Search refused:',e.message);process.exitCode=1;}
