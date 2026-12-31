import { playTone } from "./experience/audio";
import { useEffect, useRef } from "react";
import {useMatchPreferences,setMatchPreferences} from "./experience/preferences";
import { playGameSound, type SoundCue } from "./gameSound";

const TONES = {
  roll: [370, 290, 330, 260],
  splash: [220, 170, 115],
  victory: [392, 494, 587, 784],
  turn: [523, 659],
  play:[180],draw:[260],flip:[440],trophy:[660,990],countdown:[880],
} satisfies Record<SoundCue, number[]>;

export default function GameSoundButton() {
  const {sound:enabled,volume}=useMatchPreferences();
  const volumeRef=useRef(volume);volumeRef.current=volume;
  const audio = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!enabled || typeof AudioContext === "undefined") return;
    function unlock() {
      audio.current ??= new AudioContext();
      void audio.current.resume().catch(() => {});
    }
    let previous: SoundCue | undefined;
    let lastPlayed = -Infinity;
    const play = (event: Event) => {
      const context = audio.current;
      const cue = (event as CustomEvent<SoundCue>).detail;
      if (!context || context.state !== "running" || !Object.hasOwn(TONES, cue)) return;
      if(cue==="countdown"&&volumeRef.current===0)return;
      const start = context.currentTime;
      if (previous === cue && start - lastPlayed < 0.15) return;
      previous = cue;
      lastPlayed = start;
      TONES[cue].forEach((frequency, index) => {
        const time = start + index * (cue === "victory" ? 0.12 : 0.06);
        playTone(context, time, {
          wave: cue === "roll" ? "triangle" : "sine",
          frequency,
          duration: cue==="countdown"?0.1:0.22,
          points: cue==="countdown"?[[0,0.0001],[0.015,0.035*volumeRef.current/100],[0.1,0.0001]]:[[0, 0.0001], [0.02, 0.055], [0.22, 0.0001]],
        });
      });
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    window.addEventListener("bgh-game-sound", play);
    window.addEventListener("bgh-unlock-audio",unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("bgh-game-sound", play);
      window.removeEventListener("bgh-unlock-audio",unlock);
      const context = audio.current;
      audio.current = null;
      if (context) void context.close().catch(() => {});
    };
  }, [enabled]);

  function toggle() {
    const next = !enabled;
    setMatchPreferences({sound:next});
    if (next && typeof AudioContext !== "undefined") {
      audio.current ??= new AudioContext();
      void audio.current.resume().then(() => playGameSound("splash")).catch(() => {});
    }
  }

  if (typeof AudioContext === "undefined") return null;
  return (
    <button type="button" className="bgh-game-tool" aria-pressed={enabled} onClick={toggle}>
      Sound {enabled ? "on" : "off"}
    </button>
  );
}
