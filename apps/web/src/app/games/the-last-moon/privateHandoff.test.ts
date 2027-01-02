import {describe,expect,it} from "vitest";
import {createEngine,defaultDeck,engine,type State} from "@boardgame-hub/the-last-moon";
import {acknowledgedPrivateView,createPrivateHandoff} from "./privateHandoff";

const rng=()=>0.5;
const setup=()=>createEngine(defaultDeck(3)).setup([{id:"a",name:"A"},{id:"b",name:"B"},{id:"c",name:"C"}],rng);

describe("Local private handoff gate",()=>{
 it("requires an explicit unique opening and rejects a stale ticket even on the same seat",()=>{
  const gate=createPrivateHandoff();
  const first=gate.open("round:1:night:2:a")!;
  expect(gate.allows(first,first.scope)).toBe(true);
  expect(gate.open(first.scope)).toBeNull();
  expect(gate.close()).toBe(true);
  expect(gate.canSubmit(first,first.scope)).toBe(false);
  const reopened=gate.open(first.scope)!;
  expect(reopened).not.toBe(first);
  expect(gate.canSubmit(reopened,reopened.scope)).toBe(true);
  expect(gate.canSubmit(first,first.scope)).toBe(false);
  expect(gate.canSubmit(reopened,"round:1:night:2:b")).toBe(false);
 });
 it("commits once but allows the same seat to read its acknowledgement until hidden",()=>{
  const gate=createPrivateHandoff(),ticket=gate.open("reveal:a")!;
  expect(gate.commit(ticket,ticket.scope)).toBe(true);
  expect(gate.canSubmit(ticket,ticket.scope)).toBe(false);
  expect(gate.commit(ticket,ticket.scope)).toBe(false);
  expect(gate.allows(ticket,ticket.scope)).toBe(true);
  gate.close();
  const next=gate.open("reveal:b")!;
  expect(gate.allows(ticket,ticket.scope)).toBe(false);
  expect(gate.canSubmit(next,next.scope)).toBe(true);
 });
});
describe("Local acknowledgement projection",()=>{
 it("never displays the next phase after last reveal",()=>{
  let state=setup();
  state=engine.applyAction(state,"a",{type:"confirmRole"},rng);
  state=engine.applyAction(state,"b",{type:"confirmRole"},rng);
  const prior=engine.viewFor(state,"c");
  const next=engine.applyAction(state,"c",{type:"confirmRole"},rng);
  expect(next.phase).toBe("night");
  const view=acknowledgedPrivateView(next,prior,state.phase,state.step);
  expect(view).toEqual({...prior,canAct:false});
 });
 it("shows only the final voter's sealed ballot without exposing the resolution",()=>{
  const state:State={...setup(),phase:"vote",done:[0,1],votes:[1,0,null]};
  const prior=engine.viewFor(state,"c");
  const next=engine.applyAction(state,"c",{type:"vote",target:"a"},rng);
  expect(next.phase).toBe("resolve");
  const view=acknowledgedPrivateView(next,prior,state.phase,state.step);
  expect(view.phase).toBe("vote");
  expect(view.canAct).toBe(false);
  expect(view.ownVote).toBe(0);
  expect(view).toEqual({...prior,ownVote:0,canAct:false});
 });
});
