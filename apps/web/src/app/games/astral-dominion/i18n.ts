import type { Energy } from "./engine";

export type Language = "en" | "vi";
export const LANGUAGE_KEY = "gemstone-dynasty-language";
export function loadLanguage():Language {
 try{return localStorage.getItem(LANGUAGE_KEY)==="vi"?"vi":"en";}catch{return "en";}
}
export const GEM_LABELS:Record<Language,Record<Energy,string>>={
 en:{diamond:"Diamond",ruby:"Ruby",sapphire:"Sapphire",emerald:"Emerald",onyx:"Onyx",gold:"Gold"},
 vi:{diamond:"Kim cương",ruby:"Hồng ngọc",sapphire:"Lam ngọc",emerald:"Lục bảo",onyx:"Onyx",gold:"Vàng"}
};
export const labels={
 en:{
  library:"Game library",rules:"How to play",rulesTitle:"Quick guide",local:"Local game",players:"Players",player:"Player",start:"Start game",round:"Round",finalRound:"Final round",complete:"Match complete",newMatch:"New match",endPrompt:"End this local match and return to setup?",shortcuts:"Board shortcuts",market:"Market",gems:"Gems",returnGems:"Return gems",reserved:"Reserved",nobles:"Nobles",discount:"Permanent discount",showPlayers:"Show all player details",hidePlayers:"Hide other player details",results:"Final results",stalemate:"No legal moves remain.",again:"Play again",marketTitle:"Development market",tier:"Tier",tiers:["Mines","Workshops","Trade Guilds"],emptyDeck:"Deck is empty",reservationLimit:"Reservation limit reached",reserveHidden:"Reserve the top hidden card",bank:"Gem bank",returnTokens:"Return tokens",inHand:"In hand",after:"After selection",selected:"Selected",clear:"Clear",confirmCollect:"Confirm collection",confirmReturn:"Confirm return",pass:"Pass",chooseNoble:"Welcome noble",reservedTitle:"Your reserved developments",emptyReserved:"No reserved developments.",purchasedTitle:"Your purchased developments",emptyPurchased:"No purchased developments.",events:"Recent events",development:"development",close:"Close",purchase:"Purchase",reserve:"Reserve",pay:"Gems to spend",required:"Gems required",free:"Free",inspect:"Inspect",affordable:"available to buy",select:"Select",remove:"Remove",actionError:"That action is no longer available.",returnError:"Select the required number of tokens.",
  rulesSteps:["1. Collect gems","2. Purchase","3. Reserve","4. End your turn","5. Win the game"],
  onlineTip:"Create or join a room using its code. Only the current player can act. If disconnected, return within 60 seconds to keep your seat.",
  rulesText:[
   "Collect three different gems (fewer if fewer colors are available), or two matching gems if at least four of that color are in the bank. Select tokens, then confirm.",
   "Tap a face-up or reserved card, check the cost and select Purchase. Each purchased card grants a permanent discount of one gem of its bonus color, plus any printed VP.",
   "Reserve a face-up card or tap a face-down deck. Receive one Gold if available (substitutes for any color). Keep up to three reserved cards; Gold cannot be collected directly.",
   "Choose just one main action. You may exceed ten tokens during it, but must return extras, including Gold if desired. Qualifying nobles give their printed VP; if several qualify, choose one.",
   "15 VP triggers the final round. Highest VP wins, then fewest purchased cards; exact ties share rank. A full cycle of forced passes also ends the match."
  ]
 },
 vi:{
  library:"Thư viện game",rules:"Cách chơi",rulesTitle:"Hướng dẫn nhanh",local:"Chơi tại máy",players:"Người chơi",player:"Người chơi",start:"Bắt đầu",round:"Vòng",finalRound:"Vòng cuối",complete:"Kết thúc ván",newMatch:"Ván mới",endPrompt:"Kết thúc ván hiện tại và quay lại thiết lập?",shortcuts:"Điều hướng bàn chơi",market:"Chợ",gems:"Đá quý",returnGems:"Trả đá",reserved:"Đặt trước",nobles:"Quý tộc",discount:"Giảm giá vĩnh viễn",showPlayers:"Xem chi tiết mọi người chơi",hidePlayers:"Ẩn chi tiết người chơi khác",results:"Kết quả",stalemate:"Không còn nước đi hợp lệ.",again:"Chơi lại",marketTitle:"Chợ thẻ phát triển",tier:"Cấp",tiers:["Khu mỏ","Xưởng chế tác","Hội thương mại"],emptyDeck:"Hết thẻ",reservationLimit:"Đã đạt giới hạn đặt trước",reserveHidden:"Đặt trước thẻ úp trên cùng",bank:"Kho đá quý",returnTokens:"Trả đá quý",inHand:"Trên tay",after:"Sau khi chọn",selected:"Đã chọn",clear:"Xóa",confirmCollect:"Xác nhận lấy",confirmReturn:"Xác nhận trả",pass:"Bỏ lượt",chooseNoble:"Đón quý tộc",reservedTitle:"Thẻ đã đặt trước",emptyReserved:"Chưa đặt trước thẻ.",purchasedTitle:"Thẻ đã mua",emptyPurchased:"Chưa mua thẻ.",events:"Nhật ký",development:"thẻ phát triển",close:"Đóng",purchase:"Mua",reserve:"Đặt trước",pay:"Chi phí phải trả",required:"Chi phí cần có",free:"Miễn phí",inspect:"Xem",affordable:"có thể mua",select:"Chọn",remove:"Bỏ",actionError:"Hành động không còn hợp lệ.",returnError:"Chọn đủ số đá cần trả.",
  rulesSteps:["1. Lấy đá quý","2. Mua thẻ","3. Đặt trước","4. Kết thúc lượt","5. Chiến thắng"],
  onlineTip:"Tạo phòng hoặc tham gia bằng mã phòng. Chỉ người đến lượt được thao tác. Nếu mất mạng, kết nối lại trong 60 giây để giữ chỗ.",
  rulesText:[
   "Lấy ba đá khác màu (ít hơn nếu kho không đủ màu), hoặc hai đá cùng màu nếu kho còn ít nhất bốn viên màu đó. Chọn rồi xác nhận.",
   "Nhấn thẻ ngửa hoặc thẻ đã đặt trước, xem chi phí rồi chọn Mua. Mỗi thẻ đã mua giảm vĩnh viễn một đá cùng màu thưởng và cộng VP ghi trên thẻ.",
   "Đặt trước thẻ ngửa hoặc nhấn bộ thẻ úp. Nhận một Vàng nếu còn (thay thế bất kỳ màu đá). Giữ tối đa ba thẻ đặt trước; không lấy Vàng trực tiếp.",
   "Mỗi lượt chỉ thực hiện một hành động chính. Có thể vượt 10 token trong lượt nhưng phải trả phần dư, kể cả Vàng nếu muốn. Quý tộc đủ điều kiện cho điểm ghi trên thẻ; nếu có nhiều, chọn một.",
   "Đạt 15 VP kích hoạt vòng cuối, mọi người có số lượt bằng nhau. VP cao nhất thắng, rồi xét ít thẻ đã mua nhất; vẫn bằng thì đồng hạng. Nếu tất cả buộc phải bỏ lượt liên tiếp, ván kết thúc."
  ]
 }
};
export function turnLabel(lang:Language,name:string){return lang==="vi"?"Lượt: "+name:name+"’s turn";}
export function handLabel(lang:Language,n:number,limit:number){return lang==="vi"?`${n} / ${limit} token (cả Vàng)`:`${n} / ${limit} tokens (incl. Gold)`;}
export function returnLabel(lang:Language,n:number){return lang==="vi"?`Trả ${n} token`:`Return ${n} token${n===1?"":"s"}`;}
export function countsLabel(lang:Language,b:number,r:number,n:number){return lang==="vi"?`Mua ${b} · Đặt trước ${r} · Quý tộc ${n}`:`${b} purchased · ${r} reserved · ${n} nobles`;}
export function deckLabel(lang:Language,n:number){return lang==="vi"?`Còn ${n} thẻ`:`${n} in deck`;}
export function hiddenLabel(lang:Language,tier:number){return lang==="vi"?`Đặt trước thẻ úp cấp ${tier}`:`Reserve face-down tier ${tier}`;}
export function detailLabel(lang:Language,tier:number){return lang==="vi"?`Thẻ phát triển cấp ${tier}`:`Tier ${tier} development`;}
/** The engine retains its original log format. Translate only known event phrases;
 * names are preserved verbatim and unrecognized entries are never rewritten. */
export function eventLabel(lang:Language,entry:string,names:readonly string[]){
 if(lang==="en")return entry;
 if(entry==="The jewel market is open.")return "Chợ đá quý đã mở.";
 const name=[...names].sort((a,b)=>b.length-a.length).find(n=>entry.startsWith(n+" ")&&/^(collected |reserved |returned |passed$|purchased |attracted )/.test(entry.slice(n.length+1)));
 if(!name)return entry;
 const action=entry.slice(name.length+1);
 const simple:Record<string,string>={"collected gemstones":"lấy đá quý","collected two matching gemstones":"lấy hai đá cùng màu","reserved a development and received gold":"đặt trước thẻ và nhận Vàng","reserved a development":"đặt trước thẻ","returned a token":"trả một token","passed":"bỏ lượt"};
 if(simple[action])return name+" "+simple[action];
 const hidden=action.match(/^reserved a face-down tier ([1-3]) development( and received gold)?$/);
 if(hidden)return name+" đặt trước thẻ úp cấp "+hidden[1]+(hidden[2]?" và nhận Vàng":"");
 if(action.startsWith("purchased "))return name+" mua "+action.slice(10);
 if(action.startsWith("attracted "))return name+" đón "+action.slice(10);
 return entry;
}
