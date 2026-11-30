import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { previewApiPlugin } from './src/preview/plugin.ts';

const here = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwind(), previewApiPlugin()],
  root: path.join(here, 'src/preview'),
  publicDir: path.join(here, 'public'),
  resolve: {
    alias: {
      '@devvit/web/client': path.join(here, 'src/preview/devvit-client.ts'),
    },
  },
  server: {
    port: 7474,
    host: true,
  },
});
