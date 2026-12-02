import { tickets, type Ticket } from "./tickets.js";
import { colors, routes, scores, siblings, type RouteColor } from "./map.js";
export type TrainColor = Exclude<RouteColor,"gray">;
export type Card = TrainColor | "wild";
export const trainColors = Object.keys(colors).filter((c):c is TrainColor=>c!=="gray");
export type Player = { hand:Card[]; trains:number; score:number; tickets:Ticket[] };
export type Game = { players:Player[]; active:number; deck:Card[]; discard:Card[]; market:(Card|null)[]; owners:Record<number,number>; draws:number; finalTurns:number|null; ended:boolean; finalTrigger?:number; ticketDeck:Ticket[]; pendingTickets:Ticket[]; initialRemaining:number; initialOffers?:Ticket[][]; initialReady?:boolean[] };
export function shuffle<T>(items:T[],random:()=>number=Math.random):T[]{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function copy(g:Game):Game{return {...g,players:g.players.map(p=>({...p,hand:[...p.hand],tickets:[...p.tickets]})),deck:[...g.deck],discard:[...g.discard],market:[...g.market],owners:{...g.owners},ticketDeck:[...g.ticketDeck],pendingTickets:[...g.pendingTickets],initialOffers:g.initialOffers?.map(t=>[...t]),initialReady:g.initialReady?.slice()}}
function recycle(g:Game,random:()=>number){if(g.deck.length===0&&g.discard.length){const spent=g.discard;g.discard=[];g.deck=shuffle(spent,random)}}
function take(g:Game,random:()=>number){recycle(g,random);return g.deck.pop()}
function refill(g:Game,random:()=>number){
 const fill=()=>{for(let i=0;i<5;i++){if(g.market[i])continue;g.market[i]=take(g,random)??null}};
 fill();
 // When too few ordinary cards remain outside hands, a legal refresh is impossible.
 const ordinary=()=>[...g.market,...g.deck,...g.discard].filter(c=>c!==null&&c!=="wild").length;
 for(let i=0;i<100&&g.market.every(c=>c!==null)&&g.market.length===5&&g.market.filter(c=>c==="wild").length>=3&&ordinary()>=3;i++){g.discard.push(...g.market.filter((c):c is Card=>c!==null));g.market=Array<Card|null>(5).fill(null);fill()}
}
export function setup(count:number,random:()=>number=Math.random):Game{
 if(!Number.isInteger(count)||count<2||count>5)throw Error("Expected 2–5 players");
 const deck=shuffle<Card>([...trainColors.flatMap(c=>Array<Card>(12).fill(c)),...Array<Card>(14).fill("wild")],random);
 const ticketDeck=shuffle(tickets,random);
 const initialOffers=Array.from({length:count},()=>ticketDeck.splice(-3));
 const g:Game={players:Array.from({length:count},()=>({hand:deck.splice(-4),trains:45,score:0,tickets:[]})),active:0,deck,discard:[],market:[],owners:{},draws:0,finalTurns:null,ended:false,ticketDeck,pendingTickets:initialOffers[0],initialRemaining:count,initialOffers,initialReady:Array<boolean>(count).fill(false)};refill(g,random);return g
}
function finishTurn(g:Game){
 if(g.finalTurns!==null){g.finalTurns--;if(g.finalTurns===0)g.ended=true}
 else if(g.players[g.active].trains<=2){g.finalTurns=g.players.length;g.finalTrigger=g.active}
 g.draws=0;if(!g.ended)g.active=(g.active+1)%g.players.length;
}
export function canDraw(g:Game,index:number|null){if(g.ended||g.initialRemaining>0||g.pendingTickets.length||g.draws>=2)return false;return index===null?g.deck.length+g.discard.length>0:Number.isInteger(index)&&index>=0&&index<g.market.length&&!!g.market[index]&&!(g.draws===1&&g.market[index]==="wild")}
export function draw(g:Game,index:number|null,random:()=>number=Math.random):Game{
 if(!canDraw(g,index))return g;const next=copy(g);const card=index===null?take(next,random):next.market[index];if(!card)return g;if(index!==null)next.market[index]=null;
 next.players[next.active].hand.push(card);next.draws+=index!==null&&card==="wild"?2:1;if(index!==null)refill(next,random);recycle(next,random);
 if(next.draws>=2||(!canDraw(next,null)&&!next.market.some((_,i)=>canDraw(next,i))))finishTurn(next);return next
}
// A payment is one ordinary colour plus locomotives, never mixed ordinary colours.
export function paymentCards(hand:readonly Card[], color:TrainColor, length:number):Card[]|null {
 if(!trainColors.includes(color)||!Number.isInteger(length)||length<1)return null;
 const matching=hand.filter(c=>c===color).slice(0,length);
 const missing=length-matching.length;
 const wild=hand.filter(c=>c==="wild").slice(0,missing);
 return wild.length===missing?[...matching,...wild]:null;
}
export function claimOptions(g:Game,i:number):TrainColor[]{
 const r=routes[i];if(!r||g.ended||g.initialRemaining>0||g.pendingTickets.length||g.draws!==0||g.owners[i]!==undefined)return [];
 const p=g.players[g.active];if(p.trains<r[2]||siblings(i).some(j=>g.owners[j]===g.active||(g.players.length<4&&g.owners[j]!==undefined)))return [];
 return trainColors.filter(c=>(r[3]==="gray"||r[3]===c)&&paymentCards(p.hand,c,r[2])!==null);
}
export function claim(g:Game,i:number,color:TrainColor):Game{
 if(!claimOptions(g,i).includes(color))return g;
 const n=routes[i][2],payment=paymentCards(g.players[g.active].hand,color,n);
 if(!payment)return g;
 const next=copy(g),p=next.players[next.active];
 for(const card of payment){const idx=p.hand.indexOf(card);if(idx<0)return g;next.discard.push(p.hand.splice(idx,1)[0])}
 next.owners[i]=next.active;p.trains-=n;p.score+=scores[n];refill(next,Math.random);recycle(next,Math.random);finishTurn(next);return next
}
export function pass(g:Game):Game{
 if(g.ended||g.initialRemaining>0||g.pendingTickets.length||canDrawTickets(g)||canDraw(g,null)||g.market.some((_,i)=>canDraw(g,i))||routes.some((_,i)=>claimOptions(g,i).length))return g;
 const next=copy(g);finishTurn(next);return next
}

export function canDrawTickets(g:Game){return !g.ended&&g.initialRemaining===0&&!g.pendingTickets.length&&g.draws===0&&g.ticketDeck.length>0}
export function drawTickets(g:Game):Game{if(!canDrawTickets(g))return g;const next=copy(g);next.pendingTickets=next.ticketDeck.splice(-3);return next}
export function minimumTickets(g:Game){return Math.min(g.pendingTickets.length,g.initialRemaining>0?2:1)}
// Opening offers are disjoint, private, and may be accepted in any order.
export function resolveInitialTickets(g:Game,player:number,ids:number[]):Game{
 if(g.ended||g.initialRemaining<=0||!g.initialOffers||!g.initialReady||!Number.isInteger(player)||player<0||player>=g.players.length||g.initialReady[player])return g;
 const offer=g.initialOffers[player],unique=new Set(ids);
 if(!offer||unique.size!==ids.length||ids.length<Math.min(2,offer.length)||ids.some(id=>!offer.some(t=>t.id===id)))return g;
 const n=copy(g);n.players[player].tickets.push(...offer.filter(t=>unique.has(t.id)));n.ticketDeck.unshift(...offer.filter(t=>!unique.has(t.id)));n.initialOffers![player]=[];n.initialReady![player]=true;n.initialRemaining--;
 n.active=n.initialRemaining?n.initialReady!.findIndex(x=>!x):0;n.pendingTickets=n.initialRemaining?[...n.initialOffers![n.active]]:[];
 return n;
}
export function initialTicketView(g:Game,player:number):Game{return {...g,active:player,pendingTickets:g.initialOffers?.[player]??[]}}
export function resolveTickets(g:Game,ids:number[]):Game{
 if(g.initialRemaining>0&&g.initialOffers)return resolveInitialTickets(g,g.active,ids);
 if(g.ended||!g.pendingTickets.length)return g;
 const unique=new Set(ids);if(unique.size!==ids.length||ids.some(id=>!g.pendingTickets.some(t=>t.id===id))||ids.length<minimumTickets(g))return g;
 const next=copy(g);next.players[next.active].tickets.push(...next.pendingTickets.filter(t=>unique.has(t.id)));
 next.ticketDeck.unshift(...next.pendingTickets.filter(t=>!unique.has(t.id)));next.pendingTickets=[];
 if(next.initialRemaining>0){next.initialRemaining--;next.active=(next.active+1)%next.players.length;if(next.initialRemaining>0)next.pendingTickets=next.ticketDeck.splice(-3)}
 else finishTurn(next);
 return next
}
export function isTicketConnected(g:Game,p:number,t:Ticket){const seen=new Set<number>([t.from]),stack=[t.from];while(stack.length){const v=stack.pop()!;if(v===t.to)return true;routes.forEach(([a,b],i)=>{if(g.owners[i]!==p)return;const w=a===v?b:b===v?a:-1;if(w>=0&&!seen.has(w)){seen.add(w);stack.push(w)}})}return false}
export function ticketScore(g:Game,p:number){return g.players[p].tickets.reduce((sum,t)=>sum+(isTicketConnected(g,p,t)?t.points:-t.points),0)}
export type LongestTrail = { length:number; routeIds:number[] };
// Exact weighted edge-simple trail. Cities can be revisited, tracks cannot.
export function longestTrail(g:Game,p:number):LongestTrail{
 const edges=routes.flatMap(([a,b,n],id)=>g.owners[id]===p?[{a,b,n,id}]:[]);
 const adj=new Map<number,number[]>();
 edges.forEach((e,i)=>{for(const v of [e.a,e.b])adj.set(v,[...(adj.get(v)??[]),i])});
 const used=new Set<number>(),path:number[]=[];let best:LongestTrail={length:0,routeIds:[]};
 function visit(v:number,len:number){
  if(len>best.length)best={length:len,routeIds:[...path]};
  // The remaining reachable edge weight bounds any continuation.
  const seen=new Set<number>([v]),stack=[v],reachable=new Set<number>();let bound=len;
  while(stack.length){const x=stack.pop()!;for(const i of adj.get(x)??[]){if(used.has(i)||reachable.has(i))continue;reachable.add(i);const e=edges[i];bound+=e.n;const y=e.a===x?e.b:e.a;if(!seen.has(y)){seen.add(y);stack.push(y)}}}
  if(bound<=best.length)return;
  for(const i of adj.get(v)??[]){if(used.has(i))continue;const e=edges[i];used.add(i);path.push(e.id);visit(e.a===v?e.b:e.a,len+e.n);path.pop();used.delete(i)}
 }
 for(const v of adj.keys())visit(v,0);
 return best
}
export type FinalResult={player:number;rank:number;routePoints:number;completedPoints:number;failedPoints:number;completedCount:number;failedCount:number;longest:LongestTrail;bonus:number;total:number};
export function finalResults(g:Game):FinalResult[]{
 const trails=g.players.map((_,i)=>longestTrail(g,i)),max=Math.max(0,...trails.map(t=>t.length));
 const result=g.players.map((p,i)=>{
  const done=p.tickets.filter(t=>isTicketConnected(g,i,t)),failed=p.tickets.filter(t=>!isTicketConnected(g,i,t));
  const completedPoints=done.reduce((s,t)=>s+t.points,0),failedPoints=failed.reduce((s,t)=>s+t.points,0),bonus=max>0&&trails[i].length===max?10:0;
  return {player:i,rank:0,routePoints:p.score,completedPoints,failedPoints,completedCount:done.length,failedCount:failed.length,longest:trails[i],bonus,total:p.score+completedPoints-failedPoints+bonus}
 });
 const compare=(a:FinalResult,b:FinalResult)=>b.total-a.total||b.completedCount-a.completedCount||Number(b.bonus>0)-Number(a.bonus>0);
 result.sort((a,b)=>compare(a,b)||a.player-b.player);
 result.forEach((r,i)=>{r.rank=i>0&&compare(result[i-1],r)===0?result[i-1].rank:i+1});
 return result
}
export function totalScore(g:Game,p:number){return g.ended?(finalResults(g).find(r=>r.player===p)?.total??0):g.players[p].score}

