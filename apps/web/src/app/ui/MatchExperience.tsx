import {useEffect,useId,useRef,useState,type ReactNode} from "react";
import {useMatchPreference,setMatchPreferences} from "../experience/preferences";
import {playGameSound} from "../gameSound";
import GameSoundButton from "../GameSoundButton";
import FullscreenButton from "../FullscreenButton";
import {pageTitle,shouldFlagTurn} from "../experience/pageTitle";
import {matchCopy,type MatchLanguage} from "./matchCopy";
import {useControlledDialog} from "./useControlledDialog";
import "./match-experience.css";

export type PublicPlayerInfo={id:string;name:string;active?:boolean;status?:string;stats:{label:string;value:ReactNode}[];details?:ReactNode};
export type PublicMatchEvent={id:string|number;player?:string;text:string};
export const MATCH_EVENT_LIMIT=50;
/** Newest first. Only caller-projected public events belong here. */
export function recentMatchEvents(events:readonly PublicMatchEvent[]){return events.slice(0,MATCH_EVENT_LIMIT);}
export function appendMatchEvent(events:PublicMatchEvent[],event:PublicMatchEvent|null){
 if(!event||!event.text||events.some(item=>item.id===event.id))return events;
 return recentMatchEvents([event,...events]);
}
type Language=MatchLanguage;

/** Single shared toolbar owner. Game-specific actions stay outside this component. */
export function MatchToolbar({online=false,rules}:{online?:boolean;rules:ReactNode}){
 return <div className="bgh-match-toolbar bgh-game-tools" data-match-toolbar="true">{rules}<GameSoundButton/><MatchSettings online={online}/><FullscreenButton/></div>;
}

export function MatchSettings({online=false,language="en"}:{online?:boolean;language?:Language}){
 const volume=useMatchPreference("volume"),notifications=useMatchPreference("notifications"),motionSpeed=useMatchPreference("motionSpeed"),t=matchCopy(language);
 return <details className="bgh-match-settings"><summary>{t.settings}</summary><div className="bgh-match-settings-panel">
 <label>{t.volume} <output>{volume}%</output><input type="range" min={0} max={100} step={5} value={volume} onChange={e=>setMatchPreferences({volume:Number(e.target.value)})}/></label>
 <label className="bgh-match-check"><input type="checkbox" checked={notifications} onChange={e=>setMatchPreferences({notifications:e.target.checked})}/>{t.notifications}</label>
 <label>{t.animationSpeed}<select value={motionSpeed} onChange={e=>setMatchPreferences({motionSpeed:Number(e.target.value) as 1|1.5|2})}><option value={1}>1×</option><option value={1.5}>1.5×</option><option value={2}>2×</option></select></label>
 {online&&<small>{t.serverTiming}</small>}
 </div></details>;
}

/** Ephemeral log only: no localStorage, database or match archive. */
export function useObservedMatchEvents(scope:string,event:PublicMatchEvent|null){
 const [state,setState]=useState<{scope:string;items:PublicMatchEvent[]}>({scope,items:[]});
 const id=event?.id,player=event?.player,text=event?.text;
 useEffect(()=>{
  setState(old=>{
   const items=old.scope===scope?old.items:[];
   const next=appendMatchEvent(items,id==null||!text?null:{id,player,text});
   return old.scope===scope&&next===items?old:{scope,items:next};
  });
 },[scope,id,player,text]);
 return state.scope===scope?state.items:[];
}
type MatchInfoProps={events?:readonly PublicMatchEvent[];language?:Language;limitedLog?:boolean}&(
 {mode?:"combined";players:readonly PublicPlayerInfo[]}|{mode:"activity";players?:never}
);

/** Public player inspection and activity-only views share one dialog and one log renderer.
 * Hidden roles, hands and private observations must never be passed here. */
export function MatchInfo(props:MatchInfoProps){
 const {language="en"}=props,t=matchCopy(language);
 const activityOnly=props.mode==="activity";
 const [open,setOpen]=useState(false),dialog=useControlledDialog(open,()=>setOpen(false)),title=useId();
 const [tab,setTab]=useState<"players"|"events">("players");
 const [selected,setSelected]=useState<string|null>(null);
 const mode=activityOnly?"activity":"combined";
 return <><button type="button" className="bgh-match-info-trigger" data-match-info-mode={mode} aria-haspopup="dialog" onClick={()=>setOpen(true)}>{activityOnly?t.activityLog:t.matchInfo}</button>
 <dialog className="bgh-match-info" data-match-info-mode={mode} {...dialog} aria-labelledby={title} lang={language}>
  <header><h2 id={title}>{activityOnly?t.activityLog:t.matchInformation}</h2><button type="button" onClick={()=>setOpen(false)}>{t.close}</button></header>
  {open&&<MatchInfoContent props={props} tab={tab} selected={selected} setTab={setTab} setSelected={setSelected}/>}
 </dialog></>;
}

/** Only the open inspector builds player details and the bounded event list.
 * Selection/tab live in the existing dialog owner so reopening retains them. */
export function MatchInfoContent({props,tab,selected,setTab,setSelected}:{props:MatchInfoProps;tab:"players"|"events";selected:string|null;setTab:(tab:"players"|"events")=>void;setSelected:(id:string)=>void}){
 const {language="en",limitedLog=false}=props,t=matchCopy(language);
 const activityOnly=props.mode==="activity",players=props.mode==="activity"?[]:props.players;
 const events=recentMatchEvents(props.events??[]);
 const player=players.find(p=>p.id===selected)??players[0];
 const showPlayers=!activityOnly&&tab==="players";
 return <>
  {!activityOnly&&<nav aria-label={t.matchInformation}><button type="button" aria-pressed={tab==="players"} onClick={()=>setTab("players")}>{t.players}</button><button type="button" aria-pressed={tab==="events"} onClick={()=>setTab("events")}>{t.actionLog}{events.length>0?" · "+events.length:""}</button></nav>}
  {showPlayers?<><div className="bgh-player-choices">{players.map(p=><button key={p.id} type="button" aria-pressed={p.id===player?.id} onClick={()=>setSelected(p.id)}>{p.name}{p.active?" ●":""}</button>)}</div>
  {player&&<article className="bgh-player-inspection"><h3>{player.name}{player.active&&<small>{t.currentTurn}</small>}{player.status&&<small>{player.status}</small>}</h3><dl>{player.stats.map((s,i)=><div key={i}><dt>{s.label}</dt><dd>{s.value}</dd></div>)}</dl>{player.details}</article>}</>:<>{limitedLog&&<p className="bgh-log-note">{t.publicCardLogNote}</p>}{events.length?<ol className="bgh-match-events">{events.map((item,i)=><li key={String(item.id)+":"+i}>{item.player&&<strong>{item.player} </strong>}{item.text}</li>)}</ol>:<p>{t.emptyLog}</p>}</>}
 </>;
}

export function TurnNotice({turnKey,eligible,name,language="en",online=false,durationMs=1700}:{turnKey:string|null;eligible:boolean;name?:string;language?:Language;online?:boolean;durationMs?:number}){
 const notifications=useMatchPreference("notifications"),last=useRef<string|null>(null),[visible,setVisible]=useState(false);
 const attentionOwner=useRef(Symbol("turn-notice"));
 useEffect(()=>{
  if(!online||!eligible||!turnKey||!notifications)return;
  const owner=attentionOwner.current;
  const sync=()=>pageTitle.setAttention(owner,shouldFlagTurn({online,eligible,turnKey,enabled:notifications,hidden:document.hidden})?matchCopy(language).yourTurn:null);
  sync();document.addEventListener("visibilitychange",sync);
  return()=>{document.removeEventListener("visibilitychange",sync);pageTitle.setAttention(owner,null);};
 },[online,eligible,turnKey,notifications,language]);
 useEffect(()=>{
  if(!turnKey){last.current=null;setVisible(false);return}
  if(!eligible){setVisible(false);return}
  if(!notifications){last.current=turnKey;setVisible(false);return}
  if(last.current===turnKey)return;
  last.current=turnKey;
  setVisible(true);playGameSound("turn");
  const timer=window.setTimeout(()=>setVisible(false),durationMs);
  return()=>window.clearTimeout(timer);
 },[turnKey,eligible,notifications,durationMs]);
 if(!visible||!eligible||!notifications)return null;
 return <div className="bgh-turn-notice" role="status"><strong>{online?matchCopy(language).yourTurn:matchCopy(language).nextTurn}</strong>{!online&&name&&<span>{name}</span>}</div>;
}
