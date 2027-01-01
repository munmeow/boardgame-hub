import {canUseHostMatchAction} from "../../ui/matchActionPolicy";
import {ConfirmButton} from '../../ui/CommonDialogs';
import {useEffect,useState} from 'react';
import './round-table.css';
import {OnlineDiscussion} from './OnlineDiscussion';
import {nightSchedule} from '@boardgame-hub/the-last-moon';
import {ConnectionStatus} from '../../online/ConnectionStatus';
import {RoomStatus} from './RoomStatus';
import {RolePrompt} from './RolePrompt';
import {MoonResults,MoonRecap} from './MoonResults';
import {TurnNotice} from '../../ui/MatchExperience';
import {Narrator} from './Narrator';
import {useMoonMotionStyle,useMoonPhaseCue} from './MoonPresentation';
import {MoonLobby,useMoonConnection,type MoonRoom,type MoonView} from './Lobby';
import {RoleCard,type MoonLocale} from './RoleCard';
type Connection=Pick<ReturnType<typeof useMoonConnection>,'connected'|'busy'|'error'|'request'>;
export const LANGUAGE_KEY='bgh-last-moon-language';
export function loadLocale(fallback:MoonLocale):MoonLocale{
 try{const value=localStorage.getItem(LANGUAGE_KEY);return value==='en'||value==='vi'?value:fallback;}catch{return fallback;}
}
export function LastMoon({locale:initialLocale='vi',inviteCode=''}:{locale?:MoonLocale;inviteCode?:string}){
 const [locale,setLocale]=useState<MoonLocale>(()=>loadLocale(initialLocale));
 const connection=useMoonConnection(),room=connection.room,vi=locale==='vi';
 const [boardTimerTarget,setBoardTimerTarget]=useState<HTMLDivElement|null>(null);
 const motionStyle=useMoonMotionStyle();
 useMoonPhaseCue(room?.game?room.code+':'+room.match:null,room?.game?.phase??null,true);
 const changeLocale=(next:MoonLocale)=>{setLocale(next);try{localStorage.setItem(LANGUAGE_KEY,next);}catch{/* storage is optional */}};
 if(!room?.game)return <MoonLobby connection={connection} locale={locale} inviteCode={inviteCode} onLocaleChange={changeLocale}/>;
 return <main className="tlm-shell tlm-online-match" lang={locale} style={motionStyle}>
 <div className="tlm-toolbar"><span>The Last Moon · {room.code}</span><div className="tlm-toolbar-actions">
 {connection.connected&&<ConnectionStatus connected language={locale} error={connection.error}/>}
 <div className="bgh-guide-language" aria-label={vi?'Ngôn ngữ':'Language'}><button type="button" aria-pressed={!vi} onClick={()=>changeLocale('en')}>EN</button><button type="button" aria-pressed={vi} onClick={()=>changeLocale('vi')}>VI</button></div>
 </div></div>
 <RoomStatus connection={connection} locale={locale} showConnected={false}/>
 {connection.error==='Session opened elsewhere'?null:<><Narrator room={room} locale={locale} connected={connection.connected} boardTimerTarget={boardTimerTarget}/><MoonMatch key={room.code+':'+room.match+':'+room.game.phase} room={room} game={room.game} connection={connection} locale={locale} onTimerTarget={setBoardTimerTarget}/></>}
 </main>;
}
export function MoonMatch({room,game:g,connection:c,locale,local=false,onTimerTarget}:{room:MoonRoom;game:MoonView;connection:Connection;locale:MoonLocale;local?:boolean;onTimerTarget?:(node:HTMLDivElement|null)=>void}){
 const vi=locale==='vi',t=(a:string,b:string)=>vi?a:b;
 const [players,setPlayers]=useState<string[]>([]),[centers,setCenters]=useState<number[]>([]);
 // Online targets are provisional; discard them on a phase/slot boundary or interruption.
 useEffect(()=>{if(!local){setPlayers([]);setCenters([]);}},[local,room.match,g.phase,room.night?.slot,room.paused,c.connected]);
 const disabled=!c.connected||c.busy||room.paused,active=!disabled&&g.canAct;
 const act=(type:string,fields:Record<string,unknown>={})=>c.request('action',{match:room.match,revision:room.revision,action:{type,...fields}});
 const button=(label:string,type:string,fields:Record<string,unknown>={},valid=true)=><button type="button" data-choice={type==='skip'||(type==='wolfAcknowledge'&&g.canPeekCenter)?'secondary':'primary'} disabled={!active||!valid} onClick={()=>act(type,fields)}>{label}</button>;
 const role=g.originalRole,night=g.phase==='night',vote=g.phase==='vote',finished=g.phase==='finished';
 const viewerIndex=Math.max(0,g.players.findIndex(p=>p.id===g.viewer));
 // Rotate only the presentation; preserve server player indices and target IDs.
 const seatPosition=(i:number)=>{const angle=Math.PI/2+2*Math.PI*((i-viewerIndex+g.players.length)%g.players.length)/g.players.length;return {left:(50+40*Math.cos(angle))+'%',top:(50+37*Math.sin(angle))+'%'};};
 const playerLimit=role==='troublemaker'&&night?2:1,centerLimit=role==='seer'?2:1;
 const playerSelect=active&&(vote||night&&['seer','robber','troublemaker'].includes(role));
 const centerSelect=active&&night&&(role==='seer'||role==='drunk'||g.canPeekCenter);
 const toggle=<T,>(xs:T[],v:T,limit:number)=>xs.includes(v)?xs.filter(x=>x!==v):limit===1?[v]:xs.length<limit?[...xs,v]:xs;
 const position=(i:number)=>i<0?t('Không có','None'):g.players[i]?.name??t('Bài giữa ','Center ')+(i-g.players.length+1);
 const targets=players.length?players.map(id=>g.players.find(p=>p.id===id)?.name):centers.map(i=>position(g.players.length+i));
 const required=centers.length?centerLimit:playerLimit;
 const either=night&&role==='seer'&&!targets.length;
 const currentRole=room.night?nightSchedule(g.deck)[room.night.slot]:undefined;
 const stage=room.narration?.stage;
 const waitText=local?t('Hãy chờ trong im lặng','Wait quietly'):room.paused||!c.connected?t('Tạm dừng, đang chờ kết nối lại.','Paused for reconnection.'):stage!=='action'?t('Hãy lắng nghe lời dẫn và chờ đến lượt.','Follow the narration and wait for your turn.'):role===currentRole?t('Đã hoàn tất hành động.','Your action is complete.'):t('Đang chờ lượt của nhân vật khác.','Waiting for another role.');
 const phaseNames:Record<string,string>={reveal:t('Nhận nhân vật','Reveal role'),night:t('Ban đêm','Night'),discussion:t('Thảo luận','Discussion'),vote:t('Bỏ phiếu','Vote'),finished:t('Kết quả','Results')};
 return <section className="tlm-match" data-phase={g.phase} data-local={local} data-targeting={playerSelect||centerSelect} data-active={active} data-stage={stage}>{!local&&<TurnNotice turnKey={g.canAct&&!finished?room.code+':'+room.match+':'+g.phase+':'+(room.night?.slot??0):null} eligible={active} language={locale} online/>}<header className="tlm-match-header"><div>{local?<><h2>The Last Moon</h2><strong>{phaseNames[g.phase]}</strong></>:<h2>{phaseNames[g.phase]}</h2>}</div>{local&&c.error&&<p role="status">{c.error}</p>}</header>
 {!room.paused&&(local||c.connected)&&(night||vote)&&<RolePrompt game={g} locale={locale}/>}
 <div className="tlm-table" data-round={!local} data-count={g.players.length}><div className="tlm-seats" data-count={g.players.length} aria-label={t('Người chơi','Players')}>{g.players.map((p,i)=><div key={p.id} className="tlm-seat" style={local?undefined:seatPosition(i)} data-self={p.id===g.viewer} data-selected={g.canAct&&players.includes(p.id)} data-voted={!local&&vote&&g.ownVote===i}><RoleCard label={p.name} role={finished?g.finalRoles?.[i]:undefined} locale={locale} selected={g.canAct&&players.includes(p.id)} onSelect={playerSelect&&p.id!==g.viewer?()=>{setCenters([]);setPlayers(xs=>toggle(xs,p.id,playerLimit))}:undefined}/><strong title={p.name}>{p.name}{p.id===g.viewer?t(' (bạn)',' (you)'):''}</strong>{room.members.find(m=>m.id===p.id)?.bot?<small className="tlm-seat-status">{t('Bot AI','AI bot')}</small>:room.members.find(m=>m.id===p.id)?.takeover?<small className="tlm-seat-status">{local?t('Máy','Bot'):t('Bot thay thế','Bot takeover')}</small>:!room.members.find(m=>m.id===p.id)?.connected?<small className="tlm-seat-status">{t('Mất kết nối','Disconnected')}</small>:null}{night&&g.visiblePeers.includes(i)&&<small>{t('Đồng đội','Known ally')}</small>}{!local&&vote&&g.ownVote===i&&<small className="moon-own-vote">{t('Phiếu của bạn','Your vote')}</small>}{finished&&<small>{g.eliminated?.includes(i)?t('Bị loại','Eliminated'):''} {g.winners?.includes(i)?t('Thắng','Winner'):''}</small>}</div>)}</div>
 <div className="tlm-center-zone">{!local&&night&&<div className="tlm-board-timer" ref={onTimerTarget}/>}<h3>{t('Bài giữa','Center cards')}</h3><div className="tlm-centers">{[0,1,2].map(i=><div className="tlm-center-seat" data-selected={g.canAct&&centers.includes(i)} key={i}><RoleCard label={t('Bài giữa ','Center ')+(i+1)} locale={locale} role={finished?g.finalRoles?.[g.players.length+i]:undefined} selected={g.canAct&&centers.includes(i)} onSelect={centerSelect?()=>{setPlayers([]);setCenters(xs=>toggle(xs,i,centerLimit))}:undefined}/><small>{i+1}</small></div>)}</div></div></div>
 <aside className="tlm-side">{!finished&&<div className="tlm-private"><div className="tlm-private-role"><h3>{t('Vai trò ban đầu','Starting role')}</h3><RoleCard role={role} locale={locale}/></div>{g.observations.length>0&&<div className="tlm-observations"><h3>{t('Thông tin đã biết','Your information')}</h3><div className="tlm-observation-list">{g.observations.map((o,i)=><div key={i} className="tlm-observation"><RoleCard role={o.role} locale={locale}/><small>{position(o.position)}</small></div>)}</div></div>}</div>}<div className="tlm-action-panel">
 {!room.paused&&(local||c.connected)&&g.phase==='reveal'&&<RolePrompt game={g} locale={locale}/>}
 {(playerSelect||centerSelect)&&<div className="tlm-selection" aria-live="polite" aria-atomic="true">
 <div><span>{either?t('1 người hoặc 2 bài giữa','1 player or 2 center cards'):t('Đã chọn','Selected')+' '+targets.length+'/'+required}</span>
 {targets.length>0&&<strong>{targets.join(' · ')}</strong>}
 {required===2&&targets.length===2&&<small>{t('Bỏ chọn một thẻ để đổi mục tiêu.','Deselect a card to change targets.')}</small>}</div>
 {targets.length>0&&<button type="button" onClick={()=>{setPlayers([]);setCenters([]);}}>{t('Bỏ chọn','Clear')}</button>}</div>}
 {g.phase==='reveal'&&button(t('Xác nhận nhân vật','Confirm role'),'confirmRole')}
 {night&&<div className="tlm-actions">{!g.canAct||(!local&&!c.connected)?<p className={local?undefined:'moon-action-status'} role={local?undefined:'status'}>{waitText}</p>:<>
 {role==='werewolf'&&<>{g.canPeekCenter&&button(t('Xem bài giữa','Peek center'),'wolfPeek',{center:centers[0]},centers.length===1)}{button(g.canPeekCenter?t('Không xem','Skip peek'):t('Xác nhận','Confirm'),'wolfAcknowledge')}</>}
 {role==='minion'&&button(t('Xác nhận','Confirm'),'minionAcknowledge')}
 {role==='mason'&&button(t('Xác nhận','Confirm'),'masonAcknowledge')}
 {role==='seer'&&<>{button(t('Xem người chơi','View player'),'seerPlayer',{target:players[0]},players.length===1)}{button(t('Xem hai bài giữa','View two center cards'),'seerCenter',{centers},centers.length===2)}</>}
 {role==='robber'&&button(t('Đổi bài','Swap card'),'robberSwap',{target:players[0]},players.length===1)}
 {role==='troublemaker'&&button(t('Đổi hai người','Swap two players'),'troublemakerSwap',{targets:players},players.length===2)}
 {role==='drunk'&&button(t('Đổi bài giữa','Swap center card'),'drunkSwap',{center:centers[0]},centers.length===1)}
 {role==='insomniac'&&button(t('Xem bài hiện tại','View current card'),'insomniacAcknowledge')}
 {['seer','robber','troublemaker'].includes(role)&&button(t('Bỏ qua','Skip'),'skip')}
 </>}</div>}
 {g.phase==='discussion'&&(local?<><h3>{t('Thảo luận','Discussion')} · {g.discussionReady??0}/{g.players.length}</h3>{button(t('Sẵn sàng bỏ phiếu','Ready to vote'),'readyDiscussion')}</>:<OnlineDiscussion room={room} game={g} connection={c} locale={locale} onReady={()=>act('readyDiscussion')}/>)}
 {vote&&(local?<>{g.ownVote!==null?<p>{t('Đã khóa phiếu','Vote sealed')}: {position(g.ownVote)}</p>:button(t('Xác nhận phiếu','Confirm vote'),'vote',{target:players[0]},players.length===1)}</>:<div className="moon-vote-status" data-sealed={g.ownVote!==null}>{g.ownVote!==null?<><strong>{t('Đã khóa phiếu','Vote sealed')}</strong><p>{t('Bạn đã bỏ phiếu cho ','You voted for ')}<b>{position(g.ownVote)}</b>.</p><small>{t('Đang chờ các người chơi khác. Phiếu được giữ kín đến cuối trận.','Waiting for the other players. Votes remain private until the result.')}</small></>:<><strong>{t('Chọn người bạn muốn loại','Choose a player to eliminate')}</strong><p>{t('Bạn có thể đổi lựa chọn trước khi xác nhận.','You can change your choice before confirming.')}</p>{button(t('Xác nhận phiếu','Confirm vote'),'vote',{target:players[0]},players.length===1)}</>}</div>)}
 {finished&&<div className="tlm-finished-actions"><MoonResults room={room} g={g} c={c} locale={locale} online={!local}/>{room.host===room.self&&<button disabled={!canUseHostMatchAction({hostId:room.host,selfId:room.self,connected:c.connected,busy:c.busy,paused:room.paused})} onClick={()=>c.request('rematch')}>{t('Chơi lại','Rematch')}</button>}<ConfirmButton language={locale} disabled={disabled} title={t('Rời phòng?','Leave room?')} confirmLabel={t('Rời phòng','Leave')} onConfirm={()=>c.request('leave')}>{t('Rời phòng','Leave')}</ConfirmButton></div>}
 </div></aside>
 {finished&&<MoonRecap g={g} locale={locale} online={!local}/>}
 </section>;
}

