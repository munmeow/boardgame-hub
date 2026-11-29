import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const base='apps/web/src/app/';
const app=base+'App.tsx', css=base+'hub.css', local=base+'games/salt-pepper-lime/SaltPepperLime.tsx';
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
let a=read(app), c=read(css), l=read(local);
if(!a.includes('<OnlineSPL />')||!a.includes('function QuickStart()')||!a.includes('bgh-spl-entry'))throw Error('Expected SPL online and Abyss QuickStart in App.tsx. No files changed.');
const guide=`function SPLQuickStart() {
  const dialog = useRef<HTMLDialogElement>(null);
  const rules = [
    ['Setup', 'Each player receives 6 cards.', 'Play with 2–6 players. The draw pile contains a hidden World’s End card. Three trophies are available.'],
    ['Play or draw', 'Play one card face down and declare a number and flavor.', 'Start a new pile with 1–3 in any flavor. Continue with the same flavor and a higher number. After 10, return to 1–3. You may bluff, or pass and draw one card.'],
    ['Challenge', 'Opponents respond in clockwise order.', 'Choose Challenge and then Number or Flavor, or Allow. Only the chosen property is checked. The winner collects the pile; the loser draws two cards and starts the next pile.'],
    ['Wild cards', 'Each wild matches just one property.', 'Any Number matches any declared number but never the flavor. Any Flavor matches any declared flavor but never the number.'],
    ['Trophies', 'Empty your hand to earn a trophy.', 'If your last card is allowed or you win its challenge, gain a trophy worth 10 points. If the game continues, draw six new cards. Two trophies win immediately.'],
    ['End and score', 'Count collected cards and trophies.', 'The game ends when World’s End reaches the top of the draw pile, all three trophies are awarded, or a player earns two trophies. Otherwise score 1 per collected card + 10 per trophy − cards left in hand. Highest score wins; ties are shared.'],
  ];
  return <>
    <button className="bgh-rules-link" type="button" aria-haspopup="dialog" aria-controls="spl-how-to-play" onClick={() => dialog.current?.showModal()}>How to play</button>
    <dialog ref={dialog} className="bgh-rules bgh-spl-rules" id="spl-how-to-play" aria-labelledby="spl-rules-title" onClick={event => {if(event.target === event.currentTarget) event.currentTarget.close();}}>
      <header className="bgh-rules-header"><div><p className="bgh-eyebrow">QUICK START · SALT, PEPPER, LIME</p><h2 id="spl-rules-title">How to play</h2></div><button type="button" className="bgh-rules-close" onClick={() => dialog.current?.close()}>Close</button></header>
      <div className="bgh-rules-body"><div className="bgh-rules-grid">{rules.map(([title,summary,detail],index)=><article key={title} className="bgh-rule"><header className="bgh-rule-heading"><span className="bgh-rule-number">0{index+1}</span><div className="bgh-rule-copy"><h3>{title}</h3><p>{summary}</p></div></header><div className="bgh-spl-rule-detail">{detail}</div></article>)}</div><p className="bgh-rules-tip"><strong>Tip:</strong> Remember the cards and claims yourself. There is no game log.</p></div>
    </dialog>
  </>;
}

`;
if(!a.includes('function SPLQuickStart()'))a=a.replace('function QuickStart() {',guide+'function QuickStart() {');
const card=/<article className="bgh-game-card bgh-spl-entry">[\s\S]*?<\/article>/;
if(!card.test(a))throw Error('Cannot locate SPL card. No files changed.');
a=a.replace(card,old=>{
 let next=old.replace(/\s*<span>Phase [^<]+<\/span>/g,'');
 if(!next.includes('Create / Join Room')){
 const anchor=/<a className="bgh-primary" href=\{SPL_ROUTE\}>\s*Play local\s*<\/a>/;
 if(!anchor.test(next))throw Error('Cannot locate Play local link. No files changed.');
 next=next.replace(anchor,m=>m+'\n                <a className="bgh-primary" href="#/games/salt-pepper-lime/online">Create / Join Room</a>\n                <SPLQuickStart />');
 }
 if(!next.includes('<SPLQuickStart />'))throw Error('Unexpected SPL card actions. No files changed.');
 return next;
});
if(!l.includes('spl-lobby-columns'))throw Error('Unexpected local lobby. No files changed.');
l=l.replace(/<div className="spl-mode-options">[\s\S]*?<\/div>/g,'');
const styles=`/* BEGIN SPL HUB FORMAT */
.bgh-home .bgh-grid { align-items: stretch; }
.bgh-home .bgh-grid > .bgh-game-card { margin-block: 0; align-self: stretch; display: flex; flex-direction: column; }
.bgh-home .bgh-grid .bgh-card-body { flex: 1; display: flex; flex-direction: column; }
.bgh-home .bgh-grid .bgh-card-body > .bgh-primary:first-of-type { margin-top: auto; }
.bgh-home .bgh-grid .bgh-card-body > .bgh-primary, .bgh-home .bgh-grid .bgh-card-body > .bgh-rules-link { box-sizing: border-box; flex-shrink: 0; width: 100%; }
.bgh-home .bgh-grid .bgh-card-body > .bgh-primary + .bgh-primary, .bgh-home .bgh-grid .bgh-card-body > .bgh-rules-link { margin-top: 6px; }
.bgh-spl-entry .bgh-primary { background: #90773d; color: #fff; }
.bgh-spl-entry .bgh-primary:hover { background: #a68a48; }
.bgh-spl-entry .bgh-rules-link { color: #e8c97a; }
.bgh-spl-rules .bgh-rule-number { background: #50452c; color: #e8c97a; }
.bgh-spl-rule-detail { padding: 0 14px 14px; color: #bbd4e4; font-size: 13px; line-height: 1.6; }
/* END SPL HUB FORMAT */`;
c=c.replace(/\/\* BEGIN SPL HUB FORMAT \*\/[\s\S]*?\/\* END SPL HUB FORMAT \*\//g,'').trimEnd()+'\n\n'+styles+'\n';
for(const [f,next] of [[app,a],[css,c],[local,l]]){const target=path.join(root,f);if(read(f)===next)continue;if(!fs.existsSync(target+'.pre-hub-format.bak'))fs.copyFileSync(target,target+'.pre-hub-format.bak');fs.writeFileSync(target,next,'utf8');}
console.log('SPL hub format updated. Online route and game controllers preserved.');
