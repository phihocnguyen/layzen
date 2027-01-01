// Recognizes speech away from the page and the audio thread.
import type { CaptionEvent } from '../shared/messaging';
import type { Language } from '../storage/caption';
import { createAutoGain, toSentence } from './audio';
import { loadModel } from './models';

// What the sherpa-onnx runtime puts into the worker's scope.
interface Stream {
  acceptWaveform: (rate: number, samples: Float32Array) => void;
}
interface Recognizer {
  createStream: () => Stream;
  isReady: (stream: Stream) => boolean;
  decode: (stream: Stream) => void;
  isEndpoint: (stream: Stream) => boolean;
  reset: (stream: Stream) => void;
  getResult: (stream: Stream) => { text: string };
}
interface Runtime {
  FS_createDataFile: (
    parent: string,
    name: string,
    data: Uint8Array,
    read: boolean,
    write: boolean,
    own: boolean,
  ) => void;
}
declare function importScripts(...urls: string[]): void;
declare function createOnlineRecognizer(runtime: Runtime, config: object): Recognizer;
const scope = self as unknown as {
  Module: object;
  postMessage: (event: CaptionEvent) => void;
  onmessage: (event: MessageEvent<{ language: Language; port: MessagePort }>) => void;
};

/** Sound waiting longer than this is dropped, so that captions stay current. */
const MAX_LAG_MS = 2000;

async function startRuntime(): Promise<Runtime> {
  const ready = new Promise<void>((resolve) => {
    scope.Module = {
      locateFile: (path: string) => `asr/${path}`,
      getPreloadedPackage: () => new ArrayBuffer(0),
      onRuntimeInitialized: resolve,
    };
  });
  importScripts('asr/asr.js', 'asr/api.js');
  await ready;
  return scope.Module as Runtime;
}

async function run(language: Language, port: MessagePort): Promise<void> {
  const report = (status: 'loading' | 'listening' | 'lagging', progress = 0) => {
    scope.postMessage({ kind: 'status', status, progress });
  };
  report('loading');
  const files = await loadModel(language, (percent) => {
    report('loading', percent);
  });
  const runtime = await startRuntime();
  for (const { name, bytes } of files) {
    runtime.FS_createDataFile('/', name, bytes, true, false, true);
  }
  const recognizer = createOnlineRecognizer(runtime, {
    featConfig: { sampleRate: 16000, featureDim: 80 },
    modelConfig: {
      transducer: { encoder: '/encoder.onnx', decoder: '/decoder.onnx', joiner: '/joiner.onnx' },
      tokens: '/tokens.txt',
      numThreads: 1,
      provider: 'cpu',
      debug: 0,
      modelType: '',
    },
    decodingMethod: 'greedy_search',
    maxActivePaths: 4,
    // A pause ends a sentence.
    enableEndpoint: 1,
    rule1MinTrailingSilence: 2.4,
    rule2MinTrailingSilence: 0.8,
    rule3MinUtteranceLength: 20,
  });
  const stream = recognizer.createStream();
  const louder = createAutoGain();
  let shown = '';
  let lagging = false;

  port.onmessage = ({ data }: MessageEvent<{ samples: Float32Array; rate: number; at: number }>) => {
    if (Date.now() - data.at > MAX_LAG_MS) {
      if (!lagging) {
        lagging = true;
        recognizer.reset(stream);
        report('lagging');
      }
      return;
    }
    if (lagging) {
      lagging = false;
      report('listening');
    }
    stream.acceptWaveform(data.rate, louder(data.samples));
    while (recognizer.isReady(stream)) recognizer.decode(stream);
    const text = toSentence(recognizer.getResult(stream).text);
    const final = recognizer.isEndpoint(stream);
    if (text && (final || text !== shown)) scope.postMessage({ kind: 'text', text, final });
    shown = final ? '' : text;
    if (final) recognizer.reset(stream);
  };
  report('listening');
}

scope.onmessage = ({ data }) => {
  run(data.language, data.port).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    scope.postMessage({ kind: 'ended', message });
  });
};
