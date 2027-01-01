import { defineConfig } from 'vite';

// The speech worker, a classic script of its own.
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    copyPublicDir: false,
    lib: {
      entry: 'src/caption/worker.ts',
      formats: ['iife'],
      name: 'layzenCaption_worker',
      fileName: () => 'caption-worker.js',
    },
  },
});
