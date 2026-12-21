export type Kind = 'start'|'property'|'rail'|'utility'|'event'|'community'|'tax'|'jail'|'parking'|'goToJail';
export interface Space {id:number;name:string;kind:Kind;color?:string;price?:number;rents?:readonly number[];cost?:number;tax?:number}
const tile=(id:number,name:string,kind:Kind,extra:Partial<Space>={}):Space=>({id,name,kind,...extra});
const lot=(id:number,name:string,color:string,price:number,cost:number,rents:number[])=>tile(id,name,'property',{color,price,cost,rents});
const rail=(id:number,name:string)=>tile(id,name,'rail',{price:200});
const util=(id:number,name:string)=>tile(id,name,'utility',{price:150});
export const BOARD:readonly Space[]=[
  tile(0,'Quảng trường Khởi nghiệp','start'),lot(1,'Hẻm Mộc','brown',60,50,[2,10,30,90,160,250]),tile(2,'Quỹ Hàng Xóm','community'),lot(3,'Chợ Mây','brown',60,50,[4,20,60,180,320,450]),tile(4,'Thuế Thu Nhập','tax',{tax:200}),rail(5,'Ga Hoa Giấy'),
  lot(6,'Bến Cò','light-blue',100,50,[6,30,90,270,400,550]),tile(7,'Bản Tin','event'),lot(8,'Vườn Sen','light-blue',100,50,[6,30,90,270,400,550]),lot(9,'Phố Gió','light-blue',120,50,[8,40,100,300,450,600]),
  tile(10,'Trạm Tạm Giữ','jail'),lot(11,'Phố Hồng','pink',140,100,[10,50,150,450,625,750]),util(12,'Điện Mặt Trời'),lot(13,'Xưởng Lụa','pink',140,100,[10,50,150,450,625,750]),lot(14,'Ngõ Hương','pink',160,100,[12,60,180,500,700,900]),rail(15,'Ga Phượng Đỏ'),
  lot(16,'Dốc Cà Phê','orange',180,100,[14,70,200,550,750,950]),tile(17,'Quỹ Hàng Xóm','community'),lot(18,'Phố Quế','orange',180,100,[14,70,200,550,750,950]),lot(19,'Vườn Cam','orange',200,100,[16,80,220,600,800,1000]),
  tile(20,'Công viên Bình Yên','parking'),lot(21,'Đại lộ San Hô','red',220,150,[18,90,250,700,875,1050]),tile(22,'Bản Tin','event'),lot(23,'Đồi Đỏ','red',220,150,[18,90,250,700,875,1050]),lot(24,'Phố Đèn Lồng','red',240,150,[20,100,300,750,925,1100]),rail(25,'Ga Thủy Triều'),
  lot(26,'Vịnh Nắng','yellow',260,150,[22,110,330,800,975,1150]),lot(27,'Bến Hoàng Kim','yellow',260,150,[22,110,330,800,975,1150]),util(28,'Nước Đầu Nguồn'),lot(29,'Chợ Trăng','yellow',280,150,[24,120,360,850,1025,1200]),
  tile(30,'Lệnh Tạm Giữ','goToJail'),lot(31,'Vườn Ngọc','green',300,200,[26,130,390,900,1100,1275]),lot(32,'Sườn Trúc','green',300,200,[26,130,390,900,1100,1275]),tile(33,'Quỹ Hàng Xóm','community'),lot(34,'Hồ Xanh','green',320,200,[28,150,450,1000,1200,1400]),rail(35,'Ga Mây Ngàn'),
  tile(36,'Bản Tin','event'),lot(37,'Bến Lam','dark-blue',350,200,[35,175,500,1100,1300,1500]),tile(38,'Thuế Xa Xỉ','tax',{tax:100}),lot(39,'Đỉnh Thiên Lam','dark-blue',400,200,[50,200,600,1400,1700,2000]),
];
export interface Player {id:number;name:string;bot:boolean;cash:number;position:number;jailed:number|null;bankrupt:boolean;jailCards:number}
export interface Holding {owner:number|null;level:number;mortgaged:boolean}
export interface Auction {space:number;bid:number;high:number|null;actor:number;passed:number[];lots?:Record<number,number>}
export interface Debt {from:number;to:number|null;amount:number;reason:string}
export interface Trade {from:number;to:number;give:number[];take:number[];giveCash:number;takeCash:number;giveCards?:number;takeCards?:number}
export interface Action {type:string;label?:string;space?:number;amount?:number;to?:number;give?:number[];take?:number[];giveCash?:number;takeCash?:number;giveCards?:number;takeCards?:number}
type Deck = 'event'|'community';
type Task =
 | {k:'finish'|'next'}
 | {k:'charge';debt:Debt}
 | {k:'auction';space:number;first:number}
 | {k:'move';who:number;destination:number;salary:boolean;railBonus?:boolean;utilityBonus?:boolean}
 | {k:'land';who:number;space:number;railBonus?:boolean;utilityBonus?:boolean}
 | {k:'release';who:number;walk?:number}
 | {k:'fee';who:number;space:number}
 | {k:'resume';phase:'roll'|'manage'|'debt'|'buy';debt?:Debt;pending?:number};
export interface Game {
 version:1; players:Player[];properties:Record<number,Holding>;turn:number;
 phase:'roll'|'buy'|'auction'|'debt'|'manage'|'trade'|'won'|'fee';
 pending:number|null;dice:[number,number]|null;auction:Auction|null;debt:Debt|null;trade:Trade|null;
 winner:number|null;log:string[];houses:number;hotels:number;
 rng:number;doubles:number;reroll:boolean;queue:Task[];decks:Record<Deck,number[]>;cards:Record<number,Deck[]>;
 fee:{who:number;space:number}|null;tradeBack:Extract<Task,{k:'resume'}>|null;
 turnNumber:number;lastBotTrade:Record<number,number>;
}
export const CLASSIC={startingCash:1500,salary:200,jailFine:50,houseSupply:32,hotelSupply:12} as const;
const propertyIDs=BOARD.filter(s=>s.price!==undefined).map(s=>s.id);
const groups=new Map<string,number[]>();
for(const s of BOARD) if(s.color) groups.set(s.color,[...(groups.get(s.color)??[]),s.id]);
const group=(id:number)=>groups.get(BOARD[id].color??'')??[id];
const mortgageValue=(i:number)=>BOARD[i].price!/2;
const interest=(i:number)=>Math.ceil(mortgageValue(i)/10);
const payoff=(i:number)=>mortgageValue(i)+interest(i);
const active=(g:Game)=>g.players.filter(p=>!p.bankrupt);
const cash=(g:Game,id:number)=>g.players[id].cash;
const byId=(g:Game,i:number)=>g.players[i];
const empty=():Holding=>({owner:null,level:0,mortgaged:false});
const record=(g:Game,s:string)=>{g.log=[...g.log.slice(-119),s]};
const rand=(g:Game,n:number)=>{g.rng=(Math.imul(g.rng,1664525)+1013904223)>>>0;return Math.floor(g.rng/4294967296*n)};
const roll=(g:Game):[number,number]=>[1+rand(g,6),1+rand(g,6)];
const diceTotal=(g:Game)=>g.dice?g.dice[0]+g.dice[1]:7;
const enqueue=(g:Game,...jobs:Task[])=>g.queue.unshift(...jobs);
const credit=(g:Game,i:number,n:number)=>{byId(g,i).cash+=n};
const label=(g:Game,i:number)=>byId(g,i).name;
const payment=(g:Game,from:number,to:number|null,amount:number,reason:string)=>{
  if(amount===0)return;
  credit(g,from,-amount);if(to!==null)credit(g,to,amount);
  record(g,`${label(g,from)} trả ${amount} cho ${to===null?'ngân hàng':label(g,to)} · ${reason}.`);
};
const charge=(from:number,to:number|null,amount:number,reason:string):Task=>({k:'charge',debt:{from,to,amount,reason}});
const nextActive=(g:Game,after:number)=>{for(let i=1;i<=g.players.length;i++){const n=(after+i)%g.players.length;if(!byId(g,n).bankrupt)return n}return after};
function shuffled(g:Game){const ids=Array.from({length:16},(_,i)=>i);for(let i=ids.length-1;i>0;i--){const j=rand(g,i+1);[ids[i],ids[j]]=[ids[j],ids[i]]}return ids}
export function createGame(input:{name:string;bot:boolean}[],seed:number=Date.now()):Game{
  if(input.length<2||input.length>6)throw Error('Billionaire Classic cần 2–6 người chơi.');
  const g:Game={version:1,players:input.map((p,id)=>({id,name:p.name.trim().slice(0,28)||`Người chơi ${id+1}`,bot:!!p.bot,cash:CLASSIC.startingCash,position:0,jailed:null,bankrupt:false,jailCards:0})),properties:Object.fromEntries(propertyIDs.map(i=>[i,empty()])),
    turn:0,phase:'roll',pending:null,dice:null,auction:null,debt:null,trade:null,winner:null,log:['Bắt đầu ván Billionaire Classic.'],houses:32,hotels:12,rng:seed>>>0,doubles:0,reroll:false,queue:[],decks:{event:[],community:[]},cards:Object.fromEntries(input.map((_,i)=>[i,[]])),fee:null,tradeBack:null,turnNumber:0,lastBotTrade:{}};
  g.decks.event=shuffled(g);g.decks.community=shuffled(g);
  // Equivalent to rolling both dice for first seat; tied leaders roll again.
  let contenders=g.players.map(p=>p.id);
  while(contenders.length>1){const scores=contenders.map(id=>({id,n:roll(g).reduce((a,b)=>a+b)}));const best=Math.max(...scores.map(s=>s.n));contenders=scores.filter(s=>s.n===best).map(s=>s.id)}
  g.turn=contenders[0];record(g,`${label(g,g.turn)} đi trước.`);
  return g;
}
export function currentPlayer(g:Game):Player{
  return byId(g,g.auction?.actor??g.trade?.to??g.debt?.from??g.fee?.who??g.turn);
}
const colorOwned=(g:Game,id:number,who:number)=>!!BOARD[id].color&&group(id).every(i=>g.properties[i].owner===who);
export function getRent(g:Game,id:number,dice=diceTotal(g),railBonus=false,utilBonus=false):number{
  const spot=BOARD[id],h=g.properties[id],owner=h?.owner;
  if(owner===null||owner===undefined||h.mortgaged)return 0;
  if(spot.kind==='rail'){const n=propertyIDs.filter(i=>BOARD[i].kind==='rail'&&g.properties[i].owner===owner).length;return 25*2**(n-1)*(railBonus?2:1)}
  if(spot.kind==='utility'){const n=propertyIDs.filter(i=>BOARD[i].kind==='utility'&&g.properties[i].owner===owner).length;return dice*(n===2||utilBonus?10:4)}
  return spot.rents![h.level]*(h.level===0&&colorOwned(g,id,owner)?2:1);
}
function jail(g:Game,who:number){
  const p=byId(g,who);p.position=10;p.jailed=0;g.doubles=0;g.reroll=false;
  record(g,`${p.name} bị tạm giữ.`);
  g.queue=g.queue.filter(t=>t.k!=='finish');
  enqueue(g,{k:'next'});
}
function getCard(g:Game,which:Deck,who:number){
  const cards=g.decks[which],n=cards.shift()!;
  const keep=which==='event'?7:4;
  if(n!==keep)cards.push(n);
  else {g.cards[who].push(which);byId(g,who).jailCards++}
  const names=which==='event'?['Trở về quảng trường','Đến Đỉnh Thiên Lam','Hẹn tại Phố Đèn Lồng','Thăm Phố Hồng','Tuyến dịch vụ gần nhất','Ga kế tiếp','Ga kế tiếp','Giấy miễn tạm giữ','Lùi ba ô','Lệnh tạm giữ','Tân trang mặt phố','Phạt chạy quá tốc độ','Chuyến tàu Hoa Giấy','Gặp mặt cổ đông','Thưởng đầu tư','Cổ tức thường niên']:['Trở về quảng trường','Sai số ngân hàng','Viện phí','Thu nhập chứng khoán','Giấy miễn tạm giữ','Lệnh tạm giữ','Quỹ kỳ nghỉ','Hoàn thuế','Mừng sinh nhật','Bảo hiểm đáo hạn','Chi phí chăm sóc','Học phí','Phí tư vấn','Sửa đường dân cư','Giải thưởng cộng đồng','Khoản thừa kế'];
  record(g,`${which==='event'?'Bản Tin':'Quỹ Hàng Xóm'}: ${names[n]}.`);
  const move=(destination:number,salary=true,extra:{railBonus?:boolean;utilityBonus?:boolean}={})=>enqueue(g,{k:'move',who,destination,salary,...extra});
  const take=(sum:number)=>{credit(g,who,sum);record(g,`${label(g,who)} nhận ${sum}.`)};
  const repairs=(house:number,hotel:number)=>propertyIDs.reduce((sum,i)=>{const h=g.properties[i];return sum+(h.owner!==who?0:h.level===5?hotel:h.level*house)},0);
  const neighbors=active(g).filter(p=>p.id!==who).map(p=>p.id).sort((a,b)=>(a-who+g.players.length)%g.players.length-(b-who+g.players.length)%g.players.length);
  if(which==='event'){
    if(n===0)move(0);if(n===1)move(39);if(n===2)move(24);if(n===3)move(11);
    if(n===4||n===5||n===6){let next=byId(g,who).position;const kind=n===4?'utility':'rail';do next=(next+1)%40; while(BOARD[next].kind!==kind);move(next,true,n===4?{utilityBonus:true}:{railBonus:true})}
    if(n===8)move((byId(g,who).position+37)%40,false);
    if(n===9)jail(g,who);
    if(n===10)enqueue(g,charge(who,null,repairs(25,100),names[n]));
    if(n===11)enqueue(g,charge(who,null,15,names[n]));
    if(n===12)move(5);
    if(n===13)enqueue(g,...neighbors.map(id=>charge(who,id,50,names[n])));
    if(n===14)take(150);if(n===15)take(50);
  }else{
    if(n===0)move(0);if(n===1)take(200);if(n===2)enqueue(g,charge(who,null,50,names[n]));if(n===3)take(50);
    if(n===5)jail(g,who);if(n===6)take(100);if(n===7)take(20);
    if(n===8)enqueue(g,...neighbors.map(id=>charge(id,who,10,names[n])));
    if(n===9)take(100);if(n===10)enqueue(g,charge(who,null,100,names[n]));if(n===11)enqueue(g,charge(who,null,50,names[n]));
    if(n===12)take(25);if(n===13)enqueue(g,charge(who,null,repairs(40,115),names[n]));if(n===14)take(10);if(n===15)take(100);
  }
}
function resolveLand(g:Game,who:number,id:number,railBonus=false,utilityBonus=false){
  const p=byId(g,who),s=BOARD[id],h=g.properties[id];
  record(g,`${p.name} đến ${s.name}.`);
  if(h){
    if(h.owner===null){g.pending=id;g.phase='buy';return true}
    if(h.owner!==who&&!h.mortgaged){const d=utilityBonus?roll(g).reduce((a,b)=>a+b):diceTotal(g);enqueue(g,charge(who,h.owner,getRent(g,id,d,railBonus,utilityBonus),`tiền thuê ${s.name}`))}
  }else if(s.kind==='tax')enqueue(g,charge(who,null,s.tax!,s.name));
  else if(s.kind==='goToJail')jail(g,who);
  else if(s.kind==='event'||s.kind==='community')getCard(g,s.kind,who);
  return false;
}
function beginAuction(g:Game,space:number,first:number,lots?:Record<number,number>,minimum=0){
  const ids=active(g).filter(p=>!lots||lots[p.id]!==undefined).map(p=>p.id);
  const actor=ids.includes(first)?first:ids.find(i=>i>first)??ids[0];
  g.pending=space;g.auction={space,bid:minimum,high:null,actor,passed:[],lots};g.phase='auction';
  record(g,lots?'Đấu giá công trình cuối.':`Đấu giá ${BOARD[space].name}.`);
}
function pump(g:Game){
  while(g.queue.length>0){
    const t=g.queue.shift()!;
    if(t.k==='finish'){
      if(byId(g,g.turn).bankrupt){enqueue(g,{k:'next'});continue}
      g.phase=g.reroll?'roll':'manage';g.reroll=false;return;
    }
    if(t.k==='next'){g.turnNumber=(g.turnNumber??0)+1;g.turn=nextActive(g,g.turn);g.doubles=0;g.reroll=false;g.dice=null;g.phase='roll';g.pending=null;return}
    if(t.k==='resume'){
      if(t.phase==='debt'){
        const owed=t.debt!;
        if(byId(g,owed.from).bankrupt||(owed.to!==null&&byId(g,owed.to).bankrupt))continue;
        g.phase='debt';g.debt=owed;g.pending=t.pending??null;return;
      }
      if(byId(g,g.turn).bankrupt){g.pending=null;g.debt=null;g.reroll=false;continue}
      g.phase=t.phase;g.debt=null;g.pending=t.pending??null;return;
    }
    if(t.k==='charge'){
      const d=t.debt;
      if(d.amount<=0||byId(g,d.from).bankrupt||(d.to!==null&&byId(g,d.to).bankrupt))continue;
      if(cash(g,d.from)<d.amount){g.debt=d;g.phase='debt';record(g,`${label(g,d.from)} cần huy động ${d.amount-cash(g,d.from)}.`);return}
      payment(g,d.from,d.to,d.amount,d.reason);
    }
    if(t.k==='auction'&&active(g).length>1&&g.properties[t.space].owner===null){beginAuction(g,t.space,t.first);return}
    if(t.k==='release'&&!byId(g,t.who).bankrupt){
      byId(g,t.who).jailed=null;
      if(t.walk!==undefined)enqueue(g,{k:'move',who:t.who,destination:(10+t.walk)%40,salary:true});
    }
    if(t.k==='move'&&!byId(g,t.who).bankrupt){
      const p=byId(g,t.who);
      if(t.salary&&(t.destination<p.position||t.destination===0)){credit(g,t.who,CLASSIC.salary);record(g,`${p.name} nhận ${CLASSIC.salary} qua quảng trường.`)}
      p.position=t.destination;enqueue(g,{k:'land',who:t.who,space:t.destination,railBonus:t.railBonus,utilityBonus:t.utilityBonus});
    }
    if(t.k==='land'&&!byId(g,t.who).bankrupt&&resolveLand(g,t.who,t.space,t.railBonus,t.utilityBonus))return;
    if(t.k==='fee'&&!byId(g,t.who).bankrupt&&g.properties[t.space].owner===t.who&&g.properties[t.space].mortgaged){
      g.fee={who:t.who,space:t.space};g.phase='fee';return;
    }
  }
  if(byId(g,g.turn).bankrupt){enqueue(g,{k:'next'});pump(g)}
  else g.phase='manage';
}
const action=(type:string,label:string,space?:number,amount?:number):Action=>({type,label,space,amount});
function canBuild(g:Game,id:number,who:number){
  const h=g.properties[id],ids=group(id);
  if(!colorOwned(g,id,who)||h.level>=5||ids.some(i=>g.properties[i].mortgaged))return false;
  const levels=ids.map(i=>g.properties[i].level);
  return h.level===Math.min(...levels)&&(h.level!==4||levels.every(n=>n>=4))&&(h.level===4?g.hotels:g.houses)>0;
}
function sellLevels(g:Game,who:number,id:number,all=false){
  const ids=all?group(id):[id];
  for(const i of ids){const h=g.properties[i],cost=BOARD[i].cost!;
    if(!h.level)continue;
    if(all){if(h.level===5)g.hotels++;else g.houses+=h.level;credit(g,who,h.level*cost/2);h.level=0}
    else {if(h.level===5){g.hotels++;g.houses-=4}else g.houses++;h.level--;credit(g,who,cost/2)}
  }
}
function addBuilding(g:Game,who:number,id:number,price:number){
  const h=g.properties[id];payment(g,who,null,price,`xây ${BOARD[id].name}`);
  if(h.level===4){g.hotels--;g.houses+=4}else g.houses--;
  h.level++;
}
function finishAuction(g:Game){
  const a=g.auction!;
  if(a.high!==null){
    const id=a.lots?.[a.high]??a.space;
    if(a.lots)addBuilding(g,a.high,id,a.bid);
    else{payment(g,a.high,null,a.bid,`đấu giá ${BOARD[id].name}`);g.properties[id].owner=a.high}
  }else record(g,'Không ai trả giá.');
  g.auction=null;g.pending=null;pump(g);
}
function advanceAuction(g:Game){
  const a=g.auction!,minimum=a.high===null?Math.max(10,a.bid):a.bid+1;
  const can=active(g).filter(p=>p.id!==a.high&&!a.passed.includes(p.id)&&cash(g,p.id)>=minimum&&(!a.lots||a.lots[p.id]!==undefined)).map(p=>p.id);
  if(!can.length){finishAuction(g);return}
  a.actor=can.find(id=>id>a.actor)??can[0];
}
const tradeAllowed=(g:Game,i:number,who:number)=>!!g.properties[i]&&g.properties[i].owner===who&&group(i).every(s=>g.properties[s].level===0);
const integer=(v:number)=>Number.isSafeInteger(v)&&v>=0;
const tradeOK=(g:Game,t:Trade)=>{
  const from=byId(g,t.from),to=byId(g,t.to);
  if(!from||!to||t.from===t.to||from.bankrupt||to.bankrupt||!integer(t.giveCash)||!integer(t.takeCash)||!integer(t.giveCards??0)||!integer(t.takeCards??0))return false;
  if(from.cash<t.giveCash||to.cash<t.takeCash||from.jailCards<(t.giveCards??0)||to.jailCards<(t.takeCards??0))return false;
  if(!t.give.length&&!t.take.length&&t.giveCash===t.takeCash&&(t.giveCards??0)===(t.takeCards??0))return false;
  if(new Set([...t.give,...t.take]).size!==t.give.length+t.take.length)return false;
  return t.give.every(i=>tradeAllowed(g,i,t.from))&&t.take.every(i=>tradeAllowed(g,i,t.to));
};
function assetActions(g:Game,who:number,liquidate=false):Action[]{
  const actions:Action[]=[];
  for(const id of propertyIDs){
    const s=BOARD[id],h=g.properties[id],ids=group(id);
    if(h.owner!==who)continue;
    if(!liquidate&&!h.mortgaged&&canBuild(g,id,who)&&cash(g,who)>=s.cost!)actions.push(action('build',h.level===4?`Xây khách sạn · ${s.name}`:`Xây nhà · ${s.name}`,id,s.cost));
    if(h.level&&h.level===Math.max(...ids.map(i=>g.properties[i].level))){
      if(h.level!==5||g.houses>=4)actions.push(action('sell',`Bán ${h.level===5?'khách sạn':'nhà'} · ${s.name}`,id,s.cost!/2));
      else if(id===ids.find(i=>g.properties[i].level===5))actions.push(action('sellSet',`Bán toàn bộ công trình nhóm ${s.name}`,id,ids.reduce((n,i)=>n+g.properties[i].level*s.cost!/2,0)));
    }
    if(!h.mortgaged&&ids.every(i=>g.properties[i].level===0))actions.push(action('mortgage',`Thế chấp · ${s.name}`,id,mortgageValue(id)));
    if(!liquidate&&h.mortgaged&&cash(g,who)>=payoff(id))actions.push(action('unmortgage',`Chuộc · ${s.name}`,id,payoff(id)));
  }
  return actions;
}
export function getActions(g:Game):Action[]{
  if(g.phase==='won')return [];
  const who=currentPlayer(g).id,p=byId(g,who);
  if(g.phase==='auction'){
    const a=g.auction!,minimum=a.high===null?Math.max(a.bid,10):a.bid+1;
    return [...(p.cash>=minimum?[action('bid',`Trả giá ${minimum}`,a.space,minimum)]:[]),action('pass','Bỏ giá')];
  }
  if(g.phase==='trade')return [action('acceptTrade','Chấp nhận giao dịch'),action('rejectTrade','Từ chối giao dịch')];
  if(g.phase==='fee'){
    const id=g.fee!.space;
    return [action('keepMortgage',`Giữ thế chấp · ${BOARD[id].name}`,id,interest(id)),...(p.cash>=payoff(id)?[action('releaseMortgage',`Chuộc ngay · ${BOARD[id].name}`,id,payoff(id))]:[])];
  }
  const options:Action[]=[];
  if(g.phase==='debt'){
    const d=g.debt!;
    if(p.cash>=d.amount)options.push(action('payDebt','Thanh toán khoản nợ',undefined,d.amount));
    else{
      const assets=assetActions(g,who,true);
      options.push(...assets);
      if(!assets.length)options.push(action('bankrupt','Tuyên bố phá sản'));
    }
    if(active(g).length>1)options.push(action('offerTrade','Đề nghị giao dịch'));
    return options;
  }
  if(g.phase==='roll'){
    options.push(action('roll',p.jailed===null?'Gieo xúc xắc':'Thử gieo đôi'));
    if(p.jailed!==null){options.push(action('bail','Nộp phí ra khỏi trạm',undefined,50));if(p.jailCards)options.push(action('jailCard','Dùng giấy miễn tạm giữ'))}
  }
  if(g.phase==='buy'){
    const id=g.pending!;
    if(p.cash>=BOARD[id].price!)options.push(action('buy',`Mua ${BOARD[id].name}`,id,BOARD[id].price));
    options.push(action('auction','Đưa ra đấu giá',id));
  }
  if(g.phase==='manage')options.push(action('end','Kết thúc lượt'));
  options.push(...assetActions(g,who));
  if(active(g).length>1)options.push(action('offerTrade','Đề nghị giao dịch'));
  return options;
}
function eliminate(g:Game,d:Debt){
  const p=byId(g,d.from),to=d.to,ids=propertyIDs.filter(i=>g.properties[i].owner===p.id);
  payment(g,p.id,to,p.cash,d.reason);
  p.bankrupt=true;g.debt=null;
  const replacements:Task[]=[];
  for(const i of ids){
    const h=g.properties[i];if(h.level===5)g.hotels++;else g.houses+=h.level;
    h.level=0;h.owner=to;
    if(to===null){h.mortgaged=false;replacements.push({k:'auction',space:i,first:nextActive(g,p.id)})}
    else if(h.mortgaged)replacements.push({k:'fee',who:to,space:i});
  }
  if(to===null)for(const deck of g.cards[p.id])g.decks[deck].push(deck==='event'?7:4);
  else{g.cards[to].push(...g.cards[p.id]);byId(g,to).jailCards+=p.jailCards}
  g.cards[p.id]=[];p.jailCards=0;p.jailed=null;
  record(g,`${p.name} phá sản và rời ván.`);
  if(active(g).length===1){
    g.winner=active(g)[0].id;g.pending=null;g.phase='won';g.queue=[];g.fee=null;
    record(g,`${label(g,g.winner)} thắng ván!`);return;
  }
  enqueue(g,...replacements);
  pump(g);
}
function diceTurn(g:Game,p:Player){
  g.dice=roll(g);
  const [a,b]=g.dice,n=a+b,isDouble=a===b;
  record(g,`${p.name} gieo ${a} + ${b}.`);
  if(p.jailed!==null){
    if(isDouble){p.jailed=null;g.reroll=false;enqueue(g,{k:'move',who:p.id,destination:10+n,salary:true},{k:'finish'})}
    else if(p.jailed<2){p.jailed++;enqueue(g,{k:'next'})}
    else{enqueue(g,charge(p.id,null,50,'phí ra khỏi trạm'),{k:'release',who:p.id,walk:n},{k:'finish'})}
  }else{
    g.doubles=isDouble?g.doubles+1:0;
    if(g.doubles===3)jail(g,p.id);
    else{g.reroll=isDouble;enqueue(g,{k:'move',who:p.id,destination:(p.position+n)%40,salary:true},{k:'finish'})}
  }
  pump(g);
}
const sc=(g:Game):Extract<Task,{k:'resume'}>=>{
  const phase=g.phase;
  if(phase!=='roll'&&phase!=='manage'&&phase!=='debt'&&phase!=='buy')throw Error('Chưa thể giao dịch.');
  return {k:'resume',phase,pending:g.pending??undefined,debt:g.debt??undefined};
};
export function applyAction(state:Game,a:Action):Game{
  const options=getActions(state);
  const option=options.find(o=>o.type===a.type&&(o.space===undefined||o.space===a.space||(a.type==='bid'&&a.space===undefined)));
  if(!option)throw Error('Thao tác không hợp lệ ở thời điểm này.');
  const g:Game=structuredClone(state),p=currentPlayer(g),i=p.id,id=option.space??-1;
  switch(a.type){
    case 'roll':diceTurn(g,p);break;
    case 'buy':payment(g,i,null,BOARD[id].price!,`mua ${BOARD[id].name}`);g.properties[id].owner=i;g.pending=null;pump(g);break;
    case 'auction':beginAuction(g,id,g.turn);break;
    case 'bid':{
      const auct=g.auction!,v=a.amount??option.amount!;
      if(!integer(v)||v<option.amount!||v>p.cash)throw Error('Giá đấu không hợp lệ.');
      auct.bid=v;auct.high=i;record(g,`${p.name} trả giá ${v}.`);advanceAuction(g);break;
    }
    case 'pass':g.auction!.passed.push(i);advanceAuction(g);break;
    case 'end':enqueue(g,{k:'next'});pump(g);break;
    case 'bail':enqueue(g,charge(i,null,50,'phí ra khỏi trạm'),{k:'release',who:i},{k:'resume',phase:'roll'});pump(g);break;
    case 'jailCard':{const deck=g.cards[i].shift()!;g.decks[deck].push(deck==='event'?7:4);p.jailCards--;p.jailed=null;break}
    case 'build':{
      const h=g.properties[id],remaining=h.level===4?g.hotels:g.houses;
      const lots:Record<number,number>={[i]:id};
      if(remaining===1){
        for(const other of active(g).filter(p=>p.id!==i)){
          const contender=propertyIDs.find(k=>g.properties[k].owner===other.id&&canBuild(g,k,other.id)&&((g.properties[k].level===4)===(h.level===4))&&other.cash>=BOARD[k].cost!);
          if(contender!==undefined)lots[other.id]=contender;
        }
      }
      if(Object.keys(lots).length>1){
        enqueue(g,sc(g));
        // Each player is offered their eligible street; passing declines the shortage auction.
        beginAuction(g,id,i,lots);
      }else addBuilding(g,i,id,BOARD[id].cost!);
      break;
    }
    case 'sell':sellLevels(g,i,id);break;
    case 'sellSet':sellLevels(g,i,id,true);break;
    case 'mortgage':g.properties[id].mortgaged=true;credit(g,i,mortgageValue(id));record(g,`${p.name} thế chấp ${BOARD[id].name}.`);break;
    case 'unmortgage':payment(g,i,null,payoff(id),'chuộc tài sản');g.properties[id].mortgaged=false;break;
    case 'keepMortgage':g.fee=null;enqueue(g,charge(i,null,interest(id),'phí giữ thế chấp'));pump(g);break;
    case 'releaseMortgage':g.fee=null;payment(g,i,null,payoff(id),'chuộc tài sản');g.properties[id].mortgaged=false;pump(g);break;
    case 'payDebt':{const d=g.debt!;payment(g,i,d.to,d.amount,d.reason);g.debt=null;pump(g);break}
    case 'bankrupt':eliminate(g,g.debt!);break;
    case 'offerTrade':{
      if(!Number.isInteger(a.to)||!Array.isArray(a.give)||!Array.isArray(a.take))throw Error('Chọn người và tài sản muốn giao dịch.');
      const t:Trade={from:i,to:a.to!,give:[...a.give],take:[...a.take],giveCash:a.giveCash??0,takeCash:a.takeCash??0,giveCards:a.giveCards??0,takeCards:a.takeCards??0};
      if(!tradeOK(g,t))throw Error('Tài sản, tiền hoặc giấy miễn tạm giữ không hợp lệ.');
      if(p.bot)(g.lastBotTrade??={})[i]=g.turnNumber??0;
      g.tradeBack=sc(g);g.trade=t;g.debt=null;g.phase='trade';record(g,`${p.name} đề nghị giao dịch với ${label(g,t.to)}.`);break;
    }
    case 'acceptTrade':
    case 'rejectTrade':{
      const t=g.trade!,back=g.tradeBack!,fees:Task[]=[];
      if(a.type==='acceptTrade'){
        if(!tradeOK(g,t))throw Error('Đề nghị không còn hợp lệ.');
        if(t.giveCash)payment(g,t.from,t.to,t.giveCash,'giao dịch');
        if(t.takeCash)payment(g,t.to,t.from,t.takeCash,'giao dịch');
        // Snapshot packets first: cards received in this deal cannot be given back as its payment.
        const fromCards=g.cards[t.from].splice(0,t.giveCards??0),toCards=g.cards[t.to].splice(0,t.takeCards??0);
        g.cards[t.from].push(...toCards);g.cards[t.to].push(...fromCards);
        byId(g,t.from).jailCards=g.cards[t.from].length;byId(g,t.to).jailCards=g.cards[t.to].length;
        for(const [ids,who] of [[t.give,t.to],[t.take,t.from]] as const){
          for(const x of ids){g.properties[x].owner=who;if(g.properties[x].mortgaged)fees.push({k:'fee',who,space:x})}
        }
        record(g,'Giao dịch đã chốt.');
      }else record(g,'Giao dịch bị từ chối.');
      g.trade=null;g.tradeBack=null;enqueue(g,...fees,back);pump(g);break;
    }
  }
  return g;
}
function botOffer(g:Game,p:Player):Action|null{
  const age=(g.turnNumber??0)-(g.lastBotTrade?.[p.id]??-100);
  if(age<g.players.length*3||p.cash<500)return null;
  // Prefer the street that would create a set; in a fragmented game, acquire the second member first.
  const desired=BOARD.filter(s=>{
    if(!s.color)return false;
    const h=g.properties[s.id],who=h.owner;
    if(who===null||who===p.id||h.mortgaged||!tradeAllowed(g,s.id,who))return false;
    const ids=group(s.id);
    return ids.some(i=>g.properties[i].owner===p.id)&&!ids.every(i=>g.properties[i].owner===who);
  }).sort((a,b)=>{
    const score=(s:Space)=>group(s.id).filter(i=>g.properties[i].owner===p.id).length*500+s.price!;
    return score(b)-score(a);
  });
  for(const s of desired){
    const target=g.properties[s.id].owner!,theirHolding=group(s.id).filter(k=>g.properties[k].owner===target).length;
    // A target who has a strong position in the same group commands a larger premium.
    const complete=group(s.id).filter(k=>g.properties[k].owner===p.id).length===group(s.id).length-1;
    const amount=Math.ceil(s.price!*(theirHolding>1?1.9:complete?1.65:1.45));
    if(p.cash-amount>=220)return {type:'offerTrade',label:'Đề nghị mua để gom nhóm màu',to:target,give:[],take:[s.id],giveCash:amount,takeCash:0};
  }
  return null;
}
export function botAction(g:Game):Action|null{
  const all=getActions(g),pick=(t:string)=>all.find(a=>a.type===t);
  const p=currentPlayer(g);
  if(g.phase==='auction'){
    const bid=pick('bid'),a=g.auction!;
    if(!bid)return pick('pass')??null;
    const id=a.lots?.[p.id]??a.space,limit=a.lots?BOARD[id].cost!*1.3:BOARD[id].price!*0.95;
    // Avoid emptying the bank account while still pursuing a color group.
    const synergy=(!a.lots&&group(id).some(k=>g.properties[k].owner===p.id))?1.2:1;
    const cap=Math.min(p.cash,limit*synergy,Math.max(25,p.cash-100));
    if(bid.amount!>cap)return pick('pass')??null;
    return {...bid,amount:Math.min(Math.floor(cap),bid.amount!+Math.floor((BOARD[id].price??100)/12))};
  }
  if(g.phase==='trade'){
    const t=g.trade!;
    const estimated=(ids:number[],before:number,after:number)=>ids.reduce((total,id)=>{
      const tile=BOARD[id],h=g.properties[id],same=group(id).filter(k=>g.properties[k].owner===before).length;
      // Keep a price premium for a viable district or a clear route to gaining a monopoly.
      const multiplier=tile.kind!=='property'?1.15:same>1?1.55:1.18;
      const complete=g.properties[id].owner!==after&&group(id).every(k=>k===id||g.properties[k].owner===after);
      return total+(h.mortgaged?mortgageValue(id):tile.price!)*(multiplier+(complete&&tile.kind==='property'?.08:0));
    },0);
    const got=t.giveCash+estimated(t.give,t.from,p.id)+(t.giveCards??0)*40,gave=t.takeCash+estimated(t.take,p.id,t.from)+(t.takeCards??0)*40;
    return pick(got>=gave*1.08?'acceptTrade':'rejectTrade')??null;
  }
  if(g.phase==='fee')return pick(p.cash>350?'releaseMortgage':'keepMortgage')??pick('keepMortgage')??null;
  if(g.phase==='debt')return pick('payDebt')??pick('sell')??pick('sellSet')??pick('mortgage')??pick('bankrupt')??null;
  if(g.phase==='buy')return (p.cash-BOARD[g.pending!].price!>=80?pick('buy'):null)??pick('auction')??null;
  if(g.phase==='roll')return pick('jailCard')??(p.cash>350?pick('bail'):null)??pick('roll')??null;
  if(g.phase==='manage'){
    const build=all.filter(a=>a.type==='build'&&p.cash-a.amount!>=160).sort((a,b)=>(BOARD[b.space!].rents?.[1]??0)-(BOARD[a.space!].rents?.[1]??0))[0];
    return build??(p.cash>450?pick('unmortgage'):null)??botOffer(g,p)??pick('end')??null;
  }
  return null;
}
