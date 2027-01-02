// Timed lines of subtitles.

export interface Cue {
  /** Seconds from the start of the video. */
  start: number;
  end: number;
  text: string;
}

export interface Line {
  text: string;
  offset: number;
  duration: number;
}

const MAX_CUES = 20000;
const MAX_TEXT = 400;

/** `unit` is how many of the lines' units make a second. A line stays until the next begins. */
export function toCues(lines: Line[], unit: number): Cue[] {
  const cues = lines.slice(0, MAX_CUES).flatMap(({ text, offset, duration }) => {
    const clean = text.replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT);
    const start = offset / unit;
    const end = start + duration / unit;
    return clean && Number.isFinite(end) ? [{ start, end, text: clean }] : [];
  });
  return cues.map((cue, index) => {
    const next = cues[index + 1];
    return next && next.start < cue.end ? { ...cue, end: next.start } : cue;
  });
}

/** The line shown at `time`, found by halving since a film has thousands. */
export function cueAt(cues: Cue[], time: number): Cue | null {
  let low = 0;
  let high = cues.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    const cue = cues[middle] as Cue;
    if (time < cue.start) high = middle - 1;
    else if (time >= cue.end) low = middle + 1;
    else return cue;
  }
  return null;
}
