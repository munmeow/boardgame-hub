import {MatchInfo,TurnNotice,useObservedMatchEvents,type PublicMatchEvent} from "../../ui/MatchExperience";
import {splPublicPlayers} from "./splMatchInfo";
import {useMatchPreference} from "../../experience/preferences";
import {readNickname} from "../../PlayerProfile";
import {SharedLobby} from "../../components/lobby/SharedLobby";
import { SharedBoard, SharedHandActions, SharedStatus, SharedResult, SharedChallengeChoice, SharedChallengeResult } from './SharedGameTable';
import { useEffect, useRef, useState } from 'react';
import { activePlayerId, applyAction, chooseBotAction, legalClaims, matchesClaim, results, setupGame, viewFor, type BotLevel, type Action, type Flavor, type GameState } from '@boardgame-hub/salt-pepper-lime';
import './salt-pepper-lime.css';
import './virtual-table.css';
import './dealing.css';
import './challenge-sequence.css';
import { DealCard, dealCount } from './Dealing';
import { CardMotion, planFlights, type Flight } from './CardMotion';
import './card-motion.css';
import { ExperienceSettings, readSettings, writeSettings, recordStats, playCue } from './Experience';
import './experience.css';

import {inspectLocalSave,persist,type Save} from "./localSave";
import {useLocalRecovery} from "../../experience/useLocalRecovery";
import {LocalRecoveryNotice} from "../../ui/LocalRecoveryNotice";
import {ConfirmButton} from "../../ui/CommonDialogs";
const labelBot = (l: BotLevel) => l[0].toUpperCase()+l.slice(1);
export default function SaltPepperLime({toolbarHostRef}:{toolbarHostRef?:(node:HTMLDivElement|null)=>void}={}) {
  const {restored,issue:recoveryIssue,save:saveSnapshot}=useLocalRecovery(inspectLocalSave,persist);
  const [save,setSave] = useState<Save|null>(restored);
  const [count,setCount] = useState(3);
  const [handSettings,setSettings] = useState(readSettings);
  const sound=useMatchPreference("sound"),motionSpeed=useMatchPreference("motionSpeed");
  const settings={...handSettings,sound,motionSpeed};
  useEffect(()=>writeSettings(handSettings),[handSettings]);
  const [logScope,setLogScope]=useState("local");
  const [lastEvent,setLastEvent]=useState<PublicMatchEvent|null>(null);
  const matchEvents=useObservedMatchEvents(logScope,lastEvent);
  function cue(kind: Parameters<typeof playCue>[0]) { if(settings.sound) playCue(kind); }
  const [levels,setLevels] = useState<BotLevel[]>(Array(6).fill('normal'));
  const [names,setNames] = useState<string[]>(()=>[readNickname(),...Array<string>(5).fill('')]);
  const [selected,setSelected] = useState('');
  const [claimIndex,setClaimIndex] = useState(0);
  const [dealt,setDealt] = useState<number|null>(null);
  const dealing = dealt !== null;
  const [error,setError] = useState('');
  const [challengeChoice,setChallengeChoice] = useState<number|null>(null);
  const busy = useRef(false);
  const [motion,setMotion] = useState<{next:Save;steps:Flight[];index:number;before:GameState}|null>(null);
  const moving=motion!==null;
  const flight=motion?.steps[motion.index];
  useEffect(()=>{if(flight&&settings.sound)playCue(flight.kind==='trophy'?'trophy':flight.from==='deck'?'draw':'play');},[flight,settings.sound]);
  function finishMotion(){if(!motion)return;setSave(motion.next);setMotion(null);setSelected('');busy.current=false;}
  function queueMotion(before:GameState,next:Save){
    const steps=planFlights(before,next.game).map(f=>({...f,duration:Math.round(f.duration/settings.motionSpeed)}));
    saveSnapshot(next);
    if(steps.length){setMotion({next,steps,index:0,before});}
    else {setSave(next);setSelected('');busy.current=false;}
  }
  const resolved = save?.game;
  const choosingChallenge = challengeChoice !== null && challengeChoice === resolved?.version && resolved?.phase === 'challenge';
  const revealPending = !!resolved?.event.reveal && save?.acknowledgedReveal !== resolved.version;
  const game = motion?.before ?? (revealPending ? save?.beforeChallenge ?? resolved : resolved);
  const actor = game ? activePlayerId(game) : null;
  const [sequence,setSequence] = useState<{version:number;stage:number}>({version:-1,stage:0});
  const stage = sequence.version === resolved?.version ? sequence.stage : 0;
  useEffect(()=>{if(revealPending&&stage===2&&settings.sound)playCue('flip');},[revealPending,stage,settings.sound]);
  useEffect(()=>{
    if(moving || !revealPending || !resolved || stage>=4)return;
    const version=resolved.version;
    const durations=[850,950,700,850];
    const timer=window.setTimeout(()=>setSequence({version,stage:stage+1}),Math.round(durations[stage]/settings.motionSpeed));
    return ()=>window.clearTimeout(timer);
  },[revealPending,resolved,stage,moving,settings.motionSpeed]);
  function advance(s:Save,id:string,action:Action):Save {
    const game=applyAction(s.game,id,action);
    setLastEvent({id:game.version,player:s.game.players.find(p=>p.id===id)?.name,text:({PLAY:"Played a card",DRAW:"Drew a card",ALLOW:"Allowed",CHALLENGE:"Challenged"} as const)[action.type]});
    return {...s,stats:recordStats(s.stats,s.game,id,action,game),beforeChallenge:action.type==='CHALLENGE'?s.game:undefined,game};
  }
  const botTurn = save?.mode === 'bots' && !!actor && actor !== 'p0';
  function commit(action: Action) {
    if (!save || actor !== 'p0' || dealing || moving || revealPending || busy.current) return;
    if (choosingChallenge !== (action.type==='CHALLENGE')) return;
    busy.current = true;
    try { const next = advance(save,actor,action); if(action.type==='CHALLENGE'){saveSnapshot(next);setSequence({version:next.game.version,stage:1});setChallengeChoice(null);setSave(next);}else{queueMotion(save.game,next);} if(action.type!=='PLAY')setSelected(''); setClaimIndex(0); setError(''); }
    catch(e) { busy.current=false; setError(e instanceof Error ? e.message : 'Action failed'); }
  }
  useEffect(()=>{busy.current=false;},[save]);
  useEffect(()=>{
    if(!save||!actor||!botTurn||dealing||moving||revealPending||choosingChallenge||error)return;
    const timer=window.setTimeout(()=>{
      try { const action=chooseBotAction(viewFor(save.game,actor),Math.random,save.botLevels?.[actor]??'normal');const next=advance(save,actor,action);if(action.type==='CHALLENGE'){saveSnapshot(next);setSave(next);}else{queueMotion(save.game,next);}setSelected('');setClaimIndex(0);setError(''); }
      catch(e){setError(e instanceof Error?e.message:'Bot failed');}
    },settings.botDelay);
    return ()=>window.clearTimeout(timer);
  },[save,actor,botTurn,dealing,moving,revealPending,choosingChallenge,error,settings.botDelay,saveSnapshot]);
  function start() {
    setLogScope("local:"+Date.now());setLastEvent(null);
    cue('draw');
    setChallengeChoice(null);setMotion(null);
    const next: Save={mode:'bots',stats:{},botLevels:Object.fromEntries(levels.slice(1,count).map((level,i)=>[`p${i+1}`,level])),game:setupGame(Array.from({length:count},(_,i)=>({id:`p${i}`,name:names[i].trim()||(i>0?`Bot ${i}`:'You')})))};
    setSequence({version:-1,stage:0});saveSnapshot(next);setDealt(0);setSave(next);setSelected('');setClaimIndex(0);setError('');
  }
  function reset() { setSequence({version:-1,stage:0});saveSnapshot(null);setMotion(null);setChallengeChoice(null);setSave(null);setDealt(null);setError('');setSelected('');setClaimIndex(0); }
  if(!game||!save)return <SharedLobby theme="spl" title="Salt, Pepper, Lime" subtitle="Play a card, tell the truth or bluff." heading="Your Table" max={6} seats={Array.from({length:count},(_,i)=>({name:names[i],isBot:i>0,difficulty:levels[i],placeholder:i===0?"You":`Bot ${i}`,onName:name=>setNames(old=>old.map((n,j)=>j===i?name:n)),onDifficulty:level=>setLevels(old=>old.map((n,j)=>j===i?level:n)),onRemove:i===0?undefined:()=>{setNames(old=>[...old.slice(0,i),...old.slice(i+1),""]);setLevels(old=>[...old.slice(0,i),...old.slice(i+1),"normal"]);setCount(n=>Math.max(2,n-1))},removeDisabled:count<=2}))} descriptions={{easy:"Safe and predictable play.",normal:"Balanced bluffing and calculated challenges.",hard:"Tracks revealed cards and evaluates risk.",expert:"Adapts to opponents and recognizes strategic opportunities."}} addLabel="+ Add Bot" onAdd={()=>setCount(n=>Math.min(6,n+1))} startLabel="▶ Start match" onStart={start} notice={<LocalRecoveryNotice issue={recoveryIssue}/>} extras={<div className="spl"><ExperienceSettings value={handSettings} onChange={setSettings}/></div>} footer="2–6 players · 100 cards · Sequential challenges · Local autosave"/>;
  const actorPlayer=game.players.find(p=>p.id===actor);
  const visibleId='p0';
  const visiblePlayer=game.players.find(p=>p.id===visibleId)!;
  const canAct=actor==='p0'&&!dealing&&!moving&&!revealPending&&!choosingChallenge;
  const shownCount=(id:string, actual:number)=>dealt===null?actual:dealCount(dealt,game.players.length,game.players.findIndex(p=>p.id===id));
  const top=game.pile.at(-1);
  const claims=legalClaims(top?.claim);
  const claim=claims[Math.min(claimIndex,claims.length-1)];
  const end=game.phase==='finished'?results(game):null;
  const challenge=game.phase==='challenge';
  const reveal=resolved?.event.reveal;
  const challengeSuccess=!!reveal&&!matchesClaim(reveal.card,reveal.claim,reveal.challenge);
  const challenger=reveal?(challengeSuccess?reveal.winner:reveal.loser):'';
  const playerName=(id:string)=>game.players.find(p=>p.id===id)?.name??id;
  const challengeMessage=stage===0?`${playerName(challenger)} challenges!`:stage===1?`${playerName(challenger)} challenges the ${reveal?.challenge}!`:'Revealing card…';
  const nextPlayer=game.players[game.turn];
  const chooseClaim=(number:number,flavor:Flavor)=>{const index=claims.findIndex(c=>c.number===number&&c.flavor===flavor);if(index>=0)setClaimIndex(index);};
  function acknowledgeReveal(){if(!save||!resolved||stage!==4||moving||busy.current)return;busy.current=true;const next={...save,beforeChallenge:undefined,acknowledgedReveal:resolved.version};queueMotion(save.beforeChallenge??resolved,next);}

  return <main className="spl spl-game spl-v72 spl-v74 spl-v75" data-dealing={dealing} data-challenge-sequence={revealPending||choosingChallenge||moving}>
    <header className="spl-header"><div><p className="spl-kicker">BLUFF · CHALLENGE · WIN</p><h1>Salt, Pepper, Lime</h1></div><div className="spl-experience-header">{toolbarHostRef&&<div className="bgh-toolbar-host" ref={toolbarHostRef}/>}<ExperienceSettings value={settings} onChange={setSettings}/><MatchInfo limitedLog players={splPublicPlayers(game.players.map(p=>({id:p.id,name:p.name,handCount:p.hand.length,capturedCount:p.captured.length,trophies:p.trophies})),actor)} events={matchEvents}/><ConfirmButton title="Discard this saved match?" description="Current match progress will be discarded." confirmLabel="Back to lobby" onConfirm={reset}>Back to lobby</ConfirmButton></div></header>
    <TurnNotice turnKey={game.phase==="finished"?null:logScope+":"+actor+":"+game.version} eligible={canAct} name={visiblePlayer.name}/>
    <div className="spl-table-workspace"><SharedBoard players={game.players.map(p=>({id:p.id,name:p.name,title:`${p.name} · ${labelBot(save.botLevels?.[p.id]??'normal')}`,count:shownCount(p.id,p.hand.length),captured:p.captured.length,trophies:p.trophies}))} localId={visibleId} actor={actor} active={!dealing&&!moving} challenge={challenge} deckCount={Math.max(0,game.deck.length-1)+(dealt===null?0:game.players.length*6-dealt)} pileCount={game.pile.length} topClaim={top?.claim} trophiesLeft={game.trophiesLeft} worldEnd={game.endReason==='world-end'} reveal={revealPending?reveal:undefined} stage={stage} revealKey={resolved?.version??0} pileKey={top?.card.id??'empty'}/>
    </div>
    <SharedStatus title={moving?'Moving cards…':choosingChallenge?`${visiblePlayer.name} challenges!`:revealPending?'Challenge in progress':dealing?'Dealing cards…':end?'Match finished':botTurn?`${actorPlayer?.name} is thinking…`:challenge?`${actorPlayer?.name}: Challenge or allow`:`${actorPlayer?.name}'s turn`} message={moving?'Please wait…':choosingChallenge?'Waiting for challenge type…':revealPending?(stage<4?challengeMessage:'Challenge resolved'):dealing?`${dealt} / ${game.players.length*6} cards dealt`:game.event.text} window={game.window} challenge={challenge} playerName={playerName} next={!dealing&&!challenge&&!end?`Next action: ${nextPlayer.name}${!top?' · Open a new pile':''}`:undefined} error={error} notice={<LocalRecoveryNotice issue={recoveryIssue}/>}/>
    <aside className="spl-control-dock" aria-label="Game controls">{revealPending&&reveal?<section className="spl-challenge-wait"><strong>Challenge in progress</strong></section>:end?<SharedResult end={end} reason={game.endReason} stats={save.stats} statsNote={save.stats&&game.version>Object.values(save.stats).reduce((n,st)=>n+st.played+st.challenges+st.draws+st.allows,0)?' (since update)':''} footer={<ConfirmButton className="spl-primary" title="Discard this saved match?" description="Current match progress will be discarded." confirmLabel="New match" onConfirm={reset}>New match</ConfirmButton>}/>:<SharedHandActions name={visiblePlayer.name} localId={visibleId} hand={visiblePlayer.hand} count={shownCount(visibleId,visiblePlayer.hand.length)} dealing={dealing} sort={settings.sort} selected={selected} onSelect={setSelected} canAct={canAct} challenge={challenge} claims={claims} claim={claim} onClaim={chooseClaim} onChallenge={()=>setChallengeChoice(game.version)} onAllow={()=>commit({type:'ALLOW'})} onDraw={()=>commit({type:'DRAW'})} onPlay={()=>{if(claim)commit({type:'PLAY',cardId:selected,claim})}}/>}</aside>
    {choosingChallenge&&<SharedChallengeChoice name={visiblePlayer.name} onChoose={aspect=>commit({type:'CHALLENGE',aspect})} error={error}/>}
    {revealPending&&reveal&&stage<2&&<div className="spl-challenge-announcement" role="status" key={stage}>{challengeMessage}</div>}
    {!moving&&revealPending&&reveal&&stage===4&&<SharedChallengeResult name={playerName(challenger)} own={challenger===visibleId} success={challengeSuccess} onContinue={acknowledgeReveal}/>}
    {motion&&<CardMotion key={`${motion.next.game.version}-${motion.index}`} flight={motion.steps[motion.index]} onDone={()=>{if(motion.index+1>=motion.steps.length)finishMotion();else setMotion({...motion,index:motion.index+1});}}/>}
    {dealt!==null&&<DealCard key={dealt} step={dealt} players={game.players.map(p=>p.id)} onDone={()=>setDealt(dealt+1>=game.players.length*6?null:dealt+1)}/>}
    {dealing&&<button className="spl-skip-deal" onClick={()=>setDealt(null)}>Skip animation</button>}
  </main>;
}
