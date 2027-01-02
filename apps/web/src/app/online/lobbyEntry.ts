import {getGame,type GameId,type Visibility} from '@boardgame-hub/game-core';
import {useEffect,useState} from 'react';
import {readNickname} from '../PlayerProfile';

export function onlineLobbyMetadata(gameId:GameId){
 const game=getGame(gameId);
 if(!game.onlineRoute||!game.onlineConfig)throw Error('Game has no online lobby: '+gameId);
 const route=game.onlineRoute,codeLength=game.onlineConfig.codeLength;
 const normalizeCode=(value:string)=>value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,codeLength);
 return {game,route,codeLength,normalizeCode,invitePath:(code:string)=>route.replace(/^#/,'')+'/'+code,
  inviteCode:(hash:string)=>hash.startsWith(route+'/')?normalizeCode(hash.slice(route.length+1).split('/')[0]):''};
}
export function useLobbyEntry(gameId:GameId,explicitInvite?:string){
 const metadata=onlineLobbyMetadata(gameId);
 const [name,setName]=useState(readNickname);
 const [code,setCode]=useState(()=>explicitInvite===undefined?metadata.inviteCode(window.location.hash):metadata.normalizeCode(explicitInvite));
 const [visibility,setVisibility]=useState<Visibility>('private');
 const normalizedInvite=explicitInvite===undefined?undefined:metadata.normalizeCode(explicitInvite);
 useEffect(()=>{if(normalizedInvite!==undefined)setCode(normalizedInvite);},[normalizedInvite]);
 return {...metadata,name,setName,code,setCode,visibility,setVisibility};
}
