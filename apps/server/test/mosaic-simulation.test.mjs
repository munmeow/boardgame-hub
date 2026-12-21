import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '@boardgame-hub/mosaic/engine';
import * as bot from '@boardgame-hub/mosaic/bot';
import {runSeededLeague, seededRandom} from '../src/bots/simulation.mjs';

test('100 deterministic four-bot Mosaic matches', () => {
  const report = runSeededLeague({
    levels: ['easy', 'normal', 'hard', 'expert'],
    matches: 100, seedFor: index => 20270101 + Math.floor(index / 4),
    runMatch: ({seats, seed, random}) => {
      const botRandom = seededRandom(seed + 100000);
      let game = engine.setupGame(seats, random), turns = 0, actions = 0;
      while (game.phase !== 'finished' && turns++ < 2000) {
        if (game.phase === 'scoring') game = engine.resolveRound(game, random);
        else {
          const action = bot.chooseAction(game, seats[game.active], botRandom);
          assert.ok(action, 'no action at seed ' + seed);
          const next = engine.draftTiles(game, action);
          assert.notEqual(next, game, 'illegal action at seed ' + seed);
          game = next;
          actions++;
        }
        assert.deepEqual(engine.inventory(game), { blue: 20, yellow: 20, red: 20, black: 20, cyan: 20 });
      }
      assert.equal(game.phase, 'finished', 'match stalled at seed ' + seed);
      return { actions, scores: game.results };
    },
  });
  console.log('MOSAIC_SIM_100', JSON.stringify(report));
});
