import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import './common-dialogs.css';

type DialogProps={open:boolean;title:string;onClose:()=>void;children:ReactNode;language?:'en'|'vi'};
export function CommonDialog({open,title,onClose,children,language='en'}:DialogProps){
 const ref=useRef<HTMLDialogElement>(null),id=useId();
 useEffect(()=>{const d=ref.current;if(!d)return;if(open&&!d.open)d.showModal();else if(!open&&d.open)d.close();},[open]);
 return <dialog ref={ref} className="bgh-common-dialog" aria-labelledby={id} lang={language} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget){const bounds=e.currentTarget.getBoundingClientRect();if(e.clientX<bounds.left||e.clientX>bounds.right||e.clientY<bounds.top||e.clientY>bounds.bottom)onClose();}}}><header><h2 id={id}>{title}</h2><button type="button" className="bgh-dialog-close" aria-label={language==='vi'?'Đóng':'Close'} onClick={onClose}>×</button></header>{children}</dialog>;
}
type ConfirmProps={open:boolean;title:string;description?:string;confirmLabel:string;language?:'en'|'vi';disabled?:boolean;onCancel:()=>void;onConfirm:()=>void};
export function ConfirmDialog({open,title,description,confirmLabel,language='en',disabled,onCancel,onConfirm}:ConfirmProps){
 return <CommonDialog open={open} title={title} language={language} onClose={onCancel}>
  {description&&<p>{description}</p>}
  <div className="bgh-dialog-actions"><button type="button" autoFocus onClick={onCancel}>{language==='vi'?'Hủy':'Cancel'}</button><button type="button" data-tone="danger" disabled={disabled} onClick={()=>{onCancel();onConfirm();}}>{confirmLabel}</button></div>
 </CommonDialog>;
}
type ConfirmButtonProps={children:ReactNode;title:string;description?:string;confirmLabel:string;language?:'en'|'vi';disabled?:boolean;className?:string;onConfirm:()=>void};
export function ConfirmButton({children,title,description,confirmLabel,language,disabled,className,onConfirm}:ConfirmButtonProps){
 const [open,setOpen]=useState(false);
 return <><button type="button" className={className} disabled={disabled} aria-haspopup="dialog" onClick={()=>setOpen(true)}>{children}</button><ConfirmDialog open={open} title={title} description={description} confirmLabel={confirmLabel} language={language} disabled={disabled} onCancel={()=>setOpen(false)} onConfirm={onConfirm}/></>;
}
/** Success feedback stays non-blocking; errors remain visible until resolved. */
export function RoomNotice({children,tone='error'}:{children:ReactNode;tone?:'error'|'success'|'info'}){
 return <div className="bgh-room-notice" data-tone={tone} role={tone==='error'?'alert':'status'}>{children}</div>;
}
