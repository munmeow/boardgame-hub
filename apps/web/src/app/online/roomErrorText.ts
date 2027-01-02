import type {MatchLanguage} from "../ui/matchCopy";
/** Wire codes remain unchanged. Unknown server errors use the caller's fallback. */
const common:Readonly<Record<string,readonly [string,string]>>={
 "Invalid session":["Không thể khôi phục ghế. Hãy kiểm tra lại phòng với chủ phòng.","Seat recovery failed. Check the room with the host."],
 "Room not found":["Không tìm thấy phòng. Hãy kiểm tra mã mời.","Room not found. Check the invite code."],
 "Room full or started":["Phòng đã đầy hoặc ván đã bắt đầu.","The room is full or the match has started."],
 "Request timed out":["Chưa nhận được phản hồi. Kiểm tra trạng thái trước khi thử lại.","No reply yet. Check the current state before trying again."],
 "Host only":["Chỉ chủ phòng được thực hiện thao tác này.","Only the host can do that."],
 "Waiting for players":["Đang chờ người chơi.","Waiting for players."],
 "Waiting for ready players":["Chưa đủ người sẵn sàng.","Waiting for everyone to be ready."],
 "Resume failed":["Không thể khôi phục phiên chơi.","Could not restore the session."],
 "Too many requests":["Bạn thao tác quá nhanh. Hãy đợi một chút.","Too many requests. Wait a moment."],
 "Invalid or stale action":["Lượt hoặc lựa chọn không còn hợp lệ. Hãy kiểm tra lại bàn chơi.","That action is no longer valid. Review the board."],
 "Not your current turn":["Không phải lượt hiện tại.","Not your current turn."],
 "Not your turn":["Chưa đến lượt của bạn.","It is not your turn."],
 "Not your action.":["Bạn không thể thực hiện hành động này ở lượt hiện tại.","You cannot take this action on the current turn."],
 "Old match":["Ván hoặc trạng thái đã thay đổi. Hãy xem lại bàn chơi.","The match or state has changed. Review the board."],
 "Stale or missing game state":["Bàn chơi vừa thay đổi. Hãy chờ đồng bộ trước khi thao tác.","The board has changed. Wait for the current state before acting."],
 "Wait for current state":["Hãy chờ trạng thái và hiệu ứng hiện tại hoàn tất.","Wait for the current state and animation to finish."],
 "Turn expired or old match":["Lượt đã hết hạn hoặc ván đã thay đổi. Hãy xem lại bàn chơi.","The turn expired or the match changed. Review the board."],
 "Turn expired. A bot will finish this turn":["Lượt đã hết hạn. Bot sẽ hoàn thành lượt này.","The turn expired. A bot will finish this turn."],
 "Time expired. A bot will finish this turn":["Lượt đã hết hạn. Bot sẽ hoàn thành lượt này.","The turn expired. A bot will finish this turn."],
 "Not your challenge":["Chưa đến lượt bạn phản bác hoặc cửa sổ phản bác đã đóng.","It is not your challenge or the challenge window has closed."],
 "Choose challenge type first":["Hãy chọn loại phản bác trước.","Choose a challenge type first."],
 "Room connection lost; reconnecting":["Mất kết nối phòng. Đang khôi phục.","Room connection lost; reconnecting."],
};
export function sharedRoomErrorText(code:string,language:MatchLanguage):string|undefined{
 return Object.hasOwn(common,code)?common[code][language==="vi"?0:1]:undefined;
}
