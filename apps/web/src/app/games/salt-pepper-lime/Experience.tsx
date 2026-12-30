import {playGameSound} from "../../gameSound";
import type { Card } from '@boardgame-hub/salt-pepper-lime';
export { recordStats } from '@boardgame-hub/salt-pepper-lime';
export type { PlayerStats, MatchStats } from '@boardgame-hub/salt-pepper-lime';
export type Settings = { sort:'dealt'|'flavor'|'number'; botDelay:number; motionSpeed:number; sound:boolean };
const KEY='bgh-spl-experience-v1';
const defaults:Settings={sort:'flavor',botDelay:850,motionSpeed:1,sound:false};
export function readSettings():Settings { try {const s=JSON.parse(localStorage.getItem(KEY)??'null');return {sort:['dealt','flavor','number'].includes(s?.sort)?s.sort:defaults.sort,botDelay:[350,850,1500].includes(s?.botDelay)?s.botDelay:850,motionSpeed:[1,1.5,2].includes(s?.motionSpeed)?s.motionSpeed:1,sound:s?.sound===true};}catch{return {...defaults};} }
export function writeSettings(s:Settings){try{localStorage.setItem(KEY,JSON.stringify(s));}catch{/* unavailable */}}
const flavors=['salt','pepper','lime'];
export function sortHand(cards:Card[],mode:Settings['sort']):Card[]{if(mode==='dealt')return cards;return [...cards].sort((a,b)=>{if(a.kind!=='standard'||b.kind!=='standard')return Number(a.kind!=='standard')-Number(b.kind!=='standard')||a.kind.localeCompare(b.kind);const f=flavors.indexOf(a.flavor)-flavors.indexOf(b.flavor);return mode==='flavor'?f||a.number-b.number:a.number-b.number||f;});}

export function unlockCue(){window.dispatchEvent(new Event("bgh-unlock-audio"))}
export function playCue(kind:'play'|'draw'|'flip'|'trophy'){playGameSound(kind)}
export function ExperienceSettings({value,onChange,online=false}:{value:Settings;onChange:(s:Settings)=>void;online?:boolean}){return <details className="spl-experience-settings"><summary>Hand settings</summary><div className="spl-experience-options"><label>Sort hand<select value={value.sort} onChange={e=>onChange({...value,sort:e.target.value as Settings['sort']})}><option value="flavor">Flavor → Number</option><option value="number">Number → Flavor</option><option value="dealt">Original order</option></select></label>{!online&&<><label>Bot speed<select value={value.botDelay} onChange={e=>onChange({...value,botDelay:Number(e.target.value)})}><option value={350}>Fast</option><option value={850}>Normal</option><option value={1500}>Slow</option></select></label></>}{online&&<small>Bot and animation timing are managed by the server.</small>}</div></details>}
