import {describe, expect, it} from "vitest";
import tier1 from "./cards/tier1.json";
import tier2 from "./cards/tier2.json";
import tier3 from "./cards/tier3.json";
import nobles from "./cards/nobles.json";
import {apply,astralEngine,available,CATALOG,COLORS,ENERGIES,GUARDIANS,legal,results,score,setup,TARGET,total,remainingCapacity,LIMIT,validateTierCards,validateNobles,eligible,withdrawPlayers} from "./engine";
function seed(n:number){return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};}
const specs=(n=2)=>Array.from({length:n},(_,i)=>({id:String(i),name:"Player "+i}));
describe("Gemstone Dynasty demo",()=>{
 it("uses original distinct catalog and deterministic setup",()=>{
  expect(COLORS).toEqual(["diamond","ruby","sapphire","emerald","onyx"]);expect(ENERGIES).toEqual([...COLORS,"gold"]);expect(CATALOG.length).toBe(90);expect(new Set(CATALOG.map(c=>c.id)).size).toBe(90);expect(GUARDIANS.length).toBe(10);expect(TARGET).toBe(15);expect([1,2,3].map(t=>CATALOG.filter(c=>c.tier===t).length)).toEqual([40,30,20]);expect(CATALOG).toEqual([...tier1,...tier2,...tier3]);
  const a=setup(specs(),seed(42));expect(a).toEqual(setup(specs(),seed(42)));expect(a.market.map(m=>m.length)).toEqual([4,4,4]);expect(a.bank.diamond).toBe(4);
  expect(astralEngine.viewFor(a,"0")).not.toHaveProperty("decks");
 });
 it.each([[2,4],[3,5],[4,7]])("starts %i players with %i tokens per gem color", (players,gems)=>{
  const state=setup(specs(players),seed(42));
  const expected={diamond:gems,ruby:gems,sapphire:gems,emerald:gems,onyx:gems,gold:5};
  expect(state.bank).toEqual(expected);expect(state.supply).toEqual(expected);
  expect(total(state.bank)).toBe(gems*5+5);
  expect(state.players.every(p=>total(p.tokens)===0)).toBe(true);
  expect(astralEngine.viewFor(state,"0").bank).toEqual(expected);
 });
 it("allows two matching gem collections from the four-player bank until fewer than four remain",()=>{
  let state=setup(specs(4),seed(42));
  const action={kind:"focus",color:"diamond"} as const;
  state=apply(state,"0",action);expect(state.bank.diamond).toBe(5);
  expect(legal(state,"1",action)).toBe(true);
  state=apply(state,"1",action);expect(state.bank.diamond).toBe(3);
  expect(legal(state,"2",action)).toBe(false);
 });
 it("keeps the approved tier 2 price configuration for all thirty developments",()=>{
  // Cost signature order is Diamond, Ruby, Sapphire, Emerald, Onyx.
  const expected:Record<string,string[]>={diamond:["02032","23300","05000","04012","05003","60000"],sapphire:["03220","00233","00500","21004","50300","00600"],emerald:["20302","33020","00050","40201","00530","00060"],ruby:["22003","02303","00005","10420","30005","06000"],onyx:["30220","30032","50000","02140","03050","00006"]};
  for(const color of COLORS){
   const cards=tier2.filter(c=>c.bonus===color);
   expect(cards.map(c=>c.points)).toEqual([1,1,2,2,2,3]);
   expect(cards.map(c=>COLORS.map(k=>c.cost[k]).join(""))).toEqual(expected[color]);
  }
 });
 it("keeps the approved tier 3 price configuration for all twenty developments",()=>{
  // Cost signature order is Diamond, Ruby, Sapphire, Emerald, Onyx.
  const expected:Record<string,string[]>={diamond:["05333","00007","33006","30007"],sapphire:["33035","70000","60303","70300"],emerald:["53303","00700","30630","00730"],ruby:["30533","00070","03360","03070"],onyx:["33350","07000","06033","07003"]};
  for(const color of COLORS){
   const cards=tier3.filter(c=>c.bonus===color);
   expect(cards.map(c=>c.points)).toEqual([3,4,4,5]);
   expect(cards.map(c=>COLORS.map(k=>c.cost[k]).join(""))).toEqual(expected[color]);
  }
 });
 it("validates actor, malformed actions and duplicate colors",()=>{
  const s=setup(specs(),seed(8));expect(legal(s,"1",{kind:"focus",color:"diamond"})).toBe(false);
  expect(legal(s,"0",{kind:"gather",colors:["diamond","diamond","ruby"]})).toBe(false);
  expect(legal(s,"0",{kind:"gather",colors:[{},null,"ruby"]})).toBe(false);
  expect(legal(s,"0",{kind:"gather",colors:["emerald","ruby","diamond"]})).toBe(true);
  expect(()=>apply(s,"0",{kind:"build",id:"missing"})).toThrow();
 });
 it("collects normally near the limit, then returns excess without changing the original state",()=>{
  const s=setup(specs(),seed(1));for(const c of COLORS){s.bank[c]-=2;s.players[0].tokens[c]=2;}
  s.bank.diamond+=1;s.players[0].tokens.diamond-=1;
  expect(remainingCapacity(s.players[0].tokens)).toBe(1);
  let n=apply(s,"0",{kind:"gather",colors:["diamond","ruby","sapphire"]});
  expect(n.turn).toBe(0);expect(n.phase).toBe("return");expect(total(n.players[0].tokens)).toBe(12);expect(total(s.players[0].tokens)).toBe(9);
  n=apply(n,"0",{kind:"return",color:"diamond"});expect(n.turn).toBe(0);
  n=apply(n,"0",{kind:"return",color:"ruby"});expect(n.turn).toBe(1);expect(total(n.players[0].tokens)).toBe(10);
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
    expect(s.players.every((p,i)=>total(p.tokens)<=LIMIT||(s.phase==="return"&&i===s.turn&&total(p.tokens)<=LIMIT+3))).toBe(true);
    if(s.phase==="return"){expect(total(s.players[s.turn].tokens)).toBeGreaterThan(LIMIT);expect(available(s).every(a=>a.kind==="return")).toBe(true);}
   }
  }
 });
 it("finishes only at end of round and handles ranked ties",()=>{
  const s=setup(specs(3),seed(2));s.players[0].built=CATALOG.slice(0,5).map(c=>({...c,points:4}));s.guardians=[];
  expect(score(s.players[0])).toBeGreaterThanOrEqual(TARGET);
  let x=apply(s,"0",{kind:"focus",color:"diamond"});
  if(x.phase==="guardian")x=apply(x,"0",available(x)[0]);
  expect(x.finalRound).toBe(true);expect(x.phase).toBe("action");expect(results(x)).toEqual([]);
  x=apply(x,"1",{kind:"focus",color:"ruby"});x=apply(x,"2",{kind:"focus",color:"emerald"});
  expect(x.phase).toBe("finished");expect(results(x).map(r=>r.rank)).toEqual([1,2,2]);expect(available(x)).toEqual([]);
 });
});

import {canPick,completedOption,selectionOptions} from "./selection";
describe("individual gem selection",()=>{
 it("supports choosing and undoing gems without mutating the game",()=>{
  const s=setup(specs(),seed(12));const options=selectionOptions(s,"collect");
  expect(canPick(options,[],"diamond")).toBe(true);
  expect(canPick(options,["diamond"],"diamond")).toBe(true);
  expect(canPick(options,["diamond","diamond"],"ruby")).toBe(false);
  expect(canPick(options,["diamond","ruby"],"diamond")).toBe(false);
  expect(canPick(options,[],"gold")).toBe(false);
  expect(completedOption(options,["diamond"])).toBeUndefined();
  expect(completedOption(options,["diamond","diamond"])?.action).toEqual({kind:"focus",color:"diamond"});
  expect(completedOption(options,["diamond","ruby","emerald"])?.action?.kind).toBe("gather");
  expect(s.bank.diamond).toBe(4);expect(s.turn).toBe(0);
 });
 it("rejects two gems when fewer than four are in bank",()=>{
  const s=setup(specs(),seed(13));s.bank.diamond=3;s.players[1].tokens.diamond=1;
  const options=selectionOptions(s,"collect");expect(canPick(options,["diamond"],"diamond")).toBe(false);
 });
 it("supports fewer colors when depleted and multiple returns",()=>{
  const s=setup(specs(),seed(14));for(const c of ["sapphire","emerald","onyx"] as const){s.players[1].tokens[c]=s.bank[c];s.bank[c]=0;}
  expect(completedOption(selectionOptions(s,"collect"),["diamond","ruby"])?.action?.kind).toBe("gather");
  const r=setup(specs(),seed(15));r.phase="return";for(const c of COLORS){r.players[0].tokens[c]=2;r.bank[c]-=2;}r.players[0].tokens.gold=2;r.bank.gold-=2;
  const options=selectionOptions(r,"return");expect(completedOption(options,["gold","gold"])).toBeDefined();expect(canPick(options,["gold","gold"],"diamond")).toBe(false);
 });
});

describe("gold and nobles",()=>{
 it("awards gold for reservations without offering a gold exchange",()=>{
  const s=setup(specs(),seed(17)),card=s.market[0][0];
  const next=apply(s,"0",{kind:"seal",id:card.id});
  expect(next.players[0].sealed[0].id).toBe(card.id);expect(next.players[0].tokens.gold).toBe(1);expect(next.bank.gold).toBe(4);
  expect(next.market[0].length).toBe(4);expect(next.market[0].some(c=>c.id===card.id)).toBe(false);
  expect(legal(s,"0",{kind:"transmute",colors:["diamond","ruby"]})).toBe(false);
 });
 it("allows reservation when Gold is depleted or accepts Gold and returns a gemstone when full",()=>{
  const s=setup(specs(),seed(18));s.bank.gold=0;s.players[1].tokens.gold=5;
  let next=apply(s,"0",{kind:"seal",id:s.market[0][0].id});
  expect(next.players[0].tokens.gold).toBe(0);expect(next.players[0].sealed.length).toBe(1);
  const r=setup(specs(),seed(19));for(const c of COLORS){r.players[0].tokens[c]=2;r.bank[c]-=2;}
  next=apply(r,"0",{kind:"seal",id:r.market[0][0].id});expect(next.phase).toBe("return");expect(total(next.players[0].tokens)).toBe(11);
  expect(next.turn).toBe(0);expect(next.players[0].tokens.gold).toBe(1);expect(next.bank.gold).toBe(4);expect(next.players[0].sealed.length).toBe(1);
  next=apply(next,"0",{kind:"return",color:"ruby"});expect(next.turn).toBe(1);expect(total(next.players[0].tokens)).toBe(10);expect(next.players[0].tokens.gold).toBe(1);
 });
 it("awards the only eligible noble automatically and preserves a choice when several qualify",()=>{
  const make=(multiple:boolean)=>{const s=setup(specs(),seed(20));s.guardians=s.guardians.slice(0,multiple?2:1);
   s.players[0].built=CATALOG.slice(0,20).map((c,i)=>({...c,bonus:COLORS[Math.floor(i/4)],points:0}));return s;};
  const s=make(false),next=apply(s,"0",{kind:"focus",color:"diamond"});
  expect(next.players[0].guardians.length).toBe(1);expect(next.turn).toBe(1);
  const m=make(true),choice=apply(m,"0",{kind:"focus",color:"diamond"});expect(choice.phase).toBe("guardian");
  const picked=apply(choice,"0",{kind:"guardian",id:choice.guardians[0].id});expect(picked.players[0].guardians.length).toBe(1);expect(picked.turn).toBe(1);
 });
});

describe("editable card data",()=>{
 it("reads custom cost, points, bonus and name independently for each card",()=>{
  const cards=structuredClone(tier1);cards[0]={...cards[0],name:"Custom Mine",bonus:"onyx",points:2,cost:{diamond:1,ruby:0,sapphire:3,emerald:0,onyx:2}};
  const parsed=validateTierCards(cards,1);expect(parsed[0]).toEqual(cards[0]);expect(parsed[1]).toEqual(tier1[1]);
 });
 it("rejects incorrect counts, IDs, tiers, bonuses and costs",()=>{
  const rejects=(patch:Record<string,unknown>)=>expect(()=>validateTierCards([{...tier1[0],...patch},...tier1.slice(1)],1)).toThrow();
  expect(()=>validateTierCards(tier1.slice(1),1)).toThrow();
  rejects({id:tier1[1].id});rejects({tier:2});rejects({bonus:"gold"});rejects({points:-1});rejects({points:1.5});rejects({name:""});
  rejects({cost:{...tier1[0].cost,diamond:-1}});rejects({cost:{diamond:1}});rejects({cost:{...tier1[0].cost,gold:1}});
 });
});

describe("editable nobles",()=>{
 it("loads ten independently identifiable noble cards from JSON",()=>{
  expect(GUARDIANS).toEqual(nobles);expect(new Set(GUARDIANS.map(g=>g.id)).size).toBe(10);
 });
 it("checks permanent bonuses rather than tokens and grants the configured points",()=>{
  const s=setup(specs(),seed(21));const noble=GUARDIANS[0];
  s.guardians=[noble];
  const p=s.players[0];
  p.tokens={...noble.cost,gold:0};
  expect(eligible(s)).toEqual([]);
  for(const color of COLORS){p.tokens[color]=0;p.built.push(...CATALOG.filter(c=>c.bonus===color).slice(0,noble.cost[color]).map(c=>({...c,points:0})));}
  expect(eligible(s)).toEqual([noble]);
  const next=apply(s,"0",{kind:"focus",color:"diamond"});
  expect(next.players[0].guardians).toEqual([noble]);
  expect(score(next.players[0])).toBe(noble.points);
  expect(next.guardians.length).toBe(0);
 });
 it("rejects invalid noble configuration",()=>{
  expect(()=>validateNobles(nobles.slice(1))).toThrow();
  const rejects=(patch:Record<string,unknown>)=>expect(()=>validateNobles([{...nobles[0],...patch},...nobles.slice(1)])).toThrow();
  rejects({id:nobles[1].id});rejects({points:-1});rejects({name:""});
  rejects({cost:{...nobles[0].cost,gold:4}});rejects({cost:{...nobles[0].cost,sapphire:-1}});rejects({cost:{diamond:4}});
 });
});

describe("face-down reservations",()=>{
 it("reserves the top card from any tier, keeps the market unchanged and grants gold",()=>{
  for(const tier of [1,2,3]){
   const s=setup(specs(),seed(61));const top=s.decks[tier-1][0];
   const n=apply(s,"0",{kind:"sealDeck",tier});
   expect(n.players[0].sealed).toEqual([top]);expect(n.market).toEqual(s.market);
   expect(n.decks[tier-1]).toEqual(s.decks[tier-1].slice(1));
   expect(n.players[0].tokens.gold).toBe(1);expect(n.bank.gold).toBe(4);expect(n.turn).toBe(1);
   expect(s.players[0].sealed.length).toBe(0);expect(s.decks[tier-1][0]).toEqual(top);
   expect(astralEngine.viewFor(n,"0").players[0].sealed).toEqual([top]);
   expect(astralEngine.viewFor(n,"1").players[0].sealed).toEqual([]);
   expect(astralEngine.viewFor(n,"1").players[0].sealedCount).toBe(1);
   expect(astralEngine.viewFor(n,"1")).not.toHaveProperty("decks");
  }
 });
 it("validates deck availability, player, tier, turn phase and reservation cap",()=>{
  const s=setup(specs(),seed(62));
  expect(legal(s,"1",{kind:"sealDeck",tier:1})).toBe(false);
  for(const tier of [0,4,1.5,"1",null])expect(legal(s,"0",{kind:"sealDeck",tier})).toBe(false);
  s.decks[0]=[];expect(legal(s,"0",{kind:"sealDeck",tier:1})).toBe(false);
  expect(legal(s,"0",{kind:"sealDeck",tier:2})).toBe(true);
  s.players[0].sealed=s.decks[1].splice(0,3);
  expect(legal(s,"0",{kind:"sealDeck",tier:2})).toBe(false);
  expect(available(s).some(a=>a.kind==="seal"||a.kind==="sealDeck")).toBe(false);
  s.players[0].sealed=[];s.phase="return";expect(legal(s,"0",{kind:"sealDeck",tier:3})).toBe(false);
 });
 it("allows reservation with an empty Gold bank or receives Gold and returns a gemstone when full",()=>{
  const s=setup(specs(),seed(63));s.players[1].tokens.gold=5;s.bank.gold=0;
  let n=apply(s,"0",{kind:"sealDeck",tier:1});expect(n.players[0].tokens.gold).toBe(0);expect(n.players[0].sealed.length).toBe(1);
  const r=setup(specs(),seed(64));for(const c of COLORS){r.bank[c]-=2;r.players[0].tokens[c]=2;}
  n=apply(r,"0",{kind:"sealDeck",tier:2});expect(n.phase).toBe("return");expect(total(n.players[0].tokens)).toBe(11);
  expect(n.turn).toBe(0);expect(n.bank.gold).toBe(4);expect(n.players[0].tokens.gold).toBe(1);expect(n.players[0].sealed.length).toBe(1);
  n=apply(n,"0",{kind:"return",color:"emerald"});expect(n.turn).toBe(1);expect(total(n.players[0].tokens)).toBe(10);expect(n.players[0].tokens.gold).toBe(1);
 });
 it("allows purchasing a previously blind-reserved card",()=>{
  const s=setup(specs(4),seed(65));let n=apply(s,"0",{kind:"sealDeck",tier:1});
  n.turn=0;const card=n.players[0].sealed[0];
  for(const c of COLORS){n.players[0].tokens[c]=card.cost[c];n.bank[c]-=card.cost[c];}
  expect(legal(n,"0",{kind:"build",id:card.id})).toBe(true);
  n=apply(n,"0",{kind:"build",id:card.id});expect(n.players[0].sealed.length).toBe(0);expect(n.players[0].built).toEqual([card]);
 });
});

describe("end-of-turn ten-token limit including Gold",()=>{
 it("allows normal collection at 8, 9 and 10 tokens, locks the turn until all excess is returned",()=>{
  for(const count of [8,9,10]){
   const s=setup(specs(4),seed(99)),p=s.players[0];
   p.tokens={diamond:2,ruby:2,sapphire:1,emerald:1,onyx:count-8,gold:2};
   for(const c of ENERGIES)s.bank[c]-=p.tokens[c];
   const options=selectionOptions(s,"collect");
   expect(completedOption(options,["ruby","diamond","sapphire"])).toBeDefined();
   let n=apply(s,"0",{kind:"gather",colors:["diamond","ruby","sapphire"]});
   expect(total(n.players[0].tokens)).toBe(count+3);expect(n.turn).toBe(0);expect(n.phase).toBe("return");
   expect(available(n).every(a=>a.kind==="return")).toBe(true);
   expect(legal(n,"0",{kind:"sealDeck",tier:1})).toBe(false);
   expect(legal(n,"1",{kind:"return",color:"gold"})).toBe(false);
   const returns=["gold","ruby","diamond"].slice(0,count+3-LIMIT) as ("gold"|"ruby"|"diamond")[];
   expect(completedOption(selectionOptions(n,"return"),returns)).toBeDefined();
   for(let i=0;i<returns.length;i++){
    n=apply(n,"0",{kind:"return",color:returns[i]});
    if(i<returns.length-1){expect(n.turn).toBe(0);expect(n.phase).toBe("return");}
   }
   expect(total(n.players[0].tokens)).toBe(10);expect(n.turn).toBe(1);
  }
 });
 it("permits two matching gems at ten if at least four are available; can return old or new gems",()=>{
  const s=setup(specs(4),seed(100)),p=s.players[0];
  p.tokens={diamond:1,ruby:2,sapphire:2,emerald:1,onyx:1,gold:3};
  for(const c of ENERGIES)s.bank[c]-=p.tokens[c];
  expect(total(p.tokens)).toBe(10);expect(legal(s,"0",{kind:"focus",color:"diamond"})).toBe(true);
  let n=apply(s,"0",{kind:"focus",color:"diamond"});expect(total(n.players[0].tokens)).toBe(12);expect(n.phase).toBe("return");
  n=apply(n,"0",{kind:"return",color:"ruby"});n=apply(n,"0",{kind:"return",color:"diamond"});
  expect(n.players[0].tokens.diamond).toBe(2);expect(total(n.players[0].tokens)).toBe(10);expect(n.turn).toBe(1);
 });
 it("allows both reservation paths at 9 and 10, gives Gold and enforces return when needed",()=>{
  for(const type of ["seal","sealDeck"] as const)for(const count of [9,10]){
   const s=setup(specs(4),seed(101)),p=s.players[0];
   p.tokens={diamond:2,ruby:2,sapphire:1,emerald:1,onyx:count-8,gold:2};
   for(const c of ENERGIES)s.bank[c]-=p.tokens[c];
   expect(total(p.tokens)).toBe(count);
   const action=type==="seal"?{kind:"seal" as const,id:s.market[0][0].id}:{kind:"sealDeck" as const,tier:1};
   let n=apply(s,"0",action);
   expect(n.players[0].sealed.length).toBe(1);expect(total(n.players[0].tokens)).toBe(count+1);
   expect(n.players[0].tokens.gold).toBe(3);expect(n.bank.gold).toBe(2);
   if(count===10){expect(n.phase).toBe("return");expect(n.turn).toBe(0);expect(available(n).every(a=>a.kind==="return")).toBe(true);n=apply(n,"0",{kind:"return",color:"diamond"});}
   expect(n.turn).toBe(1);expect(n.phase).toBe("action");expect(total(n.players[0].tokens)).toBe(10);expect(n.players[0].tokens.gold).toBe(3);
  }
 });
});

describe("full-hand reservation with an empty Gold bank",()=>{
 it("still allows both reservation paths without forcing a return if no Gold is available",()=>{
  for(const kind of ["seal","sealDeck"] as const){
   const s=setup(specs(4),seed(102)),p=s.players[0];p.tokens={diamond:2,ruby:2,sapphire:2,emerald:2,onyx:2,gold:0};
   for(const c of ENERGIES)s.bank[c]-=p.tokens[c];
   s.players[1].tokens.gold=5;s.bank.gold=0;
   const a=kind==="seal"?{kind:"seal" as const,id:s.market[0][0].id}:{kind:"sealDeck" as const,tier:1};
   const n=apply(s,"0",a);expect(n.players[0].sealed.length).toBe(1);expect(n.players[0].tokens.gold).toBe(0);expect(total(n.players[0].tokens)).toBe(10);expect(n.turn).toBe(1);expect(n.phase).toBe("action");
  }
 });
});

describe("forced pass and match termination",()=>{
 const blocked=(count=3)=>{
  const s=setup(specs(count),seed(33));
  // Isolated terminal-board fixture: no available gems, developments or nobles.
  s.market=[[],[],[]];s.decks=[[],[],[]];s.guardians=[];
  for(const c of COLORS)s.bank[c]=0;
  return s;
 };
 it("ends a blocked game only after every player has been forced to pass",()=>{
  let s=blocked();const original=s;
  expect(available(s)).toEqual([{kind:"pass"}]);
  s=apply(s,"0",{kind:"pass"});expect(s.phase).toBe("action");expect(s.consecutivePasses).toBe(1);
  s=apply(s,"1",{kind:"pass"});expect(s.phase).toBe("action");expect(s.consecutivePasses).toBe(2);
  s=apply(s,"2",{kind:"pass"});expect(s.phase).toBe("finished");expect(s.endReason).toBe("stalemate");
  expect(results(s).map(r=>r.rank)).toEqual([1,1,1]);expect(available(s)).toEqual([]);
  expect(legal(s,"2",{kind:"pass"})).toBe(false);expect(original.consecutivePasses).toBe(0);
 });
 it("resets the pass streak if a player purchases their reserved development",()=>{
  let s=blocked();
  const free={id:"fixture-free",name:"Free fixture",tier:1,bonus:"diamond" as const,points:0,cost:{diamond:0,ruby:0,sapphire:0,emerald:0,onyx:0}};
  s.players[1].sealed=[free];
  s=apply(s,"0",{kind:"pass"});expect(s.consecutivePasses).toBe(1);
  expect(legal(s,"1",{kind:"pass"})).toBe(false);
  s=apply(s,"1",{kind:"build",id:free.id});expect(s.consecutivePasses).toBe(0);
  s=apply(s,"2",{kind:"pass"});expect(s.phase).toBe("action");expect(s.consecutivePasses).toBe(1);
 });
 it("resets the pass streak when a noble joins on an otherwise blocked turn",()=>{
  let s=blocked();
  s.guardians=[{id:"fixture-noble",name:"Fixture noble",points:3,cost:{diamond:0,ruby:0,sapphire:0,emerald:0,onyx:0}}];
  s=apply(s,"0",{kind:"pass"});
  expect(s.players[0].guardians).toHaveLength(1);expect(s.consecutivePasses).toBe(0);expect(s.phase).toBe("action");
 });
 it("keeps the target finish reason and the final-round boundary",()=>{
  let s=blocked();s.finalRound=true;
  s=apply(s,"0",{kind:"pass"});expect(s.phase).toBe("action");
  s=apply(s,"1",{kind:"pass"});expect(s.phase).toBe("action");
  s=apply(s,"2",{kind:"pass"});expect(s.phase).toBe("finished");expect(s.endReason).toBe("target");
 });
 it("ranks equal scores by development count, then shares equal ranks",()=>{
  const s=blocked(4);s.phase="finished";
  const fixture={id:"fixture",name:"Fixture",tier:1,bonus:"diamond" as const,points:0,cost:{diamond:0,ruby:0,sapphire:0,emerald:0,onyx:0}};
  s.players[0].built=[{...fixture,points:4},{...fixture,id:"fixture2",points:2}];
  s.players[1].built=[{...fixture,points:6}];
  s.players[2].built=[{...fixture,points:6}];
  s.players[3].built=[{...fixture,points:5}];
  expect(results(s).map(r=>[r.playerId,r.rank,r.score])).toEqual([["1",1,6],["2",1,6],["0",3,6],["3",4,5]]);
 });
});

describe("withdrawn online seats",()=>{
 it("returns all tokens and skips a withdrawn current player in the return phase",()=>{
  let s=setup(specs(4),seed(42));
  for(const c of COLORS){s.bank[c]-=2;s.players[0].tokens[c]=2;}
  s=apply(s,"0",{kind:"sealDeck",tier:1});expect(s.phase).toBe("return");
  const before=structuredClone(s);s=withdrawPlayers(s,["0"]);
  expect(s.withdrawn).toEqual(["0"]);expect(s.turn).toBe(1);expect(s.phase).toBe("action");
  expect(total(s.players[0].tokens)).toBe(0);expect(s.bank).toEqual(s.supply);
  expect(s.players[0].sealed).toEqual(before.players[0].sealed);
  expect(legal(s,"0",{kind:"focus",color:"diamond"})).toBe(false);
  s=apply(s,"1",{kind:"focus",color:"diamond"});s=apply(s,"2",{kind:"focus",color:"ruby"});s=apply(s,"3",{kind:"focus",color:"emerald"});
  expect(s.turn).toBe(1);expect(s.round).toBe(2);
 });
 it("preserves final-round boundary when last seat has withdrawn",()=>{
  let s=setup(specs(4),seed(42));s.turn=2;s.finalRound=true;
  s=withdrawPlayers(s,["3"]);expect(s.phase).toBe("action");
  s=apply(s,"2",{kind:"sealDeck",tier:1});expect(s.phase).toBe("finished");expect(s.endReason).toBe("target");
 });
 it("ends the match if only one continuing player remains",()=>{
  const s=withdrawPlayers(setup(specs(4),seed(42)),["0","1","3"]);
  expect(s.phase).toBe("finished");expect(s.endReason).toBe("forfeit");expect(available(s)).toEqual([]);
 });
});
