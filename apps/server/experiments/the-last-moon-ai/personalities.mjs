// Strategy parameters are bounded and private; no role or hidden board enters selection.
const profiles={
 analyst:{questions:2,disclose:0.62,wolf:0.60,evidence:1.35,aggression:0.85,coverRisk:0.10,coordination:0.035,directSeer:0.00},
 aggressive:{questions:3,disclose:0.68,wolf:0.58,evidence:0.85,aggression:1.35,coverRisk:0.35,coordination:0.025,directSeer:0.15},
 cautious:{questions:1,disclose:0.78,wolf:0.68,evidence:1.20,aggression:0.65,coverRisk:0.00,coordination:0.015,directSeer:-0.10},
 deceiver:{questions:2,disclose:0.72,wolf:0.56,evidence:0.95,aggression:0.95,coverRisk:0.65,coordination:0.045,directSeer:0.05},
 opportunist:{questions:2,disclose:0.65,wolf:0.60,evidence:0.90,aggression:1.10,coverRisk:0.45,coordination:0.035,directSeer:0.10},
 cooperative:{questions:2,disclose:0.60,wolf:0.62,evidence:1.10,aggression:0.80,coverRisk:0.10,coordination:0.065,directSeer:-0.05}
};
export const personalityIds=Object.freeze(Object.keys(profiles));
export function personality(id='analyst'){const key=Object.hasOwn(profiles,id)?id:'analyst';return Object.freeze({id:key,...profiles[key]})}
export function personalityFor(matchId,viewer,requested){
 if(Object.hasOwn(profiles,requested))return personality(requested);
 let h=2166136261;
 for(const c of String(matchId)+':'+String(viewer))h=Math.imul(h^c.charCodeAt(0),16777619);
 return personality(personalityIds[(h>>>0)%personalityIds.length]);
}
/** Assign distinct styles for the first six unconfigured seats, independent of role. */
export function assignPersonalities(matchId,seats){
 const offset=personalityIds.indexOf(personalityFor(matchId,'rotation').id);
 const assigned=new Map(),used=new Set();
 for(const s of seats)if(Object.hasOwn(profiles,s.personality)){
  const p=personality(s.personality);assigned.set(s.viewer,p);used.add(p.id);
 }
 let step=0;
 for(const s of seats)if(!assigned.has(s.viewer)){
  if(used.size===personalityIds.length)used.clear();
  while(used.has(personalityIds[(offset+step)%personalityIds.length]))step++;
  const p=personality(personalityIds[(offset+step++)%personalityIds.length]);
  assigned.set(s.viewer,p);used.add(p.id);
 }
 return assigned;
}
