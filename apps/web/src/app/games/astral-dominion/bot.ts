import {available,bonuses,COLORS,ENERGIES,LIMIT,score,TARGET,total,payment,type Action,type Energy,type Player,type State,type Structure,type Guardian} from "./engine.js";
export const difficulties=["easy","normal","hard","expert"] as const;
export type Difficulty=typeof difficulties[number];
export const difficultyGuide:Record<Difficulty,string>={
 easy:"Simple purchases, nearest affordable target and varied gem choices.",
 normal:"Plans efficient purchases, permanent bonuses, nobles, token returns and the endgame.",
 hard:"Adds multi-turn planning, resource scarcity and public opponent threats.",
 expert:"Adds bounded multi-turn beam search and predicted public opponent replies."
};
export const difficultyGuideVI:Record<Difficulty,string>={
 easy:"Mua thẻ đơn giản, chọn mục tiêu gần và thu thập gem linh hoạt.",
 normal:"Tối ưu chi phí, bonus, quý tộc, trả gem và vòng cuối.",
 hard:"Lập kế hoạch nhiều lượt, đánh giá khan hiếm gem và đe dọa từ đối thủ.",
 expert:"Tìm kiếm có giới hạn qua nhiều bước và dự đoán lượt đối thủ bằng thông tin công khai."
};
type Stock=Player["tokens"];
type Position={p:Player;bank:Stock;market:Structure[];guardians:Guardian[];deckCounts:number[];unknownReserved:number};
type Context={level:Difficulty;stage:number;pointWeight:number;engineWeight:number;opponents:Player[];finalRound:boolean};
type Ranked={action:Action;position:Position;value:number};
const targetCards=(x:Position)=>[...x.p.sealed,...x.market];
function hold(p:Player,tokens:Stock):Player{return {...p,tokens};}
function estimate(p:Player,c:Structure,bank:Stock,scarcity:boolean,b=bonuses(p)){
 const deficits=COLORS.map(k=>({k,n:Math.max(0,c.cost[k]-b[k]-p.tokens[k])}));
 // Spend hypothetical wild gems against the hardest deficits first.
 let gold=p.tokens.gold;
 for(;gold>0;gold--){
  const need=deficits.filter(d=>d.n>0).sort((a,b)=>(b.n+(scarcity?Math.max(0,b.n-bank[b.k])*2:0))-(a.n+(scarcity?Math.max(0,a.n-bank[a.k])*2:0)))[0];
  if(!need)break;need.n--;
 }
 const sum=deficits.reduce((n,d)=>n+d.n,0);
 const bottleneck=Math.max(0,...deficits.map(d=>d.n/(bank[d.k]>=4?1.8:1)));
 const shortage=scarcity?deficits.reduce((n,d)=>n+Math.max(0,d.n-bank[d.k]),0):0;
 return {missing:sum,turns:Math.max(sum/2.6,bottleneck)+shortage*.45};
}
function nobleNeed(p:Player,g:Guardian){const b=bonuses(p);return COLORS.reduce((n,k)=>n+Math.max(0,g.cost[k]-b[k]),0);}
function noblePotential(p:Player,guards:Guardian[]){
 const sorted=guards.map(g=>nobleNeed(p,g)).sort((a,b)=>a-b);
 return (sorted[0]===undefined?0:1/(1+sorted[0]))+(sorted[1]===undefined?0:.25/(1+sorted[1]));
}
function targets(x:Position,ctx:Context){
 const cards=targetCards(x),p=x.p,b=bonuses(p),demand=Object.fromEntries(COLORS.map(k=>[k,0])) as Record<typeof COLORS[number],number>;
 for(const c of cards)for(const k of COLORS)demand[k]+=Math.min(Math.max(0,c.cost[k]-b[k]),3)*(1+c.points*.25);
 const before=noblePotential(p,x.guardians);
 const util=Object.fromEntries(COLORS.map(k=>{
  const after={...b,[k]:b[k]+1};
  const sorted=x.guardians.map(g=>COLORS.reduce((n,c)=>n+Math.max(0,g.cost[c]-after[c]),0)).sort((a,b)=>a-b);
  const potential=(sorted[0]===undefined?0:1/(1+sorted[0]))+(sorted[1]===undefined?0:.25/(1+sorted[1]));
  return [k,ctx.engineWeight/(1+b[k]*.22)+(ctx.level==="easy"?0:Math.min(2,demand[k]/Math.max(1,cards.length))*.35+(potential-before)*5)];
 })) as Record<typeof COLORS[number],number>;
 return cards.map(c=>{
  const e=estimate(p,c,x.bank,ctx.level==="hard"||ctx.level==="expert",b);
  const utility=c.points*ctx.pointWeight+util[c.bonus];
  return {c,...e,utility,efficiency:utility/(1+e.turns+.08*e.missing)};
 }).sort((a,b)=>b.efficiency-a.efficiency||a.missing-b.missing);
}
// Only the acting player's reserve identities and public information enter the evaluation.
function positionValue(x:Position,ctx:Context){
 const p=x.p,b=bonuses(p),points=score(p);
 const ranked=targets(x,ctx);
 const engine=COLORS.reduce((n,k)=>n+ctx.engineWeight*(Math.log(1+b[k]*.25)/Math.log(1.25)),0);
 const options=(ranked[0]?.efficiency??0)*.78+(ranked[1]?.efficiency??0)*.25+(ranked[2]?.efficiency??0)*.10;
 const hand=Math.min(total(p.tokens),LIMIT)*.17+p.tokens.gold*.25;
 const noble=ctx.level==="easy"?0:noblePotential(p,x.guardians)*6;
 const reserved=p.sealed.reduce((n,c)=>n+Math.min(1.2,(c.points*ctx.pointWeight+ctx.engineWeight)*.08),0)-(p.sealed.length+x.unknownReserved)*.35;
 return points*ctx.pointWeight+engine+options+hand+noble+reserved;
}
function clone(x:Position):Position{return {...x,p:{...x.p,tokens:{...x.p.tokens},built:[...x.p.built],sealed:[...x.p.sealed],guardians:[...x.p.guardians]},bank:{...x.bank},market:[...x.market],guardians:[...x.guardians],deckCounts:[...x.deckCounts]};}
function take(x:Position,color:Energy,n:number){x.bank[color]-=n;x.p.tokens[color]+=n;}
function bestReturn(x:Position,ctx:Context):Energy|undefined{
 let best:Energy|undefined,v=-Infinity;
 for(const color of ENERGIES)if(x.p.tokens[color]>0){
  const tokens={...x.p.tokens,[color]:x.p.tokens[color]-1};
  const candidate={...x,p:hold(x.p,tokens)};
  const value=positionValue(candidate,ctx);
  if(value>v){v=value;best=color;}
 }
 return best;
}
function trim(x:Position,ctx:Context){while(total(x.p.tokens)>LIMIT){const color=bestReturn(x,ctx);if(!color)break;take(x,color,-1);}}
function claimNoble(x:Position,ctx:Context){
 const options=x.guardians.filter(g=>nobleNeed(x.p,g)===0);
 if(!options.length)return;
 // Prefer denying a noble closest to an opponent's tableau; no secret hand needed.
 options.sort((a,b)=>Math.min(...ctx.opponents.map(p=>nobleNeed(p,a)),Infinity)-Math.min(...ctx.opponents.map(p=>nobleNeed(p,b)),Infinity));
 const g=options[0];x.p.guardians.push(g);x.guardians=x.guardians.filter(y=>y.id!==g.id);
}
function simulate(original:Position,a:Action,ctx:Context):Position{
 const x=clone(original);
 switch(a.kind){
  case "gather":for(const k of a.colors)take(x,k,1);break;
  case "focus":take(x,a.color,2);break;
  case "return":take(x,a.color,-1);break;
  case "seal":{const card=x.market.find(c=>c.id===a.id);if(card){x.market=x.market.filter(c=>c.id!==a.id);x.p.sealed.push(card);}if(x.bank.gold>0)take(x,"gold",1);break;}
  case "sealDeck":x.deckCounts[a.tier-1]--;x.unknownReserved++;if(x.bank.gold>0)take(x,"gold",1);break; // unknown card is never peeked at
  case "build":{const c=targetCards(x).find(y=>y.id===a.id);if(c){const pay=payment(x.p,c).pay;for(const k of ENERGIES)take(x,k,-pay[k]);x.p.built.push(c);x.p.sealed=x.p.sealed.filter(y=>y.id!==a.id);x.market=x.market.filter(y=>y.id!==a.id);}break;}
  case "guardian":{const g=x.guardians.find(y=>y.id===a.id);if(g){x.p.guardians.push(g);x.guardians=x.guardians.filter(y=>y.id!==a.id);}return x;}
  case "pass":break;
 }
 trim(x,ctx);claimNoble(x,ctx);return x;
}
function moves(x:Position):Action[]{
 const actions:Action[]=[];
 const inBank=COLORS.filter(c=>x.bank[c]>0),n=Math.min(3,inBank.length);
 for(let mask=1;mask<(1<<inBank.length);mask++){const colors=inBank.filter((_,i)=>mask&(1<<i));if(colors.length===n)actions.push({kind:"gather",colors});}
 for(const color of COLORS)if(x.bank[color]>=4)actions.push({kind:"focus",color});
 for(const card of targetCards(x))if(payment(x.p,card).affordable)actions.push({kind:"build",id:card.id});
 if(x.p.sealed.length+x.unknownReserved<3)for(const c of x.market)actions.push({kind:"seal",id:c.id});
 // Blind reserves cannot be forecast faithfully; only available on the real root.
 return actions.length?actions:[{kind:"pass"}];
}
function threat(x:Position,ctx:Context,a:Action){
 if(ctx.level==="easy"||ctx.level==="normal")return 0;
 if(a.kind==="guardian"){const g=x.guardians.find(y=>y.id===a.id);return g?Math.max(0,...ctx.opponents.map(q=>2/(1+nobleNeed(q,g)))):0;}
 if(a.kind!=="build"&&a.kind!=="seal")return 0;
 const c=x.market.find(y=>y.id===a.id);if(!c)return 0;
 let value=0;
 for(const q of ctx.opponents){
  const d=estimate(q,c,x.bank,true);
  const imminent=score(q)+c.points>=TARGET;
  if(d.missing===0)value=Math.max(value,(imminent?7:Math.max(.25,c.points*.32)));
  else if(d.turns<=1.1)value=Math.max(value,imminent?2.5:c.points*.15);
 }
 return value;
}
function rank(x:Position,actions:Action[],ctx:Context,base: number):Ranked[]{
 return actions.map(action=>{
  const after=simulate(x,action,ctx);
  let value=positionValue(after,ctx)-base;
  const vp=score(after.p);
  if(vp>=TARGET)value+=100+vp*2;
  if(ctx.finalRound){value+=10*(vp-score(x.p));if(action.kind!=="build"&&action.kind!=="guardian")value-=9;}
  if(action.kind==="seal"||action.kind==="sealDeck")value-=.5+(x.p.sealed.length+x.unknownReserved)*.35+(action.kind==="sealDeck"?.5:0);
  if(action.kind==="build"){
   // Favor concrete progress over unrealized target potential.
   const c=targetCards(x).find(y=>y.id===action.id);
   if(c)value+=.6+(c.points>0?.4:0);
  }
  if(action.kind==="pass")value-=10;
  if(action.kind==="gather"||action.kind==="focus"){
   if(ENERGIES.every(c=>after.p.tokens[c]===x.p.tokens[c]))value-=4;
  }
  value+=threat(x,ctx,action);
  return {action,position:after,value};
 }).sort((a,b)=>b.value-a.value);
}
// Model likely purchases from public opponent resources only. Unknown reserves/deck order never enter.
function publicReplies(x:Position,ctx:Context):Position{
 const out=clone(x);
 for(const q of ctx.opponents){
  const buy=out.market.filter(c=>payment(q,c).affordable).sort((a,b)=>(b.points*4-total(payment(q,b).pay)*.12)-(a.points*4-total(payment(q,a).pay)*.12))[0];
  if(buy){out.market=out.market.filter(c=>c.id!==buy.id);const pay=payment(q,buy).pay;for(const c of ENERGIES)out.bank[c]+=pay[c];}
  // No guessed gem choice, private card or hidden replacement.
 }
 return out;
}
function context(s:State,level:Difficulty):Context{
 const p=s.players[s.turn],opponents=s.players.filter(q=>q.id!==p.id).map(q=>({...q,sealed:[]}));
 const stage=Math.min(1,Math.max(score(p),...opponents.map(score))/TARGET);
 return {level,stage,pointWeight:4.3+stage*1.6,engineWeight:3.4*(1-stage)+.55,opponents,finalRound:s.finalRound};
}
export function chooseBotAction(s:State,level:Difficulty="normal",rng:()=>number=Math.random):Action|null{
 const actions=available(s);if(!actions.length)return null;if(actions.length===1)return actions[0];
 const p=s.players[s.turn],ctx=context(s,level);
 const x:Position={p,bank:s.bank,market:s.market.flat(),guardians:s.guardians,deckCounts:s.decks.map(d=>d.length),unknownReserved:0};
 if(s.phase==="guardian"){
  if(level==="easy")return actions[Math.floor(rng()*actions.length)];
  return rank(x,actions,ctx,positionValue(x,ctx))[0].action;
 }
 if(s.phase==="return"){
  const color=bestReturn(x,ctx);
  return actions.find(a=>a.kind==="return"&&a.color===color)??actions[0];
 }
 const base=positionValue(x,ctx),ranked=rank(x,actions,ctx,base);
 if(level==="easy"){
  // Beginner: one-step purchases, nearest targets, and some variety in collection.
  return ranked.map(r=>({r,value:r.value+rng()*2.4})).sort((a,b)=>b.value-a.value)[0].r.action;
 }
 if(level==="normal"||ctx.finalRound||ranked[0].value>95)return ranked[0].action;
 const expert=level==="expert",width=expert?4:3;
 let best=ranked[0].action,bestValue=-Infinity;
 for(const row of ranked.slice(0,width)){
  const next=expert?publicReplies(row.position,ctx):row.position;
  const response=rank(next,moves(next),ctx,positionValue(next,ctx)).slice(0,expert?2:1);
  let future=-Infinity;
  for(const reply of response){
   let value=reply.value;
   if(expert&&score(reply.position.p)<TARGET){
    const p2=reply.position;
    const third=rank(p2,moves(p2),ctx,positionValue(p2,ctx))[0];
    value+=(third?.value??0)*.45;
   }
   future=Math.max(future,value);
  }
  const value=row.value+Math.max(-5,future)*(expert?.76:.64);
  if(value>bestValue){bestValue=value;best=row.action;}
 }
 return best;
}
