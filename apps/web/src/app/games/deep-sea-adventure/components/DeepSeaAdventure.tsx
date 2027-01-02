import {MatchInfo,TurnNotice,appendMatchEvent,type PublicMatchEvent} from "../../../ui/MatchExperience";
import {abyssPublicPlayers} from "./abyssMatchInfo";
import {describeActionEntry} from "../../../online/TurnDetails";
import {presentationDuration} from "../../../experience/preferences";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import type {
  GameState,
  DiceResult,
} from "@boardgame-hub/abyss-relay/types";

import { setupGame } from "@boardgame-hub/abyss-relay/engine/setup";

import {
  applyAction,
  type GameAction,
} from "@boardgame-hub/abyss-relay/engine/actions";

import { rollDice } from "@boardgame-hub/abyss-relay/engine/turn";

import {
  calculateMovement,
  getMovementPath,
} from "@boardgame-hub/abyss-relay/engine/movement";

import {
  getCurrentPlayer,
} from "@boardgame-hub/abyss-relay/engine/state";

import {
  chooseBotAction,
  resetOpponentModel,
  observeBotOpponentAction,
  recordCommittedRoll,
  type BotDifficulty,
} from "@boardgame-hub/abyss-relay/bot/bot";

import {
  useDiverAnimation,
  DIVER_ANIMATION,
} from "../hooks/useDiverAnimation";

import GameLobby, {
  type LobbyPlayer,
} from "./GameLobby";

import GameBoard from "./GameBoard";
import OxygenMeter from "./OxygenMeter";
import PlayerPanel from "./PlayerPanel";
import ActionPanel from "./ActionPanel";
import ScoreBoard from "./ScoreBoard";
import DiceRoller from "./DiceRoller";

import "../styles/game.css";
import { DICE_ROLL_CONFIG } from "../constants/ui";
import { playGameSound } from "../../../gameSound";

type AnimationPhase =
  | "idle"
  | "turning"
  | "rolling"
  | "showing-result"
  | "moving";

interface DiceDisplay {
  result: DiceResult;
  cargoCount: number;
}

const LOCAL_SAVE_KEY = "bgh-abyss-relay-local-v1";
type LocalSave = { state: GameState; botLevels: Partial<Record<string, BotDifficulty>>; previousTreasureCounts: Record<string, number> };
function readLocalSave(): LocalSave | null {
  try {
    const saved = JSON.parse(localStorage.getItem(LOCAL_SAVE_KEY) ?? "null") as LocalSave | null;
    if (!saved || !Array.isArray(saved.state?.players) || !Array.isArray(saved.state?.track) || !saved.botLevels) return null;
    return saved;
  } catch { return null; }
}
function writeLocalSave(saved: LocalSave | null) {
  try { if (saved) localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(saved)); else localStorage.removeItem(LOCAL_SAVE_KEY); } catch { /* Storage unavailable */ }
}

export default function DeepSeaAdventure() {
  const [restored] = useState(readLocalSave);
  const [state, setState] =
    useState<GameState | null>(restored?.state ?? null);

  const [botLevels, setBotLevels] =
    useState<Partial<Record<string, BotDifficulty>>>(restored?.botLevels ?? {});

  const [matchEvents,setMatchEvents]=useState<PublicMatchEvent[]>([]);
  const eventSerial=useRef(0);
  const logAction=(before:GameState,action:GameAction,total?:number)=>{
    const player=before.players[before.currentPlayerIndex];
    const entry={version:++eventSerial.current,player:player.name,type:action.type,total,turnBack:action.type==="DECLARE_DIRECTION"?action.turnBack:undefined};
    setMatchEvents(old=>appendMatchEvent(old,{id:entry.version,player:entry.player,text:describeActionEntry(entry)}));
  };
  const [error, setError] =
    useState<string | null>(null);

  const [animationPhase, setAnimationPhase] =
    useState<AnimationPhase>("idle");

  const [diceDisplay, setDiceDisplay] =
    useState<DiceDisplay | null>(null);

  const [rollDuration, setRollDuration] = useState<number>(DICE_ROLL_CONFIG.BOT_ROLL_DURATION);

  const busyRef = useRef(false);

  const sequenceRef = useRef(0);

  const [previousTreasureCounts, setPreviousTreasureCounts] =
    useState<Record<string, number>>(restored?.previousTreasureCounts ?? {});

  useEffect(() => {
    writeLocalSave(state ? { state, botLevels, previousTreasureCounts } : null);
  }, [state, botLevels, previousTreasureCounts]);

  const {
    animation,
    isAnimating,
    animateTurnBack,
    animateMovement,
    cancelAnimation,
    clearAnimation,
  } = useDiverAnimation(true);

  const isBusy =
    animationPhase !== "idle" ||
    isAnimating;

  const isRolling =
    animationPhase === "rolling";

  const isMoving =
    animationPhase === "moving";

  const isTurning =
    animationPhase === "turning";

  useEffect(() => {
    if (animationPhase === "rolling") playGameSound("roll");
    if (animationPhase === "moving") playGameSound("splash");
  }, [animationPhase]);

  const wait = useCallback(
    (duration: number) =>
      new Promise<void>((resolve) => {
        window.setTimeout(
          resolve,
          duration,
        );
      }),
    [],
  );

  const dispatch = useCallback(
    async (action: GameAction, requestedDuration?: number) => {
      if (!state || busyRef.current) {
        return;
      }

      const sequence =
        ++sequenceRef.current;

      const isCurrent = () =>
        sequence === sequenceRef.current;

      busyRef.current = true;

      setError(null);

      try {
        if (
          action.type ===
          "DECLARE_DIRECTION" &&
          action.turnBack
        ) {
          const player =
            getCurrentPlayer(state);

          const nextState =
            applyAction(state, action);

          writeLocalSave({ state: nextState, botLevels, previousTreasureCounts });
          setAnimationPhase("turning");

          setDiceDisplay(null);

          const completed =
            await animateTurnBack({
              playerId: player.id,
              position: player.diver.position,
            });

          if (
            !completed ||
            !isCurrent()
          ) {
            return;
          }

          observeBotOpponentAction(state, action);

          logAction(state,action);
          setState(nextState);

          clearAnimation();

          return;
        }

        if (action.type === "ROLL_DICE") {
          const player =
            getCurrentPlayer(state);

          const dice =
            action.dice ?? rollDice();

          const cargoCount =
            player.cargo.length;

          const steps =
            calculateMovement(
              dice.total,
              cargoCount,
            );

          const path = getMovementPath(
            state,
            player,
            steps,
          );

          // Calculate the final state once.
          const nextState = applyAction(
            state,
            {
              type: "ROLL_DICE",
              dice,
            },
          );

          setDiceDisplay(null);

          // Persist the committed roll before animation so reload cannot reroll.
          writeLocalSave({ state: nextState, botLevels, previousTreasureCounts });
          setAnimationPhase("rolling");

          const rawDuration = requestedDuration === undefined || !Number.isFinite(requestedDuration)
            ? DICE_ROLL_CONFIG.BOT_ROLL_DURATION
            : Math.max(DICE_ROLL_CONFIG.MIN_ROLL_DURATION, Math.min(DICE_ROLL_CONFIG.MAX_ROLL_DURATION, requestedDuration));
          const duration=presentationDuration(rawDuration);
          setRollDuration(duration);
          await wait(duration);

          if (!isCurrent()) return;

          setDiceDisplay({
            result: dice,
            cargoCount,
          });

          setAnimationPhase(
            "showing-result",
          );

          await wait(
            presentationDuration(DIVER_ANIMATION.DICE_RESULT_DELAY),
          );

          if (!isCurrent()) return;

          if (path.length > 0) {
            setAnimationPhase("moving");

            const completed =
              await animateMovement({
                playerId: player.id,

                startPosition:
                  player.diver.position,

                path,

                direction:
                  player.diver.direction,
              });

            if (
              !completed ||
              !isCurrent()
            ) {
              return;
            }

            // Hold briefly at the landing position.
            await wait(presentationDuration(180));

            if (!isCurrent()) return;
          }

          recordCommittedRoll(state, { type: "ROLL_DICE", dice });

          logAction(state,action,dice.total);
          setState(nextState);

          clearAnimation();

          return;
        }


const nextState = applyAction(state, action);

// Save collected treasure counts before the next dive
if (action.type === "NEXT_ROUND") {
  setPreviousTreasureCounts(
    Object.fromEntries(
      state.players.map((player) => [
        player.id,
        player.collected.length,
      ]),
    ),
  );
}

observeBotOpponentAction(state, action);

logAction(state,action);
setState(nextState);

clearAnimation();

if (
  action.type === "START_TURN" ||
  action.type === "NEXT_ROUND"
) {
  setDiceDisplay(null);
}

      } catch (err) {
        if (!isCurrent()) return;

        setError(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred.",
        );

        cancelAnimation();
      } finally {
        if (isCurrent()) {
          busyRef.current = false;

          setAnimationPhase("idle");
        }
      }
    },
    [
      state,
      botLevels,
      previousTreasureCounts,
      wait,
      animateTurnBack,
      animateMovement,
      clearAnimation,
      cancelAnimation,
    ],
  );

  function handleStart(
    lobbyPlayers: LobbyPlayer[],
  ) {
    try {

      setPreviousTreasureCounts({});

      sequenceRef.current++;

      cancelAnimation();

      busyRef.current = false;

      setAnimationPhase("idle");

      setDiceDisplay(null);

      const newState = setupGame(
        lobbyPlayers.map(
          (player) => player.name,
        ),
      );

      const levels: Partial<Record<string, BotDifficulty>> = {};
      newState.players.forEach((player, index) => {
        if (lobbyPlayers[index].isBot) {
          levels[player.id] = lobbyPlayers[index].difficulty ?? "normal";
        }
      });
      resetOpponentModel();
      setBotLevels(levels);

      setMatchEvents([]);eventSerial.current=0;setState(newState);

      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to start game.",
      );
    }
  }

  const handleRestart = () => {
    resetOpponentModel();

    setPreviousTreasureCounts({});

    sequenceRef.current++;

    cancelAnimation();

    busyRef.current = false;

    setAnimationPhase("idle");

    setDiceDisplay(null);

    writeLocalSave(null);
    setMatchEvents([]);setState(null);

    setBotLevels({});

    setError(null);
  };

  const invalidateDispatch = useCallback(() => {
    sequenceRef.current++;
    busyRef.current = false;
  }, []);
  useEffect(() => invalidateDispatch, [invalidateDispatch]);

  const currentPlayer =
    state?.phase === "playing"
      ? getCurrentPlayer(state)
      : null;

  const botDifficulty = currentPlayer ? botLevels[currentPlayer.id] : undefined;
  const isBotTurn = botDifficulty !== undefined;

  useEffect(() => {
    if (
      !state ||
      state.phase !== "playing" ||
      !isBotTurn ||
      isBusy ||
      error
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      const action = chooseBotAction(
        state,
        botDifficulty ?? "normal",
      );

      if (action) {
        void dispatch(action);
      }
    }, 700);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    state,
    isBotTurn,
    botDifficulty,
    isBusy,
    error,
    dispatch,
  ]);

  if (!state) {
    return (
      <main className="dsa-game">
        <GameLobby onStart={handleStart} />

        {error && (
          <p className="dsa-error">
            {error}
          </p>
        )}
      </main>
    );
  }


  const showDice =
    state.phase === "playing" &&
    (
      state.turnStage === "declare" ||
      state.turnStage === "swim" ||
      state.turnStage === "treasure" ||
      animationPhase !== "idle" ||
      diceDisplay !== null
    );

  return (
    <main className={`dsa-game dsa-game--vertical ${state.phase !== "playing" ? "dsa-summary-active" : ""}`}>
      <header className="dsa-header">
        <div>
          <h1>Abyss Relay</h1>

          <p>
            Dive {state.round} / 3
          </p>
        </div>

        <div className="bgh-inline-match-tools"><MatchInfo players={abyssPublicPlayers(state)} events={matchEvents}/><button onClick={handleRestart}>Back to lobby</button></div>
      </header>
      <TurnNotice turnKey={state.phase==="playing"?state.round+":"+state.currentPlayerIndex:null} eligible={!isBotTurn} name={currentPlayer?.name}/>
      <div className="dsa-game-layout">
        {/* LEFT: GAME BOARD */}

        <div className="dsa-main-board">
          <div className="dsa-table-layout">

            {/* LEFT PLAYERS */}
            <PlayerPanel
              state={state}
              side="left"
            />

            {/* GAME BOARD */}
            <div className="dsa-table-center">
              <GameBoard
                state={state}
                animation={animation}
              />
            </div>

            {/* RIGHT PLAYERS */}
            <PlayerPanel
              state={state}
              side="right"
            />

          </div>
        </div>


{/* RIGHT: CONTROL SIDEBAR */}
<aside className="dsa-sidebar">
  <OxygenMeter oxygen={state.oxygen} />

  {state.lastTurn &&
    state.phase === "playing" && (
      <div className="dsa-warning">
        Oxygen depleted.
        This is the final turn.
      </div>
    )}

  {state.phase === "playing" && (
    <div className="dsa-control-card">
      {currentPlayer && (
        <div className="dsa-current-turn">
          <span className="dsa-turn-indicator" />

          <div>
            <span className="dsa-turn-label">
              CURRENT TURN
            </span>

            <h2>
              {currentPlayer.name}
            </h2>
            {botDifficulty && <span className="dsa-bot-level">{botDifficulty.toUpperCase()} BOT</span>}
          </div>
        </div>
      )}

            {showDice && (
              <DiceRoller
                rolling={isRolling}
                rollDuration={rollDuration}
                moving={isMoving}
                turning={isTurning}
                result={
                  diceDisplay?.result ??
                  state.diceResult
                }
                cargoCount={
                  diceDisplay?.cargoCount ??
                  currentPlayer?.cargo.length ??
                  0
                }
              />
            )}

            {isBusy ? (
              <div
                className="dsa-animation-status"
                aria-live="polite"
              >
                <span className="dsa-loading-dot" />

                {animationPhase === "turning" &&
                  "Turning back..."}

                {animationPhase === "rolling" &&
                  "Rolling dice..."}

                {animationPhase ===
                  "showing-result" &&
                  "Preparing to move..."}

                {animationPhase === "moving" &&
                  "Diver is moving..."}
              </div>
            ) : (
              <ActionPanel
                state={state}
                isBot={isBotTurn}
                isRolling={false}
                onAction={(action, duration) => {
                  void dispatch(action, duration);
                }}
              />
            )}
          </div>
  )}

          {error && (
            <p className="dsa-error">
              {error}
            </p>
          )}
                </aside>
      </div>

{!isBusy && state.phase !== "playing" && state.phase !== "setup" && (
  <ScoreBoard
    key={state.round}
    state={state}
    previousTreasureCounts={previousTreasureCounts}
    onNextRound={() => {
      void dispatch({
        type: "NEXT_ROUND",
      });
    }}
    onRestart={handleRestart}
  />
)}

    </main>
  );
}

