import {getMatchPreferences} from "./preferences";
export type Tone = {
  frequency: number;
  wave: OscillatorType;
  duration: number;
  points: readonly [offset: number, gain: number][];
  sweep?: { offset: number; frequency: number };
};

/** Keep unlock decisions and sound preferences in the calling game. */
export function playTone(context: AudioContext, time: number, tone: Tone): void {
  const scale=getMatchPreferences().volume/100;
  if(scale<=0)return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = tone.wave;
  oscillator.frequency.setValueAtTime(tone.frequency, time);
  if (tone.sweep) {
    oscillator.frequency.exponentialRampToValueAtTime(tone.sweep.frequency, time + tone.sweep.offset);
  }
  for (const [i, [offset, volume]] of tone.points.entries()) {
    if (i === 0) gain.gain.setValueAtTime(Math.max(0.000001,volume*scale), time + offset);
    else gain.gain.exponentialRampToValueAtTime(Math.max(0.000001,volume*scale), time + offset);
  }
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.onended = () => {
    oscillator.disconnect();
    gain.disconnect();
  };
  oscillator.start(time);
  oscillator.stop(time + tone.duration);
}
