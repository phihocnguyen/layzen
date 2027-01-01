import { defineConfig } from 'vite';

// The advert hiding script runs in every frame, so it stays small and separate.
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    copyPublicDir: false,
    lib: {
      entry: 'src/content/hide.ts',
      formats: ['iife'],
      name: 'layzenHideScript',
      fileName: () => 'hide.js',
    },
  },
});
