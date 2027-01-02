import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties,type ReactNode,type RefObject} from "react";
import {presentationDuration} from "./preferences";
import "./board-motion.css";
type Anchor=string|readonly string[];
type Point={x:number;y:number};
type Anchors=Map<string,Point>;
export type BoardMotionSpec={id:string;from:Anchor;to:Anchor;visual:ReactNode;width:number;height:number;durationMs?:number;delayMs?:number;endScale?:number;risePx?:number};
type MotionFlight=BoardMotionSpec & {start:Point;end:Point;duration:number;delay:number;key:string};
type Measurement={scope:string;layoutKey?:string;snapshot:unknown;current:Anchors;before:Anchors};
const readAnchors=(root:HTMLElement|null):Anchors=>{
 const anchors:Anchors=new Map();
 const viewportWidth=window.innerWidth,viewportHeight=window.innerHeight;
 if(!root)return anchors;
 for(const el of root.querySelectorAll<HTMLElement>("[data-bgh-motion]")){
  const id=el.dataset.bghMotion,r=el.getBoundingClientRect();
  if(id&&r.width>0&&r.height>0&&r.right>0&&r.left<viewportWidth&&r.bottom>0&&r.top<viewportHeight)
   anchors.set(id,{x:r.left+r.width/2,y:r.top+r.height/2});
 }
 return anchors;
};
function locate(keys:Anchor,first:Anchors,second:Anchors){
 for(const key of typeof keys==="string"?[keys]:keys){const p=first.get(key)??second.get(key);if(p)return p;}
 return undefined;
}
/** Confirmed-state motion. Preserve old anchors for removed cards, skip
 * missing/off-screen anchors, and never delay or alter a legal action. */
export function useBoardMotion({rootRef,scope,snapshot,sequence,enabled,specs,layoutKey}:{
 rootRef:RefObject<HTMLElement|null>;scope:string;snapshot:unknown;sequence:number|null;enabled:boolean;specs:readonly BoardMotionSpec[];layoutKey?:string;
}){
 const measures=useRef<Measurement|null>(null),last=useRef<number|null>(null);
 const timer=useRef<number|undefined>(undefined);
 const [flights,setFlights]=useState<MotionFlight[]>([]);
 const cancel=()=>{window.clearTimeout(timer.current);timer.current=undefined;setFlights(old=>old.length?[]:old);};
 useEffect(()=>{
  let frame:number|undefined;
  const onViewportChange=()=>{
   if(frame!==undefined)return;
   frame=window.requestAnimationFrame(()=>{
    frame=undefined;cancel();
    const prior=measures.current;
    if(prior){const current=readAnchors(rootRef.current);measures.current={...prior,current,before:current};}
   });
  };
  const media=window.matchMedia("(prefers-reduced-motion: reduce)");
  window.addEventListener("resize",onViewportChange);window.addEventListener("scroll",onViewportChange,true);
  window.visualViewport?.addEventListener("resize",onViewportChange);window.visualViewport?.addEventListener("scroll",onViewportChange);media.addEventListener?.("change",onViewportChange);
  return()=>{if(frame!==undefined)window.cancelAnimationFrame(frame);window.clearTimeout(timer.current);window.removeEventListener("resize",onViewportChange);window.removeEventListener("scroll",onViewportChange,true);window.visualViewport?.removeEventListener("resize",onViewportChange);window.visualViewport?.removeEventListener("scroll",onViewportChange);media.removeEventListener?.("change",onViewportChange);};
 },[rootRef]);
 useLayoutEffect(()=>{
  const current=readAnchors(rootRef.current),prior=measures.current;
  // A layout switch invalidates fixed viewport coordinates, even if the action sequence is unchanged.
  if(!prior||prior.scope!==scope||prior.layoutKey!==layoutKey){measures.current={scope,layoutKey,snapshot,current,before:current};last.current=sequence;cancel();return;}
  const before=prior.snapshot!==snapshot?prior.current:prior.before;
  measures.current={scope,layoutKey,snapshot,current,before};
  if(!enabled||window.matchMedia("(prefers-reduced-motion: reduce)").matches){last.current=sequence;cancel();return;}
  if(sequence===null||sequence===last.current)return;
  last.current=sequence;
  const next=specs.flatMap<MotionFlight>(spec=>{
   const start=locate(spec.from,before,current),end=locate(spec.to,current,before);
   if(!start||!end)return [];
   return [{...spec,start,end:{x:end.x,y:end.y-(spec.risePx??0)},duration:presentationDuration(spec.durationMs??520),
    delay:presentationDuration(spec.delayMs??0),key:scope+":"+sequence+":"+spec.id}];
  });
  window.clearTimeout(timer.current);
  setFlights(old=>next.length?next:old.length?[]:old);
  if(next.length)timer.current=window.setTimeout(()=>setFlights([]),Math.max(...next.map(f=>f.duration+f.delay))+50);
 },[rootRef,scope,snapshot,sequence,enabled,specs,layoutKey]);
 return flights;
}
export function BoardMotionLayer({flights}:{flights:readonly MotionFlight[]}){
 if(!flights.length)return null;
 return <div className="bgh-board-motion-layer" aria-hidden="true">
  {flights.map(f=><div key={f.key} className="bgh-board-flight" style={{
   left:f.start.x-f.width/2,top:f.start.y-f.height/2,width:f.width,height:f.height,
   "--bgh-flight-x":`${f.end.x-f.start.x}px`,"--bgh-flight-y":`${f.end.y-f.start.y}px`,
   "--bgh-flight-scale":f.endScale??.6,animationDuration:`${f.duration}ms`,animationDelay:`${f.delay}ms`,
  } as CSSProperties}>{f.visual}</div>)}
 </div>;
}
