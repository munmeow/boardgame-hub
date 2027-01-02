import {useRef,useState,type ReactNode} from "react";
import type {GameId} from "@boardgame-hub/game-core";
import {calculateMovement} from "@boardgame-hub/abyss-relay/engine/movement";
import {TREASURE_LEVELS} from "@boardgame-hub/abyss-relay/rules/constants";
import {CardFace,CardBack,TrophyCard,WorldEndCard} from "./games/salt-pepper-lime/GeometricCards";
import {MoonOnlineGuide} from "./games/the-last-moon/OnlineGuide";
import {LibraryQuickStart} from "./LibraryGameGuides";
import {GuideTrigger,guideDialogId,GuideLanguageSwitch} from "./ui/GuideTrigger";

const GUIDE = [
  { title: "Check oxygen", summary: "Manage the shared oxygen supply.", detail: "Every dive starts with 25 shared oxygen. At the beginning of each diver's turn, subtract one oxygen per carried treasure bundle. With three cargo, 25 becomes 22. Carrying nothing costs no oxygen." },
  { title: "Choose your direction", summary: "Explore deeper or turn back once.", detail: "Choose your direction before rolling. Once you turn toward the submarine, you cannot turn outward again during that dive." },
  { title: "Roll and move", summary: "Roll two dice and subtract cargo.", detail: "Each die has values from 1 to 3. Subtract your cargo count from the sum, with a minimum movement of zero. Skip occupied spaces without counting them." },
  { title: "Collect or drop relics", summary: "Balance treasure value and cargo weight.", detail: "After moving, you may pick up the treasure bundle on your space, drop one carried bundle on an empty space, or skip." },
  { title: "Return safely", summary: "Get back before the dive ends.", detail: "When shared oxygen reaches zero or less, the current diver completes their turn. Returned divers secure their treasure; stranded divers lose the cargo they are carrying. Lost treasure becomes stacks for later dives." },
  { title: "Win after three dives", summary: "Recover the highest total treasure value.", detail: "Add the values of your safely recovered relics across all three dives. The highest total score wins." },
];
const GUIDE_VI = [
  {
    "title": "Kiểm tra oxy",
    "summary": "Quản lý lượng oxy chung.",
    "detail": "Mỗi chuyến lặn bắt đầu với 25 oxy chung. Đầu lượt mỗi thợ lặn, trừ 1 oxy cho mỗi bó kho báu đang mang. Mang 3 bó thì 25 còn 22. Không mang kho báu thì không tốn oxy."
  },
  {
    "title": "Chọn hướng di chuyển",
    "summary": "Đi sâu hơn hoặc quay về một lần.",
    "detail": "Chọn hướng trước khi gieo xúc xắc. Sau khi quay về phía tàu ngầm, bạn không thể lại đi ra xa trong chuyến lặn đó."
  },
  {
    "title": "Gieo xúc xắc và di chuyển",
    "summary": "Gieo hai xúc xắc rồi trừ số bó đang mang.",
    "detail": "Mỗi xúc xắc có giá trị từ 1 đến 3. Lấy tổng trừ số bó kho báu đang mang; số bước tối thiểu bằng 0. Bỏ qua ô đã có người đứng mà không tính bước."
  },
  {
    "title": "Nhặt hoặc bỏ kho báu",
    "summary": "Cân bằng giá trị kho báu và số bó mang theo.",
    "detail": "Sau khi di chuyển, bạn có thể nhặt bó kho báu tại ô đang đứng, bỏ một bó đang mang xuống ô trống hoặc bỏ qua."
  },
  {
    "title": "Trở về an toàn",
    "summary": "Về tàu trước khi chuyến lặn kết thúc.",
    "detail": "Khi oxy chung bằng 0 hoặc thấp hơn, thợ lặn hiện tại hoàn thành lượt. Người đã về tàu giữ được kho báu; người mắc kẹt mất kho báu đang mang. Kho báu bị mất sẽ thành các chồng dùng trong chuyến lặn sau."
  },
  {
    "title": "Chiến thắng sau ba chuyến lặn",
    "summary": "Thu hồi tổng giá trị kho báu cao nhất.",
    "detail": "Cộng giá trị kho báu đã đưa về an toàn qua cả ba chuyến lặn. Người có tổng điểm cao nhất chiến thắng."
  }
];
type GuideLanguage="en"|"vi";
function LegacyGuideHeader({id,name,language,onLanguage,onClose}:{id:string;name:string;language:GuideLanguage;onLanguage:(language:GuideLanguage)=>void;onClose:()=>void}){
 const vi=language==="vi";
 return <header className="bgh-rules-header"><div><p className="bgh-eyebrow">{vi?"HƯỚNG DẪN NHANH":"QUICK START"} · {name}</p><h2 id={id+"-title"}>{vi?"Cách chơi":"How to play"}</h2></div><div className="bgh-guide-controls"><GuideLanguageSwitch language={language} onChange={onLanguage}/><button type="button" className="bgh-rules-close" onClick={onClose}>{vi?"Đóng":"Close"}</button></div></header>;
}

function Relic({ level }: { level: number }) {
  return <svg className="bgh-relic" viewBox="0 0 40 40" aria-hidden="true"><polygon points={["20,2 38,36 2,36", "4,4 36,4 36,36 4,36", "20,2 38,15 31,38 9,38 2,15", "10,2 30,2 39,20 30,38 10,38 1,20"][level - 1]} fill={["#d6b78a", "#94a3b8", "#60a5fa", "#a78bfa"][level - 1]} /></svg>;
}

function MovementExample({vi}:{vi:boolean}) {
  const dice = [3, 2];
  const total = dice[0] + dice[1];
  return (
    <>
      <div className="bgh-visual-center">
        {dice.map((face, index) => (
          <div className="bgh-example-die" key={index}>
            {index > 0 && <span>+</span>}
            <svg className="bgh-die" viewBox="0 0 50 50" role="img" aria-label={String(face)}>
              <rect x="2" y="2" width="46" height="46" rx="9" fill="#f1f5f9" />
              <circle cx="14" cy="14" r="4" fill="#071827" />
              <circle cx="36" cy="36" r="4" fill="#071827" />
              {face === 3 && <circle cx="25" cy="25" r="4" fill="#071827" />}
            </svg>
          </div>
        ))}
        <strong>= {total} {vi?'tổng':'total'}</strong>
      </div>
      <ul className="bgh-move-examples" aria-label={vi?"Số bước theo số bó kho báu":"Movement by cargo count"}>
        {(vi?["Không mang bó nào","1 bó","2 bó"]:["No cargo", "1 cargo", "2 cargo"]).map((label, cargo) => (
          <li key={label}>
            <span>{label}</span>
            <strong>{total} − {cargo} = {calculateMovement(total, cargo)} {vi?'bước':'steps'}</strong>
          </li>
        ))}
      </ul>
    </>
  );
}

function GuideVisual({ step,vi }: { step: number;vi:boolean }) {
  switch (step) {
    case 0: return <><div className="bgh-visual-row"><span>{vi?'Đầu chuyến lặn':'Start of dive'}</span><strong>25 / 25</strong></div><div className="bgh-oxygen-bar"><span style={{ width: "100%" }} /></div><div className="bgh-visual-center">{[1, 2, 3].map(level => <Relic key={level} level={level} />)}<strong>{vi?'−3 oxy':'−3 oxygen'}</strong></div><div className="bgh-visual-row"><span>{vi?'Sau khi tiêu thụ oxy':'After breathing'}</span><strong>22 / 25</strong></div><div className="bgh-oxygen-bar"><span style={{ width: "88%" }} /></div></>;
    case 1: return <svg className="bgh-rule-svg" viewBox="0 0 300 100" role="img" aria-label={vi?"Đi ra xa tàu ngầm rồi quay về":"Explore away from the submarine, then return toward it"}><rect x="8" y="30" width="80" height="35" rx="17" fill="#eab308" /><rect x="35" y="19" width="28" height="15" rx="4" fill="#facc15" />{[28, 48, 68].map(x => <circle key={x} cx={x} cy="47" r="7" fill="#164e63" />)}<path d="M105 30 H280 l-10 -8 m10 8 -10 8" fill="none" stroke="#67e8f9" strokeWidth="3" /><path d="M280 76 H105 l10 -8 m-10 8 10 8" fill="none" stroke="#facc15" strokeWidth="3" /><text x="195" y="18" fill="#67e8f9" fontSize="12" textAnchor="middle">{vi?'Đi sâu':'Explore'}</text><text x="195" y="64" fill="#facc15" fontSize="12" textAnchor="middle">{vi?'Quay về':'Return'}</text></svg>;
    case 2: return <MovementExample vi={vi} />;
    case 3: return (
      <>
        <ul className="bgh-relic-values" aria-label={vi?"Điểm kho báu theo cấp":"Points per relic by level"}>
          {([1, 2, 3, 4] as const).map(level => {
            const { minValue, maxValue } = TREASURE_LEVELS[level];
            return (
              <li key={level}>
                <Relic level={level} />
                <div>
                  <div>{vi?'Cấp':'Level'} {level}</div>
                  <strong>{minValue}–{maxValue} {vi?'điểm':'pts'}</strong>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="bgh-relic-weight">
          {vi?<>Mỗi bó, kể cả chồng kho báu, được tính là <strong>1 bó mang theo</strong>. Mỗi bó tốn 1 oxy đầu lượt và trừ 1 bước khỏi tổng xúc xắc.</>:<>Each bundle, including a stack, counts as <strong>1 cargo</strong>. Each cargo costs 1 oxygen at the start of your turn and subtracts 1 step from your dice total.</>}
        </p>
      </>
    );
    case 4: return <div className="bgh-visual-row"><div className="bgh-score-chip"><strong style={{ color: "#4ade80" }}>{vi?'✓ Đã về tàu':'✓ Returned'}</strong>{vi?'Giữ được kho báu':'Relics secured'}</div><div className="bgh-score-chip"><strong style={{ color: "#fb7185" }}>{vi?'× Mắc kẹt':'× Stranded'}</strong>{vi?'Mất kho báu':'Cargo lost'}</div></div>;
    default: return <><div className="bgh-visual-row">{[8, 11, 14].map((score, i) => <div className="bgh-score-chip" key={i}>{vi?'Chuyến lặn':'Dive'} {i + 1}<strong>{score}</strong></div>)}</div><div className="bgh-visual-result">{vi?'Tổng điểm: 33':'Total score: 33'}</div></>;
  }
}

function SPLGuideVisual({step,vi}:{step:number;vi:boolean}) {
  const card=(number:number,flavor:'salt'|'pepper'|'lime')=><CardFace card={{id:'example-'+number+'-'+flavor,kind:'standard',number,flavor}}/>;
  const tile=(label:string,face:ReactNode)=><div className="bgh-spl-example-card">{face}<small>{label}</small></div>;
  switch(step){
    case 0:return <div className="bgh-spl-example">{tile(vi?'Mỗi người 6 lá':'6 cards each',<CardBack/>)}{tile(vi?'Ẩn trong chồng bài':'Hidden in deck',<WorldEndCard/>)}{tile(vi?'Có 3 cúp':'3 available',<TrophyCard/>)}</div>;
    case 1:return <div className="bgh-spl-example">{tile('2 Lime',card(2,'lime'))}<span aria-hidden="true">→</span>{tile('5 Lime',card(5,'lime'))}<span aria-hidden="true">→</span>{tile(vi?'Tuyên bố 8 Lime':'Declare 8 Lime',<CardBack/>)}</div>;
    case 2:return <><div className="bgh-spl-example">{tile(vi?'Tuyên bố: 5 Pepper':'Claim: 5 Pepper',<CardBack/>)}<span aria-hidden="true">→</span>{tile(vi?'Lật: 3 Pepper':'Reveal: 3 Pepper',card(3,'pepper'))}</div><p className="bgh-spl-example-note">{vi?'Thách thức số: thắng; thách thức vị: thua.':'Number challenge wins; flavor challenge loses.'}</p></>;
    case 3:return <div className="bgh-spl-example">{tile(vi?'Chỉ khớp số':'Number only',<CardFace card={{id:'example-any-number',kind:'any-number'}}/>)}{tile(vi?'Chỉ khớp vị':'Flavor only',<CardFace card={{id:'example-any-flavor',kind:'any-flavor'}}/>)}</div>;
    case 4:return <div className="bgh-spl-example">{tile(vi?'Lá cuối':'Last card',<CardBack/>)}<span aria-hidden="true">→</span>{tile(vi?'Cúp +10':'Trophy +10',<TrophyCard/>)}</div>;
    default:return <><div className="bgh-spl-example">{tile(vi?'Kết thúc trận':'End of game',<WorldEndCard/>)}{tile(vi?'Cúp +10':'Trophy +10',<TrophyCard/>)}</div><p className="bgh-spl-example-note">{vi?'12 lá thu được + 10 điểm cúp − 3 lá trên tay = 19 điểm':'12 captured + 10 trophy − 3 hand = 19 points'}</p></>;
  }
}

function SPLQuickStart({toolbar=false}:{toolbar?:boolean}) {
  const id=guideDialogId('spl-how-to-play',toolbar);
  const dialog = useRef<HTMLDialogElement>(null);
  const [language,setLanguage]=useState<GuideLanguage>("en");
  const vi=language==="vi";
  const rules = vi?[
  ["Chuẩn bị","Mỗi người nhận 6 lá bài.","Chơi với 2–6 người. Trong chồng bài rút có lá World’s End được giấu kín. Có 3 cúp."],
  ["Đánh hoặc rút bài","Đánh úp một lá và tuyên bố số cùng vị.","Bắt đầu chồng mới với số 1–3, vị bất kỳ. Tiếp tục cùng vị và số cao hơn. Sau 10, quay về 1–3. Bạn có thể nói dối, hoặc bỏ lượt và rút một lá."],
  ["Thách thức","Đối thủ phản hồi theo chiều kim đồng hồ.","Chọn Challenge rồi Number (số) hoặc Flavor (vị), hay chọn Allow (cho qua). Chỉ thuộc tính được chọn mới bị kiểm tra. Người thắng lấy chồng bài; người thua rút hai lá và bắt đầu chồng tiếp theo."],
  ["Lá đại diện","Mỗi lá đại diện chỉ khớp một thuộc tính.","Any Number khớp mọi số được tuyên bố nhưng không khớp vị. Any Flavor khớp mọi vị được tuyên bố nhưng không khớp số."],
  ["Cúp","Đánh hết bài trên tay để giành cúp.","Nếu lá cuối được cho qua hoặc bạn thắng thách thức của lá đó, nhận một cúp trị giá 10 điểm. Nếu trận tiếp tục, rút sáu lá mới. Hai cúp giúp thắng ngay."],
  ["Kết thúc và tính điểm","Đếm bài thu được và cúp.","Trận kết thúc khi World’s End lên đầu chồng bài rút, cả ba cúp được trao hoặc một người có hai cúp. Nếu không thắng ngay bằng hai cúp, tính 1 điểm mỗi lá thu được + 10 điểm mỗi cúp − số lá còn trên tay. Điểm cao nhất thắng; đồng điểm cùng thắng."]
 ]: [
    ['Setup', 'Each player receives 6 cards.', 'Play with 2–6 players. The draw pile contains a hidden World’s End card. Three trophies are available.'],
    ['Play or draw', 'Play one card face down and declare a number and flavor.', 'Start a new pile with 1–3 in any flavor. Continue with the same flavor and a higher number. After 10, return to 1–3. You may bluff, or pass and draw one card.'],
    ['Challenge', 'Opponents respond in clockwise order.', 'Choose Challenge and then Number or Flavor, or Allow. Only the chosen property is checked. The winner collects the pile; the loser draws two cards and starts the next pile.'],
    ['Wild cards', 'Each wild matches just one property.', 'Any Number matches any declared number but never the flavor. Any Flavor matches any declared flavor but never the number.'],
    ['Trophies', 'Empty your hand to earn a trophy.', 'If your last card is allowed or you win its challenge, gain a trophy worth 10 points. If the game continues, draw six new cards. Two trophies win immediately.'],
    ['End and score', 'Count collected cards and trophies.', 'The game ends when World’s End reaches the top of the draw pile, all three trophies are awarded, or a player earns two trophies. Otherwise score 1 per collected card + 10 per trophy − cards left in hand. Highest score wins; ties are shared.'],
  ];
  return <>
    <GuideTrigger toolbar={toolbar} dialogId={id} onOpen={()=>dialog.current?.showModal()}/>
    <dialog ref={dialog} className="bgh-rules bgh-spl-rules" id={id} lang={language} aria-labelledby={id+"-title"} onClick={event => {if(event.target === event.currentTarget) event.currentTarget.close();}}>
      <LegacyGuideHeader id={id} name="SALT, PEPPER, LIME" language={language} onLanguage={setLanguage} onClose={()=>dialog.current?.close()}/>
      <div className="bgh-rules-body"><div className="bgh-rules-grid">{rules.map(([title,summary,detail],index)=><article key={index} className="bgh-rule"><header className="bgh-rule-heading"><span className="bgh-rule-number">0{index+1}</span><div className="bgh-rule-copy"><h3>{title}</h3><p>{summary}</p></div></header><div className="bgh-spl-rule-detail"><div className="bgh-rule-visual"><SPLGuideVisual step={index} vi={vi}/></div><p>{detail}</p></div></article>)}</div><p className="bgh-rules-tip"><strong>{vi?'Mẹo:':'Tip:'}</strong> {vi?'Hãy tự ghi nhớ các lá và lời tuyên bố. Nhật ký hành động không ghi mặt bài hoặc lời tuyên bố.':'Remember the cards and claims yourself. The action log does not record card faces or declarations.'}</p></div>
    </dialog>
  </>;
}

function QuickStart({toolbar=false}:{toolbar?:boolean}) {
  const id=guideDialogId('how-to-play',toolbar);
  const dialog = useRef<HTMLDialogElement>(null);
  const [language,setLanguage]=useState<GuideLanguage>('en');
  const vi=language==='vi';
  return (
    <>
      <GuideTrigger toolbar={toolbar} dialogId={id} onOpen={()=>dialog.current?.showModal()}/>
      <dialog
        ref={dialog}
        className="bgh-rules"
        id={id}
        lang={language}
        aria-labelledby={id+"-title"}
        onClick={event => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <LegacyGuideHeader id={id} name="ABYSS RELAY" language={language} onLanguage={setLanguage} onClose={()=>dialog.current?.close()}/>
        <div className="bgh-rules-body">
          <div className="bgh-rules-grid">
            {(vi?GUIDE_VI:GUIDE).map((rule, index) => (
              <article key={index} className="bgh-rule">
                <header className="bgh-rule-heading">
                  <span className="bgh-rule-number">0{index + 1}</span>
                  <div className="bgh-rule-copy">
                    <h3>{rule.title}</h3>
                    <p>{rule.summary}</p>
                  </div>
                </header>
                <div className="bgh-rule-detail">
                  <div className="bgh-rule-visual"><GuideVisual step={index} vi={vi} /></div>
                  <p>{rule.detail}</p>
                </div>
              </article>
            ))}
          </div>
          <p className="bgh-rules-tip"><strong>{vi?'Mẹo:':'Tip:'}</strong> {vi?'Mang nhiều bó kho báu khiến bạn đi chậm hơn và tiêu thụ nhiều oxy hơn.':'More cargo means slower movement and greater oxygen consumption.'}</p>
        </div>
      </dialog>
    </>
  );
}

function RailQuickStart({toolbar=false}:{toolbar?:boolean}) {
 const id=guideDialogId('rail-how-to-play',toolbar);
 const dialog=useRef<HTMLDialogElement>(null);
 const [language,setLanguage]=useState<GuideLanguage>('en');
 const vi=language==='vi';
 const rules=vi?[
  ["Chuẩn bị","Bắt đầu với 45 toa tàu và 4 thẻ tàu.","Giữ ít nhất hai trong ba vé điểm đến ban đầu."],
  ["Rút thẻ tàu","Thu thập thẻ cùng màu.","Rút hai thẻ tàu hoặc một đầu máy ngửa. Không được chọn đầu máy ngửa ở lần rút thứ hai."],
  ["Chiếm tuyến đường","Dùng thẻ cùng màu để đặt tàu.","Trả một thẻ mỗi ô theo màu tuyến đường. Tuyến xám chấp nhận một màu bất kỳ; đầu máy có thể thay thẻ còn thiếu."],
  ["Rút vé điểm đến","Kết nối thành phố để kiếm thêm điểm.","Rút tối đa ba vé mới và giữ ít nhất một. Vé hoàn thành cộng điểm; vé chưa hoàn thành trừ điểm."],
  ["Điểm tuyến đường","Tuyến dài đem lại nhiều điểm hơn.","Tuyến dài 1–6 ô lần lượt cho 1, 2, 4, 7, 10 và 15 điểm."],
  ["Kết thúc và tính điểm","Khi một người còn tối đa hai toa tàu, bắt đầu vòng cuối.","Mọi người có thêm một lượt cuối, kể cả người kích hoạt vòng cuối. Cộng điểm tuyến, vé và 10 điểm cho đường đi liên tục dài nhất. Người có điểm cao nhất thắng."]
 ]:[
  ["Setup","Start with 45 trains and 4 train cards.","Choose at least two of your three starting destination tickets."],
  ["Draw train cards","Collect matching colours.","Draw two train cards, or one face-up locomotive. A face-up locomotive cannot be your second draw."],
  ["Claim a route","Spend matching cards to place trains.","Pay one card per space in the route colour. Grey routes accept any single colour; locomotives substitute for missing cards."],
  ["Draw destination tickets","Connect cities for extra points.","Draw up to three new tickets and keep at least one. Completed tickets add points; incomplete tickets subtract points."],
  ["Route scoring","Longer routes earn more points.","Routes of length 1–6 award 1, 2, 4, 7, 10 and 15 points respectively."],
  ["Finish and score","When a player has two or fewer trains, the final round begins.","Everyone gets one final turn, including the triggering player. Add route and ticket points plus 10 for the longest continuous trail. Highest score wins."]
 ];
 return <><GuideTrigger toolbar={toolbar} dialogId={id} onOpen={()=>dialog.current?.showModal()}/><dialog ref={dialog} className="bgh-rules bgh-rail-rules" id={id} lang={language} aria-labelledby={id+"-title"} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}><LegacyGuideHeader id={id} name="RAIL AND TICKET" language={language} onLanguage={setLanguage} onClose={()=>dialog.current?.close()}/><div className="bgh-rules-body"><div className="bgh-rules-grid">{rules.map(([title,summary,detail],i)=><article className="bgh-rule" key={i}><header className="bgh-rule-heading"><span className="bgh-rule-number">0{i+1}</span><div className="bgh-rule-copy"><h3>{title}</h3><p>{summary}</p></div></header><div className="bgh-rule-detail"><p>{detail}</p></div></article>)}</div></div></dialog></>;
}


/** Library and in-match entry points share the same rule content and dialog. */
export function GameQuickStart({gameId,toolbar=false}:{gameId:GameId;toolbar?:boolean}){
 switch(gameId){
  case "the-last-moon":return <MoonOnlineGuide toolbar={toolbar}/>;
  case "abyss-relay":return <QuickStart toolbar={toolbar}/>;
  case "salt-pepper-lime":return <SPLQuickStart toolbar={toolbar}/>;
  case "rail-and-ticket":return <RailQuickStart toolbar={toolbar}/>;
  case "astral-dominion":return <LibraryQuickStart kind="gemstone" toolbar={toolbar}/>;
  case "mosaic":return <LibraryQuickStart kind="mosaic" toolbar={toolbar}/>;
  default:return null;
 }
}
