import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=path.join(root,'scripts/spl-bots');
const hash=s=>createHash('sha256').update(s.replace(/\r\n/g,'\n')).digest('hex');
const jobs=[
  ['packages/salt-pepper-lime/src/index.ts','index.ts.txt','8e1021c67aef70b6c4872704b855c7d2d93a93c57a98e70a2e0b9edbae49cd95'],
  ['apps/web/src/app/games/salt-pepper-lime/SaltPepperLime.tsx','SaltPepperLime.tsx.txt','74efb6c877fde9cc90d3b14763b662dcc8f41c1925720c18569034b17e36f160']
];
const updates=jobs.map(([dest,src,expected])=>{
 const file=path.join(root,dest), old=fs.readFileSync(file,'utf8'), next=fs.readFileSync(path.join(source,src),'utf8');
 if(hash(old)!==expected&&hash(old)!==hash(next))throw new Error(`Unexpected source: ${dest}; no files changed. Requires Phase 7.7.`);
 return {file,old,next};
});
const testDest=path.join(root,'packages/salt-pepper-lime/test/bot.test.mjs');
const testNext=fs.readFileSync(path.join(source,'bot.test.mjs'),'utf8');
if(fs.existsSync(testDest)&&hash(fs.readFileSync(testDest,'utf8'))!==hash(testNext))throw new Error('Existing bot.test.mjs differs; no files changed.');
for(const {file,old,next} of updates){if(hash(old)===hash(next))continue;const backup=file+'.phase77.bak';if(!fs.existsSync(backup))fs.writeFileSync(backup,old);fs.writeFileSync(file,next);}
fs.writeFileSync(testDest,testNext);
console.log('Phase 7.8 installed. Rebuild the SPL engine before the web app.');
