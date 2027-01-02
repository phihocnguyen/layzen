// The recognizer reads whole phrases, so the sound is cut where the speaker pauses.
import { RATE } from './audio';

/** Quieter than this is silence whatever came before. */
const FLOOR = 0.002;
/** A piece this much quieter than recent speech counts as a pause. */
const PAUSE_RATIO = 0.12;
const PAUSE_SECONDS = 0.6;
const MAX_SECONDS = 12;
/** Where a phrase that never pauses is cut: its quietest piece in this last part. */
const SEARCH_SECONDS = 3;
/** Sound kept from before speech starts, so that its first letter is not lost. */
const LEAD_SECONDS = 0.3;
const MIN_SPEECH_SECONDS = 0.25;

interface Piece {
  samples: Float32Array;
  level: number;
}

function join(pieces: Piece[]): Float32Array {
  const out = new Float32Array(pieces.reduce((sum, piece) => sum + piece.samples.length, 0));
  let at = 0;
  for (const { samples } of pieces) {
    out.set(samples, at);
    at += samples.length;
  }
  return out;
}

const length = (pieces: Piece[]) =>
  pieces.reduce((sum, piece) => sum + piece.samples.length, 0) / RATE;

export function createSegmenter() {
  let pieces: Piece[] = [];
  // How loud speech has been lately.
  let loud = 0;
  let speech = 0;
  let silence = 0;

  const threshold = () => Math.max(FLOOR, loud * PAUSE_RATIO);

  return {
    /** Takes 16 kHz sound. Returns a phrase when one has ended. */
    push(samples: Float32Array): Float32Array | null {
      let energy = 0;
      for (const value of samples) energy += value * value;
      const level = Math.sqrt(energy / (samples.length || 1));
      const seconds = samples.length / RATE;
      loud = Math.max(level, loud * 0.99);
      const spoken = level >= threshold();
      pieces.push({ samples, level });

      if (spoken) {
        speech += seconds;
        silence = 0;
      } else if (speech === 0) {
        while (length(pieces) > LEAD_SECONDS) pieces.shift();
        return null;
      } else {
        silence += seconds;
      }

      if (silence >= PAUSE_SECONDS) {
        const phrase = speech >= MIN_SPEECH_SECONDS ? join(pieces) : null;
        pieces = [];
        speech = silence = 0;
        return phrase;
      }
      if (length(pieces) < MAX_SECONDS) return null;

      let cut = pieces.length - 1;
      let after = 0;
      for (let i = pieces.length - 1; i > 0 && after < SEARCH_SECONDS; i -= 1) {
        const piece = pieces[i] as Piece;
        after += piece.samples.length / RATE;
        if (piece.level < (pieces[cut] as Piece).level) cut = i;
      }
      const phrase = join(pieces.slice(0, cut + 1));
      pieces = pieces.slice(cut + 1);
      speech = length(pieces);
      silence = 0;
      return phrase;
    },
    /** The phrase being spoken, for a first reading before it ends. */
    current(): Float32Array | null {
      return speech >= MIN_SPEECH_SECONDS ? join(pieces) : null;
    },
    reset(): void {
      pieces = [];
      speech = silence = 0;
    },
  };
}
