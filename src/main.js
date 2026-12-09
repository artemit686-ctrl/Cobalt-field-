import * as THREE from 'three';
import yaml from 'js-yaml';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import renderSpawnUI, * as uiMod from '../scripts/ui.js';
import { onInput as fpsOnInput, update as fpsUpdate, onSpawn as fpsOnSpawn } from '../scripts/fps.js';
import { mrInput, mrRaidInput, mrTick, HUB_PLACE } from '../scripts/lib/royale.js';
import { playerBody, bodyFor } from '../scripts/lib/body.js';
import { LONG_TP, PISTOL_TP, SNIPER_TP, AK_TP, M4_MODEL as TP_M4_MODEL } from '../scripts/lib/hold.js';
import {
  getAuth, saveAuth, clearAuth, signInWithGoogle, initGoogleAuth,
  isBanned, banPlayer, unbanPlayer, getBans, applyAuthToState, authBanned, ADMIN_EMAIL, isAdminEmail, bansPanelHTML, toggleBansPanel,
  normNickname, escHtml,
} from './auth.js';
import * as metroKit from '../scripts/gen/metro-kit.js';
import * as hubShell from '../scripts/gen/hub-shell.js';
import * as hubQuarters from '../scripts/gen/hub-quarters.js';
import * as hubTrophies from '../scripts/gen/hub-trophies.js';
import * as hubWorkshop from '../scripts/gen/hub-workshop.js';

Object.assign(window, uiMod);
window.toggleBansPanel = toggleBansPanel; // the «—»/«БАНЫ» chip in bansPanelHTML (auth.js) calls it by name

// Spawn-engine ctx shim for fps.js/royale.js: they expect ctx.self.state/feetPosition/anim/session,
// ctx.place.*/ctx.world.*, ctx.query/getObject/spawn/cross/emit/after etc. main.js provides a local
// single-player instance and renders scene rows + character bodies itself.
const MR_BOOTH = { x0: 27.6, x1: 32, z: 0, half: 2.2 };
const NPC_ID = 'duty-woman'; // fps.js: Arina, the metro duty woman (scripts/npc-duty.js)
const NPC_HOME = { x: 4.2, y: 0.6, z: -2.4 }; // beside the ДЕЖУРНАЯ sign in places/lobby

const splashEl = document.getElementById('splash');
const uiRoot = document.getElementById('spawn-ui');
const canvas = document.getElementById('game-canvas');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.0));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; // places author castShadow/receiveShadow per row; was off entirely, so no contact shadows anywhere
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#05060a');
scene.fog = new THREE.Fog(new THREE.Color('oklch(0.1 0.012 180)'), 8, 46);

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 900); // far past the old 400: cz-nusa fog runs to 650 m, distant geometry was clipped to black
// proper resize: the drawing buffer AND the projection must follow the window, or Android
// rotation leaves a stretched/squashed frame (setting canvas.width alone fights the renderer).
addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
const worldGroup = new THREE.Group();
scene.add(worldGroup);
const groundMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 400),
  new THREE.MeshStandardMaterial({ color: 0x4b5358, roughness: 0.9 })
);
groundMesh.rotation.x = -Math.PI / 2;
groundMesh.position.y = -0.02;
groundMesh.receiveShadow = true;
scene.add(groundMesh);

const hemi = new THREE.HemisphereLight(0xb8c4dc, 0x2a2420, 0.5);
scene.add(hemi);
const amb = new THREE.AmbientLight(0x7d8c8a, 0.55);
scene.add(amb);
const dirLight = new THREE.DirectionalLight(0xfffbeb, 0.85);
dirLight.position.set(25, 45, 20);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.camera.left = -55; dirLight.shadow.camera.right = 55;
dirLight.shadow.camera.top = 55; dirLight.shadow.camera.bottom = -55;
dirLight.shadow.camera.near = 1; dirLight.shadow.camera.far = 180;
dirLight.shadow.bias = -0.0004; dirLight.shadow.normalBias = 0.03;
scene.add(dirLight);
scene.add(dirLight.target); // animate() keeps the shadow frustum centred on the player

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
  pad: {},
  // BUG/FIX(first entry body): new players had no charSkin, so playerBody() fell through to the
  // place-based CZ body. The first-entry fighter is the spetsnaz from files (user request).
  charSkin: 'spetsnaz'
};
// existing saves without a pick also start on the spetsnaz (their saved place rules still apply
// in CZ places via playerBody, but the wardrobe default is the spetsnaz) — only if never picked:
if (!saved?.charSkin && saved) playerState.charSkin = 'spetsnaz';

// Google sign-in profile (localStorage `cf_auth`, see src/auth.js). Rights are
// derived from the email on every boot: only ADMIN_EMAIL gets isAdmin, everyone
// else (and a signed-out session) loses it — the ui.js/fps.js gates then hide
// the whole admin panel. A banned profile stops at the lock screen instead.
let authProfile = getAuth();
applyAuthToState(playerState, authProfile);
// Identity follows the signed-in email: only the admin email carries the OWNER
// uid, so ui.js/fps.js (which gate on uid === OWNER) hide the whole admin panel
// for every other profile. Everyone else plays as a plain local user.
const OWNER_UID = 'pa_9de45b835f50d39793df38dc9b01b2e4';
function uidForAuth(profile) {
  return isAdminEmail(profile?.email) ? OWNER_UID : 'local_' + String(profile?.email || 'guest').replace(/[^a-z0-9]/gi, '_').slice(0, 40);
}

const player = {
  id: 'local_1',
  name: 'tenebris_1',
  displayName: authProfile?.name || 'tenebris_1',
  userId: uidForAuth(authProfile),
  isEditor: false,
  isLocal: true,
  state: playerState,
  feetPosition: { x: 0, y: 0.6, z: 0 },
  worldFeetPosition: { x: 0, y: 0.6, z: 0 },
  velocity: { x: 0, y: 0, z: 0 },
  rotation: { yaw: 90, pitch: 0, roll: 0 },
  anim: {},
  bones: {},
  session: {},
  place: 'lobby',
  party: null,
  children: [],
  tags: ['player'],
  model: null
};

// ---- object registry: scene rows + spawned actors, so ctx.query/getObject work like the engine ----
const registry = new Map(); // id -> record {id, tags, state, feetPosition, worldFeetPosition, group, spec, yaw}
function worldPosOf(group) {
  if (!group?.getWorldPosition) return null;
  const v = new THREE.Vector3();
  group.getWorldPosition(v);
  return { x: v.x, y: v.y, z: v.z };
}
function exposeRecord(rec) {
  // a plain object shaped like a Spawn row; fps.js reads fields off it directly.
  // Script-driven actors (_ownFeet: the shell integrates their velocity into feetPosition)
  // keep their feet — overwriting from the group here would pin them to the last rendered
  // spot and fight the integrator. Others read the group: actors hang directly off the
  // identity-transform worldGroup, so group.position IS the world position (no allocation
  // through getWorldPosition on every query).
  if (!rec._ownFeet) {
    if (rec.group && rec.group.parent === worldGroup) rec.feetPosition = { x: rec.group.position.x, y: rec.group.position.y, z: rec.group.position.z };
    else rec.feetPosition = worldPosOf(rec.group) || rec.feetPosition || { x: 0, y: 0, z: 0 };
  }
  rec.worldFeetPosition = rec.feetPosition;
  return rec;
}
function queryObjects(sel = {}, opts = {}) {
  const out = [];
  const center = sel.center || { x: 0, y: 0, z: 0 };
  const radius = sel.radius ?? Infinity;
  for (const rec of registry.values()) {
    if (rec.group && !rec.group.visible && !opts.includeHidden) { /* still queryable: visibility is a render flag */ }
    if (sel.tags && !sel.tags.every(t => rec.tags?.includes(t))) continue;
    if (sel.anyTags && !sel.anyTags.some(t => rec.tags?.includes(t))) continue; // referee.js counts bodies by any tag
    if (sel.id && rec.id !== sel.id) continue;
    const p = exposeRecord(rec).feetPosition;
    if (radius !== Infinity && Math.hypot(p.x - center.x, p.z - center.z) > radius) continue;
    out.push(rec);
  }
  if (sel.select === 'ids') return out.map(r => r.id);
  if (sel.limit) return out.slice(0, sel.limit);
  return out;
}

const texLoader = new THREE.TextureLoader();
const gltfLoader = new GLTFLoader();
gltfLoader.setMeshoptDecoder(MeshoptDecoder); // body/gun GLBs ship EXT_meshopt_compression: no decoder, no mesh
// BUG/FIX(textures): body/gun GLBs also ship KHR_texture_basisu textures; without a KTX2 transcoder
// the loader throws on load and the third-person body/gun stay invisible (meshes never parsed).
const ktx2Loader = new KTX2Loader();
ktx2Loader.setTranscoderPath('./cdn/basis/'); // copied into dist/cdn/basis by vite.config copyWorldAssets
ktx2Loader.detectSupport(renderer);
gltfLoader.setKTX2Loader(ktx2Loader);
const texCache = new Map();
const glbCache = new Map(); // url -> Promise<gltf>

function assetUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  return './' + raw.replace(/^\/+/, '');
}
function oklchToColor(str, fallback = 0x52525b) {
  if (str == null || str === '') return new THREE.Color(fallback);
  if (typeof str === 'number') return new THREE.Color(str);
  if (typeof str !== 'string') return new THREE.Color(fallback);
  if (str.startsWith('#')) return new THREE.Color(str);
  const m = str.match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/i);
  if (!m) return new THREE.Color(fallback);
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
  const clean = String(path).replace(/^\/+/, ''), key = `${clean}_${rx.toFixed(2)}_${ry.toFixed(2)}`;
  if (texCache.has(key)) return texCache.get(key);
  const t = texLoader.load('./' + clean);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(Math.max(0.05, rx), Math.max(0.05, ry));
  t.anisotropy = 4;
  texCache.set(key, t); return t;
}
function loadGLB(url) {
  const clean = String(url).replace(/^\/+/, '');
  if (glbCache.has(clean)) return glbCache.get(clean);
  const p = new Promise((res, rej) => gltfLoader.load('./' + clean, res, undefined, rej));
  glbCache.set(clean, p);
  return p;
}
// model refs in body.js/characters.js: a string path, or {id, forward:"+z"|"-z"|...}
function modelRefOf(ref) {
  if (!ref) return null;
  if (typeof ref === 'string') return { id: ref, forward: null };
  if (typeof ref === 'object') return { id: ref.id ?? ref.url ?? ref.path ?? null, forward: ref.forward ?? null };
  return null;
}

// ---- audio: fps.js / royale.js / player.js emit "playSound" ({clip, position?, volume?, pitch?,
// maxDistance?} + audience opts) and write loop audio onto rows ({clip, loop, gain, spatial});
// the Spawn engine plays both for free, this shell must do it itself or the game is silent.
// One AudioContext, unlocked by the first touch/click (mobile WebView blocks audio before a
// gesture), clips cached as buffers, distance-attenuated against the listener (the player).
// Every clip resolves through assetUrl(), i.e. ./cdn/... in the built app — offline-safe.
let audioCtx = null, audioMaster = null, audioUnlocked = false;
const audioBuffers = new Map(); // url -> Promise<AudioBuffer|null>
const loopSurfaces = new Map(); // row id -> {url, gainNode, src}
function ensureAudio() {
  if (audioCtx) return audioCtx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audioCtx = new AC();
  audioMaster = audioCtx.createGain();
  audioMaster.gain.value = 0.9;
  audioMaster.connect(audioCtx.destination);
  return audioCtx;
}
function unlockAudio() {
  const ac = ensureAudio();
  if (!ac) return;
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  audioUnlocked = true;
}
['pointerdown', 'touchstart', 'click', 'keydown'].forEach(ev =>
  window.addEventListener(ev, unlockAudio, { passive: true }));
function loadAudioBuffer(url) {
  if (audioBuffers.has(url)) return audioBuffers.get(url);
  const p = (async () => {
    try {
      const r = await fetch(url);
      if (!r.ok) return null;
      const ab = await r.arrayBuffer();
      return await audioCtx.decodeAudioData(ab);
    } catch (e) { return null; }
  })();
  audioBuffers.set(url, p);
  return p;
}
// distance falloff like the engine's spatial clips: full inside 2 m, out at maxDistance (default 30 m)
function playClipAt(clip, pos, volume = 0.8, pitch = 1, maxDistance = 30) {
  if (!clip || typeof clip !== 'string') return;
  const ac = ensureAudio();
  if (!ac) return;
  if (ac.state === 'suspended') unlockAudio();
  const url = assetUrl(clip);
  if (!url) return;
  let gainV = volume;
  if (pos && typeof pos.x === 'number') {
    const lp = player.feetPosition || { x: 0, y: 0, z: 0 };
    const d = Math.hypot(pos.x - lp.x, (pos.y || 0) - lp.y, pos.z - lp.z);
    gainV *= Math.max(0, Math.min(1, 1 - Math.max(0, d - 2) / Math.max(1, maxDistance)));
    if (gainV <= 0.01) return;
  }
  loadAudioBuffer(url).then(buf => {
    if (!buf) return;
    try {
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = Math.max(0.25, Math.min(3, pitch || 1));
      const g = ac.createGain();
      g.gain.value = gainV;
      src.connect(g); g.connect(audioMaster);
      src.start();
    } catch (e) { /* a failed blip must never break the frame */ }
  });
}
// loop rows (breathing, heli rotor, scorpion steps): fps/player write obj.audio or clear it;
// start/stop a looping source per row id when the written clip/gain changes.
function syncLoops(rec) {
  const a = rec?.audio;
  const want = a && typeof a === 'object' && a.clip ? { url: assetUrl(a.clip), gain: a.gain ?? a.volume ?? 0.5 } : null;
  if (!want) {
    const cur = rec?.id ? loopSurfaces.get(rec.id) : null;
    if (cur?.src) { try { cur.src.stop(); } catch (e) {} if (rec?.id) loopSurfaces.delete(rec.id); }
    return;
  }
  const cur = loopSurfaces.get(rec.id);
  if (cur && cur.url === want.url) { if (cur.gainNode) cur.gainNode.gain.value = want.gain; return; }
  if (cur?.src) { try { cur.src.stop(); } catch (e) {} }
  const entry = { url: want.url, gainNode: null, src: null };
  loopSurfaces.set(rec.id, entry);
  const ac = ensureAudio();
  if (!ac || !want.url) return;
  loadAudioBuffer(want.url).then(buf => {
    if (!buf || loopSurfaces.get(rec.id) !== entry) return;
    try {
      const src = ac.createBufferSource();
      src.buffer = buf; src.loop = true;
      const g = ac.createGain(); g.gain.value = want.gain;
      src.connect(g); g.connect(audioMaster);
      src.start();
      entry.src = src; entry.gainNode = g;
    } catch (e) { loopSurfaces.delete(rec.id); }
  });
}
// fps.js/royale.js teleport the player by writing ctx.self.feetPosition (raid insertion,
// spawn points, benches, admin jumps, summonTo landings) and zeroing velocity — the engine
// moves the capsule, this shell owns playerAvatar, so its writes were silently reverted every
// frame (the player stood back on the default spawn / fell through roofs). Sync the other
// way here: any feetPosition the scripts wrote that the avatar did not produce is a teleport.
function syncScriptTeleport() {
  const f = player.feetPosition;
  if (!f || typeof f.x !== 'number') return;
  const dist = Math.hypot(f.x - playerAvatar.position.x, f.y - playerAvatar.position.y, f.z - playerAvatar.position.z);
  if (dist > 0.02) {
    playerAvatar.position.set(f.x, f.y, f.z);
    velY = 0;
    // BUG/FIX(teleport over obstacle): a scripted landing (bench, spawn point, summon) may sit
    // above a roof slab / obstacle or inside a wall. Snap to the floor under the target xz and
    // push out of any wall box, so the player never ends up on top of / inside geometry.
    const fy = nearestFloorY(f.x, f.z, f.y);
    const ty = terrainFn ? terrainHeightAt(f.x, f.z) : -Infinity;
    const floor = Math.max(isFinite(fy) ? fy : -Infinity, ty);
    if (isFinite(floor) && Math.abs(playerAvatar.position.y - floor) > 0.001) playerAvatar.position.y = floor;
    resolveCollisions(playerAvatar.position, 0, 0);
    onGround = true;
  }
}

const ctx = {
  now: () => Date.now(),
  random: () => Math.random(),
  log: (...a) => console.log('[fps]', ...a),
  view: { camera: null, fps: 0, cpuMs: 0 },
  session: {}, // room-life scratch (fps.js ctx.session.*); was undefined in the shell — the first write/read threw
  place: { id: 'lobby', mintedFrom: 'lobby', state: { mode: 'metro', players: [player] }, players: [player], objects: {}, gravity: { x: 0, y: -24, z: 0 }, terrain: { heightAt: (x, z) => terrainHeightAt(x, z) } },
  world: { state: { players: [player], date: new Date().toISOString() }, players: [player] },
  self: player,
  device: { class: 'mobile', coarse: true },
  // quality is the engine's call from ctx.device.quality; the shell has none, so read the
  // graphics plate level: 0.5 renders as "low" (cheap lobby puddles, no decals spam)
  get quality() { return qLevel <= 0.5 ? 'low' : qLevel < 1 ? 'medium' : 'high'; },
  music: (() => { // the CZ jukebox (fps.js ctx.music.play/stop): one looping track, fades honoured
    let cur = null, curGain = null;
    const fade = (g, to, sec) => { const ac = ensureAudio(); if (!ac || !g) return; const t = ac.currentTime, d = Math.max(0.05, sec || 0.3); g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(Math.max(0, to), t + d); };
    return {
      play(clip, opts = {}) {
        const ac = ensureAudio(); if (!ac || !clip) return;
        const url = assetUrl(clip); if (!url) return;
        if (cur?.url === url) { if (curGain) fade(curGain, opts.volume ?? 0.5, 0.3); return; }
        if (cur && curGain) { const old = cur, og = curGain; fade(og, 0, opts.fade ?? 0.5); setTimeout(() => { try { old.src.stop(); } catch (e) {} }, Math.max(60, (opts.fade ?? 0.5) * 1000 + 50)); }
        cur = { url, src: null }; curGain = null;
        loadAudioBuffer(url).then(buf => {
          if (!buf || !cur || cur.url !== url) return;
          try {
            const src = ac.createBufferSource(); src.buffer = buf; src.loop = opts.loop !== false;
            const g = ac.createGain(); g.gain.value = 0; src.connect(g); g.connect(audioMaster); src.start();
            cur = { url, src }; curGain = g; fade(g, opts.volume ?? 0.5, opts.fade ?? 0.5);
          } catch (e) { cur = null; }
        });
      },
      stop(opts = {}) {
        if (!cur) return;
        const old = cur, g = curGain; cur = null; curGain = null;
        if (g) fade(g, 0, opts.fade ?? 0.5);
        setTimeout(() => { try { old.src?.stop(); } catch (e) {} }, Math.max(60, (opts.fade ?? 0.5) * 1000 + 50));
      }
    };
  })(),
  getObject: (id) => {
    if (id === player.id) return player;
    if (id === player.id + '/gun') return playerGunRec;
    const rec = registry.get(id);
    return rec ? exposeRecord(rec) : null;
  },
  query: (sel) => queryObjects(sel || {}),
  getObjectSocket: () => null, // fps.js strike() reads the muzzle socket; shell viewmodels are camera props with no sockets — its fallback origin applies
  notifyDm: () => {},
  proposePurchase: () => ({ ok: false }),
  spawn: (a, b) => spawnActor(a, b),
  destroy: (id) => destroyActor(id),
  attach: (childId, parentId) => {
    const c = registry.get(childId), p = registry.get(parentId);
    if (c?.group && p?.group) p.group.add(c.group);
  },
  cross: (entity, link) => {
    const to = resolvePlace(String(link || '').replace(/^\+/, ''));
    if (PLACE_FOLDERS.has(to)) {
      player.place = to;
      loadMap(to);
      return { crossed: true };
    }
    return { crossed: false, verdict: 'unknown place ' + to };
  },
  emit: (topic, payload, opts) => {
    // npc:act is delivered to Arina's update in the same room (npc-duty.js ears)
    if (topic === 'npc:act' && npcActor) {
      try { npcDutyEars['npc:act'](npcCtx(), payload); } catch (e) { console.warn('npc:act', e); }
    }
    if (topic === 'ui:go' && payload?.by) { ctx.cross(player, '+lobby'); }
    // every gunshot/step/UI blip in fps.js/royale.js rides this topic; ssh-outside
    // audiences are other rooms' business, a clip meant for the local player plays here.
    if (topic === 'playSound' && payload?.clip) {
      const aud = opts?.audience;
      const mine = !aud || aud.all === true || aud.player === player.id || aud.players?.includes(player.id);
      if (mine) playClipAt(payload.clip, payload.position, payload.volume ?? 0.8, payload.pitch ?? 1, payload.maxDistance ?? 30);
    }
  },
  on: () => {},
  after: (sec, fn, payload) => {
    if (typeof fn === 'function') setTimeout(() => { try { fn(ctx, payload); } catch (e) { console.error(e); } }, sec * 1000);
    else if (typeof fn === 'string') setTimeout(() => {
      try {
        const mod = { kissDone: () => {} };
        if (fn === 'kissDone') { /* hearts fx only; nothing to settle */ }
      } catch (e) { console.error(e); }
    }, sec * 1000);
  },
  job: (name, payload, replyTo) => {
    // llm:chat has no engine here: answer like a missed radio call so npcBusy clears
    if (name === 'llm:chat') {
      setTimeout(() => {
        try {
          const { npcReply } = fpsModRef;
          if (npcReply) npcReply(ctx, { ok: false });
        } catch (e) { console.error(e); }
      }, 50);
    }
  },
  // ctx.sleep(sec) in the engine pauses this behavior's update until the deadline; here it
  // just stamps the resume time on the row's session — the behavior runner below honours it,
  // and a bare call never breaks script logic that sleeps between steps (flicker, footsteps).
  sleep: (sec) => { try { ctx.self.session._sleepUntil = Date.now() + Math.max(0, sec || 0) * 1000; } catch (e) {} },
  // engine change feed (ctx.changed("place.objects.*.state.deaths")): referee.js and the range
  // duel read deaths/picks/duelReq through it, unguarded — without it every place sim threw on
  // its first tick and matches never started. Snapshot-diff each watched leaf, yield each
  // change once as {path, value, prev}, then advance the snapshot.
  changed: (pattern) => {
    const segs = String(pattern || '').split('.');
    const get = (o, ks) => ks.reduce((a, k) => (a == null ? undefined : a[k]), o);
    const wild = segs.indexOf('*');
    if (wild < 0) return [];
    const head = segs.slice(0, wild), tail = segs.slice(wild + 1);
    let pool = get(ctx, head);
    const items = [];
    if (Array.isArray(pool)) pool.forEach((v, i) => items.push([String(i), v]));
    else if (pool && typeof pool === 'object') for (const [k, v] of Object.entries(pool)) items.push([k, v]);
    const base = String(pattern);
    const snap = ctx.session._changedSnap ??= {};
    const out = [];
    for (const [id, obj] of items) {
      const key = base + '#' + id;
      const value = get(obj, tail);
      const prev = snap[key];
      if (prev !== undefined && !Object.is(prev, value)) out.push({ path: [...head, id, ...tail].join('.'), value, prev });
      snap[key] = value;
    }
    return out;
  },
  sql: () => Promise.resolve({ rows: [] })
};
// fps.js exports npcReply/onSpawn too; keep a live ref without a second import statement cycle
let fpsModRef = {};
import('../scripts/fps.js').then(m => { fpsModRef = m; }).catch(() => {});

function saveGame() {
  applyAuthToState(playerState, authProfile); // rights never persist beyond the signed-in email
  try { localStorage.setItem('cf_save', JSON.stringify(playerState)); } catch (e) {}
}
let _lastUiHtml = '';
function refreshUI() {
  try {
    const html = renderSpawnUI(ctx, player);
    // identical HTML (static menu, unchanged state) must not churn the DOM: assigning
    // innerHTML recreates every node, killing in-flight input and costing a full layout.
    // A signature of the fields the HUD reads is cheaper than the equality on 200 KB… so
    // compare the produced string itself — the render is the expensive part, but at least
    // the DOM churn and the layout/paint cascade are skipped when nothing changed.
    if (html === _lastUiHtml) return;
    _lastUiHtml = html;
    uiRoot.innerHTML = html;
  } catch (e) { console.error(e); }
}

// ---- scene materials: MeshStandardMaterial fields + scripted soft-tex params ----
function buildMaterial(obj) {
  const matInput = obj.material || {};
  const mat = matInput.params ? { ...matInput, ...matInput.params, kind: matInput.kind, script: matInput.script } : matInput;
  const p = matInput.params || {};
  const tint = mat.color || mat.tint || p.tint;
  const mp = {
    color: oklchToColor(tint ?? '#ffffff'),
    roughness: mat.roughness ?? mat.rough ?? p.rough ?? 0.8,
    metalness: mat.metalness ?? mat.metal ?? p.metal ?? 0.05
  };
  if (mat.emissive != null) mp.emissive = oklchToColor(typeof mat.emissive === 'string' ? mat.emissive : (mat.emissive.color ?? '#000000'));
  if (mat.emissiveIntensity != null) mp.emissiveIntensity = mat.emissiveIntensity;
  if (mat.opacity != null || mat.transparent) {
    mp.opacity = mat.opacity ?? 1;
    mp.transparent = !!mat.transparent || mp.opacity < 1;
  }
  if (mat.side) mp.side = mat.side === 'double' || mat.side === 2 ? THREE.DoubleSide : (mat.side === 'back' || mat.side === 1 ? THREE.BackSide : THREE.FrontSide);
  const texPath = mat.texture || mat.tex || p.tex || mat.map;
  const tile = mat.tile ?? p.tile ?? 1;
  // soft-tex.js: tile = tiles per metre, world-projected; here bake repeat from the primitive size
  if (texPath && typeof texPath === 'string') {
    const prim = obj.primitive || {};
    const w = prim.width ?? prim.w ?? 1, h = prim.height ?? prim.h ?? 1;
    const useWorldTile = (matInput.kind === 'scripted' || matInput.script === 'scripts/soft-tex.js') && tile;
    const rx = useWorldTile ? Math.max(0.05, w * tile) : Math.max(1, w / Math.max(0.05, tile || 1));
    const ry = useWorldTile ? Math.max(0.05, h * tile) : Math.max(1, h / Math.max(0.05, tile || 1));
    mp.map = getTexture(texPath, rx, ry);
    if (!tint) mp.color = new THREE.Color(0xffffff);
  }
  if (mat.emissiveMap) mp.emissiveMap = getTexture(mat.emissiveMap, 1, 1);
  const m = new THREE.MeshStandardMaterial(mp);
  ownedMat.add(m); if (mp.map) ownedTex.add(mp.map); if (mp.emissiveMap) ownedTex.add(mp.emissiveMap);
  return m;
}

// ---- scripted primitives (scripts/gen/*): run the generator's geometry(ctx) emitter ----
// statically imported above so Vite bundles the lobby/hub generators (the dynamic
// '../scripts/...' path does not resolve inside the built app).
const GEN_MODULES = {
  'scripts/gen/metro-kit.js': metroKit,
  'scripts/gen/hub-shell.js': hubShell,
  'scripts/gen/hub-quarters.js': hubQuarters,
  'scripts/gen/hub-trophies.js': hubTrophies,
  'scripts/gen/hub-workshop.js': hubWorkshop
};
const genCache = new Map();
async function loadGenScript(scriptPath) {
  if (!scriptPath || typeof scriptPath !== 'string') return null;
  const key = scriptPath.replace(/^\.\//, '');
  if (GEN_MODULES[key]) return GEN_MODULES[key];
  if (genCache.has(key)) return genCache.get(key);
  const p = (async () => {
    try {
      // bundled gen scripts (all maps): dist/ carries no scripts/ folder, so a bare dynamic
      // import of '../scripts/gen/*.js' 404s in the built app and scripted geometry never appears
      const loader = GEN_SCRIPTS['../' + key];
      if (loader) return await loader();
      return await import(/* @vite-ignore */ ('../' + key));
    } catch (e) { console.warn('gen script failed', scriptPath, e); return null; }
  })();
  genCache.set(key, p);
  return p;
}
function genGeometry(mod, params) {
  // the gen ctx collects quads/tris with a small material state, like the engine emitter
  const tris = []; // {pts:[x,y,z,...], color, tex, rough, metal, emissive}
  let cur = { color: '#ffffff', tex: null, rough: 0.85, metal: 0, emissive: null };
  const gtx = {
    params: params || {},
    lod: 2, quality: 'high',
    quad(...pts) { tris.push({ pts, ...cur }); },
    tri(...pts) { tris.push({ pts, ...cur }); },
    color(c) { if (c != null) cur.color = c; },
    albedo(t) { cur.tex = t ?? null; },
    roughness(r) { cur.rough = r; },
    metalness(m) { cur.metal = m; },
    emissive(c) { cur.emissive = c ?? null; },
    smooth() {}, flat() {}
  };
  mod.geometry(gtx);
  // group triangles by (tex,color,rough,metal,emissive) into meshes
  const groups = new Map();
  for (const t of tris) {
    const key = [t.tex || '', t.color, t.rough, t.metal, t.emissive || ''].join('|');
    if (!groups.has(key)) groups.set(key, t);
    const g = groups.get(key);
    if (!g.list) g.list = [];
    g.list.push(t.pts);
  }
  const group = new THREE.Group();
  for (const g of groups.values()) {
    const pos = [];
    for (const pts of (g.list || [])) {
      // quad (12 numbers: v0 v1 v2 v3) -> triangles (v0,v1,v2) and (v0,v2,v3)
      if (pts.length >= 12) pos.push(...pts.slice(0, 9), ...pts.slice(0, 3), ...pts.slice(6, 9), ...pts.slice(9, 12));
      else pos.push(...pts.slice(0, 9));
    }
    // NOTE: non-indexed vertex order above triangulates quads as (0,1,2)(0,2,3)(3,4,5)(3,5,2)? keep simple fan:
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    // planar UV from xz/xy so textures read; tiles repeat by world size
    const uvs = [];
    for (let i = 0; i < pos.length; i += 3) { uvs.push(pos[i] * 0.5, pos[i + 2] * 0.5); }
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    const mp = { color: oklchToColor(g.color), roughness: g.rough ?? 0.85, metalness: g.metal ?? 0 };
    if (g.emissive) mp.emissive = oklchToColor(g.emissive);
    if (g.tex) mp.map = getTexture(g.tex, 2, 2);
    const gm = new THREE.MeshStandardMaterial(mp);
    ownedGeo.add(geo); ownedMat.add(gm);
    const mesh = new THREE.Mesh(geo, gm);
    group.add(mesh);
  }
  return group;
}

// ---- templates ----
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
        if (base.children && obj.overrides.children) merged.children = obj.overrides.children;
      }
      delete merged.template; delete merged.overrides;
      return merged;
    }
  } catch (e) { console.warn('template load failed', obj.template, e); }
  return obj;
}

// ---- placement: position/feetPosition, rotation (yaw/pitch/roll deg or quaternion x/y/z/w), scale/size ----
function applyTransform(g, obj) {
  const pos = normFeet(obj);
  g.position.set(pos.x, pos.y, pos.z);
  const rot = obj.rotation;
  if (Array.isArray(rot)) g.rotation.set(THREE.MathUtils.degToRad(rot[0] || 0), THREE.MathUtils.degToRad(rot[1] || 0), THREE.MathUtils.degToRad(rot[2] || 0));
  else if (typeof rot === 'number') g.rotation.y = THREE.MathUtils.degToRad(rot);
  else if (rot && typeof rot === 'object') {
    if (rot.w !== undefined || rot.x !== undefined) {
      // quaternion {x,y,z,w}; euler yaw/pitch/roll in the same row wins when present
      if (rot.yaw === undefined && rot.pitch === undefined && rot.roll === undefined) g.quaternion.set(rot.x || 0, rot.y || 0, rot.z || 0, rot.w ?? 1);
      else {
        if (rot.yaw !== undefined) g.rotation.y = THREE.MathUtils.degToRad(rot.yaw);
        if (rot.pitch !== undefined) g.rotation.x = THREE.MathUtils.degToRad(rot.pitch);
        if (rot.roll !== undefined) g.rotation.z = THREE.MathUtils.degToRad(rot.roll);
      }
    } else {
      if (rot.yaw !== undefined) g.rotation.y = THREE.MathUtils.degToRad(rot.yaw);
      if (rot.pitch !== undefined) g.rotation.x = THREE.MathUtils.degToRad(rot.pitch);
      if (rot.roll !== undefined) g.rotation.z = THREE.MathUtils.degToRad(rot.roll);
    }
  }
  const sc = obj.scale ?? obj.size;
  if (typeof sc === 'number') g.scale.setScalar(sc);
  else if (Array.isArray(sc)) g.scale.set(sc[0] || 1, sc[1] || 1, sc[2] || 1);
  else if (sc && typeof sc === 'object') g.scale.set(sc.x ?? sc.width ?? 1, sc.y ?? sc.height ?? 1, sc.z ?? sc.depth ?? 1);
  if (obj.visible === false) g.visible = false;
  return g;
}

// ---- primitives (kind names + Spawn shapes; feetPosition is the model's feet, y-up origin) ----
function primitiveMesh(obj) {
  const prim = obj.primitive || {};
  const kind = prim.kind;
  const w = prim.width ?? prim.w ?? 1, h = prim.height ?? prim.h ?? 1, d = prim.depth ?? prim.d ?? w;
  const mat = () => buildMaterial(obj);
  const own = (m) => { ownedGeo.add(m.geometry); return m; }; // per-instance geometry: disposable with the row
  if (kind === 'box') { const m = own(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat())); m.position.y = h / 2; return m; }
  if (kind === 'cylinder') {
    const rt = prim.radiusTop ?? prim.r ?? 0.5, rb = prim.radiusBottom ?? prim.r ?? 0.5;
    const height = prim.height ?? prim.h ?? 1;
    const m = own(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, height, prim.radialSegments ?? prim.segments ?? 18), mat()));
    m.position.y = height / 2; return m;
  }
  if (kind === 'sphere') { const r = prim.radius ?? prim.r ?? 0.5; const m = own(new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), mat())); m.position.y = r; return m; }
  if (kind === 'cone') { const r = prim.radius ?? 0.5; const m = own(new THREE.Mesh(new THREE.ConeGeometry(r, h, 18), mat())); m.position.y = h / 2; return m; }
  if (kind === 'plane') { const m = own(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat())); m.material.side = THREE.DoubleSide; return m; }
  if (kind === 'circle') { const r = prim.radius ?? prim.r ?? 0.5; const m = own(new THREE.Mesh(new THREE.CircleGeometry(r, prim.segments ?? 28), mat())); m.material.side = THREE.DoubleSide; return m; }
  if (kind === 'ring') {
    const inner = prim.innerRadius ?? 0.4, outer = prim.outerRadius ?? (inner + 0.1);
    const m = own(new THREE.Mesh(new THREE.RingGeometry(inner, outer, 36), mat())); m.material.side = THREE.DoubleSide; return m;
  }
  if (kind === 'torus') { const r = prim.radius ?? 0.5, t = prim.tube ?? prim.thickness ?? 0.1; const m = own(new THREE.Mesh(new THREE.TorusGeometry(r, t, 12, 28), mat())); m.position.y = r; return m; }
  if (kind === 'capsule') { const r = prim.radius ?? 0.3, len = (prim.halfHeight ?? 0) * 2; const m = own(new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat())); m.position.y = len / 2 + r; return m; }
  if (kind === 'extrude') {
    const pts = (prim.shape || []).map(p => Array.isArray(p) ? new THREE.Vector2(p[0], p[1]) : new THREE.Vector2(p.x, p.y));
    if (pts.length >= 3) {
      try {
        const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: prim.depth ?? 0.1, bevelEnabled: !!prim.bevelEnabled });
        ownedGeo.add(geo);
        const m = new THREE.Mesh(geo, mat()); return m;
      } catch (e) { /* fall through to box */ }
    }
    const m = own(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat())); m.position.y = h / 2; return m;
  }
  if (kind === 'wedge') { const m = own(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat())); m.position.y = h / 2; return m; }
  return null;
}

function registerRow(obj, group, parentRec) {
  const id = obj.id || obj._rowId;
  if (!id) return null;
  const rec = {
    id,
    tags: obj.tags || [],
    state: { ...(obj.state || {}) },
    feetPosition: normFeet(obj),
    worldFeetPosition: null,
    group,
    spec: obj,
    parentId: parentRec?.id || null,
    visible: obj.visible !== false,
    rotation: obj.rotation || {},
    session: obj.session || {},
    light: obj.light || null,
    audio: obj.audio || null,
    anim: {},
    bones: {},
    velocity: { x: 0, y: 0, z: 0 },
    model: obj.model ?? null
  };
  if (registry.has(id)) return registry.get(id);
  registry.set(id, rec);
  // the debug "ОБЪЕКТЫ" counter in ui.js reads ctx.place.objects — scene rows must live there too,
  // or every match reports 0 even when the geometry spawned fine
  ctx.place.objects[id] = rec;
  return rec;
}

// ---- place name resolving: game ids vs real folders in places/ ----
// maps.yml calls the raid map "royale" (Глухой квартал, zone blockade) and the board passes raw ids;
// the folders are royale-solo (blockade) and cz-<zone>-solo. loadMap must land on a real folder.
const PLACE_FOLDERS = new Set(['lobby', 'royale-hub', 'royale-solo', 'main', 'main-solo', 'depo', 'depo-solo', 'port', 'port-solo', 'village', 'village-solo', 'mirage', 'mirage-solo', 'train', 'train-solo', 'range-solo', 'ev-grenade', 'ev-koth', 'ev-onehp', 'ev-pistol', 'ev-roulette', 'cz-sever-solo', 'cz-gavan-solo', 'cz-nerpa-solo', 'cz-chaes-solo', 'cz-nusa-solo']);
const PLACE_ALIASES = { royale: 'royale-solo', blockade: 'royale-solo', sever: 'cz-sever-solo', gavan: 'cz-gavan-solo', nerpa: 'cz-nerpa-solo', chaes: 'cz-chaes-solo', nusa: 'cz-nusa-solo', range: 'range-solo' };
function resolvePlace(name) {
  let n = String(name || 'lobby').replace(/^\+/, '').replace(/\/+$/, '');
  if (PLACE_ALIASES[n]) return PLACE_ALIASES[n];
  if (PLACE_FOLDERS.has(n)) return n;
  if (!n.endsWith('-solo') && PLACE_FOLDERS.has(n + '-solo')) return n + '-solo'; // offline copies: "<map>-solo"
  return n;
}

// ---- place terrain (heightmap): scripts/terrain*.js heightAt + a walkable height grid ----
// Scene rows sit at y:{terrain: offset} above this surface. The generator runs on a coarse grid
// (the same numbers the mesh draws), so placement, the player floor and fps.js heightAt agree;
// before this, raid maps rendered every building sunk at y≈0 under a flat floor.
const TERRAIN_SCRIPTS = import.meta.glob('../scripts/terrain*.js');
let terrainFn = null, terrainGrid = null, terrainExtent = 512;
function makeNoise() {
  const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const smooth = (t) => t * t * (3 - 2 * t);
  const noise2 = (x, y, s) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    const u = smooth(Math.max(0, Math.min(1, xf))), v = smooth(Math.max(0, Math.min(1, yf)));
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; // 0..1
  };
  return {
    fbm2({ x = 0, z = 0, frequency = 0.01, octaves = 3, seed = 0 } = {}) {
      let amp = 0.5, sum = 0, norm = 0, fx = x * frequency, fz = z * frequency;
      for (let i = 0; i < Math.max(1, octaves | 0); i++) { sum += amp * (2 * noise2(fx, fz, seed + i * 7) - 1); norm += amp; fx *= 2; fz *= 2; amp *= 0.5; }
      return norm ? sum / norm : 0; // -1..1, the range the terrain scripts were authored against
    }
  };
}
const terrainNoise = makeNoise();
function rawHeightAt(x, z) {
  if (!terrainFn) return 0;
  try { const h = terrainFn({ x, z, noise: terrainNoise, seedOffset: (n) => (n | 0) * 1013 + 17 }); return isFinite(h) ? h : 0; }
  catch (e) { return 0; }
}
function terrainHeightAt(x, z) {
  if (!terrainFn) return 0;
  const g = terrainGrid;
  if (!g || Math.abs(x) > terrainExtent || Math.abs(z) > terrainExtent) return rawHeightAt(x, z);
  const n = g.n, e = terrainExtent;
  const gx = ((x + e) / (2 * e)) * (n - 1), gz = ((z + e) / (2 * e)) * (n - 1);
  const x0 = Math.max(0, Math.min(n - 2, Math.floor(gx))), z0 = Math.max(0, Math.min(n - 2, Math.floor(gz)));
  const fx = Math.max(0, Math.min(1, gx - x0)), fz = Math.max(0, Math.min(1, gz - z0));
  const i00 = z0 * n + x0, i10 = i00 + 1, i01 = i00 + n, i11 = i01 + 1;
  return (g.h[i00] * (1 - fx) + g.h[i10] * fx) * (1 - fz) + (g.h[i01] * (1 - fx) + g.h[i11] * fx) * fz;
}
let terrainMeshRef = null; // kept across the loadMap teardown (replaced on the next loadTerrain)
async function loadTerrain(cfg, spawn) {
  terrainFn = null; terrainGrid = null;
  if (terrainMeshRef) {
    if (terrainMeshRef.parent) terrainMeshRef.parent.remove(terrainMeshRef);
    disposeSubtree(terrainMeshRef);
    terrainMeshRef = null;
  }
  const gen = cfg?.terrain?.generator;
  if (!gen || cfg.terrain.kind === 'off') return;
  let mod = null;
  try {
    const loader = TERRAIN_SCRIPTS['../' + String(gen).replace(/^\.\//, '')];
    mod = loader ? await loader() : await import(/* @vite-ignore */ ('../' + String(gen).replace(/^\.\//, '')));
  } catch (e) { console.warn('terrain gen failed', gen, e); }
  if (!mod?.heightAt) return;
  terrainFn = mod.heightAt;
  const need = Math.max(Math.abs(spawn?.x || 0), Math.abs(spawn?.z || 0));
  terrainExtent = Math.max(320, Math.min(900, Math.ceil((need + 160) / 32) * 32));
  const n = 129, h = new Float32Array(n * n);
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
    const x = -terrainExtent + (2 * terrainExtent * ix) / (n - 1), z = -terrainExtent + (2 * terrainExtent * iz) / (n - 1);
    h[iz * n + ix] = rawHeightAt(x, z);
  }
  terrainGrid = { n, h };
  const geo = new THREE.PlaneGeometry(terrainExtent * 2, terrainExtent * 2, 128, 128);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, terrainHeightAt(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  const tmat = cfg.terrain.materials?.[0];
  const mat = new THREE.MeshStandardMaterial({ color: oklchToColor(tmat?.tint || '#6a6558'), roughness: 0.95 });
  if (tmat?.albedo) { try { mat.map = getTexture(tmat.albedo, 60, 60); mat.color = new THREE.Color(0xffffff); } catch (e) { /* tint stays */ } }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  ownedGeo.add(geo); ownedMat.add(mat);
  terrainMeshRef = mesh;
  worldGroup.add(mesh);
  if (ctx.place) ctx.place.terrain = { heightAt: (x, z) => terrainHeightAt(x, z) };
}

// ---- sky dome from places/<name>/config.yaml atmosphere.sky ----
// kind:"color" is a flat background; "gradient" lerps zenith->horizon; anything else (realistic/
// hosek...) gets a time-of-day gradient warmed by the fog colour so raid maps never open on black.
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(800, 24, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#87a5c8') }, bottom: { value: new THREE.Color('#cfd6dd') } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = normalize(vP + vec3(0.0, 40.0, 0.0)).y; gl_FragColor = vec4(mix(bottom, top, pow(max(h, 0.0), 0.8)), 1.0); }'
  })
);
skyDome.frustumCulled = false;
scene.add(skyDome);
function applySky(atm) {
  const sky = atm?.sky || {};
  const fogC = atm?.fog?.color ? oklchToColor(atm.fog.color) : null;
  if (sky.kind === 'color' && sky.color) { scene.background = oklchToColor(sky.color); skyDome.visible = false; return; }
  let top, bottom;
  if (sky.kind === 'gradient') {
    top = oklchToColor(sky.zenith || '#5b7aa8');
    bottom = oklchToColor(sky.horizon || '#c8cfd6');
  } else {
    bottom = fogC ? fogC.clone().lerp(new THREE.Color('#ffffff'), 0.35) : new THREE.Color('#c8cfd6');
    top = new THREE.Color('#6f97c4').lerp(fogC || new THREE.Color('#9db4cc'), 0.45);
    const tod = Number(atm?.timeOfDay ?? 12);
    if (tod > 18 || tod < 5.5) { top = new THREE.Color('#101623'); bottom = new THREE.Color('#232c3d'); }
  }
  skyDome.visible = true;
  skyDome.material.uniforms.top.value.copy(top);
  skyDome.material.uniforms.bottom.value.copy(bottom);
  scene.background = bottom.clone();
}

// scene rows write y as {terrain: <offset>} (height above the place's terrain generator). NaN here
// put walls underground and the whole match on a black screen with the player falling through it.
function normFeet(obj) {
  const p = obj?.feetPosition || obj?.position || obj?.worldFeetPosition;
  if (!p) return { x: 0, y: 0, z: 0 };
  if (Array.isArray(p)) return { x: p[0] || 0, y: typeof p[1] === 'object' && p[1] ? terrainHeightAt(p[0] || 0, p[2] || 0) + (p[1].terrain ?? 0) : (p[1] || 0), z: p[2] || 0 };
  const y = p.y && typeof p.y === 'object' ? terrainHeightAt(p.x || 0, p.z || 0) + (p.y.terrain ?? 0) : (p.y || 0);
  return { x: p.x || 0, y, z: p.z || 0 };
}

async function spawnObjSync(parent, obj, parentRec, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 8) return null;
  const g = new THREE.Group();
  g.name = obj.id || '';
  applyTransform(g, obj);
  parent.add(g);
  const rec = registerRow(obj, g, parentRec);

  // GLB model (rows with model: "..." or {id, forward}) — body.js/characters.js shape
  const mref = modelRefOf(obj.model);
  if (mref?.id) {
    try {
      const gltf = await loadGLB(mref.id);
      const base = gltf.scene.clone(true);
      base.traverse(n => { if (n.isMesh) { n.castShadow = !!obj.castShadow; n.receiveShadow = !!obj.receiveShadow; } });
      const holder = new THREE.Group();
      if (mref.forward === '+z') base.rotation.y = Math.PI;
      else if (mref.forward === '-z' || !mref.forward) base.rotation.y = 0;
      holder.add(base);
      g.add(holder);
    } catch (e) { console.warn('model load failed', mref.id, e); }
  }

  const prim = obj.primitive;
  if (!mref?.id && prim) {
    if (prim.kind === 'scripted' && prim.script) {
      const mod = await loadGenScript(prim.script);
      if (mod?.geometry) {
        try {
          const gen = genGeometry(mod, prim.params || {});
          g.add(gen);
        } catch (e) { console.warn('gen geometry failed', prim.script, prim.params, e); }
      }
    } else {
      const mesh = primitiveMesh(obj);
      if (mesh) {
        mesh.castShadow = !!obj.castShadow;
        mesh.receiveShadow = !!obj.receiveShadow;
        g.add(mesh);
      }
    }
  }

  // colliders: props/buildings carry physics:"static" and their generators export collider() (walls as
  // local {kind:"box", width,height,depth, center:[x,y,z]} boxes). Bake each into a world Box3 once the
  // group has its transform; animate() resolves the player capsule against these so walls/floors block.
  // Fallbacks, because plenty of walkable geometry ships without a usable physics tag: a scripted gen
  // with no collider() gets its rendered Box3 minus a head-room slice (its walls/floors still block),
  // any upright box prim >= 1.2 m is a low wall/building and blocks, and a static GLB prop gets its
  // own Box3. Floor y is never lowered by the fallback slice, so standing on things still works.
  await collectCollider(g, obj, prim, rec, depth);

  // lights: obj.light {kind, color, intensity, distance, angle?, penumbra?}
  const lightDef = obj.light || (obj.material?.kind === 'point' ? { kind: 'point', ...obj.material } : null);
  if (lightDef && typeof lightDef === 'object') {
    const lk = String(lightDef.kind || 'point').toLowerCase();
    const color = oklchToColor(lightDef.color || '#ffb070');
    let pl = null;
    if (lk.includes('spot')) pl = new THREE.SpotLight(color, (lightDef.intensity ?? 3) * 4, lightDef.distance || 18, lightDef.angle ?? 0.9, lightDef.penumbra ?? 0.5);
    else if (lk.includes('dir') || lk === 'sun') { pl = new THREE.DirectionalLight(color, lightDef.intensity ?? 1); pl.position.set(20, 30, 10); }
    else if (lk.includes('amb') || lk.includes('hemi')) pl = new THREE.HemisphereLight(color, oklchToColor(lightDef.groundColor || '#2a2420'), lightDef.intensity ?? 0.5);
    else pl = new THREE.PointLight(color, (lightDef.intensity ?? 1) * 3, lightDef.distance || 10);
    if (pl) g.add(pl);
  }

  // audio rows carry no geometry here; vector/ui rows are flat panels (already box/plane prims)
  if (Array.isArray(obj.parts)) for (const p of obj.parts) await spawnObjSync(g, p, rec, depth + 1);
  if (Array.isArray(obj.children)) for (const c of obj.children) await spawnObjSync(g, c, rec, depth + 1);
  return rec;
}

async function spawnObj(parent, obj) {
  const resolved = await resolveTemplate(obj);
  return spawnObjSync(parent, resolved, null);
}

// World Box3 colliders for one spawned row (see the note in spawnObjSync). Async because scripted
// gens load their collider() lazily; the baked boxes land in `colliders` before animate() can move
// the player through the fresh map (loadMap awaits every row).
// Two collider dialects ship in scripts/gen/*: spec boxes ({kind:"box"|"cylinder", center, ...})
// returned by collider(), and painter generators (gavan/nerpa/sever/chaes/nusa buildings) whose
// collider() replays the builder with solid=true and emits the same walls/floors/stairs through
// ctx.quad/tri instead of returning anything. Capture those triangles and rebuild solid boxes from
// them, so door/window holes the builders leave open stay open in the collision world too.
// Painter-dialect solids: pair opposite faces that share a footprint into one solid box (a box()
// piece emits all six faces, so front/back pairing alone solidifies it); faces without a partner
// (roof slabs, beams, gable triangles) keep their own thin Box3 — they still block/floor correctly
// under the axis-separated resolve, and holes between pieces stay open.
function boxesFromColliderTris(tris) {
  const faces = [];
  for (const pts of tris) {
    if (pts.length < 9) continue;
    const min = new THREE.Vector3(Infinity, Infinity, Infinity), max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
    for (let i = 0; i + 2 < pts.length; i += 3) {
      min.x = Math.min(min.x, pts[i]); min.y = Math.min(min.y, pts[i + 1]); min.z = Math.min(min.z, pts[i + 2]);
      max.x = Math.max(max.x, pts[i]); max.y = Math.max(max.y, pts[i + 1]); max.z = Math.max(max.z, pts[i + 2]);
    }
    if (isFinite(min.x) && max.x >= min.x) faces.push({ min, max });
  }
  const used = new Array(faces.length).fill(false);
  const waiting = new Map(); // footprint key -> face index awaiting its opposite
  const solids = [];
  const AXES = ['x', 'y', 'z'];
  faces.forEach((f, idx) => {
    for (const axis of AXES) {
      if (f.max[axis] - f.min[axis] > 0.001) continue; // faces are thin along their normal axis
      const others = AXES.filter(a => a !== axis);
      const key = axis + others.map(a => '|' + f.min[a].toFixed(3) + ':' + f.max[a].toFixed(3)).join('');
      const otherIdx = waiting.get(key);
      if (otherIdx === undefined) { waiting.set(key, idx); continue; }
      const o = faces[otherIdx];
      if (Math.abs(o.min[axis] - f.min[axis]) < 0.001 && Math.abs(o.max[axis] - f.max[axis]) < 0.001) continue; // same plane, not opposite
      const min = f.min.clone(), max = f.max.clone();
      min[axis] = Math.min(o.min[axis], f.min[axis]);
      max[axis] = Math.max(o.max[axis], f.max[axis]);
      solids.push(new THREE.Box3(min, max));
      used[otherIdx] = true; used[idx] = true;
      waiting.delete(key);
      return;
    }
  });
  const seen = new Set();
  const out = [];
  for (const b of solids) {
    const k = [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map(v => v.toFixed(2)).join(',');
    if (seen.has(k)) continue;
    seen.add(k); out.push(b);
  }
  faces.forEach((f, idx) => { if (!used[idx]) out.push(new THREE.Box3(f.min.clone(), f.max.clone())); });
  return out;
}
async function collectCollider(g, obj, prim, rec, depth = 0) {
  if (!g || depth > 8) return;
  const phys = obj.physics;
  const isStatic = phys === 'static' || phys?.body === 'static';
  const isNone = phys === 'none' || phys?.body === 'none';
  if (isNone) return; // physics:"none" rows are authored walk-through decor
  try {
    const local = [];
    if (prim?.kind === 'scripted' && prim.script && !isNone) {
      const mod = await loadGenScript(prim.script);
      if (mod?.collider) {
        const tris = [];
        let cur = {};
        const emitCtx = {
          params: prim.params || {}, lod: 2, quality: 'high',
          quad: (...pts) => tris.push(pts), tri: (...pts) => tris.push(pts),
          color: (c) => { cur.color = c; }, albedo: (t) => { cur.tex = t ?? null; },
          roughness: (r) => { cur.rough = r; }, metalness: (m) => { cur.metal = m; },
          emissive: (c) => { cur.emissive = c ?? null; }, smooth: () => {}, flat: () => {}
        };
        const list = (mod.collider(emitCtx) ?? []);
        for (const b of Array.isArray(list) ? list : [list]) {
          if (!b) continue;
          const c = Array.isArray(b.center) ? b.center : [0, (b.height ?? 1) / 2, 0];
          if (b.kind === 'cylinder') {
            const r = b.radiusTop ?? b.radius ?? b.radiusBottom ?? 0.5, hgt = b.height ?? 1;
            local.push(new THREE.Box3(new THREE.Vector3(c[0] - r, c[1] - hgt / 2, c[2] - r), new THREE.Vector3(c[0] + r, c[1] + hgt / 2, c[2] + r)));
          } else if (!b.kind || b.kind === 'box') {
            local.push(new THREE.Box3(
              new THREE.Vector3(c[0] - (b.width ?? 1) / 2, c[1] - (b.height ?? 1) / 2, c[2] - (b.depth ?? 1) / 2),
              new THREE.Vector3(c[0] + (b.width ?? 1) / 2, c[1] + (b.height ?? 1) / 2, c[2] + (b.depth ?? 1) / 2)));
          }
        }
        if (tris.length) local.push(...boxesFromColliderTris(tris)); // painter dialect: walls, floors, stairs as solids
      }
    }
    if (prim?.kind === 'box' && !isNone) {
      const w = prim.width ?? prim.w ?? 1, h = prim.height ?? prim.h ?? 1, d = prim.depth ?? prim.d ?? w;
      local.push(new THREE.Box3(new THREE.Vector3(-w / 2, 0, -d / 2), new THREE.Vector3(w / 2, h, d / 2)));
    }
    const tagBlocker = (isStatic && !isNone) || (prim?.kind === 'box' && !isNone && (prim.height ?? prim.h ?? 1) >= 1.2);
    if (!local.length && tagBlocker) {
      // rendered-geometry fallback: scripted gen without collider(), other prim kinds, static GLB prop.
      // The whole rendered Box3 in world space (children included); top slice off so floors stay
      // standable while walls still block. Children also bake their own boxes below — overlap is
      // harmless for the axis-separated resolve. Only rows the author marked static (or tall box
      // prims) get this whole-building box — untagged decor must stay walk-through.
      g.updateWorldMatrix(true, true);
      const wb = new THREE.Box3().setFromObject(g);
      if (isFinite(wb.min.x) && wb.max.x > wb.min.x) {
        const hh = wb.max.y - wb.min.y;
        if (hh > 0.4) {
          wb.max.y -= Math.min(0.9, hh * 0.35);
          addColliderBox(wb, rec);
        }
      }
      return;
    }
    if (!local.length) return;
    g.updateWorldMatrix(true, false);
    const baked = [];
    for (const b of local) {
      const wb = b.clone().applyMatrix4(g.matrixWorld);
      if (isFinite(wb.min.x) && isFinite(wb.max.x) && wb.max.x > wb.min.x) baked.push(addColliderBox(wb, rec));
    }
    // rows on a sim track (trains) move after bake: their boxes must follow the group
    if (rec && baked.length && (rec.tags?.includes('train') || rec.spec?.tags?.includes('train'))) registerMovingColliders(rec, baked);
  } catch (e) { /* collider is best-effort: geometry stands either way */ }
}

// ---- runtime actors (ctx.spawn): bots/NPC/props from fps.js and bots.js ----
let spawnSeq = 0;
function spawnActor(specOrId, maybeSpec) {
  const spec = maybeSpec && typeof maybeSpec === 'object' ? maybeSpec : specOrId;
  // ctx.spawn(id, spec) keeps the caller's id (referee names its brain "squad-brain-…";
  // bots.js re-finds every bot by the id spawn returned). Without it, generated ids would
  // make the brain's place.objects guards miss and spawn a replacement every tick.
  const id = (typeof specOrId === 'string' && maybeSpec ? specOrId : spec.id) || ('spawn_' + (++spawnSeq));
  const group = new THREE.Group();
  group.name = id;
  worldGroup.add(group);
  const rec = {
    id,
    tags: spec.tags || [],
    state: spec.state || {},
    feetPosition: spec.feetPosition || spec.position || { x: 0, y: 0, z: 0 },
    worldFeetPosition: null,
    group,
    spec,
    parentId: spec.parent || null,
    visible: true,
    rotation: spec.rotation || {},
    anim: {},
    bones: {},
    velocity: { x: 0, y: 0, z: 0 },
    model: spec.model ?? null
  };
  registry.set(id, rec);
  ctx.place.objects[id] = rec;
  // camera-attached viewmodels (fps.js gun/hands) have no shell equivalent: the camera is
  // third-person here, so keep them off-screen instead of dumping them at the world origin.
  if (spec.feetPosition?.attach === 'camera') rec.noRender = true;
  // render asynchronously: model/primitive/gen, then parts/children under the actor group
  (async () => {
    if (rec.noRender) return;
    const resolved = await resolveTemplate({ ...spec, id });
    applyTransform(group, resolved);
    const inner = new THREE.Group();
    group.add(inner);
    await spawnObjSync(inner, { ...resolved, id: undefined, children: resolved.children, parts: resolved.parts }, rec).catch(e => console.warn('spawn render', id, e));
    // attach children specs (team armband, gun) as plain meshes where possible
    for (const c of (resolved.children || [])) {
      if (c.primitive && !c.attachment) {
        const cg = new THREE.Group();
        applyTransform(cg, c);
        const mesh = primitiveMesh(c);
        if (mesh) cg.add(mesh);
        group.add(cg);
      }
    }
  })().catch(e => console.warn('spawn actor', id, e));
  return id;
}
// GPU-side teardown for a whole subtree: geometries/materials/textures are per-instance
// clones (GLB scenes are cloned per body, primitives built per row), so disposing them on
// remove is safe — the cached master GLB/textures that clones share are disposed only via
// the shared-cache guard below (skinned meshes share the master's buffers through clone…
// in three.js, Object3D.clone shares geometry/material references, so disposing a clone's
// geometry would break every other clone. We therefore DON'T dispose shared GLB geometry;
// we dispose only geometries/materials created fresh for this subtree (primitives, gen
// meshes), tracked by a WeakSet of "owned" resources built during spawn.
const ownedGeo = new WeakSet(), ownedMat = new WeakSet(), ownedTex = new WeakSet();
function disposeSubtree(root) {
  if (!root) return;
  root.traverse(o => {
    if (o.isMesh || o.isLine || o.isPoints) {
      if (o.geometry && ownedGeo.has(o.geometry)) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m || !ownedMat.has(m)) continue;
        const txs = [m.map, m.emissiveMap, m.normalMap, m.roughnessMap, m.metalnessMap, m.aoMap, m.bumpMap, m.displacementMap];
        for (const t of txs) if (t && ownedTex.has(t)) t.dispose();
        m.dispose();
      }
    }
  });
  // stop any animation mixer under the subtree so its bindings don't keep the dead rig alive
  const stopMixers = (o) => { if (o.userData?.mixer) { try { o.userData.mixer.stopAllAction(); o.userData.mixer.uncacheRoot(o); } catch (e) {} } o.children?.forEach(stopMixers); };
  stopMixers(root);
}
function destroyActor(id) {
  const rec = registry.get(id);
  if (rec?.group) {
    disposeSubtree(rec.group);
    if (rec.group.parent) rec.group.parent.remove(rec.group);
  }
  registry.delete(id);
  delete ctx.place.objects[id];
  // Colliders baked for this actor (spawned props/targets/walls) must leave with it — otherwise
  // an invisible blocker survives at its old spot (gridRemove uses the box's current cells).
  // Scene rows are never destroyed through here (loadMap clears the whole table), so pruning by
  // record identity is safe.
  for (let i = colliders.length - 1; i >= 0; i--) {
    if (colliders[i].rec === rec) {
      gridRemove(colliders[i]);
      colliders.splice(i, 1);
    }
  }
  if (rec) movingColliders.delete(rec);
}

// ---- behavior scripts (behavior: "scripts/…js"): the engine runs each row's update(ctx, dt)
// with ctx.self = that row. This shell spawned the rows but never ran the scripts, so every
// scene-declared behavior — flickering lamps, the bots brain, trophy shelves, the nusa drill
// panels — stood dead while its geometry rendered fine. Load them through the same glob map
// as the gen scripts (dist has no scripts/ folder to fetch), run update per frame, honour
// ctx.sleep stamps, and push light/visibility writes back onto the row's group.
const BEHAVIOR_SCRIPTS = import.meta.glob('../scripts/**/*.js');
const behaviorCache = new Map(); // "scripts/x.js" -> Promise<mod|null>
const behaviorWarned = new Set();
function behaviorListOf(rec) {
  const b = rec?.spec?.behavior;
  if (!b) return [];
  return (Array.isArray(b) ? b : [b]).filter(x => typeof x === 'string');
}
async function loadBehavior(path) {
  const key = '../' + path.replace(/^\.\//, '');
  if (behaviorCache.has(key)) return behaviorCache.get(key);
  const p = (async () => {
    try {
      const loader = BEHAVIOR_SCRIPTS[key];
      if (loader) return await loader();
      return await import(/* @vite-ignore */ ('../' + path));
    } catch (e) { console.warn('behavior load failed', path, e); return null; }
  })();
  behaviorCache.set(key, p);
  return p;
}
function behCtx(rec) {
  // behaviors read/write their own row through ctx.self; everything else is the shared room ctx
  return Object.create(ctx, { self: { value: rec, writable: true, configurable: true } });
}
// Behavior modules, loaded once each (behaviorCache holds the promise; behaviorMods the
// resolved module). tickBehaviors reads the resolved cache directly: awaiting loadBehavior
// inside the per-frame loop made the whole frame wait on a dynamic import and serialised
// every behavior behind the slowest first-load.
const behaviorMods = new Map(); // path -> module|null (resolved)
// capsule push-out for script actors (bots/NPCs) against the baked statics: feet-only XZ
// resolve, same step rule as the player (tops <= 0.55 m above feet are walkable, not walls).
function resolveActorCapsule(p) {
  const r = 0.35;
  for (const c of nearestColliders(p.x, p.z)) {
    const b = c.box;
    if (p.y >= b.max.y - 0.55) continue; // standing on / above it
    if (p.y + 1.8 <= b.min.y) continue;
    if (p.x + r > b.min.x && p.x - r < b.max.x && p.z + r > b.min.z && p.z - r < b.max.z) {
      const px = Math.min(p.x + r - b.min.x, b.max.x - (p.x - r));
      const pz = Math.min(p.z + r - b.min.z, b.max.z - (p.z - r));
      if (px < pz) p.x = p.x < (b.min.x + b.max.x) / 2 ? b.min.x - r : b.max.x + r;
      else p.z = p.z < (b.min.z + b.max.z) / 2 ? b.min.z - r : b.max.z + r;
    }
  }
}
async function tickBehaviors(dt) {
  const now = Date.now();
  const recs = [...registry.values()];
  for (const rec of recs) {
    const paths = behaviorListOf(rec);
    if (!paths.length) continue;
    const until = rec.session?._sleepUntil;
    if (until && now < until) continue;
    for (const path of paths) {
      let mod = behaviorMods.get(path);
      if (mod === undefined) {
        // first sight: kick the load off; this row ticks from the next frame
        if (!behaviorMods.has(path)) { behaviorMods.set(path, null); loadBehavior(path).then(m => behaviorMods.set(path, m)); }
        continue;
      }
      if (!mod) continue;
      if (rec._behSpawned?.has(path)) {
        /* onSpawn already fired */
      } else {
        (rec._behSpawned ??= new Set()).add(path);
        try { mod.onSpawn?.(behCtx(rec)); } catch (e) { console.warn('behavior onSpawn', path, rec.id, e); }
      }
      try { mod.update?.(behCtx(rec), dt); } catch (e) {
        const wk = path + '|' + rec.id;
        if (!behaviorWarned.has(wk)) { behaviorWarned.add(wk); console.warn('behavior update', path, rec.id, e); }
      }
    }
    // a behavior writes ctx.self.light / .visible / .feetPosition like a Spawn row; land them on
    // the rendered group (flicker lamps dim through their THREE light, drills hide their panels)
    if (rec.light && rec.group) {
      // cache the row's THREE lights after the first traverse (a flicker lamp rebuilt them every frame)
      if (!rec.group.userData._lights) {
        const lights = [];
        rec.group.traverse(o => { if (o.isLight) lights.push(o); });
        rec.group.userData._lights = lights;
      }
      const want = rec.light.intensity ?? 1;
      for (const L of rec.group.userData._lights) if (L.intensity !== want) L.intensity = want;
    }
    if (rec.visible === false && rec.group?.visible) rec.group.visible = false;
    else if (rec.visible !== false && rec.group && !rec.group.visible) rec.group.visible = true;
    // script-driven actors (bots/NPCs): their feetPosition is the truth; integrate velocity
    // into it here (the Spawn engine does this with physics; without it bots.js computed
    // velocities nobody applied and every soldier stood frozen at spawn).
    const isActor = rec._ownFeet !== undefined || rec.tags?.includes('bot') || rec.tags?.includes('soldier') || rec.tags?.includes('cbot') || rec.tags?.includes('npc');
    if (isActor && rec.group) {
      const v = rec.velocity;
      const p = rec.feetPosition || (rec.feetPosition = { x: rec.group.position.x, y: rec.group.position.y, z: rec.group.position.z });
      if (v && (v.x || v.z)) {
        const dx = (v.x || 0) * dt, dz = (v.z || 0) * dt;
        // axis-separated wall slide against the baked statics (same rule as the player)
        p.x += dx; resolveActorCapsule(p, 0);
        p.z += dz; resolveActorCapsule(p, 0);
      }
      // gravity settle: keep feet on the floor surface (terrain + baked tops). This mirrors the
      // result onto rec.grounded — bots.js move() holds a grounded stride's velocity, writes its
      // y from b.grounded (gravity only airborne) and reads false only while falling; locomotion,
      // footsteps and fps kill-feed/air reads all gate on the same field. The shell writes it
      // AFTER behavior updates (this block) so script writes land on a fresh value next frame.
      const gy = v?.y ?? 0;
      let grounded = rec.group.userData._grounded === true;
      if (gy < 0 || !grounded) {
        const fy = nearestFloorY(p.x, p.z, p.y);
        const th = terrainFn ? terrainHeightAt(p.x, p.z) : -Infinity;
        const floor = Math.max(isFinite(fy) ? fy : -Infinity, th);
        if (isFinite(floor)) {
          if (p.y > floor + 0.02) { p.y = Math.max(floor, p.y + gy * dt); grounded = false; }
          else { p.y = floor; grounded = true; if (rec.velocity) rec.velocity.y = 0; }
        } else grounded = false;
      }
      rec.group.userData._grounded = grounded;
      rec.grounded = grounded;
      if (Math.abs(p.x - rec.group.position.x) > 0.0005 || Math.abs(p.y - rec.group.position.y) > 0.0005 || Math.abs(p.z - rec.group.position.z) > 0.0005)
        rec.group.position.set(p.x || 0, p.y || 0, p.z || 0);
      rec._ownFeet = true;
    } else if (rec.feetPosition && rec.group && rec.group.userData._trainY === undefined) {
      const p = rec.feetPosition;
      if (Math.abs(p.x - rec.group.position.x) > 0.001 || Math.abs(p.y - rec.group.position.y) > 0.001 || Math.abs(p.z - rec.group.position.z) > 0.001)
        rec.group.position.set(p.x || 0, p.y || 0, p.z || 0);
    }
  }
}

// ---- character bodies (scripts/lib/body.js): player, bots, Arina ----
const bodyHolder = new THREE.Group(); // player avatar body, child of playerAvatar
let playerAvatar = new THREE.Group();
scene.add(playerAvatar);
playerAvatar.add(bodyHolder);
let currentBodyKey = null;
let bodyLoadSeq = 0;

// Third-person weapon in the player's hands: fps.js drives its record "local_1/gun" through
// ctx.getObject — a record that never existed in this shell, so `showWeapon` found nothing and
// the soldier stood empty-handed in 3rd person (bunker included). These accessors back that
// record onto the bodyHolder group: the GLB loads into a gun child of the holder, dressed at
// the shoulder and turned to the holder's forward (-z once the shell turns "+z" rigs by PI).
const GUN_FORWARD = new THREE.Vector3(0, 0, -1);
const gunHolder = new THREE.Group();
gunHolder.name = 'gun';
bodyHolder.add(gunHolder);
let gunRefKey = '', gunLoadSeq = 0, gunModel = null, gunModelScale = 1;
function tpGunModel(weapon) {
  const tp = weapon === 'sniper' ? SNIPER_TP : weapon === 'ak74' ? AK_TP : PISTOL_TP[weapon] ?? LONG_TP[weapon] ?? TP_M4_MODEL;
  const m = typeof tp === 'string' ? { id: tp } : { ...tp };
  m.userScale = weapon === 'rpg7' ? 1.45 : 1;
  return m;
}
// BUG/FIX(gun facing/position): the gun was pinned to a fixed holder point (0.13,1.16,-0.4) with an
// identity-ish turn, so it floated off the hands whenever the body clip moved the arms. Attach the
// gun to the body's RightHand bone instead — it then rides the fist in every clip (idle/run/aim).
// Bone names differ per rig (mixamorig: prefix); find by suffix.
function findBone(root, name) {
  let found = null;
  root.traverse(o => { if (!found && (o.name || '').replace(/^mixamorig:/i, '') === name) found = o; });
  return found;
}
const _gunWorldPos = new THREE.Vector3(), _gunWorldQuat = new THREE.Quaternion(), _gunParentQuat = new THREE.Quaternion();
function attachGunToHand() {
  const body = bodyHolder.children.find(c => c !== gunHolder);
  if (!body) return false;
  const hand = findBone(body, 'RightHand');
  if (!hand) return false;
  try {
    hand.updateWorldMatrix(true, false);
    hand.getWorldPosition(_gunWorldPos);
    hand.getWorldQuaternion(_gunWorldQuat);
    // gunHolder is a child of bodyHolder (identity transform): set gunHolder into hand space
    gunHolder.position.copy(_gunWorldPos);
    gunHolder.quaternion.copy(_gunWorldQuat);
    // gun GLBs are authored muzzle -z (measured: length along z, thin in x) but the hand bone's
    // own frame points its +y along the arm; lay the barrel along the body's forward instead:
    gunHolder.rotateY(Math.PI); // hand -z -> body forward after the holder sits in hand space
    gunHolder.rotateX(-Math.PI / 2);
    return true;
  } catch (e) { return false; }
}
function dressPlayerGun(weapon) {
  const m = tpGunModel(weapon);
  gunModel = m;
  const id = typeof m.id === 'string' ? m.id : null;
  const key = weapon + '|' + id;
  const attached = attachGunToHand();
  if (!attached) {
    gunHolder.position.set(0.13, 1.16, -0.4);
    gunHolder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), GUN_FORWARD);
  }
  gunHolder.scale.setScalar(m.userScale ?? 1);
  if (key === gunRefKey) return;
  gunRefKey = key;
  const seq = ++gunLoadSeq;
  while (gunHolder.children.length) gunHolder.remove(gunHolder.children[0]);
  gunModelScale = 1;
  if (!id) return;
  (async () => {
    try {
      const gltf = await loadGLB(id);
      if (seq !== gunLoadSeq) return;
      const base = gltf.scene.clone(true);
      const off = Array.isArray(m.offset) ? m.offset : null;
      if (off) base.position.set(off[0] || 0, off[1] || 0, off[2] || 0);
      gunHolder.add(base);
      const bb = new THREE.Box3().setFromObject(base), size = new THREE.Vector3();
      bb.getSize(size);
      const hgt = Math.max(size.x, size.y, size.z);
      gunModelScale = hgt > 0 ? hgt : 1;
      gunHolder.scale.setScalar((m.userScale ?? 1) / (hgt > 4 ? hgt / 1.1 : hgt < 0.25 ? 1.1 / Math.max(hgt, 0.001) : 1));
    } catch (e) { console.warn('player gun model failed', weapon, id, e); }
  })();
}
const playerGunRec = {
  id: player.id + '/gun',
  get visible() { return gunHolder.visible; },
  set visible(v) {
    const bare = v === false;
    const lobby = ctx.place.id === 'lobby';
    const hub = ctx.place.id === HUB_PLACE;
    const want = !bare && (hub || !lobby) && !playerState.dead && !playerState.holstered;
    gunHolder.visible = want;
  },
  get model() { return gunModel; },
  set model(v) {
    // showWeapon() writes the fps.js TP model (sometimes {.., materials}) — dress from its id
    const id = typeof v === 'string' ? v : v?.id;
    if (!id) return;
    const weapon = String(playerState.weapon || playerState.gun || 'm4');
    const m = tpGunModel(weapon);
    if (typeof m.id === 'string' && m.id !== id) m.id = id;
    gunModel = m;
    const key = weapon + '|' + (m.id || '');
    if (key !== gunRefKey) dressPlayerGun(weapon);
  }
};

// Third-person locomotion from the body's own clips (scripts/lib/body.js models):
// every clip the GLB carries becomes a named action; pickBodyAction switches
// idle <-> run/walk by the holder's current motion with a short crossfade.
// Motion source: `bodyMotion` for the local player (set in animate from the
// move input), the registry record's speed for bots/NPCs (recSpeedOf).
let bodyMotion = 'idle';
const CLIP_ALIASES = {
  idle: ['idle', 'stand', 'breath', 'none'],
  run: ['run', 'jog', 'walk', 'locomotion', 'move', 'sprint'],
  walk: ['walk', 'jog', 'run', 'locomotion', 'move'],
  jump: ['jump', 'air', 'fall'],
  crouch: ['crouch', 'kneel', 'sneak'],
};
function setupBodyAnimations(holder, base, animations) {
  holder.userData.mixer = null;
  holder.userData.actions = null;
  holder.userData.currentAction = null;
  if (!animations?.length) return;
  const mixer = new THREE.AnimationMixer(base);
  const actions = {};
  for (const clip of animations) {
    const name = CLIP_ALIASES && clip.name ? clip.name.toLowerCase() : '';
    const action = mixer.clipAction(clip);
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.enabled = true;
    actions[clip.name] = action;
    for (const [kind, aliases] of Object.entries(CLIP_ALIASES)) {
      if (!actions['__' + kind] && (name === kind || aliases.some(a => name.includes(a)))) actions['__' + kind] = action;
    }
  }
  holder.userData.mixer = mixer;
  holder.userData.actions = actions;
  holder.userData.clips = animations;
}
function clipForMotion(actions, motion) {
  if (!actions) return null;
  const wanted = motion === 'run' ? ['__run', '__walk'] : motion === 'walk' ? ['__walk', '__run'] : motion === 'jump' ? ['__jump', '__run'] : motion === 'crouch' ? ['__crouch', '__idle'] : ['__idle'];
  for (const k of wanted) if (actions[k]) return actions[k];
  return actions[Object.keys(actions).find(k => !k.startsWith('__'))] || null; // single-clip rig: always that one
}
function pickBodyAction(holder, motion, force = false) {
  const actions = holder.userData.actions;
  if (!holder.userData.mixer || !actions) return false;
  const next = clipForMotion(actions, motion);
  if (!next) return false;
  const cur = holder.userData.currentAction;
  if (cur === next && !force) return true;
  next.reset().setEffectiveWeight(1).fadeIn(force ? 0 : 0.15).play();
  if (cur && cur !== next) cur.fadeOut(0.15);
  holder.userData.currentAction = next;
  holder.userData.currentMotion = motion;
  return true;
}
function recSpeedOf(rec) {
  // honest speed: distance moved since the last sample, per second. The old version
  // returned the raw per-frame distance (no dt): at 60 fps a walking bot read ~0.05 and
  // the locomotion threshold (0.4) almost never fired, so bot clips stayed on idle.
  const p = rec?.feetPosition || rec?.spec?.feetPosition;
  const prev = rec?.group?.userData._lastPos;
  if (!p || !prev || !prev.t) return 0;
  const dt = Math.max(1, performance.now() - prev.t) / 1000;
  return Math.hypot((p.x || 0) - prev.x, (p.z || 0) - prev.z) / dt;
}
function tickBodyAnimation(holder, motion) {
  if (!holder.userData.mixer) return;
  if (holder.userData.currentMotion !== motion) pickBodyAction(holder, motion);
}

// Script-declared bot stances (bots.js writes rec.anim.spBase/spFire/spReload/spHit with a
// CDN clip name): those clips are NOT the GLB's own animations, they come from separate
// files. Loading each once (glbCache) and playing it over the bot body is how the Spawn
// engine honours anim.*; the shell previously ignored every anim write — bots marched in
// place with the GLB idle clip while their pack clips sat unused.
const animClipCache = new Map(); // clip url -> Promise<AnimationClip[]>
function loadAnimClips(url) {
  if (animClipCache.has(url)) return animClipCache.get(url);
  const p = loadGLB(url).then(g => g.animations || []).catch(() => []);
  animClipCache.set(url, p);
  return p;
}
function tickRecAnim(rec) {
  const holder = rec.group;
  if (!holder?.userData?.mixer || !rec.anim) return;
  const wanted = [];
  for (const k of ['spBase', 'spFire', 'spReload', 'spHit']) {
    const a = rec.anim[k];
    if (a?.clip) wanted.push({ k, clip: a.clip, loop: a.loop === 'loop' || a.loop === true, weight: a.weight ?? 1, blendIn: a.blendIn ?? 0.15 });
  }
  const ud = holder.userData;
  ud._animActions ??= {};
  // placeholder entries are plain {clip} objects (clip still loading): calling fadeOut on one
  // throws and kills the frame's behavior/visual pass. Only real AnimationActions fade, and a
  // still-loading slot just drops — its .then re-checks identity before playing anything.
  const wantKeys = new Set(wanted.map(w => w.k + '|' + w.clip));
  for (const [key, act] of Object.entries(ud._animActions)) {
    if (!wantKeys.has(key)) {
      if (typeof act?.fadeOut === 'function') act.fadeOut(0.15);
      delete ud._animActions[key];
    }
  }
  // spBase (weight 1) IS the bot's locomotion: with the GLB's own run/idle clip also at weight 1
  // the mixer norm-blends both ~50/50 (marching-in-place muddle). While a pack layer is up,
  // hold the GLB locomotion action at a low share so the authored pack clip reads cleanly;
  // the masked overlays (spFire weight 4/spReload 6/spHit 3, masked from the Spine) still win.
  const layered = wanted.length > 0;
  for (const w of wanted) {
    const key = w.k + '|' + w.clip;
    if (ud._animActions[key]) continue;
    const entry = { clip: w.clip };
    ud._animActions[key] = entry; // placeholder: reserves the slot while loading
    loadAnimClips(w.clip).then(clips => {
      if (ud._animActions[key] !== entry || !holder.userData.mixer) return; // superseded or body swapped
      const clip = clips[0];
      if (!clip) { delete ud._animActions[key]; return; }
      const act = holder.userData.mixer.clipAction(clip);
      act.setLoop(w.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
      act.clampWhenFinished = !w.loop;
      act.enabled = true;
      act.reset().setEffectiveWeight(w.weight).fadeIn(w.blendIn).play();
      ud._animActions[key] = act;
    });
  }
  const cur = ud.currentAction;
  if (cur && typeof cur.setEffectiveWeight === 'function') {
    if (layered) { if (cur.getEffectiveWeight() > 0.2) cur.setEffectiveWeight(0.2); }
    else if (cur.getEffectiveWeight() < 1) cur.setEffectiveWeight(1);
  }
}

function bodyKeyOf(ref) {
  const r = modelRefOf(ref);
  return r ? `${r.id}|${r.forward || ''}` : null;
}
// BUG/FIX(body facing): declared `forward` flags in body.js/characters.js disagree with the GLBs.
// Measured foot->toe bones: spetsnaz faces +z (toes +z), CZ fighter faces -z (toes -z). The old
// code trusted the flag, so CZ bodies (isCZ places) stood backwards in third person. Resolve the
// turn from the measured facing: spetsnaz-like bodies are turned PI to face the camera's -z.
const FORWARD_Z_BODIES = new Set(['cdn/model-humanoid-spetsnaz-soldier-gas-mask-helmet-tactical-vest.glb']);
function bodyTurnOf(ref) {
  const r = modelRefOf(ref);
  if (!r?.id) return 0;
  const clean = String(r.id).replace(/^\/+/, '');
  if (FORWARD_Z_BODIES.has(clean)) return Math.PI;
  if (r.forward === '+z') return Math.PI;
  return 0;
}
async function loadBodyInto(holder, ref, label) {
  const r = modelRefOf(ref);
  if (!r?.id) return;
  const seq = ++bodyLoadSeq;
  // crossfade the old body out over 0.25 s instead of a hard pop (only when a body is
  // already on screen — the first entry must not flash empty). The old body and its mixer
  // stay until the fade ends, then the subtree is disposed like any removed row.
  const oldChildren = holder.children.filter(c => c !== gunHolder);
  const fadeOutOld = () => {
    for (const c of oldChildren) if (c.parent === holder) holder.remove(c);
    for (const c of oldChildren) disposeSubtree(c);
  };
  if (oldChildren.length && holder.userData.mixer) {
    const mx = holder.userData.mixer;
    for (const a of Object.values(holder.userData.actions || {})) { if (a && a !== holder.userData.currentAction) a.fadeOut(0.25); }
    if (holder.userData.currentAction) holder.userData.currentAction.fadeOut(0.25);
    setTimeout(() => { try { mx.stopAllAction(); mx.uncacheRoot(holder); } catch (e) {} }, 300);
    setTimeout(fadeOutOld, 280);
  } else {
    for (const c of oldChildren) { holder.remove(c); disposeSubtree(c); }
  }
  holder.userData.mixer = null; holder.userData.actions = null; holder.userData.currentAction = null;
  try {
    const gltf = await loadGLB(r.id);
    if (seq !== bodyLoadSeq && label === 'player') return; // superseded by a newer switch
    const base = gltf.scene.clone(true);
    // normalise the rig to ~1.8 m: character GLBs ship in cm/inches in this corpus, and an unscaled
    // 100x body inside the camera (or a 0.01x speck) reads as "invisible" in third person
    try {
      const bb = new THREE.Box3().setFromObject(base), size = new THREE.Vector3();
      bb.getSize(size);
      const hgt = Math.max(size.x, size.y, size.z);
      if (hgt > 0 && (hgt > 4 || hgt < 0.8)) base.scale.setScalar(1.8 / hgt);
    } catch (e) { /* keep the authored scale */ }
    base.traverse(n => { if (n.isMesh) { n.castShadow = true; } });
    // Spawn models face +z in the scene convention; the standalone camera looks -z.
    // Measured facing (see bodyTurnOf) decides the turn, not the (wrong) declared flag.
    base.rotation.y = bodyTurnOf(r);
    holder.add(base);
    // worn heavy kit (scripts/gen/armor6.js): the level-6 suit the creator wears rides the
    // chest/helmet bones; generated geometry, scaled with the rig it dresses. The generator
    // was orphaned — no row ever named it — so wearing it is wired here, next to the body.
    try {
      const armorLvl = Number(playerState.armor?.match?.(/\d+/)?.[0] ?? (typeof playerState.armor === 'number' ? playerState.armor : 6));
      if (armorLvl >= 6 && label !== 'npc') {
        const mod = await loadBehavior('scripts/gen/armor6.js');
        if (mod?.geometry && holder.children.includes(base)) {
          for (const kind of ['chest', 'helmet']) {
            try {
              const g = genGeometry(mod, { kind });
              g.name = 'armor6-' + kind;
              base.add(g);
            } catch (e) { /* a missing plate must not bare the soldier */ }
          }
        }
      }
    } catch (e) { /* armor is dressing, never a load failure */ }
    setupBodyAnimations(holder, base, gltf.animations);
    pickBodyAction(holder, bodyMotion, true); // start on the clip matching current movement
  } catch (e) {
    console.warn('body load failed', label, r.id, e);
    // a missing skin GLB must not leave the third-person soldier invisible: fall back to the shipped body
    if (label === 'player' && r.id !== SPETSNAZ_FALLBACK) {
      const held = bodyHolder.children.length > 0;
      if (!held) { currentBodyKey = null; player.model = SPETSNAZ_FALLBACK; loadBodyInto(bodyHolder, SPETSNAZ_FALLBACK, 'player'); }
    }
  }
}
const SPETSNAZ_FALLBACK = 'cdn/model-humanoid-spetsnaz-soldier-gas-mask-helmet-tactical-vest.glb';
function refreshPlayerBody(force = false) {
  const ref = playerBody(ctx);
  const key = bodyKeyOf(ref);
  if (!force && key === currentBodyKey) return;
  currentBodyKey = key;
  player.model = ref;
  loadBodyInto(bodyHolder, ref, 'player');
}

// bots: ctx.spawn({model: bodyFor(ctx), tags:["bot",...]}) — rendered via loadGLB in spawnActor's
// spawnObjSync model branch; their groups are then driven by bots.js logic through ctx.query records.
function refreshBotGroup(rec) {
  if (!rec?.spec?.model) return;
  const ref = rec.spec.model;
  const holder = rec.group;
  if (holder.userData.bodyKey === bodyKeyOf(ref)) return;
  holder.userData.bodyKey = bodyKeyOf(ref);
  (async () => {
    const r = modelRefOf(ref);
    if (!r?.id) return;
    try {
      const gltf = await loadGLB(r.id);
      const base = gltf.scene.clone(true);
      base.rotation.y = bodyTurnOf(r);
      const inner = new THREE.Group();
      inner.add(base);
      holder.add(inner);
      setupBodyAnimations(holder, base, gltf.animations);
      const speed = recSpeedOf(rec);
      pickBodyAction(holder, speed > 0.4 ? 'run' : 'idle', true);
    } catch (e) { console.warn('bot body failed', rec.id, e); }
  })();
}
function syncActorGroups() {
  for (const rec of registry.values()) {
    if (rec.tags?.includes('bot') || rec.tags?.includes('soldier') || rec.tags?.includes('cbot') || rec.tags?.includes('npc')) {
      refreshBotGroup(rec);
      // _ownFeet rows carry script-integrated feet (bots.js velocity → tickBehaviors);
      // their group already mirrors feetPosition there. Rows the scripts place directly
      // (spec.feetPosition is a live position some behaviors write) follow their spec.
      if (rec._ownFeet) continue;
      const p = rec.spec?.feetPosition || rec.feetPosition;
      if (p && rec.group) rec.group.position.set(p.x || 0, p.y || 0, p.z || 0);
    }
  }
}

// Arina (duty-woman): no scene row carries her in this tree's cells, so the standalone
// lobby stands her at her post with the bodyFor soldier model + npc-duty.js behaviour.
let npcActor = null;
let npcDutyMod = null;
let npcDutyEars = {};
function npcCtx() {
  return {
    ...ctx,
    self: npcActor,
    place: ctx.place,
    now: ctx.now,
    after: ctx.after,
    emit: ctx.emit,
    query: ctx.query,
    getObject: ctx.getObject,
    sleep: () => {}
  };
}
async function ensureArina() {
  if (npcActor || ctx.place.id !== 'lobby') return;
  try { npcDutyMod = await import('../scripts/npc-duty.js'); npcDutyEars = npcDutyMod.ears || {}; }
  catch (e) { console.warn('npc-duty load failed', e); }
  const group = new THREE.Group();
  group.name = NPC_ID;
  group.position.set(NPC_HOME.x, NPC_HOME.y, NPC_HOME.z);
  worldGroup.add(group);
  npcActor = {
    id: NPC_ID,
    tags: ['npc', 'soldier'],
    state: { home: { ...NPC_HOME }, homeYaw: 90 },
    feetPosition: { ...NPC_HOME },
    worldFeetPosition: { ...NPC_HOME },
    group,
    spec: { model: bodyFor(ctx), feetPosition: { ...NPC_HOME } },
    anim: {},
    bones: {},
    velocity: { x: 0, y: 0, z: 0 },
    yaw: 90,
    rotation: { yaw: 90 },
    model: bodyFor(ctx)
  };
  registry.set(NPC_ID, npcActor);
  ctx.place.objects[NPC_ID] = npcActor;
  ctx.world.state.players = [player];
  refreshBotGroup(npcActor);
  try { npcDutyMod?.onSpawn?.(npcCtx()); } catch (e) { console.warn('npc onSpawn', e); }
}
function tickArina(dt) {
  if (!npcActor || !npcDutyMod?.update) return;
  try { npcDutyMod.update(npcCtx(), dt); } catch (e) { /* stays at her post */ }
  const p = npcActor.feetPosition;
  if (p && npcActor.group) npcActor.group.position.set(p.x || 0, p.y || 0, p.z || 0);
  if (typeof npcActor.yaw === 'number' && npcActor.group) npcActor.group.rotation.y = THREE.MathUtils.degToRad(npcActor.yaw);
}

// ---- input bridge: every ui.js / royale-ui.js button reaches fps.js / royale.js ----
let moveX = 0, moveZ = 0, yaw = 0, pitch = 0.15, velY = 0, onGround = true, crouch = false;
const pressedOnce = new Set(); // kinds that must fire once on pointerdown (padDown), not repeat on up
function mrHelpers() {
  return {
    maxHp: 100,
    goLobby: () => { playerState.hub = false; playerState.mrMenu = null; ctx.cross(player, '+lobby'); },
    goHub: () => {
      playerState.nearMR = false;
      playerState.hub = true;
      playerState.mrMenu = 'play';
      playerState.raid = playerState.raid || { zone: 'lobby', mode: 'solo' };
      playerState.raid.zone = HUB_PLACE;
      loadMap(HUB_PLACE);
    },
    arm: (w) => { playerState.weapon = w; playerState.gun = w; }
  };
}
function feedFps(kind, payload, extra) {
  const input = {
    pressed: { [kind]: true },
    actionData: { [kind]: payload ?? {} },
    held: {},
    released: {},
    axes: { moveX, moveZ, aimYawSin: Math.sin(yaw), aimYawCos: Math.cos(yaw), aimPitchN: pitch }
  };
  if (extra?.down === false) { input.pressed = {}; input.released = { [kind]: true }; input.held = {}; }
  else if (extra?.down === true) input.held = { [kind]: true };
  try { fpsOnInput(ctx, input); } catch (e) { console.warn('fps onInput', kind, e); }
}
function afterAction() {
  saveGame();
  refreshUI();
  refreshPlayerBody(playerState.charSkin !== refreshPlayerBody._lastSkin);
  refreshPlayerBody._lastSkin = playerState.charSkin;
}
// ── sign-in gate + local ban list (src/auth.js) ──────────────────────────────
// Until a Google profile is on file the game sits behind the sign-in overlay;
// a banned profile (by email or nickname) sits behind the lock screen. The
// admin email alone carries isAdmin, so the panel in ui.js/fps.js stays hidden
// for everyone else. Ban/unban by nickname or email lives in the overlay's
// admin section and in sendAction('adminBan', {ban|unban, target}).
let authError = '';
function authGateHTML() {
  const banned = authBanned(playerState, authProfile);
  if (!authProfile) {
    return `<div data-interactive style="pointer-events:auto;position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;background:rgba(5,6,9,.88);color:#f3ead8;font-family:inherit">
      <div style="width:min(380px,92vw);background:#151310f2;border:2px solid #c8a24a;border-radius:8px;padding:20px 22px;text-align:center;box-shadow:0 12px 40px #000c">
        <div style="font-size:22px;font-weight:900;letter-spacing:3px;color:#ffd27a">COBALT FIELD</div>
        <div style="font-size:12px;opacity:.75;margin:6px 0 14px">Войди по Google-почте и выбери игровой ник, чтобы играть. Права админа — только у почты владельца.</div>
        <input id="auth-email" type="email" inputmode="email" autocomplete="email" placeholder="you@gmail.com" onkeydown="event.stopPropagation()" style="pointer-events:auto;width:100%;box-sizing:border-box;padding:11px 12px;background:#0d0c0a;border:1px solid #c8a24a;border-radius:5px;color:#f3ead8;font-family:inherit;font-size:15px;outline:none;margin-bottom:10px">
        <input id="auth-nick" type="text" inputmode="text" autocomplete="username" maxlength="24" placeholder="Игровой ник (от 2 до 24 символов)" onkeydown="event.stopPropagation()" style="pointer-events:auto;width:100%;box-sizing:border-box;padding:11px 12px;background:#0d0c0a;border:1px solid #c8a24a;border-radius:5px;color:#f3ead8;font-family:inherit;font-size:15px;outline:none;margin-bottom:10px">
        ${authError ? `<div id="auth-error" style="font-size:13px;font-weight:800;color:#ff8a7a;margin-bottom:10px">${escHtml(authError)}</div>` : ''}
        <button onclick="sendAction('auth',{op:'signin'})" style="pointer-events:auto;width:100%;padding:12px 0;background:#e8a23a;border:none;border-radius:5px;color:#14110b;font-weight:900;font-size:15px;letter-spacing:1px;cursor:pointer">ВОЙТИ ПО GOOGLE</button>
        <div style="font-size:10px;opacity:.5;margin-top:8px">локальный вход: почта и ник пишутся в это устройство (cf_auth, cf_nicknames). Firebase Google Auth подключится автоматически, когда появится конфиг.</div>
      </div></div>`;
  }
  if (banned) {
    return `<div style="pointer-events:auto;position:fixed;inset:0;z-index:95;display:flex;align-items:center;justify-content:center;background:#0b0806f5;color:#f3ead8;font-family:inherit;text-align:center">
      <div><div style="font-size:26px;color:#ff5a4a;letter-spacing:2px;font-weight:900">ДОСТУП ЗАКРЫТ</div>
      <div style="font-size:13px;opacity:.75;margin-top:8px">аккаунт ${authProfile.email} забанен администратором</div>
      <button onclick="sendAction('auth',{op:'signout'})" style="pointer-events:auto;margin-top:16px;padding:10px 22px;background:#2a241a;border:1px solid #c8a24a;border-radius:5px;color:#f3ead8;font-weight:800;cursor:pointer">СМЕНИТЬ АККАУНТ</button></div></div>`;
  }
  return '';
}
function refreshAuthGate() {
  let gate = document.getElementById('auth-gate');
  const html = authGateHTML();
  const panel = isAdminEmail(playerState.email) && authProfile && !authBanned(playerState, authProfile) ? bansPanelHTML(playerState, authProfile) : '';
  if (!html && !panel) { if (gate) gate.remove(); return; }
  if (!gate) {
    gate = document.createElement('div');
    gate.id = 'auth-gate';
    document.body.appendChild(gate);
  }
  gate.innerHTML = html + panel;
}
function applySignedIn(profile) {
  authProfile = profile;
  applyAuthToState(playerState, profile);
  player.userId = uidForAuth(profile);
  if (profile?.name) player.displayName = profile.name;
  saveGame();
  refreshAuthGate();
  refreshUI();
}
function adminBanAction(d) {
  if (!isAdminEmail(playerState.email)) return; // the panel and this door stay hidden without rights
  const raw = String(d?.target ?? d?.ban ?? d?.unban ?? '').trim();
  if (!raw) return;
  const target = raw.includes('@') ? { email: raw } : { name: raw };
  if (d?.ban !== undefined) banPlayer(target, d?.reason ?? '');
  if (d?.unban !== undefined) unbanPlayer(target);
  playerState.banned = authBanned(playerState, authProfile);
  saveGame();
  refreshAuthGate();
  refreshUI();
}

window.sendAction = (act, payload, extra) => {
  const kind = String(act || '');
  // sign-in / local bans run in the shell, never reach fps.js
  if (kind === 'auth') {
    const d = payload && typeof payload === 'object' ? payload : {};
    if (d.op === 'signout') { clearAuth(); authProfile = null; authError = ''; applyAuthToState(playerState, null); player.userId = uidForAuth(null); saveGame(); refreshAuthGate(); refreshUI(); return; }
    if (d.op === 'signin') {
      const email = (document.getElementById('auth-email')?.value || '').trim();
      const nick = normNickname(document.getElementById('auth-nick')?.value || '');
      authError = '';
      signInWithGoogle(email, nick).then((p) => { authError = ''; applySignedIn(p); }).catch((e) => {
        authError = String(e?.message ?? 'Не удалось войти');
        refreshAuthGate();
        console.warn('signin', e);
      });
      return;
    }
    return;
  }
  if (kind === 'adminBan') { adminBanAction(payload && typeof payload === 'object' ? payload : {}); return; }
  // the i18n translator job (scripts/tr-job.js): an offline admin tool that was orphaned —
  // nothing spawned it, so missing languages could never be (re)built from the game. It
  // reads scripts/lib/i18n/src.json through ctx.files/llm:generate jobs the shell answers
  // locally, so the button just kicks its onSpawn with fresh source state.
  if (kind === 'adminTranslate') {
    if (!isAdminEmail(playerState.email)) return;
    (async () => {
      try {
        const mod = await loadBehavior('scripts/tr-job.js');
        if (mod?.onSpawn) mod.onSpawn(ctx);
      } catch (e) { console.warn('adminTranslate', e); }
    })();
    return;
  }
  if (kind === 'admin' && !isAdminEmail(playerState.email)) return; // no rights, no admin actions (panel is already hidden)
  // mrInput/mrRaidInput own the Conflict Zone menu; the only admin-shaped
  // payload that can ride along is covered by the same email gate above, and
  // any 'admin' sub-payload inside mr is dropped for non-admins here.
  if (kind === 'mr' && payload && typeof payload === 'object' && payload.admin !== undefined && !isAdminEmail(playerState.email)) return;
  // mr (Conflict Zone market/hub/raid menu): royale.js, plus the raid copy while in a raid place
  if (kind === 'mr') {
    const d = payload && typeof payload === 'object' ? payload : {};
    const placeId = ctx.place.id || '';
    if (/^royale-solo$|^cz-/.test(placeId) && d.op !== 'hub' && d.op !== 'leave') {
      try { mrRaidInput(ctx, d, mrHelpers()); } catch (e) { console.error('mrRaidInput', e); }
    } else {
      try { mrInput(ctx, d, mrHelpers()); } catch (e) { console.error('mrInput', e); }
      // fps.js also sees mr in hub/lobby branches; feeding it after would double-run ops like 'hub', so skip
    }
    afterAction();
    return;
  }
  // pad layout edits (ui.js padDown/padDrop/padSet helpers)
  if (kind === 'pad') {
    if (payload && typeof payload === 'object') {
      if (payload.k) playerState.pad = { ...(playerState.pad || {}), [payload.k]: { x: payload.x, y: payload.y } };
      else Object.assign(playerState.pad, payload);
    }
    afterAction();
    return;
  }
  // movement pad buttons (padDown/padUp): down -> held+pressed, up -> released
  if (extra && (extra.down === true || extra.down === false)) {
    feedFps(kind, payload, extra);
    if (kind === 'jump' && extra.down !== false && onGround) { velY = 7.5; onGround = false; }
    if ((kind === 'crouch' || kind === 'prone') && extra.down !== false) crouch = !crouch;
    afterAction();
    return;
  }
  // legacy local kinds some UI paths still send as plain values
  if (kind === 'zone' && typeof payload === 'string') { playerState.raid.zone = resolvePlace(payload); loadMap(playerState.raid.zone); afterAction(); return; }
  if (kind === 'tab' && typeof payload === 'string') { playerState.tab = playerState.tab === payload ? '' : payload; afterAction(); return; }
  if (kind === 'mode' && typeof payload === 'string') { playerState.raid.mode = payload; afterAction(); return; }

  // everything else is fps.js onInput's contract: pressed[kind] + actionData[kind]
  feedFps(kind, payload, extra);
  if (kind === 'pick' && payload && typeof payload === 'object') {
    if (payload.welcome) playerState.welcomed = true;
    if (payload.sel) playerState.sel = { ...(playerState.sel || {}), ...payload.sel };
    else if (!payload.medals && payload.mapOpen === undefined && payload.langOpen === undefined && typeof payload.lang !== 'string' && !payload.ev) {
      // fps already merged sel in menu/lobby; keep other keys (top, aimAssist...) visible to ui.js
      for (const k of ['top', 'aimAssist', 'sel']) if (k in payload) playerState[k] = payload[k];
    }
  }
  if (kind === 'jump' && onGround && extra?.down !== false) { velY = 7.5; onGround = false; }
  if ((kind === 'crouch' || kind === 'prone') && extra?.down !== false) crouch = !crouch;
  if (kind === 'autorun') playerState.autorun = !playerState.autorun;
  afterAction();
};

// GLOBAL_ONCLICK_FIX: inline onclick handlers (ui.js) fire natively in a real page; this
// capture-phase safety net covers elements whose handler was swallowed by the touch layer.
// It only fires when the native click would not reach sendAction (no handler fired), tracked
// by stamping the event time on the target.
function triggerBtnAction(el) {
  if (!el || !el.closest) return false;
  const target = el.closest('[onclick], [onpointerdown], [onpointerup], button');
  if (!target) return false;
  const raw = target.getAttribute('onclick') || target.getAttribute('onpointerdown') || target.getAttribute('onpointerup') || '';
  const m = raw.match(/sendAction\(\s*['"]([^'"]+)['"]\s*(?:,\s*(\{[\s\S]*?\}|['"][^'"]*['"]))?\s*\)/);
  if (m) {
    if (target._sentAt && Date.now() - target._sentAt < 800) return true;
    let payload = undefined;
    if (m[2]) {
      try { payload = (new Function('return (' + m[2] + ')'))(); } catch (e) { payload = m[2].replace(/^['"]|['"]$/g, ''); }
    }
    target._sentAt = Date.now();
    window.sendAction(m[1], payload);
    return true;
  }
  const pm = raw.match(/(padDown|padUp)\(\s*event\s*,\s*['"]([^'"]+)['"]\s*\)/);
  if (pm) {
    if (target._sentAt && Date.now() - target._sentAt < 800) return true;
    target._sentAt = Date.now();
    window.sendAction(pm[2], undefined, { down: pm[1] === 'padDown' });
    return true;
  }
  return false;
}
let suppressClickUntil = 0;
document.addEventListener('pointerup', (e) => {
  if (triggerBtnAction(e.target)) { suppressClickUntil = Date.now() + 800; e.stopPropagation(); e.preventDefault(); }
}, true);
document.addEventListener('click', (e) => {
  if (Date.now() < suppressClickUntil) { e.stopPropagation(); e.preventDefault(); }
}, true);

const st = document.createElement('style');
st.textContent = '#spawn-ui button, #spawn-ui input, #spawn-ui [onclick] { pointer-events: auto !important; }';
document.head.appendChild(st);

// ---- map loading: places/<name>/config.yaml + cells x<cx>z<cz>.scene (128 m cells, round) ----
async function loadMap(rawName = 'lobby') {
  const name = resolvePlace(rawName); // "royale"/"blockade" -> royale-solo, "sever" -> cz-sever-solo, ...
  ctx.place.id = name; ctx.place.mintedFrom = name;
  player.place = name;
  playerState.raid = playerState.raid || { zone: 'lobby', mode: 'solo' };
  playerState.raid.zone = name;
  registry.clear();
  colliders.length = 0;
  colliderGrid.clear();
  movingColliders.clear(); // old place's train records would otherwise stay keyed in the Map forever
  gunRefKey = ''; gunLoadSeq++; // re-dress the third-person weapon for the new place
  placeSim = null;
  ctx.place.objects = {};
  ctx.place.state = { mode: 'metro', players: [player] };
  npcActor = null;
  currentBodyKey = null;
  // tear down the previous place GPU-side: every row's primitive/gen geometry and material
  // (and its textures) is per-instance; GLB clones share the cached master's buffers, so
  // only owned resources are disposed (see disposeSubtree). Terrain mesh + sky stay.
  for (const c of [...worldGroup.children]) {
    if (c === terrainMeshRef) continue;
    worldGroup.remove(c);
    disposeSubtree(c);
  }
  loopSurfaces.forEach((e, id) => { try { e.src?.stop(); } catch (err) {} loopSurfaces.delete(id); }); // audio loops of the old map's rows
  ctx.session = {}; // room-life state of the previous place must not leak into the next
  let spawn = { x: 0, y: 0.6, z: 0 };
  let spawnYaw = 90;
  try {
    const cfgR = await fetch(`./places/${name}/config.yaml`);
    if (cfgR.ok) {
      const cfg = yaml.load((await cfgR.text()));
      if (cfg?.defaultSpawnPoint) spawn = cfg.defaultSpawnPoint;
      if (cfg?.defaultSpawnRotation?.yaw !== undefined) spawnYaw = cfg.defaultSpawnRotation.yaw;
      const atm = cfg?.atmosphere || {};
      applySky(atm); // color/gradient/realistic skies: outdoor maps never open on the #05060a fallthrough
      // the place's look script (look-ultra everywhere today); look-default is the no-op
      // fallback every place inherits when its named script is missing or fails to load
      window.__lookMod = null;
      try {
        const lookPath = atm.look?.script;
        if (lookPath) window.__lookMod = await loadBehavior(lookPath);
        if (!window.__lookMod) window.__lookMod = await loadBehavior('scripts/look-default.js');
      } catch (e) { try { window.__lookMod = await loadBehavior('scripts/look-default.js'); } catch (e2) {} }
      if (atm.fog) {
        const fc = oklchToColor(atm.fog.color || '#0a0c10');
        if (atm.fog.kind === 'linear') scene.fog = new THREE.Fog(fc, atm.fog.near ?? 8, atm.fog.far ?? 46);
        else scene.fog = new THREE.FogExp2(atm.fog.color ? oklchToColor(atm.fog.color) : fc, atm.fog.density ?? 0.02);
      }
      if (atm.ambient?.light) {
        amb.color = oklchToColor(atm.ambient.light.color || '#7d8c8a');
        amb.intensity = atm.ambient.light.intensity ?? 0.55;
      }
      if (atm.hemisphere) {
        hemi.color = oklchToColor(atm.hemisphere.skyColor || '#b8c4dc');
        hemi.groundColor = oklchToColor(atm.hemisphere.groundColor || '#2a2420');
        hemi.intensity = atm.hemisphere.intensity ?? 0.35;
      }
      if (atm.sun?.light?.intensity !== undefined) dirLight.intensity = atm.sun.light.intensity;
      if (cfg?.gravity?.y !== undefined) ctx.place.gravity = { x: cfg.gravity.x || 0, y: cfg.gravity.y, z: cfg.gravity.z || 0 };
      await loadTerrain(cfg, cfg?.defaultSpawnPoint || spawn); // must precede normFeet: {terrain: n} offsets ride this surface
    }
    spawn = normFeet({ feetPosition: spawn }); // defaultSpawnPoint y may itself be {terrain: n}
    // a defaultSpawnPoint authored inside a building (or under terrain) would drop the player
    // through the floor on the first frame: lift to the nearest floor under the spawn xz, and
    // never below terrain — the spawn must stand on something before the first collision pass
    {
      const sy = nearestFloorY(spawn.x || 0, spawn.z || 0, Number.isFinite(spawn.y) ? spawn.y : 0);
      const ty = terrainFn ? terrainHeightAt(spawn.x || 0, spawn.z || 0) : -Infinity;
      const safe = Math.max(Number.isFinite(spawn.y) ? spawn.y : -Infinity, isFinite(sy) ? sy : -Infinity, ty);
      if (isFinite(safe)) spawn.y = safe;
    }
    playerAvatar.position.set(spawn.x || 0, spawn.y || 0, spawn.z || 0);
    velY = 0;
    yaw = THREE.MathUtils.degToRad(spawnYaw);
    player.feetPosition = { x: spawn.x || 0, y: spawn.y || 0, z: spawn.z || 0 };
    player.worldFeetPosition = player.feetPosition;
    player.rotation = { yaw: spawnYaw, pitch: 0, roll: 0 };
    // cells: cx = round(x/128) — scan the neighbourhood the place actually ships (incl. y-layered
    // cells like cz-nusa-solo's x-1y-2z0.scene; a 404 just means the place built nothing there)
    const cellKeys = [];
    for (let cx = -3; cx <= 3; cx++) for (let cz = -3; cz <= 3; cz++) cellKeys.push(`x${cx}z${cz}`);
    for (let cx = -3; cx <= 3; cx++) for (let cy = -3; cy <= 3; cy++) for (let cz = -3; cz <= 3; cz++)
      if (cy !== 0) cellKeys.push(`x${cx}y${cy}z${cz}`);
    const rows = [];
    await Promise.all(cellKeys.map(async (key) => {
      try {
        const r = await fetch(`./places/${name}/cells/${key}.scene`);
        if (!r.ok) return;
        const text = await r.text();
        const body = text.split('\n').slice(1).join('\n'); // strip "# spawn-scene v2 yaml <cell>"
        const d = yaml.load(body);
        if (d && typeof d === 'object') for (const [rowId, o] of Object.entries(d)) rows.push({ rowId, o });
      } catch (e) { /* missing cell: the place simply has no row there */ }
    }));
    for (const { rowId, o } of rows) {
      const spec = { ...o, id: o.id || rowId, _rowId: rowId };
      await spawnObj(worldGroup, spec);
    }
    ctx.place.state.players = [player];
    // places with no terrain generator (kind: "off") stand on the flat starter ground
    // (scripts/flat-starter-terrain.js): without it their floor is whatever the cells ship,
    // and a place whose cells are all above y=0 floats. The starter height is the world's.
    if (!terrainFn) {
      try {
        const flat = await loadBehavior('scripts/flat-starter-terrain.js');
        if (flat?.heightAt) terrainFn = (x, z) => flat.heightAt({ x, z });
      } catch (e) { /* no starter ground: cells alone carry the floor */ }
    }
    // the place's own sim (places/<name>/sim.js): the lobby's two trains, the train map's clock, referees.
    // fpsUpdate ticks it below; without it the metro trains never roll and nobody boards.
    try { placeSim = await loadPlaceSim(name); } catch (e) { console.warn('place sim', name, e); }
    if (name === 'lobby') await ensureArina();
    // the mirror twin (scripts/mirror-twin.js): a second soldier beside the squad leader in
    // the bunker, copying his body and poses frame by frame. Orphaned until now — nothing
    // ever spawned it. Spawned once per hub load, owned by the leader's userId.
    if (name === HUB_PLACE && player.id && !registry.has('creator-twin')) {
      try {
        spawnActor('creator-twin', {
          tags: ['twin', 'soldier'],
          behavior: 'scripts/mirror-twin.js',
          model: player.model || null,
          feetPosition: { x: 1.6, y: 0.05, z: 0 },
          state: { owner: player.userId, name: player.displayName || 'ДВОЙНИК' }
        });
      } catch (e) { console.warn('mirror twin spawn', e); }
    }
    refreshPlayerBody(true);
    try { fpsOnSpawn?.(ctx); } catch (e) { console.warn('fps onSpawn', e); }
  } catch (e) { console.error('loadMap', name, e); }
  refreshUI();
  setTimeout(() => { if (splashEl?.parentNode) { splashEl.style.opacity = '0'; setTimeout(() => splashEl.remove(), 400); } }, 300);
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
  const ui = el.closest('#spawn-ui');
  if (ui && el !== ui) return true;
  return false;
}
// Conflict Zone menu (the royale-hub bunker, or mrMenu open in the lobby booth):
// the camera is locked — swipes must not orbit the soldier behind the menu. The
// soldier itself is still turned by the menu's own spin strip (ui.js spinDown).
function cameraLocked() {
  return ctx.place.id === HUB_PLACE || !!playerState.mrMenu;
}
document.addEventListener('touchstart', (e) => { if (isUiTarget(e.target) || cameraLocked()) return; for (const t of e.changedTouches) if (lId === null && t.clientX > 140) { lId = t.identifier; lx = t.clientX; ly = t.clientY; } }, { passive: true });
canvas.addEventListener('touchstart', e => { if (cameraLocked()) return; for (const t of e.changedTouches) if (lId === null) { lId = t.identifier; lx = t.clientX; ly = t.clientY; } }, { passive: true });
document.addEventListener('touchmove', (e) => { if (isUiTarget(e.target) || cameraLocked()) return; for (const t of e.changedTouches) if (t.identifier === lId) { yaw -= (t.clientX - lx) * 0.005; pitch = Math.max(-0.8, Math.min(1.1, pitch + (t.clientY - ly) * 0.005)); lx = t.clientX; ly = t.clientY; } }, { passive: true });
canvas.addEventListener('touchmove', e => {
  if (cameraLocked()) return;
  for (const t of e.changedTouches) if (t.identifier === lId) {
    yaw -= (t.clientX - lx) * 0.005; pitch = Math.max(-0.8, Math.min(1.1, pitch + (t.clientY - ly) * 0.005)); lx = t.clientX; ly = t.clientY;
  }
}, { passive: true });
document.addEventListener('touchend', (e) => { for (const t of e.changedTouches) if (t.identifier === lId) lId = null; });
canvas.addEventListener('touchend', e => { for (const t of e.changedTouches) if (t.identifier === lId) lId = null; });

// BUG/FIX(desktop controls): the shell only listened to touch — on desktop there was no mouse-look
// and no keyboard drive at all, so the third-person camera could not be aimed. Mouse drag orbits
// the camera (same yaw/pitch + cameraLocked rule as touch), WASD/arrows drive the joystick axes,
// Space jumps, C crouches. Touch controls are untouched.
{
  let mDown = false, mx = 0, my = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || cameraLocked() || isUiTarget(e.target)) return;
    mDown = true; mx = e.clientX; my = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    if (!mDown || e.pointerType === 'touch' || cameraLocked()) return;
    yaw -= (e.clientX - mx) * 0.005;
    pitch = Math.max(-0.8, Math.min(1.1, pitch + (e.clientY - my) * 0.005));
    mx = e.clientX; my = e.clientY;
  });
  window.addEventListener('pointerup', () => { mDown = false; });
  const keys = new Set();
  window.addEventListener('keydown', (e) => {
    const tag = (e.target?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    keys.add(e.code);
    if (e.code === 'Space') { e.preventDefault(); window.sendAction?.('jump'); }
    if (e.code === 'KeyC') crouch = !crouch;
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); });
  setInterval(() => {
    if (cameraLocked()) return;
    const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const s = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    if (lId === null) { moveX = s; moveZ = f ? -f : moveZ; if (!f) moveZ = 0; }
  }, 16);
}

// ---- static colliders (AABB): walls/floors from generator collider()s + box prims, baked at load ----
// `colliders` stays the flat list (loadMap clears it); `colliderGrid` is the 16 m spatial hash
// resolve/floor lookups actually scan, so a few thousand wall boxes cost per-frame only the cells
// under the player instead of the whole map.
const colliders = []; // {box: THREE.Box3 (world), rec}
const colliderGrid = new Map(); // "cx,cz" -> colliders overlapping that cell
const COLLIDER_CELL = 16;
function gridInsert(c) {
  const x0 = Math.floor(c.box.min.x / COLLIDER_CELL), x1 = Math.floor(c.box.max.x / COLLIDER_CELL);
  const z0 = Math.floor(c.box.min.z / COLLIDER_CELL), z1 = Math.floor(c.box.max.z / COLLIDER_CELL);
  for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
    const key = cx + ',' + cz;
    let cell = colliderGrid.get(key);
    if (!cell) { cell = []; colliderGrid.set(key, cell); }
    cell.push(c);
  }
}
function gridRemove(c) {
  const x0 = Math.floor(c.box.min.x / COLLIDER_CELL), x1 = Math.floor(c.box.max.x / COLLIDER_CELL);
  const z0 = Math.floor(c.box.min.z / COLLIDER_CELL), z1 = Math.floor(c.box.max.z / COLLIDER_CELL);
  for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
    const key = cx + ',' + cz;
    const cell = colliderGrid.get(key);
    if (!cell) continue;
    const i = cell.indexOf(c);
    if (i >= 0) cell.splice(i, 1);
    if (!cell.length) colliderGrid.delete(key);
  }
}
// colliders are baked in world space at load; moving rows (metro trains, the raid train)
// re-bake their boxes from their group offset each frame they move (see updateMovingColliders).
const movingColliders = new Map(); // rec -> {base: Box3[]} local boxes to re-place
function addColliderBox(box, rec) {
  const c = { box, rec };
  colliders.push(c);
  gridInsert(c);
  return c;
}
// A moving row's colliders follow its group: keep each box's local offset from the group
// origin, and on move re-place world = local + group.position (rows move axis-aligned in
// this game — trains roll on straights, never yaw-rotate in place). Called after a sim
// tick moved groups (animate) and after behavior feet writes.
function updateMovingColliders(rec) {
  const entry = movingColliders.get(rec);
  if (!entry || !rec.group) return;
  const dx = rec.group.position.x - entry.ox, dz = rec.group.position.z - entry.oz;
  if (Math.abs(dx) < 1e-4 && Math.abs(dz) < 1e-4) return;
  for (const c of entry.items) {
    gridRemove(c);
    c.box.min.x += dx; c.box.max.x += dx; c.box.min.z += dz; c.box.max.z += dz;
    gridInsert(c);
  }
  entry.ox = rec.group.position.x; entry.oz = rec.group.position.z;
}
function registerMovingColliders(rec, items) {
  if (!items.length || !rec.group) return;
  movingColliders.set(rec, { items, ox: rec.group.position.x, oz: rec.group.position.z });
}
function nearestColliders(x, z, pad = 0.6) {
  const out = [];
  const cx = Math.floor(x / COLLIDER_CELL), cz = Math.floor(z / COLLIDER_CELL);
  for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gz = cz - 1; gz <= cz + 1; gz++) {
    const cell = colliderGrid.get(gx + ',' + gz);
    if (cell) for (const c of cell) if (!out.includes(c)) out.push(c);
  }
  return out;
}

// ---- physics provider for builtin/physics + builtin/nav (vite.config.js stubs) ----
// raycast over the baked AABBs (superset of nearestColliders: steps along the ray with a
// growing radius so long shots still find distant walls) + capsule tests against people.
// Contract (audited callers): opts.distance (default 250), ignoreEntities [ids], physicsOnly
// skips people, bodies:"static" skips people, tags filters people by tag. Returns
// {id?, position, normal, distance} — distance measured along the unit dir, position the
// exact hit point. A hit inside a person takes priority over a wall behind them; a wall
// inside the person capsule radius is ignored (the shooter stands in/against it).
const _rcStep = { x: 0, y: 0, z: 0 }, _rcDir = { x: 0, y: 0, z: -1 };
function raycastImpl(origin, dir, opts = {}) {
  const maxD = opts.distance ?? 250;
  const ignore = opts.ignoreEntities ? new Set(opts.ignoreEntities) : null;
  const physicsOnly = !!opts.physicsOnly || opts.bodies === 'static';
  const tags = opts.tags?.length ? opts.tags : null;
  const dl = Math.hypot(dir.x || 0, dir.y || 0, dir.z || 0) || 1;
  _rcDir.x = (dir.x || 0) / dl; _rcDir.y = (dir.y || 0) / dl; _rcDir.z = (dir.z || 0) / dl;
  let bestT = maxD, bestN = null, bestRec = null;
  // walls: marching samples, radius grows 0.4 → 6 m (a thin wall between samples would be missed)
  const steps = Math.min(64, Math.max(8, Math.ceil(maxD / 6)));
  let prevT = 0;
  for (let i = 1; i <= steps; i++) {
    const t = (maxD * i) / steps;
    _rcStep.x = origin.x + _rcDir.x * t; _rcStep.y = origin.y + _rcDir.y * t; _rcStep.z = origin.z + _rcDir.z * t;
    for (const c of nearestColliders(_rcStep.x, _rcStep.z)) {
      if (c.rec && ignore?.has(c.rec.id)) continue;
      const b = c.box;
      if (_rcStep.x > b.min.x - 0.4 && _rcStep.x < b.max.x + 0.4 && _rcStep.z > b.min.z - 0.4 && _rcStep.z < b.max.z + 0.4 && _rcStep.y > b.min.y - 0.3 && _rcStep.y < b.max.y + 0.4) {
        // refine: exact entry along the ray (slab test on the box)
        let t0 = prevT, t1 = Math.min(t, bestT), ok = true, axis = null;
        const axes = [['x', origin.x, _rcDir.x, b.min.x, b.max.x], ['y', origin.y, _rcDir.y, b.min.y, b.max.y], ['z', origin.z, _rcDir.z, b.min.z, b.max.z]];
        for (const [ax, o, d, lo, hi] of axes) {
          if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { ok = false; break; } continue; }
          let ta = (lo - o) / d, tb = (hi - o) / d;
          if (ta > tb) { const tmp = ta; ta = tb; tb = tmp; }
          if (ta > t0) { t0 = ta; axis = ax; }
          t1 = Math.min(t1, tb);
          if (t0 > t1) { ok = false; break; }
        }
        if (ok && t0 <= bestT && t0 >= 0) {
          bestT = t0; bestRec = c.rec || null;
          bestN = axis ? { x: 0, y: 0, z: 0 } : null;
          if (axis) bestN[axis] = _rcDir[axis] > 0 ? -1 : 1;
        }
        break; // first box at this sample is the nearest candidate; refinement decides
      }
    }
    prevT = t;
    if (bestT < t && bestT >= 0) break; // a refined hit behind us: no nearer sample can beat it
  }
  // people: capsule (r 0.42, feet→feet+1.8) — headshots read the same rel-height fps.js uses
  if (!physicsOnly) {
    const consider = (id, p, h) => {
      if (!p || ignore?.has(id)) return;
      const dx = _rcDir.x, dy = _rcDir.y, dz = _rcDir.z;
      const ox = p.x - origin.x, oy = p.y - origin.y, oz = p.z - origin.z;
      const tca = ox * dx + oy * dy + oz * dz;
      if (tca < 0 || tca > bestT) return;
      const d2 = ox * ox + oy * oy + oz * oz - tca * tca;
      const r = 0.42;
      // the ray's height above the feet where it crosses the capsule's vertical span:
      // a shot passing over the head (yh > h) or under the feet (yh < 0) is a clean miss
      const yh = oy + dy * tca;
      if (yh < -0.1 || yh > h + 0.15) return;
      if (d2 > r * r) return;
      const th = tca - Math.sqrt(Math.max(0, r * r - d2));
      // the contact point's height above the feet must be inside the capsule span —
      // a ray clipping the cylinder's near edge still passes above the head
      const hitY = oy + dy * th;
      if (hitY < -0.05 || hitY > h) return;
      if (th < 0 || th >= bestT) return;
      bestT = th;
      bestN = { x: -dx, y: -dy, z: -dz };
      bestRec = { id };
    };
    const pp = player.feetPosition;
    if (pp && !(tags && !tags.includes('player'))) consider(player.id, pp, playerState.crouch ? 1.2 : 1.8);
    for (const rec of registry.values()) {
      if (!rec.group || rec.noRender) continue;
      const isPerson = rec.tags?.includes('bot') || rec.tags?.includes('soldier') || rec.tags?.includes('cbot') || rec.tags?.includes('npc') || rec.tags?.includes('player');
      if (!isPerson) continue;
      if (tags && !tags.some(t => rec.tags?.includes(t))) continue;
      const p = rec.feetPosition || worldPosOf(rec.group);
      consider(rec.id, p, rec.state?.dead ? 0.6 : rec.state?.crouch || rec.state?.prone ? 1.2 : 1.8);
    }
  }
  if (bestT >= maxD || bestT < 0) return null;
  const pos = { x: origin.x + _rcDir.x * bestT, y: origin.y + _rcDir.y * bestT, z: origin.z + _rcDir.z * bestT };
  return { id: bestRec?.id, position: pos, normal: bestN || { x: 0, y: 1, z: 0 }, distance: bestT };
}
function inputRayImpl() {
  // the shell camera is third-person: eye = camera position, dir = camera forward.
  // fps.js reads origin/direction only. Pitch sign: camera.lookAt aims slightly below the
  // avatar centre, matching where the crosshair sits.
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  return {
    origin: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
    direction: { x: dir.x, y: dir.y, z: dir.z }
  };
}
function segmentBlocked(x0, z0, x1, z1, y) {
  // coarse: sample every ~1.5 m and ask the collider grid if a tall box covers the point
  const dx = x1 - x0, dz = z1 - z0, d = Math.hypot(dx, dz);
  const n = Math.max(1, Math.ceil(d / 1.5));
  for (let i = 1; i < n; i++) {
    const t = i / n, x = x0 + dx * t, z = z0 + dz * t;
    for (const c of nearestColliders(x, z)) {
      const b = c.box;
      if (x < b.min.x + 0.35 || x > b.max.x - 0.35 || z < b.min.z + 0.35 || z > b.max.z - 0.35) continue;
      if (b.min.y > y + 0.2 || b.max.y < y + 0.55) continue; // low step / floor slab: walkable
      return true;
    }
  }
  return false;
}
function findPathImpl(from, to) {
  const y = from.y ?? 0;
  const goal = { x: to.x, y: to.y ?? y, z: to.z };
  if (!segmentBlocked(from.x, from.z, goal.x, goal.z, y)) return { points: [goal], partial: false };
  // A* over a 4 m grid in a window around the segment (walls = tall colliders)
  const CELL = 4, R = 90;
  const key = (x, z) => x + ',' + z;
  const blocked = (x, z) => {
    for (const c of nearestColliders(x, z)) {
      const b = c.box;
      if (x < b.min.x + 0.4 || x > b.max.x - 0.4 || z < b.min.z + 0.4 || z > b.max.z - 0.4) continue;
      if (b.min.y > y + 0.2 || b.max.y < y + 0.55) continue;
      return true;
    }
    return false;
  };
  const gx0 = Math.floor((Math.min(from.x, goal.x) - R) / CELL), gx1 = Math.ceil((Math.max(from.x, goal.x) + R) / CELL);
  const gz0 = Math.floor((Math.min(from.z, goal.z) - R) / CELL), gz1 = Math.ceil((Math.max(from.z, goal.z) + R) / CELL);
  const cellOf = (x, z) => [Math.floor(x / CELL), Math.floor(z / CELL)];
  const [sx, sz] = cellOf(from.x, from.z), [tx, tz] = cellOf(goal.x, goal.z);
  const open = new Map(), gScore = new Map(), came = new Map();
  const h = (x, z) => Math.hypot(x - tx, z - tz) * CELL;
  const startK = key(sx, sz);
  open.set(startK, h(sx, sz)); gScore.set(startK, 0);
  let found = null, expansions = 0;
  const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [1, -1, 1.41], [-1, 1, 1.41], [-1, -1, 1.41]];
  while (open.size && expansions < 2600) {
    expansions++;
    let bk = null, bf = Infinity;
    for (const [k, f] of open) if (f < bf) { bf = f; bk = k; }
    open.delete(bk);
    const [cx, cz] = bk.split(',').map(Number);
    if (cx === tx && cz === tz) { found = bk; break; }
    const g0 = gScore.get(bk) ?? Infinity;
    for (const [dx, dz, w] of DIRS) {
      const nx = cx + dx, nz = cz + dz;
      if (nx < gx0 || nx > gx1 || nz < gz0 || nz > gz1) continue;
      const wx = (nx + 0.5) * CELL, wz = (nz + 0.5) * CELL;
      if (blocked(wx, wz)) continue;
      const nk = key(nx, nz), ng = g0 + w * CELL;
      if (ng < (gScore.get(nk) ?? Infinity)) {
        gScore.set(nk, ng); came.set(nk, bk);
        open.set(nk, ng + h(nx, nz));
      }
    }
  }
  if (!found) return { points: [goal], partial: true };
  const cells = [];
  let k = found;
  while (k) { const [cx, cz] = k.split(',').map(Number); cells.unshift({ x: (cx + 0.5) * CELL, z: (cz + 0.5) * CELL }); k = came.get(k); }
  // smooth: drop waypoints reachable in a straight line from the previous kept point
  const pts = [];
  let ax = from.x, az = from.z;
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i], nxt = cells[i + 1] || goal;
    if (!segmentBlocked(ax, az, nxt.x, nxt.z, y)) { pts.push({ x: nxt.x, y: goal.y, z: nxt.z }); ax = nxt.x; az = nxt.z; }
  }
  if (!pts.length || Math.hypot(pts[pts.length - 1].x - goal.x, pts[pts.length - 1].z - goal.z) > 0.5) pts.push(goal);
  return { points: pts, partial: false };
}
globalThis.__cfPhys = { raycast: raycastImpl, inputRay: inputRayImpl, findPath: findPathImpl };
let placeSim = null, placeSimAt = 0, placeSimTicking = false;
// Dynamic-import map for every place sim + gen script: the dev server resolves ../places/<name>/sim.js
// and ../scripts/gen/*.js natively; the built app must bundle them (import.meta.glob) since dist/ has
// no scripts/ folder at runtime. Keys line up with the runtime paths main.js asks for.
const PLACE_SIMS = import.meta.glob('../places/*/sim.js');
const GEN_SCRIPTS = import.meta.glob('../scripts/gen/*.js');
async function loadPlaceSim(name) {
  const key = `../places/${name}/sim.js`;
  const loader = PLACE_SIMS[key];
  if (loader) return loader();
  try { return await import(/* @vite-ignore */ ('../places/' + name + '/sim.js')); } catch (e) { return null; }
}
function nearestFloorY(x, z, fromY) {
  let best = -Infinity;
  for (const c of nearestColliders(x, z)) {
    const b = c.box;
    if (x < b.min.x - 0.35 || x > b.max.x + 0.35 || z < b.min.z - 0.35 || z > b.max.z + 0.35) continue;
    if (Math.abs(b.max.y - fromY) > 3.2) continue;
    if (b.max.y > best) best = b.max.y;
  }
  const th = terrainFn ? terrainHeightAt(x, z) : -Infinity;
  return Math.max(best, th);
}
// Lowest collider underside above the feet within jump reach — the jump ceiling. A collider whose
// underside is within 0.55 m of the feet is a step, not a ceiling, and never caps the jump.
function nearestCeilY(x, z, fromY) {
  let best = Infinity;
  for (const c of nearestColliders(x, z)) {
    const b = c.box;
    if (x < b.min.x - 0.35 || x > b.max.x + 0.35 || z < b.min.z - 0.35 || z > b.max.z + 0.35) continue;
    if (b.min.y <= fromY + 0.55) continue;
    if (b.min.y - fromY > 3.2) continue;
    if (b.min.y < best) best = b.min.y;
  }
  return best;
}
// Pull the third-person camera in along its boom until it leaves collider boxes (a point-in-box
// sweep from the head outward). Also keeps the camera above the floor under its own xz.
const _wantCam = new THREE.Vector3();
const _swHead = new THREE.Vector3(), _swDir = new THREE.Vector3(), _swP = new THREE.Vector3();
function sweepCameraInto(fromPos, want, out) {
  _swHead.set(fromPos.x, fromPos.y + (crouch ? 1.1 : 1.75), fromPos.z);
  _swDir.copy(want).sub(_swHead);
  const len = _swDir.length();
  if (len < 1e-4) { out.copy(want); return out; }
  _swDir.normalize();
  let t = len;
  const steps = 16;
  for (let i = 1; i <= steps; i++) {
    _swP.copy(_swHead).addScaledVector(_swDir, (len * i) / steps);
    let inside = false;
    for (const c of nearestColliders(_swP.x, _swP.z)) {
      const b = c.box;
      if (_swP.x > b.min.x && _swP.x < b.max.x && _swP.y > b.min.y && _swP.y < b.max.y && _swP.z > b.min.z && _swP.z < b.max.z) { inside = true; break; }
    }
    if (inside) { t = (len * (i - 1)) / steps; break; }
  }
  out.copy(_swHead).addScaledVector(_swDir, Math.max(0.35, t));
  const fy = nearestFloorY(out.x, out.z, out.y);
  if (isFinite(fy) && out.y < fy + 0.25) out.y = fy + 0.25;
  return out;
}
// Axis-separated capsule resolve: move X, resolve; move Z, resolve — the untouched axis keeps
// sliding along the wall instead of sticking. A box whose top sits <= 0.55 m above the feet is
// a step/curb the player climbs onto, not a wall (stairs, thresholds, low barriers).
function resolveCollisions(pos, dx, dz) {
  const r = 0.35, h = crouch ? 1.2 : 1.8;
  const hits = (b) => pos.x + r > b.min.x && pos.x - r < b.max.x && pos.z + r > b.min.z && pos.z - r < b.max.z && pos.y + h > b.min.y && pos.y < b.max.y - 0.55;
  const near = nearestColliders(pos.x, pos.z);
  for (let pass = 0; pass < 2; pass++) {
    pos.x += dx;
    for (const c of near) if (hits(c.box)) pos.x = dx >= 0 ? Math.min(pos.x, c.box.min.x - r) : Math.max(pos.x, c.box.max.x + r);
    pos.z += dz;
    for (const c of near) if (hits(c.box)) pos.z = dz >= 0 ? Math.min(pos.z, c.box.min.z - r) : Math.max(pos.z, c.box.max.z + r);
    dx = dz = 0;
  }
}

let qLevel = 1;
const gfxBtn = document.getElementById('btn-gfx');
if (gfxBtn) {
  // the FPS plate is draggable by finger: a tap still cycles the quality, a drag
  // moves the plate and the new spot is kept in localStorage for the next visit.
  let gfxDrag = null; // { id, dx, dy, moved }
  const placeGfx = (x, y) => {
    const r = gfxBtn.getBoundingClientRect();
    const nx = Math.max(0, Math.min(window.innerWidth - r.width, x));
    const ny = Math.max(0, Math.min(window.innerHeight - r.height, y));
    gfxBtn.style.left = nx + 'px'; gfxBtn.style.right = 'auto';
    gfxBtn.style.top = ny + 'px'; gfxBtn.style.bottom = 'auto';
    return { x: nx, y: ny };
  };
  try {
    const savedPos = JSON.parse(localStorage.getItem('cf_gfx_pos') || 'null');
    if (savedPos && isFinite(savedPos.x) && isFinite(savedPos.y)) placeGfx(savedPos.x, savedPos.y);
  } catch (e) { /* first visit: the plate stays bottom-left from the stylesheet */ }
  gfxBtn.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    const r = gfxBtn.getBoundingClientRect();
    gfxDrag = { id: t.identifier, dx: t.clientX - r.left, dy: t.clientY - r.top, moved: false };
  }, { passive: true });
  gfxBtn.addEventListener('touchmove', (e) => {
    if (!gfxDrag) return;
    for (const t of e.changedTouches) {
      if (t.identifier !== gfxDrag.id) continue;
      gfxDrag.moved = true;
      e.preventDefault();
      placeGfx(t.clientX - gfxDrag.dx, t.clientY - gfxDrag.dy);
    }
  }, { passive: false });
  const endGfxDrag = (e) => {
    if (!gfxDrag) return;
    for (const t of e.changedTouches) {
      if (t.identifier !== gfxDrag.id) continue;
      if (gfxDrag.moved) {
        const r = gfxBtn.getBoundingClientRect();
        try { localStorage.setItem('cf_gfx_pos', JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) })); } catch (err) {}
        // swallow the click that follows a drag so a move never cycles the quality
        const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); gfxBtn.removeEventListener('click', swallow, true); };
        gfxBtn.addEventListener('click', swallow, true);
        setTimeout(() => gfxBtn.removeEventListener('click', swallow, true), 800);
      }
      gfxDrag = null;
    }
  };
  gfxBtn.addEventListener('touchend', endGfxDrag);
  gfxBtn.addEventListener('touchcancel', endGfxDrag);
  gfxBtn.onclick = () => { qLevel = qLevel === 1 ? 0.5 : (qLevel === 0.5 ? 0.75 : 1); renderer.setPixelRatio(qLevel); };
}

let prev = performance.now(), frames = 0, fpsT = prev, bgTickAt = 0;
const _fpsBuf = new Float64Array(60); let _fpsN = 0;
function animate() {
  requestAnimationFrame(animate);
  const now = performance.now(), dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  // rolling average over the last 60 frames: the old counter snapped 57↔120 between windows
  _fpsBuf[_fpsN % 60] = dt; _fpsN++;
  if (now - fpsT >= 500) {
    fpsT = now;
    if (gfxBtn) {
      let s = 0; const n = Math.min(_fpsN, 60);
      for (let i = 0; i < n; i++) s += _fpsBuf[i];
      const fps = n && s > 0 ? Math.round(1 / (s / n)) : 0;
      ctx.view.fps = fps;
      gfxBtn.textContent = `${fps} FPS • Графика (${Math.round(qLevel * 100)}%)`;
    }
  }
  // keep the sun's shadow frustum centred on the player, target trailing the camera focus
  if (dirLight.castShadow) {
    dirLight.target.position.copy(playerAvatar.position);
    dirLight.position.set(playerAvatar.position.x + 25, playerAvatar.position.y + 45, playerAvatar.position.z + 20);
  }
  // script teleports (fps.js/royale.js wrote ctx.self.feetPosition last frame) land before
  // this frame's movement resolves, so the avatar starts the frame where the scripts put it
  syncScriptTeleport();
  // (alloc-free: the step is computed from yaw scalars — visible to the new-browser JIT
  //  as plain numbers instead of a fresh Vector3 pair per frame)
  const _sy = Math.sin(yaw), _cy = Math.cos(yaw);
  const stepX = _sy * (moveZ * 7 * dt) + _cy * (moveX * 7 * dt);
  const stepZ = _cy * (moveZ * 7 * dt) - _sy * (moveX * 7 * dt);
  resolveCollisions(playerAvatar.position, stepX, stepZ); // walls/floors from the loaded cells: no walking through geometry, slides along walls
  velY -= 18 * dt; playerAvatar.position.y += velY * dt;
  const floorY = nearestFloorY(playerAvatar.position.x, playerAvatar.position.z, playerAvatar.position.y);
  const groundAt = isFinite(floorY) ? floorY : 0;
  // BUG/FIX(jump through ceiling): clamp the rise to the nearest floor above feet (roof underside
  // / slab) so a jump never tunnels through a ceiling into the room above ("teleport over obstacle").
  const ceilY = nearestCeilY(playerAvatar.position.x, playerAvatar.position.z, playerAvatar.position.y);
  if (isFinite(ceilY) && playerAvatar.position.y > ceilY && (playerAvatar.position.y - 1.8) > ceilY - 0.001) { /* headroom check below */ }
  if (playerAvatar.position.y <= groundAt) { playerAvatar.position.y = groundAt; velY = 0; onGround = true; }
  else onGround = Math.abs(playerAvatar.position.y - groundAt) < 0.05;
  if (isFinite(ceilY) && velY > 0 && playerAvatar.position.y + 1.8 > ceilY) { playerAvatar.position.y = Math.max(groundAt, ceilY - 1.8); velY = 0; }
  playerAvatar.rotation.y = yaw + Math.PI;
  // BUG/FIX(camera through walls): keep the 3.2 m boom from clipping into geometry — pull in
  // along the boom ray to the last free point, and keep the camera above the floor under it.
  const camDist = 3.2, camH = crouch ? 1.1 : 1.75;
  _wantCam.set(
    playerAvatar.position.x + Math.sin(yaw) * camDist,
    playerAvatar.position.y + camH + Math.sin(pitch) * 1.5,
    playerAvatar.position.z + Math.cos(yaw) * camDist);
  sweepCameraInto(playerAvatar.position, _wantCam, camera.position);
  camera.lookAt(playerAvatar.position.x, playerAvatar.position.y + (crouch ? 0.8 : 1.4), playerAvatar.position.z);

  player.feetPosition = { x: playerAvatar.position.x, y: playerAvatar.position.y, z: playerAvatar.position.z };
  player.worldFeetPosition = player.feetPosition;
  player.rotation = { yaw: THREE.MathUtils.radToDeg(yaw), pitch: THREE.MathUtils.radToDeg(pitch), roll: 0 };
  player.yaw = THREE.MathUtils.radToDeg(yaw);

  if (ctx.place.id === 'lobby') {
    const px = playerAvatar.position.x, pz = playerAvatar.position.z;
    const isNear = px > MR_BOOTH.x0 && px < MR_BOOTH.x1 && Math.abs(pz - MR_BOOTH.z) < MR_BOOTH.half;
    if (Boolean(playerState.nearMR) !== isNear) {
      playerState.nearMR = isNear;
      if (!isNear && playerState.mrMenu && !playerState.mrStay) playerState.mrMenu = null;
      refreshUI();
    }
    if (playerState.mrMenu) { playerState.mrStay = true; }
  } else {
    if (playerState.nearMR) playerState.nearMR = false;
    if (ctx.place.id === HUB_PLACE) { if (!playerState.mrMenu) playerState.mrMenu = 'play'; playerState.hub = true; playerState.mrStay = true; }
    else if (playerState.mrStay) playerState.mrStay = false;
  }

  const moveSpeed = Math.hypot(moveX, moveZ);
  bodyMotion = !onGround ? 'jump' : crouch && moveSpeed > 0.05 ? 'crouch' : moveSpeed > 1.4 ? 'run' : moveSpeed > 0.05 ? 'walk' : 'idle';
  tickBodyAnimation(bodyHolder, bodyMotion);
  dressPlayerGun(String(playerState.weapon || playerState.gun || 'm4')); // third-person weapon follows the hands, hub included
  playerGunRec.visible = true; // re-asserts the lobby/hub/dead rule each frame (fps.js may flip it via getObject)
  if (bodyHolder.userData.mixer) bodyHolder.userData.mixer.update(dt);
  syncActorGroups();
  for (const rec of registry.values()) {
    if (rec.group?.userData?.mixer) {
      const sp = recSpeedOf(rec);
      tickBodyAnimation(rec.group, sp > 0.4 ? 'run' : 'idle');
      tickRecAnim(rec); // script stances (bots.js pack clips) layered over the GLB locomotion
      rec.group.userData.mixer.update(dt);
    }
    const p = rec.feetPosition || rec.spec?.feetPosition;
    if (p && rec.group) rec.group.userData._lastPos = { x: p.x || 0, z: p.z || 0, t: now };
  }
  tickArina(dt);

  // the place's own clock (lobby trains, train-map cruise, referees): lobby/sim.js rolls both metro
  // trains and writes place.state.board when the doors close on a rider — fps.js below boards them.
  if (placeSim?.tick && !placeSimTicking && now - placeSimAt >= 200) {
    placeSimAt = now; placeSimTicking = true;
    try { placeSim.tick(ctx); } catch (e) { console.warn('place sim tick', e); }
    placeSimTicking = false;
    // sims move records (train feetPosition.x tweens); push those onto their groups + visibility flags
    for (const rec of registry.values()) {
      if (!rec.group) continue;
      if (rec.group.userData._trainY === undefined) {
        const p = rec.feetPosition;
        if (p && (Math.abs(p.x - rec.group.position.x) > 0.001 || Math.abs(p.y - rec.group.position.y) > 0.001 || Math.abs(p.z - rec.group.position.z) > 0.001))
          rec.group.position.set(p.x || 0, p.y || 0, p.z || 0);
      }
      if (rec.visible === false && rec.group.visible) rec.group.visible = false;
      else if (rec.visible !== false && !rec.group.visible) rec.group.visible = true; // trains included: lobby sim sets visible=true on arrival — the old tag exception kept them hidden forever after the first tunnel hide
      updateMovingColliders(rec); // a rolled train's walls follow it, so you can't step through the moving hull
    }
  }

  // scene behaviors (flicker lamps, the bots brain, drill panels): per-row update(ctx, dt)
  tickBehaviors(dt);

  try { fpsUpdate(ctx, dt); } catch (e) { if (!window.__fpsWarned) { window.__fpsWarned = true; console.warn('fps update', e); } }

  // 1 s background tick: the raid clock and every time-based HUD readout live on setInterval-free
  // state (raid.ends/opens, exitP progress, matchmaking waits) that only mrTick advances.
  // fpsUpdate runs per-frame but never called mrTick, so timers froze between button presses
  // and the exit countdown only moved when the player tapped something (refreshUI on input).
  // mrTick self-throttles to 4 Hz internally; calling it once a second keeps its now-based
  // math exact (ends/opens are absolute ms) and refreshes the HUD even with no input at all.
  if (now - bgTickAt >= 1000) {
    bgTickAt = now;
    try { mrTick(ctx, ctx.now(), mrHelpers()); } catch (e) { console.warn('mrTick', e); }
    syncScriptTeleport(); // mrTick may have inserted/teleported the player this second
    for (const rec of registry.values()) if (rec.audio) syncLoops(rec);
    syncLoops(player);
    refreshUI();
  }

  refreshPlayerBody();
  // look pass: places name a look script (scripts/look-ultra.js); the shell's fallback is
  // scripts/look-default.js (no-op grade = plain frame), so a place without a look — or a
  // look that fails to load — still renders exactly once through one code path.
  const lookMod = window.__lookMod;
  if (lookMod?.look) {
    try { lookMod.look({ scene, camera, param: (k, d) => d }); } catch (e) { if (!window.__lookWarned) { window.__lookWarned = true; console.warn('look pass', e); } }
  }
  renderer.render(scene, camera);
}
initGoogleAuth();
refreshAuthGate();
loadMap('lobby'); animate();
