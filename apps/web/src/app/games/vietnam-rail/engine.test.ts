import { describe, expect, it } from "vitest";
import { setup as initialSetup, resolveTickets, drawTickets, canDrawTickets, minimumTickets, isTicketConnected, ticketScore, longestTrail, finalResults, totalScore, draw, claim, claimOptions, paymentCards, canDraw, type Game } from "./engine";
import { routes } from "./map";
function setup(n:number){let g=initialSetup(n);while(g.initialRemaining>0)g=resolveTickets(g,g.pendingTickets.slice(0,2).map(t=>t.id));return g}
const count=(g:Game)=>g.deck.length+g.discard.length+g.market.filter(c=>c!==null).length+g.players.reduce((s,p)=>s+p.hand.length,0);
describe("Rail and Ticket train engine",()=>{
 it("deals four cards and conserves all 110 cards",()=>{for(const n of [2,3,4,5]){const g=setup(n);expect(g.players.every(p=>p.hand.length===4&&p.trains===45)).toBe(true);expect(g.market.length).toBe(5);expect(count(g)).toBe(110)}});
 it("blind draws count as one even when wild",()=>{let g=setup(2);g.deck[g.deck.length-1]="wild";g=draw(g,null);expect(g.active).toBe(0);expect(g.draws).toBe(1);g=draw(g,null);expect(g.active).toBe(1);expect(g.draws).toBe(0)});
 it("face-up wild consumes entire turn, cannot be second draw",()=>{let g=setup(2);g.market=["wild","red","blue","green","white"];expect(draw(g,0).active).toBe(1);g=draw(g,1);expect(canDraw(g,0)).toBe(false)});
 it("claims a route with matching cards and wilds, awards score",()=>{let g=setup(4);g.players[0].hand=["red","red","wild"];const next=claim(g,0,"red");expect(next.owners[0]).toBe(0);expect(next.players[0].trains).toBe(42);expect(next.players[0].score).toBe(4);expect(next.players[0].hand).toEqual([]);expect(next.discard).toEqual([...g.discard,"red","red","wild"]);expect(g.players[0].hand.length).toBe(3)});
 it("blocks second parallel track with two or three players",()=>{for(const n of [2,3]){let g=setup(n);g.players[0].hand=["wild"];g=claim(g,1,"red");g.players[1].hand=["wild"];expect(claimOptions(g,2)).toEqual([])}});
 it("allows different owners on parallel tracks with four players",()=>{let g=setup(4);g.players[0].hand=["wild"];g=claim(g,1,"red");g.players[1].hand=["wild"];expect(claimOptions(g,2)).toContain("red");g.active=0;g.players[0].hand=["wild"];expect(claimOptions(g,2)).toEqual([])});
 it("forbids claiming after first draw",()=>{let g=setup(2);g.players[0].hand=Array(6).fill("wild");g=draw(g,null);expect(routes.every((_,i)=>claimOptions(g,i).length===0)).toBe(true)});
 it("gives everyone including triggering player one final turn",()=>{let g=setup(2);g.players[0].trains=3;g.players[0].hand=["red"];g=claim(g,1,"red");expect(g.finalTurns).toBe(2);expect(g.finalTrigger).toBe(0);expect(g.active).toBe(1);g=draw(draw(g,null),null);expect(g.finalTurns).toBe(1);expect(g.active).toBe(0);g=draw(draw(g,null),null);expect(g.ended).toBe(true)});
});

describe("Destination tickets",()=>{
 it("requires two starting tickets and blocks normal actions until setup is complete",()=>{let g=initialSetup(3);expect(minimumTickets(g)).toBe(2);expect(canDraw(g,null)).toBe(false);expect(resolveTickets(g,[g.pendingTickets[0].id])).toBe(g);for(let i=0;i<3;i++)g=resolveTickets(g,g.pendingTickets.slice(0,2).map(t=>t.id));expect(g.active).toBe(0);expect(g.initialRemaining).toBe(0);expect(g.players.map(p=>p.tickets.length)).toEqual([2,2,2]);expect(g.ticketDeck.length).toBe(24)});
 it("requires at least one new ticket, returns extras and ends turn",()=>{let g=drawTickets(setup(2));expect(g.pendingTickets.length).toBe(3);expect(canDraw(g,null)).toBe(false);expect(canDrawTickets(g)).toBe(false);expect(resolveTickets(g,[])).toBe(g);const id=g.pendingTickets[0].id;g=resolveTickets(g,[id]);expect(g.active).toBe(1);expect(g.players[0].tickets.length).toBe(3);expect(g.ticketDeck.length).toBe(25)});
 it("scores only paths owned by the player",()=>{const g=setup(2);const t={id:99,from:0,to:5,points:6};g.players[0].tickets=[t];g.owners[1]=1;expect(isTicketConnected(g,0,t)).toBe(false);expect(ticketScore(g,0)).toBe(-6);g.owners[1]=0;expect(ticketScore(g,0)).toBe(6)});
});

describe("Gray route payment",()=>{
 const route=routes.findIndex(r=>r[2]===2&&r[3]==="gray");
 it("rejects two different ordinary colours without spending anything",()=>{const g=setup(2);g.players[0].hand=["red","blue"];expect(claimOptions(g,route)).toEqual([]);expect(claim(g,route,"red")).toBe(g);expect(claim(g,route,"blue")).toBe(g)});
 it("accepts a matching pair and preserves other colours",()=>{const g=setup(2);g.players[0].hand=["red","blue","blue"];expect(claimOptions(g,route)).toEqual(["blue"]);const n=claim(g,route,"blue");expect(n.players[0].hand).toEqual(["red"]);expect(n.discard).toEqual([...g.discard,"blue","blue"]);expect(n.owners[route]).toBe(0)});
 it("allows one colour plus wild or all wild",()=>{const g=setup(2);g.players[0].hand=["red","blue","wild"];expect(claimOptions(g,route)).toEqual(expect.arrayContaining(["red","blue"]));expect(claim(g,route,"red").discard).toEqual([...g.discard,"red","wild"]);expect(paymentCards(["wild","wild"],"green",2)).toEqual(["wild","wild"])});
 it("rejects mixed ordinary cards on every gray route longer than one",()=>{for(const [i,r] of routes.entries()){if(r[3]!=="gray"||r[2]<2)continue;const g=setup(2);g.players[0].hand=["red","blue","green","yellow","orange","black"];expect(claimOptions(g,i)).toEqual([]);expect(claim(g,i,"red")).toBe(g)}});
});

describe("Fixed face-up train card slots",()=>{
 it("replaces the drawn card in its original slot for all five positions",()=>{for(let i=0;i<5;i++){const g=setup(2);g.market=["red","blue","green","yellow","white"];g.deck=["black"];g.discard=[];const expected=[...g.market];expected[i]="black";const n=draw(g,i);expect(n.market).toEqual(expected);expect(n.players[0].hand.at(-1)).toBe(g.market[i]);expect(g.market).toEqual(["red","blue","green","yellow","white"])}});
 it("leaves an empty slot without shifting when the supply runs out",()=>{const g=setup(2);g.market=["red","blue","green","yellow","white"];g.deck=[];g.discard=[];const n=draw(g,1);expect(n.market).toEqual(["red",null,"green","yellow","white"]);expect(canDraw(n,1)).toBe(false);expect(canDraw(n,2)).toBe(true)});
 it("refills the same slot from recycled discard",()=>{const g=setup(2);g.market=["red","blue","green","yellow","white"];g.deck=[];g.discard=["black"];expect(draw(g,2).market).toEqual(["red","blue","black","yellow","white"])});
 it("still refreshes all five cards when three jokers appear",()=>{const g=setup(2);g.market=["wild","blue","wild","yellow","white"];g.deck=["red","red","red","red","red","wild"];g.discard=[];expect(draw(g,1).market).toEqual(["red","red","red","red","red"])});
});

describe("Final scoring",()=>{
 it("counts train spaces, not edges, and excludes disconnected routes",()=>{const g=setup(2);g.owners={0:0,4:0,17:0,99:0};expect(longestTrail(g,0).length).toBe(8);expect(longestTrail(g,1).length).toBe(0)});
 it("can revisit a station on a loop without reusing tracks",()=>{const g=setup(2);g.owners={0:0,1:0,4:0,17:0};const t=longestTrail(g,0);expect(t.length).toBe(9);expect(new Set(t.routeIds).size).toBe(4)});
 it("does not count all branches of a fork as one trail",()=>{const g=setup(2);g.owners={0:0,3:0,5:0};expect(longestTrail(g,0).length).toBe(10)});
 it("awards ten points to every tied longest trail",()=>{const g=setup(2);g.owners={0:0,8:1,1:0};g.players.forEach(p=>{p.tickets=[];p.score=0});g.ended=true;expect(finalResults(g).map(r=>[r.longest.length,r.bonus,r.rank])).toEqual([[4,10,1],[4,10,1]]);expect(totalScore(g,0)).toBe(10)});
 it("adds completed tickets and subtracts failed tickets exactly once",()=>{const g=setup(2);g.owners={0:0};g.players[0].score=4;g.players[0].tickets=[{id:90,from:0,to:1,points:7},{id:91,from:0,to:35,points:12}];g.players[1].tickets=[];g.ended=true;const r=finalResults(g).find(r=>r.player===0)!;expect([r.completedPoints,r.failedPoints,r.bonus,r.total]).toEqual([7,12,10,9]);expect(totalScore(g,0)).toBe(9);expect(g.players[0].score).toBe(4)});
 it("breaks total score ties by completed ticket count, then longest bonus",()=>{const g=setup(3);g.players.forEach(p=>{p.tickets=[];p.score=20});g.owners={0:0,1:1};g.players[0].score=10;g.players[1].score=15;g.players[1].tickets=[{id:90,from:0,to:5,points:5}];g.ended=true;expect(finalResults(g).map(r=>r.player)).toEqual([1,0,2])});
 it("awards no longest route bonus when nobody has claimed a route",()=>{const g=setup(2);expect(finalResults(g).every(r=>r.bonus===0)).toBe(true)});
});
