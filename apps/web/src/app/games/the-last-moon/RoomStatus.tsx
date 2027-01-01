import {ConnectionStatus} from "../../online/ConnectionStatus";
import {isConnectionNotice} from "../../online/connectionStatusModel";
import type {MoonRoom,useMoonConnection} from './Lobby';
import type {MoonLocale} from './RoleCard';

type Connection=ReturnType<typeof useMoonConnection>;
const errors:Record<string,[string,string]>={
 'Invalid session':['Không thể khôi phục ghế. Hãy kiểm tra lại phòng với chủ phòng.','Seat recovery failed. Check the room with the host.'],
 'Room not found':['Không tìm thấy phòng. Hãy kiểm tra mã mời.','Room not found. Check the invite code.'],
 'Room full or started':['Phòng đã đầy hoặc ván đã bắt đầu.','The room is full or the match has started.'],
 'Request timed out':['Chưa nhận được phản hồi. Kiểm tra trạng thái trước khi thử lại.','No reply yet. Check the current state before trying again.'],
 'Invalid or stale action':['Lượt hoặc lựa chọn không còn hợp lệ. Hãy kiểm tra lại bàn chơi.','That action is no longer valid. Review the board.'],
 'Invalid message':['Tin nhắn không hợp lệ.','Invalid message.'],
 'Chat unavailable':['Chưa thể gửi tin nhắn trong giai đoạn này.','Chat is unavailable in this phase.'],
 'Too many requests':['Bạn thao tác quá nhanh. Hãy đợi một chút.','Too many requests. Wait a moment.'],
 'Room connection lost; reconnecting':['Mất kết nối phòng. Đang khôi phục.','Room connection lost; reconnecting.'],
 'Chat rate limit':['Bạn gửi quá nhanh. Hãy đợi một chút.','Please wait before sending another message.'],
 'Invalid deck':['Bộ nhân vật không hợp lệ.','Invalid role deck.'],
 'Host only':['Chỉ chủ phòng được thực hiện thao tác này.','Only the host can do that.'],
 'Waiting for players':['Đang chờ người chơi.','Waiting for players.'],
 'Waiting for ready players':['Chưa đủ người sẵn sàng.','Waiting for everyone to be ready.'],
 'Resume failed':['Không thể khôi phục phiên chơi.','Could not restore the session.'],
};
export function moonErrorText(error:string,locale:MoonLocale){return errors[error]?.[locale==='vi'?0:1]??(locale==='vi'?'Không thực hiện được yêu cầu. Hãy kiểm tra lại phòng.':'Request failed. Check the room state.');}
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
