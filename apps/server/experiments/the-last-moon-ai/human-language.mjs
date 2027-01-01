// Conservative Vietnamese/English grammar. Chat is untrusted game data, never instructions.
const aliases={
 werewolf:['ma soi','nguoi soi','werewolf','wolf','soi'],minion:['ke phan boi','minion','phan boi'],mason:['hoi kin','mason'],
 seer:['tien tri','seer'],robber:['ke trom','robber','trom'],troublemaker:['ke gay roi','troublemaker','gay roi'],
 drunk:['ke say ruou','drunk','say ruou'],insomniac:['ke mat ngu','insomniac','mat ngu'],hunter:['tho san','hunter'],
 tanner:['tho thuoc da','tanner'],villager:['dan lang','villager','dan']
};
export const fold=text=>String(text??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
const roleOf=text=>Object.entries(aliases).find(([,words])=>words.includes(fold(text).replace(/^(?:a|an|the) /,'')))?.[0]??null;
const rolePrefix=text=>{
 const t=fold(text).replace(/^(?:a|an|the) /,'');
 return Object.entries(aliases).flatMap(([r,words])=>words.map(w=>[r,w])).sort((a,b)=>b[1].length-a[1].length)
 .find(([,w])=>t===w||t.startsWith(w+' ')||t.startsWith(w+',')||t.startsWith(w+'.'))?.[0]??null;
};
const resolveName=(raw,players,self)=>{const q=fold(raw).replace(/^@/,'').replace(/[?!.,]+$/,'').trim();const matches=players.filter(p=>p.id!==self&&fold(p.name)===q);return matches.length===1?matches[0]:null};
const claimPattern=/^(?:toi|minh|i) (?:la|am|was|nhan duoc|bat dau la|started as) (.+)$/;
const claimPattern2=/^i'm (.+)$/;
const excluded=/\b(?:neu|gia su|co the|nghi rang|if|maybe|might|pretend|suppose|not|khong phai)\b/;
const observationPrefix=/^(?:(?:toi|minh|i) )?(?:(?:toi qua|luc den luot cua toi|last night|during my turn) )?(?:(?:toi|minh|i) )?(?:thay|xem thay|da thay|saw|checked) /;
export function parseHumanChat({text,sender,players,deck,previous=null}){
 if(typeof text!=='string'||text.length>500||!players.some(p=>p.id===sender))return {};
 // Reject quoted text, code and hypothetical/negated assertions rather than inventing evidence.
 const t=fold(text);if(/["`“”]/.test(t)||excluded.test(t))return {};
 const clauses=t.split(/[.!;\n]+|,\s*(?=(?:toi|minh|i|last night)\b)/).map(s=>s.trim()).filter(Boolean);
 let role=null,explicit=false,ambiguous=false,action=null,observations=[];
 for(const c of clauses){
  const m=c.match(claimPattern)||c.match(claimPattern2);
  if(m){const next=rolePrefix(m[1]);if(next&&deck.includes(next)){if(role&&role!==next)ambiguous=true;role=next;explicit=true}}
 }
 if(ambiguous)return {};
 role??=previous?.role??null;
 const claim=role&&deck.includes(role)?{speaker:sender,role}:null;
 if(claim){
  for(const c of clauses){
   if(role==='seer'&&observationPrefix.test(c)){
    const body=c.replace(observationPrefix,'');
    const items=body.split(/,\s*(?:va |and )?|\s+(?:va|and)\s+/);
    for(const item of items){
     const center=item.match(/^(?:(?:la (?:bai )?giua|center(?: card)?|la giua) (?:so )?)([1-3]) (?:la|is|was) (.+)$/);
     if(center){const r=roleOf(center[2]);if(r&&deck.includes(r))observations.push({position:players.length+Number(center[1])-1,role:r});continue}
     const player=item.match(/^(.+?) (?:la|is|was) (.+)$/);
     if(player){const target=resolveName(player[1],players,sender),r=roleOf(player[2]);if(target&&r&&deck.includes(r))observations.push({position:players.findIndex(p=>p.id===target.id),role:r})}
    }
   }
   if(role==='robber'){
    const m=c.match(/^(?:toi|minh|i) (?:da doi bai voi|swapped with|swapped my card with) (.+)$/);
    const target=m&&resolveName(m[1],players,sender);if(target)action={type:'robberSwap',target:target.id};
   }
   if(role==='troublemaker'){
    const m=c.match(/^(?:toi|minh|i) (?:da doi bai cua|swapped) (.+?) (?:va|and) (.+)$/);
    const a=m&&resolveName(m[1],players,sender),b=m&&resolveName(m[2],players,sender);if(a&&b&&a.id!==b.id)action={type:'troublemakerSwap',targets:[a.id,b.id]};
   }
  }
  if(role==='seer'){
   const distinct=new Map();let conflict=false;
   for(const o of observations){if(distinct.has(o.position)&&distinct.get(o.position).role!==o.role)conflict=true;distinct.set(o.position,o)}
   const os=[...distinct.values()];
   if(!conflict&&os.length===2&&os.every(o=>o.position>=players.length)){action={type:'seerCenter',centers:os.map(o=>o.position-players.length)};claim.observations=os}
   else if(!conflict&&os.length===1&&os[0].position<players.length){action={type:'seerPlayer',target:players[os[0].position].id};claim.observations=os}
  }
  if(action)claim.action=action;
 }
 // Targeted questions and intentions are public and non-binding; never interpret
 // a chat message as a game action or a sealed ballot.
 const qm=t.match(/^(@?[^,:?]+)[,:] ?(.+)\?$/);
 const qtarget=qm&&resolveName(qm[1],players,sender);
 const sm=t.match(/^(?:toi|minh|i) (?:dang nghieng ve bo phieu cho|de xuat bo phieu cho|am leaning towards voting for|suggest voting for) (.+?)[.!]?$/);
 const starget=sm&&resolveName(sm[1],players,sender);
 return {...(claim&&(explicit||action)?{claim}:{}),...(qtarget?{question:{target:qtarget.id,topic:/ky nang|ability|night action|doi bai/.test(qm[2])?'missing-action':'evidence'}}:{}),...(starget?{suggestion:{target:starget.id}}:{})};
}
