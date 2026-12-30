import type { GameEngine, PlayerSpec, RNG } from "@boardgame-hub/game-core";
import tier1 from "./cards/tier1.json" with {type:"json"};
import tier2 from "./cards/tier2.json" with {type:"json"};
import tier3 from "./cards/tier3.json" with {type:"json"};
import nobles from "./cards/nobles.json" with {type:"json"};

export const COLORS = ["diamond", "ruby", "sapphire", "emerald", "onyx"] as const;
export type Color = typeof COLORS[number];
export type Energy = Color | "gold";
export const ENERGIES: readonly Energy[] = [...COLORS, "gold"];
export const TARGET = 15;
export const LIMIT = 10;
export const TIER_NAMES = ["Mines", "Workshops", "Trade Guilds"];
type Stock = Record<Energy, number>;
type Cost = Record<Color, number>;
export type Structure = {id:string; name:string; tier:number; bonus:Color; points:number; cost:Cost};
export type Guardian = {id:string; name:string; points:number; cost:Cost};
export type Player = {id:string; name:string; tokens:Stock; built:Structure[]; sealed:Structure[]; guardians:Guardian[]};
export type State = {players:Player[]; bank:Stock; supply:Stock; market:Structure[][]; decks:Structure[][]; guardians:Guardian[]; turn:number; round:number; finalRound:boolean; consecutivePasses:number; endReason?:"target"|"stalemate"|"forfeit"; withdrawn?:string[]; phase:"action"|"return"|"guardian"|"finished"; log:string[]};
export type Action = {kind:"gather"; colors:Color[]} | {kind:"focus"; color:Color} | {kind:"seal"; id:string} | {kind:"sealDeck"; tier:number} | {kind:"build"; id:string} | {kind:"return"; color:Energy} | {kind:"guardian"; id:string} | {kind:"pass"};
export type View = Omit<State,"decks"|"players"> & {players:(Player & {sealedCount:number})[]; deckCounts:number[]};
const emptyCost = ():Cost => ({diamond:0,ruby:0,sapphire:0,emerald:0,onyx:0});
const emptyStock = ():Stock => ({...emptyCost(),gold:0});
const copy = <T>(x:T):T => structuredClone(x);
export const total = (tokens:Stock) => ENERGIES.reduce((sum,c)=>sum+tokens[c],0);
// All six token types occupy the same ten-token hand.
export const remainingCapacity = (tokens:Stock) => Math.max(0,LIMIT-total(tokens));
export const excessTokens = (tokens:Stock) => Math.max(0,total(tokens)-LIMIT);
// A reservation earns Gold whenever the bank has it; settle() resolves any overflow.
export const canReceiveGold = (s:State) => s.bank.gold>0;
export const score = (p:Player) => [...p.built,...p.guardians].reduce((sum,c)=>sum+c.points,0);
export const bonuses = (p:Player):Cost => {const b=emptyCost(); for(const c of p.built)b[c.bonus]++; return b;};
// The JSON files are the source of truth for each development card.
// Validate the data early so a malformed custom card cannot corrupt a match.
export function validateTierCards(data:unknown,tier:number):Structure[]{
 const variants=[8,6,4][tier-1];
 if(!variants||!Array.isArray(data)||data.length!==5*variants)throw Error(`Tier ${tier}: expected ${5*variants} cards.`);
 const validIds=new Set(Array.from({length:5},(_,i)=>Array.from({length:variants},(_,v)=>`S${tier}-${i}-${v}`)).flat());
 const whole=(n:unknown)=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0;
 return data.map((raw:unknown,index:number)=>{
  const fail=(reason:string):never=>{throw Error(`Tier ${tier}, card ${index+1}: ${reason}`);};
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return fail("expected a card object");
  const c=raw as Record<string,unknown>;
  if(typeof c.id!=="string"||!validIds.delete(c.id))return fail("invalid or duplicate id; keep original IDs");
  if(c.tier!==tier)return fail("tier must match its file");
  if(typeof c.name!=="string"||!c.name.trim())return fail("name must be nonempty");
  if(typeof c.bonus!=="string"||!COLORS.includes(c.bonus as Color))return fail("invalid bonus color");
  if(!whole(c.points))return fail("points must be a nonnegative integer");
  if(!c.cost||typeof c.cost!=="object"||Array.isArray(c.cost))return fail("cost must be an object");
  const cost=c.cost as Record<string,unknown>;
  if(Object.keys(cost).length!==COLORS.length||!COLORS.every(color=>whole(cost[color])))return fail("cost must contain five nonnegative integer gem amounts");
  return {id:c.id,name:c.name,tier,bonus:c.bonus as Color,points:c.points as number,cost:cost as Cost};
 });
}
export const CATALOG:Structure[] = [tier1,tier2,tier3].flatMap((cards,i)=>validateTierCards(cards,i+1));
// Keep the noble requirements editable independently of the development catalog.
export function validateNobles(data:unknown):Guardian[]{
 if(!Array.isArray(data)||data.length!==10)throw Error("Nobles: expected 10 cards.");
 const ids=new Set(Array.from({length:5},(_,i)=>[`G${i}-0`,`G${i}-1`]).flat());
 const whole=(n:unknown)=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0;
 return data.map((raw:unknown,index:number)=>{
  const fail=(reason:string):never=>{throw Error(`Noble ${index+1}: ${reason}`);};
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return fail("expected a noble object");
  const c=raw as Record<string,unknown>;
  if(typeof c.id!=="string"||!ids.delete(c.id))return fail("invalid or duplicate id; keep original IDs");
  if(typeof c.name!=="string"||!c.name.trim())return fail("name must be nonempty");
  if(!whole(c.points))return fail("points must be a nonnegative integer");
  if(!c.cost||typeof c.cost!=="object"||Array.isArray(c.cost))return fail("cost must be an object");
  const cost=c.cost as Record<string,unknown>;
  if(Object.keys(cost).length!==COLORS.length||!COLORS.every(color=>whole(cost[color])))return fail("cost must contain five nonnegative integer requirements");
  return {id:c.id,name:c.name,points:c.points as number,cost:cost as Cost};
 });
}
export const GUARDIANS:Guardian[] = validateNobles(nobles);
function shuffle<T>(items:T[],rng:RNG):T[]{const a=copy(items);for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function setup(specs:readonly PlayerSpec[],rng:RNG):State{
 if(specs.length<2||specs.length>4||specs.some(p=>!p.id)||new Set(specs.map(p=>p.id)).size!==specs.length)throw Error("Choose 2–4 unique players.");
 const decks=[1,2,3].map(t=>shuffle(CATALOG.filter(c=>c.tier===t),rng));
 const market=decks.map(d=>d.splice(0,4));
 const supply=emptyStock(); const gemsPerColor=specs.length===4?7:specs.length+2; for(const c of COLORS)supply[c]=gemsPerColor; supply.gold=5;
 return {players:specs.map(p=>({id:p.id,name:p.name,tokens:emptyStock(),built:[],sealed:[],guardians:[]})),bank:copy(supply),supply,market,decks,guardians:shuffle(GUARDIANS,rng).slice(0,specs.length+1),turn:0,round:1,finalRound:false,consecutivePasses:0,phase:"action",log:["The jewel market is open."]};
}
export function payment(p:Player,c:Structure){const b=bonuses(p);const pay=emptyStock();for(const k of COLORS){const need=Math.max(0,c.cost[k]-b[k]);pay[k]=Math.min(need,p.tokens[k]);pay.gold+=need-pay[k];}return {pay,affordable:pay.gold<=p.tokens.gold};}
export function eligible(s:Pick<State,"players"|"turn"|"guardians">){const b=bonuses(s.players[s.turn]);return s.guardians.filter(g=>COLORS.every(c=>b[c]>=g.cost[c]));}
export function available(s:State):Action[]{
 const p=s.players[s.turn];if(s.phase==="finished"||s.withdrawn?.includes(p.id))return [];
 // Overflow is resolved during this turn, before any other action or noble.
 if(s.phase==="return"||excessTokens(p.tokens)>0)return excessTokens(p.tokens)>0?ENERGIES.filter(c=>p.tokens[c]>0).map(color=>({kind:"return",color})):[];
 if(s.phase==="guardian")return eligible(s).map(g=>({kind:"guardian",id:g.id}));
 const actions:Action[]=[];const inBank=COLORS.filter(c=>s.bank[c]>0);
 const n=Math.min(3,inBank.length);
 for(let mask=1;mask<(1<<inBank.length);mask++){const colors=inBank.filter((_,i)=>mask&(1<<i));if(colors.length===n)actions.push({kind:"gather",colors});}
 for(const color of COLORS)if(s.bank[color]>=4)actions.push({kind:"focus",color});
 for(const c of s.market.flat()){
  if(p.sealed.length<3)actions.push({kind:"seal",id:c.id});
  if(payment(p,c).affordable)actions.push({kind:"build",id:c.id});
 }
 if(p.sealed.length<3)for(let t=0;t<s.decks.length;t++)if(s.decks[t].length>0)actions.push({kind:"sealDeck",tier:t+1});
 for(const c of p.sealed)if(payment(p,c).affordable)actions.push({kind:"build",id:c.id});

 if(!actions.length)actions.push({kind:"pass"});return actions;
}
export function legal(s:State,actor:string,action:unknown):action is Action{
 if(actor!==s.players[s.turn].id||!action||typeof action!=="object")return false;
 const a=action as Action;
 return available(s).some(x=>x.kind===a.kind&&(
  x.kind==="gather"&&a.kind==="gather"?Array.isArray(a.colors)&&a.colors.every(c=>COLORS.includes(c))&&x.colors.join(",")===[...a.colors].sort((l,r)=>COLORS.indexOf(l)-COLORS.indexOf(r)).join(","):
  (x.kind==="focus"||x.kind==="return")&&(a.kind===x.kind)?x.color===a.color:
  x.kind==="sealDeck"&&a.kind==="sealDeck"?x.tier===a.tier:
  (x.kind==="build"||x.kind==="seal"||x.kind==="guardian")&&(a.kind===x.kind)?x.id===a.id:x.kind==="pass"));
}
const activeCount=(s:State)=>s.players.filter(p=>!s.withdrawn?.includes(p.id)).length;
function advance(s:State){
 for(let offset=1;offset<=s.players.length;offset++){
  const index=(s.turn+offset)%s.players.length;
  if(s.withdrawn?.includes(s.players[index].id))continue;
  if(index<=s.turn){
   if(s.finalRound){s.phase="finished";s.endReason="target";return;}
   s.round++;
  }
  s.turn=index;s.phase="action";return;
 }
 s.phase="finished";s.endReason="forfeit";
}
function next(s:State){
 if(excessTokens(s.players[s.turn].tokens)>0)throw Error("Token limit exceeded.");
 if(score(s.players[s.turn])>=TARGET)s.finalRound=true;
 // Only continuing players count toward a forced-pass cycle.
 if(!s.finalRound&&s.consecutivePasses>=activeCount(s)){s.phase="finished";s.endReason="stalemate";return;}
 advance(s);
}
// The server may retire seats after a disconnect grace period. Keep their cards
// in their original zones for conservation and privacy, but return their tokens.
export function withdrawPlayers(s:State,ids:readonly string[]):State{
 if(s.phase==="finished")return s;
 const retired=new Set(s.withdrawn??[]);
 const lost=s.players.filter(p=>ids.includes(p.id)&&!retired.has(p.id));
 if(!lost.length)return s;
 const n=copy(s);
 for(const p of n.players.filter(p=>lost.some(q=>q.id===p.id))){
  retired.add(p.id);
  for(const c of ENERGIES){n.bank[c]+=p.tokens[c];p.tokens[c]=0;}
  n.log=[p.name+" forfeited",...n.log].slice(0,20);
 }
 n.withdrawn=[...retired];n.consecutivePasses=0;
 if(activeCount(n)<2){n.phase="finished";n.endReason="forfeit";return n;}
 if(retired.has(n.players[n.turn].id))advance(n);
 return n;
}
function settle(s:State){if(excessTokens(s.players[s.turn].tokens)>0){s.phase="return";return;}const nobles=eligible(s);if(nobles.length>1){s.phase="guardian";return;}if(nobles.length===1){const g=nobles[0];const p=s.players[s.turn];p.guardians.push(g);s.consecutivePasses=0;s.guardians=s.guardians.filter(x=>x.id!==g.id);s.log=[p.name+" attracted "+g.name,...s.log].slice(0,20);}next(s);}
function removeMarket(s:State,id:string){for(let i=0;i<s.market.length;i++){const j=s.market[i].findIndex(c=>c.id===id);if(j>=0){const [c]=s.market[i].splice(j,1);const replacement=s.decks[i].shift();if(replacement)s.market[i].splice(j,0,replacement);return c;}}throw Error("Structure not available.");}
export function apply(s:State,actor:string,a:Action):State{
 if(!legal(s,actor,a))throw Error("Illegal action");
 const n=copy(s),p=n.players[n.turn];let message="";
 n.consecutivePasses=a.kind==="pass"?(n.consecutivePasses??0)+1:0;
 const take=(c:Energy,count:number)=>{if(n.bank[c]-count<0||p.tokens[c]+count<0)throw Error("Insufficient tokens.");n.bank[c]-=count;p.tokens[c]+=count;};
 switch(a.kind){
 case "gather":for(const c of a.colors)take(c,1);message="collected gemstones";break;
 case "focus":take(a.color,2);message="collected two matching gemstones";break;
 case "seal":p.sealed.push(removeMarket(n,a.id));if(canReceiveGold(n)){take("gold",1);message="reserved a development and received gold";}else message="reserved a development";break;
 case "sealDeck":{const card=n.decks[a.tier-1].shift();if(!card)throw Error("Deck is empty.");p.sealed.push(card);message="reserved a face-down tier "+a.tier+" development";if(canReceiveGold(n)){take("gold",1);message+=" and received gold";}break;}
 case "build":{const i=p.sealed.findIndex(c=>c.id===a.id);const c=i>=0?p.sealed.splice(i,1)[0]:removeMarket(n,a.id);const {pay}=payment(p,c);for(const k of ENERGIES)take(k,-pay[k]);p.built.push(c);message="purchased "+c.name;break;}
 case "return":take(a.color,-1);message="returned a token";break;
 case "guardian":{const i=n.guardians.findIndex(g=>g.id===a.id);const [g]=n.guardians.splice(i,1);p.guardians.push(g);message="attracted "+g.name;break;}
 case "pass":message="passed";break;
 }
 n.log=[p.name+" "+message,...n.log].slice(0,20);
 if(a.kind==="guardian")next(n);else settle(n);
 return n;
}
export function results(s:Pick<State,"players"|"phase">){if(s.phase!=="finished")return [];const sorted=[...s.players].sort((a,b)=>score(b)-score(a)||a.built.length-b.built.length);return sorted.map((p,i)=>({playerId:p.id,score:score(p),rank:1+sorted.filter((q,j)=>j<i&&(score(q)>score(p)||q.built.length<p.built.length)).length,details:{structures:p.built.length,guardians:p.guardians.length}}));}
export const astralEngine:GameEngine<State,Action,View> = {
 setup,decision:s=>s.phase==="finished"?{kind:"finished",actors:[]}:{kind:"sequential",actors:[s.players[s.turn].id]},
 isLegalAction:legal,applyAction:apply,viewFor:(s,viewer)=>{if(!s.players.some(p=>p.id===viewer))throw Error("Unknown player");const {decks,...rest}=s;const visible=copy(rest);return {...visible,players:visible.players.map(p=>({...p,sealedCount:p.sealed.length,sealed:p.id===viewer?p.sealed:[]})),deckCounts:decks.map(d=>d.length)};},results
};
