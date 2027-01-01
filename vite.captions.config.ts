import { defineConfig } from 'vite';

// The captions shown on a page, injected on demand.
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    copyPublicDir: false,
    lib: {
      entry: 'src/content/captions.ts',
      formats: ['iife'],
      name: 'layzenCaptions',
      fileName: () => 'captions.js',
    },
  },
});
