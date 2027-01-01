// Atomic metadata update; caller must establish host membership and waiting phase.
export function applyRoomSettings(room,data){
 const {visibility,name}=data;
 if(visibility!=='public'&&visibility!=='private')throw Error('Invalid visibility');
 if(typeof name!=='string'||name.length>40||/[\x00-\x1f\x7f]/.test(name))throw Error('Invalid room name');
 room.visibility=visibility;room.roomName=name.trim();
}
