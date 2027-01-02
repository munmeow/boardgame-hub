// Keyed room timers own callback identity and cancellation; game code owns due times.
export function createRoomTimers({setTimer=setTimeout,clearTimer=clearTimeout}={}) {
 const entries=new Map();
 let closed=false;
 function cancel(key){
  const entry=entries.get(key);
  if(!entry)return false;
  entries.delete(key);
  clearTimer(entry.timer);
  return true;
 }
 function schedule(key,delay,callback,tag){
  if(closed)return false;
  cancel(key);
  const entry={timer:null,tag};
  entries.set(key,entry);
  try{
   entry.timer=setTimer(()=>{
    if(entries.get(key)!==entry)return;
    entries.delete(key);
    callback();
   },delay);
  }catch(error){entries.delete(key);throw error;}
  return true;
 }
 function prune(isLive){for(const key of entries.keys())if(!isLive(key))cancel(key);}
 function close(){closed=true;for(const key of entries.keys())cancel(key);}
 return {schedule,cancel,has:key=>entries.has(key),tag:key=>entries.get(key)?.tag,prune,close};
}
