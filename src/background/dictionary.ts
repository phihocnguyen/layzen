// Looks words up for the captions. The dictionary is read once and kept while the
// worker lives; a word it lacks goes to the translation model.
import type { Answer } from '../caption/card';
import { lookup, normalizeWord, type Dictionary } from '../dictionary/lookup';
import { sendToBackground } from '../shared/messaging';

let loading: Promise<Dictionary> | null = null;

async function read(): Promise<Dictionary> {
  const response = await fetch(chrome.runtime.getURL('dictionary/en-vi.json.gz'));
  if (!response.ok || !response.body) throw new Error('The dictionary could not be read.');
  const text = response.body.pipeThrough(new DecompressionStream('gzip'));
  return (await new Response(text).json()) as Dictionary;
}

export async function defineWord({ word }: { word: string }): Promise<Answer> {
  loading ??= read().catch((error: unknown) => {
    loading = null;
    throw error;
  });
  const found = lookup(await loading, word);
  if (found) return { kind: 'entry', found };
  const asked = normalizeWord(word);
  if (!asked) return { kind: 'none' };
  // Reaches the offscreen document, which holds the model while captions are on.
  const reply = await sendToBackground('offscreen/translate', { text: asked });
  return reply.ok && reply.data ? { kind: 'machine', meaning: reply.data } : { kind: 'none' };
}
