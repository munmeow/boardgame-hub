import {CATALOG,GUARDIANS,ENERGIES,LIMIT,excessTokens,total,eligible,type State} from "./engine";
import {readLocalSnapshot,snapshotValue,writeLocalSnapshot} from "../../experience/localSnapshot";
export const LOCAL_MATCH_KEY="bgh.gemstone.local-match.v1";
const catalog=new Map(CATALOG.map(c=>[c.id,JSON.stringify(c)]));
const nobles=new Map(GUARDIANS.map(c=>[c.id,JSON.stringify(c)]));
const integer=(n:unknown)=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0;
const stock=(x:unknown):boolean=>!!x&&typeof x==="object"&&ENERGIES.every(c=>integer((x as Record<string,unknown>)[c]));
const validCards=(items:unknown,source:Map<string,string>,seen:Set<string>):boolean=>Array.isArray(items)&&items.every(c=>{
 if(!c||typeof c.id!=="string"||seen.has(c.id)||source.get(c.id)!==JSON.stringify(c))return false;
 seen.add(c.id);return true;
});
export function decodeLocalMatch(raw:string|null):State|null{
 try{
  if(!raw)return null;
  const parsed=JSON.parse(raw);
  if(parsed.version!==1)return null;
  const s=parsed.state as State;
  if(!s||!Array.isArray(s.players)||s.players.length<2||s.players.length>4||
   !integer(s.turn)||s.turn>=s.players.length||!integer(s.round)||s.round<1||
   !integer(s.consecutivePasses)||typeof s.finalRound!=="boolean"||
   !["action","return","guardian","finished"].includes(s.phase)||
   !Array.isArray(s.log)||!s.log.every(x=>typeof x==="string")||!stock(s.bank)||!stock(s.supply))return null;
  const cards=new Set<string>(),guards=new Set<string>(),ids=new Set<string>();
  if(!Array.isArray(s.market)||s.market.length!==3||!Array.isArray(s.decks)||s.decks.length!==3)return null;
  for(let i=0;i<3;i++){
   if(!validCards(s.market[i],catalog,cards)||s.market[i].length>4||!validCards(s.decks[i],catalog,cards)||
      [...s.market[i],...s.decks[i]].some(c=>c.tier!==i+1))return null;
  }
  if(!validCards(s.guardians,nobles,guards))return null;
  for(const [i,p] of s.players.entries()){
   if(!p||typeof p.id!=="string"||!p.id||ids.has(p.id)||typeof p.name!=="string"||(p.botLevel!==undefined&&!["easy","normal","hard","expert"].includes(p.botLevel))||!stock(p.tokens)||
      !validCards(p.built,catalog,cards)||!validCards(p.sealed,catalog,cards)||p.sealed.length>3||
      !validCards(p.guardians,nobles,guards))return null;
   ids.add(p.id);
   if(total(p.tokens)>LIMIT+(s.phase==="return"&&i===s.turn?3:0))return null;
  }
  if(cards.size!==CATALOG.length||guards.size!==s.players.length+1||
      !ENERGIES.every(c=>s.bank[c]+s.players.reduce((n,p)=>n+p.tokens[c],0)===s.supply[c]))return null;
  if((s.phase==="return")!==(excessTokens(s.players[s.turn].tokens)>0))return null;
  if(s.phase==="guardian"&&eligible(s).length<2)return null;
  return s;
 }catch{return null;}
}
export function inspectLocalMatch(storage?:Pick<Storage,"getItem">){
 return readLocalSnapshot(LOCAL_MATCH_KEY,decodeLocalMatch,storage);
}
export function readLocalMatch(storage?:Pick<Storage,"getItem">):State|null{
 return snapshotValue(inspectLocalMatch(storage));
}
export function writeLocalMatch(state:State|null,storage?:Pick<Storage,"setItem"|"removeItem">):boolean{
 return writeLocalSnapshot(LOCAL_MATCH_KEY,state?{version:1,state}:null,storage);
}
