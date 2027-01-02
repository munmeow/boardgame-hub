import {nightSchedule,type Role} from '@boardgame-hub/the-last-moon';

type Stage='intro'|'wake'|'action'|'sleep'|'dawn';
// Asset names only, corresponding to the existing public Vietnamese recordings.
// The engine still owns role order; the server still owns actual cues and variants.
const voiceStem:Partial<Record<Role,string>>={
 werewolf:'masoi',minion:'kephanboi',mason:'hoikin',seer:'tientri',
 robber:'ketrom',troublemaker:'kegayroi',drunk:'kesayruou',insomniac:'kematngu'
};
const recording=(role:Role|undefined,suffix:'thucday'|'dingu')=>{
 const stem=role?voiceStem[role]:undefined;
 return stem?stem+suffix:undefined;
};

/** Prefetch only predictable future cues from the public deck composition.
 * No originalRole, observations, player assignments or random variants. */
export function nextRecordedClips(deck:readonly Role[],slot:number,stage:Stage|undefined,activeClip?:string|null):string[]{
 if(!Number.isInteger(slot)||slot<0)return [];
 const schedule=nightSchedule(deck),role=schedule[slot],next=schedule[slot+1];
 if(!role||!stage||stage==='dawn')return [];
 const candidates=stage==='intro'?[recording(role,'thucday'),recording(role,'dingu')]
  :stage==='wake'||stage==='action'?[recording(role,'dingu'),recording(next,'thucday')]
  :[recording(next,'thucday')];
 return candidates.filter((clip):clip is string=>!!clip&&clip!==activeClip);
}
