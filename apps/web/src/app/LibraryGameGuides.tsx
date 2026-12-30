import {useRef,useState,type ReactNode} from "react";
import {loadLanguage,GEM_LABELS,type Language} from "./games/astral-dominion/i18n";
import {TileArt} from "./games/mosaic/TileArt";
import type {Tile} from "./games/mosaic/engine";
import diamond from "./games/astral-dominion/gems/diamond.webp";
import sapphire from "./games/astral-dominion/gems/sapphire.webp";
import emerald from "./games/astral-dominion/gems/emerald.webp";
import ruby from "./games/astral-dominion/gems/ruby.webp";
import onyx from "./games/astral-dominion/gems/onyx.webp";
import gold from "./games/astral-dominion/gems/gold.webp";

type Rule=[string,string,string];
type GuideKind="gemstone"|"mosaic";
const gems={diamond,sapphire,emerald,ruby,onyx,gold};
type GemColor=keyof typeof gems;
const guides:Record<GuideKind,Record<Language,Rule[]>>={
 gemstone:{
 en:[
 ["Goal & setup","Build your collection and reach 15 VP.","2–4 players compete for developments across three tiers. Each purchased card gives a permanent gem bonus; some also give victory points."],
 ["Collect gems","Choose gems one at a time, then confirm.","Take 3 different colours (fewer only if fewer are available), or 2 of one colour if at least 4 of that colour are in the bank before taking. Gold cannot be collected directly."],
 ["Purchase a development","Pay its cost after permanent discounts.","Buy a face-up or reserved card. Each matching permanent bonus reduces the cost by one; Gold substitutes for missing gems. You keep the purchased bonus for future turns."],
 ["Reserve a card","Reserve a face-up card or the top card of a deck.","Keep up to 3 reserved cards. Receive 1 Gold if available. Reserving uses your turn; purchase the card on a later turn."],
 ["Finish your turn","Keep at most 10 tokens, including Gold.","Take just one main action each turn. You may collect or reserve while at the limit, but must return excess tokens (including Gold if desired) before ending the turn. Nobles grant 3 VP when your permanent bonuses meet their requirements; choose one if several qualify."],
 ["Win the game","Reaching 15 VP triggers the final round.","Finish the round so everyone has had equal turns. Highest VP wins; ties favour fewer purchased developments. Exact ties share victory. A match also ends if everyone must pass."]
 ],
 vi:[
 ["Mục tiêu & chuẩn bị","Xây dựng bộ thẻ và đạt 15 VP.","2–4 người chơi cạnh tranh mua thẻ phát triển ở 3 cấp. Mỗi thẻ đã mua cho một loại đá thưởng vĩnh viễn; một số thẻ còn cho điểm chiến thắng."],
 ["Lấy đá quý","Chọn từng viên đá rồi xác nhận.","Lấy 3 màu khác nhau (ít hơn nếu kho không đủ màu), hoặc 2 viên cùng màu nếu kho có ít nhất 4 viên màu đó trước khi lấy. Không lấy Vàng trực tiếp."],
 ["Mua thẻ phát triển","Trả chi phí sau khi trừ đá thưởng.","Mua thẻ đang mở hoặc đã đặt trước. Mỗi đá thưởng cùng màu giảm một đơn vị chi phí; Vàng thay thế đá còn thiếu. Đá thưởng được giữ cho các lượt sau."],
 ["Đặt trước thẻ","Chọn thẻ mở hoặc thẻ trên cùng của chồng úp.","Giữ tối đa 3 thẻ đặt trước. Nhận 1 Vàng nếu kho còn. Đặt trước tốn một lượt; có thể mua thẻ đó ở lượt sau."],
 ["Kết thúc lượt","Giữ tối đa 10 token, tính cả Vàng.","Mỗi lượt chỉ thực hiện một hành động chính. Có thể lấy đá hoặc đặt trước khi đầy tay, nhưng phải trả token thừa (kể cả Vàng nếu muốn) trước khi kết thúc lượt. Quý tộc cho 3 VP khi đủ đá thưởng vĩnh viễn; chọn một nếu đủ điều kiện nhiều quý tộc."],
 ["Chiến thắng","Đạt 15 VP sẽ kích hoạt vòng cuối.","Chơi hết vòng để mọi người có số lượt bằng nhau. Ai nhiều VP nhất thắng; nếu hòa, người mua ít thẻ phát triển hơn thắng. Hòa hoàn toàn thì đồng hạng. Ván cũng kết thúc nếu mọi người đều buộc bỏ lượt."]
 ]},
 mosaic:{
 en:[
 ["Goal & setup","Decorate your 5×5 wall and earn the most points.","For 2–4 players, set out 5, 7 or 9 factories respectively. Each factory receives 4 tiles; the five colours each have 20 tiles in the supply."],
 ["Draft tiles","Take all tiles of one colour from one source.","Choose a factory or the centre. Leftovers from a factory go to the centre. The first player to draft from the centre takes the first-player marker into their floor line and starts the next round."],
 ["Fill a pattern line","Place all drafted tiles in one line.","Lines hold 1–5 tiles. A line must be empty or contain the same colour, have space, and its corresponding wall row must not already contain that colour. Excess tiles go to the floor; you may also send all drafted tiles there."],
 ["Build & score","When all available tiles are drafted, score the round.","Move one tile from each completed pattern line to its matching wall square and discard the remaining tiles in that line. Incomplete lines stay. An isolated tile scores 1; otherwise count contiguous horizontal and vertical tiles, including the new tile in each applicable direction."],
 ["Floor penalties","Avoid overflow and the first-player penalty.","The seven floor slots deduct 1, 1, 2, 2, 2, 3, 3 points. Beyond seven, extra tiles are discarded. Your score cannot fall below zero. Clear the floor after scoring and refill the factories."],
 ["End & final bonuses","The game ends after a round when someone completes a horizontal wall row, or no tiles can refill the factories.","Add 2 per full row, 7 per full column and 10 per complete colour set. The highest total wins; ties favour more complete horizontal rows. Exact ties share victory."]
 ],
 vi:[
 ["Mục tiêu & chuẩn bị","Trang trí tường 5×5 và giành nhiều điểm nhất.","Với 2–4 người chơi, sử dụng lần lượt 5, 7 hoặc 9 xưởng. Mỗi xưởng có 4 viên gạch; kho có 20 viên cho mỗi màu trong 5 màu."],
 ["Lấy gạch","Lấy tất cả gạch cùng một màu từ một nguồn.","Chọn một xưởng hoặc khu trung tâm. Gạch còn lại trong xưởng chuyển vào trung tâm. Người đầu tiên lấy từ trung tâm nhận dấu đi trước vào hàng phạt và bắt đầu vòng sau."],
 ["Xếp hàng mẫu","Đặt toàn bộ gạch vừa lấy vào một hàng mẫu.","Các hàng chứa 1–5 viên. Hàng phải trống hoặc cùng màu, còn chỗ và hàng tường tương ứng chưa có màu đó. Gạch thừa vào hàng phạt; cũng có thể đưa toàn bộ gạch vừa lấy vào đó."],
 ["Lát tường & tính điểm","Khi hết gạch có thể lấy, tiến hành tính điểm vòng.","Từ mỗi hàng mẫu đầy, chuyển một viên vào ô cùng màu trên tường, bỏ các viên còn lại. Hàng chưa đầy được giữ lại. Viên đứng riêng cho 1 điểm; nếu liền kề, cộng số viên liền nhau theo hàng ngang và cột dọc, tính viên mới ở mỗi hướng hợp lệ."],
 ["Điểm phạt","Tránh gạch thừa và điểm phạt dấu đi trước.","Bảy ô phạt lần lượt trừ 1, 1, 2, 2, 2, 3, 3 điểm. Gạch vượt 7 ô bị bỏ. Điểm không thấp hơn 0. Dọn hàng phạt sau khi tính điểm và bổ sung gạch vào các xưởng."],
 ["Kết thúc & điểm thưởng","Ván kết thúc sau vòng có người hoàn thành một hàng ngang trên tường, hoặc không còn gạch để bổ sung xưởng.","Cộng 2 điểm mỗi hàng ngang đầy, 7 điểm mỗi cột đầy, 10 điểm mỗi bộ đủ 5 viên cùng màu. Ai nhiều điểm nhất thắng; nếu hòa, xét số hàng ngang hoàn chỉnh. Hòa hoàn toàn thì đồng hạng."]
 ]}};
function GemStrip({colors,lang}:{colors:GemColor[];lang:Language}){return <span className="bgh-guide-gems">{colors.map((color,i)=><img key={i} src={gems[color]} alt={GEM_LABELS[lang][color]} />)}</span>}
function Tiles({colors}:{colors:(Tile|"first")[]}){return <span className="bgh-guide-tiles">{colors.map((color,i)=><TileArt key={i} color={color}/>)}</span>}
function Chip({children}:{children:ReactNode}){return <span className="bgh-guide-chip">{children}</span>}
function Illustration({kind,index,lang}:{kind:GuideKind;index:number;lang:Language}){
 const vi=lang==="vi";
 const gem=(...colors:GemColor[])=><GemStrip colors={colors} lang={lang}/>;
 if(kind==="gemstone")return <div className="bgh-guide-example">
 {index===0?<><Chip>2–4 {vi?"người":"players"}</Chip><Chip>15 VP</Chip></>:index===1?<>{gem("diamond","sapphire","emerald")}<span>{vi?"hoặc":"or"}</span>{gem("ruby","ruby")}</>:index===2?<>{gem("sapphire","sapphire","sapphire")}<span>−</span>{gem("sapphire")}<span>→</span>{gem("sapphire","sapphire")}</>:index===3?<><span className="bgh-guide-deck">II</span><span>→</span><Chip>{vi?"Đặt trước":"Reserve"}</Chip><span>+</span>{gem("gold")}</>:index===4?<><Chip>10 / 10</Chip><span>·</span><Chip>{vi?"Quý tộc":"Noble"} +3 VP</Chip></>:<><Chip>15 VP</Chip><span>→</span><Chip>{vi?"Vòng cuối":"Final round"}</Chip></>}
 </div>;
 return <div className="bgh-guide-example">
 {index===0?<><Chip>2 / 3 / 4 {vi?"người":"players"}</Chip><Chip>5 / 7 / 9 {vi?"xưởng":"factories"}</Chip></>:index===1?<><Tiles colors={["blue","red","blue","yellow"]}/><span>→</span><Tiles colors={["blue","blue"]}/></>:index===2?<><Tiles colors={["red","red"]}/><span>+</span><Tiles colors={["red"]}/><span>→</span><Tiles colors={["red","red","red"]}/></>:index===3?<><div className="bgh-guide-cross"><span/><TileArt color="red"/><span/><TileArt color="blue"/><TileArt color="yellow"/><TileArt color="black"/></div><Chip>3 + 2 = 5</Chip></>:index===4?<><Tiles colors={["first","red","blue"]}/><Chip>−1 −1 −2 = −4</Chip></>:<><Chip>{vi?"Hàng":"Row"} +2</Chip><Chip>{vi?"Cột":"Column"} +7</Chip><Chip>{vi?"Màu":"Colour"} +10</Chip></>}
 </div>;
}
export function LibraryQuickStart({kind}:{kind:GuideKind}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [lang,setLang]=useState<Language>(loadLanguage);
 const vi=lang==="vi",name=kind==="gemstone"?"GEMSTONE DYNASTY":"MOSAIC",id=kind+"-how-to-play";
 return <><button className="bgh-rules-link" type="button" aria-haspopup="dialog" aria-controls={id} onClick={()=>dialog.current?.showModal()}>How to play</button>
 <dialog ref={dialog} className="bgh-rules bgh-library-guide" id={id} lang={lang} aria-labelledby={id+"-title"} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
 <header className="bgh-rules-header"><div><p className="bgh-eyebrow">{vi?"HƯỚNG DẪN NHANH":"QUICK START"} · {name}</p><h2 id={id+"-title"}>{vi?"Cách chơi":"How to play"}</h2></div><div className="bgh-guide-controls"><div className="bgh-guide-language" aria-label="Language"><button type="button" lang="en" aria-label="English" aria-pressed={!vi} onClick={()=>setLang("en")}>EN</button><button type="button" lang="vi" aria-label="Tiếng Việt" aria-pressed={vi} onClick={()=>setLang("vi")}>VI</button></div><button className="bgh-rules-close" onClick={()=>dialog.current?.close()}>{vi?"Đóng":"Close"}</button></div></header>
 <div className="bgh-rules-body"><div className="bgh-rules-grid">{guides[kind][lang].map(([title,summary,detail],i)=><article className="bgh-rule" key={i}><header className="bgh-rule-heading"><span className="bgh-rule-number">0{i+1}</span><div className="bgh-rule-copy"><h3>{title}</h3><p>{summary}</p></div></header><div className="bgh-rule-detail"><div className="bgh-rule-visual"><Illustration kind={kind} index={i} lang={lang}/></div><p>{detail}</p></div></article>)}</div>{kind==="gemstone"&&<p className="bgh-rules-tip">{vi?"Online: tạo hoặc tham gia bằng mã phòng. Chỉ người đến lượt được thao tác; nếu mất kết nối, hãy kết nối lại trong 60 giây.":"Online: create or join with a room code. Only the active player can act; if disconnected, reconnect within 60 seconds."}</p>}</div></dialog></>;
}
