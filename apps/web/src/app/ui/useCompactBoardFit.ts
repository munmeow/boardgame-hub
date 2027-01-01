import {useLayoutEffect,type RefObject} from "react";

export const COMPACT_LANDSCAPE_QUERY="(orientation: landscape) and (max-height: 600px) and (pointer: coarse)";
export type CompactBoardFitOptions={
 boardSelector:string;primarySelector:string;sampleSelector:string;observeSelector:string;
 rows:number;portraitMaxWidth?:number;minDesktopItemHeight?:number;minLandscapeItemHeight?:number;
 desktopBottomReserve?:number;landscapeBottomReserve?:number;
};
const PROPERTIES=["--bgh-fit-item-height","--bgh-primary-item-width","--bgh-primary-height"] as const;

/**
 * Opt-in, game-local sizing. Provide stable options outside the component.
 * The game CSS decides how to apply the measurements and when to allow scrolling.
 */
export function useCompactBoardFit(rootRef:RefObject<HTMLElement|null>,enabled:boolean,layoutKey:string,options:CompactBoardFitOptions){
 useLayoutEffect(()=>{
  const root=rootRef.current;
  if(!root||!enabled)return;
  const board=root.querySelector<HTMLElement>(options.boardSelector);
  const primary=root.querySelector<HTMLElement>(options.primarySelector);
  if(!board||!primary)return;
  let frame:number|undefined;
  const setProperty=(property:typeof PROPERTIES[number],value:string)=>{if(root.style.getPropertyValue(property)!==value)root.style.setProperty(property,value);};
  const fit=()=>{
   const landscape=window.matchMedia(COMPACT_LANDSCAPE_QUERY).matches;
   if(window.innerWidth<=(options.portraitMaxWidth??760)&&!landscape){if(root.style.getPropertyValue(PROPERTIES[0]))root.style.removeProperty(PROPERTIES[0]);}
   else{
    // Use viewport coordinates, not document scroll position.
    const top=Math.max(0,board.getBoundingClientRect().top-(window.visualViewport?.offsetTop??0));
    const viewportHeight=window.visualViewport?.height??window.innerHeight;
    const reserve=landscape?(options.landscapeBottomReserve??20):(options.desktopBottomReserve??94);
    const height=Math.floor((viewportHeight-top-reserve)/Math.max(1,options.rows));
    const minimum=landscape?(options.minLandscapeItemHeight??74):(options.minDesktopItemHeight??100);
    setProperty(PROPERTIES[0],`${Math.max(minimum,height)}px`);
   }
   const sample=primary.querySelector<HTMLElement>(options.sampleSelector);
   const width=Math.floor(sample?.getBoundingClientRect().width??0);
   const height=Math.floor(primary.getBoundingClientRect().height);
   if(width>0)setProperty(PROPERTIES[1],`${width}px`);
   if(height>0)setProperty(PROPERTIES[2],`${height}px`);
  };
  const scheduleFit=()=>{if(frame!==undefined)return;frame=window.requestAnimationFrame(()=>{frame=undefined;fit();});};
  fit();
  const observer=typeof ResizeObserver==="undefined"?null:new ResizeObserver(scheduleFit);
  for(const el of root.querySelectorAll(options.observeSelector))observer?.observe(el);
  const hubHeader=root.parentElement?.querySelector(".bgh-header");if(hubHeader)observer?.observe(hubHeader);
  window.addEventListener("resize",scheduleFit);window.visualViewport?.addEventListener("resize",scheduleFit);
  return()=>{
   observer?.disconnect();if(frame!==undefined)window.cancelAnimationFrame(frame);window.removeEventListener("resize",scheduleFit);window.visualViewport?.removeEventListener("resize",scheduleFit);
   for(const property of PROPERTIES)root.style.removeProperty(property);
  };
 },[rootRef,enabled,layoutKey,options]);
}
