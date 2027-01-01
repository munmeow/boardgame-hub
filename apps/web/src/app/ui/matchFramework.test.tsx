import {createElement as h} from "react";
import {renderToStaticMarkup as render} from "react-dom/server";
import {describe,it,expect,vi} from "vitest";
import {canUseHostMatchAction} from "./matchActionPolicy";
import {matchCopy} from "./matchCopy";
import {RematchControl,ResultsActions} from "./MatchResults";
import {isDialogBackdrop} from "./useControlledDialog";
import {sharedRoomErrorText} from "../online/roomErrorText";
import {normalizeMatchPreferences} from "../experience/preferences";
const host={hostId:"a",selfId:"a",connected:true};
describe("shared match framework",()=>{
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
 it("sanitizes volume, motion and invalid stored values",()=>{
  expect(normalizeMatchPreferences({sound:true,volume:200,motionSpeed:3,notifications:false})).toEqual({sound:true,volume:100,motionSpeed:1,notifications:false});
  expect(normalizeMatchPreferences({volume:-20}).volume).toBe(0);
  expect(normalizeMatchPreferences({volume:NaN}).volume).toBe(70);
  expect(normalizeMatchPreferences(null)).toEqual({sound:false,volume:70,motionSpeed:1,notifications:true});
 });
});
