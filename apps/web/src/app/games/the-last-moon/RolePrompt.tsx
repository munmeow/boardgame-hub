import type {MoonView} from './Lobby';
import type {MoonLocale} from './RoleCard';

import {instructions} from './guideContent';

export function RolePrompt({game,locale}:{game:MoonView;locale:MoonLocale}){
 const vi=locale==='vi',role=game.originalRole;
 if(!game.canAct)return null;
 if(game.phase==='vote')return <p className="tlm-task">{vi?'Chọn một người khác. Bạn có thể đổi lựa chọn đến khi xác nhận phiếu.':'Choose another player. You can change your choice until you confirm.'}</p>;
 if(game.phase!=='night'&&game.phase!=='reveal')return null;
 let hint=instructions[role][vi?0:1];
 if(game.phase==='night'){
  const names=game.visiblePeers.map(i=>game.players[i]?.name).join(' · ');
  if(role==='werewolf'&&game.canPeekCenter)hint=vi?'Bạn là Sói đơn độc. Chọn một bài giữa để xem hoặc bỏ qua.':'You are the lone wolf. Choose one center card to peek at or skip.';
  else if(role==='mason')hint=names?(vi?'Thành viên Hội kín còn lại: ':'Other Mason: ')+names:(vi?'Không có thành viên Hội kín nào khác trong nhóm người chơi.':'No other player is a Mason.');
  else if(role==='minion'||role==='werewolf')hint=names?(vi?'Ma sói bạn nhận ra: ':'Wolves you recognize: ')+names:(vi?'Không có Ma sói nào trong nhóm người chơi.':'No player is a Werewolf.');
 }
 return <p className="tlm-task">{hint}</p>;
}
