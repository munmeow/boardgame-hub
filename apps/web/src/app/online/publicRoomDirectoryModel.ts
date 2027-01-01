import {GAMES,getOnlineConfig,type GameId} from '@boardgame-hub/game-core';
export type DirectoryRoom={gameId:GameId;code:string;name?:string;seats:number;maxSeats:number};
export type DirectorySource={base:string;gameIds:GameId[]};
export type DirectoryGame={gameId:GameId;rooms:DirectoryRoom[]};
export const DIRECTORY_POLL_MS=15_000, DIRECTORY_IDLE_MS=120_000, DIRECTORY_TIMEOUT_MS=90_000;
const normalized=(url:string)=>url.trim().replace(/\/+$/,'');
export function directorySources(main:string,gemstone:string):DirectorySource[]{
 const groups=new Map<string,GameId[]>();
 for(const game of GAMES){
  const config=getOnlineConfig(game.id);
  if(!config)continue;
  const base=normalized(config.server==='gemstone'?gemstone:main);
  if(!game.onlineRoute||!base)continue;
  const ids=groups.get(base)??[];ids.push(game.id);groups.set(base,ids);
 }
 return [...groups].map(([base,gameIds])=>({base,gameIds}));
}
export function parseDirectory(raw:unknown,allowed:readonly GameId[]):DirectoryGame[]{
 if(!raw||typeof raw!=='object'||!('games' in raw)||!Array.isArray(raw.games))throw Error('Invalid room directory');
 const games:DirectoryGame[]=[];
 for(const game of GAMES){
  const config=getOnlineConfig(game.id);
  if(!config||!allowed.includes(game.id))continue;
  const group=raw.games.find((g:unknown)=>!!g&&typeof g==='object'&&'gameId' in g&&g.gameId===game.id);
  if(!group||!Array.isArray(group.rooms))continue;
  const seen=new Set<string>(),rooms:DirectoryRoom[]=[];
  for(const row of group.rooms){
   if(!row||typeof row!=='object'||typeof row.code!=='string'||row.code.length!==config.codeLength||!/^[A-F0-9]+$/.test(row.code)||seen.has(row.code)||!Number.isInteger(row.seats)||row.seats<1||row.seats>=game.maxPlayers||row.maxSeats!==game.maxPlayers)continue;
   seen.add(row.code);rooms.push({gameId:game.id,code:row.code,seats:row.seats,maxSeats:game.maxPlayers,...(typeof row.name==='string'&&row.name.length<=40&&row.name.trim()?{name:row.name.trim()}:{})});
  }
  games.push({gameId:game.id,rooms});
 }
 return games;
}
export function directoryRoomRoute(room:Pick<DirectoryRoom,'gameId'|'code'>){
 const game=GAMES.find(g=>g.id===room.gameId);
 return game?.onlineRoute?game.onlineRoute+'/'+room.code:'';
}
