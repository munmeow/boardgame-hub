import {useEffect,useRef,useState} from "react";
import {ENERGIES,type Energy,type State,type View,type Structure} from "./engine";

type Game=State|View;
type Kind="purchase"|"reserve"|"collect"|"return"|"noble"|"pass";
export type GemstoneActivity={
 sequence:number;matchKey:string;actorId:string;actorName:string;kind:Kind;
 changes:{color:Energy;delta:number}[];newMarketIds:string[];
 card?:Structure;hiddenTier?:number;decreasedDecks:number[];nobleIds:string[];
};
const reservedCount=(p:Game["players"][number])=>"sealedCount" in p?Number(p.sealedCount):p.sealed.length;
const deckCounts=(game:Game)=>"decks" in game?game.decks.map(d=>d.length):game.deckCounts;

/** Derive only public action information from confirmed snapshots, never
 * inspecting another seat's reserved cards or private decks. */
function observe(before:Game,after:Game):Omit<GemstoneActivity,"sequence"|"matchKey">|null{
 if(before.phase==="finished")return null;
 const actor=before.players[before.turn];
 const player=after.players.find(p=>p.id===actor?.id);
 if(!actor||!player)return null;
 const changes=ENERGIES.flatMap(color=>{
  const delta=player.tokens[color]-actor.tokens[color];return delta?[{color,delta}]:[];
 });
 const card=player.built.find(c=>!actor.built.some(old=>old.id===c.id));
 const reserved=reservedCount(player)>reservedCount(actor);
 const oldMarket=before.market.flat(),newMarket=after.market.flat();
 const removed=oldMarket.filter(c=>!newMarket.some(next=>next.id===c.id));
 const newMarketIds=newMarket.filter(c=>!oldMarket.some(old=>old.id===c.id)).map(c=>c.id);
 const decreasedDecks=deckCounts(before).flatMap((count,i)=>deckCounts(after)[i]<count?[i+1]:[]);
 const nobleIds=player.guardians.filter(n=>!actor.guardians.some(old=>old.id===n.id)).map(n=>n.id);
 let kind:Kind;
 if(card)kind="purchase";
 else if(reserved)kind="reserve";
 else if(changes.some(c=>c.delta>0))kind="collect";
 else if(changes.some(c=>c.delta<0))kind="return";
 else if(nobleIds.length)kind="noble";
 else if(after.turn!==before.turn||after.round!==before.round||after.phase==="finished")kind="pass";
 else return null;
 return {actorId:actor.id,actorName:actor.name,kind,changes,newMarketIds,decreasedDecks,nobleIds,
  card:card??(reserved&&removed.length===1?removed[0]:undefined),
  hiddenTier:reserved&&!removed.length&&decreasedDecks.length===1?decreasedDecks[0]:undefined};
}
export function useGemstoneActivity(game:Game|null,matchKey:string,connected:boolean,revision?:number){
 const prior=useRef<{game:Game;matchKey:string;connected:boolean;revision?:number}|null>(null);
 const timer=useRef<number|undefined>(undefined),sequence=useRef(0);
 const [activity,setActivity]=useState<GemstoneActivity|null>(null);
 useEffect(()=>()=>window.clearTimeout(timer.current),[]);
 useEffect(()=>{
  const old=prior.current;
  prior.current=game?{game,matchKey,connected,revision}:null;
  if(!game||!old||old.matchKey!==matchKey||!old.connected||!connected||
    (revision!==undefined&&old.revision!==undefined&&(revision<old.revision||revision>old.revision+1))){
   window.clearTimeout(timer.current);setActivity(null);return;
  }
  if(old.game===game)return;
  const action=observe(old.game,game);
  if(!action)return;
  window.clearTimeout(timer.current);
  setActivity({...action,matchKey,sequence:++sequence.current});
  timer.current=window.setTimeout(()=>setActivity(null),2600);
 },[game,matchKey,connected,revision]);
 return activity?.matchKey===matchKey&&connected?activity:null;
}
