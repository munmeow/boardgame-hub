import {useState} from 'react';
import {WaitingRoom} from '../../online/WaitingRoom';
import {useRoomConnection} from '../../online/useRoomConnection';
import {RoleCard,roleNames,type Role,type MoonLocale} from './RoleCard';
export type MoonView={viewer:string;phase:string;players:{id:string;name:string}[];deck:Role[];originalRole:Role;observations:{position:number;role:Role}[];canAct:boolean;visiblePeers:number[];canPeekCenter:boolean;ownVote:number|null;discussionReady?:number;originalRoles?:Role[];finalRoles?:Role[];votes?:(number|null)[];eliminated?:number[];winners?:number[];swaps?:number[][]};
export type MoonRoom={night?:{slot:number;total:number;remainingMs:number;running?:boolean}|null;narration?:{stage:"intro"|"wake"|"action"|"sleep"|"dawn";clip:string|null;durationMs:number;remainingMs:number}|null;code:string;match:number;revision:number;host:string;self:string;deck:Role[]|null;paused:boolean;members:{id:string;name:string;ready:boolean;connected:boolean;takeover:boolean}[];chat?:{id:string;sender:string;text:string}[];game:null|MoonView};
const limits:Record<Role,number>={werewolf:2,minion:1,mason:2,seer:1,robber:1,troublemaker:1,drunk:1,insomniac:1,hunter:1,tanner:1,villager:3};
export function useMoonConnection(){return useRoomConnection<MoonRoom>('the-last-moon',true);}
export function MoonLobby({connection,locale='vi',inviteCode=''}:{connection:ReturnType<typeof useMoonConnection>;locale?:MoonLocale;inviteCode?:string}){
 const vi=locale==='vi',t=(a:string,b:string)=>vi?a:b;
 const [name,setName]=useState(''),[code,setCode]=useState(inviteCode),[draft,setDraft]=useState<Role[]>([]);
 const {room,connected,busy,request}=connection;
 const disabled=!connected||busy;
 if(!room)return <section className="tlm-lobby"><h2>The Last Moon</h2><label>{t('Tên người chơi','Nickname')}<input maxLength={24} value={name} onChange={e=>setName(e.target.value)}/></label><button disabled={disabled||!name.trim()} onClick={()=>request('create',{name:name.trim(),visibility:'private'})}>{t('Tạo phòng riêng','Create private room')}</button><label>{t('Mã phòng','Room code')}<input maxLength={6} value={code} onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''))}/></label><button disabled={disabled||!name.trim()||code.length!==6} onClick={()=>request('join',{name:name.trim(),code})}>{t('Vào phòng','Join room')}</button></section>;
 const me=room.members.find(m=>m.id===room.self),host=room.host===room.self;
 const count=(r:Role)=>draft.filter(x=>x===r).length;
 const valid=draft.length===room.members.length+3&&count('werewolf')>0&&count('mason')!==1&&(!count('insomniac')||count('robber')+count('troublemaker')>0);
 return <section className="tlm-lobby"><WaitingRoom language={locale} code={room.code} visibility="private" invitePath={'/games/the-last-moon/online/'+room.code} maxSeats={10} players={room.members.map(m=>({...m,self:m.id===room.self,role:m.id===room.host?t('Chủ phòng','Host'):'',actions:host&&m.takeover&&!m.connected?<button type="button" disabled={disabled} onClick={()=>request('remove',{id:m.id})}>{t('Xóa ghế','Remove seat')}</button>:undefined}))}>
 <button disabled={disabled} onClick={()=>request('ready',{ready:!me?.ready})}>{me?.ready?t('Hủy sẵn sàng','Not ready'):t('Sẵn sàng','Ready')}</button>
 {host&&<button disabled={disabled||room.members.length<3||!room.members.every(m=>m.ready&&m.connected)} onClick={()=>request('start')}>{t('Bắt đầu','Start')}</button>}
 <button disabled={disabled} onClick={()=>request('leave')}>{t('Rời phòng','Leave')}</button></WaitingRoom>
 <h3>{t('Bộ nhân vật','Role deck')}</h3>{!room.deck&&<p>{t('Đang dùng bộ mặc định','Using the default deck')}</p>}{room.deck&&<div className="tlm-deck">{room.deck.map((role,i)=><RoleCard key={i} role={role} locale={locale}/>)}</div>}
 {host&&<><div className="tlm-deck-tools"><strong>{draft.length}/{room.members.length+3}</strong><button type="button" disabled={disabled||!room.deck} onClick={()=>setDraft([...(room.deck??[])])}>{t('Sửa bộ đang dùng','Edit current deck')}</button><button type="button" disabled={disabled||!draft.length} onClick={()=>setDraft([])}>{t('Xóa bản nháp','Clear draft')}</button></div><div className="tlm-deck">{(Object.keys(limits) as Role[]).map(role=><div key={role}><RoleCard role={role} locale={locale}/><div className="tlm-count"><button disabled={disabled||!count(role)} aria-label={t('Bớt ','Remove ')+roleNames[role][vi?0:1]} onClick={()=>setDraft(d=>{const i=d.indexOf(role);return d.filter((_,j)=>j!==i)})}>−</button><span>{count(role)}</span><button disabled={disabled||count(role)>=limits[role]||draft.length>=room.members.length+3} aria-label={t('Thêm ','Add ')+roleNames[role][vi?0:1]} onClick={()=>setDraft(d=>[...d,role])}>+</button></div></div>)}</div><button disabled={disabled||!valid} onClick={()=>request('configure',{deck:draft})}>{t('Áp dụng bộ bài','Apply deck')}</button></>}
 </section>;
}
