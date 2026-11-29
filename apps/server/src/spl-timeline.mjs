// Authoritative presentation timeline. Contains public IDs and counts only.
export function buildTimeline(before, after, action, actor, now) {
  const steps=[]; let offset=0;
  const add=(kind,duration,playerId=null,count=1)=>{steps.push({kind,playerId,count,offset,duration});offset+=duration};
  if(!before){for(let i=0;i<6;i++)for(const p of after.players)add('deal',125,p.id);}
  else {
    const reveal=action.type==='CHALLENGE'?after.event.reveal:null;
    if(reveal){add('announce',850,actor);add('aspect',950,actor);add('flip',700,actor);add('reveal',850,actor);add('result',1600,actor);add('collect',620,reveal.winner,reveal.capturedCount??before.pile.length);}
    if(action.type==='PLAY'&&after.pile.length>before.pile.length)add('play',420,actor);
    // Penalty precedes refill; engine may stop draws early at World's End.
    const draws=after.players.map(p=>({id:p.id,n:Math.max(0,p.hand.length-before.players.find(q=>q.id===p.id).hand.length)}));
    if(reveal){const d=draws.find(p=>p.id===reveal.loser);if(d){for(let i=0;i<d.n;i++)add('draw',340,d.id);d.n=0;}}
    for(const p of after.players)if(p.trophies>before.players.find(q=>q.id===p.id).trophies)add('trophy',700,p.id);
    for(const d of draws)for(let i=0;i<d.n;i++)add('draw',340,d.id);
  }
  if(!steps.length)add('pause',150);
  return {version:after.version,startAt:now,endAt:now+offset,steps};
}
