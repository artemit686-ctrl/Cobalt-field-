import * as THREE from 'three';
import yaml from 'js-yaml';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const statusEl = document.getElementById('status');
const progressEl = document.getElementById('progress');
const splashEl = document.getElementById('splash');
const canvas = document.getElementById('game-canvas');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.0));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b263b);
scene.fog = new THREE.FogExp2(0x1b263b, 0.012);

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 300);
camera.position.set(0, 2.2, 8);

scene.add(new THREE.HemisphereLight(0xdbeafe, 0x334155, 1.4));
const dirLight = new THREE.DirectionalLight(0xffffff, 1.8);
dirLight.position.set(25, 45, 20);
scene.add(dirLight);

const texLoader = new THREE.TextureLoader();
const gltfLoader = new GLTFLoader();
const texCache = new Map();

function getTexture(path, tile = 1) {
  const clean = path.replace(/^\/+/, '');
  const key = clean + '_' + tile;
  if (texCache.has(key)) return texCache.get(key);
  const t = texLoader.load('./' + clean);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  if (tile && tile !== 1) t.repeat.set(Math.max(1, Math.round(10 / tile)), Math.max(1, Math.round(10 / tile)));
  texCache.set(key, t);
  return t;
}

async function buildWorld() {
  try {
    progressEl.style.width = '40%';
    const cells = ['x0z0.scene', 'x1z0.scene', 'x-1z0.scene'];
    let count = 0;
    for (const file of cells) {
      const res = await fetch(`./places/lobby/cells/${file}`);
      if (!res.ok) continue;
      const text = (await res.text()).replace(/^#.*$/gm, '');
      const data = yaml.load(text);
      if (!data || typeof data !== 'object') continue;

      for (const obj of Object.values(data)) {
        if (!obj || typeof obj !== 'object' || !obj.feetPosition) continue;
        const pos = obj.feetPosition;
        const prim = obj.primitive || {};
        const mat = obj.material || {};
        let geo = null, hOff = 0;

        if (prim.kind === 'box') {
          geo = new THREE.BoxGeometry(prim.width || 1, prim.height || 1, prim.depth || 1);
          hOff = (prim.height || 1) / 2;
        } else if (prim.kind === 'cylinder') {
          geo = new THREE.CylinderGeometry(prim.radiusTop ?? 0.5, prim.radiusBottom ?? 0.5, prim.height || 1, 14);
          hOff = (prim.height || 1) / 2;
        } else if (prim.kind === 'sphere') {
          geo = new THREE.SphereGeometry(prim.radius || 0.5, 14, 14);
          hOff = prim.radius || 0.5;
        }

        if (geo) {
          const mp = {
            color: (typeof mat.color === 'string' && mat.color.startsWith('#')) ? new THREE.Color(mat.color) : new THREE.Color(0x64748b),
            roughness: mat.roughness ?? (mat.params?.rough ?? 0.7),
            metalness: mat.metalness ?? (mat.params?.metal ?? 0.1)
          };
          const tp = mat.tex || mat.params?.tex;
          if (tp) { mp.map = getTexture(tp, mat.tile || mat.params?.tile || 1); mp.color = new THREE.Color(0xffffff); }
          const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(mp));
          mesh.position.set(pos.x || 0, (pos.y || 0) + hOff, pos.z || 0);
          if (obj.rotation?.yaw !== undefined) mesh.rotation.y = THREE.MathUtils.degToRad(obj.rotation.yaw);
          else if (obj.rotation?.w !== undefined) mesh.quaternion.set(obj.rotation.x || 0, obj.rotation.y || 0, obj.rotation.z || 0, obj.rotation.w);
          scene.add(mesh);
          count++;
        }

        if (obj.model && typeof obj.model === 'string') {
          gltfLoader.load('./' + obj.model.replace(/^\/+/, ''), (g) => {
            g.scene.position.set(pos.x || 0, pos.y || 0, pos.z || 0);
            if (obj.scale) g.scene.scale.setScalar(obj.scale);
            scene.add(g.scene);
          }, undefined, () => {});
        }
      }
    }
    if (count === 0) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      f.rotation.x = -Math.PI / 2; scene.add(f);
    }
    progressEl.style.width = '100%';
    statusEl.innerText = `Объектов загружено: ${count}`;
    setTimeout(() => { splashEl.style.opacity = '0'; setTimeout(() => splashEl.remove(), 400); }, 500);
  } catch (e) { setTimeout(() => splashEl.remove(), 600); }
}

let moveX = 0, moveZ = 0, yaw = 0, pitch = 0, velY = 0, onGround = true;
const joyZone = document.getElementById('joy-zone'), joyStick = document.getElementById('joy-stick');
let joyId = null, lookId = null, lastX = 0, lastY = 0;

joyZone.addEventListener('touchstart', (e) => { joyId = e.changedTouches[0].identifier; });
joyZone.addEventListener('touchmove', (e) => {
  for (const t of e.changedTouches) if (t.identifier === joyId) {
    const r = joyZone.getBoundingClientRect(), dx = t.clientX - (r.left + 60), dy = t.clientY - (r.top + 60);
    const d = Math.min(40, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
    joyStick.style.transform = `translate(${Math.cos(a)*d}px, ${Math.sin(a)*d}px)`;
    moveX = (Math.cos(a) * d) / 40; moveZ = (Math.sin(a) * d) / 40;
  }
});
const stopJoy = () => { joyId = null; moveX = 0; moveZ = 0; joyStick.style.transform = 'translate(0,0)'; };
joyZone.addEventListener('touchend', stopJoy); joyZone.addEventListener('touchcancel', stopJoy);

canvas.addEventListener('touchstart', (e) => { for (const t of e.changedTouches) if (lookId === null) { lookId = t.identifier; lastX = t.clientX; lastY = t.clientY; } });
canvas.addEventListener('touchmove', (e) => {
  for (const t of e.changedTouches) if (t.identifier === lookId) {
    yaw -= (t.clientX - lastX) * 0.004; pitch = Math.max(-1.3, Math.min(1.3, pitch - (t.clientY - lastY) * 0.004));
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
buildWorld(); animate();
