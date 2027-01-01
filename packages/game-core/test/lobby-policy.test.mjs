import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lobbyReadiness,lobbyPolicyFor} from '../dist/index.js';
const h={id:'h',connected:true,ready:false},g={id:'g',connected:true,ready:true},b={id:'b',bot:true,connected:false,ready:false};
test('host exempt, bot automatic, real guests must be connected and ready',()=>{
 assert.equal(lobbyReadiness([h,g,b],'h',3,10).canStart,true);
 assert.equal(lobbyReadiness([h,{...g,ready:false},b],'h',3,10).canStart,false);
 assert.equal(lobbyReadiness([h,{...g,connected:false},b],'h',3,10).canStart,false);
 assert.equal(lobbyReadiness([{...h,connected:false},g,b],'h',3,10).canStart,false);
});
test('capacity, host membership and role are checked independently from game setup',()=>{
 assert.equal(lobbyReadiness([h,g],'h',3,10).canStart,false);
 assert.equal(lobbyReadiness([h,g,b],'h',2,2).canStart,false);
 assert.equal(lobbyReadiness([g,b],'h',2,4).canStart,false);
 assert.equal(lobbyPolicyFor([h,g],'h','h',2,4).isHost,true);
 assert.equal(lobbyPolicyFor([h,g],'h','g',2,4).isHost,false);
 assert.equal(lobbyPolicyFor([],'','',2,4).isHost,false);
});
