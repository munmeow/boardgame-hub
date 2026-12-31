import {MatchInfo,TurnNotice} from "../../ui/MatchExperience";
import {TurnClock} from "../../online/TurnClock";
import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {astralEngine,available,bonuses,COLORS,ENERGIES,eligible,payment,results,score,TARGET,total,LIMIT,excessTokens,type Action,type Energy,type State,type Structure,type Player,type Guardian} from "./engine";
import {allowedColors,canPick,completedOption,selectionOptions,type SelectionMode} from "./selection";
import diamondImage from "./gems/diamond.webp";
import rubyImage from "./gems/ruby.webp";
import sapphireImage from "./gems/sapphire.webp";
import emeraldImage from "./gems/emerald.webp";
import onyxImage from "./gems/onyx.webp";
import goldImage from "./gems/gold.webp";
import {DevelopmentArt,NobleArt} from "./DevelopmentArt";
import "./astral.css";
import {useGemstoneOnline,gemstoneServerUrl} from "./useGemstoneOnline";
import {GemstoneConnectionNotice} from "./GemstoneConnectionNotice";
import {GemstoneLobby} from "./GemstoneLobby";
import {SharedLobby} from "../../components/lobby/SharedLobby";
import {chooseBotAction,difficultyGuide,difficultyGuideVI,type Difficulty} from "./bot";
import {readLocalMatch,writeLocalMatch} from "./localMatch";
import {useGemstoneFeedback} from "./useGemstoneFeedback";
import {useGemstoneActivity,type GemstoneActivity} from "./useGemstoneActivity";
import {dispatchMatchAction} from "../../online/matchController";
import {MatchResults,ResultHeading,Standings,ResultsActions} from "../../ui/MatchResults";
import {labels,GEM_LABELS,LANGUAGE_KEY,loadLanguage,turnLabel,handLabel,returnLabel,countsLabel,deckLabel,hiddenLabel,detailLabel,eventLabel,type Language} from "./i18n";

const GEM_IMAGES:Record<Energy,string>={diamond:diamondImage,ruby:rubyImage,sapphire:sapphireImage,emerald:emeraldImage,onyx:onyxImage,gold:goldImage};
function GemArt({color}:{color:Energy}){return <img className="ad-gem" data-gem={color} src={GEM_IMAGES[color]} alt="" aria-hidden="true" draggable={false}/>;}
function Gem({color,count,lang}:{color:Energy;count?:number;lang:Language}){return <span className={"ad-energy ad-"+color} title={GEM_LABELS[lang][color]}><GemArt color={color}/>{count!==undefined&&<b>{count}</b>}<span className="ad-sr">{GEM_LABELS[lang][color]}</span></span>;}
function DevelopmentFace({card,lang,showCost=true}:{card:Structure;lang:Language;showCost?:boolean}){
 return <>
  <span className="ad-card-top">{card.points>0&&<strong className="ad-vp">{card.points}</strong>}<Gem lang={lang} color={card.bonus}/></span>
  <DevelopmentArt card={card}/>
  {showCost&&<span className="ad-card-footer"><span className="ad-cost">{COLORS.filter(c=>card.cost[c]>0).map(c=><Gem lang={lang} key={c} color={c} count={card.cost[c]}/>)}</span></span>}
 </>;
}
function Card({card,inspect,ready,lang,recent=false}:{card:Structure;inspect:()=>void;ready:boolean;lang:Language;recent?:boolean}){
 const t=labels[lang];
 return <button className={"ad-structure ad-"+card.bonus+(ready?" ad-affordable":"")+(recent?" ad-recent-card":"")} data-card-id={card.id} data-tier={card.tier} onClick={inspect} aria-label={t.inspect+" "+card.name+(ready?" ("+t.affordable+")":"")}>
  <DevelopmentFace card={card} lang={lang}/>
 </button>;
}
function PurchasedDevelopments({cards,lang,recentColor}:{cards:Structure[];lang:Language;recentColor?:Energy}){
 const [selected,setSelected]=useState<typeof COLORS[number]|null>(null);
 const dialog=useRef<HTMLDialogElement>(null);
 const t=labels[lang];
 const selectedCards=selected?cards.filter(card=>card.bonus===selected):[];
 useEffect(()=>{
  const d=dialog.current;
  if(selected&&d&&!d.open)d.showModal();
  else if(!selected&&d?.open)d.close();
 },[selected]);
 return <section className="ad-panel ad-purchased-panel">
  <h2>{t.purchasedTitle}</h2>
  <div className="ad-owned-stacks">
   {COLORS.map(color=>{
    const group=cards.filter(card=>card.bonus===color);
    const description=GEM_LABELS[lang][color]+": "+group.length+" "+(lang==="vi"?"thẻ phát triển":"developments");
    return <button type="button" key={color} className={"ad-owned-stack ad-owned-stack-"+color+(recentColor===color?" ad-recent-stack":"")} disabled={group.length===0}
     aria-label={description} aria-haspopup="dialog" title={description} onClick={()=>setSelected(color)}>
     <span className="ad-owned-count"><GemArt color={color}/><b>{group.length}</b></span>
     <span className="ad-owned-fan" aria-hidden="true">
      {group.length===0?<span className="ad-owned-empty"/>:group.slice(-4).map(card=>
       <span className={"ad-structure ad-"+card.bonus} key={card.id} data-tier={card.tier}>
        <DevelopmentFace card={card} lang={lang} showCost={false}/>
       </span>)}
     </span>
    </button>;
   })}
  </div>
  <dialog ref={dialog} className="ad-dialog ad-owned-dialog" onClose={()=>setSelected(null)} aria-label={t.purchasedTitle}>
   {selected&&<><header className="ad-header">
    <h2><Gem color={selected} lang={lang}/>{GEM_LABELS[lang][selected]} · {selectedCards.length}</h2>
    <button type="button" className="ad-dialog-close" aria-label={t.close} onClick={()=>dialog.current?.close()}>×</button>
   </header>
   <div className="ad-owned-gallery">{selectedCards.map(card=><article className={"ad-structure ad-"+card.bonus} key={card.id} data-tier={card.tier} aria-label={card.name}>
    <DevelopmentFace card={card} lang={lang}/>
   </article>)}</div></>}
  </dialog>
 </section>;
}
function NobleRequirement({color,count,lang}:{color:typeof COLORS[number];count:number;lang:Language}){
 const label=lang==="vi"?count+" thẻ phát triển "+GEM_LABELS[lang][color]:count+" "+GEM_LABELS[lang][color]+" developments";
 return <span className={"ad-noble-requirement ad-noble-"+color} data-empty={count===0?"true":undefined} title={label} aria-label={label}>{count}</span>;
}
function NobleCard({noble,lang,onChoose}:{noble:Guardian;lang:Language;onChoose?:()=>void}){
 const face=<><span className="ad-card-top"><strong className="ad-noble-points">{noble.points}</strong></span><NobleArt id={noble.id}/><span className="ad-card-footer"><span className="ad-cost">{COLORS.filter(c=>noble.cost[c]>0).map(c=><NobleRequirement key={c} lang={lang} color={c} count={noble.cost[c]}/>)}</span></span></>;
 const className="ad-guardian ad-noble-card"+(onChoose?" ad-noble-available":"");
 return onChoose?<button type="button" className={className} data-noble-id={noble.id} aria-label={labels[lang].chooseNoble+": "+noble.name} onClick={onChoose}>{face}</button>:<article className={className} data-noble-id={noble.id}>{face}</article>;
}
function PublicCollection({player,lang}:{player:Player;lang:Language}){
 const t=labels[lang];
 return <div className="ad-public-collection">
  <h3>{lang==="vi"?"Thẻ đã mua":"Purchased developments"} · {player.built.length}</h3>
  {player.built.length===0?<p>{t.emptyPurchased}</p>:COLORS.filter(color=>player.built.some(c=>c.bonus===color)).map(color=><section key={color} className="ad-collection-group">
   <h4><Gem color={color} lang={lang} count={bonuses(player)[color]}/></h4>
   <div className="ad-owned-gallery">{player.built.filter(c=>c.bonus===color).map(card=><article className={"ad-structure ad-"+card.bonus} key={card.id} data-tier={card.tier} aria-label={card.name}><DevelopmentFace card={card} lang={lang}/></article>)}</div>
  </section>)}
  <h3>{t.nobles} · {player.guardians.length}</h3>
  {player.guardians.length?<div className="ad-nobles-panel ad-collection-nobles" data-noble-count={player.guardians.length}>{player.guardians.map(noble=><NobleCard key={noble.id} noble={noble} lang={lang}/>)}</div>:<p>{lang==="vi"?"Chưa có quý tộc.":"No nobles."}</p>}
 </div>;
}
function ResultBreakdown({player,lang,forfeited}:{player?:Player;lang:Language;forfeited:boolean}){
 if(!player)return null;
 const cardPoints=player.built.reduce((sum,card)=>sum+card.points,0);
 const noblePoints=player.guardians.reduce((sum,noble)=>sum+noble.points,0);
 return <div className="ad-result-breakdown">
  <div><span>{lang==="vi"?"Thẻ phát triển":"Developments"} <small>({player.built.length})</small></span><b>{cardPoints}</b></div>
  <div><span>{labels[lang].nobles} <small>({player.guardians.length})</small></span><b>{noblePoints}</b></div>
  {forfeited&&<small className="ad-result-forfeit">{lang==="vi"?"Bỏ cuộc":"Forfeited"}</small>}
 </div>;
}
function ActivityNotice({activity,lang}:{activity:GemstoneActivity;lang:Language}){
 const verbs=lang==="vi"?{purchase:"Mua thẻ",reserve:"Đặt trước",collect:"Lấy đá",return:"Trả đá",noble:"Đón quý tộc",pass:"Bỏ lượt"}:{purchase:"Purchased",reserve:"Reserved",collect:"Collected",return:"Returned",noble:"Welcomed noble",pass:"Passed"};
 return <div className="ad-activity-notice" role="status">
  {activity.card?<span className={"ad-structure ad-"+activity.card.bonus+" ad-activity-card"} data-tier={activity.card.tier} aria-hidden="true"><DevelopmentFace card={activity.card} lang={lang} showCost={false}/></span>:activity.hiddenTier!==undefined?<span className={"ad-activity-deck ad-deck-"+activity.hiddenTier}>{activity.hiddenTier}</span>:null}
  <div className="ad-activity-content">
   <strong>{activity.actorName} · {verbs[activity.kind]}{activity.nobleIds.length&&activity.kind!=="noble"?" · "+(lang==="vi"?"Quý tộc":"Noble"):""}</strong>
   {!!activity.changes.length&&<div className="ad-activity-gems">{activity.changes.map(({color,delta})=><span key={color} className="ad-activity-gem"><GemArt color={color}/><b>{delta>0?"+":"−"}{Math.abs(delta)}</b><span className="ad-sr">{GEM_LABELS[lang][color]}</span></span>)}</div>}
  </div>
 </div>;
}
function applyLocalBot(state:State,action:Action){return astralEngine.applyAction(state,state.players[state.turn].id,action,Math.random);}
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
export default function AstralDominion({online=false}:{online?:boolean}){
 const net=useGemstoneOnline(online);
 const [lang,setLang]=useState<Language>(loadLanguage);
 const t=labels[lang], LABEL=GEM_LABELS[lang];
 useEffect(()=>{try{localStorage.setItem(LANGUAGE_KEY,lang);}catch{}},[lang]);
 const [local,setState]=useState<State|null>(()=>readLocalMatch());
 const [count,setCount]=useState(()=>local?.players.length??2);
 const [names,setNames]=useState(()=>Array.from({length:4},(_,i)=>local?.players[i]?.name??""));
 const [levels,setLevels]=useState<(Difficulty|null)[]>(()=>Array.from({length:4},(_,i)=>local?.players[i]?.botLevel??null));
 const levelLabel=(level:Difficulty)=>lang==="vi"?({easy:"Dễ",normal:"Thường",hard:"Khó",expert:"Chuyên gia"} as const)[level]:level[0].toUpperCase()+level.slice(1);
 useEffect(()=>{if(!online)writeLocalMatch(local);},[online,local]);
 const [localMatch,setLocalMatch]=useState(0);
 const [showResults,setShowResults]=useState(true);
 const s=online?net.room?.game??null:local;
 const [error,setError]=useState("");
 
 const [picked,setPicked]=useState<Energy[]>([]);
 const [inspected,setInspected]=useState<Structure|null>(null);
 const [collectionId,setCollectionId]=useState<string|null>(null);
 const collectionDialog=useRef<HTMLDialogElement>(null);
 const dialog=useRef<HTMLDialogElement>(null);
 const tableRef=useRef<HTMLElement>(null);
 const compactPlaying=!!s&&(s.phase!=="finished"||!showResults);
 useLayoutEffect(()=>{
  const root=tableRef.current;
  if(!root||!compactPlaying)return;
  const board=root.querySelector<HTMLElement>(".ad-board");
  const market=root.querySelector<HTMLElement>(".ad-market");
  if(!board||!market)return;
  const fit=()=>{
   const landscape=window.matchMedia("(orientation: landscape) and (max-height: 600px) and (pointer: coarse)").matches;
   if(window.innerWidth<=760&&!landscape){root.style.removeProperty("--ad-fit-card-h");}
   else{
    const top=board.getBoundingClientRect().top+window.scrollY;
    const viewportHeight=window.visualViewport?.height??window.innerHeight;
    const height=Math.floor((viewportHeight-top-(landscape?20:94))/3);
    root.style.setProperty("--ad-fit-card-h",`${Math.max(landscape?74:100,height)}px`);
   }
   const card=market.querySelector<HTMLElement>(".ad-market-cards .ad-deck");
   const width=Math.floor(card?.getBoundingClientRect().width??0);
   const height=Math.floor(market.getBoundingClientRect().height);
   if(width>0)root.style.setProperty("--ad-market-card-width",`${width}px`);
   if(height>0)root.style.setProperty("--ad-market-height",`${height}px`);
  };
  fit();
  const observer=new ResizeObserver(fit);
  for(const el of root.querySelectorAll(".ad-header,.ad-match-nav,.ad-players,.ad-market"))observer.observe(el);
  const hubHeader=root.parentElement?.querySelector(".bgh-header");if(hubHeader)observer.observe(hubHeader);
  window.addEventListener("resize",fit);
  window.visualViewport?.addEventListener("resize",fit);
  return()=>{
   observer.disconnect();window.removeEventListener("resize",fit);window.visualViewport?.removeEventListener("resize",fit);
   for(const property of ["--ad-fit-card-h","--ad-market-card-width","--ad-market-height"])root.style.removeProperty(property);
  };
 },[compactPlaying,lang]);
 const current=s?.players[s.turn],self=online?s?.players[net.room?.seat??-1]:current;
 const matchKey=online?JSON.stringify([net.room?.code,net.room?.match]):"local:"+localMatch;
 useGemstoneFeedback({game:s,matchKey,online,viewerId:self?.id,connected:!online||net.connected});
 const recent=useGemstoneActivity(s,matchKey,!online||net.connected,online?net.room?.revision:undefined);
 const collectionPlayer=s?.players.find(p=>p.id===collectionId);
 useEffect(()=>{setCollectionId(null);},[matchKey]);
 useEffect(()=>{
  const d=collectionDialog.current;
  if(collectionPlayer&&d&&!d.open)d.showModal();
  else if(!collectionPlayer&&d?.open)d.close();
 },[collectionPlayer]);

 const activeMember=online?net.room?.members[s?.turn??-1]:undefined;
 const botTurn=!!s&&s.phase!=="finished"&&(online?!!(activeMember?.bot||activeMember?.takeover):!!current?.botLevel);
 const canAct=!!s&&s.phase!=="finished"&&!botTurn&&(!online||!!net.connected&&!net.busy&&self?.id===current?.id);
 useEffect(()=>{
  if(online||!local||local.phase==="finished"||!local.players[local.turn].botLevel)return;
  const timer=window.setTimeout(()=>{const move=chooseBotAction(local,local.players[local.turn].botLevel!);
   if(move)setState(old=>old===local?applyLocalBot(local,move):old);
  },650);
  return()=>window.clearTimeout(timer);
 },[online,local]);
 const actions=canAct&&s?(online?net.room?.actions??[]:"decks" in s?available(s):[]):[];
 const deckCounts=s?("decks" in s?s.decks.map(d=>d.length):s.deckCounts):[];
 const hand=self??current;
 const activeMode:SelectionMode=s?.phase==="return"&&canAct?"return":"collect";
 const options=s&&canAct?selectionOptions(s,activeMode,actions):[];
 const completed=completedOption(options,picked);
 const excess=current?excessTokens(current.tokens):0;
 const returnRemaining=Math.max(0,excess-picked.length);
 const reset=()=>{setPicked([]);setInspected(null);setCollectionId(null);setError("");};
 const start=()=>{setShowResults(true);reset();if(online){net.request("rematch");return;}setLocalMatch(n=>n+1);const next=astralEngine.setup(names.slice(0,count).map((name,i)=>({id:String(i),name:name.trim()||(levels[i]?levelLabel(levels[i]!)+" Bot "+(i+1):t.player+" "+(i+1))})),Math.random);next.players.forEach((p,i)=>{if(levels[i])p.botLevel=levels[i]!;});setState(next);};
 const dispatch=(a:Action)=>{if(!s||!canAct)return;try{dispatchMatchAction<Action>(online?{mode:"online",send:net.action}:{mode:"local",apply:action=>{if("decks" in s)setState(astralEngine.applyAction(s,s.players[s.turn].id,action,Math.random));}},a);reset();}catch{setError("action");}};
 const confirm=()=>{if(!s||!completed||!canAct)return;if(completed.action){dispatch(completed.action);return;}
   if(online){net.action({kind:"returnBatch",colors:picked});reset();return;}
   if(!("decks" in s))return;
   try{let next=s;const actor=s.players[s.turn].id;for(const color of picked)next=astralEngine.applyAction(next,actor,{kind:"return",color},Math.random);setState(next);reset();}catch{setError("return");}
 };
 useEffect(()=>{if(online){setPicked([]);setInspected(null);setError("");}},[online,net.room?.revision,net.room?.match]);
 const find=(kind:"build"|"seal",id:string)=>actions.find(a=>a.kind===kind&&a.id===id);
 useEffect(()=>{const d=dialog.current;if(!d)return;if(inspected&&!d.open)d.showModal();else if(!inspected&&d.open)d.close();},[inspected]);
 const jumpTo=(id:string)=>{const section=document.getElementById(id);if(section){section.scrollIntoView({block:"start",behavior:"auto"});section.querySelector<HTMLElement>("h2")?.focus({preventScroll:true});}};
 useEffect(()=>{
  if(!window.matchMedia("(max-width: 760px) and (orientation: portrait)").matches||!canAct)return;
  if(s?.phase==="return")jumpTo("ad-gem-bank");
  else if(s?.phase==="guardian")jumpTo("ad-nobles");
 },[s?.phase,s?.turn,canAct]);
 useEffect(()=>{if(s?.phase!=="finished")setShowResults(true)},[s?.phase,matchKey]);
 const ranked=s?.phase==="finished"?(online?net.room?.results??[]:results(s)):[];
 const forfeited=online?net.room?.forfeited??[]:[];
 const topScore=ranked[0]?.score;
 const topTies=ranked.filter(row=>row.score===topScore);
 const winningRows=ranked.filter(row=>row.rank===1);
 const tieNote=topTies.length>1&&!forfeited.length?(
  winningRows.length>1?
   (lang==="vi"?"Cùng điểm và cùng sở hữu ít thẻ phát triển nhất: đồng chiến thắng.":"Equal score and fewest development cards: shared victory."):
   (lang==="vi"?"Cùng điểm: người sở hữu ít thẻ phát triển hơn thắng.":"Equal score: the player with fewer development cards wins.")
 ):null;

 const buildAction=inspected?find("build",inspected.id):undefined;
 const reserveAction=inspected?find("seal",inspected.id):undefined;
 if(!online&&!s)return <SharedLobby
  theme="gemstone" language={lang} title="Gemstone Dynasty"
  subtitle={lang==="vi"?"Thu thập đá quý, mua thẻ phát triển và đạt 15 VP.":"Collect gems, purchase developments and reach 15 VP."}
  heading={lang==="vi"?"Bàn chơi":"Your Table"} max={4}
  seats={names.slice(0,count).map((name,i)=>({
   name,isBot:!!levels[i],difficulty:levels[i]??"normal",
   placeholder:levels[i]?levelLabel(levels[i]!)+" Bot":t.player+" "+(i+1),
   onName:value=>setNames(old=>old.map((x,j)=>i===j?value:x)),
   onType:i===0?undefined:bot=>setLevels(old=>old.map((x,j)=>i===j?(bot?x??"normal":null):x)),
   onDifficulty:level=>setLevels(old=>old.map((x,j)=>i===j?level:x)),
   onRemove:i===0?undefined:()=>{if(count<=2)return;setNames(old=>[...old.slice(0,i),...old.slice(i+1),""]);setLevels(old=>[...old.slice(0,i),...old.slice(i+1),null]);setCount(n=>Math.max(2,n-1));},
   removeDisabled:count<=2,
  }))}
  descriptions={lang==="vi"?difficultyGuideVI:difficultyGuide}
  addLabel={lang==="vi"?"+ Thêm người chơi":"+ Add Player"}
  onAdd={()=>setCount(n=>Math.min(4,n+1))}
  startLabel={t.start} onStart={start} valid={count>=2&&count<=4}
  headerActions={<div className="sl-language-switch" aria-label={lang==="vi"?"Ngôn ngữ":"Language"}><button type="button" lang="en" aria-label="English" aria-pressed={lang==="en"} onClick={()=>setLang("en")}>EN</button><button type="button" lang="vi" aria-label="Tiếng Việt" aria-pressed={lang==="vi"} onClick={()=>setLang("vi")}>VI</button></div>}
  extras={gemstoneServerUrl?<a className="sl-online-link" href="#/games/gemstone-dynasty/online">{lang==="vi"?"Chơi trực tuyến":"Play online"}</a>:undefined}
 />;
 if(online&&!s)return <GemstoneLobby net={net} lang={lang} onLanguageChange={setLang}/>;
 return <main ref={tableRef} className={"ad-shell"+(online?" ad-online-match":"")+(compactPlaying?" ad-compact-match":"")} lang={lang}>
 <header className="ad-header"><div><a href="#/">← {t.library}</a><h1>Gemstone Dynasty</h1></div><div className="ad-header-actions"><div className="ad-language" aria-label="Language"><button lang="en" aria-label="English" aria-pressed={lang==="en"} onClick={()=>setLang("en")}>EN</button><button lang="vi" aria-label="Tiếng Việt" aria-pressed={lang==="vi"} onClick={()=>setLang("vi")}>VI</button></div></div></header>
 {!s||!current||!hand?null:<>
 <TurnNotice turnKey={s.phase==="finished"?null:matchKey+":"+s.round+":"+s.turn} eligible={!botTurn&&(!online||net.connected&&self?.id===current.id)} name={current.name} online={online} language={lang}/>
 <div className="ad-match-nav"><div className="ad-toolbar"><span>{t.round} {s.round}{s.finalRound?" · "+t.finalRound:""}</span><strong aria-live="polite">{s.phase==="finished"?t.complete:turnLabel(lang,current.name)}{botTurn?" · "+(lang==="vi"?"Bot đang suy nghĩ":"Bot thinking"):""}</strong>{online&&<TurnClock room={net.room} language={lang}/>}<div className="bgh-inline-match-tools"><MatchInfo language={lang} players={s.players.map((p,i)=>({id:p.id,name:p.name,active:s.phase!=="finished"&&i===s.turn,stats:[{label:"VP",value:score(p)},{label:t.gems,value:total(p.tokens)+" / "+LIMIT},{label:lang==="vi"?"Đặt trước":"Reserved",value:"sealedCount" in p?Number(p.sealedCount):p.sealed.length},{label:lang==="vi"?"Quý tộc":"Nobles",value:p.guardians.length},...ENERGIES.map(color=>({label:GEM_LABELS[lang][color],value:<><Gem color={color} count={p.tokens[color]} lang={lang}/>{color!=="gold"&&<NobleRequirement color={color} count={bonuses(p)[color]} lang={lang}/>}</>}))],details:<PublicCollection player={p} lang={lang}/>}))} events={s.log.slice(0,50).map((l,i)=>({id:i,text:eventLabel(lang,l,s.players.map(p=>p.name))}))}/></div>{s.phase==="finished"&&!showResults&&<button onClick={()=>setShowResults(true)}>{t.results}</button>}<button disabled={online&&(!net.connected||net.busy)} onClick={()=>{if(window.confirm(online?(lang==="vi"?"Rời phòng? Bot Thường sẽ tiếp quản ghế.":"Leave room? A Normal Bot will take over your seat."):t.endPrompt)){if(online)net.request("leave");else setState(null);reset();}}}>{online?(lang==="vi"?"Rời phòng":"Leave room"):t.newMatch}</button></div>
 {online&&<GemstoneConnectionNotice net={net} lang={lang} inMatch/>}{online&&s.phase!=="finished"&&activeMember&&!activeMember.connected&&!activeMember.takeover&&<small role="status">{lang==="vi"?"Đang chờ người chơi kết nối lại (60 giây).":"Waiting for player to reconnect (60 seconds)."}</small>}
 </div>
 <section className="ad-players ad-all-players" aria-label={t.players}>{s.players.map((p,i)=><article key={p.id} className={"ad-panel "+(s.phase!=="finished"&&i===s.turn?"ad-active":"")+(online&&p.id===self?.id?" ad-self":"")+(recent?.actorId===p.id?" ad-recent-player":"")}><div className="ad-player-top"><h3>{p.name}{online&&self?.id===p.id?" · "+(lang==="vi"?"Bạn":"You"):""}{(online?net.room?.members[i]?.bot:p.botLevel)?<span> · {levelLabel((online?net.room?.members[i]?.level:p.botLevel)??"normal")} Bot</span>:online&&net.room?.members[i]?.takeover?<span className="ad-player-offline"> · {lang==="vi"?"Bot Thường đang thay":"Normal Bot takeover"}</span>:online&&net.room?.members[i]?.connected===false&&<span className="ad-player-offline"> · {lang==="vi"?"Mất mạng":"Offline"}</span>}</h3><strong>{score(p)} / {TARGET} VP</strong></div><div className="ad-player-details"><div className="ad-resources">{ENERGIES.map(c=><div key={c} className={recent?.actorId===p.id&&recent.changes.some(x=>x.color===c)?" ad-recent-gem":undefined}><Gem lang={lang} color={c} count={p.tokens[c]}/>{c!=="gold"&&<NobleRequirement color={c} count={bonuses(p)[c]} lang={lang}/>}</div>)}</div><div className="ad-player-summary"><small className={"ad-token-count"+(total(p.tokens)>LIMIT?" ad-token-overflow":"")} data-token-count={total(p.tokens)}>{handLabel(lang,total(p.tokens),LIMIT)}</small><div className="ad-player-stats" role="group" aria-label={countsLabel(lang,p.built.length,("sealedCount" in p?Number(p.sealedCount):p.sealed.length),p.guardians.length)}><span className="ad-player-stat" data-stat="purchased"><b>{p.built.length}</b> <span>{lang==="vi"?"Đã mua":"purchased"}</span></span><span className="ad-player-stat" data-stat="reserved"><b>{"sealedCount" in p?Number(p.sealedCount):p.sealed.length}</b> <span>{lang==="vi"?"Đặt trước":"reserved"}</span></span><span className="ad-player-stat" data-stat="nobles"><b>{p.guardians.length}</b> <span>{lang==="vi"?"Quý tộc":"nobles"}</span></span></div></div></div><button type="button" className="ad-player-open" aria-haspopup="dialog" aria-label={(lang==="vi"?"Xem bộ sưu tập của ":"View collection of ")+p.name} title={lang==="vi"?"Xem bộ sưu tập":"View collection"} onClick={()=>setCollectionId(p.id)}/></article>)}</section>

 {s.phase==="finished"&&showResults?<MatchResults className="ad-panel ad-result"><ResultHeading language={lang} winners={ranked.filter(r=>r.rank===1).map(r=>s.players.find(p=>p.id===r.playerId)?.name??r.playerId)}/>{s.endReason==="stalemate"&&<p>{t.stalemate}</p>}{online&&!!net.room?.forfeited.length&&<p>{lang==="vi"?"Có người bỏ cuộc hoặc mất kết nối quá hạn.":"A player forfeited or timed out."}</p>}<Standings language={lang} rows={ranked.map(r=>({id:r.playerId,rank:r.rank,name:s.players.find(p=>p.id===r.playerId)?.name??r.playerId,score:r.score+" VP",detail:<ResultBreakdown player={s.players.find(p=>p.id===r.playerId)} lang={lang} forfeited={forfeited.includes(r.playerId)}/>}))}/>{tieNote&&<p className="ad-result-tie">{tieNote}</p>}<ResultsActions className="ad-actions" language={lang} onViewBoard={()=>setShowResults(false)} onPlayAgain={start} replayClass="ad-primary" replayDisabled={online&&(!net.connected||net.busy||net.room?.host!==self?.id)}/></MatchResults>:<>
 <div className="ad-board"><section className="ad-market" id="ad-market"><div className="ad-market-heading"><h2 tabIndex={-1}>{t.marketTitle}</h2></div>{[0,1,2].map(i=>{const reserveDeck=actions.find(a=>a.kind==="sealDeck"&&a.tier===i+1);return <section key={i} aria-label={t.tier+" "+(i+1)+" · "+t.tiers[i]}><div className="ad-cards ad-market-cards"><button className={"ad-deck ad-deck-"+(i+1)+(recent?.decreasedDecks.includes(i+1)?" ad-recent-deck":"")} disabled={!reserveDeck} onClick={()=>reserveDeck&&dispatch(reserveDeck)} aria-label={hiddenLabel(lang,i+1)} title={deckCounts[i]===0?t.emptyDeck:hand.sealed.length>=3?t.reservationLimit:t.reserveHidden}><span className="ad-deck-level">{i+1}</span><small className="ad-deck-info">{deckLabel(lang,deckCounts[i])}</small></button>{s.market[i].map(card=><Card lang={lang} key={card.id} card={card} ready={s.phase!=="finished"&&payment(hand,card).affordable} recent={recent?.newMarketIds.includes(card.id)} inspect={()=>setInspected(card)}/>)}</div></section>})}</section>
 <aside className="ad-side"><section className="ad-panel ad-bank-panel" id="ad-gem-bank"><h2 tabIndex={-1}>{activeMode==="return"?t.returnTokens:t.bank}</h2>
 {activeMode==="return"?<div className={"ad-overflow ad-return-progress"+(returnRemaining===0?" ad-return-ready":"")} role="status" aria-live="polite">
  <div className="ad-return-head"><strong>{returnRemaining>0?(lang==="vi"?"Còn phải trả ":"Still to return: ")+returnRemaining:(lang==="vi"?"Đã chọn đủ":"Ready to return")}</strong><b>{picked.length} / {excess}</b></div>
  <progress max={Math.max(1,excess)} value={Math.min(excess,picked.length)} aria-label={lang==="vi"?"Tiến độ trả đá":"Gem return progress"}/>
  <div className="ad-return-counts"><span>{t.inHand}: {total(hand.tokens)} / {LIMIT}</span><span>{t.after}: <b data-valid={total(hand.tokens)-picked.length<=LIMIT}>{total(hand.tokens)-picked.length} / {LIMIT}</b></span></div>
 </div>:<p className="ad-hand-limit" role="status">{t.inHand}: {total(hand.tokens)} / {LIMIT}</p>}

 <div className="ad-bank">{ENERGIES.map(c=>{
  const selected=picked.filter(x=>x===c).length;
  const stock=activeMode==="collect"?s.bank[c]:hand.tokens[c];
  const enabled=canAct&&s.phase!=="guardian"&&allowedColors(activeMode).includes(c);
  const add=enabled&&canPick(options,picked,c);
  const undo=()=>setPicked(old=>{const index=old.lastIndexOf(c);return index<0?old:old.filter((_,i)=>i!==index);});
  return <div className={"ad-bank-slot"+(recent?.changes.some(change=>change.color===c)?" ad-recent-gem":"")} key={c}>
   <button type="button" className={"ad-bank-token ad-"+c+(selected?" ad-selected":"")} disabled={!enabled||(!add&&!selected)}
    onClick={()=>add?setPicked(old=>canPick(options,old,c)?[...old,c]:old):undo()}
    aria-pressed={selected>0} aria-label={(add?t.select:t.remove)+" "+LABEL[c]+(selected?" · "+selected:"")}>
    <GemArt color={c}/><span>{LABEL[c]}</span><b>{stock-selected}</b>
   </button>
   {selected>0&&<button type="button" className="ad-bank-undo" disabled={!enabled} onClick={undo} title={t.remove+" "+LABEL[c]} aria-label={t.remove+" "+LABEL[c]}>
    {activeMode==="return"?"−":"+"}{selected}<span aria-hidden="true">×</span>
   </button>}
  </div>;
 })}</div>
 {s.phase!=="guardian"&&canAct&&<>{activeMode==="collect"&&total(hand.tokens)+picked.length>LIMIT&&<p className="ad-selection-warning" aria-live="polite">{returnLabel(lang,total(hand.tokens)+picked.length-LIMIT)} {lang==="vi"?"sau khi lấy":"after collection"}</p>}<div className="ad-actions"><button disabled={!picked.length} onClick={()=>setPicked([])}>{t.clear}</button><button className="ad-primary" onClick={confirm} disabled={!completed}>{activeMode==="return"?t.confirmReturn:t.confirmCollect}</button>{actions.some(a=>a.kind==="pass")&&<button onClick={()=>dispatch({kind:"pass"})}>{t.pass}</button>}</div></>}
 {error&&<p role="alert">{error==="return"?t.returnError:t.actionError}</p>}</section>
 <div className="ad-inventory"><section className="ad-panel" id="ad-reserved"><h2 tabIndex={-1}>{t.reservedTitle}</h2>{hand.sealed.length===0?<p>{t.emptyReserved}</p>:<div className="ad-cards ad-sealed">{hand.sealed.map(card=><Card lang={lang} key={card.id} card={card} ready={s.phase!=="finished"&&payment(hand,card).affordable} recent={recent?.kind==="reserve"&&recent.actorId===hand.id&&(recent.card?.id===card.id||(!recent.card&&hand.sealed[hand.sealed.length-1]?.id===card.id))} inspect={()=>setInspected(card)}/>)}</div>}</section>
 <PurchasedDevelopments key={matchKey+":"+hand.id} cards={hand.built} lang={lang} recentColor={recent?.kind==="purchase"&&recent.actorId===hand.id?recent.card?.bonus:undefined}/>
 <section className="ad-panel ad-nobles-panel" id="ad-nobles" data-noble-count={s.guardians.length}><h2 tabIndex={-1}>{canAct&&s.phase==="guardian"?t.chooseNoble:t.nobles}</h2>{s.guardians.map(g=><NobleCard key={g.id} noble={g} lang={lang} onChoose={canAct&&s.phase==="guardian"&&eligible(s).some(x=>x.id===g.id)?()=>dispatch({kind:"guardian",id:g.id}):undefined}/>)}</section></div></aside></div></>}

 {recent&&<ActivityNotice key={recent.sequence} activity={recent} lang={lang}/>}
 <dialog ref={collectionDialog} className="ad-dialog ad-owned-dialog ad-collection-dialog" aria-label={collectionPlayer?.name??t.players} onClose={()=>setCollectionId(null)}>
  {collectionPlayer&&<><header className="ad-header"><h2>{collectionPlayer.name} · {score(collectionPlayer)} VP</h2><button type="button" className="ad-dialog-close" aria-label={t.close} onClick={()=>collectionDialog.current?.close()}>×</button></header>
   <PublicCollection player={collectionPlayer} lang={lang}/></>}
 </dialog>
 <dialog ref={dialog} className="ad-dialog" onCancel={()=>setInspected(null)} onClose={()=>setInspected(null)} aria-labelledby="ad-detail-title">{inspected&&<><header className="ad-header"><h2 id="ad-detail-title">{detailLabel(lang,inspected.tier)}</h2><button className="ad-dialog-close" aria-label={t.close} onClick={()=>setInspected(null)}>×</button></header><PurchaseCost lang={lang} card={inspected} player={hand}/><div className="ad-actions"><button className="ad-primary" disabled={!buildAction} onClick={()=>buildAction&&dispatch(buildAction)}>{t.purchase}</button><button disabled={!reserveAction} onClick={()=>reserveAction&&dispatch(reserveAction)}>{t.reserve}</button></div></>}</dialog>
 </>}
 </main>;
}

