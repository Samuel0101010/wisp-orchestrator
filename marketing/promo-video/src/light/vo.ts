// Shared voice-over plumbing for the light reels: clip placement + the music
// duck (music drops under every narration window, with a short ease ramp).
export type VoClip = { src: string; from: number; dur: number };

export const makeMusicVolume = (clips: readonly VoClip[], base = 0.85, duck = 0.28, rampF = 8) => {
  return (frame: number): number => {
    let amt = 0;
    for (const v of clips) {
      const a = v.from;
      const b = v.from + v.dur;
      let k = 0;
      if (frame >= a - rampF && frame < a) k = (frame - (a - rampF)) / rampF;
      else if (frame >= a && frame <= b) k = 1;
      else if (frame > b && frame <= b + rampF) k = 1 - (frame - b) / rampF;
      amt = Math.max(amt, k);
    }
    return base - amt * (base - duck);
  };
};
