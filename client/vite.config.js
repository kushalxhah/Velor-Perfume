import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const isAdminPortal = process.env.VITE_PORTAL === 'admin';

export default defineConfig({
  plugins: [react()],
  define: {
    __PORTAL_MODE__: JSON.stringify(isAdminPortal ? 'admin' : 'user'),
  },
  server: {
    port: isAdminPortal ? 5174 : 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
