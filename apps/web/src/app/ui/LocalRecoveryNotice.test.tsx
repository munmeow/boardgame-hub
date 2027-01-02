import {describe,expect,it} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {LocalRecoveryNotice} from "./LocalRecoveryNotice";
import {recoveryReadIssue,recoveryWriteIssue,type LocalRecoveryIssue} from "../experience/useLocalRecovery";
import {LOCAL_MATCH_KEY,inspectLocalMatch,writeLocalMatch} from "../games/astral-dominion/localMatch";

describe("Local recovery feedback",()=>{
 it("keeps missing and restored silent and classifies read failures",()=>{
  expect(recoveryReadIssue("missing")).toBeNull();
  expect(recoveryReadIssue("restored")).toBeNull();
  expect(recoveryReadIssue("invalid")).toBe("invalid");
  expect(recoveryReadIssue("unavailable")).toBe("unavailable");
  expect(renderToStaticMarkup(createElement(LocalRecoveryNotice,{issue:null}))).toBe("");
 });
 it("announces only safe localized copy for each failure",()=>{
  for(const issue of ["invalid","unavailable","write-failed","clear-failed"] as LocalRecoveryIssue[]){
   const en=renderToStaticMarkup(createElement(LocalRecoveryNotice,{issue,language:"en"}));
   const vi=renderToStaticMarkup(createElement(LocalRecoveryNotice,{issue,language:"vi"}));
   expect(en).toContain('role="alert"');expect(vi).toContain('role="alert"');
   expect(en).not.toContain(LOCAL_MATCH_KEY);expect(vi).not.toContain(LOCAL_MATCH_KEY);
   expect(en).not.toEqual(vi);
  }
 });
 it("distinguishes a failed discard from a failed save; success clears feedback",()=>{
  expect(recoveryWriteIssue(false,false)).toBe("write-failed");
  expect(recoveryWriteIssue(false,true)).toBe("clear-failed");
  expect(recoveryWriteIssue(true,false)).toBeNull();
  expect(recoveryWriteIssue(true,true)).toBeNull();
 });
 it("Gemstone reports clear failure and only removes an invalid snapshot on explicit discard",()=>{
  const data=new Map([[LOCAL_MATCH_KEY,"invalid-json"]]);
  const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);},removeItem:(k:string)=>{data.delete(k);}};
  expect(inspectLocalMatch(store).status).toBe("invalid");
  expect(data.has(LOCAL_MATCH_KEY)).toBe(true);
  expect(writeLocalMatch(null,{...store,removeItem(){throw Error("blocked");}})).toBe(false);
  expect(data.has(LOCAL_MATCH_KEY)).toBe(true);
  expect(writeLocalMatch(null,store)).toBe(true);
  expect(inspectLocalMatch(store).status).toBe("missing");
 });
});
