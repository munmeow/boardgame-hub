import type { PlayerSpec, RNG } from "@boardgame-hub/game-core";
export const inventory = {werewolf:2,minion:1,mason:2,seer:1,robber:1,troublemaker:1,drunk:1,insomniac:1,hunter:1,tanner:1,villager:3} as const;
export type Role = keyof typeof inventory;
export const nightOrder = ["werewolf","minion","mason","seer","robber","troublemaker","drunk","insomniac"] as const;
const preset: readonly Role[] = ["werewolf","werewolf","seer","robber","troublemaker","villager","minion","drunk","insomniac","hunter","tanner","villager","villager"];
export function validateDeck(n:number, deck:readonly Role[]): boolean {
  if (!Number.isInteger(n)||n<3||n>10||!Array.isArray(deck)||deck.length!==n+3) return false;
  const counts = new Map<Role,number>();
  for(const role of deck){
    if(!Object.hasOwn(inventory,role)) return false;
    const count=(counts.get(role)??0)+1;
    if(count>inventory[role]) return false;
    counts.set(role,count);
  }
  return !!counts.get("werewolf") && (counts.get("mason")??0)!==1 &&
    (!counts.get("insomniac")||!!counts.get("robber")||!!counts.get("troublemaker"));
}
export function defaultDeck(n:number): Role[] {
  const deck=preset.slice(0,n+3);
  if(!validateDeck(n,deck)) throw new Error("Invalid player count");
  return deck;
}
export function deal(players:readonly PlayerSpec[],rng:RNG,deck:readonly Role[]=defaultDeck(players.length)){
  if(!validateDeck(players.length,deck)||players.some(p=>!p.id||p.bot!==undefined)||new Set(players.map(p=>p.id)).size!==players.length) throw new Error("Invalid setup");
  const cards=deck.map((role,i)=>({id:i,role}));
  for(let i=cards.length-1;i>0;i--){
    const value=rng();
    if(!Number.isFinite(value)||value<0||value>=1) throw new Error("Invalid RNG");
    const j=Math.floor(value*(i+1));
    [cards[i],cards[j]]=[cards[j],cards[i]];
  }
  return {players:players.map(({id,name})=>({id,name})),cards,original:cards.slice(0,players.length).map(c=>c.role),positions:cards.map(c=>c.id)};
}
