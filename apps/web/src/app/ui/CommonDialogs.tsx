import {useId,useState,type ReactNode} from 'react';
import {useControlledDialog} from './useControlledDialog';
import {matchCopy} from './matchCopy';
import {sharedRoomErrorText} from '../online/roomErrorText';
import './common-dialogs.css';

type DialogProps={open:boolean;title:string;onClose:()=>void;children:ReactNode;language?:'en'|'vi'};
export function CommonDialog({open,title,onClose,children,language='en'}:DialogProps){
 const dialog=useControlledDialog(open,onClose),id=useId();
 return <dialog {...dialog} className="bgh-common-dialog" aria-labelledby={id} lang={language}><header><h2 id={id}>{title}</h2><button type="button" className="bgh-dialog-close" aria-label={matchCopy(language).close} onClick={onClose}>×</button></header>{children}</dialog>;
}
type ConfirmProps={open:boolean;title:string;description?:string;confirmLabel:string;language?:'en'|'vi';disabled?:boolean;onCancel:()=>void;onConfirm:()=>void};
export function ConfirmDialog({open,title,description,confirmLabel,language='en',disabled,onCancel,onConfirm}:ConfirmProps){
 return <CommonDialog open={open} title={title} language={language} onClose={onCancel}>
  {description&&<p>{description}</p>}
  <div className="bgh-dialog-actions"><button type="button" autoFocus onClick={onCancel}>{matchCopy(language).cancel}</button><button type="button" data-tone="danger" disabled={disabled} onClick={()=>{onCancel();onConfirm();}}>{confirmLabel}</button></div>
 </CommonDialog>;
}
type ConfirmButtonProps={children:ReactNode;title:string;description?:string;confirmLabel:string;language?:'en'|'vi';disabled?:boolean;className?:string;onConfirm:()=>void};
export function ConfirmButton({children,title,description,confirmLabel,language,disabled,className,onConfirm}:ConfirmButtonProps){
 const [open,setOpen]=useState(false);
 return <><button type="button" className={className} disabled={disabled} aria-haspopup="dialog" onClick={()=>setOpen(true)}>{children}</button><ConfirmDialog open={open} title={title} description={description} confirmLabel={confirmLabel} language={language} disabled={disabled} onCancel={()=>setOpen(false)} onConfirm={onConfirm}/></>;
}
/** Success feedback stays non-blocking; errors remain visible until resolved. */
export function RoomNotice({children,tone='error',language='en'}:{children:ReactNode;tone?:'error'|'success'|'info';language?:'en'|'vi'}){
 const content=tone==='error'&&typeof children==='string'?sharedRoomErrorText(children,language)??children:children;
 return <div className="bgh-room-notice" data-tone={tone} role={tone==='error'?'alert':'status'}>{content}</div>;
}
