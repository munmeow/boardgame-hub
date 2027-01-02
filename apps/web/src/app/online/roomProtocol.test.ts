import {describe,it,expect} from 'vitest';
import {GAME_ROOM_PROTOCOL,roomEvent,roomNamespace,roomSessionKey,normalizeRoom,normalizeRoomReply} from './roomProtocol';
describe('canonical room protocol',()=>{
 it('uses one namespace and event convention for all six games without changing session keys',()=>{
  expect(Object.keys(GAME_ROOM_PROTOCOL)).toHaveLength(6);
  for(const protocol of Object.values(GAME_ROOM_PROTOCOL)){
   expect(roomNamespace(protocol)).toBe('/'+protocol);
   expect(roomEvent(protocol,'action')).toBe(protocol+':action');
  }
  expect(roomSessionKey('abyss')).toBe('bgh-room-session');
  expect(roomSessionKey('spl')).toBe('bgh-spl-online-session');
  expect(roomSessionKey('gemstone')).toBe('gemstone-online-session');
 });
 it('requires canonical snapshot and ACK fields; permits a presentation projection',()=>{
  const room={code:'ABC123',match:1,revision:7,state:{phase:'playing'}};
  expect(normalizeRoom(room)).toEqual(room);
  expect(normalizeRoom({code:'ABC123',version:7})).toBeNull();
  expect(normalizeRoomReply({ok:true,id:'seat',token:'token',room})).toMatchObject({id:'seat',room});
  expect(normalizeRoom(room,(r,now)=>({...r,revision:r.revision+now}),100)).toMatchObject({revision:107});
 });
});
