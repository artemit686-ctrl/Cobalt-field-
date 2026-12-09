import { defineConfig } from 'vite';
import yaml from '@modyfi/vite-plugin-yaml';
import fs from 'fs';
import path from 'path';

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

function copyWorldAssets() {
  const cp = (src, dst) => {
    if (!fs.existsSync(src)) return;
    fs.cpSync(src, dst, { recursive: true, dereference: true });
  };
  return {
    name: 'copy-world-assets',
    closeBundle() {
      const out = path.resolve('dist');
      // Places + templates + art are fetched at runtime by main.js (./places/<name>/cells/*.scene)
      cp(path.resolve('places'), path.join(out, 'places'));
      cp(path.resolve('templates'), path.join(out, 'templates'));
      cp(path.resolve('art'), path.join(out, 'art'));
      // CDN: only the textures the lobby/hub scenes actually reference (the full corpus is 400+ MB).
      // Spawn's CDN serves the rest by name in the engine; in Capacitor they fall back to tint colour if missing.
      const cdnSrc = path.resolve('cdn');
      if (fs.existsSync(cdnSrc)) {
        const wanted = new Set();
        const scan = (dir) => {
          if (!fs.existsSync(dir)) return;
          for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
            const p = path.join(dir, f.name);
            if (f.isDirectory()) scan(p);
            else if (p.endsWith('.scene') || p.endsWith('.yaml') || p.endsWith('.yml')) {
              const txt = fs.readFileSync(p, 'utf8');
              for (const m of txt.matchAll(/cdn\/[A-Za-z0-9_.\-/]+/g)) wanted.add(m[0]);
            }
          }
        };
        scan(path.resolve('places/lobby'));
        scan(path.resolve('places/royale-hub'));
        scan(path.resolve('templates'));
        // character bodies (scripts/lib/body.js + wardrobe skins): the player/bot/NPC GLBs main.js loads
        for (const src of [path.resolve('scripts/lib/body.js'), path.resolve('scripts/lib/data/characters.js')]) {
          if (!fs.existsSync(src)) continue;
          const txt = fs.readFileSync(src, 'utf8');
          for (const m of txt.matchAll(/cdn\/[A-Za-z0-9_.\-]+/g)) wanted.add(m[0]);
        }
        fs.mkdirSync(path.join(out, 'cdn'), { recursive: true });
        for (const rel of wanted) {
          const src = path.join(cdnSrc, rel.replace(/^cdn\//, ''));
          const dst = path.join(out, 'cdn', rel.replace(/^cdn\//, ''));
          if (fs.existsSync(src)) { fs.mkdirSync(path.dirname(dst), { recursive: true }); cp(src, dst); }
        }
        // also the moodboard subfolder textures used by scripted materials in scenes
        const mood = path.join(cdnSrc, 'moodboard-realistic-gritty');
        if (fs.existsSync(mood)) cp(mood, path.join(out, 'cdn/moodboard-realistic-gritty'));
      }
    }
  };
}

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [yaml(), spawnBuiltins, copyWorldAssets()],
  build: { outDir: 'dist', emptyOutDir: true }
});
