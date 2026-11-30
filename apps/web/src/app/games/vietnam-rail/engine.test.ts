import { describe, expect, it } from "vitest";
import { setup, draw, claim, claimOptions, canDraw, type Game } from "./engine";
import { routes } from "./map";
const count=(g:Game)=>g.deck.length+g.discard.length+g.market.length+g.players.reduce((s,p)=>s+p.hand.length,0);
describe("Vietnam Rail train engine",()=>{
 it("deals four cards and conserves all 110 cards",()=>{for(const n of [2,3,4,5]){const g=setup(n);expect(g.players.every(p=>p.hand.length===4&&p.trains===45)).toBe(true);expect(g.market.length).toBe(5);expect(count(g)).toBe(110)}});
 it("blind draws count as one even when wild",()=>{let g=setup(2);g.deck[g.deck.length-1]="wild";g=draw(g,null);expect(g.active).toBe(0);expect(g.draws).toBe(1);g=draw(g,null);expect(g.active).toBe(1);expect(g.draws).toBe(0)});
 it("face-up wild consumes entire turn, cannot be second draw",()=>{let g=setup(2);g.market=["wild","red","blue","green","white"];expect(draw(g,0).active).toBe(1);g=draw(g,1);expect(canDraw(g,0)).toBe(false)});
 it("claims a route with matching cards and wilds, awards score",()=>{let g=setup(4);g.players[0].hand=["red","red","wild"];const next=claim(g,0,"red");expect(next.owners[0]).toBe(0);expect(next.players[0].trains).toBe(42);expect(next.players[0].score).toBe(4);expect(next.players[0].hand).toEqual([]);expect(next.discard).toEqual(["red","red","wild"]);expect(g.players[0].hand.length).toBe(3)});
 it("blocks second parallel track with two or three players",()=>{for(const n of [2,3]){let g=setup(n);g.players[0].hand=["wild"];g=claim(g,1,"red");g.players[1].hand=["wild"];expect(claimOptions(g,2)).toEqual([])}});
 it("allows different owners on parallel tracks with four players",()=>{let g=setup(4);g.players[0].hand=["wild"];g=claim(g,1,"red");g.players[1].hand=["wild"];expect(claimOptions(g,2)).toContain("red");g.active=0;g.players[0].hand=["wild"];expect(claimOptions(g,2)).toEqual([])});
 it("forbids claiming after first draw",()=>{let g=setup(2);g.players[0].hand=Array(6).fill("wild");g=draw(g,null);expect(routes.every((_,i)=>claimOptions(g,i).length===0)).toBe(true)});
 it("gives everyone including triggering player one final turn",()=>{let g=setup(2);g.players[0].trains=3;g.players[0].hand=["red"];g=claim(g,1,"red");expect(g.finalTurns).toBe(2);expect(g.active).toBe(1);g=draw(draw(g,null),null);expect(g.finalTurns).toBe(1);expect(g.active).toBe(0);g=draw(draw(g,null),null);expect(g.ended).toBe(true)});
});
