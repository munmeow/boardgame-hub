import {describe,it,expect} from "vitest";
import {setup,available,apply,legal,COLORS,ENERGIES,total,CATALOG,score,payment} from "./engine";
import {chooseBotAction,difficulties} from "./bot";
function seed(n:number){return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};}
describe("Gemstone AI",()=>{
 it("chooses legal moves and finishes a seeded mixed-level four-seat match",()=>{
  const rng=seed(42);let s=setup(difficulties.map((l,i)=>({id:String(i),name:l})),rng);
  for(let i=0;i<650&&s.phase!=="finished";i++){
   const a=chooseBotAction(s,difficulties[s.turn],rng);expect(a).not.toBeNull();
   expect(legal(s,s.players[s.turn].id,a)).toBe(true);s=apply(s,s.players[s.turn].id,a!);
   for(const k of ENERGIES)expect(s.bank[k]+s.players.reduce((n,p)=>n+p.tokens[k],0)).toBe(s.supply[k]);
   if(s.phase!=="return")expect(s.players.every(p=>total(p.tokens)<=10)).toBe(true);
  }
  expect(s.phase).toBe("finished");
 },30000);
 it("does not use the order of hidden decks or other players' reserved cards",()=>{
  const s=setup([{id:"A",name:"A"},{id:"B",name:"B"}],seed(2));
  const next=structuredClone(s);next.decks.forEach(d=>d.reverse());next.players[1].sealed=[next.decks[0][0]];
  for(const level of difficulties)expect(chooseBotAction(next,level,seed(1))).toEqual(chooseBotAction(s,level,seed(1)));
 });
 it("prioritizes a legal winning purchase in the final round at every difficulty",()=>{
  const s=setup(difficulties.map((l,i)=>({id:String(i),name:l})),seed(17));
  const p=s.players[0],card=CATALOG.find(c=>c.points===3&&Object.values(c.cost).reduce((n,v)=>n+v,0)<=7)!;
  p.built=CATALOG.filter(c=>c.id!==card.id&&c.points===3).slice(0,4);
  s.market[card.tier-1]=[card];s.finalRound=true;
  for(const c of COLORS){p.tokens[c]=Math.max(0,card.cost[c]-p.built.filter(x=>x.bonus===c).length);s.bank[c]-=p.tokens[c];}
  expect(payment(p,card).affordable).toBe(true);
  for(const level of difficulties){
   const move=chooseBotAction(s,level,seed(7));expect(move?.kind).toBe("build");expect(legal(s,p.id,move)).toBe(true);
   const next=apply(s,p.id,move!);expect(score(next.players[0])).toBeGreaterThanOrEqual(15);
  }
 });
 it("handles token overflow without invalid moves",()=>{
  let s=setup([{id:"A",name:"A"},{id:"B",name:"B"}],seed(1));
  for(const c of COLORS){s.bank[c]-=2;s.players[0].tokens[c]=2;}
  s=apply(s,"A",{kind:"sealDeck",tier:1});expect(s.phase).toBe("return");
  const move=chooseBotAction(s,"normal");expect(available(s)).toContainEqual(move);
  s=apply(s,"A",move!);expect(total(s.players[0].tokens)).toBe(10);expect(s.turn).toBe(1);
 });
});
