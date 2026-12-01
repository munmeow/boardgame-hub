import {RailHistory} from "./RailHistory";
import type {Difficulty} from "./bot";
import {SharedLobby} from "../../components/lobby/SharedLobby";
export type RailSeat={name:string;level:Difficulty};
export function RailLobby({seats,setSeats,onStart}:{seats:RailSeat[];setSeats:(s:RailSeat[])=>void;onStart:()=>void}){
 const patch=(i:number,change:Partial<RailSeat>)=>setSeats(seats.map((s,j)=>i===j?{...s,...change}:s));
 return <SharedLobby theme="rail" title="Rail and Ticket" subtitle="Build your railway, connect destinations and complete tickets." heading="Your Table" max={5} seats={seats.map((s,i)=>({name:s.name,isBot:i>0,difficulty:s.level,placeholder:i===0?"You":`Bot ${i}`,onName:name=>patch(i,{name}),onDifficulty:level=>patch(i,{level}),onRemove:i===0?undefined:()=>setSeats(seats.filter((_,j)=>j!==i)),removeDisabled:seats.length<=2}))} descriptions={{easy:"Simple, predictable routes and ticket choices.",normal:"Focuses on completing tickets and adapting its route.",hard:"Balances ticket progress, efficient routes and train resources.",expert:"Plans ahead, evaluates ticket value and optimizes the longest route."}} addLabel="+ Add Bot" onAdd={()=>setSeats([...seats,{name:"",level:"normal"}])} startLabel="▶ Start match" onStart={onStart} extras={<RailHistory/>} footer="2–5 players · 45 trains per player · 36 destinations"/>;
}
