import {useEffect,useId,useRef,type ReactNode} from "react";
import "./match-presentation.css";

export function MatchPanelTrigger({label,title,onOpen,className=""}:{label:string;title?:string;onOpen:()=>void;className?:string}){
 return <button type="button" className={"bgh-panel-trigger "+className} aria-haspopup="dialog" aria-label={label} title={title} onClick={onOpen}/>;
}

/** Controlled native dialog; the browser supplies focus trapping and Escape.
 * Only pass already-authorized view data as content. */
export function MatchInspectorDialog({open,label,title,closeLabel,onClose,children,className="",headerClassName="",closeClassName=""}:{
 open:boolean;label?:string;title:ReactNode;closeLabel:string;onClose:()=>void;
 children:ReactNode;className?:string;headerClassName?:string;closeClassName?:string;
}){
 const dialog=useRef<HTMLDialogElement>(null),headingId=useId();
 useEffect(()=>{
  const d=dialog.current;
  if(open&&d&&!d.open)d.showModal();
  else if(!open&&d?.open)d.close();
 },[open]);
 return <dialog ref={dialog} className={"bgh-inspector-dialog "+className} aria-label={label} aria-labelledby={label?undefined:headingId} onClose={onClose}>
  {open&&<><header className={"bgh-inspector-header "+headerClassName}><h2 id={headingId}>{title}</h2>
    <button type="button" className={"bgh-inspector-close "+closeClassName} aria-label={closeLabel} onClick={()=>dialog.current?.close()}>×</button>
   </header>{children}</>}
 </dialog>;
}

/** Non-blocking live announcement. Use an event sequence key to replay the
 * entry animation only when a confirmed event actually changes. */
export function MatchActionNotice({children,className=""}:{children:ReactNode;className?:string}){
 return <div className={"bgh-action-notice "+className} role="status">{children}</div>;
}

/** Presentation only: the engine still determines legal returns and the cap. */
export function ResourceReturnProgress({required,selected,inHand,limit,remainingLabel,readyLabel,progressLabel,inHandLabel,afterLabel,className=""}:{
 required:number;selected:number;inHand:number;limit:number;remainingLabel:(remaining:number)=>string;readyLabel:string;
 progressLabel:string;inHandLabel:string;afterLabel:string;className?:string;
}){
 const remaining=Math.max(0,required-selected),after=inHand-selected;
 return <div className={"bgh-resource-return "+className} data-ready={remaining===0} role="status" aria-live="polite">
  <div className="bgh-resource-return-head"><strong>{remaining>0?remainingLabel(remaining):readyLabel}</strong><b>{selected} / {required}</b></div>
  <progress max={Math.max(1,required)} value={Math.min(required,selected)} aria-label={progressLabel}/>
  <div className="bgh-resource-return-counts"><span>{inHandLabel}: {inHand} / {limit}</span><span>{afterLabel}: <b data-valid={after<=limit}>{after} / {limit}</b></span></div>
 </div>;
}
