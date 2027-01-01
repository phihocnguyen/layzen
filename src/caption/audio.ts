// Quiet sound gives the recognizer nothing to work with, so its volume is brought up.
const TARGET = 0.7;
/** Below this there is only silence and noise, which is left alone. */
const FLOOR = 0.001;
const MAX_GAIN = 200;

export function createAutoGain(): (samples: Float32Array) => Float32Array {
  // The loudness lately: it rises at once and falls slowly, so pauses stay quiet.
  let level = 0;
  return (samples) => {
    let peak = 0;
    for (const value of samples) peak = Math.max(peak, Math.abs(value));
    level = Math.max(peak, level * 0.98);
    if (level < FLOOR) return samples;
    const gain = Math.min(TARGET / level, MAX_GAIN);
    return samples.map((value) => value * gain);
  };
}

/** The models write in capitals. */
export function toSentence(text: string): string {
  const lower = text.trim().toLocaleLowerCase();
  return lower.charAt(0).toLocaleUpperCase() + lower.slice(1);
}
