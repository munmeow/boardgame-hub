import {useRoomConnection} from "../../online/useRoomConnection";
import type {Visibility} from "../../online/RoomEntry";
import type {ScoreStep} from "./scoring";
import type {Action,Tile,Game} from "./engine";
import type {Difficulty} from "./bot";
export type MosaicRoom={code:string;roomName?:string;visibility:Visibility;turnSeconds?:number;turnDeadline?:number|null;serverNow?:number;host:string;match:number;revision:number;drawEvent?:{id:number;player:number;row:Action['row'];color:Tile;count:number}|null;scoring?:{steps:ScoreStep[];roundSteps:number;final:boolean;elapsed:number;remaining:number}|null;seat:number;members:{id:string;name:string;bot:boolean;level?:Difficulty;ready:boolean;connected:boolean;left?:boolean;takeover?:boolean;disconnectedAt?:number|null}[];game:Game|null};
export function useMosaicOnline(enabled: boolean) {
  const net = useRoomConnection<MosaicRoom>("mosaic", enabled);
  const {room, request} = net;
  return { ...net, action: (action: Action) => request("action", {
    revision: room?.revision, match: room?.match, action,
  }) };
}

