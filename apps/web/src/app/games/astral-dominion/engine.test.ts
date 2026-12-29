import {describe, expect, it} from "vitest";
import tier1 from "./cards/tier1.json";
import tier2 from "./cards/tier2.json";
import tier3 from "./cards/tier3.json";
import {apply,astralEngine,available,CATALOG,COLORS,ENERGIES,GUARDIANS,legal,results,score,setup,TARGET,total,validateTierCards} from "./engine";
function seed(n:number){return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};}
const specs=(n=2)=>Array.from({length:n},(_,i)=>({id:String(i),name:"Player "+i}));
describe("Gemstone Dynasty demo",()=>{
 it("uses original distinct catalog and deterministic setup",()=>{
  expect(CATALOG.length).toBe(90);expect(new Set(CATALOG.map(c=>c.id)).size).toBe(90);expect(GUARDIANS.length).toBe(10);expect(TARGET).toBe(15);expect([1,2,3].map(t=>CATALOG.filter(c=>c.tier===t).length)).toEqual([40,30,20]);expect(CATALOG).toEqual([...tier1,...tier2,...tier3]);
  const a=setup(specs(),seed(42));expect(a).toEqual(setup(specs(),seed(42)));expect(a.market.map(m=>m.length)).toEqual([4,4,4]);expect(a.bank.lunar).toBe(4);
  expect(astralEngine.viewFor(a,"0")).not.toHaveProperty("decks");
 });
 it("validates actor, malformed actions and duplicate colors",()=>{
  const s=setup(specs(),seed(8));expect(legal(s,"1",{kind:"focus",color:"lunar"})).toBe(false);
  expect(legal(s,"0",{kind:"gather",colors:["lunar","lunar","solar"]})).toBe(false);
  expect(legal(s,"0",{kind:"gather",colors:[{},null,"solar"]})).toBe(false);
  expect(legal(s,"0",{kind:"gather",colors:["gaia","solar","lunar"]})).toBe(true);
  expect(()=>apply(s,"0",{kind:"build",id:"missing"})).toThrow();
 });
 it("handles overflow and restores bank, without changing original state",()=>{
  const s=setup(specs(),seed(1));for(const c of COLORS){s.bank[c]-=2;s.players[0].tokens[c]=2;}
  s.bank.lunar+=1;s.players[0].tokens.lunar-=1;
  const next=apply(s,"0",{kind:"gather",colors:["lunar","solar","nebula"]});
  expect(next.phase).toBe("return");expect(total(next.players[0].tokens)).toBe(12);expect(total(s.players[0].tokens)).toBe(9);
  const r=apply(apply(next,"0",{kind:"return",color:"solar"}),"0",{kind:"return",color:"nebula"});
  expect(r.turn).toBe(1);expect(total(r.players[0].tokens)).toBe(10);
 });
 it("preserves cards and resources through simulated actions",()=>{
  for(let n=2;n<=4;n++)for(let k=1;k<=8;k++){
   const rng=seed(k),s0=setup(specs(n),rng);let s=s0;
   for(let i=0;i<350&&s.phase!=="finished";i++){
    const actions=available(s);expect(actions.length).toBeGreaterThan(0);
    const a=actions.find(a=>a.kind==="build")??actions[Math.floor(rng()*actions.length)];
    expect(legal(s,s.players[s.turn].id,a)).toBe(true);s=apply(s,s.players[s.turn].id,a);
    for(const color of ENERGIES){expect(s.bank[color]).toBeGreaterThanOrEqual(0);expect(s.bank[color]+s.players.reduce((sum,p)=>sum+p.tokens[color],0)).toBe(s.supply[color]);}
    const all=[...s.market.flat(),...s.decks.flat(),...s.players.flatMap(p=>[...p.sealed,...p.built])];expect(all.length).toBe(90);expect(new Set(all.map(c=>c.id)).size).toBe(90);
    expect(s.players.every(p=>p.sealed.length<=3)).toBe(true);
   }
  }
 });
 it("finishes only at end of round and handles ranked ties",()=>{
  const s=setup(specs(3),seed(2));s.players[0].built=CATALOG.slice(0,5).map(c=>({...c,points:4}));s.guardians=[];
  expect(score(s.players[0])).toBeGreaterThanOrEqual(TARGET);
  let x=apply(s,"0",{kind:"focus",color:"lunar"});
  if(x.phase==="guardian")x=apply(x,"0",available(x)[0]);
  expect(x.finalRound).toBe(true);expect(x.phase).toBe("action");expect(results(x)).toEqual([]);
  x=apply(x,"1",{kind:"focus",color:"solar"});x=apply(x,"2",{kind:"focus",color:"gaia"});
  expect(x.phase).toBe("finished");expect(results(x).map(r=>r.rank)).toEqual([1,2,2]);expect(available(x)).toEqual([]);
 });
});

import {canPick,completedOption,selectionOptions} from "./selection";
describe("individual gem selection",()=>{
 it("supports choosing and undoing gems without mutating the game",()=>{
  const s=setup(specs(),seed(12));const options=selectionOptions(s,"collect");
  expect(canPick(options,[],"lunar")).toBe(true);
  expect(canPick(options,["lunar"],"lunar")).toBe(true);
  expect(canPick(options,["lunar","lunar"],"solar")).toBe(false);
  expect(canPick(options,["lunar","solar"],"lunar")).toBe(false);
  expect(canPick(options,[],"aether")).toBe(false);
  expect(completedOption(options,["lunar"])).toBeUndefined();
  expect(completedOption(options,["lunar","lunar"])?.action).toEqual({kind:"focus",color:"lunar"});
  expect(completedOption(options,["lunar","solar","gaia"])?.action?.kind).toBe("gather");
  expect(s.bank.lunar).toBe(4);expect(s.turn).toBe(0);
 });
 it("rejects two gems when fewer than four are in bank",()=>{
  const s=setup(specs(),seed(13));s.bank.lunar=3;s.players[1].tokens.lunar=1;
  const options=selectionOptions(s,"collect");expect(canPick(options,["lunar"],"lunar")).toBe(false);
 });
 it("supports fewer colors when depleted and multiple returns",()=>{
  const s=setup(specs(),seed(14));for(const c of ["nebula","gaia","void"] as const){s.players[1].tokens[c]=s.bank[c];s.bank[c]=0;}
  expect(completedOption(selectionOptions(s,"collect"),["lunar","solar"])?.action?.kind).toBe("gather");
  const r=setup(specs(),seed(15));r.phase="return";for(const c of COLORS){r.players[0].tokens[c]=2;r.bank[c]-=2;}r.players[0].tokens.aether=2;r.bank.aether-=2;
  const options=selectionOptions(r,"return");expect(completedOption(options,["aether","aether"])).toBeDefined();expect(canPick(options,["aether","aether"],"lunar")).toBe(false);
 });
});

describe("gold and nobles",()=>{
 it("awards gold for reservations without offering a gold exchange",()=>{
  const s=setup(specs(),seed(17)),card=s.market[0][0];
  const next=apply(s,"0",{kind:"seal",id:card.id});
  expect(next.players[0].sealed[0].id).toBe(card.id);expect(next.players[0].tokens.aether).toBe(1);expect(next.bank.aether).toBe(4);
  expect(next.market[0].length).toBe(4);expect(next.market[0].some(c=>c.id===card.id)).toBe(false);
  expect(legal(s,"0",{kind:"transmute",colors:["lunar","solar"]})).toBe(false);
 });
 it("allows reservation when gold is depleted and returns excess gold",()=>{
  const s=setup(specs(),seed(18));s.bank.aether=0;s.players[1].tokens.aether=5;
  let next=apply(s,"0",{kind:"seal",id:s.market[0][0].id});
  expect(next.players[0].tokens.aether).toBe(0);expect(next.players[0].sealed.length).toBe(1);
  const r=setup(specs(),seed(19));for(const c of COLORS){r.players[0].tokens[c]=2;r.bank[c]-=2;}
  next=apply(r,"0",{kind:"seal",id:r.market[0][0].id});expect(next.phase).toBe("return");expect(total(next.players[0].tokens)).toBe(11);
  next=apply(next,"0",{kind:"return",color:"aether"});expect(next.turn).toBe(1);expect(next.bank.aether).toBe(5);
 });
 it("awards the only eligible noble automatically and preserves a choice when several qualify",()=>{
  const make=(multiple:boolean)=>{const s=setup(specs(),seed(20));s.guardians=s.guardians.slice(0,multiple?2:1);
   s.players[0].built=CATALOG.slice(0,15).map((c,i)=>({...c,bonus:COLORS[Math.floor(i/3)],points:0}));return s;};
  const s=make(false),next=apply(s,"0",{kind:"focus",color:"lunar"});
  expect(next.players[0].guardians.length).toBe(1);expect(next.turn).toBe(1);
  const m=make(true),choice=apply(m,"0",{kind:"focus",color:"lunar"});expect(choice.phase).toBe("guardian");
  const picked=apply(choice,"0",{kind:"guardian",id:choice.guardians[0].id});expect(picked.players[0].guardians.length).toBe(1);expect(picked.turn).toBe(1);
 });
});

describe("editable card data",()=>{
 it("reads custom cost, points, bonus and name independently for each card",()=>{
  const cards=structuredClone(tier1);cards[0]={...cards[0],name:"Custom Mine",bonus:"void",points:2,cost:{lunar:1,solar:0,nebula:3,gaia:0,void:2}};
  const parsed=validateTierCards(cards,1);expect(parsed[0]).toEqual(cards[0]);expect(parsed[1]).toEqual(tier1[1]);
 });
 it("rejects incorrect counts, IDs, tiers, bonuses and costs",()=>{
  const rejects=(patch:Record<string,unknown>)=>expect(()=>validateTierCards([{...tier1[0],...patch},...tier1.slice(1)],1)).toThrow();
  expect(()=>validateTierCards(tier1.slice(1),1)).toThrow();
  rejects({id:tier1[1].id});rejects({tier:2});rejects({bonus:"aether"});rejects({points:-1});rejects({points:1.5});rejects({name:""});
  rejects({cost:{...tier1[0].cost,lunar:-1}});rejects({cost:{lunar:1}});rejects({cost:{...tier1[0].cost,aether:1}});
 });
});
