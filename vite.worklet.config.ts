import { defineConfig } from 'vite';

// The speech worklet, a classic script of its own.
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    copyPublicDir: false,
    lib: {
      entry: 'src/caption/worklet.ts',
      formats: ['iife'],
      name: 'layzenCaption_worklet',
      fileName: () => 'caption-worklet.js',
    },
  },
});
