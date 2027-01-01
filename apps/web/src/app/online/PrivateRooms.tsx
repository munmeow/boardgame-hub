import {ConfirmButton,RoomNotice} from '../ui/CommonDialogs';
import {ConnectionStatus} from "./ConnectionStatus";
import {isConnectionNotice} from "./connectionStatusModel";
import {createConnectionEpoch} from "./connectionEpoch";
import {WaitingRoom} from "./WaitingRoom";
import {readNickname} from "../PlayerProfile";
import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import './rooms.css';
import { RoomEntry, type PublicRoom } from './RoomEntry';
import OnlineGame, { type OnlineRoom } from './OnlineGame';
import type { GameAction } from '@boardgame-hub/abyss-relay/engine/actions';

type Difficulty = 'easy' | 'normal' | 'hard' | 'expert';
type Member = { id: string; name: string; ready: boolean; connected: boolean; isBot: boolean; difficulty?: Difficulty; playerId: string | null };
type Room = Omit<OnlineRoom, 'members'> & { members: Member[]; roomName?:string };
type Session = { code: string; token: string; memberId: string };
type Reply = { ok: boolean; error?: string; room?: Room; rooms?: PublicRoom[]; token?: string; memberId?: string };
const BOT_LABELS: Record<Difficulty, string> = {easy:'Easy Bot',normal:'Normal Bot',hard:'Hard Bot',expert:'Expert Bot'};
const STORAGE = 'bgh-room-session';
const SERVER = import.meta.env.VITE_GAME_SERVER_URL || 'http://localhost:3001';
function readSession(): Session | null { try { return JSON.parse(sessionStorage.getItem(STORAGE) || 'null'); } catch { return null; } }
function saveSession(value: Session | null) { try { if (value) sessionStorage.setItem(STORAGE, JSON.stringify(value)); else sessionStorage.removeItem(STORAGE); } catch { /* storage unavailable */ } }
function request(socket: Socket, event: string, data: object): Promise<Reply> { return new Promise(resolve => { socket.timeout(8000).emit(event, data, (err: Error | null, reply: Reply) => resolve(err ? {ok:false,error:'Request timed out. Reconnect before retrying.'} : reply)); }); }

export default function PrivateRooms() {
  const socketRef = useRef<Socket | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const busyRef = useRef(false);
  const epoch = useRef(createConnectionEpoch());
  const [room,setRoom] = useState<Room | null>(null);
  const [memberId,setMemberId] = useState('');
  const [connected,setConnected] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [name,setName] = useState(readNickname);
  const [code,setCode] = useState(() => window.location.hash.split('/')[2] || '');
  const [difficulty,setDifficulty] = useState<Difficulty>('normal');

  const [visibility, setVisibility] = useState<'private'|'public'>('private');
  const [publicRooms, setPublicRooms] = useState<PublicRoom[]>([]);
  function clearRoom(message: string) {
    epoch.current.rotate();
    busyRef.current=false;setBusy(false);
    sessionRef.current=null;saveSession(null);setRoom(null);setMemberId('');setError(message);
  }
  useEffect(() => {
    let alive = true;
    let restoring = false;
    let resumeTimer: number | undefined;
    let replaced = false;
    sessionRef.current = readSession();
    const socket = io(SERVER,{autoConnect:false,timeout:30000,reconnection:true,reconnectionDelay:1000,reconnectionDelayMax:5000}); socketRef.current = socket;
    const update = (next: Room) => {
      const session=sessionRef.current;
      if(!alive || !session || session.code!==next.code) return;
      if(!next.members.some(m=>m.id===session.memberId)){clearRoom('You are no longer a member of this room.');return;}
      setRoom(old => old && old.code===next.code && old.version>next.version ? old : next);
    };
    let syncing: symbol|null=null;
    const syncTimer=window.setInterval(async()=>{
      const session=sessionRef.current;
      if(!alive || !socket.connected || restoring || syncing || busyRef.current) return;
      const currentSync=Symbol();
      syncing=currentSync;
      const socketId = socket.id;
      const currentConnection = epoch.current.capture();
      try {
        if (!session) {
          const result = await request(socket, 'room:list', {});
          if (alive && currentConnection() && socket.id === socketId && !sessionRef.current && result.ok && result.rooms) {
            setPublicRooms(result.rooms);
          }
          return;
        }
        const result=await request(socket,'room:sync',{code:session.code});
        if(!alive || !currentConnection() || sessionRef.current!==session || socket.id!==socketId || restoring) return;
        if(result.ok && result.room) update(result.room);
        else if(result.error==='Not a room member' || result.error==='Room not found') clearRoom('You are no longer a member of this room.');
      } finally {if(syncing===currentSync)syncing=null;}
    },5000);
    socket.on('room:state',update);
    socket.on('room:kicked',(event: {code:string;message:string})=>{
      if(!alive || sessionRef.current?.code!==event.code) return;
      restoring=false;
      window.clearTimeout(resumeTimer);
      clearRoom(event.message);
      setConnected(socket.connected);
    });
    socket.on('room:replaced', (event: {code: string}) => {
      if(!alive || sessionRef.current?.code !== event.code) return;
      replaced = true;
      clearRoom('This room was opened in another tab.');
    });
    const resume = async () => {
      if(!alive || !socket.connected) return;
      const session = sessionRef.current;
      if(session) {
        const socketId = socket.id;
        const currentConnection = epoch.current.capture();
        restoring = true;
        const result = await request(socket,'room:resume',{code:session.code,token:session.token});
        if(!alive || !currentConnection() || socket.id!==socketId || sessionRef.current!==session) return;
        restoring = false;
        if(result.ok && result.room) {setMemberId(session.memberId);update(result.room);setError('');}
        else if(result.error === 'Invalid session' || result.error === 'Room not found') {
          clearRoom(result.error);
        } else {
          restoring = true;
          setError('Reconnecting to saved room…');
          resumeTimer = window.setTimeout(() => void resume(), 1500);
          return;
        }
      }
      setConnected(true);
      if (!sessionRef.current) {
        const socketId = socket.id;
        const currentConnection = epoch.current.capture();
        const result = await request(socket, 'room:list', {});
        if (alive && currentConnection() && socket.id === socketId && !sessionRef.current && result.ok && result.rooms) {
          setPublicRooms(result.rooms);
        }
      }
    };
    socket.on('connect', () => { epoch.current.rotate(); syncing=null; void resume(); });
    socket.on('disconnect', () => {
      if (!alive) return;
      window.clearTimeout(resumeTimer);
      epoch.current.rotate();
      restoring = false;
      syncing = null;
      busyRef.current=false;setBusy(false);
      setConnected(false);
      if (replaced) {
        replaced = false;
        socket.connect();
      }
    });
    socket.on('connect_error',()=>{if(alive){setConnected(false);setError('Cannot connect to game server. Check server URL and status.');}});
    socket.connect();
    return ()=>{alive=false;epoch.current.rotate();busyRef.current=false;window.clearTimeout(resumeTimer);window.clearInterval(syncTimer);socket.disconnect();socketRef.current=null;};
  },[]);
  async function send(event: string, data: object) {
    const socket=socketRef.current;
    if(!socket?.connected || busyRef.current || !connected) return;
    const sessionAtRequest=sessionRef.current;
    const currentConnection=epoch.current.capture();
    busyRef.current=true;setBusy(true);setError('');
    try {
      const result=await request(socket,event,data);
      if(!currentConnection() || socketRef.current!==socket || sessionRef.current!==sessionAtRequest) return;
      if(!result.ok){
        if(sessionAtRequest && (result.error==='Not a room member' || result.error==='Room not found')) clearRoom('You are no longer a member of this room.');
        else setError(result.error||'Request failed');
        return;
      }
      if(event==='room:leave'){sessionRef.current=null;saveSession(null);setRoom(null);setMemberId('');return;}
      if(result.room && result.token && result.memberId){const session={code:result.room.code,token:result.token,memberId:result.memberId};sessionRef.current=session;saveSession(session);setMemberId(session.memberId);}
      if(result.room){const next=result.room;if(sessionRef.current && !next.members.some(m=>m.id===sessionRef.current?.memberId)){clearRoom('You are no longer a member of this room.');return;}setRoom(old=>old && old.code===next.code && old.version>next.version?old:next);}
    } finally {if(currentConnection()&&socketRef.current===socket){busyRef.current=false;setBusy(false);}}
  }
  function retryConnection(){const socket=socketRef.current;if(!connected&&!busyRef.current&&socket)socket.disconnect().connect();}
  const me=room?.members.find(m=>m.id===memberId);
  const host=room?.hostId===memberId;
  const canStart=!!room && room.members.length>=2 && room.members.every(m=>m.connected&&(m.isBot||m.ready||m.id===room.hostId));
  const disabled=busy||!connected;

  function gameAction(action: GameAction, duration?: number) {
    if(!room) return;
    const safeAction=action.type==='ROLL_DICE'?{type:'ROLL_DICE'}:action;
    void send('game:action',{code:room.code,version:room.version,action:safeAction,duration});
  }
  if(room?.state) return <OnlineGame room={room} memberId={memberId} connected={connected} busy={busy} error={error} onRetry={retryConnection} onAction={gameAction} onRestart={()=>{if(host)void send('room:reset',{code:room.code});}} onRematch={()=>{if(host)void send('room:rematch',{code:room.code});}} />;
  return <main className="bgh-rooms"><header className="bgh-room-heading"><p className="bgh-eyebrow">ABYSS RELAY · ONLINE</p><h1>Online rooms</h1><ConnectionStatus connected={connected} restoring={!!room||error==='Reconnecting to saved room…'} busy={busy} error={error} onRetry={retryConnection}/></header>
    {error && !isConnectionNotice(error) && <RoomNotice>{error}</RoomNotice>}
    {!room ? <RoomEntry name={name} onName={setName} code={code} onCode={setCode} visibility={visibility} onVisibility={setVisibility} codeLength={6} connected={connected} disabled={disabled} rooms={publicRooms} turnOptions={[0,30,45,60,90,120]} onCreate={turnSeconds=>void send('room:create',{name:name.trim(),visibility,turnSeconds})} onJoin={roomCode=>void send('room:join',{code:roomCode,name:name.trim()})}/> : <WaitingRoom code={room.code} roomName={room.roomName} settingsDisabled={disabled} onSettings={host?settings=>void send('room:settings',{code:room.code,...settings}):undefined} visibility={room.visibility} turnSeconds={room.turnSeconds} invitePath={"/rooms/"+room.code} maxSeats={6} players={room.members.map(m=>({
   id:m.id,name:m.name,isHost:m.id===room.hostId,isBot:m.isBot,self:m.id===memberId,connected:m.connected,ready:m.ready,
   role:m.isBot?(m.difficulty?BOT_LABELS[m.difficulty]:"Bot"):m.id===room.hostId?"Host":"Player",
   actions:<>{host&&m.isBot&&!room.state&&<button disabled={disabled} onClick={()=>void send("room:bot:remove",{code:room.code,id:m.id})}>Remove</button>}{host&&!m.isBot&&m.id!==memberId&&!room.state&&<ConfirmButton className="bgh-kick-button" disabled={disabled} title={`Kick ${m.name}?`} description="This player will be removed from the room." confirmLabel="Kick" onConfirm={()=>void send("room:kick",{code:room.code,id:m.id})}>Kick</ConfirmButton>}</>,
 }))}>
    {<> <div className="bgh-room-actions">{!host&&<button disabled={disabled||!me} onClick={()=>void send('room:ready',{code:room.code,ready:!me?.ready})}>{me?.ready?'Not ready':'Ready'}</button>}<ConfirmButton disabled={disabled} title="Leave room?" description="You will leave your current seat." confirmLabel="Leave room" onConfirm={()=>void send('room:leave',{code:room.code})}>Leave room</ConfirmButton></div>{host&&<><div className="bgh-room-actions"><select aria-label="Bot difficulty" value={difficulty} onChange={e=>setDifficulty(e.target.value as Difficulty)}><option value="easy">Easy</option><option value="normal">Normal</option><option value="hard">Hard</option><option value="expert">Expert (assisted dice)</option></select><button disabled={disabled||room.members.length>=6} onClick={()=>void send('room:bot:add',{code:room.code,difficulty})}>Add bot</button></div><button disabled={disabled||!canStart} onClick={()=>void send('room:start',{code:room.code})}>Start match</button></>}</>}
    </WaitingRoom>}
  </main>;
}

