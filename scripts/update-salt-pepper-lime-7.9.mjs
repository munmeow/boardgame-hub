import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dir=path.join(root,'apps/web/src/app/games/salt-pepper-lime');
const source=path.join(root,'scripts/spl-experience');
const hash=s=>createHash('sha256').update(s.replace(/\r\n/g,'\n')).digest('hex');
const jobs=[['SaltPepperLime.tsx','SaltPepperLime.tsx.txt','6358bac74df2bb85a4f655fec93f5a828fbfb2673f3320c5560b90162cc1e982'],['Experience.tsx','Experience.tsx',null],['experience.css','experience.css',null]];
const updates=jobs.map(([name,src,expected])=>{const file=path.join(dir,name),old=fs.existsSync(file)?fs.readFileSync(file,'utf8'):null,next=fs.readFileSync(path.join(source,src),'utf8');if(old!==null&&hash(old)!==hash(next)&&hash(old)!==expected||old===null&&expected!==null)throw new Error(`Unexpected ${name}; requires unmodified Phase 7.8. No changes made.`);return {file,old,next};});
for(const {file,old,next} of updates){if(old!==null&&hash(old)===hash(next))continue;if(old!==null&&!fs.existsSync(file+'.phase78.bak'))fs.writeFileSync(file+'.phase78.bak',old);fs.writeFileSync(file,next);}
console.log('Phase 7.9 installed.');
