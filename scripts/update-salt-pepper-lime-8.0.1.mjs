import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const dir='apps/web/src/app/games/salt-pepper-lime/';
const source='scripts/spl-online-801/';
const ui=read(dir+'OnlineSPL.tsx'),server=read('apps/server/src/spl-rooms.mjs');
if(!ui.includes('spl:challenge:begin')||!server.includes('export class SplRooms')||!server.includes('registerSpl(io)'))throw Error('Expected Phase 8.0; no changes made.');
for(const name of ['GeometricCards.tsx','salt-pepper-lime.css','virtual-table.css','challenge-sequence.css'])if(!fs.existsSync(path.join(root,dir,name)))throw Error('Missing '+name+'; no changes made.');
// Patch only the public projection, preserving local server customizations.
let next=server;if(!next.includes('deckCount:r.state?')){const anchor='revision:r.revision,availableAt:';if(!next.includes(anchor))throw Error('Unknown server projection; no changes made.');next=next.replace(anchor,'revision:r.revision,deckCount:r.state?Math.max(0,r.state.deck.length-1):0,availableAt:');}
const files={[dir+'OnlineSPL.tsx']:read(source+'OnlineSPL.tsx'),[dir+'online-table.css']:read(source+'online-table.css'),'apps/server/src/spl-rooms.mjs':next};
for(const [f,value] of Object.entries(files)){const target=path.join(root,f);if(fs.existsSync(target)&&fs.readFileSync(target,'utf8')===value)continue;if(fs.existsSync(target)&&!fs.existsSync(target+'.pre801.bak'))fs.copyFileSync(target,target+'.pre801.bak');fs.writeFileSync(target,value);}
console.log('SPL 8.0.1 applied. Restart web and server.');
