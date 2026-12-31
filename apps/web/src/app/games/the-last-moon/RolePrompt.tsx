import type {MoonView} from './Lobby';
import type {MoonLocale,Role} from './RoleCard';

const instructions:Record<Role,readonly [string,string]>={
 werewolf:['Nhận diện các Ma sói khác. Nếu là Sói duy nhất trong nhóm người chơi, bạn có thể xem một bài giữa.','Identify the other Werewolves. If you are the only wolf among players, you may peek at one center card.'],
 minion:['Nhận diện Ma sói. Họ không được biết bạn là Tay sai.','Identify the Werewolves. They do not learn who the Minion is.'],
 mason:['Tìm Thợ xây còn lại trong nhóm người chơi.','Look for the other Mason among the players.'],
 seer:['Xem bài của một người khác hoặc hai bài giữa. Chọn nhóm mới sẽ bỏ lựa chọn cũ.','Inspect one other player or two center cards. Switching groups clears the previous selection.'],
 robber:['Đổi bài của bạn với một người khác rồi xem bài mới của bạn.','Swap your card with one other player, then look at your new card.'],
 troublemaker:['Chọn hai người khác để đổi bài cho nhau. Bạn không được xem bài của họ.','Swap the cards of two other players without looking at them.'],
 drunk:['Chọn một bài giữa để đổi với bài của bạn. Bạn không được xem bài mới.','Swap your card with one center card without looking at your new card.'],
 insomniac:['Xem lại bài của bạn sau các lượt đổi bài trong đêm.','Check your own card after the night swaps.'],
 hunter:['Không thức dậy ban đêm. Nếu cuối ván bạn là Thợ săn và bị loại, người bạn bỏ phiếu cũng bị loại.','No night action. If you end as the Hunter and are eliminated, your vote also eliminates its target.'],
 tanner:['Không thức dậy ban đêm. Nếu cuối ván bạn là Thợ thuộc da, bạn thắng khi bị loại.','No night action. If you end as the Tanner, you win by getting eliminated.'],
 villager:['Không thức dậy ban đêm. Khi thảo luận, đối chiếu lời kể để tìm Ma sói.','No night action. Compare accounts during discussion to find the Werewolves.'],
};

export function RolePrompt({game,locale}:{game:MoonView;locale:MoonLocale}){
 const vi=locale==='vi',role=game.originalRole;
 if(!game.canAct)return null;
 if(game.phase==='vote')return <p className="tlm-task">{vi?'Chọn một người khác. Bạn có thể đổi lựa chọn đến khi xác nhận phiếu.':'Choose another player. You can change your choice until you confirm.'}</p>;
 if(game.phase!=='night'&&game.phase!=='reveal')return null;
 let hint=instructions[role][vi?0:1];
 if(game.phase==='night'){
  const names=game.visiblePeers.map(i=>game.players[i]?.name).join(' · ');
  if(role==='werewolf'&&game.canPeekCenter)hint=vi?'Bạn là Sói đơn độc. Chọn một bài giữa để xem hoặc bỏ qua.':'You are the lone wolf. Choose one center card to peek at or skip.';
  else if(role==='mason')hint=names?(vi?'Thợ xây còn lại: ':'Other Mason: ')+names:(vi?'Không có Thợ xây nào khác trong nhóm người chơi.':'No other player is a Mason.');
  else if(role==='minion'||role==='werewolf')hint=names?(vi?'Ma sói bạn nhận ra: ':'Wolves you recognize: ')+names:(vi?'Không có Ma sói nào trong nhóm người chơi.':'No player is a Werewolf.');
 }
 return <p className="tlm-task">{hint}</p>;
}
