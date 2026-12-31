import {useEffect,useId,useRef,useState,type ReactNode} from "react";
import {useMatchPreferences,setMatchPreferences} from "../experience/preferences";
import {playGameSound} from "../gameSound";
import FullscreenButton from "../FullscreenButton";
import "./match-experience.css";

export type PublicPlayerInfo={id:string;name:string;active?:boolean;status?:string;stats:{label:string;value:ReactNode}[];details?:ReactNode};
export type PublicMatchEvent={id:string|number;player?:string;text:string};
type Language="en"|"vi";

/** The fixed SPL table covers the hub header; these controls share its single audio listener. */
export function InTableSettings({online=false}:{online?:boolean}){
 const {sound}=useMatchPreferences();
 return <div className="bgh-inline-match-tools"><button type="button" aria-pressed={sound} onClick={()=>setMatchPreferences({sound:!sound})}>Sound {sound?"on":"off"}</button><MatchSettings online={online}/><FullscreenButton/></div>;
}

export function MatchSettings({online=false,language="en"}:{online?:boolean;language?:Language}){
 const settings=useMatchPreferences(),vi=language==="vi";
 return <details className="bgh-match-settings"><summary>{vi?"Cài đặt":"Settings"}</summary><div className="bgh-match-settings-panel">
 <label>{vi?"Âm lượng":"Volume"} <output>{settings.volume}%</output><input type="range" min={0} max={100} step={5} value={settings.volume} onChange={e=>setMatchPreferences({volume:Number(e.target.value)})}/></label>
 <label className="bgh-match-check"><input type="checkbox" checked={settings.notifications} onChange={e=>setMatchPreferences({notifications:e.target.checked})}/>{vi?"Nhắc khi tới lượt":"Turn notifications"}</label>
 <label>{vi?"Tốc độ hiệu ứng":"Animation speed"}<select value={settings.motionSpeed} onChange={e=>setMatchPreferences({motionSpeed:Number(e.target.value) as 1|1.5|2})}><option value={1}>1×</option><option value={1.5}>1.5×</option><option value={2}>2×</option></select></label>
 {online&&<small>{vi?"Hiệu ứng đồng bộ theo server vẫn giữ thời lượng gốc.":"Server-synchronized animations retain their original timing."}</small>}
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
 const dialog=useRef<HTMLDialogElement>(null),title=useId(),vi=language==="vi";
 const [tab,setTab]=useState<"players"|"events">("players");
 const [selected,setSelected]=useState<string|null>(null);
 const player=players.find(p=>p.id===selected)??players[0];
 return <><button type="button" className="bgh-match-info-trigger" aria-haspopup="dialog" onClick={()=>dialog.current?.showModal()}>{vi?"Thông tin trận":"Match info"}</button>
 <dialog className="bgh-match-info" ref={dialog} aria-labelledby={title} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
  <header><h2 id={title}>{vi?"Thông tin trận":"Match information"}</h2><button type="button" onClick={()=>dialog.current?.close()}>{vi?"Đóng":"Close"}</button></header>
  <nav aria-label={vi?"Thông tin":"Match information"}><button type="button" aria-pressed={tab==="players"} onClick={()=>setTab("players")}>{vi?"Người chơi":"Players"}</button><button type="button" aria-pressed={tab==="events"} onClick={()=>setTab("events")}>{vi?"Nhật ký":"Action log"}{events.length>0?" · "+events.length:""}</button></nav>
  {tab==="players"?<><div className="bgh-player-choices">{players.map(p=><button key={p.id} type="button" aria-pressed={p.id===player?.id} onClick={()=>setSelected(p.id)}>{p.name}{p.active?" ●":""}</button>)}</div>
  {player&&<article className="bgh-player-inspection"><h3>{player.name}{player.active&&<small>{vi?"Đang chơi":"Current turn"}</small>}{player.status&&<small>{player.status}</small>}</h3><dl>{player.stats.map((s,i)=><div key={i}><dt>{s.label}</dt><dd>{s.value}</dd></div>)}</dl>{player.details}</article>}</>:<>{limitedLog&&<p className="bgh-log-note">{vi?"Chỉ ghi hành động công khai; không lưu nội dung thẻ hoặc lời tuyên bố.":"Public actions only; card faces and declarations are not recorded."}</p>}{events.length?<ol className="bgh-match-events">{events.slice(0,50).map((item,i)=><li key={String(item.id)+":"+i}>{item.player&&<strong>{item.player} </strong>}{item.text}</li>)}</ol>:<p>{vi?"Chưa có hành động.":"No recent actions."}</p>}</>}
 </dialog></>;
}

/** Standalone activity history for games with player information already on the board. */
export function MatchActivityLog({events,language="en"}:{events:PublicMatchEvent[];language?:Language}){
 const dialog=useRef<HTMLDialogElement>(null),title=useId(),vi=language==="vi";
 const label=vi?"Nhật ký hoạt động":"Activity log";
 return <><button type="button" className="bgh-match-info-trigger" aria-haspopup="dialog" onClick={()=>dialog.current?.showModal()}>{label}</button>
 <dialog className="bgh-match-info bgh-activity-log" ref={dialog} aria-labelledby={title} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
  <header><h2 id={title}>{label}</h2><button type="button" onClick={()=>dialog.current?.close()}>{vi?"Đóng":"Close"}</button></header>
  {events.length?<ol className="bgh-match-events">{events.slice(0,50).map((item,i)=><li key={String(item.id)+":"+i}>{item.player&&<strong>{item.player} </strong>}{item.text}</li>)}</ol>:<p>{vi?"Chưa có hành động.":"No recent actions."}</p>}
 </dialog></>;
}

export function TurnNotice({turnKey,eligible,name,language="en",online=false,durationMs=1700}:{turnKey:string|null;eligible:boolean;name?:string;language?:Language;online?:boolean;durationMs?:number}){
 const preferences=useMatchPreferences(),last=useRef<string|null>(null),[visible,setVisible]=useState(false);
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
 return <div className="bgh-turn-notice" role="status"><strong>{online?(language==="vi"?"Đến lượt bạn":"Your turn"):(language==="vi"?"Đến lượt":"Next turn")}</strong>{!online&&name&&<span>{name}</span>}</div>;
}
