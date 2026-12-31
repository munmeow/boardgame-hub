import {useRef,useState} from 'react';
import type {MoonLocale} from './RoleCard';

const steps={
 vi:[
 ['Tạo hoặc tham gia phòng','Tạo phòng riêng và gửi mã hoặc liên kết mời cho bạn bè. Mỗi người mở trò chơi trên thiết bị của mình.'],
 ['Chuẩn bị','Kiểm tra danh sách người chơi, chọn Sẵn sàng và chờ chủ phòng bắt đầu.'],
 ['Trong trận','Theo dõi thông báo pha hiện tại, thực hiện thao tác khi được phép. Thông tin riêng tư chỉ hiển thị trên thiết bị của bạn.'],
 ['Thảo luận và xác nhận','Sử dụng chat trong phòng. Trước khi xác nhận lựa chọn, kiểm tra lại mục tiêu của mình.'],
 ['Kết nối lại','Nếu mất kết nối, mở lại cùng phòng và cùng phiên trình duyệt để khôi phục ghế. Sau 120 giây, bot có thể tiếp quản cho đến khi bạn trở lại.'],
 ['Kết quả','Xem kết quả và bàn chơi sau khi kết thúc. Chủ phòng có thể bắt đầu trận mới.']
 ],
 en:[
 ['Create or join a room','Create a private room and share its code or invitation link. Each player opens the game on their own device.'],
 ['Get ready','Check the player list, mark yourself ready and wait for the host to start.'],
 ['During a match','Follow phase announcements and act when enabled. Private information appears only on your own device.'],
 ['Discuss and confirm','Use the room chat. Check your selection before confirming it.'],
 ['Reconnect','If disconnected, return to the same room and browser session to restore your seat. After 120 seconds a bot may take over until you return.'],
 ['Results','Review the results and board after the match. The host can start a new match.']
 ]
};
export function MoonOnlineGuide(){
 const dialog=useRef<HTMLDialogElement>(null),[locale,setLocale]=useState<MoonLocale>('vi'),vi=locale==='vi',id='the-last-moon-online-guide';
 return <><button type="button" className="bgh-rules-link" aria-haspopup="dialog" aria-controls={id} onClick={()=>dialog.current?.showModal()}>Online guide</button>
 <dialog ref={dialog} id={id} className="bgh-rules bgh-library-guide" lang={locale} aria-labelledby={id+'-title'} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
 <header className="bgh-rules-header"><div><p className="bgh-eyebrow">THE LAST MOON</p><h2 id={id+'-title'}>{vi?'Hướng dẫn chơi online':'Online guide'}</h2></div><div className="bgh-guide-controls"><div className="bgh-guide-language" aria-label={vi?'Ngôn ngữ':'Language'}><button type="button" aria-pressed={!vi} onClick={()=>setLocale('en')}>EN</button><button type="button" aria-pressed={vi} onClick={()=>setLocale('vi')}>VI</button></div><button type="button" className="bgh-rules-close" onClick={()=>dialog.current?.close()}>{vi?'Đóng':'Close'}</button></div></header>
 <div className="bgh-rules-body"><div className="bgh-rules-grid">{steps[locale].map(([title,detail])=><article className="bgh-rule" key={title}><header className="bgh-rule-heading"><h3>{title}</h3></header><div className="bgh-rule-detail"><p>{detail}</p></div></article>)}</div></div>
 </dialog></>;
}
