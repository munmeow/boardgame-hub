import { useState } from "react";
import { names, coords, routes, colors, scores, siblings, geometry, WAGON_HEIGHT } from "./map";
import "./vietnam-rail.css";
const players = [["You","#39b9dd"],["Player 2","#ef6967"],["Player 3","#9bd45c"],["Player 4","#f0c44f"],["Player 5","#b78af0"]];
const shapes = routes.map((_,i)=>geometry(i));
export default function VietnamRail(){
 const [active,setActive]=useState(0);
 const [selected,setSelected]=useState<number|null>(null);
 const [claims,setClaims]=useState<{route:number;player:number}[]>([]);
 const owner=(i:number)=>claims.find(c=>c.route===i)?.player;
 const stats=(p:number)=>claims.filter(c=>c.player===p).reduce((s,c)=>({left:s.left-routes[c.route][2],score:s.score+scores[routes[c.route][2]]}),{left:45,score:0});
 const chosen=selected===null?null:routes[selected];
 const canClaim=selected!==null&&chosen!==null&&owner(selected)===undefined&&!siblings(selected).some(j=>owner(j)===active)&&stats(active).left>=chosen[2];
 return <main className="vr-prototype">
 <header className="vr-header"><div><small>BOARDGAME HUB / MAP PLAYTEST</small><h1>Vietnam Rail</h1></div><div><a href="#/">Game library</a><button onClick={()=>{setClaims([]);setSelected(null);setActive(0)}}>Reset board</button></div></header>
 <div className="vr-layout"><div className="vr-map"><svg viewBox="20 26 770 526" aria-label="Vietnam Rail prototype board">
 <defs><linearGradient id="vr-paper" x2="0" y2="1"><stop stopColor="#f3eee1"/><stop offset="1" stopColor="#e5decb"/></linearGradient></defs>
 <rect x="20" y="26" width="770" height="526" fill="#715038"/><rect x="29" y="35" width="752" height="508" rx="4" fill="url(#vr-paper)" stroke="#bfa780" strokeWidth="2"/>
 {routes.map(([a,b,n,c],i)=>{const s=shapes[i],p=owner(i),fill=p===undefined?colors[c]:players[p][1];return <g key={i} className={"vr-route"+(i===selected?" selected":"")} tabIndex={0} role="button" aria-label={names[a]+" – "+names[b]+", "+n+" spaces"} onClick={()=>setSelected(i)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setSelected(i)}}}>
 <title>{names[a]} – {names[b]} · {n} · +{scores[n]}</title><path d={s.d} fill="none" stroke="transparent" strokeWidth="1" pointerEvents="none"/><path d={s.d} fill="none" stroke="#82796a" strokeOpacity=".25" pointerEvents="none"/>
 {s.cars.map((car,k)=><g key={k} transform={`translate(${car.x} ${car.y}) rotate(${car.angle})`}><rect className="vr-slot" x={-car.w/2} y={-WAGON_HEIGHT/2} width={car.w} height={WAGON_HEIGHT} rx="1.5" fill={fill} stroke={p===undefined?"#756d60":"#fff"} strokeWidth=".8"/>{p!==undefined&&<><rect x={-car.w*.32} y="-2" width={car.w*.64} height="3" rx="1" fill="#fff" opacity=".35"/><circle cx={-car.w*.26} cy="2" r=".8" fill="#18252b"/><circle cx={car.w*.26} cy="2" r=".8" fill="#18252b"/></>}</g>)}</g>})}
 {coords.map(([x,y],i)=><g key={i} className="vr-city"><circle cx={x} cy={y} r="6" fill="#a66835" stroke="#fff2c9" strokeWidth="1.4"/><circle cx={x} cy={y} r="2" fill="#f3d48d"/><text x={x} y={y+([12,13,17,18,20,21,22,23,24,25,26,29,30,31,33,34,35].includes(i)?15:-10)} textAnchor="middle">{names[i]}</text></g>)}
 </svg></div><aside className="vr-side"><section><h2>PLAYERS</h2>{players.map(([name,color],i)=>{const s=stats(i);return <button key={i} className={"vr-player"+(i===active?" active":"")} onClick={()=>setActive(i)}><i style={{background:color}}/><span>{name}</span><strong style={{color}}>{s.left}</strong><b>{s.score} pts</b></button>})}</section>
 <section><h2>SELECTED ROUTE</h2>{chosen&&selected!==null?<div className="vr-info"><strong>{names[chosen[0]]} – {names[chosen[1]]}</strong><div>{chosen[2]} spaces · +{scores[chosen[2]]} pts</div><div>{owner(selected)===undefined?chosen[3]:players[owner(selected)!][0]}</div></div>:<p>Choose a route on the map.</p>}<button className="vr-primary" disabled={!canClaim} onClick={()=>{if(canClaim&&selected!==null){setClaims(prev=>[...prev,{route:selected,player:active}]);setSelected(null)}}}>Place trains</button><button className="vr-full" disabled={!claims.length} onClick={()=>setClaims(prev=>prev.slice(0,-1))}>Undo</button></section>
 <section><h2>ROUTE SCORING</h2>{scores.slice(1).map((score,i)=><div key={i} className="vr-score"><span className="vr-wagons" aria-label={i+1+" spaces"}>{Array.from({length:i+1},(_,k)=><i key={k}/>)}</span><b>+{score}</b></div>)}</section></aside></div>
 <footer className="vr-legend">{Object.entries(colors).map(([name,color])=><span key={name}><i style={{background:color}}/>{name}</span>)}<small>36 destinations · Prototype only</small></footer>
 </main>
}
