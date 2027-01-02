import {describe,expect,it,vi} from "vitest";
import {asHistoryObject,createMatchHistory,isFiniteNumber} from "./history";
import {playTone} from "./audio";
import {getMatchPreferences,setMatchPreferences} from "./preferences";
import {prefersReducedMotion,scheduleTimelineStep} from "./timeline";

type Stats={id:string;date:number;score:number};
const legacy="existing-history";
const scopedKey="bgh-match-history-v2:sample";
const history=createMatchHistory<Stats>("sample",legacy,value=>{
 const row=asHistoryObject(value);
 return row&&typeof row.id==="string"&&isFiniteNumber(row.date)&&isFiniteNumber(row.score)
   ?{id:row.id,date:row.date,score:row.score}:null;
});
function storage(){
 const data=new Map<string,string>();
 return {getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value)}};
}

describe("shared timeline",()=>{
 it("samples current reduced-motion preference without requiring a browser",()=>{
   const media=vi.fn(()=>({matches:true}));
   try {
     vi.stubGlobal("window",{matchMedia:media});
     expect(prefersReducedMotion()).toBe(true);
     expect(media).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)");
     vi.stubGlobal("window",{});
     expect(prefersReducedMotion()).toBe(false);
   } finally { vi.unstubAllGlobals(); }
 });
 it("retains the supplied timing and invokes a frame at most once",()=>{
   const advance=vi.fn();const release=vi.fn();let queued=()=>{};
   scheduleTimelineStep(2400,advance,(cb,ms)=>{expect(ms).toBe(2400);queued=cb;return release});
   expect(advance).not.toHaveBeenCalled();
   queued();queued();expect(advance).toHaveBeenCalledTimes(1);
 });
 it("ignores an already queued frame after skip, route change or reconnect cleanup",()=>{
   const advance=vi.fn();const release=vi.fn();let queued=()=>{};
   const cancel=scheduleTimelineStep(80,advance,cb=>{queued=cb;return release});
   cancel();queued();expect(release).toHaveBeenCalledOnce();expect(advance).not.toHaveBeenCalled();
 });
});

describe("versioned match history",()=>{
 it("merges old tabs, ignores a repeated completion and keeps legacy data unchanged",()=>{
   const store=storage();
   const old={id:"old",date:50,score:20,internalRoomToken:"do not migrate"};
   store.setItem(legacy,JSON.stringify([old,{broken:true}]));
   expect(history.read(store)).toEqual([{id:"old",date:50,score:20}]);
   expect(store.getItem(scopedKey)).toBeNull();
   history.record({id:"new",date:60,score:30},store);
   history.record({id:"new",date:70,score:99},store);
   expect(store.getItem(legacy)).toBe(JSON.stringify([old,{broken:true}]));
   expect(store.getItem(scopedKey)).not.toContain("internalRoomToken");
   const other={id:"another-tab",date:80,score:42};
   store.setItem(legacy,JSON.stringify([other,old]));
   expect(history.read(store).map(row=>[row.id,row.score])).toEqual([["another-tab",42],["new",30],["old",20]]);
 });
 it("bounds result count and avoids overwriting future envelopes",()=>{
   const store=storage();
   store.setItem(legacy,JSON.stringify(Array.from({length:120},(_,date)=>({id:String(date),date,score:1}))));
   history.record({id:"winner",date:121,score:99},store);
   expect(history.read(store)).toHaveLength(100);
   expect(history.read(store)[0].id).toBe("winner");
   expect(JSON.parse(store.getItem(scopedKey)??"{}").rows).toHaveLength(100);
   const envelope=JSON.stringify({version:99,rows:[{future:true}]});store.setItem(scopedKey,envelope);
   history.record({id:"future",date:122,score:4},store);
   expect(store.getItem(scopedKey)).toBe(envelope);
 });
 it("remains usable if storage cannot be read or written",()=>{
   const fail={getItem(){throw new Error("blocked")},setItem(){throw new Error("disabled")}};
   expect(history.read(fail)).toEqual([]);
   expect(()=>history.record({id:"safe",date:10,score:0},fail)).not.toThrow();
 });
});

it("schedules the same audio offsets and disconnects after playback",()=>{
 const oscillator={
   type:"triangle",frequency:{setValueAtTime:vi.fn(),exponentialRampToValueAtTime:vi.fn()},
   start:vi.fn(),stop:vi.fn(),connect:vi.fn(),disconnect:vi.fn(),onended:()=>{},
 };
 const gain={gain:{setValueAtTime:vi.fn(),exponentialRampToValueAtTime:vi.fn()},connect:vi.fn(),disconnect:vi.fn()};
 const context={createOscillator:()=>oscillator,createGain:()=>gain,destination:{}};
 const original=getMatchPreferences();
 try {
   setMatchPreferences({volume:70});
   playTone(context as unknown as AudioContext,2,{wave:"sine",frequency:660,sweep:{offset:.11,frequency:990},
     points:[[0,.035],[.14,.001]],duration:.15});
 } finally {setMatchPreferences(original);}
 expect(oscillator.type).toBe("sine");
 expect(oscillator.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(990,2.11);
 expect(gain.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(.001*.7,2.14);
 expect(oscillator.stop).toHaveBeenCalledWith(2.15);
 oscillator.onended();
 expect(oscillator.disconnect).toHaveBeenCalledOnce();expect(gain.disconnect).toHaveBeenCalledOnce();
});


describe("match preference snapshots",()=>{
 it("retains snapshot identity for no-op normalized writes and changes only when a value changes",()=>{
  const original=getMatchPreferences();
  try{
   setMatchPreferences({volume:100});
   const snapshot=getMatchPreferences();
   setMatchPreferences({volume:900});
   expect(getMatchPreferences()).toBe(snapshot);
   setMatchPreferences({volume:35});
   expect(getMatchPreferences()).not.toBe(snapshot);
   expect(getMatchPreferences().volume).toBe(35);
   expect(getMatchPreferences().sound).toBe(snapshot.sound);
   expect(getMatchPreferences().motionSpeed).toBe(snapshot.motionSpeed);
   expect(getMatchPreferences().notifications).toBe(snapshot.notifications);
  }finally{setMatchPreferences(original);}
 });
});
