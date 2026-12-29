import {describe, expect, it} from "vitest";
import {apply,astralEngine,available,CATALOG,COLORS,ENERGIES,GUARDIANS,legal,results,score,setup,TARGET,total} from "./engine";
function seed(n:number){return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};}
const specs=(n=2)=>Array.from({length:n},(_,i)=>({id:String(i),name:"Player "+i}));
describe("Gemstone Dynasty demo",()=>{
 it("uses original distinct catalog and deterministic setup",()=>{
  expect(CATALOG.length).toBe(60);expect(new Set(CATALOG.map(c=>c.id)).size).toBe(60);expect(GUARDIANS.length).toBe(10);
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
    const all=[...s.market.flat(),...s.decks.flat(),...s.players.flatMap(p=>[...p.sealed,...p.built])];expect(all.length).toBe(60);expect(new Set(all.map(c=>c.id)).size).toBe(60);
    expect(s.players.every(p=>p.sealed.length<=3)).toBe(true);
   }
  }
 });
 it("finishes only at end of round and handles ranked ties",()=>{
  const s=setup(specs(3),seed(2));s.players[0].built=CATALOG.filter(c=>c.points>=4).slice(0,5);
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
