import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LastMoonRooms} from '../src/the-last-moon-rooms.mjs';
import {engine,defaultOnlineDeck} from '../../../packages/the-last-moon/dist/index.js';
test('feature disabled by default configuration, only host can create labeled bots',()=>{
 const a=new LastMoonRooms({enableAdvancedBots:false});const x=a.create('Host','h');assert.throws(()=>a.addBot(x.r,x.m,'normal'));
 const b=new LastMoonRooms({enableAdvancedBots:true});const {r,m}=b.create('Host','h'),other=b.join(r,'Guest','g');
 assert.throws(()=>b.addBot(r,other,'normal'));b.addBot(r,m,'analyst');
 const v=b.view(r,other);assert.equal(v.members.filter(x=>x.bot).length,1);assert.equal(v.members.find(x=>x.bot).ready,true);
 assert.throws(()=>b.remove(r,other,r.members[2].id));b.remove(r,m,r.members[2].id);assert.equal(r.members.length,2);
});
test('one human plus three bots: full legal room, human controls readiness, chat private data stays private',()=>{
 let time=0;const store=new LastMoonRooms({now:()=>time,enableAdvancedBots:true});
 const {r,m}=store.create('Host','h');
 for(let i=0;i<3;i++)store.addBot(r,m,'normal');
 assert.equal(store.paused(r),false);
 store.configure(r,m,defaultOnlineDeck(4));store.ready(r,m,true);store.start(r,m);
 store.act(r,m,store.revisionFor(r,m),{type:'confirmRole'},r.match);
 time=360000;store.pump(r);assert.equal(r.game.phase,'discussion');
 store.chat(r,m,'Tôi là Dân làng.','msg1',r.match);
 assert.equal(r.liveDialogue.publicClaims.some(c=>c.speaker===m.id&&c.role==='villager'),true);
 for(let i=0;i<60;i++){time+=1100;store.pump(r)}
 assert.equal(r.game.phase,'discussion','bots cannot force human to finish discussion');
 assert.ok(r.chat.some(c=>c.bot));
 const v=store.view(r,m);
 assert.ok(v.chat.some(c=>c.bot));assert.ok(!Object.hasOwn(v,'liveDialogue'));assert.ok(!Object.hasOwn(v.game,'positions'));
 store.act(r,m,store.revisionFor(r,m),{type:'readyDiscussion'},r.match);
 for(let i=0;i<100&&r.game.phase==='discussion';i++){time+=1100;store.pump(r)}
 assert.equal(r.game.phase,'vote');
 // Human socket actions must not bypass the scheduler for expensive inference.
 let advancedVotes=0;
 const original=r.liveDialogue;
 r.liveDialogue={...original,vote(...args){advancedVotes++;return original.vote(...args)}};
 const target=r.members.find(x=>x.bot).id;
 const action={type:'vote',target};assert.ok(engine.isLegalAction(r.game,m.id,action));
 store.act(r,m,store.revisionFor(r,m),action,r.match);
 assert.equal(advancedVotes,0);
 for(let i=0;i<10&&r.game.phase!=='finished';i++){time+=250;const before=advancedVotes;store.sweep({onError:e=>{throw e}});assert.ok(advancedVotes-before<=1)}
 assert.equal(r.game.phase,'finished');
 store.rematch(r,m);assert.equal(r.liveDialogue,null);assert.equal(r.members.filter(x=>x.bot&&x.ready).length,3);
});
