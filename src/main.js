import * as THREE from 'three';
import yaml from 'js-yaml';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const statusEl = document.getElementById('status');
const progressEl = document.getElementById('progress');
const splashEl = document.getElementById('splash');
const canvas = document.getElementById('game-canvas');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.0));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1e293b);
scene.fog = new THREE.FogExp2(0x1e293b, 0.008);

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 400);
camera.position.set(0, 2.0, 6);
scene.add(camera);

const worldGroup = new THREE.Group();
scene.add(worldGroup);
scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x334155, 1.5));
const dirLight = new THREE.DirectionalLight(0xfffbeb, 2.0);
dirLight.position.set(30, 50, 25);
scene.add(dirLight);

const texLoader = new THREE.TextureLoader();
const gltfLoader = new GLTFLoader();
const texCache = new Map();

function oklchToColor(str) {
  if (!str || typeof str !== 'string') return new THREE.Color(0x64748b);
  if (str.startsWith('#')) return new THREE.Color(str);
  const m = str.match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/i);
  if (!m) return new THREE.Color(0x64748b);
  const L = parseFloat(m[1]), C = parseFloat(m[2]), H = parseFloat(m[3]) * Math.PI / 180;
  const a = C * Math.cos(H), b = C * Math.sin(H);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ * l_ * l_, m3 = m_ * m_ * m_, s = s_ * s_ * s_;
  return new THREE.Color(
    Math.max(0, Math.min(1, +4.0767416621 * l - 3.3077115913 * m3 + 0.2309699292 * s)),
    Math.max(0, Math.min(1, -1.2684380046 * l + 2.6097574011 * m3 - 0.3413193965 * s)),
    Math.max(0, Math.min(1, -0.0041960863 * l - 0.7034186147 * m3 + 1.7076147010 * s))
  );
}

function getTexture(path, rx = 1, ry = 1) {
  const clean = path.replace(/^\/+/, '');
  const key = `${clean}_${rx.toFixed(1)}_${ry.toFixed(1)}`;
  if (texCache.has(key)) return texCache.get(key);
  const t = texLoader.load('./' + clean);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(Math.max(1, rx), Math.max(1, ry));
  texCache.set(key, t); return t;
}
function spawnPrimitive(parent, obj) {
  if (!obj || typeof obj !== 'object') return;
  const pos = obj.feetPosition || obj.position || { x: 0, y: 0, z: 0 };
  const prim = obj.primitive, mat = obj.material || {};
  let geo = null, hOff = 0, sx = 1, sy = 1;

  if (prim?.kind === 'box') {
    const w = prim.width || 1, h = prim.height || 1, d = prim.depth || 1;
    geo = new THREE.BoxGeometry(w, h, d); hOff = h / 2; sx = Math.max(w, d); sy = h;
  } else if (prim?.kind === 'cylinder') {
    const rt = prim.radiusTop ?? 0.5, rb = prim.radiusBottom ?? 0.5, h = prim.height || 1;
    geo = new THREE.CylinderGeometry(rt, rb, h, 16); hOff = h / 2; sx = Math.max(rt, rb) * 2; sy = h;
  } else if (prim?.kind === 'sphere') {
    const r = prim.radius || 0.5;
    geo = new THREE.SphereGeometry(r, 16, 16); hOff = r; sx = r * 2; sy = r * 2;
  }

  const group = new THREE.Group();
  group.position.set(pos.x || 0, pos.y || 0, pos.z || 0);
  if (obj.rotation?.yaw !== undefined) group.rotation.y = THREE.MathUtils.degToRad(obj.rotation.yaw);
  else if (obj.rotation?.w !== undefined) group.quaternion.set(obj.rotation.x || 0, obj.rotation.y || 0, obj.rotation.z || 0, obj.rotation.w);

  if (geo) {
    const rc = mat.color || mat.params?.tint;
    const mp = { color: oklchToColor(rc), roughness: mat.roughness ?? (mat.params?.rough ?? 0.75), metalness: mat.metalness ?? (mat.params?.metal ?? 0.1) };
    const tp = mat.tex || mat.params?.tex, tile = mat.tile || mat.params?.tile || 2;
    if (tp) { mp.map = getTexture(tp, sx / tile, sy / tile); if (!rc) mp.color = new THREE.Color(0xffffff); }
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(mp));
    mesh.position.y = hOff; group.add(mesh);
  }
  if (obj.light) {
    const pl = new THREE.PointLight(oklchToColor(obj.light.color || '#ffb070'), (obj.light.intensity || 1) * 3, obj.light.distance || 8);
    pl.position.y = 0.2; group.add(pl);
  }
  if (Array.isArray(obj.parts)) for (const part of obj.parts) spawnPrimitive(group, part);
  parent.add(group);
}

const weaponHolder = new THREE.Group();
weaponHolder.position.set(0.28, -0.26, -0.52);
camera.add(weaponHolder);

async function loadPlayerWeapon() {
  try {
    const res = await fetch('./art/weapons/ak74/info.json');
    if (res.ok) {
      const info = await res.json();
      const glb = Object.values(info).find(v => typeof v === 'string' && v.endsWith('.glb'));
      if (glb) { gltfLoader.load('./' + glb.replace(/^\/+/, ''), (g) => { g.scene.rotation.y = Math.PI; weaponHolder.add(g.scene); }); return; }
    }
  } catch (e) {}
  weaponHolder.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.55), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 })));
}
async function loadMap(mapName = 'lobby') {
  while (worldGroup.children.length) worldGroup.remove(worldGroup.children[0]);
  try {
    const cfgRes = await fetch(`./places/${mapName}/config.yaml`);
    if (cfgRes.ok) {
      const cfg = yaml.load((await cfgRes.text()).replace(/^#.*$/gm, ''));
      if (cfg?.defaultSpawnPoint) camera.position.set(cfg.defaultSpawnPoint.x || 0, (cfg.defaultSpawnPoint.y || 0) + 1.7, cfg.defaultSpawnPoint.z || 0);
    }
    const cells = ['x0z0.scene', 'x1z0.scene', 'x-1z0.scene', 'x0z1.scene', 'x0z-1.scene'];
    let count = 0;
    for (const file of cells) {
      const res = await fetch(`./places/${mapName}/cells/${file}`);
      if (!res.ok) continue;
      const data = yaml.load((await res.text()).replace(/^#.*$/gm, ''));
      if (!data || typeof data !== 'object') continue;
      for (const obj of Object.values(data)) { spawnPrimitive(worldGroup, obj); count++; }
    }
    if (count === 0) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      f.rotation.x = -Math.PI / 2; worldGroup.add(f);
    }
    progressEl.style.width = '100%';
    statusEl.innerText = `Карта ${mapName}: загружено ${count} блоков`;
    setTimeout(() => { splashEl.style.opacity = '0'; setTimeout(() => splashEl.remove(), 400); }, 400);
  } catch (e) { setTimeout(() => splashEl.remove(), 500); }
}

const bullets = [];
let recoil = 0, moveX = 0, moveZ = 0, yaw = 0, pitch = 0, velY = 0, onGround = true;
const joyZone = document.getElementById('joy-zone'), joyStick = document.getElementById('joy-stick');
let joyId = null, lookId = null, lastX = 0, lastY = 0;

joyZone.addEventListener('touchstart', (e) => { joyId = e.changedTouches[0].identifier; });
joyZone.addEventListener('touchmove', (e) => {
  for (const t of e.changedTouches) if (t.identifier === joyId) {
    const r = joyZone.getBoundingClientRect(), dx = t.clientX - (r.left + 59), dy = t.clientY - (r.top + 59);
    const d = Math.min(38, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
    joyStick.style.transform = `translate(${Math.cos(a)*d}px, ${Math.sin(a)*d}px)`;
    moveX = (Math.cos(a) * d) / 38; moveZ = (Math.sin(a) * d) / 38;
  }
});
const stopJoy = () => { joyId = null; moveX = 0; moveZ = 0; joyStick.style.transform = 'translate(0,0)'; };
joyZone.addEventListener('touchend', stopJoy); joyZone.addEventListener('touchcancel', stopJoy);

canvas.addEventListener('touchstart', (e) => { for (const t of e.changedTouches) if (lookId === null) { lookId = t.identifier; lastX = t.clientX; lastY = t.clientY; } });
canvas.addEventListener('touchmove', (e) => {
  for (const t of e.changedTouches) if (t.identifier === lookId) {
    yaw -= (t.clientX - lastX) * 0.0045; pitch = Math.max(-1.35, Math.min(1.35, pitch - (t.clientY - lastY) * 0.0045));
    lastX = t.clientX; lastY = t.clientY;
  }
});
canvas.addEventListener('touchend', (e) => { for (const t of e.changedTouches) if (t.identifier === lookId) lookId = null; });
document.getElementById('btn-jump').addEventListener('touchstart', () => { if (onGround) { velY = 7.5; onGround = false; } });

const panel = document.getElementById('settings-panel');
document.getElementById('btn-settings').onclick = () => { panel.style.display = panel.style.display === 'block' ? 'none' : 'block'; };
document.getElementById('q-low').onclick = () => { renderer.setPixelRatio(0.5); panel.style.display = 'none'; };
document.getElementById('q-mid').onclick = () => { renderer.setPixelRatio(0.75); panel.style.display = 'none'; };
document.getElementById('q-high').onclick = () => { renderer.setPixelRatio(1.0); panel.style.display = 'none'; };
document.getElementById('q-shadows').onclick = () => { renderer.shadowMap.enabled = !renderer.shadowMap.enabled; dirLight.castShadow = renderer.shadowMap.enabled; panel.style.display = 'none'; };

window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });

let prev = performance.now(), frames = 0, fpsT = prev;
const fpsEl = document.getElementById('fps-badge');
function animate() {
  requestAnimationFrame(animate);
  const now = performance.now(), dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  frames++; if (now - fpsT >= 1000) { fpsEl.textContent = `FPS: ${frames}`; frames = 0; fpsT = now; }
  const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), rgt = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  camera.position.addScaledVector(fwd, -moveZ * 9 * dt); camera.position.addScaledVector(rgt, moveX * 9 * dt);
  velY -= 18 * dt; camera.position.y += velY * dt;
  if (camera.position.y <= 1.7) { camera.position.y = 1.7; velY = 0; onGround = true; }
  camera.quaternion.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
  renderer.render(scene, camera);
}
loadPlayerWeapon(); loadMap('lobby'); animate();
