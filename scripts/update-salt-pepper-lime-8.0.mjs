import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const app='apps/web/src/app/App.tsx', dir='apps/web/src/app/games/salt-pepper-lime/', lobby=dir+'SaltPepperLime.tsx', server='apps/server/src/index.mjs', pkg='apps/server/package.json';
let a=read(app),l=read(lobby),s=read(server),p=JSON.parse(read(pkg));
const dep='@boardgame-hub/salt-pepper-lime';
if(!a.includes('<SaltPepperLime />')||!l.includes('spl-lobby-columns')||!s.includes('const io=new Server(')&&!s.includes('const io = new Server(')||!fs.existsSync(path.join(root,dir,'GeometricCards.tsx')))throw Error('Expected Phase 7.9.2 and existing server; no changes made.');
if(!a.includes('import OnlineSPL from')){a='import OnlineSPL from "./games/salt-pepper-lime/OnlineSPL";\n'+a;const anchor=/<SaltPepperLime\s*\/\s*>/;a=a.replace(anchor,'<SaltPepperLime />');const branch=/\)\s*:\s*saltPepperLime\s*\?\s*\(/;if(!branch.test(a))throw Error('Cannot locate SPL route');a=a.replace(branch,') : route === "#/games/salt-pepper-lime/online" ? (\n        <OnlineSPL />\n      ) : saltPepperLime ? (');}
if(!l.includes('window.location.hash="/games/salt-pepper-lime/online"')){const anchor=/<button type="button" disabled>Online · Coming soon<\/button>/;if(!anchor.test(l))throw Error('Cannot locate online lobby button');l=l.replace(anchor,'<button type="button" onClick={()=>{window.location.hash="/games/salt-pepper-lime/online";}}>Online Multiplayer</button>');}
if(!s.includes('registerSpl(io);')){const anchor=/const rooms\s*=\s*new Rooms\(/;if(!anchor.test(s))throw Error('Cannot locate server registration');s='import {registerSpl} from "./spl-rooms.mjs";\n'+s.replace(anchor,'registerSpl(io);\nconst rooms=new Rooms(');}
p.dependencies??={};p.dependencies[dep]='0.0.0';p.scripts??={};for(const key of ['predev','prestart','pretest']){const command=`npm run build -w ${dep}`;if(!p.scripts[key]?.includes(command))p.scripts[key]=[p.scripts[key],command].filter(Boolean).join(' && ');}
const files={[app]:a,[lobby]:l,[server]:s,[pkg]:JSON.stringify(p,null,2)+'\n',[dir+'OnlineSPL.tsx']:read('scripts/spl-online/OnlineSPL.tsx'),[dir+'online-spl.css']:read('scripts/spl-online/online-spl.css'),'apps/server/src/spl-rooms.mjs':read('scripts/spl-online/rooms.mjs'),'apps/server/test/spl-online.test.mjs':read('scripts/spl-online/rooms.test.mjs')};
for(const [f,value] of Object.entries(files)){const target=path.join(root,f);if(fs.existsSync(target)&&fs.readFileSync(target,'utf8')!==value&&!fs.existsSync(target+'.pre80.bak'))fs.copyFileSync(target,target+'.pre80.bak');fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,value);}
console.log('SPL 8.0 applied. Run npm install, then start server and web in separate terminals.');
