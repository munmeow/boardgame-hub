import {useCallback,useState} from "react";
import {snapshotValue,type LocalSnapshot} from "./localSnapshot";

export type LocalRecoveryIssue="invalid"|"unavailable"|"write-failed"|"clear-failed";
export function recoveryReadIssue(status:LocalSnapshot<unknown>["status"]):LocalRecoveryIssue|null{
 return status==="invalid"||status==="unavailable"?status:null;
}
export function recoveryWriteIssue(ok:boolean,discard:boolean):LocalRecoveryIssue|null{
 return ok?null:discard?"clear-failed":"write-failed";
}

/** Tracks only storage feedback, not game progression. Read once when the Local
 * route mounts. Call save at the existing commit/discard boundaries. */
export function useLocalRecovery<T>(inspect:()=>LocalSnapshot<T>,write:(value:T|null)=>boolean,enabled=true){
 const [initial]=useState<LocalSnapshot<T>>(()=>enabled?inspect():{status:"missing"});
 const [issue,setIssue]=useState<LocalRecoveryIssue|null>(()=>recoveryReadIssue(initial.status));
 const save=useCallback((value:T|null)=>{
  if(!enabled)return false;
  const ok=write(value);
  setIssue(recoveryWriteIssue(ok,value===null));
  return ok;
 },[enabled,write]);
 return {restored:snapshotValue(initial),issue,save};
}
