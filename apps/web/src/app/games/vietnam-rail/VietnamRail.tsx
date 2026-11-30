import { setup, draw, canDraw, claim, claimOptions, pass, trainColors, type Card, type TrainColor } from "./engine";
import { useState } from "react";
import { names, coords, labelOffsets, routes, colors, scores, geometry, WAGON_HEIGHT } from "./map";
import "./vietnam-rail.css";
const players = [["You","#39b9dd"],["Player 2","#ef6967"],["Player 3","#9bd45c"],["Player 4","#f0c44f"],["Player 5","#b78af0"]];
const shapes = routes.map((_,i)=>geometry(i));
export default function VietnamRail(){
 const [count,setCount]=useState(3);
 const [game,setGame]=useState(()=>setup(3));
 const [selected,setSelected]=useState<number|null>(null);
 const [payment,setPayment]=useState<TrainColor|null>(null);
 const [handoff,setHandoff]=useState(false);
 const active=game.active;
 const owner=(i:number)=>game.owners[i];
 const chosen=selected===null?null:routes[selected];
 const options=selected===null?[]:claimOptions(game,selected);
 const chosenColor=payment&&options.includes(payment)?payment:options[0];
 const canClaim=!handoff&&selected!==null&&chosenColor!==undefined;
 const cardColor=(c:Card)=>c==="wild"?"#c5a2e8":colors[c];
 function restart(n:number){setCount(n);setGame(setup(n));setSelected(null);setPayment(null);setHandoff(false)}
 function apply(next:typeof game){if(next===game)return;setGame(next);if(next.active!==active||next.ended){setSelected(null);setPayment(null);setHandoff(!next.ended)}}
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
 </svg></div><aside className="vr-side"><section><h2>{game.ended?"FINAL ROUTE SCORES":handoff?"PASS DEVICE":players[active][0].toUpperCase()+" · YOUR TURN"}</h2>{game.players.map((p,i)=><div key={i} className={"vr-player"+(i===active?" active":"")}><i style={{background:players[i][1]}}/><span>{players[i][0]} · {p.hand.length} cards</span><strong style={{color:players[i][1]}}>{p.trains}</strong><b>{p.score} pts</b></div>)}{game.finalTurns!==null&&!game.ended&&<p>Final turns remaining: {game.finalTurns}</p>}{handoff&&<button className="vr-primary" onClick={()=>setHandoff(false)}>Reveal hand</button>}</section>
 <section><h2>TRAIN CARDS · {game.draws===1?"SECOND DRAW":"DRAW OR CLAIM"}</h2><div className="vr-market">{game.market.map((c,i)=><button key={i} className="vr-card" style={{background:cardColor(c)}} disabled={handoff||!canDraw(game,i)} onClick={()=>apply(draw(game,i))}>{c==="wild"?"★":c}</button>)}</div><button className="vr-full" disabled={handoff||!canDraw(game,null)} onClick={()=>apply(draw(game,null))}>Draw deck ({game.deck.length})</button></section>
 <section><h2>SELECTED ROUTE</h2>{chosen&&selected!==null?<div className="vr-info"><strong>{names[chosen[0]]} – {names[chosen[1]]}</strong><div>{chosen[2]} spaces · +{scores[chosen[2]]} pts</div><div>{owner(selected)===undefined?chosen[3]:players[owner(selected)!][0]}</div>{!handoff&&options.length>0&&<select aria-label="Payment color" value={chosenColor} onChange={e=>setPayment(e.target.value as TrainColor)}>{options.map(c=><option key={c} value={c}>{c}</option>)}</select>}{!handoff&&options.length===0&&<p>Route unavailable or insufficient matching cards.</p>}</div>:<p>Choose a route on the map.</p>}<button className="vr-primary" disabled={!canClaim} onClick={()=>{if(canClaim&&selected!==null&&chosenColor)apply(claim(game,selected,chosenColor))}}>Place trains</button>{!handoff&&!game.ended&&!canDraw(game,null)&&!game.market.some((_,i)=>canDraw(game,i))&&!routes.some((_,i)=>claimOptions(game,i).length>0)&&<button className="vr-full" onClick={()=>apply(pass(game))}>Pass (no legal action)</button>}</section>
 <section><h2>ROUTE SCORING</h2>{scores.slice(1).map((score,i)=><div key={i} className="vr-score"><span className="vr-wagons" aria-label={i+1+" spaces"}>{Array.from({length:i+1},(_,k)=><i key={k}/>)}</span><b>+{score}</b></div>)}</section></aside></div>
 <section className="vr-hand"><h2>YOUR HAND</h2>{handoff||game.ended?<p>{game.ended?"Game ended. Destination scoring will be added in the next phase.":"Hand hidden until the next player is ready."}</p>:<div className="vr-hand-row">{([...trainColors,"wild"] as Card[]).map(c=>{const n=game.players[active].hand.filter(x=>x===c).length;return <div key={c} className="vr-hand-card" style={{background:cardColor(c)}} data-empty={n===0}><span>{c==="wild"?"★ Wild":c}</span><strong>{n}</strong></div>})}</div>}</section><footer className="vr-legend">{Object.entries(colors).map(([name,color])=><span key={name}><i style={{background:color}}/>{name}</span>)}<small>36 destinations · Train-card playtest</small></footer>
 </main>
}
