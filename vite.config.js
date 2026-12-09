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
// builtin/tween's animate() drives place-sim clocks (places/lobby/sim.js rolls both metro trains with it,
// scripts/train-sim.js rolls the raid train). A returning-no-op mock left every train standing still — and the
// boarding state (place.state.board) never filled, so fps.js never sent the rider into the match.
// Drive the record's dotted path ("feetPosition.x") from its current value to the target, Spawn easings.
const tweenExports = `
const EASE = {
  linear: t => t,
  easeInCubic: t => t * t * t,
  easeOutCubic: t => 1 - Math.pow(1 - t, 3),
  easeInOutCubic: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  easeOutQuad: t => 1 - (1 - t) * (1 - t),
  easeInQuad: t => t * t,
  easeOut: t => 1 - Math.pow(1 - t, 3),
  easeIn: t => t * t * t,
};
export function animate(ctx, obj, props, opts = {}) {
  if (!obj || typeof obj !== 'object') return;
  const dur = Math.max(10, (opts.duration ?? 1) * 1000);
  const ease = EASE[opts.easing] || EASE.linear;
  const segs = Object.entries(props || {}).map(([path, to]) => {
    const ks = String(path).split('.');
    let from = obj;
    for (const k of ks) from = from?.[k];
    return { ks, from: typeof from === 'number' ? from : 0, to: typeof to === 'number' ? to : 0 };
  });
  const t0 = Date.now();
  const iv = setInterval(() => {
    const t = Math.min(1, (Date.now() - t0) / dur), e = ease(t);
    for (const s of segs) {
      let o = obj;
      for (let i = 0; i < s.ks.length - 1; i++) o = o[s.ks[i]] ??= {};
      o[s.ks[s.ks.length - 1]] = s.from + (s.to - s.from) * e;
    }
    // shell records carry a THREE group: keep the mesh on the animated feet while the sim tweens them
    if (obj.group && obj.feetPosition) {
      obj.group.position.set(obj.feetPosition.x || 0, obj.feetPosition.y || 0, obj.feetPosition.z || 0);
      if (obj.rotation && typeof obj.rotation === 'object') obj.group.rotation.set(
        ((obj.rotation.pitch || 0) * Math.PI) / 180, ((obj.rotation.yaw || 0) * Math.PI) / 180, ((obj.rotation.roll || 0) * Math.PI) / 180);
    }
    if (t >= 1) clearInterval(iv);
  }, 50);
  if (iv.unref) iv.unref();
}
export default { animate };
`;

const spawnBuiltins = {
  name: 'spawn-builtins',
  resolveId(id) {
    if (id.startsWith('builtin/')) return id;
  },
  load(id) {
    if (id.startsWith('builtin/')) return id.includes('tween') ? tweenExports : mockExports;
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
      // behavior scripts + the nametag plant are fetched by path at runtime too
      // (behavior: "scripts/gate.js" on mr-booth, ui/nametag.js from ui.js): without them the
      // built app ships geometry whose scripts 404 — bundles cover gen/place sims, not these.
      cp(path.resolve('scripts'), path.join(out, 'scripts'));
      cp(path.resolve('ui'), path.join(out, 'ui'));
      // CDN is served by name on Spawn; the standalone shell must carry every file its UI/scene refs name,
      // or HUD <img src="/cdn/..."> and GLB loads 404 (broken БЕГ/ПРИСЕД/ПРЫЖОК/ПЕРЕЗАР icons, invisible body).
      // Collect refs from ALL places (village/royale-solo were missing), templates, both UI files and the
      // body/character data — plus the PNG pad icons named only inside scripts/ui.js literals.
      const cdnSrc = path.resolve('cdn');
      if (fs.existsSync(cdnSrc)) {
        const wanted = new Set();
        const collect = (txt) => {
          if (!txt) return;
          for (const m of txt.matchAll(/cdn\/[A-Za-z0-9_.\-]+/g)) wanted.add(m[0]);
        };
        const scan = (dir) => {
          if (!fs.existsSync(dir)) return;
          for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
            const p = path.join(dir, f.name);
            if (f.isDirectory()) scan(p);
            else if (p.endsWith('.scene') || p.endsWith('.yaml') || p.endsWith('.yml')) collect(fs.readFileSync(p, 'utf8'));
          }
        };
        scan(path.resolve('places'));
        scan(path.resolve('templates'));
        for (const f of [
          'scripts/ui.js', 'scripts/lib/royale-ui.js', 'scripts/lib/body.js', 'scripts/lib/hold.js',
          'scripts/lib/data/characters.js', 'scripts/lib/data/icons3d.js',
          'scripts/lib/data/skins.js', 'scripts/lib/data/honor.yml',
          'scripts/lib/data/cz-icons.yml', 'src/main.js', 'index.html'
        ]) {
          const p = path.resolve(f);
          if (fs.existsSync(p)) collect(fs.readFileSync(p, 'utf8'));
        }
        fs.mkdirSync(path.join(out, 'cdn'), { recursive: true });
        for (const rel of wanted) {
          const src = path.join(cdnSrc, rel.replace(/^cdn\//, ''));
          const dst = path.join(out, 'cdn', rel.replace(/^cdn\//, ''));
          if (fs.existsSync(src) && fs.statSync(src).isFile()) { fs.mkdirSync(path.dirname(dst), { recursive: true }); cp(src, dst); }
        }
        // KTX2 BasisU transcoder (src/main.js setTranscoderPath('./cdn/basis/')): body/gun GLBs
        // carry KHR_texture_basisu textures; without the wasm transcoder they fail to load.
        cp(path.resolve('node_modules/three/examples/jsm/libs/basis'), path.join(out, 'cdn', 'basis'));
        // moodboard subfolders (scene textures live under moodboard-realistic-gritty/, HUD pics elsewhere)
        for (const sub of ['moodboard-realistic-gritty', 'moodboard-pixel', 'moodboard-toon-vibrant', 'moodboard-scifi-neon']) {
          const mood = path.join(cdnSrc, sub);
          if (fs.existsSync(mood)) cp(mood, path.join(out, 'cdn', sub));
        }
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
