import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const target=path.join(root,'apps/web/src/app/games/salt-pepper-lime/OnlineSPL.tsx');
const old=fs.readFileSync(target,'utf8');
const before='className="spl spl-game spl-v74 spl-online-match"';
const after='className="spl spl-game spl-v72 spl-v74 spl-online-match"';
if(old.includes(after)){console.log('Already updated.');process.exit(0);}
if(old.split(before).length!==2)throw Error('Unexpected OnlineSPL layout; no changes made.');
const backup=target+'.pre8021.bak';
if(!fs.existsSync(backup))fs.copyFileSync(target,backup);
fs.writeFileSync(target,old.replace(before,after));
console.log('SPL 8.0.2.1: shared declaration styles restored.');
