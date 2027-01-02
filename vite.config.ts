import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  worker: { format: 'es' },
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
        'caption-worker': 'src/caption/worker.ts',
        'translate-worker': 'src/caption/translate.worker.ts',
        background: 'src/background/index.ts',
      },
      output: {
        // manifest.json and the offscreen document refer to these by fixed names.
        entryFileNames: (chunk) =>
          ['background', 'caption-worker', 'translate-worker'].includes(chunk.name) ? `${chunk.name}.js` : 'assets/[name]-[hash].js',
      },
    },
  },
});
