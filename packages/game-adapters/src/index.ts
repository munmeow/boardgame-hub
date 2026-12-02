import type {GameEngine,PlayerSpec,PlayerId,DecisionWindow,RNG,ResultRow} from "@boardgame-hub/game-core";
import * as abyss from "@boardgame-hub/abyss-relay";
import {rollDice} from "@boardgame-hub/abyss-relay/engine/turn";
import {canPickUpTreasure,canDropTreasure} from "@boardgame-hub/abyss-relay/engine/treasure";
import {getRankings,compareScores} from "@boardgame-hub/abyss-relay/engine/scoring";
import * as spl from "@boardgame-hub/salt-pepper-lime";
import * as rail from "@boardgame-hub/rail-and-ticket/engine";
import {applyBotAction,type BotAction} from "@boardgame-hub/rail-and-ticket/bot";
import * as mosaic from "@boardgame-hub/mosaic/engine";
type Seats<S>={ids:PlayerId[];game:S};
const obj=(a:unknown):a is Record<string,unknown>=>a!==null&&typeof a==="object"&&!Array.isArray(a);
const finished=():DecisionWindow=>({kind:"finished",actors:[]});
const automatic=():DecisionWindow=>({kind:"automatic",actors:[]});
const sequential=(id:PlayerId):DecisionWindow=>({kind:"sequential",actors:[id]});
function seat<S>(s:Seats<S>,id:PlayerId){return s.ids.indexOf(id)}
function ids(p:readonly PlayerSpec[]){const a=p.map(x=>x.id);if(a.some(x=>!x)||new Set(a).size!==a.length)throw Error("Invalid player IDs");return a}
function requireSeat<S>(s:Seats<S>,id:PlayerId){const i=seat(s,id);if(i<0)throw Error("Unknown player");return i}
function deny():never{throw Error("Illegal action")}
type AbyssAction=Exclude<abyss.GameAction,{type:"ROLL_DICE"}|{type:"NEXT_ROUND"}>|{type:"ROLL_DICE"};
function abyssView(s:Seats<abyss.GameState>){const hide=(b:abyss.TreasureBundle|null)=>b&&({id:b.id,treasures:b.treasures.map(({id,level})=>({id,level}))});return structuredClone({ids:s.ids,game:{...s.game,track:s.game.track.map(t=>({...t,bundle:hide(t.bundle)})),players:s.game.players.map(p=>({...p,cargo:p.cargo.map(hide)}))}})}
export const abyssAdapter:GameEngine<Seats<abyss.GameState>,AbyssAction,ReturnType<typeof abyssView>>={
 setup(p,rng){return {ids:ids(p),game:abyss.setupGame(p.map(x=>x.name),rng)}},
 decision(s){return s.game.phase==="finished"?finished():s.game.phase==="playing"?sequential(s.ids[s.game.currentPlayerIndex]):automatic()},
 isLegalAction(s,id,a):a is AbyssAction{const g=s.game,p=g.players[g.currentPlayerIndex];if(g.phase!=="playing"||seat(s,id)!==g.currentPlayerIndex||!obj(a))return false;switch(a.type){case "START_TURN":return g.turnStage==="breathe";case "DECLARE_DIRECTION":return g.turnStage==="declare"&&typeof a.turnBack==="boolean"&&(!a.turnBack||(!p.diver.hasTurned&&p.diver.direction!=="inward"&&p.diver.position>0));case "ROLL_DICE":return !("dice" in a)&&(g.turnStage==="swim"||g.turnStage==="declare");case "PICK_UP_TREASURE":return g.turnStage==="treasure"&&canPickUpTreasure(g,p);case "DROP_TREASURE":return g.turnStage==="treasure"&&canDropTreasure(g,p)&&p.cargo.some(b=>b.id===a.bundleId);case "SKIP_TREASURE":return g.turnStage==="treasure";default:return false}},
 applyAction(s,id,a,rng){if(!abyssAdapter.isLegalAction(s,id,a))return deny();return {...s,game:abyss.applyAction(s.game,a.type==="ROLL_DICE"?{type:"ROLL_DICE",dice:rollDice(rng)}:a)}},
 viewFor(s,id){requireSeat(s,id);return abyssView(s)},
 results(s){if(s.game.phase!=="finished")return [];const r=getRankings(s.game);let rank=1;return r.map((p,i)=>{if(i&&compareScores(r[i-1],p)!==0)rank=i+1;return {playerId:s.ids[s.game.players.findIndex(x=>x.id===p.playerId)],rank,score:p.score,details:{treasures:p.treasureCount}}})},
 advance(s){if(s.game.phase!=="round-ended")return deny();return {...s,game:abyss.applyAction(s.game,{type:"NEXT_ROUND"})}}
};
export const splAdapter:GameEngine<spl.GameState,spl.Action,spl.PlayerView>={
 setup(p,rng){ids(p);return spl.setupGame(p.map(({id,name})=>({id,name})),rng)},
 decision(s){const id=spl.activePlayerId(s);return s.phase==="finished"?finished():id?sequential(id):automatic()},
 isLegalAction(s,id,a):a is spl.Action{if(spl.activePlayerId(s)!==id||!obj(a))return false;if(s.phase==="turn"){if(a.type==="DRAW")return true;if(a.type!=="PLAY"||typeof a.cardId!=="string"||!obj(a.claim))return false;const c=a.claim;return typeof c.number==="number"&&typeof c.flavor==="string"&&spl.FLAVORS.includes(c.flavor as spl.Flavor)&&Number.isInteger(c.number)&&c.number>=1&&c.number<=10&&!!s.players.find(p=>p.id===id)?.hand.some(x=>x.id===a.cardId)}return s.phase==="challenge"&&(a.type==="ALLOW"||(a.type==="CHALLENGE"&&(a.aspect==="number"||a.aspect==="flavor")))},
 applyAction(s,id,a){if(!splAdapter.isLegalAction(s,id,a))return deny();return spl.applyAction(s,id,a)},
 viewFor(s,id){return spl.viewFor(s,id)},
 results(s){if(s.phase!=="finished")return [];const r=spl.results(s),w=new Set(r.winners);const sorted=[...r.scores].sort((a,b)=>Number(w.has(b.id))-Number(w.has(a.id))||b.total-a.total);let rank=1;return sorted.map((p,i)=>{if(i&&(w.has(p.id)!==w.has(sorted[i-1].id)||(!w.has(p.id)&&p.total!==sorted[i-1].total)))rank=i+1;return {playerId:p.id,rank,score:p.total,details:{captured:p.captured,trophies:p.trophies,hand:p.hand}}})}
};
function railView(s:Seats<rail.Game>,id:PlayerId){const i=requireSeat(s,id),g=s.game;return structuredClone({ids:s.ids,game:{active:g.active,owners:g.owners,draws:g.draws,finalTurns:g.finalTurns,finalTrigger:g.finalTrigger,ended:g.ended,initialRemaining:g.initialRemaining,initialReady:g.initialReady,market:g.market,deckCount:g.deck.length,discardCount:g.discard.length,ticketDeckCount:g.ticketDeck.length,pendingTickets:g.initialRemaining>0?(g.initialOffers?.[i]??[]):g.active===i?g.pendingTickets:[],players:g.players.map((p,j)=>({trains:p.trains,score:p.score,handCount:p.hand.length,ticketCount:p.tickets.length,hand:j===i?p.hand:[],tickets:j===i||g.ended?p.tickets:[]}))}})}
function railLegal(s:Seats<rail.Game>,id:PlayerId,a:unknown):a is BotAction{const g=s.game,i=seat(s,id);if(g.ended||i<0||!obj(a))return false;const opening=g.initialRemaining>0;if(opening||g.pendingTickets.length){if(a.kind!=="keep"||(!opening&&i!==g.active)||(opening&&g.initialReady?.[i])||!Array.isArray(a.ids)||!a.ids.every(Number.isInteger))return false;const offer=opening?g.initialOffers?.[i]??[]:g.pendingTickets;return new Set(a.ids).size===a.ids.length&&a.ids.length>=Math.min(opening?2:1,offer.length)&&a.ids.every(x=>offer.some(t=>t.id===x))}if(i!==g.active)return false;switch(a.kind){case "draw":return (a.index===null||typeof a.index==="number")&&rail.canDraw(g,a.index);case "claim":return typeof a.route==="number"&&Number.isInteger(a.route)&&typeof a.color==="string"&&rail.claimOptions(g,a.route).includes(a.color as rail.TrainColor);case "tickets":return rail.canDrawTickets(g);case "pass":return rail.pass(g)!==g;default:return false}}
export const railAdapter:GameEngine<Seats<rail.Game>,BotAction,ReturnType<typeof railView>>={
 setup(p,rng){return {ids:ids(p),game:rail.setup(p.length,rng)}},
 decision(s){const g=s.game;return g.ended?finished():g.initialRemaining>0?{kind:"simultaneous",actors:s.ids.filter((_,i)=>!g.initialReady?.[i])}:sequential(s.ids[g.active])},
 isLegalAction:railLegal,
 applyAction(s,id,a,rng){if(!railLegal(s,id,a))return deny();const g=s.game,next=g.initialRemaining>0&&a.kind==="keep"?rail.resolveInitialTickets(g,seat(s,id),a.ids):applyBotAction(g,a,rng);if(next===g)return deny();return {...s,game:next}},
 viewFor:railView,
 results(s){return s.game.ended?rail.finalResults(s.game).map(r=>({playerId:s.ids[r.player],rank:r.rank,score:r.total,details:{routes:r.routePoints,completed:r.completedPoints,failed:r.failedPoints,bonus:r.bonus}})):[]}
};
function mosaicView(s:Seats<mosaic.Game>,id:PlayerId){requireSeat(s,id);const {bag,discard,...publicGame}=s.game;return structuredClone({ids:s.ids,game:{...publicGame,bagCount:bag.length,discardCount:discard.length}})}
export const mosaicAdapter:GameEngine<Seats<mosaic.Game>,mosaic.Action,ReturnType<typeof mosaicView>>={
 setup(p,rng){return {ids:ids(p),game:mosaic.setupGame(p.map(x=>x.name),rng)}},
 decision(s){return s.game.phase==="finished"?finished():s.game.phase==="scoring"?automatic():sequential(s.ids[s.game.active])},
 isLegalAction(s,id,a):a is mosaic.Action{return seat(s,id)===s.game.active&&obj(a)&&mosaic.legalActions(s.game).some(x=>x.source===a.source&&x.color===a.color&&x.row===a.row)},
 applyAction(s,id,a){if(!mosaicAdapter.isLegalAction(s,id,a))return deny();return {...s,game:mosaic.draftTiles(s.game,a)}},
 viewFor:mosaicView,
 results(s){return s.game.phase==="finished"?s.game.results.map(r=>({playerId:s.ids[r.player],rank:r.rank,score:r.score,details:{rows:r.rows,columns:r.columns,colors:r.colors,bonus:r.bonus}})):[]},
 advance(s,rng){if(s.game.phase!=="scoring")return deny();return {...s,game:mosaic.resolveRound(s.game,rng)}}
};
export const engineAdapters={"abyss-relay":abyssAdapter,"salt-pepper-lime":splAdapter,"rail-and-ticket":railAdapter,mosaic:mosaicAdapter} as const;
export type {RNG,ResultRow};
