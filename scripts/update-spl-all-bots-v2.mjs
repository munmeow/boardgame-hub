import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const file=path.join(root,'packages/salt-pepper-lime/src/index.ts');
const next=fs.readFileSync(path.join(root,'scripts/spl-balanced/index.ts.txt'),'utf8');
const old=fs.readFileSync(file,'utf8');
const hash=s=>createHash('sha256').update(s.replace(/\r\n/g,'\n')).digest('hex');
const expected=new Set(['43010a62a5628a89581492e9138f882a2df8fafaec6bab8992eba99902e26c0b','ba486a31aa390a2a536692b1b66e5ebeb8756eab2ddd8f46715e827174b36bc7','32c123323b6dd094b036cd0549c20dddc234ad8558aefa5ea20dc8093a86a27b']);
if(hash(old)!==hash(next)&&!expected.has(hash(old)))throw Error('Unexpected engine version; no files changed. Requires Phase 7.8 or later with an unmodified SPL engine.');
if(hash(old)!==hash(next)){const backup=file+'.pre-all-bots-v2.bak';if(!fs.existsSync(backup))fs.copyFileSync(file,backup);fs.writeFileSync(file,next);}
console.log('All four V2 bots installed. Rebuild SPL engine.');
