import type {GameState} from "@boardgame-hub/abyss-relay/types";
import type {PublicPlayerInfo} from "../../../ui/MatchExperience";
export function abyssPublicPlayers(state:GameState):PublicPlayerInfo[]{
 return state.players.map((p,i)=>({id:p.id,name:p.name,active:state.phase==="playing"&&state.currentPlayerIndex===i,stats:[
  {label:"Score",value:p.collected.reduce((sum,t)=>sum+t.value,0)},
  {label:"Cargo bundles",value:p.cargo.length},{label:"Recovered treasures",value:p.collected.length},
  {label:"Position",value:p.diver.position},{label:"Direction",value:p.diver.direction}
 ],details:<><h3>Carried treasure levels</h3><div className="bgh-match-items">{p.cargo.map(b=><span key={b.id}>{b.treasures.map(t=>"L"+t.level).join(" · ")}</span>)}</div><h3>Recovered treasures</h3><div className="bgh-match-items">{p.collected.map(t=><span key={t.id}>L{t.level} · {t.value} pts</span>)}</div></>}));
}
