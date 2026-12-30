import {available,bonuses,COLORS,ENERGIES,LIMIT,score,TARGET,total,payment,type Action,type Player,type State,type Structure} from "./engine.js";
export const difficulties=["easy","normal","hard","expert"] as const;
export type Difficulty=typeof difficulties[number];
export const difficultyGuide:Record<Difficulty,string>={easy:"Simple purchases and gem collection",normal:"Balances bonuses, points and affordable targets",hard:"Prioritizes efficient upgrades and nobles",expert:"Plans around the endgame and opponent threats"};
type Stock=Player["tokens"];
const targetCards=(s:State,p:Player)=>[...p.sealed,...s.market.flat()];
const missing=(p:Player,c:Structure)=>{const b=bonuses(p);return Math.max(0,COLORS.reduce((n,k)=>n+Math.max(0,c.cost[k]-b[k]-p.tokens[k]),0)-p.tokens.gold);};
function nobleProgress(s:State,p:Player){
 const b=bonuses(p);return Math.max(0,...s.guardians.map(g=>{const need=COLORS.reduce((n,k)=>n+Math.max(0,g.cost[k]-b[k]),0);return 1/(1+need);}));
}
function targets(s:State,p:Player,level:Difficulty){
 const cards=targetCards(s,p);
 const late=score(p)>=9,advanced=level==="hard"||level==="expert";
 return cards.map(c=>{
  const gap=missing(p,c);
  const weight=(1.8+c.points*(late?1.25:.75)+(advanced? (c.tier===1&&score(p)<5?.5:0):0));
  return {c,gap,value:weight/(1+gap*.85)+(p.sealed.some(x=>x.id===c.id)?.12:0)};
 }).sort((a,b)=>b.value-a.value||a.gap-b.gap);
}
function quality(s:State,p:Player,level:Difficulty){
 const ranked=targets(s,p,level);
 const lead=ranked[0]?.value??0;
 return lead+(ranked[1]?.value??0)*.28+(ranked[2]?.value??0)*.12+p.tokens.gold*.16+Math.min(total(p.tokens),LIMIT)*.035;
}
function withTokens(p:Player,tokens:Stock):Player{return {...p,tokens};}
// Return choices are explored only for the acting hand; no opponent reserves or hidden deck order is read.
function trim(s:State,p:Player,level:Difficulty):Player{
 let out=p;
 while(total(out.tokens)>LIMIT){
  let best:Player|undefined,bestValue=-Infinity;
  for(const color of ENERGIES)if(out.tokens[color]>0){
   const candidate=withTokens(out,{...out.tokens,[color]:out.tokens[color]-1});
   const value=quality(s,candidate,level);
   if(value>bestValue){best=candidate;bestValue=value;}
  }
  if(!best)break;out=best;
 }
 return out;
}
export function chooseBotAction(s:State,level:Difficulty="normal",rng:()=>number=Math.random):Action|null{
 const actions=available(s);if(!actions.length)return null;
 if(actions.length===1)return actions[0];
 const p=s.players[s.turn],ranked=targets(s,p,level),baseline=quality(s,p,level);
 const advanced=level==="hard"||level==="expert",expert=level==="expert",late=score(p)>=9||s.finalRound;
 function evaluate(a:Action):number{
  switch(a.kind){
   case "guardian":return 100;
   case "pass":return -100;
   case "return":return quality(s,withTokens(p,{...p.tokens,[a.color]:p.tokens[a.color]-1}),level);
   case "build":{
    const c=targetCards(s,p).find(x=>x.id===a.id);if(!c)return -100;
    const pay=payment(p,c).pay,tokens={...p.tokens};
    for(const k of ENERGIES)tokens[k]-=pay[k];
    const after={...p,built:[...p.built,c],sealed:p.sealed.filter(x=>x.id!==c.id),tokens};
    const nobleGain=nobleProgress(s,after)-nobleProgress(s,p);
    const eligibleNow=s.guardians.some(g=>COLORS.every(k=>bonuses(after)[k]>=g.cost[k]));
    const points=score(after)+(eligibleNow?3:0);
    if(points>=TARGET)return 1000+points;
    const expense=total(pay);
    const future=advanced?Math.max(0,quality(s,after,level)-baseline)*.5:0;
    return 8+c.points*(late?3:1.8)+(late?.3:1.4)+nobleGain*(advanced?5:2)+(eligibleNow?5:0)-expense*.12+future;
   }
   case "gather":case "focus":{
    const tokens={...p.tokens};if(a.kind==="focus")tokens[a.color]+=2;else for(const color of a.colors)tokens[color]++;
    const next=trim(s,withTokens(p,tokens),level);
    const gain=quality(s,next,level)-baseline;
    const best=ranked[0],toward=best?best.gap-missing(next,best.c):0;
    return gain*3+toward*.65+(total(next.tokens)-total(p.tokens))*.13;
   }
   case "seal":case "sealDeck":{
    const card=a.kind==="seal"?s.market.flat().find(c=>c.id===a.id):undefined;
    const next=trim(s,withTokens(p,{...p.tokens,gold:p.tokens.gold+(s.bank.gold>0?1:0)}),level);
    const gain=quality(s,next,level)-baseline;
    const wanted=card?ranked.find(x=>x.c.id===card.id):undefined;
    const threat=expert&&card?s.players.some(q=>q.id!==p.id&&score(q)>=9&&payment(q,card).affordable)?1.4:0:0;
    return gain*2.1+(wanted?Math.max(0,wanted.value-.6)*.65:0)+threat-(p.sealed.length*.85)-.5-(a.kind==="sealDeck"?.65:0);
   }
  }
 }
 const scored=actions.map(a=>({a,v:evaluate(a)+(level==="easy"?rng()*3:level==="normal"?rng()*.2:rng()*.025)}));
 scored.sort((a,b)=>b.v-a.v);
 return scored[0].a;
}
