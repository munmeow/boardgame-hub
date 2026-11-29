import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const dir='apps/web/src/app/games/salt-pepper-lime/';
const source='scripts/spl-online-802/';
const server='apps/server/src/spl-rooms.mjs';
const ui=read(dir+'OnlineSPL.tsx'),oldServer=read(server);
if(!ui.includes("import './online-table.css'")||!oldServer.includes('export class SplRooms')||!oldServer.includes('deckCount:r.state?'))throw Error('Expected Phase 8.0.1; no changes made.');
for(const f of ['GeometricCards.tsx','virtual-table.css','challenge-sequence.css'])read(dir+f);
const files={[dir+'OnlineSPL.tsx']:read(source+'OnlineSPL.tsx'),[dir+'online-animation.css']:read(source+'animation.css'),[server]:read(source+'rooms.mjs'),'apps/server/src/spl-timeline.mjs':read(source+'timeline.mjs'),'apps/server/test/spl-timeline.test.mjs':read(source+'timeline.test.mjs')};
for(const [f,value] of Object.entries(files)){const target=path.join(root,f);fs.mkdirSync(path.dirname(target),{recursive:true});if(fs.existsSync(target)&&fs.readFileSync(target,'utf8')===value)continue;if(fs.existsSync(target)&&!fs.existsSync(target+'.pre802.bak'))fs.copyFileSync(target,target+'.pre802.bak');fs.writeFileSync(target,value);}
console.log('SPL 8.0.2 applied. Restart both server and web.');
