import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // the example imports src/lib/sc.ts from the repo root instead of keeping its own copy
  server: { fs: { allow: ['../..'] } },
});
