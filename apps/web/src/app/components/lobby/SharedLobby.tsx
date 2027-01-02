import {saveNickname} from "../../PlayerProfile";
import type {CSSProperties,ReactNode} from "react";
import "./lobby.css";
export type LobbyLevel="easy"|"normal"|"hard"|"expert";
export type LobbyTheme="abyss"|"spl"|"rail"|"mosaic"|"gemstone";
export const LOBBY_LEVELS:LobbyLevel[]=["easy","normal","hard","expert"];
const colors:Record<LobbyLevel,string>={easy:"#22c55e",normal:"#38bdf8",hard:"#f59e0b",expert:"#ef4444"};
const label=(l:LobbyLevel,language:"en"|"vi")=>language==="vi"?({easy:"Dễ",normal:"Thường",hard:"Khó",expert:"Chuyên gia"} as const)[l]:l[0].toUpperCase()+l.slice(1);
export type LobbySeat={name:string;isBot:boolean;difficulty?:LobbyLevel;color?:string;placeholder?:string;onName:(v:string)=>void;onType?:(bot:boolean)=>void;onDifficulty?:(l:LobbyLevel)=>void;onRemove?:()=>void;removeDisabled?:boolean};
type Props={theme:LobbyTheme;title:string;subtitle:string;heading:string;max:number;seats:LobbySeat[];descriptions:Record<LobbyLevel,string>;addLabel:string;onAdd:()=>void;startLabel:string;onStart:()=>void;valid?:boolean;extras?:ReactNode;notice?:ReactNode;footer?:string;language?:"en"|"vi";headerActions?:ReactNode};
export function SharedLobby({theme,title,subtitle,heading,max,seats,descriptions,addLabel,onAdd,startLabel,onStart,valid=true,extras,notice,footer,language="en",headerActions}:Props){
 const vi=language==="vi";
 return <section className="shared-lobby" data-theme={theme} lang={language}>
 <div className="sl-lobby-navigation"><a className="sl-back" href="#/">← {vi?"Thư viện game":"Game library"}</a>{headerActions&&<div className="sl-header-actions">{headerActions}</div>}</div>
 <header className="sl-lobby-header"><h1>{title}</h1><p>{subtitle}</p></header>
 <div className="sl-lobby-content"><section className="sl-lobby-setup">
 <div className="sl-lobby-section-heading"><h2>{heading}</h2><span className="sl-player-count">{seats.length}/{max} {vi?"người chơi":"Players"}</span></div>
 {notice}
 <div className="sl-lobby-player-list">{seats.map((s,i)=>{const l=s.difficulty??"normal";return <article key={i} className="sl-lobby-player-card" style={{"--player-color":s.color??(s.isBot?colors[l]:"#fb7185"),"--bot-color":colors[l]} as CSSProperties}>
 <div className="sl-lobby-player-top"><div className="sl-lobby-avatar">{s.isBot?"AI":i+1}</div><input className="sl-player-name" aria-label={vi?`Tên người chơi ${i+1}`:`Player ${i+1} name`} maxLength={24} value={s.name} placeholder={s.placeholder??(vi?"Tên người chơi":"Player name")} onChange={e=>s.onName(e.target.value)}/>
 {s.onType?<select className="sl-player-type" aria-label={vi?`Loại người chơi ${i+1}`:`Player ${i+1} type`} value={s.isBot?"bot":"human"} onChange={e=>s.onType?.(e.target.value==="bot")}><option value="human">{vi?"Người":"Human"}</option><option value="bot">Bot</option></select>:<span className="sl-role">{s.isBot?"Bot":vi?"Người":"Human"}</span>}
 {s.onRemove&&<button type="button" className="sl-remove-player" aria-label={vi?`Xóa người chơi ${i+1}`:`Remove player ${i+1}`} disabled={s.removeDisabled} onClick={s.onRemove}>×</button>}</div>
 {s.isBot&&<div className="sl-bot-select-row"><label htmlFor={`sl-difficulty-${i}`}>{vi?"Độ khó":"Difficulty"}</label><select aria-label={vi?`Độ khó bot ${i+1}`:`Bot difficulty ${i+1}`} id={`sl-difficulty-${i}`} className="sl-bot-difficulty" value={l} onChange={e=>s.onDifficulty?.(e.target.value as LobbyLevel)}>{LOBBY_LEVELS.map(d=><option key={d} value={d}>{label(d,language)}</option>)}</select></div>}
 </article>})}</div>
 <button type="button" className="sl-add-player-button" disabled={seats.length>=max} onClick={onAdd}>{addLabel}</button>
 {extras&&<div className="sl-extras">{extras}</div>}
 <button type="button" className="sl-start-adventure-button" disabled={!valid} onClick={()=>{if(seats[0]&&!seats[0].isBot&&seats[0].name.trim())saveNickname(seats[0].name);onStart()}}>{startLabel}</button></section>
 <aside className="sl-bot-guide"><div className="sl-lobby-section-heading"><h2>{vi?"Hướng dẫn độ khó Bot":"Bot Difficulty Guide"}</h2></div><div className="sl-bot-guide-list">{LOBBY_LEVELS.map((l,i)=><article key={l} className="sl-bot-profile" style={{"--bot-color":colors[l]} as CSSProperties}><div className="sl-bot-profile-header"><div className="sl-bot-profile-icon">AI</div><h3>{label(l,language)}</h3><div className="sl-difficulty-stars" aria-label={vi?`${i+1} trên 4 sao`:`${i+1} out of 4 stars`}>{Array.from({length:4},(_,j)=><span key={j} className={j<=i?"sl-star-filled":"sl-star-empty"}>★</span>)}</div></div><p>{descriptions[l]}</p></article>)}</div></aside></div>
 {footer&&<p className="sl-footer">{footer}</p>}</section>
}
