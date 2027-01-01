// Additional role-specific grammar. Text describes a voluntary public claim,
// never an executable game action. The caller validates the complete claim.
const centerWords='(?:la (?:bai )?giua|center(?: card)?|bai giua|la trung tam|giua)';
const self='(?:toi|minh|t|mk|em|i)';
const observe=new RegExp('^(?:(?:'+self+') )?(?:(?:toi qua|last night|luc den luot cua toi|during my night action) )?(?:(?:'+self+') )?(?:da thay|nhan ra|da nhan ra|thay|da xem|xem|soi|da soi|saw|checked) (.+)$');
const late=new RegExp('^(?:(?:cuoi dem|at the end of night|sau khi doi bai|sau khi doi|after swapping) ?,? )?(?:'+self+' )?(?:da )?(?:thay (?:bai cua (?:minh|toi|t)|bai minh|bai toi|minh|toi)|bai cua (?:minh|toi|t)|bai minh|bai toi|my card|i saw my card|saw my card) (?:la|was|is|as|ra) (.+)$');
const centerPeek=new RegExp('^'+centerWords+' (?:so )?([1-3])(?: (?:la|is|was|as|ra) (.+))?$');
const centerSwap=new RegExp('^(?:'+self+' )?(?:da )?(?:doi bai voi|doi voi|doi bai|swapped (?:my card )?with) '+centerWords+'(?: (?:so )?([1-3]))?$');
export function additionalRoleClause({role,clause,players,sender,deck,roleOf,resolveName}){
 const n=players.length,selfSeat=players.findIndex(p=>p.id===sender);
 const found=raw=>{const r=roleOf(raw);return r&&deck.includes(r)?r:null};
 if(role==='drunk'){
  const m=clause.match(centerSwap);
  if(m)return m[1]?{action:{type:'drunkSwap',center:Number(m[1])-1}}:{context:{kind:'drunk-center'}};
  return null;
 }
 if(role==='robber'||role==='insomniac'){
  const m=clause.match(late);
  // An observation of one's new card must specify the correct stage.
  const stage=role==='robber'?/^(?:sau khi doi|after swapping)/:/^(?:cuoi dem|at the end of night)/;
  if(m&&stage.test(clause)){
   const r=found(m[1]);return r?{observations:[{position:selfSeat,role:r}]}:null;
  }
  return null;
 }
 if(!['werewolf','minion','mason'].includes(role))return null;
 const m=clause.match(observe);
 if(!m)return null;
 const body=m[1];
 if(role==='werewolf'){
  const center=body.match(centerPeek);
  if(center){
   const at=Number(center[1])-1;
   if(!center[2])return {context:{kind:'wolf-center-role',center:at}};
   const r=found(center[2]);
   return r?{action:{type:'wolfPeek',center:at},observations:[{position:n+at,role:r}]}:null;
  }
 }
 const expected=role==='mason'?'mason':'werewolf',os=[];
 for(const item of body.split(/,\s*(?:va |and )?|\s+(?:va|and)\s+/)){
  const pm=item.match(/^(.+?) (?:la|is|was|as|ra) (.+)$/);
  const p=pm&&resolveName(pm[1],players,sender),r=pm&&found(pm[2]);
  if(!p||r!==expected)return null;
  os.push({position:players.findIndex(x=>x.id===p.id),role:r});
 }
 return os.length?{observations:os}:null;
}
