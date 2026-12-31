import {useEffect,useRef,useState} from 'react';
import {MatchResults,ResultsActions} from '../../ui/MatchResults';
import {TurnNotice} from '../../ui/MatchExperience';
import {Narrator} from './Narrator';
import {useMoonMotionStyle,useMoonPhaseCue} from './MoonPresentation';
import {MoonLobby,useMoonConnection,type MoonRoom,type MoonView} from './Lobby';
import {RoleCard,roleNames,type Role,type MoonLocale} from './RoleCard';
type Connection=Pick<ReturnType<typeof useMoonConnection>,'connected'|'busy'|'error'|'request'>;
export const LANGUAGE_KEY='bgh-last-moon-language';
export function loadLocale(fallback:MoonLocale):MoonLocale{
 try{const value=localStorage.getItem(LANGUAGE_KEY);return value==='en'||value==='vi'?value:fallback;}catch{return fallback;}
}
export function LastMoon({locale:initialLocale='vi',inviteCode=''}:{locale?:MoonLocale;inviteCode?:string}){
 const [locale,setLocale]=useState<MoonLocale>(()=>loadLocale(initialLocale));
 const connection=useMoonConnection(),room=connection.room,vi=locale==='vi';
 const motionStyle=useMoonMotionStyle();
 useMoonPhaseCue(room?.game?room.code+':'+room.match:null,room?.game?.phase??null);
 const changeLocale=(next:MoonLocale)=>{setLocale(next);try{localStorage.setItem(LANGUAGE_KEY,next);}catch{/* storage is optional */}};
 return <main className="tlm-shell" lang={locale} style={motionStyle}>
 <div className="tlm-toolbar"><span>{room?room.code:'The Last Moon'}</span><div className="tlm-toolbar-actions">
 <span className="tlm-connection" data-connected={connection.connected} role="status">{connection.connected?(vi?'Đã kết nối':'Connected'):(vi?'Mất kết nối':'Disconnected')}</span>
 {!connection.connected&&!connection.busy&&<button type="button" onClick={connection.retry}>{vi?'Kết nối lại':'Reconnect'}</button>}
 <div className="bgh-guide-language" aria-label={vi?'Ngôn ngữ':'Language'}><button type="button" aria-pressed={!vi} onClick={()=>changeLocale('en')}>EN</button><button type="button" aria-pressed={vi} onClick={()=>changeLocale('vi')}>VI</button></div>
 </div></div>
 {room?.game?<><Narrator room={room} locale={locale} connected={connection.connected}/><MoonMatch key={room.code+':'+room.match+':'+room.game.phase} room={room} game={room.game} connection={connection} locale={locale}/></>:<MoonLobby connection={connection} locale={locale} inviteCode={inviteCode}/>}
 </main>;
}
function MoonResults({room,g,c,locale}:{room:MoonRoom;g:MoonView;c:Connection;locale:MoonLocale}){
 const dialog=useRef<HTMLDialogElement>(null),vi=locale==='vi';
 const winners=g.players.filter((_,i)=>g.winners?.includes(i));
 const canRematch=room.host===room.self&&c.connected&&!c.busy;
 useEffect(()=>{dialog.current?.showModal();},[]);
 return <><button type="button" onClick={()=>dialog.current?.showModal()}>{vi?'Xem kết quả':'View results'}</button>
 <dialog ref={dialog} className="tlm-results-dialog" aria-labelledby="tlm-results-title">
 <MatchResults className="tlm-results">
 <header className="bgh-result-heading"><h2 id="tlm-results-title">{winners.length?(vi?'Người chiến thắng':'Winners'):(vi?'Không có người thắng':'No winner')}</h2>{winners.length>0&&<p>{winners.map(p=>p.name).join(' · ')}</p>}</header>
 <ul className="tlm-result-list">{g.players.map((p,i)=><li key={p.id} data-winner={g.winners?.includes(i)??false}><strong>{p.name}</strong><span>{g.winners?.includes(i)?(vi?'Thắng':'Winner'):(vi?'Không thắng':'Not a winner')}</span></li>)}</ul>
 {room.host===room.self?<ResultsActions className="tlm-result-actions" language={locale} onViewBoard={()=>dialog.current?.close()} onPlayAgain={()=>c.request('rematch')} replayDisabled={!canRematch}/>:<button type="button" onClick={()=>dialog.current?.close()}>{vi?'Xem bàn chơi':'View board'}</button>}
 <button type="button" disabled={!c.connected||c.busy} onClick={()=>c.request('leave')}>{vi?'Rời phòng':'Leave room'}</button>
 {c.error&&<p role="status">{c.error}</p>}
 </MatchResults>
 </dialog></>;
}
export function MoonMatch({room,game:g,connection:c,locale,local=false}:{room:MoonRoom;game:MoonView;connection:Connection;locale:MoonLocale;local?:boolean}){
 const vi=locale==='vi',t=(a:string,b:string)=>vi?a:b;
 const [players,setPlayers]=useState<string[]>([]),[centers,setCenters]=useState<number[]>([]),[message,setMessage]=useState('');
 const disabled=!c.connected||c.busy||room.paused,active=!disabled&&g.canAct;
 const act=(type:string,fields:Record<string,unknown>={})=>c.request('action',{match:room.match,revision:room.revision,action:{type,...fields}});
 const button=(label:string,type:string,fields:Record<string,unknown>={},valid=true)=><button disabled={!active||!valid} onClick={()=>act(type,fields)}>{label}</button>;
 const role=g.originalRole,night=g.phase==='night',vote=g.phase==='vote',finished=g.phase==='finished';
 const playerLimit=role==='troublemaker'&&night?2:1,centerLimit=role==='seer'?2:1;
 const playerSelect=active&&(vote||night&&['seer','robber','troublemaker'].includes(role));
 const centerSelect=active&&night&&(role==='seer'||role==='drunk'||g.canPeekCenter);
 const toggle=<T,>(xs:T[],v:T,limit:number)=>xs.includes(v)?xs.filter(x=>x!==v):limit===1?[v]:xs.length<limit?[...xs,v]:xs;
 const roleLabel=(role:Role|undefined)=>role?roleNames[role][vi?0:1]:'—';
 const position=(i:number)=>i<0?t('Không có','None'):g.players[i]?.name??t('Bài giữa ','Center ')+(i-g.players.length+1);
 const phaseNames:Record<string,string>={reveal:t('Nhận nhân vật','Reveal role'),night:t('Ban đêm','Night'),discussion:t('Thảo luận','Discussion'),vote:t('Bỏ phiếu','Vote'),finished:t('Kết quả','Results')};
 return <section className="tlm-match" data-phase={g.phase} data-local={local}>{!local&&<TurnNotice turnKey={g.canAct&&!finished?room.code+':'+room.match+':'+g.phase+':'+(room.night?.slot??0):null} eligible={active} language={locale} online/>}<header className="tlm-match-header"><div><h2>The Last Moon</h2><strong>{phaseNames[g.phase]}</strong></div>{(room.paused||c.error)&&<p role="status">{room.paused?t('Đang chờ kết nối lại','Waiting for reconnection'):c.error}</p>}</header>
 <div className="tlm-table"><div className="tlm-seats" aria-label={t('Người chơi','Players')}>{g.players.map((p,i)=><div key={p.id} className="tlm-seat" data-self={p.id===g.viewer} data-selected={players.includes(p.id)}><RoleCard label={p.name} role={finished?g.finalRoles?.[i]:undefined} locale={locale} selected={players.includes(p.id)} onSelect={playerSelect&&p.id!==g.viewer?()=>{setCenters([]);setPlayers(xs=>toggle(xs,p.id,playerLimit))}:undefined}/><strong>{p.name}{p.id===g.viewer?t(' (bạn)',' (you)'):''}</strong>{room.members.find(m=>m.id===p.id)?.takeover?<small className="tlm-seat-status">{local?t('Máy','Bot'):t('Bot thay thế','Bot takeover')}</small>:!room.members.find(m=>m.id===p.id)?.connected?<small className="tlm-seat-status">{t('Mất kết nối','Disconnected')}</small>:null}{night&&g.visiblePeers.includes(i)&&<small>{t('Đồng đội','Known ally')}</small>}{finished&&<small>{g.eliminated?.includes(i)?t('Bị loại','Eliminated'):''} {g.winners?.includes(i)?t('Thắng','Winner'):''}</small>}</div>)}</div>
 <div className="tlm-center-zone"><h3>{t('Bài giữa','Center cards')}</h3><div className="tlm-centers">{[0,1,2].map(i=><div className="tlm-center-seat" key={i}><RoleCard label={t('Bài giữa ','Center ')+(i+1)} locale={locale} role={finished?g.finalRoles?.[g.players.length+i]:undefined} selected={centers.includes(i)} onSelect={centerSelect?()=>{setPlayers([]);setCenters(xs=>toggle(xs,i,centerLimit))}:undefined}/><small>{i+1}</small></div>)}</div></div></div>
 <aside className="tlm-side">{!(local&&finished)&&<div className="tlm-private"><div className="tlm-private-role"><h3>{t('Nhân vật của bạn','Your role')}</h3><RoleCard role={role} locale={locale}/></div>{g.observations.length>0&&<div className="tlm-observations"><h3>{t('Thông tin đã biết','Your information')}</h3><div className="tlm-observation-list">{g.observations.map((o,i)=><div key={i} className="tlm-observation"><RoleCard role={o.role} locale={locale}/><small>{position(o.position)}</small></div>)}</div></div>}</div>}<div className="tlm-action-panel">
 {(playerSelect||centerSelect)&&<div className="tlm-selection" aria-live="polite"><span>{t('Đã chọn','Selected')}: {players.length+centers.length}</span>{(players.length>0||centers.length>0)&&<button type="button" onClick={()=>{setPlayers([]);setCenters([]);}}>{t('Bỏ chọn','Clear')}</button>}</div>}
 {g.phase==='reveal'&&button(t('Xác nhận nhân vật','Confirm role'),'confirmRole')}
 {night&&<div className="tlm-actions">{!g.canAct?<p>{t('Hãy chờ trong im lặng','Wait quietly')}</p>:<>
 {role==='werewolf'&&<>{button(t('Xác nhận','Confirm'),'wolfAcknowledge')}{g.canPeekCenter&&button(t('Xem bài giữa','Peek center'),'wolfPeek',{center:centers[0]},centers.length===1)}</>}
 {role==='minion'&&button(t('Xác nhận','Confirm'),'minionAcknowledge')}
 {role==='mason'&&button(t('Xác nhận','Confirm'),'masonAcknowledge')}
 {role==='seer'&&<>{button(t('Xem người chơi','View player'),'seerPlayer',{target:players[0]},players.length===1)}{button(t('Xem hai bài giữa','View two center cards'),'seerCenter',{centers},centers.length===2)}</>}
 {role==='robber'&&button(t('Đổi bài','Swap card'),'robberSwap',{target:players[0]},players.length===1)}
 {role==='troublemaker'&&button(t('Đổi hai người','Swap two players'),'troublemakerSwap',{targets:players},players.length===2)}
 {role==='drunk'&&button(t('Đổi bài giữa','Swap center card'),'drunkSwap',{center:centers[0]},centers.length===1)}
 {role==='insomniac'&&button(t('Xem bài hiện tại','View current card'),'insomniacAcknowledge')}
 {['seer','robber','troublemaker'].includes(role)&&button(t('Bỏ qua','Skip'),'skip')}
 </>}</div>}
 {g.phase==='discussion'&&<><h3>{t('Thảo luận','Discussion')} · {g.discussionReady??0}/{g.players.length}</h3>{!local&&<><div className="tlm-chat" role="log">{room.chat?.map(m=><p key={m.id}><strong>{g.players.find(p=>p.id===m.sender)?.name}: </strong>{m.text}</p>)}</div><form onSubmit={e=>{e.preventDefault();if(!disabled&&message.trim()){c.request('chat',{message:message.trim()});setMessage('')}}}><input aria-label={t('Tin nhắn','Message')} maxLength={500} value={message} onChange={e=>setMessage(e.target.value)}/><button disabled={disabled||!message.trim()}>{t('Gửi','Send')}</button></form></>}{button(t('Sẵn sàng bỏ phiếu','Ready to vote'),'readyDiscussion')}</>}
 {vote&&<>{g.ownVote!==null?<p>{t('Đã khóa phiếu','Vote sealed')}: {position(g.ownVote)}</p>:button(t('Xác nhận phiếu','Confirm vote'),'vote',{target:players[0]},players.length===1)}</>}
 {finished&&<><MoonResults room={room} g={g} c={c} locale={locale}/><h3>{t('Diễn biến','Match recap')}</h3>{g.players.map((p,i)=><p key={p.id}>{p.name}: {roleLabel(g.originalRoles?.[i])} → {roleLabel(g.finalRoles?.[i])} · {t('Bỏ phiếu','Voted')}: {position(g.votes?.[i]??-1)}</p>)}{g.swaps?.map((s,i)=><p key={i}>{position(s[0])} ↔ {position(s[1])}</p>)}{room.host===g.viewer&&<button disabled={disabled} onClick={()=>c.request('rematch')}>{t('Chơi lại','Rematch')}</button>}<button disabled={disabled} onClick={()=>c.request('leave')}>{t('Rời phòng','Leave')}</button></>}
 </div></aside>
 </section>;
}
