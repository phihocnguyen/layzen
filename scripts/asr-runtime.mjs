// Puts the sherpa-onnx browser runtime into dist/asr. It is downloaded once into
// vendor/, which is not committed. The license is Apache-2.0.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const VERSION = '1.13.5';
const NAME = `sherpa-onnx-wasm-simd-v${VERSION}-en-asr-zipformer`;
const URL = `https://github.com/k2-fsa/sherpa-onnx/releases/download/v${VERSION}/${NAME}.tar.bz2`;
const SHA256 = 'c8eb6a87d5c6763d3746c63ec90a039d44804492f31a7a828aefba9b2b6d5712';
const FILES = ['sherpa-onnx-wasm-main-asr.wasm', 'sherpa-onnx-wasm-main-asr.js', 'sherpa-onnx-asr.js'];

if (!FILES.every((file) => existsSync(`vendor/${NAME}/${file}`))) {
  console.log(`Downloading the speech runtime from ${URL}`);
  const response = await fetch(URL);
  if (!response.ok) throw new Error(`Download failed: ${response.status}`);
  const archive = Buffer.from(await response.arrayBuffer());
  const digest = createHash('sha256').update(archive).digest('hex');
  if (digest !== SHA256) throw new Error(`Unexpected checksum ${digest}`);
  mkdirSync('vendor', { recursive: true });
  writeFileSync('vendor/runtime.tar.bz2', archive);
  execFileSync('tar', ['-xjf', 'runtime.tar.bz2'], { cwd: 'vendor' });
}

mkdirSync('dist/asr', { recursive: true });
copyFileSync(`vendor/${NAME}/sherpa-onnx-wasm-main-asr.wasm`, 'dist/asr/sherpa-onnx-wasm-main-asr.wasm');
copyFileSync(`vendor/${NAME}/sherpa-onnx-asr.js`, 'dist/asr/api.js');
// The loader expects a 190 MB model packed beside it. Layzen brings its own.
const loader = readFileSync(`vendor/${NAME}/sherpa-onnx-wasm-main-asr.js`, 'utf8');
const packed = /loadPackage\(\{files:\[[^\]]*\],remote_package_size:\d+\}\)/;
if (!packed.test(loader)) throw new Error('The runtime loader is not the expected one.');
writeFileSync('dist/asr/asr.js', loader.replace(packed, 'loadPackage({files:[],remote_package_size:0})'));
writeFileSync(
  'dist/asr/NOTICE.txt',
  `sherpa-onnx ${VERSION} (https://github.com/k2-fsa/sherpa-onnx), Apache License 2.0.\nThe loader's packed model list was emptied.\n`,
);
