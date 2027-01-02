import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRoomTimers} from '../src/room-timers.mjs';
import {createRoomBotJobs} from '../src/bots/room-bot-jobs.mjs';

function fixture(){
 let serial=0;
 const callbacks=new Map(),cancelled=[];
 const timers=createRoomTimers({setTimer:(callback,delay)=>{const id=++serial;callbacks.set(id,{callback,delay});return id;},clearTimer:id=>cancelled.push(id)});
 return {timers,callbacks,cancelled,fire:id=>callbacks.get(id).callback()};
}
test('replacement cannot invoke a superseded queued timer; the active callback may reschedule',()=>{
 const {timers,callbacks,cancelled,fire}=fixture(),calls=[];
 timers.schedule('A',40,()=>calls.push('old'),'old-tag');
 timers.schedule('A',80,()=>{calls.push('new');assert.equal(timers.has('A'),false);timers.schedule('A',10,()=>calls.push('next'));},'new-tag');
 assert.equal(callbacks.get(2).delay,80);assert.equal(timers.tag('A'),'new-tag');assert.deepEqual(cancelled,[1]);
 fire(1);assert.deepEqual(calls,[]);assert.equal(timers.has('A'),true);
 fire(2);fire(3);assert.deepEqual(calls,['new','next']);assert.equal(timers.has('A'),false);
});
test('prune and close cancel only their owned timer entries, and cannot revive stale callbacks',()=>{
 const {timers,fire,cancelled}=fixture(),calls=[];
 timers.schedule('A',50,()=>calls.push('A'));
 timers.schedule('B',70,()=>calls.push('B'));
 timers.prune(key=>key==='B');
 assert.equal(timers.has('B'),true);
 fire(1);timers.close();fire(2);
 assert.deepEqual(cancelled,[1,2]);assert.deepEqual(calls,[]);
 assert.equal(timers.schedule('C',1,()=>calls.push('C')),false);
});
test('room deletion and closing cancel both decision tickets and timed work',async()=>{
 const cancelled=[],finished=[];
 const pool={submit:(_game,payload)=>({cancel:()=>cancelled.push(payload),promise:new Promise(()=>{})})};
 const jobs=createRoomBotJobs(pool);
 jobs.start('A','test','a',()=>true,()=>finished.push('a'));
 jobs.start('B','test','b',()=>true,()=>finished.push('b'));
 jobs.timers.schedule('A',100000,()=>finished.push('timer-a'));
 jobs.timers.schedule('B',100000,()=>finished.push('timer-b'));
 jobs.prune(key=>key==='B');
 assert.deepEqual(cancelled,['a']);assert.equal(jobs.timers.has('A'),false);assert.equal(jobs.hasCurrent('A'),false);
 assert.equal(jobs.timers.has('B'),true);assert.equal(jobs.hasCurrent('B'),true);
 jobs.cancelRoom('B');assert.deepEqual(cancelled,['a','b']);
 jobs.close();assert.equal(jobs.timers.has('B'),false);assert.deepEqual(finished,[]);
 assert.equal(jobs.start('C','test','c',()=>true,()=>{}),false);
});
