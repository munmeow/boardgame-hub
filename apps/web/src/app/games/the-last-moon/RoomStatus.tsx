import {sharedRoomErrorText} from "../../online/roomErrorText";
import {ConnectionStatus} from "../../online/ConnectionStatus";
import {isConnectionNotice} from "../../online/connectionStatusModel";
import type {MoonRoom,useMoonConnection} from './Lobby';
import type {MoonLocale} from './RoleCard';

type Connection=ReturnType<typeof useMoonConnection>;
const errors:Record<string,[string,string]>={
 'Invalid message':['Tin nhắn không hợp lệ.','Invalid message.'],
 'Chat unavailable':['Chưa thể gửi tin nhắn trong giai đoạn này.','Chat is unavailable in this phase.'],
 'Chat rate limit':['Bạn gửi quá nhanh. Hãy đợi một chút.','Please wait before sending another message.'],
 'Invalid deck':['Bộ nhân vật không hợp lệ.','Invalid role deck.'],
};
export function moonErrorText(error:string,locale:MoonLocale){return sharedRoomErrorText(error,locale)??errors[error]?.[locale==='vi'?0:1]??(locale==='vi'?'Không thực hiện được yêu cầu. Hãy kiểm tra lại phòng.':'Request failed. Check the room state.');}
export function RoomStatus({connection,locale,showSeats=true,showConnected=true}:{connection:Connection;locale:MoonLocale;showSeats?:boolean;showConnected?:boolean}){
 const {connected,room,busy,error}=connection;
 if(!connected||error==='Session opened elsewhere')return <ConnectionStatus language={locale} connected={connected} restoring={busy||!!room} busy={busy} error={error} onRetry={connection.retry}/>;
 return <>
  {showConnected&&<ConnectionStatus language={locale} connected={connected} error={error}/>}
  {error&&!isConnectionNotice(error)&&<p className="tlm-room-note" role="alert">{moonErrorText(error,locale)}</p>}
  {showSeats&&room&&<SeatStatus room={room} locale={locale}/>}
 </>;
}

export function SeatStatus({room,locale}:{room:MoonRoom;locale:MoonLocale}){
 const vi=locale==='vi',t=(a:string,b:string)=>vi?a:b;
 const waiting=room.members.filter(m=>!m.connected&&!m.takeover).map(m=>m.name);
 const absent=room.members.filter(m=>m.takeover).map(m=>m.name);
 const guests=room.members.filter(m=>m.id!==room.host);
 const ready=guests.filter(m=>m.connected&&(m.bot||m.ready)).length;
 const total=room.members.length;
 if(room.game&&!room.paused&&!absent.length)return null;
 if(room.game?.phase==='finished')return null;
 return <aside className="tlm-room-note" role="status" aria-atomic="true">
  {!room.game&&<>
   <strong>{t('Sẵn sàng','Ready')} · {ready}/{guests.length}</strong>
   {total<3?<span>{t('Cần thêm ','Need ')}{3-total}{t(' người để đủ 3 người chơi.',' more to reach 3 players.')}</span>:
    ready===guests.length&&room.members.some(m=>m.id===room.host&&m.connected)?<span>{room.self===room.host?t('Bạn có thể bắt đầu ván.','You can start the match.'):t('Đang chờ chủ phòng bắt đầu.','Waiting for the host to start.')}</span>:
    <span>{t('Người chơi còn lại cần sẵn sàng. Chủ phòng không cần xác nhận.','Other players must be ready. The host does not need to confirm.')}</span>}
  </>}
  {room.paused&&<strong>{t('Ván tạm dừng','Match paused')}</strong>}
  {waiting.length>0&&<span>{t('Đang chờ kết nối lại: ','Waiting for reconnection: ')}{waiting.join(' · ')}. {room.game?t('Sau 120 giây mất mạng, bot sẽ tiếp quản ghế.','After 120 seconds offline, a bot takes over the seat.'):t('Sau 120 giây mất mạng, chủ phòng có thể xóa ghế.','After 120 seconds offline, the host can remove the seat.')}</span>}
  {absent.length>0&&<span>{room.game?t('Bot đang thay: ','Bot takeover: '):t('Chủ phòng có thể xóa ghế: ','Host can remove: ')}{absent.join(' · ')}</span>}
 </aside>;
}
