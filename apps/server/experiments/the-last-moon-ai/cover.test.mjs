import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewClaims} from './claims.mjs';
import {coverOptions,choosePlausibleCover} from './cover.mjs';
import {createDiscussionAgent} from './discussion.mjs';
import {rand} from './reasoning.mjs';
const players=['A','B','C','D'].map(id=>({id,name:id}));
const classic=['werewolf','werewolf','seer','robber','troublemaker','villager','villager'];
const view={viewer:'D',players,phase:'discussion',canAct:true,originalRole:'werewolf',deck:classic,observations:[{position:0,role:'werewolf'}]};
const claim=(speaker,role,extra={})=>({speaker,role,...extra});
const seer=claim('C','seer',{action:{type:'seerCenter',centers:[0,1]},observations:[{position:4,role:'robber'},{position:5,role:'troublemaker'}]});
const options=(v,claims)=>coverOptions(v,reviewClaims(v,claims));
test('one-night classic: do not claim a role seen in center or exhausted by claims',()=>{
 const claims=[claim('A','villager'),claim('B','villager'),seer];
 assert.deepEqual(options(view,claims),[]);
 assert.equal(choosePlausibleCover(view,reviewClaims(view,claims),{},rand(1)),null);
});
test('known wolf ally public cover consumes inventory; prefer complementary role',()=>{
 const candidates=options(view,[claim('A','villager'),claim('B','seer')]);
 assert.equal(candidates[0].allyDuplicate,false);
 assert.notEqual(candidates[0].role,'villager');
 assert.equal(candidates.find(c=>c.role==='villager').remaining,1);
});
test('two public reports of the same center position do not consume two copies',()=>{
 const c=claim('C','seer',{action:{type:'seerCenter',centers:[0,1]},observations:[{position:4,role:'villager'}]});
 const lone={...view,observations:[{position:4,role:'villager'}]};
 const village=options(lone,[c]).find(x=>x.role==='villager');
 assert.equal(village.remaining,1);
});
test('known center cards prevent contradictory lone wolf cover',()=>{
 const lone={...view,observations:[{position:5,role:'troublemaker'}]};
 assert.ok(!options(lone,[]).some(c=>c.role==='troublemaker'));
});
test('unsubstantiated seer observations do not exhaust a cover',()=>{
 const invalid=claim('C','seer',{observations:[{position:5,role:'troublemaker'}]});
 assert.ok(options(view,[invalid]).some(c=>c.role==='troublemaker'));
});
test('seer accusation backed by a valid action prevents incompatible role claim',()=>{
 const c=claim('C','seer',{action:{type:'seerPlayer',target:'D'},observations:[{position:3,role:'werewolf'}]});
 assert.deepEqual(options(view,[c]),[]);
});
test('no viable bluff produces a neutral hold without revealing role or internal intent',()=>{
 const claims=[claim('A','villager'),claim('B','villager'),seer];
 // With two original wolves identified and no exchange roles dealt, this seed selects wolf-cover.
 const agent=createDiscussionAgent({viewer:'D',matchId:'m',rng:rand(2),samples:96});
 const result=agent.speak({view,claims,matchId:'m',round:0});
 assert.equal(result.type,'hold');
 assert.ok(!Object.hasOwn(result,'claim'));
 assert.ok(!Object.hasOwn(result,'intent'));
});
test('support only for a public cover that fits the claimed inventory and observations',async()=>{
 const {publiclyCompatibleClaim}=await import('./cover.mjs');
 const plausible=reviewClaims(view,[claim('A','villager'),seer]);
 assert.equal(publiclyCompatibleClaim(view,plausible,plausible.claims[0]),true);
 const contradicted=reviewClaims(view,[claim('A','troublemaker'),seer]);
 assert.equal(publiclyCompatibleClaim(view,contradicted,contradicted.claims[0]),false);
 const overlap=reviewClaims(view,[claim('A','villager'),claim('B','villager'),seer]);
 assert.equal(publiclyCompatibleClaim(view,overlap,overlap.claims[0],claim('D','villager')),false);
});
