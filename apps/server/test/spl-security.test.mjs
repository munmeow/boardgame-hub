import test from 'node:test';
import assert from 'node:assert/strict';
import {validRequest,RequestLimits,publicError} from '../src/spl-security.mjs';
test('malformed requests and credentials rejected',()=>{
 for(const value of [null,[],true,'hello',42])assert.equal(validRequest('spl:create',value),false);
 assert.equal(validRequest('spl:create',{name:'Alice'}),true);
 assert.equal(validRequest('spl:resume',{code:'AABBCCDD',token:'a'.repeat(64)}),true);
 assert.equal(validRequest('spl:resume',{code:'AABBCCDD',token:'bad'}),false);
 assert.equal(validRequest('spl:ready',{code:'AABBCCDD',ready:'true'}),false);
});
test('action schema rejects malformed rank and stale-shaped version',()=>{
 const d={code:'AABBCCDD',match:1,revision:0,action:{type:'PLAY',cardId:'salt-1-1',claim:{number:1,flavor:'salt'}}};
 assert.equal(validRequest('spl:action',d),true);
 assert.equal(validRequest('spl:action',{...d,match:undefined,matchId:1}),false);
 assert.equal(validRequest('spl:challenge:begin',{code:d.code,match:d.match,revision:d.revision}),true);
 assert.equal(validRequest('spl:act',d),false);
 assert.equal(validRequest('spl:action',{...d,code:undefined}),false);
 assert.equal(validRequest('spl:action',{...d,revision:'0'}),false);
 assert.equal(validRequest('spl:action',{...d,action:{...d.action,claim:{number:11,flavor:'salt'}}}),false);
});
test('shared limits persist across requests and expire',()=>{
 const l=new RequestLimits();assert.equal(l.allow('ip:a',2,1000,0),true);assert.equal(l.allow('ip:a',2,1000,1),true);assert.equal(l.allow('ip:a',2,1000,2),false);l.sweep(1000);assert.equal(l.buckets.size,0);assert.equal(l.allow('ip:a',2,1000,1000),true);
});
test('internal errors are not exposed',()=>{assert.equal(publicError(new Error('secret path')), 'Request failed');assert.equal(publicError(new Error('Host only')),'Host only');});
