import {createRoomRequestBinder} from './room-request-binder.mjs';

// One canonical namespace/event/ACK contract; operation hooks retain game policies.
function registerConnection(ns,key,store,binderOptions,configure) {
  ns.on('connection',socket=>{
    const bind=createRoomRequestBinder(socket,binderOptions??{now:()=>store.now()});
    const handle=(event,fn)=>bind(key+':'+event,fn);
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

export function registerSeatSocket(ns,key,store,{publish,onEnter = ()=>{},binderOptions,operations,extraActions={}}={}) {
  registerConnection(ns,key,store,binderOptions,({socket,handle,current:lookup,replace})=>{
    const policy=operations?.({socket,replace})??{};
    const entryReply=(r,m)=>({room:store.view(r,m),id:m.id,token:m.token});
    const enter=(r,m)=>{
      if(policy.beforeEnter)policy.beforeEnter(r,m);
      else store.expire(r);
      onEnter(r);publish(r);
      return entryReply(r,m);
    };
    const current=d=>lookup(d.code);
    const ensureFree=policy.ensureFree??(()=>{
      if([...store.rooms.values()].some(r=>r.members.some(m=>m.socket===socket.id)))throw Error('Leave current room first');
    });
    const create=policy.create??(d=>store.create(d.name,socket.id,d.visibility,d.turnSeconds));
    const join=policy.join??(d=>{const r=store.get(d.code);return {r,m:store.join(r,d.name,socket.id)};});
    const resume=policy.resume??((r,d)=>store.resume(r,d.token,socket.id));
    const attached=policy.attached??((r,d)=>r.members.find(m=>!m.bot&&!m.left&&m.socket===socket.id&&m.token===d.token));
    handle('create',d=>{ensureFree();const {r,m}=create(d);return enter(r,m);});
    handle('list',()=>({rooms:policy.list?policy.list():store.listPublic()}));
    handle('join',d=>{ensureFree();const {r,m}=join(d);return enter(r,m);});
    handle('resume',d=>{
      const r=store.get(d.code);
      // A lost resume ACK must not invalidate an already attached seat.
      const member=attached(r,d);
      if(member&&typeof d.token==='string')return entryReply(r,member);
      ensureFree();
      const {m,previous}=resume(r,d);
      if(policy.replacePrevious)policy.replacePrevious(previous,r);
      else replace(previous,key+':replaced');
      return enter(r,m);
    });
    // Read-only, member-scoped state repair; never expose another seat's hand.
    handle('sync',d=>{
      const [r,m]=current(d);
      if(!policy.alwaysSnapshot&&r.match===d.match&&(store.revisionFor?.(r,m)??r.revision)===d.revision&&!store.shouldRefreshSnapshot?.(r,m))return {unchanged:true};
      return {room:store.view(r,m)};
    });
    const reserved=['create','list','join','resume','sync','leave'];
    for(const event of Object.keys(policy.actions??{}))if(reserved.includes(event))throw Error('Duplicate seat event: '+event);
    const handlers={
      settings:(r,m,d)=>store.settings(r,m,d),ready:(r,m,d)=>store.ready(r,m,d.ready),bot:(r,m,d)=>store.addBot(r,m,d.level),
      remove:(r,m,d)=>store.remove(r,m,d.id),start:(r,m)=>store.start(r,m),
      rematch:(r,m)=>store.rematch(r,m),action:(r,m,d)=>{if(store.timedOut(r,m))throw Error('Turn expired. A bot will finish this turn');store.act(r,m,d.revision,d.action,d.match);},
      ...policy.actions,
    };
    for(const [event,fn] of Object.entries(handlers))handle(event,d=>{
      const [r,m]=current(d),before=r.revision;
      let result;
      try {result=fn(r,m,d);}
      catch(error){
        if(!policy.skipPublishOnError&&r.revision!==before)publish(r);
        throw error;
      }
      // A game may emit a kicked-seat notice before publishing its snapshot.
      policy.beforePublish?.(event,r,m,result);
      if(policy.alwaysPublish||!store.revisionFor||r.revision!==before)publish(r);
      return {room:store.view(r,m)};
    });
    handle('leave',d=>{
      const [r,m]=current(d);
      const result=policy.leave?policy.leave(r,m,d):(store.disconnect(r,m,true),undefined);
      if(result!==false)publish(r);
      return {};
    });
    for(const [event,action] of Object.entries(extraActions)){
      if(Object.hasOwn(handlers,event)||reserved.includes(event))throw Error('Duplicate seat event: '+event);
      handle(event,d=>{const [r,m]=current(d);if(action(r,m,d)!==false)publish(r);return {room:store.view(r,m)};});
    }
    return policy.disconnect??(()=>{
      for(const r of store.rooms.values()){
        const m=r.members.find(m=>m.socket===socket.id);
        if(m){store.disconnect(r,m);publish(r);}
      }
    });
  });
}
