import {useRef,useState,type ComponentType} from "react";
import type {GameId} from "@boardgame-hub/game-core";
import {GuideTrigger,guideDialogId,type RequestedGuideProps} from "./ui/GuideTrigger";
import {CommonDialog,RoomNotice} from "./ui/CommonDialogs";

type GuideComponent=ComponentType<RequestedGuideProps>;
const guideIds:Record<GameId,string>={
 "the-last-moon":"the-last-moon-online-guide","abyss-relay":"how-to-play",
 "salt-pepper-lime":"spl-how-to-play","rail-and-ticket":"rail-how-to-play",
 "astral-dominion":"gemstone-how-to-play","mosaic":"mosaic-how-to-play"
};
async function loadGuide(gameId:GameId):Promise<GuideComponent>{
 switch(gameId){
  case "the-last-moon":return (await import("./games/the-last-moon/OnlineGuide")).MoonOnlineGuide;
  case "abyss-relay":return (await import("./LegacyGameGuides")).QuickStart;
  case "salt-pepper-lime":return (await import("./LegacyGameGuides")).SPLQuickStart;
  case "rail-and-ticket":return (await import("./LegacyGameGuides")).RailQuickStart;
  case "astral-dominion":{
   const {LibraryQuickStart}=await import("./LibraryGameGuides");
   return props=><LibraryQuickStart {...props} kind="gemstone"/>;
  }
  case "mosaic":{
   const {LibraryQuickStart}=await import("./LibraryGameGuides");
   return props=><LibraryQuickStart {...props} kind="mosaic"/>;
  }
 }
}

/** One stable trigger; import the original dialog only on opening it. */
export function GameQuickStart({gameId,toolbar=false}:{gameId:GameId;toolbar?:boolean}){
 const id=guideDialogId(guideIds[gameId],toolbar);
 const [Content,setContent]=useState<GuideComponent|null>(null);
 const [request,setRequest]=useState(0);
 const [busy,setBusy]=useState(false);
 const [failed,setFailed]=useState(false);
 const loading=useRef(false);
 async function open(trigger:HTMLButtonElement){
  if(loading.current)return;
  if(Content){setRequest(n=>n+1);return;}
  // Preserve the initiating control for native modal focus restoration.
  trigger.focus({preventScroll:true});
  loading.current=true;setBusy(true);
  try{
   const component=await loadGuide(gameId);
   setContent(()=>component);
   if(trigger.isConnected&&document.activeElement===trigger)setRequest(n=>n+1);
  }catch{if(trigger.isConnected&&document.activeElement===trigger)setFailed(true);}
  finally{loading.current=false;setBusy(false);}
 }
 return <>
  <GuideTrigger toolbar={toolbar} dialogId={Content?id:undefined} busy={busy} onOpen={trigger=>void open(trigger)}/>
  {Content&&<Content id={id} request={request}/>}
  <CommonDialog open={failed} title="Unable to open guide" onClose={()=>setFailed(false)}><RoomNotice>Check your connection and refresh the page to try again.</RoomNotice></CommonDialog>
 </>;
}
