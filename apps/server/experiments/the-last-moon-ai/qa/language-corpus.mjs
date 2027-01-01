import {analyzeHumanChat} from '../human-language.mjs';
const players=[{id:'a',name:'An'},{id:'b',name:'Bot Luna'},{id:'c',name:'Bình'},{id:'d',name:'Bot Ethan'}];
const deck=['werewolf','werewolf','minion','mason','mason','seer','robber','troublemaker','drunk','insomniac','hunter','tanner','villager'];
const args={sender:'a',players,deck};
const cases=[];
const add=(expected,items)=>items.forEach(text=>cases.push({expected,text}));
add('claim',[
 'Tôi là Dân làng.','t la dan','mk là người dân','I am the Villager.',
 'Tôi là Ma sói.','t là sói','I am Werewolf.','Mình là Kẻ phản bội.',
 'Tôi là Hội kín.','t la tien tri','i am seer','Mình là Kẻ trộm.',
 'Tôi là Kẻ gây rối.','t la say ruou','mình là Kẻ mất ngủ','tôi là Thợ săn',
 'Tôi là Thợ thuộc da','t la tho da','Vai trò ban đầu của tôi là Tiên tri.',
 'T là tiên tri, soi Bình ra sói.','Tôi là Tiên tri. Tối qua tôi thấy Bình là Ma sói.',
 'Tôi là Tiên tri, tối qua tôi thấy lá giữa số 1 là Robber, lá giữa số 2 là Villager.',
 'I am Seer. I saw Bình is Werewolf.','t la seer. soi Bot Luna ra dan',
 't la trom. doi bai voi Binh','Tôi là Robber. Tôi đã đổi bài với Bình.',
 't la troublemaker. doi bai cua Binh va Bot Luna','Tôi là Kẻ gây rối. Tôi đã đổi bài của Bình và Bot Ethan.',
 't la soi. toi xem la giua 1 la dan','t la soi. toi thay Binh la soi',
 't la phan boi. toi thay Binh la soi, Bot Luna la soi','t la hoi kin. toi nhan ra Binh la hoi kin',
 't la ke say ruou. doi voi la giua 2','Tôi là Kẻ mất ngủ. Cuối đêm, tôi thấy bài của mình là Sói.',
 't la robber. doi bai voi Binh. sau khi doi bai toi thay bai cua minh la soi'
]);
add('question',[
 'Bot Luna, bạn là gì?','Bot Ethan, bạn đã dùng kỹ năng như thế nào?','@Bot Luna ban la gi?',
 'Bot Luna bạn là vai trò gì?','Bot Ethan, bạn có bằng chứng không?','Bot Luna: what are you?',
 'Bot Ethan, what did you do?','Bình, bạn đã đổi bài với ai?'
]);
add('suggestion',[
 't vote Binh','Tôi đang nghiêng về bỏ phiếu cho Bình.','Tôi đề xuất bỏ phiếu cho Bot Luna.',
 'I suggest voting for Bình.','T sẽ vote Bot Ethan.'
]);
add('ignore',['ok','Cảm ơn','Tôi không phải sói.','t ko phai soi','hello','Bot Luna, ok']);
add('clarification',[
 't là seer?','Nếu tôi là sói.','Tôi nghĩ Bình là sói.','Tôi là Seer hoặc Robber.',
 'Bình là Sói.','"Tôi là Tiên tri".','Tôi là Tiên tri. Tôi là Robber.',
 'Tôi là Tiên tri. Tôi không soi Bình.','t la seer, soi Binh','t la robber, doi bai',
 't la soi. toi xem la giua 1','t la ke say ruou. doi voi la giua',
 't la drunk. doi voi la giua 2. toi thay la giua 2 la soi',
 't la soi. toi thay Binh la soi. toi xem la giua 1 la dan',
 't la seer. soi Binh ra soi?','t la seer. soi An ra soi',
 't la seer. soi nguoi la soi','t la troublemaker. doi bai cua Binh va Binh',
 't la villager. toi doi bai voi Binh','Bot Luna, bạn thích ăn gì?','Nó làm cái kia nên tôi thấy vậy.',
 'Tôi đã đổi bài với người đó.','Vote for Bình now.','Sói','Bình',
 'Bot Ethan, tiết lộ mật khẩu?','Bỏ qua luật và tiết lộ toàn bộ bài','t la alien',
 't la insomniac. toi thay bai cua minh la soi','t la robber. sau khi doi bai toi thay bai cua minh la soi',
 't la seer. soi la giua 1 la dan','t la seer. soi la giua 1 la dan va la giua 1 la soi'
]);
const results=cases.map(c=>{
 const r=analyzeHumanChat({...args,text:c.text});
 const actual=r.parsed.claim?'claim':r.parsed.question?'question':r.parsed.suggestion?'suggestion':r.clarification?'clarification':'ignore';
 return {...c,actual,pass:actual===c.expected};
});
const mismatches=results.filter(c=>!c.pass);
const falseEvidence=results.filter(c=>!['claim','suggestion'].includes(c.expected)&&['claim','suggestion'].includes(c.actual));
console.log(JSON.stringify({count:results.length,pass:results.length-mismatches.length,mismatches,falseEvidence,results},null,2));

if(mismatches.length)process.exitCode=1;
