import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '@boardgame-hub/rail-and-ticket/engine';
import * as bot from '@boardgame-hub/rail-and-ticket/bot';
import {runSeededLeague, withLegacyRandom} from '../src/bots/simulation.mjs';

test('200 seeded four-player matches conserve all cards and tickets', () => {
  const levels = ['easy', 'normal', 'hard', 'expert'];
  const report = runSeededLeague({
    levels, matches: 200, seedFor: (index) => 20261202 + index,
    runMatch: ({seats, seed, random}) => withLegacyRandom(random, () => {
      let game = engine.setup(seats.length, random), actions = 0;
      while (!game.ended && actions < 2000) {
        const action = bot.chooseBotAction(game, seats[game.active], random);
        assert.ok(action, 'no action at seed ' + seed);
        const next = bot.applyBotAction(game, action, random);
        assert.notEqual(next, game, 'illegal action at seed ' + seed);
        game = next;
        actions++;
        const cards = [...game.deck, ...game.discard, ...game.market.filter(Boolean), ...game.players.flatMap(p => p.hand)];
        assert.equal(cards.length, 110);
        for (const c of [...engine.trainColors, 'wild']) {
          assert.equal(cards.filter(x => x === c).length, c === 'wild' ? 14 : 12);
        }
        const tickets = [...game.ticketDeck, ...game.players.flatMap(p => p.tickets),
          ...(game.initialRemaining ? game.initialOffers.flat() : game.pendingTickets)];
        assert.equal(tickets.length, 30);
        assert.equal(new Set(tickets.map(t => t.id)).size, 30);
      }
      assert.ok(game.ended, 'match stalled at seed ' + seed);
      return { actions, scores: engine.finalResults(game).map(row => ({ ...row, score: row.total })) };
    }),
  });
  const stats = levels.map(level => ({level, ...report.stats[level],
    score: report.stats[level].score / report.matches, rank: report.stats[level].rank / report.matches}));
  console.log('RAIL_SIM_200 ' + JSON.stringify({ ...report, stats }));
});
