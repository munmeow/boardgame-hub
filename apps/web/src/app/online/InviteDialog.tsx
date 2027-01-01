import {useEffect,useRef,useState} from 'react';
import {CommonDialog,RoomNotice} from '../ui/CommonDialogs';
export function InviteDialog({code,path,language='en'}:{code:string;path:string;language?:'en'|'vi'}){
 const vi=language==='vi',t=(a:string,b:string)=>vi?a:b;
 const [open,setOpen]=useState(false),[qr,setQr]=useState(''),[qrFailed,setQrFailed]=useState(false);
 const [notice,setNotice]=useState<{text:string;tone:'success'|'info'|'error'}>();
 const input=useRef<HTMLInputElement>(null);
 const url=typeof window==='undefined'?'#'+path:(()=>{const link=new URL(window.location.href);link.search='';link.hash=path;return link.href;})();
 useEffect(()=>{
  if(!open)return;
  let cancelled=false;setQr('');setQrFailed(false);setNotice(undefined);
  // Lazy-load a local encoder. The link is never sent to a QR web service.
  void import('qrcode').then(QR=>QR.toDataURL(url,{width:256,margin:4,errorCorrectionLevel:'M'})).then(data=>{if(!cancelled)setQr(data);}).catch(()=>{if(!cancelled)setQrFailed(true);});
  return ()=>{cancelled=true;};
 },[open,url]);
 async function copy(text:string){
  try{await navigator.clipboard.writeText(text);setNotice({text:t('Đã sao chép','Copied to clipboard'),tone:'success'});}
  catch{input.current?.focus();input.current?.select();setNotice({text:t('Không thể tự sao chép. Hãy sao chép liên kết hoặc mã phòng thủ công.','Copy unavailable. Select the link or copy the room code manually.'),tone:'info'});}
 }
 async function share(){
  try{await navigator.share({title:'Boardgame Hub',text:t('Tham gia phòng '+code,'Join room '+code),url});}
  catch(e){if(e instanceof Error&&e.name==='AbortError')return;setNotice({text:t('Không thể chia sẻ trực tiếp. Hãy sao chép liên kết.','Sharing unavailable. Copy the invite link instead.'),tone:'info'});}
 }
 return <><button type="button" aria-haspopup="dialog" onClick={()=>setOpen(true)}>{t('Mời bạn bè','Invite friends')}</button>
 <CommonDialog open={open} title={t('Mời bạn bè','Invite friends')} language={language} onClose={()=>setOpen(false)}>
  {open&&<><p>{t('Mã phòng','Room code')}</p><strong className="bgh-invite-code">{code}</strong>
  {qr?<img className="bgh-invite-qr" alt={t('Mã QR tham gia phòng','QR code to join room')} src={qr}/>:<p role="status">{qrFailed?t('Không thể tạo mã QR. Liên kết vẫn dùng được.','QR unavailable. The invite link still works.'):t('Đang tạo mã QR…','Generating QR code…')}</p>}
  <label className="bgh-invite-link">{t('Liên kết mời','Invite link')}<input ref={input} value={url} readOnly onFocus={e=>e.target.select()}/></label>
  <div className="bgh-dialog-actions"><button type="button" onClick={()=>void copy(url)}>{t('Sao chép liên kết','Copy link')}</button><button type="button" onClick={()=>void copy(code)}>{t('Sao chép mã','Copy code')}</button>{typeof navigator!=='undefined'&&typeof navigator.share==='function'&&<button type="button" onClick={()=>void share()}>{t('Chia sẻ','Share')}</button>}</div>
  {notice&&<RoomNotice tone={notice.tone}>{notice.text}</RoomNotice>}</>}
 </CommonDialog></>;
}
