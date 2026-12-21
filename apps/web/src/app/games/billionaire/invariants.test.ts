import { describe, expect, it } from "vitest";
import { BOARD, applyAction, botAction, createGame, currentPlayer, getActions } from "./engine";

function run(seed: number, seats: number, steps: number) {
  let game = createGame(Array.from({ length: seats }, (_, i) => ({name: `Bot ${i + 1}`, bot: true})), seed);
  const phases = new Set<string>();
  for (let step = 0; step < steps; step++) {
    phases.add(game.phase);
    if (game.phase === "won") {
      expect(game.players.filter(p => !p.bankrupt)).toHaveLength(1);
      expect(game.players.find(p => p.id === game.winner)?.bankrupt).toBe(false);
      break;
    }
    const legal = getActions(game);
    expect(legal.length, `seed=${seed}, step=${step}, phase=${game.phase}`).toBeGreaterThan(0);
    expect(currentPlayer(game).bankrupt).toBe(false);
    const choice = botAction(game);
    expect(choice, `seed=${seed}, step=${step}, phase=${game.phase}`).not.toBeNull();
    if (!choice) throw new Error("Bot has no action");
    const previous = JSON.stringify(game);
    const next = applyAction(game, choice);
    expect(next).not.toBe(game);
    expect(JSON.stringify(game)).toBe(previous);
    for (const player of next.players) {
      expect(Number.isSafeInteger(player.cash) && player.cash >= 0).toBe(true);
      expect(Number.isInteger(player.position) && player.position >= 0 && player.position < BOARD.length).toBe(true);
    }
    const holdings = Object.values(next.properties);
    expect(holdings.reduce((n, h) => n + (h.level === 5 ? 0 : h.level), next.houses)).toBe(32);
    expect(holdings.reduce((n, h) => n + (h.level === 5 ? 1 : 0), next.hotels)).toBe(12);
    expect(holdings.every(h => h.owner === null || next.players.some(p => p.id === h.owner && !p.bankrupt))).toBe(true);
    game = next;
  }
  return { game, phases };
}

describe("Billionaire seeded playtest", () => {
  it("keeps the same game state on replay", () => {
    expect(run(89, 3, 180).game).toEqual(run(89, 3, 180).game);
  });
  it("plays a Classic match through auctions, insolvency, and the last survivor", () => {
    const finished = run(19, 3, 2400);
    expect(finished.game.phase).toBe("won");
    expect(finished.phases.has("auction")).toBe(true);
    expect(finished.phases.has("debt")).toBe(true);
    expect(finished.game.players.filter(p => p.bankrupt)).toHaveLength(2);
  }, 12000);
  it("keeps valid ownership, finite buildings and legal turns with 2–6 seats", () => {
    expect(BOARD).toHaveLength(40);
    const phases = new Set<string>();
    for (let n = 2; n <= 6; n++) {
      const match = run(138 + n, n, 420);
      for (const phase of match.phases) phases.add(phase);
    }
    for (const phase of ["roll", "buy", "manage"]) expect(phases.has(phase)).toBe(true);
  }, 15000);
});
