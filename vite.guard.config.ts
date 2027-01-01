import { defineConfig } from 'vite';

// The pop-up guard runs in the page's world, as its own small classic script.
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    copyPublicDir: false,
    lib: {
      entry: 'src/protect/guard.ts',
      formats: ['iife'],
      name: 'layzenGuardScript',
      fileName: () => 'guard.js',
    },
  },
});
