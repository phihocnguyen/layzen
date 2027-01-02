// Recognizes speech away from the page and the audio thread.
import * as ort from 'onnxruntime-web/webgpu';

import { normalize, resample } from './audio';
import { clearOldModels, loadModel, SPEECH_MODELS, TRANSLATION_MODEL, type Device } from './models';
import { createParakeet } from './parakeet';
import { createSegmenter } from './segmenter';

export type SpeechEvent =
  | { kind: 'progress'; received: number; total: number }
  | { kind: 'ready' }
  | { kind: 'lagging'; lagging: boolean }
  | { kind: 'text'; text: string; final: boolean }
  | { kind: 'failed'; message: string };

const scope = self as unknown as {
  location: Location;
  postMessage: (event: SpeechEvent) => void;
  onmessage: (event: MessageEvent<{ port: MessagePort }>) => void;
};

/** How often the phrase still being spoken is read again. */
const PARTIAL_MS = 400;
/** Phrases waiting beyond this are dropped, so that captions stay current. */
const MAX_WAITING = 2;

async function run(port: MessagePort): Promise<void> {
  ort.env.wasm.wasmPaths = new URL('ort/', scope.location.href).href;
  // Without a usable graphics card the processor does the work, only more slowly.
  const gpu = (navigator as { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu;
  const device: Device = (await gpu?.requestAdapter()) ? 'webgpu' : 'wasm';
  ort.env.wasm.numThreads = device === 'webgpu' ? 1 : 4;

  const model = SPEECH_MODELS[device];
  const total = model.reduce((sum, file) => sum + file.size, 0);
  await clearOldModels([...model, ...TRANSLATION_MODEL]);
  const files = await loadModel(model, (received) => {
    scope.postMessage({ kind: 'progress', received, total });
  });
  const recognize = await createParakeet(files, device);
  // The first run prepares the graphics card, which would delay the first caption.
  await recognize(new Float32Array(16000));

  const segmenter = createSegmenter();
  const waiting: Float32Array[] = [];
  let busy = false;
  let lagging = false;
  let partialAt = 0;

  async function read(samples: Float32Array, final: boolean): Promise<void> {
    const text = await recognize(normalize(samples));
    // A first reading that a finished phrase has overtaken is not shown.
    if (text && (final || !waiting.length)) scope.postMessage({ kind: 'text', text, final });
  }

  async function work(): Promise<void> {
    if (busy) return;
    busy = true;
    try {
      for (let phrase = waiting.shift(); phrase; phrase = waiting.shift()) {
        await read(phrase, true);
      }
      const current = segmenter.current();
      if (current && Date.now() - partialAt >= PARTIAL_MS) {
        partialAt = Date.now();
        await read(current, false);
      }
    } finally {
      busy = false;
    }
  }

  const fail = (error: unknown) => {
    scope.postMessage({ kind: 'failed', message: message(error) });
  };
  port.onmessage = ({ data }: MessageEvent<{ samples: Float32Array; rate: number }>) => {
    const phrase = segmenter.push(resample(data.samples, data.rate));
    if (phrase) waiting.push(phrase);
    const behind = waiting.length > MAX_WAITING;
    if (behind) waiting.splice(0, waiting.length - MAX_WAITING);
    if (behind !== lagging && (behind || !waiting.length)) {
      lagging = behind;
      scope.postMessage({ kind: 'lagging', lagging });
    }
    work().catch(fail);
  };
  scope.postMessage({ kind: 'ready' });
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

scope.onmessage = ({ data }) => {
  run(data.port).catch((error: unknown) => {
    scope.postMessage({ kind: 'failed', message: message(error) });
  });
};
