import {memo} from "react";
import type {Structure} from "./engine";

type Point = [number,number,number];
type Tone = "light"|"mid"|"shade"|"dark"|"roof"|"sand"|"earth"|"water"|"gold"|"gem";
const pigment=(tone:Tone)=>"var(--iso-"+tone+")";
// Parallel projection: equal depth on both horizontal axes, vertical edges remain upright.
const project=([x,y,z]:Point)=>[88+(x-y)*.88,51+(x+y)*.49-z];
function Face({points,tone}:{points:Point[];tone:Tone}){
 return <polygon points={points.map(p=>project(p).join(",")).join(" ")} fill={pigment(tone)}/>;
}
function Edge({from,to,tone="dark",width=1.4}:{from:Point;to:Point;tone?:Tone;width?:number}){
 const [x1,y1]=project(from),[x2,y2]=project(to);
 return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={pigment(tone)} strokeWidth={width} strokeLinecap="round"/>;
}
function Block({x,y,w,d,h,z=0,top="light",left="mid",right="shade"}:{x:number;y:number;w:number;d:number;h:number;z?:number;top?:Tone;left?:Tone;right?:Tone}){
 const X=x+w,Y=y+d,H=z+h;
 return <g>
  <Face tone={left} points={[[x,Y,z],[X,Y,z],[X,Y,H],[x,Y,H]]}/>
  <Face tone={right} points={[[X,y,z],[X,Y,z],[X,Y,H],[X,y,H]]}/>
  <Face tone={top} points={[[x,y,H],[X,y,H],[X,Y,H],[x,Y,H]]}/>
 </g>;
}
function Peak({x,y,w,d,h}:{x:number;y:number;w:number;d:number;h:number}){
 const X=x+w,Y=y+d,tip:Point=[x+w*.42,y+d*.4,h];
 return <g>
  <Face tone="mid" points={[[x,Y,0],[X,Y,0],tip]}/>
  <Face tone="shade" points={[[X,Y,0],[X,y,0],tip]}/>
  <Face tone="light" points={[[x,Y,0],[x+w*.33,Y,0],tip]}/>
 </g>;
}
function Crystal({x,y,z=0,h=12}:{x:number;y:number;z?:number;h?:number}){
 const a:Point=[x,y,z],b:Point=[x+9,y,z],c:Point=[x+9,y+9,z],d:Point=[x,y+9,z],top:Point=[x+5,y+4,z+h];
 return <g><Face tone="gem" points={[a,b,top]}/><Face tone="light" points={[a,d,top]}/><Face tone="mid" points={[d,c,top]}/><Face tone="shade" points={[c,b,top]}/></g>;
}
function Door({x,y,w,h,z=0}:{x:number;y:number;w:number;h:number;z?:number}){
 return <Face tone="dark" points={[[x,y,z],[x+w,y,z],[x+w,y,z+h],[x,y,z+h]]}/>;
}
function Window({x,y,w=7,h=7,z=9}:{x:number;y:number;w?:number;h?:number;z?:number}){
 return <g><Face tone="dark" points={[[x,y,z],[x+w,y,z],[x+w,y,z+h],[x,y,z+h]]}/><Edge from={[x+w/2,y+.1,z]} to={[x+w/2,y+.1,z+h]} tone="light" width={.8}/></g>;
}
function Roof({x,y,w,d,z,h=11}:{x:number;y:number;w:number;d:number;z:number;h?:number}){
 const X=x+w,Y=y+d,m=x+w/2;
 return <g>
  <Face tone="roof" points={[[x,y,z],[m,y,z+h],[m,Y,z+h],[x,Y,z]]}/>
  <Face tone="shade" points={[[m,y,z+h],[X,y,z],[X,Y,z],[m,Y,z+h]]}/>
  <Face tone="mid" points={[[x,Y,z],[X,Y,z],[m,Y,z+h]]}/>
 </g>;
}
function House({x,y,w=31,d=29,h=23,style=0}:{x:number;y:number;w?:number;d?:number;h?:number;style?:number}){
 const Y=y+d+.15;
 return <g>
  <Block x={x} y={y} w={w} d={d} h={h}/>
  <Door x={x+w*.48} y={Y} w={w*.23} h={h*.64}/>
  <Window x={x+w*.12} y={Y} w={w*.2} h={h*.28} z={h*.38}/>
  {style===1?<Block x={x-1} y={y-1} w={w+2} d={d+2} h={4} z={h} top="roof" left="shade" right="dark"/>:<Roof x={x-2} y={y-2} w={w+4} d={d+4} z={h} h={style===2?17:11}/>}
 </g>;
}
function Crate({x,y}:{x:number;y:number}){
 return <Block x={x} y={y} w={11} d={10} h={8} top="sand" left="earth" right="dark"/>;
}
function Rail({x,y,length=21}:{x:number;y:number;length?:number}){
 return <g><Edge from={[x,y,0]} to={[x,y+length,0]}/><Edge from={[x+11,y,0]} to={[x+11,y+length,0]}/>{[0,6,12,18].filter(v=>v<=length).map(v=><Edge key={v} from={[x-2,y+v,0]} to={[x+13,y+v,0]} tone="earth" width={2}/>)}</g>;
}
function MineEntrance({x,y}:{x:number;y:number}){
 return <g><Block x={x} y={y} w={23} d={11} h={19} top="sand" left="earth" right="shade"/><Door x={x+4} y={y+11.1} w={15} h={15}/><Block x={x-1} y={y-1} w={25} d={13} h={3} z={19} top="sand" left="earth" right="dark"/><Rail x={x+7} y={y+12} length={18}/></g>;
}
function Stall({x,y,w=21,d=17}:{x:number;y:number;w?:number;d?:number}){
 return <g>
  <Block x={x} y={y} w={w} d={d} h={8} top="sand" left="mid" right="shade"/>
  {[0,w-2].flatMap(i=>[0,d-2].map(j=><Block key={i+"-"+j} x={x+i} y={y+j} w={2} d={2} h={18} z={8} top="gold" left="earth" right="dark"/>))}
  <Block x={x-2} y={y-2} w={w+4} d={d+4} h={3} z={25} top="roof" left="shade" right="dark"/>
  {[0,2,4].map(i=><Face key={i} tone="sand" points={[[x-2+(w+4)*i/6,y-2,28.1],[x-2+(w+4)*(i+1)/6,y-2,28.1],[x-2+(w+4)*(i+1)/6,y+d+2,28.1],[x-2+(w+4)*i/6,y+d+2,28.1]]}/>)}
 </g>;
}
function Tower({x,y,h=35}:{x:number;y:number;h?:number}){
 return <g><Block x={x} y={y} w={16} d={16} h={h}/><Window x={x+5} y={y+16.1} w={6} h={10} z={h-17}/><Block x={x-2} y={y-2} w={20} d={20} h={5} z={h} top="roof" left="shade" right="dark"/></g>;
}
function Hall({x,y,w=44,d=32,h=28}:{x:number;y:number;w?:number;d?:number;h?:number}){
 const Y=y+d;
 return <g>
  <Block x={x-3} y={y-3} w={w+6} d={d+8} h={4} top="sand" left="earth" right="shade"/>
  <Block x={x} y={y} w={w} d={d} h={h} z={4}/>
  <Door x={x+w*.35} y={Y+.1} w={w*.3} h={h*.72} z={4}/>
  {[.1,.28,.7,.88].map((i)=><Block key={i} x={x+w*i} y={Y} w={3} d={3} h={h} z={4} top="light" left="sand" right="mid"/>)}
  <Roof x={x-3} y={y-3} w={w+6} d={d+7} z={h+4} h={13}/>
 </g>;
}
function Mine({variant:v}:{variant:number}){
 switch(v){
 case 0:return <g><Block x={5} y={7} w={39} d={35} h={11}/><Block x={10} y={9} w={31} d={24} h={12} z={11}/><Block x={16} y={11} w={23} d={17} h={11} z={23}/><Crystal x={43} y={35}/><Crate x={49} y={52}/><Rail x={23} y={46}/></g>;
 case 1:return <g><Peak x={4} y={5} w={58} d={44} h={48}/><MineEntrance x={33} y={36}/><Crate x={54} y={54}/></g>;
 case 2:return <g><Face tone="water" points={[[0,12,.2],[15,4,.2],[38,30,.2],[68,58,.2],[76,68,.2],[62,76,.2],[30,39,.2],[0,25,.2]]}/><Peak x={35} y={1} w={32} d={24} h={24}/><Crystal x={18} y={41}/><Crystal x={34} y={53} h={9}/><Crate x={8} y={59}/></g>;
 case 3:return <g><Peak x={3} y={3} w={43} d={34} h={30}/><Crystal x={32} y={33} h={19}/><Crystal x={45} y={43}/><House x={7} y={48} w={20} d={18} h={14}/></g>;
 case 4:return <g><Peak x={0} y={0} w={43} d={40} h={55}/><Peak x={33} y={5} w={35} d={44} h={37}/><MineEntrance x={25} y={43}/></g>;
 case 5:return <g><House x={4} y={8} w={33} d={31} h={22} style={1}/><Crate x={43} y={10}/><Crate x={43} y={24}/><Crate x={18} y={48}/><Crate x={31} y={49}/><Crystal x={52} y={49}/></g>;
 case 6:return <g><Peak x={4} y={6} w={61} d={48} h={51}/><MineEntrance x={18} y={39}/><Crystal x={49} y={43} h={23}/><Crystal x={52} y={57} h={14}/><Crystal x={8} y={54} h={12}/></g>;
 default:return <g><House x={7} y={8} w={31} d={27} h={20}/><Stall x={43} y={20}/><Crate x={11} y={48}/><Crystal x={44} y={51}/></g>;
 }
}
function Workshop({variant:v}:{variant:number}){
 switch(v){
 case 0:return <g><House x={6} y={8} w={37} d={31} h={27}/><Block x={45} y={34} w={18} d={16} h={10} top="sand"/><Crystal x={48} y={37} z={10}/><Crate x={12} y={52}/></g>;
 case 1:return <g><Block x={7} y={10} w={41} d={35} h={28}/><Door x={22} y={45.1} w={14} h={19}/><Roof x={5} y={8} w={45} d={39} z={28}/><Block x={34} y={14} w={10} d={10} h={18} z={29} top="dark" left="earth" right="shade"/><Crate x={48} y={52}/></g>;
 case 2:return <g><House x={4} y={8} w={36} d={35} h={28} style={2}/><Stall x={43} y={27} w={23}/><Crystal x={14} y={50}/></g>;
 case 3:return <g><House x={5} y={8} w={46} d={32} h={29} style={1}/><Stall x={13} y={45} w={26}/><Crate x={50} y={46}/></g>;
 case 4:return <g><House x={9} y={8} w={39} d={34} h={25}/><Block x={43} y={45} w={19} d={15} h={10} top="sand"/><Crystal x={48} y={48} z={10} h={17}/><Crate x={8} y={49}/></g>;
 default:return <g><House x={5} y={8} w={34} d={31} h={34} style={1}/><Tower x={44} y={7} h={24}/><Stall x={19} y={48} w={29}/></g>;
 }
}
function Guild({variant:v}:{variant:number}){
 switch(v){
 case 0:return <g><House x={9} y={7} w={42} d={36} h={35} style={2}/><Stall x={43} y={45} w={22}/><Crate x={10} y={54}/></g>;
 case 1:return <g><Tower x={4} y={6} h={38}/><Tower x={52} y={6} h={38}/><Hall x={14} y={19} w={45} d={32} h={33}/><Block x={29} y={51} w={19} d={12} h={4} top="sand" left="earth" right="shade"/></g>;
 case 2:return <g><Hall x={11} y={12} w={48} d={35} h={32}/><Crystal x={6} y={58} h={16}/><Crystal x={55} y={58} h={16}/></g>;
 default:return <g><Hall x={10} y={5} w={43} d={27} h={25}/><Stall x={4} y={44} w={25} d={19}/><Stall x={42} y={42} w={25} d={20}/><Crystal x={32} y={58}/></g>;
 }
}
export const DevelopmentArt=memo(function DevelopmentArt({card}:{card:Structure}){
 const variant=Number(card.id.split("-")[2]);
 return <span className={"ad-art ad-scene-"+card.tier+" ad-"+card.bonus} aria-hidden="true">
  <svg className="ad-scene ad-isometric" viewBox="0 0 176 146" preserveAspectRatio="xMidYMid meet" data-art={card.tier+"-"+variant+"-"+card.bonus} focusable="false">
   <ellipse cx="88" cy="124" rx="67" ry="9" fill="var(--iso-shadow)" opacity=".19"/>
   <Block x={0} y={0} w={76} d={76} h={5} z={-5} top="sand" left="earth" right="shade"/>
   {card.tier===1?<Mine variant={variant}/>:card.tier===2?<Workshop variant={variant}/>:<Guild variant={variant}/>}
  </svg>
 </span>;
},(before,after)=>before.card.id===after.card.id&&before.card.tier===after.card.tier&&before.card.bonus===after.card.bonus);

/** Minimal bronze chess silhouettes; two nobles share each original motif. */
export const NobleArt=memo(function NobleArt({id}:{id:string}){
 const family=Number(id.slice(1).split("-")[0]);
 const piece=Number.isFinite(family)?family%5:0;
 return <span className="ad-noble-art" aria-hidden="true">
  <svg viewBox="0 0 100 100" focusable="false" className="ad-noble-chess">
   <ellipse cx="50" cy="93" rx="33" ry="3.3" fill="#76572f" opacity=".17"/>
   <g fill="currentColor" strokeLinejoin="round" strokeLinecap="round">
    {piece===0?<><path d="M24 13h13v12h7V13h12v12h7V13h13v26l-9 7H33l-9-7Z"/><path d="M37 46h26l5 30H32Z"/><path d="M27 75h46v8H27Z"/></>:piece===1?<><path d="M22 73c0-12 6-21 21-28l-15-1-9-9L40 12l12 7 6-10 5 13c17 6 24 20 20 34l-12 20H29Z"/><path d="M50 24c2 5 9 9 17 12l-10 5-10-7Z" fill="#e8d4ac"/><circle cx="43" cy="31" r="2.3" fill="#f7ead3"/><path d="M27 75h46v8H27Z"/></>:piece===2?<><circle cx="50" cy="12" r="5"/><path d="M50 18c4 10 23 23 23 37a23 23 0 0 1-46 0c0-14 19-27 23-37Z"/><path d="m58 30-13 18" fill="none" stroke="#f3e9d7" strokeWidth="4"/><path d="M37 71h26l6 12H31Z"/></>:piece===3?<><circle cx="19" cy="22" r="4.3"/><circle cx="34" cy="15" r="4.3"/><circle cx="50" cy="10" r="5"/><circle cx="66" cy="15" r="4.3"/><circle cx="81" cy="22" r="4.3"/><path d="m19 28 17 17-2-24 16 23 16-23-2 24 17-17-12 37H31Z"/><path d="M32 68h36l5 15H27Z"/></>:<><path d="M46 7h8v9h11v8H54v13h-8V24H35v-8h11Z"/><path d="M50 37c-14-14-35-7-30 11 3 10 16 15 17 25h26c1-10 14-15 17-25 5-18-16-25-30-11Z"/><path d="M32 74h36l5 9H27Z"/></>}
    <path d="M25 83h50l7 7H18Z"/>
    <path d="M30 79h40" stroke="#e8d4ac" strokeWidth="1.4" opacity=".7"/>
   </g>
  </svg>
 </span>;
});
