// Conservative bilingual grammar. Chat is untrusted public game data, never commands.
import {fold,selfPronoun,uncertainty,negation,conversational,questionEnding} from '../../src/language/vietnamese.mjs';
import {aliases} from './language-dictionary.mjs';
import {additionalRoleClause} from './role-statements.mjs';
export {fold};
export const roleOf=text=>Object.entries(aliases).find(([,words])=>words.includes(fold(text).replace(/^(?:a|an|the) /,'').replace(/[.!]+$/,'')))?.[0]??null;
export const resolveName=(raw,players,self)=>{
 const q=fold(raw).replace(/^@/,'').replace(/[?!.,]+$/,'').trim();
 const matches=players.filter(p=>p.id!==self&&fold(p.name)===q);
 return matches.length===1?matches[0]:null;
};
const self=selfPronoun;
const startRole=new RegExp("^(?:(?:vai tro ban dau cua "+self+" la|my starting role was)|"+self+" (?:la|am|was|nhan duoc|bat dau la|started as|choi role)|i'm) (.+)$");
const observe=new RegExp('^(?:(?:'+self+') )?(?:(?:toi qua|luc den luot cua toi|last night|during my turn|during my night action) )?(?:(?:'+self+') )?(?:da soi|soi thay|soi|check|da check|xem bai cua|xem bai|thay|xem thay|da thay|saw|checked) ');
const robber=new RegExp('^(?:'+self+' )?(?:da )?(?:doi bai voi|doi voi|trom bai cua|cuop bai cua|swap(?:ped)? (?:my card )?with) (.+)$');
const trouble=new RegExp('^(?:'+self+' )?(?:da )?(?:doi bai cua|trao bai cua|trao bai|doi bai|swapped) (.+?) (?:va|voi|and) (.+)$');
const swapCue=/\b(?:doi|trao|trom|swap|swapped|cuop)\b/;
const obsCue=/\b(?:soi|thay|xem|check|checked|saw)\b/;
const denial=new RegExp('^(?:'+self+') (?:khong phai|ko phai|k phai|kh phai|hok phai|khong la|ko la|k la|am not|was not) (.+)$');
const vote=new RegExp('^(?:'+self+') (?:dang nghieng ve bo phieu cho|de xuat bo phieu cho|nghi nen vote|se vote|vote cho|vote|am leaning towards voting for|suggest voting for) (.+)$');
const questionTopic=body=>{
 if(/\b(?:ky nang|hanh dong|doi bai|trao bai|lam gi|ability|night action|swap|what did you do)\b/.test(body))return 'missing-action';
 if(/\b(?:vai tro|role|la ai|la gi|la con gi|la soi|ma soi|tien tri|what are you|who are you|what were you)\b/.test(body))return 'role';
 if(/\b(?:bang chung|can cu|chung minh|loi khai|thay|soi|evidence|claim|saw|proof)\b/.test(body))return 'evidence';
 return null;
};
const stripEnd=t=>t.replace(/[.!]+$/,'').trim();
function addressing(t,players,sender){
 // Only explicit addressing; exact seated names, never a fuzzy match.
 const m=t.match(/^(@?[^,:?]+)[,:]\s*(.+)$/);
 if(m){
  const player=resolveName(m[1],players,sender);
  if(player)return {target:player.id,body:m[2]};
 }
 const candidates=players.filter(p=>p.id!==sender).filter(p=>{
  const n=fold(p.name);
  return t.startsWith('@'+n+' ')||t.startsWith(n+' ban ')||t.startsWith(n+' you ');
 });
 if(candidates.length===1){
  const p=candidates[0],n=fold(p.name);
  return {target:p.id,body:t.slice((t.startsWith('@')?1:0)+n.length).trim()};
 }
 return null;
}
const result=(parsed={},clarification=null)=>({parsed,clarification});
export function analyzeHumanChat({text,sender,players,deck,previous=null}){
 if(typeof text!=='string'||!text.trim()||text.length>500||!players.some(p=>p.id===sender))return result();
 const t=fold(text.replace(/\r?\n/g,'; '));
 const addr=addressing(t,players,sender);
 const ask=(reason,target=addr?.target??null,context=null)=>result({}, {reason,target,...(context?{context}:{})});
 if(/["`“”]/.test(t))return ask('unknown');
 if(addr){
  const topic=questionTopic(addr.body);
  if(questionEnding.test(addr.body)||/\b(?:ban|you)\b/.test(addr.body)&&topic){
   return topic?result({question:{target:addr.target,topic}}):ask('question');
  }
  // Explicit conversation with another seat is never treated as the sender's evidence.
  return conversational.test(addr.body)?result():ask('unknown');
 }
 if(conversational.test(t))return result();
 if(questionEnding.test(t))return ask('question');
 const denied=stripEnd(t).match(denial);
 // A recognized denial is not an affirmative role claim and must not overwrite one.
 if(denied&&roleOf(denied[1]))return result();
 if(uncertainty.test(t)||negation.test(t))return ask('unknown');
 const suggested=stripEnd(t).match(vote);
 if(suggested){
  const p=resolveName(suggested[1],players,sender);
  return p?result({suggestion:{target:p.id}}):ask('target');
 }
 const clauses=t.replace(/\b(cuoi dem|sau khi doi bai|sau khi doi|at the end of night|after swapping|toi qua|last night|luc den luot cua toi),\s*/g,'$1 ').split(/[.!;]+|,\s*(?=(?:toi qua|last night|cuoi dem|at the end of night|sau khi doi|after swapping|toi|minh|t|mk|i|da soi|soi|da doi|doi bai|doi voi|thay|xem|nhan ra|da thay|da xem)\b)/).map(s=>s.trim()).filter(Boolean);
 let role=null,explicit=false;
 const remaining=[];
 for(const c of clauses){
  const m=c.match(startRole);
  if(!m){remaining.push(c);continue}
  const next=roleOf(m[1]);
  if(!next||!deck.includes(next)||role&&role!==next)return ask('role',null,clauses.length===1?{kind:'starting-role'}:null);
  role=next;explicit=true;
 }
 if(!explicit&&clauses.length===1&&new RegExp('^(?:'+self+') (?:la|am|was|nhan duoc|bat dau la|started as)$').test(t))
  return ask('role',null,{kind:'starting-role'});
 role??=previous?.role??null;
 if(!role||!deck.includes(role))return ask(obsCue.test(t)?'observation':swapCue.test(t)?'swap':'unknown');
 const claim={speaker:sender,role};
 let action=null;const observations=[];
 for(const c of remaining){
  // A single explicit incomplete action may request a typed missing field.
  // Multiple clauses remain atomic: never discard an unsupported clause.
  const single=remaining.length===1;
  const extra=additionalRoleClause({role,clause:c,players,sender,deck,roleOf,resolveName});
  if(extra){
   if(extra.context)return ask(role==='drunk'?'swap':'observation',null,single?extra.context:null);
   if(extra.action){if(action)return ask('swap');action=extra.action}
   if(extra.observations)observations.push(...extra.observations);
   continue;
  }
  if(role==='seer'&&single&&observe.test(c+' ')){
   const body=c.replace(observe,'');
   const target=resolveName(body,players,sender);
   if(target)return ask('observation',null,{kind:'seer-player-role',target:target.id});
   if(!body||body===c)return ask('observation',null,{kind:'seer-observation'});
  }
  if(role==='robber'&&single&&/^(?:(?:toi|minh|t|mk|i) )?(?:da )?(?:doi bai(?: voi)?|doi voi|trom bai cua|swapped with)$/.test(c)){
   return ask('swap',null,{kind:'robber-target'});
  }
  if(role==='troublemaker'&&single){
   const one=c.match(/^(?:(?:toi|minh|t|mk|i) )?(?:da )?(?:doi bai cua|trao bai cua|trao bai|doi bai|swapped)(?: (.+))?$/);
   if(one&&!one[1])return ask('swap',null,{kind:'troublemaker-targets'});
   const p=one&&resolveName(one[1],players,sender);
   if(p)return ask('swap',null,{kind:'troublemaker-other',target:p.id});
  }
  if(role==='seer'&&observe.test(c)){
   const body=c.replace(observe,'');
   for(const raw of body.split(/,\s*(?:va |and )?|\s+(?:va|and)\s+/)){
    const item=raw.trim();
    const cm=item.match(/^(?:la (?:bai )?giua|center(?: card)?|bai giua|la trung tam|giua) (?:so )?([1-3]) (?:la|is|was|as|ra) (.+)$/);
    if(cm){
     const r=roleOf(cm[2]);if(!r||!deck.includes(r))return ask('observation');
     observations.push({position:players.length+Number(cm[1])-1,role:r});continue;
    }
    const pm=item.match(/^(.+?) (?:la|is|was|as|ra) (.+)$/);
    const p=pm&&resolveName(pm[1],players,sender),r=pm&&roleOf(pm[2]);
    if(!p||!r||!deck.includes(r))return ask('observation');
    observations.push({position:players.findIndex(x=>x.id===p.id),role:r});
   }
   continue;
  }
  if(role==='robber'||role==='troublemaker'){
   const m=c.match(role==='robber'?robber:trouble);
   if(m){
    const a=resolveName(m[1],players,sender),b=role==='troublemaker'&&resolveName(m[2],players,sender);
    if(!a||role==='troublemaker'&&(!b||a.id===b.id)||action)return ask('swap');
    action=role==='robber'?{type:'robberSwap',target:a.id}:{type:'troublemakerSwap',targets:[a.id,b.id]};
    continue;
   }
  }
  // Do not silently drop unknown clauses from a compound claim.
  return ask(obsCue.test(c)?'observation':swapCue.test(c)?'swap':'unknown');
 }
 if(observations.length){
  const distinct=new Map();
  for(const o of observations){
   if(distinct.has(o.position)&&distinct.get(o.position).role!==o.role)return ask('observation');
   distinct.set(o.position,o);
  }
  const os=[...distinct.values()];
  if(role==='seer'){
   if(os.length===2&&os.every(o=>o.position>=players.length))action={type:'seerCenter',centers:os.map(o=>o.position-players.length)};
   else if(os.length===1&&os[0].position<players.length)action={type:'seerPlayer',target:players[os[0].position].id};
   else return ask('observation',null,os.length===1&&os[0].position>=players.length?{kind:'seer-second-center',first:os[0]}:null);
  }else if(role==='robber'||role==='insomniac'){
   if(os.length!==1||os[0].position!==players.findIndex(p=>p.id===sender))return ask('observation');
   if(role==='robber'){
    // A post-swap observation may supplement the previously declared swap.
    action??=previous?.role==='robber'&&previous.action?.type==='robberSwap'?previous.action:null;
    if(!action)return ask('swap');
   }
  }else if(['werewolf','minion','mason'].includes(role)){
   const peers=os.every(o=>o.position<players.length&&o.position!==players.findIndex(p=>p.id===sender)&&o.role===(role==='mason'?'mason':'werewolf'));
   const max=role==='minion'?2:1;
   const peek=role==='werewolf'&&action?.type==='wolfPeek'&&os.length===1&&os[0].position===players.length+action.center;
   if(!peek&&(!peers||action||os.length>max))return ask('observation');
  }else return ask('observation');
  claim.observations=os;
 }
 if(action)claim.action=action;
 return explicit||action||observations.length?result({claim}):ask('unknown');
}
export const parseHumanChat=args=>analyzeHumanChat(args).parsed;
