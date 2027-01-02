import {canUseHostMatchAction} from "../../ui/matchActionPolicy";
import {ConfirmButton,RoomNotice} from '../../ui/CommonDialogs';
import {MatchInfo,TurnNotice} from "../../ui/MatchExperience";
import {useMatchPreferences,presentationDuration} from "../../experience/preferences";
import {TurnClock} from "../../online/TurnClock";
import {dispatchMatchAction} from "../../online/matchController";
import {MatchResults,ResultsActions,ResultHeading,RankMark} from "../../ui/MatchResults";
import {readNickname} from "../../PlayerProfile";
import {useRailPolish,recordRailMatch,useAnimatedScores} from "./RailPolish";
import {chooseBotAction,applyBotAction,type Difficulty,type BotAction} from "./bot";
import { setup, draw, canDraw, claim, claimOptions, paymentCards, pass, trainColors, drawTickets, canDrawTickets, resolveTickets, minimumTickets, finalResults, isTicketConnected, type Card, type TrainColor } from "./engine";
import { useState, useRef, useEffect, useMemo, type CSSProperties } from "react";
import { names, coords, labelOffsets, labelLines, routes, colors, scores, geometry, WAGON_HEIGHT } from "./map";
import "./vietnam-rail.css";
import {RailLobby,type RailSeat} from "./RailLobby";
import {ConnectionStatus} from "../../online/ConnectionStatus";
import {isConnectionNotice} from "../../online/connectionStatusModel";
import {RailOnlineLobby} from "./RailOnlineLobby";
import {useRailOnline} from "./useRailOnline";
import {useScoreSequence,type DrawEvent} from "./RailEffects";
import {playGameSound as playCue} from "../../gameSound";
const playerDefaults = [["You","#39b9dd"],["Player 2","#ef6967"],["Player 3","#9bd45c"],["Player 4","#f0c44f"],["Player 5","#b78af0"]];
const shapes = routes.map((_,i)=>geometry(i));
function TrainArt({card}:{card:Card}) {
 const palette=card==="wild"?trainColors.map(c=>colors[c]):[colors[card]];
 return <svg viewBox="0 0 150 78" aria-hidden="true" className="vr-train-art">
 <rect x="1" y="1" width="148" height="76" rx="6" fill="#f0e7d3" stroke="#b39c70"/>
 <path d="M8 67H142M12 72H138" stroke="#827b69" strokeWidth="2"/>
 <path d="M22 49V32H53V49M19 31H56" fill={palette[0]} stroke="#28342f" strokeWidth="2"/>
 <rect x="28" y="36" width="17" height="10" rx="1" fill="#d9ece6" stroke="#28342f"/>
 {palette.map((c,i)=><rect key={i} x={53+i*66/palette.length} y="39" width={66/palette.length+.15} height="17" fill={c}/>)}
 <rect x="53" y="39" width="66" height="17" fill="none" stroke="#28342f" strokeWidth="1.5" rx="4"/>
 <path d="M99 39V25H112V39M96 25H115" fill={palette[palette.length-1]} stroke="#28342f" strokeWidth="2"/>
 <rect x="17" y="55" width="110" height="7" rx="2" fill="#34443c"/>
 <path d="M127 50L139 62H127Z" fill="#a98c54" stroke="#34443c"/>
 {[31,65,108].map(x=><g key={x}><circle cx={x} cy="63" r="9" fill="#29332e" stroke="#aa936b"/><circle cx={x} cy="63" r="3" fill="#e5c78a"/></g>)}
 <path d="M111 19Q122 10 132 17" fill="none" stroke="#9d9b8a" strokeWidth="3" opacity=".6"/>
 <text x="9" y="14" fill="#39423b" fontSize="10" fontWeight="bold">{card==="wild"?"★ JOKER":card.toUpperCase()}</text>
 </svg>
}
function CardBack(){return <svg className="vr-train-art" viewBox="0 0 150 78" aria-hidden="true"><rect x="1" y="1" width="148" height="76" rx="7" fill="#192f2a" stroke="#c3a56c" strokeWidth="2"/><rect x="6" y="6" width="138" height="66" rx="4" fill="none" stroke="#c3a56c"/><path d="M10 12L140 66M140 12L10 66M10 39H140" stroke="#7c7850" opacity=".3"/><circle cx="75" cy="39" r="26" fill="#223e34" stroke="#d5bb7c" strokeWidth="2"/><path d="M62 26H82V45H62ZM59 45H91V51H59ZM82 34H89V45H82" fill="#d5bb7c"/><circle cx="65" cy="51" r="4" fill="#192f2a"/><circle cx="85" cy="51" r="4" fill="#192f2a"/><text x="75" y="19" textAnchor="middle" fontSize="8" fill="#e5ce96" fontWeight="bold">RAIL AND TICKET</text><text x="75" y="65" textAnchor="middle" fontSize="8" fill="#e5ce96">TRAIN CARDS</text></svg>}
function TicketBack(){return <svg className="vr-train-art" viewBox="0 0 150 78" aria-hidden="true"><rect x="1" y="1" width="148" height="76" rx="7" fill="#763f2f" stroke="#d9bb7d" strokeWidth="2"/><rect x="6" y="6" width="138" height="66" rx="4" fill="none" stroke="#d9bb7d"/><text x="75" y="18" textAnchor="middle" fontSize="9" fill="#f6e4b8" fontWeight="bold">RAIL AND TICKET</text><path d="M44 27H106V33Q96 39 106 45V51H44V45Q54 39 44 33Z" fill="#eee0bd" stroke="#d9bb7d" strokeWidth="1.5"/><path d="M60 44L88 34" stroke="#963e30" strokeWidth="2"/><circle cx="60" cy="44" r="3.5" fill="#963e30"/><circle cx="88" cy="34" r="3.5" fill="#963e30"/><text x="75" y="64" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#f6e4b8">DESTINATION TICKETS</text></svg>}
type TicketPreviewProps={from:number;to:number;points:number;chosen?:boolean;onToggle?:()=>void;onHighlight:(active:boolean)=>void;completed?:boolean};
function TicketPreview({from,to,points,chosen,onToggle,onHighlight,completed}:TicketPreviewProps){
 const [x1,y1]=coords[from],[x2,y2]=coords[to];
 return <button type="button" className={"vr-ticket-preview"+(chosen?" chosen":"")+(completed?" is-complete":"")} aria-label={names[from]+" to "+names[to]+", "+points+" points"+(completed?", completed":"")} aria-pressed={onToggle?!!chosen:undefined} onClick={()=>{onToggle?.();onHighlight(true)}} onMouseEnter={()=>onHighlight(true)} onMouseLeave={()=>onHighlight(false)} onFocus={()=>onHighlight(true)} onBlur={()=>onHighlight(false)}>
 <span className="vr-ticket-title">{names[from]} <span>◆</span> {names[to]}</span>
 <svg className="vr-ticket-map" viewBox="100 140 1070 660" aria-hidden="true">
 <rect x="100" y="140" width="1070" height="660" fill="#e1e3d7"/>
 {routes.map(([a,b],i)=><line key={i} x1={coords[a][0]} y1={coords[a][1]} x2={coords[b][0]} y2={coords[b][1]} stroke="#a5a89d" strokeWidth="3" opacity=".58"/>)}
 {coords.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="6" fill="#8d9488"/>)}
 <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#af4631" strokeWidth="11" strokeLinecap="round"/>
 {[from,to].map(i=><g key={i}><circle cx={coords[i][0]} cy={coords[i][1]} r="19" fill="#e4ab55" stroke="#833c25" strokeWidth="5"/><circle cx={coords[i][0]} cy={coords[i][1]} r="7" fill="#fff0c3"/></g>)}
 </svg><span className="vr-ticket-points">{points}</span>{onToggle&&<span className="vr-ticket-check">{chosen?"✓":"+"}</span>}{completed&&<span className="vr-ticket-done" aria-hidden="true">✓</span>}</button>
}
function LongestRouteCard({ids,length,accent,bonus=false}:{ids:number[];length:number;accent:string;bonus?:boolean}){
 const cities=new Set(ids.flatMap(id=>[routes[id][0],routes[id][1]]));
 return <article className="vr-longest-card" aria-label={bonus?"Longest route bonus, 10 points":"Longest route, "+length+" trains"}><h3>{bonus?"LONGEST ROUTE BONUS":"LONGEST ROUTE"}</h3><svg viewBox="100 140 1070 660" aria-hidden="true"><rect x="100" y="140" width="1070" height="660" fill="#d5e3e1"/>{routes.map(([a,b],i)=><line key={i} x1={coords[a][0]} y1={coords[a][1]} x2={coords[b][0]} y2={coords[b][1]} stroke="#8fa6a4" strokeWidth="3" opacity=".48"/>)}{coords.map(([x,y],i)=><circle key={i} cx={x} cy={y} r={cities.has(i)?9:5} fill={cities.has(i)?"#a66b32":"#7e9292"}/>)}{ids.map(id=><path key={id} d={shapes[id].d} fill="none" stroke={accent} strokeWidth="10" strokeLinecap="round"/>)}<path d="M1080 180L1090 204L1116 206L1096 223L1102 248L1080 234L1058 248L1064 223L1044 206L1070 204Z" fill="#c49a52"/></svg>{bonus&&<span className="vr-longest-medallion">10<small>PTS</small></span>}</article>
}
export default function RailAndTicket({initialMode="normal"}:{initialMode?:"online"|Difficulty}){
 const [count,setCount]=useState(3);
 const [started,setStarted]=useState(false);
 const [seats,setSeats]=useState<RailSeat[]>(()=>Array.from({length:3},(_,i)=>({name:i===0?readNickname():"",level:initialMode==="online"?"normal":initialMode})));
 const [mode,setMode]=useState<"online"|Difficulty>(initialMode);
 const online=mode==="online",net=useRailOnline(online);
 const players=playerDefaults.map((p,i)=>[online?net.room?.members[i]?.name??p[0]:seats[i]?.name.trim()||(i>0?"Bot "+i:p[0]),p[1]]);
 const [botNotice,setBotNotice]=useState("");
 const [localGame,setGame]=useState(()=>setup(3));
 const game=online?net.room?.game??localGame:localGame;
 const [selected,setSelected]=useState<number|null>(null);
 const [payment,setPayment]=useState<TrainColor|null>(null);
 const [keep,setKeep]=useState<number[]>([]);
 const [ticketHover,setTicketHover]=useState<{from:number;to:number}|null>(null);
 const [flight,setFlight]=useState<{card:Card|null; x:number;y:number;dx:number;dy:number}|null>(null);
 const [localDraw,setLocalDraw]=useState<DrawEvent|null>(null),drawId=useRef(0);
 const {sound,motionSpeed}=useMatchPreferences();
 const soundRef=useRef(sound);soundRef.current=sound;
 const [flips,setFlips]=useState<number[]>([]);
 const [roundId,setRoundId]=useState(0);
 const localMatchId=useRef(Date.now().toString(36)+"-"+Math.random().toString(36).slice(2));
 const playing=online?!!net.room?.game:started;
 const matchKey=online?(net.room?.code??"")+":"+(net.room?.match??0):"local:"+localMatchId.current+":"+roundId;
 const drawEvent=online?net.room?.drawEvent:localDraw;
 const lastDraw=useRef<{match:string;id:number}>({match:"",id:0});
 const previousMarket=useRef<{match:string;cards:(Card|null)[]}>({match:"",cards:[]});
 const busy=useRef(false);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const handRef=useRef<HTMLElement>(null);
 const deckRef=useRef<HTMLButtonElement>(null);
 const rootRef=useRef<HTMLElement>(null);
 const [availableHeight,setAvailableHeight]=useState(720);
 useEffect(()=>{const measure=()=>{const top=rootRef.current?.getBoundingClientRect().top??0;setAvailableHeight(Math.max(320,window.innerHeight-Math.max(0,top)-16))};measure();window.addEventListener('resize',measure);return ()=>window.removeEventListener('resize',measure)},[started,online,!!net.room?.game]);
 const [cardSize,setCardSize]=useState({width:175,height:91});
 useEffect(()=>{
  const el=deckRef.current;if(!el)return;
  const measure=()=>{const width=el.offsetWidth,height=el.offsetHeight;if(width>=60&&height>=30)setCardSize(prev=>prev.width===width&&prev.height===height?prev:{width,height})};
  measure();const observer=new ResizeObserver(measure);observer.observe(el);return ()=>observer.disconnect();
 },[started,online,!!net.room?.game]);
 const cardSizing={"--vr-screen-height":availableHeight+"px","--vr-ticket-width":cardSize.width+"px","--vr-ticket-height":cardSize.height+"px"} as CSSProperties;
 useEffect(()=>()=>{if(timer.current!==null)clearTimeout(timer.current)},[]);
 const active=game.active;
 const botTurn=!game.ended&&(online?active!==net.room?.seat:active!==0);
 const visiblePlayer=online?net.room?.seat??0:0;
 const polish=useRailPolish(game,matchKey,visiblePlayer,playing,drawEvent);
 const opening=game.initialRemaining>0;
 const openingReady=game.initialReady?.[visiblePlayer]??false;
 const hidden=game.ended||botTurn||opening||(online&&(!net.connected||net.busy));
 const canChooseTickets=opening?!openingReady&&(!online||net.connected&&!net.busy):!hidden;
 const ownOffer=opening&&!online?game.initialOffers?.[visiblePlayer]??[]:game.pendingTickets;
 const flightTimeout=useRef<number|undefined>(undefined),flipTimeout=useRef<number|undefined>(undefined);
 const marketKey=JSON.stringify(game.market);
 const eventId=drawEvent?.id??0;
 useEffect(()=>{window.clearTimeout(flightTimeout.current);window.clearTimeout(flipTimeout.current);setFlight(null);setFlips([]);lastDraw.current={match:"",id:0};previousMarket.current={match:"",cards:[]};return()=>{window.clearTimeout(flightTimeout.current);window.clearTimeout(flipTimeout.current)}},[playing,matchKey]);
 useEffect(()=>{if(!playing)return;const cards=JSON.parse(marketKey) as (Card|null)[];const prior=previousMarket.current;previousMarket.current={match:matchKey,cards};if(prior.match!==matchKey){lastDraw.current={match:matchKey,id:eventId};return}
 const fresh=!!drawEvent&&eventId>lastDraw.current.id;
 const changed=cards.flatMap((c,i)=>c&&c!==prior.cards[i]?[i]:[]);
 if(fresh&&drawEvent.index!==null&&cards[drawEvent.index])changed.push(drawEvent.index);
 if(changed.length){if(soundRef.current)playCue("flip");window.clearTimeout(flipTimeout.current);setFlips([...new Set(changed)]);flipTimeout.current=window.setTimeout(()=>setFlips([]),presentationDuration(560))}
 if(!fresh)return;if(soundRef.current)playCue("draw");lastDraw.current={match:matchKey,id:eventId};const root=rootRef.current;if(!root)return;
 const source=root.querySelector<HTMLElement>(`[data-draw-index="${drawEvent.index===null?"deck":drawEvent.index}"]`),target=drawEvent.player===visiblePlayer?handRef.current:root.querySelector<HTMLElement>(`[data-player-seat="${drawEvent.player}"]`);
 if(!source||!target)return;const a=source.getBoundingClientRect(),b=target.getBoundingClientRect();window.clearTimeout(flightTimeout.current);setFlight({card:drawEvent.card,x:a.left,y:a.top,dx:b.left+b.width/2-a.left-60,dy:b.top+b.height/2-a.top-25});flightTimeout.current=window.setTimeout(()=>setFlight(null),presentationDuration(450));
 },[playing,matchKey,marketKey,eventId,drawEvent,visiblePlayer]);
 useEffect(()=>{if(!started||mode==="online"||!botTurn)return;const id=setTimeout(()=>{const action=chooseBotAction(game,seats[active]?.level??mode);if(!action){setBotNotice("Bot has no legal action");return}const next=applyBotAction(game,action);if(next!==game&&action.kind==="draw")setLocalDraw({id:++drawId.current,player:active,index:action.index,card:action.index===null?null:game.market[action.index]});if(next===game){setBotNotice("Bot has no legal action");return}setGame(next);setKeep([]);setSelected(null);setPayment(null);setTicketHover(null);setBotNotice("");},650);return ()=>clearTimeout(id)},[game,mode,botTurn,started,seats,active]);
 const results=useMemo(()=>online?net.room?.result??[]:game.ended?finalResults(game):[],[game,online,net.room?.result]);
 const [showResults,setShowResults]=useState(true);
 const [trailPlayer,setTrailPlayer]=useState<number|null>(null);
 const sequence=useScoreSequence(game,results,matchKey);
 const lastClaimSound=useRef({match:"",count:0});
 const claimedCount=Object.keys(game.owners).length;
 useEffect(()=>{const prior=lastClaimSound.current;lastClaimSound.current={match:matchKey,count:claimedCount};if(playing&&prior.match===matchKey&&claimedCount>prior.count&&soundRef.current)playCue("play")},[playing,matchKey,claimedCount]);
 const lastScoreSound=useRef("");
 useEffect(()=>{if(!game.ended||!results.length)return;const id=matchKey+":"+sequence.index+":"+sequence.running;if(lastScoreSound.current===id)return;lastScoreSound.current=id;if(soundRef.current)playCue(!sequence.running||sequence.current?.kind==="bonus"||sequence.current?.kind==="ticket"&&sequence.current.points>0?"trophy":sequence.current?.kind==="ticket"?"flip":"play")},[matchKey,game.ended,results.length,sequence.index,sequence.running,sequence.current]);
 const trailIds=new Set(sequence.running?sequence.current?.routeIds??[]:results.find(r=>r.player===trailPlayer)?.longest.routeIds??[]);
 const highlightedTicket=sequence.running?sequence.current?.target:ticketHover;
 useEffect(()=>{if(game.ended)setShowResults(true)},[game.ended,matchKey]);
 useEffect(()=>{if(!playing||!game.ended)return;const result=results.find(r=>r.player===visiblePlayer);if(result)recordRailMatch(matchKey+":"+visiblePlayer,online?"Online":"Local",result,online?net.room?.members.filter(m=>m.bot).map(m=>m.level??"normal")??[]:seats.slice(1).map(s=>s.level))},[playing,game.ended,sequence.running,results,visiblePlayer,matchKey,online,net.room?.members,seats]);
 const winner=results.filter(r=>r.rank===1);
 const scoreTargets=game.players.map((p,i)=>sequence.running?(sequence.totals.find(r=>r.player===i)?.total??p.score):results.find(r=>r.player===i)?.total??p.score);
 const animatedScores=useAnimatedScores(scoreTargets,matchKey);
 const displayScore=(i:number)=>animatedScores[i]??scoreTargets[i];
 const ticketPanelOpen=!game.ended||sequence.running;
 const owner=(i:number)=>game.owners[i];
 const [hoverRoute,setHoverRoute]=useState<number|null>(null);
 const previewRoute=hoverRoute===null?null:routes[hoverRoute];
 const chosen=selected===null?null:routes[selected];
 const options=hidden||selected===null?[]:claimOptions(game,selected);
 const chosenColor=payment&&options.includes(payment)?payment:options[0];
 const paymentPreview=!hidden&&chosen&&chosenColor?paymentCards(game.players[active].hand,chosenColor,chosen[2]):null;
 const canClaim=!hidden&&selected!==null&&chosenColor!==undefined&&paymentPreview!==null;

 function restart(n:number){if(online){net.request("rematch");return}setRoundId(n=>n+1);setLocalDraw(null);setFlips([]);setBotNotice("");setShowResults(true);setTrailPlayer(null);if(timer.current!==null)clearTimeout(timer.current);busy.current=false;setFlight(null);setKeep([]);setTicketHover(null);setCount(n);setGame(setup(n));setSelected(null);setPayment(null)}
 function perform(action:BotAction,next:()=>typeof game){dispatchMatchAction<BotAction>(online?{mode:"online",send:net.action}:{mode:"local",apply:()=>apply(next())},action);if(online){setKeep([]);setSelected(null);setPayment(null)}}
 function apply(next:typeof game){if(next===game)return;if(next.ended)setShowResults(true);setKeep([]);setTicketHover(null);setGame(next);if(next.active!==active||next.ended){setSelected(null);setPayment(null)}}
 function drawAnimated(index:number|null){
 if(busy.current||hidden||!canDraw(game,index))return;
 if(online){net.action({kind:"draw",index});return}
 const next=draw(game,index);if(next===game)return;
 setLocalDraw({id:++drawId.current,player:active,index,card:index===null?null:game.market[index]});apply(next);
 }
 function startLocal(){setMode("normal");restart(seats.length);setStarted(true)}
 function backToLobby(){if(timer.current!==null)clearTimeout(timer.current);timer.current=null;busy.current=false;setFlight(null);setStarted(false)}
 function select(i:number){if(hidden)return;setSelected(i);setPayment(null)}
 if(online&&!net.room?.game)return <RailOnlineLobby net={net}/>;
 if(!online&&!started)return <RailLobby seats={seats} setSeats={setSeats} onStart={startLocal}/>;
 return <main ref={rootRef} className={"vr-prototype"+(online?" vr-prototype--online":"")} style={{...cardSizing,"--bgh-motion-speed":motionSpeed} as CSSProperties}>
 <header className="vr-header"><div className="vr-title-group"><small>BOARDGAME HUB</small><h1>Rail and Ticket</h1>{online&&<span className="vr-online-status" role="status">{net.room&&"Room "+net.room.code}</span>}{online&&net.connected&&<ConnectionStatus connected error={net.error}/>}{online&&<TurnClock room={net.room}/>}</div><div><MatchInfo players={game.players.map((q,i)=>({id:String(i),name:players[i][0],active:!opening&&!game.ended&&active===i,stats:[{label:"Points",value:results.find(r=>r.player===i)?.total??q.score},{label:"Trains",value:q.trains},{label:"Train cards",value:q.hand.length},{label:"Tickets",value:q.tickets.length},{label:"Claimed routes",value:Object.values(game.owners).filter(v=>v===i).length}],details:<div className="bgh-match-items">{Object.entries(game.owners).filter(([,v])=>v===i).map(([id])=>{const [a,b,n]=routes[Number(id)];return <span key={id}>{names[a]} – {names[b]} · {n}</span>})}</div>}))} events={(online?net.room?.history??[]:polish.log).map(l=>({id:l.id,player:players[l.player]?.[0],text:l.text}))}/><a href="#/">Game library</a>{!online&&<button onClick={backToLobby}>Back to lobby</button>}{online&&net.room&&<ConfirmButton disabled={!net.connected||net.busy} title="Leave match?" description="You will leave your current seat." confirmLabel="Leave room" onConfirm={()=>net.request("leave")}>Leave room</ConfirmButton>}</div></header>
 {online&&!net.connected&&<ConnectionStatus connected={net.connected} restoring={!!net.room||net.busy} busy={net.busy} error={net.error} onRetry={net.retry}/>}
 {online&&net.error&&!isConnectionNotice(net.error)&&<RoomNotice>{net.error}</RoomNotice>}
 <div className={"vr-layout"+(ticketPanelOpen?" vr-layout--tickets":"")}><div className="vr-map"><svg viewBox="140 170 995 610" aria-label="Rail and Ticket prototype board">
 <defs><linearGradient id="vr-paper" x2="0" y2="1"><stop stopColor="#f3eee1"/><stop offset="1" stopColor="#e5decb"/></linearGradient></defs>
 <rect x="140" y="170" width="995" height="610" fill="#715038"/><rect x="144" y="174" width="987" height="602" rx="3" fill="url(#vr-paper)" stroke="#bfa780" strokeWidth="2"/>
 {routes.map(([a,b,n,c],i)=>{const s=shapes[i],p=owner(i),fill=p===undefined?colors[c]:players[p][1];return <g key={i} className={"vr-route"+(i===selected?" selected":"")+(trailIds.has(i)?" vr-longest-highlight":"")+(polish.placed.includes(i)?" vr-new-route":"")} tabIndex={0} role="button" aria-label={names[a]+" – "+names[b]+", "+n+" spaces"} onMouseEnter={()=>setHoverRoute(i)} onMouseLeave={()=>setHoverRoute(null)} onFocus={()=>setHoverRoute(i)} onBlur={()=>setHoverRoute(null)} onClick={()=>select(i)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();select(i)}}}>
 <title>{names[a]} – {names[b]} · {n} · +{scores[n]}</title><path d={s.d} fill="none" stroke="transparent" strokeWidth="1" pointerEvents="none"/><path d={s.d} fill="none" stroke="#82796a" strokeOpacity=".25" pointerEvents="none"/>
 {polish.placed.includes(i)&&<text className="vr-route-score-pop" x={s.cars[Math.floor(s.cars.length/2)].x} y={s.cars[Math.floor(s.cars.length/2)].y-12} textAnchor="middle">+{scores[n]}</text>}{s.cars.map((car,k)=><g key={k} style={{"--wagon-delay":`${k*100}ms`} as CSSProperties} transform={`translate(${car.x} ${car.y}) rotate(${car.angle}) scale(${p===undefined?1:1.12} ${p===undefined?1:1.35})`}>{p!==undefined&&<rect x={-car.w/2} y={-WAGON_HEIGHT/2+1.1} width={car.w} height={WAGON_HEIGHT} rx="1.7" fill="#202820" opacity=".42" pointerEvents="none"/>}<rect className="vr-slot" x={-car.w/2} y={-WAGON_HEIGHT/2} width={car.w} height={WAGON_HEIGHT} rx="1.5" fill={fill} stroke={p===undefined?"#756d60":"#26342d"} strokeWidth={p===undefined?.8:1.1}/>{p!==undefined&&<><rect x={-car.w*.39} y="-2.3" width={car.w*.78} height="2.5" rx="1" fill="#fff" opacity=".65"/><circle cx={-car.w*.26} cy="2" r=".8" fill="#18252b"/><circle cx={car.w*.26} cy="2" r=".8" fill="#18252b"/></>}</g>)}</g>})}
 {coords.map(([x,y],i)=><g key={i} className={"vr-city"+(highlightedTicket&&(highlightedTicket.from===i||highlightedTicket.to===i)?" is-ticket-target":"")}>{highlightedTicket&&(highlightedTicket.from===i||highlightedTicket.to===i)&&<><circle cx={x} cy={y} r="17" fill="#edbd52" opacity=".48"/><circle cx={x} cy={y} r="12" fill="none" stroke="#b13b24" strokeWidth="3"/></>}<circle cx={x} cy={y} r="7" fill="#a66835" stroke="#fff2c9" strokeWidth="1.4"/><circle cx={x} cy={y} r="2" fill="#f3d48d"/><text textAnchor="middle" aria-label={names[i]}>{labelLines[i].map((line,j)=><tspan key={j} x={x+labelOffsets[i][0]} y={y+labelOffsets[i][1]+4+(j-(labelLines[i].length-1)/2)*12}>{line}</tspan>)}</text></g>)}
<g transform="translate(158 689)" aria-label="Route scoring" pointerEvents="none"><rect width="174" height="76" rx="5" fill="#eee6d2" stroke="#b59b70"/><text x="8" y="13" fontSize="10" fontWeight="bold" fill="#624b35">ROUTE SCORING</text>{scores.slice(1).map((score,i)=><g key={i} transform={`translate(${8+(i%2)*85} ${24+Math.floor(i/2)*17})`}>{Array.from({length:i+1},(_,k)=><rect key={k} x={k*8} y="0" width="6" height="5" rx="1" fill="#8e928a" stroke="#6f746c" strokeWidth=".5"/>)}<text x="72" y="6" textAnchor="end" fontSize="10" fontWeight="bold" fill="#624b35">+{score}</text></g>)}</g> </svg></div><div className="vr-right-zone"><section className="vr-draw-column" aria-label="Train card supply"><button ref={deckRef} data-draw-index="deck" className="vr-draw-card vr-deck" disabled={hidden||!canDraw(game,null)} onClick={()=>drawAnimated(null)} aria-label="Draw blind train card"><CardBack/><span>DECK · {game.deck.length}</span></button>{Array.from({length:5},(_,i)=>{const c=game.market[i];return c?<button key={i} data-draw-index={i} className="vr-draw-card" disabled={hidden||!canDraw(game,i)} onClick={()=>drawAnimated(i)} aria-label={"Draw "+c}><div className={"vr-market-flip"+(flips.includes(i)?" vr-market-flipping":"")}><div className="vr-market-back"><CardBack/></div><div className="vr-market-front"><TrainArt card={c}/></div></div></button>:<div key={i} className="vr-draw-empty"/>})}<button className="vr-draw-card vr-deck vr-ticket-deck" disabled={hidden||!canDrawTickets(game)} onClick={()=>{perform({kind:"tickets"},()=>drawTickets(game))}} aria-label={"Draw destination tickets, "+game.ticketDeck.length+" remaining"}><TicketBack/><span>TICKETS · {game.ticketDeck.length}</span></button></section><aside className="vr-side"><section><h2>{opening?"CHOOSE STARTING TICKETS":game.ended?"FINAL SCORES":botTurn?players[active][0].toUpperCase()+" · "+(online?"TURN":"THINKING"):players[active][0].toUpperCase()+" · YOUR TURN"}</h2>{game.players.map((p,i)=><div key={i} data-player-seat={i} className={"vr-player"+(!opening&&!game.ended&&i===active?" active":"")}><i style={{background:players[i][1]}}/><span className="vr-player-name">{players[i][0]}{online&&net.room?.members[i]?.takeover?" · Normal Bot":""}<small>{opening?(game.initialReady?.[i]?"✓ Ready":"Choosing tickets…"):p.hand.length+" cards · "+p.tickets.length+" tickets"}{!online&&i>0?" · "+(seats[i]?.level??mode):""}</small></span><strong title="Trains remaining" style={{color:players[i][1]}}>{p.trains}</strong><b title="Score">{displayScore(i)} pts</b></div>)}{botNotice&&<p role="status">{botNotice}</p>}{game.finalTurns!==null&&!game.ended&&<div className="vr-final-round" role="status"><strong>FINAL ROUND</strong><span>{game.finalTrigger!==undefined?players[game.finalTrigger][0]+" · "+game.players[game.finalTrigger].trains+" trains left":""}</span><b>{game.finalTurns} turns remaining</b></div>}{game.ended&&!sequence.running&&<button className="vr-primary" onClick={()=>setShowResults(true)}>Final results</button>}</section>
 <section className="vr-selected-route-panel"><h2>SELECTED ROUTE</h2>{chosen&&selected!==null?<div className="vr-route-card"><strong className="vr-route-name">{names[chosen[0]]} – {names[chosen[1]]}</strong><div className="vr-route-visual"><span className="vr-route-slots" aria-label={chosen[2]+" train spaces"}>{Array.from({length:chosen[2]},(_,i)=><i key={i} style={{background:owner(selected)===undefined?colors[chosen[3]]:players[owner(selected)!][1]}}/>)}</span><b>+{scores[chosen[2]]}</b></div>{owner(selected)!==undefined&&<small>{players[owner(selected)!][0]}</small>}{!hidden&&options.length>1&&<div className="vr-payment-colors" role="group" aria-label="Payment color">{options.map(c=><button type="button" key={c} aria-label={c} aria-pressed={chosenColor===c} className={chosenColor===c?"active":""} onClick={()=>setPayment(c)} style={{background:colors[c]}}/>)}</div>}{!hidden&&paymentPreview&&<div className="vr-payment-preview" aria-label="Cards to spend">{paymentPreview.map((c,i)=><span key={i} title={c}><TrainArt card={c}/></span>)}</div>}</div>:<p>{previewRoute?names[previewRoute[0]]+" – "+names[previewRoute[1]]+" · "+previewRoute[2]+" cards · +"+scores[previewRoute[2]]+" pts":"Choose a route on the map."}</p>}<button className="vr-primary" disabled={!canClaim} onClick={()=>{if(canClaim&&selected!==null&&chosenColor)perform({kind:"claim",route:selected,color:chosenColor},()=>claim(game,selected,chosenColor))}}>Place trains</button>{!hidden&&!game.ended&&!game.pendingTickets.length&&!canDrawTickets(game)&&!canDraw(game,null)&&!game.market.some((_,i)=>canDraw(game,i))&&!routes.some((_,i)=>claimOptions(game,i).length>0)&&<button className="vr-full" onClick={()=>perform({kind:"pass"},()=>pass(game))}>Pass</button>}</section>
 <section className="vr-action-log" hidden={game.ended}><h2>ACTION HISTORY</h2><div>{(online?net.room?.history??[]:polish.log).slice(0,25).map(l=><p key={l.id}><strong style={{color:players[l.player]?.[1]}}>{players[l.player]?.[0]}</strong> {l.text}</p>)}</div></section>
 <section className="vr-ticket-summary" hidden={game.ended}><h2>MY DESTINATION TICKETS{!game.ended&&" · "+game.players[visiblePlayer].tickets.length}</h2>{!game.ended&&<div className="vr-ticket-summary-list">{game.players[visiblePlayer].tickets.map(t=><button type="button" key={t.id} className={isTicketConnected(game,visiblePlayer,t)?"is-complete":""} onClick={()=>setTicketHover({from:t.from,to:t.to})} onMouseEnter={()=>setTicketHover({from:t.from,to:t.to})} onMouseLeave={()=>setTicketHover(null)} onFocus={()=>setTicketHover({from:t.from,to:t.to})} onBlur={()=>setTicketHover(null)}><span>{names[t.from]} – {names[t.to]}</span><b>{isTicketConnected(game,visiblePlayer,t)?"✓ ":""}{t.points}</b></button>)}</div>}</section></aside> {ownOffer.length>0&&canChooseTickets&&<section className="vr-ticket-panel vr-pending-popup vr-docked-tickets" role="region" aria-label="Choose destination tickets"><div className="vr-ticket-panel-head"><div><h2>{game.initialRemaining>0?"Starting destination tickets":"Choose destination tickets"}</h2><p>Keep at least {(opening?2:minimumTickets(game))} · {keep.length} selected</p></div><button className="vr-primary" disabled={keep.length<(opening?2:minimumTickets(game))} onClick={()=>perform({kind:"keep",ids:keep},()=>resolveTickets(game,keep))}>Keep {keep.length} tickets</button></div><div className="vr-ticket-grid">{ownOffer.map(t=><TicketPreview key={t.id} {...t} chosen={keep.includes(t.id)} onToggle={()=>setKeep(k=>k.includes(t.id)?k.filter(x=>x!==t.id):[...k,t.id])} onHighlight={on=>setTicketHover(on?{from:t.from,to:t.to}:null)}/>)}</div></section>} {!game.ended&&(!opening&&(botTurn||!game.pendingTickets.length)||opening&&openingReady)&&<section className="vr-ticket-panel vr-owned-popup vr-docked-tickets" role="region" aria-label="My destination tickets"><div className="vr-ticket-panel-head"><h2>My destination tickets</h2></div><div className="vr-ticket-list">{game.players[visiblePlayer].tickets.map(t=><TicketPreview key={t.id} {...t} completed={isTicketConnected(game,visiblePlayer,t)} onHighlight={on=>setTicketHover(on?{from:t.from,to:t.to}:null)}/>)}</div>{!game.players[visiblePlayer].tickets.length&&<p>No tickets kept yet.</p>}</section>}{sequence.running&&sequence.current&&<section className="vr-ticket-panel vr-docked-tickets vr-score-sequence" role="status"><div className="vr-score-kicker">{sequence.current.kind==="trail"?"LONGEST ROUTE":"FINAL SCORING"}</div><strong style={{color:players[sequence.current.player][1]}}>{players[sequence.current.player][0]}</strong><div className="vr-scoring-ticket" key={sequence.current.player+":"+sequence.current.kind+(sequence.current.kind==="ticket"?":"+sequence.index:"")}>{sequence.current.kind==="ticket"&&sequence.current.target?<TicketPreview {...sequence.current.target} points={Math.abs(sequence.current.points)} completed={sequence.current.points>0} onHighlight={()=>{}}/>:<LongestRouteCard ids={sequence.current.kind==="trail"?sequence.current.routeIds??[]:results.find(r=>r.player===sequence.current?.player)?.longest.routeIds??[]} length={sequence.current.length??0} accent={players[sequence.current.player][1]} bonus={sequence.current.kind==="bonus"}/>}</div><b key={sequence.index} className={sequence.current.points<0?"vr-negative":"vr-positive"}>{sequence.current.kind==="trail"?sequence.current.length+" trains":(sequence.current.points>0?"+":"")+sequence.current.points+" pts"}</b><small>{sequence.current.kind==="ticket"?(sequence.current.points>0?"Completed":"Incomplete"):sequence.current.kind==="bonus"?"Longest route bonus":""}</small><span className="vr-score-progress">{sequence.index+1} / {sequence.steps.length}</span><button onClick={sequence.skip}>Skip animation</button></section>}</div></div>

 <section className="vr-hand" ref={handRef}><h2>YOUR HAND</h2>{game.ended?<p>Game ended. See final scores.</p>:<div className="vr-hand-row">{([...trainColors,"wild"] as Card[]).map(c=>{const n=game.players[visiblePlayer].hand.filter(x=>x===c).length;return <div key={c} className="vr-hand-card" data-empty={n===0}><TrainArt card={c}/><strong>{n}</strong></div>})}</div>}</section>


 {game.ended&&!sequence.running&&showResults&&<div className="vr-results-overlay"><MatchResults className="vr-results" modal label="Final results"><ResultHeading winners={winner.map(r=>players[r.player][0])}/><div className="vr-results-table-wrap"><table><thead><tr><th>Player</th><th>Routes</th><th>Tickets ✓</th><th>Tickets ✕</th><th>Longest</th><th>Bonus</th><th>Total</th></tr></thead><tbody>{results.map(r=><tr key={r.player} className={r.rank===1?"winner":""}><td><RankMark rank={r.rank}/><i style={{background:players[r.player][1]}}/>{players[r.player][0]}</td><td>{r.routePoints}</td><td className="vr-positive">+{r.completedPoints}<small>{r.completedCount} tickets</small></td><td className="vr-negative">−{r.failedPoints}<small>{r.failedCount} tickets</small></td><td><button className="vr-trail-button" onClick={()=>{setTrailPlayer(r.player);setShowResults(false)}}>{r.longest.length} 🚂</button></td><td className="vr-positive">+{r.bonus}</td><td><strong>{r.total}</strong></td></tr>)}</tbody></table></div><ResultsActions className="vr-results-actions" onViewBoard={()=>setShowResults(false)} replayClass="vr-primary" replayDisabled={online&&!canUseHostMatchAction({hostId:net.room?.host,selfId:net.room?.members[net.room.seat]?.id,connected:net.connected,busy:net.busy})} onPlayAgain={()=>restart(count)}/></MatchResults></div>}
 {game.ended&&!showResults&&trailPlayer!==null&&<button className="vr-clear-trail" onClick={()=>setTrailPlayer(null)}>Clear route highlight</button>}
 {opening&&openingReady&&<div className="vr-opening-wait" role="status">Tickets confirmed · Waiting for {game.initialRemaining} player{game.initialRemaining===1?"":"s"}</div>}
 {polish.notice&&!game.ended&&<div className="vr-polish-notice" role="status">{polish.notice.text}</div>}
 <TurnNotice turnKey={playing&&!opening&&!game.ended?matchKey+":"+active:null} eligible={!botTurn&&(!online||net.connected)} online={online} name={players[active]?.[0]}/>

 {flight&&<div className="vr-flight" style={{left:flight.x,top:flight.y,transform:`translate(${flight.dx}px,${flight.dy}px)`}}>{flight.card?<TrainArt card={flight.card}/>:<CardBack/>}</div>}
 </main>
}

