import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewClaims,evidenceWeight} from './claims.mjs';
import {reasoning,rand} from './reasoning.mjs';
const view={viewer:'A',players:['A','B','C','D'].map(id=>({id,name:id})),phase:'vote',canAct:true,originalRole:'seer',deck:['werewolf','werewolf','seer','robber','troublemaker','villager','villager'],observations:[{position:1,role:'werewolf'}]};
test('duplicate claims do not multiply confidence; changing a claim removes it',()=>{
 const c={speaker:'B',role:'villager'};
 assert.deepEqual(reviewClaims(view,[c,c]),reviewClaims(view,[c]));
 const result=reviewClaims(view,[c,{speaker:'B',role:'robber'},c]);
 assert.equal(result.claims.length,0);assert.equal(result.conflicts[0].type,'changed-claim');
});
test('public conflicts are detected, not converted into hard hidden facts',()=>{
 const result=reviewClaims(view,[{speaker:'B',role:'robber'},{speaker:'C',role:'robber'},{speaker:'D',role:'seer',observations:[{position:1,role:'villager'}]}]);
 assert.equal(result.claims.length,3);
 assert.ok(result.conflicts.some(c=>c.type==='role-overclaimed'));
 assert.ok(result.claims.every(c=>c.reliability<1));
 const original=['seer','werewolf','robber','villager','werewolf','villager','troublemaker'];
 assert.ok(evidenceWeight(result,original,[[],[],[],[]],[null,null,null,null])>0);
});
test('unknown senders, role IDs, targets and own claims cannot become evidence',()=>{
 const result=reviewClaims(view,[null,{speaker:'outsider',role:'seer'},{speaker:'A',role:'werewolf'},{speaker:'B',role:'invented'},{speaker:'C',role:'robber',action:{type:'robberSwap',target:'C'},observations:[{position:8,role:'werewolf'}]}]);
 assert.equal(result.claims.length,1);assert.equal(result.claims[0].action,null);assert.deepEqual(result.claims[0].observations,[]);
});
test('private observation remains hard evidence even if public claims contradict it',()=>{
 const memory={type:'seerPlayer',target:'B'};
 const result=reasoning(view,memory,rand(17),{claims:[{speaker:'B',role:'villager'},{speaker:'D',role:'seer',observations:[{position:1,role:'villager'}]}]});
 assert.equal(result.fallback,false);assert.equal(result.beforeWolf[1],1);assert.ok(result.afterWolf[1]<=1);assert.notEqual(result.action.target,'A');
 assert.ok(Object.values(result.ownDistribution).every(Number.isFinite));
});
test('same seed and no claims gives same decision; non-vote does not act',()=>{
 const memory={type:'seerPlayer',target:'B'};
 assert.deepEqual(reasoning(view,memory,rand(19)),reasoning(view,memory,rand(19),{claims:[]}));
 assert.equal(reasoning({...view,phase:'night'},memory,rand(1)).action,null);
});
test('claims about the same position at different night stages are not automatically in conflict',()=>{
 const claims=[{speaker:'B',role:'seer',observations:[{position:2,role:'werewolf'}]},{speaker:'C',role:'robber',observations:[{position:2,role:'villager'}]}];
 assert.equal(reviewClaims(view,claims).conflicts.some(c=>c.type==='conflicting-observation'),false);
 const sameStage=[{speaker:'B',role:'seer',observations:[{position:2,role:'werewolf'}]},{speaker:'D',role:'seer',observations:[{position:2,role:'villager'}]}];
 assert.ok(reviewClaims(view,sameStage).conflicts.some(c=>c.type==='conflicting-observation'));
});
