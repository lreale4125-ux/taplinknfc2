import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  root: '.', // La root è la cartella corrente
  build: {
    outDir: 'dist', // Compila tutto nella cartella 'dist'
    emptyOutDir: true,
  },
  server: {
    proxy: {
      '/api': 'http://localhost:3002', // Proxy per sviluppo locale
      '/r': 'http://localhost:3002',
      '/k': 'http://localhost:3002'
    }
  }
});