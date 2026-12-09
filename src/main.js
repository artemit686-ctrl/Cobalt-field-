import * as THREE from 'three';
import yaml from 'js-yaml';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import renderSpawnUI, * as uiMod from '../scripts/ui.js';
import { onInput as fpsOnInput, update as fpsUpdate } from '../scripts/fps.js';
import { mrInput } from '../scripts/lib/royale.js';

Object.assign(window, uiMod);

// Spawn engine ctx shim for fps.js/royale.js: they expect ctx.self.state/feetPosition/anim/session, ctx.place.*,
// ctx.world.*, ctx.query/getObject/spawn/cross/emit/after etc. main.js provides a local single-player instance.
const MR_BOOTH = { x0: 27.6, x1: 32, z: 0, half: 2.2 };

Object.assign(window, uiMod);

const splashEl = document.getElementById('splash');
const uiRoot = document.getElementById('spawn-ui');
const canvas = document.getElementById('game-canvas');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.0));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x7a92a8);
scene.fog = new THREE.FogExp2(0x7a92a8, 0.0035);

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 400);
const worldGroup = new THREE.Group();
scene.add(worldGroup);
const groundMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 400),
  new THREE.MeshStandardMaterial({ color: 0x4b5358, roughness: 0.9 })
);
groundMesh.rotation.x = -Math.PI / 2;
groundMesh.position.y = -0.02;
scene.add(groundMesh);

scene.add(new THREE.HemisphereLight(0xffffff, 0x6b7280, 2.2));
const dirLight = new THREE.DirectionalLight(0xfffbeb, 2.0);
dirLight.position.set(25, 45, 20);
scene.add(dirLight);

const saved = JSON.parse(localStorage.getItem('cf_save') || 'null');
const playerState = saved || {
  lang: 'ru',
  xp: 53396,
  rank: 'МАЙОР',
  cash: 1499743806,
  sp: 500,
  tickets: 57,
  hp: 100,
  maxHp: 100,
  ammo: 30,
  reserve: 360,
  gun: 'minigun',
  armor: 'armor6',
  helmet: 'juggernaut',
  melee: 'sword',
  raid: { zone: 'lobby', mode: 'solo', autoLoot: false },
  tab: '',
  pad: {}
};

const player = {
  id: 'local_1',
  name: 'tenebris_1',
  displayName: 'tenebris_1',
  userId: 'pa_9de45b835f50d39793df38dc9b01b2e4',
  isEditor: false,
  isLocal: true,
  state: playerState,
  feetPosition: { x: 0, y: 0.6, z: 0 },
  velocity: { x: 0, y: 0, z: 0 },
  rotation: { yaw: 90, pitch: 0, roll: 0 },
  anim: {},
  bones: {},
  session: {},
  place: 'lobby',
  party: null,
  children: []
};
const ctx = {
  now: () => Date.now(),
  random: () => Math.random(),
  log: (...a) => console.log('[fps]', ...a),
  place: { id: 'lobby', mintedFrom: 'lobby', state: { mode: 'metro', players: [player] }, players: [player], objects: {} },
  world: { state: { players: [player], date: new Date().toISOString() }, players: [player] },
  self: player,
  getObject: (id) => (id === player.id ? player : null),
  query: () => [],
  spawn: () => ({ id: 'noop_' + Math.random().toString(36).slice(2, 8) }),
  destroy: () => {},
  cross: (entity, link) => {
    const to = String(link || '').replace(/^\+/, '');
    if (['lobby', 'royale-hub', 'royale-solo'].includes(to) || to.startsWith('cz-') || ['main', 'depo', 'port', 'village', 'mirage', 'range-solo', 'main-solo', 'depo-solo', 'port-solo', 'village-solo', 'mirage-solo', 'train', 'train-solo'].includes(to)) {
      player.place = to;
      loadMap(to);
      return { crossed: true };
    }
    return { crossed: false, verdict: 'unknown place ' + to };
  },
  emit: () => {},
  after: (sec, fn, payload) => { if (typeof fn === 'function') setTimeout(() => { try { fn(ctx, payload); } catch (e) { console.error(e); } }, sec * 1000); },
  job: () => {}
};

function saveGame() { localStorage.setItem('cf_save', JSON.stringify(playerState)); }
function refreshUI() {
  try { uiRoot.innerHTML = renderSpawnUI(ctx, player); } catch (e) { console.error(e); }
}
const texLoader = new THREE.TextureLoader();
const gltfLoader = new GLTFLoader();
const texCache = new Map();

function oklchToColor(str) {
  if (!str || typeof str !== 'string') return new THREE.Color(0x52525b);
  if (str.startsWith('#')) return new THREE.Color(str);
  const m = str.match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/i);
  if (!m) return new THREE.Color(0x52525b);
  const L = parseFloat(m[1]), C = parseFloat(m[2]), H = parseFloat(m[3]) * Math.PI / 180;
  const a = C * Math.cos(H), b = C * Math.sin(H);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b, m_ = L - 0.1055613458 * a - 0.0638541728 * b, s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ * l_ * l_, m3 = m_ * m_ * m_, s = s_ * s_ * s_;
  return new THREE.Color(
    Math.max(0, Math.min(1, +4.0767416621 * l - 3.3077115913 * m3 + 0.2309699292 * s)),
    Math.max(0, Math.min(1, -1.2684380046 * l + 2.6097574011 * m3 - 0.3413193965 * s)),
    Math.max(0, Math.min(1, -0.0041960863 * l - 0.7034186147 * m3 + 1.7076147010 * s))
  );
}

function getTexture(path, rx = 1, ry = 1) {
  const clean = path.replace(/^\/+/, ''), key = `${clean}_${rx.toFixed(1)}_${ry.toFixed(1)}`;
  if (texCache.has(key)) return texCache.get(key);
  const t = texLoader.load('./' + clean);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(Math.max(1, rx), Math.max(1, ry));
  texCache.set(key, t); return t;
}

async function resolveTemplate(obj) {
  if (!obj?.template || typeof obj.template !== 'string') return obj;
  const [path, exp] = obj.template.split('#');
  try {
    const mod = await import(/* @vite-ignore */ ('../' + path.replace(/^\.\//, '')));
    const base = exp ? mod[exp] : mod.default;
    if (base && typeof base === 'object') {
      const merged = { ...base, ...obj };
      if (obj.overrides && typeof obj.overrides === 'object') {
        Object.assign(merged, obj.overrides);
        if (base.material && obj.overrides.material) merged.material = { ...base.material, ...obj.overrides.material };
        if (base.primitive && obj.overrides.primitive) merged.primitive = { ...base.primitive, ...obj.overrides.primitive };
      }
      delete merged.template; delete merged.overrides;
      return merged;
    }
  } catch (e) { console.warn('template load failed', obj.template, e); }
  return obj;
}

function spawnObjSync(parent, obj) {
  if (!obj || typeof obj !== 'object') return;
  const pos = obj.feetPosition || obj.position || { x: 0, y: 0, z: 0 };
  const prim = obj.primitive, matInput = obj.material || {};
  const mat = matInput.params ? { ...matInput, ...matInput.params } : matInput;
  let geo = null, hOff = 0, sx = 1, sy = 1;
  if (prim?.kind === 'box') { const w = prim.width ?? prim.w ?? 1, h = prim.height ?? prim.h ?? 1, d = prim.depth ?? prim.d ?? 1; geo = new THREE.BoxGeometry(w, h, d); hOff = h / 2; sx = Math.max(w, d); sy = h; }
  else if (prim?.kind === 'cylinder') { const rt = prim.radiusTop ?? prim.r ?? 0.5, rb = prim.radiusBottom ?? prim.r ?? 0.5, h = prim.height ?? prim.h ?? 1; geo = new THREE.CylinderGeometry(rt, rb, h, 16); hOff = h / 2; sx = Math.max(rt, rb) * 2; sy = h; }
  else if (prim?.kind === 'sphere') { const r = prim.radius ?? prim.r ?? 0.5; geo = new THREE.SphereGeometry(r, 16, 16); hOff = r; sx = r * 2; sy = r * 2; }
  else if (prim?.kind === 'cone') { const r = prim.radius ?? 0.5, h = prim.height ?? 1; geo = new THREE.ConeGeometry(r, h, 16); hOff = h / 2; sx = r * 2; sy = h; }
  else if (prim?.kind === 'plane' || prim?.kind === 'circle') { const w = prim.width ?? prim.w ?? 1, h = prim.height ?? prim.h ?? 1; geo = prim.kind === 'circle' ? new THREE.CircleGeometry((prim.radius ?? 0.5), 24) : new THREE.PlaneGeometry(w, h); hOff = 0; sx = w; sy = h; }
  else if (prim?.kind === 'torus') { const r = prim.radius ?? 0.5, t = prim.tube ?? prim.thickness ?? 0.1; geo = new THREE.TorusGeometry(r, t, 12, 24); hOff = r; sx = r * 2; sy = r * 2; }
  else if (prim?.kind === 'line') { const pts = []; geo = null; }
  else { // Spawn shapes: bench, column, lamp, kiosk, track, car, urn, arch, wall, wedge, ring, extrude, etc — approximate with box/cylinder so the station reads
    const w = prim?.width ?? prim?.w ?? 1, h = prim?.height ?? prim?.h ?? 1, d = prim?.depth ?? prim?.d ?? w;
    if (prim?.kind === 'column' || prim?.kind === 'lamp' || prim?.kind === 'kiosk') { geo = new THREE.CylinderGeometry(Math.min(0.3, w / 2), Math.min(0.3, w / 2), h, 12); hOff = h / 2; }
    else if (prim?.kind === 'ring') { geo = new THREE.TorusGeometry(Math.max(0.3, w / 2), 0.08, 10, 24); hOff = h / 2; }
    else if (prim?.kind === 'extrude') { geo = new THREE.BoxGeometry(w, h, d); hOff = h / 2; }
    else if (prim) { geo = new THREE.BoxGeometry(w, h, d); hOff = h / 2; sx = Math.max(w, d); sy = h; }
  }
  const g = new THREE.Group(); g.position.set(pos.x || 0, pos.y || 0, pos.z || 0);
  const rot = obj.rotation || {};
  if (rot.yaw !== undefined) g.rotation.y = THREE.MathUtils.degToRad(rot.yaw);
  if (rot.pitch !== undefined) g.rotation.x = THREE.MathUtils.degToRad(rot.pitch);
  if (rot.roll !== undefined) g.rotation.z = THREE.MathUtils.degToRad(rot.roll);
  if (rot.w !== undefined && g.rotation.y === 0 && g.rotation.x === 0 && g.rotation.z === 0) g.quaternion.set(rot.x || 0, rot.y || 0, rot.z || 0, rot.w);
  if (obj.visible === false) g.visible = false;
  if (geo) {
    const rc = mat.color || mat.tint || mat.params?.tint, mp = { color: oklchToColor(rc), roughness: mat.roughness ?? mat.rough ?? mat.params?.rough ?? 0.75, metalness: mat.metalness ?? mat.metal ?? mat.params?.metal ?? 0.1 };
    if (mat.emissive) mp.emissive = oklchToColor(typeof mat.emissive === 'string' ? mat.emissive : mat.emissive.color || '#000000');
    if (mat.emissiveIntensity != null) mp.emissiveIntensity = mat.emissiveIntensity;
    if (mat.opacity != null) { mp.opacity = mat.opacity; mp.transparent = mat.opacity < 1; }
    const tp = mat.tex || mat.texture || mat.params?.tex, tile = mat.tile || mat.params?.tile || 0.5;
    if (tp) { mp.map = getTexture(tp, Math.max(1, sx) / (tile || 1), Math.max(1, sy) / (tile || 1)); if (!rc) mp.color = new THREE.Color(0xffffff); }
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(mp)); m.position.y = hOff; if (obj.visible === false) m.visible = false; g.add(m);
  }
  const lightDef = obj.light || (matInput.kind === 'point' ? matInput : null);
  if (lightDef && typeof lightDef === 'object') {
    const isSpot = (lightDef.kind || '').includes('spot');
    let pl;
    if (isSpot) { pl = new THREE.SpotLight(oklchToColor(lightDef.color || '#ffb070'), (lightDef.intensity ?? 3) * 6, lightDef.distance || 15, 0.9, 0.5); pl.position.y = 0.2; }
    else { pl = new THREE.PointLight(oklchToColor(lightDef.color || '#ffb070'), (lightDef.intensity ?? 1) * 3, lightDef.distance || 8); pl.position.y = 0.2; }
    g.add(pl);
  }
  if (Array.isArray(obj.parts)) for (const p of obj.parts) spawnObjSync(g, p);
  if (Array.isArray(obj.children)) for (const p of obj.children) spawnObjSync(g, p);
  parent.add(g);
}

async function spawnObj(parent, obj) {
  const resolved = await resolveTemplate(obj);
  spawnObjSync(parent, resolved);
}

const playerAvatar = new THREE.Group();
scene.add(playerAvatar);
fetch('./art/cz-soldier/info.json').then(r => r.json()).then(info => {
  const glb = Object.values(info).find(v => typeof v === 'string' && v.endsWith('.glb'));
  if (glb) gltfLoader.load('./' + glb.replace(/^\/+/, ''), g => playerAvatar.add(g.scene));
}).catch(() => {});

let moveX = 0, moveZ = 0, yaw = 0, pitch = 0.15, velY = 0, onGround = true, crouch = false;
function mrHelpers() {
  return {
    maxHp: 100,
    goLobby: () => { ctx.cross(player, '+lobby'); },
    goHub: () => {
      if (playerState.nearMR || ctx.place.id === 'lobby') {
        playerState.nearMR = false;
        playerState.raid.zone = 'royale-hub';
        loadMap('royale-hub');
      }
    },
    arm: (w) => { playerState.weapon = w; playerState.gun = w; }
  };
}

window.sendAction = (act, payload, extra) => {
  // puppeteer-like input shape used by ui.js onclick handlers: sendAction(kind, data)
  // fps.js onInput expects input.pressed[kind] + input.actionData[kind]; bridge it here.
  try {
    if (typeof payload === 'object' && payload !== null && !Array.isArray(payload)) {
      // mr actions go through royale.js mrInput (market, menu, hub, leave...)
      if (act === 'mr') {
        // save playerState ref is ctx.self.state — mrInput mutates s.mr/s.mrMenu etc.
        mrInput(ctx, payload, mrHelpers());
        saveGame();
        refreshUI();
        return;
      }
      if (act === 'pick') {
        // welcome close: fps.js sets welcomed=true on pick.welcome; main also must close overlay
        if (payload.welcome) {
          playerState.welcomed = true;
          Object.assign(playerState, payload);
          saveGame();
          refreshUI();
          return;
        }
        // generic pick merge (map/mode/page/lang etc in ui.js)
        // also feed fps.js so its sel/lang handling runs
        try { fpsOnInput(ctx, { pressed: { pick: true }, actionData: { pick: payload }, axes: {}, yaw: 0, pitch: 0 }); } catch (e) { /* fps may need full input — merge below is the fallback */ }
        Object.assign(playerState, payload);
        if (payload.sel) playerState.sel = { ...(playerState.sel || {}), ...payload.sel };
        saveGame();
        refreshUI();
        return;
      }
    }
  } catch (e) { console.error('fps bridge', e); }

  if (act === 'pick' && payload && typeof payload === 'object') { Object.assign(playerState, payload); }
  else if (payload && typeof payload === 'object' && payload.op === 'hub') {
    playerState.nearMR = false;
    playerState.raid.zone = 'royale-hub';
    loadMap('royale-hub');
  } else if (act === 'mr' && payload && typeof payload === 'object') {
    if (payload.op === 'hub') { playerState.nearMR = false; playerState.raid.zone = 'royale-hub'; loadMap('royale-hub'); }
    else if (payload.tab) { playerState.mrMenu = payload.tab; }
    else { Object.assign(playerState, payload); }
  } else if (act === 'tab') { playerState.tab = playerState.tab === payload ? '' : payload; }
  else if (act === 'zone') { playerState.raid.zone = payload; loadMap(payload); }
  else if (act === 'mode') { playerState.raid.mode = payload; }
  else if (act === 'startRaid' || act === 'deploy') { const z = playerState.raid.zone === 'lobby' ? 'mirage' : playerState.raid.zone; playerState.raid.zone = z; loadMap(z); }
  else if (act === 'extract' || act === 'lobby') { playerState.raid.zone = 'lobby'; loadMap('lobby'); }
  else if (act === 'shop') { playerState.shopOpen = !playerState.shopOpen; }
  else if (act === 'npc' && payload) { if (payload.open) playerState.npcOpen = true; if (payload.close) playerState.npcOpen = false; if (payload.kiss) playerState.arinaLove = (playerState.arinaLove || 0) + 1; }
  else if (act === 'nadesel' && payload) { playerState.nadeSel = payload.k; }
  else if (act === 'admin' && payload) { Object.assign(playerState, payload); }
  else if (act === 'buy' && payload) { const k = payload.item || payload.k || payload; if (typeof k === 'string') { playerState.stash = playerState.stash || []; playerState.stash.push(k); } }
  else if (act === 'equip' && payload) { Object.assign(playerState, payload); }
  else if (act === 'jump' && extra?.down !== false && onGround) { velY = 7.5; onGround = false; }
  else if ((act === 'crouch' || act === 'prone') && extra?.down !== false) { crouch = !crouch; }
  else if (act === 'reload' && extra?.down !== false) { playerState.ammo = 30; }
  else if (act === 'fire' && extra?.down !== false && playerState.ammo > 0) { playerState.ammo--; }
  else if (act === 'pad' && payload) { Object.assign(playerState.pad, payload); }
  else if (payload && typeof payload === 'object') { Object.assign(playerState, payload); }
  saveGame();
  refreshUI();
};

// GLOBAL_ONCLICK_FIX
function triggerBtnAction(el) {
  if (!el || !el.closest) return false;
  const target = el.closest('[onclick], [onpointerdown], [onpointerup], button');
  if (!target) return false;
  const raw = target.getAttribute('onclick') || target.getAttribute('onpointerdown') || target.getAttribute('onpointerup') || '';
  const m = raw.match(/sendAction\(\s*['"]([^'"]+)['"]\s*(?:,\s*(\{[\s\S]*?\}|['"][^'"]*['"]))?\s*\)/);
  if (m) {
    const act = m[1];
    let payload = undefined;
    if (m[2]) {
      try { payload = (new Function('return (' + m[2] + ')'))(); } catch (e) { payload = m[2].replace(/^['"]|['"]$/g, ''); }
    }
    window.sendAction(act, payload);
    return true;
  }
  return false;
}
document.addEventListener('pointerup', (e) => {
  if (triggerBtnAction(e.target)) { e.stopPropagation(); }
}, true);


const st = document.createElement('style');
st.textContent = '#spawn-ui button, #spawn-ui input, #spawn-ui [onclick] { pointer-events: auto !important; }';
document.head.appendChild(st);

async function loadMap(name = 'lobby') {
  ctx.place.id = name; ctx.place.mintedFrom = name;
  player.place = name;
  playerState.raid = playerState.raid || { zone: 'lobby', mode: 'solo' };
  playerState.raid.zone = name;
  while (worldGroup.children.length) worldGroup.remove(worldGroup.children[0]);
  let spawn = { x: 0, y: 0.6, z: 0 };
  try {
    const cfgR = await fetch(`./places/${name}/config.yaml`);
    if (cfgR.ok) {
      const cfg = yaml.load((await cfgR.text()));
      if (cfg?.defaultSpawnPoint) spawn = cfg.defaultSpawnPoint;
      const atm = cfg?.atmosphere || {};
      if (atm.sky?.color) scene.background.set(atm.sky.color);
      if (atm.fog?.color) scene.fog = new THREE.FogExp2(atm.fog.color, 0.0035);
    }
    playerAvatar.position.set(spawn.x || 0, spawn.y || 0, spawn.z || 0);
    player.feetPosition = { x: spawn.x || 0, y: spawn.y || 0, z: spawn.z || 0 };
    const cells = [];
    for (let cx = -3; cx <= 3; cx++) for (let cz = -3; cz <= 3; cz++) {
      const key = `x${cx}z${cz}`;
      const r = await fetch(`./places/${name}/cells/${key}.scene`);
      if (!r.ok) continue;
      const d = yaml.load((await r.text()));
      if (d && typeof d === 'object') for (const o of Object.values(d)) cells.push(o);
    }
    for (const o of cells) await spawnObj(worldGroup, o);
  } catch (e) { console.error('loadMap', name, e); }
  refreshUI();
  setTimeout(() => { if (splashEl.parentNode) { splashEl.style.opacity = '0'; setTimeout(() => splashEl.remove(), 400); } }, 300);
}

const jz = document.getElementById('joy-zone'), js = document.getElementById('joy-stick');
let jId = null, lId = null, lx = 0, ly = 0;
jz.addEventListener('touchstart', e => { jId = e.changedTouches[0].identifier; });
jz.addEventListener('touchmove', e => {
  for (const t of e.changedTouches) if (t.identifier === jId) {
    const r = jz.getBoundingClientRect(), dx = t.clientX - (r.left + 59), dy = t.clientY - (r.top + 59), d = Math.min(38, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
    js.style.transform = `translate(${Math.cos(a)*d}px, ${Math.sin(a)*d}px)`; moveX = (Math.cos(a)*d)/38; moveZ = (Math.sin(a)*d)/38;
  }
});
const endJ = () => { jId = null; moveX = 0; moveZ = 0; js.style.transform = 'translate(0,0)'; };
jz.addEventListener('touchend', endJ); jz.addEventListener('touchcancel', endJ);
function isUiTarget(el) {
  if (!el || !el.closest) return false;
  if (el.closest('button, input, select, textarea, a, #joy-zone, [onclick], [onpointerdown], [onpointerup], [data-interactive]')) return true;
  // any element inside #spawn-ui that is not the transparent root itself
  const ui = el.closest('#spawn-ui');
  if (ui && el !== ui) return true;
  return false;
}
document.addEventListener('touchstart', (e) => { if (isUiTarget(e.target)) return; for (const t of e.changedTouches) if (lId === null && t.clientX > 140) { lId = t.identifier; lx = t.clientX; ly = t.clientY; } }, { passive: true });
canvas.addEventListener('touchstart', e => { for (const t of e.changedTouches) if (lId === null) { lId = t.identifier; lx = t.clientX; ly = t.clientY; } }, { passive: true });
document.addEventListener('touchmove', (e) => { if (isUiTarget(e.target)) return; for (const t of e.changedTouches) if (t.identifier === lId) { yaw -= (t.clientX - lx) * 0.005; pitch = Math.max(-0.8, Math.min(1.1, pitch + (t.clientY - ly) * 0.005)); lx = t.clientX; ly = t.clientY; } }, { passive: true });
canvas.addEventListener('touchmove', e => {
  for (const t of e.changedTouches) if (t.identifier === lId) {
    yaw -= (t.clientX - lx) * 0.005; pitch = Math.max(-0.8, Math.min(1.1, pitch + (t.clientY - ly) * 0.005)); lx = t.clientX; ly = t.clientY;
  }
}, { passive: true });
document.addEventListener('touchend', (e) => { for (const t of e.changedTouches) if (t.identifier === lId) lId = null; });
canvas.addEventListener('touchend', e => { for (const t of e.changedTouches) if (t.identifier === lId) lId = null; });

let qLevel = 1;
const gfxBtn = document.getElementById('btn-gfx');
gfxBtn.onclick = () => { qLevel = qLevel === 1 ? 0.5 : (qLevel === 0.5 ? 0.75 : 1); renderer.setPixelRatio(qLevel); };

let prev = performance.now(), frames = 0, fpsT = prev;
function animate() {
  requestAnimationFrame(animate);
  const now = performance.now(), dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  frames++; if (now - fpsT >= 1000) { gfxBtn.textContent = `${frames} FPS • Графика (${Math.round(qLevel*100)}%)`; frames = 0; fpsT = now; }
  const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), rgt = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  playerAvatar.position.addScaledVector(fwd, -moveZ * 7 * dt); playerAvatar.position.addScaledVector(rgt, moveX * 7 * dt);
  velY -= 18 * dt; playerAvatar.position.y += velY * dt;
  if (playerAvatar.position.y <= 0) { playerAvatar.position.y = 0; velY = 0; onGround = true; }
  playerAvatar.rotation.y = yaw + Math.PI;
  const camDist = 3.2, camH = crouch ? 1.1 : 1.75;
  camera.position.set(playerAvatar.position.x + Math.sin(yaw) * camDist, playerAvatar.position.y + camH + Math.sin(pitch) * 1.5, playerAvatar.position.z + Math.cos(yaw) * camDist);
  camera.lookAt(playerAvatar.position.x, playerAvatar.position.y + (crouch ? 0.8 : 1.4), playerAvatar.position.z);

  
  // sync feetPosition for fps.js/royale.js (they read ctx.self.feetPosition)
  player.feetPosition = { x: playerAvatar.position.x, y: playerAvatar.position.y, z: playerAvatar.position.z };
  player.rotation = { yaw: THREE.MathUtils.radToDeg(yaw), pitch: THREE.MathUtils.radToDeg(pitch), roll: 0 };

  if (ctx.place.id === 'lobby') {
    // MR_BOOTH from fps.js: { x0: 27.6, x1: 32, z: 0, half: 2.2 } — the window at the far end of the platform
    const px = playerAvatar.position.x, pz = playerAvatar.position.z;
    const isNear = px > MR_BOOTH.x0 && px < MR_BOOTH.x1 && Math.abs(pz - MR_BOOTH.z) < MR_BOOTH.half;
    if (Boolean(playerState.nearMR) !== isNear) {
      playerState.nearMR = isNear;
      if (!isNear && playerState.mrMenu && !playerState.mrStay) playerState.mrMenu = null;
      refreshUI();
    }
  } else if (playerState.nearMR) {
    playerState.nearMR = false;
  }

  // fps.js update tick (spawns, anims, mrTick) — bridged, failures must not kill the render loop
  try { fpsUpdate(ctx, dt); } catch (e) { /* fps needs the Spawn engine; main.js movement/camera is the fallback */ }

  renderer.render(scene, camera);
}
loadMap('lobby'); animate();
