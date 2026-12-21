import {COLORS,PENALTIES,legalActions,sourceTiles,wallColumn,scoreTile,bonuses,draftTiles,canPlace,type Game,type Action,type Player,type Tile} from "./engine.js";
export const difficulties=["easy","normal","hard","expert"] as const;
export type Difficulty=typeof difficulties[number];
export const difficultyGuide:Record<Difficulty,string>={easy:"Completes simple patterns and avoids excess tiles.",normal:"Balances wall adjacency, pattern progress and floor penalties.",hard:"Predicts one complete turn cycle, prioritizes scarce tiles and manages floor penalties.",expert:"Minimax for duels; adaptive opponent models, scarcity and full-round rollouts in multiplayer."};
type Ranked={a:Action;value:number};
const penalty=(n:number)=>PENALTIES.slice(0,Math.min(7,n)).reduce((s,x)=>s+x,0);
function groups(g:Game){return [...g.factories,g.center]}
function remaining(g:Game,c:Tile){return groups(g).reduce((n,f)=>n+f.filter(t=>t===c).length,0)}
function futureWall(p:Player){const w=p.wall.map(r=>[...r]);p.lines.forEach((l,r)=>{if(l.length===r+1)w[r][wallColumn(r,l[0])]=l[0]});return w}
function finishPoints(p:Player){const w=p.wall.map(r=>[...r]);let score=p.score;for(let r=0;r<5;r++){const l=p.lines[r];if(l.length===r+1){const c=wallColumn(r,l[0]);w[r][c]=l[0];score+=scoreTile(w,r,c)}}return Math.max(0,score-penalty(p.floor.length))}
function progressValue(p:Player,g:Game){const w=futureWall(p),b=bonuses({...p,wall:w});let v=finishPoints(p)+b.bonus;for(let r=0;r<5;r++){const line=p.lines[r],n=line.length;if(n&&n<r+1){const col=wallColumn(r,line[0]);const available=remaining(g,line[0]);const ratio=n/(r+1);v+=ratio*(1.6+scoreTile(w,r,col)*.6)*(available>=r+1-n?1:.62)}}
 for(let c=0;c<5;c++){const n=w.filter(r=>r[c]!==null).length;v+=.24*n*n}
 for(const color of COLORS){const n=w.filter(r=>r.includes(color)).length;v+=.31*n*n}
 for(let r=0;r<5;r++){const n=w[r].filter(Boolean).length;v+=.13*n*n}
 return v}
function staticAction(g:Game,a:Action,level:Difficulty){const p=g.players[g.active],count=sourceTiles(g,a.source).filter(t=>t===a.color).length,marker=Number(a.source==="center"&&g.tokenAvailable),room=a.row==="floor"?0:a.row+1-p.lines[a.row].length,used=Math.min(room,count),overflow=count-used,loss=penalty(p.floor.length+marker+overflow)-penalty(p.floor.length);
 if(level==="easy"){const points=a.row==="floor"?0:scoreTile(p.wall,a.row,wallColumn(a.row,a.color));return used*1.05+Number(room>0&&used===room)*(3.6+points*.65)-loss*1.9-overflow*.8-marker*.15;}
 if(a.row==="floor")return -loss*1.5-overflow*.9+marker*.3;
 const row=a.row,col=wallColumn(row,a.color),w=futureWall(p),points=scoreTile(w,row,col),complete=used===room,need=room-used;
 const available=Math.max(0,remaining(g,a.color)-count),chance=complete?1:Math.min(.88,available/(Math.max(1,need)*g.players.length));
 const rowCount=w[row].filter(Boolean).length,colCount=w.filter(r=>r[col]!==null).length,colorCount=w.filter(r=>r.includes(a.color)).length;
 let value=used*.75+(complete?3.1+points:chance*(1.2+points*.65))-loss*1.7-overflow*.45+marker*.55;
 if(level==="normal")return value;
 value+=(complete?1:chance*.45)*(rowCount*.33+colCount*.65+colorCount*.8+(colCount===4?5:0)+(colorCount===4?7:0));
 // Deny only publicly visible, useful matching groups; penalise gifting valuable leftovers.
 let deny=0,gift=0;for(let i=0;i<g.players.length;i++){if(i===g.active)continue;const q=g.players[i];for(let r=0;r<5;r++){if(!canPlace(q,a.color,r))continue;const need=r+1-q.lines[r].length;if(need<=count)deny=Math.max(deny,1+scoreTile(futureWall(q),r,wallColumn(r,a.color))*.4+(q.lines[r].length?1:0))}
 if(a.source!=="center"){const leftovers=sourceTiles(g,a.source).filter(t=>t!==a.color);for(const color of new Set(leftovers)){const n=leftovers.filter(t=>t===color).length+g.center.filter(t=>t===color).length;for(let r=0;r<5;r++)if(canPlace(q,color,r)&&q.lines[r].length&&r+1-q.lines[r].length<=n)gift=Math.max(gift,1.2+scoreTile(futureWall(q),r,wallColumn(r,color))*.25)}}}
 value+=deny*.65-gift*.5;
 if(complete&&rowCount===4){const own=finishPoints(p)+bonuses(p).bonus,lead=own-Math.max(...g.players.filter((_,i)=>i!==g.active).map(q=>finishPoints(q)+bonuses(q).bonus));value+=lead>=0?3:Math.max(-9,lead*.32)}
 return value}
function ranked(g:Game,level:Difficulty):Ranked[]{return legalActions(g).map(a=>({a,value:staticAction(g,a,level)})).sort((a,b)=>b.value-a.value)}
function evaluate(g:Game,root:number){const values=g.players.map(p=>progressValue(p,g));const ended=g.phase==="scoring"&&g.players.some(p=>futureWall(p).some(r=>r.every(Boolean)));if(ended){const exact=g.players.map(p=>finishPoints(p)+bonuses({...p,wall:futureWall(p)}).bonus);const lead=exact[root]-Math.max(...exact.filter((_,i)=>i!==root));return exact[root]+lead*1.7+(lead>0?40:lead<0?-40:0)}
 const other=values.filter((_,i)=>i!==root);return values[root]-.68*Math.max(...other)-.14*other.reduce((s,x)=>s+x,0)/other.length}
type Budget={nodes:number};
function search(g:Game,root:number,depth:number,budget:Budget,alpha:number,beta:number):number{
 if(depth===0||g.phase!=="draft"||budget.nodes<=0)return evaluate(g,root);
 budget.nodes--;const candidates=ranked(g,"hard").slice(0,g.players.length===2?5:3);if(!candidates.length)return evaluate(g,root);
 const maximize=g.active===root;let value=maximize?-Infinity:Infinity;
 for(const {a} of candidates){const next=draftTiles(g,a);if(next===g)continue;const v=search(next,root,depth-1,budget,alpha,beta);if(maximize){value=Math.max(value,v);alpha=Math.max(alpha,value)}else{value=Math.min(value,v);beta=Math.min(beta,value)}if(beta<=alpha||budget.nodes<=0)break}
 return Number.isFinite(value)?value:evaluate(g,root)}
// Expert V3. Public state only; adaptive opponent policies, scarcity, full-round rollouts.
function expertValue(g:Game,root:number){
 const terminal=g.phase==="scoring"&&g.players.some(p=>futureWall(p).some(r=>r.every(Boolean)));
 const values=g.players.map(p=>{
  const w=futureWall(p),base=finishPoints(p)+bonuses({...p,wall:w}).bonus;
  if(terminal)return base;
  let v=base;
  for(let r=0;r<5;r++){const l=p.lines[r];if(l.length&&l.length<r+1){const need=r+1-l.length,avail=remaining(g,l[0]);v+=l.length/(r+1)*(2.4+scoreTile(w,r,wallColumn(r,l[0]))*.55)*(avail>=need?1:.73)}}
  for(let c=0;c<5;c++){let n=0;for(let r=0;r<5;r++)if(w[r][c])n++;v+=.26*n*n}
  for(const color of COLORS){let n=0;for(let r=0;r<5;r++)if(w[r].includes(color))n++;v+=.31*n*n}
  for(const r of w){const n=r.filter(Boolean).length;v+=.18*n*n}
  return v
 });
 const own=values[root],other=values.filter((_,i)=>i!==root),lead=own-Math.max(...other);
 if(terminal){const rows=futureWall(g.players[root]).filter(r=>r.every(Boolean)).length;const wins=g.players.every((p,i)=>i===root||own>values[i]||(own===values[i]&&rows>=futureWall(p).filter(r=>r.every(Boolean)).length));return own*.4+lead*1.4+(wins?70:-70)}
 return own+.48*lead+.55*Number(g.starter===root&&!g.tokenAvailable)
}
function expertRank(g:Game):Ranked[]{
 const p=g.players[g.active],w=futureWall(p),counts=COLORS.map(c=>remaining(g,c)),total=counts.reduce((s,n)=>s+n,0);
 return legalActions(g).map(a=>{
  const count=sourceTiles(g,a.source).filter(t=>t===a.color).length,marker=Number(a.source==="center"&&g.tokenAvailable),room=a.row==="floor"?0:a.row+1-p.lines[a.row].length,used=Math.min(room,count),extra=count-used,loss=penalty(p.floor.length+extra+marker)-penalty(p.floor.length);
  let value=-loss*1.65-extra*.55+marker*.65;
  if(a.row!=="floor"){
   const r=a.row,c=wallColumn(r,a.color),complete=used===room,need=room-used,points=scoreTile(w,r,c),avail=counts[COLORS.indexOf(a.color)]-count;
   const row=w[r].filter(Boolean).length,col=w.filter(x=>x[c]!==null).length,color=w.filter(x=>x.includes(a.color)).length;
   const chance=complete?1:Math.min(.9,avail/Math.max(1,need*g.players.length*.7));
   value+=used*.9+(complete?3.2+points:chance*(2+points*.7))+(complete?1:chance*.4)*(row*.25+col*.65+color*.75+(col===4?4:0)+(color===4?6:0));
   if(!complete&&avail<need)value-=.65;
   if(complete&&row===4){const projected=finishPoints(p)+points+bonuses(p).bonus;const lead=projected-Math.max(...g.players.filter((_,i)=>i!==g.active).map(q=>finishPoints(q)+bonuses({...q,wall:futureWall(q)}).bonus));value+=lead>=0?2:Math.max(-8,lead*.25)}
  }
  // Scarcity and forced overflow pressure, using only exposed factory/center tiles.
  if(total>0&&a.row!=="floor")value+=Math.min(.75,used/(Math.max(1,counts[COLORS.indexOf(a.color)])))*.7;
  return {a,value}
 }).sort((a,b)=>b.value-a.value)
}
// Infer an opponent's current priorities from their visible board rather than identity or configured difficulty.
function opponentMove(g:Game,scenario:number,step:number){
 const p=g.players[g.active],w=futureWall(p),filled=p.lines.filter((l,r)=>l.length===r+1).length;
 const mature=w.flat().filter(Boolean).length;
 const policy=scenario===0?"normal":scenario===1?(mature>=9||filled>=2?"expert":"normal"):"expert";
 const list=policy==="expert"?expertRank(g):ranked(g,"normal");
 if(!list.length)return null;
 if(scenario===2&&list.length>1&&list[1].value>=list[0].value-.8&&(step+g.active)%3===0)return list[1].a;
 return list[0].a
}
function rollout(g:Game,root:number,scenario:number){
 let n=g,step=0;
 while(n.phase==="draft"&&step<40){const a=n.active===root?expertRank(n)[0]?.a:opponentMove(n,scenario,step);if(!a)break;const next=draftTiles(n,a);if(next===n)break;n=next;step++}
 return expertValue(n,root)
}
function multiplayerExpert(g:Game):Action|null{
 const root=g.active,list=expertRank(g);if(!list.length)return null;
 // Eliminate equivalent factory arrangements before evaluating candidates.
 const seen=new Set<string>(),unique:Ranked[]=[];
 for(const x of list){const a=x.a,key=(a.source==="center"?"center":sourceTiles(g,a.source).slice().sort().join(","))+":"+a.color+":"+a.row;if(seen.has(key))continue;seen.add(key);unique.push(x)}
 const candidates=unique.slice(0,6);let best=candidates[0].a,bestValue=-Infinity;
 for(const x of candidates){const n=draftTiles(g,x.a);if(n===g)continue;const scores=[rollout(n,root,0),rollout(n,root,1),rollout(n,root,2)];const mean=scores.reduce((s,v)=>s+v,0)/scores.length;const value=mean*.85+Math.min(...scores)*.15+x.value*.48;if(value>bestValue){bestValue=value;best=x.a}}
 return best
}
// Hard V2: independent opponents, one complete turn cycle, adaptive scoring.
function hardRank(g:Game):Ranked[]{
 const p=g.players[g.active],w=futureWall(p),counts=COLORS.map(c=>remaining(g,c));
 const nearEnd=g.players.some(q=>futureWall(q).some(r=>r.filter(Boolean).length>=4));
 return legalActions(g).map(a=>{
  const count=sourceTiles(g,a.source).filter(t=>t===a.color).length,marker=Number(a.source==="center"&&g.tokenAvailable),room=a.row==="floor"?0:a.row+1-p.lines[a.row].length,used=Math.min(room,count),extra=count-used,loss=penalty(p.floor.length+marker+extra)-penalty(p.floor.length);
  let value=-loss*1.95-extra*.65+marker*.65;
  if(a.row!=="floor"){
   const r=a.row,c=wallColumn(r,a.color),complete=used===room,need=room-used,points=scoreTile(w,r,c),avail=counts[COLORS.indexOf(a.color)]-count;
   const row=w[r].filter(Boolean).length,col=w.filter(x=>x[c]!==null).length,color=w.filter(x=>x.includes(a.color)).length;
   const chance=complete?1:Math.min(.85,avail/Math.max(1,need*g.players.length*.65));
   value+=used*.9+(complete?3.7+points:chance*(2.1+points*.7));
   value+=(complete?1:chance*.35)*(col*.45+color*.55+(col===4?5:0)+(color===4?7:0));
   if(!complete&&avail<need)value-=.85;
   if(nearEnd&&!complete)value-=1.25*(1-chance);
   if(complete&&row===4){const projected=finishPoints(p)+points+bonuses(p).bonus;const lead=projected-Math.max(...g.players.filter((_,i)=>i!==g.active).map(q=>finishPoints(q)+bonuses({...q,wall:futureWall(q)}).bonus));value+=lead>=0?2:Math.max(-7,lead*.25)}
   value+=.45*used/Math.max(1,counts[COLORS.indexOf(a.color)]);
  }
  // Blocking counts only if the next rival has a matching unfinished line and few alternatives.
  const q=g.players[(g.active+1)%g.players.length];
  if(a.row!=="floor")for(let r=0;r<5;r++){const l=q.lines[r];if(l.length&&l[0]===a.color&&canPlace(q,a.color,r)&&r+1-l.length<=count&&counts[COLORS.indexOf(a.color)]-count<r+1-l.length){value+=.6;break}}
  return {a,value}
 }).sort((a,b)=>b.value-a.value)
}
function hardV2(g:Game):Action|null{
 const root=g.active,list=hardRank(g);if(!list.length)return null;
 const unique:Ranked[]=[],seen=new Set<string>();
 for(const x of list){const a=x.a,key=(a.source==="center"?"center":sourceTiles(g,a.source).slice().sort().join(","))+":"+a.color+":"+a.row;if(seen.has(key))continue;seen.add(key);unique.push(x)}
 let best=unique[0].a,bestValue=-Infinity;
 for(const x of unique.slice(0,6)){
  let n=draftTiles(g,x.a);
  for(let step=0;step<g.players.length-1&&n.phase==="draft";step++){const a=ranked(n,"normal")[0]?.a;if(!a)break;n=draftTiles(n,a)}
  // Evaluate the next personal opportunity, without searching subsequent cycles.
  const future=n.phase==="draft"&&n.active===root?hardRank(n)[0]?.value??0:0;
  const value=expertValue(n,root)+x.value*.85+future*.6;
  if(value>bestValue){bestValue=value;best=x.a}
 }
 return best
}
export function chooseAction(g:Game,levelOrRng:Difficulty|(()=>number)="normal",random:()=>number=Math.random):Action|null{
 const level=typeof levelOrRng==="function"?"normal":levelOrRng,rng=typeof levelOrRng==="function"?levelOrRng:random;
 const list=ranked(g,level);if(!list.length)return null;
 if(level==="easy"){const top=list.filter(x=>x.value>=list[0].value-1.1).slice(0,3);return top[Math.min(top.length-1,Math.floor(rng()*top.length))].a}
 if(level==="normal")return list[0].a;
 if(level==="hard")return hardV2(g);
 if(level==="expert"&&g.players.length>2)return multiplayerExpert(g);
 const root=g.active,expert=level==="expert",width=expert?10:5,depth=expert?(g.players.length===2?4:g.players.length):1;
 let best=list[0].a,bestValue=-Infinity;
 for(const {a,value} of list.slice(0,width)){const next=draftTiles(g,a);if(next===g)continue;const budget={nodes:expert?90:15};const score=search(next,root,depth,budget,-Infinity,Infinity)+value*(expert?.18:.42);if(score>bestValue){bestValue=score;best=a}}
 return best
}
