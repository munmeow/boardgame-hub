import { parentPort } from 'node:worker_threads';

async function decide(game, payload) {
  switch (game) {
    case 'abyss': {
      const { chooseAbyssDecision } = await import('./abyss-decision.mjs');
      return chooseAbyssDecision(payload);
    }
    case 'rail': {
      const { chooseBotAction } = await import('@boardgame-hub/rail-and-ticket/bot');
      return chooseBotAction(payload.game, payload.level);
    }
    case 'spl': {
      const { chooseBotAction } = await import('@boardgame-hub/salt-pepper-lime');
      return chooseBotAction(payload.view, Math.random, payload.level);
    }
    case 'mosaic': {
      const { chooseAction } = await import('@boardgame-hub/mosaic/bot');
      return chooseAction(payload.game, payload.level);
    }
    case 'gemstone': {
      const {chooseBotAction}=await import('../../dist/gemstone/bot.js');
      return chooseBotAction(payload.game,payload.level);
    }
    default:
      throw new Error('Unknown bot game: ' + game);
  }
}

parentPort.on('message', async (message) => {
  if (message?.kind !== 'bot-pool:run') return;
  try {
    const value = await decide(message.game, message.payload);
    parentPort.postMessage({ kind: 'bot-pool:result', id: message.id, ok: true, value });
  } catch (error) {
    parentPort.postMessage({ kind: 'bot-pool:result', id: message.id, ok: false, error: String(error) });
  }
});
