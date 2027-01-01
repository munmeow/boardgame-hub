import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewClaims} from './claims.mjs';
import {createSocialAccumulator,capKnownFalseClaims,socialProfiles,protectWolfPartner} from './social-reasoning.mjs';
import {estimateBeliefs,rand} from './reasoning.mjs';
import {createDiscussionAgent} from './discussion.mjs';
import {coordinateWolfVote} from './voting.mjs';
import {personality} from './personalities.mjs';

const players=['A','B','C','D'].map(id=>({id,name:id}));
const deck=['werewolf','werewolf','seer','robber','troublemaker','villager','villager'];
const view={viewer:'A',players,deck,phase:'discussion',canAct:true,originalRole:'werewolf',observations:[{position:1,role:'werewolf'}]};
const bluff={speaker:'B',role:'seer',action:{type:'seerPlayer',target:'A'},observations:[{position:0,role:'werewolf'}]};

test('false claim fit and current same-faction estimate are independent',()=>{
 const reviewed=reviewClaims(view,[bluff]);
 const adjusted=capKnownFalseClaims(view,reviewed.claims);
 assert.equal(adjusted[0].reliability,0.35);
 const posterior=createSocialAccumulator(view,adjusted);
 const base={original:['werewolf','werewolf','seer','villager','robber','troublemaker','villager'],knowledge:[view.observations,[],[],[]],actions:[null,null,null,null]};
 posterior.add({...base,cards:[...base.original],weight:3});
 posterior.add({...base,cards:['werewolf','villager','seer','werewolf','robber','troublemaker','villager'],weight:1});
 const ally=posterior.finish(4)[1];
 assert.equal(ally.initialRoleKnown,'werewolf');assert.equal(ally.claimFit,0);
 assert.equal(ally.sameFaction,0.75);assert.equal(ally.wolfPartnerGivenOwnWolf,0.75);
 assert.equal(ally.faction.village,0.25);
 assert.equal(posterior.finish(4)[2].claimFit,null,'missing claims are unknown, not lying');
});
test('sampler pins privately observed initial wolf regardless of false role claim',()=>{
 const b=estimateBeliefs(view,null,rand(28),{advanced:true,samples:64,claims:[bluff]});
 assert.equal(b.fallback,false);assert.equal(b.beforeWolf[1],1);
 assert.equal(b.social[1].claimFit,0);assert.equal(b.social[1].initialAlly,true);
 for(const row of b.social){
  assert.ok(row.sameFaction>=0&&row.sameFaction<=1);
  assert.ok(Math.abs(Object.values(row.faction).reduce((a,x)=>a+x,0)-1)<1e-8);
 }
});
test('public pressure is a possible probe, not proof that the speaker is an opponent',()=>{
 const review=reviewClaims(view,[bluff]);
 const beliefs={social:[null,{claimFit:0,sameFaction:0.85,wolfPartnerGivenOwnWolf:0.85}]};
 const p=socialProfiles(view,beliefs,review,[],'m',{speaker:'A',role:'villager'})[1];
 assert.equal(p.possibleProbe,true);assert.equal(p.disputedClaim,true);assert.equal(p.sameFaction,0.85);
 assert.equal(protectWolfPartner(p),true);
 assert.equal(protectWolfPartner({...p,wolfPartnerGivenOwnWolf:0.1}),false,'later swaps can invalidate old alliance');
});
test('pressure question emits public wording only and never reveals private ally identity or posterior',()=>{
 const agent=createDiscussionAgent({viewer:'A',matchId:'m',rng:rand(42),samples:32,adaptive:true});
 const first=agent.speak({view,memory:null,matchId:'m',round:0,claims:[]});
 assert.equal(first.type,'claim');
 const second=agent.speak({view,memory:null,matchId:'m',round:1,claims:[first.claim,bluff],history:[{...first,round:0,matchId:'m'}]});
 assert.equal(second.type,'question');assert.equal(second.topic,'timing-check');assert.equal(second.target,'B');
 assert.ok(!Object.hasOwn(second,'social'));assert.ok(!Object.hasOwn(second,'beliefs'));
 assert.doesNotMatch(second.text.vi,/đồng đội|cùng phe/);
});
test('known initial partner cannot coordinate a ballot if joint final-faction confidence is low',()=>{
 const result={fallback:false,plannedTarget:'C',action:{type:'vote',target:'C'},ownDistribution:{werewolf:0.8,villager:0.2},afterWolf:[0.8,0.9,0.2,0.2],utilities:[null,0.1,0.69,0.67],
  social:[{}, {wolfPartnerGivenOwnWolf:0.2},{wolfPartnerGivenOwnWolf:0.1},{wolfPartnerGivenOwnWolf:0.1}]};
 const suggestions=[{speaker:'B',target:'D',weight:0.8}];
 assert.equal(coordinateWolfVote(view,result,suggestions,personality('cooperative')).plannedTarget,'C');
 const confident={...result,social:[{}, {wolfPartnerGivenOwnWolf:0.8},...result.social.slice(2)]};
 assert.equal(coordinateWolfVote(view,confident,suggestions,personality('cooperative')).plannedTarget,'D');
});
