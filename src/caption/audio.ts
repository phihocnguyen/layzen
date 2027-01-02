// Prepares captured sound for the recognizer, which hears 16 kHz speech.

export const RATE = 16000;

/** Averages neighbouring samples, which also keeps high sounds from folding back. */
export function resample(samples: Float32Array, rate: number): Float32Array {
  if (rate === RATE) return samples.slice();
  const step = rate / RATE;
  const out = new Float32Array(Math.floor(samples.length / step));
  for (let i = 0; i < out.length; i += 1) {
    const from = Math.floor(i * step);
    const to = Math.max(from + 1, Math.floor((i + 1) * step));
    let sum = 0;
    for (let j = from; j < to; j += 1) sum += samples[j] ?? 0;
    out[i] = sum / (to - from);
  }
  return out;
}

const TARGET = 0.7;
const MAX_GAIN = 200;

/** Quiet speech gives the recognizer little to work with, so its volume is brought up. */
export function normalize(samples: Float32Array): Float32Array {
  let peak = 0;
  for (const value of samples) peak = Math.max(peak, Math.abs(value));
  if (!peak) return samples;
  const gain = Math.min(TARGET / peak, MAX_GAIN);
  return samples.map((value) => value * gain);
}
