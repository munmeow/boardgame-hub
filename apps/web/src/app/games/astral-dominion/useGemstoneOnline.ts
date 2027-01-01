import {useRoomConnection} from "../../online/useRoomConnection";
import type {Visibility} from "../../online/RoomEntry";
import type {Action,Energy,View} from "./engine";
import type {Difficulty} from "./bot";
import type {ResultRow} from "@boardgame-hub/game-core";
export type OnlineAction=Action|{kind:"returnBatch";colors:Energy[]};
export type GemstoneRoom={code:string;roomName?:string;visibility:Visibility;turnSeconds?:number;turnDeadline?:number|null;serverNow?:number;host:string;match:number;revision:number;seat:number;members:{id:string;name:string;ready:boolean;connected:boolean;left:boolean;takeover:boolean;bot?:boolean;level?:Difficulty;disconnectedAt?:number|null}[];game:View|null;actions:Action[];results:ResultRow[];forfeited:string[]};
// Preview must explicitly use a separate backend; never silently connect this new game to production.
export const gemstoneServerUrl=import.meta.env.VITE_GEMSTONE_SERVER_URL || (["localhost","127.0.0.1"].includes(window.location.hostname)?"http://localhost:3001":"");
export function useGemstoneOnline(enabled:boolean){
 const net=useRoomConnection<GemstoneRoom>("gemstone",enabled&&!!gemstoneServerUrl,gemstoneServerUrl);
 return {...net,action:(action:OnlineAction)=>net.request("action",{revision:net.room?.revision,match:net.room?.match,action})};
}

