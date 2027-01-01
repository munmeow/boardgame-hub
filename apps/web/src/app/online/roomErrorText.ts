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
 "Room connection lost; reconnecting":["Mất kết nối phòng. Đang khôi phục.","Room connection lost; reconnecting."],
};
export function sharedRoomErrorText(code:string,language:MatchLanguage):string|undefined{
 return Object.hasOwn(common,code)?common[code][language==="vi"?0:1]:undefined;
}
