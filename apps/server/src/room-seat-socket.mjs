import {createRoomRequestBinder} from './room-request-binder.mjs';
// One connection/request lifecycle, with explicit opt-in wire mappings for existing clients.
// New games use the canonical handler set below; existing wire mappings preserve ACK shapes.
function registerConnection(ns,key,store,wire,configure) {
  ns.on('connection',socket=>{
    const binderOptions=wire?.binderOptions??{now:()=>store.now()};
    const bind=createRoomRequestBinder(socket,binderOptions);
    const handle=(event,fn)=>bind(wire?.eventName?.(event)??key+':'+event,fn);
    const current=(code)=>{const room=store.get(code);return [room,store.member(room,socket.id)];};
    const replace=(previous,event,{payload,disconnect=true,before}={})=>{
      if(!previous||previous===socket.id)return;
      const old=ns.sockets.get(previous);
      if(!old)return;
      before?.(old);
      if(payload===undefined)old.emit(event);else old.emit(event,payload);
      old.disconnect(disconnect);
    };
    const onDisconnect=configure({socket,handle,current,replace});
    if(onDisconnect)socket.on('disconnect',onDisconnect);
  });
}

/** Every recipient receives its own authoritative projection, never the full room. */
export function publishSeatViews(ns,key,store,room){
 for(const member of room.members){
  if(!member.socket)continue;
  ns.sockets.get(member.socket)?.emit(key+':state',store.view(room,member));
 }
}

export function registerSeatSocket(ns,key,store,{publish,onEnter = ()=>{},wire,extraActions={}}={}) {
  if(wire)return registerConnection(ns,key,store,wire,wire.configure);
  registerConnection(ns,key,store,null,({socket,handle,current:lookup,replace})=>{
    const enter=(r,m)=>{
      store.expire(r); onEnter(r);
      publish(r);
      return {room:store.view(r,m),id:m.id,token:m.token};
    };
    const current=d=>lookup(d.code);
    const ensureFree=()=>{
      if([...store.rooms.values()].some(r=>r.members.some(m=>m.socket===socket.id))) throw Error('Leave current room first');
    };
    handle('create',d=>{ensureFree();const {r,m}=store.create(d.name,socket.id,d.visibility,d.turnSeconds);return enter(r,m);});
    handle('list',()=>({rooms:store.listPublic()}));
    handle('join',d=>{ensureFree();const r=store.get(d.code);return enter(r,store.join(r,d.name,socket.id));});
    handle('resume',d=>{
      const r=store.get(d.code);
      // A lost resume ACK must not invalidate an already attached seat.
      const attached=r.members.find(m=>!m.bot&&!m.left&&m.socket===socket.id&&m.token===d.token);
      if(attached&&typeof d.token==='string') return {room:store.view(r,attached),id:attached.id,token:attached.token};
      ensureFree();
      const {m,previous}=store.resume(r,d.token,socket.id);
      replace(previous,key+':replaced');
      return enter(r,m);
    });
    // Read-only, member-scoped state repair; never expose another seat's hand.
    handle('sync',d=>{
      const [r,m]=current(d);
      if(r.match===d.match&&(store.revisionFor?.(r,m)??r.revision)===d.revision&&!store.shouldRefreshSnapshot?.(r,m))return {unchanged:true};
      return {room:store.view(r,m)};
    });
    const handlers={
      settings:(r,m,d)=>store.settings(r,m,d),ready:(r,m,d)=>store.ready(r,m,d.ready),bot:(r,m,d)=>store.addBot(r,m,d.level),
      remove:(r,m,d)=>store.remove(r,m,d.id),start:(r,m)=>store.start(r,m),
      rematch:(r,m)=>store.rematch(r,m),action:(r,m,d)=>{if(store.timedOut(r,m))throw Error('Turn expired. A bot will finish this turn');store.act(r,m,d.revision,d.action,d.match);},
    };
    for(const [event,fn] of Object.entries(handlers)) handle(event,d=>{
      const [r,m]=current(d);
      const before=r.revision;
      try { fn(r,m,d); }
      catch(error) {
        // An expiry may have advanced the room while rejecting a stale action.
        if(r.revision!==before)publish(r);
        throw error;
      }
      if(!store.revisionFor||r.revision!==before)publish(r);
      return {room:store.view(r,m)};
    });
    handle('leave',d=>{const [r,m]=current(d);store.disconnect(r,m,true);publish(r); return {};});
    for(const [event,action] of Object.entries(extraActions)){
      if(Object.hasOwn(handlers,event)||['create','list','join','resume','sync','leave'].includes(event))throw Error('Duplicate seat event: '+event);
      handle(event,d=>{const [r,m]=current(d);if(action(r,m,d)!==false)publish(r);return {room:store.view(r,m)};});
    }
    return ()=>{
      for(const r of store.rooms.values()) {
        const m=r.members.find(m=>m.socket===socket.id);
        if(m){store.disconnect(r,m);publish(r);}
      }
    };
  });
}


