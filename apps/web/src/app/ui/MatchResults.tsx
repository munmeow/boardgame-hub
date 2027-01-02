import type { ReactNode } from "react";
import "./match-presentation.css";
import {matchCopy} from "./matchCopy";
import {matchActionUnavailableReason,type MatchActionState} from "./matchActionPolicy";

type MatchResultsProps = {
  className: string;
  children: ReactNode;
} & (
  | { modal?: false; overlay?: never }
  | { modal: true; overlay?: boolean; label: string; labelledBy?: never }
  | { modal: true; overlay?: boolean; label?: never; labelledBy: string }
);

export function MatchResults(props: MatchResultsProps) {
  const panel = (
    <section className={props.className}
      role={props.modal ? "dialog" : undefined}
      aria-modal={props.modal ? true : undefined}
      aria-label={props.modal ? props.label : undefined}
      aria-labelledby={props.modal ? props.labelledBy : undefined}>
      {props.children}
    </section>
  );
  return props.modal&&props.overlay?<div className="bgh-results-overlay">{panel}</div>:panel;
}

export function ResultsActions({ className, onViewBoard, onPlayAgain, replayClass, replayDisabled, replayState, language="en" }: {
  className: string;
  onViewBoard: () => void;
  onPlayAgain: () => void;
  replayClass?: string;
  replayDisabled?: boolean;
  replayState?: MatchActionState;
  language?:"en"|"vi";
}) {
  const t=matchCopy(language);
  const reason=replayState?matchActionUnavailableReason(replayState):null;
  const disabled=!!replayDisabled||!!reason;
  return (
    <div className={className+" bgh-result-action-group"}>
      <button type="button" onClick={onViewBoard}>{t.viewBoard}</button>
      <button type="button" className={replayClass} disabled={disabled} onClick={onPlayAgain}>{t.playAgain}</button>
      {disabled&&<p className="bgh-match-action-hint" role="status">{t[reason??"rematchUnavailable"]}</p>}
    </div>
  );
}

/** Online-only rematch; guests get an explicit waiting state. Never retries. */
export function RematchControl({state,onRematch,language="en",className,label,waitingLabel}:{state:MatchActionState;onRematch:()=>void;language?:"en"|"vi";className?:string;label?:string;waitingLabel?:string}){
 const t=matchCopy(language);
 const reason=matchActionUnavailableReason(state);
 if(!state.selfId||state.hostId!==state.selfId)return <p role="status">{reason==="waitHost"?(waitingLabel??t.waitHost):t[reason??"waitHost"]}</p>;
 return <><button type="button" className={className} disabled={!!reason} onClick={()=>{if(!reason)onRematch();}}>{label??t.rematch}</button>{reason&&<p className="bgh-match-action-hint" role="status">{t[reason]}</p>}</>;
}

export function RankMark({rank}:{rank:number}){return <span className="bgh-result-rank" data-winner={rank===1} aria-label={"Rank "+rank}>#{rank}</span>}
export function ResultHeading({winners,language="en",label}:{winners:string[];language?:"en"|"vi";label?:string}){
 const vi=language==="vi";
 return <header className="bgh-result-heading"><h2>{winners.length?winners.join(" & ")+(winners.length>1?(vi?" hòa!":" tie!"):(vi?" chiến thắng!":" wins!")):(vi?"Kết thúc trận":"Match complete")}</h2><p>{label??(vi?"Kết quả":"Final results")}</p></header>;
}
/** Rows are already ranked by the game rules; never sort by points here. */
export function Standings({rows,language="en"}:{rows:{id:string;rank:number;name:string;score:ReactNode;detail?:ReactNode}[];language?:"en"|"vi"}){
 const vi=language==="vi";
 return <table className="bgh-match-standings"><thead><tr><th>{vi?"Người chơi":"Player"}</th><th>{vi?"Chi tiết":"Details"}</th><th>{vi?"Điểm":"Score"}</th></tr></thead><tbody>{rows.map(r=><tr key={r.id} data-winner={r.rank===1}><td><RankMark rank={r.rank}/>{r.name}</td><td>{r.detail}</td><td><strong>{r.score}</strong></td></tr>)}</tbody></table>;
}

/** A pure score breakdown: the game computes the values and ranks. */
export function ScoreBreakdown({items,note,className=""}:{items:{id:string;label:ReactNode;value:ReactNode;count?:number}[];note?:ReactNode;className?:string}){
 return <div className={"bgh-score-breakdown "+className}>
  {items.map(item=><div key={item.id}><span>{item.label}{item.count!==undefined&&<> <small>({item.count})</small></>}</span><b>{item.value}</b></div>)}
  {note}
 </div>;
}

/** Optional visual breakdown of nonnegative score sources. Ranking remains in
 * the engine. Provide translated source labels; zero totals show an empty track. */
export function ScoreComposition({segments,label,className=""}:{segments:{id:string;label:string;value:number}[];label:string;className?:string}){
 const valid=segments.filter(segment=>Number.isFinite(segment.value)&&segment.value>=0);
 const total=valid.reduce((sum,segment)=>sum+segment.value,0);
 return <div className={"bgh-score-composition "+className} role="img" aria-label={label+": "+valid.map(segment=>segment.label+" "+segment.value).join(" · ")}>
  {total>0&&valid.map((segment,index)=>segment.value>0?<span key={segment.id} data-source={index} style={{flexGrow:segment.value,flexBasis:0}} title={segment.label+": "+segment.value}/>:null)}
 </div>;
}
