import type {PublicPlayerInfo} from "../../ui/MatchExperience";
import {bonuses,COLORS,ENERGIES,LIMIT,score,total,type Player,type State} from "./engine";
import {GEM_LABELS,labels,type Language} from "./i18n";

type PublicSource=Pick<State,"phase"|"turn">&{players:readonly (Player&{sealedCount?:number})[]};

/** Local and per-seat server views share public counts only.
 * Never place a reserved card's id, name, image, cost or other face data in MatchInfo. */
export function gemstonePublicPlayers(state:PublicSource,lang:Language):PublicPlayerInfo[]{
 const t=labels[lang],vi=lang==="vi";
 return state.players.map((p,i)=>{
  const discount=bonuses(p);
  return {id:p.id,name:p.name,active:state.phase!=="finished"&&state.turn===i,stats:[
   {label:vi?"Điểm chiến thắng":"Victory points",value:score(p)+" VP"},
   {label:t.gems,value:total(p.tokens)+"/"+LIMIT},
   {label:vi?"Thẻ đã mua":"Purchased",value:p.built.length},
   {label:t.reserved,value:p.sealedCount??p.sealed.length},
   {label:t.nobles,value:p.guardians.length}
  ],details:<>
   <h3>{t.gems}</h3><div className="bgh-match-items">{ENERGIES.map(c=><span key={c}>{GEM_LABELS[lang][c]} · {p.tokens[c]}</span>)}</div>
   <h3>{t.discount}</h3><div className="bgh-match-items">{COLORS.map(c=><span key={c}>{GEM_LABELS[lang][c]} · {discount[c]}</span>)}</div>
  </>};
 });
}
