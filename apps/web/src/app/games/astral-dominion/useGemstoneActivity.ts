import {useConfirmedActivity,type ConfirmedActivity} from "../../experience/useConfirmedActivity";
import {ENERGIES,score,TARGET,type Energy,type State,type View,type Structure,type Guardian} from "./engine";

type Game=State|View;
type Kind="purchase"|"reserve"|"collect"|"return"|"noble"|"pass";
type GemstoneActivityPayload={
 actorId:string;actorName:string;kind:Kind;
 changes:{color:Energy;delta:number}[];newMarketIds:string[];
 card?:Structure;cardFromMarket:boolean;hiddenTier?:number;decreasedDecks:number[];nobleIds:string[];
 newMarketCards:Structure[];nobles:Guardian[];scoreDelta:number;
};
export type GemstoneActivity=ConfirmedActivity<GemstoneActivityPayload>;
const reservedCount=(p:Game["players"][number])=>"sealedCount" in p?Number(p.sealedCount):p.sealed.length;
const deckCounts=(game:Game)=>"decks" in game?game.decks.map(d=>d.length):game.deckCounts;

/** Derive only public action information from confirmed snapshots, never
 * inspecting another seat's reserved cards or private decks. */
function observe(before:Game,after:Game):GemstoneActivityPayload|null{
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
 const nobles=player.guardians.filter(n=>!actor.guardians.some(old=>old.id===n.id));
 const nobleIds=nobles.map(n=>n.id);
 let kind:Kind;
 if(card)kind="purchase";
 else if(reserved)kind="reserve";
 else if(changes.some(c=>c.delta>0))kind="collect";
 else if(changes.some(c=>c.delta<0))kind="return";
 else if(nobleIds.length)kind="noble";
 else if(after.turn!==before.turn||after.round!==before.round||after.phase==="finished")kind="pass";
 else return null;
 return {actorId:actor.id,actorName:actor.name,kind,changes,newMarketIds,decreasedDecks,nobleIds,nobles,
  newMarketCards:newMarket.filter(c=>newMarketIds.includes(c.id)),scoreDelta:score(player)-score(actor),
  cardFromMarket:card?removed.some(c=>c.id===card.id):reserved&&removed.length===1,
  card:card??(reserved&&removed.length===1?removed[0]:undefined),
  hiddenTier:reserved&&!removed.length&&decreasedDecks.length===1?decreasedDecks[0]:undefined};
}
export function useGemstoneActivity(game:Game|null,matchKey:string,connected:boolean,revision?:number){
 return useConfirmedActivity({game,matchKey,connected,revision,derive:observe,durationMs:2600});
}

type FinalRoundMilestone={playerId:string;name:string;points:number;completed:boolean};
function observeFinalRound(before:Game,after:Game):FinalRoundMilestone|null{
 if(before.finalRound||before.players.some(p=>score(p)>=TARGET))return null;
 const reached=after.players.find(p=>score(p)>=TARGET);
 return reached?{playerId:reached.id,name:reached.name,points:score(reached),completed:after.phase==="finished"}:null;
}
export function useGemstoneFinalRound(game:Game|null,matchKey:string,connected:boolean,revision?:number){
 return useConfirmedActivity({game,matchKey,connected,revision,derive:observeFinalRound,durationMs:4200});
}
