import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const assets=path.join(root,'scripts/spl-unified');
const dir=path.join(root,'apps/web/src/app/games/salt-pepper-lime');
const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
const src=f=>read(path.join(assets,f));
const changes=new Map();
function stage(f,s){changes.set(f,s)}
function replaceFile(f,expected,next){const old=read(f);if(old===next)return;if(old!==expected)throw Error('Unexpected version: '+f+' (nothing written)');stage(f,next)}
const local=path.join(dir,'SaltPepperLime.tsx');let l=read(local);
if(!l.includes("from './SharedGameTable'")){
 const tail=src('local-old.txt');if(!l.endsWith(tail))throw Error('Local game section differs from 7.9 (nothing written)');
 l=l.slice(0,-tail.length)+src('local-new.txt');
 l=l.replace("import { CardFace, CardBack, TrophyCard, WorldEndCard } from './GeometricCards';", "import { SharedBoard, SharedHandActions, SharedStatus, SharedResult, SharedChallengeChoice, SharedChallengeResult } from './SharedGameTable';").replace('writeSettings, sortHand, recordStats','writeSettings, recordStats');
 // Remove the standalone history collection, including from future saves.
 l=l.replace(' log?: string[];','').replace('type Claim, ','').replace(/^const label =[^\n]*\n/m,'').replace(/^const claimText =[^\n]*\n/m,'');
 l=l.replace(/    const name=s\.game\.players[^\n]*\n    const message=[^\n]*\n/,'');
 l=l.replace(',log:[...(s.log??[s.game.event.text]),message].slice(-100)','');
 l=l.replace("return s?.game.schema === 1", "if(s) delete (s as Save & {log?:string[]}).log;\n    return s?.game.schema === 1");
 // Old lobby can retain any custom settings/layout.
 stage(local,l);
}
const online=path.join(dir,'OnlineSPL.tsx');const oldOnline=src('online-old.txt');const patched=oldOnline.replace('<div key={i} className="spl-hand-card"><CardBack/></div>','<button key={i} type="button" className="spl-hand-card" disabled aria-label="Face-down card"><CardBack/></button>').replace('className="spl spl-game spl-v72 spl-v74 spl-online-match">','className="spl spl-game spl-v72 spl-v74 spl-v75 spl-online-match" data-dealing={dealing}>').replace("import './virtual-table.css';","import './virtual-table.css';\nimport './dealing.css';");
const current=read(online), next=src('OnlineSPL.tsx');if(current!==next){if(current!==oldOnline&&current!==patched)throw Error('Online version differs from 8.0.3/8.0.3.1 (nothing written)');stage(online,next)}
replaceFile(path.join(dir,'Experience.tsx'),src('experience-old.txt'),src('Experience.tsx'));
replaceFile(path.join(root,'apps/server/src/spl-rooms.mjs'),src('rooms-old.txt'),src('rooms.mjs'));
const shared=path.join(dir,'SharedGameTable.tsx');if(fs.existsSync(shared)&&read(shared)!==src('SharedGameTable.tsx'))throw Error('SharedGameTable already exists with different content');if(!fs.existsSync(shared))stage(shared,src('SharedGameTable.tsx'));
const test=path.join(root,'apps/server/test/spl-unified.test.mjs');if(!fs.existsSync(test))stage(test,src('unified.test.mjs'));
for(const [f,s] of changes){if(fs.existsSync(f)&&!fs.existsSync(f+'.pre8032.bak'))fs.copyFileSync(f,f+'.pre8032.bak');fs.writeFileSync(f,s)}
console.log('SPL 8.0.3.2: shared table, no game log. Updated '+changes.size+' files. Restart frontend and backend.');
