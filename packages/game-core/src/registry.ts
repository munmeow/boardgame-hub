import type { GameDefinition, MatchMode } from "./types.js";
export const GAMES = [
  { id:"abyss-relay", name:"Abyss Relay", category:"STRATEGY · PUSH YOUR LUCK", description:"Explore the depths, recover relics and make it back before the shared air supply runs out.", minPlayers:2,maxPlayers:6,localRoute:"#/games/abyss-relay",onlineRoute:"#/rooms",onlineConfig:{"protocol":"abyss","sessionKey":"bgh-room-session","codeLength":6,"server":"main","directoryIcon":"◆","directoryTone":"#67e8f9"},hubTools:{local:true,online:true}},
  { id:"salt-pepper-lime",name:"Salt, Pepper, Lime",category:"BLUFFING · HAND MANAGEMENT",description:"Play a card face down, declare its value and flavor, and challenge your rivals.",minPlayers:2,maxPlayers:6,localRoute:"#/games/salt-pepper-lime",onlineRoute:"#/games/salt-pepper-lime/online",onlineConfig:{"protocol":"spl","sessionKey":"bgh-spl-online-session","codeLength":8,"server":"main","directoryIcon":"◇","directoryTone":"#a3e635"},hubTools:{local:false,online:true}},
  { id:"rail-and-ticket",name:"Rail and Ticket",category:"STRATEGY · ROUTE BUILDING",description:"Build railway routes across Vietnam, connect destinations and complete tickets to earn points.",minPlayers:2,maxPlayers:5,localRoute:"#/games/rail-and-ticket",onlineRoute:"#/games/rail-and-ticket/online",legacyLocalRoutes:["#/games/vietnam-rail"],onlineConfig:{"protocol":"rail","sessionKey":"rail-online-session","codeLength":8,"server":"main","directoryIcon":"▰","directoryTone":"#fbbf24"},hubTools:{local:false,online:false}},
  { id:"mosaic",name:"Mosaic",category:"STRATEGY · TILE DRAFTING",description:"Draft ceramic tiles, complete patterns and build a beautiful wall.",minPlayers:2,maxPlayers:4,localRoute:"#/games/mosaic",onlineRoute:"#/games/mosaic/online",onlineConfig:{"protocol":"mosaic","sessionKey":"mosaic-online-session","codeLength":8,"server":"main","directoryIcon":"▦","directoryTone":"#60a5fa"},hubTools:{local:false,online:false}},
  { id:"astral-dominion",name:"Gemstone Dynasty",category:"STRATEGY · ENGINE BUILDING",description:"Collect gemstones, develop mines and workshops, and gain the favor of Renaissance nobles.",minPlayers:2,maxPlayers:4,localRoute:"#/games/gemstone-dynasty",onlineRoute:"#/games/gemstone-dynasty/online",legacyLocalRoutes:["#/games/astral-dominion"],onlineConfig:{"protocol":"gemstone","sessionKey":"gemstone-online-session","codeLength":8,"server":"gemstone","directoryIcon":"✧","directoryTone":"#c4b5fd"},hubTools:{local:false,online:false}},
  {id:"the-last-moon",name:"The Last Moon",category:"SOCIAL DEDUCTION",description:"Discover hidden roles, survive the night and vote together at dawn.",minPlayers:3,maxPlayers:10,localRoute:"#/games/the-last-moon",onlineRoute:"#/games/the-last-moon/online",onlineConfig:{"protocol":"the-last-moon","sessionKey":"the-last-moon-online-session","codeLength":6,"server":"main","directoryIcon":"☾","directoryTone":"#e5c78f"},hubTools:{local:true,online:false}},
] as const satisfies readonly GameDefinition[];
export type GameId = typeof GAMES[number]["id"];
export function getGame(id: GameId): GameDefinition {
  const game = GAMES.find(g => g.id === id);
  if (!game) throw new Error("Unknown game: " + id);
  return game;
}
export function resolveGameRoute(route: string): {game:GameDefinition; mode:MatchMode} | null {
  for (const game of GAMES as readonly GameDefinition[]) {
    if (game.onlineRoute && (route === game.onlineRoute || route.startsWith(game.onlineRoute + "/"))) return {game,mode:"online"};
    if ((game.localRoute && route === game.localRoute) || game.legacyLocalRoutes?.includes(route)) return {game,mode:"local"};
  }
  return null;
}

/** Online metadata is the source of truth; visibility of hub buttons is separate. */
export function getOnlineConfig(id: GameId) { return getGame(id).onlineConfig; }
