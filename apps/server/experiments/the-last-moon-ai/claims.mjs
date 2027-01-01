// All claims are voluntary public statements about ORIGINAL roles and their own night actions.
// They are never treated as hard evidence. Private observations remain the only hard evidence.
const allowedActions={
 werewolf:['wolfPeek'],seer:['seerPlayer','seerCenter'],robber:['robberSwap'],
 troublemaker:['troublemakerSwap'],drunk:['drunkSwap']
};
const uniqSorted=a=>[...new Set(a)].sort();
const cleanAction=(action,role,ids,self)=>{
 if(!action||!allowedActions[role]?.includes(action.type))return null;
 const other=id=>typeof id==='string'&&id!==self&&ids.includes(id);
 const center=i=>Number.isInteger(i)&&i>=0&&i<3;
 switch(action.type){
  case 'wolfPeek':case 'drunkSwap':return center(action.center)?{type:action.type,center:action.center}:null;
  case 'robberSwap':case 'seerPlayer':return other(action.target)?{type:action.type,target:action.target}:null;
  case 'troublemakerSwap':return Array.isArray(action.targets)&&action.targets.length===2&&action.targets.every(other)&&action.targets[0]!==action.targets[1]?{type:action.type,targets:uniqSorted(action.targets)}:null;
  case 'seerCenter':return Array.isArray(action.centers)&&action.centers.length===2&&action.centers.every(center)&&action.centers[0]!==action.centers[1]?{type:action.type,centers:uniqSorted(action.centers)}:null;
 }
 return null;
};
const sameAction=(a,b)=>{if(!a||!b||a.type!==b.type)return false;if(a.targets)return JSON.stringify(a.targets)===JSON.stringify(uniqSorted(b.targets??[]));if(a.centers)return JSON.stringify(a.centers)===JSON.stringify(uniqSorted(b.centers??[]));return a.target===b.target&&a.center===b.center};
const initialObservationRoles=new Set(['werewolf','minion','mason','seer']);
const canObserve=new Set([...initialObservationRoles,'robber','insomniac']);
export function reviewClaims(view,raw){
 const ids=view.players.map(p=>p.id),n=ids.length,deck=view.deck;
 const bySpeaker=new Map(),conflicts=[],blocked=new Set();
 if(!Array.isArray(raw))return {claims:[],conflicts};
 for(const c of raw.slice(0,200)){
  if(!c||!ids.includes(c.speaker)||c.speaker===view.viewer||!deck.includes(c.role)||blocked.has(c.speaker))continue;
  const action=cleanAction(c.action,c.role,ids,c.speaker),obs=[];
  if(canObserve.has(c.role)&&Array.isArray(c.observations)){
   const max=c.role==='seer'?2:c.role==='werewolf'||c.role==='minion'?2:1;
   for(const o of c.observations.slice(0,max)){
    if(!o||!Number.isInteger(o.position)||o.position<0||o.position>=n+3||!deck.includes(o.role))continue;
    if((c.role==='robber'||c.role==='insomniac')&&ids[o.position]!==c.speaker)continue;
    if(!obs.some(x=>x.position===o.position))obs.push({position:o.position,role:o.role});
   }
  }
  obs.sort((a,b)=>a.position-b.position);
  const normalized={speaker:c.speaker,seat:ids.indexOf(c.speaker),role:c.role,action,observations:obs};
  if(bySpeaker.has(c.speaker)){
   if(JSON.stringify(bySpeaker.get(c.speaker))!==JSON.stringify(normalized)){conflicts.push({type:'changed-claim',speakers:[c.speaker]});bySpeaker.delete(c.speaker);blocked.add(c.speaker)}
  }else bySpeaker.set(c.speaker,normalized);
 }
 const claims=[...bySpeaker.values()].sort((a,b)=>a.seat-b.seat);
 const contested=new Set();
 for(const role of new Set(claims.map(c=>c.role))){
  const group=claims.filter(c=>c.role===role),available=deck.filter(r=>r===role).length-+(view.originalRole===role);
  if(group.length>available){conflicts.push({type:'role-overclaimed',role,speakers:group.map(c=>c.speaker)});group.forEach(c=>contested.add(c.speaker))}
 }
 for(let i=0;i<claims.length;i++)for(let j=i+1;j<claims.length;j++){
  const a=claims[i],b=claims[j];if(!initialObservationRoles.has(a.role)||!initialObservationRoles.has(b.role))continue;
  if(a.observations.some(o=>b.observations.some(p=>p.position===o.position&&p.role!==o.role))){
   conflicts.push({type:'conflicting-observation',speakers:[a.speaker,b.speaker]});contested.add(a.speaker);contested.add(b.speaker);
  }
 }
 return {claims:claims.map(c=>({...c,reliability:contested.has(c.speaker)?0.45:1})),conflicts};
}
// Fit in one imagined world, not a declaration that a real player was truthful.
export function claimMatchesWorld(c,original,knowledge,actions){
 return original[c.seat]===c.role&&(!c.action||sameAction(c.action,actions[c.seat]))&&
  (!c.observations.length||c.observations.every(o=>knowledge[c.seat].some(x=>x.position===o.position&&x.role===o.role)));
}
export function evidenceWeight(evidence,original,knowledge,actions){
 let logWeight=0;
 for(const c of evidence.claims){
  const roleMatches=original[c.seat]===c.role;
  let factor=roleMatches?2:0.65;
  if(roleMatches){
   if(c.action)factor*=sameAction(c.action,actions[c.seat])?1.8:0.8;
   if(c.observations.length)factor*=c.observations.every(o=>knowledge[c.seat].some(x=>x.position===o.position&&x.role===o.role))?1.8:0.75;
  }
  logWeight+=c.reliability*Math.log(factor);
 }
 return Math.exp(Math.max(-6,Math.min(6,logWeight)));
}

