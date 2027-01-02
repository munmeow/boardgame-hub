import type {GameState,Treasure,TreasureBundle} from "@boardgame-hub/abyss-relay/types";
import type {BotDifficulty} from "@boardgame-hub/abyss-relay/bot/bot";
import {GAME_RULES} from "@boardgame-hub/abyss-relay/rules/constants";
import {isRecord,nonnegativeInteger as int,readLocalSnapshot,snapshotValue,writeLocalSnapshot} from "../../experience/localSnapshot";

export const LOCAL_SAVE_KEY="bgh-abyss-relay-local-v1";
export type LocalSave={state:GameState;botLevels:Partial<Record<string,BotDifficulty>>;previousTreasureCounts:Record<string,number>};

function validState(value:unknown):value is GameState{
 if(!isRecord(value))return false;
 const s=value as unknown as GameState;
 if(!["playing","round-ended","finished"].includes(s.phase)||!int(s.round)||s.round<1||s.round>GAME_RULES.TOTAL_ROUNDS||
    !Number.isSafeInteger(s.oxygen)||s.oxygen>GAME_RULES.INITIAL_OXYGEN||typeof s.lastTurn!=="boolean"||
    !["breathe","declare","swim","treasure"].includes(s.turnStage)||!Array.isArray(s.players)||
    s.players.length<GAME_RULES.MIN_PLAYERS||s.players.length>GAME_RULES.MAX_PLAYERS||!Array.isArray(s.track))return false;
 const seat=(n:unknown)=>int(n)&&n<s.players.length;
 if(!seat(s.currentPlayerIndex)||!seat(s.firstPlayerIndex)||(s.lastReturnPlayerIndex!==null&&!seat(s.lastReturnPlayerIndex)))return false;
 const dice=s.diceResult;
 if(dice!==null&&(!isRecord(dice)||![dice.first,dice.second].every(n=>int(n)&&n>=GAME_RULES.DICE_MIN&&n<=GAME_RULES.DICE_MAX)||dice.total!==dice.first+dice.second))return false;
 if(s.phase==="playing"&&(s.turnStage==="treasure")!==(dice!==null))return false;
 const playerIds=new Set<string>(),tileIds=new Set<string>(),bundleIds=new Set<string>(),treasureIds=new Set<string>();
 const id=(v:unknown,seen:Set<string>)=>{
  if(typeof v!=="string"||!v||seen.has(v))return false;
  seen.add(v);return true;
 };
 const treasure=(t:Treasure)=>isRecord(t)&&id(t.id,treasureIds)&&int(t.level)&&t.level>=1&&t.level<=4&&int(t.value)&&t.value>=(t.level-1)*4&&t.value<t.level*4;
 const bundle=(b:TreasureBundle)=>isRecord(b)&&id(b.id,bundleIds)&&Array.isArray(b.treasures)&&b.treasures.length>=1&&b.treasures.length<=GAME_RULES.MAX_STACK_SIZE&&b.treasures.every(treasure);
 for(const tile of s.track){
  if(!isRecord(tile)||!id(tile.id,tileIds))return false;
  if(tile.type==="blank"?tile.bundle!==null:tile.type!=="treasure"||!tile.bundle||!bundle(tile.bundle))return false;
 }
 for(const p of s.players){
  if(!isRecord(p)||!id(p.id,playerIds)||typeof p.name!=="string"||!p.name.trim()||!isRecord(p.diver)||
     !int(p.diver.position)||p.diver.position>s.track.length||!["outward","inward"].includes(p.diver.direction)||
     typeof p.diver.hasTurned!=="boolean"||typeof p.diver.returned!=="boolean"||
     !Array.isArray(p.cargo)||!p.cargo.every(bundle)||!Array.isArray(p.collected)||!p.collected.every(treasure))return false;
 }
 return treasureIds.size===4*GAME_RULES.TREASURES_PER_LEVEL&&
  (s.phase!=="playing"||!s.players[s.currentPlayerIndex].diver.returned);
}

export function decodeLocalSave(raw:string):LocalSave|null{
 try{
  const saved:unknown=JSON.parse(raw);
  if(!isRecord(saved)||!validState(saved.state)||!isRecord(saved.botLevels))return null;
  const ids=new Set(saved.state.players.map(p=>p.id));
  if(!Object.entries(saved.botLevels).every(([key,level])=>ids.has(key)&&typeof level==="string"&&["easy","normal","hard","expert"].includes(level)))return null;
  // Older saves may predate the presentation-only previous-dive counters.
  const previous=saved.previousTreasureCounts===undefined?{}:saved.previousTreasureCounts;
  if(!isRecord(previous)||!Object.entries(previous).every(([key,count])=>ids.has(key)&&int(count)))return null;
  return {state:saved.state,botLevels:saved.botLevels as LocalSave["botLevels"],previousTreasureCounts:previous as LocalSave["previousTreasureCounts"]};
 }catch{return null;}
}

export function inspectLocalSave(storage?:Pick<Storage,"getItem">){return readLocalSnapshot(LOCAL_SAVE_KEY,decodeLocalSave,storage);}
export function readLocalSave(storage?:Pick<Storage,"getItem">){return snapshotValue(inspectLocalSave(storage));}
export function writeLocalSave(saved:LocalSave|null,storage?:Pick<Storage,"setItem"|"removeItem">){return writeLocalSnapshot(LOCAL_SAVE_KEY,saved,storage);}
