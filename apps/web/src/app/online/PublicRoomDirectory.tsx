import {useEffect,useState} from 'react';
import {GAMES,getOnlineConfig,type GameId} from '@boardgame-hub/game-core';
import {ConnectionStatus} from './ConnectionStatus';
import {directoryRoomRoute} from './publicRoomDirectoryModel';
import {clearPublicRoomJoin,rememberPublicRoomJoin,savedRoomCode} from './publicRoomJoinIntent';
import type {usePublicRoomDirectory} from './usePublicRoomDirectory';
import './public-room-directory.css';

type Directory=ReturnType<typeof usePublicRoomDirectory>;
export function PublicRoomDirectory({directory}:{directory:Directory}){
 const [filter,setFilter]=useState<'all'|GameId>('all');
 const [expanded,setExpanded]=useState(false);
 const [joinNotice,setJoinNotice]=useState('');
 useEffect(()=>{clearPublicRoomJoin();},[]);
 const {rooms,configured,missing,loading,refreshing,paused,counts}=directory;
 const matching=(filter==='all'?[...rooms]:rooms.filter(room=>room.gameId===filter)).sort((a,b)=>(a.maxSeats-a.seats)-(b.maxSeats-b.seats)||a.code.localeCompare(b.code));
 const shown=expanded?matching:matching.slice(0,6);
 const hasData=directory.games.length>0;
 const selectedUnavailable=filter!=='all'&&counts[filter]===undefined;
 const complete=hasData&&missing.length===0;
 const countLabel=!hasData?'Room directory':paused?'Last update: '+rooms.length+(rooms.length===1?(complete?' open room':' known open room'):(complete?' open rooms':' known open rooms')):rooms.length+(rooms.length===1?(complete?' room open':' known open room'):(complete?' rooms open':' known open rooms'));
 return <section className="bgh-public-directory" aria-labelledby="bgh-directory-title">
  <div className="bgh-directory-header">
   <div><h2 id="bgh-directory-title">Public Rooms</h2><span className="bgh-directory-count" data-live={complete&&!paused}>{countLabel}</span></div>
   <div className="bgh-directory-controls">
    <label><span className="bgh-directory-sr-only">Filter by game</span><select value={filter} onChange={e=>{setFilter(e.target.value as 'all'|GameId);setExpanded(false);setJoinNotice('');}}>
      <option value="all">All games</option>{GAMES.filter(game=>configured.includes(game.id)).map(game=><option key={game.id} value={game.id}>{game.name}</option>)}
    </select></label>
    <button type="button" onClick={()=>{setJoinNotice('');directory.refresh();}} disabled={refreshing||!configured.length} aria-label="Refresh public rooms">{refreshing?'Refreshing…':'Refresh'}</button>
   </div>
  </div>
  {!configured.length?<ConnectionStatus connected={false} available={false}/>:paused?<p className="bgh-directory-note" role="status">Updates paused. Refresh to check the latest rooms.</p>:!hasData&&(loading||refreshing)?<ConnectionStatus connected={false} busy={refreshing}/>:!hasData?<p className="bgh-directory-note" role="status">Room directory unavailable. Try refreshing; local games are still available.</p>:missing.length>0?<p className="bgh-directory-note" role="status">{loading?'Checking remaining games…':'Some games are not responding. Their room counts are unavailable.'}</p>:null}
  {joinNotice&&<p role="status" className="bgh-directory-note">{joinNotice}</p>}
  {hasData&&<>{matching.length===0?<p className="bgh-directory-empty">{selectedUnavailable?(loading&&!paused?'Room list not yet available for this game.':'Room list unavailable for this game.'):paused?'No rooms in the last update.':filter==='all'?(complete?'No open public rooms. Create one from a game below.':'No open rooms in the responding games.'):'No open rooms for this game.'}</p>:
   <div className="bgh-directory-list">{shown.map(room=>{
    const game=GAMES.find(g=>g.id===room.gameId)!;
    const route=directoryRoomRoute(room);
    const config=getOnlineConfig(room.gameId);
    const reconnect=savedRoomCode(room.gameId)===room.code;
    return <article className="bgh-directory-room" key={room.gameId+':'+room.code}>
     <span className="bgh-directory-icon" style={{color:config?.directoryTone}} aria-hidden="true">{config?.directoryIcon??'◇'}</span>
     <div className="bgh-directory-info"><strong>{room.name||game.name}</strong><span className="bgh-directory-code">{room.name?game.name+' · ':''}{room.code}</span></div>
     <div className="bgh-directory-occupancy"><span>{room.seats}/{room.maxSeats} players</span><div className="bgh-directory-seats" aria-hidden="true">{Array.from({length:room.maxSeats},(_,i)=><i key={i} data-filled={i<room.seats}/>)}</div></div>
     <a className="bgh-directory-join" href={route} onClick={event=>{if(event.button===0&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey){const saved=savedRoomCode(room.gameId);if(saved&&saved!==room.code){event.preventDefault();setJoinNotice('You have a saved room in '+game.name+'. Reconnect and leave that room before joining another.');return;}rememberPublicRoomJoin(room.gameId,route,room.code);}}}>{reconnect?'Reconnect':'Join room'}</a>
    </article>;
   })}</div>}
   {matching.length>6&&<button type="button" className="bgh-directory-more" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?'Show fewer rooms':'Show all '+matching.length+' rooms'}</button>}
  </>}
 </section>;
}
