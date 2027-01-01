import {GAMES,type GameId,type GameDefinition} from '@boardgame-hub/game-core';
export type Protocol=string;
export const GAME_ROOM_PROTOCOL=Object.fromEntries((GAMES as readonly GameDefinition[]).filter(game=>game.onlineConfig).map(game=>[game.id,game.onlineConfig!.protocol])) as Record<GameId,Protocol>;
export const roomSessionKey=(protocol:Protocol)=>(GAMES as readonly GameDefinition[]).find(game=>game.onlineConfig?.protocol===protocol)?.onlineConfig?.sessionKey??protocol+'-online-session';
export const roomNamespace=(protocol:Protocol)=>protocol==='abyss'?'':'/'+protocol;
export const roomEvent=(protocol:Protocol,kind:string)=>protocol==='abyss'?(kind==='action'?'game:action':'room:'+kind):protocol==='spl'?(kind==='action'?'spl:act':'spl:'+kind):protocol+':'+kind;
export function roomPayload(protocol:Protocol,kind:string,data:object):object{
 const d=data as Record<string,unknown>;
 if(protocol==='abyss'){
  if(kind==='resume')return {code:d.code,token:d.token};
  if(kind==='sync')return {code:d.code};
 }
 if(protocol==='spl'&&kind!=='join'&&kind!=='resume'){
  const payload={...d};delete payload.code;
  if(kind==='sync')return {};
  return payload;
 }
 return data;
}
export type VersionedRoom={code:string;revision:number;match:number};
// Keep the original game fields intact. Normalize only ordering keys and SPL's
// server-relative animation clock at the instant a snapshot is received.
export function normalizeRoom<R extends VersionedRoom>(protocol:Protocol,value:unknown,now=Date.now()):R|null{
 if(!value||typeof value!=='object')return null;
 const raw=value as Record<string,unknown>;
 if(typeof raw.code!=='string')return null;
 if(protocol==='abyss'){
  if(!Number.isSafeInteger(raw.version))return null;
  return {...raw,match:0,revision:raw.version} as unknown as R;
 }
 if(protocol==='spl'){
  if(!Number.isSafeInteger(raw.matchId)||!Number.isSafeInteger(raw.revision)||typeof raw.deadline!=='number'||typeof raw.availableAt!=='number'||typeof raw.serverNow!=='number')return null;
  return {...raw,match:raw.matchId,deadline:raw.deadline>0?now+raw.deadline-raw.serverNow:0,availableAt:now+Math.max(0,raw.availableAt-raw.serverNow)} as unknown as R;
 }
 if(!Number.isSafeInteger(raw.match)||!Number.isSafeInteger(raw.revision))return null;
 return value as R;
}

export type WireReply={ok:boolean;error?:string;room?:unknown;id?:string;memberId?:string;token?:string;rooms?:{code:string;seats:number;name?:string}[]};
export function normalizeRoomReply<R extends VersionedRoom>(protocol:Protocol,result:WireReply,now=Date.now()){
 return {...result,id:result.id??result.memberId,room:normalizeRoom<R>(protocol,result.room,now)??undefined};
}
