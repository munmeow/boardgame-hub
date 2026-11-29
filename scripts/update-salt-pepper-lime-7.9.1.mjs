import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dir=path.join(root,'apps/web/src/app/games/salt-pepper-lime');
const file=path.join(dir,'SaltPepperLime.tsx');
const cssFile=path.join(dir,'experience.css');
const old=fs.readFileSync(file,'utf8');
const oldCss=fs.readFileSync(cssFile,'utf8');
const marker='/* SPL 7.9.1 lobby */';
const start=old.indexOf('  if(!game||!save)return <main className="spl spl-lobby">');
const end=old.indexOf('</main>;',start);
if(!old.includes('const [levels,setLevels]')||!old.includes('ExperienceSettings value={settings} onChange={setSettings}')||start<0||end<0)throw new Error('Expected Phase 7.9 lobby; no changes made.');
const lobby=`  if(!game||!save)return <main className="spl spl-lobby">
    <a className="spl-back" href="#/">← Game library</a>
    <header className="spl-lobby-title"><h1>Salt, Pepper, Lime</h1><p>Play a card, tell the truth or bluff.</p></header>
    <div className="spl-lobby-columns">
      <section className="spl-setup spl-lobby-panel">
        <div className="spl-lobby-heading"><h2>Your Table</h2><span>{count}/6 Players</span></div>
        <div className="spl-mode-options"><button type="button" aria-pressed="true">Solo vs Bots</button><button type="button" disabled>Online · Coming soon</button></div>
        <div className="spl-lobby-roster">
          {Array.from({length:count},(_,i)=><div className="spl-lobby-seat" data-level={i===0?'human':levels[i]} key={i}>
            <div className="spl-lobby-seat-line"><span className="spl-lobby-avatar">{i===0?'1':'AI'}</span><input aria-label={i===0?'Your name':\u0060Bot \u0024{i} name\u0060} maxLength={24} value={names[i]} placeholder={i===0?'You':\u0060Bot \u0024{i}\u0060} onChange={e=>setNames(old=>old.map((n,j)=>j===i?e.target.value:n))}/>{i===0?<span className="spl-lobby-role">Human</span>:<button type="button" className="spl-lobby-remove" aria-label={\u0060Remove Bot \u0024{i}\u0060} disabled={count<=2} onClick={()=>{setNames(old=>[...old.slice(0,i),...old.slice(i+1),'']);setLevels(old=>[...old.slice(0,i),...old.slice(i+1),'normal']);setCount(n=>Math.max(2,n-1));}}>×</button>}</div>
            {i>0&&<div className="spl-lobby-difficulty"><span>Difficulty</span><select aria-label={\u0060Bot \u0024{i} difficulty\u0060} value={levels[i]} onChange={e=>setLevels(old=>old.map((n,j)=>j===i?e.target.value as BotLevel:n))}>{BOT_LEVELS.map(l=><option key={l} value={l}>{labelBot(l)}</option>)}</select></div>}
          </div>)}
        </div>
        <button type="button" className="spl-lobby-add" disabled={count>=6} onClick={()=>setCount(n=>Math.min(6,n+1))}>+ Add Bot</button>
        <ExperienceSettings value={settings} onChange={setSettings}/>
        <button className="spl-primary" onClick={start}>▶ Start match</button>
      </section>
      <section className="spl-setup spl-lobby-panel spl-lobby-guide"><h2>Bot Difficulty Guide</h2>
        {BOT_LEVELS.map((l,i)=><div className="spl-lobby-guide-row" data-level={l} key={l}><div className="spl-lobby-guide-heading"><span className="spl-lobby-ai">AI</span><strong>{labelBot(l)}</strong><span className="spl-lobby-stars" aria-label={\u0060\u0024{i+1} of 4 stars\u0060}>{'★'.repeat(i+1)}<span>{'★'.repeat(3-i)}</span></span></div><p>{({easy:'Safe and predictable play.',normal:'Balanced bluffing and calculated challenges.',hard:'Tracks revealed cards and evaluates risk.',expert:'Adapts to opponents and recognizes strategic opportunities.'})[l]}</p></div>)}
      </section>
    </div><p className="spl-muted spl-lobby-footer">2–6 players · 100 cards · Sequential challenges · Local autosave</p>
  </main>;`;
const next=old.includes('spl-lobby-columns')?old:old.slice(0,start)+lobby+old.slice(end+8);
const css=`\n${marker}
.spl.spl-lobby{max-width:1100px;width:100%;margin:0 auto;padding:28px 20px 40px;display:grid;gap:18px;box-sizing:border-box}
.spl-lobby-title{text-align:center;display:grid;gap:6px;margin:0 0 10px}.spl-lobby-title h1{font-size:clamp(28px,4vw,42px)}.spl-lobby-title p{color:#a8b5ab;font-size:14px}
.spl-lobby-columns{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:20px;align-items:start}.spl-lobby-panel{padding:20px;gap:12px;min-width:0;background:#192722;border-color:#3e5044}.spl-lobby-heading,.spl-lobby-guide-heading,.spl-lobby-seat-line,.spl-lobby-difficulty{display:flex;align-items:center;gap:8px}.spl-lobby-heading{justify-content:space-between}.spl-lobby-heading>span{font-size:12px;color:#e8c97a;background:#393c29;border-radius:7px;padding:5px 9px}.spl-lobby-roster{display:grid;gap:10px}
.spl-lobby-seat,.spl-lobby-guide-row{--level:#a8b5ab;border:1px solid #3c5146;border-left:3px solid var(--level);border-radius:11px;background:#21322a;padding:12px;min-width:0}.spl-lobby-columns [data-level=human]{--level:#fb7185}.spl-lobby-columns [data-level=easy]{--level:#4ade80}.spl-lobby-columns [data-level=normal]{--level:#38bdf8}.spl-lobby-columns [data-level=hard]{--level:#fbbf24}.spl-lobby-columns [data-level=expert]{--level:#f87171}
.spl-lobby-avatar{flex:0 0 34px;height:34px;display:grid;place-items:center;border-radius:50%;background:var(--level);color:#14231d;font-weight:800;font-size:12px}.spl-lobby-seat-line input{flex:1;min-width:0;width:0;background:#14251f;min-height:38px;font-size:13px}.spl-lobby-role{font-size:12px;color:#a8b5ab}.spl button.spl-lobby-remove{flex:0 0 34px;min-height:34px;padding:0;font-size:18px}.spl-lobby-difficulty{justify-content:space-between;border-top:1px solid #3c5146;margin-top:10px;padding-top:10px;font-size:12px;color:#a8b5ab}.spl-lobby-difficulty select{width:120px;min-height:36px;padding:5px 8px;color:var(--level);font-weight:700;background:#14251f}.spl button.spl-lobby-add{border-style:dashed;color:#e8c97a;background:#1c2b25}.spl-lobby-guide-row{display:grid;gap:9px}.spl-lobby-guide-heading{color:var(--level)}.spl-lobby-ai{padding:6px 8px;background:#14251f;border-radius:8px;font-size:11px;font-weight:800}.spl-lobby-stars{margin-left:auto;font-size:13px;letter-spacing:1px;white-space:nowrap}.spl-lobby-stars span{color:#405148}.spl-lobby-guide-row p{font-size:12px;color:#b5c5bb}.spl-lobby-footer{text-align:center}.spl-lobby .spl-mode-options{display:grid;grid-template-columns:1fr 1fr;gap:8px}.spl-lobby .spl-mode-options button{font-size:12px;padding:7px}.spl-lobby-panel .spl-primary{width:100%}
@media(max-width:760px){.spl-lobby-columns{grid-template-columns:1fr}.spl.spl-lobby{padding:16px 12px 24px}.spl-lobby-panel{padding:14px}.spl-lobby-guide{gap:8px}}
`;
const nextCss=oldCss.includes(marker)?oldCss:oldCss+css;
for(const [p,b,a] of [[file,old,next],[cssFile,oldCss,nextCss]]){if(b===a)continue;if(!fs.existsSync(p+'.phase79.bak'))fs.writeFileSync(p+'.phase79.bak',b);fs.writeFileSync(p,a);}
console.log('Phase 7.9.1 lobby installed.');
