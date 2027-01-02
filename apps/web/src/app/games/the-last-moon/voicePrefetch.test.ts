import {describe,expect,it} from 'vitest';
import type {Role} from '@boardgame-hub/the-last-moon';
import {nextRecordedClips} from './voicePrefetch';

describe('public recorded narration prefetch',()=>{
 const deck:Role[]=['villager','seer','werewolf','werewolf','hunter'];
 it('uses the public engine schedule instead of deal order or absent roles',()=>{
  expect(nextRecordedClips(deck,0,'intro','batdaudem4')).toEqual(['masoithucday','masoidingu']);
 });
 it('keeps the same bounded lookahead throughout wake and action',()=>{
  const expected=['masoidingu','tientrithucday'];
  expect(nextRecordedClips(deck,0,'wake','masoithucday')).toEqual(expected);
  expect(nextRecordedClips(deck,0,'action',null)).toEqual(expected);
 });
 it('never prefetches the active recording or unknown dawn variant',()=>{
  expect(nextRecordedClips(deck,0,'sleep','masoidingu')).toEqual(['tientrithucday']);
  expect(nextRecordedClips(deck,1,'action',null)).toEqual(['tientridingu']);
  expect(nextRecordedClips(deck,1,'sleep','tientridingu')).toEqual([]);
  expect(nextRecordedClips(deck,1,'dawn','ketthucdem2')).toEqual([]);
  expect(nextRecordedClips(deck,0,'wake','masoidingu')).toEqual(['tientrithucday']);
 });
 it('does nothing outside a valid public night slot',()=>{
  expect(nextRecordedClips(deck,-1,'intro')).toEqual([]);
  expect(nextRecordedClips(deck,2,'wake')).toEqual([]);
  expect(nextRecordedClips(deck,0,undefined)).toEqual([]);
  expect(nextRecordedClips([],0,'intro')).toEqual([]);
 });
});
