export const guideDialogId=(base:string,toolbar=false)=>toolbar?base+"-toolbar":base;
/** Same guide; compact trigger for the match toolbar, full label for the library. */
export function GuideTrigger({dialogId,toolbar=false,onOpen}:{dialogId:string;toolbar?:boolean;onOpen:()=>void}){
 return <button type="button" className={toolbar?"bgh-game-tool bgh-quick-rules-trigger":"bgh-rules-link"} aria-haspopup="dialog" aria-controls={dialogId} onClick={onOpen}>{toolbar?"Rules":"How to play"}</button>;
}
