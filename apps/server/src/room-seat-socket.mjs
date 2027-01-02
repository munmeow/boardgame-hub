import {createRoomRequestBinder} from './room-request-binder.mjs';

// Single connection lifecycle. Existing wire maps translate operations and ACK formats,
// never register an independent set of socket event handlers.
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
  registerConnection(ns,key,store,wire,({socket,handle,current:lookup,replace})=>{
    const adapter=wire?.adapt?.({socket,replace})??{};
    const entryReply=adapter.entryReply??((r,m)=>({room:store.view(r,m),id:m.id,token:m.token}));
    const enter=(r,m)=>{
      if(adapter.beforeEnter)adapter.beforeEnter(r,m);
      else store.expire(r);
      onEnter(r);publish(r);
      return entryReply(r,m);
    };
    const current=d=>lookup(adapter.currentCode?adapter.currentCode(d):d.code);
    const ensureFree=adapter.ensureFree??(()=>{
      if([...store.rooms.values()].some(r=>r.members.some(m=>m.socket===socket.id)))throw Error('Leave current room first');
    });
    const create=adapter.create??(d=>store.create(d.name,socket.id,d.visibility,d.turnSeconds));
    const join=adapter.join??(d=>{const r=store.get(d.code);return {r,m:store.join(r,d.name,socket.id)};});
    const resume=adapter.resume??((r,d)=>store.resume(r,d.token,socket.id));
    const attached=adapter.attached??((r,d)=>r.members.find(m=>!m.bot&&!m.left&&m.socket===socket.id&&m.token===d.token));
    handle('create',d=>{ensureFree();const {r,m}=create(d);return enter(r,m);});
    handle('list',()=>({rooms:adapter.list?adapter.list():store.listPublic()}));
    handle('join',d=>{ensureFree();const {r,m}=join(d);return enter(r,m);});
    handle('resume',d=>{
      const r=store.get(d.code);
      // A lost resume ACK must not invalidate an already attached seat.
      const member=attached(r,d);
      if(member&&typeof d.token==='string')return entryReply(r,member);
      ensureFree();
      const {m,previous}=resume(r,d);
      if(adapter.replacePrevious)adapter.replacePrevious(previous,r);
      else replace(previous,key+':replaced');
      return enter(r,m);
    });
    // Read-only, member-scoped state repair; never expose another seat's hand.
    handle('sync',d=>{
      const [r,m]=current(d);
      if(!adapter.alwaysSnapshot&&r.match===d.match&&(store.revisionFor?.(r,m)??r.revision)===d.revision&&!store.shouldRefreshSnapshot?.(r,m))return {unchanged:true};
      return {room:store.view(r,m)};
    });
    const handlers={
      settings:(r,m,d)=>store.settings(r,m,d),ready:(r,m,d)=>store.ready(r,m,d.ready),bot:(r,m,d)=>store.addBot(r,m,d.level),
      remove:(r,m,d)=>store.remove(r,m,d.id),start:(r,m)=>store.start(r,m),
      rematch:(r,m)=>store.rematch(r,m),action:(r,m,d)=>{if(store.timedOut(r,m))throw Error('Turn expired. A bot will finish this turn');store.act(r,m,d.revision,d.action,d.match);},
      ...adapter.actions,
    };
    for(const [event,fn] of Object.entries(handlers))handle(event,d=>{
      const [r,m]=current(d),before=r.revision;
      let result;
      try {result=fn(r,m,d);}
      catch(error){
        if(!adapter.skipPublishOnError&&r.revision!==before)publish(r);
        throw error;
      }
      // Existing wire maps may emit a committed-action or kicked notice before the snapshot.
      const prepared=adapter.beforePublish?.(event,r,m,result);
      if(adapter.alwaysPublish||!store.revisionFor||r.revision!==before)publish(r);
      return prepared??(adapter.mutationReply?adapter.mutationReply(event,r,m,result):{room:store.view(r,m)});
    });
    handle('leave',d=>{
      const [r,m]=current(d);
      const result=adapter.leave?adapter.leave(r,m,d):(store.disconnect(r,m,true),undefined);
      if(result!==false)publish(r);
      return {};
    });
    for(const [event,action] of Object.entries(extraActions)){
      if(Object.hasOwn(handlers,event)||['create','list','join','resume','sync','leave'].includes(event))throw Error('Duplicate seat event: '+event);
      handle(event,d=>{const [r,m]=current(d);if(action(r,m,d)!==false)publish(r);return {room:store.view(r,m)};});
    }
    return adapter.disconnect??(()=>{
      for(const r of store.rooms.values()){
        const m=r.members.find(m=>m.socket===socket.id);
        if(m){store.disconnect(r,m);publish(r);}
      }
    });
  });
}
