import {LastMoon} from "./games/the-last-moon/Match";
import {LastMoonLocal} from "./games/the-last-moon/Local";
import {MoonOnlineGuide} from "./games/the-last-moon/OnlineGuide";
import {GAMES,resolveGameRoute,type GameId} from "@boardgame-hub/game-core";
import {gemstoneServerUrl} from "./games/astral-dominion/useGemstoneOnline";
import AstralDominion from "./games/astral-dominion/AstralDominion";
import Mosaic from "./games/mosaic/Mosaic";
import RailAndTicket from "./games/vietnam-rail/VietnamRail";
import OnlineSPL from "./games/salt-pepper-lime/OnlineSPL";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { calculateMovement } from "@boardgame-hub/abyss-relay/engine/movement";
import { TREASURE_LEVELS } from "@boardgame-hub/abyss-relay/rules/constants";
import DeepSeaAdventure from "./games/deep-sea-adventure/components/DeepSeaAdventure";
import "./hub.css";
import {LibraryQuickStart} from "./LibraryGameGuides";
import PrivateRooms from "./online/PrivateRooms";
import FullscreenButton from "./FullscreenButton";
import {PlayerProfile} from "./PlayerProfile";
import {ResumeRooms} from "./online/ResumeRooms";
import {PublicRoomDirectory} from "./online/PublicRoomDirectory";
import {usePublicRoomDirectory} from "./online/usePublicRoomDirectory";
import GameSoundButton from "./GameSoundButton";
import {MatchSettings} from "./ui/MatchExperience";
import SpicyAid from "./tools/spicy/SpicyAid";
import CardPlaytest from "./games/card-playtest/CardPlaytest";
import SaltPepperLime from "./games/salt-pepper-lime/SaltPepperLime";
import { CardFace, CardBack, TrophyCard, WorldEndCard } from "./games/salt-pepper-lime/GeometricCards";

const SPICY_AID_ROUTE = "#/tools/spicy";
const PLAYTEST_ROUTE = "#/games/card-playtest";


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

function SPLQuickStart() {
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
    <button className="bgh-rules-link" type="button" aria-haspopup="dialog" aria-controls="spl-how-to-play" onClick={() => dialog.current?.showModal()}>How to play</button>
    <dialog ref={dialog} className="bgh-rules bgh-spl-rules" id="spl-how-to-play" aria-labelledby="spl-rules-title" onClick={event => {if(event.target === event.currentTarget) event.currentTarget.close();}}>
      <header className="bgh-rules-header"><div><p className="bgh-eyebrow">QUICK START · SALT, PEPPER, LIME</p><h2 id="spl-rules-title">How to play</h2></div><button type="button" className="bgh-rules-close" onClick={() => dialog.current?.close()}>Close</button></header>
      <div className="bgh-rules-body"><div className="bgh-rules-grid">{rules.map(([title,summary,detail],index)=><article key={title} className="bgh-rule"><header className="bgh-rule-heading"><span className="bgh-rule-number">0{index+1}</span><div className="bgh-rule-copy"><h3>{title}</h3><p>{summary}</p></div></header><div className="bgh-spl-rule-detail"><div className="bgh-rule-visual"><SPLGuideVisual step={index}/></div><p>{detail}</p></div></article>)}</div><p className="bgh-rules-tip"><strong>Tip:</strong> Remember the cards and claims yourself. The action log does not record card faces or declarations.</p></div>
    </dialog>
  </>;
}

function QuickStart() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button className="bgh-rules-link" type="button" aria-haspopup="dialog" aria-controls="how-to-play" onClick={() => dialog.current?.showModal()}>
        How to play
      </button>
      <dialog
        ref={dialog}
        className="bgh-rules"
        id="how-to-play"
        aria-labelledby="bgh-rules-title"
        onClick={event => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <header className="bgh-rules-header">
          <div>
            <p className="bgh-eyebrow">QUICK START · ABYSS RELAY</p>
            <h2 id="bgh-rules-title">How to play</h2>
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

function RailQuickStart() {
 const dialog=useRef<HTMLDialogElement>(null);
 const rules=[
  ["Setup","Start with 45 trains and 4 train cards.","Choose at least two of your three starting destination tickets."],
  ["Draw train cards","Collect matching colours.","Draw two train cards, or one face-up locomotive. A face-up locomotive cannot be your second draw."],
  ["Claim a route","Spend matching cards to place trains.","Pay one card per space in the route colour. Grey routes accept any single colour; locomotives substitute for missing cards."],
  ["Draw destination tickets","Connect cities for extra points.","Draw up to three new tickets and keep at least one. Completed tickets add points; incomplete tickets subtract points."],
  ["Route scoring","Longer routes earn more points.","Routes of length 1–6 award 1, 2, 4, 7, 10 and 15 points respectively."],
  ["Finish and score","When a player has two or fewer trains, the final round begins.","Everyone gets one final turn, including the triggering player. Add route and ticket points plus 10 for the longest continuous trail. Highest score wins."]
 ];
 return <><button className="bgh-rules-link" type="button" aria-haspopup="dialog" aria-controls="rail-how-to-play" onClick={()=>dialog.current?.showModal()}>How to play</button><dialog ref={dialog} className="bgh-rules bgh-rail-rules" id="rail-how-to-play" aria-labelledby="rail-rules-title" onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}><header className="bgh-rules-header"><div><p className="bgh-eyebrow">QUICK START · RAIL AND TICKET</p><h2 id="rail-rules-title">How to play</h2></div><button className="bgh-rules-close" onClick={()=>dialog.current?.close()}>Close</button></header><div className="bgh-rules-body"><div className="bgh-rules-grid">{rules.map(([title,summary,detail],i)=><article className="bgh-rule" key={title}><header className="bgh-rule-heading"><span className="bgh-rule-number">0{i+1}</span><div className="bgh-rule-copy"><h3>{title}</h3><p>{summary}</p></div></header><div className="bgh-rule-detail"><p>{detail}</p></div></article>)}</div></div></dialog></>;
}

const gameCovers:Record<GameId,ReactNode>={
"the-last-moon": <div className="bgh-cover" style={{background:"#10141F",color:"#C5A46D"}}><span aria-hidden="true" style={{fontSize:64}}>☾</span><span className="bgh-cover-label">THE LAST MOON</span></div>,
"astral-dominion": <div className="bgh-cover ad-hub-cover"><span className="ad-hub-star" aria-hidden="true">◆</span><span className="bgh-cover-label">GEMSTONE DYNASTY</span></div>,
"abyss-relay": <div className="bgh-cover" aria-hidden="true">
                  <div className="bgh-cover-ring bgh-cover-ring--outer" />
                  <div className="bgh-cover-ring bgh-cover-ring--inner" />
                  <div className="bgh-cover-mark">◆</div>
                  <span className="bgh-cover-label">ABYSS RELAY</span>
                </div>,
"salt-pepper-lime": <div className="bgh-cover bgh-cover--spl" aria-hidden="true">
                  <div className="bgh-cover-ring bgh-cover-ring--outer" />
                  <div className="bgh-cover-ring bgh-cover-ring--inner" />
                  <div className="bgh-cover-mark bgh-cover-mark--spl">
                    <span className="bgh-spl-gem bgh-spl-gem--salt" />
                    <span className="bgh-spl-gem bgh-spl-gem--pepper" />
                    <span className="bgh-spl-gem bgh-spl-gem--lime" />
                  </div>
                  <span className="bgh-cover-label">SALT PEPPER LIME</span>
                </div>,
"rail-and-ticket": <div className="bgh-cover bgh-cover--rail" aria-hidden="true">
                  <div className="bgh-cover-ring bgh-cover-ring--outer" />
                  <div className="bgh-cover-ring bgh-cover-ring--inner" />
                  <svg className="bgh-rail-mark" viewBox="0 0 120 52" fill="none"><path d="M8 43H112" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/><g fill="currentColor"><rect x="10" y="15" width="28" height="20" rx="3"/><rect x="46" y="15" width="28" height="20" rx="3"/><rect x="82" y="8" width="28" height="27" rx="3"/>{[17,31,53,67,89,103].map(x=><circle key={x} cx={x} cy="39" r="4"/>)}</g><path d="M38 30H46M74 30H82" stroke="currentColor" strokeWidth="3"/><rect x="88" y="13" width="15" height="9" rx="2" fill="#302619"/></svg>
                  <span className="bgh-cover-label">RAIL AND TICKET</span>
                </div>,
"mosaic": <div className="bgh-cover bgh-cover--mosaic"><div className="mo-cover-grid" aria-hidden="true">{["#24649a","#d6a731","#b74737","#54b7b2","#293b43","#24649a","#d6a731","#b74737","#54b7b2"].map((c,i)=><i key={i} style={{background:c}}/>)}</div><span className="bgh-cover-label">MOSAIC</span></div>
};
export default function App() {
  const [route, setRoute] = useState(() => window.location.hash);
  const selected=resolveGameRoute(route);
  const gameId=selected?.game.id as GameId|undefined;
  const online=selected?.mode==="online";
  const hubTools=selected?selected.game.hubTools[selected.mode]:false;
  const spicyAid=route===SPICY_AID_ROUTE;
  const playtest=route===PLAYTEST_ROUTE;
  const mainServer=import.meta.env.VITE_GAME_SERVER_URL || (["localhost","127.0.0.1"].includes(window.location.hostname)?"http://localhost:3001":"");
  const directory=usePublicRoomDirectory(!selected&&!spicyAid&&!playtest,mainServer,gemstoneServerUrl);

  useEffect(() => {
    const sync = () => setRoute(window.location.hash);
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  // Hash routes are separate screens; reset inherited library/room scroll.
  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector(".bgh-shell")?.scrollTo(0, 0);
  }, [route]);

  useEffect(() => {
    document.title=selected?selected.game.name+" | Boardgame Hub":playtest?"Bàn chơi thử | Boardgame Hub":spicyAid?"Hỗ trợ chơi Spicy | Boardgame Hub":"Boardgame Hub";
  }, [selected?.game.name,playtest,spicyAid]);

  return (
    <div className={`bgh-shell ${hubTools ? "bgh-shell--playing" : ""}`}>
      <header className="bgh-header">
        <a className="bgh-brand" href="#/" aria-label="Boardgame Hub · Game library">
          <span className="bgh-logo" aria-hidden="true">◆</span>
          <span>Boardgame Hub</span>
        </a>
        {selected && <div className="bgh-game-tools"><GameSoundButton /><MatchSettings online={online}/><FullscreenButton /></div>}
      </header>
      {gameId==="the-last-moon" ? (online?<LastMoon key="moon-online" inviteCode={route.split("/")[4]??""}/>:<LastMoonLocal key="moon-local"/>) : gameId==="astral-dominion" ? <AstralDominion key={online?"online":"local"} online={online}/> : gameId==="mosaic" ? <Mosaic key={online?"online":"local"} online={online}/> : gameId==="rail-and-ticket" ? <RailAndTicket key={online?"online":"local"} initialMode={online?"online":"normal"}/> : gameId==="abyss-relay" ? (online?<PrivateRooms/>:<DeepSeaAdventure/>) : gameId==="salt-pepper-lime" ? (online?<OnlineSPL/>:<SaltPepperLime/>) : spicyAid ? (
        <SpicyAid />
      ) : playtest ? (
        <CardPlaytest />
      ) : (
        <main className="bgh-home">
          <section className="bgh-intro"><PlayerProfile/>
            <p className="bgh-eyebrow">THE GAME LIBRARY</p>
            <h1>Find your next adventure.</h1>
            <p>Play at your own pace, challenge a bot, or share a screen with friends.</p>
          </section>
          <ResumeRooms/>
          <PublicRoomDirectory directory={directory}/>
          <section aria-labelledby="bgh-games-title">
            <h2 id="bgh-games-title">Available games</h2>
            <div className="bgh-grid">
              {GAMES.map(game=><article key={game.id} className={"bgh-game-card"+(game.id==="salt-pepper-lime"?" bgh-spl-entry":game.id==="rail-and-ticket"?" bgh-rail-entry":"")}>
                {gameCovers[game.id]}
                <div className="bgh-card-body">
                  <p className="bgh-eyebrow">{game.category}</p>
                  <h3>{game.name}</h3>
                  <p>{game.description}</p>
                  <div className="bgh-tags"><span>{game.minPlayers}–{game.maxPlayers} players</span><span>{game.id==="the-last-moon"?"Pass & Play · Bots":game.localRoute?"Local & bots":"Online only"}</span></div>
                  {directory.configured.includes(game.id)&&<div className="bgh-directory-card-count" data-open={(directory.counts[game.id]??0)>0}>{directory.paused?"Rooms · updates paused":directory.counts[game.id]===undefined?(directory.loading?"Rooms · checking":"Rooms · unavailable"):directory.counts[game.id]===1?"1 public room":directory.counts[game.id]+" public rooms"}</div>}
                  {game.localRoute&&<a className="bgh-primary" href={game.localRoute}>Play local</a>}
                  {"onlineRoute" in game && game.onlineRoute && (game.id!=="astral-dominion"||!!gemstoneServerUrl) && <a className="bgh-primary" href={game.onlineRoute}>Create / Join Room</a>}
                  {game.id==="the-last-moon"?<MoonOnlineGuide/>:game.id==="abyss-relay"?<QuickStart/>:game.id==="salt-pepper-lime"?<SPLQuickStart/>:game.id==="rail-and-ticket"?<RailQuickStart/>:game.id==="astral-dominion"?<LibraryQuickStart kind="gemstone"/>:game.id==="mosaic"?<LibraryQuickStart kind="mosaic"/>:null}
                </div>
              </article>)}
            </div>
          </section>
          <footer className="bgh-footer">Development preview · Online multiplayer.</footer>
        </main>
      )}
    </div>
  );
}
