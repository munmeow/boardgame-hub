import {useEffect,useRef,type MouseEvent,type PointerEvent,type SyntheticEvent} from "react";

export function isDialogBackdrop(event:{target:EventTarget|null;currentTarget:HTMLDialogElement;clientX:number;clientY:number}){
 const r=event.currentTarget.getBoundingClientRect();
 return event.target===event.currentTarget&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom);
}
/** Native modal focus/escape, controlled by the caller. A drag from inside the
 * dialog onto the backdrop must not close a selection or confirm an action. */
export function useControlledDialog(open:boolean,onDismiss:()=>void,dismissOnBackdrop=true){
 const ref=useRef<HTMLDialogElement>(null),backdropDown=useRef(false);
 useEffect(()=>{
  const dialog=ref.current;
  if(!dialog)return;
  backdropDown.current=false;
  if(open&&!dialog.open)dialog.showModal();
  else if(!open&&dialog.open)dialog.close();
 },[open]);
 return {
  ref,
  onCancel:(event:SyntheticEvent<HTMLDialogElement>)=>{event.preventDefault();onDismiss();},
  // Native close events can arrive after a rapid reopen; ignore an obsolete close.
  onClose:(event:SyntheticEvent<HTMLDialogElement>)=>{if(open&&!event.currentTarget.open)onDismiss();},
  onPointerDown:(event:PointerEvent<HTMLDialogElement>)=>{backdropDown.current=isDialogBackdrop(event);},
  onPointerCancel:()=>{backdropDown.current=false;},
  onClick:(event:MouseEvent<HTMLDialogElement>)=>{
   const dismiss=dismissOnBackdrop&&backdropDown.current&&isDialogBackdrop(event);
   backdropDown.current=false;
   if(dismiss)onDismiss();
  },
 };
}
