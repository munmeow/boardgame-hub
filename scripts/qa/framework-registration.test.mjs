import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateGameRegistration, validatePublicDirectoryRegistration} from './framework-registration.mjs';

const id = 'original-starter';
const local = {id,localRoute:'#/games/original-starter',hubTools:{local:true,online:false}};
const online = {id,onlineRoute:'#/games/original-starter/online',hubTools:{local:false,online:true},onlineConfig:{}};
const manifest = {id,framework:'v5',status:'integrated',local:true,online:false,ai:false,releaseApproved:false};
function fixture(overrides = {}, missing = '') {
  return path => {
    if (path === missing) throw new Error('Missing ' + path);
    if (path === `packages/${id}/framework-integration.json`) return JSON.stringify({...manifest,...overrides});
    if (path.startsWith('docs/')) return '# Project document';
    throw new Error('Unexpected ' + path);
  };
}
test('integrated local/online-only previews and existing games are accepted', () => {
  validateGameRegistration([local], fixture());
  validateGameRegistration([online], fixture({local:false,online:true}));
  validateGameRegistration([{id:'mosaic'}], () => {throw new Error('legacy read');});
});
test('drafts, incorrect mode flags, missing documents and unapproved production are rejected', () => {
  assert.throws(() => validateGameRegistration([local], fixture({status:'draft'})), /draft/);
  assert.throws(() => validateGameRegistration([local], fixture({local:false,online:true})), /Local route/);
  assert.throws(() => validateGameRegistration([local], fixture({ai:'false'})), /boolean ai/);
  assert.throws(() => validateGameRegistration([local], fixture({},'docs/original-starter-assets.md')), /Missing/);
  assert.throws(() => validateGameRegistration([local], fixture(), {requireReleaseApproval:true}), /release approval/);
  validateGameRegistration([local], fixture({releaseApproved:true}), {requireReleaseApproval:true});
});
test('public directory registration exactly matches online games, regardless of local-only entries', () => {
  const source = "registerPublicRoomDirectory(app,origins,{\n 'original-starter':()=>store.listPublic(),\n});";
  validatePublicDirectoryRegistration([online,{id:'local-only'}],source);
  assert.throws(() => validatePublicDirectoryRegistration([online],source.replace('original-starter','wrong-game')), /providers/);
  assert.throws(() => validatePublicDirectoryRegistration([],source), /providers/);
});
