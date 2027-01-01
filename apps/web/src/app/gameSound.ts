import {setMatchPreferences} from "./experience/preferences";
export type SoundCue = "roll" | "splash" | "victory" | "turn" | "play" | "draw" | "flip" | "trophy" | "countdown";

export function playGameSound(cue: SoundCue) {
  window.dispatchEvent(new CustomEvent<SoundCue>("bgh-game-sound", { detail: cue }));
}

/** Explicit user gesture: allow every sound toggle to unlock the same listener. */
export function setGameSoundEnabled(enabled:boolean){
 setMatchPreferences({sound:enabled});
 if(enabled&&typeof window!=="undefined")window.dispatchEvent(new Event("bgh-unlock-audio"));
}
