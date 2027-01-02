import {useEffect,useRef} from "react";

export type RequestedGuideProps={id:string;request:number};
/** Keep each existing native guide dialog mounted after its first open. */
export function useRequestedGuide(request:number){
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(request&&dialog.current&&!dialog.current.open)dialog.current.showModal();},[request]);
 return dialog;
}

export const guideDialogId=(base:string,toolbar=false)=>toolbar?base+"-toolbar":base;
/** Same guide; compact trigger for the match toolbar, full label for the library. */
export function GuideTrigger({dialogId,toolbar=false,onOpen,busy=false}:{dialogId?:string;toolbar?:boolean;onOpen:(trigger:HTMLButtonElement)=>void;busy?:boolean}){
 return <button type="button" className={toolbar?"bgh-game-tool bgh-quick-rules-trigger":"bgh-rules-link"} aria-haspopup="dialog" aria-controls={dialogId} aria-busy={busy||undefined} aria-disabled={busy||undefined} onClick={event=>{if(!busy)onOpen(event.currentTarget);}}>{busy?"Loading…":toolbar?"Rules":"How to play"}</button>;
}

/** Shared EN/VI selector; each guide retains its existing locale ownership. */
export function GuideLanguageSwitch({language,onChange}:{language:"en"|"vi";onChange:(language:"en"|"vi")=>void}){
 return <div className="bgh-guide-language" role="group" aria-label={language==="vi"?"Ngôn ngữ":"Language"}>
  <button type="button" lang="en" aria-label="English" aria-pressed={language==="en"} onClick={()=>onChange("en")}>EN</button>
  <button type="button" lang="vi" aria-label="Tiếng Việt" aria-pressed={language==="vi"} onClick={()=>onChange("vi")}>VI</button>
 </div>;
}
