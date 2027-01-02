import assert from 'node:assert/strict';

// These shipped games predate the scaffold manifest. No exemption for new IDs.
const legacyIds = new Set(['abyss-relay','salt-pepper-lime','rail-and-ticket','mosaic','astral-dominion','the-last-moon']);
const documentSuffixes = ['', '-progress', '-how-to-play', '-test-release', '-assets'];

export function validateGameRegistration(games, read, {requireReleaseApproval = false} = {}) {
  for (const game of games) {
    if (legacyIds.has(game.id)) continue;
    const id = game.id;
    assert.match(id, /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/, 'Invalid game ID');
    const path = `packages/${id}/framework-integration.json`;
    const manifest = JSON.parse(read(path));
    assert.equal(manifest.id, id, path + ': mismatched game ID');
    assert.equal(manifest.framework, 'v5', path + ': framework contract');
    assert.equal(manifest.status, 'integrated', path + ': scaffold draft cannot be registered');
    for (const field of ['local','online','ai','releaseApproved']) {
      assert.equal(typeof manifest[field], 'boolean', path + ': expected boolean ' + field);
    }
    assert.ok(manifest.local || manifest.online, path + ': at least one playable mode required');
    assert.equal(Boolean(game.localRoute), manifest.local, id + ': Local route must match approved scope');
    assert.equal(Boolean(game.onlineRoute), manifest.online, id + ': Online route must match approved scope');
    assert.ok(!game.hubTools.local || manifest.local, id + ': Local hub tool outside scope');
    assert.ok(!game.hubTools.online || manifest.online, id + ': Online hub tool outside scope');
    assert.ok(manifest.online || !game.onlineConfig, id + ': unexpected online metadata');
    if (requireReleaseApproval) assert.equal(manifest.releaseApproved, true, id + ': owner release approval required for main');
    for (const suffix of documentSuffixes) {
      const doc = `docs/${id}${suffix}.md`;
      assert.ok(read(doc).trim().length > 0, doc + ': required project document is empty');
    }
  }
}

// The server's provider table is intentionally explicit (one factory per online game).
// Check its literal keys in CI, without starting the production room server.
export function validatePublicDirectoryRegistration(games, serverSource) {
  const table = serverSource.match(/registerPublicRoomDirectory\s*\(\s*app\s*,\s*origins\s*,\s*\{([\s\S]*?)\}\s*\)\s*;/);
  assert.ok(table, 'Public directory provider table not found');
  const providers = [...table[1].matchAll(/^\s*['"]([a-z][a-z0-9-]*)['"]\s*:\s*/gm)].map(match => match[1]);
  const expected = games.filter(game => game.onlineRoute).map(game => game.id);
  assert.deepEqual(providers.sort(), expected.sort(), 'Public room directory providers must match online registry');
}
