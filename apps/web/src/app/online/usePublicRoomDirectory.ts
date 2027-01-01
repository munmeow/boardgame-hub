import {useEffect,useRef,useState} from 'react';
import {directorySources,parseDirectory,DIRECTORY_IDLE_MS,DIRECTORY_POLL_MS,DIRECTORY_TIMEOUT_MS,type DirectoryGame} from './publicRoomDirectoryModel';
import type {GameId} from '@boardgame-hub/game-core';

type SourceState={status:'loading'|'ready'|'error';games:DirectoryGame[]};
type DirectoryState={sources:SourceState[];paused:boolean;refreshing:boolean;lastUpdated:number|null};
const empty:DirectoryState={sources:[],paused:false,refreshing:false,lastUpdated:null};

export function usePublicRoomDirectory(enabled:boolean,main:string,gemstone:string){
 const [state,setState]=useState<DirectoryState>(empty);
 const refreshRef=useRef<()=>void>(()=>{});
 useEffect(()=>{
  if(!enabled)return;
  const sources=directorySources(main,gemstone);
  let disposed=false,lastActivity=Date.now(),lastUpdated:number|null=null;
  let paused=document.hidden||navigator.onLine===false;
  const statuses:SourceState[]=sources.map(()=>({status:'loading',games:[]}));
  const requests=new Map<number,AbortController>();
  const publish=()=>{if(!disposed)setState({sources:[...statuses],paused,refreshing:requests.size>0,lastUpdated});};
  const cancel=()=>{for(const controller of requests.values())controller.abort();requests.clear();};
  const requestAll=()=>{
   if(disposed||paused||!sources.length)return;
   sources.forEach((source,i)=>{
    if(requests.has(i))return;
    const controller=new AbortController();requests.set(i,controller);
    if(statuses[i].status!=='ready')statuses[i]={status:'loading',games:[]};
    const timeout=window.setTimeout(()=>controller.abort(),DIRECTORY_TIMEOUT_MS);
    void (async()=>{
     try{
      const response=await fetch(source.base+'/api/public-rooms',{signal:controller.signal,cache:'no-store',credentials:'omit'});
      if(!response.ok)throw Error('Room directory unavailable');
      const games=parseDirectory(await response.json(),source.gameIds);
      if(disposed||requests.get(i)!==controller)return;
      // A missing game may be an older backend; never report it as zero rooms.
      if(!games.length)throw Error('Invalid room directory');
      statuses[i]={status:'ready',games};lastUpdated=Date.now();
     }catch{
      if(!disposed&&requests.get(i)===controller)statuses[i]={status:'error',games:[]};
     }finally{
      window.clearTimeout(timeout);
      if(!disposed&&requests.get(i)===controller){requests.delete(i);publish();}
     }
    })();
   });
   publish();
  };
  const pause=()=>{paused=true;cancel();publish();};
  const wake=()=>{
   lastActivity=Date.now();
   if(document.hidden||navigator.onLine===false){pause();return;}
   paused=false;requestAll();
  };
  const activity=()=>{
   const wasPaused=paused;lastActivity=Date.now();
   if(wasPaused&&!document.hidden&&navigator.onLine!==false)wake();
  };
  const visibility=()=>document.hidden?pause():wake();
  const timer=window.setInterval(()=>{
   if(document.hidden||navigator.onLine===false||Date.now()-lastActivity>=DIRECTORY_IDLE_MS){if(!paused)pause();return;}
   if(!paused)requestAll();
  },DIRECTORY_POLL_MS);
  const events=['pointerdown','keydown','touchstart','scroll'] as const;
  for(const event of events)window.addEventListener(event,activity,{passive:true,capture:true});
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('online',wake);window.addEventListener('offline',pause);
  refreshRef.current=wake;
  if(paused)publish();else requestAll();
  return ()=>{
   disposed=true;cancel();window.clearInterval(timer);
   for(const event of events)window.removeEventListener(event,activity,true);
   document.removeEventListener('visibilitychange',visibility);
   window.removeEventListener('online',wake);window.removeEventListener('offline',pause);
   refreshRef.current=()=>{};
  };
 },[enabled,main,gemstone]);
 const current=enabled?state:empty;
 const configured=directorySources(main,gemstone).flatMap(source=>source.gameIds);
 const games=current.sources.flatMap(source=>source.games);
 const counts:Partial<Record<GameId,number>>={};
 for(const game of games)counts[game.gameId]=game.rooms.length;
 return {...current,configured,games,counts,rooms:games.flatMap(game=>game.rooms),
  refresh:()=>refreshRef.current(),
  missing:configured.filter(id=>counts[id]===undefined),
  loading:current.sources.length===0?configured.length>0&&!current.paused:current.sources.some(source=>source.status==='loading'),
 };
}
