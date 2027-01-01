import {describe,it,expect} from 'vitest';
import {directorySources,parseDirectory,directoryRoomRoute} from './publicRoomDirectoryModel';
describe('public directory',()=>{
 it('uses one request per distinct configured server',()=>{
  expect(directorySources('https://example.com/','https://example.com')).toHaveLength(1);
  expect(directorySources('https://example.com','https://gem.example.com')).toHaveLength(2);
  expect(directorySources('','')).toEqual([]);
 });
 it('keeps same codes separate across games and skips invalid or full rooms',()=>{
  const data=parseDirectory({games:[
   {gameId:'abyss-relay',rooms:[{code:'ABC123',seats:2,maxSeats:6},{code:'ABC123',seats:1,maxSeats:6},{code:'DEF123',seats:6,maxSeats:6}]},
   {gameId:'the-last-moon',rooms:[{code:'ABC123',seats:3,maxSeats:10}]},
  ]},['abyss-relay','the-last-moon','mosaic']);
  expect(data).toHaveLength(2);
  expect(data.flatMap(game=>game.rooms).map(directoryRoomRoute)).toEqual(['#/rooms/ABC123','#/games/the-last-moon/online/ABC123']);
 });
});

it('rejects codes of the wrong registered length',()=>{expect(parseDirectory({games:[{gameId:'mosaic',rooms:[{code:'ABC123',seats:1,maxSeats:4},{code:'ABC12345',seats:1,maxSeats:4}]}]},['mosaic'])[0].rooms.map(r=>r.code)).toEqual(['ABC12345']);});
