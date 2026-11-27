import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  server: {
    host: '127.0.0.1', port: 5173, strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${process.env.API_PORT || 8787}` },
  },
  preview: {
    host: '127.0.0.1', port: 4173, strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${process.env.API_PORT || 8787}` },
  },
  build: {
    outDir: fileURLToPath(new URL('../../dist', import.meta.url)),
    emptyOutDir: true,
  },
});
