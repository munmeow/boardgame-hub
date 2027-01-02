import {GAMES} from '@boardgame-hub/game-core';
import {savedRoomCode} from './publicRoomJoinIntent';
import './public-room-directory.css';
// A saved seat is only confirmed by the normal authenticated resume handshake.
export function ResumeRooms(){
 const saved=GAMES.flatMap(game=>{const code=savedRoomCode(game.id);return code?[{game,code}]:[]});
 if(!saved.length)return null;
 return <section className="bgh-public-directory" aria-labelledby="bgh-resume-title">
  <div className="bgh-directory-header"><h2 id="bgh-resume-title">Resume Game</h2></div>
  <div className="bgh-directory-list">{saved.map(({game,code})=><article className="bgh-directory-room bgh-directory-room--resume" key={game.id}><div className="bgh-directory-info"><strong>{game.name}</strong><span className="bgh-directory-code">Saved room · {code}</span></div><a className="bgh-directory-join" href={game.onlineRoute+'/'+code}>Reconnect</a></article>)}</div>
  <p className="bgh-directory-note">Availability is confirmed when you reconnect.</p>
 </section>;
}
