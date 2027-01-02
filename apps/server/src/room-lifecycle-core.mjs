import {lobbyReadiness} from '../../../packages/game-core/dist/index.js';
import {roomMember,assertRoomHost,nextConnectedHost,publicLobbyRooms} from './room-lifecycle-policy.mjs';

// Shared contract; adapters retain game transitions, wire and snapshot formats.
export class RoomLifecycle {
  constructor(fields){this.lifecycleFields=fields;}
  member(room,socket){return roomMember(room,socket,this.lifecycleFields);}
  authorizeHost(room,member){assertRoomHost(room,member,this.lifecycleFields);}
  connectedHost(room){return nextConnectedHost(room,this.lifecycleFields);}
  publicLobby(capacity,sort){return publicLobbyRooms(this.rooms.values(),capacity,this.lifecycleFields,sort);}
  readiness(room,min,max){
    const f=this.lifecycleFields;
    return lobbyReadiness(room.members.map(m=>({id:m.id,bot:f.bot(m),connected:!!f.socket(m),ready:m.ready})),f.host(room),min,max);
  }
  findSession(room,token){return typeof token==='string' ? room.members.find(m=>!this.lifecycleFields.bot(m)&&m.token===token) : undefined;}
}
