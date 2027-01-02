// The speech and translation models. They are downloaded when first needed and
// kept in the browser's cache; each file is pinned to one revision and checked.

export interface ModelFile {
  /** The path the model's code asks for. */
  name: string;
  url: string;
  size: number;
  sha256: string;
}

const hub = (repository: string, revision: string) => {
  const base = `https://huggingface.co/${repository}/resolve/${revision}`;
  return (name: string, size: number, sha256: string): ModelFile => ({
    name,
    url: `${base}/${name}`,
    size,
    sha256,
  });
};

// NVIDIA Parakeet TDT 0.6b v2, CC-BY-4.0, exported to ONNX by istupakov.
const parakeet = hub('istupakov/parakeet-tdt-0.6b-v2-onnx', '13288b36e8b7a7e90d46f10cae60d9c5ec7b1d45');

const shared = [
  parakeet('decoder_joint-model.int8.onnx', 9716793, '097d6c656ab40d266b8030c369a4d836934cb7f3aaea7b8827a37784a1b6ee19'),
  parakeet('nemo128.onnx', 138778, '52a876971ab68a567d3654ae5790234601146ca2808381204e00fdc5b99a3c07'),
  parakeet('vocab.txt', 9384, 'ec182b70dd42113aff6c5372c75cac58c952443eb22322f57bbd7f53977d497d'),
];

export type Device = 'webgpu' | 'wasm';

/** The encoder suits where it runs: 16-bit for a graphics card, 8-bit for a processor. */
export const SPEECH_MODELS: Record<Device, ModelFile[]> = {
  webgpu: [
    parakeet('encoder-model.fp16.onnx', 1393389769, '3068105720c871cf31cf00230311fb545e0382c40f9c626d5308213ca75dd4a0'),
    ...shared,
  ],
  wasm: [
    parakeet('encoder-model.int8.onnx', 636386400, '4aa078000b297e76b2620d1d07becfb1fd612971845fd3e27fcca35e9114d89d'),
    ...shared,
  ],
};

// VietAI envit5, OpenRAIL, exported to ONNX and quantized by bccaibang.
const envit5 = hub('bccaibang/envit5-translation-onnx', 'd7c55691e64fcdd78c331c4ddfd17b86efff8039');

export const TRANSLATION_MODEL: ModelFile[] = [
  envit5('config.json', 753, '62756c65cc507a8af17b4308294b1b5316cf64a0718376643063c80d03df6a0d'),
  envit5('generation_config.json', 142, 'cfe562fde69b1a56fdff00b19a5245fce8939aa710d63a7d89dbc6efd7fb06c2'),
  envit5('tokenizer.json', 3498612, '0259b4f22432fbd4229bb3c6df7be4ebeeed07775b5b4356680a73f418189564'),
  envit5('tokenizer_config.json', 10398, '07f329753f859502f6457eca6c0694740495cad0df6bcc5fadc3afd717a2c5c9'),
  envit5('onnx/encoder_model_quantized.onnx', 123788446, 'f63be8c9f19a020eee45295e86aae103aec1839c04eb284e1574f3271057ad77'),
  envit5('onnx/decoder_model_merged_quantized.onnx', 191443332, 'e8e0745ab61166c29428c201d29061bef0690da1f0ae8106d55325736f45f469'),
];

const CACHE = 'layzen-speech-models';

async function digest(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function download(
  model: ModelFile,
  received: (bytes: number) => void,
): Promise<Uint8Array<ArrayBuffer>> {
  const response = await fetch(model.url);
  if (!response.ok || !response.body) {
    throw new Error(`A model could not be downloaded (${String(response.status)}).`);
  }
  const bytes = new Uint8Array(model.size);
  const reader = response.body.getReader();
  let at = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (at + value.length > model.size) throw new Error('A model file is larger than expected.');
    bytes.set(value, at);
    at += value.length;
    received(value.length);
  }
  if (at !== model.size || (await digest(bytes)) !== model.sha256) {
    throw new Error('A downloaded model file is damaged.');
  }
  return bytes;
}

/** Removes files that an update replaced, which would otherwise stay on the disk. */
export async function clearOldModels(wanted: ModelFile[]): Promise<void> {
  const cache = await caches.open(CACHE);
  const urls = new Set(wanted.map((model) => model.url));
  for (const request of await cache.keys()) {
    if (!urls.has(request.url)) await cache.delete(request);
  }
}

/** A model's files by name, from the cache or downloaded. `received` counts bytes. */
export async function loadModel(
  files: ModelFile[],
  received: (bytes: number) => void,
): Promise<Map<string, Uint8Array<ArrayBuffer>>> {
  const cache = await caches.open(CACHE);
  const loaded = new Map<string, Uint8Array<ArrayBuffer>>();
  for (const model of files) {
    const cached = await cache.match(model.url);
    let bytes: Uint8Array<ArrayBuffer>;
    if (cached) {
      // Checked when it was stored.
      bytes = new Uint8Array(await cached.arrayBuffer());
      received(model.size);
    } else {
      bytes = await download(model, received);
      // Storing a large file can take minutes, so captions do not wait for it. If
      // they are turned off first, the file is downloaded again next time.
      cache.put(model.url, new Response(bytes)).catch((error: unknown) => {
        console.warn('Layzen could not keep a model file.', error);
      });
    }
    loaded.set(model.name, bytes);
  }
  return loaded;
}
