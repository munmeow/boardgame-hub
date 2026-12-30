import {describe,it,expect} from "vitest";
import {labels,GEM_LABELS,turnLabel,handLabel,returnLabel,hiddenLabel,detailLabel,eventLabel} from "./i18n";
import {guides} from "../../libraryGuideContent";
describe("Gemstone bilingual UI",()=>{
 it("has matching UI keys and gemstone identifiers",()=>{
  expect(Object.keys(labels.vi).sort()).toEqual(Object.keys(labels.en).sort());
  expect(Object.keys(GEM_LABELS.vi).sort()).toEqual(Object.keys(GEM_LABELS.en).sort());
  for(const guide of Object.values(guides)){
   expect(guide.en).toHaveLength(6);
   expect(guide.vi).toHaveLength(guide.en.length);
  }
 });
 it("formats gameplay state without changing numerical values",()=>{
  expect(turnLabel("vi","Mai")).toBe("Lượt: Mai");
  expect(handLabel("vi",13,10)).toContain("13 / 10");
  expect(returnLabel("en",1)).toBe("Return 1 token");
  expect(returnLabel("vi",3)).toBe("Trả 3 token");
  expect(hiddenLabel("vi",2)).toContain("cấp 2");
  expect(detailLabel("en",3)).toBe("Tier 3 development");
 });
 it("translates known actions and keeps names and unknown logs intact",()=>{
  const names=["Mai","Mai Anh"];
  expect(eventLabel("vi","Mai Anh reserved a face-down tier 3 development and received gold",names)).toBe("Mai Anh đặt trước thẻ úp cấp 3 và nhận Vàng");
  expect(eventLabel("vi","Mai purchased Jewel Hall",names)).toBe("Mai mua Jewel Hall");
  expect(eventLabel("vi","Mai attracted Lord Alden",names)).toBe("Mai đón Lord Alden");
  expect(eventLabel("vi","Mai returned a token",names)).toBe("Mai trả một token");
  expect(eventLabel("vi","Unknown event",names)).toBe("Unknown event");
  expect(eventLabel("en","Mai passed",names)).toBe("Mai passed");
 });
});
