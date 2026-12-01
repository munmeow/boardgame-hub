import {useState} from "react";
const KEY="bgh.nickname";
export function readNickname(){try{return (localStorage.getItem(KEY)??"").slice(0,24)}catch{return ""}}
export function saveNickname(name:string){try{const value=name.trim().slice(0,24);if(value)localStorage.setItem(KEY,value);else localStorage.removeItem(KEY)}catch{/* storage unavailable */}}
export function PlayerProfile(){const [name,setName]=useState(readNickname);return <form className="bgh-profile" onSubmit={e=>{e.preventDefault();saveNickname(name);setName(readNickname())}}><input aria-label="Saved nickname" placeholder="Nickname" maxLength={24} value={name} onChange={e=>setName(e.target.value)}/><button type="submit" className="bgh-game-tool">Save name</button></form>}
