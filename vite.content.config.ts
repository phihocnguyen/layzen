import { defineConfig } from 'vite';

// Chrome injects content scripts as classic scripts, so this bundle is a single file without imports.
export default defineConfig({
  build: {
    outDir: 'dist',
    // Adds to the output of the main build.
    emptyOutDir: false,
    copyPublicDir: false,
    minify: true,
    lib: {
      entry: 'src/content/index.ts',
      formats: ['iife'],
      name: 'layzenContent',
      fileName: () => 'content.js',
    },
  },
});
