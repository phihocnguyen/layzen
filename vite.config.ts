import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// jsPDF can fetch a viewer from a CDN. Layzen never asks it to, and the Chrome Web
// Store refuses extensions that carry the address of remote code.
const noRemoteViewer: Plugin = {
  name: 'layzen-no-remote-viewer',
  transform(code) {
    const remote = /https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/pdfobject\/[\w./-]+/g;
    return remote.test(code) ? code.replace(remote, '') : null;
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), noRemoteViewer],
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
