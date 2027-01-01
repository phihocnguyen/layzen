import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // Extension pages load from disk in Chrome, so the preload polyfill is not needed.
    modulePreload: { polyfill: false },
    rolldownOptions: {
      input: {
        popup: 'popup.html',
        options: 'options.html',
        offscreen: 'offscreen.html',
        background: 'src/background/index.ts',
      },
      output: {
        // manifest.json refers to the service worker by a fixed name.
        entryFileNames: (chunk) =>
          chunk.name === 'background' ? 'background.js' : 'assets/[name]-[hash].js',
      },
    },
  },
});
