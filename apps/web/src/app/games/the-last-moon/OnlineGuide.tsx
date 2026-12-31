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
const localSteps={
 vi:[
 ['Thiết lập ghế','Chọn từ 3 đến 10 ghế. Mỗi ghế có thể là người thật hoặc bot; cần ít nhất một người thật.'],
 ['Chọn bộ bài','Giữ bộ mặc định hoặc điều chỉnh bộ bài trong giới hạn cho phép.'],
 ['Chuyển thiết bị','Chỉ người được chỉ định xác nhận để mở màn hình của mình. Che thông tin trước khi chuyền máy.'],
 ['Thao tác riêng','Thực hiện và xác nhận thao tác trên màn hình riêng; không có đồng hồ đếm ngược khi chuyền máy.'],
 ['Thảo luận','Trao đổi trực tiếp với những người cùng chơi, sau đó xác nhận riêng từng ghế.'],
 ['Kết quả','Xem kết quả chung, chơi lại với cùng thiết lập hoặc thoát trận.']
 ],
 en:[
 ['Set up seats','Choose 3–10 seats. Each seat can be human or bot; at least one human is required.'],
 ['Choose a deck','Keep the default deck or customize within the permitted limits.'],
 ['Pass the device','Only the named player confirms to reveal their screen. Hide private information before passing the device.'],
 ['Private actions','Complete and confirm actions privately; there is no handoff countdown.'],
 ['Discuss','Talk together in person, then confirm privately at each seat.'],
 ['Results','Review the shared results, play again with the same setup or leave.']
 ]
};
export function MoonOnlineGuide(){
 const dialog=useRef<HTMLDialogElement>(null),[locale,setLocale]=useState<MoonLocale>('vi'),[mode,setMode]=useState<'local'|'online'>('local'),vi=locale==='vi',id='the-last-moon-online-guide';
 return <><button type="button" className="bgh-rules-link" aria-haspopup="dialog" aria-controls={id} onClick={()=>dialog.current?.showModal()}>How to play</button>
 <dialog ref={dialog} id={id} className="bgh-rules bgh-library-guide" lang={locale} aria-labelledby={id+'-title'} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
 <header className="bgh-rules-header"><div><p className="bgh-eyebrow">THE LAST MOON</p><h2 id={id+'-title'}>{vi?'Hướng dẫn nhanh':'Quick guide'}</h2></div><div className="bgh-guide-controls"><div className="bgh-guide-language" aria-label={vi?'Ngôn ngữ':'Language'}><button type="button" aria-pressed={!vi} onClick={()=>setLocale('en')}>EN</button><button type="button" aria-pressed={vi} onClick={()=>setLocale('vi')}>VI</button></div><button type="button" className="bgh-rules-close" onClick={()=>dialog.current?.close()}>{vi?'Đóng':'Close'}</button></div></header>
 <div className="bgh-rules-body"><div className="tlm-guide-modes bgh-guide-language" aria-label={vi?"Chế độ":"Mode"}><button type="button" aria-pressed={mode==='local'} onClick={()=>setMode('local')}>Local</button><button type="button" aria-pressed={mode==='online'} onClick={()=>setMode('online')}>Online</button></div><div className="bgh-rules-grid">{(mode==='local'?localSteps:steps)[locale].map(([title,detail])=><article className="bgh-rule" key={title}><header className="bgh-rule-heading"><h3>{title}</h3></header><div className="bgh-rule-detail"><p>{detail}</p></div></article>)}</div></div>
 </dialog></>;
}
