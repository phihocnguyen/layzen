// Copies ONNX Runtime's WebAssembly into dist/ort: an extension may not load code
// from elsewhere. The license is MIT.
import { copyFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';

mkdirSync('dist/ort', { recursive: true });
for (const extension of ['mjs', 'wasm']) {
  const file = `ort-wasm-simd-threaded.asyncify.${extension}`;
  copyFileSync(`node_modules/onnxruntime-web/dist/${file}`, `dist/ort/${file}`);
}
// The bundler emits a second copy that nothing loads, since the path is always set.
for (const file of readdirSync('dist/assets')) {
  if (file.startsWith('ort-wasm')) rmSync(`dist/assets/${file}`);
}
