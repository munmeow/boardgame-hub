import {describe,it,expect} from 'vitest';
import {GAME_ROOM_PROTOCOL,roomEvent,roomNamespace,roomPayload,roomSessionKey,normalizeRoom,normalizeRoomReply} from './roomProtocol';
describe('wire compatibility',()=>{
 it('keeps every room namespace and session key stable',()=>{
  expect(Object.keys(GAME_ROOM_PROTOCOL)).toHaveLength(6);
  expect(roomNamespace('abyss')).toBe('');
  expect(roomNamespace('spl')).toBe('/spl');
  expect(roomSessionKey('abyss')).toBe('bgh-room-session');
  expect(roomSessionKey('spl')).toBe('bgh-spl-online-session');
  expect(roomSessionKey('gemstone')).toBe('gemstone-online-session');
 });
 it('keeps exact legacy event and payload shapes',()=>{
  expect(roomEvent('abyss','action')).toBe('game:action');
  expect(roomEvent('abyss','bot:add')).toBe('room:bot:add');
  expect(roomEvent('spl','action')).toBe('spl:act');
  expect(roomEvent('spl','challenge:begin')).toBe('spl:challenge:begin');
  expect(roomPayload('abyss','resume',{code:'ABC123',id:'x',token:'t'})).toEqual({code:'ABC123',token:'t'});
  expect(roomPayload('abyss','sync',{code:'ABC123',match:0,revision:5})).toEqual({code:'ABC123'});
  expect(roomPayload('spl','sync',{code:'AABBCCDD',match:3,revision:4})).toEqual({});
  expect(roomPayload('spl','action',{code:'AABBCCDD',matchId:3,version:4,action:{type:'DRAW'}})).toEqual({matchId:3,version:4,action:{type:'DRAW'}});
  expect(roomPayload('spl','join',{code:'AABBCCDD',name:'Guest'})).toEqual({code:'AABBCCDD',name:'Guest'});
 });
 it('preserves game fields and normalizes snapshot ordering / animation clock',()=>{
  expect(normalizeRoom('abyss',{code:'ABC123',version:7,state:{phase:'playing'}})).toEqual({code:'ABC123',version:7,state:{phase:'playing'},match:0,revision:7});
  expect(normalizeRoom('spl',{code:'ABC12345',matchId:3,revision:7,serverNow:100,deadline:150,availableAt:120},1000)).toMatchObject({matchId:3,match:3,revision:7,deadline:1050,availableAt:1020});
  expect(normalizeRoom('spl',{code:'ABC12345',matchId:3,revision:7,serverNow:100,deadline:0,availableAt:90},1000)).toMatchObject({deadline:0,availableAt:1000});
  expect(normalizeRoom('abyss',{code:'ABC123'})).toBeNull();
  expect(normalizeRoomReply('abyss',{ok:true,memberId:'seat',token:'token',room:{code:'ABC123',version:7}})).toMatchObject({id:'seat',token:'token',room:{code:'ABC123',revision:7,match:0}});
 });
});
