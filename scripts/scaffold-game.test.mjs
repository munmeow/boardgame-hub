import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "boardgame-scaffold-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "packages", "game-core"), { recursive: true });
  mkdirSync(join(root, "scripts"));
  mkdirSync(join(root, "docs"));
  cpSync(new URL("../docs/templates/",import.meta.url),join(root,"docs","templates"),{recursive:true});
  writeFileSync(join(root, "packages", "game-core", "package.json"),
    JSON.stringify({ name: "@boardgame-hub/game-core", version: "0.0.0", devDependencies: { typescript: "~6.0.3" } }));
  cpSync(new URL("./scaffold-game.mjs", import.meta.url), join(root, "scripts", "scaffold-game.mjs"));
  return { root, run: (...args) => spawnSync(process.execPath,
    [join(root, "scripts", "scaffold-game.mjs"), ...args], { encoding: "utf8", cwd: tmpdir() }) };
}

test("creates an opt-in workspace with typed source and deterministic contract test", (t) => {
  const { root, run } = fixture(t);
  const result = run("dice-starter", 'Đua "xúc xắc"');
  assert.equal(result.status, 0, result.stderr);
  const dir = join(root, "packages", "dice-starter");
  const read = path => readFileSync(join(dir, path), "utf8");
  assert.equal(JSON.parse(read("package.json")).name, "@boardgame-hub/dice-starter");
  assert.ok(read("src/index.ts").includes(JSON.stringify('Đua "xúc xắc"')));
  assert.match(read("src/index.ts"), /satisfies GameDefinition/);
  assert.doesNotMatch(read("src/index.ts"), /(?:localRoute|onlineRoute):/);
  assert.equal(JSON.parse(read("framework-integration.json")).status,"draft");
  assert.match(read("test/contract.test.mjs"), /unknown player/i);
  assert.match(read("FRAMEWORK-INTEGRATION.md"), /PersistentSeatRooms/);
  assert.match(read("FRAMEWORK-INTEGRATION.md"), /onlineConfig/);
  assert.equal(JSON.parse(read("framework-integration.json")).releaseApproved,false);
  for(const file of ["game-design-document.md","development-progress.md","how-to-play.md","test-release.md","assets.md"])assert.ok(read("docs/"+file).length>30);
  assert.equal(run("dice-starter").status, 1);
  assert.ok(read("src/index.ts").includes('Đua'));
});

test("rejects invalid input, overwrites, and redirected package directories", (t) => {
  const { root, run } = fixture(t);
  for (const id of ["../escape", "a/b", "Game", "9game", "game--x", "-game", "a".repeat(49)]) {
    assert.equal(run(id).status, 1);
  }
  assert.equal(run("starter", "\t ").status, 1);
  assert.equal(run("starter", "hello\nworld").status, 1);
  assert.equal(run("game-core").status, 1);
  assert.equal(existsSync(join(root, "escape")), false);
  if (process.platform !== "win32") {
    symlinkSync(join(root, "scripts"), join(root, "packages", "link"), "dir");
    assert.equal(run("link").status, 1);
    assert.equal(existsSync(join(root, "scripts", "package.json")), false);
  }
});
