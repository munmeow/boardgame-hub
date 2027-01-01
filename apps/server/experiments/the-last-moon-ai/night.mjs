import {botAction} from '../../../../packages/the-last-moon/dist/index.js';
import {personality} from './personalities.mjs';
// Two center cards yield more inventory information in small rooms. In large rooms,
// a direct inspection gains relative tactical value. No unobserved seat is preferred.
export function seerPlayerProbability(view,profile=personality()){
 const n=view.players.length;
 const changes=view.deck.includes('robber')||view.deck.includes('troublemaker');
 return Math.max(0.05,Math.min(0.75,0.12+0.085*Math.max(0,n-4)+(changes?-0.04:0.08)+profile.directSeer));
}
export function strategicNightAction(view,rng,profile=personality()){
 if(!view?.canAct||view.phase!=='night')return null;
 if(view.originalRole==='seer'&&rng()<seerPlayerProbability(view,profile)){
  const others=view.players.filter(p=>p.id!==view.viewer);
  if(others.length)return {type:'seerPlayer',target:others[Math.floor(rng()*others.length)].id};
 }
 // Other active roles have no asymmetric target knowledge at this stage.
 return botAction(view,rng);
}
