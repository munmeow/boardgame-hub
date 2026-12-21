import {
  chooseBotAction, resetOpponentModel, observeBotOpponentAction, recordCommittedRoll,
} from '@boardgame-hub/abyss-relay/bot/bot';

export function chooseAbyssDecision({ state, history, difficulty }) {
  // Reusing a worker must never carry one room's opponent model into another.
  resetOpponentModel();
  try {
    for (const item of history) {
      if (item.action.type === 'ROLL_DICE') recordCommittedRoll(item.state, item.action);
      else observeBotOpponentAction(item.state, item.action);
    }
    return chooseBotAction(state, difficulty);
  } finally {
    resetOpponentModel();
  }
}
