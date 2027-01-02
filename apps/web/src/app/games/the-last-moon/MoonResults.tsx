import {canUseHostMatchAction,matchActionUnavailableReason} from "../../ui/matchActionPolicy";
import {matchCopy} from "../../ui/matchCopy";
import {useEffect,useRef} from 'react';
import {MatchResults,ResultsActions} from '../../ui/MatchResults';
import type {MoonRoom,MoonView,useMoonConnection} from './Lobby';
import {moonErrorText} from './RoomStatus';
import {RoleCard,roleNames,type Role,type MoonLocale} from './RoleCard';

type ResultConnection=Pick<ReturnType<typeof useMoonConnection>,'connected'|'busy'|'error'|'request'>;
const isWinner=(g:MoonView,i:number)=>g.winners?.includes(i)??false;
const isEliminated=(g:MoonView,i:number)=>g.eliminated?.includes(i)??false;
const nameAt=(g:MoonView,i:number|null|undefined,vi:boolean)=>{
 if(i==null||i<0)return '—';
 return g.players[i]?.name??(i>=g.players.length&&i<g.players.length+3?(vi?'Bài giữa ':'Center ')+(i-g.players.length+1):'—');
};
const roleName=(role:Role|undefined,vi:boolean)=>role?roleNames[role][vi?0:1]:'—';

export function MoonResults({room,g,c,locale,online=false}:{room:MoonRoom;g:MoonView;c:ResultConnection;locale:MoonLocale;online?:boolean}){
 const dialog=useRef<HTMLDialogElement>(null),openButton=useRef<HTMLButtonElement>(null),vi=locale==='vi',t=(a:string,b:string)=>vi?a:b;
 const winners=g.players.filter((_,i)=>isWinner(g,i));
 const winningTeams=Array.from(new Set((g.winners??[]).flatMap(i=>{
  const role=g.finalRoles?.[i];
  return !role?[]:role==='werewolf'||role==='minion'?[t('Phe Ma sói','Werewolf team')]:role==='tanner'?[t('Thợ thuộc da','Tanner')]:[t('Phe Dân làng','Village team')];
 })));
 const replayState={hostId:room.host,selfId:room.self,connected:c.connected,busy:c.busy,paused:room.paused};
 const replayReason=matchActionUnavailableReason(replayState);
 useEffect(()=>{const node=dialog.current;if(node&&!node.open)node.showModal();},[]);
 if(g.phase!=='finished')return null;
 return <><button ref={openButton} type="button" className="tlm-result-open" onClick={()=>{if(!dialog.current?.open)dialog.current?.showModal();}}>{t('Xem kết quả','View results')}</button>
 <dialog ref={dialog} className="tlm-results-dialog" aria-labelledby="tlm-results-title" onClose={()=>{if(online)openButton.current?.focus();}}>
 <MatchResults className="tlm-results">
 <header className="bgh-result-heading tlm-result-heading"><span className="tlm-result-emblem" aria-hidden="true">{winners.length?'✦':'☾'}</span><h2 id="tlm-results-title">{winners.length?t('Người chiến thắng','Winners'):t('Không có người thắng','No winner')}</h2>{online&&winningTeams.length>0&&<strong className="moon-winning-teams">{winningTeams.join(' · ')}</strong>}{winners.length>0&&<p>{winners.map(p=>p.name).join(' · ')}</p>}</header>
 <ul className="tlm-result-list">{g.players.map((p,i)=><li key={p.id} data-winner={isWinner(g,i)}><span><strong>{p.name}</strong><small>{roleName(g.finalRoles?.[i],vi)}</small></span><span className="tlm-outcome" data-winner={isWinner(g,i)}>{isWinner(g,i)?t('Thắng','Winner'):t('Không thắng','Not a winner')}</span></li>)}</ul>
 <footer className="tlm-result-footer">{room.host===room.self?<ResultsActions className="tlm-result-actions" language={locale} onViewBoard={()=>dialog.current?.close()} onPlayAgain={()=>c.request('rematch')} replayState={replayState} replayDisabled={!canUseHostMatchAction(replayState)}/>:<button type="button" onClick={()=>dialog.current?.close()}>{t('Xem bàn chơi','View board')}</button>}
 <button type="button" disabled={!c.connected||c.busy} onClick={()=>c.request('leave')}>{t('Rời phòng','Leave room')}</button></footer>
 {online&&room.host!==room.self&&<p className="moon-result-wait" role="status">{matchCopy(locale)[replayReason??"waitHost"]}</p>}
 {c.error&&<p role="status">{online?moonErrorText(c.error,locale):c.error}</p>}
 </MatchResults>
 </dialog></>;
}

function RoleJourney({before,after,locale}:{before?:Role;after?:Role;locale:MoonLocale}){
 const vi=locale==='vi';
 return <div className="tlm-role-journey"><div><small>{vi?'Ban đầu':'Initial'}</small><RoleCard role={before} locale={locale}/></div><span aria-hidden="true">→</span><div><small>{vi?'Cuối trận':'Final'}</small><RoleCard role={after} locale={locale}/></div></div>;
}

/** Outcome and swaps come from the finished projection, never from guesses about the rules. */
export function MoonRecap({g,locale,online=false}:{g:MoonView;locale:MoonLocale;online?:boolean}){
 if(g.phase!=='finished')return null;
 const vi=locale==='vi',t=(a:string,b:string)=>vi?a:b;
 const totals=g.players.map((_,i)=>g.votes?.filter(v=>v===i).length??0);
 const hasVotes=Array.isArray(g.votes);
 const max=Math.max(1,...totals);
 // Every recorded swap is a transposition. Reverse the full public finished sequence to recover the initial center cards.
 const initialLayout=online&&g.finalRoles&&Array.isArray(g.swaps)?[...g.finalRoles]:null;
 if(initialLayout)for(const [a,b] of [...(g.swaps??[])].reverse()){
  if(a>=0&&a<initialLayout.length&&b>=0&&b<initialLayout.length)[initialLayout[a],initialLayout[b]]=[initialLayout[b],initialLayout[a]];
 }
 return <section className="tlm-recap" aria-labelledby="tlm-recap-title">
 <h3 id="tlm-recap-title">{t('Diễn biến trận đấu','Match recap')}</h3>
 <div className="tlm-recap-grid">{g.players.map((p,i)=><article key={p.id} className="tlm-recap-player" data-winner={isWinner(g,i)}>
 <div className="tlm-recap-person"><strong>{p.name}</strong><span className="tlm-outcome" data-winner={isWinner(g,i)}>{isWinner(g,i)?t('Thắng','Winner'):t('Không thắng','Not a winner')}</span></div>
 <RoleJourney before={g.originalRoles?.[i]} after={g.finalRoles?.[i]} locale={locale}/>
 <div className="tlm-recap-details"><span>{t('Trạng thái','Status')}</span><strong>{!g.eliminated?'—':isEliminated(g,i)?t('Bị loại','Eliminated'):t('Không bị loại','Not eliminated')}</strong><span>{t('Bỏ phiếu cho','Voted for')}</span><strong>{nameAt(g,g.votes?.[i],vi)}</strong></div>
 {hasVotes&&<div className="tlm-vote-meter"><div><span>{t('Phiếu nhận','Votes received')}</span><strong>{totals[i]}</strong></div><progress value={totals[i]} max={max} aria-label={p.name+': '+t('Phiếu nhận','Votes received')}/></div>}
 </article>)}</div>
 <div className="tlm-recap-bottom"><section><h4>{t('Bài giữa','Center cards')}</h4><div className="tlm-recap-centers">{[0,1,2].map(i=><div key={i}><strong>{i+1}</strong><RoleJourney before={initialLayout?.[g.players.length+i]??g.originalRoles?.[g.players.length+i]} after={g.finalRoles?.[g.players.length+i]} locale={locale}/></div>)}</div></section>
 <section><h4>{t('Các lần đổi bài','Recorded swaps')}</h4>{g.swaps?.length?<ol className="tlm-swap-list">{g.swaps.map((s,i)=><li key={i}><span>{nameAt(g,s[0],vi)}</span><b aria-label={t('Đổi với','Swapped with')}>↔</b><span>{nameAt(g,s[1],vi)}</span></li>)}</ol>:<p>{t('Không có lần đổi bài được ghi nhận.','No recorded swaps.')}</p>}</section></div>
 </section>;
}
