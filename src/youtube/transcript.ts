// A video's own subtitles, through the youtube-transcript library.
import { fetchTranscript } from 'youtube-transcript';

import { toCues, type Cue } from './cues';

const TIMEOUT_MS = 8000;

/** The subtitles in a language, written as `en` or a variant such as `en-GB`. */
async function inLanguage(id: string, language: string): Promise<Cue[] | null> {
  // The library counts in milliseconds or in seconds depending on what YouTube
  // sent, so the reply is looked at on its way through.
  let unit = 1;
  const request: typeof fetch = async (input, init) => {
    const reply = await fetch(input, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    const body = await reply.clone().text();
    if (body.includes('<p t="')) unit = 1000;
    return reply;
  };
  const read = async (lang: string) => {
    const lines = await fetchTranscript(id, { lang, fetch: request });
    const cues = toCues(lines, unit);
    return cues.length ? cues : null;
  };
  try {
    return await read(language);
  } catch (error) {
    const offered = /Available languages: (.*)$/.exec(error instanceof Error ? error.message : '')?.[1];
    const variant = offered?.split(', ').find((code) => code.startsWith(`${language}-`));
    return variant ? await read(variant).catch(() => null) : null;
  }
}

export interface Subtitles {
  videoId: string;
  english: Cue[];
  /** The video's own Vietnamese subtitles, if it has them. */
  vietnamese: Cue[] | null;
}

export async function getSubtitles(id: string): Promise<Subtitles | null> {
  const english = await inLanguage(id, 'en');
  return english && { videoId: id, english, vietnamese: await inLanguage(id, 'vi') };
}
