import {useEffect,useRef,useState} from "react";
import {astralEngine,available,bonuses,COLORS,ENERGIES,eligible,payment,results,score,TARGET,total,LIMIT,excessTokens,type Action,type Energy,type State,type Structure,type Player} from "./engine";
import {allowedColors,canPick,completedOption,selectionOptions,type SelectionMode} from "./selection";
import diamondImage from "./gems/diamond.webp";
import rubyImage from "./gems/ruby.webp";
import sapphireImage from "./gems/sapphire.webp";
import emeraldImage from "./gems/emerald.webp";
import onyxImage from "./gems/onyx.webp";
import goldImage from "./gems/gold.webp";
import {DevelopmentArt} from "./DevelopmentArt";
import "./astral.css";
import {labels,GEM_LABELS,LANGUAGE_KEY,loadLanguage,turnLabel,handLabel,returnLabel,countsLabel,deckLabel,hiddenLabel,detailLabel,eventLabel,type Language} from "./i18n";

const GEM_IMAGES:Record<Energy,string>={diamond:diamondImage,ruby:rubyImage,sapphire:sapphireImage,emerald:emeraldImage,onyx:onyxImage,gold:goldImage};
function GemArt({color}:{color:Energy}){return <img className="ad-gem" data-gem={color} src={GEM_IMAGES[color]} alt="" aria-hidden="true" draggable={false}/>;}
function Gem({color,count,lang}:{color:Energy;count?:number;lang:Language}){return <span className={"ad-energy ad-"+color} title={GEM_LABELS[lang][color]}><GemArt color={color}/>{count!==undefined&&<b>{count}</b>}<span className="ad-sr">{GEM_LABELS[lang][color]}</span></span>;}
function Card({card,inspect,ready,lang}:{card:Structure;inspect:()=>void;ready:boolean;lang:Language}){
 const t=labels[lang];
 return <button className={"ad-structure ad-"+card.bonus+(ready?" ad-affordable":"")} data-card-id={card.id} data-tier={card.tier} onClick={inspect} aria-label={t.inspect+" "+card.name+(ready?" ("+t.affordable+")":"")}>
 <span className="ad-card-top">{card.points>0&&<strong className="ad-vp">{card.points} VP</strong>}<Gem lang={lang} color={card.bonus}/></span>
 <DevelopmentArt card={card}/>
 <span className="ad-card-footer"><span className="ad-cost">{COLORS.filter(c=>card.cost[c]>0).map(c=><Gem lang={lang} key={c} color={c} count={card.cost[c]}/>)}</span></span>
 </button>;
}
function PurchaseCost({card,player,lang}:{card:Structure;player:Player;lang:Language}){
 const t=labels[lang];
 const {pay,affordable}=payment(player,card);
 const discount=bonuses(player);
 // If purchase is impossible, show the remaining coloured requirements instead of implying that nonexistent Gold can be spent.
 const required=(color:Energy)=>affordable?pay[color]:color==="gold"?0:Math.max(0,card.cost[color]-discount[color]);
 const colors=ENERGIES.filter(color=>required(color)>0);
 return <div className="ad-purchase-cost" aria-label={affordable?t.pay:t.required}>
  <span>{affordable?t.pay:t.required}</span>
  <div className="ad-purchase-gems">{colors.map(color=><Gem lang={lang} key={color} color={color} count={required(color)}/>)}{colors.length===0&&<strong>{t.free}</strong>}</div>
 </div>;
}
export default function AstralDominion(){
 const [lang,setLang]=useState<Language>(loadLanguage);
 const t=labels[lang], LABEL=GEM_LABELS[lang];
 useEffect(()=>{try{localStorage.setItem(LANGUAGE_KEY,lang);}catch{}},[lang]);
 const [count,setCount]=useState(2);
 const [names,setNames]=useState(["","","",""]);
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
 const start=()=>{reset();setShowAllPlayers(false);setState(astralEngine.setup(names.slice(0,count).map((name,i)=>({id:String(i),name:name.trim()||t.player+" "+(i+1)})),Math.random));};
 const dispatch=(a:Action)=>{if(!s)return;try{setState(astralEngine.applyAction(s,s.players[s.turn].id,a,Math.random));reset();}catch{setError("action");}};
 const confirm=()=>{if(!s||!completed)return;if(completed.action){dispatch(completed.action);return;}
   try{let next=s;const actor=s.players[s.turn].id;for(const color of picked)next=astralEngine.applyAction(next,actor,{kind:"return",color},Math.random);setState(next);reset();}catch{setError("return");}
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
 return <main className="ad-shell" lang={lang}>
 <header className="ad-header"><div><a href="#/">← {t.library}</a><h1>Gemstone Dynasty</h1></div><div className="ad-header-actions"><div className="ad-language" aria-label="Language"><button lang="en" aria-label="English" aria-pressed={lang==="en"} onClick={()=>setLang("en")}>EN</button><button lang="vi" aria-label="Tiếng Việt" aria-pressed={lang==="vi"} onClick={()=>setLang("vi")}>VI</button></div><button onClick={()=>setShowRules(v=>!v)} aria-expanded={showRules}>{t.rules}</button></div></header>
 {showRules&&<section className="ad-panel ad-rules"><h2>{t.rulesTitle}</h2><ul>{t.rulesText.map(rule=><li key={rule}>{rule}</li>)}</ul></section>}
 {!s||!current?<section className="ad-setup ad-panel"><div className="ad-hero"/><h2>{t.local}</h2><label>{t.players} <select value={count} onChange={e=>setCount(Number(e.target.value))}>{[2,3,4].map(n=><option key={n}>{n}</option>)}</select></label><div className="ad-names">{names.slice(0,count).map((n,i)=><label key={i}>{t.player} {i+1}<input maxLength={24} placeholder={t.player+" "+(i+1)} value={n} onChange={e=>setNames(old=>old.map((x,j)=>i===j?e.target.value:x))}/></label>)}</div><button className="ad-primary" onClick={start}>{t.start}</button></section>:<>
 <div className="ad-match-nav"><div className="ad-toolbar"><span>{t.round} {s.round}{s.finalRound?" · "+t.finalRound:""}</span><strong aria-live="polite">{s.phase==="finished"?t.complete:turnLabel(lang,current.name)}</strong><button onClick={()=>{if(window.confirm(t.endPrompt)){setState(null);reset();}}}>{t.newMatch}</button></div>
 {s.phase!=="finished"&&<nav className="ad-mobile-nav" aria-label={t.shortcuts}>{[["ad-market",t.market],["ad-gem-bank",s.phase==="return"?t.returnGems:t.gems],["ad-reserved",t.reserved],["ad-nobles",t.nobles]].map(([id,label])=><button key={id} onClick={()=>jumpTo(id)} className={(s.phase==="return"&&id==="ad-gem-bank"||s.phase==="guardian"&&id==="ad-nobles")?"ad-required-nav":undefined}>{label}</button>)}</nav>}</div>
 <section className={"ad-players"+(showAllPlayers||s.phase==="finished"?" ad-all-players":"")} aria-label={t.players}>{s.players.map((p,i)=><article key={p.id} className={"ad-panel "+(i===s.turn?"ad-active":"")}><div className="ad-player-top"><h3>{p.name}</h3><strong>{score(p)} / {TARGET} VP</strong></div><div className="ad-player-details"><div className="ad-resources">{ENERGIES.map(c=><div key={c}><Gem lang={lang} color={c} count={p.tokens[c]}/>{c!=="gold"&&<small title={t.discount}>+{bonuses(p)[c]}</small>}</div>)}</div><small className={"ad-token-count"+(total(p.tokens)>LIMIT?" ad-token-overflow":"")} data-token-count={total(p.tokens)}>{handLabel(lang,total(p.tokens),LIMIT)}</small><small>{countsLabel(lang,p.built.length,p.sealed.length,p.guardians.length)}</small></div></article>)}</section>
 {s.phase!=="finished"&&<button className="ad-player-toggle" aria-expanded={showAllPlayers} onClick={()=>setShowAllPlayers(v=>!v)}>{showAllPlayers?t.hidePlayers:t.showPlayers}</button>}
 {s.phase==="finished"?<section className="ad-panel ad-result"><h2>{t.results}</h2>{s.endReason==="stalemate"&&<p>{t.stalemate}</p>}{results(s).map(r=><p key={r.playerId}>#{r.rank} {s.players.find(p=>p.id===r.playerId)?.name} — {r.score} VP</p>)}<button className="ad-primary" onClick={start}>{t.again}</button></section>:<>
 <div className="ad-board"><section className="ad-market" id="ad-market"><div className="ad-market-heading"><h2 tabIndex={-1}>{t.marketTitle}</h2></div>{[0,1,2].map(i=>{const reserveDeck=actions.find(a=>a.kind==="sealDeck"&&a.tier===i+1);return <section key={i}><div className="ad-tier"><h3>{t.tier} {i+1} · {t.tiers[i]}</h3></div><div className="ad-cards ad-market-cards"><button className={"ad-deck ad-deck-"+(i+1)} disabled={!reserveDeck} onClick={()=>reserveDeck&&dispatch(reserveDeck)} aria-label={hiddenLabel(lang,i+1)} title={s.decks[i].length===0?t.emptyDeck:current.sealed.length>=3?t.reservationLimit:t.reserveHidden}><span className="ad-deck-level">{i+1}</span><small className="ad-deck-info">{deckLabel(lang,s.decks[i].length)}</small></button>{s.market[i].map(card=><Card lang={lang} key={card.id} card={card} ready={!!find("build",card.id)} inspect={()=>setInspected(card)}/>)}</div></section>})}</section>
 <aside className="ad-side"><section className="ad-panel ad-bank-panel" id="ad-gem-bank"><h2 tabIndex={-1}>{s.phase==="return"?t.returnTokens:t.bank}</h2>
 {activeMode==="return"?<div className="ad-overflow" role="status"><strong>{returnLabel(lang,excess)}</strong><p>{t.after}: {total(current.tokens)-picked.length} / {LIMIT}</p></div>:<p className="ad-hand-limit" role="status">{t.inHand}: {total(current.tokens)} / {LIMIT}</p>}

 <div className="ad-bank">{ENERGIES.map(c=>{const selected=picked.filter(x=>x===c).length;const stock=activeMode==="collect"?s.bank[c]:current.tokens[c];return <button className={"ad-bank-token ad-"+c+(selected?" ad-selected":"")} key={c} disabled={s.phase==="guardian"||!allowedColors(activeMode).includes(c)||!canPick(options,picked,c)} onClick={()=>setPicked(old=>[...old,c])} aria-label={t.select+" "+LABEL[c]}><GemArt color={c}/><span>{LABEL[c]}</span><b>{stock-selected}</b>{selected>0&&<small>{activeMode==="return"?"−":"+"}{selected}</small>}</button>;})}</div>
 {s.phase!=="guardian"&&<><h3 className="ad-selection-title">{activeMode==="return"?t.returnTokens:t.selected}</h3><div className="ad-picked">{Array.from({length:activeMode==="return"?excess:3},(_,i)=>picked[i]?<button key={i} onClick={()=>setPicked(old=>old.filter((_,j)=>i!==j))} aria-label={t.remove+" "+LABEL[picked[i]]}><Gem lang={lang} color={picked[i]}/></button>:<span className="ad-empty" key={i}>+</span>)}</div>{activeMode==="collect"&&completed&&total(current.tokens)+picked.length>LIMIT&&<p className="ad-selection-warning" aria-live="polite">{returnLabel(lang,total(current.tokens)+picked.length-LIMIT)} {lang==="vi"?"sau khi lấy":"after collection"}</p>}<div className="ad-actions"><button disabled={!picked.length} onClick={()=>setPicked([])}>{t.clear}</button><button className="ad-primary" onClick={confirm} disabled={!completed}>{activeMode==="return"?t.confirmReturn:t.confirmCollect}</button>{actions.some(a=>a.kind==="pass")&&<button onClick={()=>dispatch({kind:"pass"})}>{t.pass}</button>}</div></>}
 {error&&<p role="alert">{error==="return"?t.returnError:t.actionError}</p>}</section>
 <section className="ad-panel ad-nobles-panel" id="ad-nobles"><h2 tabIndex={-1}>{t.nobles}</h2>{s.guardians.map(g=><div className="ad-guardian" key={g.id}><div className="ad-noble-art" aria-hidden="true"><span>{["♛","♜","♝","♞","♚"][Number(g.id.slice(1,2))]}</span></div><div><strong>{g.name} · {g.points} VP</strong><div className="ad-cost">{COLORS.filter(c=>g.cost[c]>0).map(c=><span key={c} className={bonuses(current)[c]>=g.cost[c]?"ad-met":"ad-unmet"}><Gem lang={lang} color={c} count={g.cost[c]}/><small>{Math.min(bonuses(current)[c],g.cost[c])}/{g.cost[c]}</small></span>)}</div>{s.phase==="guardian"&&eligible(s).some(x=>x.id===g.id)&&<button className="ad-primary" onClick={()=>dispatch({kind:"guardian",id:g.id})}>{t.chooseNoble}</button>}</div></div>)}</section></aside></div>
 <section className="ad-panel" id="ad-reserved"><h2 tabIndex={-1}>{t.reservedTitle}</h2>{current.sealed.length===0?<p>{t.emptyReserved}</p>:<div className="ad-cards ad-sealed">{current.sealed.map(card=><Card lang={lang} key={card.id} card={card} ready={!!find("build",card.id)} inspect={()=>setInspected(card)}/>)}</div>}</section>
 <section className="ad-panel"><h2>{t.purchasedTitle}</h2>{current.built.length?<div className="ad-owned">{current.built.map(c=><span key={c.id} aria-label={c.name}><Gem lang={lang} color={c.bonus}/>{c.points>0&&<strong>{c.points} VP</strong>}</span>)}</div>:<p>{t.emptyPurchased}</p>}</section></>}
 <details className="ad-panel ad-event-log"><summary>{t.events}</summary><ol className="ad-log">{s.log.slice(0,6).map((l,i)=><li key={i}>{eventLabel(lang,l,s.players.map(p=>p.name))}</li>)}</ol></details>
 <dialog ref={dialog} className="ad-dialog" onCancel={()=>setInspected(null)} onClose={()=>setInspected(null)} aria-labelledby="ad-detail-title">{inspected&&<><header className="ad-header"><h2 id="ad-detail-title">{detailLabel(lang,inspected.tier)}</h2><button className="ad-dialog-close" aria-label={t.close} onClick={()=>setInspected(null)}>×</button></header><PurchaseCost lang={lang} card={inspected} player={current}/><div className="ad-actions"><button className="ad-primary" disabled={!buildAction} onClick={()=>buildAction&&dispatch(buildAction)}>{t.purchase}</button><button disabled={!reserveAction} onClick={()=>reserveAction&&dispatch(reserveAction)}>{t.reserve}</button></div></>}</dialog>
 </>}
 </main>;
}
