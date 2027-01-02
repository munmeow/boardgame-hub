import {ConnectionStatus} from "../../online/ConnectionStatus";
import {isConnectionNotice} from "../../online/connectionStatusModel";
import {OnlineLobbyFrame,SeatLobbyContent} from "../../online/OnlineLobbyFrame";
import {difficulties} from "./bot";
import type {useRailOnline} from "./useRailOnline";
import "./rail-online.css";
export function RailOnlineLobby({net}:{net:ReturnType<typeof useRailOnline>}){
 const {room,connected,busy,error}=net;
 return <OnlineLobbyFrame gameName="Rail and Ticket" themeClass="rail-online" status={<ConnectionStatus connected={connected} restoring={!!room||busy} busy={busy} error={error} onRetry={net.retry}/>} error={isConnectionNotice(error)?undefined:error}>
  <SeatLobbyContent gameId="rail-and-ticket" net={net} levels={difficulties} defaultLevel="normal"/>
 </OnlineLobbyFrame>;
}
