import type { Energy, Structure, Guardian } from "./engine";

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
  library:"Game library",local:"Local game",players:"Players",player:"Player",start:"Start game",round:"Round",finalRound:"Final round",complete:"Match complete",newMatch:"New match",endPrompt:"End this local match and return to setup?",shortcuts:"Board shortcuts",market:"Market",gems:"Gems",returnGems:"Return gems",reserved:"Reserved",nobles:"Nobles",discount:"Permanent discount",showPlayers:"Show all player details",hidePlayers:"Hide other player details",results:"Final results",stalemate:"No legal moves remain.",again:"Play again",marketTitle:"Development market",tier:"Tier",tiers:["Mines","Workshops","Trade Guilds"],emptyDeck:"Deck is empty",reservationLimit:"Reservation limit reached",reserveHidden:"Reserve the top hidden card",bank:"Gem bank",returnTokens:"Return gems",inHand:"In hand",after:"After selection",selected:"Selected",clear:"Clear",confirmCollect:"Confirm collection",confirmReturn:"Confirm return",pass:"Pass",chooseNoble:"Welcome noble",reservedTitle:"Your reserved developments",emptyReserved:"No reserved developments.",purchasedTitle:"Your purchased developments",emptyPurchased:"No purchased developments.",events:"Recent events",development:"development",close:"Close",purchase:"Purchase",reserve:"Reserve",pay:"Gems to spend",required:"Gems required",free:"Free",inspect:"Inspect",affordable:"available to buy",select:"Select",remove:"Remove",actionError:"That action is no longer available.",returnError:"Select the required number of gems.",
 },
 vi:{
  library:"Thư viện game",local:"Chơi tại máy",players:"Người chơi",player:"Người chơi",start:"Bắt đầu",round:"Vòng",finalRound:"Vòng cuối",complete:"Kết thúc ván",newMatch:"Ván mới",endPrompt:"Kết thúc ván hiện tại và quay lại thiết lập?",shortcuts:"Điều hướng bàn chơi",market:"Chợ",gems:"Đá quý",returnGems:"Trả đá",reserved:"Đặt trước",nobles:"Quý tộc",discount:"Giảm giá vĩnh viễn",showPlayers:"Xem chi tiết mọi người chơi",hidePlayers:"Ẩn chi tiết người chơi khác",results:"Kết quả",stalemate:"Không còn nước đi hợp lệ.",again:"Chơi lại",marketTitle:"Chợ thẻ phát triển",tier:"Cấp",tiers:["Khu mỏ","Xưởng chế tác","Hội thương mại"],emptyDeck:"Hết thẻ",reservationLimit:"Đã đạt giới hạn đặt trước",reserveHidden:"Đặt trước thẻ úp trên cùng",bank:"Kho đá quý",returnTokens:"Trả đá quý",inHand:"Trên tay",after:"Sau khi chọn",selected:"Đã chọn",clear:"Xóa",confirmCollect:"Xác nhận lấy",confirmReturn:"Xác nhận trả",pass:"Bỏ lượt",chooseNoble:"Đón quý tộc",reservedTitle:"Thẻ đã đặt trước",emptyReserved:"Chưa đặt trước thẻ.",purchasedTitle:"Thẻ đã mua",emptyPurchased:"Chưa mua thẻ.",events:"Nhật ký",development:"thẻ phát triển",close:"Đóng",purchase:"Mua",reserve:"Đặt trước",pay:"Chi phí phải trả",required:"Chi phí cần có",free:"Miễn phí",inspect:"Xem",affordable:"có thể mua",select:"Chọn",remove:"Bỏ",actionError:"Hành động không còn hợp lệ.",returnError:"Chọn đủ số đá cần trả.",
 }
};
export function turnLabel(lang:Language,name:string){return lang==="vi"?"Lượt: "+name:name+"’s turn";}
export function handLabel(lang:Language,n:number,limit:number){return lang==="vi"?`${n} / ${limit} đá quý`:`${n} / ${limit} gems`;}
export function returnLabel(lang:Language,n:number){return lang==="vi"?`Trả ${n} đá quý`:`Return ${n} gem${n===1?"":"s"}`;}
export function countsLabel(lang:Language,b:number,r:number,n:number){return lang==="vi"?`Mua ${b} · Đặt trước ${r} · Quý tộc ${n}`:`${b} purchased · ${r} reserved · ${n} nobles`;}
export function deckLabel(lang:Language,n:number){return lang==="vi"?`Còn ${n} thẻ`:`${n} in deck`;}
export function hiddenLabel(lang:Language,tier:number){return lang==="vi"?`Đặt trước thẻ úp cấp ${tier}`:`Reserve face-down tier ${tier}`;}
export function detailLabel(lang:Language,tier:number){return lang==="vi"?`Thẻ phát triển cấp ${tier}`:`Tier ${tier} development`;}
export function developmentLabel(lang:Language,card:Pick<Structure,"tier"|"bonus"|"points">){
 return `${labels[lang].tier} ${card.tier} · ${GEM_LABELS[lang][card.bonus]} · ${card.points} VP`;
}
export function nobleLabel(lang:Language,noble:Guardian){
 return [lang==="vi"?"Quý tộc":"Noble",noble.points+" VP",...Object.entries(noble.cost).filter(([,n])=>n>0).map(([color,n])=>n+" "+GEM_LABELS[lang][color as Energy])].join(" · ");
}
/** Present public events without exposing legacy card or noble names. */
export function eventLabel(lang:Language,entry:string,names:readonly string[],cards:readonly Structure[]=[],nobles:readonly Guardian[]=[]){
 const vi=lang==="vi";
 if(entry==="The jewel market is open.")return vi?"Chợ đá quý đã mở.":entry;
 const name=[...names].sort((a,b)=>b.length-a.length).find(n=>entry.startsWith(n+" ")&&/^(collected |reserved |returned |passed$|purchased |attracted )/.test(entry.slice(n.length+1)));
 if(!name){
  const legacy=entry.match(/^(.+?) (purchased|attracted) (.+)$/);
  if(legacy)return eventLabel(lang,entry,[legacy[1]],cards,nobles);
  return entry;
 }
 const action=entry.slice(name.length+1);
 if(action.startsWith("purchased ")){
  const card=cards.find(c=>c.name===action.slice(10));
  return name+(vi?" mua thẻ":" purchased a card")+(card?" · "+developmentLabel(lang,card):"");
 }
 if(action.startsWith("attracted ")){
  const noble=nobles.find(n=>n.name===action.slice(10));
  return name+(vi?" đón quý tộc":" welcomed a noble")+(noble?" · +"+noble.points+" VP":"");
 }
 if(!vi)return action==="returned a token"?name+" returned a gem":entry;
 const simple:Record<string,string>={"collected gemstones":"lấy đá quý","collected two matching gemstones":"lấy hai đá cùng màu","reserved a development and received gold":"đặt trước thẻ và nhận Vàng","reserved a development":"đặt trước thẻ","returned a token":"trả một đá quý","passed":"bỏ lượt"};
 if(simple[action])return name+" "+simple[action];
 const hidden=action.match(/^reserved a face-down tier ([1-3]) development( and received gold)?$/);
 if(hidden)return name+" đặt trước thẻ úp cấp "+hidden[1]+(hidden[2]?" và nhận Vàng":"");
 return entry;
}
