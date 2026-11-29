import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dir=path.join(root,'apps/web/src/app/games/salt-pepper-lime');
const file=path.join(dir,'SaltPepperLime.tsx');
const current=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const next=fs.readFileSync(path.join(root,'scripts/spl75/SaltPepperLime.tsx.txt'),'utf8').replace(/\r\n/g,'\n');
for(const name of ['Dealing.tsx','dealing.css','GeometricCards.tsx','virtual-table.css'])if(!fs.existsSync(path.join(dir,name)))throw new Error('Missing '+name+'; install Phase 7.4 and extract this ZIP.');
if(current===next){console.log('Phase 7.5 already installed');process.exit(0);}
if(createHash('sha256').update(current).digest('hex')!=='1600b88a0522bfdc532ad2f2338bb23ef96d297bb86d851d0a8d9b549ce0d359')throw new Error('Unexpected component; no replacement made. Requires original Phase 7.4.');
fs.copyFileSync(file,file+'.phase74.bak');
fs.writeFileSync(file,next);
console.log('Phase 7.5 installed. Online is not enabled yet.');
