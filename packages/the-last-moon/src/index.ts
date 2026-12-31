import type { PlayerSpec, RNG, GameEngine, DecisionWindow, ResultRow } from "@boardgame-hub/game-core";
export const inventory = {werewolf:2,minion:1,mason:2,seer:1,robber:1,troublemaker:1,drunk:1,insomniac:1,hunter:1,tanner:1,villager:3} as const;
export type Role = keyof typeof inventory;
export const nightOrder = ["werewolf","minion","mason","seer","robber","troublemaker","drunk","insomniac"] as const;
export const NIGHT_SLOT_MS = 15000;
export function nightSchedule(deck:readonly Role[]){return nightOrder.filter(role=>deck.includes(role));}
export function nightDurationMs(deck:readonly Role[]){return NIGHT_SLOT_MS*nightSchedule(deck).length;}
const preset: readonly Role[] = ["werewolf","werewolf","seer","robber","troublemaker","villager","minion","drunk","insomniac","hunter","tanner","villager","villager"];
export function validateDeck(n:number, deck:readonly Role[]): boolean {
  if (!Number.isInteger(n)||n<3||n>10||!Array.isArray(deck)||deck.length!==n+3) return false;
  const counts = new Map<Role,number>();
  for(const role of deck as readonly Role[]){
    if(!Object.hasOwn(inventory,role)) return false;
    const count=(counts.get(role)??0)+1;
    if(count>inventory[role]) return false;
    counts.set(role,count);
  }
  return !!counts.get("werewolf") && (counts.get("mason")??0)!==1 &&
    (!counts.get("insomniac")||!!counts.get("robber")||!!counts.get("troublemaker"));
}
export function defaultDeck(n:number): Role[] {
  const deck=preset.slice(0,n+3);
  if(!validateDeck(n,deck)) throw new Error("Invalid player count");
  return deck;
}

/** Lobby-only policy. Keep the shared engine and Local deck rules unchanged. */
const onlineFourDecks: readonly (readonly Role[])[] = [
  ["werewolf","werewolf","seer","robber","troublemaker","villager","villager"],
  ["werewolf","werewolf","seer","robber","troublemaker","tanner","drunk"],
  ["werewolf","minion","seer","robber","troublemaker","insomniac","tanner"],
];
const roleKeys=Object.keys(inventory) as Role[];
const countRole=(deck:readonly Role[],role:Role)=>deck.filter(r=>r===role).length;
const containsDeck=(pool:readonly Role[],deck:readonly Role[])=>roleKeys.every(role=>countRole(deck,role)<=countRole(pool,role));
export function defaultOnlineDeck(n:number): Role[] {
  return n===4?[...onlineFourDecks[0]]:defaultDeck(n);
}
export function validateOnlineDeck(n:number,deck:readonly Role[]):boolean {
  if(!validateDeck(n,deck))return false;
  if(n===3)return containsDeck(defaultOnlineDeck(n),deck);
  if(n===4)return onlineFourDecks.some(pool=>containsDeck(pool,deck));
  return true;
}
/** A four-seat draft must remain a subset of a permitted pool, with all common roles retained. */
export function canEditOnlineDeck(n:number,deck:readonly Role[],role:Role,delta:1|-1):boolean {
  if(!Number.isInteger(n)||n<4||n>10||!Object.hasOwn(inventory,role)||!Array.isArray(deck))return false;
  const count=countRole(deck,role);
  if(delta===1&&(count>=inventory[role]||deck.length>=n+3))return false;
  if(delta===-1&&count===0)return false;
  if(delta!==1&&delta!==-1)return false;
  if(n>=5)return true;
  const next=delta===1?[...deck,role]:deck.filter((_,i)=>i!==deck.indexOf(role));
  if(!next.every(r=>Object.hasOwn(inventory,r)))return false;
  return roleKeys.every(r=>countRole(next,r)>=Math.min(...onlineFourDecks.map(pool=>countRole(pool,r)))) &&
    onlineFourDecks.some(pool=>containsDeck(pool,next));
}

export function deal(players:readonly PlayerSpec[],rng:RNG,deck:readonly Role[]=defaultDeck(players.length)){
  if(!validateDeck(players.length,deck)||players.some(p=>!p.id||p.bot!==undefined)||new Set(players.map(p=>p.id)).size!==players.length) throw new Error("Invalid setup");
  const cards=deck.map((role,i)=>({id:i,role}));
  for(let i=cards.length-1;i>0;i--){
    const value=rng();
    if(!Number.isFinite(value)||value<0||value>=1) throw new Error("Invalid RNG");
    const j=Math.floor(value*(i+1));
    [cards[i],cards[j]]=[cards[j],cards[i]];
  }
  return {players:players.map(({id,name})=>({id,name})),cards:[...cards].sort((a,b)=>a.id-b.id),original:cards.slice(0,players.length).map(c=>c.role),positions:cards.map(c=>c.id)};
}

export type Action = {type:"confirmRole"|"wolfAcknowledge"|"minionAcknowledge"|"masonAcknowledge"|"insomniacAcknowledge"|"skip"|"readyDiscussion"} | {type:"wolfPeek"|"drunkSwap";center:number} | {type:"seerPlayer"|"robberSwap"|"vote";target:string} | {type:"seerCenter";centers:[number,number]} | {type:"troublemakerSwap";targets:[string,string]};
type Observation = {position:number;role:Role};
type Phase = "reveal"|"night"|"discussion"|"vote"|"resolve"|"finished";
export type State = ReturnType<typeof deal> & {phase:Phase;step:number;done:number[];observations:Observation[][];votes:(number|null)[];eliminated:number[];winners:number[];swaps:[number,number][]};
const roleAt=(s:State,p:number):Role=>s.cards[s.positions[p]].role;
const seat=(s:State,id:string)=>s.players.findIndex(p=>p.id===id);
const active=(s:State)=>s.players.map((_,i)=>i).filter(i=>!s.done.includes(i)&&(s.phase!=="night"||s.original[i]===nightSchedule(s.cards.map(c=>c.role))[s.step]));
function decision(s:State):DecisionWindow {
 if(s.phase==="finished")return {kind:"finished",actors:[]};
 if(s.phase==="resolve"||!active(s).length)return {kind:"automatic",actors:[]};
 const actors=active(s).map(i=>s.players[i].id);
 return {kind:s.phase==="night"&&actors.length===1?"sequential":"simultaneous",actors};
}
function legal(s:State,id:string,input:unknown):input is Action{
 const i=seat(s,id);
 if(i<0||!active(s).includes(i)||s.phase==="resolve"||s.phase==="finished"||!input||typeof input!=="object"||Array.isArray(input))return false;
 const a=input as Record<string,unknown>;
 const keys=(...k:string[])=>Object.keys(a).length===k.length&&k.every(v=>Object.hasOwn(a,v));
 const simple=(t:string)=>a.type===t&&keys("type");
 const other=(v:unknown)=>typeof v==="string"&&seat(s,v)>=0&&seat(s,v)!==i;
 const center=(v:unknown)=>typeof v==="number"&&Number.isInteger(v)&&v>=0&&v<3;
 const pair=(v:unknown,check:(x:unknown)=>boolean)=>Array.isArray(v)&&v.length===2&&v[0]!==v[1]&&check(v[0])&&check(v[1]);
 if(s.phase==="reveal")return simple("confirmRole");
 if(s.phase==="discussion")return simple("readyDiscussion");
 if(s.phase==="vote")return a.type==="vote"&&keys("type","target")&&other(a.target);
 switch(nightSchedule(s.cards.map(c=>c.role))[s.step]){
 case "werewolf":return simple("wolfAcknowledge")||(a.type==="wolfPeek"&&keys("type","center")&&center(a.center)&&s.original.filter(r=>r==="werewolf").length===1);
 case "minion":return simple("minionAcknowledge");
 case "mason":return simple("masonAcknowledge");
 case "seer":return simple("skip")||(a.type==="seerPlayer"&&keys("type","target")&&other(a.target))||(a.type==="seerCenter"&&keys("type","centers")&&pair(a.centers,center));
 case "robber":return simple("skip")||(a.type==="robberSwap"&&keys("type","target")&&other(a.target));
 case "troublemaker":return simple("skip")||(a.type==="troublemakerSwap"&&keys("type","targets")&&pair(a.targets,other));
 case "drunk":return a.type==="drunkSwap"&&keys("type","center")&&center(a.center);
 case "insomniac":return simple("insomniacAcknowledge");
 default:return false;
 }
}
function progress(s:State):State{
 if(s.phase==="night"||s.phase==="resolve"||s.phase==="finished"||active(s).length)return s;
 if(s.phase==="reveal"){s.phase="night";s.step=0;}
 else if(s.phase==="discussion")s.phase="vote";
 else if(s.phase==="vote")s.phase="resolve";
 s.done=[];
 return s;
}
export function resolveVotes(roles:readonly Role[],votes:readonly number[]){
 const n=roles.length;
 if(votes.length!==n||votes.some((v,i)=>!Number.isInteger(v)||v<0||v>=n||v===i))throw new Error("Invalid votes");
 const counts=roles.map((_,i)=>votes.filter(v=>v===i).length);
 const max=Math.max(...counts);
 const dead=new Set(counts.flatMap((v,i)=>v===max&&max>1?[i]:[]));
 for(const i of [...dead])if(roles[i]==="hunter")dead.add(votes[i]);
 const wolfPresent=roles.includes("werewolf"),wolfDead=[...dead].some(i=>roles[i]==="werewolf"),tannerDead=[...dead].some(i=>roles[i]==="tanner");
 const winners=roles.flatMap((r,i)=>{
 const village=r!=="werewolf"&&r!=="minion"&&r!=="tanner";
 const win=r==="tanner"?dead.has(i):village?wolfDead||(!wolfPresent&&!dead.size):r==="werewolf"?!wolfDead&&!tannerDead:!tannerDead&&(wolfPresent?!wolfDead:[...dead].some(j=>roles[j]!=="minion"));
 return win?[i]:[];
 });
 return {eliminated:[...dead].sort((a,b)=>a-b),winners};
}
export function createEngine(deck?:readonly Role[]){
 const configuredDeck=deck===undefined?undefined:[...deck];
 const engine:GameEngine<State,Action,ReturnType<typeof project>>={
 setup(players,rng){const d=deal(players,rng,configuredDeck);return {...d,phase:"reveal",step:0,done:[],observations:players.map(()=>[]),votes:players.map(()=>null),eliminated:[],winners:[],swaps:[]};},
 decision,isLegalAction:legal,
 applyAction(s,id,a){
 if(!legal(s,id,a))throw new Error("Illegal action");
 const next=structuredClone(s),i=seat(s,id),n=s.players.length;
 const see=(p:number)=>next.observations[i].push({position:p,role:roleAt(next,p)});
 const swap=(p:number,q:number)=>{[next.positions[p],next.positions[q]]=[next.positions[q],next.positions[p]];next.swaps.push([p,q]);};
 switch(a.type){
 case "wolfAcknowledge":case "wolfPeek":case "minionAcknowledge":case "masonAcknowledge":
 {const role=a.type==="masonAcknowledge"?"mason":"werewolf";s.original.forEach((r,j)=>{if(r===role&&j!==i)next.observations[i].push({position:j,role:r});});if(a.type==="wolfPeek")see(n+a.center);break;}
 case "seerPlayer":see(seat(s,a.target));break;
 case "seerCenter":a.centers.forEach(j=>see(n+j));break;
 case "robberSwap":swap(i,seat(s,a.target));see(i);break;
 case "troublemakerSwap":swap(seat(s,a.targets[0]),seat(s,a.targets[1]));break;
 case "drunkSwap":swap(i,n+a.center);break;
 case "insomniacAcknowledge":see(i);break;
 case "vote":next.votes[i]=seat(s,a.target);break;
 }
 next.done.push(i);return progress(next);
 },
 advance(s){if(s.phase==="night")throw new Error("Night slots require server deadline");if(decision(s).kind!=="automatic")throw new Error("Not automatic");const next=structuredClone(s);if(next.phase==="resolve"){Object.assign(next,resolveVotes(next.players.map((_,i)=>roleAt(next,i)),next.votes.map(v=>v??-1)));next.phase="finished";return next;}return progress(next);},
 viewFor:project,
 results(s):ResultRow[]{return s.phase!=="finished"?[]:s.players.map((p,i)=>({playerId:p.id,score:s.winners.includes(i)?1:0,rank:s.winners.includes(i)?1:1+s.winners.length}));}
 };
 return engine;
}
function project(s:State,id:string){
 const i=seat(s,id);if(i<0)throw new Error("Unknown player");
 const finished=s.phase==="finished";
 const canAct=decision(s).actors.some(actor=>actor===id);
 const recognition=s.phase==="night"&&canAct? (s.original[i]==="mason"?"mason":s.original[i]==="werewolf"||s.original[i]==="minion"?"werewolf":null):null;
 const visiblePeers=recognition===null?[]:s.original.flatMap((r,j)=>r===recognition&&j!==i?[j]:[]);
 const canPeekCenter=s.phase==="night"&&canAct&&s.original[i]==="werewolf"&&visiblePeers.length===0;
 return {viewer:id,players:s.players.map(p=>({...p})),phase:s.phase==="resolve"?"vote":s.phase,deck:s.cards.map(c=>c.role).sort(),originalRole:s.original[i],observations:s.observations[i].map(o=>({...o})),canAct,visiblePeers,canPeekCenter,ownVote:s.votes[i],discussionReady:s.phase==="discussion"?s.done.length:undefined,
 ...(finished?{originalRoles:[...s.original],finalRoles:s.positions.map((_,j)=>roleAt(s,j)),votes:[...s.votes],eliminated:[...s.eliminated],winners:[...s.winners],swaps:s.swaps.map(p=>[...p])}:{})};
}
export const engine=createEngine();

/** Trusted server only. Call once per elapsed slot, never from a client action.
 * The room scheduler owns monotonic deadlines and reconnect pauses. */
export function closeNightSlot(s:State,rng:RNG):State {
 if(s.phase!=="night")throw new Error("Not night");
 let next=structuredClone(s);
 const e=createEngine();
 for(const i of active(next)){
 const role=next.original[i];
 let action:Action;
 switch(role){
 case "werewolf":action={type:"wolfAcknowledge"};break;
 case "minion":action={type:"minionAcknowledge"};break;
 case "mason":action={type:"masonAcknowledge"};break;
 case "insomniac":action={type:"insomniacAcknowledge"};break;
 case "drunk":{const value=rng();if(!Number.isFinite(value)||value<0||value>=1)throw new Error("Invalid RNG");action={type:"drunkSwap",center:Math.floor(value*3)};break;}
 default:action={type:"skip"};
 }
 next=e.applyAction(next,next.players[i].id,action,rng);
 }
 next.step++;next.done=[];
 if(next.step===nightSchedule(next.cards.map(c=>c.role)).length)next.phase="discussion";
 return next;
}

/** Basic takeover policy: consumes only the acting seat's projection. */
export function botAction(view:ReturnType<typeof project>,rng:RNG):Action|null {
 if(!view.canAct)return null;
 const others=view.players.filter(p=>p.id!==view.viewer);
 const pick=<T>(items:readonly T[]):T=>{const v=rng();if(!items.length||!Number.isFinite(v)||v<0||v>=1)throw Error("Invalid bot selection");return items[Math.floor(v*items.length)];};
 if(view.phase==="reveal")return {type:"confirmRole"};
 if(view.phase==="discussion")return {type:"readyDiscussion"};
 if(view.phase==="vote"){
 const self=view.players.findIndex(p=>p.id===view.viewer);
 const known=view.observations.filter(o=>o.position<view.players.length&&o.position!==self);
 const wolfSide=view.originalRole==="werewolf"||view.originalRole==="minion";
 const preferred=wolfSide?others.filter(p=>!known.some(o=>o.role==="werewolf"&&view.players[o.position].id===p.id)):others.filter(p=>known.some(o=>o.role==="werewolf"&&view.players[o.position].id===p.id));
 return {type:"vote",target:pick(preferred.length?preferred:others).id};
 }
 if(view.phase!=="night")return null;
 switch(view.originalRole){
 case "werewolf":return view.canPeekCenter?{type:"wolfPeek",center:pick([0,1,2])}:{type:"wolfAcknowledge"};
 case "minion":return {type:"minionAcknowledge"};
 case "mason":return {type:"masonAcknowledge"};
 case "seer":{const a=pick([0,1,2]);return {type:"seerCenter",centers:[a,pick([0,1,2].filter(i=>i!==a))]};}
 case "robber":return {type:"robberSwap",target:pick(others).id};
 case "troublemaker":{const a=pick(others);return {type:"troublemakerSwap",targets:[a.id,pick(others.filter(p=>p.id!==a.id)).id]};}
 case "drunk":return {type:"drunkSwap",center:pick([0,1,2])};
 case "insomniac":return {type:"insomniacAcknowledge"};
 default:return null;
 }
}
