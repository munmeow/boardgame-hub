import {useRoomConnection} from "../../online/useRoomConnection";
import type {Visibility} from "../../online/RoomEntry";
import type {DrawEvent} from "./RailEffects";
import type {Game,FinalResult} from "./engine";
import type {BotAction,Difficulty} from "./bot";
export type RailRoom={code:string;roomName?:string;visibility:Visibility;turnSeconds?:number;turnDeadline?:number|null;serverNow?:number;host:string;match:number;revision:number;drawEvent?:DrawEvent|null;history?:{id:number;player:number;text:string}[];seat:number;members:{id:string;name:string;bot:boolean;level?:Difficulty;ready:boolean;connected:boolean;left?:boolean;takeover?:boolean;disconnectedAt?:number|null}[];game:Game|null;result:FinalResult[]|null};
export function useRailOnline(enabled: boolean) {
  const net = useRoomConnection<RailRoom>("rail", enabled);
  const {room, request} = net;
  return { ...net, action: (action: BotAction) => request("action", {
    revision: room?.revision, match: room?.match, action,
  }) };
}

