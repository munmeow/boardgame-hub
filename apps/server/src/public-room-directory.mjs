import {GAMES} from '../../../packages/game-core/dist/index.js';
import {RequestLimits} from './spl-security.mjs';

// Each provider is the same read-only public list used by its existing lobby.
export function publicRoomDirectory(providers){
 const games=[];
 for(const game of GAMES){
  if(!game.onlineRoute||!game.onlineConfig||typeof providers[game.id]!=='function')continue;
  const seen=new Set(),rooms=[];
  for(const summary of providers[game.id]()){
   const {code,seats}=summary;
   if(typeof code!=='string'||code.length!==game.onlineConfig.codeLength||!/^[A-F0-9]+$/.test(code)||seen.has(code)||!Number.isInteger(seats)||seats<1||seats>=game.maxPlayers)continue;
   seen.add(code);rooms.push({code,seats,maxSeats:game.maxPlayers,...(typeof summary.name==='string'&&summary.name.length<=40&&!/[\x00-\x1f\x7f]/.test(summary.name)&&summary.name.trim()?{name:summary.name.trim()}:{})});
  }
  games.push({gameId:game.id,rooms});
 }
 return {games};
}

export function registerPublicRoomDirectory(app,origins,providers){
 const limits=new RequestLimits();
 app.get('/api/public-rooms',(req,res)=>{
  res.set('Cache-Control','no-store');
  res.vary('Origin');
  const origin=req.headers.origin;
  if(origin&&!origins.includes(origin))return res.status(403).json({error:'Origin not allowed'});
  if(origin)res.set('Access-Control-Allow-Origin',origin);
  // Do not trust a client-supplied forwarding header; maintain a bounded limiter.
  if(!limits.allow(req.socket.remoteAddress||'unknown',1200,60_000))return res.status(429).json({error:'Too many requests'});
  try{return res.json(publicRoomDirectory(providers));}
  catch(error){console.error('Public room directory failed',error);return res.status(503).json({error:'Room directory unavailable'});}
 });
}
