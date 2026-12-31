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
  expect(returnLabel("en",1)).toBe("Return 1 gem");
  expect(returnLabel("vi",3)).toBe("Trả 3 đá quý");
  expect(hiddenLabel("vi",2)).toContain("cấp 2");
  expect(detailLabel("en",3)).toBe("Tier 3 development");
 });
 it("translates actions without exposing legacy card or noble names",()=>{
  const names=["Mai","Mai Anh"];
  expect(eventLabel("vi","Mai Anh reserved a face-down tier 3 development and received gold",names)).toBe("Mai Anh đặt trước thẻ úp cấp 3 và nhận Vàng");
  expect(eventLabel("vi","Mai purchased Jewel Hall",names)).toBe("Mai mua thẻ");
  expect(eventLabel("vi","Mai attracted Lord Alden",names)).toBe("Mai đón quý tộc");
  const card={id:"qa",name:"Jewel Hall",tier:2 as const,bonus:"ruby" as const,points:2,cost:{diamond:1,ruby:0,sapphire:2,emerald:0,onyx:0}};
  expect(eventLabel("en","Mai purchased Jewel Hall",names,[card])).toBe("Mai purchased a card · Tier 2 · Ruby · 2 VP");
  expect(eventLabel("vi","Mai purchased Jewel Hall",names,[card])).toBe("Mai mua thẻ · Cấp 2 · Hồng ngọc · 2 VP");
  expect(eventLabel("en","Mai purchased Jewel Hall",names,[{...card,points:0}])).toBe("Mai purchased a card · Tier 2 · Ruby · 0 VP");
  expect(eventLabel("vi","Mai returned a token",names)).toBe("Mai trả một đá quý");
  expect(eventLabel("vi","Unknown event",names)).toBe("Unknown event");
  expect(eventLabel("en","Mai passed",names)).toBe("Mai passed");
 });
});
