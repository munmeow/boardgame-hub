/** Safe I/O for a single existing Local snapshot. Game-owned codecs validate payloads. */
export type LocalSnapshot<T> =
 | {status:"restored";value:T}
 | {status:"missing"|"invalid"|"unavailable"};

export function readLocalSnapshot<T>(key:string,decode:(raw:string)=>T|null,storage?:Pick<Storage,"getItem">):LocalSnapshot<T>{
 let raw:string|null;
 try{raw=(storage??window.localStorage).getItem(key);}catch{return {status:"unavailable"};}
 if(raw===null)return {status:"missing"};
 try{
  const value=decode(raw);
  return value===null?{status:"invalid"}:{status:"restored",value};
 }catch{return {status:"invalid"};}
}

export function snapshotValue<T>(result:LocalSnapshot<T>):T|null{
 return result.status==="restored"?result.value:null;
}

/** Only call for a committed snapshot or explicit discard; a failed read never clears storage. */
export function writeLocalSnapshot<T>(key:string,value:T|null,storage?:Pick<Storage,"setItem"|"removeItem">):boolean{
 try{
  const target=storage??window.localStorage;
  if(value===null)target.removeItem(key);
  else target.setItem(key,JSON.stringify(value));
  return true;
 }catch{return false;}
}

export const isRecord=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==="object"&&!Array.isArray(value);
export const nonnegativeInteger=(value:unknown):value is number=>typeof value==="number"&&Number.isSafeInteger(value)&&value>=0;
