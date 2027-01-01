import {memo, useEffect, useId, useState, useRef} from 'react';
import {createPortal} from 'react-dom';
import {NIGHT_SLOT_MS} from '@boardgame-hub/the-last-moon';
import type {MoonLocale} from './RoleCard';
import type {MoonRoom} from './Lobby';
import {playGameSound} from '../../gameSound';
import './night-cycle.css';

type Slot = NonNullable<MoonRoom['night']>;
type Props = {locale:MoonLocale; dawn:boolean; paused?:boolean; clock?:Slot; localProgress?:number; online?:boolean; boardTimerTarget?:HTMLDivElement|null; stage?:NonNullable<MoonRoom['narration']>['stage']};
const roman = ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
const clamp = (n:number)=>Math.max(0,Math.min(1,n));
const two = (n:number)=>String(n).padStart(2,'0');

// The server closes online slots. Never announce dawn from the client clock.
function useNightTime({clock,localProgress=0,paused,dawn}:Props){
 const [sample,setSample]=useState({clock,ms:clock?.remainingMs??0,elapsed:0});
 const [local,setLocal]=useState(localProgress);
 useEffect(()=>{
  if(!clock||(!clock.timeline&&clock.running===false)||paused||dawn)return;
  const initial=clock.remainingMs,stageRemaining=clock.timeline?.stageRemainingMs??initial,running=clock.running!==false,start=performance.now();
  let frame=0,previous=-100;
  function tick(){
   const elapsed=Math.min(stageRemaining,performance.now()-start);
   const ms=running?Math.max(0,initial-elapsed):initial;
   if(elapsed-previous>=32||elapsed>=stageRemaining){
    setSample({clock,ms,elapsed});
    previous=elapsed;
   }
   if(elapsed<stageRemaining)frame=requestAnimationFrame(tick);
  }
  tick();
  return ()=>cancelAnimationFrame(frame);
 },[clock,paused,dawn]);
 useEffect(()=>{
  if(clock||dawn)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
   setLocal(localProgress);
   return;
  }
  const start=performance.now();
  let last=start,frame=0;
  function tick(now:number){
   const factor=clamp((now-last)/Math.max(1,start+1100-last));
   last=now;
   setLocal(old=>old+(localProgress-old)*factor);
   if(now<start+1100)frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
  return ()=>cancelAnimationFrame(frame);
 },[clock,dawn,localProgress]);
 const ms=clock?(paused||clock.running===false||sample.clock!==clock?clock.remainingMs:sample.ms):0;
 const elapsed=clock&&!paused&&sample.clock===clock?sample.elapsed:0;
 const fraction=clock?.timeline?(clock.timeline.elapsedMs+elapsed)/Math.max(1,clock.timeline.totalMs):clock?(clock.slot+1-clamp(ms/NIGHT_SLOT_MS))/Math.max(1,clock.total):local;
 return {progress:dawn?1:Math.min(1-Number.EPSILON,clamp(fraction)),ms};
}

const DialFace=memo(function DialFace(){
 return <>
  <circle r="58" fill="#10182a" stroke="#e1bb79" strokeWidth="2"/>
  <circle r="54" fill="none" stroke="#936c44"/>
  {Array.from({length:60},(_,i)=><path key={i} transform={'rotate('+i*6+')'} d={i%5?'M0 -52v2':'M0 -52v5'} stroke="#dfbd82" strokeWidth={i%5 ? 0.65 : 1.5}/>)}
  {roman.map((s,i)=><text key={s} x={39*Math.sin(i*Math.PI/6)} y={3.6-39*Math.cos(i*Math.PI/6)} textAnchor="middle" fontFamily="serif" fontSize="10.5" fill="#ffdfa0">{s}</text>)}
  <path fill="#9e8358" d="M-4 -23a8 8 0 1 0 10 10A9 9 0 0 1-4 -23M7 -24l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>
  <circle r="27" fill="none" stroke="#66533c" strokeWidth=".6"/>
 </>;
});

const timeLabel=(progress:number)=>{const minutes=Math.min(progress===1?480:479,Math.floor(480*progress));return two((22+Math.floor(minutes/60))%24)+':'+two(minutes%60);};
function Dial({progress,vi}:{progress:number;vi:boolean}){
 const minutes=480*progress;
 const label=timeLabel(progress);
 return <svg className="tlm-dial" viewBox="-60 -60 120 120" role="img" aria-label={(vi?'Giờ trong làng ':'Village time ')+label}>
  <DialFace/>
  <path d="M-2 5L-2 -18 0 -29 2 -18 2 5Z" fill="#e8b45c" transform={'rotate('+(300+minutes/2)+')'}/>
  <path d="M-1.2 7L-1 -34 0 -46 1 -34 1.2 7Z" fill="#fff5d9" transform={'rotate('+minutes*6+')'}/>
  <circle r="3.5" fill="#e6bb75" stroke="#6d492e"/>
 </svg>;
}

const Hills=memo(function Hills(){
 const id=useId();
 return <svg aria-hidden="true" className="tlm-hills" viewBox="0 0 1100 140" preserveAspectRatio="none">
  <defs>
   <path id={id} d="M0 0l-6 15h3l-6 12h5l-8 14h10v6h4v-6h10l-8-14h5l-6-12h3Z"/>
  </defs>
  <path fill="#354568" opacity=".66" d="M0 90L90 58 128 80 206 65 314 99 397 70 512 100 700 64 758 80 805 74 906 102 1028 62 1100 80V140H0Z"/>
  <path fill="#16243e" d="M0 90L84 73 236 110 376 89 488 111 605 85 713 107 864 86 1000 102 1100 75V140H0Z"/>
  {Array.from({length:94},(_,i)=><use key={i} href={'#'+id} fill="#15213a" transform={'translate('+i*12+' '+(80+Math.sin(i*.24)*9+i*31%19)+') scale(.65)'}/>)}
  <path fill="#0a1427" d="M0 95Q95 137 280 113T550 117T840 114T1100 86V140H0Z"/>
  {Array.from({length:42},(_,i)=><use key={i} href={'#'+id} fill="#0a1427" transform={'translate('+(i%2?1100-i*5:i*5)+' '+(39+i*1.6+i*23%17)+') scale(1.55)'}/>)}
 </svg>;
});

const Village=memo(function Village({lights}:{lights:boolean}){
 return <svg aria-hidden="true" className="tlm-village" viewBox="0 0 400 85">
  <g fill="#0a1427">
   <path d="M62 85V35h-4L73 0l15 35h-4v50M42 85V60L73 42l41 20v23Z"/>
   {[0,29,87,125,249,280,315,349,370].map((x,i)=><g key={x} transform={'translate('+x+' '+(50+(i*13)%15)+')'}>
    <path d="M0 13L17 0l20 13h-4v22H4V13ZM25 9V1h4v11Z"/>
    <path fill={lights?'#ffcf78':'#394158'} d="M10 17h4v6h-4zm12 0h4v6h-4z"/>
   </g>)}
  </g>
  <circle cx="73" cy="39" r="3" fill="#efc17d"/>
 </svg>;
});

const Stars=memo(function Stars(){
 return <>{Array.from({length:60},(_,i)=><i key={i} style={{left:(i*37%101)+'%',top:(i*29%66)+'%',animationDelay:-(i%13)*.42+'s'}}/>)}</>;
});

export function NightCycle(props:Props){
 const {locale,dawn,clock,paused,online,stage,boardTimerTarget}=props,vi=locale==='vi';
 const {progress:p,ms}=useNightTime(props);
 const seconds=Math.ceil(ms/1000);
 const glow=clamp((p-.69)/.31);
 const lastWarning=useRef('');
 const urgent=!!online&&!dawn&&!paused&&clock?.running===true&&seconds>0&&seconds<=5;
 useEffect(()=>{
  if(!urgent||document.hidden)return;
  const key=clock?.slot+':'+seconds;
  if(lastWarning.current===key)return;
  lastWarning.current=key;
  playGameSound('countdown');
 },[urgent,clock?.slot,seconds]);
 const cueStatus=paused?(vi?'Tạm dừng':'Paused'):stage==='intro'?(vi?'Mở đầu':'Opening'):stage==='sleep'?(vi?'Đi ngủ':'Sleep'):stage==='wake'?(vi?'Thức dậy':'Wake up'):(vi?'Lời dẫn':'Narration');
 const phase=dawn?(vi?'Bình minh':'Dawn'):(vi?'Ban đêm':'Night');
 const timer=dawn?<strong className="tlm-daybreak">06:00</strong>:online&&clock?.running===false?<strong className="tlm-cue-status" role="status">{cueStatus}</strong>:clock?
   <div className="tlm-seconds" role="timer" aria-label={vi?'Giây hành động còn lại':'Action seconds left'} data-urgency={paused?'normal':seconds<=3?'critical':seconds<=5?'soon':'normal'}>
    <svg viewBox="0 0 100 100" aria-hidden="true">
     <circle cx="50" cy="50" r="46" stroke="#44506a"/>
     <circle cx="50" cy="50" r="46" pathLength="100" stroke="currentColor" strokeDasharray="100" strokeDashoffset={100*(1-clamp(ms/NIGHT_SLOT_MS))} transform="rotate(-90 50 50)"/>
    </svg>
    {clock.running===false?(vi?"…":"…"):two(seconds)}
    {online&&<small className="tlm-countdown-caption">{paused?(vi?"Tạm dừng":"Paused"):urgent?(vi?"Sắp hết giờ":"Hurry up"):(vi?"Giây":"Seconds")}</small>}
   </div>:<strong className="tlm-local-night">{vi?'Chuyền máy':'Pass & Play'}</strong>;
 return <div className="tlm-cycle" data-paused={!!paused} data-dawn={dawn} data-online={!!online}>
  <div aria-hidden="true" className="tlm-sky">
   <div className="tlm-midnight" style={{opacity:Math.sin(Math.PI*p)}}/>
   <div className="tlm-sunrise" style={{opacity:glow}}/>
   <div className="tlm-stars" style={{opacity:1-glow}}><Stars/></div>
   <div className="tlm-luna" style={{left:(19+62*p)+'%',top:(51-40*Math.sin(Math.PI*p))+'%',opacity:1-glow}}/>
   <div className="tlm-sun" style={{top:(86-48*glow)+'%',opacity:glow}}/>
   <div className="tlm-clouds"/>
   <Hills/><Village lights={p<.32}/>
  </div>
  <strong className="tlm-night-label">{phase}</strong>
  {!online&&timer}
  {online&&!dawn&&boardTimerTarget&&createPortal(timer,boardTimerTarget)}
  <Dial progress={p} vi={vi}/>
 </div>;
}
