import {useEffect,useId,useRef,useState,type ReactNode} from "react";
import {useMatchPreferences,setMatchPreferences} from "../experience/preferences";
import {playGameSound,setGameSoundEnabled} from "../gameSound";
import FullscreenButton from "../FullscreenButton";
import {pageTitle,shouldFlagTurn} from "../experience/pageTitle";
import {matchCopy,type MatchLanguage} from "./matchCopy";
import {useControlledDialog} from "./useControlledDialog";
import "./match-experience.css";

export type PublicPlayerInfo={id:string;name:string;active?:boolean;status?:string;stats:{label:string;value:ReactNode}[];details?:ReactNode};
export type PublicMatchEvent={id:string|number;player?:string;text:string};
type Language=MatchLanguage;

/** The fixed SPL table covers the hub header; these controls share its single audio listener. */
export function InTableSettings({online=false,language="en",rules}:{online?:boolean;language?:Language;rules?:ReactNode}){
 const {sound}=useMatchPreferences();
 return <div className="bgh-inline-match-tools">{rules}<button type="button" aria-pressed={sound} onClick={()=>setGameSoundEnabled(!sound)}>{sound?matchCopy(language).soundOn:matchCopy(language).soundOff}</button><MatchSettings online={online} language={language}/><FullscreenButton/></div>;
}

export function MatchSettings({online=false,language="en"}:{online?:boolean;language?:Language}){
 const settings=useMatchPreferences(),t=matchCopy(language);
 return <details className="bgh-match-settings"><summary>{t.settings}</summary><div className="bgh-match-settings-panel">
 <label>{t.volume} <output>{settings.volume}%</output><input type="range" min={0} max={100} step={5} value={settings.volume} onChange={e=>setMatchPreferences({volume:Number(e.target.value)})}/></label>
 <label className="bgh-match-check"><input type="checkbox" checked={settings.notifications} onChange={e=>setMatchPreferences({notifications:e.target.checked})}/>{t.notifications}</label>
 <label>{t.animationSpeed}<select value={settings.motionSpeed} onChange={e=>setMatchPreferences({motionSpeed:Number(e.target.value) as 1|1.5|2})}><option value={1}>1×</option><option value={1.5}>1.5×</option><option value={2}>2×</option></select></label>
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
   if(id==null||!text||items.some(item=>item.id===id))return old.scope===scope?old:{scope,items};
   return {scope,items:[{id,player,text},...items].slice(0,50)};
  });
 },[scope,id,player,text]);
 return state.scope===scope?state.items:[];
}
export function MatchInfo({players,events=[],language="en",limitedLog=false}:{players:PublicPlayerInfo[];events?:PublicMatchEvent[];language?:Language;limitedLog?:boolean}){
 const [open,setOpen]=useState(false),dialog=useControlledDialog(open,()=>setOpen(false)),title=useId(),vi=language==="vi",t=matchCopy(language);
 const [tab,setTab]=useState<"players"|"events">("players");
 const [selected,setSelected]=useState<string|null>(null);
 const player=players.find(p=>p.id===selected)??players[0];
 return <><button type="button" className="bgh-match-info-trigger" aria-haspopup="dialog" onClick={()=>setOpen(true)}>{t.matchInfo}</button>
 <dialog className="bgh-match-info" {...dialog} aria-labelledby={title} lang={language}>
  <header><h2 id={title}>{t.matchInformation}</h2><button type="button" onClick={()=>setOpen(false)}>{t.close}</button></header>
  <nav aria-label={vi?"Thông tin":"Match information"}><button type="button" aria-pressed={tab==="players"} onClick={()=>setTab("players")}>{t.players}</button><button type="button" aria-pressed={tab==="events"} onClick={()=>setTab("events")}>{t.actionLog}{events.length>0?" · "+events.length:""}</button></nav>
  {tab==="players"?<><div className="bgh-player-choices">{players.map(p=><button key={p.id} type="button" aria-pressed={p.id===player?.id} onClick={()=>setSelected(p.id)}>{p.name}{p.active?" ●":""}</button>)}</div>
  {player&&<article className="bgh-player-inspection"><h3>{player.name}{player.active&&<small>{t.currentTurn}</small>}{player.status&&<small>{player.status}</small>}</h3><dl>{player.stats.map((s,i)=><div key={i}><dt>{s.label}</dt><dd>{s.value}</dd></div>)}</dl>{player.details}</article>}</>:<>{limitedLog&&<p className="bgh-log-note">{vi?"Chỉ ghi hành động công khai; không lưu nội dung thẻ hoặc lời tuyên bố.":"Public actions only; card faces and declarations are not recorded."}</p>}{events.length?<ol className="bgh-match-events">{events.slice(0,50).map((item,i)=><li key={String(item.id)+":"+i}>{item.player&&<strong>{item.player} </strong>}{item.text}</li>)}</ol>:<p>{t.emptyLog}</p>}</>}
 </dialog></>;
}

/** Standalone activity history for games with player information already on the board. */
export function MatchActivityLog({events,language="en"}:{events:PublicMatchEvent[];language?:Language}){
 const [open,setOpen]=useState(false),dialog=useControlledDialog(open,()=>setOpen(false)),title=useId(),t=matchCopy(language);
 const label=t.activityLog;
 return <><button type="button" className="bgh-match-info-trigger" aria-haspopup="dialog" onClick={()=>setOpen(true)}>{label}</button>
 <dialog className="bgh-match-info bgh-activity-log" {...dialog} aria-labelledby={title} lang={language}>
  <header><h2 id={title}>{label}</h2><button type="button" onClick={()=>setOpen(false)}>{t.close}</button></header>
  {events.length?<ol className="bgh-match-events">{events.slice(0,50).map((item,i)=><li key={String(item.id)+":"+i}>{item.player&&<strong>{item.player} </strong>}{item.text}</li>)}</ol>:<p>{t.emptyLog}</p>}
 </dialog></>;
}

export function TurnNotice({turnKey,eligible,name,language="en",online=false,durationMs=1700}:{turnKey:string|null;eligible:boolean;name?:string;language?:Language;online?:boolean;durationMs?:number}){
 const preferences=useMatchPreferences(),last=useRef<string|null>(null),[visible,setVisible]=useState(false);
 const attentionOwner=useRef(Symbol("turn-notice"));
 useEffect(()=>{
  if(!online||!eligible||!turnKey||!preferences.notifications)return;
  const owner=attentionOwner.current;
  const sync=()=>pageTitle.setAttention(owner,shouldFlagTurn({online,eligible,turnKey,enabled:preferences.notifications,hidden:document.hidden})?matchCopy(language).yourTurn:null);
  sync();document.addEventListener("visibilitychange",sync);
  return()=>{document.removeEventListener("visibilitychange",sync);pageTitle.setAttention(owner,null);};
 },[online,eligible,turnKey,preferences.notifications,language]);
 useEffect(()=>{
  if(!turnKey){last.current=null;setVisible(false);return}
  if(!eligible){setVisible(false);return}
  if(!preferences.notifications){last.current=turnKey;setVisible(false);return}
  if(last.current===turnKey)return;
  last.current=turnKey;
  setVisible(true);playGameSound("turn");
  const timer=window.setTimeout(()=>setVisible(false),durationMs);
  return()=>window.clearTimeout(timer);
 },[turnKey,eligible,preferences.notifications,durationMs]);
 if(!visible||!eligible||!preferences.notifications)return null;
 return <div className="bgh-turn-notice" role="status"><strong>{online?matchCopy(language).yourTurn:matchCopy(language).nextTurn}</strong>{!online&&name&&<span>{name}</span>}</div>;
}
