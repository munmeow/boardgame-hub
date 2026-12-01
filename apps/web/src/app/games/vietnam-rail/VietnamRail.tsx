import {botStep,difficulties,type Difficulty,type BotAction} from "./bot";
import { setup, draw, canDraw, claim, claimOptions, paymentCards, pass, trainColors, drawTickets, canDrawTickets, resolveTickets, minimumTickets, finalResults, isTicketConnected, type Card, type TrainColor } from "./engine";
import { useState, useRef, useEffect, useMemo, type CSSProperties } from "react";
import { names, coords, labelOffsets, labelLines, routes, colors, scores, geometry, WAGON_HEIGHT } from "./map";
import "./vietnam-rail.css";
import {RailLobby,type RailSeat} from "./RailLobby";
import {useRailOnline} from "./useRailOnline";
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
export default function RailAndTicket({initialMode="normal"}:{initialMode?:"local"|"online"|Difficulty}){
 const [count,setCount]=useState(3);
 const [started,setStarted]=useState(false);
 const [seats,setSeats]=useState<RailSeat[]>(()=>Array.from({length:3},()=>({name:"",level:initialMode==="online"||initialMode==="local"?"normal":initialMode})));
 const [local,setLocal]=useState(initialMode==="local");
 const [mode,setMode]=useState<"local"|"online"|Difficulty>(initialMode);
 const online=mode==="online",net=useRailOnline(online);
 const [onlineName,setOnlineName]=useState(""),[onlineCode,setOnlineCode]=useState(""),[onlineLevel,setOnlineLevel]=useState<Difficulty>("normal");
 const players=playerDefaults.map((p,i)=>[online?net.room?.members[i]?.name??p[0]:seats[i]?.name.trim()||(i>0&&mode!=="local"?"Bot "+i:p[0]),p[1]]);
 const [botNotice,setBotNotice]=useState("");
 const [localGame,setGame]=useState(()=>setup(3));
 const game=online?net.room?.game??localGame:localGame;
 const [selected,setSelected]=useState<number|null>(null);
 const [payment,setPayment]=useState<TrainColor|null>(null);
 const [handoff,setHandoff]=useState(false);
 const [keep,setKeep]=useState<number[]>([]);
 const [ticketHover,setTicketHover]=useState<{from:number;to:number}|null>(null);
 const [flight,setFlight]=useState<{card:Card|null; x:number;y:number;dx:number;dy:number}|null>(null);
 const busy=useRef(false);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const handRef=useRef<HTMLElement>(null);
 const deckRef=useRef<HTMLButtonElement>(null);
 const rootRef=useRef<HTMLElement>(null);
 const [availableHeight,setAvailableHeight]=useState(720);
 useEffect(()=>{const measure=()=>{const top=rootRef.current?.getBoundingClientRect().top??0;setAvailableHeight(Math.max(320,window.innerHeight-Math.max(0,top)-16))};measure();window.addEventListener('resize',measure);return ()=>window.removeEventListener('resize',measure)},[started,online,net.room?.game]);
 const [cardSize,setCardSize]=useState({width:175,height:91});
 useEffect(()=>{
  const el=deckRef.current;if(!el)return;
  const measure=()=>{const width=el.offsetWidth,height=el.offsetHeight;if(width>0&&height>0)setCardSize(prev=>prev.width===width&&prev.height===height?prev:{width,height})};
  measure();const observer=new ResizeObserver(measure);observer.observe(el);return ()=>observer.disconnect();
 },[started,online,!!net.room?.game]);
 const cardSizing={"--vr-screen-height":availableHeight+"px","--vr-ticket-width":cardSize.width+"px","--vr-ticket-height":cardSize.height+"px"} as CSSProperties;
 useEffect(()=>()=>{if(timer.current!==null)clearTimeout(timer.current)},[]);
 const active=game.active;
 const botTurn=!game.ended&&(online?active!==net.room?.seat:mode!=="local"&&active!==0);
 const visiblePlayer=online?net.room?.seat??0:mode==="local"?active:0;
 const hidden=handoff||botTurn||(online&&(!net.connected||net.busy));
 useEffect(()=>{if(!started||mode==="local"||mode==="online"||!botTurn)return;const id=setTimeout(()=>{const next=botStep(game,seats[active]?.level??mode);if(next===game){setBotNotice("Bot has no legal action");return}setGame(next);setKeep([]);setSelected(null);setPayment(null);setTicketHover(null);setHandoff(false);setBotNotice("");},650);return ()=>clearTimeout(id)},[game,mode,botTurn,started,seats,active]);
 const results=useMemo(()=>online?net.room?.result??[]:game.ended?finalResults(game):[],[game,online,net.room?.result]);
 const [showResults,setShowResults]=useState(true);
 const [trailPlayer,setTrailPlayer]=useState<number|null>(null);
 const trailIds=new Set(results.find(r=>r.player===trailPlayer)?.longest.routeIds??[]);
 const winner=results.filter(r=>r.rank===1);
 const displayScore=(i:number)=>results.find(r=>r.player===i)?.total??game.players[i].score;
 const ticketPanelOpen=!handoff;
 const owner=(i:number)=>game.owners[i];
 const chosen=selected===null?null:routes[selected];
 const options=hidden||selected===null?[]:claimOptions(game,selected);
 const chosenColor=payment&&options.includes(payment)?payment:options[0];
 const paymentPreview=!hidden&&chosen&&chosenColor?paymentCards(game.players[active].hand,chosenColor,chosen[2]):null;
 const canClaim=!flight&&!hidden&&selected!==null&&chosenColor!==undefined&&paymentPreview!==null;

 function restart(n:number){if(online){net.request("rematch");return}setBotNotice("");setShowResults(true);setTrailPlayer(null);if(timer.current!==null)clearTimeout(timer.current);busy.current=false;setFlight(null);setKeep([]);setTicketHover(null);setCount(n);setGame(setup(n));setSelected(null);setPayment(null);setHandoff(false)}
 function perform(action:BotAction,next:()=>typeof game){if(online){net.action(action);setKeep([]);setSelected(null);setPayment(null);return}apply(next())}
 function apply(next:typeof game){if(next===game)return;if(next.ended)setShowResults(true);setKeep([]);setTicketHover(null);setGame(next);if(next.active!==active||next.ended){setSelected(null);setPayment(null);setHandoff(mode==="local"&&!next.ended)}}
 function drawAnimated(index:number|null,element:HTMLElement){
 if(busy.current||hidden||!canDraw(game,index))return;
 if(online){net.action({kind:"draw",index});return}
 const next=draw(game,index);if(next===game)return;
 const r=element.getBoundingClientRect(),h=handRef.current?.getBoundingClientRect();
 busy.current=true;setFlight({card:index===null?null:game.market[index],x:r.left,y:r.top,dx:(h?h.left+20:r.left)-r.left,dy:(h?h.top:r.top+100)-r.top});
 timer.current=setTimeout(()=>{setFlight(null);busy.current=false;timer.current=null;apply(next)},340);
 }
 function startLocal(){setMode(local?"local":"normal");restart(seats.length);setStarted(true)}
 function backToLobby(){if(timer.current!==null)clearTimeout(timer.current);timer.current=null;busy.current=false;setFlight(null);setStarted(false)}
 function select(i:number){if(hidden)return;setSelected(i);setPayment(null)}
 if(!online&&!started)return <RailLobby seats={seats} setSeats={setSeats} local={local} setLocal={setLocal} onStart={startLocal}/>;
 return <main ref={rootRef} className="vr-prototype" style={cardSizing}>
 <header className="vr-header"><div><small>BOARDGAME HUB</small><h1>Rail and Ticket</h1></div><div><a href="#/">Game library</a>{!online&&<button onClick={backToLobby}>Back to lobby</button>}{online&&net.room&&<button disabled={!net.connected||net.busy} onClick={()=>net.request("leave")}>Leave room</button>}</div></header>
 {online&&<div role="status" className="vr-online-status">{net.connected?"Connected":"Disconnected"} {net.room&&" · Room "+net.room.code} {net.error}</div>}
 {online&&!net.room?.game?<section className="vr-online-lobby">{!net.room?<><h2>Online multiplayer</h2><input value={onlineName} maxLength={24} placeholder="Your name" onChange={e=>setOnlineName(e.target.value)}/><button disabled={!net.connected||net.busy||!onlineName.trim()} onClick={()=>net.request("create",{name:onlineName})}>Create room</button><input value={onlineCode} placeholder="Room code" onChange={e=>setOnlineCode(e.target.value.toUpperCase())}/><button disabled={!net.connected||net.busy||!onlineName.trim()||!onlineCode.trim()} onClick={()=>net.request("join",{name:onlineName,code:onlineCode})}>Join room</button></>:<><h2>Room {net.room.code}</h2>{net.room.members.map(m=><div key={m.id}>{m.name} · {m.connected?"Connected":"Offline"} · {m.ready?"Ready":"Not ready"} {m.bot&&net.room?.host===net.room?.members[net.room.seat].id&&<button onClick={()=>net.request("remove",{id:m.id})}>Remove</button>}</div>)}<button disabled={net.busy||!net.connected} onClick={()=>net.request("ready",{ready:!net.room?.members[net.room.seat].ready})}>Toggle ready</button>{net.room.host===net.room.members[net.room.seat].id&&<><select value={onlineLevel} onChange={e=>setOnlineLevel(e.target.value as Difficulty)}>{difficulties.map(d=><option key={d}>{d}</option>)}</select><button disabled={net.busy||net.room.members.length>=5} onClick={()=>net.request("bot",{level:onlineLevel})}>Add bot</button><button disabled={net.busy||net.room.members.length<2} onClick={()=>net.request("start")}>Start game</button></>}</>}</section>:<>
 <div className={"vr-layout"+(ticketPanelOpen?" vr-layout--tickets":"")}><div className="vr-map"><svg viewBox="140 170 995 610" aria-label="Rail and Ticket prototype board">
 <defs><linearGradient id="vr-paper" x2="0" y2="1"><stop stopColor="#f3eee1"/><stop offset="1" stopColor="#e5decb"/></linearGradient></defs>
 <rect x="140" y="170" width="995" height="610" fill="#715038"/><rect x="144" y="174" width="987" height="602" rx="3" fill="url(#vr-paper)" stroke="#bfa780" strokeWidth="2"/>
 {routes.map(([a,b,n,c],i)=>{const s=shapes[i],p=owner(i),fill=p===undefined?colors[c]:players[p][1];return <g key={i} className={"vr-route"+(i===selected?" selected":"")+(trailIds.has(i)?" vr-longest-highlight":"")} tabIndex={0} role="button" aria-label={names[a]+" – "+names[b]+", "+n+" spaces"} onClick={()=>select(i)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();select(i)}}}>
 <title>{names[a]} – {names[b]} · {n} · +{scores[n]}</title><path d={s.d} fill="none" stroke="transparent" strokeWidth="1" pointerEvents="none"/><path d={s.d} fill="none" stroke="#82796a" strokeOpacity=".25" pointerEvents="none"/>
 {s.cars.map((car,k)=><g key={k} transform={`translate(${car.x} ${car.y}) rotate(${car.angle}) scale(${p===undefined?1:1.12} ${p===undefined?1:1.35})`}>{p!==undefined&&<rect x={-car.w/2} y={-WAGON_HEIGHT/2+1.1} width={car.w} height={WAGON_HEIGHT} rx="1.7" fill="#202820" opacity=".42" pointerEvents="none"/>}<rect className="vr-slot" x={-car.w/2} y={-WAGON_HEIGHT/2} width={car.w} height={WAGON_HEIGHT} rx="1.5" fill={fill} stroke={p===undefined?"#756d60":"#26342d"} strokeWidth={p===undefined?.8:1.1}/>{p!==undefined&&<><rect x={-car.w*.39} y="-2.3" width={car.w*.78} height="2.5" rx="1" fill="#fff" opacity=".65"/><circle cx={-car.w*.26} cy="2" r=".8" fill="#18252b"/><circle cx={car.w*.26} cy="2" r=".8" fill="#18252b"/></>}</g>)}</g>})}
 {coords.map(([x,y],i)=><g key={i} className={"vr-city"+(ticketHover&&(ticketHover.from===i||ticketHover.to===i)?" is-ticket-target":"")}>{ticketHover&&(ticketHover.from===i||ticketHover.to===i)&&<><circle cx={x} cy={y} r="17" fill="#edbd52" opacity=".48"/><circle cx={x} cy={y} r="12" fill="none" stroke="#b13b24" strokeWidth="3"/></>}<circle cx={x} cy={y} r="7" fill="#a66835" stroke="#fff2c9" strokeWidth="1.4"/><circle cx={x} cy={y} r="2" fill="#f3d48d"/><text textAnchor="middle" aria-label={names[i]}>{labelLines[i].map((line,j)=><tspan key={j} x={x+labelOffsets[i][0]} y={y+labelOffsets[i][1]+4+(j-(labelLines[i].length-1)/2)*12}>{line}</tspan>)}</text></g>)}
<g transform="translate(158 689)" aria-label="Route scoring" pointerEvents="none"><rect width="174" height="76" rx="5" fill="#eee6d2" stroke="#b59b70"/><text x="8" y="13" fontSize="10" fontWeight="bold" fill="#624b35">ROUTE SCORING</text>{scores.slice(1).map((score,i)=><g key={i} transform={`translate(${8+(i%2)*85} ${24+Math.floor(i/2)*17})`}>{Array.from({length:i+1},(_,k)=><rect key={k} x={k*8} y="0" width="6" height="5" rx="1" fill="#8e928a" stroke="#6f746c" strokeWidth=".5"/>)}<text x="72" y="6" textAnchor="end" fontSize="10" fontWeight="bold" fill="#624b35">+{score}</text></g>)}</g> </svg></div><div className="vr-right-zone"><section className="vr-draw-column" aria-label="Train card supply"><button ref={deckRef} className="vr-draw-card vr-deck" disabled={!!flight||hidden||!canDraw(game,null)} onClick={e=>drawAnimated(null,e.currentTarget)} aria-label="Draw blind train card"><CardBack/><span>DECK · {game.deck.length}</span></button>{Array.from({length:5},(_,i)=>{const c=game.market[i];return c?<button key={i} className="vr-draw-card" disabled={!!flight||hidden||!canDraw(game,i)} onClick={e=>drawAnimated(i,e.currentTarget)} aria-label={"Draw "+c}><TrainArt card={c}/></button>:<div key={i} className="vr-draw-empty"/>})}<button className="vr-draw-card vr-deck vr-ticket-deck" disabled={!!flight||hidden||!canDrawTickets(game)} onClick={()=>{perform({kind:"tickets"},()=>drawTickets(game))}} aria-label={"Draw destination tickets, "+game.ticketDeck.length+" remaining"}><TicketBack/><span>TICKETS · {game.ticketDeck.length}</span></button></section><aside className="vr-side"><section><h2>{game.ended?"FINAL SCORES":handoff?"PASS DEVICE":botTurn?players[active][0].toUpperCase()+" · "+(online?"TURN":"THINKING"):players[active][0].toUpperCase()+" · YOUR TURN"}</h2>{game.players.map((p,i)=><div key={i} className={"vr-player"+(i===active?" active":"")}><i style={{background:players[i][1]}}/><span className="vr-player-name">{players[i][0]}<small>{p.hand.length} cards · {p.tickets.length} tickets{!online&&mode!=="local"&&i>0?" · "+(seats[i]?.level??mode):""}</small></span><strong title="Trains remaining" style={{color:players[i][1]}}>{p.trains}</strong><b title="Score">{displayScore(i)} pts</b></div>)}{botNotice&&<p role="status">{botNotice}</p>}{game.finalTurns!==null&&!game.ended&&<div className="vr-final-round" role="status"><strong>FINAL ROUND</strong><span>{game.finalTrigger!==undefined?players[game.finalTrigger][0]+" · "+game.players[game.finalTrigger].trains+" trains left":""}</span><b>{game.finalTurns} turns remaining</b></div>}{game.ended&&<button className="vr-primary" onClick={()=>setShowResults(true)}>Final results</button>}{handoff&&<button className="vr-primary" onClick={()=>setHandoff(false)}>Reveal hand</button>}</section>
 <section className="vr-selected-route-panel"><h2>SELECTED ROUTE</h2>{chosen&&selected!==null?<div className="vr-route-card"><strong className="vr-route-name">{names[chosen[0]]} – {names[chosen[1]]}</strong><div className="vr-route-visual"><span className="vr-route-slots" aria-label={chosen[2]+" train spaces"}>{Array.from({length:chosen[2]},(_,i)=><i key={i} style={{background:owner(selected)===undefined?colors[chosen[3]]:players[owner(selected)!][1]}}/>)}</span><b>+{scores[chosen[2]]}</b></div>{owner(selected)!==undefined&&<small>{players[owner(selected)!][0]}</small>}{!hidden&&options.length>1&&<div className="vr-payment-colors" role="group" aria-label="Payment color">{options.map(c=><button type="button" key={c} aria-label={c} aria-pressed={chosenColor===c} className={chosenColor===c?"active":""} onClick={()=>setPayment(c)} style={{background:colors[c]}}/>)}</div>}{!hidden&&paymentPreview&&<div className="vr-payment-preview" aria-label="Cards to spend">{paymentPreview.map((c,i)=><span key={i} title={c}><TrainArt card={c}/></span>)}</div>}</div>:<p>Choose a route on the map.</p>}<button className="vr-primary" disabled={!canClaim} onClick={()=>{if(canClaim&&selected!==null&&chosenColor)perform({kind:"claim",route:selected,color:chosenColor},()=>claim(game,selected,chosenColor))}}>Place trains</button>{!flight&&!hidden&&!game.ended&&!game.pendingTickets.length&&!canDrawTickets(game)&&!canDraw(game,null)&&!game.market.some((_,i)=>canDraw(game,i))&&!routes.some((_,i)=>claimOptions(game,i).length>0)&&<button className="vr-full" onClick={()=>perform({kind:"pass"},()=>pass(game))}>Pass</button>}</section>
 <section className="vr-ticket-summary"><h2>MY DESTINATION TICKETS{!handoff&&!game.ended&&" · "+game.players[visiblePlayer].tickets.length}</h2>{handoff?<p>Tickets hidden</p>:!game.ended&&<div className="vr-ticket-summary-list">{game.players[visiblePlayer].tickets.map(t=><button type="button" key={t.id} className={isTicketConnected(game,visiblePlayer,t)?"is-complete":""} onClick={()=>setTicketHover({from:t.from,to:t.to})} onMouseEnter={()=>setTicketHover({from:t.from,to:t.to})} onMouseLeave={()=>setTicketHover(null)} onFocus={()=>setTicketHover({from:t.from,to:t.to})} onBlur={()=>setTicketHover(null)}><span>{names[t.from]} – {names[t.to]}</span><b>{isTicketConnected(game,visiblePlayer,t)?"✓ ":""}{t.points}</b></button>)}</div>}</section></aside> {game.pendingTickets.length>0&&!hidden&&<section className="vr-ticket-panel vr-pending-popup vr-docked-tickets" role="region" aria-label="Choose destination tickets"><div className="vr-ticket-panel-head"><div><h2>{game.initialRemaining>0?"Starting destination tickets":"Choose destination tickets"}</h2><p>Keep at least {minimumTickets(game)} · {keep.length} selected</p></div><button className="vr-primary" disabled={keep.length<minimumTickets(game)} onClick={()=>perform({kind:"keep",ids:keep},()=>resolveTickets(game,keep))}>Keep {keep.length} tickets</button></div><div className="vr-ticket-grid">{game.pendingTickets.map(t=><TicketPreview key={t.id} {...t} chosen={keep.includes(t.id)} onToggle={()=>setKeep(k=>k.includes(t.id)?k.filter(x=>x!==t.id):[...k,t.id])} onHighlight={on=>setTicketHover(on?{from:t.from,to:t.to}:null)}/>)}</div></section>} {!handoff&&(botTurn||!game.pendingTickets.length)&&<section className="vr-ticket-panel vr-owned-popup vr-docked-tickets" role="region" aria-label="My destination tickets"><div className="vr-ticket-panel-head"><div><h2>{game.ended?"Final destination tickets":"My destination tickets"}</h2></div></div>{game.ended?results.map(r=><div key={r.player} className="vr-final"><strong>#{r.rank} {players[r.player][0]} · {r.total} pts</strong>{game.players[r.player].tickets.map(t=><div key={t.id}>{names[t.from]} → {names[t.to]} · {isTicketConnected(game,r.player,t)?"+":"−"}{t.points}</div>)}</div>):<div className="vr-ticket-list">{game.players[visiblePlayer].tickets.map(t=><TicketPreview key={t.id} {...t} completed={isTicketConnected(game,visiblePlayer,t)} onHighlight={on=>setTicketHover(on?{from:t.from,to:t.to}:null)}/>)}</div>}{!game.ended&&!game.players[visiblePlayer].tickets.length&&<p>No tickets kept yet.</p>}</section>}</div></div>

 <section className="vr-hand" ref={handRef}><h2>YOUR HAND</h2>{handoff||game.ended?<p>{game.ended?"Game ended. See final scores.":"Hand hidden until the next player is ready."}</p>:<div className="vr-hand-row">{([...trainColors,"wild"] as Card[]).map(c=>{const n=game.players[visiblePlayer].hand.filter(x=>x===c).length;return <div key={c} className="vr-hand-card" data-empty={n===0}><TrainArt card={c}/><strong>{n}</strong></div>})}</div>}</section>


 {game.ended&&showResults&&<div className="vr-results-overlay"><section className="vr-results" role="dialog" aria-modal="true" aria-label="Final results"><header><span className="vr-results-trophy" aria-hidden="true">🏆</span><h2>{winner.map(r=>players[r.player][0]).join(" & ")} {winner.length===1?"wins!":"tie!"}</h2><p>FINAL RESULTS</p></header><div className="vr-results-table-wrap"><table><thead><tr><th>Player</th><th>Routes</th><th>Tickets ✓</th><th>Tickets ✕</th><th>Longest</th><th>Bonus</th><th>Total</th></tr></thead><tbody>{results.map(r=><tr key={r.player} className={r.rank===1?"winner":""}><td><span className="vr-rank">#{r.rank}</span><i style={{background:players[r.player][1]}}/>{players[r.player][0]}</td><td>{r.routePoints}</td><td className="vr-positive">+{r.completedPoints}<small>{r.completedCount} tickets</small></td><td className="vr-negative">−{r.failedPoints}<small>{r.failedCount} tickets</small></td><td><button className="vr-trail-button" onClick={()=>{setTrailPlayer(r.player);setShowResults(false)}}>{r.longest.length} 🚂</button></td><td className="vr-positive">+{r.bonus}</td><td><strong>{r.total}</strong></td></tr>)}</tbody></table></div><div className="vr-results-actions"><button onClick={()=>setShowResults(false)}>View board</button><button className="vr-primary" disabled={online&&net.room?.host!==net.room?.members[net.room.seat].id} onClick={()=>restart(count)}>Play again</button></div></section></div>}
 {game.ended&&!showResults&&trailPlayer!==null&&<button className="vr-clear-trail" onClick={()=>setTrailPlayer(null)}>Clear route highlight</button>}
 {flight&&<div className="vr-flight" style={{left:flight.x,top:flight.y,transform:`translate(${flight.dx}px,${flight.dy}px)`}}>{flight.card?<TrainArt card={flight.card}/>:<CardBack/>}</div>}
 </>}
 </main>
}
