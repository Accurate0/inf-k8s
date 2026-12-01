import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import relay from 'vite-plugin-relay';

// dev talks to the real router through this origin, so the router's cors list stays production-only
const GRAPH = process.env.GRAPH_URL ?? 'https://graph.ortzi.cloud';

export default defineConfig({
  plugins: [relay, react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  server: {
    proxy: {
      '/v1/graphql': { target: GRAPH, changeOrigin: true, ws: true },
    },
  },
});
