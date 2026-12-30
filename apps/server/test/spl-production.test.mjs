import test from 'node:test';
import assert from 'node:assert/strict';
import {SplRooms} from '../src/spl-rooms.mjs';
import {legalClaims,recordStats,applyAction,setupGame} from '@boardgame-hub/salt-pepper-lime';
function setup(){const s=new SplRooms();const {r,m}=s.create('A','a','private',30);s.bot(r,m,'expert');s.start(r,m);return {s,r,m,b:r.members[1]};}
test('server bot sees public reveal history, clients do not',()=>{
 const {s,r,m,b}=setup();
 s.act(r,m.id,0,{type:'PLAY',cardId:r.state.players[0].hand[0].id,claim:legalClaims()[0]},r.availableAt);
 s.botPolicy=(v)=>{assert.equal(v.publicReveals.length,0);return {type:'CHALLENGE',aspect:'number'}};
 assert.equal(s.auto(r,b,s.autoAt(r,b)),true);
 assert.equal(r.state.publicReveals.length,1);
 const actor=r.members.find(x=>x.id===(r.state.window?r.state.window.candidates[r.state.window.index]:r.state.players[r.state.turn].id));
 let observed=false;
 s.botPolicy=(v)=>{observed=v.publicReveals.length===1;return {type:'DRAW'}};
 assert.equal(s.auto(r,actor,s.autoAt(r,actor)),true);
 assert.equal(observed,true);
 assert.equal('publicReveals' in s.view(r,m).game,false);
});
test('throwing bot falls back to allow or draw without stalling',()=>{
 const {s,r,m,b}=setup();s.act(r,m.id,0,{type:'PLAY',cardId:r.state.players[0].hand[0].id,claim:legalClaims()[0]},r.availableAt);
 s.botPolicy=()=>{throw Error('test failure')};
 assert.equal(s.auto(r,b,s.autoAt(r,b)),true);assert.equal(r.state.version,2);
 assert.equal(s.auto(r,b,s.autoAt(r,b)),true);assert.equal(r.state.version,3);
});
test('invalid policy action falls back safely',()=>{
 const {s,r,m,b}=setup();s.act(r,m.id,0,{type:'PLAY',cardId:r.state.players[0].hand[0].id,claim:legalClaims()[0]},r.availableAt);
 s.botPolicy=()=>({type:'PLAY',cardId:'missing',claim:legalClaims()[0]});
 assert.equal(s.auto(r,b,s.autoAt(r,b)),true);assert.equal(r.state.version,2);
});
test('shared stats are immutable and count actual challenge outcome',()=>{
 const before=setupGame([{id:'a',name:'A'},{id:'b',name:'B'}]);const action={type:'PLAY',cardId:before.players[0].hand[0].id,claim:legalClaims()[0]};
 const after=applyAction(before,'a',action);const initial={};const st=recordStats(initial,before,'a',action,after);
 assert.deepEqual(initial,{});assert.equal(st.a.played,1);
 const ch={type:'CHALLENGE',aspect:'number'};const resolved=applyAction(after,'b',ch);const next=recordStats(st,after,'b',ch,resolved);
 assert.equal(next.b.won,Number(resolved.event.reveal.winner==='b'));assert.equal(st.b,undefined);
});
