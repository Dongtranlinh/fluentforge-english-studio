import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Use VITE_BASE_PATH in GitHub Actions (e.g. "/my-repo/") or "./" for portable relative assets
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH || './',
});
