import { defineConfig } from 'vite';
import yaml from '@modyfi/vite-plugin-yaml';

const spawnBuiltins = {
  name: 'spawn-builtins',
  resolveId(id) {
    if (id.startsWith('builtin/')) return id;
  },
  load(id) {
    if (id.startsWith('builtin/')) {
      return 'export default {}; export const tween = () => {}; export const ease = {};';
    }
  }
};

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [yaml(), spawnBuiltins],
  build: { outDir: 'dist', emptyOutDir: true }
});
