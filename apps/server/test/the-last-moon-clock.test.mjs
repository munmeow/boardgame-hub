import {test} from "node:test";
import assert from "node:assert/strict";
import {createNightClock} from "../src/the-last-moon-clock.mjs";
test("configured four slots take sixty seconds",()=>{
 let t=0;const closed=[];
 const c=createNightClock({slots:4,now:()=>t,onSlot:i=>closed.push(i),onExpire:()=>assert.fail()});
 t=14999;c.tick();assert.deepEqual(closed,[]);
 t=15000;c.tick();assert.deepEqual(closed,[0]);
 t=59999;c.tick();assert.deepEqual(closed,[0,1,2]);
 t=60000;c.tick();assert.deepEqual(closed,[0,1,2,3]);assert.equal(c.snapshot().ended,true);
 c.tick();assert.equal(closed.length,4);
});
test("pause until all reconnect, preserving remaining time",()=>{
 let t=0;const closed=[];
 const c=createNightClock({slots:2,now:()=>t,onSlot:i=>closed.push(i),onExpire:()=>assert.fail()});
 t=5000;c.disconnect("a");t=6000;c.disconnect("b");t=20000;c.reconnect("a");
 assert.equal(c.snapshot().paused,true);assert.equal(c.snapshot().remainingMs,25000);
 t=30000;c.reconnect("b");t=39999;c.tick();assert.equal(closed.length,0);
 t=40000;c.tick();assert.deepEqual(closed,[0]);
 t=55000;c.tick();assert.deepEqual(closed,[0,1]);
});
test("expiry aborts exactly once",()=>{
 let t=0,expired=0;
 const c=createNightClock({slots:1,now:()=>t,onSlot:()=>assert.fail(),onExpire:()=>expired++});
 c.disconnect("a");t=120000;c.reconnect("a");c.tick();
 assert.equal(expired,1);assert.equal(c.snapshot().ended,true);
});
