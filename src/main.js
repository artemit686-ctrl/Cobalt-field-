import * as THREE from 'three';
import yaml from 'js-yaml';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import renderSpawnUI, * as uiMod from '../scripts/ui.js';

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

const player = { id: 'local_1', name: 'tenebris_1', state: playerState };
const ctx = {
  now: () => Date.now(),
  place: { id: 'lobby', mintedFrom: 'lobby', state: { mode: 'metro', players: [player] } },
  world: { state: { players: [player] } },
  self: player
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

function spawnObj(parent, obj) {
  if (!obj || typeof obj !== 'object') return;
  const pos = obj.feetPosition || obj.position || { x: 0, y: 0, z: 0 };
  const prim = obj.primitive, mat = obj.material || {};
  let geo = null, hOff = 0, sx = 1, sy = 1;
  if (prim?.kind === 'box') { const w = prim.width || 1, h = prim.height || 1, d = prim.depth || 1; geo = new THREE.BoxGeometry(w, h, d); hOff = h / 2; sx = Math.max(w, d); sy = h; }
  else if (prim?.kind === 'cylinder') { const rt = prim.radiusTop ?? 0.5, rb = prim.radiusBottom ?? 0.5, h = prim.height || 1; geo = new THREE.CylinderGeometry(rt, rb, h, 16); hOff = h / 2; sx = Math.max(rt, rb) * 2; sy = h; }
  else if (prim?.kind === 'sphere') { const r = prim.radius || 0.5; geo = new THREE.SphereGeometry(r, 16, 16); hOff = r; sx = r * 2; sy = r * 2; }
  const g = new THREE.Group(); g.position.set(pos.x || 0, pos.y || 0, pos.z || 0);
  if (obj.rotation?.yaw !== undefined) g.rotation.y = THREE.MathUtils.degToRad(obj.rotation.yaw);
  else if (obj.rotation?.w !== undefined) g.quaternion.set(obj.rotation.x || 0, obj.rotation.y || 0, obj.rotation.z || 0, obj.rotation.w);
  if (geo) {
    const rc = mat.color || mat.params?.tint, mp = { color: oklchToColor(rc), roughness: mat.roughness ?? (mat.params?.rough ?? 0.75), metalness: mat.metalness ?? (mat.params?.metal ?? 0.1) };
    const tp = mat.tex || mat.params?.tex, tile = mat.tile || mat.params?.tile || 2;
    if (tp) { mp.map = getTexture(tp, sx / tile, sy / tile); if (!rc) mp.color = new THREE.Color(0xffffff); }
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(mp)); m.position.y = hOff; g.add(m);
  }
  if (obj.light) { const pl = new THREE.PointLight(oklchToColor(obj.light.color || '#ffb070'), (obj.light.intensity || 1) * 3, obj.light.distance || 8); pl.position.y = 0.2; g.add(pl); }
  if (Array.isArray(obj.parts)) for (const p of obj.parts) spawnObj(g, p);
  parent.add(g);
}

const playerAvatar = new THREE.Group();
scene.add(playerAvatar);
fetch('./art/cz-soldier/info.json').then(r => r.json()).then(info => {
  const glb = Object.values(info).find(v => typeof v === 'string' && v.endsWith('.glb'));
  if (glb) gltfLoader.load('./' + glb.replace(/^\/+/, ''), g => playerAvatar.add(g.scene));
}).catch(() => {});

let moveX = 0, moveZ = 0, yaw = 0, pitch = 0.15, velY = 0, onGround = true, crouch = false;
window.sendAction = (act, payload, extra) => {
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

// GLOBAL_ONCLICK_FIX: перехватываем тач/клик по любой кнопке с onclick в Android WebView
function triggerBtnAction(el) {
  const target = el.closest('[onclick], [onpointerdown], [onpointerup]');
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
  try { target.click(); } catch (e) {}
  return true;
}
document.addEventListener('pointerup', (e) => {
  if (triggerBtnAction(e.target)) { e.stopPropagation(); }
}, true);

};

const st = document.createElement('style');
st.textContent = '#spawn-ui button, #spawn-ui input, #spawn-ui [onclick] { pointer-events: auto !important; }';
document.head.appendChild(st);

async function loadMap(name = 'lobby') {
  ctx.place.id = name; ctx.place.mintedFrom = name;
  while (worldGroup.children.length) worldGroup.remove(worldGroup.children[0]);
  try {
    const cfgR = await fetch(`./places/${name}/config.yaml`);
    if (cfgR.ok) {
      const cfg = yaml.load((await cfgR.text()).replace(/^#.*$/gm, ''));
      if (cfg?.defaultSpawnPoint) playerAvatar.position.set(cfg.defaultSpawnPoint.x || 0, cfg.defaultSpawnPoint.y || 0, cfg.defaultSpawnPoint.z || 0);
    }
    const cellFiles = [];
    for (let cx = -3; cx <= 3; cx++) for (let cz = -3; cz <= 3; cz++) cellFiles.push(`x${cx}z${cz}.scene`);
    for (const f of cellFiles) {
      const r = await fetch(`./places/${name}/cells/${f}`);
      if (!r.ok) continue;
      const d = yaml.load((await r.text()).replace(/^#.*$/gm, ''));
      if (d && typeof d === 'object') for (const o of Object.values(d)) spawnObj(worldGroup, o);
    }
  } catch (e) {}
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
document.addEventListener('touchstart', (e) => { if (e.target.closest('button, input, select, a, #joy-zone, [onclick]')) return; for (const t of e.changedTouches) if (lId === null && t.clientX > 140) { lId = t.identifier; lx = t.clientX; ly = t.clientY; } });
canvas.addEventListener('touchstart', e => { for (const t of e.changedTouches) if (lId === null) { lId = t.identifier; lx = t.clientX; ly = t.clientY; } });
document.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === lId) { yaw -= (t.clientX - lx) * 0.005; pitch = Math.max(-0.8, Math.min(1.1, pitch + (t.clientY - ly) * 0.005)); lx = t.clientX; ly = t.clientY; } });
canvas.addEventListener('touchmove', e => {
  for (const t of e.changedTouches) if (t.identifier === lId) {
    yaw -= (t.clientX - lx) * 0.005; pitch = Math.max(-0.8, Math.min(1.1, pitch + (t.clientY - ly) * 0.005)); lx = t.clientX; ly = t.clientY;
  }
});
document.addEventListener('touchend', (e) => { for (const t of e.changedTouches) if (t.identifier === lId) lId = null; });
canvas.addEventListener('touchend', e => { for (const t of e.changedTouches) if (t.identifier === lId) lId = null; });

let qLevel = 1;
const gfxBtn = document.getElementById('btn-gfx');
gfxBtn.onclick = () => { qLevel = qLevel === 1 ? 0.5 : (qLevel === 0.5 ? 0.75 : 1); renderer.setPixelRatio(qLevel); };

let prev = performance.now(), frames = 0, fpsT = prev;
const MR_BOOTH = { x0: 27.6, x1: 32, z: 0, half: 2.2 };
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
  
  if (ctx.place.id === 'lobby') {
    const px = playerAvatar.position.x, pz = playerAvatar.position.z;
    const isNear = px > MR_BOOTH.x0 && px < MR_BOOTH.x1 && Math.abs(pz - MR_BOOTH.z) < MR_BOOTH.half;
    if (Boolean(playerState.nearMR) !== isNear) {
      playerState.nearMR = isNear;
      refreshUI();
    }
  } else if (playerState.nearMR) {
    playerState.nearMR = false;
  }

  renderer.render(scene, camera);
}
loadMap('lobby'); animate();
