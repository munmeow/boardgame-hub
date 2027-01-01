import {useEffect,useLayoutEffect,useRef,useState,type FormEvent} from 'react';
import type {MoonRoom,MoonView,useMoonConnection} from './Lobby';
import type {MoonLocale} from './RoleCard';

type Connection=Pick<ReturnType<typeof useMoonConnection>,'connected'|'busy'|'error'|'request'>;
type Pending={id:string;text:string;seen:string[]};

export function OnlineDiscussion({room,game,connection,locale,onReady}:{room:MoonRoom;game:MoonView;connection:Connection;locale:MoonLocale;onReady:()=>void}){
 const vi=locale==='vi',t=(a:string,b:string)=>vi?a:b;
 const [draft,setDraft]=useState(''),[pending,setPending]=useState<Pending|null>(null);
 const [notice,setNotice]=useState(''),[newMessages,setNewMessages]=useState(false);
 const retry=useRef<Pending|null>(null),log=useRef<HTMLDivElement>(null),nearBottom=useRef(true);
 const messages=room.chat??[],tail=messages.at(-1)?.id??'';
 const disabled=!connection.connected||connection.busy||room.paused;
 const dawn=room.narration?.stage==='dawn',ready=!game.canAct&&!dawn;
 const count=game.discussionReady??0,total=game.players.length;
 function scrollToLatest(){
  if(log.current)log.current.scrollTop=log.current.scrollHeight;
  nearBottom.current=true;setNewMessages(false);
 }
 useLayoutEffect(()=>{
  if(nearBottom.current||messages.at(-1)?.sender===room.self)scrollToLatest();
  else if(tail)setNewMessages(true);
 },[tail]);
 useEffect(()=>{
  if(!pending)return;
  const delivered=messages.some(m=>m.sender===room.self&&(m.clientId===pending.id||(!m.clientId&&!pending.seen.includes(m.id)&&m.text===pending.text)));
  if(delivered){
   setDraft(old=>old.trim()===pending.text?'':old);
   setPending(null);retry.current=null;setNotice('');
  }else if(!connection.busy&&connection.error){
   retry.current=pending;setPending(null);
   setNotice('unconfirmed');
  }else if(!connection.connected&&!connection.busy){
   retry.current=pending;setPending(null);setNotice('unconfirmed');
  }else if(!connection.busy){
   // A successful server acknowledgement includes the updated per-seat snapshot.
   // Retain the draft if a legacy or interrupted response cannot confirm delivery.
   retry.current=pending;setPending(null);setNotice('unconfirmed');
  }
 },[pending,messages,connection.busy,connection.error,connection.connected,room.self]);
 function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  const text=draft.trim();if(!text||pending||disabled)return;
  const next=retry.current?.text===text?retry.current:{id:typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),text,seen:messages.map(m=>m.id)};
  setNotice('');setPending(next);
  connection.request('chat',{match:room.match,clientId:next.id,message:text});
 }
 return <section className="moon-discussion" aria-label={t('Thảo luận','Discussion')}>
  <div className="moon-discussion-progress">
   <div><strong>{t('Sẵn sàng bỏ phiếu','Ready to vote')}</strong><span>{count}/{total}</span></div>
   <progress value={count} max={total} aria-label={t('Số người sẵn sàng bỏ phiếu','Players ready to vote')}/>
   <p>{dawn?t('Hãy chờ lời dẫn bình minh kết thúc.','Wait for the dawn narration to finish.'):ready?t('Bạn đã sẵn sàng. Chờ những người còn lại.','You are ready. Waiting for the others.'):t('Không giới hạn thời gian. Khi tất cả đồng ý, ván chuyển sang bỏ phiếu.','No time limit. Voting begins when everyone is ready.')}</p>
  </div>
  <div className="moon-chat-panel">
   <h3>{t('Tin nhắn trong phòng','Room chat')}</h3>
   <div className="tlm-chat moon-chat-log" ref={log} role="log" aria-label={t('Tin nhắn trong phòng','Room chat')} aria-live="polite" onScroll={()=>{const el=log.current;if(el){nearBottom.current=el.scrollHeight-el.clientHeight-el.scrollTop<40;if(nearBottom.current)setNewMessages(false);}}}>
    {!messages.length&&<p className="moon-chat-empty">{t('Chưa có tin nhắn. Hãy chia sẻ thông tin với mọi người.','No messages yet. Share what you know with the village.')}</p>}
    {messages.map(m=><article className="moon-chat-message" data-self={m.sender===room.self} key={m.id}><strong>{m.sender===room.self?t('Bạn','You'):game.players.find(p=>p.id===m.sender)?.name??t('Người chơi','Player')}</strong><p>{m.bot?m.translations?.[locale]??m.text:m.text}</p></article>)}
   </div>
   {newMessages&&<button type="button" className="moon-chat-latest" onClick={scrollToLatest}>{t('Tin nhắn mới ↓','New messages ↓')}</button>}
   <form onSubmit={submit}>
    <input aria-label={t('Tin nhắn','Message')} placeholder={t('Nhập tin nhắn…','Type a message…')} maxLength={500} value={draft} onChange={e=>{setDraft(e.target.value);setNotice('');}}/>
    <button type="submit" data-choice="primary" disabled={disabled||!!pending||!draft.trim()}>{pending?t('Đang gửi…','Sending…'):t('Gửi','Send')}</button>
   </form>
   {notice==='unconfirmed'&&<small role="status" className="moon-chat-notice">{t('Chưa xác nhận gửi. Tin nhắn vẫn được giữ lại; hãy kiểm tra trước khi gửi lại.','Delivery not confirmed. Your draft is kept; check before resending.')}</small>}
  </div>
  <button type="button" className="moon-discussion-ready" data-choice="primary" disabled={disabled||!game.canAct||dawn} onClick={onReady}>{ready?t('Đã sẵn sàng','Ready'):t('Sẵn sàng bỏ phiếu','Ready to vote')}</button>
 </section>;
}

