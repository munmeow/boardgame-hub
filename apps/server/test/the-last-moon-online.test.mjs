import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LastMoonRooms} from '../src/the-last-moon-rooms.mjs';
import {engine} from '../../../packages/the-last-moon/dist/index.js';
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
 store.configure(r,m,['werewolf','seer','robber','villager','villager','villager']);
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
