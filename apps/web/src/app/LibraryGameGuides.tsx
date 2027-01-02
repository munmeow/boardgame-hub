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

import {guides,type GuideKind} from "./libraryGuideContent";
import {GuideTrigger,guideDialogId} from "./ui/GuideTrigger";
const gems={diamond,sapphire,emerald,ruby,onyx,gold};
type GemColor=keyof typeof gems;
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
export function LibraryQuickStart({kind,toolbar=false}:{kind:GuideKind;toolbar?:boolean}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [lang,setLang]=useState<Language>(loadLanguage);
 const vi=lang==="vi",name=kind==="gemstone"?"GEMSTONE DYNASTY":"MOSAIC",id=guideDialogId(kind+"-how-to-play",toolbar);
 return <><GuideTrigger toolbar={toolbar} dialogId={id} onOpen={()=>dialog.current?.showModal()}/>
 <dialog ref={dialog} className="bgh-rules bgh-library-guide" id={id} lang={lang} aria-labelledby={id+"-title"} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
 <header className="bgh-rules-header"><div><p className="bgh-eyebrow">{vi?"HƯỚNG DẪN NHANH":"QUICK START"} · {name}</p><h2 id={id+"-title"}>{vi?"Cách chơi":"How to play"}</h2></div><div className="bgh-guide-controls"><div className="bgh-guide-language" aria-label="Language"><button type="button" lang="en" aria-label="English" aria-pressed={!vi} onClick={()=>setLang("en")}>EN</button><button type="button" lang="vi" aria-label="Tiếng Việt" aria-pressed={vi} onClick={()=>setLang("vi")}>VI</button></div><button className="bgh-rules-close" onClick={()=>dialog.current?.close()}>{vi?"Đóng":"Close"}</button></div></header>
 <div className="bgh-rules-body"><div className="bgh-rules-grid">{guides[kind][lang].map(([title,summary,detail],i)=><article className="bgh-rule" key={i}><header className="bgh-rule-heading"><span className="bgh-rule-number">0{i+1}</span><div className="bgh-rule-copy"><h3>{title}</h3><p>{summary}</p></div></header><div className="bgh-rule-detail"><div className="bgh-rule-visual"><Illustration kind={kind} index={i} lang={lang}/></div><p>{detail}</p></div></article>)}</div>{kind==="gemstone"&&<p className="bgh-rules-tip">{vi?"Online: tạo hoặc tham gia bằng mã phòng. Chỉ người đến lượt được thao tác; nếu mất kết nối, hãy kết nối lại trong 60 giây.":"Online: create or join with a room code. Only the active player can act; if disconnected, reconnect within 60 seconds."}</p>}</div></dialog></>;
}
