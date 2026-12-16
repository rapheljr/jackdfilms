import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const epName = process.env.EPISODE || '_starter';

const candidateEp = path.resolve(__dirname, 'episodes', epName);
const candidateRoot = path.resolve(__dirname, epName);
const episodeDir = fs.existsSync(candidateEp) ? candidateEp : candidateRoot;

export default defineConfig({
  resolve: {
    alias: {
      '@episode': episodeDir,
      '@shared': path.resolve(__dirname, 'shared'),
    },
  },
  server: {
    port: 4178,
    host: '127.0.0.1',
  },
  preview: {
    port: 4178,
    host: '127.0.0.1',
  },
});
