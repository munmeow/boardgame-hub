// Stateless policy shared by all room stores. Wire and snapshot shapes stay intact.
export const seatFields = {socket: m=>m.socket, bot: m=>m.bot, host: r=>r.host, started: r=>r.game};
export const splFields = {...seatFields, started: r=>r.state};
export const abyssFields = {socket: m=>m.socketId, bot: m=>m.isBot, host: r=>r.hostId, started: r=>r.state};
export function connectedHuman(member,fields){return !fields.bot(member)&&!!fields.socket(member);}
export function roomMember(room,socket,fields){
 const member=room.members.find(m=>connectedHuman(m,fields)&&fields.socket(m)===socket);
 if(!member)throw Error('Not a room member');
 return member;
}
export function assertRoomHost(room,member,fields){
 if(fields.host(room)!==member.id)throw Error('Host only');
}
export function nextConnectedHost(room,fields){
 return room.members.find(m=>!m.left&&connectedHuman(m,fields));
}
export function publicLobbyRooms(rooms,capacity,fields,sort){
 const open=[...rooms].filter(r=>r.visibility==='public'&&!fields.started(r)&&r.members.length<capacity&&r.members.some(m=>connectedHuman(m,fields)));
 if(sort)open.sort(sort);
 return open.map(r=>({code:r.code,seats:r.members.length,...(r.roomName?{name:r.roomName}:{})}));
}
