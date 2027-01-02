import type {PublicPlayerInfo} from "../../ui/MatchExperience";

/** Counts only: the caller must explicitly project local hands or server views. */
type PublicSeatCounts={id:string;name:string;handCount:number;capturedCount:number;trophies:number};
export function splPublicPlayers(seats:readonly PublicSeatCounts[],actor:string|null|undefined):PublicPlayerInfo[]{
 return seats.map(p=>({id:p.id,name:p.name,active:p.id===actor,stats:[
  {label:"Hand",value:p.handCount},{label:"Captured",value:p.capturedCount},{label:"Trophies",value:p.trophies}
 ]}));
}
