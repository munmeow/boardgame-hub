import { setup, draw, canDraw, claim, claimOptions, pass, trainColors, drawTickets, canDrawTickets, resolveTickets, minimumTickets, totalScore, ticketScore, isTicketConnected, type Card, type TrainColor } from "./engine";
import { useState, useRef, useEffect } from "react";
import { names, coords, labelOffsets, routes, colors, scores, geometry, WAGON_HEIGHT } from "./map";
import "./vietnam-rail.css";
const players = [["You","#39b9dd"],["Player 2","#ef6967"],["Player 3","#9bd45c"],["Player 4","#f0c44f"],["Player 5","#b78af0"]];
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
function CardBack(){return <svg className="vr-train-art" viewBox="0 0 150 78" aria-hidden="true"><rect x="1" y="1" width="148" height="76" rx="7" fill="#192f2a" stroke="#c3a56c" strokeWidth="2"/><rect x="6" y="6" width="138" height="66" rx="4" fill="none" stroke="#c3a56c"/><path d="M10 12L140 66M140 12L10 66M10 39H140" stroke="#7c7850" opacity=".3"/><circle cx="75" cy="39" r="26" fill="#223e34" stroke="#d5bb7c" strokeWidth="2"/><path d="M62 26H82V45H62ZM59 45H91V51H59ZM82 34H89V45H82" fill="#d5bb7c"/><circle cx="65" cy="51" r="4" fill="#192f2a"/><circle cx="85" cy="51" r="4" fill="#192f2a"/><text x="75" y="19" textAnchor="middle" fontSize="8" fill="#e5ce96" fontWeight="bold">VIETNAM RAIL</text><text x="75" y="65" textAnchor="middle" fontSize="8" fill="#e5ce96">TRAIN CARDS</text></svg>}
export default function VietnamRail(){
 const [count,setCount]=useState(3);
 const [game,setGame]=useState(()=>setup(3));
 const [selected,setSelected]=useState<number|null>(null);
 const [payment,setPayment]=useState<TrainColor|null>(null);
 const [handoff,setHandoff]=useState(false);
 const [keep,setKeep]=useState<number[]>([]);
 const [flight,setFlight]=useState<{card:Card|null; x:number;y:number;dx:number;dy:number}|null>(null);
 const busy=useRef(false);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const handRef=useRef<HTMLElement>(null);
 useEffect(()=>()=>{if(timer.current!==null)clearTimeout(timer.current)},[]);
 const active=game.active;
 const owner=(i:number)=>game.owners[i];
 const chosen=selected===null?null:routes[selected];
 const options=selected===null?[]:claimOptions(game,selected);
 const chosenColor=payment&&options.includes(payment)?payment:options[0];
 const canClaim=!flight&&!handoff&&selected!==null&&chosenColor!==undefined;

 function restart(n:number){if(timer.current!==null)clearTimeout(timer.current);busy.current=false;setFlight(null);setKeep([]);setCount(n);setGame(setup(n));setSelected(null);setPayment(null);setHandoff(false)}
 function apply(next:typeof game){if(next===game)return;setKeep([]);setGame(next);if(next.active!==active||next.ended){setSelected(null);setPayment(null);setHandoff(!next.ended)}}
 function drawAnimated(index:number|null,element:HTMLElement){
 if(busy.current||handoff||!canDraw(game,index))return;
 const next=draw(game,index);if(next===game)return;
 const r=element.getBoundingClientRect(),h=handRef.current?.getBoundingClientRect();
 busy.current=true;setFlight({card:index===null?null:game.market[index],x:r.left,y:r.top,dx:(h?h.left+20:r.left)-r.left,dy:(h?h.top:r.top+100)-r.top});
 timer.current=setTimeout(()=>{setFlight(null);busy.current=false;timer.current=null;apply(next)},340);
 }
 function select(i:number){setSelected(i);setPayment(null)}
 return <main className="vr-prototype">
 <header className="vr-header"><div><small>BOARDGAME HUB / MAP PLAYTEST</small><h1>Vietnam Rail</h1></div><div><a href="#/">Game library</a><select aria-label="Number of players" value={count} onChange={e=>restart(Number(e.target.value))}>{[2,3,4,5].map(n=><option key={n} value={n}>{n} players</option>)}</select><button onClick={()=>restart(count)}>New game</button></div></header>
 <div className="vr-layout"><div className="vr-map"><svg viewBox="100 140 1070 660" aria-label="Vietnam Rail prototype board">
 <defs><linearGradient id="vr-paper" x2="0" y2="1"><stop stopColor="#f3eee1"/><stop offset="1" stopColor="#e5decb"/></linearGradient></defs>
 <rect x="100" y="140" width="1070" height="660" fill="#715038"/><rect x="108" y="148" width="1054" height="644" rx="4" fill="url(#vr-paper)" stroke="#bfa780" strokeWidth="2"/>
 {routes.map(([a,b,n,c],i)=>{const s=shapes[i],p=owner(i),fill=p===undefined?colors[c]:players[p][1];return <g key={i} className={"vr-route"+(i===selected?" selected":"")} tabIndex={0} role="button" aria-label={names[a]+" – "+names[b]+", "+n+" spaces"} onClick={()=>select(i)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();select(i)}}}>
 <title>{names[a]} – {names[b]} · {n} · +{scores[n]}</title><path d={s.d} fill="none" stroke="transparent" strokeWidth="1" pointerEvents="none"/><path d={s.d} fill="none" stroke="#82796a" strokeOpacity=".25" pointerEvents="none"/>
 {s.cars.map((car,k)=><g key={k} transform={`translate(${car.x} ${car.y}) rotate(${car.angle})`}><rect className="vr-slot" x={-car.w/2} y={-WAGON_HEIGHT/2} width={car.w} height={WAGON_HEIGHT} rx="1.5" fill={fill} stroke={p===undefined?"#756d60":"#fff"} strokeWidth=".8"/>{p!==undefined&&<><rect x={-car.w*.32} y="-2" width={car.w*.64} height="3" rx="1" fill="#fff" opacity=".35"/><circle cx={-car.w*.26} cy="2" r=".8" fill="#18252b"/><circle cx={car.w*.26} cy="2" r=".8" fill="#18252b"/></>}</g>)}</g>})}
 {coords.map(([x,y],i)=><g key={i} className="vr-city"><circle cx={x} cy={y} r="7" fill="#a66835" stroke="#fff2c9" strokeWidth="1.4"/><circle cx={x} cy={y} r="2" fill="#f3d48d"/><text x={x+labelOffsets[i][0]} y={y+labelOffsets[i][1]} textAnchor="middle">{names[i]}</text></g>)}
 </svg></div><section className="vr-draw-column" aria-label="Train card supply"><button className="vr-draw-card vr-deck" disabled={!!flight||handoff||!canDraw(game,null)} onClick={e=>drawAnimated(null,e.currentTarget)} aria-label="Draw blind train card"><CardBack/><span>DECK · {game.deck.length}</span></button>{Array.from({length:5},(_,i)=>{const c=game.market[i];return c?<button key={i} className="vr-draw-card" disabled={!!flight||handoff||!canDraw(game,i)} onClick={e=>drawAnimated(i,e.currentTarget)} aria-label={"Draw "+c}><TrainArt card={c}/></button>:<div key={i} className="vr-draw-empty"/>})}</section><aside className="vr-side"><section><h2>{game.ended?"FINAL SCORES":handoff?"PASS DEVICE":players[active][0].toUpperCase()+" · YOUR TURN"}</h2>{game.players.map((p,i)=><div key={i} className={"vr-player"+(i===active?" active":"")}><i style={{background:players[i][1]}}/><span>{players[i][0]} · {p.hand.length} cards · {p.tickets.length} tickets</span><strong style={{color:players[i][1]}}>{p.trains}</strong><b>{totalScore(game,i)} pts</b></div>)}{game.finalTurns!==null&&!game.ended&&<p>Final turns remaining: {game.finalTurns}</p>}{handoff&&<button className="vr-primary" onClick={()=>setHandoff(false)}>Reveal hand</button>}</section>
 <section><h2>DESTINATION TICKETS</h2><button className="vr-full" disabled={!!flight||handoff||!canDrawTickets(game)} onClick={()=>apply(drawTickets(game))}>Draw tickets ({game.ticketDeck.length})</button>{game.draws===1&&<p>Draw one more train card.</p>}</section>
 <section><h2>SELECTED ROUTE</h2>{chosen&&selected!==null?<div className="vr-info"><strong>{names[chosen[0]]} – {names[chosen[1]]}</strong><div>{chosen[2]} spaces · +{scores[chosen[2]]} pts</div><div>{owner(selected)===undefined?chosen[3]:players[owner(selected)!][0]}</div>{!handoff&&options.length>0&&<select aria-label="Payment color" value={chosenColor} onChange={e=>setPayment(e.target.value as TrainColor)}>{options.map(c=><option key={c} value={c}>{c}</option>)}</select>}{!handoff&&options.length===0&&<p>Route unavailable or insufficient matching cards.</p>}</div>:<p>Choose a route on the map.</p>}<button className="vr-primary" disabled={!canClaim} onClick={()=>{if(canClaim&&selected!==null&&chosenColor)apply(claim(game,selected,chosenColor))}}>Place trains</button>{!flight&&!handoff&&!game.ended&&!game.pendingTickets.length&&!canDrawTickets(game)&&!canDraw(game,null)&&!game.market.some((_,i)=>canDraw(game,i))&&!routes.some((_,i)=>claimOptions(game,i).length>0)&&<button className="vr-full" onClick={()=>apply(pass(game))}>Pass (no legal action)</button>}</section>
 <section><h2>ROUTE SCORING</h2>{scores.slice(1).map((score,i)=><div key={i} className="vr-score"><span className="vr-wagons" aria-label={i+1+" spaces"}>{Array.from({length:i+1},(_,k)=><i key={k}/>)}</span><b>+{score}</b></div>)}</section></aside></div>
 <section className="vr-hand" ref={handRef}><h2>YOUR HAND</h2>{handoff||game.ended?<p>{game.ended?"Game ended. See final scores.":"Hand hidden until the next player is ready."}</p>:<div className="vr-hand-row">{([...trainColors,"wild"] as Card[]).map(c=>{const n=game.players[active].hand.filter(x=>x===c).length;return <div key={c} className="vr-hand-card" data-empty={n===0}><TrainArt card={c}/><strong>{n}</strong></div>})}</div>}</section><section className="vr-hand"><h2>YOUR DESTINATION TICKETS</h2>{!handoff&&!game.ended&&<div className="vr-ticket-list">{game.players[active].tickets.map(t=><div className="vr-ticket" key={t.id}><span>{names[t.from]} → {names[t.to]}</span><b>{t.points} pts</b><small>{isTicketConnected(game,active,t)?"Connected":"Not connected"}</small></div>)}</div>}{handoff&&<p>Hidden until next player is ready.</p>}{game.ended&&game.players.map((p,i)=><div key={i} className="vr-final"><strong>{players[i][0]}: {totalScore(game,i)} pts (routes {p.score}, tickets {ticketScore(game,i)})</strong>{p.tickets.map(t=><div key={t.id}>{names[t.from]} → {names[t.to]} · {isTicketConnected(game,i,t)?"+":"−"}{t.points}</div>)}</div>)}</section>
 {game.pendingTickets.length>0&&!handoff&&<div className="vr-ticket-overlay"><section className="vr-ticket-dialog" role="dialog" aria-modal="true" aria-label="Choose destination tickets"><h2>{game.initialRemaining>0?"Starting destination tickets":"New destination tickets"}</h2><p>Keep at least {minimumTickets(game)}. Unkept tickets return to the bottom of the deck.</p>{game.pendingTickets.map(t=><button key={t.id} className={"vr-ticket "+(keep.includes(t.id)?"chosen":"")} aria-pressed={keep.includes(t.id)} onClick={()=>setKeep(k=>k.includes(t.id)?k.filter(x=>x!==t.id):[...k,t.id])}><span>{names[t.from]} → {names[t.to]}</span><b>{t.points} pts</b></button>)}<button className="vr-primary" disabled={keep.length<minimumTickets(game)} onClick={()=>apply(resolveTickets(game,keep))}>Keep {keep.length} tickets</button></section></div>}
 {flight&&<div className="vr-flight" style={{left:flight.x,top:flight.y,transform:`translate(${flight.dx}px,${flight.dy}px)`}}>{flight.card?<TrainArt card={flight.card}/>:<CardBack/>}</div>}
 <footer className="vr-legend">{Object.entries(colors).map(([name,color])=><span key={name}><i style={{background:color}}/>{name}</span>)}<small>36 destinations · Destination playtest</small></footer>
 </main>
}
