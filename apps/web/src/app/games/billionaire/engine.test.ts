import {describe,it,expect} from 'vitest';
import {BOARD,botAction,createGame,currentPlayer,getActions,applyAction,getRent,type Game} from './engine';
const game=(n=3,seed=19)=>{const g=createGame(Array.from({length:n},(_,i)=>({name:'Player '+i,bot:true})),seed);g.turn=0;return g};
const action=(g:Game,type:string,space?:number)=>{const a=getActions(g).find(x=>x.type===type&&(space===undefined||space===x.space));expect(a,type).toBeDefined();return applyAction(g,a!)};
const seeded=(a:number,b:number)=>{
  for(let seed=0;seed<100000;seed++){const x=(Math.imul(seed,1664525)+1013904223)>>>0,y=(Math.imul(x,1664525)+1013904223)>>>0;if(1+Math.floor(x/4294967296*6)===a&&1+Math.floor(y/4294967296*6)===b)return seed}
  throw Error('Could not seed dice');
};
const chooseDice=(g:Game,a:number,b:number)=>{g.rng=seeded(a,b);return action(g,'roll')};
const own=(g:Game,id:number,p:number,level=0,mortgaged=false)=>{g.properties[id]={owner:p,level,mortgaged}};
describe('Billionaire Classic rules',()=>{
  it('sets up the 40-space board, 28 deeds, 32 houses, 12 hotels, and reproducible games',()=>{
    expect(BOARD.map(x=>x.id)).toEqual(Array.from({length:40},(_,i)=>i));
    const g=game();
    expect(g).toEqual(game());expect(Object.keys(g.properties)).toHaveLength(28);
    expect(g.houses).toBe(32);expect(g.hotels).toBe(12);
    expect(g.players.map(p=>p.cash)).toEqual([1500,1500,1500]);
  });
  it('credits one salary while crossing start, then buys an unowned deed',()=>{
    const g=game();g.players[0].position=36;
    const landed=chooseDice(g,2,3);
    expect(landed.pending).toBe(1);expect(landed.players[0].cash).toBe(1700);
    const bought=action(landed,'buy');
    expect(bought.properties[1].owner).toBe(0);expect(bought.players[0].cash).toBe(1640);
    expect(bought.phase).toBe('manage');expect(landed.properties[1].owner).toBe(null);
  });
  it('auctions unbought property including the original lander, validating initial and raised bids',()=>{
    const g=game();g.players[0].position=0;
    const landed=chooseDice(g,2,3);
    const bidding=action(landed,'auction');
    expect(currentPlayer(bidding).id).toBe(0);
    expect(()=>applyAction(bidding,{type:'bid',space:5,amount:9})).toThrow();
    expect(()=>applyAction(bidding,{type:'bid',space:5,amount:1501})).toThrow();
    const first=applyAction(bidding,{type:'bid',space:5,amount:25});
    expect(currentPlayer(first).id).toBe(1);expect(()=>applyAction(first,{type:'bid',space:5,amount:25})).toThrow();
    const bought=action(action(first,'pass'),'pass');
    expect(bought.properties[5].owner).toBe(0);expect(bought.players[0].cash).toBe(1475);
  });
  it('preserves empty ownership and all cash if the auction has no bidders',()=>{
    let g=chooseDice(game(),2,3);g=action(g,'auction');
    g=action(action(action(g,'pass'),'pass'),'pass');
    expect(g.properties[5].owner).toBe(null);expect(g.players.every(p=>p.cash===1500)).toBe(true);
  });
  it('charges full-set rent but does not charge for a mortgaged tile; includes mortgaged sets in rent multipliers',()=>{
    const g=game();own(g,1,1);own(g,3,1,0,true);
    own(g,5,1);own(g,15,1,0,true);own(g,25,1);
    own(g,12,1);own(g,28,1,0,true);
    expect(getRent(g,1)).toBe(4);expect(getRent(g,3)).toBe(0);
    expect(getRent(g,5)).toBe(100);expect(getRent(g,5,7,true)).toBe(200);
    expect(getRent(g,12,7)).toBe(70);expect(getRent(g,28,7)).toBe(0);
  });
  it('goes to jail on third consecutive double without resolving the target or gaining another turn',()=>{
    const g=game();g.players[0].position=36;g.doubles=2;
    const jailed=chooseDice(g,2,2);
    expect(jailed.turn).toBe(1);expect(jailed.players[0].position).toBe(10);expect(jailed.players[0].jailed).toBe(0);
    expect(jailed.players[0].cash).toBe(1500);expect(jailed.doubles).toBe(0);expect(jailed.queue).toEqual([]);
  });
  it('uses the same third failed jail roll after paying and gives no extra turn for successful doubles in jail',()=>{
    const g=game();g.players[0].position=10;g.players[0].jailed=2;
    const freed=chooseDice(g,2,3);expect(freed.players[0].position).toBe(15);expect(freed.players[0].cash).toBe(1450);
    expect(freed.pending).toBe(15);expect(freed.players[0].jailed).toBe(null);
    g.players[0].jailed=1;
    const doubled=chooseDice(g,2,2);expect(doubled.pending).toBe(14);expect(doubled.players[0].cash).toBe(1500);
    expect(action(doubled,'buy').phase).toBe('manage');
  });
  it('keeps a jail card outside its deck until played',()=>{
    const g=game();g.players[0].position=2;g.decks.event=[7,...g.decks.event.filter(x=>x!==7)];
    const drawn=chooseDice(g,2,3);
    expect(drawn.players[0].jailCards).toBe(1);
    expect(drawn.decks.event).not.toContain(7);
    drawn.phase='roll';drawn.players[0].jailed=0;drawn.players[0].position=10;
    const used=action(drawn,'jailCard');
    expect(used.players[0].jailed).toBe(null);expect(used.decks.event.at(-1)).toBe(7);
  });
  it('does not pay a Free Parking jackpot',()=>{
    const g=game();g.players[0].position=15;
    const parked=chooseDice(g,2,3);
    expect(parked.phase).toBe('manage');expect(parked.players[0].cash).toBe(1500);
  });
  it('builds and sells evenly, restricts mortgages while buildings exist, and exchanges hotel for houses',()=>{
    let g=game();own(g,1,0);own(g,3,0);
    g=action(g,'build',1);expect(getActions(g).some(a=>a.type==='build'&&a.space===1)).toBe(false);
    expect(getActions(g).some(a=>a.type==='mortgage'&&a.space===3)).toBe(false);
    g=action(g,'build',3);expect(g.houses).toBe(30);
    for(let j=1;j<4;j++){g=action(g,'build',1);g=action(g,'build',3)}
    expect(g.houses).toBe(24);
    g=action(g,'build',1);expect(g.houses).toBe(28);expect(g.hotels).toBe(11);expect(g.properties[1].level).toBe(5);
    g=action(g,'sell',1);expect(g.houses).toBe(24);expect(g.hotels).toBe(12);expect(g.properties[1].level).toBe(4);
  });
  it('auction for contested last house places it in the winning player’s color group',()=>{
    let g=game();own(g,1,0);own(g,3,0);own(g,6,1);own(g,8,1);own(g,9,1);g.houses=1;
    g=action(g,'build',1);expect(g.phase).toBe('auction');
    g=action(g,'pass');expect(currentPlayer(g).id).toBe(1);
    g=action(g,'bid');expect(g.phase).toBe('roll');expect(g.properties[6].level).toBe(1);expect(g.houses).toBe(0);
  });
  it('uses even liquidation then transfers verified payment and preserves nonnegative cash',()=>{
    const g=game();own(g,5,1);own(g,1,0);g.players[0].cash=0;
    let debt=chooseDice(g,2,3);
    expect(debt.phase).toBe('debt');expect(debt.debt?.amount).toBe(25);
    debt=action(debt,'mortgage',1);debt=action(debt,'payDebt');
    expect(debt.players[0].cash).toBe(5);expect(debt.players[1].cash).toBe(1525);
  });
  it('processes minimum fee for a trade with a mortgaged deed and supports accepting or rejecting only a valid offer',()=>{
    const g=game();own(g,5,1,0,true);
    const offered=applyAction(g,{type:'offerTrade',to:1,give:[],take:[5],giveCash:50,takeCash:0});
    expect(currentPlayer(offered).id).toBe(1);
    expect(action(offered,'rejectTrade').properties[5].owner).toBe(1);
    const accepted=action(offered,'acceptTrade');expect(accepted.phase).toBe('fee');
    expect(currentPlayer(accepted).id).toBe(0);expect(accepted.properties[5].owner).toBe(0);
    const paid=action(accepted,'keepMortgage',5);
    expect(paid.players[0].cash).toBe(1440);expect(paid.players[1].cash).toBe(1550);expect(paid.phase).toBe('roll');
    expect(()=>applyAction(g,{type:'offerTrade',to:1,give:[5],take:[],giveCash:0,takeCash:0})).toThrow();
  });
  it('skips a bankrupt actor when resuming a trade from the roll phase',()=>{
    let g=game();own(g,5,1,0,true);g.players[0].cash=0;
    g=applyAction(g,{type:'offerTrade',to:1,give:[],take:[5],giveCash:0,takeCash:0});
    g=action(g,'acceptTrade');g=action(g,'keepMortgage',5);
    expect(g.debt?.from).toBe(0);
    g=action(g,'bankrupt');expect(g.phase).toBe('auction');
    g=action(action(g,'pass'),'pass');
    expect(g.players[0].bankrupt).toBe(true);expect(g.players[0].cash).toBe(0);
    expect(g.turn).toBe(1);expect(currentPlayer(g).bankrupt).toBe(false);expect(g.phase).toBe('roll');
  });
  it('ends the game when the only other player goes bankrupt',()=>{
    let g=game(2);own(g,5,1);g.players[0].cash=3;
    g=chooseDice(g,2,3);g=action(g,'bankrupt');
    expect(g.phase).toBe('won');expect(g.winner).toBe(1);expect(g.players[1].cash).toBe(1503);expect(getActions(g)).toEqual([]);
  });
  it('keeps simulation actions legal and balances every finite piece through a completed seeded match',()=>{
    for(const count of [2,4,6]){
      let g=createGame(Array.from({length:count},(_,i)=>({name:'Bot '+i,bot:true})),19);
      for(let step=0;g.phase!=='won'&&step<12000;step++){
        const move=botAction(g);
        expect(move).not.toBeNull();expect(currentPlayer(g).bankrupt).toBe(false);
        g=applyAction(g,move!);
        expect(g.players.every(p=>p.cash>=0)).toBe(true);
        const claims=Object.values(g.properties);
        expect(g.houses+claims.reduce((sum,h)=>sum+(h.level===5?0:h.level),0)).toBe(32);
        expect(g.hotels+claims.filter(h=>h.level===5).length).toBe(12);
      }
      expect(g.phase).toBe('won');expect(g.players.filter(p=>!p.bankrupt)).toHaveLength(1);
    }
  });
});
