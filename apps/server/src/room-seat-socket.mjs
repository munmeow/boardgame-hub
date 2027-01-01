// Shared transport for Rail, Mosaic and Gemstone with the established code/match/revision protocol.
export function registerSeatSocket(ns,key,store,{publish,onEnter = ()=>{}}) {
  ns.on('connection', socket=>{
    let count=0, windowStart=store.now();
    const handle=(event,fn)=>socket.on(key+':'+event,(data,ack)=>{
      if(typeof ack!=='function') return;
      const now=store.now();
      if(now-windowStart>10_000){count=0;windowStart=now;}
      if(++count>60){ack({ok:false,error:'Too many requests'});return;}
      try {
        if(!data||typeof data!=='object'||Array.isArray(data)) throw Error('Invalid request');
        ack({ok:true,...fn(data)});
      } catch(error) { ack({ok:false,error:error.message}); }
    });
    const enter=(r,m)=>{
      store.expire(r); onEnter(r);
      publish(r);
      return {room:store.view(r,m),id:m.id,token:m.token};
    };
    const current=d=>{const r=store.get(d.code);return [r,store.member(r,socket.id)];};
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
      if(previous&&previous!==socket.id) {
        const old=ns.sockets.get(previous);
        old?.emit(key+':replaced'); old?.disconnect(true);
      }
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
    socket.on('disconnect',()=>{
      for(const r of store.rooms.values()) {
        const m=r.members.find(m=>m.socket===socket.id);
        if(m){store.disconnect(r,m);publish(r);}
      }
    });
  });
}


