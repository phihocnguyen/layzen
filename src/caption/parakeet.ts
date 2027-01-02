// Runs Parakeet TDT: NeMo's mel front end, the encoder, on the graphics card if
// there is one, then a greedy transducer loop, which stays on the processor.
import * as ort from 'onnxruntime-web/webgpu';

import type { Device } from './models';

const STATE = [2, 1, 640];
/** Guards against a model that keeps writing without moving on. */
const MAX_TOKENS_PER_FRAME = 10;

export interface Logits {
  token: number;
  /** How many frames to move on. */
  step: number;
}

/**
 * The transducer's greedy search over `frames` frames. `decode` reads one frame
 * after the last token written, and `keep` is told when that token was new.
 */
export async function greedy(
  frames: number,
  blank: number,
  decode: (frame: number, last: number) => Promise<Logits>,
  keep: () => void,
): Promise<number[]> {
  const tokens: number[] = [];
  let here = 0;
  for (let frame = 0; frame < frames; ) {
    const { token, step: wanted } = await decode(frame, tokens.at(-1) ?? blank);
    let step = wanted;
    if (token !== blank) {
      tokens.push(token);
      keep();
      here += 1;
    }
    if (step === 0 && (token === blank || here >= MAX_TOKENS_PER_FRAME)) step = 1;
    if (step) here = 0;
    frame += step;
  }
  return tokens;
}

/** The vocabulary marks where a word starts with `▁`. */
export function detokenize(pieces: string[]): string {
  return pieces.join('').replaceAll('▁', ' ').trim();
}

function largest(values: Float32Array, from: number, to: number): number {
  let at = from;
  for (let i = from + 1; i < to; i += 1) if ((values[i] as number) > (values[at] as number)) at = i;
  return at - from;
}

const int = (value: number, dims: number[]) => new ort.Tensor('int32', Int32Array.of(value), dims);

export async function createParakeet(
  files: Map<string, Uint8Array>,
  device: Device,
): Promise<(samples: Float32Array) => Promise<string>> {
  const open = (name: string, provider: 'wasm' | 'webgpu') => {
    const bytes = files.get(name);
    if (!bytes) throw new Error(`The speech model lacks ${name}.`);
    return ort.InferenceSession.create(bytes, { executionProviders: [provider] });
  };
  const mel = await open('nemo128.onnx', 'wasm');
  const encoder = await open(`encoder-model.${device === 'webgpu' ? 'fp16' : 'int8'}.onnx`, device);
  const decoder = await open('decoder_joint-model.int8.onnx', 'wasm');
  const vocabulary = new TextDecoder()
    .decode(files.get('vocab.txt'))
    .trim()
    .split('\n')
    .map((line) => line.split(' ')[0] ?? '');
  const blank = vocabulary.length - 1;

  return async (samples) => {
    const front = await mel.run({
      waveforms: new ort.Tensor('float32', samples, [1, samples.length]),
      waveforms_lens: new ort.Tensor('int64', BigInt64Array.of(BigInt(samples.length)), [1]),
    });
    const [signal, signalLength] = mel.outputNames.map((name) => front[name] as ort.Tensor) as [
      ort.Tensor,
      ort.Tensor,
    ];
    const encoded = await encoder.run({ audio_signal: signal, length: signalLength });
    const output = encoded.outputs as ort.Tensor;
    const data = Float32Array.from((await output.getData()) as Float32Array);
    const [, size = 0, stride = 0] = output.dims;
    const frames = Number((await (encoded.encoded_lengths as ort.Tensor).getData())[0]);

    const empty = () => new ort.Tensor('float32', new Float32Array(2 * 640), STATE);
    let state1: ort.Tensor = empty();
    let state2: ort.Tensor = empty();
    let next1 = state1;
    let next2 = state2;
    const column = new Float32Array(size);

    const tokens = await greedy(
      frames,
      blank,
      async (frame, last) => {
        for (let d = 0; d < size; d += 1) column[d] = data[d * stride + frame] as number;
        const result = await decoder.run({
          encoder_outputs: new ort.Tensor('float32', column, [1, size, 1]),
          targets: int(last, [1, 1]),
          target_length: int(1, [1]),
          input_states_1: state1,
          input_states_2: state2,
        });
        next1 = result.output_states_1 as ort.Tensor;
        next2 = result.output_states_2 as ort.Tensor;
        const logits = (result.outputs as ort.Tensor).data as Float32Array;
        return {
          token: largest(logits, 0, vocabulary.length),
          step: largest(logits, vocabulary.length, logits.length),
        };
      },
      () => {
        state1 = next1;
        state2 = next2;
      },
    );
    return detokenize(tokens.map((token) => vocabulary[token] ?? ''));
  };
}
