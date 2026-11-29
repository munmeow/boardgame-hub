import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dir=path.join(root,'apps/web/src/app/games/salt-pepper-lime');
const file=path.join(dir,'SaltPepperLime.tsx');
let s=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
if(s.includes('spl-v74')){console.log('Phase 7.4 already installed');process.exit(0);}
if(!s.includes("from './GeometricCards'")||!fs.existsSync(path.join(dir,'virtual-table.css')))throw new Error('Install Phase 7.3 Revised and extract this ZIP first.');
function replace(a,b){if(!s.includes(a)||s.indexOf(a)!==s.lastIndexOf(a))throw new Error('Unexpected source: '+a.slice(0,80)+'; no changes made');s=s.replace(a,b);}
replace("import './salt-pepper-lime.css';","import './salt-pepper-lime.css';\nimport './virtual-table.css';");
replace('className="spl spl-game spl-v72"','className="spl spl-game spl-v72 spl-v74"');
replace('  const picked=visiblePlayer.hand.find(c=>c.id===selected);',`  const picked=visiblePlayer.hand.find(c=>c.id===selected);
  const localIndex=game.players.findIndex(p=>p.id===visibleId);
  const opponents=Array.from({length:game.players.length-1},(_,i)=>game.players[(localIndex+i+1)%game.players.length]);
  const positions: Record<number,string[]>={1:['north'],2:['west','east'],3:['west','north','east'],4:['west','northwest','northeast','east'],5:['west','northwest','north','northeast','east']};`);
const start=s.indexOf('    <section className="spl-roster"');
const stop=s.indexOf('    <section className="spl-table"',start);
if(start<0||stop<0)throw new Error('Roster not found');
s=s.slice(0,start)+`    <div className="spl-table-workspace"><div className="spl-virtual-board">
      <div className="spl-felt" aria-hidden="true"/>
      <div className="spl-table-brand" aria-hidden="true">SALT · PEPPER · LIME</div>
      <section className="spl-seats" aria-label="Opponents">{opponents.map((p,i)=><article key={p.id} className="spl-player spl-seat" data-seat={positions[opponents.length][i]} data-active={p.id===actor}>
        <div className="spl-hidden-hand" aria-hidden="true">{Array.from({length:Math.min(p.hand.length,7)},(_,j)=><div key={j} className="spl-hidden-card" style={{transform:\`rotate(\${(j-(Math.min(p.hand.length,7)-1)/2)*5}deg)\`}}><CardBack/></div>)}</div>
        <strong title={p.name}>{p.name}</strong><span>{p.hand.length} cards · {p.captured.length} pts · 🏆 {p.trophies}</span>{p.id===actor&&<span className="spl-seat-turn">{challenge?'RESPOND':'TURN'}</span>}
      </article>)}</section>
`+s.slice(stop);
replace('</small></div></section>\n    <section className="spl-status"','</small></div></section>\n    <article className="spl-player spl-local-seat" data-active={visibleId===actor}><strong>{visiblePlayer.name}{save.mode===\'bots\'?\' · YOU\':\'\'}</strong><span>{visiblePlayer.hand.length} cards · {visiblePlayer.captured.length} pts · 🏆 {visiblePlayer.trophies}</span></article>\n    </div>\n    <section className="spl-status"');
replace('</section>\n    {revealPending&&reveal?', '</section></div>\n    <aside className="spl-control-dock" aria-label="Game controls">{revealPending&&reveal?');
replace('}</section>}\n  </main>;', '}</section>}</aside>\n  </main>;');
replace('<section className="spl-hand-panel"><div className="spl-hand-heading">','<section className="spl-hand-panel"><div className="spl-hand-area"><div className="spl-hand-heading">');
replace('</button>)}</div>{challenge?<div className="spl-actions','</button>)}</div></div>{challenge?<div className="spl-actions');
// Existing buttons and engine calls are left unchanged; controls are reordered only visually.
fs.writeFileSync(file,s,'utf8');
console.log('Phase 7.4 installed. Game rules and saved match unchanged.');
