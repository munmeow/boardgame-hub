import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyzeHumanChat,parseHumanChat} from './human-language.mjs';
import {parseContextReply} from './conversation-context.mjs';
import {createLiveBotDialogue} from './live-dialogue.mjs';
import {rand} from './reasoning.mjs';
const players=[{id:'a',name:'An'},{id:'b',name:'Bot Luna'},{id:'c',name:'Bình'},{id:'d',name:'Bot Ethan'}];
const deck=['werewolf','werewolf','minion','mason','mason','seer','robber','troublemaker','drunk','insomniac','hunter','tanner','villager'];
const args={sender:'a',players,deck};
const parse=(text,previous=null)=>parseHumanChat({...args,text,previous});
test('recognition, peek and blind drunk swap can be stated without inventing extra knowledge',()=>{
 assert.deepEqual(parse('t la soi. toi xem la giua 1 la dan').claim,
  {speaker:'a',role:'werewolf',action:{type:'wolfPeek',center:0},observations:[{position:4,role:'villager'}]});
 assert.deepEqual(parse('t la phan boi. toi thay Binh la soi, Bot Luna la soi').claim.observations,[{position:2,role:'werewolf'},{position:1,role:'werewolf'}]);
 assert.deepEqual(parse('t la hoi kin. toi nhan ra Binh la hoi kin').claim.observations,[{position:2,role:'mason'}]);
 assert.deepEqual(parse('t la ke say ruou. doi voi la giua 2').claim,{speaker:'a',role:'drunk',action:{type:'drunkSwap',center:1}});
 assert.equal(parse('t la soi. toi thay Binh la soi. toi xem la giua 1 la dan').claim,undefined);
 assert.equal(parse('t la ke say ruou. doi voi la giua 2. toi thay la giua 2 la soi').claim,undefined);
});
test('own-card observations remain in the correct night stage',()=>{
 const robber=parse('t la trom. doi bai voi Binh').claim;
 const late=parse('sau khi doi bai, toi thay bai cua minh la soi',robber).claim;
 assert.deepEqual(late,{...robber,observations:[{position:0,role:'werewolf'}]});
 assert.deepEqual(parse('t la ke mat ngu. cuoi dem, toi thay bai cua minh la soi').claim,{speaker:'a',role:'insomniac',observations:[{position:0,role:'werewolf'}]});
 assert.equal(parse('t la ke mat ngu. toi thay bai cua minh la soi').claim,undefined);
 assert.equal(parse('t la robber. sau khi doi bai toi thay bai cua minh la soi').claim,undefined);
});
test('new role prompts consume only exact answers and passive roles stay role-only',()=>{
 const r=analyzeHumanChat({...args,text:'t la soi. toi xem la giua 1'});
 assert.deepEqual(r.clarification.context,{kind:'wolf-center-role',center:0});
 assert.deepEqual(parseContextReply({...args,text:'dan',context:r.clarification.context}).observations,[{position:4,role:'villager'}]);
 assert.deepEqual(parseContextReply({...args,text:'2',context:{kind:'drunk-center'}}).action,{type:'drunkSwap',center:1});
 assert.deepEqual(parseContextReply({...args,text:'soi',context:{kind:'insomniac-final-role'}}).observations,[{position:0,role:'werewolf'}]);
 for(const r of ['hunter','tanner','villager'])assert.deepEqual(parse('t la '+r).claim,{speaker:'a',role:r});
 assert.equal(parse('t la dan. toi doi bai voi Binh').claim,undefined);
});
test('explicit human question gives the addressed bot priority; all chat remains nonbinding',()=>{
 const classic=['werewolf','werewolf','seer','robber','troublemaker','villager','villager'];
 const c=createLiveBotDialogue({matchId:'m',seats:players.map(p=>({...p,bot:p.id==='b'||p.id==='d'})),deck:classic,rngFor:()=>rand(2),now:()=>0,samples:32});
 const views=new Map(['b','d'].map(id=>[id,{viewer:id,players,deck:classic,phase:'discussion',canAct:true,originalRole:'villager',observations:[]}]));
 assert.equal(c.ingestHuman({sender:'a',text:'Bot Ethan, ban la gi?',id:'q',matchId:'m'}),true);
 const e=c.tick({views,actions:new Map()}).event;
 assert.equal(e.claim?.speaker??e.speaker,'d');assert.ok(['claim','answer'].includes(e.type));
 assert.equal(c.publicSuggestions.length,0);
});
