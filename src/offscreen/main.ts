// Holds the captured tab audio while captions are on.
import { createListener, sendToBackground } from '../shared/messaging';

interface Session {
  stream: MediaStream;
  context: AudioContext;
}

let session: Session | null = null;

function stop(): null {
  session?.stream.getTracks().forEach((track) => {
    track.stop();
  });
  void session?.context.close();
  session = null;
  return null;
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
  session = { stream, context };
  stream.getAudioTracks()[0]?.addEventListener('ended', () => {
    void sendToBackground('caption/event', { kind: 'ended', message: '' });
  });
  return null;
}

chrome.runtime.onMessage.addListener(createListener('offscreen/start', start));
chrome.runtime.onMessage.addListener(createListener('offscreen/stop', stop));
