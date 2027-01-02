import {useId,useState} from "react";
const KEY="bgh.nickname";
export function readNickname(){try{return (localStorage.getItem(KEY)??"").slice(0,24)}catch{return ""}}
export function saveNickname(name:string):boolean{try{const value=name.trim().slice(0,24);if(value)localStorage.setItem(KEY,value);else localStorage.removeItem(KEY);return true}catch{return false}}
export function PlayerProfile(){
 const [name,setName]=useState(readNickname);
 const [notice,setNotice]=useState("");
 const id=useId();
 return <form className="bgh-profile" onSubmit={e=>{
  e.preventDefault();
  const value=name.trim().slice(0,24);
  if(!saveNickname(value)){setNotice("Could not save on this device. You can still enter a nickname in the lobby.");return;}
  setName(value);setNotice(value?"Nickname saved for future rooms.":"Saved nickname cleared.");
 }}>
  <label htmlFor={id}>Saved nickname</label>
  <div className="bgh-profile-fields">
   <input id={id} name="nickname" autoComplete="nickname" aria-describedby={id+"-hint"} maxLength={24} value={name} onChange={e=>{setName(e.target.value);setNotice("")}}/>
   <button type="submit" className="bgh-game-tool">Save name</button>
  </div>
  <p id={id+"-hint"}>Save a nickname to join public rooms faster. You can also enter one in the lobby.</p>
  <p className="bgh-profile-feedback" role="status">{notice}</p>
 </form>
}
