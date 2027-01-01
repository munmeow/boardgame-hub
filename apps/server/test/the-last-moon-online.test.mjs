import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LastMoonRooms} from '../src/the-last-moon-rooms.mjs';
import {engine,defaultOnlineDeck,validateOnlineDeck} from '../../../packages/the-last-moon/dist/index.js';
function fixture(){
 let time=0;const store=new LastMoonRooms({now:()=>time});
 const {r,m}=store.create('A','a');
 const b=store.join(r,'B','b'),c=store.join(r,'C','c');
 return {store,r,m,b,c,setTime:t=>{time=t;}};
}
test('private room, host configuration, readiness and projection',()=>{
 const {store,r,m,b,c}=fixture();
 assert.match(r.code,/^[A-F0-9]{6}$/);
 assert.throws(()=>store.start(r,m));
 assert.throws(()=>store.configure(r,b,['werewolf','seer','robber','villager','villager','villager']));
 assert.throws(()=>store.configure(r,m,['werewolf','seer','robber','villager','villager','villager']));
 store.configure(r,m,defaultOnlineDeck(3));
 for(const x of [m,b,c])store.ready(r,x,true);
 store.start(r,m);
 const view=store.view(r,b);
 assert.equal(view.game.viewer,b.id);
 assert.equal('positions' in view.game,false);
 assert.equal('token' in view.members[0],false);
 assert.throws(()=>store.act(r,b,r.revision-1,{type:'confirmRole'},r.match));
});
test('disconnected seat pauses then bot confirms role after grace',()=>{
 const {store,r,m,b,c,setTime}=fixture();
 for(const x of [m,b,c])store.ready(r,x,true);
 store.start(r,m);
 store.act(r,m,store.revisionFor(r,m),{type:'confirmRole'},r.match);
 store.act(r,c,store.revisionFor(r,c),{type:'confirmRole'},r.match);
 store.disconnect(r,b);
 assert.equal(store.paused(r),true);
 setTime(119999);store.pump(r);assert.equal(r.game.phase,'reveal');
 setTime(120000);store.pump(r);assert.equal(r.game.phase,'night');
 assert.equal(store.paused(r),false);
 store.resume(r,b.token,'b-new');
 assert.equal(b.socket,'b-new');assert.equal(store.takeover(b),false);
});
test('night deadline cannot be shortened by completed actions',()=>{
 const {store,r,m,b,c,setTime}=fixture();
 for(const x of [m,b,c])store.ready(r,x,true);
 store.start(r,m);
 for(const x of [m,b,c])store.act(r,x,store.revisionFor(r,x),{type:'confirmRole'},r.match);
 assert.equal(r.game.step,0);
 assert.equal(r.narration.stage,'intro');
 assert.equal(store.view(r,b).game.canAct,false);
 setTime(r.deadline);store.pump(r);assert.equal(r.narration.stage,'wake');
 setTime(r.deadline);store.pump(r);assert.equal(r.narration.stage,'action');
 setTime(r.deadline-1);store.pump(r);assert.equal(r.game.step,0);
 setTime(r.deadline);store.pump(r);assert.equal(r.narration.stage,'sleep');assert.equal(r.game.step,0);
 setTime(r.deadline);store.pump(r);assert.equal(r.game.step,1);
});

test('discussion chat is bounded and phase restricted',()=>{
 const {store,r,m,b,c,setTime}=fixture();
 for(const x of [m,b,c])store.ready(r,x,true);
 store.start(r,m);
 assert.throws(()=>store.chat(r,m,'hello'));
 for(const x of [m,b,c])store.act(r,x,store.revisionFor(r,x),{type:'confirmRole'},r.match);
 setTime(360000);store.pump(r);
 assert.equal(r.game.phase,'discussion');
 store.chat(r,m,' hello ');
 assert.equal(store.view(r,b).chat[0].text,'hello');
 assert.throws(()=>store.chat(r,m,'again'));
 assert.throws(()=>store.chat(r,b,'x'.repeat(501)));
 for(const x of [m,b,c])store.act(r,x,store.revisionFor(r,x),{type:'readyDiscussion'},r.match);
 assert.equal(store.view(r,b).chat.length,0);
 assert.throws(()=>store.chat(r,b,'late'));
});

test('sealed vote changes only the acting seat revision until resolution',()=>{const {store,r,m,b,c,setTime}=fixture();for(const x of [m,b,c])store.ready(r,x,true);store.start(r,m);for(const x of [m,b,c])store.act(r,x,store.revisionFor(r,x),{type:'confirmRole'},r.match);setTime(360000);store.pump(r);for(const x of [m,b,c])store.act(r,x,store.revisionFor(r,x),{type:'readyDiscussion'},r.match);const before=store.view(r,b);store.act(r,m,store.revisionFor(r,m),{type:'vote',target:b.id},r.match);assert.deepEqual(store.view(r,b),before);assert.equal(store.view(r,m).game.ownVote,1);});

test('independent reveal and discussion confirmations accept concurrent same-phase snapshots only',()=>{
 const {store,r,m,b,c,setTime}=fixture();
 const seats=[m,b,c];
 for(const x of seats)store.ready(r,x,true);
 store.start(r,m);
 const match=r.match,initial=seats.map(x=>store.revisionFor(r,x));
 assert.throws(()=>store.act(r,m,initial[0]-1000,{type:'confirmRole'},match));
 store.act(r,m,initial[0],{type:'confirmRole'},match);
 assert.throws(()=>store.act(r,m,initial[0],{type:'confirmRole'},match));
 assert.throws(()=>store.act(r,b,initial[1]+1000000,{type:'confirmRole'},match));
 assert.throws(()=>store.act(r,b,initial[1]+1,{type:'confirmRole'},match));
 store.act(r,b,initial[1],{type:'confirmRole'},match);
 store.act(r,c,initial[2],{type:'confirmRole'},match);
 assert.equal(r.game.phase,'night');
 setTime(360000);store.pump(r);
 assert.equal(r.game.phase,'discussion');
 const ready=seats.map(x=>store.revisionFor(r,x));
 assert.throws(()=>store.act(r,m,initial[0],{type:'readyDiscussion'},match));
 store.chat(r,b,'chat updates public revision');
 store.act(r,m,ready[0],{type:'readyDiscussion'},match);
 assert.throws(()=>store.act(r,m,ready[0],{type:'readyDiscussion'},match));
 store.act(r,b,ready[1],{type:'readyDiscussion'},match);
 store.act(r,c,ready[2],{type:'readyDiscussion'},match);
 assert.equal(r.game.phase,'vote');
 assert.throws(()=>store.act(r,m,ready[0],{type:'vote',target:b.id},match));
 assert.throws(()=>store.act(r,m,store.revisionFor(r,m),{type:'vote',target:b.id},match-1));
 store.act(r,m,store.revisionFor(r,m),{type:'vote',target:b.id},match);
 store.act(r,b,store.revisionFor(r,b),{type:'vote',target:m.id},match);
 store.act(r,c,store.revisionFor(r,c),{type:'vote',target:m.id},match);
 assert.equal(r.game.phase,'finished');
});

test('takeover bot private ballot does not advance other seats revision',()=>{
 const {store,r,m,b,c,setTime}=fixture();
 for(const x of [m,b,c])store.ready(r,x,true);
 store.start(r,m);
 for(const x of [m,b,c])store.act(r,x,store.revisionFor(r,x),{type:'confirmRole'},r.match);
 setTime(360000);store.pump(r);
 for(const x of [m,b,c])store.act(r,x,store.revisionFor(r,x),{type:'readyDiscussion'},r.match);
 store.disconnect(r,b);
 setTime(480000);store.expire(r);
 const before=store.view(r,m);
 store.pump(r);
 assert.equal(r.game.phase,'vote');assert.notEqual(r.game.votes[1],null);
 assert.deepEqual(store.view(r,m),before);
});

test('online room enforces the fixed three-seat deck and three four-seat pools',()=>{
 const {store,r,m}=fixture();
 const classic=['werewolf','werewolf','seer','robber','troublemaker','villager','villager'];
 const bluff=['werewolf','werewolf','seer','robber','troublemaker','tanner','drunk'];
 const solo=['werewolf','minion','seer','robber','troublemaker','insomniac','tanner'];
 const invalid=['werewolf','werewolf','seer','robber','troublemaker','villager','minion'];
 assert.throws(()=>store.configure(r,m,['werewolf','werewolf','seer','robber','villager','villager']));
 store.configure(r,m,defaultOnlineDeck(3));
 store.join(r,'D','d');
 assert.equal(r.deck,null);
 assert.deepEqual(defaultOnlineDeck(4),classic);
 for(const deck of [classic,bluff,solo]){store.configure(r,m,deck);assert.deepEqual(r.deck,deck);}
 assert.throws(()=>store.configure(r,m,invalid));
 assert.deepEqual(r.deck,solo);
 store.join(r,'E','e');
 assert.equal(r.deck,null);
 assert.ok(validateOnlineDeck(5,[...invalid,'villager']));
 store.configure(r,m,[...invalid,'villager']);
 store.close();
});

test('public discovery exposes only joinable waiting rooms and seat counts',()=>{
 const store=new LastMoonRooms({now:()=>0});
 try{
  const privateRoom=store.create('Private','private');
  assert.equal(privateRoom.r.visibility,'private');
  assert.throws(()=>store.create('Invalid','invalid','unlisted'),/Invalid visibility/);
  const {r,m}=store.create('Public','public','public');
  assert.equal(store.view(r,m).visibility,'public');
  assert.match(r.code,/^[A-F0-9]{6}$/);
  assert.deepEqual(store.listPublic(),[{code:r.code,seats:1}]);
  const guest=store.join(r,'Guest','guest');
  assert.deepEqual(store.listPublic(),[{code:r.code,seats:2}]);
  // A full waiting room disappears from the list; opening a seat restores it.
  for(let i=2;i<10;i++)store.join(r,'Guest '+i,'guest'+i);
  assert.deepEqual(store.listPublic(),[]);
  assert.throws(()=>store.join(r,'Overflow','overflow'),/Room full or started/);
  store.disconnect(r,r.members.at(-1),true);
  assert.deepEqual(store.listPublic(),[{code:r.code,seats:9}]);
  // A waiting room with no connected human is also hidden.
  for(const member of [...r.members])store.disconnect(r,member);
  assert.deepEqual(store.listPublic(),[]);
  assert.equal(store.view(privateRoom.r,privateRoom.m).visibility,'private');
 }finally{store.close();}
});
