import test from 'node:test';
import assert from 'node:assert/strict';
import {SplRooms} from '../src/spl-rooms.mjs';
import {validRequest} from '../src/spl-security.mjs';
test('public listing hides private, full, started and disconnected rooms',()=>{
 const s=new SplRooms();s.create('Private','p');const {r,m}=s.create('Public','a','public');
 assert.deepEqual(s.listPublic(),[{code:r.code,seats:1}]);assert.equal(s.view(r,m).visibility,'public');
 const b=s.add(r,'B','b');assert.deepEqual(s.listPublic(),[{code:r.code,seats:2}]);b.ready=true;s.start(r,m);assert.deepEqual(s.listPublic(),[]);
 const x=s.create('Other','x','public');for(let i=0;i<5;i++)s.bot(x.r,x.m,'easy');assert.deepEqual(s.listPublic(),[]);
 s.remove(x.r,x.m,x.r.members[1].id);assert.equal(s.listPublic().length,1);s.disconnect(x.r,x.m);assert.deepEqual(s.listPublic(),[]);
});
test('visibility validation and public list payload',()=>{assert.equal(validRequest('spl:create',{name:'A',visibility:'public'}),true);assert.equal(validRequest('spl:create',{name:'A',visibility:'secret'}),false);assert.equal(validRequest('spl:list',{}),true);});
