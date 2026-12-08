import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // iPads at the stand may run older iPadOS: compile down so Safari 14+ understands every line
  build: { target: ['es2020', 'safari14'] },
  server: { host: true, port: 5173, proxy: { '/api': 'http://localhost:8787' } },
  test: { globals: true, environment: 'node' },
});
