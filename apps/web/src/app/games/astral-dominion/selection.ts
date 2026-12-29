import {COLORS,ENERGIES,type Action,type Energy,type State,available,total,LIMIT} from "./engine";
export type SelectionMode = "collect" | "exchange" | "return";
export function selectionOptions(s:State,mode:SelectionMode):{action?:Action;tokens:Energy[]}[]{
 if(mode==="return"){
   if(s.phase!=="return")return [];
   const player=s.players[s.turn], n=total(player.tokens)-LIMIT, result:{tokens:Energy[]}[]=[];
   const walk=(tokens:Energy[],start:number)=>{if(tokens.length===n){result.push({tokens});return;}
     for(let i=start;i<ENERGIES.length;i++){const c=ENERGIES[i];if(tokens.filter(x=>x===c).length<player.tokens[c])walk([...tokens,c],i);}
   };
   walk([],0);return result;
 }
 return available(s).flatMap<{action?:Action;tokens:Energy[]}>(a=>mode==="collect"&&a.kind==="gather"?[{action:a,tokens:a.colors as Energy[]}]:mode==="collect"&&a.kind==="focus"?[{action:a,tokens:[a.color,a.color] as Energy[]}]:mode==="exchange"&&a.kind==="transmute"?[{action:a,tokens:a.colors as Energy[]}]:[]);
}
export function matchesPrefix(candidate:readonly Energy[],picked:readonly Energy[]){
 return picked.length<=candidate.length&&ENERGIES.every(c=>picked.filter(x=>x===c).length<=candidate.filter(x=>x===c).length);
}
export function canPick(options:ReturnType<typeof selectionOptions>,picked:readonly Energy[],color:Energy){return options.some(o=>matchesPrefix(o.tokens,[...picked,color]));}
export function completedOption(options:ReturnType<typeof selectionOptions>,picked:readonly Energy[]){return options.find(o=>o.tokens.length===picked.length&&matchesPrefix(o.tokens,picked));}
export function allowedColors(mode:SelectionMode):readonly Energy[]{return mode==="return"?ENERGIES:COLORS;}
