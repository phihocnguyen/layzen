// The English speech model. It also learnt from podcasts and videos
// (GigaSpeech), not only read books, which casual speech needs. It is downloaded
// when first needed and kept in the browser's cache; each file is pinned to one
// revision and checked.
export interface ModelFile {
  /** The name the recognizer is given. */
  name: 'encoder.onnx' | 'decoder.onnx' | 'joiner.onnx' | 'tokens.txt';
  url: string;
  size: number;
  sha256: string;
}

const BASE = `https://huggingface.co/csukuangfj/sherpa-onnx-streaming-zipformer-en-2023-06-21/resolve/9a65b6ea94c311ca770c2bf895b30f456a22d703`;
const CHUNK = 'epoch-99-avg-1';

const file = (name: ModelFile['name'], url: string, size: number, sha256: string): ModelFile => ({
  name,
  url,
  size,
  sha256,
});

export const MODEL: ModelFile[] = [
  file('encoder.onnx', `${BASE}/encoder-${CHUNK}.int8.onnx`, 187823992, '32c98281c7bd8b63e3e142d007251b37f120572e8fdea9a4f5a79ce22b10ec4f'),
  file('decoder.onnx', `${BASE}/decoder-${CHUNK}.onnx`, 2092566, '9da02b77cb08826756ec6a88635f35a40374e4164e7c6359121a9145958a6ceb'),
  file('joiner.onnx', `${BASE}/joiner-${CHUNK}.int8.onnx`, 259335, '831477d390e59a61f1b6a6f763b9903e6c6366ff6034f1ddba613be82637122f'),
  file('tokens.txt', `${BASE}/tokens.txt`, 5048, '49e3c2646595fd907228b3c6787069658f67b17377c60aeb8619c4551b2316fb'),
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
    throw new Error(`The speech model could not be downloaded (${String(response.status)}).`);
  }
  const bytes = new Uint8Array(model.size);
  const reader = response.body.getReader();
  let at = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (at + value.length > model.size) throw new Error('The speech model is larger than expected.');
    bytes.set(value, at);
    at += value.length;
    received(value.length);
  }
  if (at !== model.size || (await digest(bytes)) !== model.sha256) {
    throw new Error('The downloaded speech model is damaged.');
  }
  return bytes;
}

/** The model's files, from the cache or downloaded. `progress` is 0 to 100. */
export async function loadModel(
  progress: (percent: number) => void,
): Promise<{ name: string; bytes: Uint8Array<ArrayBuffer> }[]> {
  const cache = await caches.open(CACHE);
  // A model that an update replaced would otherwise stay on the disk for good.
  const wanted = new Set(MODEL.map((model) => model.url));
  for (const request of await cache.keys()) {
    if (!wanted.has(request.url)) await cache.delete(request);
  }
  const files = MODEL;
  const total = files.reduce((sum, model) => sum + model.size, 0);
  let have = 0;
  let shown = -1;
  const count = (bytes: number) => {
    have += bytes;
    const percent = Math.floor((have / total) * 100);
    if (percent !== shown) progress((shown = percent));
  };
  const loaded = [];
  for (const model of files) {
    const cached = await cache.match(model.url);
    let bytes: Uint8Array<ArrayBuffer>;
    if (cached) {
      // Checked when it was stored.
      bytes = new Uint8Array(await cached.arrayBuffer());
      count(model.size);
    } else {
      bytes = await download(model, count);
      await cache.put(model.url, new Response(bytes));
    }
    loaded.push({ name: model.name, bytes });
  }
  return loaded;
}
