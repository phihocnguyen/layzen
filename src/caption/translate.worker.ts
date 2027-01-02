// Translates English into Vietnamese, on the processor so that the graphics card
// is left to the recognizer.
import { env, pipeline } from '@huggingface/transformers';

import { clauses, remembering } from './clauses';
import { loadModel, TRANSLATION_MODEL } from './models';

export type TranslationEvent =
  | { kind: 'progress'; received: number; total: number }
  | { kind: 'ready' }
  | { kind: 'translation'; text: string; final: boolean }
  | { kind: 'answer'; id: number; text: string }
  | { kind: 'failed'; message: string };

const scope = self as unknown as {
  location: Location;
  crossOriginIsolated: boolean;
  postMessage: (event: TranslationEvent) => void;
  onmessage: (event: MessageEvent<{ text: string; final: boolean; id?: number }>) => void;
};

const REPOSITORY = 'bccaibang/envit5-translation-onnx';
/** Finished phrases waiting beyond this are dropped, so that the Vietnamese stays current. */
const MAX_WAITING = 2;

type Translate = (text: string, options: object) => Promise<{ translation_text: string }[]>;

async function load(): Promise<Translate> {
  const total = TRANSLATION_MODEL.reduce((sum, file) => sum + file.size, 0);
  const files = await loadModel(TRANSLATION_MODEL, (received) => {
    scope.postMessage({ kind: 'progress', received, total });
  });
  // The library is handed the checked files and asks the network for nothing.
  env.allowRemoteModels = false;
  env.allowLocalModels = true;
  env.useBrowserCache = false;
  env.useWasmCache = false;
  env.useCustomCache = true;
  env.customCache = {
    match: (key: string) => {
      const bytes = [...files].find(([name]) => key.endsWith(`${REPOSITORY}/${name}`))?.[1];
      return Promise.resolve(bytes && new Response(bytes));
    },
    put: () => Promise.resolve(),
  };
  const wasm = env.backends.onnx.wasm as { wasmPaths?: string; numThreads?: number };
  wasm.wasmPaths = new URL('ort/', scope.location.href).href;
  wasm.numThreads = scope.crossOriginIsolated ? 4 : 1;
  const translate = await pipeline('translation', REPOSITORY, { device: 'wasm', dtype: 'q8' });
  return translate as unknown as Translate;
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));
const fail = (error: unknown) => {
  scope.postMessage({ kind: 'failed', message: message(error) });
};

// Finished phrases wait their turn. Of the phrase still being said only the
// newest reading is worth translating.
const waiting: string[] = [];
const asked: { id: number; text: string }[] = [];
let partial = '';
let translate: ((clause: string) => Promise<string>) | null = null;
let busy = false;

function next(): { text: string; final: boolean } | null {
  const done = waiting.shift();
  if (done) return { text: done, final: true };
  const text = partial;
  partial = '';
  return text ? { text, final: false } : null;
}

async function work(): Promise<void> {
  if (busy || !translate) return;
  busy = true;
  try {
    for (;;) {
      // Someone is waiting for a word they asked about, so it goes first.
      const question = asked.shift();
      if (question) {
        scope.postMessage({ kind: 'answer', id: question.id, text: await translate(question.text) });
        continue;
      }
      const job = next();
      if (!job) break;
      const parts: string[] = [];
      for (const clause of clauses(job.text)) parts.push(await translate(clause));
      const vietnamese = parts.join(' ').trim();
      // A first reading that its finished phrase has overtaken is not shown.
      if (vietnamese && (job.final || !waiting.length)) {
        scope.postMessage({ kind: 'translation', text: vietnamese, final: job.final });
      }
    }
  } finally {
    busy = false;
  }
}

scope.onmessage = ({ data }) => {
  if (data.id !== undefined) {
    asked.push({ id: data.id, text: data.text });
  } else if (data.final) {
    waiting.push(data.text);
    waiting.splice(0, waiting.length - MAX_WAITING);
    partial = '';
  } else {
    partial = data.text;
  }
  work().catch(fail);
};

load()
  .then((loaded) => {
    translate = remembering(async (clause) => {
      // The model was taught to be told which language it reads.
      const [result] = await loaded(`en: ${clause}`, { max_new_tokens: 120 });
      return result?.translation_text.replace(/^vi:\s*/, '').trim() ?? '';
    });
    scope.postMessage({ kind: 'ready' });
    return work();
  })
  .catch(fail);
