import {COLORS,PENALTIES,legalActions,sourceTiles,wallColumn,scoreTile,bonuses,draftTiles,canPlace,type Game,type Action,type Player,type Tile} from "./engine";
export const difficulties=["easy","normal","hard","expert"] as const;
export type Difficulty=typeof difficulties[number];
export const difficultyGuide:Record<Difficulty,string>={easy:"Completes simple patterns and avoids excess tiles.",normal:"Balances wall adjacency, pattern progress and floor penalties.",hard:"Anticipates opponents, blocks valuable groups and plans bonuses.",expert:"Minimax for duels; Max-N predicts independent opponents in multiplayer."};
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
// Max-N: every opponent maximizes their own utility, not a coalition against the root.
function utilities(g:Game){const values=g.players.map(p=>progressValue(p,g));const end=g.phase==="scoring"&&g.players.some(p=>futureWall(p).some(r=>r.every(Boolean)));const v=end?g.players.map(p=>finishPoints(p)+bonuses({...p,wall:futureWall(p)}).bonus):values;return v.map((x,i)=>{const other=v.filter((_,j)=>j!==i),lead=x-Math.max(...other);return end?x+lead*1.7+(lead>0?40:lead<0?-40:0):x-.38*Math.max(...other)-.08*other.reduce((s,z)=>s+z,0)/other.length})}
function maxN(g:Game,depth:number):number[]{if(depth<=0||g.phase!=="draft")return utilities(g);const player=g.active;const list=ranked(g,"hard").slice(0,2);let best:number[]|null=null;for(const {a} of list){const n=draftTiles(g,a);if(n===g)continue;const u=maxN(n,depth-1);if(!best||u[player]>best[player])best=u}return best??utilities(g)}
function multiplayerExpert(g:Game,list:Ranked[]):Action{const root=g.active;let best=list[0].a,value=-Infinity;for(const candidate of list.slice(0,6)){const n=draftTiles(g,candidate.a);if(n===g)continue;const future=maxN(n,g.players.length-1);const score=future[root]+.5*candidate.value;if(score>value){value=score;best=candidate.a}}return best}
export function chooseAction(g:Game,levelOrRng:Difficulty|(()=>number)="normal",random:()=>number=Math.random):Action|null{
 const level=typeof levelOrRng==="function"?"normal":levelOrRng,rng=typeof levelOrRng==="function"?levelOrRng:random;
 const list=ranked(g,level);if(!list.length)return null;
 if(level==="easy"){const top=list.filter(x=>x.value>=list[0].value-1.1).slice(0,3);return top[Math.min(top.length-1,Math.floor(rng()*top.length))].a}
 if(level==="normal")return list[0].a;
 if(level==="expert"&&g.players.length>2)return multiplayerExpert(g,list);
 const root=g.active,expert=level==="expert",width=expert?10:5,depth=expert?(g.players.length===2?4:g.players.length):1;
 let best=list[0].a,bestValue=-Infinity;
 for(const {a,value} of list.slice(0,width)){const next=draftTiles(g,a);if(next===g)continue;const budget={nodes:expert?90:15};const score=search(next,root,depth,budget,-Infinity,Infinity)+value*(expert?.18:.42);if(score>bestValue){bestValue=score;best=a}}
 return best
}
