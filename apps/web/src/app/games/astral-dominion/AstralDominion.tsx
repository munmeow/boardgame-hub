import {useState} from "react";
import {astralEngine,available,bonuses,COLORS,ENERGIES,eligible,payment,results,score,TARGET,TIER_NAMES,total,type Action,type Energy,type State,type Structure} from "./engine";
import "./astral.css";

const LABEL:Record<Energy,string>={lunar:"Lunar",solar:"Solar",nebula:"Nebula",gaia:"Gaia",void:"Void",aether:"Aether"};
const MARK:Record<Energy,string>={lunar:"☾",solar:"☀",nebula:"✦",gaia:"❋",void:"◉",aether:"✧"};
function EnergyMark({color,count}:{color:Energy;count?:number}){return <span className={"ad-energy ad-"+color} title={LABEL[color]}><span aria-hidden="true">{MARK[color]}</span>{count!==undefined&&<b>{count}</b>}<span className="ad-sr">{LABEL[color]}</span></span>;}
function Card({card,build,seal,discount}:{card:Structure;build?:()=>void;seal?:()=>void;discount?:boolean}){
 return <article className={"ad-structure ad-"+card.bonus}>
 <div className="ad-card-top"><strong>{card.points} AP</strong><EnergyMark color={card.bonus}/></div>
 <div className={"ad-art ad-art-"+card.tier} aria-hidden="true"><i/><span>{MARK[card.bonus]}</span><em/></div>
 <h3>{card.name}</h3><div className="ad-cost">{COLORS.filter(c=>card.cost[c]>0).map(c=><EnergyMark key={c} color={c} count={card.cost[c]}/>)}</div>
 <div className="ad-card-actions"><button disabled={!build} onClick={build}>{discount?"Build · ready":"Build"}</button>{seal!==undefined&&<button onClick={seal}>Seal</button>}</div>
 </article>;
}
export default function AstralDominion(){
 const [count,setCount]=useState(2);
 const [names,setNames]=useState(["Orion","Lyra","Nova","Vega"]);
 const [s,setState]=useState<State|null>(null);
 const [error,setError]=useState("");
 const [showRules,setShowRules]=useState(false);
 const start=()=>{setState(astralEngine.setup(names.slice(0,count).map((name,i)=>({id:String(i),name:name.trim()||"Player "+(i+1)})),Math.random));setError("");};
 const dispatch=(a:Action)=>{if(!s)return;try{setState(astralEngine.applyAction(s,s.players[s.turn].id,a,Math.random));setError("");}catch{setError("That action is no longer available.");}};
 const current=s?.players[s.turn];const actions=s?available(s):[];
 const find=(kind:"build"|"seal",id:string)=>actions.find(a=>a.kind===kind&&a.id===id);
 return <main className="ad-shell">
 <header className="ad-header"><div><a href="#/">← Game library</a><h1>Astral Dominion</h1><p>Build a celestial realm through energy, construction and alliances.</p></div><button onClick={()=>setShowRules(v=>!v)} aria-expanded={showRules}>How to play</button></header>
 {showRules&&<section className="ad-panel ad-rules"><h2>Rules</h2><ul><li>On each turn choose one action: gather three different available energies (fewer if the bank is depleted), focus two from a supply of at least three, seal a public structure, construct, or transmute two ordinary energy into one Aether.</li><li>Construction provides a permanent energy discount. Aether covers remaining costs. You can seal at most three structures; sealed structures are public.</li><li>Return excess energy until you have at most ten. If your permanent sources meet a Guardian's requirements, select one Guardian.</li><li>Reach {TARGET} AP to trigger the final round; finish the round so everyone has equal turns. Highest points win, then fewest built structures; remaining ties are shared.</li></ul></section>}
 {!s||!current?<section className="ad-setup ad-panel"><div className="ad-hero"><div className="ad-orbit"/><div className="ad-planet"/><span>✦</span></div><h2>Local playtest</h2><p>2–4 explorers share one device. No online connection required.</p><label>Players <select value={count} onChange={e=>setCount(Number(e.target.value))}>{[2,3,4].map(n=><option key={n}>{n}</option>)}</select></label><div className="ad-names">{names.slice(0,count).map((n,i)=><label key={i}>Player {i+1}<input maxLength={24} value={n} onChange={e=>setNames(old=>old.map((x,j)=>i===j?e.target.value:x))}/></label>)}</div><button className="ad-primary" onClick={start}>Begin expedition</button></section>:<>
 <div className="ad-toolbar"><span>Round {s.round}{s.finalRound?" · Final round":""}</span><strong>{s.phase==="finished"?"Match complete":current.name+"’s turn"}</strong><button onClick={()=>{if(window.confirm("End this local match and return to setup?"))setState(null);}}>New match</button></div>
 <section className="ad-players" aria-label="Players">{s.players.map((p,i)=><article key={p.id} className={"ad-panel "+(i===s.turn?"ad-active":"")}><div className="ad-player-top"><h3>{p.name}</h3><strong>{score(p)} / {TARGET} AP</strong></div><div className="ad-resources">{ENERGIES.map(c=><div key={c}><EnergyMark color={c} count={p.tokens[c]}/>{c!=="aether"&&<small>+{bonuses(p)[c]}</small>}</div>)}</div><small>{p.built.length} built · {p.sealed.length} sealed · {p.guardians.length} guardians</small></article>)}</section>
 {s.phase==="finished"?<section className="ad-panel ad-result"><h2>Final results</h2>{results(s).map(r=><p key={r.playerId}>#{r.rank} {s.players.find(p=>p.id===r.playerId)?.name} — {r.score} AP</p>)}<button className="ad-primary" onClick={start}>Play again</button></section>:<>
 <div className="ad-board"><section className="ad-market"><h2>Celestial structures</h2>{[2,1,0].map(t=><section key={t}><div className="ad-tier"><h3>{TIER_NAMES[t]}</h3><span>{s.decks[t].length} in deck</span></div><div className="ad-cards">{s.market[t].map(card=>{const b=find("build",card.id),a=find("seal",card.id);return <Card key={card.id} card={card} build={b?()=>dispatch(b):undefined} seal={a?()=>dispatch(a):undefined} discount={payment(current,card).affordable}/>;})}</div></section>)}</section>
 <aside className="ad-side"><section className="ad-panel"><h2>Energy bank</h2><div className="ad-bank">{ENERGIES.map(c=><EnergyMark key={c} color={c} count={s.bank[c]}/>)}</div></section>
 <section className="ad-panel"><h2>{s.phase==="return"?"Return excess energy":s.phase==="guardian"?"Choose a Guardian":"Energy actions"}</h2><p aria-live="polite">{s.phase==="return"?`Return ${total(current.tokens)-10} energy before ending your turn.`:s.phase==="guardian"?"Your sources attracted a Guardian.":"Choose one action, or build / seal a structure."}</p>{error&&<p role="alert">{error}</p>}
 <div className="ad-actions">{actions.filter(a=>a.kind!=="build"&&a.kind!=="seal"&&a.kind!=="guardian").map((a,i)=><button key={i} onClick={()=>dispatch(a)}>{a.kind==="gather"||a.kind==="transmute"?<>{a.kind==="gather"?"Gather":"Transmute"} {a.colors.map((c,j)=><EnergyMark key={j} color={c}/>)}</>:a.kind==="focus"||a.kind==="return"?<>{a.kind==="focus"?"Focus ×2":"Return"} <EnergyMark color={a.color}/></>:"Pass"}</button>)}</div></section>
 <section className="ad-panel"><h2>Guardians</h2>{s.guardians.map(g=><div className="ad-guardian" key={g.id}><strong>{g.name} · {g.points} AP</strong><div className="ad-cost">{COLORS.filter(c=>g.cost[c]>0).map(c=><EnergyMark key={c} color={c} count={g.cost[c]}/>)}</div>{s.phase==="guardian"&&eligible(s).some(x=>x.id===g.id)&&<button className="ad-primary" onClick={()=>dispatch({kind:"guardian",id:g.id})}>Welcome</button>}</div>)}</section></aside></div>
 <section className="ad-panel"><h2>Your sealed structures</h2>{current.sealed.length===0?<p>No sealed structures.</p>:<div className="ad-cards ad-sealed">{current.sealed.map(card=>{const a=find("build",card.id);return <Card key={card.id} card={card} build={a?()=>dispatch(a):undefined} discount={payment(current,card).affordable}/>;})}</div>}</section></>}
 <section className="ad-panel"><h2>Recent events</h2><ol className="ad-log">{s.log.slice(0,6).map((l,i)=><li key={i}>{l}</li>)}</ol></section>
 </>}
 </main>;
}
