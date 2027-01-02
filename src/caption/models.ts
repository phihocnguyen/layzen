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
      await cache.put(model.url, new Response(bytes));
    }
    loaded.set(model.name, bytes);
  }
  return loaded;
}
