#!/usr/bin/env node
import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const usage = 'Usage: node scripts/scaffold-game.mjs <game-id> ["Display Name"]';

function engine(name, id) {
  return `import type { GameDefinition, GameEngine, PlayerId } from "@boardgame-hub/game-core";

type Seat = { id: PlayerId; name: string; score: number };
type State = { players: readonly Seat[]; turn: number; lastRoll: number | null };
type Action = { type: "ROLL" };
type View = State & { viewer: PlayerId };

const turns = 4;
const actorFor = (state: State) => state.players[state.turn % state.players.length]?.id;

function legal(state: State, actor: PlayerId, action: unknown): action is Action {
  return state.turn < turns && actorFor(state) === actor &&
    typeof action === "object" && action !== null && !Array.isArray(action) &&
    Object.keys(action).length === 1 && Object.hasOwn(action, "type") &&
    (action as { type: unknown }).type === "ROLL";
}

export const definition = {
  id: ${JSON.stringify(id)},
  name: ${JSON.stringify(name)},
  category: "STARTER · DICE",
  description: "A minimal two-player starter. Take two rolls each and compare totals.",
  minPlayers: 2,
  maxPlayers: 2,
  // Add only the approved mode routes during integration.
  hubTools: { local: false, online: false },
} as const satisfies GameDefinition;

export const engine: GameEngine<State, Action, View> = {
  setup(players) {
    if (players.length !== 2 || players.some(({ id }) => !id) || players[0].id === players[1].id) {
      throw new Error("Two distinct players are required");
    }
    return { players: players.map(({ id, name }) => ({ id, name, score: 0 })), turn: 0, lastRoll: null };
  },
  decision(state) {
    return state.turn >= turns ? { kind: "finished", actors: [] } :
      { kind: "sequential", actors: [actorFor(state)] };
  },
  isLegalAction: legal,
  applyAction(state, actor, action, rng) {
    if (!legal(state, actor, action)) throw new Error("Illegal action");
    const roll = 1 + Math.floor(rng() * 6);
    return { players: state.players.map(player => ({
      ...player, score: player.score + (player.id === actor ? roll : 0),
    })), turn: state.turn + 1, lastRoll: roll };
  },
  viewFor(state, viewer) {
    if (!state.players.some(player => player.id === viewer)) throw new Error("Unknown player");
    // Project only the fields that are safe to show. Never serialize full engine state online.
    return { viewer, turn: state.turn, lastRoll: state.lastRoll,
      players: state.players.map(({ id, name, score }) => ({ id, name, score })) };
  },
  results(state) {
    if (state.turn < turns) return [];
    const sorted = [...state.players].sort((a, b) => b.score - a.score);
    return sorted.map((player, index) => ({ playerId: player.id,
      rank: player.score === sorted[0].score ? 1 : index + 1, score: player.score }));
  },
};
`;
}

const contractTest = `import { test } from "node:test";
import assert from "node:assert/strict";
import { engine } from "../dist/index.js";

const players = [{ id: "a", name: "A" }, { id: "b", name: "B" }];
const rng = () => 0.5;
const roll = { type: "ROLL" };

test("turn, validation and deterministic immutable transition", () => {
  const initial = engine.setup(players, rng);
  assert.deepEqual(engine.decision(initial), { kind: "sequential", actors: ["a"] });
  assert.deepEqual(engine.results(initial), []);
  assert.equal(engine.isLegalAction(initial, "a", roll), true);
  assert.equal(engine.isLegalAction(initial, "b", roll), false);
  assert.equal(engine.isLegalAction(initial, "a", { ...roll, value: 6 }), false);
  assert.throws(() => engine.setup([players[0], players[0]], rng), /distinct/);
  assert.throws(() => engine.applyAction(initial, "b", roll, rng), /Illegal action/);
  const next = engine.applyAction(initial, "a", roll, rng);
  assert.deepEqual(next, engine.applyAction(initial, "a", roll, rng));
  assert.deepEqual(engine.decision(next), { kind: "sequential", actors: ["b"] });
  assert.equal(next.lastRoll, 4);
  assert.equal(initial.players[0].score, 0);
  assert.equal(next.players[0].score, 4);
});

test("viewer-safe projection and finished/tied results", () => {
  let state = engine.setup(players, rng);
  assert.throws(() => engine.viewFor(state, "stranger"), /Unknown player/);
  assert.notEqual(engine.viewFor(state, "a").players[0], state.players[0]);
  for (const actor of ["a", "b", "a", "b"]) state = engine.applyAction(state, actor, roll, rng);
  assert.deepEqual(engine.decision(state), { kind: "finished", actors: [] });
  assert.equal(engine.isLegalAction(state, "a", roll), false);
  assert.deepEqual(engine.results(state), [
    { playerId: "a", rank: 1, score: 8 }, { playerId: "b", rank: 1, score: 8 },
  ]);
});
`;

function integrationGuide(id) {
  return [
    "# Framework integration checklist — " + id,
    "",
    "The scaffold is intentionally unpublished. Complete the following in order:",
    "",
    "- [ ] Approve original rules, scope (Local/Online/AI), assets and EN/VI How to Play.",
    "- [ ] Replace sample engine; keep deterministic actions, player-safe views and results.",
    "- [ ] Register the game in packages/game-core/src/registry.ts; keep routes stable.",
    "- [ ] For Online: add onlineConfig (unique protocol, sessionKey, codeLength, server, directoryIcon, directoryTone).",
    "- [ ] Build lobby with RoomEntry, WaitingRoom, lobbyPolicyFor, LobbyReadyLeave, LobbyStartButton and useRoomConnection.",
    "- [ ] Implement authoritative backend with PersistentSeatRooms and registerSeatSocket; shared room policy; register public directory provider.",
    "- [ ] Use shared typography, design-tokens.css, CommonDialog, RoomNotice and ConnectionStatus; do not duplicate controls.",
    "- [ ] Add the online game to docs/framework-compliance.json; do not add a legacy exception for a new game.",
    "- [ ] Move completed docs/ drafts to root docs/<game-id>.md, -progress.md, -how-to-play.md, -test-release.md and -assets.md.",
    "- [ ] Set framework-integration.json status to integrated, with actual approved mode flags; set releaseApproved only after owner approval for main.",
    "- [ ] Follow docs/standards/06-shared-components.md and 07-new-game-workflow.md; run full QA when requested.",
    "- [ ] Only enable launch routes after implementation and release approval.",
    "",
  ].join("\n");
}

function generate(id, displayName) {
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id ?? "") || id.length > 48) {
    throw new Error("Game ID must be 1–48 lowercase kebab-case characters, starting with a letter");
  }
  const name = displayName === undefined
    ? id.split("-").map(s => s[0].toUpperCase() + s.slice(1)).join(" ")
    : displayName.trim();
  if (!name || [...name].length > 80 || /[\p{Cc}\p{Cf}]/u.test(name)) {
    throw new Error("Display name must have 1–80 visible characters");
  }
  const root = realpathSync(fileURLToPath(new URL("../", import.meta.url)));
  const packages = join(root, "packages");
  if (!lstatSync(packages).isDirectory() || realpathSync(packages) !== packages) {
    throw new Error("Expected a real packages/ directory in this checkout");
  }
  const core = JSON.parse(readFileSync(join(packages, "game-core", "package.json"), "utf8"));
  if (core.name !== "@boardgame-hub/game-core" || typeof core.version !== "string" ||
      typeof core.devDependencies?.typescript !== "string") {
    throw new Error("Boardgame Hub game-core workspace could not be identified");
  }
  const templates = Object.fromEntries(["game-design-document.md","development-progress.md","how-to-play.md","test-release.md"].map(file => [file,readFileSync(join(root,"docs","templates",file),"utf8")]));
  const target = join(packages, id);
  try {
    // Exclusive directory creation also rejects files, symlinks and duplicate concurrent calls.
    mkdirSync(target);
  } catch (err) {
    if (err.code === "EEXIST") throw new Error(`Refusing to overwrite packages/${id}`);
    throw err;
  }
  const manifest = {
    name: `@boardgame-hub/${id}`, version: "0.0.0", private: true, type: "module",
    exports: { ".": { types: "./dist/index.d.ts", import: "./dist/index.js" } },
    scripts: { build: "tsc -p tsconfig.json", test: "npm run build && node --test test/*.test.mjs" },
    dependencies: { "@boardgame-hub/game-core": core.version },
    devDependencies: { typescript: core.devDependencies.typescript },
  };
  const tsconfig = { compilerOptions: {
    target: "ES2022", module: "NodeNext", moduleResolution: "NodeNext",
    outDir: "dist", rootDir: "src", declaration: true, strict: true,
    skipLibCheck: true, noEmitOnError: true, verbatimModuleSyntax: true,
  }, include: ["src/**/*.ts"] };
  try {
    mkdirSync(join(target, "src"));
    mkdirSync(join(target, "test"));
    mkdirSync(join(target, "docs"));
    for (const [path, content] of Object.entries({
      "package.json": JSON.stringify(manifest, null, 2) + "\n",
      "tsconfig.json": JSON.stringify(tsconfig, null, 2) + "\n",
      "src/index.ts": engine(name, id), "test/contract.test.mjs": contractTest,
      "FRAMEWORK-INTEGRATION.md": integrationGuide(id),
      "framework-integration.json": JSON.stringify({id,framework:"v5",status:"draft",local:false,online:false,ai:false,releaseApproved:false},null,2)+"\n",
      ...Object.fromEntries(Object.entries(templates).map(([file,content])=>["docs/"+file,content])),
      "docs/assets.md": "# Asset manifest\n\n| File | Source / author | License / permission | Locale | Usage |\n|---|---|---|---|---|\n\nRecord every asset before release.\n",
    })) writeFileSync(join(target, path), content, { flag: "wx" });
  } catch (err) {
    throw new Error(`Unable to finish packages/${id}: ${err.message}. Inspect the new directory before retrying.`);
  }
  console.log(`Created packages/${id}. Next: npm install; npm run build -w @boardgame-hub/game-core; npm test -w @boardgame-hub/${id}`);
}

const args = process.argv.slice(2);
if (args.length === 1 && ["-h", "--help"].includes(args[0])) {
  console.log(usage);
} else {
  try {
    if (args.length < 1 || args.length > 2) throw new Error(usage);
    generate(...args);
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
