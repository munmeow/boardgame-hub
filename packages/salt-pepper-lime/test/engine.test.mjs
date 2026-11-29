import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDeck,setupGame,worldEndRange,legalClaims,isLegalClaim,matchesClaim,applyAction,activePlayerId,results,viewFor,chooseBotAction} from '../dist/index.js';
const specs=n=>Array.from({length:n},(_,i)=>({id:String(i),name:`P${i+1}`}));
const start=(n=3)=>setupGame(specs(n),()=>.4);
const play=(s,claim={number:1,flavor:'salt'})=>applyAction(s,activePlayerId(s),{type:'PLAY',cardId:s.players[s.turn].hand[0].id,claim});
const allow=s=>applyAction(s,activePlayerId(s),{type:'ALLOW'});
const allAllow=s=>{while(s.phase==='challenge')s=allow(s);return s;};
function giveOne(s, id, card) { const p=s.players.find(p=>p.id===id); const existing=p.hand.find(c=>c.id===card.id); if(!existing){const i=s.deck.findIndex(c=>c.id===card.id);if(i>=0)s.deck.splice(i,1); else for(const q of s.players)q.hand=q.hand.filter(c=>c.id!==card.id);} s.deck.push(...p.hand.filter(c=>c.id!==card.id));p.hand=[card]; }
const salt1={id:'salt-1-1',kind:'standard',number:1,flavor:'salt'};
const lime1={id:'lime-1-1',kind:'standard',number:1,flavor:'lime'};
test('deck has exactly 100 distinct cards and correct copies',()=>{const d=createDeck();assert.equal(d.length,100);assert.equal(new Set(d.map(c=>c.id)).size,100);for(const f of ['salt','pepper','lime'])for(let n=1;n<=10;n++)assert.equal(d.filter(c=>c.kind==='standard'&&c.flavor===f&&c.number===n).length,3);for(const k of ['any-number','any-flavor'])assert.equal(d.filter(c=>c.kind===k).length,5);});
test('deal six, marker ranges inclusive for all player counts',()=>{for(let n=2;n<=6;n++)for(const r of [0,.99999]){const s=setupGame(specs(n),()=>r);assert(s.players.every(p=>p.hand.length===6));assert.equal(s.deck.length,101-n*6);const position=s.deck.findIndex(c=>c.kind==='world-end')+1;assert.equal(position,worldEndRange(n)[r===0?0:1]);}assert.deepEqual(worldEndRange(6),[61,65]);});
test('declarations use declared values, including wrap after ten',()=>{assert.equal(legalClaims().length,9);assert(!isLegalClaim({number:4,flavor:'salt'}));assert(isLegalClaim({number:10,flavor:'salt'},{number:9,flavor:'salt'}));assert(!isLegalClaim({number:10,flavor:'lime'},{number:9,flavor:'salt'}));assert.deepEqual(legalClaims({number:10,flavor:'lime'}).map(c=>c.number),[1,2,3]);});
test('wilds match only their own dimension',()=>{for(const a of ['number','flavor']){assert.equal(matchesClaim({id:'x',kind:'any-number'},{number:1,flavor:'salt'},a),a==='number');assert.equal(matchesClaim({id:'x',kind:'any-flavor'},{number:1,flavor:'salt'},a),a==='flavor');}});
test('sequential responses, no source response, next turn is next after source',()=>{const original=start(4);let s=play(original);assert.equal(original.players[0].hand.length,6);assert.equal(s.players[0].hand.length,5);assert.equal(activePlayerId(s),'1');assert.throws(()=>applyAction(s,'2',{type:'ALLOW'}));s=allow(s);assert.equal(activePlayerId(s),'2');s=allow(s);assert.equal(activePlayerId(s),'3');s=allow(s);assert.equal(s.phase,'turn');assert.equal(activePlayerId(s),'1');assert.equal(s.pile.length,1);});
test('challenge checks only selected aspect, awards pile and loser opens',()=>{let s=start();giveOne(s,'0',lime1);s=play(s);s=applyAction(s,'1',{type:'CHALLENGE',aspect:'flavor'});assert.equal(s.players[1].captured.length,1);assert.equal(s.players[0].hand.length,2);assert.equal(s.players[0].trophies,0);assert.equal(s.pile.length,0);assert.equal(activePlayerId(s),'0');});
test('last card auto warning, no challenge earns trophy and six cards',()=>{let s=start();giveOne(s,'0',salt1);s=play(s);assert(s.window.lastCard);s=allAllow(s);assert.equal(s.players[0].trophies,1);assert.equal(s.players[0].hand.length,6);assert.equal(s.pile.length,1);assert.equal(activePlayerId(s),'1');});
test('last card defended earns capture and trophy, loser draws two',()=>{let s=start();giveOne(s,'0',salt1);const before=s.players[1].hand.length;s=play(s);s=applyAction(s,'1',{type:'CHALLENGE',aspect:'number'});assert.equal(s.players[0].trophies,1);assert.equal(s.players[0].captured.length,1);assert.equal(s.players[0].hand.length,6);assert.equal(s.players[1].hand.length,before+2);assert.equal(activePlayerId(s),'1');});
test('second trophy wins immediately and third trophy ends on score',()=>{let s=start();giveOne(s,'0',salt1);s.players[0].trophies=1;s.trophiesLeft=2;s=allAllow(play(s));assert.equal(s.endReason,'two-trophies');assert.deepEqual(results(s).winners,['0']);assert.equal(s.players[0].hand.length,0);s=start();giveOne(s,'0',salt1);s.players[1].trophies=1;s.players[2].trophies=1;s.trophiesLeft=1;s=allAllow(play(s));assert.equal(s.endReason,'third-trophy');});
test('world end stops midway through penalty draw and marker is never drawn',()=>{let s=start();giveOne(s,'0',lime1);s=play(s);const index=s.deck.findIndex(c=>c.kind==='world-end');const marker=s.deck.splice(index,1)[0];s.deck.splice(1,0,marker);s=applyAction(s,'1',{type:'CHALLENGE',aspect:'flavor'});assert.equal(s.endReason,'world-end');assert.equal(s.players[0].hand.length,1);assert.equal(s.deck[0].kind,'world-end');});
test('illegal declaration draws one without playing',()=>{const s=play(start(),{number:10,flavor:'salt'});assert.equal(s.players[0].hand.length,7);assert.equal(s.pile.length,0);assert.equal(activePlayerId(s),'1');});
test('projection hides all opponent faces, pile faces and marker position',()=>{const s=play(start());const v=viewFor(s,'1');assert.equal(v.hand.length,6);assert(!('deck' in v));assert(!('pile' in v));assert(v.players.every(p=>!('hand' in p)));assert.equal(v.event.reveal,undefined);});
test('100 seeded bot games preserve cards, trophies and reach terminal state',()=>{for(let seed=1;seed<=100;seed++){let x=seed;const rng=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/2**32);let s=setupGame(specs(2+seed%5),rng);let i=0;while(s.phase!=='finished'&&i++<2000){const id=activePlayerId(s);s=applyAction(s,id,chooseBotAction(viewFor(s,id),rng));const ids=[...s.deck,...s.pile.map(e=>e.card),...s.players.flatMap(p=>[...p.hand,...p.captured])].map(c=>c.id);assert.equal(ids.length,101);assert.equal(new Set(ids).size,101);assert.equal(s.players.reduce((n,p)=>n+p.trophies,s.trophiesLeft),3);}assert.equal(s.phase,'finished');assert(results(s).winners.length>0);}});

test('nonadjacent challenger who loses opens next pile for every seat count and source seat',()=>{
  for(let n=2;n<=6;n++)for(let source=0;source<n;source++)for(let distance=1;distance<n;distance++){
    let s=setupGame(specs(n),()=>.4,source);
    const card=s.players[source].hand.find(c=>c.kind==='standard')??s.players[source].hand[0];
    const aspect=card.kind==='any-flavor'?'flavor':card.kind==='any-number'?'number':'flavor';
    const claim={number:1,flavor:card.kind==='standard'?card.flavor:'salt'};
    s=applyAction(s,String(source),{type:'PLAY',cardId:card.id,claim});
    for(let i=1;i<distance;i++)s=allow(s);
    const challenger=(source+distance)%n;
    const before=s.players[challenger].hand.length;
    s=applyAction(s,String(challenger),{type:'CHALLENGE',aspect});
    assert.equal(s.phase,'turn');assert.equal(activePlayerId(s),String(challenger));assert.equal(s.turn,challenger);
    assert.equal(s.players[challenger].hand.length,before+2);assert.equal(s.pile.length,0);
    assert.equal(s.event.reveal.nextPlayerId,String(challenger));assert.equal(s.event.reveal.penaltyDrawn,2);
  }
});
test('nonadjacent correct challenger makes original player open new pile',()=>{
  let s=start(5);giveOne(s,'0',lime1);s=play(s);s=allow(allow(s));
  s=applyAction(s,'3',{type:'CHALLENGE',aspect:'flavor'});
  assert.equal(activePlayerId(s),'0');assert.equal(s.event.reveal.nextPlayerId,'0');assert.equal(s.event.reveal.penaltyDrawn,2);
});
