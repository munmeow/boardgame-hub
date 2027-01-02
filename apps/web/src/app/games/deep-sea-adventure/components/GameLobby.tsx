import {readNickname} from "../../../PlayerProfile";

import { useState,type ReactNode } from "react";
import type { BotDifficulty } from "@boardgame-hub/abyss-relay/bot/bot";
import { PLAYER_COLORS } from "../constants/ui";
import "../styles/bot.css";
import {SharedLobby} from "../../../components/lobby/SharedLobby";

export interface LobbyPlayer {
  name: string;
  isBot: boolean;
  difficulty?: BotDifficulty;
}

interface GameLobbyProps {
  onStart: (players: LobbyPlayer[]) => void;
  notice?:ReactNode;
}

export default function GameLobby({
  onStart,notice,
}: GameLobbyProps) {
  const [players, setPlayers] = useState<LobbyPlayer[]>([
    {
      name: readNickname()||"Player 1",
      isBot: false,
      difficulty: "normal",
    },
    {
      name: "Player 2",
      isBot: true,
      difficulty: "normal",
    },
  ]);

  const updatePlayer = (
    index: number,
    updates: Partial<LobbyPlayer>
  ) => {
    setPlayers((previous) =>
      previous.map((player, playerIndex) =>
        playerIndex === index
          ? { ...player, ...updates }
          : player
      )
    );
  };

  const addPlayer = () => {
    setPlayers((previous) => {
      if (previous.length >= 6) return previous;

      let number = previous.length + 1;

      while (
        previous.some(
          (player) => player.name === `Player ${number}`
        )
      ) {
        number++;
      }

      return [
        ...previous,
        {
          name: `Player ${number}`,
          isBot: false,
          difficulty: "normal",
        },
      ];
    });
  };

  const removePlayer = (index: number) => {
    setPlayers((previous) =>
      previous.length <= 2
        ? previous
        : previous.filter(
            (_, playerIndex) => playerIndex !== index
          )
    );
  };

  const valid =
    players.length >= 2 &&
    players.length <= 6 &&
    players.every(
      (player) => player.name.trim().length > 0
    );

  const handleStart = () => {
    if (!valid) return;

    onStart(
      players.map((player) => ({
        ...player,
        name: player.name.trim(),
        difficulty: player.difficulty ?? "normal",
      }))
    );
  };

  return <SharedLobby theme="abyss" title="Abyss Relay" subtitle="Prepare your diving crew" heading="Your Crew" max={6} seats={players.map((p,i)=>({name:p.name,isBot:p.isBot,difficulty:p.difficulty,color:PLAYER_COLORS[i],onName:name=>updatePlayer(i,{name}),onType:isBot=>updatePlayer(i,{isBot}),onDifficulty:difficulty=>updatePlayer(i,{difficulty}),onRemove:players.length>2?()=>removePlayer(i):undefined}))} descriptions={{easy:"Safe and predictable play.",normal:"More adventurous and willing to take risks.",hard:"Smart decisions and efficient treasure hunting.",expert:"You can't win. But you can try."}} addLabel="+ Add Player" onAdd={addPlayer} startLabel="▶ Start Adventure" onStart={handleStart} valid={valid} notice={notice}/>;
}
