import { defineConfig } from 'vite';
import yaml from '@modyfi/vite-plugin-yaml';

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [yaml()],
  build: { outDir: 'dist', emptyOutDir: true }
});
