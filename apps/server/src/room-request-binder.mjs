import {RequestLimits} from './request-limits.mjs';
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const defaultError = error => error instanceof Error ? error.message : 'Request failed';

// Common ACK and request-validation path, retaining stricter protocol policies.
export function createRoomRequestBinder(socket,{now=Date.now,socketLimit=60,limits=null,validate=(_event,data)=>object(data),formatError=defaultError}={}){
  const local=new RequestLimits();
  return (event,fn)=>socket.on(event,(data,ack)=>{
    if(typeof ack!=='function')return;
    const at=now(),address=socket.handshake?.address||'unknown';
    if(!local.allow('socket',socketLimit,10000,at)|| (limits&&!limits.allow('ip:'+address,600,10000,at)))return ack({ok:false,error:'Too many requests'});
    if(!object(data)||!validate(event,data))return ack({ok:false,error:'Invalid request'});
    if(limits&&/:(create|join|resume)$/.test(event)&&!limits.allow('entry:'+address,60,60000,at))return ack({ok:false,error:'Too many room requests'});
    if(limits&&event.endsWith(':create')&&!limits.allow('create:'+address,12,60000,at))return ack({ok:false,error:'Too many room requests'});
    let result;
    try{result={ok:true,...fn(data)};}catch(error){result={ok:false,error:formatError(error,event)};}
    ack(result);
  });
}
