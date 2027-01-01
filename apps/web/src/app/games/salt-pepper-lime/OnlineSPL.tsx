import {ConfirmButton,RoomNotice} from '../../ui/CommonDialogs';
import {InTableSettings,MatchInfo,TurnNotice,useObservedMatchEvents} from "../../ui/MatchExperience";
import {useMatchPreferences} from "../../experience/preferences";
import {ConnectionStatus} from "../../online/ConnectionStatus";
import {isConnectionNotice} from "../../online/connectionStatusModel";
import {createConnectionEpoch} from "../../online/connectionEpoch";
import {WaitingRoom} from "../../online/WaitingRoom";
import {readNickname} from "../../PlayerProfile";
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { io, type Socket } from 'socket.io-client';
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
import { RoomEntry, type PublicRoom, type Visibility } from '../../online/RoomEntry';
import '../../online/rooms.css';
import './online-spl.css';

type PlayerView=Omit<EnginePlayerView,'publicReveals'>;
type Step={kind:string;playerId:string|null;count:number;offset:number;duration:number};
type Timeline={version:number;startAt:number;endAt:number;steps:Step[]};
type Member={id:string;name:string;bot:boolean;level?:BotLevel;ready:boolean;connected:boolean;takeover?:boolean};
type Room={stats?:MatchStats|null;previousDeckCount?:number;timeline?:Timeline|null;previous?:PlayerView|null;code:string;roomName?:string;visibility?:Visibility;host:string;matchId:number;turnSeconds?:number;deadline:number;revision:number;deckCount:number;availableAt:number;serverNow:number;choosing:string|null;members:Member[];game:PlayerView|null;result:ReturnType<typeof results>|null};
type Session={code:string;id:string;token:string};
type Reply={ok:boolean;error?:string;room?:Room;rooms?:PublicRoom[];id?:string;token?:string};
const KEY='bgh-spl-online-session';
function newerSPLRoom(old:Room|null,next:Room){
 if(old?.code===next.code&&(old.matchId>next.matchId||(old.matchId===next.matchId&&old.revision>next.revision)))return old;
 const now=Date.now();
 return {...next,deadline:next.deadline>0?now+next.deadline-next.serverNow:0,availableAt:now+Math.max(0,next.availableAt-next.serverNow)};
}
export default function OnlineSPL(){
 const [room,setRoom]=useState<Room|null>(null),[id,setId]=useState(''),[name,setName]=useState(readNickname),[code,setCode]=useState(()=>window.location.hash.split('/')[4]||''),[connected,setConnected]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false),[level,setLevel]=useState<BotLevel>('normal'),[selected,setSelected]=useState(''),[claimIndex,setClaimIndex]=useState(0),[clock,setClock]=useState(Date.now());
 const [visibility,setVisibility]=useState<Visibility>('private'),[publicRooms,setPublicRooms]=useState<PublicRoom[]>([]);
 const [handSettings,setSettings]=useState(readSettings);
 const prefs=useMatchPreferences();const settings={...handSettings,sound:prefs.sound};
 useEffect(()=>writeSettings(handSettings),[handSettings]);
 const socket=useRef<Socket|null>(null),session=useRef<Session|null>(null),pending=useRef(false);
 const epoch=useRef(createConnectionEpoch());
 useEffect(()=>{
   try{session.current=JSON.parse(sessionStorage.getItem(KEY)||'null')}catch{session.current=null}
   const s=io((import.meta.env.VITE_GAME_SERVER_URL||'http://localhost:3001').replace(/\/$/,'')+'/spl',{autoConnect:false,timeout:30000,reconnection:true,reconnectionDelay:1000,reconnectionDelayMax:5000});
   socket.current=s;
   let alive=true,listing=false,syncing=false,resuming=false;
   const update=(r:Room)=>{
     if(!alive||session.current?.code!==r.code)return;
     setRoom(old=>newerSPLRoom(old,r));
   };
   const clear=(error:string)=>{
     epoch.current.rotate();
     pending.current=false;listing=false;syncing=false;resuming=false;setBusy(false);
     session.current=null;
     try{sessionStorage.removeItem(KEY)}catch{/* unavailable */}
     setRoom(null);setId('');setError(error);
   };
   const refresh=()=>{
     if(!alive||!s.connected||resuming||pending.current)return;
     if(session.current){
       if(syncing)return;
       syncing=true;
       const current=epoch.current.capture(),saved=session.current;
       s.timeout(8000).emit('spl:sync',{},(err:Error|null,reply:Reply)=>{
         if(!alive||!current())return;
         syncing=false;
         if(session.current!==saved)return;
         if(!err&&reply?.ok&&reply.room)update(reply.room);
         else if(!err&&['Room not found','Not a room member'].includes(reply?.error??'')&&!pending.current){
           setConnected(false);s.disconnect().connect();
         }
       });
       return;
     }
     if(listing)return;
     listing=true;
     const current=epoch.current.capture();
     s.timeout(8000).emit('spl:list',{},(err:Error|null,reply:Reply)=>{
       if(!alive||!current())return;
       listing=false;
       if(!err&&s.connected&&!session.current&&!pending.current&&reply?.ok&&reply.rooms)setPublicRooms(reply.rooms);
     });
   };
   s.on('spl:state',update);
   s.on('spl:replaced',()=>{if(alive){clear('Session opened on another device');s.disconnect();}});
   s.on('spl:kicked',()=>{if(alive){clear('Removed by host');s.disconnect().connect()}});
   s.on('connect',()=>{
     epoch.current.rotate();
     listing=false;syncing=false;resuming=false;
     const saved=session.current;
     if(!saved){setConnected(true);refresh();return;}
     setConnected(false);resuming=true;
     const current=epoch.current.capture();
     s.timeout(8000).emit('spl:resume',saved,(err:Error|null,reply:Reply)=>{
       if(!alive||!current()||session.current!==saved)return;
       resuming=false;
       if(!err&&reply?.ok&&reply.room?.code===saved.code){
         setId(saved.id);setRoom(newerSPLRoom(null,reply.room));setError('');setConnected(true);
       }else if(reply?.error==='Invalid session'||reply?.error==='Session ended'||reply?.error==='Room not found'){
         clear(reply.error);setConnected(true);refresh();
       }else{
         setError(reply?.error||'Reconnect failed; retrying');
         resuming=true;
         // Retry the seat handshake, never a game action.
         window.setTimeout(()=>{if(alive&&current()&&session.current===saved)s.disconnect().connect()},1500);
       }
     });
   });
   s.on('disconnect',()=>{
     epoch.current.rotate();
     listing=false;syncing=false;resuming=false;pending.current=false;
     if(alive){setConnected(false);setBusy(false);setPublicRooms([]);}
   });
   s.on('connect_error',()=>{if(alive)setError('Cannot connect to game server')});
   const listTimer=window.setInterval(refresh,5000);
   const timer=window.setInterval(()=>setClock(Date.now()),40);
   s.connect();
   return()=>{
     alive=false;epoch.current.rotate();pending.current=false;
     window.clearInterval(listTimer);window.clearInterval(timer);s.disconnect();socket.current=null;
   };
 },[]);
 function retryConnection(){const s=socket.current;if(!connected&&!pending.current&&s)s.disconnect().connect();}
 const live=room?.game,locked=!!room&&clock<room.availableAt;
 const timeline=room?.timeline;
 const first=timeline?.steps[0];
 const logActor=first?.kind==="pause"?room?.previous?.actorId:first?.playerId;
 const logScope=(room?.code??"")+":"+(room?.matchId??0);
 const matchEvents=useObservedMatchEvents(logScope,timeline&&timeline.version>0&&first?{id:timeline.version,player:room?.members.find(m=>m.id===logActor)?.name,text:first.kind==="announce"?"Challenged":first.kind==="play"?"Played a card":first.kind==="draw"?"Drew a card":"Resolved an action"}:null);
 const elapsed=timeline&&room?clock-room.availableAt+(timeline.endAt-timeline.startAt):Infinity;
 const step=locked&&timeline?timeline.steps.find(s=>elapsed<s.offset+s.duration):undefined;
 const game=live&&locked&&room?.previous?room.previous:live;
 const actor=game?.actorId,own=actor===id;
 const reveal=locked?live?.event.reveal:undefined;
 const revealKey=reveal?`${room?.code}:${live?.version}`:'';
 const revealStage=step?.kind==='announce'?0:step?.kind==='aspect'?1:step?.kind==='flip'?2:step?.kind==='reveal'||step?.kind==='result'?3:4;
 useEffect(()=>{if(!settings.sound||!step)return;if(step.kind==='flip')playCue('flip');else if(step.kind==='trophy')playCue('trophy');else if(step.kind==='deal'||step.kind==='draw')playCue('draw');else if(step.kind==='play'||step.kind==='collect')playCue('play');},[timeline?.version,step?.offset,room?.matchId,room?.code,settings.sound]);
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
 },[timeline?.version,step?.offset,room?.code,room?.matchId,id]);
 useEffect(()=>{setSelected('');setClaimIndex(0)},[live?.version,room?.matchId]);

 function send(event:string,data:object={}){
   const s=socket.current;
   if(!s?.connected||!connected||pending.current)return;
   const current=epoch.current.capture();
   const saved=session.current;
   pending.current=true;setBusy(true);setError('');
   let done=false;
   s.timeout(8000).emit(event,data,(err:Error|null,r:Reply)=>{
     if(done||!current()||socket.current!==s||session.current!==saved)return;
     done=true;pending.current=false;setBusy(false);
     if(err||!r?.ok){setError(r?.error||'Request timed out');if(err){setConnected(false);s.disconnect().connect();}return}
     if(r.room&&r.id&&r.token){
       const next=r.room;
       session.current={code:next.code,id:r.id,token:r.token};
       try{sessionStorage.setItem(KEY,JSON.stringify(session.current))}catch{/* unavailable */}
       setId(r.id);
       setRoom(old=>newerSPLRoom(old,next));
     }else if(event==='spl:leave'){
       epoch.current.rotate();
       session.current=null;
       try{sessionStorage.removeItem(KEY)}catch{/* unavailable */}
       setRoom(null);setId('');
     }
   });
 }
 function act(action:Action){if(live&&own&&!locked)send('spl:act',{version:live.version,matchId:room?.matchId,action})}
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
 <header className="spl-header"><div><p className="spl-kicker">ONLINE · ROOM {room.code}</p><h1>Salt, Pepper, Lime</h1></div><div className="spl-experience-header"><InTableSettings online/><ExperienceSettings value={settings} onChange={setSettings} online/><MatchInfo limitedLog players={game.players.map(p=>({id:p.id,name:p.name,active:p.id===actor,stats:[{label:"Hand",value:p.handCount},{label:"Captured",value:p.captured},{label:"Trophies",value:p.trophies}]}))} events={matchEvents}/>{connected&&<ConnectionStatus connected error={error}/>}<ConfirmButton disabled={busy||!connected} title="Leave match?" description="Your current seat will be released according to game rules." confirmLabel="Leave room" onConfirm={()=>send('spl:leave')}>Leave room</ConfirmButton></div></header>
 {!connected&&<ConnectionStatus connected={connected} restoring busy={busy} error={error} onRetry={retryConnection}/>}
 <TurnNotice turnKey={finished?null:logScope+":"+actor+":"+game.version} eligible={own&&connected&&!locked&&!room.choosing} online name={local.name}/>
 <div className="spl-table-workspace"><SharedBoard players={game.players.map(p=>{const m=room.members.find(x=>x.id===p.id);return {id:p.id,name:p.name,title:m?.bot?`${p.name} · ${(m.level??'normal').replace(/^./,c=>c.toUpperCase())}`:p.name,count:handCount(p.id,p.handCount),captured:p.captured,trophies:p.trophies,connection:m&&!m.bot&&!m.connected?(m.takeover?'Bot takeover':'Disconnected'):undefined}})} localId={id} actor={actor} active={!locked} challenge={challenge} deckCount={dealing?room.deckCount+total-dealtCount:locked?(room.previousDeckCount??room.deckCount):room.deckCount} pileCount={game.pileCount} topClaim={game.topClaim} trophiesLeft={game.trophiesLeft} worldEnd={game.endReason==='world-end'} reveal={showReveal?reveal:undefined} stage={revealStage} revealKey={revealKey} pileKey={game.pileCount?`${game.pileCount}:${game.topClaim?.number}:${game.topClaim?.flavor}`:'empty'}/>
 </div>
    <SharedStatus title={moving?'Moving cards…':room.choosing?`${label(room.choosing)} challenges!`:showReveal?'Challenge in progress':dealing?'Dealing cards…':finished?'Match finished':actorMember?.bot?`${label(actor??'')} is thinking…`:challenge?`${label(actor??'')}: Challenge or allow`:`${label(actor??'')}'s turn`} message={moving?'Please wait…':room.choosing?'Waiting for challenge type…':showReveal?challengeMessage:dealing?`${dealtCount} / ${total} cards dealt`:game.event.text} window={game.window} challenge={challenge} playerName={label} next={!dealing&&!challenge&&!finished?`Next action: ${label(game.turnId)}${!game.topClaim?' · Open a new pile':''}`:undefined} error={isConnectionNotice(error)?"":error} timer={!locked&&!finished&&room.deadline>0?<span>Time remaining: {Math.max(0,Math.ceil((room.deadline-clock)/1000))}s</span>:undefined}/>
 <aside className="spl-control-dock" aria-label="Game controls">{showReveal&&reveal?<section className="spl-challenge-wait"><strong>Challenge in progress</strong></section>:end?<SharedResult end={end} reason={game.endReason} stats={room.stats??undefined} footer={room.host===id?<button className="spl-primary" disabled={busy||!connected} onClick={()=>send('spl:rematch')}>New match / Rematch</button>:<p>Waiting for host to start a rematch.</p>}/>:<SharedHandActions name={local.name} localId={id} hand={game.hand} count={handCount(id,local.handCount)} dealing={dealing} sort={settings.sort} selected={selected} onSelect={setSelected} canAct={canAct} challenge={challenge} claims={claims} claim={claim} onClaim={chooseClaim} onChallenge={()=>send('spl:challenge:begin',{version:game.version,matchId:room.matchId})} onAllow={()=>act({type:'ALLOW'})} onDraw={()=>act({type:'DRAW'})} onPlay={()=>{if(claim)act({type:'PLAY',cardId:selected,claim})}}/>}</aside>
 {choosing&&<SharedChallengeChoice name={local.name} onChoose={aspect=>act({type:'CHALLENGE',aspect})} disabled={disabled} error={error}/>}
 {showReveal&&revealStage<2&&<div className="spl-challenge-announcement" role="status" key={revealStage}>{challengeMessage}</div>}
 {flight&&step&&<div key={`${timeline?.version}:${step.offset}`} className={step.kind==='deal'?'spl-deal-flight':'spl-motion-flight'} style={flight} aria-hidden="true">{step.kind==='trophy'?<TrophyCard/>:flightFace?<div className="spl-motion-flipper" data-flip={step.kind==='play'?'out':'in'}><div className="spl-motion-back"><CardBack/></div><div className="spl-motion-face"><CardFace card={flightFace}/></div></div>:<CardBack/>}{step.kind==='collect'&&<span>+{step.count}</span>}</div>}
 {step?.kind==='result'&&reveal&&<SharedChallengeResult name={label(challenger)} own={challenger===id} success={success}/>}
 </main>;}
 const lobbyDisabled=busy||!connected;
 const host=room?.host===id;
 const me=room?.members.find(m=>m.id===id);
 const canStart=!!room&&room.members.length>=2&&room.members.every(m=>m.bot||(m.connected&&(m.ready||m.id===room.host)));
 return <main className="bgh-rooms spl-online">
   <header className="bgh-room-heading"><p className="bgh-eyebrow">SALT, PEPPER, LIME · ONLINE</p><h1>Online rooms</h1><ConnectionStatus connected={connected} restoring={!!room||error==='Reconnect failed; retrying'} busy={busy} error={error} onRetry={retryConnection}/></header>
   {error&&!isConnectionNotice(error)&&<RoomNotice>{error}</RoomNotice>}
   {!room?<RoomEntry name={name} onName={setName} code={code} onCode={setCode} visibility={visibility} onVisibility={setVisibility} codeLength={8} connected={connected} disabled={lobbyDisabled||!!session.current} rooms={publicRooms} turnOptions={[0,30,45,60,90,120]} onCreate={turnSeconds=>send('spl:create',{name:name.trim(),visibility,turnSeconds})} onJoin={roomCode=>send('spl:join',{code:roomCode,name:name.trim()})} extra={<>{session.current&&<button onClick={()=>{epoch.current.rotate();pending.current=false;setBusy(false);session.current=null;try{sessionStorage.removeItem(KEY)}catch{/* unavailable */}socket.current?.disconnect().connect();setError('')}}>Clear saved session</button>}</>}/>:<WaitingRoom code={room.code} roomName={room.roomName} settingsDisabled={lobbyDisabled} onSettings={host?settings=>send('spl:settings',settings):undefined} visibility={room.visibility} turnSeconds={room.turnSeconds} invitePath={"/games/salt-pepper-lime/online/"+room.code} maxSeats={6} hideEmptyNotice players={room.members.map(m=>({
   id:m.id,name:m.name,isHost:m.id===room.host,isBot:m.bot,self:m.id===id,connected:m.connected,ready:m.ready||m.id===room.host,
   role:m.bot?(m.level??"normal").replace(/^./,c=>c.toUpperCase())+" Bot":m.id===room.host?"Host":"Player",
   actions:host&&m.id!==id&&!game&&<>{m.bot?<button className="bgh-kick-button" disabled={lobbyDisabled} onClick={()=>send("spl:remove",{id:m.id})}>Remove</button>:<ConfirmButton className="bgh-kick-button" disabled={lobbyDisabled} title={"Kick "+m.name+"?"} description="This player will be removed from the room." confirmLabel="Kick" onConfirm={()=>send("spl:remove",{id:m.id})}>Kick</ConfirmButton>}</>,
 }))}>
     {game?<p>Synchronizing your seat…</p>:<><div className="bgh-room-actions">{!host&&<button disabled={lobbyDisabled||!me} onClick={()=>send('spl:ready',{ready:!me?.ready})}>{me?.ready?'Not ready':'Ready'}</button>}<ConfirmButton disabled={lobbyDisabled} title="Leave room?" description="You will leave your current seat." confirmLabel="Leave room" onConfirm={()=>send('spl:leave')}>Leave room</ConfirmButton></div>
     {host&&<><div className="bgh-room-actions"><select aria-label="Bot difficulty" value={level} onChange={e=>setLevel(e.target.value as BotLevel)}>{BOT_LEVELS.map(l=><option key={l} value={l}>{l[0].toUpperCase()+l.slice(1)}</option>)}</select><button disabled={lobbyDisabled||room.members.length>=6} onClick={()=>send('spl:bot',{level})}>Add bot</button></div><button disabled={lobbyDisabled||!canStart} onClick={()=>send('spl:start')}>Start match</button></>}</>}
   </WaitingRoom>}
 </main>;
}


