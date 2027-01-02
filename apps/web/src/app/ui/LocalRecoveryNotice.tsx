import {RoomNotice} from "./CommonDialogs";
import type {LocalRecoveryIssue} from "../experience/useLocalRecovery";

const copy={
 en:{
  invalid:"The saved match could not be restored. Starting a new match replaces that save.",
  unavailable:"Browser storage is unavailable. You can play, but progress may not survive a reload. Check your browser settings.",
  "write-failed":"Match progress could not be saved. You can keep playing, but reloading may lose progress. Check browser storage.",
  "clear-failed":"The saved match could not be removed. It may reappear after a reload. Check browser storage or start a new match.",
 },
 vi:{
  invalid:"Không thể khôi phục trận đã lưu. Bắt đầu trận mới sẽ thay thế bản lưu đó.",
  unavailable:"Không thể truy cập bộ nhớ trình duyệt. Bạn vẫn có thể chơi, nhưng tiến trình có thể mất khi tải lại trang. Hãy kiểm tra cài đặt trình duyệt.",
  "write-failed":"Không thể lưu tiến trình trận đấu. Bạn vẫn có thể chơi, nhưng tiến trình có thể mất khi tải lại trang. Hãy kiểm tra bộ nhớ trình duyệt.",
  "clear-failed":"Không thể xóa trận đã lưu. Trận cũ có thể xuất hiện lại khi tải lại trang. Hãy kiểm tra bộ nhớ trình duyệt hoặc bắt đầu trận mới.",
 },
};
export function LocalRecoveryNotice({issue,language="en"}:{issue:LocalRecoveryIssue|null;language?:"en"|"vi"}){
 if(!issue)return null;
 return <div className="bgh-local-recovery-notice"><RoomNotice language={language}>{copy[language][issue]}</RoomNotice></div>;
}
