import {describe,it,expect} from "vitest";
import {setup,apply} from "./engine";
import {LOCAL_MATCH_KEY,readLocalMatch,writeLocalMatch,decodeLocalMatch} from "./localMatch";
const fresh=()=>setup([{id:"0",name:"A"},{id:"1",name:"B"}],()=>0.5);
describe("local match save",()=>{
 it("restores market, hidden decks, reserved cards and current turn after reload",()=>{
  let s=fresh();s=apply(s,"0",{kind:"sealDeck",tier:2});
  const data=new Map<string,string>();
  const storage={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);},removeItem:(k:string)=>{data.delete(k);}};
  writeLocalMatch(s,storage);expect(readLocalMatch(storage)).toEqual(s);
  writeLocalMatch(null,storage);expect(data.has(LOCAL_MATCH_KEY)).toBe(false);expect(readLocalMatch(storage)).toBeNull();
 });
 it("restores an unfinished token return phase",()=>{
  let s=fresh();for(const c of ["diamond","ruby","sapphire","emerald","onyx"] as const){s.players[0].tokens[c]=2;s.bank[c]-=2;}
  s=apply(s,"0",{kind:"sealDeck",tier:1});
  expect(s.phase).toBe("return");expect(decodeLocalMatch(JSON.stringify({version:1,state:s}))).toEqual(s);
 });
 it("ignores malformed, outdated, duplicated-card or unbalanced saves",()=>{
  expect(decodeLocalMatch("broken")).toBeNull();expect(decodeLocalMatch(JSON.stringify({version:0,state:fresh()}))).toBeNull();
  const s=fresh();s.bank.gold++;expect(decodeLocalMatch(JSON.stringify({version:1,state:s}))).toBeNull();
  const d=fresh();d.decks[0].push(d.market[0][0]);expect(decodeLocalMatch(JSON.stringify({version:1,state:d}))).toBeNull();
 });
});
