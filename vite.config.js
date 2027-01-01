import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev: Vite di port 3000 (untuk preview), API Express di 3001 lewat proxy.
// Produksi: `npm run build` lalu `npm start` (Express menyajikan dist + API dari port 3000).
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: true,
    proxy: { '/api': { target: 'http://127.0.0.1:3001', changeOrigin: false } },
  },
  build: { outDir: 'dist', emptyOutDir: true, sourcemap: false },
});
