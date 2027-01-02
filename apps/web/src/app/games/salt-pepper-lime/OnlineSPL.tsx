import {RematchControl} from "../../ui/MatchResults";
import {TURN_SECONDS,lobbyPolicyFor} from '@boardgame-hub/game-core';
import {LobbyReadyLeave,LobbyStartButton,LobbyBotControls,LobbyReadinessNotice} from '../../online/LobbyActions';
import {ConfirmButton} from '../../ui/CommonDialogs';
import {MatchInfo,TurnNotice,useObservedMatchEvents} from "../../ui/MatchExperience";
import {splPublicPlayers} from "./splMatchInfo";
import {useMatchPreferences} from "../../experience/preferences";
import {ConnectionStatus} from "../../online/ConnectionStatus";
import {isConnectionNotice} from "../../online/connectionStatusModel";
import {sharedRoomErrorText} from "../../online/roomErrorText";
import {useRoomConnection} from "../../online/useRoomConnection";
import {WaitingRoom} from "../../online/WaitingRoom";
import {useLobbyEntry} from "../../online/lobbyEntry";
import {OnlineLobbyFrame} from "../../online/OnlineLobbyFrame";
import {useEffect,useState,type CSSProperties} from 'react';
import { legalClaims, matchesClaim, BOT_LEVELS, type Flavor, type PlayerView as EnginePlayerView, type Action, type BotLevel, type results } from '@boardgame-hub/salt-pepper-lime';
import { CardBack, CardFace, TrophyCard } from './GeometricCards';
import './salt-pepper-lime.css';
import './virtual-table.css';
import './dealing.css';
import './card-motion.css';
import './experience.css';
import { ExperienceSettings, readSettings, writeSettings, playCue, type MatchStats } from './Experience';
import { SharedBoard, SharedHandActions, SharedStatus, SharedResult, SharedChallengeChoice, SharedChallengeResult } from './SharedGameTable';

import './challenge-sequence.css';
import { RoomEntry, type Visibility } from '../../online/RoomEntry';
import '../../online/rooms.css';
import './online-spl.css';

type PlayerView=Omit<EnginePlayerView,'publicReveals'>;
type Step={kind:string;playerId:string|null;count:number;offset:number;duration:number};
type Timeline={version:number;startAt:number;endAt:number;steps:Step[]};
type Member={id:string;name:string;bot:boolean;level?:BotLevel;ready:boolean;connected:boolean;takeover?:boolean};
type Room={stats?:MatchStats|null;previousDeckCount?:number;timeline?:Timeline|null;previous?:PlayerView|null;code:string;roomName?:string;visibility?:Visibility;host:string;match:number;turnSeconds?:number;deadline:number;revision:number;deckCount:number;availableAt:number;serverNow:number;choosing:string|null;members:Member[];game:PlayerView|null;result:ReturnType<typeof results>|null};
// Relative clock presentation is game-specific, not a protocol exception.
const projectSPLClock=(room:Room,now:number)=>{
 if(![room.deadline,room.availableAt,room.serverNow].every(Number.isFinite))return null;
 return {...room,deadline:room.deadline>0?now+room.deadline-room.serverNow:0,availableAt:now+Math.max(0,room.availableAt-room.serverNow)};
};
export default function OnlineSPL({toolbarHostRef}:{toolbarHostRef?:(node:HTMLDivElement|null)=>void}={}){
 const net=useRoomConnection<Room>('spl',true,undefined,{project:projectSPLClock,refreshEqualRevision:true});
 const {room,memberId:id,connected,error,busy,publicRooms,request:send,retry:retryConnection}=net;
 const {game:limits,name,setName,code,setCode,visibility,setVisibility,codeLength,invitePath}=useLobbyEntry('salt-pepper-lime');
 const [level,setLevel]=useState<BotLevel>('normal'),[selected,setSelected]=useState(''),[claimIndex,setClaimIndex]=useState(0),[clock,setClock]=useState(Date.now());
 const [handSettings,setSettings]=useState(readSettings);
 const prefs=useMatchPreferences();const settings={...handSettings,sound:prefs.sound};
 useEffect(()=>writeSettings(handSettings),[handSettings]);
 useEffect(()=>{const timer=window.setInterval(()=>setClock(Date.now()),40);return ()=>window.clearInterval(timer);},[]);
 const live=room?.game,locked=!!room&&clock<room.availableAt;
 const timeline=room?.timeline;
 const first=timeline?.steps[0];
 const logActor=first?.kind==="pause"?room?.previous?.actorId:first?.playerId;
 const logScope=(room?.code??"")+":"+(room?.match??0);
 const matchEvents=useObservedMatchEvents(logScope,timeline&&timeline.version>0&&first?{id:timeline.version,player:room?.members.find(m=>m.id===logActor)?.name,text:first.kind==="announce"?"Challenged":first.kind==="play"?"Played a card":first.kind==="draw"?"Drew a card":"Resolved an action"}:null);
 const elapsed=timeline&&room?clock-room.availableAt+(timeline.endAt-timeline.startAt):Infinity;
 const step=locked&&timeline?timeline.steps.find(s=>elapsed<s.offset+s.duration):undefined;
 const game=live&&locked&&room?.previous?room.previous:live;
 const actor=game?.actorId,own=actor===id;
 const reveal=locked?live?.event.reveal:undefined;
 const revealKey=reveal?`${room?.code}:${live?.version}`:'';
 const revealStage=step?.kind==='announce'?0:step?.kind==='aspect'?1:step?.kind==='flip'?2:step?.kind==='reveal'||step?.kind==='result'?3:4;
 useEffect(()=>{if(!settings.sound||!step)return;if(step.kind==='flip')playCue('flip');else if(step.kind==='trophy')playCue('trophy');else if(step.kind==='deal'||step.kind==='draw')playCue('draw');else if(step.kind==='play'||step.kind==='collect')playCue('play');},[timeline?.version,step?.offset,room?.match,room?.code,settings.sound]);
 const [flight,setFlight]=useState<CSSProperties|null>(null);
 useEffect(()=>{setFlight(null);if(!step||!['deal','draw','play','collect','trophy'].includes(step.kind))return;
 const board=document.querySelector('.spl-online-match');if(!board)return;
 const seat=Array.from(board.querySelectorAll<HTMLElement>('[data-flight-seat]')).find(el=>el.dataset.flightSeat===step.playerId);
 const pile=board.querySelector<HTMLElement>('[data-flight-pile]'),deck=board.querySelector<HTMLElement>('[data-flight-deck]'),trophy=board.querySelector<HTMLElement>('[data-flight-trophy]');
 const from=step.kind==='play'&&step.playerId===id?board.querySelector<HTMLElement>('.spl-hand-card[aria-pressed="true"]')??seat:step.kind==='play'?seat:step.kind==='collect'?pile:step.kind==='trophy'?trophy:deck;
 const hand=board.querySelector<HTMLElement>('.spl-hand');
 const to=step.kind==='play'?pile:step.playerId===id&&['deal','draw'].includes(step.kind)?hand??seat:seat;if(!from||!to)return;
 const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const w=step.kind==='deal'?Math.min(48,a.width):Math.max(28,Math.min(64,a.width,b.width));const x=a.left+a.width/2-w/2,y=a.top+a.height/2-w*.75;const dx=b.left+b.width/2-w/2-x,dy=b.top+b.height/2-w*.75-y;
 setFlight({left:x,top:y,width:w,'--deal-x':`${dx}px`,'--deal-y':`${dy}px`,'--motion-x':`${dx}px`,'--motion-y':`${dy}px`,'--motion-duration':`${step.duration}ms`,animationDelay:`-${Math.max(0,elapsed-step.offset)}ms`} as CSSProperties);
 // Step offset is stable across clock ticks; do not restart the flight.
 },[timeline?.version,step?.offset,room?.code,room?.match,id]);
 useEffect(()=>{setSelected('');setClaimIndex(0)},[live?.version,room?.match]);

 function act(action:Action){if(live&&own&&!locked)send('action',{revision:room?.revision,match:room?.match,action})}
 const claims=legalClaims(game?.topClaim??undefined),claim=claims[claimIndex]??claims[0];const disabled=!connected||busy||locked||revealStage!==4;
 const label=(pid:string)=>room?.members.find(m=>m.id===pid)?.name??pid;
 const success=!!reveal&&!matchesClaim(reveal.card,reveal.claim,reveal.challenge);
 const challenger=reveal?(success?reveal.winner:reveal.loser):'';
 const local=game?.players.find(p=>p.id===id);
 const chooseClaim=(n:number,f:Flavor)=>{const i=claims.findIndex(c=>c.number===n&&c.flavor===f);if(i>=0)setClaimIndex(i)};
 const canAct=own&&!disabled&&!room?.choosing;
 const choosing=room?.choosing===id;
 const showReveal=!!reveal&&revealStage<4;
 const dealing=locked&&timeline?.version===0;
 const handCount=(pid:string,n:number)=>dealing?timeline.steps.filter(s=>s.playerId===pid&&s.offset+s.duration<=elapsed).length:n;
 if(room&&game&&local){
 const ownDraws=live?.hand.filter(c=>!game.hand.some(old=>old.id===c.id))??[];
 const drawIndex=step&&timeline?timeline.steps.filter(t=>t.kind==='draw'&&t.playerId===id&&t.offset<step.offset).length:0;
 const flightFace=step?.playerId===id?(step.kind==='draw'?ownDraws[drawIndex]:step.kind==='play'?game.hand.find(c=>!live?.hand.some(next=>next.id===c.id)):undefined):undefined;
 const challenge=game.phase==='challenge';const finished=game.phase==='finished'&&!locked;const end=finished?room.result:null;
 const moving=locked&&!dealing&&!showReveal;const actorMember=room.members.find(m=>m.id===actor);
 const challengeMessage=revealStage===0?`${label(challenger)} challenges!`:revealStage===1?`${label(challenger)} challenges the ${reveal?.challenge}!`:'Revealing card…';
 const total=game.players.length*6;const dealtCount=dealing?timeline.steps.filter(s=>s.offset+s.duration<=elapsed).length:total;
 return <main className="spl spl-game spl-v72 spl-v74 spl-v75 spl-online-match" data-dealing={dealing} data-challenge-sequence={showReveal||!!room.choosing||moving}>
 <header className="spl-header"><div><p className="spl-kicker">ONLINE · ROOM {room.code}</p><h1>Salt, Pepper, Lime</h1></div><div className="spl-experience-header">{toolbarHostRef&&<div className="bgh-toolbar-host" ref={toolbarHostRef}/>}<ExperienceSettings value={handSettings} onChange={setSettings} online/><MatchInfo limitedLog players={splPublicPlayers(game.players.map(p=>({id:p.id,name:p.name,handCount:p.handCount,capturedCount:p.captured,trophies:p.trophies})),actor)} events={matchEvents}/>{connected&&<ConnectionStatus connected error={error}/>}<ConfirmButton disabled={busy||!connected} title="Leave match?" description="Your current seat will be released according to game rules." confirmLabel="Leave room" onConfirm={()=>send('leave')}>Leave room</ConfirmButton></div></header>
 {!connected&&<ConnectionStatus connected={connected} restoring busy={busy} error={error} onRetry={retryConnection}/>}
 <TurnNotice turnKey={finished?null:logScope+":"+actor+":"+game.version} eligible={own&&connected&&!locked&&!room.choosing} online name={local.name}/>
 <div className="spl-table-workspace"><SharedBoard players={game.players.map(p=>{const m=room.members.find(x=>x.id===p.id);return {id:p.id,name:p.name,title:m?.bot?`${p.name} · ${(m.level??'normal').replace(/^./,c=>c.toUpperCase())}`:p.name,count:handCount(p.id,p.handCount),captured:p.captured,trophies:p.trophies,connection:m&&!m.bot&&!m.connected?(m.takeover?'Bot takeover':'Disconnected'):undefined}})} localId={id} actor={actor} active={!locked} challenge={challenge} deckCount={dealing?room.deckCount+total-dealtCount:locked?(room.previousDeckCount??room.deckCount):room.deckCount} pileCount={game.pileCount} topClaim={game.topClaim} trophiesLeft={game.trophiesLeft} worldEnd={game.endReason==='world-end'} reveal={showReveal?reveal:undefined} stage={revealStage} revealKey={revealKey} pileKey={game.pileCount?`${game.pileCount}:${game.topClaim?.number}:${game.topClaim?.flavor}`:'empty'}/>
 </div>
    <SharedStatus title={moving?'Moving cards…':room.choosing?`${label(room.choosing)} challenges!`:showReveal?'Challenge in progress':dealing?'Dealing cards…':finished?'Match finished':actorMember?.bot?`${label(actor??'')} is thinking…`:challenge?`${label(actor??'')}: Challenge or allow`:`${label(actor??'')}'s turn`} message={moving?'Please wait…':room.choosing?'Waiting for challenge type…':showReveal?challengeMessage:dealing?`${dealtCount} / ${total} cards dealt`:game.event.text} window={game.window} challenge={challenge} playerName={label} next={!dealing&&!challenge&&!finished?`Next action: ${label(game.turnId)}${!game.topClaim?' · Open a new pile':''}`:undefined} error={isConnectionNotice(error)?"":sharedRoomErrorText(error,"en")??error} timer={!locked&&!finished&&room.deadline>0?<span>Time remaining: {Math.max(0,Math.ceil((room.deadline-clock)/1000))}s</span>:undefined}/>
 <aside className="spl-control-dock" aria-label="Game controls">{showReveal&&reveal?<section className="spl-challenge-wait"><strong>Challenge in progress</strong></section>:end?<SharedResult end={end} reason={game.endReason} stats={room.stats??undefined} footer={<RematchControl state={{hostId:room.host,selfId:id,connected,busy}} className="spl-primary" label="New match / Rematch" onRematch={()=>send('rematch')}/>}/>:<SharedHandActions name={local.name} localId={id} hand={game.hand} count={handCount(id,local.handCount)} dealing={dealing} sort={settings.sort} selected={selected} onSelect={setSelected} canAct={canAct} challenge={challenge} claims={claims} claim={claim} onClaim={chooseClaim} onChallenge={()=>send('challenge:begin',{revision:room.revision,match:room.match})} onAllow={()=>act({type:'ALLOW'})} onDraw={()=>act({type:'DRAW'})} onPlay={()=>{if(claim)act({type:'PLAY',cardId:selected,claim})}}/>}</aside>
 {choosing&&<SharedChallengeChoice name={local.name} onChoose={aspect=>act({type:'CHALLENGE',aspect})} disabled={disabled} error={isConnectionNotice(error)?"":sharedRoomErrorText(error,"en")??error}/>}
 {showReveal&&revealStage<2&&<div className="spl-challenge-announcement" role="status" key={revealStage}>{challengeMessage}</div>}
 {flight&&step&&<div key={`${timeline?.version}:${step.offset}`} className={step.kind==='deal'?'spl-deal-flight':'spl-motion-flight'} style={flight} aria-hidden="true">{step.kind==='trophy'?<TrophyCard/>:flightFace?<div className="spl-motion-flipper" data-flip={step.kind==='play'?'out':'in'}><div className="spl-motion-back"><CardBack/></div><div className="spl-motion-face"><CardFace card={flightFace}/></div></div>:<CardBack/>}{step.kind==='collect'&&<span>+{step.count}</span>}</div>}
 {step?.kind==='result'&&reveal&&<SharedChallengeResult name={label(challenger)} own={challenger===id} success={success}/>}
 </main>;}
 const lobbyDisabled=busy||!connected;
 
 const {self:me,isHost:host,canStart,enough,withinCapacity,ready}=lobbyPolicyFor(room?.members??[],room?.host,id,limits.minPlayers,limits.maxPlayers);
 return <OnlineLobbyFrame gameName={limits.name} themeClass="spl-online" status={<ConnectionStatus connected={connected} restoring={!!room||!!net.savedSessionCode} busy={busy} error={error} onRetry={retryConnection}/>} error={isConnectionNotice(error)?undefined:error}>
   {!room?<RoomEntry name={name} onName={setName} code={code} onCode={setCode} visibility={visibility} onVisibility={setVisibility} codeLength={codeLength} maxSeats={limits.maxPlayers} connected={connected} disabled={lobbyDisabled||!!net.savedSessionCode} rooms={publicRooms} turnOptions={TURN_SECONDS} onCreate={turnSeconds=>send('create',{name:name.trim(),visibility,turnSeconds})} onJoin={roomCode=>send('join',{code:roomCode,name:name.trim()})} extra={<>{net.savedSessionCode&&<ConfirmButton title="Clear saved session?" description="You will forget this room's saved seat and cannot reconnect using this session." confirmLabel="Clear session" onConfirm={net.forgetSavedSession}>Clear saved session</ConfirmButton>}</>}/>:<WaitingRoom code={room.code} roomName={room.roomName} settingsDisabled={lobbyDisabled} onSettings={host?settings=>send('settings',settings):undefined} visibility={room.visibility} turnSeconds={room.turnSeconds} invitePath={invitePath(room.code)} maxSeats={limits.maxPlayers} hideEmptyNotice players={room.members.map(m=>({
   id:m.id,name:m.name,isHost:m.id===room.host,isBot:m.bot,self:m.id===id,connected:m.connected,ready:m.ready||m.id===room.host,
   role:m.bot?(m.level??"normal").replace(/^./,c=>c.toUpperCase())+" Bot":m.id===room.host?"Host":"Player",
   actions:host&&m.id!==id&&!game&&<>{m.bot?<button className="bgh-kick-button" disabled={lobbyDisabled} onClick={()=>send("remove",{id:m.id})}>Remove</button>:<ConfirmButton className="bgh-kick-button" disabled={lobbyDisabled} title={"Kick "+m.name+"?"} description="This player will be removed from the room." confirmLabel="Kick" onConfirm={()=>send("remove",{id:m.id})}>Kick</ConfirmButton>}</>,
 }))}>
     {game?<p>Synchronizing your seat…</p>:<><LobbyReadyLeave host={host} self={me} disabled={lobbyDisabled} onReady={ready=>send('ready',{ready})} onLeave={()=>send('leave')}/>
     {host&&<><LobbyBotControls levels={BOT_LEVELS} level={level} onLevel={setLevel} disabled={lobbyDisabled} full={room.members.length>=limits.maxPlayers} onAdd={()=>send('bot',{level})}/><LobbyStartButton host={host} canStart={canStart} disabled={lobbyDisabled} onStart={()=>send('start')}/></>}<LobbyReadinessNotice host={host} connected={connected} busy={busy} enough={enough} withinCapacity={withinCapacity} ready={ready} minSeats={limits.minPlayers}/>
   </>}
   </WaitingRoom>}
 </OnlineLobbyFrame>;
}


