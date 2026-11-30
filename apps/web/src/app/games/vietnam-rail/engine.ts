import { colors, routes, scores, siblings, type RouteColor } from "./map";
export type TrainColor = Exclude<RouteColor,"gray">;
export type Card = TrainColor | "wild";
export const trainColors = Object.keys(colors).filter((c):c is TrainColor=>c!=="gray");
export type Player = { hand:Card[]; trains:number; score:number };
export type Game = { players:Player[]; active:number; deck:Card[]; discard:Card[]; market:Card[]; owners:Record<number,number>; draws:number; finalTurns:number|null; ended:boolean };
export function shuffle<T>(items:T[],random:()=>number=Math.random):T[]{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function copy(g:Game):Game{return {...g,players:g.players.map(p=>({...p,hand:[...p.hand]})),deck:[...g.deck],discard:[...g.discard],market:[...g.market],owners:{...g.owners}}}
function take(g:Game,random:()=>number){if(!g.deck.length&&g.discard.length){g.deck=shuffle(g.discard,random);g.discard=[]}return g.deck.pop()}
function refill(g:Game,random:()=>number){
 const fill=()=>{while(g.market.length<5){const card=take(g,random);if(!card)break;g.market.push(card)}};
 fill();
 // When too few ordinary cards remain outside hands, a legal refresh is impossible.
 const ordinary=()=>[...g.market,...g.deck,...g.discard].filter(c=>c!=="wild").length;
 for(let i=0;i<100&&g.market.length===5&&g.market.filter(c=>c==="wild").length>=3&&ordinary()>=3;i++){g.discard.push(...g.market);g.market=[];fill()}
}
export function setup(count:number,random:()=>number=Math.random):Game{
 if(!Number.isInteger(count)||count<2||count>5)throw Error("Expected 2–5 players");
 const deck=shuffle<Card>([...trainColors.flatMap(c=>Array<Card>(12).fill(c)),...Array<Card>(14).fill("wild")],random);
 const g:Game={players:Array.from({length:count},()=>({hand:deck.splice(-4),trains:45,score:0})),active:0,deck,discard:[],market:[],owners:{},draws:0,finalTurns:null,ended:false};refill(g,random);return g
}
function finishTurn(g:Game){
 if(g.finalTurns!==null){g.finalTurns--;if(g.finalTurns===0)g.ended=true}
 else if(g.players[g.active].trains<=2)g.finalTurns=g.players.length;
 g.draws=0;if(!g.ended)g.active=(g.active+1)%g.players.length;
}
export function canDraw(g:Game,index:number|null){if(g.ended||g.draws>=2)return false;return index===null?g.deck.length+g.discard.length>0:Number.isInteger(index)&&index>=0&&index<g.market.length&&!(g.draws===1&&g.market[index]==="wild")}
export function draw(g:Game,index:number|null,random:()=>number=Math.random):Game{
 if(!canDraw(g,index))return g;const next=copy(g);const card=index===null?take(next,random):next.market.splice(index,1)[0];if(!card)return g;
 next.players[next.active].hand.push(card);next.draws+=index!==null&&card==="wild"?2:1;if(index!==null)refill(next,random);
 if(next.draws>=2||(!canDraw(next,null)&&!next.market.some((_,i)=>canDraw(next,i))))finishTurn(next);return next
}
export function claimOptions(g:Game,i:number):TrainColor[]{
 const r=routes[i];if(!r||g.ended||g.draws!==0||g.owners[i]!==undefined)return [];
 const p=g.players[g.active];if(p.trains<r[2]||siblings(i).some(j=>g.owners[j]===g.active||(g.players.length<4&&g.owners[j]!==undefined)))return [];
 const wild=p.hand.filter(c=>c==="wild").length;return trainColors.filter(c=>(r[3]==="gray"||r[3]===c)&&p.hand.filter(x=>x===c).length+wild>=r[2])
}
export function claim(g:Game,i:number,color:TrainColor):Game{
 if(!claimOptions(g,i).includes(color))return g;const next=copy(g),p=next.players[next.active],n=routes[i][2];
 for(let k=0;k<n;k++){let idx=p.hand.indexOf(color);if(idx<0)idx=p.hand.indexOf("wild");next.discard.push(p.hand.splice(idx,1)[0])}
 next.owners[i]=next.active;p.trains-=n;p.score+=scores[n];finishTurn(next);return next
}
export function pass(g:Game):Game{
 if(g.ended||canDraw(g,null)||g.market.some((_,i)=>canDraw(g,i))||routes.some((_,i)=>claimOptions(g,i).length))return g;
 const next=copy(g);finishTurn(next);return next
}
