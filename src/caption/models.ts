// The speech models. They are downloaded when first needed and kept in the
// browser's cache; each file is pinned to one revision and checked.
import type { Language } from '../storage/caption';

export interface ModelFile {
  /** The name the recognizer is given. */
  name: 'encoder.onnx' | 'decoder.onnx' | 'joiner.onnx' | 'tokens.txt';
  url: string;
  size: number;
  sha256: string;
}

const HUB = 'https://huggingface.co';
const EN = `${HUB}/csukuangfj/sherpa-onnx-streaming-zipformer-en-2023-06-26/resolve/672fbf1b30579d6585301139bb363f42a0ad4a24`;
const VI = `${HUB}/doanhlt/cabin-asr-vi-zipformer-streaming-r1/resolve/3ce49550c9c4a90c6823e3d54e73b86f6cb29e47/package-c16`;
const CHUNK = 'epoch-99-avg-1-chunk-16-left-128';

const file = (name: ModelFile['name'], url: string, size: number, sha256: string): ModelFile => ({
  name,
  url,
  size,
  sha256,
});

export const MODELS: Record<Language, ModelFile[]> = {
  en: [
    file('encoder.onnx', `${EN}/encoder-${CHUNK}.int8.onnx`, 71083163, '563fde436d16cf7607cf408cd6b30909819d03162652ef389c2450ced3f45ac1'),
    file('decoder.onnx', `${EN}/decoder-${CHUNK}.onnx`, 2092621, '7bf787f90b194b307e5a4ad6a34fadb4e748304c35f78a8d66358a05b13ee6ef'),
    file('joiner.onnx', `${EN}/joiner-${CHUNK}.int8.onnx`, 259335, 'd944208d660d67c8d72cd2acaeac971fa5ceb8c80e76c1968148846fedd6e297'),
    file('tokens.txt', `${EN}/tokens.txt`, 5048, '49e3c2646595fd907228b3c6787069658f67b17377c60aeb8619c4551b2316fb'),
  ],
  vi: [
    file('encoder.onnx', `${VI}/encoder.int8.onnx`, 70489381, 'fa468179cc616b7d3b31e4cf411aae65db6dfb1cbd1f06920a710ce15cdaca1c'),
    file('decoder.onnx', `${VI}/decoder.onnx`, 5165084, '7dbd3221340c5d8a2768463201dd825a670c4976ea03f2dd56a5bfd422cc8a3e'),
    file('joiner.onnx', `${VI}/joiner.int8.onnx`, 1033417, '650e5a7aab2a7e38977b946561988edac98faa818ec243f7c9187b290e66b75a'),
    file('tokens.txt', `${VI}/tokens.txt`, 25847, 'f536d03c2e95ebd2930cf0abec88e823bd17d3c1933da7ae6a82db3b80605e15'),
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
  language: Language,
  progress: (percent: number) => void,
): Promise<{ name: string; bytes: Uint8Array<ArrayBuffer> }[]> {
  const cache = await caches.open(CACHE);
  const files = MODELS[language];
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
