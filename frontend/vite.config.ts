import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { nvidiaFallbackPlugin } from './server/nvidiaFallbackPlugin';

export default defineConfig({
  plugins: [react(), nvidiaFallbackPlugin()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
});
