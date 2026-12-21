import {longestTrail,canDraw,canDrawTickets,claim,claimOptions,draw,drawTickets,isTicketConnected,minimumTickets,pass,resolveTickets,trainColors,type Game,type TrainColor} from "./engine.js";
import {names,routes,scores,siblings} from "./map.js";
import {tickets as allTickets} from "./tickets.js";
import type {Ticket} from "./tickets.js";
export const difficulties=["easy","normal","hard","expert"] as const;
export type Difficulty=typeof difficulties[number];
export type BotAction={kind:"draw";index:number|null}|{kind:"claim";route:number;color:TrainColor}|{kind:"tickets"}|{kind:"keep";ids:number[]}|{kind:"pass"};
const tiers={easy:0,normal:1,hard:2,expert:3};
const parallel=routes.map((_,i)=>siblings(i));
function available(g:Game,i:number){return g.owners[i]===undefined&&!parallel[i].some(j=>g.owners[j]===g.active||(g.players.length<4&&g.owners[j]!==undefined))}
function holdings(g:Game,c:TrainColor){return g.players[g.active].hand.filter(x=>x===c).length}
function wilds(g:Game){return g.players[g.active].hand.filter(x=>x==="wild").length}
function bestColor(g:Game,i:number):TrainColor{
 const c=routes[i][3];return c!=="gray"?c:[...trainColors].sort((a,b)=>holdings(g,b)-holdings(g,a))[0]
}
type Plan={ids:number[];cost:number;trains:number};
function plan(g:Game,t:Ticket,level:number,preferred:ReadonlySet<number>=new Set()):Plan{
 const dist=names.map(()=>Infinity),prev=names.map(()=>-1),visited=new Set<number>();
 dist[t.from]=0;
 while(visited.size<names.length){
  let v=-1;for(let j=0;j<dist.length;j++)if(!visited.has(j)&&(v<0||dist[j]<dist[v]))v=j;
  if(v<0||!Number.isFinite(dist[v])||v===t.to)break;visited.add(v);
  routes.forEach(([a,b,n],i)=>{
   if(a!==v&&b!==v)return;const w=a===v?b:a;if(visited.has(w))return;
   const owned=g.owners[i]===g.active;if(!owned&&!available(g,i))return;
   const missing=Math.max(0,n-holdings(g,bestColor(g,i))-wilds(g));
   const congestion=level>=2?routes.reduce((sum,[x,y],j)=>sum+(g.owners[j]!==undefined&&g.owners[j]!==g.active&&(x===a||x===b||y===a||y===b)?1:0),0)*.08:0;
   const weight=owned?.001:preferred.has(i)?.15:level===0?n:n*.65+missing*.85+.5+congestion;
   if(dist[v]+weight<dist[w]){dist[w]=dist[v]+weight;prev[w]=i}
  })
 }
 if(!Number.isFinite(dist[t.to]))return {ids:[],cost:Infinity,trains:Infinity};
 const ids:number[]=[];let v=t.to;while(v!==t.from){const i=prev[v];if(i<0)return {ids:[],cost:Infinity,trains:Infinity};if(g.owners[i]!==g.active)ids.push(i);v=routes[i][0]===v?routes[i][1]:routes[i][0]}
 return {ids,cost:dist[t.to],trains:ids.reduce((s,i)=>s+routes[i][2],0)}
}
// Train-distance lower bound: unlike the hand-sensitive planner, this cannot
// overestimate the minimum number of remaining train pieces.
function trainDistance(g:Game,t:Ticket):number{
 const dist=names.map(()=>Infinity),seen=new Set<number>();dist[t.from]=0;
 while(seen.size<names.length){
  let v=-1;for(let i=0;i<dist.length;i++)if(!seen.has(i)&&(v<0||dist[i]<dist[v]))v=i;
  if(v<0||!Number.isFinite(dist[v]))break;
  if(v===t.to)return dist[v];seen.add(v);
  routes.forEach(([a,b,n],i)=>{if(a!==v&&b!==v)return;const w=a===v?b:a;if(seen.has(w))return;const own=g.owners[i]===g.active;if(!own&&!available(g,i))return;dist[w]=Math.min(dist[w],dist[v]+(own?0:n))});
 }
 return Infinity
}
function networkSize(g:Game,player:number):number{
 const seen=new Set<number>();let best=0;
 for(let start=0;start<names.length;start++){
  if(seen.has(start))continue;const stack=[start],edges=new Set<number>();seen.add(start);
  while(stack.length){const v=stack.pop()!;routes.forEach(([a,b],i)=>{if(g.owners[i]!==player||(a!==v&&b!==v))return;edges.add(i);const w=a===v?b:a;if(!seen.has(w)){seen.add(w);stack.push(w)}})}
  best=Math.max(best,[...edges].reduce((sum,i)=>sum+routes[i][2],0));
 }
 return best
}
// Expert V2: graph-wide marginal value, public ticket EV and two-claim lookahead.
function expertAction(g:Game,random:()=>number):BotAction|null{
 const me=g.active,p=g.players[me],size=names.length;
 const enemyMin=Math.min(...g.players.filter((_,i)=>i!==me).map(q=>q.trains));
 const final=g.finalTurns!==null,late=final||enemyMin<=6||p.trains<=6;
 const open=routes.map((_,i)=>available(g,i));
 // All-pairs distance with owned routes free. Claiming an available edge
 // replaces its cost by zero; the shortest path update is exact.
 const matrix=Array.from({length:size},(_,a)=>Array.from({length:size},(_,b)=>a===b?0:Infinity));
 routes.forEach(([a,b,n],i)=>{if(g.owners[i]===me||open[i]){const w=g.owners[i]===me?0:n;matrix[a][b]=matrix[b][a]=Math.min(matrix[a][b],w)}});
 for(let k=0;k<size;k++)for(let a=0;a<size;a++){const via=matrix[a][k];if(!Number.isFinite(via))continue;for(let b=0;b<size;b++){const d=via+matrix[k][b];if(d<matrix[a][b])matrix[a][b]=d}}
 const after=(a:number,b:number,x:number,y:number)=>Math.min(matrix[a][b],matrix[a][x]+matrix[y][b],matrix[a][y]+matrix[x][b]);
 const pending=p.tickets.filter(t=>matrix[t.from][t.to]!==0);
 const known=new Set(p.tickets.map(t=>t.id)),catalogue=allTickets.filter(t=>!known.has(t.id));
 const wild=wilds(g),held=Object.fromEntries(trainColors.map(c=>[c,holdings(g,c)])) as Record<TrainColor,number>;
 const horizon=Math.max(3,Math.min(p.trains,enemyMin+5));
 function chance(d:number,remaining:number){
  if(d===0)return 1;if(final||!Number.isFinite(d)||d>remaining)return 0;
  const h=Math.max(2,Math.min(horizon,remaining));
  return Math.exp(-d/(h*.67+2))*Math.max(.05,1-(d/h)**2*.55)
 }
 if(g.pendingTickets.length){
  const list=g.pendingTickets,min=minimumTickets(g);let best=-Infinity,ids:number[]=[];
  for(let mask=1;mask<1<<list.length;mask++){
   const subset=list.filter((_,i)=>(mask&(1<<i))!==0);if(subset.length<min)continue;
   const shared=new Set<number>();let value=0;
   for(const t of [...subset].sort((a,b)=>b.points-a.points)){
    const d=matrix[t.from][t.to];if(d===0){value+=t.points;continue}
    if(final||d>p.trains||!Number.isFinite(d)){value-=t.points;continue}
    const path=plan(g,t,3,shared),extra=path.ids.filter(i=>!shared.has(i));
    const cost=extra.reduce((sum,i)=>sum+routes[i][2],0);
    if(!Number.isFinite(path.cost)){value-=t.points;continue}
    // Prefer high-value short tickets and reuse of planned edges.
    value+=t.points*(late?2*chance(d,p.trains)-1:1.15)-cost*1.05-extra.length*.85;
    path.ids.forEach(i=>shared.add(i));
   }
   const n=[...shared].reduce((s,i)=>s+routes[i][2],0);
   value-=Math.max(0,n-p.trains*.82)*2.2;
   if(value>best){best=value;ids=subset.map(t=>t.id)}
  }
  return {kind:"keep",ids};
 }
 // Exact longest trail for each candidate joining distinct components: the
 // two endpoint trails cannot reuse edges across disconnected components.
 const ownedAdj=Array.from({length:size},()=>[] as {to:number;length:number;id:number}[]);
 routes.forEach(([a,b,n],i)=>{if(g.owners[i]===me){ownedAdj[a].push({to:b,length:n,id:i});ownedAdj[b].push({to:a,length:n,id:i})}});
 const endpoint=ownedAdj.map((_,v)=>{let best=0;const used=new Set<number>();function dfs(at:number,len:number){best=Math.max(best,len);for(const e of ownedAdj[at])if(!used.has(e.id)){used.add(e.id);dfs(e.to,len+e.length);used.delete(e.id)}}dfs(v,0);return best});
 const longest=Math.max(...endpoint),enemyLongest=Math.max(0,...g.players.flatMap((_,i)=>i===me?[]:[longestTrail(g,i).length]));
 const bonusValue=(n:number)=>final?(n>=enemyLongest&&n>0?10:0):10/(1+Math.exp((enemyLongest+Math.min(4,enemyMin*.25)-n)/4));
 const candidates=routes.flatMap(([a,b,n,c],i)=>{
  if(!open[i]||n>p.trains)return [];
  const remaining=p.trains-n;
  let gain=0,completes=0,unlocks=0;
  for(const t of pending){const d=matrix[t.from][t.to],next=after(t.from,t.to,a,b);
   if(next===0){gain+=2*t.points*(final?1:1-chance(d,p.trains))+.5*t.points;completes++;continue}
   if(!late){gain+=2*t.points*(chance(next,remaining)-chance(d,p.trains));if(next<d&&next<=remaining)gain+=t.points*(d-next)/Math.max(d,5)*.75}
  }
  if(!final&&remaining>2)for(const t of catalogue){const d=matrix[t.from][t.to];if(d===0||!Number.isFinite(d))continue;const next=after(t.from,t.to,a,b);if(next<d)unlocks+=t.points*(Math.exp(-next/4)-Math.exp(-d/4))*.11}
  const newLongest=matrix[a][b]===0?longestTrail({...g,owners:{...g.owners,[i]:me}},me).length:Math.max(longest,endpoint[a]+n+endpoint[b]);
  const trailGain=(newLongest-longest)*.45+(bonusValue(newLongest)-bonusValue(longest))*(late?1:.65);
  const publicDemand=routes.reduce((s,[x,y],j)=>s+(g.owners[j]!==undefined&&g.owners[j]!==me&&(x===a||x===b||y===a||y===b)?1:0),0);
  // Account for the risk of voluntarily triggering the final round before
  // a feasible high-value ticket is connected.
  let trigger=0;if(!final&&remaining<=2){for(const t of pending){const d=after(t.from,t.to,a,b);if(d>0&&d<=remaining)trigger-=Math.min(4,t.points*.2)}trigger+=2}
  const payoff=scores[n]+gain+trailGain+Math.min(4,unlocks)+Math.min(1.5,publicDemand*.25)+trigger;
  return (c==="gray"?trainColors:[c]).map(color=>{const missing=Math.max(0,n-held[color]-wild),wildUsed=Math.min(wild,Math.max(0,n-held[color]));const net=payoff-wildUsed*(late?.15:.8);return {i,n,color,missing,wildUsed,payoff:net,rate:net/(1+missing*.67),completes,newLongest}})
 });
 const legal=candidates.filter(x=>x.missing===0&&g.draws===0).sort((a,b)=>b.payoff-a.payoff||a.wildUsed-b.wildUsed);
 const future=candidates.filter(x=>x.missing>0).sort((a,b)=>b.rate-a.rate);
 // Two-claim lookahead: compare colour payments using only the hand now
 // held; also reward pairs that jointly complete a destination.
 const short=legal.slice(0,18),uniqueLegal=legal.filter((x,i)=>legal.findIndex(y=>y.i===x.i&&y.color===x.color)===i).slice(0,40);
 const pairValue=(first:typeof legal[number])=>{
  if(late||p.trains-first.n<=2)return first.payoff;
  let nextValue=0;const [a,b]=routes[first.i];
  for(const second of uniqueLegal){if(second.i===first.i||parallel[first.i].includes(second.i)||first.n+second.n>p.trains)continue;
   const availableColour=held[second.color]-(first.color===second.color?first.n-first.wildUsed:0);
   if(Math.max(0,availableColour)+wild-first.wildUsed<second.n)continue;
   const [x,y]=routes[second.i];let synergy=0;
   for(const t of pending){const u=t.from,v=t.to,d1=after(u,v,a,b),d2=after(u,v,x,y);const joint=Math.min(d1,d2,after(u,x,a,b)+after(y,v,a,b),after(u,y,a,b)+after(x,v,a,b));if(joint===0&&d1>0&&d2>0)synergy+=t.points*.8}
   nextValue=Math.max(nextValue,second.payoff+synergy);
  }
  return first.payoff+nextValue*.33;
 };
 const best=short.map(x=>({x,rank:pairValue(x)})).sort((a,b)=>b.rank-a.rank)[0]?.x;
 // Expected best ticket of up to three random unseen tickets. Only the
 // public catalogue, own tickets and remaining deck SIZE are consulted.
 if(g.draws===0&&canDrawTickets(g)&&catalogue.length){
  const vals=catalogue.map(t=>{const d=matrix[t.from][t.to];return t.points*(2*chance(d,p.trains)-1)}).sort((a,b)=>a-b);
  const k=Math.min(3,g.ticketDeck.length,vals.length),N=vals.length;
  function combinations(n:number,r:number){let v=1;for(let j=1;j<=r;j++)v=v*(n-j+1)/j;return n<r?0:v}
  const denom=combinations(N,k),ev=vals.reduce((s,v,i)=>s+v*combinations(i,k-1)/denom,0);
  const extra=catalogue.filter(t=>matrix[t.from][t.to]===0).reduce((s,t)=>s+t.points,0)*k/N;
  const ticketEV=Math.max(ev,extra+vals[0]*combinations(vals.filter(v=>v<0).length,k)/denom);
  if((final||p.trains>=5||!best)&&ticketEV>Math.max(final?0:8,(best?.payoff??0)+(final?0:2))&&(!pending.length||final||ticketEV>17))return {kind:"tickets"};
 }
 if(best&&(late||best.completes>0||best.n===6||p.hand.length>=12||best.payoff>=15||!future.length||best.payoff>=future[0].rate*1.35))return {kind:"claim",route:best.i,color:best.color};
 // Marginal gain of a card, instead of counting identical grey-route colour
 // alternatives as independent opportunities.
 const draws=g.market.flatMap((c,i)=>{
  if(!c||!canDraw(g,i))return [];
  const improvements=new Map<number,number>();
  for(const x of future){if(c!=="wild"&&c!==x.color)continue;const improved=x.payoff/(1+(x.missing-1)*.67),v=improved-x.rate+improved*.38;improvements.set(x.i,Math.max(improvements.get(x.i)??0,v))}
  const top=[...improvements.values()].sort((a,b)=>b-a);
  const value=(top[0]??0)+(top[1]??0)*.16+(top[2]??0)*.06+(c==="wild"?1.3:.15*Math.min(5,held[c]));
  return [{i,value:value/(c==="wild"?1.65:1)+random()*.025}];
 });
 if(canDraw(g,null))draws.push({i:-1,value:1.7});
 draws.sort((a,b)=>b.value-a.value);
 if(draws.length)return {kind:"draw",index:draws[0].i<0?null:draws[0].i};
 if(best)return {kind:"claim",route:best.i,color:best.color};
 if(canDrawTickets(g))return {kind:"tickets"};
 return {kind:"pass"};
}
// Hard: evaluate ticket progress and scoring efficiency, with a cheaper
// single-route plan than Expert's full per-colour action evaluation.
function hardAction(g:Game,random:()=>number):BotAction{
 const p=g.players[g.active],pending=p.tickets.filter(t=>!isTicketConnected(g,g.active,t));
 const distances=pending.map(t=>trainDistance(g,t));
 const opponentMin=Math.min(...g.players.filter((_,i)=>i!==g.active).map(q=>q.trains));
 const final=g.finalTurns!==null,late=final||opponentMin<=6||p.trains<=6;
 const currentNetwork=networkSize(g,g.active);
 if(g.pendingTickets.length){
  const list=g.pendingTickets,min=minimumTickets(g),preferred=new Set<number>();
  const ranked=list.map(t=>{
   const path=plan(g,t,2),d=trainDistance(g,t);
   return {t,d,value:d===0?t.points+30:!Number.isFinite(d)||d>p.trains?-1000:t.points-d*.72-path.ids.length*.65};
  }).sort((a,b)=>b.value-a.value);
  const selected:Ticket[]=[];
  while(selected.length<min){
   const best=ranked.filter(x=>!selected.includes(x.t)).map(x=>{const path=plan(g,x.t,2,preferred);return {...x,path,adjusted:x.value+path.ids.filter(i=>preferred.has(i)).reduce((sum,i)=>sum+routes[i][2]*.65,0)}}).sort((a,b)=>b.adjusted-a.adjusted)[0];
   if(!best)break;selected.push(best.t);best.path.ids.forEach(i=>preferred.add(i));
  }
  for(const x of ranked)if(x.d===0&&!selected.includes(x.t))selected.push(x.t);
  return {kind:"keep",ids:selected.map(t=>t.id)};
 }
 const candidates=routes.flatMap(([a,b,n,c],i)=>{
  if(!available(g,i)||n>p.trains)return [];
  const next={...g,owners:{...g.owners,[i]:g.active}};
  let gain=0,completes=0;
  pending.forEach((t,j)=>{
   const old=distances[j],d=trainDistance(next,t);
   if(d===0){gain+=t.points*2;completes++;return}
   if(late||!Number.isFinite(old)||old>p.trains||d>p.trains-n)return;
   gain+=t.points*Math.max(0,old-d)/Math.max(1,old)*1.35;
  });
  const growth=Math.max(0,networkSize(next,g.active)-currentNetwork);
  const adjOwn=routes.some(([x,y],j)=>g.owners[j]===g.active&&(x===a||x===b||y===a||y===b));
  const payoff=scores[n]+gain+growth*.32+(adjOwn?.55:0);
  const color:TrainColor=c==="gray"?bestColor(g,i):c;
  const held=holdings(g,color),wild=wilds(g),missing=Math.max(0,n-held-wild),wildUsed=Math.min(wild,Math.max(0,n-held));
  return [{i,n,color,missing,payoff:payoff-wildUsed*.55,rate:(payoff-wildUsed*.55)/(1+missing*.75),completes}];
 });
 const legal=candidates.filter(x=>x.missing===0&&claimOptions(g,x.i).includes(x.color)).sort((a,b)=>b.payoff-a.payoff||b.n-a.n);
 const best=legal[0],future=candidates.filter(x=>x.missing>0).sort((a,b)=>b.rate-a.rate);
 if(best&&(late||best.completes>0||best.n>=5||p.hand.length>=11||best.payoff>=12||!future.length||best.payoff>=future[0].rate*1.5))return {kind:"claim",route:best.i,color:best.color};
 // Only use public ticket catalogue and own completed network when estimating draws.
 if(!late&&g.draws===0&&canDrawTickets(g)&&p.trains>=14&&currentNetwork>=14&&!pending.length){
  const possible=allTickets.filter(t=>!p.tickets.some(x=>x.id===t.id));
  const favorable=possible.filter(t=>isTicketConnected(g,g.active,t));
  if(favorable.length>=Math.max(5,possible.length*.30)&&(!best||best.payoff<10))return {kind:"tickets"};
 }
 const draws=g.market.flatMap((c,i)=>{
  if(!c||!canDraw(g,i))return [];
  const options=future.filter(x=>c===x.color||c==="wild"||(routes[x.i][3]==="gray"&&holdings(g,c)>=holdings(g,x.color)-1)).slice(0,3);
  const value=(options[0]?.rate??0)+options.slice(1).reduce((sum,x)=>sum+x.rate*.05,0)+(c==="wild"?1:.20*Math.min(5,holdings(g,c)));
  return [{i,value:value/(c==="wild"?1.8:1)+random()*.06}];
 });
 if(canDraw(g,null))draws.push({i:-1,value:1.8});
 draws.sort((a,b)=>b.value-a.value);
 if(draws.length)return {kind:"draw",index:draws[0].i<0?null:draws[0].i};
 if(best)return {kind:"claim",route:best.i,color:best.color};
 // Gray routes with only a secondary colour affordable still must be considered.
 const fallback=routes.flatMap((_,i)=>claimOptions(g,i).map(color=>({i,color}))).sort((a,b)=>scores[routes[b.i][2]]-scores[routes[a.i][2]])[0];
 if(fallback)return {kind:"claim",route:fallback.i,color:fallback.color};
 if(canDrawTickets(g))return {kind:"tickets"};
 return {kind:"pass"};
}

// Normal V4: prioritize feasible destination plans and reserve trains for them.
function normalAction(g:Game,random:()=>number):BotAction{
 const me=g.active,p=g.players[me],pending=p.tickets.filter(t=>!isTicketConnected(g,me,t));
 const final=g.finalTurns!==null,late=final||p.trains<=6||g.players.some((q,i)=>i!==me&&q.trains<=6);
 if(g.pendingTickets.length){
  const list=g.pendingTickets,min=minimumTickets(g);let best=-Infinity,ids:number[]=[];
  for(let mask=1;mask<(1<<list.length);mask++){
   const subset=list.filter((_,i)=>(mask&(1<<i))!==0);if(subset.length<min)continue;
   const shared=new Set<number>();let value=0;
   for(const t of [...subset].sort((a,b)=>a.points-b.points)){
    if(isTicketConnected(g,me,t)){value+=t.points;continue}
    const path=plan(g,t,1,shared);
    if(final||!Number.isFinite(path.cost)||path.trains>p.trains){value-=t.points*2;continue}
    value+=t.points*.9-path.ids.filter(i=>!shared.has(i)).reduce((s,i)=>s+routes[i][2]*1.15+1.2,0);
    path.ids.forEach(i=>shared.add(i));
   }
   const length=[...shared].reduce((s,i)=>s+routes[i][2],0);
   value-=Math.max(0,length-p.trains*.65)*2;if(late)value-=length*2;
   if(value>best){best=value;ids=subset.map(t=>t.id)}
  }
  return {kind:"keep",ids};
 }
 const priorities=new Map<number,number>(),planned=new Set<number>();
 const tasks=pending.map(t=>({t,path:plan(g,t,1)})).filter(x=>x.path.trains<=p.trains&&Number.isFinite(x.path.cost)).sort((a,b)=>b.t.points/(b.path.cost+2)-a.t.points/(a.path.cost+2));
 for(const {t} of tasks){
  const path=plan(g,t,1,planned);if(path.trains>p.trains||!Number.isFinite(path.cost))continue;
  for(const i of path.ids){planned.add(i);priorities.set(i,(priorities.get(i)??0)+3+2*t.points/Math.max(2,path.trains)+(parallel[i].length===1?1:0)+(path.ids.length===1?10:0))}
 }
 const candidates=routes.flatMap(([a,b,n,c],i)=>{
  if(n>p.trains||!available(g,i))return [];
  const completes=pending.reduce((s,t)=>isTicketConnected({...g,owners:{...g.owners,[i]:me}},me,t)?s+t.points*2:s,0);
  const ownAdj=routes.some(([x,y],j)=>g.owners[j]===me&&(x===a||x===b||y===a||y===b));
  const payoff=scores[n]+(final?0:(priorities.get(i)??0)*(late?.65:1.45))+completes+(ownAdj?1.2:0);
  const color:TrainColor=c==="gray"?bestColor(g,i):c,missing=Math.max(0,n-holdings(g,color)-wilds(g));
  return [{i,n,color,missing,target:priorities.has(i),completes,value:payoff,rate:payoff/(1+missing*.8)}];
 });
 const legal=candidates.filter(x=>g.draws===0&&x.missing===0).sort((a,b)=>b.value-a.value);
 const best=legal[0],targets=candidates.filter(x=>x.target&&x.missing>0).sort((a,b)=>b.rate-a.rate),future=candidates.filter(x=>x.missing>0).sort((a,b)=>b.rate-a.rate);
 if(best&&(late||best.completes>0||best.target||(!tasks.length&&best.n>=4)||p.hand.length>=13||(!targets.length&&best.n>=3)))return {kind:"claim",route:best.i,color:best.color};
 if(!late&&!pending.length&&canDrawTickets(g)&&p.trains>=15&&p.trains<=32){
  const unseen=allTickets.filter(t=>!p.tickets.some(x=>x.id===t.id)),ready=unseen.filter(t=>isTicketConnected(g,me,t));
  if(ready.length>=Math.max(4,unseen.length*.25))return {kind:"tickets"};
 }
 const focus=(targets.length&&!late?targets:future).slice(0,4);
 const draws=g.market.flatMap((c,i)=>{
  if(!c||!canDraw(g,i))return [];
  let value=c==="wild"?1.1:.25*Math.min(5,holdings(g,c));
  const gains=focus.filter(x=>c===x.color||c==="wild"||(routes[x.i][3]==="gray"&&holdings(g,c)>=holdings(g,x.color))).map(x=>x.rate/(c==="wild"?1.75:1)).sort((a,b)=>b-a);
  value+=(gains[0]??0)+(gains[1]??0)*.12;
  return [{i,value:value+random()*.1}];
 });
 if(canDraw(g,null))draws.push({i:-1,value:1.8});draws.sort((a,b)=>b.value-a.value);
 if(draws.length)return {kind:"draw",index:draws[0].i<0?null:draws[0].i};
 if(best)return {kind:"claim",route:best.i,color:best.color};
 if(canDrawTickets(g))return {kind:"tickets"};return {kind:"pass"};
}

export function chooseBotAction(g:Game,difficulty:Difficulty,random:()=>number=Math.random):BotAction|null{
 if(g.ended)return null;
 if(difficulty==="expert")return expertAction(g,random);
 if(difficulty==="hard")return hardAction(g,random);
 if(difficulty==="normal")return normalAction(g,random);
 const level=tiers[difficulty],p=g.players[g.active],preferred=new Set<number>(),priority=new Map<number,number>();
 const pending=p.tickets.filter(t=>!isTicketConnected(g,g.active,t));
 const normal=level===1;
 const phase=p.trains>=30?0:p.trains>=12?1:2;
 for(const t of [...pending].sort((a,b)=>b.points-a.points)){
  const path=plan(g,t,level,level>=1?preferred:new Set());
  if(path.trains>p.trains)continue;
  for(const i of path.ids){preferred.add(i);priority.set(i,(priority.get(i)??0)+2+t.points/Math.max(2,path.trains))}
 }
 if(g.pendingTickets.length){
  if(normal&&g.initialRemaining>0){
   const list=g.pendingTickets,min=minimumTickets(g);let best=-Infinity,ids:number[]=[];
   for(let mask=1;mask<1<<list.length;mask++){
    const subset=list.filter((_,i)=>(mask&(1<<i))!==0);if(subset.length!==min)continue;
    const shared=new Set<number>();let value=0;
    for(const t of [...subset].sort((a,b)=>b.points-a.points)){
     const path=plan(g,t,1,shared);value+=t.points*1.1-path.ids.filter(i=>!shared.has(i)).reduce((sum,i)=>sum+routes[i][2]*.85+1,0);path.ids.forEach(i=>shared.add(i));
    }
    if(value>best){best=value;ids=subset.map(t=>t.id)}
   }
   return {kind:"keep",ids};
  }
  const ranked=g.pendingTickets.map(t=>{const path=plan(g,t,level,preferred);const done=isTicketConnected(g,g.active,t);return {t,done,value:done?t.points+30:path.trains>p.trains?-1000:t.points*.7-path.cost*(level===0?.7:1.2)}}).sort((a,b)=>b.value-a.value);
  const min=minimumTickets(g);return {kind:"keep",ids:ranked.filter((r,i)=>i<min||r.done||(level>=1&&g.initialRemaining>0&&r.value>2&&ranked.slice(0,i+1).reduce((s,x)=>s+plan(g,x.t,level,preferred).trains,0)<=p.trains*.8)).map(r=>r.t.id)}
 }
 const claims=routes.flatMap(([a,b,n],i)=>claimOptions(g,i).map(color=>{
  const ownAdj=routes.some(([x,y],j)=>g.owners[j]===g.active&&(x===a||x===b||y===a||y===b));
  const enemyAdj=level>=2?routes.filter(([x,y],j)=>g.owners[j]!==undefined&&g.owners[j]!==g.active&&(x===a||x===b||y===a||y===b)).length:0;
  const usedWild=Math.max(0,n-holdings(g,color));
  const completes=level>=1?pending.reduce((sum,t)=>isTicketConnected({...g,owners:{...g.owners,[i]:g.active}},g.active,t)?sum+t.points*2:sum,0):0;
  const value=(priority.get(i)??0)*(level===0?2:level===1?[3.5,3,1.5][phase]:1.65)+scores[n]*(level===0?.55:level===1?[1.1,1.5,2][phase]:level===2?1.9:2.15)+completes*(level===3?1.2:1)+(level>=2&&ownAdj?2.5:normal&&ownAdj?1.4:0)+(level===3?Math.min(2,enemyAdj*.3):0)-usedWild*(normal&&n<=2?2.5:level>=1?1.4:.3)+(level===0?random()*3:random()*.2);
  return {i,color,value,target:preferred.has(i),completes}
 })).sort((a,b)=>b.value-a.value);
 const target=[...preferred].filter(i=>available(g,i)&&routes[i][2]<=p.trains).sort((a,b)=>(priority.get(b)??0)-(priority.get(a)??0));
 const urgent=g.finalTurns!==null||p.trains<=5||g.players.some((q,i)=>i!==g.active&&q.trains<=5);
 const best=claims[0];
 if(best&&(level===0?(best.target||urgent||target.length===0||p.hand.length>=12||best.value>=12):(urgent||(level===1&&best.completes>0)||routes[best.i][2]>=4||p.hand.length>=12||(best.target&&(normal||routes[best.i][2]>=2))||(best.target&&best.value>=14)||(!target.length&&p.hand.length>=8))))return {kind:"claim",route:best.i,color:best.color};
 // Only draw tickets with a developed network, enough trains and no endgame pressure.
 if(level>=1&&!pending.length&&!urgent&&p.trains>=20&&p.trains<=32&&canDrawTickets(g)&&p.hand.length>=7&&random()<(level===3?.10:.04))return {kind:"tickets"};
 const draws=g.market.flatMap((c,i)=>{
  if(!c||!canDraw(g,i))return [];
  let value=c==="wild"?2.5:Math.min(holdings(g,c),5)*.25+.8;
  if(level>=1){let potential=0;for(let i=0;i<routes.length;i++){const n=routes[i][2];if(n<4||n>p.trains||!available(g,i))continue;const color=bestColor(g,i),missing=n-holdings(g,color)-wilds(g);if(missing<=0||!(c===color||c==="wild"||(routes[i][3]==="gray"&&holdings(g,c)>=holdings(g,color)-1)))continue;potential=Math.max(potential,scores[n]/(missing+1)*(.65+level*.22)*(c==="wild"?.5:1))}value+=potential;}
  for(const route of (normal?target.slice(0,3):target)){const n=routes[route][2],color=bestColor(g,route),missing=n-holdings(g,color)-wilds(g);if(missing<=0)continue;if(c===color||c==="wild")value+=Math.min(level===0?4:level===1?3.5:2.5,(priority.get(route)??1)/Math.max(1,missing))*(c==="wild"?.6:1)}
  return [{index:i,value:value+(level===0?random()*2:random()*.1)}]
 });
 if(canDraw(g,null))draws.push({index:-1,value:level===0?1.8+random():2.1});
 draws.sort((a,b)=>b.value-a.value);
 if(draws.length)return {kind:"draw",index:draws[0].index<0?null:draws[0].index};
 if(best)return {kind:"claim",route:best.i,color:best.color};
 if(canDrawTickets(g))return {kind:"tickets"};
 return {kind:"pass"};
}
export function applyBotAction(g:Game,a:BotAction,random:()=>number=Math.random):Game{
 switch(a.kind){case "draw":return draw(g,a.index,random);case "claim":return claim(g,a.route,a.color);case "tickets":return drawTickets(g);case "keep":return resolveTickets(g,a.ids);case "pass":return pass(g)}
}
export function botStep(g:Game,d:Difficulty,random:()=>number=Math.random){const a=chooseBotAction(g,d,random);return a?applyBotAction(g,a,random):g}
