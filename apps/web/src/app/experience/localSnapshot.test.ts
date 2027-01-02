import {describe,expect,it} from "vitest";
import {readLocalSnapshot,snapshotValue,writeLocalSnapshot} from "./localSnapshot";
import {setupGame as setupAbyss} from "@boardgame-hub/abyss-relay/engine/setup";
import {startTurn,swim} from "@boardgame-hub/abyss-relay/engine/turn";
import {setupGame as setupSPL,applyAction} from "@boardgame-hub/salt-pepper-lime";
import * as abyss from "../games/deep-sea-adventure/localSave";
import * as spl from "../games/salt-pepper-lime/localSave";
import {inspectLocalMatch,LOCAL_MATCH_KEY} from "../games/astral-dominion/localMatch";

const memory=()=>{
 const data=new Map<string,string>();
 return {getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);},removeItem:(k:string)=>{data.delete(k);}};
};
const fail=()=>{throw new Error("Storage blocked");};
describe("single Local snapshot I/O",()=>{
 it("distinguishes absent, unreadable, unavailable and restored without mutating on read",()=>{
  const store=memory(),decode=(raw:string)=>JSON.parse(raw) as {match:number}|null;
  expect(readLocalSnapshot("test",decode,store)).toEqual({status:"missing"});
  store.setItem("test","broken");
  expect(readLocalSnapshot("test",decode,store)).toEqual({status:"invalid"});
  expect(store.getItem("test")).toBe("broken");
  expect(readLocalSnapshot("test",decode,{getItem:fail})).toEqual({status:"unavailable"});
  expect(writeLocalSnapshot("test",{match:2},store)).toBe(true);
  expect(snapshotValue(readLocalSnapshot("test",decode,store))).toEqual({match:2});
  expect(writeLocalSnapshot("test",null,store)).toBe(true);
  expect(store.getItem("test")).toBeNull();
  expect(writeLocalSnapshot("test",{match:3},{setItem:fail,removeItem:fail})).toBe(false);
  expect(writeLocalSnapshot("test",null,{setItem:fail,removeItem:fail})).toBe(false);
 });
 it("does not clear rejected existing game records",()=>{
  const store=memory();
  for(const key of [abyss.LOCAL_SAVE_KEY,spl.STORAGE,LOCAL_MATCH_KEY])store.setItem(key,"broken");
  expect(abyss.inspectLocalSave(store).status).toBe("invalid");
  expect(spl.inspectLocalSave(store).status).toBe("invalid");
  expect(inspectLocalMatch(store).status).toBe("invalid");
  for(const key of [abyss.LOCAL_SAVE_KEY,spl.STORAGE,LOCAL_MATCH_KEY])expect(store.getItem(key)).toBe("broken");
 });
});
describe("Abyss Local recovery",()=>{
 it("preserves the committed dice result, board and bot setup under the existing key",()=>{
  const store=memory(),state=swim(startTurn(setupAbyss(["A","B"],()=>0.5)),{first:2,second:3,total:5});
  const save:abyss.LocalSave={state,botLevels:{"player-2":"hard"},previousTreasureCounts:{}};
  expect(abyss.writeLocalSave(save,store)).toBe(true);
  expect(JSON.parse(store.getItem(abyss.LOCAL_SAVE_KEY)!)).toEqual(save);
  expect(abyss.readLocalSave(store)).toEqual(save);
  expect(abyss.decodeLocalSave(JSON.stringify({state,botLevels:save.botLevels}))).toEqual(save);
  expect(abyss.writeLocalSave(null,store)).toBe(true);
  expect(abyss.readLocalSave(store)).toBeNull();
 });
 it("rejects missing divers, wrong seat, duplicate treasure and invalid dice",()=>{
  const state=swim(startTurn(setupAbyss(["A","B"],()=>0.5)),{first:2,second:3,total:5});
  const encode=(s:unknown)=>JSON.stringify({state:s,botLevels:{},previousTreasureCounts:{}});
  expect(abyss.decodeLocalSave(encode({...state,players:[{id:"A"},state.players[1]]}))).toBeNull();
  expect(abyss.decodeLocalSave(encode({...state,currentPlayerIndex:99}))).toBeNull();
  const duplicate=structuredClone(state);
  duplicate.players[0].cargo.push(duplicate.track[0].bundle!);
  expect(abyss.decodeLocalSave(encode(duplicate))).toBeNull();
  expect(abyss.decodeLocalSave(encode({...state,diceResult:{first:3,second:3,total:5}}))).toBeNull();
 });
});
describe("SPL Local recovery",()=>{
 const first=()=>setupSPL([{id:"p0",name:"A"},{id:"p1",name:"B"}],()=>0.5);
 it("retains both committed challenge and pre-reveal display state without replay",()=>{
  const game=first();
  const before=applyAction(game,"p0",{type:"PLAY",cardId:game.players[0].hand[0].id,claim:{number:1,flavor:"salt"}});
  const after=applyAction(before,"p1",{type:"CHALLENGE",aspect:"number"});
  const save:spl.Save={game:after,mode:"bots",beforeChallenge:before,botLevels:{p1:"normal"},stats:{}};
  const store=memory();
  expect(spl.persist(save,store)).toBe(true);
  expect(spl.restore(store)).toEqual(save);
  expect(spl.decodeLocalSave(JSON.stringify({...save,log:["old"]}))).toEqual(save);
  const acknowledged={...save,beforeChallenge:undefined,acknowledgedReveal:after.version};
  spl.persist(acknowledged,store);
  expect(spl.restore(store)?.acknowledgedReveal).toBe(after.version);
  expect(spl.restore(store)?.beforeChallenge).toBeUndefined();
  expect(spl.persist(null,store)).toBe(true);
  expect(spl.restore(store)).toBeNull();
 });
 it("rejects absent local seat, missing cards, duplicate cards and broken challenge window",()=>{
  const game=first(),encode=(s:unknown)=>JSON.stringify({game:s,mode:"bots"});
  expect(spl.decodeLocalSave(encode(game))?.game).toEqual(game);
  expect(spl.decodeLocalSave(encode({...game,players:game.players.map(p=>({...p,id:"other-"+p.id}))}))).toBeNull();
  expect(spl.decodeLocalSave(encode({...game,deck:game.deck.slice(1)}))).toBeNull();
  expect(spl.decodeLocalSave(encode({...game,deck:[...game.deck,game.players[0].hand[0]]}))).toBeNull();
  const before=applyAction(game,"p0",{type:"PLAY",cardId:game.players[0].hand[0].id,claim:{number:1,flavor:"salt"}});
  expect(spl.decodeLocalSave(encode({...before,window:{...before.window,index:99}}))).toBeNull();
 });
});
