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
export function RoomStatus({connection,locale,showSeats=true}:{connection:Connection;locale:MoonLocale;showSeats?:boolean}){
 const {connected,room,busy,error}=connection;
 const vi=locale==='vi',t=(a:string,b:string)=>vi?a:b;
 if(error==='Session opened elsewhere')return <aside className="tlm-room-note" role="alert">
  <strong>{t('Ghế đang mở ở thẻ khác','Seat active in another tab')}</strong>
  <span>{t('Tiếp tục ở thẻ đó. Thẻ này đã ngắt kết nối để tránh gửi lệnh trùng.','Continue there. This tab disconnected to avoid duplicate actions.')}</span>
 </aside>;
 if(!connected){
  const restoring=busy||!!room||error==='Reconnect failed; retrying';
  return <aside className="tlm-room-note" role="status">
   <strong>{restoring?t('Đang khôi phục phiên chơi…','Restoring your session…'):t('Đang kết nối máy chủ…','Connecting to server…')}</strong>
   <span>{restoring?t('Giữ nguyên thẻ này. Khi kết nối lại, hãy kiểm tra lượt hiện tại trước khi thao tác.','Keep this tab open. Check the current turn when you reconnect.'):t('Nếu máy chủ đang khởi động, kết nối có thể mất một lúc.','The server may take a moment to wake up.')}</span>
   {!busy&&(room||error)&&<button type="button" onClick={connection.retry}>{t('Thử kết nối lại','Retry connection')}</button>}
  </aside>;
 }
 return <>
  {error&&<p className="tlm-room-note" role="alert">{moonErrorText(error,locale)}</p>}
  {showSeats&&room&&<SeatStatus room={room} locale={locale}/>}
 </>;
}

export function SeatStatus({room,locale}:{room:MoonRoom;locale:MoonLocale}){
 const vi=locale==='vi',t=(a:string,b:string)=>vi?a:b;
 const waiting=room.members.filter(m=>!m.connected&&!m.takeover).map(m=>m.name);
 const absent=room.members.filter(m=>m.takeover).map(m=>m.name);
 const ready=room.members.filter(m=>m.connected&&m.ready).length;
 const total=room.members.length;
 if(room.game&&!room.paused&&!absent.length)return null;
 if(room.game?.phase==='finished')return null;
 return <aside className="tlm-room-note" role="status" aria-atomic="true">
  {!room.game&&<>
   <strong>{t('Sẵn sàng','Ready')} · {ready}/{total}</strong>
   {total<3?<span>{t('Cần thêm ','Need ')}{3-total}{t(' người để đủ 3 người chơi.',' more to reach 3 players.')}</span>:
    ready===total?<span>{room.self===room.host?t('Bạn có thể bắt đầu ván.','You can start the match.'):t('Đang chờ chủ phòng bắt đầu.','Waiting for the host to start.')}</span>:
    <span>{t('Mọi người, kể cả chủ phòng, cần sẵn sàng.','Everyone, including the host, must be ready.')}</span>}
  </>}
  {room.paused&&<strong>{t('Ván tạm dừng','Match paused')}</strong>}
  {waiting.length>0&&<span>{t('Đang chờ kết nối lại: ','Waiting for reconnection: ')}{waiting.join(' · ')}. {room.game?t('Sau 120 giây mất mạng, bot sẽ tiếp quản ghế.','After 120 seconds offline, a bot takes over the seat.'):t('Sau 120 giây mất mạng, chủ phòng có thể xóa ghế.','After 120 seconds offline, the host can remove the seat.')}</span>}
  {absent.length>0&&<span>{room.game?t('Bot đang thay: ','Bot takeover: '):t('Chủ phòng có thể xóa ghế: ','Host can remove: ')}{absent.join(' · ')}</span>}
 </aside>;
}
