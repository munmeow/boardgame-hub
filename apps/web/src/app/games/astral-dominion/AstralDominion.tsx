import {canUseHostMatchAction} from "../../ui/matchActionPolicy";
import {ConfirmButton} from '../../ui/CommonDialogs';
import {MatchInfo,MATCH_EVENT_LIMIT,TurnNotice} from "../../ui/MatchExperience";
import {gemstonePublicPlayers} from "./gemstoneMatchInfo";
import {TurnClock} from "../../online/TurnClock";
import {memo,useEffect,useMemo,useRef,useState,type CSSProperties} from "react";
import {presentationDuration,useMatchPreference} from "../../experience/preferences";
import {prefersReducedMotion} from "../../experience/timeline";
import {MatchPanelTrigger,MatchInspectorDialog,MatchActionNotice,ResourceReturnProgress,MatchValueDelta} from "../../ui/MatchPresentation";
import {useCompactBoardFit} from "../../ui/useCompactBoardFit";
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
import {inspectLocalMatch,writeLocalMatch} from "./localMatch";
import {useLocalRecovery} from "../../experience/useLocalRecovery";
import {LocalRecoveryNotice} from "../../ui/LocalRecoveryNotice";
import {useGemstoneFeedback} from "./useGemstoneFeedback";
import {useGemstoneActivity,useGemstoneFinalRound,type GemstoneActivity} from "./useGemstoneActivity";
import {useBoardMotion,BoardMotionLayer,type BoardMotionSpec} from "../../experience/BoardMotion";
import {dispatchMatchAction} from "../../online/matchController";
import {MatchResults,ResultHeading,Standings,ResultsActions,ScoreBreakdown,ScoreComposition} from "../../ui/MatchResults";
import {labels,GEM_LABELS,LANGUAGE_KEY,loadLanguage,turnLabel,handLabel,returnLabel,countsLabel,deckLabel,hiddenLabel,detailLabel,developmentLabel,nobleLabel,eventLabel,type Language} from "./i18n";

const BOARD_FIT={boardSelector:".ad-board",primarySelector:".ad-market",sampleSelector:".ad-market-cards .ad-deck",observeSelector:".ad-header,.ad-match-nav,.ad-players,.ad-market",rows:3};
const GEM_IMAGES:Record<Energy,string>={diamond:diamondImage,ruby:rubyImage,sapphire:sapphireImage,emerald:emeraldImage,onyx:onyxImage,gold:goldImage};
const GemArt=memo(function GemArt({color}:{color:Energy}){return <img className="ad-gem" data-gem={color} src={GEM_IMAGES[color]} alt="" width={18} height={18} aria-hidden="true" draggable={false} decoding="async"/>;});
function Gem({color,count,lang}:{color:Energy;count?:number;lang:Language}){return <span className={"ad-energy ad-"+color} title={GEM_LABELS[lang][color]}><GemArt color={color}/>{count!==undefined&&<b>{count}</b>}<span className="ad-sr">{GEM_LABELS[lang][color]}</span></span>;}
const DevelopmentFace=memo(function DevelopmentFace({card,lang,showCost=true}:{card:Structure;lang:Language;showCost?:boolean}){
 return <>
  <span className="ad-card-top">{card.points>0&&<strong className="ad-vp">{card.points}</strong>}<Gem lang={lang} color={card.bonus}/></span>
  <DevelopmentArt card={card}/>
  {showCost&&<span className="ad-card-footer"><span className="ad-cost">{COLORS.filter(c=>card.cost[c]>0).map(c=><Gem lang={lang} key={c} color={c} count={card.cost[c]}/>)}</span></span>}
 </>;
});
function Card({card,inspect,ready,lang,recent=false}:{card:Structure;inspect:()=>void;ready:boolean;lang:Language;recent?:boolean}){
 const t=labels[lang];
 return <button className={"ad-structure ad-"+card.bonus+(ready?" ad-affordable":"")+(recent?" ad-recent-card":"")} data-card-id={card.id} data-bgh-motion={"card:"+card.id} data-tier={card.tier} onClick={inspect} aria-label={t.inspect+" "+developmentLabel(lang,card)+(ready?" ("+t.affordable+")":"")}>
  <DevelopmentFace card={card} lang={lang}/>
 </button>;
}
function PurchasedDevelopments({cards,lang,recentColor}:{cards:Structure[];lang:Language;recentColor?:Energy}){
 const [selected,setSelected]=useState<typeof COLORS[number]|null>(null);
 const t=labels[lang];
 const selectedCards=selected?cards.filter(card=>card.bonus===selected):[];
 return <section className="ad-panel ad-purchased-panel">
  <h2><span className="ad-inventory-full">{t.purchasedTitle}</span><span className="ad-inventory-short">{lang==="vi"?"Đã mua":"Purchased"}</span></h2>
  <div className="ad-owned-stacks">
   {COLORS.map(color=>{
    const group=cards.filter(card=>card.bonus===color);
    const description=GEM_LABELS[lang][color]+": "+group.length+" "+(lang==="vi"?"thẻ phát triển":"developments");
    return <button type="button" key={color} className={"ad-owned-stack ad-owned-stack-"+color+(recentColor===color?" ad-recent-stack":"")} disabled={group.length===0}
     aria-label={description} aria-haspopup="dialog" title={description} onClick={()=>setSelected(color)}>
     <span className="ad-owned-count" data-bgh-motion={"owned:"+color}><GemArt color={color}/><b>{group.length}</b></span>
     <span className="ad-owned-fan" aria-hidden="true">
      {group.length===0?<span className="ad-owned-empty"/>:group.map(card=>
       <span className="ad-owned-layer" key={card.id}>
        <span className={"ad-structure ad-"+card.bonus} data-tier={card.tier}>
         <DevelopmentFace card={card} lang={lang} showCost={false}/>
        </span>
       </span>)}
     </span>
    </button>;
   })}
  </div>
  <MatchInspectorDialog open={!!selected} dismissOnBackdrop label={t.purchasedTitle} title={selected?<><Gem color={selected} lang={lang}/>{GEM_LABELS[lang][selected]} · {selectedCards.length}</>:t.purchasedTitle} closeLabel={t.close} onClose={()=>setSelected(null)} className="ad-dialog ad-owned-dialog" headerClassName="ad-header" closeClassName="ad-dialog-close">
   <div className="ad-owned-gallery">{selectedCards.map(card=><article className={"ad-structure ad-"+card.bonus} key={card.id} data-tier={card.tier} aria-label={developmentLabel(lang,card)}><DevelopmentFace card={card} lang={lang}/></article>)}</div>
  </MatchInspectorDialog>
 </section>;
}
function NobleRequirement({color,count,lang}:{color:typeof COLORS[number];count:number;lang:Language}){
 const label=lang==="vi"?count+" thẻ phát triển "+GEM_LABELS[lang][color]:count+" "+GEM_LABELS[lang][color]+" developments";
 return <span className={"ad-noble-requirement ad-noble-"+color} data-empty={count===0?"true":undefined} title={label} aria-label={label}>{count}</span>;
}
function NobleCard({noble,lang,onChoose,motionKey}:{noble:Guardian;lang:Language;onChoose?:()=>void;motionKey?:string}){
 const face=<><span className="ad-card-top"><strong className="ad-noble-points">{noble.points}</strong></span><NobleArt id={noble.id}/><span className="ad-card-footer"><span className="ad-cost">{COLORS.filter(c=>noble.cost[c]>0).map(c=><NobleRequirement key={c} lang={lang} color={c} count={noble.cost[c]}/>)}</span></span></>;
 const className="ad-guardian ad-noble-card"+(onChoose?" ad-noble-available":"");
 return onChoose?<button type="button" className={className} data-noble-id={noble.id} data-bgh-motion={motionKey} aria-label={labels[lang].chooseNoble+": "+nobleLabel(lang,noble)} onClick={onChoose}>{face}</button>:<article className={className} data-noble-id={noble.id} data-bgh-motion={motionKey} aria-label={nobleLabel(lang,noble)}>{face}</article>;
}
function PublicCollection({player,lang}:{player:Player;lang:Language}){
 const t=labels[lang];
 return <div className="ad-public-collection">
  <h3>{lang==="vi"?"Thẻ đã mua":"Purchased developments"} · {player.built.length}</h3>
  {player.built.length===0?<p>{t.emptyPurchased}</p>:COLORS.filter(color=>player.built.some(c=>c.bonus===color)).map(color=><section key={color} className="ad-collection-group">
   <h4><Gem color={color} lang={lang} count={bonuses(player)[color]}/></h4>
   <div className="ad-owned-gallery">{player.built.filter(c=>c.bonus===color).map(card=><article className={"ad-structure ad-"+card.bonus} key={card.id} data-tier={card.tier} aria-label={developmentLabel(lang,card)}><DevelopmentFace card={card} lang={lang}/></article>)}</div>
  </section>)}
  <h3>{t.nobles} · {player.guardians.length}</h3>
  {player.guardians.length?<div className="ad-nobles-panel ad-collection-nobles" data-noble-count={player.guardians.length}>{player.guardians.map(noble=><NobleCard key={noble.id} noble={noble} lang={lang}/>)}</div>:<p>{lang==="vi"?"Chưa có quý tộc.":"No nobles."}</p>}
 </div>;
}
function ResultBreakdown({player,lang,forfeited}:{player?:Player;lang:Language;forfeited:boolean}){
 if(!player)return null;
 const cardPoints=player.built.reduce((sum,card)=>sum+card.points,0);
 const noblePoints=player.guardians.reduce((sum,noble)=>sum+noble.points,0);
 return <div className="ad-result-detail"><ScoreBreakdown className="ad-result-breakdown" items={[
  {id:"developments",label:lang==="vi"?"Thẻ phát triển":"Developments",count:player.built.length,value:cardPoints},
  {id:"nobles",label:labels[lang].nobles,count:player.guardians.length,value:noblePoints}
 ]} note={forfeited?<small className="ad-result-forfeit">{lang==="vi"?"Bỏ cuộc":"Forfeited"}</small>:undefined}/><ScoreComposition label={lang==="vi"?"Nguồn điểm":"Score sources"} segments={[{id:"developments",label:lang==="vi"?"Thẻ phát triển":"Developments",value:cardPoints},{id:"nobles",label:labels[lang].nobles,value:noblePoints}]}/></div>;
}
function ActivityNotice({activity,lang}:{activity:GemstoneActivity;lang:Language}){
 const verbs=lang==="vi"?{purchase:"Mua thẻ",reserve:"Đặt trước",collect:"Lấy đá",return:"Trả đá",noble:"Đón quý tộc",pass:"Bỏ lượt"}:{purchase:"Purchased",reserve:"Reserved",collect:"Collected",return:"Returned",noble:"Welcomed noble",pass:"Passed"};
 return <MatchActionNotice className="ad-activity-notice">
  {activity.card?<span className={"ad-structure ad-"+activity.card.bonus+" ad-activity-card"} data-tier={activity.card.tier} aria-hidden="true"><DevelopmentFace card={activity.card} lang={lang} showCost={false}/></span>:activity.hiddenTier!==undefined?<span className={"ad-activity-deck ad-deck-"+activity.hiddenTier}>{activity.hiddenTier}</span>:activity.nobles.length>0?<span className="ad-activity-noble" aria-hidden="true"><NobleArt id={activity.nobles[0].id}/></span>:null}
  <div className="ad-activity-content">
   <strong>{activity.actorName} · {verbs[activity.kind]}{activity.card?" · "+developmentLabel(lang,activity.card):activity.hiddenTier!==undefined?" · "+(lang==="vi"?"Thẻ úp cấp ":"Face-down tier ")+activity.hiddenTier:""}{activity.nobles.length?(activity.kind==="noble"?" · ":" · "+(lang==="vi"?"Quý tộc":"Noble")+" · ")+"+"+activity.nobles.reduce((sum,n)=>sum+n.points,0)+" VP":""}</strong>
   {!!activity.changes.length&&<div className="ad-activity-gems">{activity.changes.map(({color,delta})=><span key={color} className="ad-activity-gem" data-direction={delta>0?"gain":"loss"}><GemArt color={color}/><b>{delta>0?"+":"−"}{Math.abs(delta)}</b><span className="ad-sr">{GEM_LABELS[lang][color]}</span></span>)}</div>}
  </div>
 </MatchActionNotice>;
}
function MotionDevelopment({card,lang}:{card:Structure;lang:Language}){
 return <span className={"ad-structure ad-motion-card ad-"+card.bonus} data-tier={card.tier}><DevelopmentFace card={card} lang={lang} showCost={false}/></span>;
}
function MotionBack({tier}:{tier:number}){return <span className={"ad-motion-back ad-deck-"+tier}>{tier}</span>;}
/** Public visuals only; opponents' private reservations never enter the layer. */
function gemstoneMotions(recent:GemstoneActivity|null,handId:string|undefined,lang:Language):BoardMotionSpec[]{
 if(!recent)return [];
 const actor=recent.actorId,player=(key:string)=>"player:"+actor+":"+key;
 const own=actor===handId,flights:BoardMotionSpec[]=[];
 for(const {color,delta} of recent.changes){
  const from=delta>0?"bank:"+color:player("gem:"+color),to=delta>0?player("gem:"+color):"bank:"+color;
  flights.push({id:"gem:"+color,from,to,width:29,height:29,durationMs:900,delayMs:Math.min(220,flights.length*50),
   visual:<span className="ad-motion-gem"><GemArt color={color}/>{Math.abs(delta)>1&&<b>{Math.abs(delta)}</b>}</span>});
 }
 if(recent.kind==="purchase"&&recent.card){
  const card=recent.card;
  flights.push({id:"purchase:"+card.id,from:recent.cardFromMarket?"card:"+card.id:["card:"+card.id,player("stat:reserved")],
   to:own?["owned:"+card.bonus,player("stat:purchased")]:player("stat:purchased"),
   width:58,height:81,durationMs:1140,visual:<MotionDevelopment card={card} lang={lang}/>});
 }
 if(recent.kind==="reserve"){
  if(recent.card)flights.push({id:"reserve:"+recent.card.id,from:"card:"+recent.card.id,
   to:own?["reserve:panel",player("stat:reserved")]:player("stat:reserved"),width:58,height:81,durationMs:1050,
   visual:<MotionDevelopment card={recent.card} lang={lang}/>});
  else if(recent.hiddenTier!==undefined)flights.push({id:"reserve:hidden",from:"deck:"+recent.hiddenTier,
   to:own?["reserve:panel",player("stat:reserved")]:player("stat:reserved"),width:55,height:77,durationMs:1050,
   visual:<MotionBack tier={recent.hiddenTier}/>});
 }
 for(const card of recent.newMarketCards)flights.push({id:"refill:"+card.id,from:"deck:"+card.tier,to:"card:"+card.id,width:58,height:81,durationMs:825,delayMs:375,endScale:1,
  visual:<MotionDevelopment card={card} lang={lang}/>});
 for(const noble of recent.nobles)flights.push({id:"noble:"+noble.id,from:"noble:"+noble.id,to:player("stat:nobles"),width:62,height:62,durationMs:1080,delayMs:255,
  visual:<span className="ad-nobles-panel ad-motion-noble" data-noble-count="1"><NobleCard noble={noble} lang={lang}/></span>});
 if(recent.scoreDelta>0)flights.push({id:"score",from:player("score"),to:player("score"),width:52,height:26,risePx:32,endScale:1.1,durationMs:1320,delayMs:330,
  visual:<span className="ad-motion-score">+{recent.scoreDelta}</span>});
 return flights;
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
 const {restored,issue:recoveryIssue,save:saveSnapshot}=useLocalRecovery(inspectLocalMatch,writeLocalMatch,!online);
 const [local,setState]=useState<State|null>(restored);
 const [count,setCount]=useState(()=>local?.players.length??2);
 const [names,setNames]=useState(()=>Array.from({length:4},(_,i)=>local?.players[i]?.name??""));
 const [levels,setLevels]=useState<(Difficulty|null)[]>(()=>Array.from({length:4},(_,i)=>local?.players[i]?.botLevel??null));
 const levelLabel=(level:Difficulty)=>lang==="vi"?({easy:"Dễ",normal:"Thường",hard:"Khó",expert:"Chuyên gia"} as const)[level]:level[0].toUpperCase()+level.slice(1);
 useEffect(()=>{if(!online&&local)saveSnapshot(local);},[online,local,saveSnapshot]);
 const [localMatch,setLocalMatch]=useState(0);
 const [showResults,setShowResults]=useState(true);
 const [resultReadyKey,setResultReadyKey]=useState<string|null>(null);
 const motionSpeed=useMatchPreference("motionSpeed");
 const s=online?net.room?.game??null:local;
 const [error,setError]=useState("");
 
 const [picked,setPicked]=useState<Energy[]>([]);
 const [inspected,setInspected]=useState<Structure|null>(null);
 const [collectionId,setCollectionId]=useState<string|null>(null);
 const tableRef=useRef<HTMLElement>(null);
 const compactPlaying=!!s;
 useCompactBoardFit(tableRef,compactPlaying,lang,BOARD_FIT);
 const current=s?.players[s.turn],self=online?s?.players[net.room?.seat??-1]:current;
 const matchKey=online?JSON.stringify([net.room?.code,net.room?.match]):"local:"+localMatch;
 useGemstoneFeedback({game:s,matchKey,online,viewerId:self?.id,connected:!online||net.connected});
 const recent=useGemstoneActivity(s,matchKey,!online||net.connected,online?net.room?.revision:undefined);
 const finalRoundNotice=useGemstoneFinalRound(s,matchKey,!online||net.connected,online?net.room?.revision:undefined);
 const finalRoundActive=useMemo(()=>!!s&&(s.finalRound||s.players.some(p=>score(p)>=TARGET)),[s]);
 const motionSpecs=useMemo(()=>gemstoneMotions(recent,self?.id??current?.id,lang),[recent,self?.id,current?.id,lang]);
 const flights=useBoardMotion({rootRef:tableRef,scope:matchKey,snapshot:s,sequence:recent?.sequence??null,
  enabled:!!s&&(!online||net.connected),layoutKey:lang+":"+compactPlaying,specs:motionSpecs});

 const collectionPlayer=s?.players.find(p=>p.id===collectionId);
 useEffect(()=>{setCollectionId(null);},[matchKey]);

 const activeMember=online?net.room?.members[s?.turn??-1]:undefined;
 const botTurn=!!s&&s.phase!=="finished"&&(online?!!(activeMember?.bot||activeMember?.takeover):!!current?.botLevel);
 const canAct=!!s&&s.phase!=="finished"&&!botTurn&&(!online||!!net.connected&&!net.busy&&self?.id===current?.id);
 useEffect(()=>{
  if(online||!local||local.phase==="finished"||!local.players[local.turn].botLevel)return;
  const timer=window.setTimeout(()=>{const move=chooseBotAction(local,local.players[local.turn].botLevel!);
   if(move){const next=applyLocalBot(local,move);setState(old=>old===local?next:old);}
  },prefersReducedMotion()?650:presentationDuration(1750));
  return()=>window.clearTimeout(timer);
 },[online,local]);
 const actions=useMemo(()=>canAct&&s?(online?net.room?.actions??[]:"decks" in s?available(s):[]):[],[canAct,s,online,net.room?.actions]);
 const deckCounts=useMemo(()=>s?("decks" in s?s.decks.map(d=>d.length):s.deckCounts):[],[s]);
 const hand=self??current;
 const activeMode:SelectionMode=s?.phase==="return"&&canAct?"return":"collect";
 const options=useMemo(()=>s&&canAct?selectionOptions(s,activeMode,actions):[],[s,canAct,activeMode,actions]);
 const completed=completedOption(options,picked);
 const playerBonuses=useMemo(()=>new Map(s?.players.map(player=>[player.id,bonuses(player)] as const)??[]),[s]);
 const affordableCards=useMemo(()=>new Set(s&&hand&&s.phase!=="finished"?[...s.market.flat(),...hand.sealed].filter(card=>payment(hand,card).affordable).map(card=>card.id):[]),[s,hand]);
 const eligibleNobles=useMemo(()=>new Set(s&&canAct&&s.phase==="guardian"?eligible(s).map(noble=>noble.id):[]),[s,canAct]);
 const activityEvents=useMemo(()=>{
  if(!s)return [];
  const names=s.players.map(player=>player.name),cards=s.players.flatMap(player=>player.built),nobles=s.players.flatMap(player=>player.guardians);
  return s.log.slice(0,MATCH_EVENT_LIMIT).map((entry,id)=>({id,text:eventLabel(lang,entry,names,cards,nobles)}));
 },[s,lang]);
 const excess=current?excessTokens(current.tokens):0;
 const reset=()=>{setPicked([]);setInspected(null);setCollectionId(null);setError("");};
 const start=()=>{setShowResults(true);reset();if(online){net.request("rematch");return;}setLocalMatch(n=>n+1);const next=astralEngine.setup(names.slice(0,count).map((name,i)=>({id:String(i),name:name.trim()||(levels[i]?levelLabel(levels[i]!)+" Bot "+(i+1):t.player+" "+(i+1))})),Math.random);next.players.forEach((p,i)=>{if(levels[i])p.botLevel=levels[i]!;});setState(next);};
 const dispatch=(a:Action)=>{if(!s||!canAct)return;try{dispatchMatchAction<Action>(online?{mode:"online",send:net.action}:{mode:"local",apply:action=>{if("decks" in s){const next=astralEngine.applyAction(s,s.players[s.turn].id,action,Math.random);setState(old=>old===s?next:old);}}},a);reset();}catch{setError("action");}};
 const confirm=()=>{if(!s||!completed||!canAct)return;if(completed.action){dispatch(completed.action);return;}
   if(online){net.action({kind:"returnBatch",colors:picked});reset();return;}
   if(!("decks" in s))return;
   try{let next=s;const actor=s.players[s.turn].id;for(const color of picked)next=astralEngine.applyAction(next,actor,{kind:"return",color},Math.random);setState(old=>old===s?next:old);reset();}catch{setError("return");}
 };
 useEffect(()=>{if(online){setPicked([]);setInspected(null);setError("");}},[online,net.room?.revision,net.room?.match]);
 // A confirmed transition can remove an inspected card while another player acts.
 useEffect(()=>{
  if(!s)return;
  if(s.phase==="finished")return;
  if(inspected&&!s.market.some(row=>row.some(card=>card.id===inspected.id))&&!hand?.sealed.some(card=>card.id===inspected.id))setInspected(null);
 },[s,inspected,hand]);
 useEffect(()=>{if(s?.phase==="finished"){setInspected(null);setPicked([]);setCollectionId(null);}},[s?.phase,matchKey]);
 const find=(kind:"build"|"seal",id:string)=>actions.find(a=>a.kind===kind&&a.id===id);
 const jumpTo=(id:string)=>{const section=document.getElementById(id);if(section){section.scrollIntoView({block:"start",behavior:"auto"});section.querySelector<HTMLElement>("h2")?.focus({preventScroll:true});}};
 useEffect(()=>{
  if(!window.matchMedia("(max-width: 760px) and (orientation: portrait)").matches||!canAct)return;
  if(s?.phase==="return")jumpTo("ad-gem-bank");
  else if(s?.phase==="guardian")jumpTo("ad-nobles");
 },[s?.phase,s?.turn,canAct]);
 // Leave the confirmed final board mounted so the final card/gem/score motion
 // can finish before the shared result overlay appears. No server or turn delay.
 useEffect(()=>{
  setResultReadyKey(null);
  setShowResults(true);
  if(s?.phase!=="finished")return;
  if(prefersReducedMotion()){setResultReadyKey(matchKey);return;}
  const timer=window.setTimeout(()=>setResultReadyKey(matchKey),presentationDuration(1800));
  return()=>window.clearTimeout(timer);
 },[s?.phase,matchKey]);
 const ranked=useMemo(()=>s?.phase==="finished"?(online?net.room?.results??[]:results(s)):[],[s,online,net.room?.results]);
 const forfeited=online?net.room?.forfeited??[]:[];
 const replayState=online?{hostId:net.room?.host,selfId:self?.id,connected:net.connected,busy:net.busy}:undefined;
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
  startLabel={t.start} onStart={start} valid={count>=2&&count<=4} notice={<LocalRecoveryNotice issue={recoveryIssue} language={lang}/>}
  headerActions={<div className="sl-language-switch" aria-label={lang==="vi"?"Ngôn ngữ":"Language"}><button type="button" lang="en" aria-label="English" aria-pressed={lang==="en"} onClick={()=>setLang("en")}>EN</button><button type="button" lang="vi" aria-label="Tiếng Việt" aria-pressed={lang==="vi"} onClick={()=>setLang("vi")}>VI</button></div>}
  extras={gemstoneServerUrl?<a className="sl-online-link" href="#/games/gemstone-dynasty/online">{lang==="vi"?"Chơi trực tuyến":"Play online"}</a>:undefined}
 />;
 if(online&&!s)return <GemstoneLobby net={net} lang={lang} onLanguageChange={setLang}/>;
 return <main ref={tableRef} className={"ad-shell"+(online?" ad-online-match":"")+(compactPlaying?" ad-compact-match":"")} lang={lang} style={{"--ad-motion-speed":motionSpeed} as CSSProperties}>
 <header className="ad-header"><div><a href="#/">← {t.library}</a><h1>Gemstone Dynasty</h1></div><div className="ad-header-actions"><div className="ad-language" aria-label="Language"><button lang="en" aria-label="English" aria-pressed={lang==="en"} onClick={()=>setLang("en")}>EN</button><button lang="vi" aria-label="Tiếng Việt" aria-pressed={lang==="vi"} onClick={()=>setLang("vi")}>VI</button></div></div></header>
 {!s||!current||!hand?null:<>
 <TurnNotice turnKey={s.phase==="finished"?null:matchKey+":"+s.round+":"+s.turn} eligible={!botTurn&&(!online||net.connected&&self?.id===current.id)} name={current.name} online={online} language={lang} durationMs={2500}/>
 <div className="ad-match-nav"><div className="ad-toolbar"><span>{t.round} {s.round}{finalRoundActive&&s.phase!=="finished"&&<b className="ad-final-round-badge"> · {t.finalRound}</b>}</span><strong aria-live="polite">{s.phase==="finished"?t.complete:turnLabel(lang,current.name)}{botTurn?" · "+(lang==="vi"?"Bot đang suy nghĩ":"Bot thinking"):""}</strong>{online&&<TurnClock room={net.room} language={lang}/>}<div className="bgh-inline-match-tools"><MatchInfo language={lang} players={gemstonePublicPlayers(s,lang)} events={activityEvents}/></div>{s.phase==="finished"&&!showResults&&<button onClick={()=>setShowResults(true)}>{t.results}</button>}<ConfirmButton language={lang} disabled={online&&(!net.connected||net.busy)} title={online?(lang==="vi"?"Rời phòng?":"Leave room?"):t.endPrompt} description={online?(lang==="vi"?"Bot Normal sẽ tiếp quản ghế.":"A Normal Bot will take over your seat."):(lang==="vi"?"Tiến trình trận hiện tại sẽ bị xóa.":"Current match progress will be discarded.")} confirmLabel={online?(lang==="vi"?"Rời phòng":"Leave room"):t.newMatch} onConfirm={()=>{if(online)net.request("leave");else {saveSnapshot(null);setState(null);}reset();}}>{online?(lang==="vi"?"Rời phòng":"Leave room"):t.newMatch}</ConfirmButton></div>
 {!online&&<LocalRecoveryNotice issue={recoveryIssue} language={lang}/>}{online&&<GemstoneConnectionNotice net={net} lang={lang} inMatch/>}{online&&s.phase!=="finished"&&activeMember&&!activeMember.connected&&!activeMember.takeover&&<small role="status">{lang==="vi"?"Đang chờ người chơi kết nối lại (60 giây).":"Waiting for player to reconnect (60 seconds)."}</small>}
 </div>
 <section className="ad-players ad-all-players" aria-label={t.players}>{s.players.map((p,i)=><article key={p.id} className={"ad-panel "+(s.phase!=="finished"&&i===s.turn?"ad-active":"")+(online&&p.id===self?.id?" ad-self":"")+(recent?.actorId===p.id?" ad-recent-player":"")}><div className="ad-player-top"><div className="ad-player-identity"><h3>{p.name}{online&&self?.id===p.id?" · "+(lang==="vi"?"Bạn":"You"):""}{(online?net.room?.members[i]?.bot:p.botLevel)?<span> · {levelLabel((online?net.room?.members[i]?.level:p.botLevel)??"normal")} Bot</span>:online&&net.room?.members[i]?.takeover?<span className="ad-player-offline"> · {lang==="vi"?"Bot Thường đang thay":"Normal Bot takeover"}</span>:online&&net.room?.members[i]?.connected===false&&<span className="ad-player-offline"> · {lang==="vi"?"Mất mạng":"Offline"}</span>}</h3><small className={"ad-token-count"+(total(p.tokens)>LIMIT?" ad-token-overflow":"")} data-token-count={total(p.tokens)} aria-label={handLabel(lang,total(p.tokens),LIMIT)}>{total(p.tokens)}/{LIMIT}</small></div><span className="ad-player-score"><strong data-bgh-motion={"player:"+p.id+":score"} className={recent?.actorId===p.id&&recent.scoreDelta>0?"ad-score-gain":undefined}>{score(p)} / {TARGET} VP</strong>{recent?.actorId===p.id&&recent.scoreDelta>0&&<MatchValueDelta key={recent.sequence} delta={recent.scoreDelta} suffix=" VP" label={lang==="vi"?"Điểm mới":"Points gained"} className="ad-score-delta"/>}</span></div><div className="ad-player-details"><div className="ad-resources">{ENERGIES.map(c=><div key={c} data-bgh-motion={"player:"+p.id+":gem:"+c} className={recent?.actorId===p.id&&recent.changes.some(x=>x.color===c)?" ad-recent-gem":undefined}><Gem lang={lang} color={c} count={p.tokens[c]}/>{c!=="gold"&&<NobleRequirement color={c} count={playerBonuses.get(p.id)?.[c]??0} lang={lang}/>} {recent?.actorId===p.id&&<MatchValueDelta key={recent.sequence+":"+c} delta={recent.changes.find(change=>change.color===c)?.delta??0} label={GEM_LABELS[lang][c]} className="ad-gem-delta"/>}</div>)}</div><div className="ad-player-summary"><div className="ad-player-stats" role="group" aria-label={countsLabel(lang,p.built.length,("sealedCount" in p?Number(p.sealedCount):p.sealed.length),p.guardians.length)}><span className="ad-player-stat" data-stat="purchased" data-bgh-motion={"player:"+p.id+":stat:purchased"}><b>{p.built.length}</b> <span>{lang==="vi"?"Đã mua":"purchased"}</span></span><span className="ad-player-stat" data-stat="reserved" data-bgh-motion={"player:"+p.id+":stat:reserved"}><b>{"sealedCount" in p?Number(p.sealedCount):p.sealed.length}</b> <span>{lang==="vi"?"Đặt trước":"reserved"}</span></span><span className={"ad-player-stat"+(recent?.actorId===p.id&&recent.nobles.length?" ad-noble-gain":"")} data-stat="nobles" data-bgh-motion={"player:"+p.id+":stat:nobles"}><b>{p.guardians.length}</b> <span>{lang==="vi"?"Quý tộc":"nobles"}</span>{recent?.actorId===p.id&&<MatchValueDelta key={recent.sequence} delta={recent.nobles.length} label={t.nobles} className="ad-noble-delta"/>}</span></div></div></div><MatchPanelTrigger className="ad-player-open" label={(lang==="vi"?"Xem bộ sưu tập của ":"View collection of ")+p.name} title={lang==="vi"?"Xem bộ sưu tập":"View collection"} onOpen={()=>setCollectionId(p.id)}/></article>)}</section>

 
 <div className="ad-board"><section className="ad-market" id="ad-market"><div className="ad-market-heading"><h2 tabIndex={-1}>{t.marketTitle}</h2></div>{[0,1,2].map(i=>{const reserveDeck=actions.find(a=>a.kind==="sealDeck"&&a.tier===i+1);return <section key={i} aria-label={t.tier+" "+(i+1)+" · "+t.tiers[i]}><div className="ad-cards ad-market-cards"><button className={"ad-deck ad-deck-"+(i+1)+(recent?.decreasedDecks.includes(i+1)?" ad-recent-deck":"")} data-bgh-motion={"deck:"+(i+1)} disabled={!reserveDeck} onClick={()=>reserveDeck&&dispatch(reserveDeck)} aria-label={hiddenLabel(lang,i+1)} title={deckCounts[i]===0?t.emptyDeck:hand.sealed.length>=3?t.reservationLimit:t.reserveHidden}><span className="ad-deck-level">{i+1}</span><small className="ad-deck-info">{deckLabel(lang,deckCounts[i])}</small></button>{s.market[i].map(card=><Card lang={lang} key={card.id} card={card} ready={affordableCards.has(card.id)} recent={recent?.newMarketIds.includes(card.id)} inspect={()=>setInspected(card)}/>)}</div></section>})}</section>
 <aside className="ad-side"><section className="ad-panel ad-bank-panel" id="ad-gem-bank"><h2 tabIndex={-1}>{activeMode==="return"?t.returnTokens:t.bank}</h2>
 {activeMode==="return"?<ResourceReturnProgress className="ad-overflow ad-return-progress" required={excess} selected={picked.length} inHand={total(hand.tokens)} limit={LIMIT}
  remainingLabel={remaining=>(lang==="vi"?"Còn phải trả ":"Still to return: ")+remaining} readyLabel={lang==="vi"?"Đã chọn đủ":"Ready to return"} progressLabel={lang==="vi"?"Tiến độ trả đá":"Gem return progress"} inHandLabel={t.inHand} afterLabel={t.after}/>:<p className="ad-hand-limit" role="status">{t.inHand}: {total(hand.tokens)} / {LIMIT}</p>}

 <div className="ad-bank">{ENERGIES.map(c=>{
  const selected=picked.filter(x=>x===c).length;
  const stock=activeMode==="collect"?s.bank[c]:hand.tokens[c];
  const enabled=canAct&&s.phase!=="guardian"&&allowedColors(activeMode).includes(c);
  const add=enabled&&canPick(options,picked,c);
  const undo=()=>setPicked(old=>{const index=old.lastIndexOf(c);return index<0?old:old.filter((_,i)=>i!==index);});
  return <div className={"ad-bank-slot"+(recent?.changes.some(change=>change.color===c)?" ad-recent-gem":"")} data-bgh-motion={"bank:"+c} key={c}>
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
 <div className="ad-inventory"><section className="ad-panel" id="ad-reserved" data-bgh-motion="reserve:panel"><h2 tabIndex={-1}><span className="ad-inventory-full">{t.reservedTitle}</span><span className="ad-inventory-short">{t.reserved}</span></h2>{hand.sealed.length===0?<p>{t.emptyReserved}</p>:<div className="ad-cards ad-sealed">{hand.sealed.map(card=><Card lang={lang} key={card.id} card={card} ready={affordableCards.has(card.id)} recent={recent?.kind==="reserve"&&recent.actorId===hand.id&&(recent.card?.id===card.id||(!recent.card&&hand.sealed[hand.sealed.length-1]?.id===card.id))} inspect={()=>setInspected(card)}/>)}</div>}</section>
 <PurchasedDevelopments key={matchKey+":"+hand.id} cards={hand.built} lang={lang} recentColor={recent?.kind==="purchase"&&recent.actorId===hand.id?recent.card?.bonus:undefined}/>
 <section className="ad-panel ad-nobles-panel" id="ad-nobles" data-noble-count={s.guardians.length}><h2 tabIndex={-1}>{canAct&&s.phase==="guardian"?t.chooseNoble:t.nobles}</h2>{s.guardians.map(g=><NobleCard key={g.id} noble={g} lang={lang} motionKey={"noble:"+g.id} onChoose={eligibleNobles.has(g.id)?()=>dispatch({kind:"guardian",id:g.id}):undefined}/>)}</section></div></aside></div>

 <BoardMotionLayer flights={flights}/>
 {recent&&<ActivityNotice key={recent.sequence} activity={recent} lang={lang}/>}
 {finalRoundNotice&&<MatchActionNotice key={"final:"+finalRoundNotice.sequence} className="ad-final-round-notice">
  <span className="ad-final-round-mark" aria-hidden="true">◆</span>
  <div><strong>{(finalRoundNotice.completed||s.phase==="finished")?(lang==="vi"?"Kết thúc vòng cuối":"Final round complete"):t.finalRound}</strong>
  <span>{finalRoundNotice.name} {lang==="vi"?"đạt":"reached"} {finalRoundNotice.points} VP.</span>
  {!finalRoundNotice.completed&&s.phase!=="finished"&&<small>{lang==="vi"?"Hoàn tất các lượt còn lại trong vòng này.":"Finish the remaining turns of this round."}</small>}</div>
 </MatchActionNotice>}
 <MatchInspectorDialog open={!!collectionPlayer} dismissOnBackdrop label={collectionPlayer?.name??t.players} title={collectionPlayer?collectionPlayer.name+" · "+score(collectionPlayer)+" VP":t.players} closeLabel={t.close} onClose={()=>setCollectionId(null)} className="ad-dialog ad-owned-dialog ad-collection-dialog" headerClassName="ad-header" closeClassName="ad-dialog-close">
  {collectionPlayer&&<PublicCollection player={collectionPlayer} lang={lang}/>}
 </MatchInspectorDialog>
 <MatchInspectorDialog open={!!inspected} dismissOnBackdrop title={inspected?detailLabel(lang,inspected.tier):t.development} closeLabel={t.close} onClose={()=>setInspected(null)} className="ad-dialog" headerClassName="ad-header" closeClassName="ad-dialog-close">
  {inspected&&<><PurchaseCost lang={lang} card={inspected} player={hand}/><div className="ad-actions"><button className="ad-primary" disabled={!buildAction} onClick={()=>buildAction&&dispatch(buildAction)}>{t.purchase}</button><button disabled={!reserveAction} onClick={()=>reserveAction&&dispatch(reserveAction)}>{t.reserve}</button></div></>}
 </MatchInspectorDialog>
 {s.phase==="finished"&&showResults&&resultReadyKey===matchKey&&<MatchResults overlay modal label={lang==="vi"?"Kết quả trận đấu":"Final results"} className="ad-result ad-result-dialog"><ResultHeading language={lang} winners={ranked.filter(r=>r.rank===1).map(r=>s.players.find(p=>p.id===r.playerId)?.name??r.playerId)}/>{s.endReason==="stalemate"&&<p>{t.stalemate}</p>}{online&&!!net.room?.forfeited.length&&<p>{lang==="vi"?"Có người bỏ cuộc hoặc mất kết nối quá hạn.":"A player forfeited or timed out."}</p>}<Standings language={lang} rows={ranked.map(r=>({id:r.playerId,rank:r.rank,name:s.players.find(p=>p.id===r.playerId)?.name??r.playerId,score:r.score+" VP",detail:<ResultBreakdown player={s.players.find(p=>p.id===r.playerId)} lang={lang} forfeited={forfeited.includes(r.playerId)}/>}))}/>{tieNote&&<p className="ad-result-tie">{tieNote}</p>}<ResultsActions className="ad-actions ad-result-actions" language={lang} onViewBoard={()=>{reset();setShowResults(false);}} onPlayAgain={start} replayClass="ad-primary" replayState={replayState} replayDisabled={!!replayState&&!canUseHostMatchAction(replayState)}/></MatchResults>}
 </>}
 </main>;
}

