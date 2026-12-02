import type { RNG } from "./types.js";
export function seededRandom(seed: number): RNG {
  let state = seed >>> 0;
  return () => { state = (Math.imul(state,1664525)+1013904223) >>> 0; return state / 4294967296; };
}
export function shuffle<T>(items: readonly T[], rng: RNG): T[] {
  const result = [...items];
  for (let i=result.length-1;i>0;i--) {const j=Math.floor(rng()*(i+1)); [result[i],result[j]]=[result[j],result[i]];}
  return result;
}
