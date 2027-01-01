// Runs on the audio thread: collects 100 ms of mono sound and hands it on.
declare const sampleRate: number;
declare class AudioWorkletProcessor {
  readonly port: MessagePort;
}
declare function registerProcessor(name: string, processor: new () => AudioWorkletProcessor): void;

class Tap extends AudioWorkletProcessor {
  private out: MessagePort | null = null;
  private buffer = new Float32Array(Math.round(sampleRate / 10));
  private filled = 0;

  constructor() {
    super();
    this.port.onmessage = ({ data }: MessageEvent<{ port: MessagePort }>) => {
      this.out = data.port;
    };
  }

  process(inputs: Float32Array[][]): boolean {
    const channels = inputs[0] ?? [];
    const length = channels[0]?.length ?? 0;
    for (let i = 0; i < length; i += 1) {
      let sum = 0;
      for (const channel of channels) sum += channel[i] ?? 0;
      this.buffer[this.filled++] = sum / channels.length;
      if (this.filled === this.buffer.length) {
        // The time tells the worker how far behind it has fallen.
        this.out?.postMessage({ samples: this.buffer, rate: sampleRate, at: Date.now() });
        this.filled = 0;
      }
    }
    return true;
  }
}

registerProcessor('layzen-tap', Tap);
