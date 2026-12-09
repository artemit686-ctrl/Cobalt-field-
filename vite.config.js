import { defineConfig } from 'vite';
import yaml from '@modyfi/vite-plugin-yaml';
import fs from 'fs';

const names = new Set(['default', 'tween', 'ease', 'animate', 'spring', 'lerp', 'clamp', 'step']);
function scan(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    if (f.name === 'node_modules' || f.name === '.git' || f.name === 'cdn') continue;
    const p = dir + '/' + f.name;
    if (f.isDirectory()) scan(p);
    else if (p.endsWith('.js')) {
      const txt = fs.readFileSync(p, 'utf8');
      for (const m of txt.matchAll(/import\s*\{([^}]+)\}\s*from\s*["']builtin\/[^"']+["']/g)) {
        m[1].split(',').forEach(s => {
          const clean = s.trim().split(/\s+as\s+/)[0].trim();
          if (clean) names.add(clean);
        });
      }
    }
  }
}
scan('.');

const mockExports = [...names].map(n => n === 'default' ? 'export default {};' : `export const ${n} = () => ({});`).join('\n');

const spawnBuiltins = {
  name: 'spawn-builtins',
  resolveId(id) {
    if (id.startsWith('builtin/')) return id;
  },
  load(id) {
    if (id.startsWith('builtin/')) return mockExports;
  }
};

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [yaml(), spawnBuiltins],
  build: { outDir: 'dist', emptyOutDir: true }
});
