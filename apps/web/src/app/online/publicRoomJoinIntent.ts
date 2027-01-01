import type {GameId} from '@boardgame-hub/game-core';
import {readNickname} from '../PlayerProfile';
const KEY='bgh-public-room-intent';
const SESSION:Record<GameId,string>={
 'abyss-relay':'bgh-room-session','salt-pepper-lime':'bgh-spl-online-session',
 'rail-and-ticket':'rail-online-session',mosaic:'mosaic-online-session','astral-dominion':'gemstone-online-session','the-last-moon':'the-last-moon-online-session',
};
export function clearPublicRoomJoin(){try{sessionStorage.removeItem(KEY)}catch{/* Manual join remains available. */}}
export function rememberPublicRoomJoin(gameId:GameId,route:string,code:string){
 clearPublicRoomJoin();
 try{
  if(!readNickname().trim()||sessionStorage.getItem(SESSION[gameId]))return;
  sessionStorage.setItem(KEY,JSON.stringify({route,code,expires:Date.now()+180_000}));
 }catch{/* Manual join remains available. */}
}
export function takePublicRoomJoin(route:string,code:string){
 try{
  const raw=sessionStorage.getItem(KEY);if(!raw)return false;
  const intent=JSON.parse(raw);
  // Consume once, including mismatches; never retry a join automatically.
  clearPublicRoomJoin();
  return intent.route===route&&intent.code===code&&Number.isFinite(intent.expires)&&intent.expires>=Date.now();
 }catch{clearPublicRoomJoin();return false;}
}
