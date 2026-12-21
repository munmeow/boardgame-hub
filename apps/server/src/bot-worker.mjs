import { parentPort, workerData } from 'node:worker_threads';
import { chooseAbyssDecision } from './bots/abyss-decision.mjs';

try {
  parentPort.postMessage({ kind: 'bot:result', ok: true, action: chooseAbyssDecision(workerData) });
} catch (error) {
  parentPort.postMessage({ kind: 'bot:result', ok: false, error: error instanceof Error ? error.message : String(error) });
}
