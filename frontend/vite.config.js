import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const API = process.env.VITE_API_PROXY || 'http://127.0.0.1:8000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174, // 5173 is used by another app on this machine
    proxy: {
      '/api': API,
      '/media': API,
    },
  },
});
