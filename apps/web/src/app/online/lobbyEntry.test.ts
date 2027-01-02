import {describe,expect,it} from 'vitest';
import {GAMES,TURN_SECONDS} from '@boardgame-hub/game-core';
import {onlineLobbyMetadata} from './lobbyEntry';
import {remainingSeconds} from './TurnClock';

describe('canonical lobby metadata',()=>{
 it('retains all six published invite routes and code lengths',()=>{
  for(const game of GAMES){
   if(!('onlineRoute' in game)||!game.onlineRoute)continue;
   const meta=onlineLobbyMetadata(game.id),code='ABCDEF12'.slice(0,meta.codeLength);
   expect(meta.invitePath(code)).toBe(meta.route.slice(1)+'/'+code);
   expect(meta.inviteCode('#'+meta.invitePath(code.toLowerCase()))).toBe(code);
   expect(meta.inviteCode('#/games/other/online/'+code)).toBe('');
  }
  expect(TURN_SECONDS).toEqual([0,30,45,60,90,120]);
 });
 it('keeps the same countdown math for both display formats',()=>{
  expect(remainingSeconds(null,1000)).toBe(0);
  expect(remainingSeconds(4001,1000)).toBe(4);
  expect(remainingSeconds(4000,1000)).toBe(3);
  expect(remainingSeconds(1000,1000)).toBe(0);
  expect(remainingSeconds(500,1000)).toBe(0);
 });
});
