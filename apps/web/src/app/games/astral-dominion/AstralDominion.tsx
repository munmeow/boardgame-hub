import {useEffect,useRef,useState} from "react";
import {astralEngine,available,bonuses,COLORS,ENERGIES,eligible,payment,results,score,TARGET,TIER_NAMES,total,LIMIT,excessTokens,type Action,type Energy,type State,type Structure,type Player} from "./engine";
import {allowedColors,canPick,completedOption,selectionOptions,type SelectionMode} from "./selection";
import diamondImage from "./gems/diamond.webp";
import rubyImage from "./gems/ruby.webp";
import sapphireImage from "./gems/sapphire.webp";
import emeraldImage from "./gems/emerald.webp";
import onyxImage from "./gems/onyx.webp";
import goldImage from "./gems/gold.webp";
import {DevelopmentArt} from "./DevelopmentArt";
import "./astral.css";

const LABEL:Record<Energy,string>={diamond:"Diamond",ruby:"Ruby",sapphire:"Sapphire",emerald:"Emerald",onyx:"Onyx",gold:"Gold"};
const GEM_IMAGES:Record<Energy,string>={diamond:diamondImage,ruby:rubyImage,sapphire:sapphireImage,emerald:emeraldImage,onyx:onyxImage,gold:goldImage};
function GemArt({color}:{color:Energy}){return <img className="ad-gem" data-gem={color} src={GEM_IMAGES[color]} alt="" aria-hidden="true" draggable={false}/>;}
function Gem({color,count}:{color:Energy;count?:number}){return <span className={"ad-energy ad-"+color} title={LABEL[color]}><GemArt color={color}/>{count!==undefined&&<b>{count}</b>}<span className="ad-sr">{LABEL[color]}</span></span>;}
function Card({card,inspect,ready}:{card:Structure;inspect:()=>void;ready:boolean}){
 return <button className={"ad-structure ad-"+card.bonus+(ready?" ad-affordable":"")} data-card-id={card.id} data-tier={card.tier} onClick={inspect} aria-label={"Inspect "+card.name+(ready?" (available to buy)":"")}>
 <span className="ad-card-top">{card.points>0&&<strong className="ad-vp">{card.points} VP</strong>}<Gem color={card.bonus}/></span>
 <DevelopmentArt card={card}/>
 <span className="ad-card-footer"><span className="ad-cost">{COLORS.filter(c=>card.cost[c]>0).map(c=><Gem key={c} color={c} count={card.cost[c]}/>)}</span></span>
 </button>;
}
function PurchaseCost({card,player}:{card:Structure;player:Player}){
 const {pay,affordable}=payment(player,card);
 const discount=bonuses(player);
 // If purchase is impossible, show the remaining coloured requirements instead of implying that nonexistent Gold can be spent.
 const required=(color:Energy)=>affordable?pay[color]:color==="gold"?0:Math.max(0,card.cost[color]-discount[color]);
 const colors=ENERGIES.filter(color=>required(color)>0);
 return <div className="ad-purchase-cost" aria-label={affordable?"Gems to spend":"Gems required"}>
  <span>{affordable?"Gems to spend":"Gems required"}</span>
  <div className="ad-purchase-gems">{colors.map(color=><Gem key={color} color={color} count={required(color)}/>)}{colors.length===0&&<strong>Free</strong>}</div>
 </div>;
}
export default function AstralDominion(){
 const [count,setCount]=useState(2);
 const [names,setNames]=useState(["Player 1","Player 2","Player 3","Player 4"]);
 const [s,setState]=useState<State|null>(null);
 const [error,setError]=useState("");
 const [showRules,setShowRules]=useState(false);
 const [showAllPlayers,setShowAllPlayers]=useState(false);
 const [picked,setPicked]=useState<Energy[]>([]);
 const [inspected,setInspected]=useState<Structure|null>(null);
 const dialog=useRef<HTMLDialogElement>(null);
 const current=s?.players[s.turn],actions=s?available(s):[];
 const activeMode:SelectionMode=s?.phase==="return"?"return":"collect";
 const options=s?selectionOptions(s,activeMode):[];
 const completed=completedOption(options,picked);
 const excess=current?excessTokens(current.tokens):0;
 const reset=()=>{setPicked([]);setInspected(null);setError("");};
 const start=()=>{reset();setShowAllPlayers(false);setState(astralEngine.setup(names.slice(0,count).map((name,i)=>({id:String(i),name:name.trim()||"Player "+(i+1)})),Math.random));};
 const dispatch=(a:Action)=>{if(!s)return;try{setState(astralEngine.applyAction(s,s.players[s.turn].id,a,Math.random));reset();}catch{setError("That action is no longer available.");}};
 const confirm=()=>{if(!s||!completed)return;if(completed.action){dispatch(completed.action);return;}
   try{let next=s;const actor=s.players[s.turn].id;for(const color of picked)next=astralEngine.applyAction(next,actor,{kind:"return",color},Math.random);setState(next);reset();}catch{setError("Please select the required number of tokens.");}
 };
 const find=(kind:"build"|"seal",id:string)=>actions.find(a=>a.kind===kind&&a.id===id);
 useEffect(()=>{const d=dialog.current;if(!d)return;if(inspected&&!d.open)d.showModal();else if(!inspected&&d.open)d.close();},[inspected]);
 const jumpTo=(id:string)=>{const section=document.getElementById(id);if(section){section.scrollIntoView({block:"start",behavior:"auto"});section.querySelector<HTMLElement>("h2")?.focus({preventScroll:true});}};
 useEffect(()=>{
  if(!window.matchMedia("(max-width: 760px)").matches)return;
  if(s?.phase==="return")jumpTo("ad-gem-bank");
  else if(s?.phase==="guardian")jumpTo("ad-nobles");
 },[s?.phase,s?.turn]);
 const buildAction=inspected?find("build",inspected.id):undefined;
 const reserveAction=inspected?find("seal",inspected.id):undefined;
 return <main className="ad-shell">
 <header className="ad-header"><div><a href="#/">← Game library</a><h1>Gemstone Dynasty</h1><p>Mine, craft and trade your way to a renowned merchant dynasty.</p></div><button onClick={()=>setShowRules(v=>!v)} aria-expanded={showRules}>How to play</button></header>
 {showRules&&<section className="ad-panel ad-rules"><h2>Rules</h2><ul><li>Collect three different gems (fewer only if the bank has fewer available colors), or two matching gems if at least four of that color are in the bank. Choose individual tokens, then confirm. You can collect even with ten tokens in hand.</li><li>Alternatively buy a development or reserve a public development or the top face-down development from any nonempty tier deck. Reserving earns one Gold token whenever the bank has Gold, even if you already have ten tokens. If it makes your hand exceed ten, return one token of your choice before ending the turn. Gold is a wildcard, never directly collected.</li><li>Developments provide permanent gem discounts; you may reserve at most three. You may temporarily hold more than {LIMIT} tokens after collecting or reserving, but must return any excess, including Gold if desired, before ending the turn. The final hand may never exceed {LIMIT} tokens including Gold. An eligible noble joins automatically; choose one if multiple nobles are eligible.</li><li>Reach {TARGET} VP to trigger the final round. Everyone finishes with equal turns; highest points win, then fewest purchased developments. Remaining ties are shared. If every player is forced to pass consecutively, the match ends with the same ranking rules.</li></ul></section>}
 {!s||!current?<section className="ad-setup ad-panel"><div className="ad-hero"/><h2>Local playtest</h2><p>2–4 merchants share one device.</p><label>Players <select value={count} onChange={e=>setCount(Number(e.target.value))}>{[2,3,4].map(n=><option key={n}>{n}</option>)}</select></label><div className="ad-names">{names.slice(0,count).map((n,i)=><label key={i}>Player {i+1}<input maxLength={24} value={n} onChange={e=>setNames(old=>old.map((x,j)=>i===j?e.target.value:x))}/></label>)}</div><button className="ad-primary" onClick={start}>Start game</button></section>:<>
 <div className="ad-match-nav"><div className="ad-toolbar"><span>Round {s.round}{s.finalRound?" · Final round":""}</span><strong aria-live="polite">{s.phase==="finished"?"Match complete":current.name+"’s turn"}</strong><button onClick={()=>{if(window.confirm("End this local match and return to setup?")){setState(null);reset();}}}>New match</button></div>
 {s.phase!=="finished"&&<nav className="ad-mobile-nav" aria-label="Board shortcuts">{[["ad-market","Market"],["ad-gem-bank",s.phase==="return"?"Return gems":"Gems"],["ad-reserved","Reserved"],["ad-nobles","Nobles"]].map(([id,label])=><button key={id} onClick={()=>jumpTo(id)} className={(s.phase==="return"&&id==="ad-gem-bank"||s.phase==="guardian"&&id==="ad-nobles")?"ad-required-nav":undefined}>{label}</button>)}</nav>}</div>
 <section className={"ad-players"+(showAllPlayers||s.phase==="finished"?" ad-all-players":"")} aria-label="Players">{s.players.map((p,i)=><article key={p.id} className={"ad-panel "+(i===s.turn?"ad-active":"")}><div className="ad-player-top"><h3>{p.name}</h3><strong>{score(p)} / {TARGET} VP</strong></div><div className="ad-player-details"><div className="ad-resources">{ENERGIES.map(c=><div key={c}><Gem color={c} count={p.tokens[c]}/>{c!=="gold"&&<small title="Permanent discount">+{bonuses(p)[c]}</small>}</div>)}</div><small className={"ad-token-count"+(total(p.tokens)>LIMIT?" ad-token-overflow":"")} data-token-count={total(p.tokens)}>{total(p.tokens)} / {LIMIT} tokens (incl. Gold)</small><small>  {p.built.length} purchased · {p.sealed.length} reserved · {p.guardians.length} nobles</small></div></article>)}</section>
 {s.phase!=="finished"&&<button className="ad-player-toggle" aria-expanded={showAllPlayers} onClick={()=>setShowAllPlayers(v=>!v)}>{showAllPlayers?"Hide other player details":"Show all player details"}</button>}
 {s.phase==="finished"?<section className="ad-panel ad-result"><h2>Final results</h2>{s.endReason==="stalemate"&&<p>No player has a legal move. The match ends with the current standings.</p>}{results(s).map(r=><p key={r.playerId}>#{r.rank} {s.players.find(p=>p.id===r.playerId)?.name} — {r.score} VP</p>)}<button className="ad-primary" onClick={start}>Play again</button></section>:<>
 <div className="ad-board"><section className="ad-market" id="ad-market"><div className="ad-market-heading"><h2 tabIndex={-1}>Development market</h2><span className="ad-swipe-hint">Swipe each row ↔</span></div>{[0,1,2].map(t=>{const reserveDeck=actions.find(a=>a.kind==="sealDeck"&&a.tier===t+1);return <section key={t}><div className="ad-tier"><h3>Tier {t+1} · {TIER_NAMES[t]}</h3></div><div className="ad-cards ad-market-cards"><button className={"ad-deck ad-deck-"+(t+1)} disabled={!reserveDeck} onClick={()=>reserveDeck&&dispatch(reserveDeck)} aria-label={"Reserve face-down tier "+(t+1)} title={s.decks[t].length===0?"Deck is empty":current.sealed.length>=3?"Reservation limit reached":"Reserve the top hidden card"}><span className="ad-deck-level">{t+1}</span><small className="ad-deck-info">{s.decks[t].length} in deck</small></button>{s.market[t].map(card=><Card key={card.id} card={card} ready={!!find("build",card.id)} inspect={()=>setInspected(card)}/>)}</div></section>})}</section>
 <aside className="ad-side"><section className="ad-panel ad-bank-panel" id="ad-gem-bank"><h2 tabIndex={-1}>{s.phase==="return"?"Return tokens":"Gem bank"}</h2>
 {activeMode==="return"?<div className="ad-overflow" role="status"><strong>Return {excess} token{excess===1?"":"s"} before ending your turn</strong><p>In hand: {total(current.tokens)} / {LIMIT} (including Gold). Choose any gems or Gold to return. After selection: {total(current.tokens)-picked.length} / {LIMIT}.</p></div>:<p className="ad-hand-limit" role="status">In hand: {total(current.tokens)} / {LIMIT} tokens (including Gold). {s.phase==="action"?"You can collect normally and return any excess before ending your turn.":""}</p>}

 <div className="ad-bank">{ENERGIES.map(c=>{const selected=picked.filter(x=>x===c).length;const stock=activeMode==="collect"?s.bank[c]:current.tokens[c];return <button className={"ad-bank-token ad-"+c+(selected?" ad-selected":"")} key={c} disabled={s.phase==="guardian"||!allowedColors(activeMode).includes(c)||!canPick(options,picked,c)} onClick={()=>setPicked(old=>[...old,c])} aria-label={"Select "+LABEL[c]}><GemArt color={c}/><span>{LABEL[c]}</span><b>{stock-selected}</b>{selected>0&&<small>{activeMode==="return"?"−":"+"}{selected}</small>}</button>;})}</div>
 {s.phase!=="guardian"&&<><h3 className="ad-selection-title">{activeMode==="return"?"Tokens to return":"Selected gemstones"}</h3><div className="ad-picked">{Array.from({length:activeMode==="return"?excess:3},(_,i)=>picked[i]?<button key={i} onClick={()=>setPicked(old=>old.filter((_,j)=>i!==j))} aria-label={"Remove "+LABEL[picked[i]]}><Gem color={picked[i]}/></button>:<span className="ad-empty" key={i}>+</span>)}</div><p aria-live="polite">{completed?activeMode==="return"?"Your hand will contain 10 tokens. Confirm to finish.":total(current.tokens)+picked.length>LIMIT?`Confirm collection, then return ${total(current.tokens)+picked.length-LIMIT} extra token(s).`:"Selection is valid. Confirm to finish.":activeMode==="return"?`Select ${excess} excess token(s) to return.`:"Select individual gemstones from the bank."}</p><div className="ad-actions"><button disabled={!picked.length} onClick={()=>setPicked([])}>Clear</button><button className="ad-primary" onClick={confirm} disabled={!completed}>Confirm {activeMode==="return"?"return":"collection"}</button>{actions.some(a=>a.kind==="pass")&&<button onClick={()=>dispatch({kind:"pass"})}>Pass</button>}</div></>}
 {error&&<p role="alert">{error}</p>}</section>
 <section className="ad-panel ad-nobles-panel" id="ad-nobles"><h2 tabIndex={-1}>Nobles</h2>{s.guardians.map(g=><div className="ad-guardian" key={g.id}><div className="ad-noble-art" aria-hidden="true"><span>{["♛","♜","♝","♞","♚"][Number(g.id.slice(1,2))]}</span></div><div><strong>{g.name} · {g.points} VP</strong><div className="ad-cost">{COLORS.filter(c=>g.cost[c]>0).map(c=><span key={c} className={bonuses(current)[c]>=g.cost[c]?"ad-met":"ad-unmet"}><Gem color={c} count={g.cost[c]}/><small>{Math.min(bonuses(current)[c],g.cost[c])}/{g.cost[c]}</small></span>)}</div>{s.phase==="guardian"&&eligible(s).some(x=>x.id===g.id)&&<button className="ad-primary" onClick={()=>dispatch({kind:"guardian",id:g.id})}>Welcome noble</button>}</div></div>)}</section></aside></div>
 <section className="ad-panel" id="ad-reserved"><h2 tabIndex={-1}>Your reserved developments</h2>{current.sealed.length===0?<p>No reserved developments.</p>:<div className="ad-cards ad-sealed">{current.sealed.map(card=><Card key={card.id} card={card} ready={!!find("build",card.id)} inspect={()=>setInspected(card)}/>)}</div>}</section>
 <section className="ad-panel"><h2>Your purchased developments</h2>{current.built.length?<div className="ad-owned">{current.built.map(c=><span key={c.id} aria-label={c.name}><Gem color={c.bonus}/>{c.points>0&&<strong>{c.points} VP</strong>}</span>)}</div>:<p>No purchased developments.</p>}</section></>}
 <section className="ad-panel"><h2>Recent events</h2><ol className="ad-log">{s.log.slice(0,6).map((l,i)=><li key={i}>{l}</li>)}</ol></section>
 <dialog ref={dialog} className="ad-dialog" onCancel={()=>setInspected(null)} onClose={()=>setInspected(null)} aria-labelledby="ad-detail-title">{inspected&&<><header className="ad-header"><h2 id="ad-detail-title">Tier {inspected.tier} development</h2><button className="ad-dialog-close" aria-label="Close" onClick={()=>setInspected(null)}>×</button></header><PurchaseCost card={inspected} player={current}/><div className="ad-actions"><button className="ad-primary" disabled={!buildAction} onClick={()=>buildAction&&dispatch(buildAction)}>Purchase</button><button disabled={!reserveAction} onClick={()=>reserveAction&&dispatch(reserveAction)}>Reserve</button></div></>}</dialog>
 </>}
 </main>;
}
