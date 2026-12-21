import {test} from "node:test";
import assert from "node:assert/strict";
import {GAMES,getGame,resolveGameRoute,seededRandom,shuffle,BOT_LEVELS} from "../dist/index.js";
test("registry has unique IDs and routes, all available links resolve",()=>{
  assert.equal(new Set(GAMES.map(g=>g.id)).size,GAMES.length);
  const routes=GAMES.flatMap(g=>[g.localRoute,...(g.onlineRoute?[g.onlineRoute]:[]),...(g.legacyLocalRoutes??[])]);
  assert.equal(new Set(routes).size,routes.length);
  for(const g of GAMES){
    assert.equal(getGame(g.id),g);
    assert.equal(resolveGameRoute(g.localRoute)?.mode,"local");
    if(g.onlineRoute){
      assert.equal(resolveGameRoute(g.onlineRoute+"/ABC123")?.game.id,g.id);
      assert.equal(resolveGameRoute(g.onlineRoute)?.mode,"online");
    }
    assert.ok(g.maxPlayers>=g.minPlayers);
  }
});
test("Billionaire Classic is local only; it never claims a room route",()=>{
  assert.equal(resolveGameRoute("#/games/billionaire")?.game.id,"billionaire");
  assert.equal(resolveGameRoute("#/games/billionaire/online"),null);
});

test("legacy Rail link and room invite work; tools and invalid prefix do not match",()=>{assert.equal(resolveGameRoute("#/games/vietnam-rail")?.game.id,"rail-and-ticket");assert.equal(resolveGameRoute("#/rooms/ABC123")?.game.id,"abyss-relay");for(const r of ["#/","#/tools/spicy","#/games/card-playtest","#/rooms-invalid","#/games/mosaic/online-invalid"])assert.equal(resolveGameRoute(r),null)});
test("seeded RNG and shuffle are deterministic and do not mutate input",()=>{const a=[1,2,3,4,5,6,7];const b=shuffle(a,seededRandom(100));assert.deepEqual(b,shuffle(a,seededRandom(100)));assert.deepEqual([...b].sort(),a);assert.deepEqual(a,[1,2,3,4,5,6,7]);assert.deepEqual(BOT_LEVELS,["easy","normal","hard","expert"])});
