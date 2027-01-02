import {BOT_LEVELS,FLAVORS,createDeck,type GameState,type Card,type BotLevel,type MatchStats} from "@boardgame-hub/salt-pepper-lime";
import {isRecord,nonnegativeInteger as int,readLocalSnapshot,snapshotValue,writeLocalSnapshot} from "../../experience/localSnapshot";

export type Save={game:GameState;mode:"bots";acknowledgedReveal?:number;beforeChallenge?:GameState;botLevels?:Record<string,BotLevel>;stats?:MatchStats};
export const STORAGE="bgh-salt-pepper-lime-v1";
const catalog=new Map(createDeck().map(c=>[c.id,c]));
function card(value:unknown):value is Card{
 if(!isRecord(value)||typeof value.id!=="string")return false;
 const expected=catalog.get(value.id);
 return !!expected&&expected.kind===value.kind&&(expected.kind!=="standard"||(expected.number===value.number&&expected.flavor===value.flavor));
}
const claim=(value:unknown)=>isRecord(value)&&int(value.number)&&value.number>=1&&value.number<=10&&typeof value.flavor==="string"&&(FLAVORS as readonly string[]).includes(value.flavor);
function validGame(value:unknown):value is GameState{
 if(!isRecord(value))return false;
 const s=value as unknown as GameState;
 if(s.schema!==1||!Array.isArray(s.players)||s.players.length<2||s.players.length>6||!Array.isArray(s.deck)||!Array.isArray(s.pile)||
    !int(s.version)||!int(s.turn)||s.turn>=s.players.length||!int(s.trophiesLeft)||s.trophiesLeft>3||
    !["turn","challenge","finished"].includes(s.phase)||!isRecord(s.event)||typeof s.event.text!=="string")return false;
 const ids=new Set<string>(),cards=new Set<string>();
 const ownCard=(v:unknown)=>{if(!card(v)||cards.has(v.id))return false;cards.add(v.id);return true;};
 for(const p of s.players){
  if(!isRecord(p)||typeof p.id!=="string"||!p.id||ids.has(p.id)||typeof p.name!=="string"||!p.name.trim()||
    !Array.isArray(p.hand)||!p.hand.every(ownCard)||!Array.isArray(p.captured)||!p.captured.every(ownCard)||!int(p.trophies)||p.trophies>2)return false;
  ids.add(p.id);
 }
 if(!ids.has("p0")||s.players.reduce((sum,p)=>sum+p.trophies,0)+s.trophiesLeft!==3)return false;
 let markers=0;
 for(const v of s.deck){
  if(isRecord(v)&&v.kind==="world-end"&&v.id==="world-end"){markers++;continue;}
  if(!ownCard(v))return false;
 }
 if(markers!==1||!s.pile.every(p=>isRecord(p)&&ids.has(p.playerId)&&ownCard(p.card)&&claim(p.claim))||cards.size!==catalog.size)return false;
 if(s.phase==="challenge"){
  const w=s.window;
  if(!isRecord(w)||!s.pile.length||w.source!==s.players[s.turn].id||w.source!==s.pile.at(-1)?.playerId||
     !Array.isArray(w.candidates)||w.candidates.length!==s.players.length-1||new Set(w.candidates).size!==w.candidates.length||
     !w.candidates.every((id,i)=>id===s.players[(s.turn+i+1)%s.players.length].id)||!int(w.index)||w.index>=w.candidates.length||typeof w.lastCard!=="boolean"||w.lastCard!==(s.players[s.turn].hand.length===0))return false;
 }else if(s.window!==null)return false;
 if(s.phase==="finished"? !["two-trophies","third-trophy","world-end"].includes(s.endReason??""):s.endReason!==null)return false;
 if(s.event.reveal!==undefined){
  const r=s.event.reveal;
  if(!isRecord(r)||!card(r.card)||!claim(r.claim)||!["number","flavor"].includes(r.challenge)||!ids.has(r.winner)||!ids.has(r.loser)||r.winner===r.loser||
    (r.penaltyDrawn!==undefined&&!int(r.penaltyDrawn))||(r.capturedCount!==undefined&&!int(r.capturedCount))||
    (r.nextPlayerId!==undefined&&r.nextPlayerId!==null&&!ids.has(r.nextPlayerId)))return false;
 }
 // Reveals reference previously captured cards; they are not extra card ownership.
 if(s.publicReveals!==undefined&&(!Array.isArray(s.publicReveals)||!s.publicReveals.every(r=>isRecord(r)&&ids.has(r.source)&&card(r.card)&&claim(r.claim))))return false;
 return true;
}

export function decodeLocalSave(raw:string):Save|null{
 try{
  const saved:unknown=JSON.parse(raw);
  if(!isRecord(saved)||saved.mode!=="bots"||!validGame(saved.game))return null;
  const game=saved.game,ids=new Set(game.players.map(p=>p.id));
  if(saved.acknowledgedReveal!==undefined&&(!int(saved.acknowledgedReveal)||saved.acknowledgedReveal>game.version))return null;
  if(saved.beforeChallenge!==undefined){
   const before=saved.beforeChallenge;
   if(!validGame(before)||before.phase!=="challenge"||before.version+1!==game.version||!game.event.reveal||
      before.pile.at(-1)?.card.id!==game.event.reveal.card.id||before.players.length!==game.players.length||
      !before.players.every((p,i)=>p.id===game.players[i].id))return null;
  }
  if(saved.botLevels!==undefined&&(!isRecord(saved.botLevels)||!Object.entries(saved.botLevels).every(([id,level])=>ids.has(id)&&typeof level==="string"&&(BOT_LEVELS as readonly string[]).includes(level))))return null;
  if(saved.stats!==undefined&&(!isRecord(saved.stats)||!Object.entries(saved.stats).every(([id,st])=>ids.has(id)&&isRecord(st)&&["played","bluffs","challenges","won","draws","allows"].every(k=>int(st[k])))))return null;
  // Keep optional legacy fields absent; drop obsolete local public log, not engine reveal data.
  delete saved.log;
  return saved as unknown as Save;
 }catch{return null;}
}

export function inspectLocalSave(storage?:Pick<Storage,"getItem">){return readLocalSnapshot(STORAGE,decodeLocalSave,storage);}
export function restore(storage?:Pick<Storage,"getItem">){return snapshotValue(inspectLocalSave(storage));}
export function persist(saved:Save|null,storage?:Pick<Storage,"setItem"|"removeItem">){return writeLocalSnapshot(STORAGE,saved,storage);}
