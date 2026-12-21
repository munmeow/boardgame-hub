export function seededRandom(seed) {
  if (!Number.isSafeInteger(seed)) throw new TypeError('Expected an integer simulation seed');
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

// For legacy Rail engine calls that do not accept an injected source. Only use
// within a synchronous, isolated simulation run, never in a room worker.
export function withLegacyRandom(random, simulate) {
  const original = Math.random;
  try { Math.random = random; return simulate(); }
  finally { Math.random = original; }
}

/**
 * Rotate difficulties through seats and aggregate separately from game rules.
 * runMatch is synchronous. It owns all setup, legality and inventory checks.
 */
export function runSeededLeague({ levels, matches, seedFor, runMatch }) {
  if (!Array.isArray(levels) || !levels.length || new Set(levels).size !== levels.length ||
      !Number.isSafeInteger(matches) || matches < 1) throw new TypeError('Invalid simulation league');
  const stats = Object.fromEntries(levels.map((level) => [level, { wins: 0, score: 0, rank: 0 }]));
  let actions = 0;
  for (let index = 0; index < matches; index++) {
    const seats = levels.map((_, seat) => levels[(seat + index) % levels.length]);
    const seed = seedFor(index);
    const result = runMatch({ seats, seed, random: seededRandom(seed), index });
    if (!Number.isSafeInteger(result?.actions) || result.actions < 0 ||
        !Array.isArray(result.scores) || result.scores.length !== levels.length ||
        new Set(result.scores.map((row) => row.player)).size !== levels.length) {
      throw new Error('Invalid results for seed ' + seed);
    }
    actions += result.actions;
    for (const row of result.scores) {
      if (!Number.isSafeInteger(row.player) || row.player < 0 || row.player >= levels.length ||
          !Number.isFinite(row.score) || !Number.isSafeInteger(row.rank) || row.rank < 1 || row.rank > levels.length) {
        throw new Error('Invalid score row for seed ' + seed);
      }
      const total = stats[seats[row.player]];
      total.wins += Number(row.rank === 1);
      total.score += row.score;
      total.rank += row.rank;
    }
  }
  return { matches, actions, stats };
}
