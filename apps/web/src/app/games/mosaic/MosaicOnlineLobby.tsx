import {ConnectionStatus} from "../../online/ConnectionStatus";
import {isConnectionNotice} from "../../online/connectionStatusModel";
import {OnlineLobbyFrame,SeatLobbyContent} from "../../online/OnlineLobbyFrame";
import {difficulties} from "./bot";
import type {useMosaicOnline} from "./useMosaicOnline";
import "../vietnam-rail/rail-online.css";
export function MosaicOnlineLobby({net}:{net:ReturnType<typeof useMosaicOnline>}){
 const {room,connected,busy,error}=net;
 return <OnlineLobbyFrame gameName="Mosaic" themeClass="rail-online" status={<ConnectionStatus connected={connected} restoring={!!room||busy} busy={busy} error={error} onRetry={net.retry}/>} error={isConnectionNotice(error)?undefined:error}>
  <SeatLobbyContent gameId="mosaic" net={net} levels={difficulties} defaultLevel="normal"/>
 </OnlineLobbyFrame>;
}
