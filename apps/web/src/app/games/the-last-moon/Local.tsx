import {useEffect,useRef,useState} from 'react';
import {NightCycle} from './NightCycle';
import {nightSchedule,engine,createEngine,defaultDeck,validateDeck,closeNightSlot,botAction,type State,type Role} from '@boardgame-hub/the-last-moon';
import {MoonMatch,LANGUAGE_KEY,loadLocale} from './Match';
import type {MoonRoom,MoonView} from './Lobby';
import type {MoonLocale} from './RoleCard';
import {LocalDeckEditor} from './LocalDeckEditor';
import {BotDiscussion} from './BotDiscussion';
import {MoonVoiceControls,useMoonMotionStyle,useMoonPhaseCue} from './MoonPresentation';
import './the-last-moon.css';

type Seat={id:string;name:string;bot:boolean};
type Round={state:State;phase:State['phase'];slot:number;cursor:number;view:MoonView|null;group:boolean;number:number};
const rng=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
const humanSeats=(seats:Seat[])=>seats.filter(s=>!s.bot);
function automated(state:State,seats:Seat[]):State{
 let next=state;
 for(let i=0;i<64;i++){
  const decision=engine.decision(next);
  if(decision.kind==='finished')return next;
  if(decision.kind==='automatic'){
   if(next.phase==='night')return next;
   if(!engine.advance)throw Error('Automatic transition unavailable');
   next=engine.advance(next,rng);continue;
  }
  const actor=seats.find(s=>s.bot&&decision.actors.some(id=>id===s.id));
  if(!actor)return next;
  const action=botAction(engine.viewFor(next,actor.id),rng);
  if(!action||!engine.isLegalAction(next,actor.id,action))throw Error('Invalid automated action');
  next=engine.applyAction(next,actor.id,action,rng);
 }
 throw Error('Automatic transition limit');
}
function beginSegment(state:State,seats:Seat[],number:number):Round{
 const next=automated(state,seats);
 return {state:next,phase:next.phase,slot:next.step,cursor:0,view:null,group:next.phase==='discussion',number};
}
function start(seats:Seat[],number:number,deck:Role[]):Round{
 // Local bot ownership is controller metadata, not a role or engine setting.
 const state=createEngine(deck).setup(seats.map(({id,name})=>({id,name})),rng);
 return beginSegment(state,seats,number);
}
function makeRoom(round:Round,seats:Seat[],view:MoonView):MoonRoom{
 return {code:'LOCAL',match:round.number,revision:0,self:view.viewer,host:view.viewer,deck:null,paused:false,members:seats.map(s=>({id:s.id,name:s.name,connected:true,ready:true,takeover:s.bot})),game:view};
}
export function LastMoonLocal(){
 const [locale,setLocale]=useState<MoonLocale>(()=>loadLocale('vi')),vi=locale==='vi',t=(a:string,b:string)=>vi?a:b;
 const [seats,setSeats]=useState<Seat[]>(()=>Array.from({length:3},(_,i)=>({id:'local-'+i,name:'',bot:false})));
 const nextSeat=useRef(3);
 const [customDeck,setCustomDeck]=useState<Role[]|null>(null);
 const selectedDeck=customDeck??defaultDeck(seats.length);
 const validDeck=validateDeck(seats.length,selectedDeck);
 const setupSeats=(total:number,human:number)=>{setCustomDeck(null);setSeats(Array.from({length:total},(_,i)=>({id:'local-'+nextSeat.current++,name:'',bot:i>=human})));};
 const [roster,setRoster]=useState<Seat[]>([]),[round,setRound]=useState<Round|null>(null),[opened,setOpened]=useState(false),[error,setError]=useState('');
 const [confirmExit,setConfirmExit]=useState(false);
 const motionStyle=useMoonMotionStyle();
 useMoonPhaseCue(round?'local:'+round.number:null,round?.phase??null);
 const handoffButton=useRef<HTMLButtonElement>(null);
 const humans=humanSeats(roster),current=round?humans[round.cursor]:undefined;
 const displayName=(s:Seat,i:number)=>s.name.trim()||((s.bot?t('Máy','Bot'):t('Người chơi','Player'))+' '+(i+1));
 const language=(next:MoonLocale)=>{setLocale(next);try{localStorage.setItem(LANGUAGE_KEY,next);}catch{/* optional */}};
 // Unmount private DOM on backgrounding. It can only be shown again by explicit confirmation.
 useEffect(()=>{
  const hide=()=>setOpened(false);
  const visibility=()=>{if(document.hidden)hide();};
  window.addEventListener('blur',hide);window.addEventListener('pagehide',hide);document.addEventListener('visibilitychange',visibility);
  return()=>{window.removeEventListener('blur',hide);window.removeEventListener('pagehide',hide);document.removeEventListener('visibilitychange',visibility);};
 },[]);
 useEffect(()=>{if(!opened)return;const escape=(event:KeyboardEvent)=>{if(event.key==='Escape')setOpened(false);};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape);},[opened]);
 const safe=(fn:()=>void)=>{try{fn();setError('');}catch{setError(t('Không thể tiếp tục thao tác.','Unable to continue this action.'));}};
 const launch=()=>safe(()=>{
  if(seats.length<3||seats.length>10||!humanSeats(seats).length||!validDeck)return;
  const clean=seats.map((s,i)=>({...s,name:displayName(s,i)}));
  const next=start(clean,1,selectedDeck);
  setRoster(clean);setRound(next);setOpened(false);
 });
 const reveal=()=>safe(()=>{
  if(!round||!current)return;
  const view=round.view??engine.viewFor(round.state,current.id);
  setRound({...round,view});setOpened(true);
 });
 const submit=(action:unknown)=>safe(()=>{
  if(!round||!current||!opened||!round.view?.canAct||!engine.isLegalAction(round.state,current.id,action))return;
  const state=engine.applyAction(round.state,current.id,action,rng);
  // Do not reveal a later phase or the next seat after a successful action.
  const same=state.phase===round.phase&&state.step===round.slot;
  const view:MoonView={...(same?engine.viewFor(state,current.id):round.view),canAct:false};
  setRound({...round,state,view});
 });
 const pass=()=>safe(()=>{
  if(!round||!opened||!round.view||round.view.canAct)return;
  if(round.cursor+1<humans.length){setRound({...round,cursor:round.cursor+1,view:null});setOpened(false);return;}
  const next=round.phase==='night'?closeNightSlot(round.state,rng):round.state;
  setRound(beginSegment(next,roster,round.number));setOpened(false);
 });
 const leave=()=>{setRound(null);setRoster([]);setOpened(false);setError('');setConfirmExit(false);};
 const rematch=()=>safe(()=>{if(round){setRound(start(roster,round.number+1,round.state.cards.map(card=>card.role)));setOpened(false);}});
 const names=(phase:State['phase'])=>phase==='reveal'?t('Chuẩn bị','Preparation'):phase==='night'?t('Ban đêm','Night'):phase==='discussion'?t('Thảo luận','Discussion'):phase==='vote'?t('Bỏ phiếu','Voting'):t('Kết quả','Results');
 // Use public handoff milestones only, independent of which seats can act.
 const localProgress=round?.phase==='night'
  ?(round.slot+(round.cursor+(round.view?0.5:0))/humans.length)/nightSchedule(round.state.cards.map(card=>card.role)).length
  :0;
 const finished=round?.phase==='finished';
 // Announce public phases only, never a seat name, role, action, or handoff.
 const publicLine=round?.phase==='reveal'?t('Hãy chuẩn bị bắt đầu.','Get ready to begin.'):round?.phase==='night'?t('Bắt đầu giai đoạn ban đêm.','The night phase begins.'):round?.phase==='discussion'?t('Trời đã sáng. Hãy cùng thảo luận.','The sun rises. Discuss together.'):round?.phase==='vote'?t('Hãy xác nhận lựa chọn riêng.','Confirm your choice privately.'):t('Trận đấu đã kết thúc.','The match is over.');
 // Handoffs never retain scroll position from the preceding private screen.
 useEffect(()=>{window.scrollTo(0,0);if(!opened)handoffButton.current?.focus({preventScroll:true});},[round?.number,round?.phase,round?.slot,round?.cursor,opened,confirmExit,round?.group]);
 return <main className="tlm-shell tlm-local" lang={locale} style={motionStyle}>
 <div className="tlm-toolbar"><strong>The Last Moon · Pass &amp; Play</strong><div className="tlm-toolbar-actions"><div className="bgh-guide-language" aria-label={t('Ngôn ngữ','Language')}><button type="button" aria-pressed={!vi} onClick={()=>language('en')}>EN</button><button type="button" aria-pressed={vi} onClick={()=>language('vi')}>VI</button></div>{round&&!finished&&<button type="button" onClick={()=>{setOpened(false);setConfirmExit(true);}}>{t('Thoát','Exit')}</button>}</div></div>
 {round&&<aside className="tlm-narrator tlm-local-narrator" data-phase={round.phase}>
  {(round.phase==='night'||round.phase==='discussion')&&<NightCycle locale={locale} localProgress={localProgress} dawn={round.phase==='discussion'}/>}
  <div><p role="status">{publicLine}</p><MoonVoiceControls line={publicLine} announcementKey={'local:'+round.number+':'+round.phase} locale={locale}/></div></aside>}
 {!round?<section className="tlm-lobby tlm-local-setup"><h2>{t('Thiết lập trận Local','Local setup')}</h2><p>{t('Chọn 3–10 ghế; tối thiểu một người thật. Các ghế Bot dùng chế độ cơ bản.','Choose 3–10 seats with at least one human. Bots use the basic policy.')}</p>
 <div className="tlm-setup-presets"><button type="button" onClick={()=>setupSeats(4,1)}>{t("1 người + 3 Bot","Solo + 3 bots")}</button><button type="button" onClick={()=>setupSeats(4,4)}>{t("4 người cùng máy","4 humans")}</button><button type="button" onClick={()=>setupSeats(6,3)}>{t("3 người + 3 Bot","3 humans + 3 bots")}</button></div>
 <div className="tlm-local-seats">{seats.map((s,i)=><div className="tlm-local-seat" key={s.id}><label>{t('Tên ghế','Seat name')} {i+1}<input maxLength={24} value={s.name} placeholder={displayName(s,i)} onChange={e=>setSeats(old=>old.map(x=>x.id===s.id?{...x,name:e.target.value}:x))}/></label><label>{t('Điều khiển','Controlled by')}<select value={s.bot?'bot':'human'} onChange={e=>setSeats(old=>old.map(x=>x.id===s.id?{...x,bot:e.target.value==='bot'}:x))}><option value="human">{t('Người chơi','Human')}</option><option value="bot">{t('Bot cơ bản','Basic bot')}</option></select></label><button type="button" disabled={seats.length<=3} onClick={()=>{setCustomDeck(null);setSeats(old=>old.filter(x=>x.id!==s.id));}}>{t('Xóa','Remove')}</button></div>)}</div>
 <button type="button" disabled={seats.length>=10} onClick={()=>{const id='local-'+nextSeat.current++;setCustomDeck(null);setSeats(old=>[...old,{id,name:'',bot:false}]);}}>{t('Thêm ghế','Add seat')}</button><strong>{humanSeats(seats).length} {t('người','humans')} · {seats.length-humanSeats(seats).length} Bot</strong><LocalDeckEditor seats={seats.length} value={customDeck} onChange={setCustomDeck} locale={locale}/><button type="button" className="tlm-start" disabled={!humanSeats(seats).length||!validDeck} onClick={launch}>{t('Bắt đầu','Start')}</button></section>:
 confirmExit?<section className="tlm-handoff"><h2>{t('Kết thúc trận hiện tại?','End the current match?')}</h2><button type="button" onClick={leave}>{t('Thoát trận','End match')}</button><button type="button" onClick={()=>setConfirmExit(false)}>{t('Tiếp tục','Continue')}</button></section>:
 finished?(()=>{const g=engine.viewFor(round.state,humans[0].id);return <MoonMatch key={'local-results-'+round.number} room={makeRoom(round,roster,g)} game={g} locale={locale} local connection={{connected:true,busy:false,error,request:event=>{if(event==='rematch')rematch();if(event==='leave')leave();}}}/>;})():
 round.group?<BotDiscussion key={'discussion-'+round.number} views={roster.filter(seat=>seat.bot).map(seat=>engine.viewFor(round.state,seat.id))} locale={locale} onContinue={()=>setRound({...round,group:false})}/>:
 !opened||!round.view?<section className="tlm-handoff tlm-privacy-handoff"><p>{names(round.phase)} · {round.cursor+1}/{humans.length}</p><h2>{t('Chuyển thiết bị cho','Pass the device to')} {current?.name}</h2><p>{t('Chỉ người được chỉ định nhìn màn hình và xác nhận khi đã sẵn sàng.','Only the designated player should look at the screen and confirm when ready.')}</p><button type="button" ref={handoffButton} onClick={reveal}>{t('Tôi đã sẵn sàng','I am ready')}</button></section>:
 <><MoonMatch key={round.number+':'+round.phase+':'+round.slot+':'+current?.id} room={makeRoom(round,roster,round.view)} game={round.view} locale={locale} local connection={{connected:true,busy:false,error,request:(event,data)=>{if(event==='action')submit(data?.action);}}}/>
 <div className="tlm-local-pass" aria-label={t('Điều khiển màn hình riêng','Private screen controls')}>{!round.view.canAct&&<span role="status" className="tlm-pass-status">{t('Sẵn sàng chuyển thiết bị','Ready to pass')}</span>}<button type="button" onClick={()=>setOpened(false)}>{t('Che thông tin','Hide screen')}</button><button type="button" disabled={round.view.canAct} onClick={pass}>{t('Hoàn tất và chuyển thiết bị','Done and pass device')}</button></div></>}
 {error&&<p className="tlm-local-error" role="alert">{error}</p>}
 </main>;
}
