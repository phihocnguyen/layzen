import { defineConfig } from 'vite';

// The YouTube script runs in the page's world, as its own small classic script.
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    copyPublicDir: false,
    lib: {
      entry: 'src/protect/youtubeScript.ts',
      formats: ['iife'],
      name: 'layzenYouTubeScript',
      fileName: () => 'youtube.js',
    },
  },
});
