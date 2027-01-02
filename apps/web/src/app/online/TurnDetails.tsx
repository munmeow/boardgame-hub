import { useState } from 'react';
import {useCountdownSeconds} from './TurnClock';
const monotonicNow=()=>performance.now();

export type ActionEntry = {
  version: number;
  player: string;
  type: string;
  automated?: boolean;
  total?: number;
  turnBack?: boolean;
};

export function TurnTimer({ milliseconds }: { milliseconds: number }) {
  const [endsAt] = useState(() => monotonicNow() + milliseconds);
  const seconds=useCountdownSeconds(endsAt,monotonicNow);
  return <span className="dsa-turn-timer" data-urgent={seconds <= 10} role="timer">{seconds}s left</span>;
}

export function describeActionEntry(entry: ActionEntry) {
  switch (entry.type) {
    case 'AFK': return 'ran out of time. Bot took over';
    case 'START_TURN': return 'started the turn';
    case 'DECLARE_DIRECTION': return entry.turnBack ? 'turned back' : 'kept exploring';
    case 'ROLL_DICE': return `rolled ${entry.total}`;
    case 'PICK_UP_TREASURE': return 'picked up a relic bundle';
    case 'DROP_TREASURE': return 'dropped a relic bundle';
    case 'SKIP_TREASURE': return 'skipped the relic action';
    case 'NEXT_ROUND': return 'started the next dive';
    default: return 'acted';
  }
}

