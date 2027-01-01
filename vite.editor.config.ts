import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The visual editor, injected on demand. Like any content script it is one file without imports.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Library builds leave this in place, and content scripts have no `process`.
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    outDir: 'dist',
    // Adds to the output of the main build.
    emptyOutDir: false,
    copyPublicDir: false,
    minify: true,
    lib: {
      entry: 'src/editor/entry.ts',
      formats: ['iife'],
      name: 'layzenEditor',
      fileName: () => 'editor.js',
    },
  },
});
