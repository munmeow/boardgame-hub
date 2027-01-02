import {useRef,type ReactNode} from "react";
import type {GameId} from "@boardgame-hub/game-core";
import {calculateMovement} from "@boardgame-hub/abyss-relay/engine/movement";
import {TREASURE_LEVELS} from "@boardgame-hub/abyss-relay/rules/constants";
import {CardFace,CardBack,TrophyCard,WorldEndCard} from "./games/salt-pepper-lime/GeometricCards";
import {MoonOnlineGuide} from "./games/the-last-moon/OnlineGuide";
import {LibraryQuickStart} from "./LibraryGameGuides";
import {GuideTrigger,guideDialogId} from "./ui/GuideTrigger";

const GUIDE = [
  { title: "Check oxygen", summary: "Manage the shared oxygen supply.", detail: "Every dive starts with 25 shared oxygen. At the beginning of each diver's turn, subtract one oxygen per carried treasure bundle. With three cargo, 25 becomes 22. Carrying nothing costs no oxygen." },
  { title: "Choose your direction", summary: "Explore deeper or turn back once.", detail: "Choose your direction before rolling. Once you turn toward the submarine, you cannot turn outward again during that dive." },
  { title: "Roll and move", summary: "Roll two dice and subtract cargo.", detail: "Each die has values from 1 to 3. Subtract your cargo count from the sum, with a minimum movement of zero. Skip occupied spaces without counting them." },
  { title: "Collect or drop relics", summary: "Balance treasure value and cargo weight.", detail: "After moving, you may pick up the treasure bundle on your space, drop one carried bundle on an empty space, or skip." },
  { title: "Return safely", summary: "Get back before the dive ends.", detail: "When shared oxygen reaches zero or less, the current diver completes their turn. Returned divers secure their treasure; stranded divers lose the cargo they are carrying. Lost treasure becomes stacks for later dives." },
  { title: "Win after three dives", summary: "Recover the highest total treasure value.", detail: "Add the values of your safely recovered relics across all three dives. The highest total score wins." },
];

function Relic({ level }: { level: number }) {
  return <svg className="bgh-relic" viewBox="0 0 40 40" aria-hidden="true"><polygon points={["20,2 38,36 2,36", "4,4 36,4 36,36 4,36", "20,2 38,15 31,38 9,38 2,15", "10,2 30,2 39,20 30,38 10,38 1,20"][level - 1]} fill={["#d6b78a", "#94a3b8", "#60a5fa", "#a78bfa"][level - 1]} /></svg>;
}

function MovementExample() {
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
        <strong>= {total} total</strong>
      </div>
      <ul className="bgh-move-examples" aria-label="Movement by cargo count">
        {["No cargo", "1 cargo", "2 cargo"].map((label, cargo) => (
          <li key={label}>
            <span>{label}</span>
            <strong>{total} − {cargo} = {calculateMovement(total, cargo)} steps</strong>
          </li>
        ))}
      </ul>
    </>
  );
}

function GuideVisual({ step }: { step: number }) {
  switch (step) {
    case 0: return <><div className="bgh-visual-row"><span>Start of dive</span><strong>25 / 25</strong></div><div className="bgh-oxygen-bar"><span style={{ width: "100%" }} /></div><div className="bgh-visual-center">{[1, 2, 3].map(level => <Relic key={level} level={level} />)}<strong>−3 oxygen</strong></div><div className="bgh-visual-row"><span>After breathing</span><strong>22 / 25</strong></div><div className="bgh-oxygen-bar"><span style={{ width: "88%" }} /></div></>;
    case 1: return <svg className="bgh-rule-svg" viewBox="0 0 300 100" role="img" aria-label="Explore away from the submarine, then return toward it"><rect x="8" y="30" width="80" height="35" rx="17" fill="#eab308" /><rect x="35" y="19" width="28" height="15" rx="4" fill="#facc15" />{[28, 48, 68].map(x => <circle key={x} cx={x} cy="47" r="7" fill="#164e63" />)}<path d="M105 30 H280 l-10 -8 m10 8 -10 8" fill="none" stroke="#67e8f9" strokeWidth="3" /><path d="M280 76 H105 l10 -8 m-10 8 10 8" fill="none" stroke="#facc15" strokeWidth="3" /><text x="195" y="18" fill="#67e8f9" fontSize="12" textAnchor="middle">Explore</text><text x="195" y="64" fill="#facc15" fontSize="12" textAnchor="middle">Return</text></svg>;
    case 2: return <MovementExample />;
    case 3: return (
      <>
        <ul className="bgh-relic-values" aria-label="Points per relic by level">
          {([1, 2, 3, 4] as const).map(level => {
            const { minValue, maxValue } = TREASURE_LEVELS[level];
            return (
              <li key={level}>
                <Relic level={level} />
                <div>
                  <div>Level {level}</div>
                  <strong>{minValue}–{maxValue} pts</strong>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="bgh-relic-weight">
          Each bundle, including a stack, counts as <strong>1 cargo</strong>.
          Each cargo costs 1 oxygen at the start of your turn and subtracts 1 step from your dice total.
        </p>
      </>
    );
    case 4: return <div className="bgh-visual-row"><div className="bgh-score-chip"><strong style={{ color: "#4ade80" }}>✓ Returned</strong>Relics secured</div><div className="bgh-score-chip"><strong style={{ color: "#fb7185" }}>× Stranded</strong>Cargo lost</div></div>;
    default: return <><div className="bgh-visual-row">{[8, 11, 14].map((score, i) => <div className="bgh-score-chip" key={i}>Dive {i + 1}<strong>{score}</strong></div>)}</div><div className="bgh-visual-result">Total score: 33</div></>;
  }
}

function SPLGuideVisual({step}:{step:number}) {
  const card=(number:number,flavor:'salt'|'pepper'|'lime')=><CardFace card={{id:'example-'+number+'-'+flavor,kind:'standard',number,flavor}}/>;
  const tile=(label:string,face:ReactNode)=><div className="bgh-spl-example-card">{face}<small>{label}</small></div>;
  switch(step){
    case 0:return <div className="bgh-spl-example">{tile('6 cards each',<CardBack/>)}{tile('Hidden in deck',<WorldEndCard/>)}{tile('3 available',<TrophyCard/>)}</div>;
    case 1:return <div className="bgh-spl-example">{tile('2 Lime',card(2,'lime'))}<span aria-hidden="true">→</span>{tile('5 Lime',card(5,'lime'))}<span aria-hidden="true">→</span>{tile('Declare 8 Lime',<CardBack/>)}</div>;
    case 2:return <><div className="bgh-spl-example">{tile('Claim: 5 Pepper',<CardBack/>)}<span aria-hidden="true">→</span>{tile('Reveal: 3 Pepper',card(3,'pepper'))}</div><p className="bgh-spl-example-note">Number challenge wins; flavor challenge loses.</p></>;
    case 3:return <div className="bgh-spl-example">{tile('Number only',<CardFace card={{id:'example-any-number',kind:'any-number'}}/>)}{tile('Flavor only',<CardFace card={{id:'example-any-flavor',kind:'any-flavor'}}/>)}</div>;
    case 4:return <div className="bgh-spl-example">{tile('Last card',<CardBack/>)}<span aria-hidden="true">→</span>{tile('Trophy +10',<TrophyCard/>)}</div>;
    default:return <><div className="bgh-spl-example">{tile('End of game',<WorldEndCard/>)}{tile('Trophy +10',<TrophyCard/>)}</div><p className="bgh-spl-example-note">12 captured + 10 trophy − 3 hand = 19 points</p></>;
  }
}

function SPLQuickStart({toolbar=false}:{toolbar?:boolean}) {
  const id=guideDialogId('spl-how-to-play',toolbar);
  const dialog = useRef<HTMLDialogElement>(null);
  const rules = [
    ['Setup', 'Each player receives 6 cards.', 'Play with 2–6 players. The draw pile contains a hidden World’s End card. Three trophies are available.'],
    ['Play or draw', 'Play one card face down and declare a number and flavor.', 'Start a new pile with 1–3 in any flavor. Continue with the same flavor and a higher number. After 10, return to 1–3. You may bluff, or pass and draw one card.'],
    ['Challenge', 'Opponents respond in clockwise order.', 'Choose Challenge and then Number or Flavor, or Allow. Only the chosen property is checked. The winner collects the pile; the loser draws two cards and starts the next pile.'],
    ['Wild cards', 'Each wild matches just one property.', 'Any Number matches any declared number but never the flavor. Any Flavor matches any declared flavor but never the number.'],
    ['Trophies', 'Empty your hand to earn a trophy.', 'If your last card is allowed or you win its challenge, gain a trophy worth 10 points. If the game continues, draw six new cards. Two trophies win immediately.'],
    ['End and score', 'Count collected cards and trophies.', 'The game ends when World’s End reaches the top of the draw pile, all three trophies are awarded, or a player earns two trophies. Otherwise score 1 per collected card + 10 per trophy − cards left in hand. Highest score wins; ties are shared.'],
  ];
  return <>
    <GuideTrigger toolbar={toolbar} dialogId={id} onOpen={()=>dialog.current?.showModal()}/>
    <dialog ref={dialog} className="bgh-rules bgh-spl-rules" id={id} aria-labelledby={id+"-title"} onClick={event => {if(event.target === event.currentTarget) event.currentTarget.close();}}>
      <header className="bgh-rules-header"><div><p className="bgh-eyebrow">QUICK START · SALT, PEPPER, LIME</p><h2 id={id+"-title"}>How to play</h2></div><button type="button" className="bgh-rules-close" onClick={() => dialog.current?.close()}>Close</button></header>
      <div className="bgh-rules-body"><div className="bgh-rules-grid">{rules.map(([title,summary,detail],index)=><article key={title} className="bgh-rule"><header className="bgh-rule-heading"><span className="bgh-rule-number">0{index+1}</span><div className="bgh-rule-copy"><h3>{title}</h3><p>{summary}</p></div></header><div className="bgh-spl-rule-detail"><div className="bgh-rule-visual"><SPLGuideVisual step={index}/></div><p>{detail}</p></div></article>)}</div><p className="bgh-rules-tip"><strong>Tip:</strong> Remember the cards and claims yourself. The action log does not record card faces or declarations.</p></div>
    </dialog>
  </>;
}

function QuickStart({toolbar=false}:{toolbar?:boolean}) {
  const id=guideDialogId('how-to-play',toolbar);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <GuideTrigger toolbar={toolbar} dialogId={id} onOpen={()=>dialog.current?.showModal()}/>
      <dialog
        ref={dialog}
        className="bgh-rules"
        id={id}
        aria-labelledby={id+"-title"}
        onClick={event => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <header className="bgh-rules-header">
          <div>
            <p className="bgh-eyebrow">QUICK START · ABYSS RELAY</p>
            <h2 id={id+"-title"}>How to play</h2>
          </div>
          <button type="button" className="bgh-rules-close" onClick={() => dialog.current?.close()}>Close</button>
        </header>
        <div className="bgh-rules-body">
          <div className="bgh-rules-grid">
            {GUIDE.map((rule, index) => (
              <article key={rule.title} className="bgh-rule">
                <header className="bgh-rule-heading">
                  <span className="bgh-rule-number">0{index + 1}</span>
                  <div className="bgh-rule-copy">
                    <h3>{rule.title}</h3>
                    <p>{rule.summary}</p>
                  </div>
                </header>
                <div className="bgh-rule-detail">
                  <div className="bgh-rule-visual"><GuideVisual step={index} /></div>
                  <p>{rule.detail}</p>
                </div>
              </article>
            ))}
          </div>
          <p className="bgh-rules-tip"><strong>Tip:</strong> More cargo means slower movement and greater oxygen consumption.</p>
        </div>
      </dialog>
    </>
  );
}

function RailQuickStart({toolbar=false}:{toolbar?:boolean}) {
 const id=guideDialogId('rail-how-to-play',toolbar);
 const dialog=useRef<HTMLDialogElement>(null);
 const rules=[
  ["Setup","Start with 45 trains and 4 train cards.","Choose at least two of your three starting destination tickets."],
  ["Draw train cards","Collect matching colours.","Draw two train cards, or one face-up locomotive. A face-up locomotive cannot be your second draw."],
  ["Claim a route","Spend matching cards to place trains.","Pay one card per space in the route colour. Grey routes accept any single colour; locomotives substitute for missing cards."],
  ["Draw destination tickets","Connect cities for extra points.","Draw up to three new tickets and keep at least one. Completed tickets add points; incomplete tickets subtract points."],
  ["Route scoring","Longer routes earn more points.","Routes of length 1–6 award 1, 2, 4, 7, 10 and 15 points respectively."],
  ["Finish and score","When a player has two or fewer trains, the final round begins.","Everyone gets one final turn, including the triggering player. Add route and ticket points plus 10 for the longest continuous trail. Highest score wins."]
 ];
 return <><GuideTrigger toolbar={toolbar} dialogId={id} onOpen={()=>dialog.current?.showModal()}/><dialog ref={dialog} className="bgh-rules bgh-rail-rules" id={id} aria-labelledby={id+"-title"} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}><header className="bgh-rules-header"><div><p className="bgh-eyebrow">QUICK START · RAIL AND TICKET</p><h2 id={id+"-title"}>How to play</h2></div><button className="bgh-rules-close" onClick={()=>dialog.current?.close()}>Close</button></header><div className="bgh-rules-body"><div className="bgh-rules-grid">{rules.map(([title,summary,detail],i)=><article className="bgh-rule" key={title}><header className="bgh-rule-heading"><span className="bgh-rule-number">0{i+1}</span><div className="bgh-rule-copy"><h3>{title}</h3><p>{summary}</p></div></header><div className="bgh-rule-detail"><p>{detail}</p></div></article>)}</div></div></dialog></>;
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
