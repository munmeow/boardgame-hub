import {GameQuickStart} from "./GameQuickStart";
import {pageTitle} from "./experience/pageTitle";
import {GAMES,resolveGameRoute,type GameId} from "@boardgame-hub/game-core";
import {gemstoneServerUrl} from "./games/astral-dominion/serverUrl";
import {lazy,Suspense,useEffect,useState,type ReactNode} from "react";
import {RouteLoadBoundary,RouteLoading} from "./ui/RouteLoadBoundary";
import "./hub.css";
import {createPortal} from "react-dom";
import {createToolbarDock} from "./ui/toolbarDock";
import {PlayerProfile} from "./PlayerProfile";
import {ResumeRooms} from "./online/ResumeRooms";
import {PublicRoomDirectory} from "./online/PublicRoomDirectory";
import {usePublicRoomDirectory} from "./online/usePublicRoomDirectory";
import {MatchToolbar} from "./ui/MatchExperience";

const LastMoon=lazy(()=>import("./games/the-last-moon/Match").then(module=>({default:module.LastMoon})));
const LastMoonLocal=lazy(()=>import("./games/the-last-moon/Local").then(module=>({default:module.LastMoonLocal})));
const AstralDominion=lazy(()=>import("./games/astral-dominion/AstralDominion"));
const Mosaic=lazy(()=>import("./games/mosaic/Mosaic"));
const RailAndTicket=lazy(()=>import("./games/vietnam-rail/VietnamRail"));
const OnlineSPL=lazy(()=>import("./games/salt-pepper-lime/OnlineSPL"));
const DeepSeaAdventure=lazy(()=>import("./games/deep-sea-adventure/components/DeepSeaAdventure"));
const PrivateRooms=lazy(()=>import("./online/PrivateRooms"));
const SpicyAid=lazy(()=>import("./tools/spicy/SpicyAid"));
const CardPlaytest=lazy(()=>import("./games/card-playtest/CardPlaytest"));
const SaltPepperLime=lazy(()=>import("./games/salt-pepper-lime/SaltPepperLime"));

const SPICY_AID_ROUTE = "#/tools/spicy";
const PLAYTEST_ROUTE = "#/games/card-playtest";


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
  // Keep one portal target for the lifetime of the app, including fixed-table transitions.
  const [{container,dock}]=useState(()=>{
    const container=document.createElement("div");
    container.className="bgh-toolbar-portal";
    return {container,dock:createToolbarDock(container)};
  });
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
    pageTitle.setBase(selected?selected.game.name+" | Boardgame Hub":playtest?"Bàn chơi thử | Boardgame Hub":spicyAid?"Hỗ trợ chơi Spicy | Boardgame Hub":"Boardgame Hub");
  }, [selected?.game.name,playtest,spicyAid]);

  return (
    <div className={`bgh-shell ${hubTools ? "bgh-shell--playing" : ""}`}>
      <header className="bgh-header">
        <a className="bgh-brand" href="#/" aria-label="Boardgame Hub · Game library">
          <span className="bgh-logo" aria-hidden="true">◆</span>
          <span>Boardgame Hub</span>
        </a>
        {selected && <div className="bgh-toolbar-host" ref={dock.hub}/>}
      </header>
      {gameId&&createPortal(<MatchToolbar online={online} rules={<GameQuickStart key={gameId} gameId={gameId} toolbar/>}/>,container)}
      <RouteLoadBoundary key={selected?selected.game.id+":"+selected.mode:route}>
      <Suspense fallback={<RouteLoading/>}>
      {gameId==="the-last-moon" ? (online?<LastMoon key="moon-online" inviteCode={route.split("/")[4]??""}/>:<LastMoonLocal key="moon-local"/>) : gameId==="astral-dominion" ? <AstralDominion key={online?"online":"local"} online={online}/> : gameId==="mosaic" ? <Mosaic key={online?"online":"local"} online={online}/> : gameId==="rail-and-ticket" ? <RailAndTicket key={online?"online":"local"} initialMode={online?"online":"normal"}/> : gameId==="abyss-relay" ? (online?<PrivateRooms/>:<DeepSeaAdventure/>) : gameId==="salt-pepper-lime" ? (online?<OnlineSPL toolbarHostRef={dock.table}/>:<SaltPepperLime toolbarHostRef={dock.table}/>) : spicyAid ? (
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
                  {directory.configured.includes(game.id)&&<div className="bgh-directory-card-count" data-open={!directory.paused&&(directory.counts[game.id]??0)>0}>{directory.paused?"Rooms · updates paused":directory.counts[game.id]===undefined?(directory.loading?"Rooms · checking…":"Rooms · unavailable"):directory.counts[game.id]===1?"1 public room":directory.counts[game.id]+" public rooms"}</div>}
                  {game.localRoute&&<a className="bgh-primary" href={game.localRoute}>Play local</a>}
                  {"onlineRoute" in game && game.onlineRoute && (game.id!=="astral-dominion"||!!gemstoneServerUrl) && <a className="bgh-primary" href={game.onlineRoute}>Create / Join Room</a>}
                  <GameQuickStart gameId={game.id}/>
                </div>
              </article>)}
            </div>
          </section>
          <footer className="bgh-footer">Boardgame Hub · Online multiplayer.</footer>
        </main>
      )}
      </Suspense>
      </RouteLoadBoundary>
    </div>
  );
}
