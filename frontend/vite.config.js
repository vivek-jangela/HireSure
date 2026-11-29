import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev:  run `npm start` (API on :3000) in one terminal and `npm run dev` (UI on :5173) in another.
// Prod: `npm run build` outputs to ./dist, which server.js serves.
export default defineConfig({
  plugins: [react()],
  build: { outDir: 'dist', emptyOutDir: true },
  server: { port: 5173, proxy: { '/api': 'http://localhost:3000' } },
});
