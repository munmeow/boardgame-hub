import {useState} from 'react';
import {Narrator} from './Narrator';
import {MoonLobby,useMoonConnection,type MoonRoom,type MoonView} from './Lobby';
import {RoleCard,type MoonLocale} from './RoleCard';
type Connection=ReturnType<typeof useMoonConnection>;
export function LastMoon({locale='vi',inviteCode=''}:{locale?:MoonLocale;inviteCode?:string}){
 const connection=useMoonConnection(),room=connection.room;
 return room?.game?<><Narrator room={room} locale={locale} connected={connection.connected}/><MoonMatch key={room.code+':'+room.match+':'+room.game.phase} room={room} game={room.game} connection={connection} locale={locale}/></>:<MoonLobby connection={connection} locale={locale} inviteCode={inviteCode}/>;
}
function MoonMatch({room,game:g,connection:c,locale}:{room:MoonRoom;game:MoonView;connection:Connection;locale:MoonLocale}){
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
 const position=(i:number)=>g.players[i]?.name??t('Bài giữa ','Center ')+(i-g.players.length+1);
 const phaseNames:Record<string,string>={reveal:t('Nhận nhân vật','Reveal role'),night:t('Ban đêm','Night'),discussion:t('Thảo luận','Discussion'),vote:t('Bỏ phiếu','Vote'),finished:t('Kết quả','Results')};
 return <section className="tlm-match"><header><h2>The Last Moon</h2><strong>{phaseNames[g.phase]}</strong><p role="status">{room.paused?t('Đang chờ kết nối lại','Waiting for reconnection'):c.error}</p></header>
 <div className="tlm-table"><div className="tlm-seats">{g.players.map((p,i)=><div key={p.id} className="tlm-seat"><RoleCard role={finished?g.finalRoles?.[i]:undefined} locale={locale} selected={players.includes(p.id)} onSelect={playerSelect&&p.id!==g.viewer?()=>{setCenters([]);setPlayers(xs=>toggle(xs,p.id,playerLimit))}:undefined}/><strong>{p.name}{p.id===g.viewer?t(' (bạn)',' (you)'):''}</strong>{night&&g.visiblePeers.includes(i)&&<small>{t('Đồng đội','Known ally')}</small>}{finished&&<small>{g.eliminated?.includes(i)?t('Bị loại','Eliminated'):''} {g.winners?.includes(i)?t('Thắng','Winner'):''}</small>}</div>)}</div>
 <div className="tlm-centers">{[0,1,2].map(i=><RoleCard key={i} locale={locale} role={finished?g.finalRoles?.[g.players.length+i]:undefined} selected={centers.includes(i)} onSelect={centerSelect?()=>{setPlayers([]);setCenters(xs=>toggle(xs,i,centerLimit))}:undefined}/>)}</div></div>
 <div className="tlm-private"><RoleCard role={role} locale={locale}/><div><h3>{t('Nhân vật ban đầu của bạn','Your original role')}</h3>{g.observations.map((o,i)=><p key={i}>{position(o.position)}: <RoleCard role={o.role} locale={locale}/></p>)}</div></div>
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
 {g.phase==='discussion'&&<><h3>{t('Thảo luận','Discussion')} · {g.discussionReady??0}/{g.players.length}</h3><div className="tlm-chat" role="log">{room.chat?.map(m=><p key={m.id}><strong>{g.players.find(p=>p.id===m.sender)?.name}: </strong>{m.text}</p>)}</div><form onSubmit={e=>{e.preventDefault();if(!disabled&&message.trim()){c.request('chat',{message:message.trim()});setMessage('')}}}><input aria-label={t('Tin nhắn','Message')} maxLength={500} value={message} onChange={e=>setMessage(e.target.value)}/><button disabled={disabled||!message.trim()}>{t('Gửi','Send')}</button></form>{button(t('Sẵn sàng bỏ phiếu','Ready to vote'),'readyDiscussion')}</>}
 {vote&&<>{g.ownVote!==null?<p>{t('Đã khóa phiếu','Vote sealed')}: {position(g.ownVote)}</p>:button(t('Xác nhận phiếu','Confirm vote'),'vote',{target:players[0]},players.length===1)}</>}
 {finished&&<><h3>{t('Diễn biến','Match recap')}</h3>{g.players.map((p,i)=><p key={p.id}>{p.name}: {g.originalRoles?.[i]} → {g.finalRoles?.[i]} · {t('Bỏ phiếu','Voted')}: {position(g.votes?.[i]??-1)}</p>)}{g.swaps?.map((s,i)=><p key={i}>{position(s[0])} ↔ {position(s[1])}</p>)}{room.host===g.viewer&&<button disabled={disabled} onClick={()=>c.request('rematch')}>{t('Chơi lại','Rematch')}</button>}<button disabled={disabled} onClick={()=>c.request('leave')}>{t('Rời phòng','Leave')}</button></>}
 </section>;
}
