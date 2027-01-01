// Holds the captured tab audio while captions are on.
import { createListener, sendToBackground, type CaptionEvent } from '../shared/messaging';
import type { Language } from '../storage/caption';

interface Session {
  stream: MediaStream;
  context: AudioContext;
  worker: Worker;
}

const report = (event: CaptionEvent) => void sendToBackground('caption/event', event);

let session: Session | null = null;

function stop(): null {
  session?.worker.terminate();
  session?.stream.getTracks().forEach((track) => {
    track.stop();
  });
  void session?.context.close();
  session = null;
  return null;
}

async function start({
  streamId,
  language,
}: {
  streamId: string;
  language: Language;
}): Promise<null> {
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
  const worker = new Worker('caption-worker.js');
  worker.onmessage = ({ data }: MessageEvent<CaptionEvent>) => {
    report(data);
  };
  worker.onerror = () => {
    report({ kind: 'ended', message: 'Speech recognition stopped unexpectedly.' });
  };
  worker.postMessage({ language, port: channel.port2 }, [channel.port2]);
  session = { stream, context, worker };
  stream.getAudioTracks()[0]?.addEventListener('ended', () => {
    report({ kind: 'ended', message: '' });
  });
  return null;
}

chrome.runtime.onMessage.addListener(createListener('offscreen/start', start));
chrome.runtime.onMessage.addListener(createListener('offscreen/stop', stop));
