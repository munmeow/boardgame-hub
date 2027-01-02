export const BOT_LEVELS = ["easy", "normal", "hard", "expert"] as const;
export const TURN_SECONDS = Object.freeze([0,30,45,60,90,120] as const);
export type BotDifficulty = typeof BOT_LEVELS[number];
export type PlayerId = string;
export type RNG = () => number;
export type PlayerSpec = { id: PlayerId; name: string; bot?: BotDifficulty };
export type MatchMode = "local" | "online";
export type Visibility = "private" | "public";
export type ResultRow = { playerId: PlayerId; rank: number; score: number; details?: Readonly<Record<string, number>> };
export type DecisionWindow = { kind: "sequential" | "simultaneous"; actors: readonly PlayerId[] } | { kind: "automatic" | "finished"; actors: readonly [] };
export interface GameEngine<State, Action, View, Result extends ResultRow = ResultRow> {
  setup(players: readonly PlayerSpec[], rng: RNG): State;
  decision(state: State): DecisionWindow;
  isLegalAction(state: State, actor: PlayerId, action: unknown): action is Action;
  applyAction(state: State, actor: PlayerId, action: Action, rng: RNG): State;
  viewFor(state: State, viewer: PlayerId): View;
  results(state: State): readonly Result[];
  advance?(state: State, rng: RNG): State;
}
export interface BotPolicy<View, Action> {
  chooseAction(view: View, level: BotDifficulty, rng: RNG): Action | null;
}
export interface RoomPolicy {
  minPlayers: number;
  maxPlayers: number;
  codeLength: number;
  reconnectGraceMs: number;
  takeoverBot: BotDifficulty | null;
  persistent: boolean;
}
export interface OnlineGameConfig {
  protocol: string;
  sessionKey: string;
  codeLength: 6 | 8;
  server: "main" | "gemstone";
  directoryIcon: string;
  directoryTone: string;
}
export interface GameDefinition {
  id: string;
  name: string;
  category: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  localRoute?: string;
  onlineRoute?: string;
  onlineConfig?: OnlineGameConfig;
  legacyLocalRoutes?: readonly string[];
  hubTools: {local:boolean;online:boolean};
}
