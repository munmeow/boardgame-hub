import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {astralEngine} from "./engine";
import {gemstonePublicPlayers} from "./gemstoneMatchInfo";

describe("Gemstone public match information",()=>{
 it("uses the public reservation count in online views and hides card faces in both modes",()=>{
  const state=astralEngine.setup([{id:"a",name:"A"},{id:"b",name:"B"}],()=>0.5);
  // The identity is deliberately private and must not enter a public summary.
  state.players[1].sealed=[{...state.decks[0][0],id:"private-reservation-id",name:"private-reservation-name"}];
  state.players[1].tokens.ruby=2;
  const local=gemstonePublicPlayers(state,"en");
  const view=astralEngine.viewFor(state,"a");
  const online=gemstonePublicPlayers(view,"en");
  expect(view.players[1].sealed).toHaveLength(0);
  expect(view.players[1].sealedCount).toBe(1);
  expect(local[1].stats).toEqual(online[1].stats);
  expect(online[1].stats.find(x=>x.label==="Reserved")?.value).toBe(1);
  expect(online[1].stats.find(x=>x.label==="Gems")?.value).toBe("2/10");
  for(const item of [local[1],online[1]]){
   expect(JSON.stringify(item.stats)).not.toContain("private-reservation");
   const html=renderToStaticMarkup(<>{item.details}</>);
   expect(html).not.toContain("private-reservation");
   expect(html).toContain("Ruby");
  }
  expect(gemstonePublicPlayers(view,"vi")[1].stats.find(x=>x.label==="Điểm chiến thắng")?.value).toBe("0 VP");
  state.phase="finished";
  expect(gemstonePublicPlayers(state,"en").every(p=>!p.active)).toBe(true);
 });
});
