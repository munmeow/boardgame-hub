import {createElement as h} from "react";
import {renderToStaticMarkup as render} from "react-dom/server";
import {describe,it,expect,vi} from "vitest";
import {canUseHostMatchAction,matchActionUnavailableReason} from "./matchActionPolicy";
import {matchCopy} from "./matchCopy";
import {RematchControl,ResultsActions} from "./MatchResults";
import {isDialogBackdrop} from "./useControlledDialog";
import {sharedRoomErrorText} from "../online/roomErrorText";
import {normalizeMatchPreferences} from "../experience/preferences";
import {createPageTitleController,shouldFlagTurn} from "../experience/pageTitle";
import {GuideTrigger,guideDialogId} from "./GuideTrigger";
import {createToolbarDock} from "./toolbarDock";
import {MatchInfo,MatchInfoContent,appendMatchEvent,recentMatchEvents,MATCH_EVENT_LIMIT} from "./MatchExperience";
import {splPublicPlayers} from "../games/salt-pepper-lime/splMatchInfo";
import {RoomNotice} from "./CommonDialogs";
const host={hostId:"a",selfId:"a",connected:true};
describe("shared match framework",()=>{
 it("moves the same toolbar to the fixed table and back, giving the table precedence",()=>{
  const node={parentNode:null as unknown,remove(){this.parentNode=null;}};
  const makeHost=()=>({appendChild(child:typeof node){child.parentNode=this;}});
  const hub=makeHost(),table=makeHost(),dock=createToolbarDock(node as unknown as HTMLElement);
  dock.hub(hub as unknown as HTMLDivElement);
  expect(node.parentNode).toBe(hub);
  dock.table(table as unknown as HTMLDivElement);
  expect(node.parentNode).toBe(table);
  dock.hub(null);
  expect(node.parentNode).toBe(table);
  dock.hub(hub as unknown as HTMLDivElement);
  expect(node.parentNode).toBe(table);
  dock.table(null);
  expect(node.parentNode).toBe(hub);
  dock.hub(null);
  expect(node.parentNode).toBeNull();
 });
 it("shares the public log limit and does not mutate or duplicate events",()=>{
  const events=Array.from({length:MATCH_EVENT_LIMIT},(_,id)=>({id,text:"Action "+id}));
  expect(appendMatchEvent(events,{id:0,text:"Duplicate"})).toBe(events);
  const next=appendMatchEvent(events,{id:51,text:"New"});
  expect(next).toHaveLength(MATCH_EVENT_LIMIT);
  expect(next[0].id).toBe(51);
  expect(events[0].id).toBe(0);
  expect(recentMatchEvents([...events,{id:99,text:"Older"}])).toHaveLength(MATCH_EVENT_LIMIT);
 });
 it("keeps one native dialog shell, deferring public information until it opens",()=>{
  const events=Array.from({length:52},(_,id)=>({id,text:"Action "+id}));
  const props={players:[{id:"p",name:"Player",stats:[{label:"Score",value:4}]}],events};
  const combined=render(h(MatchInfo,props));
  expect(combined).toContain("data-match-info-mode=\"combined\"");
  expect(combined).toContain("<dialog");
  expect(combined).not.toContain("bgh-player-inspection");
  expect(combined).not.toContain("Action log · 50");
  const activity=render(h(MatchInfo,{mode:"activity",events,language:"vi"}));
  expect(activity).toContain("data-match-info-mode=\"activity\"");
  expect(activity).toContain(matchCopy("vi").activityLog);
  expect(activity).not.toContain("<li>");
 });
 it("retains the live player inspection and bounded event list inside the open dialog",()=>{
  const events=Array.from({length:52},(_,id)=>({id,text:"Action "+id}));
  const selection={tab:"players" as const,selected:null,setTab:vi.fn(),setSelected:vi.fn()};
  const combined=render(h(MatchInfoContent,{...selection,props:{players:[{id:"p",name:"Player",stats:[{label:"Score",value:4}]}],events}}));
  expect(combined).toContain("Action log · 50");
  expect(combined).toContain("bgh-player-inspection");
  expect(combined).toContain("Score");
  const activity=render(h(MatchInfoContent,{...selection,props:{mode:"activity",events,language:"vi"}}));
  expect(activity).not.toContain("bgh-player-choices");
  expect(activity.match(/<li>/g)).toHaveLength(MATCH_EVENT_LIMIT);
 });
 it("projects SPL counts without including hidden card or claim properties",()=>{
  const player={id:"a",name:"Player A",handCount:6,capturedCount:3,trophies:1,hand:["secret"],claim:"secret"};
  const result=splPublicPlayers([player],"a");
  expect(result).toEqual([{id:"a",name:"Player A",active:true,stats:[{label:"Hand",value:6},{label:"Captured",value:3},{label:"Trophies",value:1}]}]);
  expect(JSON.stringify(result)).not.toContain("secret");
 });
 it("guards host controls independently of game rules",()=>{
  expect(canUseHostMatchAction(host)).toBe(true);
  for(const patch of [{connected:false},{busy:true},{paused:true},{blocked:true},{selfId:"guest"},{selfId:""}])
   expect(canUseHostMatchAction({...host,...patch})).toBe(false);
  expect(canUseHostMatchAction({connected:true})).toBe(false);
 });
 it("shows a translated waiting state instead of a guest rematch",()=>{
  const html=render(h(RematchControl,{state:{...host,selfId:"guest"},language:"vi",onRematch:vi.fn()}));
  expect(html).toContain(matchCopy("vi").waitHost);
  expect(html).not.toContain("<button");
 });
 it("keeps a disconnected host action disabled and board inspection available",()=>{
  expect(render(h(RematchControl,{state:{...host,connected:false},onRematch:vi.fn()}))).toContain("disabled");
  const html=render(h(ResultsActions,{className:"actions",replayDisabled:true,language:"vi",onViewBoard:vi.fn(),onPlayAgain:vi.fn()}));
  expect(html).toContain(matchCopy("vi").viewBoard);
  expect(html).toContain(matchCopy("vi").playAgain);
 });
 it("uses the same host guard and translated reason for every disabled replay state",()=>{
  const cases=[
   {state:{...host,connected:false},reason:"reconnectForRematch"},
   {state:{...host,selfId:""},reason:"rematchNoSeat"},
   {state:{...host,selfId:"guest"},reason:"waitHost"},
   {state:{...host,busy:true},reason:"rematchPending"},
   {state:{...host,paused:true},reason:"rematchPaused"},
   {state:{...host,blocked:true},reason:"rematchUnavailable"},
  ] as const;
  for(const {state,reason} of cases){
   expect(matchActionUnavailableReason(state)).toBe(reason);
   expect(canUseHostMatchAction(state)).toBe(false);
   const html=render(h(ResultsActions,{className:"actions",replayState:state,language:"vi",onViewBoard:vi.fn(),onPlayAgain:vi.fn()}));
   expect(html).toContain('<button type="button">'+matchCopy("vi").viewBoard+'</button>');
   expect(html).toContain('disabled="">'+matchCopy("vi").playAgain+'</button>');
   expect(html).toContain('role="status">'+matchCopy("vi")[reason]+'</p>');
  }
  expect(matchActionUnavailableReason(host)).toBeNull();
 });
 it("only treats coordinates outside the dialog itself as backdrop",()=>{
  const dialog={getBoundingClientRect:()=>({left:10,right:90,top:10,bottom:90})} as unknown as HTMLDialogElement;
  expect(isDialogBackdrop({currentTarget:dialog,target:dialog,clientX:5,clientY:50})).toBe(true);
  expect(isDialogBackdrop({currentTarget:dialog,target:dialog,clientX:50,clientY:50})).toBe(false);
  expect(isDialogBackdrop({currentTarget:dialog,target:{} as EventTarget,clientX:5,clientY:50})).toBe(false);
 });
 it("translates known room errors without modifying the wire code",()=>{
  expect(sharedRoomErrorText("Host only","vi")).toContain("chủ phòng");
  expect(sharedRoomErrorText("Host only","en")).toContain("host");
  expect(sharedRoomErrorText("unknown","en")).toBeUndefined();
  expect(sharedRoomErrorText("toString","vi")).toBeUndefined();
 });
 it("reuses compact and library rule entry points without a duplicate dialog ID",()=>{
  const original=guideDialogId("gemstone-how-to-play"),toolbar=guideDialogId(original,true);
  expect(original).toBe("gemstone-how-to-play");
  expect(render(h(GuideTrigger,{dialogId:toolbar,toolbar:true,onOpen:vi.fn()}))).toContain(">Rules</button>");
  expect(render(h(GuideTrigger,{dialogId:original,onOpen:vi.fn()}))).toContain(">How to play</button>");
  expect(toolbar).not.toBe(original);
 });
 it("reports a pending guide without referencing a dialog that has not mounted",()=>{
  const html=render(h(GuideTrigger,{toolbar:true,busy:true,onOpen:vi.fn()}));
  expect(html).toContain('aria-busy="true"');
  expect(html).toContain('aria-disabled="true"');
  expect(html).not.toContain('aria-controls=');
  expect(html).toContain('Loading…');
 });
 it("uses a single tab-title owner and clears only the departing turn notice",()=>{
  const write=vi.fn(),title=createPageTitleController(write),a=Symbol(),b=Symbol();
  title.setBase("Abyss Relay | Boardgame Hub");
  title.setAttention(a,"Your turn");
  expect(write).toHaveBeenLastCalledWith("● Your turn · Abyss Relay | Boardgame Hub");
  title.setAttention(b,"Your turn");
  title.setAttention(a,null);
  expect(write).toHaveBeenLastCalledWith("● Your turn · Abyss Relay | Boardgame Hub");
  title.setAttention(b,null);
  title.setBase("Boardgame Hub");
  expect(write).toHaveBeenLastCalledWith("Boardgame Hub");
 });
 it("flags only hidden online tabs with an eligible active turn and notifications enabled",()=>{
  const turn={online:true,eligible:true,turnKey:"turn-1",enabled:true,hidden:true};
  expect(shouldFlagTurn(turn)).toBe(true);
  for(const patch of [{online:false},{eligible:false},{turnKey:null},{enabled:false},{hidden:false}])
   expect(shouldFlagTurn({...turn,...patch})).toBe(false);
 });
 it("extends the existing notice with helpful shared errors without rewriting info notices",()=>{
  expect(render(h(RoomNotice,{language:"vi",children:"Old match"}))).toContain("Ván hoặc trạng thái đã thay đổi");
  expect(render(h(RoomNotice,{tone:"info",children:"Old match"}))).toContain("Old match");
  expect(render(h(RoomNotice,{children:"Game-specific error"}))).toContain("Game-specific error");
 });
 it("sanitizes volume, motion and invalid stored values",()=>{
  expect(normalizeMatchPreferences({sound:true,volume:200,motionSpeed:3,notifications:false})).toEqual({sound:true,volume:100,motionSpeed:1,notifications:false});
  expect(normalizeMatchPreferences({volume:-20}).volume).toBe(0);
  expect(normalizeMatchPreferences({volume:NaN}).volume).toBe(70);
  expect(normalizeMatchPreferences(null)).toEqual({sound:false,volume:70,motionSpeed:1,notifications:true});
 });
});
