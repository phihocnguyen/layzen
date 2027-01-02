// Holds the captured tab audio while captions are on.
import type { TranslationEvent } from '../caption/translate.worker';
import type { SpeechEvent } from '../caption/worker';
import { createListener, sendToBackground, type CaptionEvent } from '../shared/messaging';

interface Session {
  stream: MediaStream;
  context: AudioContext;
  workers: Worker[];
}

const report = (event: CaptionEvent) => void sendToBackground('caption/event', event);

let session: Session | null = null;

/** Words asked about, waiting for the translator. */
const questions = new Map<number, (meaning: string) => void>();
let asked = 0;

/** The translator of a document that only translates subtitle lines. */
let alone: Worker | null = null;

function lineTranslator(): Worker {
  if (alone) return alone;
  alone = new Worker('translate-worker.js', { type: 'module' });
  alone.onmessage = ({ data }: MessageEvent<TranslationEvent>) => {
    if (data.kind === 'answer') answer(data.id, data.text);
    else if (data.kind === 'failed') report({ kind: 'ended', message: data.message });
  };
  return alone;
}

function answer(id: number, text: string): void {
  questions.get(id)?.(text);
  questions.delete(id);
}

function translate({ text }: { text: string }): Promise<string> {
  const translator = session?.workers[1] ?? lineTranslator();
  const id = (asked += 1);
  return new Promise((resolve) => {
    questions.set(id, resolve);
    // The first question waits while the model is downloaded and started.
    setTimeout(() => {
      answer(id, '');
    }, 120_000);
    translator.postMessage({ id, text, final: true });
  });
}

function stop(): null {
  session?.workers.forEach((worker) => {
    worker.terminate();
  });
  session?.stream.getTracks().forEach((track) => {
    track.stop();
  });
  void session?.context.close();
  session = null;
  return null;
}

/** Starts the recognizer on the sound that arrives at `audio`, and the translator. */
function listen(audio: MessagePort): Worker[] {
  const speech = new Worker('caption-worker.js', { type: 'module' });
  const translator = new Worker('translate-worker.js', { type: 'module' });
  // The two download side by side; progress is over both.
  const totals = new Map<Worker, number>();
  const ready = new Set<Worker>();
  let have = 0;
  let shown = -1;

  function handle(worker: Worker, data: SpeechEvent | TranslationEvent): void {
    if (data.kind === 'progress') {
      totals.set(worker, data.total);
      have += data.received;
      const total = [...totals.values()].reduce((sum, value) => sum + value, 0);
      const progress = Math.floor((have / total) * 100);
      if (progress !== shown && !ready.size) {
        report({ kind: 'status', status: 'loading', progress: (shown = progress) });
      }
    } else if (data.kind === 'ready') {
      ready.add(worker);
      if (ready.size === 2) report({ kind: 'status', status: 'listening' });
    } else if (data.kind === 'lagging') {
      report({ kind: 'status', status: data.lagging ? 'lagging' : 'listening' });
    } else if (data.kind === 'text') {
      report({ kind: 'text', text: data.text, final: data.final });
      translator.postMessage({ text: data.text, final: data.final });
    } else if (data.kind === 'answer') {
      answer(data.id, data.text);
    } else if (data.kind === 'translation') {
      report({ kind: 'translation', text: data.text, final: data.final });
    } else {
      report({ kind: 'ended', message: data.message });
    }
  }

  for (const worker of [speech, translator]) {
    worker.onmessage = ({ data }: MessageEvent<SpeechEvent | TranslationEvent>) => {
      handle(worker, data);
    };
    worker.onerror = () => {
      report({ kind: 'ended', message: 'Live Caption stopped unexpectedly.' });
    };
  }
  report({ kind: 'status', status: 'loading', progress: 0 });
  speech.postMessage({ port: audio }, [audio]);
  return [speech, translator];
}

async function start({ streamId }: { streamId: string }): Promise<null> {
  stop();
  const stream = await navigator.mediaDevices.getUserMedia({
    // Chrome's own constraint names for a captured tab.
    audio: {
      mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: streamId },
    } as MediaTrackConstraints,
  });
  const context = new AudioContext();
  // Chrome silences a captured tab, so its sound is passed on to the speakers here.
  const source = context.createMediaStreamSource(stream);
  source.connect(context.destination);

  // A second branch goes to the recognizer: audio thread to worker, directly.
  await context.audioWorklet.addModule('caption-worklet.js');
  const tap = new AudioWorkletNode(context, 'layzen-tap', { numberOfOutputs: 0 });
  source.connect(tap);
  const channel = new MessageChannel();
  tap.port.postMessage({ port: channel.port1 }, [channel.port1]);
  session = { stream, context, workers: listen(channel.port2) };
  stream.getAudioTracks()[0]?.addEventListener('ended', () => {
    report({ kind: 'ended', message: '' });
  });
  return null;
}

chrome.runtime.onMessage.addListener(createListener('offscreen/start', start));
chrome.runtime.onMessage.addListener(createListener('offscreen/stop', stop));
chrome.runtime.onMessage.addListener(createListener('offscreen/translate', translate));
