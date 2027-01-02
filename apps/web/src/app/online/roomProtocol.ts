import {GAMES,type GameId,type GameDefinition} from '@boardgame-hub/game-core';
export type Protocol=string;
export const GAME_ROOM_PROTOCOL=Object.fromEntries((GAMES as readonly GameDefinition[]).filter(game=>game.onlineConfig).map(game=>[game.id,game.onlineConfig!.protocol])) as Record<GameId,Protocol>;
export const roomSessionKey=(protocol:Protocol)=>(GAMES as readonly GameDefinition[]).find(game=>game.onlineConfig?.protocol===protocol)?.onlineConfig?.sessionKey??protocol+'-online-session';
export const roomNamespace=(protocol:Protocol)=>'/'+protocol;
export const roomEvent=(protocol:Protocol,kind:string)=>protocol+':'+kind;
export type VersionedRoom={code:string;revision:number;match:number};
export type SnapshotProjection<R extends VersionedRoom>=(room:R,now:number)=>R|null;
export function normalizeRoom<R extends VersionedRoom>(value:unknown,project?:SnapshotProjection<R>,now=Date.now()):R|null{
 if(!value||typeof value!=='object')return null;
 const raw=value as Record<string,unknown>;
 if(typeof raw.code!=='string'||!Number.isSafeInteger(raw.match)||!Number.isSafeInteger(raw.revision))return null;
 const room=value as R;
 return project?project(room,now):room;
}
export type WireReply={ok:boolean;error?:string;room?:unknown;id?:string;token?:string;rooms?:{code:string;seats:number;name?:string}[]};
export function normalizeRoomReply<R extends VersionedRoom>(result:WireReply,project?:SnapshotProjection<R>,now=Date.now()){
 return {...result,room:normalizeRoom<R>(result.room,project,now)??undefined};
}
