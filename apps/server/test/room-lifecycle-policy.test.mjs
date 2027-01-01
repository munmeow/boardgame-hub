import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seatFields,splFields,abyssFields,roomMember,assertRoomHost,nextConnectedHost,publicLobbyRooms} from '../src/room-lifecycle-policy.mjs';
for(const [name,fields,socket,bot,host,started] of [
 ['seat',seatFields,'socket','bot','host','game'],
 ['spl',splFields,'socket','bot','host','state'],
 ['abyss',abyssFields,'socketId','isBot','hostId','state'],
]){
 test(name+' shares membership, host and listing policy without altering stored fields',()=>{
  const a={id:'a',[socket]:'socket-a',[bot]:false};
  const b={id:'b',[socket]:'socket-b',[bot]:false};
  const robot={id:'bot',[socket]:'fake',[bot]:true};
  const room={code:'ABC123',visibility:'public',roomName:'Open',members:[a,b,robot],[host]:'a',[started]:null};
  assert.equal(roomMember(room,'socket-a',fields),a);
  assert.throws(()=>roomMember(room,'fake',fields),/Not a room member/);
  assert.doesNotThrow(()=>assertRoomHost(room,a,fields));
  assert.throws(()=>assertRoomHost(room,b,fields),/Host only/);
  assert.deepEqual(publicLobbyRooms([room],4,fields),[{code:'ABC123',seats:3,name:'Open'}]);
  assert.deepEqual(publicLobbyRooms([room],3,fields),[]);
  assert.deepEqual(publicLobbyRooms([{...room,visibility:'private'},{...room,[started]:{}}],4,fields),[]);
  a[socket]=null;
  assert.equal(nextConnectedHost(room,fields),b);
  b[socket]=null;
  assert.equal(nextConnectedHost(room,fields),undefined);
  assert.deepEqual(publicLobbyRooms([room],4,fields),[]);
 });
}
