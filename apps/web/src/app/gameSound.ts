export type SoundCue = "roll" | "splash" | "victory" | "turn" | "play" | "draw" | "flip" | "trophy" | "countdown";

export function playGameSound(cue: SoundCue) {
  window.dispatchEvent(new CustomEvent<SoundCue>("bgh-game-sound", { detail: cue }));
}
