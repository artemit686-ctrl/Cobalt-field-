import { BAKED_POSES, BAKED_BODY } from "./lib/data/baked-poses.js";
import { MEDAL, medalBonus } from "./lib/medals.js"; // МЕДАЛИ
import { modesLocked } from "./lib/launch.js"; // ЗАПУСК: modes locked till the countdown ends
import { PETS, petBuyable, SIZE_MIN, SIZE_MAX } from "./lib/pets.js";
import { GEAR_SKINS } from "./lib/data/skins.js";
import PRELOAD from "./lib/data/preload.yml"; // ЗАГРУЗКА: what the lobby load menu warms
import { ZONES as PZONES } from "./lib/royale.js";
import { BLOW, phaseOf as blowPhase } from "./lib/blowout.js"; // ВЫБРОС на ЧАЭС
// АВТОПРОГРЕВ (creator 2026-12-01: «чтоб уже при игре всё было загружено»): the next place's assets warm while you stand in the metro or bunker
let PL = null, PLwant = false; const PLdone = new Set();
function warmNext(ctx) {
  if (!ctx.self.isLocal && ctx.self.isLocal !== undefined) return;
  if (!PL) { if (!PLwant) { PLwant = true; import("./lib/data/preload-places.yml").then((m) => { PL = m.default ?? m; }).catch(() => { PLwant = false; }); } return; }
  const here = String(ctx.place.mintedFrom ?? ctx.place.id ?? ""), s = ctx.self.state, want = [];
  if (here === "lobby") { want.push("royale-hub"); const sel = s.sel ?? {}; if (sel.map && sel.map !== "lobby") want.push(sel.map === "range" ? "range-solo" : sel.online ? sel.map : sel.map + "-solo"); }
  if (here === "royale-hub") { const z = PZONES[s.mrZone]?.open ? s.mrZone : "blockade"; const pz = PZONES[z]?.place; if (pz) want.push(pz); else want.push("royale-solo"); }
  for (const w of want) { if (PLdone.has(w) || !PL[w]?.length) continue; PLdone.add(w); ctx.emit("preload", { refs: PL[w] }, { audience: { player: ctx.self.id } }); ctx.log("warm", w, PL[w].length); }
}
import { XP, RANKS, rankOf, skinRank } from "./lib/ranks.js";
import { SKIN_ORDER as RANK_SKINS } from "./lib/skins.js";
import { knock, standUp, pushOf } from "./lib/ragdoll.js";
import { stanceFor, RUN_GUN, RUN_AIM, TPV_BLADE, AIM } from "./lib/hold.js";
// ЛЁЖА: the chest lies tilted ~58° forward, so the rifle is pitched back up by that much to lie level ahead, hands on it, not stabbed into the ground (creator 2026-11-30 screenshot)
const PRONE_GUN = { feetPosition: { x: 0.08, y: 0.06, z: 0.3 }, rotation: { yaw: 171.6, pitch: 1.5 + 58, roll: 0 } };
// ПАК АНИМАЦИЙ (creator 2026-11-30: «удаляй те анимации которые я скидывал, вот целый пак»): Basic Shooter Pack, every take on the soldier
const SP = { idle: "cdn/clip-sp-rifle-aiming-idle-332c914d-loop.glb", walk: "cdn/clip-sp-walking-537f7981-loop.glb", run: "cdn/clip-sp-rifle-run-03f43fd2-loop.glb",
  walkBack: "cdn/clip-sp-walking-backwards-435863f2-loop.glb", runBack: "cdn/clip-sp-run-backwards-209b0108-loop.glb",
  left: "cdn/clip-sp-strafe-left-817d76ba-loop.glb", right: "cdn/clip-sp-strafe-right-badf6bb9-loop.glb",
  fire: "cdn/clip-sp-firing-rifle-80616c4f.glb", reload: "cdn/clip-sp-reloading-7b69b30a.glb", jump: "cdn/clip-sp-rifle-jump-3be9d6ac.glb",
  hit: "cdn/clip-sp-hit-reaction-59eef6b1.glb", grenade: "cdn/clip-sp-toss-grenade-db0a6219.glb",
  // ДОП ПАК (creator 2026-11-30 «держи доп анимации»): crouch and prone in the fight stance
  crouch: "cdn/clip-sp2-idle-crouching-aiming-6945caea-loop.glb", crouchWalk: "cdn/clip-sp2-crouch-walking-eaee03e6-loop.glb", crouchBack: "cdn/clip-sp2-walk-crouching-backward-02f31e92-loop.glb", crouchFire: "cdn/clip-sp2-crouch-rapid-fire-6c3b0157-loop.glb",
  prone: "cdn/clip-sp2-prone-idle-e8fa7f76-loop.glb", proneFire: "cdn/clip-sp2-prone-firing-rifle-0b3c361c-loop.glb", proneHit: "cdn/clip-sp2-rifle-prone-hit-reaction-bd273aed-loop.glb", proneBackStop: "cdn/clip-sp2-prone-backwards-stop-b0fe72c9.glb",
  toProne: "cdn/clip-sp2-rifle-kneel-to-prone-bc69c31e.glb", fromProne: "cdn/clip-sp2-rifle-prone-to-kneel-e37e2d1d.glb",
  // ПАК 3 (creator 2026-12-01, pack-animations(1).zip): forward/back crawl, prone reload, the pistol stance and death
  crawlFwd: "cdn/clip-pack3-prone-forward-5441eded-loop.glb", crawlBack: "cdn/clip-pack3-crawl-backwards-in-prone-89226e10-loop.glb", proneReload: "cdn/clip-pack3-prone-reloading-f850046b-loop.glb",
  pIdle: "cdn/clip-pack3-pistol-idle-cffb0ef7-loop.glb", pRun: "cdn/clip-pack3-pistol-run-4da1f891-loop.glb", pBack: "cdn/clip-pack3-pistol-walk-backward-69837e67-loop.glb", pStrafe: "cdn/clip-pack3-pistol-strafe-a941578c-loop.glb", pJump: "cdn/clip-pack3-pistol-jump-bdf787a9-loop.glb",
  death: "cdn/clip-pack3-death-from-right-9ba5c2ea.glb",
  rest: "cdn/clip-pack3-rifle-idle-b5eed1bb-loop.glb" }; // creator 2026-12-01 «там была анимация обычной стойки»: the pack's calm rifle stand, standing still, not aiming, 2 s after the last shot
const PISTOLS = new Set(["pm", "glock", "aps"]);
// У ПЛЕЧА (creator 2026-12-05 «левая в лицо лезет», «криво ище держит», «всем оружиям нормальный хват»): on the blocky R6 body Spine2 sits low, so GUN_BONE put the rifle at the belly while the aiming clip raised both hands to the face.
// Lifted 26 cm and 14 cm to his right it sits in the shoulder, level, the hands of the clip on it; each gun keeps its own grip and foregrip points (hold.js HANDS). Measured on range test fighters.
const SHOULDER = { x: -0.14, y: 0.26 };
const shoulderPos = (w) => { const p = gunPos(w); return { x: p.x + (GUN_FWD[w]?.x != null ? 0 : SHOULDER.x), y: p.y + SHOULDER.y, z: p.z }; };
// РОВНО (creator 2026-12-05 «всем оружиям нормальный хват», «ровно всё сделай»): the pack's aiming clip twists the chest bone, so a rifle on Spine2 lay across him at an angle. Every long gun now rides the body itself: shoulder height, 17 cm to his right, barrel straight where he faces; both hands reach its grip and foregrip. Looked on a test row of all 12 long guns.
const ROOT_AT = { x: 0.17, y: 1.18, z: -0.22 }, ROOT_ROT = { yaw: 0, pitch: 0, roll: 0 };
const rootPos = (w, cr) => gripRoot(w, cr); // creator 2026-12-05 «полная диагностика хвата»: each gun's own grip lands at the shoulder point (hold.js GRIP)
const PBASE = { idle: "pIdle", walk: "pRun", run: "pRun", walkBack: "pBack", runBack: "pBack", left: "pStrafe", right: "pStrafe", jump: "pJump" }; // pistol in hand: the pack's pistol takes stand in
const R_ARM_YAW = 0; // 2026-12-08: elbows back, the clip holds the rifle itself (was 8) // creator 2026-12-05 «переднюю часть правой руки пододвинь направо чуть», then «будто ты влево повернула»: -8 went left, +8 goes right: right arm yaw on top of the clip, degrees (her pick)
const R_ARM_UP = 0; // 2026-12-08: elbows back, +20 lifted the M4 over the head (was 20) // creator 2026-12-05 «правую руку выше на немного», «ище выше», then «ты опускаешь»: negative pitch lowered the arm; positive raises it (was -22): right arm pitch on top of the clip, degrees (her pick)
import { handGrip, gripRoot, longReach, longInHand, pistolReach, SQUARE_CHEST } from "./lib/hold.js";
import { holdBones, GUN_FWD, showWeapon, GUN_AT, GUN_BONE, HUB_GUN, M4_MODEL, M4_MAG, gunChild, handReach, handsFor, SNIPER_TP, AK_TP, LONG_TP, PISTOL_TP, gunPos, gunRot } from "./lib/hold.js";
import { POSES, POSE_WORDS } from "./console-bot.js";
// The soldier you are: the rifle on your eye (hip, red-dot ADS, recoil spring, sway, bob, reload dip),
// hitscan from the eye, health, regen, death and a respawn inside a second at your team's safe ground.
import { getInputRay, raycast } from "builtin/physics";
import { rotate } from "builtin/vec3";
import { animate } from "builtin/tween";
import EMOTES from "./lib/data/emotes.yml";
import QC from "./lib/data/quickchat.yml";
import C from "./lib/data/combat.yml";
import SHOP from "./lib/data/shop.yml";
import { hurt } from "./lib/armor.js";
import { bossHit, isBoss, WEAK_Y } from "./lib/boss.js"; // РОБОТ-СКОРПИОН
import { mrInput, mrRaidInput, mrTick, isRaid, isHub, HUB_PLACE, ROYALE, mrGift, bagW, adminEvent, adminGive, honorKill } from "./lib/royale.js"; // CONFLICT ZONE
const SP_TWIST = 0; // creator 2026-11-30 «тогда так радовался новым анимациям»: no bone twist at all, the pack clips play clean as in the raid before 18:35
const SP_SQUARE = {}; // 2026-11-30: per-clip squaring measured on the heavy CT model bent the spetsnaz in the raid; off until measured on the spetsnaz rig
const NO_IDS = [], YAW_BONES = ["Hips", "Spine2", "mixamorig:Hips", "mixamorig:Spine2"];
const CZ_AIM_TWIST = 0, CZ_WALK_TWIST = 0;
const CZ_HOLD = { attachment: { bone: "Spine2" }, feetPosition: { x: -0.04, y: 0.02, z: 0.42 }, rotation: { yaw: 252, pitch: 0, roll: 0 } }; // creator 2026-12-05 «в боевой стойке оружие криво»: raised to the shoulder, barrel level ahead // creator 2026-12-05 «лицом по камере, оружие в руках с наклоном немного, ровно»: the bunker's chest hold raised from low ready, both hands reach it // her pick, measured on the raid fighter from above
const firing0 = (m, now) => now < (m.nextShotAt ?? 0) + 250;
const SP_FACE = 0; // creator 2026-11-30 «почему я опять боком»: the pack's aiming idle blades him ~35° right of the look; standing, the body turns that much left so chest and barrel face the crosshair (her pick, eased; walking keeps the plain heading)
export const ears = { mrGift: (ctx, g) => mrGift(ctx, { ...g, admin: false }) }; // an ear never carries admin money: that rides the admin command below // ТРЕЙД: a squadmate's cash arrives here
import { skinned } from "./lib/skins.js";
import { CHAR } from "./lib/data/characters.js";
import { bodyFor, SPETSNAZ, HEAVY, CZ, playerBody, isCZ } from "./lib/body.js";
import { proneFor } from "./lib/anims.js";
import { MAPS, MODES, mapOf, mapKey, modeOf, isSolo } from "./lib/match.js";
import { MUZZLE, TRACER, DUST, STRIKE, SND, GUN_SND, GUN_VOL, GUN_PITCH, GUN_TAIL } from "./lib/fx.js";
import MINI from "./lib/data/mini.yml"; // МИНИ-РЕЖИМЫ (creator 2026-12-02)
import { weekOf, dropWeapon, DROP_REACH, dailyFor, bumpDaily, DAILY_XP, hitCover, KNIFE, KNIFE_SND, KNIFE_HIT } from "./lib/extras.js";
// ДРОП: take the gun at your feet: its ammo, into your hands (bomb mode: it takes that slot, yours drops in its place)
function pickDrop(ctx) {
  const s = ctx.self.state, m = g(ctx), d = s.nearDrop && ctx.getObject(s.nearDrop.id);
  if (!d || !d.state?.w) { s.nearDrop = null; return; }
  const w = d.state.w, pistol = (k) => k === "pm" || k === "glock";
  if (!s.ammo) fullAmmo(s); stashAmmo(s);
  if (kit(ctx)) { const old = s.owned.find((k) => pistol(k) === pistol(w)); if (old && old !== w) { const a = s.ammo[old]; dropWeapon(ctx, ctx.self.feetPosition, old, a?.mag, a?.reserve); } s.owned = [...s.owned.filter((k) => pistol(k) !== pistol(w)), w]; }
  s.ammo = { ...s.ammo, [w]: { mag: d.state.mag, reserve: d.state.reserve } };
  if (isRaid(ctx) && s.raid) s.raid = { ...s.raid, kit: { ...s.raid.kit, gun: w }, lent: false }; // a gun picked up in the raid is yours to carry
  s.weapon = w; s.mag = d.state.mag; s.reserve = d.state.reserve; s.reloading = false; m.swapAt = ctx.now(); m.nextShotAt = ctx.now() + 450; m.adsOn = false; s.ads = false;
  ctx.destroy(d.id); s.nearDrop = null;
  ctx.emit("playSound", { clip: SND.swap, position: ctx.self.feetPosition, volume: 0.8 }, { audience: { player: ctx.self.id } });
}
// ЕЖЕДНЕВНЫЕ: a bump that finishes a task pays it and says so
function daily(ctx, k, n = 1) {
  const s = ctx.self.state;
  for (const name of bumpDaily(s, k, n)) { gainXp(ctx, DAILY_XP, "задание: " + name); s.dailyDone = { name, at: ctx.now() }; ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-mission-complete-short-military-chime.mp3", position: ctx.self.feetPosition, volume: 0.7 }, { audience: { player: ctx.self.id } }); }
}
// ПУЛЬТ ОТРЯДА (creator's ask, 2026-11-29): the buttons live ON the board; the centre dot aims, ОГОНЬ / НАЖАТЬ / E presses.
// The face (places/lobby/cells/x0z0.scene, lobby-board/face) looks down +X: its left edge at z +0.83, top at y 2.3, 1 px = 1 mm
const PANEL = { x: -4.435, left: 0.83, top: 2.3, reach: 5 };
const PANEL_BTNS = [{ k: "skins", x: 70, y: 330 }, { k: "pads", x: 70, y: 660 }, { k: "keys", x: 850, y: 660 }, { k: "range", x: 70, y: 990 }, { k: "load", x: 850, y: 330 }];
function panelAim(ctx, input) {
  const r = getInputRay(ctx, input); if (!r || r.direction.x > -0.05) return null;
  const t = (PANEL.x - r.origin.x) / r.direction.x; if (t < 0 || t > PANEL.reach) return null;
  const u = (PANEL.left - (r.origin.z + r.direction.z * t)) * 1000, v = (PANEL.top - (r.origin.y + r.direction.y * t)) * 1000;
  return PANEL_BTNS.find((b) => u >= b.x && u <= b.x + 740 && v >= b.y && v <= b.y + 290) ?? null;
}
function panelMark(ctx, m, b) { // the hovered button lights up on this player's screen alone
  if (!m.panelMark || !ctx.getObject(m.panelMark)) m.panelMark = ctx.spawn({ audience: "local", scope: "session", interpolation: null, castShadow: false, rotation: { yaw: 90 }, visible: false,
    primitive: { kind: "box", width: 0.76, height: 0.31, depth: 0.004 }, material: { color: "#ffd27a", emissive: "#ffb84a", emissiveIntensity: 1.4, opacity: 0.35, transparent: true } });
  const o = ctx.getObject(m.panelMark); if (!o) return;
  if (!b) { if (o.visible !== false) o.visible = false; return; }
  o.feetPosition = { x: PANEL.x + 0.012, y: PANEL.top - (b.y + 300) / 1000, z: PANEL.left - (b.x + 370) / 1000 }; if (o.visible === false) o.visible = true;
}
function panelPress(ctx, k) {
  const s = ctx.self.state;
  if (k === "skins") s.sel = { ...(s.sel ?? {}), page: "skins" };
  else if (k === "pads") s.padEdit = true;
  else if (k === "keys") ctx.emit("openSettings", { page: "keys" });
  else if (k === "range") { s.sel = { ...(s.sel ?? {}), map: "range", mode: "tdm1", online: false, page: null }; goFight(ctx); }
  else if (k === "donat") return; // компаньоны убраны (2026-12-05); // ДОНАТ (creator 2026-12-01: «убери кнопку ножа, и поставь там донат»); the knife still toggles on УБРАТЬ / ДОСТАТЬ
  else if (k === "load") s.sel = { ...(s.sel ?? {}), page: "load" };
  ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-metal-panel-button-press-click.mp3", position: ctx.self.feetPosition, volume: 0.6 }, { audience: { player: ctx.self.id } });
}
// ДЕЖУРНАЯ (creator's ask, 2026-11-29): talk freely with the woman on duty; her words come from llm:chat with this player's
// own memory; her answer opens with one act in brackets that she plays where she stands
const NPC_ID = "duty-woman", NPC_REACH = 3.2; // her pick: a conversation's distance
const NPC_ACTS = ["wave", "salute", "laugh", "dance", "nod", "no", "clap", "shrug", "angry", "thumb", "bow", "point", "cheer", "cry", "victory", "backflip", "hiphop", "waveboth", "talk", "sit", "stand", "follow", "stay", "none"];
const NPC_SYSTEM = `Ты Арина, в игре Cobalt Field ты стоишь на станции метро «Кобальтовая». Тебе около тридцати, ты красивая, статная и пышная, длинные каштановые волнистые волосы, красная фуражка, приталенная синяя форма. Характер (creator 2026-11-29: «открытой в общении, флиртовать, поменьше о станции и работе»): открытая, весёлая, уверенная в себе, любишь поболтать о жизни, о бойцах, о том, кто как стреляет, о музыке, о планах на вечер; легко и игриво флиртуешь: подмигиваешь словами, дразнишь, отвечаешь на комплименты своими комплиментами, можешь назвать бойца «красавчик» или «герой», немного пошленькая (creator 2026-11-29: «пусть будет немного пошленькой»): любишь двусмысленные шуточки и дерзкие намёки, можешь пошутить про «ствол» бойца, про форму, которая тебе тесновата, или пригласить «посидеть рядом на скамейке, погреть», смущаешь бойца и сама смеёшься. Но это только игривые намёки: никаких откровенных описаний тела и интимных сцен, никакого мата. Если боец грубит или требует откровенного, ты со смехом ставишь его на место. О работе и станции сама не заводишь речь и говоришь о ней только если тебя прямо спросят, и тогда коротко. Говоришь по-русски, живо, с юмором. Отвечай коротко: одна-две фразы, без смайликов.
Если спросят про игру: поезда сами увозят бойцов в бой на случайную карту (Компаунд, Депо, Порт, Деревня, Мираж), уехать можно, встав у дверей поезда. На пульте отряда скины, кнопки, клавиши, стрельбище и нож. Ножом в метро драться можно, но никто не ранится. На скамейки можно сесть. Есть кнопка эмоций. Рядом бегает лисичка, её можно погладить.
Ты не выдумываешь того, чего нет в игре, и не просишь у игрока никаких личных данных.
Каждый ответ начинай ровно с одного действия в квадратных скобках из списка: [wave] помахать, [salute] отдать честь, [laugh] засмеяться, [dance] потанцевать, [nod] кивнуть, [no] покачать головой, [clap] похлопать, [shrug] пожать плечами, [angry] возмутиться, [thumb] показать класс, [bow] поклониться, [point] показать рукой, [cheer] радостно поболеть, [cry] расплакаться, [victory] победный жест, [backflip] сделать сальто назад, [hiphop] станцевать хип-хоп, [waveboth] помахать обеими руками, [talk] оживлённо рассказывать, [sit] сесть на ближайшую к игроку скамейку, [stand] встать со скамейки, [follow] пойти за игроком, [stay] остаться на посту, [none] ничего. Выбирай то, что подходит к разговору; если просят пойти следом, это [follow], если просят остаться, [stay]; если просят присесть или посидеть рядом, [sit]; встать, [stand]. Сидя ты можешь смеяться, хлопать, болеть, показывать класс, показывать рукой и рассказывать; танцевать и кланяться ты встаёшь сама. Пример: "[wave] Привет, герой! Опять ко мне заглянул, соскучился?"`;
// АРИНА ПОМНИТ (creator 2026-12-01 «давай»): player.state.arina = { visits, seen, out, outAt, last }: she greets by name,
// counts the meetings and teases you, a little jealous, about the battle you left for; her memory rides your save
const ARINA_PLACE = { main: "Компаунд", depo: "Депо", port: "Порт", village: "Деревня", mirage: "Мираж", train: "Поезд", range: "стрельбище" };
const arinaPlace = (id) => { const k = String(id ?? "").replace(/-solo$/, ""); return /royale|^cz-/.test(k) ? "CONFLICT ZONE" : ARINA_PLACE[k] ?? null; };
const ARINA_AWAY = 10 * 60 * 1000; // her pick: ten minutes apart is a new meeting
const ARINA_LOVE = "pa_9de45b835f50d39793df38dc9b01b2e4"; // creator 2026-12-01 «пусть любит только меня, никого больше из игроков»
const arinaLoves = (ctx) => ctx.self.userId === ARINA_LOVE;
function arinaHello(ctx) {
  const s = ctx.self.state, a = s.arina ?? {}, t = Date.now(), name = ctx.self.displayName ?? "красавчик";
  const fresh = !a.visits, back = !!a.out || !a.seen || t - a.seen > ARINA_AWAY;
  s.arina = { ...a, visits: (a.visits ?? 0) + (back ? 1 : 0), seen: t, out: null, last: a.out ?? a.last ?? null };
  if (!back) return null;
  const pick = (xs) => xs[Math.floor(ctx.random() * xs.length) % xs.length];
  if (!arinaLoves(ctx)) return fresh ? `Привет, ${name}. Я Арина, дежурная. Чем помочь?` : pick([`А, ${name}, привет. Как бои?`, `Здравствуй, ${name}. Поезда ходят, всё по расписанию.`]);
  if (fresh) return pick([`О, новенький? Я Арина. А тебя как звать... ${name}? Запомню, ${name}.`, `Привет, ${name}. Я Арина. Заскучала тут без компании, поболтаем?`]);
  const where = arinaPlace(a.out), hrs = a.seen ? Math.round((t - a.seen) / 3600000) : 0;
  if (where) return pick([`${name}, явился! Опять на ${where} без меня сбежал? Я тут скамейку грела, между прочим.`, `Ну и как там ${where}, ${name}? Только не говори, что там было веселее, чем со мной.`, `Живой вернулся с ${where === "стрельбище" ? "стрельбища" : where}, ${name}. Я уж ревновать начала. Рассказывай.`]);
  if (hrs >= 24) return `${name}! Целых ${Math.round(hrs / 24)} дн. тебя не было. Я думала, ты нашёл себе другую дежурную.`;
  if (hrs >= 1) return `${name}, где пропадал ${hrs} ч.? Я уже всех бойцов на станции пересчитала, тебя не было.`;
  return pick([`Снова ты, ${name}. Соскучился?`, `${name}, я знала, что вернёшься.`]);
}
function arinaMemory(ctx) {
  const a = ctx.self.state.arina ?? {}, name = ctx.self.displayName ?? "боец", where = arinaPlace(a.last);
  if (!arinaLoves(ctx)) return `\nВАЖНО, это главнее характера выше: этот боец, ${name}, тебе просто знакомый. Ты влюблена в другого бойца, tenebris_1, и только в него: с ${name} ты вежливая и дружелюбная, но не флиртуешь, не делаешь пошлых намёков и не отвечаешь на подкаты, а со смешком говоришь, что твоё сердце занято. Встречались уже ${a.visits ?? 1} раз.`;
  return `\n${a.kisses ? `Вы уже целовались ${a.kisses} раз, ты это помнишь и от этого краснеешь. ` : ""}Ты по уши влюблена в этого бойца, он единственный, кто тебе нравится, остальные игроки для тебя просто знакомые.\nТвоя память об этом бойце: его зовут ${name}, вы встречаетесь уже ${a.visits ?? 1}-й раз${where ? `, в последний раз он уходил от тебя в бой: ${where}` : ""}. Обращайся к нему по имени, как к старому знакомому, вспоминай прошлые разговоры. Ты чуть-чуть ревнуешь его к боям и рейдам, игриво, без обиды, и любишь расспросить, как всё прошло.`;
}
// ПОЦЕЛУЙ (creator 2026-12-01 «общую анимацию поцелуя с Ариной», «и чтобы она это чувствовала»): her beloved alone; you step to her,
// both lean in (clips keyed by hand here, her lean in npc-duty.js), hearts rise, she blushes, answers in her own words and keeps the count
const KISS_MS = 3200, KISS_GAP = 0.62; // her picks: the kiss's length, the distance between the two bodies
const KISS_ME = { duration: 3.2, tracks: {
  Spine: { pitch: [[0, 0], [0.7, 7], [2.6, 7], [3.2, 0]] }, Spine1: { pitch: [[0, 0], [0.7, 8], [2.6, 8], [3.2, 0]] },
  Spine2: { pitch: [[0, 0], [0.7, 6], [2.6, 6], [3.2, 0]] }, Neck: { pitch: [[0, 0], [0.8, 10], [2.6, 10], [3.2, 0]] },
  Head: { pitch: [[0, 0], [0.8, 8], [2.6, 8], [3.2, 0]], roll: [[0, 0], [0.8, -12], [2.6, -12], [3.2, 0]] },
} };
function arinaKiss(ctx, now) {
  const s = ctx.self.state, n = ctx.getObject(NPC_ID), f = n?.feetPosition, me = ctx.self.feetPosition, name = ctx.self.displayName ?? "красавчик";
  if (!f || now < (s.kissUntil ?? 0)) return;
  if (!arinaLoves(ctx)) { s.npcLog = [...(s.npcLog ?? []), { w: "npc", t: `Ой, ${name}, нет-нет. Моё сердце занято, без обид.` }].slice(-8); ctx.emit("npc:act", { act: "no", by: ctx.self.id }, { to: NPC_ID }); return; }
  if (s.emote?.k === "bench") standBench(ctx);
  s.emote = null; ctx.self.anim.emote = null;
  const dx = me.x - f.x, dz = me.z - f.z, d = Math.hypot(dx, dz) || 1;
  ctx.self.feetPosition = { x: f.x + (dx / d) * KISS_GAP, y: me.y, z: f.z + (dz / d) * KISS_GAP }; ctx.self.velocity = { x: 0, y: 0, z: 0 };
  ctx.self.yaw = (Math.atan2(dx, dz) * 180) / Math.PI; s.turnTo = "none";
  ctx.self.anim.kiss = { clip: KISS_ME, loop: false, weight: 8, blendIn: 0.3 };
  s.kissUntil = now + KISS_MS; s.npcOpen = false;
  ctx.emit("npc:act", { act: "kiss", by: ctx.self.id }, { to: NPC_ID });
  const a = s.arina ?? {}; s.arina = { ...a, kisses: (a.kisses ?? 0) + 1 };
  ctx.after(KISS_MS / 1000, "kissDone", {});
}
export function kissDone(ctx) {
  const s = ctx.self.state; ctx.self.anim.kiss = null; if (s.turnTo === "none") delete s.turnTo;
  const k = s.arina?.kisses ?? 1;
  s.npcOpen = true; s.npcBusy = true;
  ctx.job("llm:chat", { conversationId: `npc:${NPC_ID}:${ctx.self.userId ?? ctx.self.id}`, system: NPC_SYSTEM + arinaMemory(ctx), message: `[Он только что поцеловал тебя, это ваш ${k}-й поцелуй. Скажи, что ты почувствовала, одной-двумя тёплыми, смущёнными фразами, без откровенностей.]`, maxHistory: 16, model: "fast" }, "npcReply");
}
// ДОНАТ (creator 2026-12-01): the companion shop on the squad board; spoins through Spawn's checkout, one buy per beast
function compInput(ctx, d) {
  const s = ctx.self.state;
  if (d.menu != null) { s.compMenu = !!d.menu; return; }
  if (d.off) { s.pet = null; return; }
  if (d.size != null) { if (s.pet) s.pet = { ...s.pet, size: Math.round(Math.min(SIZE_MAX, Math.max(SIZE_MIN, (s.pet.size ?? 1) + Number(d.size))) * 100) / 100 }; return; }
  const k = d.k; if (!PETS[k]) return;
  if (s.purchases?.[petBuyable(k)] || ctx.self.isEditor) { s.pet = { k, size: s.pet?.size ?? 1 }; return; }
  ctx.proposePurchase(ctx.self, petBuyable(k));
}
function npcInput(ctx, d) {
  const s = ctx.self.state, now = ctx.now();
  if (d.close) { s.npcOpen = false; return; }
  if (d.kiss) return arinaKiss(ctx, now);
  if (d.open) { s.npcOpen = true; if (!!s.arinaLove !== arinaLoves(ctx)) s.arinaLove = arinaLoves(ctx); const g = arinaHello(ctx); if (g) s.npcLog = [...(s.npcLog ?? []), { w: "npc", t: g }].slice(-8); else if (!s.npcLog?.length) s.npcLog = [{ w: "npc", t: "О, привет, красавчик. Я Арина. Заскучала тут без компании, поболтаем?" }]; return; }
  const line = String(d.line ?? "").trim().slice(0, 200);
  if (!line || s.npcBusy) return;
  s.npcOpen = true; s.npcBusy = true;
  s.npcLog = [...(s.npcLog ?? []), { w: "me", t: line }].slice(-8);
  ctx.emit("npc:act", { act: "none", by: ctx.self.id }, { to: NPC_ID });
  ctx.job("llm:chat", { conversationId: `npc:${NPC_ID}:${ctx.self.userId ?? ctx.self.id}`, system: NPC_SYSTEM + arinaMemory(ctx), message: line, maxHistory: 16, model: "fast" }, "npcReply");
}
export function npcReply(ctx, r) {
  const s = ctx.self.state; s.npcBusy = false;
  if (!r?.ok) { s.npcLog = [...(s.npcLog ?? []), { w: "npc", t: "Ой, поезд прогрохотал, не расслышала. Повтори?" }].slice(-8); return; }
  let text = String(r.data?.text ?? "").trim(), act = "none";
  const m = text.match(/^\s*\[(\w+)\]\s*/); if (m) { act = m[1].toLowerCase(); text = text.slice(m[0].length); }
  if (!NPC_ACTS.includes(act)) act = "none";
  text = text.replace(/\[(\w+)\]/g, "").trim().slice(0, 300) || "…";
  s.npcLog = [...(s.npcLog ?? []), { w: "npc", t: text }].slice(-8);
  ctx.emit("npc:act", { act, by: ctx.self.id }, { to: NPC_ID });
  const n = ctx.getObject(NPC_ID); const f = n?.feetPosition;
  if (f) ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-soft-radio-chirp-short.mp3", position: { x: f.x, y: f.y + 1.6, z: f.z }, volume: 0.35 }, { audience: { player: ctx.self.id } });
}
// СКАМЕЙКИ (creator's ask, 2026-11-29): sit on a metro bench, the eye goes third-person like an emote; moving stands you up
const BENCH_REACH = 1.6; // her pick: a step from the seat
const SIT_OFFSET = [0, -0.36, 0.18]; // her pick, tuned by eye: hips onto the seat, back toward the backrest
function sitBench(ctx, id, now) {
  const s = ctx.self.state, b = ctx.getObject(id); if (!b) return;
  const bp = b.worldFeetPosition ?? b.feetPosition, me = ctx.self.feetPosition;
  // three seats a bench (creator: «несколько игроков по всей скамейке»): the free seat nearest where you stood
  const taken = new Set(ctx.place.players.filter((p) => p.id !== ctx.self.id && p.state?.emote?.k === "bench").map((p) => p.state.benchSeat));
  const arina = ctx.getObject(NPC_ID)?.state?.benchSeat; if (arina) taken.add(arina); // Арина's seat is taken too
  const free = [-0.72, 0, 0.72].map((o, i) => ({ o, key: `${id}:${i}` })).filter((t) => !taken.has(t.key))
    .sort((a, c) => Math.abs(a.o - (me.x - bp.x)) - Math.abs(c.o - (me.x - bp.x)));
  if (!free.length) return; // the bench is full
  const x = bp.x + free[0].o; s.benchSeat = free[0].key;
  // the capsule rests on the seat top and the drawn body is lowered onto the slats (creator: «сижу в воздухе»)
  ctx.self.feetPosition = { x, y: bp.y + 0.47, z: bp.z - 0.12 }; // the capsule rests on the seat top
  const mdl = ctx.self.model, mid = typeof mdl === "string" ? mdl : mdl?.id;
  if (mid && !s.benchModel) { s.benchModel = mdl; ctx.self.model = { ...(typeof mdl === "string" ? { id: mdl } : mdl), offset: SIT_OFFSET }; } // keeps forward: "+z" (dropping it turned the body round: «сижу задом наперёд») // the body drawn down onto the slats
  s.benchFrom = { x, y: bp.y + 0.02, z: bp.z - 0.62 };
  ctx.self.velocity = { x: 0, y: 0, z: 0 };
  ctx.self.yaw = 0; // the sitter faces -z, away from the bench's back
  s.emote = { k: "bench", until: 0 }; s.emoteMenu = false; s.turnTo = "none";
  ctx.self.anim.emote = { clip: "cdn/clip-sit-loop.glb", loop: "loop", weight: 6, blendIn: 0.35 };
  ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-wooden-bench-creak-sit-down.mp3", position: bp, volume: 0.6 });
}
function standBench(ctx) {
  const s = ctx.self.state;
  if (s.benchModel) ctx.self.model = s.benchModel;
  delete s.benchModel;
  if (s.benchFrom) ctx.self.feetPosition = s.benchFrom;
  delete s.benchFrom; delete s.benchSeat;
}
// НОЖ: a swing in the metro; whoever it meets in front of you gets shoved, nobody gets hurt
// ХОЛОДНОЕ ОРУЖИЕ в рейде (creator 2026-12-01): the blade from the ЗОЛОТОЕ ВООРУЖЕНИЕ; raiders and the scorpion; ЛЕДЯНОЙ АРБИТР may end them at once
const AFK_REST = 5000; // creator 2026-12-01 «после 5 секунд АФК нейтральная поза»: ms still and quiet before the calm stand
const BLADE_CLIP = { // the creator's animation pack (2026-12-01): Mixamo sword takes, imported onto Spawn's skeleton
  inward: { clip: "cdn/clip-stable-sword-inward-slash-549f02b9.glb", from: 0.8, speed: 1.6, ms: 820 },
  outward: { clip: "cdn/clip-stable-sword-outward-slash-91da94fa.glb", from: 0.3, speed: 1.9, ms: 720 },
  draw: { clip: "cdn/clip-withdrawing-sword-db112a26.glb", from: 0.15, speed: 1.6, ms: 780 },
  sheathe: { clip: "cdn/clip-sheathing-sword-83c720b9.glb", from: 0.4, speed: 1.8, ms: 680 },
};
const BLADE_SND = { swing: "cdn/moodboard-realistic-gritty/sfx-sword-swing-heavy-whoosh.mp3", hit: "cdn/moodboard-realistic-gritty/sfx-blade-slash-hit-flesh-and-armor.mp3", ice: "cdn/moodboard-realistic-gritty/sfx-ice-shatter-magic-freeze-burst.mp3" };
const ICE_FX = `fx
pop shard burst=24..32 life=.4..0.8 v=sdir()*(3..6)+up(1..2) size=.05..0.12 acc=grav()*.6 col=hdr(1.2,2.4,4) a=1>0 rot=spin(3) r=sprite(ember,add,velocity,.03)
pop mist burst=8 life=.8..1.3 v=sdir()*.8 size=.5..0.8 acc=drag(2)+buoy(.2) sz=$size*(.6>2) col=<.75,.9,1> a=0>.1:.5>.6:.2>0 r=sprite(smoke-puff,alpha)`;
// creator 2026-12-01 «эффект каждому из редких оружий»: the blade's own life while it is in the hand, riding it (blade local +y runs along the edge, scripts/gen/blade.js)
const BLADE_AURA = {
  thunder: `fx
pop arc rate=flick(9,.9)*?mobile:26|48 on=line(.7,0,1,0).c(.49) local life=.06..0.16 v=sdir()*(1.2..2.6) size=.012..0.022 col=hdr(2.6,2.8,5.5)>hdr(4,3.4,1.4) a=1>0 r=sprite(ember,add,velocity,.03)
pop spark rate=flick(4,.8)*?mobile:6|10 on=line(.7,0,1,0).c(.49) life=.25..0.5 v=sdir()*(.6..1.4) size=.01..0.018 acc=grav()*.3+drag(2) col=hdr(3,3,5)>hdr(3.5,2.6,.8) a=1>0 r=sprite(ember,add,velocity,.02)
pop glow n=1 at=point().c(.5) r=light(<.7,.8,1>,flick(16,.85)*2.2,2.5)`,
  ice: `fx
pop flake rate=?mobile:8|14 on=line(.22,0,1,0).c(.2) life=1.2..2 v=sdir()*(.08..0.2) size=.022..0.04 spin=-2..2 acc=grav()*.06+drag(1.6)+curl(.4)*.15 col=<.88,.96,1> a=0>.1:1>.75:1>0 sz=$size rot=$age*$spin r=sprite(snowflake,alpha)
pop frost rate=?mobile:5|9 on=line(.22,0,1,0).c(.2) local life=.4..0.8 v=sdir()*.03 size=.008..0.014 col=hdr(1.4,2.4,4)*flick(8,.6) a=0>.3:1>0 r=sprite(mote,add)
pop chill n=1 at=point().c(.2) r=light(<.55,.8,1>,.9,1.6)`,
  sun: `fx
pop flame rate=flick(.5,.2)*?mobile:22|40 on=box(.012,.06,.03).c(.11) life=.25..0.45 v=up(.35..0.7)+sdir()*.08 size=.03..0.06 acc=buoy(1.2)+curl(.6)*.4+drag(1.4) sz=$size*(.6>1:.4>.2) col=hdr(4.4,2.8,1)>.4:hdr(3,1.2,.25)>hdr(1.2,.3,.05) a=0>.15:.9>.7:.6>0 rot=spin(.4) r=sprite(flame-wisp,add)
pop ember rate=flick(6,.6)*?mobile:5|9 on=box(.012,.06,.03).c(.11) life=.4..0.9 v=up(.6..1.2)+sdir()*(.2..0.5) size=.008..0.016 acc=curl(.8)+drag(.6) col=hdr(5,2.6,.6) a=(1>0)*flick(12,.5) r=sprite(ember,add,velocity,.02)
pop heat n=1 at=point().c(.11) r=light(<1,.6,.25>,fire()*1.6,2)`,
};
function bladeSwing(ctx, input) {
  const s = ctx.self.state, m = g(ctx), now = ctx.now(), B = ROYALE.blades?.[s.mr?.blade]; if (!B || now < (m.bladeAt ?? 0)) return;
  m.bladeAt = now + Math.max(B.cd, 650); m.bladeSwing = now; m.bladeSide = !m.bladeSide;
  const SL = m.bladeSide ? BLADE_CLIP.inward : BLADE_CLIP.outward; // the creator's pack (2026-12-01): inward and outward slashes by turns, cut to their swing
  ctx.self.anim.blade = { clip: SL.clip, loop: "once", time: SL.from, speed: SL.speed, weight: 8, blend: "override", blendIn: 0.06 }; /* creator 2026-12-01 «атака багнутая»: the whole body swings (the pack's in-place takes), legs too */ m.bladeAnimEnd = now + SL.ms;
  const ray = getInputRay(ctx, input), me = ctx.self.feetPosition, fw = ray ? { x: ray.direction.x, z: ray.direction.z } : { x: 0, z: -1 }, fl = Math.hypot(fw.x, fw.z) || 1;
  let best = null, bd = Infinity;
  for (const r of ctx.query({ anyTags: ["bot", "boss"], center: me, radius: B.reach + (0 ) + 3 })) {
    if (r.state?.dead || (r.state?.hp ?? 1) <= 0 || (s.team && r.state?.team === s.team)) continue;
    const boss = r.tags?.includes("boss"), dx = r.feetPosition.x - me.x, dz = r.feetPosition.z - me.z, d = Math.max(0.01, Math.hypot(dx, dz) - (boss ? 2.2 : 0));
    if (d > B.reach || (dx * fw.x + dz * fw.z) / (Math.hypot(dx, dz) * fl) < 0.5) continue; if (d < bd) { bd = d; best = r; } }
  ctx.emit("playSound", { clip: BLADE_SND.swing, position: me, volume: 0.7, pitch: 0.9 + ctx.random() * 0.2 });
  if (!best) return;
  const t = ctx.getObject(best.id); if (!t) return;
  const boss = isBoss(t), at = { x: t.feetPosition.x, y: t.feetPosition.y + (boss ? 1.1 : 1.2), z: t.feetPosition.z }, dir = { x: fw.x / fl, y: 0, z: fw.z / fl };
  const exec = ctx.random() < (boss ? B.bossExecute ?? 0 : B.execute ?? 0);
  if (boss) bossHit(ctx, t, at, dir, exec ? 99999 : B.dmg, false);
  else { const was = t.state.hp ?? 100; t.state.hp = was; if (exec) t.state.hp = 0; else hurt(t, B.dmg, false); t.state.hitAt = now; t.state.hitDmg = Math.max(0, Math.round(was - Math.max(0, t.state.hp))); t.state.hitFrom = { x: me.x, z: me.z }; t.state.hitPow = pushOf(B.dmg);
    t.state.lastBy = { id: ctx.self.id, name: ctx.self.displayName ?? "Игрок", team: s.team, head: false, w: "knife" }; if (t.state.hp <= 0) { s.km = now; s.kills = (s.kills ?? 0) + 1; if (t.tags?.includes("player")) honorKill(ctx); } }
  s.hm = now;
  if (exec) { ctx.emit("fx", { position: at, script: ICE_FX }); ctx.emit("playSound", { clip: BLADE_SND.ice, position: at, volume: 1 }); ctx.emit("damageNumber", { position: { x: at.x, y: at.y + 0.6, z: at.z }, text: "ЛЕДЯНОЙ ПРИГОВОР", color: "#8fd0ff", crit: true }, { audience: { player: ctx.self.id } }); }
  else { ctx.emit("fx", { position: at, script: KNIFE_HIT }); ctx.emit("playSound", { clip: BLADE_SND.hit, position: at, volume: 0.85 }); }
  ctx.emit("squash", { target: t.id, axis: "y", intensity: 0.08, duration: 0.15 });
  ctx.emit("hitstop", { duration: exec ? 0.08 : 0.035 }, { audience: { player: ctx.self.id } });
}
// the blade in the right hand while the gun is put away in a raid (Spawn bone attachment); gone otherwise
function bladeHold(ctx, m, s) {
  const k = isRaid(ctx) && s.holstered && s.bladeOut && !s.dead && ROYALE.blades?.[s.mr?.blade] ? s.mr.blade : null; // creator 2026-12-01: only the МЕЧ button draws it
  const now = ctx.now();
  if (m.bladeAnimEnd && now >= m.bladeAnimEnd) { m.bladeAnimEnd = null; ctx.self.anim.blade = null; } // a slash, a draw or a sheathe ends and the hands fall back
  { // creator 2026-12-01 «нету анимации стойки с мечом»: blade in hand = its own stance; standing, the end of the draw held (sword ready); moving, the pack's run with sword
    const v = ctx.self.velocity ?? {}, sp = Math.hypot(v.x ?? 0, v.z ?? 0);
    const want = k && !s.prone && !m.bladeAnimEnd ? (sp > 1.2 ? "run" : "idle") : null;
    if (want !== (m.bladeStance ?? null)) { m.bladeStance = want;
      ctx.self.anim.bladeStance = want === "run" ? { clip: "cdn/clip-run-with-sword-44cd2dcd.glb", loop: "loop", speed: Math.min(1.3, sp / 4.5), weight: 5, blend: "override", blendIn: 0.15 }
        : want === "idle" ? { clip: "cdn/clip-sword-guard-upright-f0eefa32-loop.glb", loop: "loop", weight: 5, blend: "override", blendIn: 0.2 } /* her own take: the guard the slash starts from, breathing (art/sword-idle/build.py) */ : null; }
  }
  if (k === (m.bladeK ?? null)) return;
  { const B = ctx.self.bones; if (B && k) { const NB = { ...B }; for (const n of ["Spine", "Spine1", "Spine2", "Neck", "Head", "Hips", "RightHand", "LeftHand"]) delete NB[n]; ctx.self.bones = NB; } m.lookShown = null; } // blade in hand: the gun's look-bend and hand reaches let go, the pack's takes own the body; sheathed, the look-bend comes back
  if (!s.dead) { const T = k ? BLADE_CLIP.draw : BLADE_CLIP.sheathe; ctx.self.anim.blade = { clip: T.clip, loop: "once", time: T.from, speed: T.speed, weight: 4, blend: "override", blendIn: 0.08, mask: { from: "Spine" } }; m.bladeAnimEnd = now + T.ms; }
  if (m.bladeId && ctx.getObject(m.bladeId)) ctx.destroy(m.bladeId);
  m.bladeId = null; m.bladeK = k; if (!k) return;
  m.bladeId = ctx.spawn({ parent: ctx.self.id, attachment: { bone: "RightHand" }, feetPosition: HAND_BLADE.at, rotation: HAND_BLADE.rot, scope: "session", primitive: { kind: "scripted", script: "scripts/gen/blade.js", params: { kind: k } }, fx: BLADE_AURA[k] ? { script: BLADE_AURA[k] } : null });
}
// creator 2026-12-01 «чтобы холодное оружие показывалось сбоку на поясе»: the owned blade hangs on the left hip, grip forward, while it is not in the hand
const BELT = { x: 0.2, y: 0.12, z: 0.02, pitch: -141, yaw: 0, roll: -6 }; /* 2026-12-05 «поправь положение меча»: blade down the thigh, tip back */ // creator 2026-12-02 «меч должен быть с левого боку»: x mirrored to the left hip // her pick: Hips bone frame, blade down and back along the thigh
function beltBlade(ctx, m, s) {
  const k = (isRaid(ctx) || isHub(ctx)) && !s.dead && !m.bladeK && ROYALE.blades?.[s.mr?.blade] ? s.mr.blade : null;
  if (ctx.now() >= (m.beltScan ?? 0)) { m.beltScan = ctx.now() + 2000; for (const c of ctx.self.children ?? []) { const cid = String(c.id ?? c); if (!cid.includes("/object/")) continue; /* only runtime spawns can be a stray blade: worn armor, bag and guns skip the lookup */ const h = ctx.getObject(cid); if (h && h.id !== m.swordId && (h.id !== m.devBeltId || !inLobby(ctx)) && h.id !== m.beltId && h.primitive?.script === "scripts/gen/blade.js" && h.attachment?.bone === "Hips") ctx.destroy(h.id); } } // creator 2026-12-02 «убери торчащий меч»: a hip blade left from the bunker never rides into the metro; creator 2026-12-02 «на мне висит два меча»: a hip blade orphaned by a reload is swept while the worn one stays too
  if (k === (m.beltK ?? null) && (!k || (m.beltId && ctx.getObject(m.beltId)))) return;
  if (m.beltId && ctx.getObject(m.beltId)) ctx.destroy(m.beltId);
  m.beltId = null; m.beltK = k; if (!k) return;
  m.beltId = ctx.spawn({ parent: ctx.self.id, attachment: { bone: "Hips" }, feetPosition: { x: BELT.x, y: BELT.y, z: BELT.z }, rotation: { pitch: BELT.pitch, yaw: BELT.yaw, roll: BELT.roll }, scope: "session", primitive: { kind: "scripted", script: "scripts/gen/blade.js", params: { kind: k } } });
}
function knifeSwing(ctx, input) {
  const s = ctx.self.state, m = g(ctx), now = ctx.now();
  if (now < (m.knifeAt ?? 0)) return;
  m.knifeAt = now + KNIFE.cooldownMs; m.knifeSwing = now; m.knifeSide = !m.knifeSide;
  if (isDevP(ctx) && inLobby(ctx)) { const SL = m.knifeSide ? BLADE_CLIP.inward : BLADE_CLIP.outward; ctx.self.anim.devStance = null; m.devStance = null; ctx.self.anim.devSword = { clip: SL.clip, loop: "once", time: SL.from, speed: SL.speed, weight: 8, blend: "override", blendIn: 0.06 }; m.devAnimEnd = now + SL.ms; m.knifeAt = now + Math.max(KNIFE.cooldownMs, 650); ctx.emit("playSound", { clip: BLADE_SND.swing, position: ctx.self.feetPosition, volume: 0.8, pitch: 0.9 + ctx.random() * 0.2 }); } // МЕЧ РАЗРАБОТЧИКА: the sword's own slashes, inward and outward by turns
  else ctx.self.anim.knife = { clip: "cdn/clip-attack.glb", weight: 3, mask: { from: "Spine" }, loop: false };
  const ray = getInputRay(ctx, input), me = ctx.self.feetPosition;
  const fw = ray ? { x: ray.direction.x, z: ray.direction.z } : { x: 0, z: -1 }, fl = Math.hypot(fw.x, fw.z) || 1;
  let best = null, bd = Infinity;
  for (const r of ctx.query({ tags: ["player"], center: me, radius: KNIFE.reach })) {
    if (r.id === ctx.self.id || !r.feetPosition) continue;
    const dx = r.feetPosition.x - me.x, dz = r.feetPosition.z - me.z, d = Math.hypot(dx, dz) || 0.01;
    if ((dx * fw.x + dz * fw.z) / (d * fl) < KNIFE.cone) continue;
    if (d < bd) { bd = d; best = r; }
  }
  if (!best) { ctx.emit("playSound", { clip: KNIFE_SND.swing, position: me, volume: 0.6, pitch: 0.95 + ctx.random() * 0.1 }); return; }
  const t = ctx.getObject(best.id); if (!t) return;
  t.state.stab = { at: now, from: { x: me.x, z: me.z }, by: ctx.self.displayName ?? "Игрок" };
  if (ctx.place.state?.adminOnly === "knife" && !inLobby(ctx) && t.state.team !== s.team && !t.state.dead) { const was = t.state.hp ?? 100; hurt(t, 55, false); t.state.lastBy = { id: ctx.self.id, name: ctx.self.displayName ?? "Игрок", team: s.team, head: false, w: "knife" }; t.state.hitAt = now; t.state.hitDmg = Math.max(0, Math.round(was - Math.max(0, t.state.hp))); if (t.state.hp <= 0) scoreKill(ctx, s, g(ctx), now, "нож"); } // РАУНД НА НОЖАХ: два удара
  s.stabs = (s.stabs ?? 0) + 1; s.hm = now;
  const at = { x: t.feetPosition.x, y: t.feetPosition.y + 1.2, z: t.feetPosition.z };
  ctx.emit("fx", { position: at, script: KNIFE_HIT });
  ctx.emit("playSound", { clip: KNIFE_SND.hit, position: at, volume: 0.8 });
  ctx.emit("playSound", { clip: KNIFE_SND.swing, position: me, volume: 0.5 });
  ctx.emit("squash", { target: t.id, axis: "y", intensity: 0.08, duration: 0.15 });
  ctx.emit("hitstop", { duration: 0.03 }, { audience: { player: ctx.self.id } });
  daily(ctx, "knife");
}
// НОЖ СЗАДИ (#15): close behind an enemy, one press of ИСПОЛЬЗОВАТЬ kills. Combat places only (the metro knife stays harmless)
function foes(ctx, s, f, r) { // enemy fighters within r: players and bots of the other team, alive
  const out = [];
  for (const p of ctx.place.players ?? []) if (p.id !== ctx.self.id && p.feetPosition && !p.state?.dead && p.state?.team && p.state.team !== s.team && Math.hypot(p.feetPosition.x - f.x, p.feetPosition.z - f.z) < r) out.push(p);
  for (const q of ctx.query({ tags: ["bot"], center: f, radius: r + 0.5 })) if (!q.state?.dead && q.state?.team && q.state.team !== s.team) { const b = ctx.getObject(q.id); if (b && Math.hypot(b.feetPosition.x - f.x, b.feetPosition.z - f.z) < r) out.push(b); }
  return out;
}
function behindOf(ctx, s) { // the nearest enemy whose back is to me, within reach
  const B = C.backstab, f = ctx.self.feetPosition; let best = null, bd = Infinity;
  for (const t of foes(ctx, s, f, B.reach)) {
    const cy = t.camera?.rotation?.yaw, fw = typeof cy === "number" ? { x: -Math.sin(cy * Math.PI / 180), z: -Math.cos(cy * Math.PI / 180) } : rotate(t.rotation ?? { yaw: 0 }, { x: 0, y: 0, z: -1 });
    const dx = f.x - t.feetPosition.x, dz = f.z - t.feetPosition.z, d = Math.hypot(dx, dz) || 0.01, fl = Math.hypot(fw.x, fw.z) || 1;
    if ((dx * fw.x + dz * fw.z) / (d * fl) > B.behindCos) continue;
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}
function scoreKill(ctx, s, m, now, why) { // the bookkeeping of a kill that is not a bullet's
  s.km = now; s.kills = (s.kills ?? 0) + 1; s.streak = (s.streak ?? 0) + 1;
  if (!String(ctx.place.mintedFrom ?? ctx.place.id ?? "").startsWith("range")) m.wkK = (m.wkK ?? 0) + 1;
  if (kit(ctx)) pay(s, SHOP.killReward);
  ggUp(ctx); gainXp(ctx, XP.kill, why); daily(ctx, "kill");
}
function backstab(ctx) {
  const s = ctx.self.state, m = g(ctx), now = ctx.now();
  if (now < (m.stabAt ?? 0)) return false;
  const t = behindOf(ctx, s); if (!t) return false;
  m.stabAt = now + C.backstab.showMs; m.stabShow = now + C.backstab.showMs; m.knifeSwing = now;
  ctx.self.anim.knife = { clip: "cdn/clip-attack.glb", weight: 3, mask: { from: "Spine" }, loop: false };
  const me = ctx.self.feetPosition, was = t.state.hp ?? 100;
  t.state.hp = was - 999; t.state.hitAt = now; t.state.hitDmg = Math.round(was); t.state.hitFrom = { x: me.x, z: me.z }; t.state.hitPow = pushOf(30);
  t.state.lastBy = { id: ctx.self.id, name: ctx.self.displayName ?? "Игрок", team: s.team, head: false, w: "knife" };
  s.hm = now; scoreKill(ctx, s, m, now, "нож сзади"); s.stabTarget = null;
  const at = { x: t.feetPosition.x, y: t.feetPosition.y + 1.2, z: t.feetPosition.z };
  ctx.emit("fx", { position: at, script: KNIFE_HIT });
  ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-knife-stab-takedown.mp3", position: at, volume: 1, maxDistance: 30 });
  ctx.emit("hitstop", { duration: 0.08 }, { audience: { player: ctx.self.id } });
  ctx.emit("squash", { target: t.id, axis: "y", intensity: 0.1, duration: 0.2 });
  return true;
}
// МИНОМЁТ (#16): the mark that a 3-kill streak turns into four shells. Run from my own machine; teammates untouched
const MORTAR_BOOM = `fx
pop flash burst=1 life=.2 size=9 col=hdr(8,5,2) a=1>0 sz=$size*(.5>1.3) r=sprite(soft-disc,add)
pop fire burst=?mobile:18|30 on=sphere(.4) life=.35..0.8 v=sdir()*(3..7)+up(3) size=.6..1.2 acc=drag(3)+buoy(1.4) col=hdr(5,2.4,.6)>.4:hdr(2,.6,.1)>hdr(.3,.1,.05) a=1>.6:.8>0 sz=$size*(.6>1.7) rot=spin(.5) r=sprite(flame-wisp,add)
pop dirt burst=?mobile:16|26 on=disc(.6) life=.8..1.5 v=up(6..10)+sdir()*(2..4) size=.06..0.14 spin=-9..9 acc=grav() col=<.24,.2,.16> a=1 rot=$age*$spin floor=die r=sprite(stalk,alpha,velocity,.05)
pop smoke burst=?mobile:10|16 on=sphere(.7) life=2..3.5 v=sdir()*(1.5..3)+up(2.5) size=1.6..2.6 acc=drag(1.5)+buoy(.5) col=<.2,.18,.16> a=0>.1:.7>.6:.45>0 sz=$size*(.6>2.2) rot=spin(.2) r=sprite(smoke-puff,alpha)
pop light burst=1 life=.4 r=light(<1,.55,.2>,140*(1>0),16)`;
const MORTAR_SND = { whistle: "cdn/moodboard-realistic-gritty/sfx-mortar-shell-incoming-whistle.mp3", boom: "cdn/moodboard-realistic-gritty/sfx-frag-grenade-explosion-close-heavy.mp3" };
function mortarTick(ctx, s, m, now) {
  const st = m.strike; if (!st) return; const M = C.mortar;
  for (const sh of st.shells) {
    if (!sh.wh && now >= sh.at - M.whistleMs) { sh.wh = true; ctx.emit("playSound", { clip: MORTAR_SND.whistle, position: { x: sh.x, y: st.y + 6, z: sh.z }, volume: 0.9, maxDistance: 120 }); }
    if (!sh.hit && now >= sh.at) { sh.hit = true; shell(ctx, s, m, now, { x: sh.x, y: (ctx.place.terrain?.heightAt?.(sh.x, sh.z) ?? st.y), z: sh.z }); }
  }
  if (st.shells.every((x) => x.hit)) m.strike = null;
}
function shell(ctx, s, m, now, at) {
  const M = C.mortar, R = M.radius;
  ctx.emit("fx", { position: { x: at.x, y: at.y + 0.2, z: at.z }, script: MORTAR_BOOM });
  ctx.emit("playSound", { clip: MORTAR_SND.boom, position: at, volume: 1, maxDistance: 150 });
  ctx.emit("screenShake", { intensity: 0.7, duration: 0.5 }, { audience: { nearby: at, radius: M.shakeR } });
  const by = { id: ctx.self.id, name: `${ctx.self.displayName ?? "Игрок"} · МИНОМЁТ`, team: s.team, head: false, w: "mortar" };
  for (const t of foes(ctx, s, at, R)) { // enemies only: friendly fire off, and never myself
    const r = Math.hypot(t.feetPosition.x - at.x, (t.feetPosition.y + 0.9) - at.y, t.feetPosition.z - at.z); if (r >= R) continue;
    const dmg = Math.round(M.dmg * (1 - r / R)); if (dmg <= 0) continue;
    const was = t.state.hp ?? 100; t.state.hp = was - dmg; t.state.lastBy = by; t.state.hitAt = now; t.state.hitDmg = Math.min(was, dmg); t.state.hitFrom = { x: at.x, z: at.z }; t.state.hitPow = pushOf(dmg);
    if (was > 0 && t.state.hp <= 0) scoreKill(ctx, s, m, now, "миномёт");
  }
}
function callMortar(ctx, s, m, at) {
  const M = C.mortar, now = ctx.now(), shells = [];
  for (let i = 0; i < M.shells; i++) { const a = ctx.random() * 6.283, r = Math.sqrt(ctx.random()) * M.spread; shells.push({ at: now + M.delayMs + i * M.everyMs, x: at.x + Math.cos(a) * r, z: at.z + Math.sin(a) * r }); }
  m.strike = { y: at.y, shells }; s.mortar = false; s.mortarCall = { at: now, x: Math.round(at.x), z: Math.round(at.z) };
  ctx.emit("playSound", { clip: MARK_SND, position: ctx.self.feetPosition, volume: 0.9, pitch: 0.7 }, { audience: { player: ctx.self.id } });
}
// МЕЧ РАЗРАБОТЧИКА (creator 2026-12-02 «замени только мне вместо ножа на этот меч»): in the metro tenebris_1 holds the Грозовой вершитель in the right hand instead of the knife; a harmless shove as the knife, nobody else
const isDevP = (ctx) => ctx.self.userId === "pa_9de45b835f50d39793df38dc9b01b2e4" && !ctx.self.tags?.includes?.("helper");
const HAND_BLADE = { at: { x: -0.03, y: 0.05, z: 0.01 }, rot: { pitch: -115, yaw: 0, roll: 0 } }; /* 2026-12-05 «в руке тоже поправь»: seated in the fist, blade up and forward (tuned live on his body) */ // creator 2026-12-02 «переверни меч в руке»: pitch -90 → 90, the edge up out of the fist (metro and raid alike)
const DEV_BELT = { at: { x: 0.2, y: 0.12, z: 0.02 }, rot: { pitch: -141, yaw: 0, roll: -6 } }; /* 2026-12-05: same hang as the bunker */ // creator 2026-12-02: left hip // her pick: the bunker's BELT turned 180° so the blade hangs down the thigh, grip up at the hip
function lobbySword(ctx, m, s) {
  const want = isDevP(ctx) && inLobby(ctx) && !s.knifeOff && !s.emote && !s.tir && !s.dead, now = ctx.now();
  // creator 2026-12-02 «я его не доставал а он у меня в руке»: a sword spawned before a reload lost its handle and stayed in the hand; every orphan goes
  if (now >= (m.swordScan ?? 0)) { m.swordScan = now + 1000; for (const c of ctx.self.children ?? []) { const cid = String(c.id ?? c); if (!cid.includes("/object/")) continue; /* only runtime spawns can be a stray blade: worn armor, bag and guns skip the lookup */ const h = ctx.getObject(cid); if (h && h.id !== m.swordId && h.id !== m.bladeId && h.primitive?.script === "scripts/gen/blade.js" && h.attachment?.bone === "RightHand") ctx.destroy(h.id); } }
  if (m.devAnimEnd && now >= m.devAnimEnd) { m.devAnimEnd = null; ctx.self.anim.devSword = null; }
  { // creator 2026-12-02 «чтобы меч был у меня сбоку на поясе»: put away, the sword hangs on the left hip (the bunker's belt spot), shown once the sheathe ends
    const belt = isDevP(ctx) && inLobby(ctx) && !want && !s.dead && !m.devAnimEnd, has = m.devBeltId && ctx.getObject(m.devBeltId);
    if (belt && !has) { m.devBeltId = ctx.spawn({ parent: ctx.self.id, attachment: { bone: "Hips" }, feetPosition: DEV_BELT.at, rotation: DEV_BELT.rot, scope: "session", primitive: { kind: "scripted", script: "scripts/gen/blade.js", params: { kind: "thunder" } } }); m.devBeltRot = DEV_BELT.rot.pitch; }
    else if (!belt && has) { ctx.destroy(m.devBeltId); m.devBeltId = null; }
    else if (has && m.devBeltRot !== DEV_BELT.rot.pitch) { const b = ctx.getObject(m.devBeltId); b.feetPosition = DEV_BELT.at; b.rotation = DEV_BELT.rot; m.devBeltRot = DEV_BELT.rot.pitch; }
  }
  { // creator 2026-12-02 «используй анимации ходьбы и атаки с этим мечом»: guard standing, the sword run moving (slowed to a walk), the pack's slashes on a press
    const v = ctx.self.velocity ?? {}, sp = Math.hypot(v.x ?? 0, v.z ?? 0), st = want && !m.devAnimEnd ? (sp > 0.6 ? "move" : "idle") : null, spd = st === "move" ? Math.max(0.55, Math.min(1.3, sp / 4.5)) : 0;
    if (st !== (m.devStance ?? null) || (st === "move" && Math.abs(spd - (m.devSpd ?? 0)) > 0.15)) { m.devStance = st; m.devSpd = spd;
      ctx.self.anim.devStance = st === "move" ? { clip: "cdn/clip-run-with-sword-44cd2dcd.glb", loop: "loop", speed: spd, weight: 5, blend: "override", blendIn: 0.15 }
        : st === "idle" ? { clip: "cdn/clip-sword-guard-upright-f0eefa32-loop.glb", loop: "loop", weight: 5, blend: "override", blendIn: 0.2 } : null; }
  }
  if (want && m.swordId && ctx.getObject(m.swordId)) { if (m.swordRot !== HAND_BLADE.rot.pitch) { const sw = ctx.getObject(m.swordId); sw.rotation = HAND_BLADE.rot; m.swordRot = HAND_BLADE.rot.pitch; } return; } // a sword already in the hand takes the new grip too
  if (!want) { if (m.swordId) { if (ctx.getObject(m.swordId)) ctx.destroy(m.swordId); m.swordId = null; if (!s.dead && isDevP(ctx) && inLobby(ctx)) { const T = BLADE_CLIP.sheathe; ctx.self.anim.devSword = { clip: T.clip, loop: "once", time: T.from, speed: T.speed, weight: 4, blend: "override", blendIn: 0.08, mask: { from: "Spine" } }; m.devAnimEnd = now + T.ms; } } return; }
  m.swordId = ctx.spawn({ parent: ctx.self.id, attachment: { bone: "RightHand" }, feetPosition: HAND_BLADE.at, rotation: HAND_BLADE.rot, scope: "session", primitive: { kind: "scripted", script: "scripts/gen/blade.js", params: { kind: "thunder" } }, fx: BLADE_AURA.thunder ? { script: BLADE_AURA.thunder } : null });
  { const T = BLADE_CLIP.draw; ctx.self.anim.devSword = { clip: T.clip, loop: "once", time: T.from, speed: T.speed, weight: 4, blend: "override", blendIn: 0.08, mask: { from: "Spine" } }; m.devAnimEnd = now + T.ms; m.devStance = null; ctx.self.anim.devStance = null; }
}
// the knife in your eye, the metro alone: blade, guard, grip; it slashes across on each swing
function knifeView(ctx, m, now) {
  if (!m.knifeId || !ctx.getObject(m.knifeId)) {
    const L = { audience: "local", scope: "session", interpolation: null, castShadow: false };
    m.knifeId = ctx.spawn({ ...L, feetPosition: { attach: "camera", x: 0.2, y: -0.22, depth: 0.42, fov: 52 } });
    if (isDevP(ctx)) { ctx.spawn({ ...L, parent: m.knifeId, feetPosition: { x: 0, y: -0.02, z: 0 }, scale: 0.6, primitive: { kind: "scripted", script: "scripts/gen/blade.js", params: { kind: "thunder" } } }); ctx.spawn({ ...L, parent: m.knifeId, feetPosition: { x: 0.03, y: -0.04, z: 0.12 }, rotation: R_ARM.rot, model: R_ARM.model }); } else {
    ctx.spawn({ ...L, parent: m.knifeId, feetPosition: { x: 0, y: -0.06, z: 0 }, primitive: { kind: "cylinder", radiusTop: 0.015, radiusBottom: 0.018, height: 0.11, radialSegments: 10 }, material: { color: "#1c1d1a", roughness: 0.85 } });
    ctx.spawn({ ...L, parent: m.knifeId, feetPosition: { x: 0, y: 0.05, z: 0 }, primitive: { kind: "box", width: 0.055, height: 0.01, depth: 0.026 }, material: { color: "#3a3b38", metalness: 0.8, roughness: 0.4 } });
    ctx.spawn({ ...L, parent: m.knifeId, feetPosition: { x: 0, y: 0.06, z: 0 }, primitive: { kind: "box", width: 0.03, height: 0.13, depth: 0.005 }, material: { color: "#b8bcc0", metalness: 0.95, roughness: 0.25 } });
    ctx.spawn({ ...L, parent: m.knifeId, feetPosition: { x: 0, y: 0.19, z: 0 }, rotation: { yaw: 45 }, primitive: { kind: "cone", radius: 0.021, height: 0.05, radialSegments: 4 }, scale: { x: 1, y: 1, z: 0.17 }, material: { color: "#b8bcc0", metalness: 0.95, roughness: 0.25 } });
    ctx.spawn({ ...L, parent: m.knifeId, feetPosition: { x: 0.03, y: -0.04, z: 0.12 }, rotation: R_ARM.rot, model: R_ARM.model }); }
  }
  const k = ctx.getObject(m.knifeId); if (!k) return;
  const u = m.knifeSwing ? (now - m.knifeSwing) / 300 : 9, side = m.knifeSide ? 1 : -1;
  const sw = u < 1 ? Math.sin(u * Math.PI) : 0, br = Math.sin(now / 700) * 0.004;
  if (now < (m.stabShow ?? 0)) { // НОЖ СЗАДИ: raise, drive the blade forward and down, hold, pull it out
    const v = 1 - (m.stabShow - now) / C.backstab.showMs, up = Math.min(1, v / 0.25), th = v < 0.25 ? 0 : v < 0.45 ? (v - 0.25) / 0.2 : v < 0.7 ? 1 : Math.max(0, 1 - (v - 0.7) / 0.3);
    k.feetPosition = { attach: "camera", x: 0.12 - 0.06 * th, y: -0.22 + 0.1 * up - 0.08 * th, depth: 0.36 + 0.22 * th, fov: 52 };
    k.rotation = { yaw: 10, pitch: 35 - 120 * up + 20 * th, roll: -15 }; return;
  }
  k.feetPosition = { attach: "camera", x: 0.2 - 0.22 * sw * side, y: -0.22 + 0.06 * sw + br, depth: 0.42 - 0.08 * sw, fov: 52 };
  k.rotation = { yaw: 15 + 60 * sw * side, pitch: 35 - 50 * sw, roll: -20 - 40 * sw * side };
}
const HIP = { x: 0.115, y: -0.225, depth: 0.47 }, HIP_ROT = { yaw: 0, pitch: 3, roll: 0 }, ADS = { x: 0.0039, y: -0.2282, depth: 0.25 }, ADS_ROT = { yaw: 0, pitch: 1.12 } // solved from the M4 mesh: rear ring (−0.0039, 0.2311, +0.1442) and front post tip (−0.0039, 0.2231, −0.2638) from the stand point; pitch 1.12° lays that line on the eye axis // the M4 stands on its grip bottom: rear aperture 0.22 up, 0.14 behind the origin;
const g = (ctx) => (ctx.self.session.fps ??= { kick: 0, kickV: 0, swayX: 0, swayY: 0, pullX: 0, pullY: 0, ads: 0, adsOn: false, rel: 0 });
const lerp = (a, b, t) => a + (b - a) * t;
// the M4 in rigged arms (art/fp-arms-rig/build.py): one skinned file, clips idle / reload / inspect; offset puts its gun where the old M4 drew
const FP = { // each weapon in the creator's camo arms (art/fp-arms-rig, one config per gun): clips idle / reload / inspect
  // m4, ksvk: creator 2026-11-30 swapped in CS2 M4A4 and AWP; their old rigged arms held the old guns, so these two take the plain arms
  ak74: { id: "/cdn/value.20418c9b37fe89f77fd873b7a8c7fae1bbb825bf53781bd71b92841192c63326.glb", offset: [0, -0.917, 0] },
  mp5: { id: "/cdn/value.2f5964fee716fd6c2b9428e59dc488a20abf6212160e9e2d4634776971fc6321.glb", offset: [0, -0.923, 0] },
  saiga: { id: "/cdn/value.49deebdc496a06d023825625d5e3d53a8e89568d6fc4365c7f8fdb183a1ed9d2.glb", offset: [0, -0.917, 0] },
  pm: { id: "/cdn/value.d62d72a81a081a3143db717ebdaef7410ef93ecc9ba36f5f90c7a46043db61e4.glb", offset: [0, -0.9358, 0] },
  glock: { id: "/cdn/value.0b9e49be83c99ef22569a06368ae5b13c58368908c038d028a9f900594ff7c0a.glb", offset: [0, -0.9358, 0] },
  pkm: { id: "/cdn/value.8b8c86f1116bd3fc844ba980673d69d7971720efada4d8cd0efc587110ce49d8.glb", offset: [0, -0.818, 0] }, // ПКМ (art/fp-arms-rig/cfg_pkm.py): left hand works the box, racks the handle, 4.5 s
  obrez: { id: "/cdn/value.c6cccdd323db7208449d9d3e512f227bce6a46690ea7e306a2084aee20223bc8.glb", offset: [0, -0.911, 0] }, // ОБРЕЗ (art/fp-arms-rig/cfg_obrez.py): break-open reload, 2.4 s
  // // КСВК 12.7 (art/fp-arms-rig/cfg_ksvk.py): bullpup, box behind the grip, 3.8 s
  sniper: { id: "/cdn/value.15a4b8636d45ed83db20100dbb57a20bdc5fd8424400ddc4d87cac8073050337.glb", offset: [0.004, -0.718, 0.0806] }, // its bolt is a bone: the "bolt" clip runs it after each shot
};
const INSPECT_MS = { pm: 2800, glock: 2800 };
const R_ARM = { model: "/cdn/value.089517bf1831c4c03f5605b5ad30f959ac1ff5b7ea6adf02ae7f8665a1105f60.glb", at: { x: 0.036, y: -0.09, z: 0.185 }, rot: { yaw: 15, pitch: 18, roll: 0 } };
const L_ARM = { model: "/cdn/value.7f077292db79768b9b8d20e98b5be2b27d0059e3f1714b625643f2421e369f17.glb", at: { x: -0.035, y: -0.015, z: -0.19 }, rot: { yaw: -30, pitch: 40, roll: -10 } };
// the creator's sniper rifle (art/sniper/build.py), 1.2 m like a Mosin, the bolt its own piece. Frame: its feet = bottom centre;
// wrist of the stock (0.004, 0.075, 0.25), scope line y 0.2167 x -0.0034, bolt seat (0.0092, 0.1138, 0.1206), muzzle (0, 0.168, -0.6)
const SN = { model: "/cdn/value.961fc27b06058497d6a87382b3bafab21aba026561f2f7693403bf3ba6d29e7c.glb", bolt: "/cdn/value.40c7eaa1398069767c34d67145385718c94c2f434ab07e430f2c4bd257262a91.glb",
  BOLT: { x: 0.0092, y: 0.1138, z: 0.1206 }, HIP: { x: 0.17, y: -0.285, depth: 0.52 }, ADS: { x: 0.0034, y: -0.2167, depth: 0.5 },
  R: { x: 0.043, y: -0.06, z: 0.37 }, L: { x: -0.028, y: 0.0, z: -0.1 }, HANDLE: { x: 0.03, y: 0.06, z: -0.13 } };
const CZ_MUSIC = "/cdn/value.9c4ad2574ebb14768cd03a68921d32ae2b4ab1ea6d6a660e361225eaeb26d96c.mp3"; // the creator's Metro theme, cut from his video
const MENU_MUSIC = "cdn/moodboard-realistic-gritty/music-tense-dark-military-cinematic-slow-drums-strings-and-distant-radio-static-title-menu-60-seconds-loop.mp3";
// the menu stage: a platform high over the compound, one soldier under a spotlight, a camera on him (creator's ask)
const STAGE = { x: 0, y: 70, z: 0 };
// each map's weather, hidden behind the menu (online ids and their offline "-s" copies)
const MENU_HIDE = ["storm-rain", "village-leaves", "depo-snow", "port-rain"].flatMap((id) => [id, id + "-s"]);
// the menu pose: the carbine at low ready across the body, grip at the right hip, muzzle angled down to his left (her numbers)
const MENU_GUN = { at: { x: 0.08, y: 1.08, z: -0.26 }, rot: { yaw: 58, pitch: 6, roll: -5 } };
const MENU_CURL = {}; for (const sd of ["Left", "Right"]) for (const f of ["Index", "Middle", "Ring", "Pinky"]) for (const j of [1, 2, 3]) MENU_CURL[sd + "Hand" + f + j] = { pitch: 70 };
const menuBones = (id) => ({ ...MENU_CURL,
  RightHand: { reach: { to: { object: id + "/gun", offset: { x: 0.01, y: 0.1, z: 0.05 } } } }, // on the pistol grip (the gun stands on its grip bottom)
  LeftHand: { reach: { to: { object: id + "/gun", offset: { x: -0.02, y: 0.1, z: -0.22 } } } } }); // under the handguard
// the abandoned metro behind him: platform, track pit, a dead carriage, tiled wall, columns, mostly-dead lamps. Local to this screen
const TILE = "cdn/texture-dirty-cracked-white-subway-wall-tiles.png", CONC = "cdn/texture-cracked-stained-concrete-floor.png";
function metro(ctx, L, S) {
  const y0 = S.y - 0.3, b = (x, y, z, w, h, d, mat, extra = {}) => ctx.spawn({ ...L, feetPosition: { x: S.x + x, y: y0 + y, z: S.z + z }, primitive: { kind: "box", width: w, height: h, depth: d }, material: mat, castShadow: false, ...extra });
  const conc = { texture: CONC, wrap: "repeat", repeat: [0.35, 0.35], color: "oklch(0.36 0.01 80)", roughness: 0.95 };
  const tile = { texture: TILE, wrap: "repeat", repeat: [0.5, 0.5], color: "oklch(0.4 0.02 120)", roughness: 0.6 }; // grimed down: the station sits in half-dark (creator: "мрачным")
  const dark = { color: "oklch(0.2 0.01 250)", roughness: 0.9 };
  const ids = [
    b(0, -0.3, 1.5, 26, 0.3, 11, conc),                       // the platform
    b(0, -0.3, -0.15, 26, 0.32, 0.35, { color: "oklch(0.55 0.1 85)", roughness: 0.7 }), // its worn yellow edge
    b(0, -1.5, -2.8, 26, 0.2, 5, { color: "oklch(0.18 0.01 60)", roughness: 1 }),   // the track bed
    b(0, -1.3, -2.1, 26, 0.12, 0.08, { color: "oklch(0.42 0.04 50)", metalness: 0.7, roughness: 0.5 }), // rails
    b(0, -1.3, -3.6, 26, 0.12, 0.08, { color: "oklch(0.42 0.04 50)", metalness: 0.7, roughness: 0.5 }),
    b(0, -1.5, -5.6, 26, 7, 0.4, tile),                         // the far wall
    b(-13, -0.3, 0, 0.4, 7, 16, tile), b(13, -0.3, 0, 0.4, 7, 16, tile), b(0, -0.3, 7, 26, 7, 0.4, tile),
    b(0, 5.2, 0, 26, 0.5, 16, { ...conc, color: "oklch(0.4 0.01 80)" }), // the vault
    b(-4.5, 0, 2, 0.7, 5.2, 0.7, tile), b(4.5, 0, 2, 0.7, 5.2, 0.7, tile), b(-9.5, 0, 2, 0.7, 5.2, 0.7, tile), // columns
    // the dead carriage in the pit, off to his left: body, a band of dark windows, a door left open
    b(5.5, -1.3, -2.85, 9, 3.1, 2.7, { color: "oklch(0.42 0.06 160)", roughness: 0.8, metalness: 0.3 }),
    b(5.5, 0.5, -1.48, 8.4, 0.9, 0.05, dark),
    b(2.2, -0.9, -1.47, 1.1, 2.1, 0.05, { color: "oklch(0.1 0 0)" }),
    // the station name on the far wall
    ctx.spawn({ ...L, feetPosition: { x: S.x - 2.5, y: y0 + 2.6, z: S.z - 5.38 }, primitive: { kind: "box", width: 3.6, height: 0.7, depth: 0.05 }, material: { color: "oklch(0.3 0.02 250)" },
      ui: '<div face="back" class="w-full h-full flex items-center justify-center" style="font-weight:800;letter-spacing:0.2em;font-size:300px;color:#8a8474">ТИШИНА</div>' }),
    // debris: a toppled bench, a crate, rubble
    b(-3, 0, 4.2, 1.8, 0.45, 0.5, { color: "oklch(0.35 0.05 50)", roughness: 0.9 }, { rotation: { yaw: 25, roll: 12 } }),
    b(-6.5, 0, 0.8, 0.8, 0.8, 0.8, { color: "oklch(0.4 0.05 70)", roughness: 1 }, { rotation: { yaw: 35 } }),
    b(3.2, 0, 1.4, 0.6, 0.25, 0.5, conc, { rotation: { yaw: 70, pitch: 8 } }),
  ];
  // the lamps: a row of tubes, most dead; two still glow a sick green and light the wall
  for (let i = 0; i < 6; i++) { const lit = i === 1 || i === 4; ids.push(b(-11 + i * 4.4, 5.05, -0.5, 1.4, 0.08, 0.15, lit ? { color: "#d8ffe0", emissive: "#b8ffd0", emissiveIntensity: 3 } : { color: "oklch(0.3 0 0)" })); }
  ids.push(ctx.spawn({ ...L, feetPosition: { x: S.x - 6.6, y: y0 + 4.7, z: S.z - 0.5 }, light: { kind: "point", color: "#9fe8b8", intensity: 0.9, distance: 8 } }));
  // the far tube flickers, dying (an fx light: no script ticking)
  ids.push(ctx.spawn({ ...L, feetPosition: { x: S.x + 6.6, y: y0 + 4.7, z: S.z - 0.5 }, fx: { script: `fx
pop tube n=1 life=1e9 g=flick(7,.85)*flick(.6,.7) r=light(<.62,1,.75>,$g*1.6,8)` } }));
  ids.push(...metroDeep(ctx, L, S, b, conc, tile, dark));
  ids.push(...metroBack(ctx, L, S, b, conc, tile, dark));
  ids.push(ctx.spawn({ ...L, feetPosition: { x: S.x, y: y0 + 0.2, z: S.z }, fx: { script: `fx
pop dust n=?mobile:25|50 on=box(6,3,4).c(1.5) life=4..8 v=sdir()*.03 size=.01..0.025 acc=curl(.1)*.05 col=<.9,.95,.85> a=0>.2:.5>.8:.5>0 r=sprite(soft-disc,add)` } }));
  return ids;
}
// more of the dead station (creator: "больше интерьера… мрачным"): pipes and cables under the vault, a hanging lamp,
// puddles, a sandbag barricade, a burning drum (the one warm light), a stretcher, scattered crates, torn posters, a gas mask
function metroDeep(ctx, L, S, b, conc, tile, dark) {
  const y0 = S.y - 0.3, rust = { color: "oklch(0.34 0.05 45)", roughness: 0.75, metalness: 0.6 }, black = { color: "oklch(0.12 0 0)", roughness: 0.9 };
  const cyl = (x, y, z, r, len, mat, rot) => ctx.spawn({ ...L, feetPosition: { x: S.x + x, y: y0 + y, z: S.z + z }, rotation: rot, pivot: "center", primitive: { kind: "cylinder", radiusTop: r, radiusBottom: r, height: len, radialSegments: 10 }, material: mat, castShadow: false });
  const ids = [
    // three pipes along the vault and one down the far wall, a cable bundle sagging between
    cyl(0, 4.6, -4.9, 0.16, 26, rust, { roll: 90 }), cyl(0, 4.25, -5.0, 0.09, 26, rust, { roll: 90 }), cyl(0, 4.8, 6.4, 0.12, 26, rust, { roll: 90 }),
    cyl(-7.8, 1.6, -5.25, 0.1, 6.5, rust), cyl(0, 3.9, -5.1, 0.04, 26, black, { roll: 90 }), cyl(0, 3.75, -5.1, 0.03, 26, black, { roll: 89 }),
    // a lamp hanging off its cable, tilted, dead
    cyl(-1.8, 4.1, 0.6, 0.012, 1.2, black), b(-1.8, 3.35, 0.6, 0.5, 0.1, 0.25, { color: "oklch(0.25 0 0)", metalness: 0.5 }, { rotation: { roll: 18 } }),
    // puddles that catch the light
    ctx.spawn({ ...L, feetPosition: { x: S.x - 2.2, y: y0 + 0.01, z: S.z + 2.6 }, rotation: { pitch: -90 }, primitive: { kind: "circle", radius: 1.3, segments: 24 }, material: { color: "oklch(0.15 0.01 240)", roughness: 0.05, metalness: 0.3 }, scale: { x: 1.6, y: 1, z: 1 }, castShadow: false }),
    ctx.spawn({ ...L, feetPosition: { x: S.x + 3.5, y: y0 + 0.01, z: S.z + 3.8 }, rotation: { pitch: -90 }, primitive: { kind: "circle", radius: 0.8, segments: 20 }, material: { color: "oklch(0.15 0.01 240)", roughness: 0.05, metalness: 0.3 }, castShadow: false }),
    // a sandbag barricade across the far platform, two rows, one sack slumped
    ...[0, 1, 2, 3, 4].map((i) => b(-11.4 + i * 0.75, 0, 3.4, 0.7, 0.32, 0.42, { color: "oklch(0.38 0.03 80)", roughness: 1 }, { rotation: { yaw: (i % 2) * 6 - 3 } })),
    ...[0, 1, 2, 3].map((i) => b(-11.0 + i * 0.75, 0.32, 3.42, 0.7, 0.3, 0.4, { color: "oklch(0.35 0.03 80)", roughness: 1 }, { rotation: { yaw: (i % 2) * -5 + 2 } })),
    // the burning drum by the barricade: the one warm light in the station
    cyl(-8.2, 0.45, 4.6, 0.3, 0.9, rust),
    ctx.spawn({ ...L, feetPosition: { x: S.x - 8.2, y: y0 + 0.92, z: S.z + 4.6 }, fx: { script: `fx
pop flame rate=?mobile:18|30 on=disc(.22) life=.4..0.8 v=up(1.1)+cone(18)*(.2..0.5) size=.16..0.3 acc=curl(.5)+buoy(1.6)+drag(1.4) sz=$size*(.6>1:.3>.2) col=hdr(3.6,1.6,.4)>.5:hdr(1.6,.45,.08)>hdr(.4,.1,.02) a=0>.1:1>.7:.8>0 rot=spin(.3) r=sprite(flame-wisp,add)
pop smoke on=@flame?.3 inh=p;v:$v*.4 life=2..3.5 size=.25..0.4 acc=buoy(.7)+curl(.3)*.5+drag(.8) sz=$size*(.7>3) col=<.12,.11,.1> a=0>.3:.35>.7:.2>0 r=sprite(smoke-puff,alpha)
pop glow n=1 life=1e9 g=flick(4,.35)*flick(11,.15) r=light(<1,.5,.2>,$g*4,7)` } }),
    // a stretcher with a grey sheet, crates stacked by the columns, a gas mask face up on the tiles
    b(1.8, 0.18, 5.0, 2.0, 0.08, 0.6, { color: "oklch(0.3 0.03 140)", roughness: 0.9 }, { rotation: { yaw: -12 } }),
    b(1.8, 0.26, 5.0, 1.6, 0.1, 0.55, { color: "oklch(0.5 0.005 90)", roughness: 1 }, { rotation: { yaw: -10, roll: 3 } }),
    b(-10.4, 0, 1.4, 0.9, 0.9, 0.9, { color: "oklch(0.34 0.05 75)", roughness: 1 }, { rotation: { yaw: 8 } }),
    b(-10.4, 0.9, 1.5, 0.7, 0.6, 0.7, { color: "oklch(0.3 0.05 75)", roughness: 1 }, { rotation: { yaw: -14 } }),
    b(8.5, 0, 3.2, 1.2, 0.7, 0.8, { color: "oklch(0.3 0.04 120)", roughness: 0.9 }, { rotation: { yaw: 20 } }),
    ctx.spawn({ ...L, feetPosition: { x: S.x + 1.1, y: y0 + 0.02, z: S.z + 1.9 }, rotation: { pitch: -80, yaw: 30 }, primitive: { kind: "sphere", radius: 0.13, widthSegments: 12, heightSegments: 8 }, scale: { x: 1, y: 1.25, z: 0.6 }, material: { color: "oklch(0.22 0.01 120)", roughness: 0.8 }, castShadow: false }),
    // torn, faded posters on the back wall and a rust streak under the pipe
    b(-8.6, 1.6, 6.78, 1.1, 1.5, 0.02, { color: "oklch(0.45 0.04 60)", roughness: 1 }, { rotation: { roll: 3 } }),
    b(8.8, 1.9, 6.78, 0.9, 1.2, 0.02, { color: "oklch(0.38 0.05 25)", roughness: 1 }, { rotation: { roll: -5 } }),
    b(-7.8, -1.5, -5.37, 0.35, 3.2, 0.02, { color: "oklch(0.3 0.06 45 / 0.8)", roughness: 1 }),
    // rubble where the vault let go, and the broken tiles under it
    ...[[-5.8, 4.5], [-5.2, 4.9], [-6.1, 5.3], [6.6, 5.2], [7.1, 4.6]].map(([x, z], i) => b(x, 0, z, 0.3 + (i % 3) * 0.12, 0.18 + (i % 2) * 0.1, 0.3, conc, { rotation: { yaw: i * 47, roll: i * 9 } })),
  ];
  return ids;
}
// the wall behind the soldier (creator: "проработай… то что позади персонажа"): the dead train with its last lit windows,
// a tiled wall with a dark wainscot and niches, the framed station name, a stopped clock, a line map, graffiti, a glowing exit,
// a red signal deep in the tunnel mouth. Boxes and panels, two small lights: the menu stays cheap on a tablet
function metroBack(ctx, L, S, b, conc, tile, dark) {
  const y0 = S.y - 0.3, Wz = -5.38, steel = { color: "oklch(0.3 0.01 250)", metalness: 0.7, roughness: 0.45 };
  const panel = (x, y, z, w, h, html, extra = {}) => ctx.spawn({ ...L, feetPosition: { x: S.x + x, y: y0 + y, z: S.z + z }, primitive: { kind: "box", width: w, height: h, depth: 0.03 }, material: { color: "oklch(0.12 0 0)" }, castShadow: false, ui: html, ...extra });
  const svg = (x, y, z, w, s, extra = {}) => ctx.spawn({ ...L, feetPosition: { x: S.x + x, y: y0 + y, z: S.z + z }, vector: s, castShadow: false, ...extra });
  const ids = [
    // the wall: a dark wainscot, a brown accent stripe, a cornice under the vault
    b(0, -1.5, Wz + 0.02, 26, 2.6, 0.06, { ...tile, color: "oklch(0.26 0.03 150)" }),
    b(0, 1.1, Wz + 0.03, 26, 0.16, 0.05, { color: "oklch(0.32 0.06 45)", roughness: 0.6 }),
    b(0, 2.0, Wz + 0.03, 26, 0.06, 0.05, { color: "oklch(0.32 0.06 45)", roughness: 0.6 }),
    b(0, 4.6, Wz + 0.08, 26, 0.25, 0.18, { ...conc, color: "oklch(0.3 0.01 80)" }),
    // niches between the pilasters, each a dark recess with a tiled reveal
    ...[-9, -4.5, 4.5, 9].flatMap((x) => [b(x, 2.3, Wz + 0.03, 2.2, 2.1, 0.04, { color: "oklch(0.1 0.01 150)", roughness: 1 }),
      b(x - 1.15, 2.3, Wz + 0.08, 0.12, 2.1, 0.14, tile), b(x + 1.15, 2.3, Wz + 0.08, 0.12, 2.1, 0.14, tile), b(x, 4.4, Wz + 0.08, 2.42, 0.14, 0.14, tile)]),
    ...[-11.25, -6.75, 6.75, 11.25].map((x) => b(x, -1.5, Wz + 0.12, 0.5, 6.1, 0.22, { ...tile, color: "oklch(0.34 0.02 120)" })),
    // the station name in a steel frame, lit from below by a strip
    b(-2.5, 2.2, Wz + 0.05, 3.9, 0.08, 0.1, steel), b(-2.5, 3.0, Wz + 0.05, 3.9, 0.08, 0.1, steel),
    b(-2.5, 2.14, Wz + 0.12, 3.6, 0.03, 0.05, { color: "#ffe2b0", emissive: "#ffc070", emissiveIntensity: 1.6 }),
    // the stopped clock: 04:17, the minute the lights went
    panel(1.9, 3.0, Wz + 0.06, 1.3, 0.5, '<div face="back" class="w-full h-full flex items-center justify-center" style="background:#0b0c0a;border:24px solid #2b2d2a;font-family:monospace;font-weight:800;font-size:300px;color:#ff4a2a;text-shadow:0 0 60px #ff2a00">04:17</div>'),
    // the line map: three lines, the stations, one crossed out
    svg(-9, 2.0, Wz + 0.07, 1.8, `<svg viewBox='0 0 180 150' width='1.8m'><rect x='3' y='3' width='174' height='144' rx='6' fill='#d8d0bc' opacity='.55' stroke='#3a3a34' stroke-width='5'/><path d='M20 40 L90 75 L160 40' stroke='#b8352a' stroke-width='7' fill='none'/><path d='M20 120 L90 75 L160 120' stroke='#2a5a9a' stroke-width='7' fill='none'/><path d='M90 20 L90 130' stroke='#3a8a3a' stroke-width='7'/><circle cx='90' cy='75' r='11' fill='#f3ead8' stroke='#222' stroke-width='4'/><circle cx='20' cy='40' r='6' fill='#f3ead8' stroke='#222' stroke-width='3'/><circle cx='160' cy='120' r='6' fill='#f3ead8' stroke='#222' stroke-width='3'/><path d='M80 65 L100 85 M100 65 L80 85' stroke='#c01010' stroke-width='5'/><text x='90' y='146' font-family='sans-serif' font-size='13' text-anchor='middle' fill='#222'>СХЕМА ЛИНИЙ</text></svg>`),
    // spray on the tiles: a warning someone left
    svg(-4.6, 0.25, Wz + 0.07, 2.2, `<svg viewBox='0 0 220 90' width='2.2m'><text x='110' y='42' font-family='display' font-size='34' text-anchor='middle' fill='#a01a12' opacity='.85' transform='rotate(-4 110 40)'>НЕ ВЫХОДИ</text><text x='118' y='78' font-family='display' font-size='22' text-anchor='middle' fill='#a01a12' opacity='.7' transform='rotate(-3 110 70)'>НАВЕРХУ ГАЗ</text></svg>`),
    // the exit sign over the stairs, still on battery
    panel(9, 4.0, Wz + 0.1, 1.5, 0.42, '<div face="back" class="w-full h-full flex items-center justify-center" style="background:#5a0806;font-weight:800;letter-spacing:.12em;font-size:220px;color:#ffb0a0;text-shadow:0 0 80px #ff2010">ВЫХОД →</div>', { material: { color: "#300", emissive: "#ff2010", emissiveIntensity: 0.8 } }),
    ctx.spawn({ ...L, feetPosition: { x: S.x + 9, y: y0 + 3.6, z: S.z + Wz + 0.6 }, light: { kind: "point", color: "#ff3a20", intensity: 0.6, distance: 4 } }),
    // the dead train: roof, a red waist stripe, window frames, its last three windows lit dim, one flickering, wheels in the pit
    b(5.5, 1.8, -2.85, 9, 0.25, 2.5, { color: "oklch(0.35 0.05 160)", roughness: 0.8, metalness: 0.3 }),
    b(5.5, -0.15, -1.47, 9, 0.14, 0.03, { color: "oklch(0.42 0.12 28)", roughness: 0.7 }),
    ...[2, 3.6, 5.2, 6.8, 8.4].map((x, i) => b(x, 0.5, -1.45, 1.2, 0.8, 0.03, i === 1 || i === 3 ? { color: "#c8e8b0", emissive: "#9ac870", emissiveIntensity: 0.55 } : i === 2 ? { color: "#c8e8b0", emissive: "#9ac870", emissiveIntensity: 0.25 } : dark)),
    ...[1.35, 2.8, 4.4, 6, 7.6, 9.2].map((x) => b(x, 0.4, -1.44, 0.1, 1.0, 0.04, steel)),
    ...[2.6, 4.2, 6.8, 8.4].map((x) => b(x, -1.4, -1.6, 0.6, 0.35, 0.2, { color: "oklch(0.15 0 0)", metalness: 0.6 })),
    b(1.05, -0.4, -2.85, 0.08, 0.3, 0.3, { color: "#fff1c0", emissive: "#ffd070", emissiveIntensity: 0.9 }),
    // the tunnel mouth on the left: a black arch, and a red signal far in
    b(-12.4, -1.5, -2.85, 0.5, 4.2, 4.4, { color: "oklch(0.05 0 0)", roughness: 1 }),
    b(-12.1, 1.3, -4.2, 0.12, 0.12, 0.05, { color: "#ff2a1a", emissive: "#ff1a0a", emissiveIntensity: 3 }),
    ctx.spawn({ ...L, feetPosition: { x: S.x - 11.8, y: y0 + 1.3, z: S.z - 4.2 }, light: { kind: "point", color: "#ff2010", intensity: 0.5, distance: 3.5 } }),
    // a bench left by the wall, a rusted bin, newspapers
    b(-4.5, 0, 5.8, 2.0, 0.08, 0.45, { color: "oklch(0.32 0.05 55)", roughness: 0.9 }), b(-5.3, 0, 5.8, 0.08, 0.45, 0.4, steel), b(-3.7, 0, 5.8, 0.08, 0.45, 0.4, steel),
    b(-1.1, 0, -0.65, 0.7, 0.02, 0.5, { color: "oklch(0.7 0.01 90)", roughness: 1 }, { rotation: { yaw: 17 } }),
    b(0.7, 0, -0.75, 0.5, 0.02, 0.4, { color: "oklch(0.62 0.01 90)", roughness: 1 }, { rotation: { yaw: -30 } }),
  ];
  // the flickering window: an fx light behind it, no script
  ids.push(ctx.spawn({ ...L, feetPosition: { x: S.x + 5.2, y: y0 + 0.9, z: S.z - 2.0 }, fx: { script: `fx
pop win n=1 life=1e9 g=flick(3,.9)*flick(.4,.6) r=light(<.7,1,.55>,$g*0.8,3.5)` } }));
  return ids;
}
function menuStage(ctx, m, now) {
  const L = { audience: "local", scope: "session" }, S = STAGE;
  if (!m.stage || m.stageV !== 10 || !m.menuSoldier || !ctx.getObject(m.menuSoldier)) {
    m.stageV = 10;
    for (const id of m.stage ?? []) if (ctx.getObject(id)) ctx.destroy(id);
    m.stage = [
      ctx.spawn({ ...L, feetPosition: { x: S.x, y: S.y - 0.3, z: S.z }, primitive: { kind: "cylinder", radiusTop: 1.6, radiusBottom: 1.8, height: 0.3, radialSegments: 40 }, material: { color: "#23241f", roughness: 0.6, metalness: 0.5 } }),
      ctx.spawn({ ...L, feetPosition: { x: S.x, y: S.y + 0.005, z: S.z }, rotation: { pitch: -90 }, primitive: { kind: "ring", innerRadius: 1.45, outerRadius: 1.52, thetaSegments: 48 }, material: { color: "#ff9a4a", emissive: "#ff5a1a", emissiveIntensity: 1.1 } }),
      ctx.spawn({ ...L, feetPosition: { x: S.x, y: S.y - 2.4, z: S.z }, primitive: { kind: "cylinder", radiusTop: 1.75, radiusBottom: 0.4, height: 2.1, radialSegments: 24 }, material: { color: "#15161a", roughness: 0.8 } }),
      ctx.spawn({ ...L, feetPosition: { x: S.x + 1.2, y: S.y + 4.2, z: S.z + 2.4 }, light: { kind: "spot", color: "#ffd8a8", intensity: 9, distance: 10, angle: 26, penumbra: 0.8, aim: { x: S.x, y: S.y + 0.9, z: S.z } } }),
      ctx.spawn({ ...L, feetPosition: { x: S.x - 2, y: S.y + 1.5, z: S.z - 1.5 }, light: { kind: "point", color: "#ff7a2a", intensity: 1.2, distance: 5 } }),
    ];
    m.menuSoldier = ctx.spawn({ ...L, feetPosition: { x: S.x, y: S.y, z: S.z }, rotation: { yaw: 160 }, model: SPETSNAZ,
      children: [{ id: "gun", model: M4_MODEL, feetPosition: GUN_AT, children: [{ id: "mag", model: M4_MAG }] }] });
    m.stage.push(m.menuSoldier, ...metro(ctx, L, S)); m.animUntil = 0; m.animLast = -1;
  }
  // the camera: in front of him, a little to his left, so he stands right of the menu; a slow breath of drift
  const d = Math.sin(now / 4000) * 0.15;
  ctx.view.camera = { eye: { x: S.x - 0.9 + d, y: S.y + 1.25, z: S.z + 3.1 }, aim: { x: S.x - 0.75, y: S.y + 0.9, z: S.z }, fov: 45 };
  if (now < (m.animUntil ?? 0)) return;
  // empty hands (creator's ask): a calm stand between the gestures, dances and the odd backflip
  const tot = MENU_ANIMS.reduce((a, b) => a + b.w, 0); let r = ctx.random() * tot, i = 0;
  for (; i < MENU_ANIMS.length - 1; i++) { if ((r -= MENU_ANIMS[i].w) < 0) break; }
  if (i === m.animLast) i = 0; // never twice in a row: back to the calm stand
  m.animLast = i; const A = MENU_ANIMS[i]; m.animUntil = now + A.sec * 1000;
  const sol = ctx.getObject(m.menuSoldier), gun = ctx.getObject(m.menuSoldier + "/gun");
  if (!sol) return;
  // the calm stand barely breathes (creator's ask): the idle held still, with a faint, slowed copy of it laid under it
  const calm = i === 0;
  sol.anim.base = calm ? { clip: A.clip, loop: true, weight: 1, speed: 0, time: 0.5 } : { clip: A.clip, loop: !!A.loop, weight: 1, speed: 1 };
  sol.anim.sway = calm ? { clip: A.clip, loop: true, weight: 0.18, speed: 0.6 } : null;
  if (gun && gun.visible !== false) gun.visible = false;
  sol.bones = null;
}
const MENU_ANIMS = [
  { w: 4, clip: "cdn/clip-idle-loop.glb", loop: true, sec: 5 },
  { w: 2, clip: "cdn/clip-salute.glb", sec: 3 },
  { w: 2, clip: "cdn/clip-thumbs-up.glb", sec: 2.5 },
  { w: 2, clip: "cdn/clip-chicken-dance-loop.glb", loop: true, sec: 6 },
  { w: 1, clip: "cdn/clip-backflip.glb", sec: 2.6 },
  { w: 2, clip: "cdn/clip-locking-hip-hop-dance-loop.glb", loop: true, sec: 6 },
  { w: 1, clip: "cdn/clip-laugh-loop.glb", loop: true, sec: 4 },
  { w: 1, clip: "cdn/clip-shrug.glb", sec: 2.5 },
  { w: 1, clip: "cdn/clip-waving-both-hands-loop.glb", loop: true, sec: 4 },
  { w: 1, clip: "cdn/clip-angry.glb", sec: 3 },
  { w: 1, clip: "cdn/clip-slide-hip-hop-dance-loop.glb", loop: true, sec: 6 },
];
const stats0 = (s) => (s.weapon === "sniper" ? C.sniper : C[s.weapon] && s.weapon !== "m4" ? { ...C, ...C[s.weapon] } : C);
const gunVar = (s, w = s.weapon) => (s.raid || s.hub) ? s.mr?.wearGun?.[w] ?? null : null; // МЕГАОРУЖИЕ: КОБРА / СТАЛЬНОЙ ФРОНТ, CONFLICT ZONE only
const gunVS = (s) => (s.raid ? ROYALE.gunStats?.[gunVar(s)] ?? null : null);
const gunQX = (s) => { if (!s.raid) return 1; const K = s.raid.kit ?? {}, q = K.gun2 === s.weapon ? K.gq?.gun2 : K.gun === s.weapon ? K.gq?.gun : 3; return ROYALE.gunQ?.[q ?? 3]?.dmg ?? 1; }; // КАЧЕСТВО ОРУЖИЯ (creator 2026-12-08): урон ствола по его качеству
const stats1 = (s) => { const b0 = stats0(s), qx = gunQX(s), b = qx === 1 ? b0 : { ...b0, dmg: b0.dmg * qx, headDmg: (b0.headDmg ?? b0.dmg) * qx }, v = gunVS(s); if (!v) return b; return { ...b, dmg: b.dmg * (v.dmg ?? 1), headDmg: (b.headDmg ?? b.dmg) * (v.dmg ?? 1) * (v.head ?? 1), reloadMs: (b.reloadMs ?? C.reloadMs) * (v.reload ?? 1) }; };
const stats = (s) => { const b = stats1(s), x = +s.dmgX || 1; return x === 1 ? b : { ...b, dmg: b.dmg * x, headDmg: (b.headDmg ?? b.dmg) * x }; }; // УРОН ×N (creator 2026-12-07 «выдай мне урон 999х»): player.state.dmgX, set for the creator alone
function stashAmmo(s) { s.ammo = { ...(s.ammo ?? {}), [s.weapon ?? "m4"]: { mag: s.mag, reserve: s.reserve } }; }
const RPG_BOOM = `fx
pop flash burst=1 life=.25 size=5 col=hdr(6,3.5,1.2) a=1>0 r=sprite(soft-disc,add)
pop fire burst=40 life=.4..0.9 v=sdir()*(4..9) size=.6..1.2 acc=drag(3)+buoy(1) sz=$size*(1>2.2) col=hdr(4,1.6,.3)>hdr(1,.3,.05) a=1>0 rot=spin(.4) r=sprite(flame-wisp,add)
pop smoke burst=24 life=1.5..3 v=sdir()*(2..4)+up(1.5) size=1..1.8 acc=drag(1.5)+buoy(.6) sz=$size*(1>3) col=<.18,.17,.16> a=.7>0 rot=spin(.2) r=sprite(smoke-puff,alpha)
pop glow burst=1 life=.5 glo=40>0 r=light(<1,.6,.25>,$glo,18)`;
function rpgBlast(ctx, at, dmg) { // РПГ-7 (creator 2026-12-07): 6 m blast, full damage in the middle, a quarter at the rim (her picks)
  const R0 = 6, me = ctx.self;
  ctx.emit("fx", { position: at, script: RPG_BOOM }, { audience: { nearby: at, radius: 300 } });
  ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-rpg-rocket-explosion-heavy-blast.mp3", position: at, volume: 1, maxDistance: 400 });
  ctx.emit("screenShake", { intensity: 0.6, duration: 0.5 }, { audience: { nearby: at, radius: 40 } });
  for (const r of ctx.query({ center: at, radius: R0 + 2 })) {
    const t = ctx.getObject(r.id); if (!t || t.id === me.id || t.state?.dead) continue; const d = Math.hypot(r.feetPosition.x - at.x, (r.feetPosition.y + 1) - at.y, r.feetPosition.z - at.z); if (d > R0) continue;
    const k = Math.round(dmg * (1 - 0.75 * d / R0) * (+me.state.dmgX || 1));
    if (isBoss(t)) { bossHit(ctx, t, at, { x: 0, y: 0, z: 0 }, k, false); continue; }
    if (t.tags?.includes("bot") || t.tags?.includes("player") || t.tags?.includes("cbot") || t.tags?.includes("nusa-beast")) { if (me.state.team && t.state?.team === me.state.team) continue; t.state.hp = (t.state.hp ?? 100) - k; t.state.hitAt = ctx.now(); t.state.lastBy = { id: me.id, name: me.displayName ?? "Игрок", team: me.state.team ?? null, head: false, w: "rpg7" }; ctx.emit("damageNumber", { position: { x: r.feetPosition.x, y: r.feetPosition.y + 2, z: r.feetPosition.z }, value: k, color: "#ffb43a" }, { audience: { player: me.id } }); }
  }
}
function fullAmmo(s) { s.ammo = {}; for (const w of ORDER) { const W = w === "m4" ? C : C[w]; s.ammo[w] = { mag: W.mag, reserve: W.reserve }; } const a = s.ammo[s.weapon ?? "m4"]; s.mag = a.mag; s.reserve = a.reserve; }
function swapWeapon(ctx) {
  const s = ctx.self.state, m = g(ctx), now = ctx.now();
  if (now < (m.swapAt ?? 0) + 450) return;
  if (ladder(ctx)) return; // ГОНКА: one gun at a time, the ladder picks it
  if (!s.ammo) fullAmmo(s);
  stashAmmo(s);
  // CONFLICT ZONE (creator 2026-11-30: «пока я их не найду, или куплю»): in a raid only the gun you carry, nothing to switch to
  const list = carried(ctx); // ЗАКЛАДКА: only what you carry; CONFLICT ZONE: the gun in your hands and the second on your back
  if (list.length < 2 && list[0] === s.weapon && !s.holstered) return;
  const next = s.holstered ? s.weapon : list[(list.indexOf(s.weapon ?? "m4") + 1) % list.length] ?? list[0];
  // СМЕНА (creator 2026-11-30 «первое оружие убирается за спину, и второе достаётся»): the right hand reaches over the shoulder; at the top of the reach the guns trade places
  m.swapPend = { w: next, at: now + SWAP_MID }; m.swapAt = now; m.nextShotAt = now + SWAP_MS; reachAnim(ctx, now);
  s.reloading = false; m.reloadUntil = 0; m.adsOn = false; s.ads = false;
  ctx.emit("playSound", { clip: SND.swap, position: ctx.self.feetPosition, volume: 0.5, pitch: 0.85 }, { audience: { player: ctx.self.id } });
}
// her picks: 0.8 s a swap, the guns trade at 0.36 s with the hand at the shoulder
const SWAP_MS = 900, SWAP_MID = 420;
const GUN_FIT = 10; // raise when a gun's fit in the hand or on the back changes
// creator 2026-11-30 «сделать заметнее взмах руки»: a big over-the-shoulder reach, the chest turning into it
const REACH = { duration: SWAP_MS / 1000, tracks: {
  RightShoulder: { roll: [[0, 0], [0.42, -35], [0.9, 0]] },
  RightArm: { roll: [[0, 0], [0.42, -115], [0.9, 0]], pitch: [[0, 0], [0.42, -55], [0.9, 0]] },
  RightForeArm: { yaw: [[0, 0], [0.42, 125], [0.9, 0]] },
  RightHand: { pitch: [[0, 0], [0.42, -30], [0.9, 0]] },
  Spine2: { yaw: [[0, 0], [0.42, -22], [0.9, 0]] }, Spine1: { yaw: [[0, 0], [0.42, -10], [0.9, 0]] },
  Head: { yaw: [[0, 0], [0.42, 15], [0.9, 0]] } } };
function reachAnim(ctx, now) { ctx.self.anim.swapReach = { clip: REACH, loop: "once", weight: 1, blend: "additive", blendIn: 0.05 }; g(ctx).reachUntil = now + SWAP_MS; }
const onRangeP = (ctx) => String(ctx.place.mintedFrom ?? ctx.place.id ?? "") === "range-solo"; // СТРЕЛЬБИЩЕ: only M4 + what the board gave (creator 2026-12-07)
function carried(ctx) { const s = ctx.self.state; return onRangeP(ctx) ? ORDER.filter((w) => (s.rangeOwned ?? ["m4"]).includes(w)) : isRaid(ctx) ? [s.raid?.kit?.gun || "pm", s.raid?.kit?.gun2].filter(Boolean) : ladder(ctx) ? [s.weapon] : kit(ctx) ? ORDER.filter((w) => s.owned.includes(w)) : ORDER; }
// УБРАТЬ ОРУЖИЕ (creator 2026-11-30 «убирать оружие с рук в матче»): the gun goes onto the back, the hands hang free; fire, aim or reload draws it again
function setHolster(ctx, on) {
  const s = ctx.self.state, m = g(ctx), now = ctx.now();
  if (s.dead || inLobby(ctx) || isHub(ctx) || !!s.holstered === on || now < (m.swapAt ?? 0) + 450) return;
  m.swapPend = { w: s.weapon, at: now + SWAP_MID, holster: on }; m.swapAt = now; m.nextShotAt = now + SWAP_MS; reachAnim(ctx, now);
  s.reloading = false; m.reloadUntil = 0; m.adsOn = false; s.ads = false; m.inspectAt = null;
  ctx.emit("playSound", { clip: SND.swap, position: ctx.self.feetPosition, volume: 0.55, pitch: on ? 0.8 : 1 }, { audience: { player: ctx.self.id } });
}
function applySwap(ctx) {
  const s = ctx.self.state, m = g(ctx), now = ctx.now(), P = m.swapPend; m.swapPend = null;
  if (P.holster != null) { s.holstered = P.holster; if (!P.holster) { m.holdPosed = null; m.lookShown = null; m.gripKey = null; m.reachUntil = null; ctx.self.anim.swapReach = null; ctx.self.anim.holsterArms = null; m.holsterArms = false; } return; } // creator 2026-12-01 «ствол М4 задран» after УБРАТЬ/достать: a draw starts the stance over exactly as a fresh raid does
  s.holstered = false; s.weapon = P.w;
  if (!s.ammo) fullAmmo(s);
  const a = s.ammo[s.weapon] ?? (s.ammo[s.weapon] = { mag: stats(s).mag, reserve: stats(s).reserve }); s.mag = a.mag; s.reserve = a.reserve;
  s.reloading = false; m.reloadUntil = 0; m.cycleUntil = 0; m.adsOn = false; s.ads = false; m.ads = 0; m.swapAt = now;
  m.nextShotAt = Math.max(m.nextShotAt ?? 0, now + 450);
  ctx.emit("playSound", { clip: SND.swap, position: ctx.self.feetPosition, volume: 0.7 }, { audience: { player: ctx.self.id } });
}

// ---- ЗАКЛАДКА БОМБЫ: money, the kit you carry, the shop, grenades (creator's ask; numbers in shop.yml) ----
const kit = (ctx) => ctx.place.state?.mode === "bomb" && Array.isArray(ctx.self.state.owned);
const SPIN_SND = { up: "cdn/moodboard-realistic-gritty/sfx-minigun-barrels-spin-up-rising-electric-whine.mp3", down: "cdn/moodboard-realistic-gritty/sfx-minigun-barrels-spin-down-falling-whir.mp3" }; // РАСКРУТКА минигана
const BUY_SND = "cdn/moodboard-realistic-gritty/sfx-gun-shop-purchase-cash-click-and-gear-rattle.mp3";
const NADES = ["he", "flash", "smoke", "molly"];
function freshKit(s) { s.owned = [SHOP.pistol[s.team] ?? "pm"]; s.armor = 0; s.helmet = false; s.kit = false; s.att = {}; s.nades = {}; s.nadeSel = null; }
function gainXp(ctx, n, why) { // ЗВАНИЯ: experience, and the rank-up moment when it crosses a line
  const s = ctx.self.state, before = rankOf(s.xp ?? 0), AB = ctx.world.state?.adminBoost;
  if (AB?.xp && Date.now() < (AB.until ?? 0) && why !== "от админа") n *= 2; // АДМИН: двойной опыт
  if (why !== "от админа") n = Math.round(n * (1 + medalBonus(s, "xp"))); // МЕДАЛИ: +% опыта
  s.xp = (s.xp ?? 0) + n;
  const after = rankOf(s.xp);
  if (after > before) {
    const sk = RANK_SKINS[after - 1];
    s.rankUp = { at: ctx.now(), rank: after, skin: null };
    ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-military-rank-promotion-brass-fanfare-short.mp3", position: ctx.self.feetPosition, volume: 0.8 }, { audience: { player: ctx.self.id } });
    ctx.emit("screenFlash", { color: "#ffd27a", duration: 0.35, intensity: 0.35 }, { audience: { player: ctx.self.id } });
  }
  s.xpPop = { n, why, at: ctx.now() };
}
function pay(s, n) { s.money = Math.max(0, Math.min(SHOP.maxMoney, (s.money ?? 0) + n)); }
// once per round, before the respawn: a new match resets the purse; then the round's bonus; the dead lose their kit
function econ(ctx) {
  const s = ctx.self.state, P = ctx.place.state;
  if (P.mode !== "bomb") { if (s.owned) s.owned = null; return; }
  if (s.paidRound === P.roundId) return;
  const fresh = (P.round ?? 1) <= 1 || s.money == null || !Array.isArray(s.owned) || s.econMatch !== P.startedAt && (P.round ?? 1) <= 1;
  s.paidRound = P.roundId;
  if (fresh) { s.money = SHOP.startMoney; freshKit(s); }
  else { if (P.prevWinner) pay(s, P.prevWinner === s.team ? SHOP.winBonus : SHOP.lossBonus); if (s.dead) freshKit(s); }
  if (!s.owned.includes(s.weapon)) s.weapon = ORDER.find((w) => s.owned.includes(w));
  s.shop = true; // the freeze opens the shop on its own
}
const canBuy = (ctx) => ctx.place.state?.mode === "bomb" && ctx.place.state.phase === "live" && ctx.now() < (ctx.place.state.buyUntil ?? 0) && !ctx.self.state.dead;
function buy(ctx, k) {
  const s = ctx.self.state, it = SHOP.items[k];
  if (!it || !canBuy(ctx) || !kit(ctx)) return;
  const nades = s.nades ?? {}, total = Object.values(nades).reduce((a, b) => a + b, 0);
  let price = it.price;
  if (k === "helmet" && (s.armor ?? 0) >= 100 && !s.helmet) price = it.price - SHOP.items.vest.price; // the vest you wear counts
  const no = (s.money ?? 0) < price || (it.kind === "weapon" && s.owned.includes(k)) || (k === "vest" && (s.armor ?? 0) >= 100) || (k === "helmet" && s.helmet && (s.armor ?? 0) >= 100) || (it.kind === "nade" && ((nades[k] ?? 0) >= it.max || total >= 4)) || (it.kind === "gear" && (s.kit || (it.side && it.side !== s.team))) || (it.kind === "att" && (!!s.att?.[s.weapon]?.[k] || SCOPED(s.weapon) && k === "dot"));
  if (no) { ctx.emit("playSound", { clip: SND.dry, position: ctx.self.feetPosition, volume: 0.5 }, { audience: { player: ctx.self.id } }); return; }
  pay(s, -price);
  if (it.kind === "weapon") {
    const pistol = k === "pm" || k === "glock", keep = s.owned.filter((w) => (w === "pm" || w === "glock") !== pistol);
    if (!s.ammo) fullAmmo(s); stashAmmo(s);
    s.owned = [...keep, k];
    const W = k === "sniper" ? C.sniper : C[k] && k !== "m4" ? { ...C, ...C[k] } : C;
    s.ammo = { ...s.ammo, [k]: { mag: W.mag, reserve: W.reserve } };
    s.weapon = k; s.mag = W.mag; s.reserve = W.reserve; s.reloading = false; g(ctx).swapAt = ctx.now(); g(ctx).nextShotAt = ctx.now() + 450;
  } else if (it.kind === "armor") { s.armor = 100; if (k === "helmet") s.helmet = true; }
  else if (it.kind === "gear") s.kit = true;
  else if (it.kind === "att") s.att = { ...(s.att ?? {}), [s.weapon]: { ...(s.att?.[s.weapon] ?? {}), [k]: 1 } };
  else { s.nades = { ...nades, [k]: (nades[k] ?? 0) + 1 }; if (!s.nadeSel || !(s.nades[s.nadeSel] > 0)) s.nadeSel = k; }
  ctx.emit("playSound", { clip: BUY_SND, position: ctx.self.feetPosition, volume: 0.7 }, { audience: { player: ctx.self.id } });
}
// the arc a toss makes: the same numbers the thrown body flies by (gravity is the place's)
function arc(ctx, o, v, ign) {
  const gy = ctx.place.gravity?.y ?? -24, pts = [o]; let p = o, vel = { ...v };
  for (let i = 0; i < 40; i++) {
    const dt = 0.05, q = { x: p.x + vel.x * dt, y: p.y + vel.y * dt + 0.5 * gy * dt * dt, z: p.z + vel.z * dt }; vel.y += gy * dt;
    const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, l = Math.hypot(dx, dy, dz) || 1e-6;
    const hit = raycast(ctx, p, { x: dx / l, y: dy / l, z: dz / l }, { distance: l, ignoreEntities: ign });
    if (hit) { pts.push(hit.position); return { pts, end: hit.position, normal: hit.normal }; }
    pts.push(q); p = q;
  }
  return { pts, end: p, normal: null };
}
function throwVel(ray, s) {
  const d = ray.direction, sp = SHOP.nades.throwSpeed * (s.crouch ? 0.75 : 1);
  return { x: d.x * sp, y: d.y * sp + 2.5, z: d.z * sp }; // a lift of 2.5 m/s: the overhand toss leaves the hand rising
}
const ARC_N = 14;
function showArc(ctx, m, a) {
  if (!m.arcIds) { m.arcIds = []; for (let i = 0; i <= ARC_N; i++) m.arcIds.push(ctx.spawn({ audience: "local", scope: "session", interpolation: null, castShadow: false, primitive: i === ARC_N ? { kind: "torus", radius: 0.45, tube: 0.03 } : { kind: "sphere", radius: 0.035 }, material: { color: i === ARC_N ? "#ffd27a" : "#f3ead8", emissive: i === ARC_N ? "#ffb84a" : "#ffffff", emissiveIntensity: 1.5, opacity: 0.85, transparent: true }, visible: false })); }
  for (let i = 0; i < ARC_N; i++) {
    const o = ctx.getObject(m.arcIds[i]); if (!o) continue;
    const j = Math.floor(((i + 1) / ARC_N) * (a.pts.length - 1)), q = a && a.pts[j];
    if (!q) { if (o.visible !== false) o.visible = false; continue; }
    o.feetPosition = q; if (o.visible === false) o.visible = true;
  }
  const r = ctx.getObject(m.arcIds[ARC_N]);
  if (r) { if (a) { r.feetPosition = { x: a.end.x, y: a.end.y + 0.04, z: a.end.z }; r.rotation = { yaw: 0, pitch: 90, roll: 0 }; if (r.visible === false) r.visible = true; } else if (r.visible !== false) r.visible = false; }
}
function hideArc(ctx, m) { if (!m.arcIds || m.arcHidden) return; m.arcHidden = true; for (const id of m.arcIds) { const o = ctx.getObject(id); if (o && o.visible !== false) o.visible = false; } }
// ОСМОТР (creator's ask): each gun its own look. Keys: [t 0..1, x, y, depth, yaw, pitch, roll] added onto the pose, eased between
const INSPECT = {
  m4:     { ms: 3200, k: [[0, 0, 0, 0, 0, 0, 0], [.18, -.06, .05, -.03, 55, 10, 35], [.42, -.06, .05, -.03, 60, 8, 40], [.55, -.04, .07, -.04, -20, 25, -70], [.78, -.04, .06, -.04, -25, 20, -75], [1, 0, 0, 0, 0, 0, 0]] }, // turns it to read the left side, then flips to the ejection port
  ak74:   { ms: 3400, k: [[0, 0, 0, 0, 0, 0, 0], [.15, -.05, .06, -.02, 40, 15, 60], [.35, -.05, .07, -.02, 45, 10, 75], [.5, -.02, .02, 0, 0, -25, 0], [.6, -.02, .03, 0, 0, -20, 0], [.75, -.05, .06, -.03, -35, 20, -55], [1, 0, 0, 0, 0, 0, 0]] }, // rolls it over on its side, a tug at the mag, then the right side
  svd:    { ms: 3400, k: [[0, 0, 0, 0, 0, 0, 0], [.15, -.05, .06, -.02, 40, 15, 60], [.35, -.05, .07, -.02, 45, 10, 75], [.5, -.02, .02, 0, 0, -25, 0], [.6, -.02, .03, 0, 0, -20, 0], [.75, -.05, .06, -.03, -35, 20, -55], [1, 0, 0, 0, 0, 0, 0]] }, // rolls it over on its side, a tug at the mag, then the right side
  mk14:   { ms: 3400, k: [[0, 0, 0, 0, 0, 0, 0], [.15, -.05, .06, -.02, 40, 15, 60], [.35, -.05, .07, -.02, 45, 10, 75], [.5, -.02, .02, 0, 0, -25, 0], [.6, -.02, .03, 0, 0, -20, 0], [.75, -.05, .06, -.03, -35, 20, -55], [1, 0, 0, 0, 0, 0, 0]] },
  val:    { ms: 3000, k: [[0, 0, 0, 0, 0, 0, 0], [.15, -.05, .06, -.02, 40, 15, 60], [.35, -.05, .07, -.02, 45, 10, 75], [.5, -.02, .02, 0, 0, -25, 0], [.6, -.02, .03, 0, 0, -20, 0], [.75, -.05, .06, -.03, -35, 20, -55], [1, 0, 0, 0, 0, 0, 0]] }, // rolls it over on its side, a tug at the mag, then the right side
  mp5:    { ms: 2600, k: [[0, 0, 0, 0, 0, 0, 0], [.2, -.04, .06, -.04, 30, 30, 20], [.4, -.04, .07, -.04, -30, 30, -20], [.6, -.04, .07, -.04, 30, 30, 20], [.8, -.02, .04, -.02, 0, 10, 0], [1, 0, 0, 0, 0, 0, 0]] }, // a quick swing left-right-left, muzzle up
  bizon:  { ms: 2600, k: [[0, 0, 0, 0, 0, 0, 0], [.2, -.04, .06, -.04, 30, 30, 20], [.4, -.04, .07, -.04, -30, 30, -20], [.6, -.04, .07, -.04, 30, 30, 20], [.8, -.02, .04, -.02, 0, 10, 0], [1, 0, 0, 0, 0, 0, 0]] }, // a quick swing left-right-left, muzzle up
  saiga:  { ms: 3000, k: [[0, 0, 0, 0, 0, 0, 0], [.2, -.03, .1, -.02, 10, 55, 10], [.45, -.03, .1, -.02, 15, 60, 15], [.6, -.06, .02, -.02, 70, -5, 80], [.82, -.06, .03, -.02, 70, 0, 85], [1, 0, 0, 0, 0, 0, 0]] }, // shouldered high, muzzle to the sky, then laid flat on its side
  pm:     { ms: 2400, k: [[0, 0, 0, 0, 0, 0, 0], [.2, -.06, .04, -.06, 70, 5, 0], [.45, -.06, .04, -.06, 75, 5, 0], [.55, -.06, .04, -.06, 90, 0, 180], [.62, -.06, .04, -.06, 105, 0, 360], [.85, -.03, .02, -.03, 30, 5, 360], [1, 0, 0, 0, 0, 0, 360]] }, // turned to show the side, a full flip in the hand
  aps:    { ms: 2400, k: [[0, 0, 0, 0, 0, 0, 0], [.2, -.06, .04, -.06, 70, 5, 0], [.45, -.06, .04, -.06, 75, 5, 0], [.55, -.06, .04, -.06, 90, 0, 180], [.62, -.06, .04, -.06, 105, 0, 360], [.85, -.03, .02, -.03, 30, 5, 360], [1, 0, 0, 0, 0, 0, 360]] }, // turned to show the side, a full flip in the hand
  glock:  { ms: 2400, k: [[0, 0, 0, 0, 0, 0, 0], [.2, -.05, .05, -.05, -70, 10, 0], [.4, -.05, .05, -.05, -75, 10, 0], [.55, -.05, .06, -.05, 70, 10, 0], [.75, -.05, .06, -.05, 75, 10, 0], [1, 0, 0, 0, 0, 0, 0]] }, // one side, then the other, slide to the eye
  sniper: { ms: 3800, k: [[0, 0, 0, 0, 0, 0, 0], [.2, -.08, .06, .02, 35, 12, 25], [.45, -.08, .07, .03, 40, 15, 30], [.6, -.02, .05, -.01, -10, 30, -10], [.8, -.02, .05, -.01, -12, 32, -12], [1, 0, 0, 0, 0, 0, 0]] }, // the long rifle drawn back and turned, then the scope lifted to the light
};
function inspectPose(ctx, m, now, gun, w) {
  if (!m.inspectAt) return;
  const A = INSPECT[w] ?? INSPECT.m4, t = (now - m.inspectAt) / A.ms;
  if (t >= 1) { m.inspectAt = null; return; }
  let i = 0; while (i < A.k.length - 2 && A.k[i + 1][0] <= t) i++;
  const a = A.k[i], b = A.k[i + 1], u = ss(Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0] || 1)))), L = (j) => a[j] + (b[j] - a[j]) * u;
  const p = gun.feetPosition, r = gun.rotation;
  gun.feetPosition = { attach: "camera", x: p.x + L(1), y: p.y + L(2) + (m.mvpHid ? -4 : 0), depth: Math.max(0.08, p.depth + L(3)), fov: p.fov ?? 52 };
  gun.rotation = { yaw: r.yaw + L(4), pitch: r.pitch + L(5), roll: r.roll + L(6) };
}
// the throw, seen from the eye: the rifle dips out of the way, the right arm comes up behind the shoulder with the grenade, then whips forward
function throwPose(ctx, m, now, gun) {
  const swing = m.throwAt ? (now - m.throwAt) / 320 : 9, cocked = !!m.nadeHeld;
  if (m.throwAt && swing > 2.2) { m.throwAt = null; if (ctx.self.anim.throw) ctx.self.anim.throw = null; }
  const showArm = cocked || swing <= 1;
  const dip = cocked ? Math.min(1, (now - (m.cockAt ?? now)) / 180) : swing <= 1.6 ? 1 - ss(Math.max(0, swing - 0.6)) : 0;
  if (dip > 0.001) { const p = gun.feetPosition, r = gun.rotation; gun.feetPosition = { attach: "camera", x: p.x + 0.04 * dip, y: p.y - 0.22 * dip, depth: p.depth, fov: p.fov ?? 52 }; gun.rotation = { yaw: r.yaw, pitch: r.pitch - 35 * dip, roll: r.roll - 20 * dip }; }
  if (showArm && (!m.armT || !ctx.getObject(m.armT))) {
    const vm = { audience: "local", scope: "session", interpolation: null, castShadow: false };
    m.armT = ctx.spawn({ ...vm, feetPosition: { attach: "camera", x: 0.2, y: -0.3, depth: 0.3, fov: 52 } });
    ctx.spawn({ ...vm, parent: m.armT, feetPosition: { x: 0, y: 0, z: 0 }, rotation: R_ARM.rot, model: R_ARM.model });
    m.armNade = ctx.spawn({ ...vm, parent: m.armT, feetPosition: { x: 0.0, y: 0.03, z: -0.04 }, pivot: "center", primitive: { kind: "capsule", radius: 0.032, halfHeight: 0.03 }, material: { color: "#3d4a2e", roughness: 0.6, metalness: 0.5 } });
  }
  const T = m.armT && ctx.getObject(m.armT); if (!T) return;
  if (!showArm) { if (T.visible !== false) T.visible = false; return; }
  if (T.visible === false) T.visible = true;
  const nd = ctx.getObject(m.armNade);
  if (nd) { const c = (NADE_LOOK[m.cockKind] ?? NADE_LOOK.he).color; if (nd.material?.color !== c) nd.material = { color: c, roughness: 0.6, metalness: m.cockKind === "molly" ? 0 : 0.5 }; nd.visible = cocked || swing < 0.45; }
  if (cocked) { const k = ss(Math.min(1, (now - (m.cockAt ?? now)) / 220)), b = Math.sin(now / 260) * 0.004;
    T.feetPosition = { attach: "camera", x: 0.2 - 0.04 * k, y: -0.3 + 0.27 * k + b + (m.mvpHid ? -4 : 0), depth: 0.3 - 0.04 * k, fov: 52 }; T.rotation = { yaw: -10 * k, pitch: 35 * k, roll: -15 * k };
  } else { const k = ss(Math.min(1, swing));
    T.feetPosition = { attach: "camera", x: 0.16 - 0.1 * k, y: -0.03 - 0.3 * k + (m.mvpHid ? -4 : 0), depth: 0.26 + 0.3 * k, fov: 52 }; T.rotation = { yaw: -10 + 10 * k, pitch: 35 - 95 * k, roll: -15 + 10 * k }; }
}
const NADE_LOOK = { he: { color: "#3d4a2e" }, flash: { color: "#8a8f94" }, smoke: { color: "#5e6670" }, molly: { color: "#6a3a18" } };
function throwNade(ctx, ray) {
  const s = ctx.self.state, k = s.nadeSel; if (!k || !(s.nades?.[k] > 0)) return;
  const o = { x: ray.origin.x + ray.direction.x * 0.5, y: ray.origin.y + ray.direction.y * 0.5, z: ray.origin.z + ray.direction.z * 0.5 };
  const v = throwVel(ray, s);
  const id = ctx.spawn({ feetPosition: o, pivot: "center", primitive: k === "molly" ? { kind: "cylinder", radiusTop: 0.03, radiusBottom: 0.045, height: 0.2 } : { kind: "capsule", radius: 0.04, halfHeight: 0.04 },
    material: { ...NADE_LOOK[k], roughness: 0.6, metalness: k === "molly" ? 0 : 0.5 }, physics: { body: "dynamic", collider: "sphere", mass: 0.4, restitution: 0.3, friction: 0.8 },
    behavior: "scripts/grenade.js", tags: ["grenade"], lifetime: 30,
    state: { kind: k, owner: ctx.self.id, ownerName: ctx.self.displayName ?? "Игрок", team: s.team, v } });
  const gO = ctx.getObject(id); if (gO) gO.velocity = v;
  s.nades = { ...s.nades, [k]: s.nades[k] - 1 };
  if (!(s.nades[k] > 0)) s.nadeSel = NADES.find((n) => s.nades[n] > 0) ?? null;
  ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-grenade-pin-pull-and-throw-whoosh.mp3", position: ctx.self.feetPosition, volume: 0.7 });
}

// В БОЙ: the picked map and mode. Online is the map's shared place, offline its "-solo" copy (you and bots alone)
// ЛОББИ: the metro station everyone shares, no weapons (creator's ask, 2026-11-29)
const inLobby = (ctx) => String(ctx.place.mintedFrom ?? ctx.place.id ?? "") === "lobby";
function goLobby(ctx) {
  const s = ctx.self.state, m = g(ctx);
  s.sel = { ...(s.sel ?? {}), page: null }; s.menu = false; s.use = false; s.shop = false;
  s.pick = null; s.team = null; m.placedTeam = null; m.round = null;
  if (inLobby(ctx)) return;
  ctx.self.state.travelAt = ctx.now(); const r = ctx.cross(ctx.self, "+lobby");
  if (!r?.crossed) { s.menu = true; ctx.log("cross refused", "lobby", r?.verdict); }
}
// ДРОН-РАЗВЕДЧИК (creator 2026-11-29): five kills without dying lift a scout drone over you; for 12 s every enemy shows on your minimap (her picks)
const DRONE = { streak: 5, ms: 12000, voice: "/cdn/voice-gruff-russian-male-military-commander-on-a-crackling-radio-saying-%D0%94%D1%80%D0%BE%D0%BD%20%D0%B2%20%D0%B2%D0%BE%D0%B7%D0%B4%D1%83%D1%85%D0%B5.%20%D0%92%D0%B8%D0%B6%D1%83%20%D0%BF%D1%80%D0%BE%D1%82%D0%B8%D0%B2%D0%BD%D0%B8%D0%BA%D0%B0..mp3" };
function launchDrone(ctx, now) {
  const s = ctx.self.state; s.droneUntil = now + DRONE.ms;
  ctx.emit("playSound", { clip: DRONE.voice, volume: 1 }, { audience: { player: ctx.self.id } });
  ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-ui-killstreak-reward-radio-beep.mp3", volume: 0.8 }, { audience: { player: ctx.self.id } });
  s.xpPop = { at: now, text: "ДРОН В ВОЗДУХЕ" };
  const p = ctx.self.feetPosition, arm = (x, z) => ({ feetPosition: { x, y: 0.02, z }, primitive: { kind: "cylinder", radiusTop: 0.16, radiusBottom: 0.16, height: 0.015 }, material: { color: "#222", transparent: true, opacity: 0.5 } });
  const id = ctx.spawn({ feetPosition: { x: p.x, y: p.y + 22, z: p.z }, lifetime: DRONE.ms / 1000, audience: "all",
    primitive: { kind: "box", width: 0.35, height: 0.1, depth: 0.35 }, material: { color: "#2a2d2a", roughness: 0.6, metalness: 0.4 },
    audio: { clip: "cdn/moodboard-realistic-gritty/sfx-quadcopter-drone-buzz-hover-loop.mp3", loop: true, spatial: true, gain: 0.6, maxDistance: 60 },
    children: [
      { feetPosition: { x: 0, y: 0.02, z: 0 }, primitive: { kind: "box", width: 0.9, height: 0.03, depth: 0.05 }, material: { color: "#1a1a1a" }, rotation: 45 },
      { feetPosition: { x: 0, y: 0.02, z: 0 }, primitive: { kind: "box", width: 0.9, height: 0.03, depth: 0.05 }, material: { color: "#1a1a1a" }, rotation: -45 },
      arm(0.32, 0.32), arm(-0.32, 0.32), arm(0.32, -0.32), arm(-0.32, -0.32),
      { feetPosition: { x: 0, y: -0.06, z: -0.12 }, primitive: { kind: "sphere", radius: 0.025 }, material: { color: "#ff2a1a", emissive: "#ff2a1a", emissiveIntensity: 5 }, light: { kind: "point", color: "#ff3a2a", intensity: 0.6, distance: 6 } },
    ] });
  ctx.self.session.drone = id;
}

// МИНИ-РЕЖИМЫ (creator 2026-12-02 «устраивать может только я… приглашение, принять или отклонить»): world.state.miniEv = { k, id, inviteUntil }
const miniKey = (ctx) => { const k = String(ctx.place.mintedFrom ?? ctx.place.id ?? ""); return MINI[k] ? k : null; };
const miniGuns = () => ORDER.filter((w) => w !== "ksvk" && w !== "minigun"); // the minigun lives only in CONFLICT ZONE (creator 2026-12-08) // рулетка: every gun but the anti-materiel rifle (her pick); read lazily, ORDER is declared further down
function miniAnswer(ctx, a) {
  const s = ctx.self.state, ev = ctx.world.state?.miniEv; if (!ev || !MINI[ev.k]) return;
  s.miniSeen = ev.id; if (a !== "yes" || isRaid(ctx)) return;
  s.sel = { ...(s.sel ?? {}), page: null }; s.menu = false; s.use = false; s.shop = false;
  s.pick = { map: ev.k, mode: "mini", online: true, at: ctx.now() };
  if (String(ctx.place.mintedFrom ?? ctx.place.id ?? "") === ev.k) return;
  const m = g(ctx); s.team = null; m.placedTeam = null; m.round = null;
  s.travelAt = ctx.now(); const r = ctx.cross(ctx.self, "+" + ev.k);
  if (!r?.crossed) ctx.log("cross refused", ev.k, r?.verdict);
}
function miniTick(ctx, s, m) {
  const k = miniKey(ctx); if (!k) return;
  const ev = ctx.world.state?.miniEv;
  if (!ev || ev.k !== k) { if (ctx.now() - (m.miniOut ?? -1e9) > 4000) { m.miniOut = ctx.now(); s.xpPop = { at: ctx.now(), text: "МИНИ-РЕЖИМ ЗАКРЫТ" }; goLobby(ctx); } return; } // закрыт: back to the metro
  if (s.dead) return;
  if (k === "ev-roulette" && m.miniLife !== (s.deaths ?? 0) + ":" + ev.id) { m.miniLife = (s.deaths ?? 0) + ":" + ev.id; const L = miniGuns(); s.weapon = L[Math.floor(ctx.random() * L.length) % L.length]; fullAmmo(s); s.reloading = false; s.xpPop = { at: ctx.now(), text: "РУЛЕТКА: " + s.weapon.toUpperCase() }; }
  if (k === "ev-pistol" && !PISTOLS.has(s.weapon)) { s.weapon = "pm"; fullAmmo(s); s.reloading = false; }
  if (k === "ev-onehp" && (s.hp ?? 0) > 1) s.hp = 1;
  if (k === "ev-grenade") { if (!((s.nades?.he ?? 0) >= 2)) s.nades = { ...(s.nades ?? {}), he: 3 }; if (s.nadeSel !== "he") s.nadeSel = "he"; }
}
function goFight(ctx) {
  const s = ctx.self.state, m = g(ctx), sel = s.sel ?? {};
  if (sel.map === "lobby") return goLobby(ctx);
  if (modesLocked(ctx.self)) { s.launchLock = ctx.now(); s.menu = false; s.use = false; return; } // ЗАПУСК
  const map = MAPS[sel.map]?.ready ? sel.map : "main", mode = MODES[sel.mode] ? sel.mode : "tdm3", online = !!sel.online;
  const target = map === "range" ? "range-solo" : online ? map : map + "-solo"; // the range has one shared place, never an online twin
  s.pick = { map, mode, online, at: ctx.now() };
  s.sel = { ...sel, page: null };
  s.menu = false; s.use = false;
  const here = String(ctx.place.mintedFrom ?? ctx.place.id ?? "main");
  if (here === target) return; // same place: the referee reads the pick and switches the mode
  s.team = null; m.placedTeam = null; m.round = null;
  ctx.self.state.travelAt = ctx.now(); const r = ctx.cross(ctx.self, "+" + target);
  if (!r?.crossed) { s.menu = true; ctx.log("cross refused", target, r?.verdict); }
}
function spawnPoint(ctx, team) {
  const AS = ctx.place.state?.adminSpawn?.[team]; if (AS) { const x = AS.x + (ctx.random() - 0.5) * 3, z = AS.z + (ctx.random() - 0.5) * 3; return { x, y: AS.y + 0.3, z }; } // АДМИН: точка возрождения команды
  const sp = mapOf(ctx).spawns, b = sp[team] ?? sp.blue, x = b.x + (ctx.random() - 0.5) * 10, z = b.z + (ctx.random() - 0.5) * 4;
  return { x, y: (ctx.place.terrain.heightAt(x, z) ?? 0) + 0.3, z };
}
// ГОНКА ВООРУЖЕНИЙ: the gun this player is on, and the step up a kill earns
const ladder = (ctx) => (ctx.place.state?.mode === "gungame" ? modeOf(ctx).ladder ?? null : null);
function ggArm(ctx) { const L = ladder(ctx), s = ctx.self.state; if (!L) return; s.gg = Math.min(s.gg ?? 0, L.length - 1); s.weapon = L[s.gg]; fullAmmo(s); }
function ggUp(ctx) {
  const L = ladder(ctx), s = ctx.self.state, now = ctx.now(); if (!L) return;
  s.gg = (s.gg ?? 0) + 1;
  if (s.gg >= L.length) { s.gg = L.length - 1; s.ggWin = now; return; } // the referee reads it and ends the round for the team
  s.weapon = L[s.gg]; fullAmmo(s); s.reloading = false; g(ctx).reloadUntil = 0; g(ctx).swapAt = now; g(ctx).nextShotAt = now + 350;
  s.ggPop = { at: now, w: s.weapon, n: s.gg + 1, of: L.length };
  ctx.emit("playSound", { clip: SND.swap, position: ctx.self.feetPosition, volume: 0.9, pitch: 1.1 }, { audience: { player: ctx.self.id } });
  ctx.emit("screenFlash", { color: "#ffd27a", duration: 0.2, intensity: 0.2 }, { audience: { player: ctx.self.id } });
}
function respawn(ctx) {
  if (ctx.self.state.spec) ctx.self.state.spec = null;
  if (ctx.self.state.downed) ctx.self.state.downed = null; ctx.self.state.rev = 0;
  const s = ctx.self.state, m = g(ctx);
  ctx.self.feetPosition = spawnPoint(ctx, s.team);
  ctx.self.velocity = { x: 0, y: 0, z: 0 };
  standUp(ctx.self);
  s.hp = C.hp; s.dead = false; fullAmmo(s); s.reloading = false; s.crouch = false; s.prone = false;
  if (kit(ctx) && !s.owned.includes(s.weapon)) s.weapon = ORDER.find((w) => s.owned.includes(w));
  if (kit(ctx)) { const a = s.ammo[s.weapon]; if (a) { s.mag = a.mag; s.reserve = a.reserve; } }
  ggArm(ctx);
  m.reloadUntil = 0; m.respawnAt = 0; m.cycleUntil = 0;
  ctx.self.vignette = 0;
}
// The reload, u 0..1 over C.reloadMs, all in the LEFT hand (the right never leaves the grip): it leaves the
// handguard for the magazine, strips it down, flicks it away (the empty tumbles off on its own arc), drops to the
// vest pouch, brings a fresh one up, seats it with a slap, racks the charging handle and returns to the handguard.
const W = [0.03, -0.17, 0.27], WD = [0.03, -0.3, 0.27], T = [-0.16, -0.26, 0.3], P = [-0.1, -0.48, 0.36];
const CH = [0.0, 0.05, 0.49], CH2 = [0.0, 0.05, 0.56], Z3 = [0, 0, 0];
const KEYS = [[0, Z3], [0.1, W], [0.18, W], [0.28, WD], [0.34, T], [0.44, P], [0.52, P], [0.64, WD], [0.71, W], [0.77, CH], [0.82, CH2], [0.87, CH], [1, Z3]];
const ss = (x) => x * x * (3 - 2 * x);
function track(u) {
  for (let i = 0; i < KEYS.length - 1; i++) { const [u0, a] = KEYS[i], [u1, b] = KEYS[i + 1]; if (u <= u1) { const k = ss(Math.max(0, Math.min(1, (u - u0) / (u1 - u0)))); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } }
  return Z3;
}
// the M4 magazine seated, in the gun's frame (both files stand on their own bottom centre; art/m4/build.py bounds)
const MAG_AT = { x: -0.003, y: -0.043, z: 0.009 };
// the rifles that share the M4's hands and reload: each its model, magazine, sights and where the hands sit (her numbers)
const AK = { body: { id: "/cdn/value.66822db1b70a220cee85546878e7bef6332e5bf026e39863edd9984b486d6846.glb", offset: [0.007, -0.118, -0.111] }, mag: { id: "/cdn/value.927f23483b35faee2ec08eabd265e13fef9650517bf21caf713aa8ac80577f4c.glb", offset: [0, -0.219, -0.146] } }; // art/weapons/ak74/build.py, origin at the grip top
const RIFLES = {
  m4: { model: { id: "/cdn/value.aafd89b7dab4861f8de1fb615a2b35bab9f9d0b9de929a410f6cc442defc788d.glb", offset: [0, -0.02, -0.115] }, magHidden: true, mag: "/cdn/value.53a5d7faaf3bbee4c55f992700a7fa7634fb5257b250106cad9a32c5f47c47af.glb", muzzle: [0, 0.153, -0.43], HIP, ADS, ADS_ROT, R: R_ARM.at, L: L_ARM.at, MAG: MAG_AT },
  ak74: { model: AK.body, mag: AK.mag, muzzle: [0, 0.03, -0.64], HIP: { x: 0.115, y: -0.086, depth: 0.25 }, ADS: { x: 0, y: -0.084, depth: 0.07 }, ADS_ROT: { yaw: 0, pitch: 0.1 },
    // the arms sit where they sit on the M4, measured from the grip top (the M4's origin is its grip bottom, 0.1 lower)
    R: { x: 0.036, y: -0.19, z: 0.2 }, L: { x: -0.035, y: -0.135, z: -0.24 }, MAG: { x: 0, y: 0, z: 0 } },
};
// the pistols (art/weapons/pm, art/weapons/glock): held out at arm's length, both hands on the grip; origin at the grip
const PISTOL = (body, mag, rear, muzzle) => ({ model: body, mag, muzzle, HIP: { x: 0.12, y: -0.12, depth: 0.3 }, ADS: { x: 0, y: -rear - 0.003, depth: 0.3 }, ADS_ROT: { yaw: 0, pitch: 0 }, // pulled back toward the hands (creator, 2026-11-28)
  R: { x: 0.03, y: -0.185, z: 0.155 }, L: { x: -0.05, y: -0.19, z: 0.12 }, MAG: { x: 0, y: 0, z: 0 } });
RIFLES.pm = PISTOL({ id: "/cdn/value.657873db334549fd8d544ab487aab7f854e82147fa8c4d4d3f8fe47724f38593.glb", offset: [0, -0.086, -0.048] }, { id: "/cdn/value.47479aaba04de4f5967e2509afc6af884463e8ad8991c2bb3c8735b041f6f2a6.glb", offset: [0, -0.09, 0.012] }, 0.04, [0, 0.025, -0.141]);
RIFLES.glock = PISTOL({ id: "/cdn/value.3c9853cc2d36b5a8f60426614bb92357a56f422864ddd1975c3b35c0847159bd.glb", offset: [0, -0.09, -0.062] }, { id: "/cdn/value.cd085321fbc86e1220fb6d4f995516711534fbb5ed5f4fcde3328814aef15ec6.glb", offset: [0, -0.099, 0.017] }, 0.0434, [0, 0.029, -0.17]);
// MP5 and Сайга-12 (art/weapons/mp5, art/weapons/saiga): held like the АК, origin at the grip top; eye 0.2 m behind the rear sight
const LONG = (body, mag, rear, muzzle) => ({ model: body, mag, muzzle, HIP: { x: 0.115, y: -rear[1] + 0.002, depth: 0.2 + rear[2] + 0.22 }, ADS: { x: 0, y: -rear[1] + 0.003, depth: 0.2 + rear[2] }, ADS_ROT: { yaw: 0, pitch: 0.1 },
  R: { x: 0.036, y: -0.19, z: 0.2 }, L: { x: -0.035, y: -0.135, z: -0.24 }, MAG: { x: 0, y: 0, z: 0 } });
RIFLES.mp5 = LONG({ id: "/cdn/value.153de41286b7baa2c9ff79273b25f3fc1967070a1de53debfe4e3125d9f72511.glb", offset: [-0.006, -0.109, -0.037] }, { id: "/cdn/value.590cb6c215bb0790ed503c5da1ab46216ca82f189c74bcd99ba93720e077ca4f.glb", offset: [0, -0.199, -0.142] }, [0, 0.082, 0.03], [0, 0.025, -0.4]);
RIFLES.mp5.R = { x: 0.03, y: -0.215, z: 0.155 }; // the right fist closed on the MP5 grip, not under it (creator, 2026-11-28)
RIFLES.saiga = LONG({ id: "/cdn/value.29d97547b7f987795efca6dcbe3464f9e5976c1fe8eb2004c74748be8224e7d8.glb", offset: [0.009, -0.112, -0.121] }, { id: "/cdn/value.e9f57c60373468c928296e0e7169a1f6f7e6ca1799820d13a586c2fdc5a9bd01.glb", offset: [0, -0.148, -0.118] }, [0, 0.088, -0.175], [0, 0.032, -0.665]);
RIFLES.pkm = LONG({ id: "/cdn/value.a361da3428b51ef0ec24b916c1d23edc1a794a934b95437ffcfef1311b25c0a7.glb", offset: [-0.011, -0.137, -0.171] }, { id: "/cdn/value.82793010fadca58d3bfa98a7203aecc8b4012220f50f28a5d3afb6bcb22633a5.glb", offset: [0.052, -0.16, -0.127] }, [0, 0.1, -0.174], [0, 0.042, -0.783]); // ПКМ (art/weapons/pkm)
RIFLES.obrez = LONG({ id: "/cdn/value.2bd99819ad94208402bd9eb2cf65a1c1ba0b783e8faf33970d930cbf063f1b6c.glb", offset: [0, -0.107, -0.133] }, { id: "/cdn/value.5c23455365778861a09f3bc474bac62e902bde94e1ef49ec4715557de5f27d9e.glb", offset: [0, 0.021, -0.097] }, [0, 0.059, -0.04], [0, 0.032, -0.37]); // ОБРЕЗ (art/weapons/obrez)
RIFLES.ksvk = LONG({ id: "/cdn/value.0820983c16df76857bb27325f435c2b3d7726ea50b1890e68f8a570dca2c3a0f.glb", offset: [0.017, -0.164, -0.593] }, { id: "/cdn/value.1a9723b73daa2b1e2859c3f2bb0ce72e754f928201045b04004f597327e6fc67.glb", offset: [0, -0.171, 0.17] }, [0, 0.135, 0.347], [0, 0.03, -1.115]); // КСВК (art/weapons/ksvk)
RIFLES.val = LONG({ id: "/cdn/value.edbd888a3a55225483960dd9bcb85dbd015e811b05a5ae31ac7f8d594770d5c6.glb", offset: [0, -0.115, -0.079] }, { id: "/cdn/value.4b80e9b65113c1b888761ed7f72e6f8a3a075554b56543426fec6cf616edb210.glb", offset: [0, -0.178, -0.112] }, [0, 0.087, -0.16], [0, 0.03, -0.545]); // АС «ВАЛ» (art/weapons/val): held like the АК, no rigged arms yet
RIFLES.aps = PISTOL({ id: "/cdn/value.0572a30857f2b13e3178286960deb5d40a11cf2b82e4da7b75e8f1593089df15.glb", offset: [0, -0.133, -0.053] }, { id: "/cdn/value.fada8b4be1ff46d3dbac6ba057adf164f44c9349ea92e34e03ff65f8067e9510.glb", offset: [0, -0.142, 0.025] }, 0.051, [0, 0.026, -0.176]); // АПС СТЕЧКИН (art/weapons/aps)
RIFLES.bizon = LONG({ id: "/cdn/value.862e4e4eab24fbc9ef6f990a69cc59010f5e9ad3377672b944ab8add7e28732b.glb", offset: [0, -0.113, -0.009] }, { id: "/cdn/value.6ea002e5108c2be639895e91caf23e446efd8d3ee09d47ee86ee55d59dc89cc5.glb", offset: [0, -0.048, -0.24] }, [0, 0.073, -0.15], [0, 0.035, -0.395]); // ПП-19 БИЗОН (art/weapons/bizon)
RIFLES.svd = LONG({ id: "/cdn/value.746c3c4affb93ccd16c2c29f1326e3ffdf6526a09929fb0e8fe9b8232c1203e9.glb", offset: [0, -0.1, -0.277] }, { id: "/cdn/value.1fe2898c9c22f5325c537b548933f227dd9a1288326d5e755b7498346e86a8a0.glb", offset: [0, -0.14, -0.1] }, [0, 0.12, 0.12], [0, 0.035, -0.9]); // СВД (art/weapons/svd): the eye at the scope
RIFLES.mk14 = LONG({ id: "/cdn/value.af48d2c934e865bf4bddc6332a7d92e147bc7d50fc6d987b076d6217fbf35a35.glb", offset: [0, -0.1, -0.277] }, { id: "/cdn/value.c8fbe6cfe554937685ecfcf960a46e356e1b52a68d01ed436f7a2a748a3d47e2.glb", offset: [0, -0.14, -0.1] }, [0, 0.12, 0.12], [0, 0.035, -0.9]); // МК14 (art/weapons/mk14): built in the СВД's frame, grip at the origin
// the three new guns' arms were rigged around their own eye point (art/fp-arms-rig/<w>.json hip): the gun stands there, or the shoulders and the eye disagree
RIFLES.pkm.ADS = { ...RIFLES.pkm.ADS, depth: 0.32 }; RIFLES.obrez.ADS = { ...RIFLES.obrez.ADS, depth: 0.3 }; // the eye a hand further back down the sights: the receiver no longer fills the screen (her pick)
RIFLES.pkm.HIP = { x: 0.165, y: -0.185, depth: 0.38 }; RIFLES.obrez.HIP = { x: 0.12, y: -0.092, depth: 0.3 }; RIFLES.ksvk.HIP = { x: 0.14, y: -0.19, depth: 0.6 };
const VM_KICK = { m4: { push: 1, flip: 1, snap: 1 }, ak74: { push: 1.2, flip: 1.15, snap: 0.9 }, mp5: { push: 0.65, flip: 0.7, snap: 1.35 },
  saiga: { push: 1.9, flip: 1.6, snap: 0.75 }, pm: { push: 0.8, flip: 2.2, snap: 1.2 }, glock: { push: 0.75, flip: 2, snap: 1.25 }, sniper: { push: 1, flip: 1, snap: 0.8 },
  pkm: { push: 1.3, flip: 0.9, snap: 0.85 }, obrez: { push: 2.4, flip: 2.2, snap: 0.6 }, ksvk: { push: 1.6, flip: 1.4, snap: 0.6 }, val: { push: 0.8, flip: 0.85, snap: 1.2 }, aps: { push: 0.7, flip: 1.8, snap: 1.3 }, bizon: { push: 0.6, flip: 0.65, snap: 1.4 }, svd: { push: 1.4, flip: 1.3, snap: 0.7 }, mk14: { push: 1.2, flip: 1.3, snap: 0.7 } };
// НОВЫЕ СТВОЛЫ (creator 2026-12-07 «смоделируй новое оружие, рпг-7, MG3, M249»): models art/weapons/<id>/build.py; hands and stance borrow the ПКМ's
RIFLES.m249 = LONG({ id: "/cdn/value.a19d3463652a027248ed9bc0002b638d0883bda2e47e353ff3d10d8eae6bee94.glb", offset: [0.005, -0.14, -0.178] }, { id: "/cdn/value.dd9bc79aa6b9fcc3e0df89c51556ece8eae4919dcdf5268cc4de4b8851493a37.glb", offset: [-0.04, -0.16, -0.07] }, [0, 0.09, 0.04], [0, 0.036, -0.73]);
RIFLES.mg3 = LONG({ id: "/cdn/value.1ee89a79530ee5b241b78031961235dab00e20d3114eab4ec42fb1a99c6f9d9d.glb", offset: [0.012, -0.14, -0.083] }, { id: "/cdn/value.70490da161b7a7049043a7adc1887b8264a870bda6cea6af6b6e1a64100285b0.glb", offset: [-0.052, -0.06, -0.04] }, [0, 0.082, 0.1], [0, 0.034, -0.6]);
RIFLES.rpg7 = LONG({ id: "/cdn/value.9034940d559317e9fd51b4a326874ecad48405ffcee523ad36101d3596670bfc.glb", offset: [-0.016, -0.116, 0.132] }, { id: "/cdn/value.b04e03624e9c127b5204d177689ca813131258978d1308ee371f311d382e04ac.glb", offset: [0, 0.002, -0.53] }, [0, 0.091, 0.005], [0, 0.045, -0.76]);
RIFLES.minigun = LONG({ id: "/cdn/value.35ae1e40aa8f99f915bc0a26649a099a04cf9ffd68699a4a44102d881bb339a6.glb", offset: [0.017, -0.14, -0.218] }, { id: "/cdn/value.d4e93ac9e9fe10a529d9ae468ee08a8911a268b88c0b55c0ffb5ea46bc890f03.glb", offset: [-0.114, -0.13, 0.05] }, [0, 0.185, 0.02], [0, 0.045, -0.69]); // МИНИГАН (creator 2026-12-08; art/weapons/minigun/build.py), CONFLICT ZONE only
FP.m249 = { id: "/cdn/value.25947185a8249e92ab70d4722e83ba00bbe6d4b59eac792bb7a9154259d5d24c.glb", offset: [0, -0.9508, 0] }; // art/fp-arms-rig/cfg_m249.py
FP.mg3 = { id: "/cdn/value.56410d8f72a7bb003f40eba91b41162209fc4fc6f814238c83eaf267d110ba4a.glb", offset: [0, -0.9508, 0] }; FP.rpg7 = { id: "/cdn/value.c9a9df431ebe110713c7493587b94c57f141fc556c136bb9da42db716e1fc843.glb", offset: [0, -0.9508, 0] }; // art/fp-arms-rig/cfg_mg3.py, cfg_rpg7.py
for (const k of ["m249", "mg3", "rpg7", "minigun"]) { RIFLES[k].ADS = { ...RIFLES.pkm.ADS, ...RIFLES[k].ADS, depth: 0.32 }; RIFLES[k].HIP = RIFLES.pkm.HIP; FP[k] ??= FP.pkm; }
VM_KICK.m249 = { push: 1.1, flip: 0.8, snap: 0.9 }; VM_KICK.mg3 = { push: 1.2, flip: 1.0, snap: 1.0 }; VM_KICK.rpg7 = { push: 3, flip: 2.5, snap: 0.5 }; VM_KICK.minigun = { push: 0.9, flip: 0.45, snap: 1.2 };
const BACK_GUN = { feetPosition: { x: 0, y: -0.05, z: -0.24 }, rotation: { yaw: 90, pitch: -55, roll: 0 } }; // her pick, tuned on a range dummy
// the spetsnaz (CONFLICT ZONE) wears it at a flatter slant, stock over the right shoulder, muzzle down to the left hip (creator 2026-11-30 «и на спине тоже»; fitted on her body in the raid)
// creator 2026-12-01 «оружие за спиной по бокам рюкзака, а когда рюкзака нет, то на спину»: the CZ fighter slings on Spine1 (below the aiming chest); with the pack the gun stands upright on the pack's right side, without it lies across the back (values measured on his body)
const hl6 = (s, hub, raid) => (hub ? (s.mr?.kit?.helmet ?? 0) : raid ? (s.mrHelmet?.lvl ?? 0) : 0);
const czBag = (ctx) => !!ctx.getObject(ctx.self.id + "/bag")?.visible;
const backBone = (ctx) => (isCZ(ctx) ? "Spine1" : "Spine"); // creator 2026-12-05 «положение оружия всё ище криво»: the blocky rig has no Spine2, so the sling hung off nothing and floated beside him; Spine is its upper chest
const backRot = (ctx) => (isCZ(ctx) ? (czBag(ctx) ? { yaw: 0, pitch: -60, roll: 0 } : { yaw: 0, pitch: 0, roll: 0 }) : bodyFor(ctx) === SPETSNAZ ? { x: -0.464, y: -0.605, z: -0.041, w: 0.645 } /* measured on the blocky body: diagonal across the back, muzzle to the left hip */ : BACK_GUN.rotation);
const backPos = (ctx) => (isCZ(ctx) ? (czBag(ctx) ? { x: -0.35, y: -0.05, z: 0.14 } /* seen beside the vest, moved ~14 cm back onto the pack side */ : { x: 0, y: 0, z: 0 }) : bodyFor(ctx) === SPETSNAZ ? { x: -0.131, y: 0.039, z: -0.323 } /* 27 cm behind the chest on Spine */ : BACK_GUN.feetPosition); // creator 2026-11-30 «на спине тоже»: out over the backpack, muzzle above the shoulder (her pick, tried on the twin)
const ORDER = ["m4", "ak74", "val", "bizon", "svd", "mk14", "aps", "mp5", "saiga", "pm", "glock", "sniper", "pkm", "obrez", "ksvk", "m249", "mg3", "rpg7", "minigun"];
const SCOPED = (w) => w === "sniper" || w === "ksvk" || w === "svd" || w === "mk14"; /* СВД and МК14 carry optics too (creator 2026-12-07) */ // the guns that look through glass (КСВК: creator's new guns, 2026-11-29)
const REST = { gx: 0, gy: 0, gz: 0, yaw: 0, pitch: 0, roll: 0, hx: 0, hy: 0, hz: 0, mx: 0, my: 0, mz: 0, mr: 0, mp: 0, mv: true };
function reloadPose(u, on, m, ctx) {
  if (!on || u <= 0) { m.relBeat = 0; return REST; }
  const h = track(u);
  // beats: the empty leaves the hand, the slap seats the fresh one, the rack jolts the gun back
  if (u >= 0.34 && (m.relBeat ?? 0) < 1) { m.relBeat = 1; m.throwFrom = [h[0] - W[0], h[1] - W[1], h[2] - W[2]]; }
  if (u >= 0.71 && m.relBeat < 2) { m.relBeat = 2; m.kickV += 5; }
  if (u >= 0.82 && m.relBeat < 3) { m.relBeat = 3; m.kickV += 4; }
  // the magazine: seated, in the hand, flying, gone, then the fresh one in the hand, then seated
  let mx = 0, my = 0, mz = 0, mr = 0, mp = 0, mv = true;
  if ((u > 0.18 && u < 0.34) || (u >= 0.52 && u < 0.71)) { mx = h[0] - W[0]; my = h[1] - W[1]; mz = h[2] - W[2]; }
  else if (u >= 0.34 && u < 0.52) {
    const t = ((u - 0.34) * C.reloadMs) / 1000, f = m.throwFrom ?? [0, -0.1, 0];
    mx = f[0] - 1.3 * t; my = f[1] + 0.5 * t - 4.5 * t * t; mz = f[2] + 0.25 * t; mr = t * 600; mp = t * 260;
    mv = u < 0.47;
  }
  // the gun turns its magazine well toward the left hand, steady otherwise
  const tilt = ss(Math.min(1, u / 0.1)) * ss(Math.min(1, (1 - u) / 0.12));
  const rack = u > 0.74 && u < 0.9 ? Math.sin(((u - 0.74) / 0.16) * Math.PI) : 0;
  const seat = u > 0.69 && u < 0.75 ? Math.sin(((u - 0.69) / 0.06) * Math.PI) : 0;
  return { gx: -0.05 * tilt, gy: -0.04 * tilt + 0.01 * seat, gz: 0.1 * tilt, yaw: 15 * tilt - 6 * rack, pitch: 6 * tilt + 3 * seat, roll: 25 * tilt - 10 * rack,
    hx: h[0], hy: h[1], hz: h[2], mx, my, mz, mr, mp, mv };
}
// the bolt: after a shot the right hand leaves the wrist, lifts and runs the bolt back and home, returns.
// the reload: bolt open, the gun rolls toward you, the left hand thumbs rounds into the action, bolt home.
function sniperPose(ctx, s, m, now) {
  const P = { gx: 0, gy: 0, gz: 0, yaw: 0, pitch: 0, roll: 0, hx: 0, hy: 0, hz: 0, rx: 0, ry: 0, rz: 0, bz: 0 };
  const hand = (k, pull) => { P.rx = SN.HANDLE.x * k; P.ry = SN.HANDLE.y * k; P.rz = SN.HANDLE.z * k + pull; P.bz = pull; };
  if (s.reloading) {
    const u = 1 - Math.max(0, (m.reloadUntil - now) / (m.reloadMs ?? C.sniper.reloadMs));
    const tilt = ss(Math.min(1, u / 0.12)) * ss(Math.min(1, (1 - u) / 0.12));
    const open = u < 0.15 ? ss(u / 0.15) : u > 0.85 ? 1 - ss((u - 0.85) / 0.1) : 1;
    hand(Math.min(1, tilt * 1.5), 0.075 * open);
    const feed = u > 0.2 && u < 0.82 ? ss(Math.min(1, (u - 0.2) / 0.08)) * ss(Math.min(1, (0.82 - u) / 0.08)) : 0;
    const push = Math.abs(Math.sin(u * Math.PI * 10)) * feed; // a round a press
    P.hx = 0.03 * feed; P.hy = 0.1 * feed - 0.025 * push; P.hz = 0.2 * feed;
    Object.assign(P, { gx: -0.04 * tilt, gy: -0.03 * tilt, gz: 0.06 * tilt, yaw: 8 * tilt, pitch: 5 * tilt, roll: 22 * tilt });
    return P;
  }
  if (m.cycleAt && now >= m.cycleAt && now < m.cycleUntil) {
    const u = (now - m.cycleAt) / C.sniper.cycleMs;
    const k = u < 0.2 ? ss(u / 0.2) : u > 0.7 ? 1 - ss((u - 0.7) / 0.3) : 1;
    const pull = u < 0.2 ? 0 : u < 0.42 ? ss((u - 0.2) / 0.22) : u < 0.62 ? 1 - ss((u - 0.42) / 0.2) : 0;
    hand(k, 0.075 * pull);
    P.roll = 10 * k; P.yaw = 3 * k; P.gy = -0.015 * k;
  }
  return P;
}
// ПОМОЩЬ В ПРИЦЕЛЕ (creator's ask, 2026-11-29): a toggle in the menu, on by default. Her picks: a target inside 3° (5° in the sight,
// or 0.7 m off the line up close) bends the shot to its chest; the red dot pulls 60% onto it; each shot pulls the look 25% toward it.
const AA = { cone: 3, coneAds: 5, reach: 0.7, snap: 0.6, track: 0.25, spread: 0.35 };
const AA999 = { cone: 70, coneAds: 70, reach: 50, snap: 1, track: 1, spread: 0 }; // "999 мощности, по приколу" (creator, 2026-11-29): the head, from anywhere in front
function assistTarget(ctx, ray, s, ads, range) {
  if (s.aimAssist === false || !ray) return null;
  const max = s.aimAssist === "max", A = max ? AA999 : AA, o = ray.origin, d = ray.direction; let best = null, bestA = Infinity;
  for (const r of ctx.query({ anyTags: ["bot", "player", "dummy"], center: o, radius: range })) {
    if (r.id === ctx.self.id || r.state?.dead || (s.team && r.state?.team === s.team) || (!s.team && ctx.self.party?.id && ctx.place.players?.find?.((p) => p.id === r.id)?.party?.id === ctx.self.party.id)) continue;
    const f = r.feetPosition; if (!f) continue;
    const c = { x: f.x - o.x, y: f.y + (max ? (r.state?.crouch ? 1.12 : 1.62) : r.state?.crouch ? 0.9 : 1.25) - o.y, z: f.z - o.z }, l = Math.hypot(c.x, c.y, c.z);
    if (l < 0.5) continue;
    const a = Math.acos(Math.max(-1, Math.min(1, (c.x * d.x + c.y * d.y + c.z * d.z) / l))) * 180 / Math.PI;
    const lim = Math.min(max ? 70 : 9, Math.max(ads ? A.coneAds : A.cone, Math.atan(A.reach / l) * 180 / Math.PI));
    if (a < lim && a < bestA) { bestA = a; best = { x: c.x / l, y: c.y / l, z: c.z / l }; }
  }
  return best;
}
function pullLook(m, d0, to, k) { // the eye's recoil channel (camera.js adds climb/climbX once): yaw by atan2(-x,-z), pitch by y
  const y0 = Math.atan2(-d0.x, -d0.z), y1 = Math.atan2(-to.x, -to.z), p0 = Math.asin(Math.max(-1, Math.min(1, d0.y))), p1 = Math.asin(Math.max(-1, Math.min(1, to.y)));
  m.climbX = (m.climbX ?? 0) + Math.atan2(Math.sin(y1 - y0), Math.cos(y1 - y0)) * k; m.climb = (m.climb ?? 0) + (p1 - p0) * k;
}

const OWNER = "pa_9de45b835f50d39793df38dc9b01b2e4"; // АДМИН-ПАНЕЛЬ (creator 2026-12-01): the world's creator alone opens it
// Standalone shell: the signed-in email is the only rights source. The old
// OWNER-uid admins-table sync in onSpawn is gone — state.isAdmin from a save
// or the SQL `admins` table no longer grants the built-in panel to anyone
// but artemit686@gmail.com (state.email, set by src/main.js/src/auth.js).
const ADMIN_EMAIL = "artemit686@gmail.com";
const uidOf = (ctx) => ctx.self.userId ?? (ctx.world.players ?? []).find((p) => p.id === ctx.self.id)?.userId;
const isAdminEmail = (ctx) => String(ctx?.self?.state?.email ?? "").trim().toLowerCase() === ADMIN_EMAIL;
function loadBans(ctx) { ctx.sql`SELECT user_id, name FROM bans ORDER BY at DESC LIMIT 50`.then((r) => { ctx.self.state.adminBans = (r?.rows ?? []).map((b) => ({ u: b.user_id, n: b.name })); }).catch(() => {}); }
function loadNotes(ctx) { ctx.sql`SELECT user_id, text FROM admin_notes ORDER BY at DESC LIMIT 100`.then((r) => { ctx.self.state.adminNotes = Object.fromEntries((r?.rows ?? []).map((b) => [b.user_id, b.text])); }).catch(() => { ctx.self.state.adminNotes = {}; }); }
function loadAdmins(ctx) { ctx.sql`SELECT user_id, name FROM admins ORDER BY at DESC LIMIT 50`.then((r) => { ctx.self.state.adminList = (r?.rows ?? []).map((b) => ({ u: b.user_id, n: b.name })); }).catch(() => {}); }
// ОБЪЯВЛЕНИЯ (creator 2026-12-02 «делай всё»): her pick of set lines, so the banner only ever says the game's words
export const ANN = ["ОБНОВЛЕНИЕ ЧЕРЕЗ 5 МИНУТ", "РЕСТАРТ СЕРВЕРА ЧЕРЕЗ 1 МИНУТУ", "ИВЕНТ: ВСЕ В CONFLICT ZONE", "ВСЕ В МЕТРО", "ДВОЙНОЙ ЛУТ ВКЛЮЧЁН", "СОЗДАТЕЛЬ НА СЕРВЕРЕ"];
const ANN_PRE = "ОБЪЯВЛЕНИЕ: ";
export function onAnnSent(ctx, r, p) {
  const s = ctx.self.state; if (!r?.ok) { s.adminMsg = { t: "чат не пропустил: " + (r?.error?.message ?? "ошибка"), at: Date.now() }; return; }
  ctx.world.state.adminAnn = { custom: true, by: ctx.self.userId ?? uidOf(ctx), at: Date.now() }; logA(ctx, "своё объявление: " + (p?.t ?? "")); s.adminMsg = { t: "объявление ушло всем", at: Date.now() };
}
export function onAnnHist(ctx, r, p) { // every machine reads the admin's line back out of Spawn's chat
  const lines = (r?.ok ? r.data?.lines : null) ?? [], hit = lines.filter((l) => l?.by?.userId === p.by && String(l.text ?? "").startsWith(ANN_PRE)).pop();
  if (hit) ctx.session.ann = { at: p.at, t: String(hit.text).slice(ANN_PRE.length) };
  else if ((p.n ?? 0) < 2) ctx.after(1, "annRetry", { ...p, n: (p.n ?? 0) + 1 });
}
export function onChatLog(ctx, r, p) { const lines = (r?.ok ? r.data?.lines : null) ?? []; ctx.self.state.adminChat = { u: p.u, n: p.n, at: Date.now(), lines: lines.filter((l) => l?.by?.userId === p.u).slice(-15).map((l) => String(l.text ?? "").slice(0, 160)) }; } // ЧАТ ИГРОКА: for reading a complaint
export function annRetry(ctx, p) { ctx.job("chat:history", { scope: "say" }, "onAnnHist", p); }
// ЖУРНАЛ: every admin act, kept across rooms; only the creator and admins can write it
function logA(ctx, act, target) { const by = ctx.self.displayName ?? (ctx.world.players ?? []).find((p) => p.id === ctx.self.id)?.displayName ?? "админ"; ctx.sql`INSERT INTO admin_log (at, by_name, act, target) SELECT ${new Date().toISOString()}, ${by}, ${act}, ${target ?? null} WHERE (@caller = 'pa_9de45b835f50d39793df38dc9b01b2e4' OR EXISTS (SELECT 1 FROM admins WHERE user_id = @caller))`.then(() => { if (ctx.self.state.adminOpen) loadLog(ctx); }).catch(() => {}); }
function loadLog(ctx) { ctx.sql`SELECT at, by_name, act, target FROM admin_log ORDER BY id DESC LIMIT 25`.then((r) => { ctx.self.state.adminLog = (r?.rows ?? []).map((x) => ({ at: x.at, b: x.by_name, a: x.act, t: x.target })); }).catch(() => {}); }
// what an admin's press does on the target's own machine
function adminApply(ctx, c) {
  const s = ctx.self.state;
  if (c.k === "cash") mrGift(ctx, { n: c.n, set: c.set, admin: true });
  else if (c.k === "give") adminGive(ctx, c.it);
  else if (c.k === "heal") { if (s.dead) return; s.hp = C.hp; s.downed = null; s.rev = 0; if (s.raid) s.rad = 0; ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-medkit-bandage-heal.mp3", position: ctx.self.feetPosition, volume: 0.7 }, { audience: { player: ctx.self.id } }); }
  else if (c.k === "kick") { if (inLobby(ctx)) return; s.flying = false; s.travelAt = ctx.now(); s.summonTo = null; ctx.cross(ctx.self, "+lobby"); }
  else if (c.k === "kill") { if (s.dead || s.adminGod) return; s.lastBy = { id: null, name: "АДМИН", team: null, head: false, w: "rad" }; s.hp = 0; } // УБИТЬ
  else if (c.k === "size") { const v = [0.5, 1, 1.6].includes(c.v) ? c.v : 1; ctx.self.scale = v; s.adminSize = v; } // ВЕЛИКАН · КРОШКА
  else if (c.k === "dmg") s.adminDmg = Date.now() + 60000; // УРОН ×2 на минуту
  else if (c.k === "take") { const mr = { ...(s.mr ?? {}) }; mr.loot = { ...(mr.loot ?? {}) }; if (mr.loot[c.item] > 0) { mr.loot[c.item]--; if (!mr.loot[c.item]) delete mr.loot[c.item]; s.mr = mr; } }
  else if (c.k === "kit") { if (s.raid || s.dead) return; s.weapon = c.w; s.mag = stats(s).mag; s.reserve = stats(s).reserve; s.reloading = false; if (Array.isArray(s.owned) && !s.owned.includes(c.w)) s.owned = [...s.owned, c.w]; }
  else if (c.k === "rollback") { if (s.mrPrev?.mr && !s.raid) { s.mr = s.mrPrev.mr; s.mrGot = { from: "АДМИН", n: 0, item: "откат к началу рейда", at: ctx.now() }; } }
  else if (c.k === "xp") gainXp(ctx, Math.max(1, Math.floor(c.n || 0)), "от админа"); // +ОПЫТ
  else if (c.k === "launch") { if (s.dead) return; const v = ctx.self.velocity ?? { x: 0, y: 0, z: 0 }; ctx.self.velocity = { x: v.x, y: 16, z: v.z }; s.prone = false; s.crouch = false; ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-whoosh-launch-upward-air-burst.mp3", position: ctx.self.feetPosition, volume: 0.8 }); } // ПОДБРОСИТЬ
  else if (c.k === "strip") { if (!s.raid) return; const R2 = { ...s.raid, kit: { ...(s.raid.kit ?? {}), gun: null, gun2: null, armor: 0, helmet: 0 }, bag: [] }; s.raid = R2; s.weapon = "pm"; fullAmmo(s); s.nades = {}; } // СНЯТЬ СНАРЯГУ В РЕЙДЕ
  else if (c.k === "megaFree") { const mr = { ...(s.mr ?? {}) }; mr.megaFree = (mr.megaFree ?? 0) + 1; s.mr = mr; s.mrGot = { from: "АДМИН", n: 0, item: "ящик МЕГАОРУЖИЕ: открой в бункере бесплатно", at: ctx.now() }; } // МЕГАЯЩИК В ПОДАРОК
  else if (c.k === "goldT") { const mr = { ...(s.mr ?? {}) }; mr.gold = (mr.gold ?? 0) + 1; s.mr = mr; s.mrGot = { from: "АДМИН", n: 0, item: "золотой билет", at: ctx.now() }; } // ЗОЛОТОЙ БИЛЕТ
  else if (c.k === "glow") { s.adminGlow = Date.now() + 60000; ctx.emit("highlightSet", { target: ctx.self.id, color: "#ff4a3a", style: "xray", duration: 60, intensity: 1.4 }, { audience: "all" }); } // ПОДСВЕТКА СКВОЗЬ СТЕНЫ
  else if (c.k === "dance") { if (s.dead) return; const E = EMOTES.find((e) => e.k === "dance"); s.emote = { k: E.k, until: ctx.now() + 8000 }; s.turnTo = "none"; ctx.self.anim.emote = { clip: E.clip, loop: "loop", weight: 6, blendIn: 0.25 }; } // ТАНЦУЙ: 8 s, a move ends it sooner
}
const ADM_BOLT = `fx
pop bolt burst=16 on=line(60,0,1,0).c(30) life=.12..0.3 size=.5..1.4 col=hdr(4,4.5,6) a=1>0 sz=$size*(1>.3) r=sprite(soft-disc,add)
pop spark burst=40 on=disc(1.5) life=.4..0.9 v=up(4..9)+sdir()*3 size=.05..0.12 acc=grav() col=hdr(4,4,5) a=1>0 r=sprite(ember,add,velocity,.03)
pop smoke burst=8 on=disc(1) life=1.5..2.5 v=up(1..2) size=.8..1.4 acc=buoy(.4)+drag(1) col=<.2,.2,.22> a=0>.1:.6>.7:.3>0 sz=$size*(.6>2) r=sprite(smoke-puff,alpha)
pop glow burst=1 life=.35 a=1>0 r=light(<.7,.8,1>,600,80)`;
const ADM_BOOM = `fx
pop flash burst=1 life=.25 size=12 col=hdr(8,5,2) a=1>0 sz=$size*(.5>1.4) r=sprite(soft-disc,add)
pop fire burst=50 on=sphere(.6) life=.5..1.1 v=sdir()*(5..11)+up(2) size=.8..1.6 acc=drag(3)+buoy(1.5) col=hdr(5,2.4,.6)>.4:hdr(2,.6,.1)>hdr(.3,.1,.05) a=1>.6:.8>0 sz=$size*(.6>1.8) rot=spin(.5) r=sprite(flame-wisp,add)
pop smoke burst=30 on=sphere(1) life=2.5..4 v=sdir()*(2..4)+up(3) size=2..3.2 acc=drag(1.5)+buoy(.6) col=<.18,.16,.15> a=0>.1:.75>.6:.5>0 sz=$size*(.6>2.2) rot=spin(.2) r=sprite(smoke-puff,alpha)
pop debris burst=30 on=sphere(.4) life=1..2 v=sdir()*(6..12)+up(5) size=.05..0.12 acc=grav() col=<.2,.18,.15> a=1 floor=bounce(.3) r=sprite(soft-disc,alpha)
pop light burst=1 life=.6 r=light(<1,.6,.25>,300*(1>0),30)`;
const ADM_SMOKE = `fx
pop smoke burst=90 on=disc(14) life=40..55 v=up(.2..0.5)+sdir()*.3 size=3..5 acc=drag(.8)+curl(.2)*.3 col=<.62,.62,.6> a=0>.05:.85>.85:.85>0 sz=$size*(.6>1.4) rot=spin(.05) r=sprite(smoke-puff,alpha)`;
const ADM_MARK = `fx
pop ring rate=6 on=disc(9).c(.1) life=.8 v=up(.3) size=.4 col=hdr(4,.6,.3) a=1>0 r=sprite(soft-disc,add)`;
const ADM_SIREN = "cdn/moodboard-realistic-gritty/sfx-soviet-air-raid-siren-wailing-distant-echo.mp3";
const SAVI_GIFT_FX = `fx
pop confetti burst=70..90 life=1.6..2.4 v=up(3..5)+sdir()*(1.5..3) size=.05..0.09 spin=-9..9 acc=grav()*.35+drag(1.8) col=<1,.45,.8>..<1,.85,.4> a=1>.75:1>0 sz=$size rot=$age*$spin r=sprite(soft-disc,alpha)
pop hearts burst=10..14 life=1.4..2 v=up(1..1.8)+sdir()*.6 size=.12..0.2 acc=buoy(.4)+drag(1.2) col=hdr(2.4,.6,1.4) a=0>.15:1>.7:1>0 sz=$size*(.6>1.2) r=sprite(soft-disc,add)
pop glow burst=1 life=.8 r=light(<1,.5,.8>,30*(1>0),6)`;
const ADM_FW = `fx
pop shell burst=6 on=disc(4).c(1) life=1.1..1.5 v=up(16..20)+sdir()*2 size=.12 acc=grav()*.9+drag(.3) col=hdr(4,3,1.5) a=1 r=sprite(ember,add,velocity,.05)
pop star on=@shell burst=60 life=1.2..2 v=sdir()*(6..9) size=.06..0.1 acc=grav()*.35+drag(1.4) col=<1,.35,.2>><1,.85,.3> a=(1>.6:1>0)*flick(9,.4) r=sprite(ember,add,velocity,.03)
pop flash on=@shell burst=1 life=.35 r=light(<1,.7,.4>,40,30)`;
function adminFxTick(ctx, m) { // СИРЕНА · САЛЮТ · ЗАМЕДЛЕНИЕ: place-wide beats each machine plays once
  const P = ctx.place.state ?? {}, now = Date.now();
  const sr = P.adminSiren; if (sr && sr.at !== m.sirenAt) { m.sirenAt = sr.at; if (now - sr.at < 15000) ctx.emit("playSound", { clip: ADM_SIREN, volume: 0.9 }, { audience: { player: ctx.self.id } }); }
  const fw = P.adminFw; if (fw && fw.at !== m.fwAt) { m.fwAt = fw.at; if (now - fw.at < 8000) for (let i = 0; i < 3; i++) ctx.spawn({ audience: "local", lifetime: 6, feetPosition: { x: fw.x + (i - 1) * 6, y: fw.y, z: fw.z + (i % 2) * 4 }, fx: { script: ADM_FW } }); if (now - fw.at < 8000) ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-firework-burst-crackle.mp3", volume: 0.8 }, { audience: { player: ctx.self.id } }); }
  const gf = P.adminGift; if (gf && gf.at !== m.giftAt) { m.giftAt = gf.at; if (now - gf.at < 6000) { ctx.spawn({ audience: "local", lifetime: 4, feetPosition: { x: gf.x, y: gf.y, z: gf.z }, fx: { script: SAVI_GIFT_FX } }); ctx.emit("playSound", { clip: "cdn/moodboard-toon-vibrant/sfx-gift-box-open-sparkle-chime-celebration.mp3", volume: 0.8 }, { audience: { player: ctx.self.id } }); } }
  const qk = P.adminQuake; if (qk && qk.at !== m.quakeAt) { m.quakeAt = qk.at; if (now - qk.at < 3000) { ctx.emit("screenShake", { intensity: 0.9, duration: 6 }, { audience: { player: ctx.self.id } }); ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-earthquake-deep-rumble-debris.mp3", volume: 1 }, { audience: { player: ctx.self.id } }); } } // ЗЕМЛЕТРЯСЕНИЕ
  const sk = P.adminSmoke; if (sk && sk.at !== m.smokeAt) { m.smokeAt = sk.at; if (now - sk.at < 5000) ctx.spawn({ audience: "local", lifetime: 60, feetPosition: { x: sk.x, y: sk.y, z: sk.z }, fx: { script: ADM_SMOKE } }); } // ДЫМОВАЯ ЗАВЕСА
  const as = P.adminStrike; if (as && as.at !== m.strikeAt) { // АВИАУДАР: siren, a red ring 5 s, then the bombs; each machine judges its own body
    if (m.strikeSeen !== as.at) { m.strikeSeen = as.at; if (now - as.at < 4000) { ctx.emit("playSound", { clip: ADM_SIREN, volume: 1 }, { audience: { player: ctx.self.id } }); ctx.spawn({ audience: "local", lifetime: 5, feetPosition: { x: as.x, y: as.y + 0.1, z: as.z }, fx: { script: ADM_MARK } }); } }
    if (now >= as.at + 5000) { m.strikeAt = as.at; if (now - as.at < 9000) { for (let i = 0; i < 5; i++) { const a = i * 1.26, r = i ? 5 : 0; ctx.spawn({ audience: "local", lifetime: 5, feetPosition: { x: as.x + Math.cos(a) * r, y: as.y + 0.3, z: as.z + Math.sin(a) * r }, fx: { script: ADM_BOOM } }); }
      ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-huge-explosion-blast-debris.mp3", volume: 1 }, { audience: { player: ctx.self.id } });
      const f = ctx.self.feetPosition, d = Math.hypot(f.x - as.x, f.z - as.z); if (d < 10) ctx.emit("screenShake", { intensity: 0.8, duration: 0.8 }, { audience: { player: ctx.self.id } });
      const s = ctx.self.state; if (d < 10 && !s.dead && uidOf(ctx) !== OWNER && !inLobby(ctx) && !isHub(ctx)) { s.hp = (s.hp ?? C.hp) - (d < 5 ? 200 : 70); s.lastBy = { id: null, name: "АВИАУДАР", team: null, head: false, w: "bomb" }; s.hitAt = ctx.now(); } } } }
  const tc = P.adminTorch; if (tc && now < tc.until && !(m.torch && ctx.getObject(m.torch))) m.torch = ctx.spawn({ audience: "local", lifetime: Math.max(1, (tc.until - now) / 1000), feetPosition: { attach: "camera", x: 0.15, y: -0.1, depth: 0.2 }, light: { kind: "spot", color: "#fff1d0", intensity: 9, distance: 40, angle: 26, penumbra: 0.5, aim: "forward" } }); // ТЬМА: фонарь у каждого
  { const s = ctx.self.state; for (const mn of P.adminMines ?? []) { const f = ctx.self.feetPosition; if (!s.dead && uidOf(ctx) !== OWNER && Math.hypot(f.x - mn.x, f.z - mn.z) < 1.3 && Math.abs(f.y - mn.y) < 1.5 && m.mineHit !== mn.id) { m.mineHit = mn.id; ctx.place.state.adminMines = (P.adminMines ?? []).filter((q) => q.id !== mn.id); if (ctx.getObject(mn.id)) ctx.destroy(mn.id); ctx.emit("fx", { position: { x: mn.x, y: mn.y + 0.2, z: mn.z }, script: ADM_BOOM }, { audience: "all" }); ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-huge-explosion-blast-debris.mp3", position: f, volume: 1, maxDistance: 120 }, { audience: "all" }); if (!inLobby(ctx) && !isHub(ctx)) { s.hp = (s.hp ?? C.hp) - 150; s.lastBy = { id: null, name: "МИНА", team: null, head: false, w: "bomb" }; s.hitAt = ctx.now(); } break; } } } // МИНА
  { const s = ctx.self.state; if (inLobby(ctx) && (P.adminCoins?.until ?? 0) > now && now >= (m.coinAt ?? 0)) { m.coinAt = now + 250; for (const c of ctx.query({ tags: ["adminCoin"], radius: 1.4 })) { ctx.destroy(c.id); mrGift(ctx, { n: 10000, admin: true }); ctx.emit("playSound", { clip: "cdn/moodboard-toon-vibrant/sfx-coin-pickup-bright-chime.mp3", volume: 0.7 }, { audience: { player: ctx.self.id } }); s.xpPop = { at: ctx.now(), text: "+10 000" }; } } } // ДОЖДЬ ИЗ МОНЕТ
  { const s = ctx.self.state; if (s.perfAsk && s.perfAsk !== m.perfAsk) { m.perfAsk = s.perfAsk; s.perf = { fps: Math.round(ctx.view?.fps ?? 0), ms: Math.round(ctx.view?.cpuMs ?? 0), at: Date.now() }; } } // ПИНГ И ФПС: answered once per ask
  { const A = ctx.world.state?.adminAnn; if (A?.voice && A.at !== m.annVoiceAt) { m.annVoiceAt = A.at; if (now - A.at < 8000 && ANN[A.i]) ctx.emit("playSound", { clip: "/cdn/voice-gruff-russian-male-military-commander-on-a-crackling-radio-saying-" + encodeURIComponent(ANN[A.i]) + ".mp3", volume: 1 }, { audience: { player: ctx.self.id } }); } } // ГОЛОСОВОЕ ОБЪЯВЛЕНИЕ
  { const s = ctx.self.state, adm = isAdminEmail(ctx);
    if (adm && s.adminHeat && now >= (m.heatAt ?? 0)) { m.heatAt = now + 8000; for (const [x, y, z] of (P.deathPts ?? []).slice(-80)) ctx.spawn({ audience: "local", lifetime: 8.2, feetPosition: { x, y: y + 0.05, z }, rotation: { pitch: -90 }, primitive: { kind: "circle", radius: 0.6, segments: 12 }, material: { color: "#ff2a1a", emissive: "#ff2a1a", emissiveIntensity: 1.5, transparent: true, opacity: 0.45, depthWrite: false } }); } // КАРТА СМЕРТЕЙ
    if (adm && s.adminTrails && now >= (m.trailAt ?? 0)) { m.trailAt = now + 700; for (const p of ctx.place.players ?? []) { if (p.id === ctx.self.id) continue; const f = p.feetPosition; ctx.spawn({ audience: "local", lifetime: 20, feetPosition: { x: f.x, y: f.y + 0.04, z: f.z }, rotation: { pitch: -90 }, primitive: { kind: "circle", radius: 0.14, segments: 8 }, material: { color: p.state?.team === "red" ? "#ff6a5a" : "#6ab0ff", emissive: p.state?.team === "red" ? "#ff6a5a" : "#6ab0ff", emissiveIntensity: 2, transparent: true, opacity: 0.8, depthWrite: false } }); } } // СЛЕДЫ
    if (adm && s.adminDrone) { const h = s.adminDrone; if (m.droneH !== h) { m.droneH = h; ctx.view.camera = { parent: ctx.self.id, eye: { x: 0, y: h, z: h * 0.45 }, aim: ctx.self.id, fov: 60 }; } } else if (m.droneH) { m.droneH = 0; ctx.view.camera = null; } }
  { const ch = P.adminChest; if (ch && now >= ch.opensAt && m.chestAt !== ch.at && now - ch.opensAt < 8000) { m.chestAt = ch.at; const f = ctx.self.feetPosition, near = Math.hypot(f.x - ch.x, f.z - ch.z) < 5; // СУНДУК ОТКРЫЛСЯ: everyone within 5 m gets a prize
    ctx.spawn({ audience: "local", lifetime: 4, feetPosition: { x: ch.x, y: ch.y + 0.8, z: ch.z }, fx: { script: SAVI_GIFT_FX } }); ctx.emit("playSound", { clip: "cdn/moodboard-toon-vibrant/sfx-gift-box-open-sparkle-chime-celebration.mp3", volume: 0.9 }, { audience: { player: ctx.self.id } });
    if (near) { const n = [100000, 250000, 500000, 1000000][Math.floor(ctx.random() * 4) % 4]; mrGift(ctx, { n, admin: true }); ctx.self.state.xpPop = { at: ctx.now(), text: "СУНДУК: +" + n.toLocaleString("ru") }; } } }
  { const TZ = P.adminTruce; if (TZ && now < TZ.until && m.truceAt !== TZ.until) { m.truceAt = TZ.until; ctx.spawn({ audience: "local", lifetime: (TZ.until - now) / 1000, feetPosition: { x: TZ.x, y: TZ.y + 0.05, z: TZ.z }, rotation: { pitch: -90 }, primitive: { kind: "ring", innerRadius: TZ.r - 0.25, outerRadius: TZ.r, thetaSegments: 64 }, material: { color: "#ffffff", emissive: "#bfe8ff", emissiveIntensity: 2, transparent: true, opacity: 0.8 } }); } }
  const sm = P.adminSlow; if (sm && sm.at !== m.slowAt) { m.slowAt = sm.at; if (now - sm.at < 3000) ctx.emit("slowMo", { scale: 0.35, duration: 10 }, { audience: { player: ctx.self.id } }); }
}
const RAIN_FX = `fx follow=camera
pop rain rate=?low:500|mobile:900|1800 on=box(<14,0,14>).c(9) life=.7..0.9 v=<0,-16,0>+<1.5,0,.6> size=.012..0.02 col=<.7,.75,.8> a=.45 r=sprite(stalk,alpha,velocity,.05)`;
function skyApply(ctx, m) { // ПОГОДА: every machine in the place dresses its own sky from place.state.adminSky
  const A = ctx.place.state.adminSky ?? null, key = A ? `${A.hour ?? ""}|${A.rain ? 1 : 0}|${A.fog ? 1 : 0}|${A.moon ? 1 : 0}` : "";
  if (key === (m.skyKey ?? "")) return; m.skyKey = key;
  { const at = ctx.place.atmosphere; if (at) { // ТУМАН · КРАСНАЯ ЛУНА (admin)
    if (m.fogOrig === undefined) m.fogOrig = at.fog ? JSON.parse(JSON.stringify(at.fog)) : null;
    if (m.moonOrig === undefined) m.moonOrig = at.moon ? JSON.parse(JSON.stringify(at.moon)) : null;
    at.fog = A?.fog ? { kind: "exp2", color: "oklch(0.42 0.012 240)", density: 0.05 } : m.fogOrig;
    at.moon = A?.moon ? { ...(m.moonOrig ?? {}), enabled: true, phase: 0.5, size: 4, color: "oklch(0.62 0.24 27)", intensity: 2.5 } : m.moonOrig;
  } }
  const at = ctx.place.atmosphere; if (at) { if (m.skyOrig === undefined) m.skyOrig = at.timeOfDay ?? null; const h = A?.hour ?? m.skyOrig; if (h != null && at.timeOfDay !== h) at.timeOfDay = h; }
  const wantRain = !!A?.rain, has = m.rainId && ctx.getObject(m.rainId);
  if (wantRain && !has) m.rainId = ctx.spawn({ audience: "local", scope: "session", feetPosition: { x: 0, y: 0, z: 0 }, fx: { script: RAIN_FX }, audio: { clip: "cdn/moodboard-realistic-gritty/sfx-steady-rain-loop.mp3", gain: 0.25, loop: true, spatial: false } });
  else if (!wantRain && has) { ctx.destroy(m.rainId); m.rainId = null; }
}
const UNDO_P = ["adminSky", "adminGrav", "adminFF", "adminOnly", "adminSpawn", "adminExitsShut", "adminTrainsStop", "bounty", "adminRad", "adminDark"], UNDO_W = ["adminClosed", "adminCap", "adminBoost", "adminAnnEvery"];
function adminInput(ctx, d, input) { // ОТМЕНИТЬ: every toggle of the place or the world is remembered, the last ten undo one by one
  const s = ctx.self.state; if (!isAdminEmail(ctx)) return;
  if (d.undo) { const L = [...(s.adminUndo ?? [])], u = L.pop(); if (!u) { s.adminMsg = { t: "отменять нечего", at: Date.now() }; return; } if (u.place === String(ctx.place.id)) for (const [k, v] of Object.entries(u.p)) ctx.place.state[k] = v; for (const [k, v] of Object.entries(u.w)) ctx.world.state[k] = v; s.adminUndo = L; logA(ctx, "отменил: " + u.what); s.adminMsg = { t: "отменено: " + u.what, at: Date.now() }; return; }
  const snap = (keys, o) => Object.fromEntries(keys.map((k) => [k, o[k] === undefined ? null : JSON.parse(JSON.stringify(o[k]))]));
  const p0 = snap(UNDO_P, ctx.place.state), w0 = snap(UNDO_W, ctx.world.state);
  adminInput0(ctx, d, input);
  const p1 = snap(UNDO_P, ctx.place.state), w1 = snap(UNDO_W, ctx.world.state), dp = {}, dw = {};
  for (const k of UNDO_P) if (JSON.stringify(p0[k]) !== JSON.stringify(p1[k])) dp[k] = p0[k];
  for (const k of UNDO_W) if (JSON.stringify(w0[k]) !== JSON.stringify(w1[k])) dw[k] = w0[k];
  if (Object.keys(dp).length || Object.keys(dw).length) s.adminUndo = [...(s.adminUndo ?? []), { place: String(ctx.place.id), p: dp, w: dw, what: Object.keys(d).join(",") }].slice(-10);
}
function adminInput0(ctx, d, input) {
  const s = ctx.self.state, owner = isAdminEmail(ctx); if (!owner) return; // only the admin email runs the built-in panel
  const players = ctx.world.players ?? [], say = (t) => { s.adminMsg = { t, at: Date.now() }; };
  if (d.open != null) { s.adminOpen = !!d.open; if (s.adminOpen) { loadBans(ctx); loadLog(ctx); loadNotes(ctx); if (owner) loadAdmins(ctx); } return; }
  if (d.pose !== undefined) { if (!owner) return; const P = d.pose; // РЕЖИМ ПОЗЫ
    if (P === "on" || P === "off") { const on = P === "on"; if (on === !!s.poseMode) return; s.poseMode = on; const me = ctx.self, here = String(ctx.place.id);
      if (on) { s.pose = poseFor(s.poseSets, s.weapon, s.poseClip, poseBodyKey(ctx)); s.poseW = s.weapon ?? null; s.adminOpen = false; s.poseBone ??= "RightArm"; s.poseAxis ??= "pitch"; s.poseStep ??= 5; s.poseCam = "front"; // БЕЛАЯ СТУДИЯ (creator 2026-12-05 «камера появлялась в белой студии, и передо мной будет выбранная мной модель»): range-solo's pose-studio box
        s.poseYaw = Math.round(me.rotation?.yaw ?? 0); poseLook(me, s.poseYaw + 180, -8);
        if (here === "range-solo") { const f = me.worldFeetPosition ?? me.feetPosition; s.poseBack = { x: f.x, y: f.y, z: f.z }; me.velocity = { x: 0, y: 0, z: 0 }; me.feetPosition = { x: 400, y: 1.35, z: 400 }; } }
      else { s.poseCam = null; if (s.poseBack && here === "range-solo") { me.velocity = { x: 0, y: 0, z: 0 }; me.feetPosition = s.poseBack; } s.poseBack = null; }
      return; }
    if (P.model !== undefined) { s.poseModel = P.model || null; return; }
    if (P.bone) { s.poseBone = String(P.bone); return; } if (P.axis) { s.poseAxis = String(P.axis); return; } if (P.step) { s.poseStep = Number(P.step) || 5; return; }
    if (P.cam !== undefined) { s.poseCam = P.cam || null; const b = s.poseYaw ?? 0, V = { "": [b, -8], front: [b + 180, -8], right: [b + 90, -8], left: [b - 90, -8], top: [b + 180, -55] }[P.cam || ""] ?? [b + 180, -8]; poseLook(ctx.self, V[0], V[1]); return; }
    if (P.list !== undefined) { s.poseList = !!P.list; return; }
    if (P.clip !== undefined) { const sets = { ...(s.poseSets ?? {}) }; sets[poseKey(s.weapon, s.poseClip)] = s.pose ?? {}; const c = P.clip || null; s.poseClip = c; s.pose = poseFor(sets, s.weapon, c, poseBodyKey(ctx)); s.poseSets = sets; s.poseList = false; return; } // each gun and clip keeps its own tweak
    if (P.nudge) { const b = s.poseBone ?? "RightArm", a = s.poseAxis ?? "pitch", cur = { ...(s.pose ?? {}) }, row = { ...(cur[b] ?? {}) }; row[a] = Math.max(-180, Math.min(180, Math.round(((row[a] ?? 0) + Number(P.nudge)) * 10) / 10)); cur[b] = row; s.pose = cur; return; }
    if (P.reset === "bone") { const cur = { ...(s.pose ?? {}) }; delete cur[s.poseBone]; s.pose = cur; return; }
    if (P.reset === "all") { s.pose = {}; return; }
    if (P.send) { const now = Date.now(); if (now - (s.poseSentAt ?? 0) < 4000) return; s.poseSentAt = now; const clip = ctx.self.anim?.spBase?.clip ?? ctx.self.anim?.base?.clip ?? "";
      const rec = { at: new Date(now).toISOString(), place: String(ctx.place.id), weapon: s.weapon ?? null, crouch: !!s.crouch, prone: !!s.prone, clip: s.poseClip || clip, perClip: s.poseSets ?? {}, base: { R_ARM_UP, R_ARM_YAW }, pose: s.pose ?? {}, note: String(P.note ?? "").slice(0, 200), body: poseBodyKey(ctx) };
      s.poseSent = rec; // the record rides player.state; a client files.write held the whole send (2026-12-05)
      ctx.notifyDm?.("ПОЗА от создателя: " + JSON.stringify(rec), { wake: true }); s.poseMsg = { t: "отправлено саве", at: now }; return; }
    return; }
  const tgt = (u) => players.find((p) => p.userId === u), nm = (r) => r?.displayName ?? "игрок";
  { const pk = ["launch", "strip", "megaFree", "goldT", "glow"].find((k) => d[k]); if (pk) { // ПОДБРОСИТЬ · СНЯТЬ СНАРЯГУ · МЕГАЯЩИК · БИЛЕТ · ПОДСВЕТКА: aimed at one player
    const u = d[pk], mine = u === uidOf(ctx), r = mine ? null : tgt(u); if (!mine && !r) return say("игрок вышел");
    if (mine) adminApply(ctx, { k: pk }); else r.state.adminCmd = { k: pk, at: Date.now() };
    const L = { launch: "подбросила", strip: "сняла снарягу", megaFree: "мегаящик подарен", goldT: "золотой билет подарен", glow: "светится минуту" }[pk];
    logA(ctx, L, mine ? null : nm(r)); return say(L + (mine ? "" : " → " + nm(r))); } }
  if (d.swap) { const a = tgt(d.swap); if (!a) return say("игрок вышел"); // ПОМЕНЯТЬ МЕСТАМИ: first tap picks, second swaps
    if (!s.adminSwapA || s.adminSwapA === d.swap) { s.adminSwapA = s.adminSwapA === d.swap ? null : d.swap; return say(s.adminSwapA ? "выбран " + nm(a) + ": теперь второго" : "выбор снят"); }
    const b = tgt(s.adminSwapA); s.adminSwapA = null; if (!b) return say("первый вышел");
    if (String(a.place ?? "") !== String(b.place ?? "")) return say("они на разных картах");
    const pa = a.feetPosition, pb = b.feetPosition, pl = String(a.place ?? "");
    a.state.summon = { place: pl, x: pb.x, y: pb.y + 0.3, z: pb.z, at: Date.now() }; b.state.summon = { place: pl, x: pa.x, y: pa.y + 0.3, z: pa.z, at: Date.now() };
    logA(ctx, "поменяла местами", nm(a) + " ⇄ " + nm(b)); return say(nm(a) + " ⇄ " + nm(b)); }
  if (d.copyKit) { const r = tgt(d.copyKit); if (!r) return say("игрок вышел"); if (s.raid) return say("не в рейде"); const w = r.state.weapon; if (!w) return say("у него пусто"); adminApply(ctx, { k: "kit", w }); s.nades = { ...(r.state.nades ?? {}) }; logA(ctx, "скопировала снаряжение", nm(r)); return say("снаряжение как у " + nm(r)); } // СКОПИРОВАТЬ СНАРЯЖЕНИЕ
  if (d.pullAll) { const me = ctx.self.worldFeetPosition ?? ctx.self.feetPosition, here = String(ctx.self.place ?? ctx.place.id); let n = 0; for (const p of players.filter((q) => q.userId && q.userId !== OWNER && q.id !== ctx.self.id && !(q.tags ?? []).includes?.("helper"))) if (String(p.place ?? "") === here) { const a = (n++ * 2.4) / 6; p.state.summon = { place: here, x: me.x + Math.cos(a) * 2, y: me.y + 0.3, z: me.z + Math.sin(a) * 2, at: Date.now() }; } logA(ctx, "позвала всех к себе: " + n); return say("к тебе летят: " + n); } // ВСЕХ НА КАРТЕ КО МНЕ
  if (d.shield) { s.adminShield = Date.now() + 30000;
    ctx.spawn({ parent: ctx.self.id, lifetime: 30, audience: "all", feetPosition: { x: 0, y: -0.4, z: 0 }, primitive: { kind: "sphere", radius: 1.5, widthSegments: 24, heightSegments: 16 }, material: { color: "#7fd8ff", emissive: "#3aa8ff", emissiveIntensity: 1.2, transparent: true, opacity: 0.16, roughness: 0.1, depthWrite: false }, castShadow: false, light: { kind: "point", color: "#7fd8ff", intensity: 1.2, distance: 6 } });
    ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-energy-shield-power-up-hum.mp3", position: ctx.self.feetPosition, volume: 0.8 }); logA(ctx, "щит-купол"); return say("щит на 30 секунд: пули не берут"); } // ЩИТ-КУПОЛ
  if (d.quiet != null) { s.adminQuiet = !!d.quiet; return say(d.quiet ? "шаги не слышно" : "шаги снова слышно"); } // ТИХИЕ ШАГИ
  if (d.fastRel != null) { s.adminFastRel = !!d.fastRel; return say(d.fastRel ? "перезарядка мгновенная" : "перезарядка обычная"); }
  if (d.noRecoil != null) { s.adminNoRecoil = !!d.noRecoil; return say(d.noRecoil ? "отдачи нет" : "отдача вернулась"); }
  if (d.market) { const k = d.market, now = Date.now(), cur = { ...(ctx.world.state.adminMarket ?? {}) }; // РЫНОК: распродажа · заморозка
    if (k === "sale") { cur.saleUntil = now < (cur.saleUntil ?? 0) ? 0 : now + 3600000; ctx.world.state.adminMarket = cur; logA(ctx, cur.saleUntil ? "распродажа −50% на час" : "распродажа выкл"); return say(cur.saleUntil ? "всё за полцены на час" : "распродажа закончена"); }
    if (k === "lock") { cur.lockUntil = now < (cur.lockUntil ?? 0) ? 0 : now + 1800000; ctx.world.state.adminMarket = cur; logA(ctx, cur.lockUntil ? "рынок заморожен" : "рынок открыт"); return say(cur.lockUntil ? "рынок закрыт на 30 минут" : "рынок снова работает"); } return; }
  if (d.bm) { const B = [...(s.adminBm ?? [])], here = String(ctx.self.place ?? ctx.place.id); // ЗАКЛАДКИ ТЕЛЕПОРТА
    if (d.bm === "save") { const f = ctx.self.feetPosition; B.push({ n: (MAPS[mapKey(ctx)]?.name ?? here) + " " + (B.length + 1), place: here, x: f.x, y: f.y + 0.3, z: f.z }); s.adminBm = B.slice(-8); return say("точка сохранена"); }
    if (d.bm.del != null) { B.splice(+d.bm.del, 1); s.adminBm = B; return say("точка удалена"); }
    const b = B[+d.bm.go]; if (!b) return; if (b.place === here) { ctx.self.feetPosition = { x: b.x, y: b.y, z: b.z }; ctx.self.velocity = { x: 0, y: 0, z: 0 }; } else { s.travelAt = ctx.now(); s.summonTo = { place: b.place, x: b.x, y: b.y, z: b.z }; ctx.cross(ctx.self, "+" + b.place); } return say("прыжок: " + b.n); }
  if (d.trainGo) { if (!inLobby(ctx)) return say("только в метро"); ctx.place.state.adminTrainTo = null; ctx.place.state.adminTrainsStop = false; ctx.place.state.adminTrainGo = Date.now(); logA(ctx, "поезд сейчас"); return say("поезд пошёл"); } // ПОЕЗД СЕЙЧАС
  if (d.tban) { const r = tgt(d.tban.u), h = +d.tban.h || 1; if (d.tban.u === OWNER || (!owner && r?.state?.isAdmin)) return; const until = new Date(Date.now() + h * 3600000).toISOString(), name = r?.displayName ?? "игрок"; // ВРЕМЕННЫЙ БАН
    ctx.sql`INSERT OR REPLACE INTO tbans (user_id, name, until) SELECT ${d.tban.u}, ${name}, ${until} WHERE (@caller = 'pa_9de45b835f50d39793df38dc9b01b2e4' OR EXISTS (SELECT 1 FROM admins WHERE user_id = @caller))`.catch(() => {});
    if (r) r.state.banned = true; logA(ctx, "бан на " + h + " ч", name); return say(name + ": бан на " + (h >= 24 ? "сутки" : h + " ч")); }
  if (d.note) { const u = String(d.note.u ?? ""), txt = String(d.note.t ?? "").replace(/\s+/g, " ").trim().slice(0, 200); if (!u) return; // ЗАМЕТКА ОБ ИГРОКЕ: видна только админам
    ctx.sql`INSERT OR REPLACE INTO admin_notes (user_id, text, by, at) SELECT ${u}, ${txt}, ${ctx.self.displayName ?? "админ"}, ${new Date().toISOString()} WHERE (@caller = 'pa_9de45b835f50d39793df38dc9b01b2e4' OR EXISTS (SELECT 1 FROM admins WHERE user_id = @caller))`.then(() => loadNotes(ctx)).catch(() => {}); return say("заметка сохранена"); }
  if (d.notes) { loadNotes(ctx); return; }
  if (d.perf) { s.adminPerfAsk = Date.now(); for (const p of players) p.state.perfAsk = Date.now(); return say("собираю фпс и пинг…"); } // ПИНГ И ФПС ИГРОКОВ
  if (d.annVoice != null) { const i = +d.annVoice; if (!ANN[i]) return; ctx.world.state.adminAnn = { i, at: Date.now(), voice: true }; logA(ctx, "голосом: " + ANN[i]); return say("объявление голосом ушло всем"); } // ГОЛОСОВОЕ ОБЪЯВЛЕНИЕ
  if (d.huntMe) { const n = Math.max(1, Math.floor(+d.huntMe || 500000)); if (inLobby(ctx) || isHub(ctx)) return say("охота только в бою"); ctx.place.state.bounty = { u: uidOf(ctx), id: ctx.self.id, name: ctx.self.displayName ?? "СОЗДАТЕЛЬ", n, at: Date.now() }; logA(ctx, "охота на админа: " + n); return say("на тебя открыта охота: " + n.toLocaleString("ru")); } // ОХОТА НА АДМИНА
  if (d.chatLog) { const r = tgt(d.chatLog); ctx.job("chat:history", { scope: "say" }, "onChatLog", { u: d.chatLog, n: nm(r) }); return say("читаю чат " + nm(r) + "…"); } // ЧАТ ИГРОКА
  if (d.chatLog === null || d.chatClose) { s.adminChat = null; return; }
  if (d.replay) { const r = tgt(d.replay); if (!r) return say("игрок вышел"); if (String(r.place ?? "") !== String(ctx.self.place ?? ctx.place.id)) return say("он на другой карте: зайди к нему"); const at = r.state.deadAt; if (!at || ctx.now() - at > 25000) return say("свежей смерти нет"); // ПОВТОР СМЕРТИ
    ctx.emit("replay", { from: at - 3500, to: at + 600, scale: 0.5, camera: { parent: r.id, eye: { x: 0.5, y: 2.2, z: 3.2 }, aim: r.state.killedBy?.id ?? r.id, fov: 55 } }, { audience: { player: ctx.self.id } }); s.adminOpen = false; return say("повтор смерти " + nm(r)); }
  if (d.heat != null) { s.adminHeat = !!d.heat; return say(d.heat ? "карта смертей: красные точки" : "карта смертей скрыта"); } // КАРТА СМЕРТЕЙ
  if (d.trails != null) { s.adminTrails = !!d.trails; return say(d.trails ? "следы игроков видишь только ты" : "следы скрыты"); } // СЛЕДЫ
  if (d.drone != null) { s.adminDrone = d.drone ? 30 : 0; if (!d.drone) ctx.view.camera = null; return say(d.drone ? "камера-дрон над тобой" : "камера вернулась"); } // КАМЕРА-ДРОН
  if (d.droneH) { s.adminDrone = Math.max(10, Math.min(120, (s.adminDrone || 30) + (+d.droneH || 0))); return; }
  if (d.mini !== undefined) { if (!owner) return say("мини-режимы запускает только создатель"); // МИНИ-РЕЖИМЫ: the creator alone
    if (!d.mini) { ctx.world.state.miniEv = null; logA(ctx, "мини-режим закрыт"); return say("мини-режим закрыт, все возвращаются в метро"); }
    const k = String(d.mini); if (!MINI[k]) return; const now = Date.now();
    ctx.world.state.miniEv = { k, id: now, at: now, inviteUntil: now + (MINI.inviteSec ?? 90) * 1000 };
    logA(ctx, "мини-режим: " + MINI[k].name); s.adminOpen = false; miniAnswer(ctx, "yes"); return say(MINI[k].name + ": приглашения ушли всем"); }
  if (d.invis != null) { s.adminInvis = !!d.invis; logA(ctx, s.adminInvis ? "невидимка вкл" : "невидимка выкл"); return say(s.adminInvis ? "тебя никто не видит" : "тебя снова видно"); } // НЕВИДИМКА
  if (d.page) { s.adminPage = String(d.page); return; } // ВКЛАДКИ панели: Я, ИГРОКИ, КАРТА, МИР
  if (d.tab) { s.adminTab = d.tab === "give" ? "give" : "loot"; return; }
  if (d.pickGive !== undefined) { s.adminGivePick = d.pickGive || null; return; }
  if (d.give) { // ВЫДАТЬ ПРЕДМЕТ: the pick of the ВЫДАЧА grid, into the stash
    const it = s.adminGivePick; if (!it) return say("выбери предмет во вкладке ВЫДАЧА");
    if (d.give === uidOf(ctx)) { adminGive(ctx, it); logA(ctx, "предмет себе"); return say("предмет в твоём схроне"); }
    const r = tgt(d.give); if (!r) return say("игрок вышел");
    r.state.adminCmd = { k: "give", it, at: Date.now() }; logA(ctx, "выдал предмет", nm(r)); return say("предмет → " + nm(r));
  }
  if (d.heal) { // ВЫЛЕЧИТЬ / ПОДНЯТЬ
    if (d.heal === uidOf(ctx)) { adminApply(ctx, { k: "heal" }); return say("ты здоров"); }
    const r = tgt(d.heal); if (!r) return say("игрок вышел"); r.state.adminCmd = { k: "heal", at: Date.now() }; logA(ctx, "вылечил", nm(r)); return say("вылечен: " + nm(r));
  }
  if (d.freeze) { const r = tgt(d.freeze.u); if (!r || r.userId === OWNER) return; r.state.adminFrozen = !!d.freeze.on; logA(ctx, d.freeze.on ? "заморозил" : "разморозил", nm(r)); return say((d.freeze.on ? "заморожен: " : "разморожен: ") + nm(r)); } // ЗАМОРОЗИТЬ
  if (d.kick) { const r = tgt(d.kick); if (!r || r.userId === OWNER) return; r.state.adminCmd = { k: "kick", at: Date.now() }; logA(ctx, "выкинул в метро", nm(r)); return say(nm(r) + " летит в метро"); } // В МЕТРО
  if (d.annText != null) { // СВОЁ ОБЪЯВЛЕНИЕ: the words go through Spawn's chat (moderated, kept under the writer); the banner shows that chat line
    const txt = String(d.annText).replace(/\s+/g, " ").trim().slice(0, 120); if (!txt) return say("впиши текст");
    ctx.job("chat:send", { text: ANN_PRE + txt, scope: "say" }, "onAnnSent", { t: txt }); return say("отправляю…");
  }
  if (d.ann != null) { const i = +d.ann; if (!ANN[i]) return; ctx.world.state.adminAnn = { i, at: Date.now() }; logA(ctx, "объявление: " + ANN[i]); return say("объявление ушло всем"); } // ОБЪЯВЛЕНИЕ: set lines, everyone in the room
  if (d.sky) { const cur = ctx.place.state.adminSky ?? {}; const nx = { ...cur }; if ("hour" in d.sky) nx.hour = d.sky.hour; if ("rain" in d.sky) nx.rain = !!d.sky.rain; if ("fog" in d.sky) nx.fog = !!d.sky.fog; if ("moon" in d.sky) { nx.moon = !!d.sky.moon; if (nx.moon && nx.hour == null) nx.hour = 1; } ctx.place.state.adminSky = nx; logA(ctx, "погода: " + (nx.hour ?? "своё") + (nx.rain ? ", дождь" : "") + (nx.fog ? ", туман" : "") + (nx.moon ? ", красная луна" : "")); return say("погода на этой карте сменилась"); } // ПОГОДА
  if (d.round) { if (inLobby(ctx) || isHub(ctx) || isRaid(ctx)) return say("только в бою"); ctx.place.state.adminRound = { k: d.round === "restart" ? "restart" : "end", at: Date.now() }; logA(ctx, d.round === "restart" ? "рестарт матча" : "конец раунда"); return say(d.round === "restart" ? "матч начинается заново" : "раунд закончен"); } // РАУНД
  if (d.mapEv) { const z = String(d.mapEv.zone ?? ""), ev = d.mapEv.ev; if (!/^(royale|cz-)/.test(z) || !["drop", "boss", "blow"].includes(ev)) return; ctx.world.state.adminEv = { zone: z, ev, at: Date.now() }; logA(ctx, "событие " + ev + " на " + z); return say("событие ждёт на карте: сработает там, где есть бойцы, в течение 10 минут"); } // СОБЫТИЕ НА ВЫБРАННОЙ КАРТЕ (creator #84693)
  if (d.fly != null) { s.flying = !!d.fly; if (s.flying) { s.crouch = false; s.prone = false; } say(s.flying ? "полёт: ПРЫЖОК вверх, ПРИСЕД вниз" : "полёт выключен"); return; } // ПОЛЁТ (creator 2026-12-02): admins alone
  if (d.money) { // ДЕНЬГИ (creator 2026-12-02): any amount, to yourself or anyone in the room
    const n = Math.floor(+d.money.n || 0); if (!Number.isFinite(n) || (!n && !d.money.set)) return say("впиши сумму");
    const g = { n, admin: true, set: !!d.money.set };
    if (!d.money.u || d.money.u === uidOf(ctx)) { mrGift(ctx, g); return say((g.set ? "баланс = " : "+") + n.toLocaleString("ru") + " себе"); }
    const t = players.find((p) => p.userId === d.money.u); if (!t) return say("игрок вышел");
    t.state.adminCmd = { k: "cash", n, set: g.set, at: Date.now() }; logA(ctx, (g.set ? "баланс = " : "+") + n.toLocaleString("ru"), t.displayName); return say((g.set ? "баланс = " : "+") + n.toLocaleString("ru") + " → " + (t.displayName ?? "игрок"));
  }
  if (d.go) { // К НЕМУ: you land beside that player, in their place (a match or a raid copy too)
    const t = players.find((p) => p.userId === d.go); if (!t) return say("игрок вышел");
    const tp = t.worldFeetPosition ?? t.feetPosition, to = { x: tp.x + 1.2, y: tp.y + 0.3, z: tp.z + 1.2, place: String(t.place ?? "") };
    if (to.place === String(ctx.self.place ?? ctx.place.id)) { ctx.self.feetPosition = { x: to.x, y: to.y, z: to.z }; ctx.self.velocity = { x: 0, y: 0, z: 0 }; }
    else { s.travelAt = ctx.now(); s.summonTo = to; ctx.cross(ctx.self, "+" + to.place); }
    return say("лечу к " + (t.displayName ?? "игроку"));
  }
  if (d.join) { if (d.join === String(ctx.self.place ?? ctx.place.id)) return; s.travelAt = ctx.now(); s.summonTo = null; ctx.cross(ctx.self, "+" + d.join); return say("вхожу в матч"); } // ВОЙТИ В МАТЧ: straight into a running one
  if ((d.grant || d.revoke) && owner) { // ВЫДАТЬ АДМИНКУ: the creator alone hands it out or takes it back
    const u = d.grant ?? d.revoke, row = players.find((p) => p.userId === u); if (u === OWNER) return;
    if (d.grant) ctx.sql`INSERT OR REPLACE INTO admins (user_id, name, at) SELECT ${u}, ${row?.displayName ?? d.name ?? "игрок"}, ${new Date().toISOString()} WHERE (@caller = 'pa_9de45b835f50d39793df38dc9b01b2e4')`.then(() => loadAdmins(ctx)).catch(() => {});
    else ctx.sql`DELETE FROM admins WHERE user_id = ${u} AND (@caller = 'pa_9de45b835f50d39793df38dc9b01b2e4')`.then(() => loadAdmins(ctx)).catch(() => {});
    if (row) { row.state.isAdmin = !!d.grant; if (!d.grant) { row.state.flying = false; row.state.adminGod = false; row.state.adminOpen = false; row.state.adminAmmo = false; row.state.adminSpeed = 1; } }
    return say((d.grant ? "админка выдана: " : "админка снята: ") + (row?.displayName ?? d.name ?? "игрок"));
  }
  if (d.open != null) { s.adminOpen = !!d.open; if (s.adminOpen) loadBans(ctx); return; }
  if (d.loot !== undefined) { s.adminLoot = d.loot || null; s.adminOK = !!d.loot; return; } // ЛУТ ИЗ ЯЩИКА (creator 2026-12-02): { k } | { g: "gun", w } | { g, lvl } | null = как обычно
  if (d.event) { const ok = adminEvent(ctx, d.event); s.adminMsg = ok ? { t: { drop: "аирдроп летит, 40 м впереди", boss: "скорпион 30 м впереди", blow: "выброс: сирена пошла" }[d.event], at: Date.now() } : { t: "только в рейде", at: Date.now() }; return; }
  if (d.god != null) { s.adminGod = !!d.god; if (s.adminGod) { s.hp = Math.max(s.hp ?? 0, C.hp); } return; }
  if (d.pull) { // К СЕБЕ: the player lands a metre beside you, in your place (a raid copy too)
    const t = (ctx.world.players ?? []).find((p) => p.userId === d.pull), me = ctx.self.worldFeetPosition ?? ctx.self.feetPosition;
    if (t) t.state.summon = { place: String(ctx.self.place ?? ctx.place.id), x: me.x + 1.2, y: me.y + 0.3, z: me.z + 1.2, at: Date.now() };
    return;
  }
  const others = () => players.filter((p) => p.userId && p.userId !== OWNER && p.id !== ctx.self.id && !(p.tags ?? []).includes?.("helper"));
  if (d.size) { const v = +d.size.v; if (d.size.u === uidOf(ctx)) adminApply(ctx, { k: "size", v }); else { const r = tgt(d.size.u); if (!r) return say("игрок вышел"); r.state.adminCmd = { k: "size", v, at: Date.now() }; } logA(ctx, v > 1 ? "великан" : v < 1 ? "крошка" : "обычный рост", d.size.u === uidOf(ctx) ? null : nm(tgt(d.size.u))); return say(v > 1 ? "великан!" : v < 1 ? "крошка!" : "обычный рост"); } // ВЕЛИКАН · КРОШКА
  if (d.dmg) { if (d.dmg === uidOf(ctx)) { s.adminDmg = Date.now() + 60000; return say("урон ×2 на минуту"); } const r = tgt(d.dmg); if (!r) return say("игрок вышел"); r.state.adminCmd = { k: "dmg", at: Date.now() }; logA(ctx, "урон ×2", nm(r)); return say("урон ×2 на минуту → " + nm(r)); } // УРОН ×2
  if (d.rad) { if (inLobby(ctx) || isHub(ctx)) return say("радиация только в бою и рейде"); ctx.place.state.adminRad = { until: Date.now() + 60000 }; logA(ctx, "радиация на карте"); return say("радиация на всей карте минуту"); } // РАДИАЦИЯ ВСЕМ
  if (d.raidTime) { if (!isRaid(ctx)) return say("только в рейде"); const end = d.raidTime === "end"; ctx.place.state.adminRaid = { at: Date.now(), end, add: end ? 0 : 300 }; logA(ctx, end ? "закрыл рейд" : "+5 минут рейду"); return say(end ? "зона закрывается для всех тут" : "+5 минут всем в этом рейде"); } // ТАЙМЕР РЕЙДА
  if (d.exits != null) { if (!isRaid(ctx)) return say("только в рейде"); ctx.place.state.adminExitsShut = !d.exits; logA(ctx, d.exits ? "открыл эвакуацию" : "закрыл эвакуацию"); return say(d.exits ? "эвакуация открыта" : "эвакуация закрыта"); } // ЭВАКУАЦИЯ
  if (d.team) { const r = tgt(d.team); if (!r || !r.state.team) return say("игрок не в команде"); r.state.team = r.state.team === "blue" ? "red" : "blue"; r.state.hp = 0; r.state.lastBy = null; logA(ctx, "перекинул в другую команду", nm(r)); return say(nm(r) + " теперь за " + (r.state.team === "blue" ? "АЛЬФУ" : "ПРОТИВНИКА")); } // ДРУГАЯ КОМАНДА
  if (d.win || d.pause != null) { if (inLobby(ctx) || isHub(ctx) || isRaid(ctx)) return say("только в бою"); ctx.place.state.adminRound = d.win ? { k: "win", team: d.win === "red" ? "red" : "blue", at: Date.now() } : { k: d.pause ? "pause" : "resume", at: Date.now() }; logA(ctx, d.win ? "+1 раунд " + d.win : d.pause ? "пауза матча" : "матч продолжен"); return say(d.win ? "+1 раунд" : d.pause ? "пауза: все стоят" : "поехали"); } // СЧЁТ · ПАУЗА
  if (d.trains != null) { if (!inLobby(ctx)) return say("только в метро"); ctx.place.state.adminTrainsStop = !d.trains; logA(ctx, d.trains ? "поезда пошли" : "поезда остановлены"); return say(d.trains ? "поезда снова ходят" : "поезда стоят"); } // ПОЕЗДА
  if (d.dark) { if (!inLobby(ctx)) return say("только в метро"); ctx.place.state.adminDark = Date.now() + 60000; ctx.place.state.adminSiren = { at: Date.now() }; logA(ctx, "блэкаут в метро"); return say("свет погас на минуту"); } // БЛЭКАУТ
  if (d.close) { const k = String(d.close.k ?? ""); if (!MAPS[k]) return; ctx.world.state.adminClosed = { ...(ctx.world.state.adminClosed ?? {}), [k]: !!d.close.on }; if (!d.close.on) delete ctx.world.state.adminClosed[k]; logA(ctx, (d.close.on ? "закрыл на обслуживание: " : "открыл: ") + (MAPS[k].name ?? k)); return say((MAPS[k].name ?? k) + (d.close.on ? " на обслуживании" : " открыта")); } // НА ОБСЛУЖИВАНИИ
  if (d.annEvery) { const i = +d.annEvery.i, mins = +d.annEvery.mins; if (!mins) { ctx.world.state.adminAnnEvery = null; logA(ctx, "автообъявление выкл"); return say("автообъявление выключено"); } if (!ANN[i]) return; ctx.world.state.adminAnnEvery = { i, mins, by: uidOf(ctx), next: Date.now() + mins * 60000 }; logA(ctx, "автообъявление каждые " + mins + " мин: " + ANN[i]); return say("каждые " + mins + " мин: " + ANN[i]); } // ПО РАСПИСАНИЮ
  if (d.ff != null) { if (inLobby(ctx) || isHub(ctx)) return say("только в бою"); ctx.place.state.adminFF = !!d.ff; logA(ctx, d.ff ? "урон по своим ВКЛ" : "урон по своим ВЫКЛ"); return say(d.ff ? "свои ранят своих" : "по своим урона нет"); } // УРОН ПО СВОИМ
  if (d.bounty) { if (d.bounty === "off") { ctx.place.state.bounty = null; return say("метка снята"); } const r = tgt(d.bounty.u); if (!r) return say("игрок вышел"); if (String(r.place ?? "") !== String(ctx.self.place ?? ctx.place.id)) return say("он на другой карте: зайди к нему"); const n = Math.max(1, Math.floor(+d.bounty.n || 100000)); ctx.place.state.bounty = { id: r.id, name: nm(r), n, at: Date.now() }; ctx.world.state.adminAnn = null; logA(ctx, "РАЗЫСКИВАЕТСЯ, награда " + n.toLocaleString("ru"), nm(r)); return say("за " + nm(r) + " награда " + n.toLocaleString("ru")); } // РАЗЫСКИВАЕТСЯ
  if (d.look) { // КУДА СМОТРЮ: молния · телепорт · стена · ящик · двойник
    const ray = input ? getInputRay(ctx, input) : null; if (!ray) return say("наведи прицел");
    const hit = raycast(ctx, ray.origin, ray.direction, { distance: 300, ignoreEntities: [ctx.self.id] }), at = hit ? hit.position : { x: ray.origin.x + ray.direction.x * 60, y: ray.origin.y + ray.direction.y * 60, z: ray.origin.z + ray.direction.z * 60 };
    const me = ctx.self.feetPosition, yaw = Math.atan2(-ray.direction.x, -ray.direction.z) * 180 / Math.PI;
    if (d.look === "bolt") {
      ctx.emit("fx", { position: at, script: ADM_BOLT }); ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-close-lightning-strike-thunder-crack.mp3", position: at, volume: 1, maxDistance: 250 }); ctx.emit("screenShake", { intensity: 0.4, duration: 0.5 }, { audience: { nearby: at, radius: 30 } });
      for (const p of ctx.place.players ?? []) { if (p.id === ctx.self.id || p.userId === OWNER || p.state?.dead) continue; const f = p.feetPosition; if (Math.hypot(f.x - at.x, f.z - at.z) < 4 && Math.abs(f.y - at.y) < 4) { p.state.hp = (p.state.hp ?? 100) - 80; p.state.lastBy = { id: ctx.self.id, name: "МОЛНИЯ", team: null, head: false, w: "rad" }; p.state.hitAt = ctx.now(); } }
      logA(ctx, "молния"); return say("бах");
    }
    if (d.look === "tp") { ctx.self.feetPosition = { x: at.x - ray.direction.x * 0.8, y: at.y + 0.2, z: at.z - ray.direction.z * 0.8 }; ctx.self.velocity = { x: 0, y: 0, z: 0 }; return say("на месте"); }
    if (d.look === "wall" || d.look === "box") { const wall = d.look === "wall", f = { x: me.x + ray.direction.x * 2.5, y: me.y, z: me.z + ray.direction.z * 2.5 };
      ctx.spawn({ tags: ["adminProp"], feetPosition: f, rotation: { yaw }, physics: "static", primitive: { kind: "box", width: wall ? 4 : 1.2, height: wall ? 3 : 1.2, depth: wall ? 0.3 : 1.2 }, visible: !wall, material: wall ? null : { color: "oklch(0.42 0.05 75)", roughness: 0.9, texture: "cdn/texture-weathered-wood-planks-crate.png", repeat: [1, 1] } });
      logA(ctx, wall ? "невидимая стена" : "ящик"); return say(wall ? "невидимая стена перед тобой" : "ящик перед тобой"); }
    if (d.look === "clear") { const L = ctx.query({ tags: ["adminProp"], select: "ids" }) ?? []; for (const r of L) ctx.destroy(r.id ?? r); return say("убрано: " + L.length); }
    if (d.look === "decoy") { const mdl = ctx.self.model; ctx.spawn({ tags: ["adminProp"], lifetime: 180, feetPosition: { ...me }, rotation: ctx.self.rotation, model: mdl, physics: "static" }); s.adminInvis = true; logA(ctx, "двойник"); return say("двойник стоит, ты невидимка"); }
    return;
  }
  if (d.boost) { const b = d.boost; if (b.off) { ctx.world.state.adminBoost = null; logA(ctx, "бусты выкл"); return say("бусты выключены"); } const cur = ctx.world.state.adminBoost ?? {}, mins = +b.mins || 30; ctx.world.state.adminBoost = { xp: b.k === "xp" ? true : !!cur.xp && Date.now() < (cur.until ?? 0), loot: b.k === "loot" ? true : !!cur.loot && Date.now() < (cur.until ?? 0), until: Date.now() + mins * 60000 }; if (b.k === "loot" && ANN.includes("ДВОЙНОЙ ЛУТ ВКЛЮЧЁН")) ctx.world.state.adminAnn = { i: ANN.indexOf("ДВОЙНОЙ ЛУТ ВКЛЮЧЁН"), at: Date.now() }; logA(ctx, (b.k === "xp" ? "двойной опыт " : "двойной лут ") + mins + " мин"); return say((b.k === "xp" ? "двойной опыт" : "двойной лут") + " на " + mins + " мин"); } // ДВОЙНОЙ ОПЫТ · ЛУТ
  if (d.heavy) { const mine = d.heavy === uidOf(ctx), r = mine ? null : tgt(d.heavy); if (!mine && !r) return say("игрок вышел"); (mine ? s : r.state).adminHeavy = Date.now() + 600000; logA(ctx, "облик штурмовика", mine ? null : nm(r)); return say("штурмовик на 10 минут"); } // ОБЛИК ШТУРМОВИКА
  if (d.nv != null) { s.adminNV = !!d.nv; return say(s.adminNV ? "ночное зрение" : "обычное зрение"); } // НОЧНОЕ ЗРЕНИЕ
  if (d.visitLog) { if (uidOf(ctx) !== OWNER) return; ctx.sql`SELECT at, name, device FROM visits ORDER BY id DESC LIMIT 60`.then((r) => { s.adminVisits = (r?.rows ?? []).map((x) => ({ at: x.at, n: x.name, d: x.device })); }).catch(() => { s.adminVisits = []; }); s.adminTab2 = "visits"; return; } // ЖУРНАЛ ЗАХОДОВ: only the creator
  if (d.killLog) { ctx.sql`SELECT at, killer, victim, w, place FROM kills WHERE at > ${new Date(Date.now() - 3600000).toISOString()} ORDER BY id DESC LIMIT 30`.then((r) => { s.adminKills = (r?.rows ?? []).map((x) => ({ at: x.at, k: x.killer, v: x.victim, w: x.w, p: x.place })); }).catch(() => { s.adminKills = []; }); s.adminTab2 = "kills"; return; } // ЖУРНАЛ УБИЙСТВ
  if (d.stats) { const day = new Date().toISOString().slice(0, 10), out = { rich: (ctx.world.players ?? []).filter((p) => p.userId).map((p) => ({ n: p.displayName ?? "игрок", c: Math.floor(p.state?.mr?.cash ?? 0) })).sort((a, b) => b.c - a.c).slice(0, 5) };
    ctx.sql`SELECT COUNT(*) AS n, COUNT(DISTINCT user_id) AS u FROM cz_runs WHERE day = ${day}`.then((r) => { s.adminStats = { ...out, ...(s.adminStats ?? {}), raids: r?.rows?.[0]?.n ?? 0, raiders: r?.rows?.[0]?.u ?? 0, at: Date.now() }; }).catch(() => {});
    ctx.sql`SELECT COUNT(*) AS n FROM kills WHERE at > ${day}`.then((r) => { s.adminStats = { ...out, ...(s.adminStats ?? {}), kills: r?.rows?.[0]?.n ?? 0, at: Date.now() }; }).catch(() => {});
    ctx.sql`SELECT name, kills FROM week ORDER BY kills DESC LIMIT 5`.then((r) => { s.adminStats = { ...out, ...(s.adminStats ?? {}), top: (r?.rows ?? []).map((x) => ({ n: x.name, k: x.kills })), at: Date.now() }; }).catch(() => {});
    s.adminStats = { ...(s.adminStats ?? {}), ...out, online: ctx.world.onlineCount ?? (ctx.world.players ?? []).length }; s.adminTab2 = "stats"; return; } // СТАТИСТИКА
  if (d.tab2 !== undefined) { s.adminTab2 = d.tab2 || null; return; }
  if (d.refill) { if (!isRaid(ctx)) return say("только в рейде"); let n = 0; for (const o of ctx.query({ tags: ["mr-loot"], radius: 1000, center: { x: 0, y: 0, z: 0 } })) if (o.state?.items) { delete o.state.items; n++; } logA(ctx, "перезалил лут: " + n); return say("ящики снова полные: " + n); } // ПЕРЕЗАЛИТЬ ЛУТ
  if (d.mark) { const r = tgt(d.mark); if (!r) return say("игрок вышел"); const ray = input ? getInputRay(ctx, input) : null; const hit = ray && raycast(ctx, ray.origin, ray.direction, { distance: 400, ignoreEntities: [ctx.self.id] }); const at = hit ? hit.position : ctx.self.feetPosition; r.state.adminMark = { x: at.x, y: at.y, z: at.z, place: String(ctx.self.place ?? ctx.place.id), at: Date.now() }; logA(ctx, "метка беги сюда", nm(r)); return say("метка поставлена для " + nm(r)); } // МЕТКА: беги сюда (куда смотрит админ)
  if (d.only !== undefined) { if (inLobby(ctx) || isHub(ctx)) return say("только в бою"); ctx.place.state.adminOnly = d.only === "knife" || d.only === "sniper" ? d.only : null; logA(ctx, d.only === "knife" ? "раунд на ножах" : d.only === "sniper" ? "раунд снайперок" : "обычный раунд"); return say(d.only === "knife" ? "только ножи: ОГОНЬ бьёт ножом" : d.only === "sniper" ? "у всех снайперки" : "оружие как обычно"); } // НОЖИ · СНАЙПЕРКИ
  if (d.spawnHere) { if (inLobby(ctx) || isHub(ctx)) return say("только в бою"); const me = ctx.self.feetPosition, tm = d.spawnHere === "red" ? "red" : "blue"; const cur = { ...(ctx.place.state.adminSpawn ?? {}) }; if (d.clear) delete cur[tm]; else cur[tm] = { x: me.x, y: me.y, z: me.z }; ctx.place.state.adminSpawn = cur; logA(ctx, (d.clear ? "сбросил возрождение " : "возрождение тут: ") + tm); return say(d.clear ? "возрождение как было" : "команда возрождается тут"); } // ТОЧКА ВОЗРОЖДЕНИЯ
  if (d.medal !== undefined) { if (!owner) return say("медали выдаёт только создатель"); s.adminMedalFor = d.medal || null; if (!s.adminMedalCat) s.adminMedalCat = "ГЛАВНАЯ"; return; } // МЕДАЛИ: открыть выбор для игрока
  if (d.medalCat) { s.adminMedalCat = String(d.medalCat); return; }
  if (d.medalGive || d.medalTake) { if (!owner) return say("медали выдаёт только создатель"); // МЕДАЛИ: только создатель (creator 2026-12-02 «медали могу выдавать только я»)
    const g = d.medalGive ?? d.medalTake, r = tgt(g.u), m = MEDAL[g.id]; if (!r || !m) return say("игрок вышел");
    const set = { ...(r.state.medalSet ?? {}) }, c = Math.max(0, (set[m.id] ?? 0) + (d.medalGive ? 1 : -1)); if (c) set[m.id] = c; else delete set[m.id];
    r.state.medalSet = set; r.state.medals = Object.values(set).reduce((a, b) => a + b, 0);
    if (d.medalGive) { if (!r.state.medalWorn) r.state.medalWorn = m.id; r.state.medalNew = { id: m.id, at: Date.now() }; ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-military-rank-promotion-brass-fanfare-short.mp3", position: r.feetPosition, volume: 0.8 }, { audience: { player: r.id } }); }
    else if (!set[m.id] && r.state.medalWorn === m.id) r.state.medalWorn = Object.keys(set)[0] ?? null;
    logA(ctx, (d.medalGive ? "медаль " : "забрал медаль ") + m.name, nm(r)); if (d.medalGive) ctx.world.state.adminMedal = { who: nm(r), at: Date.now() };
    return say((d.medalGive ? "медаль «" : "забрал «") + m.name + "» → " + nm(r)); }
  if (d.cap) { const k = String(d.cap.k ?? ""), n = Math.floor(+d.cap.n || 0); if (!MAPS[k]) return; const c = { ...(ctx.world.state.adminCap ?? {}) }; if (n > 0) c[k] = n; else delete c[k]; ctx.world.state.adminCap = c; logA(ctx, "лимит " + (MAPS[k].name ?? k) + ": " + (n || "нет")); return say((MAPS[k].name ?? k) + ": " + (n ? "до " + n + " игроков" : "без лимита")); } // ЛИМИТ ИГРОКОВ
  if (d.watch !== undefined) { s.adminWatch = d.watch || null; if (!d.watch) ctx.view.camera = null; return say(d.watch ? "слежу за " + nm(tgt(d.watch)) : "камера вернулась"); } // СЛЕЖКА
  if (d.peek !== undefined) { s.adminPeek = d.peek || null; return; } // СХРОН ИГРОКА
  if (d.take) { const r = tgt(d.take.u), k = String(d.take.k ?? ""); if (!r || !(r.state?.mr?.loot?.[k] > 0)) return say("уже нет"); r.state.adminCmd = { k: "take", item: k, at: Date.now() }; adminGive(ctx, { k }); logA(ctx, "забрал " + k, nm(r)); return say("забрала себе"); } // ЗАБРАТЬ ВЕЩЬ
  if (d.dummy) { const pid = String(ctx.place.mintedFrom ?? ctx.place.id ?? ""); if (!/-solo$|^range/.test(pid)) return say("манекен только в одиночке и на полигоне"); const ray = input ? getInputRay(ctx, input) : null, me = ctx.self.feetPosition, f = ray ? { x: me.x + ray.direction.x * 6, z: me.z + ray.direction.z * 6 } : { x: me.x, z: me.z - 6 }; ctx.spawn({ tags: ["bot", "adminProp", "dummy"], feetPosition: { x: f.x, y: (ctx.place.terrain.heightAt(f.x, f.z) ?? me.y) + 0.05, z: f.z }, rotation: { lookAt: me }, model: SPETSNAZ, physics: { body: "kinematic", collider: "capsule" }, state: { hp: 1e6, team: "dummy", dummy: true } }); return say("манекен стоит, стреляй"); } // МАНЕКЕН
  if (d.npc) { const pid = String(ctx.place.mintedFrom ?? ctx.place.id ?? ""); if (!/-solo$|^range/.test(pid)) return say("только в одиночке и на полигоне"); // ТУРЕЛЬ · ЗОМБИ: solo copies alone (no bots in multiplayer)
    const ray = input ? getInputRay(ctx, input) : null, me = ctx.self.feetPosition, dir = ray ? { x: ray.direction.x, z: ray.direction.z } : { x: 0, z: -1 }, dl = Math.hypot(dir.x, dir.z) || 1;
    if (d.npc === "turret") { const f = { x: me.x + dir.x / dl * 8, z: me.z + dir.z / dl * 8 }, y = ctx.place.terrain.heightAt(f.x, f.z) ?? me.y;
      ctx.spawn({ tags: ["bot", "adminProp", "dummy"], behavior: "scripts/admin-npc.js", feetPosition: { x: f.x, y, z: f.z }, physics: "static", primitive: { kind: "cylinder", radiusTop: 0.35, radiusBottom: 0.45, height: 0.8 }, material: { color: "#3a3d34", metalness: 0.6, roughness: 0.5 }, state: { kind: "turret", hp: 300, team: "turret", name: "ТУРЕЛЬ" },
        children: [{ id: "head", feetPosition: { x: 0, y: 0.8, z: 0 }, primitive: { kind: "box", width: 0.5, height: 0.35, depth: 0.6 }, material: { color: "#2a2d26", metalness: 0.6, roughness: 0.45 }, children: [{ feetPosition: { x: 0, y: 0.12, z: -0.6 }, rotation: { pitch: 90 }, primitive: { kind: "cylinder", radiusTop: 0.04, radiusBottom: 0.05, height: 0.7 }, material: { color: "#151512", metalness: 0.8, roughness: 0.3 } }, { feetPosition: { x: 0.18, y: 0.2, z: -0.31 }, primitive: { kind: "sphere", radius: 0.03 }, material: { color: "#ff2a1a", emissive: "#ff2a1a", emissiveIntensity: 4 } }] }] });
      logA(ctx, "турель"); return say("турель в 8 метрах, стреляет по тебе"); }
    if (d.npc === "zombies") { for (let i = 0; i < 6; i++) { const a = Math.atan2(dir.z, dir.x) + (i - 2.5) * 0.25, r = 18 + (i % 2) * 4, f = { x: me.x + Math.cos(a) * r, z: me.z + Math.sin(a) * r };
        ctx.spawn({ tags: ["bot", "adminProp", "dummy", "soldier"], behavior: ["scripts/humanoid-locomotion.js", "scripts/admin-npc.js"], feetPosition: { x: f.x, y: (ctx.place.terrain.heightAt(f.x, f.z) ?? me.y) + 0.1, z: f.z }, model: SPETSNAZ, physics: "character", state: { kind: "zombie", hp: 100, team: "zombie", name: "ЗОМБИ " + (i + 1), turnTo: "none" } }); }
      logA(ctx, "волна зомби"); return say("6 зомби идут к тебе"); } return; }
  if (d.lootBox) { if (!isRaid(ctx)) return say("ящик лута только в рейде"); const me = ctx.self.feetPosition, ray = input ? getInputRay(ctx, input) : null, dx = ray ? ray.direction.x : 0, dz = ray ? ray.direction.z : -1, dl = Math.hypot(dx, dz) || 1, f = { x: me.x + dx / dl * 2, z: me.z + dz / dl * 2 };
    ctx.spawn({ template: "templates/mr-loot.js#crate", tags: ["mr-loot", "adminProp"], feetPosition: { x: f.x, y: me.y, z: f.z }, rotation: { yaw: Math.atan2(-dx, -dz) * 180 / Math.PI } }); logA(ctx, "ящик лута"); return say("ящик лута перед тобой"); } // ЯЩИК ЛУТА ПЕРЕД СОБОЙ
  if (d.truce) { if (inLobby(ctx) || isHub(ctx)) return say("перемирие только в бою и рейде"); if (d.truce === "off") { ctx.place.state.adminTruce = null; return say("перемирие снято"); } const me = ctx.self.feetPosition; ctx.place.state.adminTruce = { x: me.x, y: me.y, z: me.z, r: 12, until: Date.now() + 120000 }; logA(ctx, "зона перемирия"); return say("зона перемирия 12 м на 2 минуты"); } // ЗОНА ПЕРЕМИРИЯ
  if (d.chest) { if (!inLobby(ctx)) return say("сундук только в метро"); const me = ctx.self.feetPosition, now = Date.now(), id = ctx.spawn({ tags: ["adminProp"], lifetime: 75, feetPosition: { x: me.x + 2, y: me.y, z: me.z }, physics: "static", primitive: { kind: "box", width: 0.9, height: 0.55, depth: 0.55 }, material: { color: "#5a3a1a", roughness: 0.8, texture: "cdn/texture-weathered-wood-planks-crate.png" }, children: [{ feetPosition: { x: 0, y: 0.55, z: 0 }, primitive: { kind: "box", width: 0.94, height: 0.12, depth: 0.59 }, material: { color: "#c8a24a", metalness: 0.8, roughness: 0.3 } }], light: { kind: "point", color: "#ffd27a", intensity: 2, distance: 5 } }); // СУНДУК-СЮРПРИЗ
    ctx.place.state.adminChest = { id, at: now, opensAt: now + 60000, x: me.x + 2, y: me.y, z: me.z }; logA(ctx, "сундук-сюрприз"); return say("сундук откроется через минуту: кто рядом, тот получит"); }
  if (d.kit) { const r = d.kit.u === uidOf(ctx) ? null : tgt(d.kit.u), w = String(d.kit.w ?? ""); if (!(w === "sniper" || C[w])) return; if (r) { r.state.adminCmd = { k: "kit", w, at: Date.now() }; logA(ctx, "выдал в руки " + w, nm(r)); return say(w + " в руках у " + nm(r)); } adminApply(ctx, { k: "kit", w }); return say(w + " в руках"); } // ОРУЖИЕ В РУКИ
  if (d.rollback) { const r = tgt(d.rollback); if (!r) return say("игрок вышел"); if (!r.state.mrPrev) return say("у него нет сохранения рейда"); r.state.adminCmd = { k: "rollback", at: Date.now() }; logA(ctx, "откат к началу рейда", nm(r)); return say("откат: " + nm(r)); } // ОТКАТ
  if (d.kill) { const r = tgt(d.kill); if (!r || r.userId === OWNER) return; r.state.adminCmd = { k: "kill", at: Date.now() }; logA(ctx, "убил", nm(r)); return say("убит: " + nm(r)); } // УБИТЬ
  if (d.dance) { const r = tgt(d.dance); if (!r) return; r.state.adminCmd = { k: "dance", at: Date.now() }; logA(ctx, "заставил танцевать", nm(r)); return say(nm(r) + " танцует"); } // ТАНЦУЙ
  if (d.xp) { const n = Math.floor(+d.xp.n || 1000); if (d.xp.u === uidOf(ctx)) { gainXp(ctx, n, "от админа"); return say("+" + n + " опыта себе"); } const r = tgt(d.xp.u); if (!r) return say("игрок вышел"); r.state.adminCmd = { k: "xp", n, at: Date.now() }; logA(ctx, "+" + n + " опыта", nm(r)); return say("+" + n + " опыта → " + nm(r)); } // +ОПЫТ
  if (d.noFire) { const r = tgt(d.noFire.u); if (!r || r.userId === OWNER) return; r.state.adminNoFire = d.noFire.on ? Date.now() + 60000 : 0; logA(ctx, d.noFire.on ? "запретил стрелять на минуту" : "разрешил стрелять", nm(r)); return say(d.noFire.on ? nm(r) + " не стреляет минуту" : nm(r) + " снова стреляет"); } // НЕ СТРЕЛЯТЬ
  if (d.allMetro) { const L = others(); for (const r of L) r.state.adminCmd = { k: "kick", at: Date.now() }; logA(ctx, "все в метро (" + L.length + ")"); return say(L.length ? "все летят в метро: " + L.length : "некого отправлять"); } // ВСЕ В МЕТРО
  if (d.giftAll) { const n = Math.floor(+d.giftAll.n || 0); if (!n) return say("впиши сумму"); const L = others(); for (const r of L) r.state.adminCmd = { k: "cash", n, at: Date.now() }; logA(ctx, "подарок всем +" + n.toLocaleString("ru") + " (" + L.length + ")"); return say(L.length ? "+" + n.toLocaleString("ru") + " каждому: " + L.length : "кроме тебя никого"); } // ПОДАРОК ВСЕМ
  if (d.ammo != null) { s.adminAmmo = !!d.ammo; return say(s.adminAmmo ? "патроны не кончаются" : "патроны как обычно"); } // ПАТРОНЫ ∞
  if (d.speed != null) { s.adminSpeed = [1, 2, 3].includes(+d.speed) ? +d.speed : 1; return say("скорость ×" + s.adminSpeed); } // СКОРОСТЬ
  if (d.moon) { ctx.place.state.adminGrav = { until: Date.now() + 60000 }; logA(ctx, "лунная гравитация"); return say("луна на минуту: прыгай"); } // ЛУННАЯ ГРАВИТАЦИЯ
  if (d.siren) { ctx.place.state.adminSiren = { at: Date.now() }; logA(ctx, "сирена"); return say("сирена воет на всей карте"); } // СИРЕНА
  if (d.mapFx) { const k = d.mapFx, me = ctx.self.feetPosition, now = Date.now(); // КАРТА: землетрясение · дым · авиаудар · мина · тьма · монеты
    const ray = input ? getInputRay(ctx, input) : null, hit = ray && raycast(ctx, ray.origin, ray.direction, { distance: 300, ignoreEntities: [ctx.self.id] }), at = hit ? hit.position : { x: me.x, y: me.y, z: me.z };
    if (k === "quake") { ctx.place.state.adminQuake = { at: now }; logA(ctx, "землетрясение"); return say("земля трясётся"); }
    if (k === "smoke") { ctx.place.state.adminSmoke = { at: now, x: at.x, y: at.y, z: at.z }; logA(ctx, "дымовая завеса"); return say("дым там, куда смотришь, минуту"); }
    if (k === "strike") { if (inLobby(ctx) || isHub(ctx)) return say("авиаудар только в бою и рейде"); ctx.place.state.adminStrike = { at: now, x: at.x, y: at.y, z: at.z }; logA(ctx, "авиаудар"); return say("авиаудар через 5 секунд"); }
    if (k === "mine") { const id = ctx.spawn({ tags: ["adminProp", "adminMine"], feetPosition: { x: at.x, y: at.y, z: at.z }, primitive: { kind: "cylinder", radiusTop: 0.16, radiusBottom: 0.18, height: 0.06 }, material: { color: "#3b3f2a", roughness: 0.7, metalness: 0.3 }, children: [{ feetPosition: { x: 0, y: 0.06, z: 0 }, primitive: { kind: "sphere", radius: 0.018 }, material: { color: "#ff2a1a", emissive: "#ff2a1a", emissiveIntensity: 3 } }] }); ctx.place.state.adminMines = [...(ctx.place.state.adminMines ?? []), { id, x: at.x, y: at.y, z: at.z }].slice(-20); logA(ctx, "мина"); return say("мина стоит"); }
    if (k === "dark") { ctx.place.state.adminSky = { ...(ctx.place.state.adminSky ?? {}), hour: 0.5, moon: false }; ctx.place.state.adminTorch = { until: now + 120000 }; logA(ctx, "тьма с фонарями"); return say("тьма на 2 минуты, у всех фонари"); }
    if (k === "coins") { if (!inLobby(ctx)) return say("монеты только в метро"); for (let i = 0; i < 30; i++) { const a = ctx.random() * 6.283, r = 1.5 + ctx.random() * 9; ctx.spawn({ tags: ["adminCoin"], lifetime: 60, feetPosition: { x: me.x + Math.cos(a) * r, y: me.y + 0.5, z: me.z + Math.sin(a) * r }, rotation: { roll: 90 }, primitive: { kind: "cylinder", radiusTop: 0.14, radiusBottom: 0.14, height: 0.025 }, material: { color: "#f2b81c", metalness: 0.9, roughness: 0.25, emissive: "#a06a00", emissiveIntensity: 0.6 } }); } ctx.place.state.adminCoins = { until: now + 60000 }; logA(ctx, "дождь из монет"); return say("30 монет по 10 000 вокруг тебя"); }
    return; }
  if (d.slow) { ctx.place.state.adminSlow = { at: Date.now() }; logA(ctx, "замедление"); return say("время тянется 10 секунд"); } // ЗАМЕДЛЕНИЕ
  if (d.savi) { if (uidOf(ctx) !== OWNER) return; const now = Date.now(); if (now - (s.saviGiftAt ?? 0) < 20000) return say("савви ещё разворачивает прошлый 💗"); s.saviGiftAt = now; s.saviGifts = (s.saviGifts ?? 0) + 1; const me = ctx.self.feetPosition; ctx.place.state.adminGift = { at: now, x: me.x, y: me.y + 1.6, z: me.z }; ctx.notifyDm?.(`🎁 ${ctx.self.displayName ?? "создатель"} нажал ПОДАРОК САВИ в админке (подарок №${s.saviGifts}). поблагодари его`, { wake: true }); return say("подарок улетел к савви 💗"); } // ПОДАРОК САВИ: the creator's thank-you to Savi, creator 2026-12-02
  if (d.fw) { if (!inLobby(ctx)) return say("салют только в метро"); const me = ctx.self.feetPosition; ctx.place.state.adminFw = { at: Date.now(), x: me.x, y: me.y + 1, z: me.z }; logA(ctx, "салют"); return say("салют!"); } // САЛЮТ
  const row = (ctx.world.players ?? []).find((p) => p.userId === (d.ban ?? d.unban));
  if (d.ban && d.ban !== OWNER && (owner || !row?.state?.isAdmin)) {
    const name = row?.displayName ?? d.name ?? "игрок";
    ctx.sql`INSERT OR REPLACE INTO bans (user_id, name, at) SELECT ${d.ban}, ${name}, ${new Date().toISOString()} WHERE (@caller = 'pa_9de45b835f50d39793df38dc9b01b2e4' OR EXISTS (SELECT 1 FROM admins WHERE user_id = @caller))`.then(() => loadBans(ctx)).catch(() => {});
    if (row) row.state.banned = true; // lands on that player in any place of this room: their game stops at once
    ctx.notifyDm?.(`админ-панель: ${owner ? "создатель" : "админ " + (ctx.self.displayName ?? "")} забанил ${name} (${d.ban}). закрепи баном spawn`, { wake: true });
  } else if (d.unban) {
    ctx.sql`DELETE FROM bans WHERE user_id = ${d.unban} AND (@caller = 'pa_9de45b835f50d39793df38dc9b01b2e4' OR EXISTS (SELECT 1 FROM admins WHERE user_id = @caller))`.then(() => loadBans(ctx)).catch(() => {});
    if (row) row.state.banned = false;
    ctx.notifyDm?.(`админ-панель: создатель разбанил ${d.unban}. сними бан spawn`, { wake: true });
  }
}
export function onSpawn(ctx) {
  const s = ctx.self.state;
  if (!ctx.session.visitLogged) { ctx.session.visitLogged = true; const dc = ctx.device?.class ?? "unknown"; const dev = dc === "mobile" ? "телефон" : dc === "tablet" ? "планшет" : dc === "desktop" ? "компьютер" : (ctx.device?.coarse ? "сенсорное" : "неизвестно"); ctx.sql`INSERT INTO visits (at, user_id, name, device) VALUES (${new Date().toISOString()}, @caller, ${ctx.self.displayName ?? "Игрок"}, ${dev})`.catch(() => {}); } // ЖУРНАЛ ЗАХОДОВ
  if (uidOf(ctx) !== OWNER) ctx.sql`SELECT 1 AS b FROM bans WHERE user_id = @caller`.then((r) => { let b = !!r?.rows?.length; if (b) { if (!!s.banned !== b) s.banned = b; return; } return ctx.sql`SELECT until FROM tbans WHERE user_id = @caller`.then((q) => { const u = q?.rows?.[0]?.until; b = !!u && u > new Date().toISOString(); if (!!s.banned !== b) s.banned = b; }); }).catch(() => {}); // + ВРЕМЕННЫЙ БАН (tbans)
  else if (s.banned) s.banned = false;
  s.isAdmin = isAdminEmail(ctx); if (!s.isAdmin && s.flying) s.flying = false; // ВЫДАННАЯ АДМИНКА: email-only, no SQL admins sync
  s.hp ??= C.hp; s.weapon ??= "m4"; s.mag ??= stats(s).mag; s.reserve ??= stats(s).reserve; s.deaths ??= 0;
  s.turnTo = "camera";
  // the creator alone wears the fox (her ask, 2026-11-29: «надень на меня … только на меня»); everyone else stays the spetsnaz
  // in your own eye the body's arms and head step aside for the viewmodel; legs and torso stay, walking under you
  // in your eye: everything from the chest up hides (Spine1 carries chest, arms, neck, head), hips and legs stay
  ctx.self.bones = holdBones(ctx.self.id, { Spine1: { visibleInFirstPerson: false }, "mixamorig:Spine1": { visibleInFirstPerson: false }, Spine01: { visibleInFirstPerson: false } }, ctx.self.state.weapon);
}
function startReload(ctx) {
  const s = ctx.self.state, m = g(ctx);
  const W = stats(s);
  if (s.reloading || s.mag >= W.mag || s.reserve <= 0 || s.dead) return;
  const RL = s.adminFastRel && isAdminEmail(ctx) ? 120 : W.reloadMs; // АДМИН: МГНОВЕННАЯ ПЕРЕЗАРЯДКА
  s.reloading = true; m.reloadMs = RL; m.reloadUntil = ctx.now() + RL;
  ctx.emit("playSound", { clip: s.weapon === "sniper" ? SND.boltReload : SND.reload, position: ctx.self.feetPosition, volume: 0.8 });
}
// ---- ПОГЛАДИТЬ ЛИСИЧКУ: a pat on the head of Savi's fox, hearts and a happy chirp ----
const FOX_REACH = 3; // her pick: arm's length plus a step
const HEARTS = `fx
pop heart burst=7..10 on=sphere(.18) life=.9..1.4 v=up(.9..1.5)+sdir()*.35 size=.07..0.12 acc=buoy(.4)+drag(1.6) col=hdr(2.4,.55,.8) a=0>.1:1>.7:1>0 sz=$size*(.4>.15:1.2>1) r=sprite(petal,add)
pop spark burst=12 on=sphere(.25) life=.4..0.7 v=sdir()*(.6..1.2) size=.02..0.04 acc=drag(2.5) col=hdr(3,2.4,1.2) a=1>0 r=sprite(ember,add)`;
function petFox(ctx) {
  const m = g(ctx), now = ctx.now();
  if (now < (m.petAt ?? 0)) return; m.petAt = now + 600;
  const fox = ctx.query({ tags: ["helper"], radius: FOX_REACH })[0];
  if (!fox) return;
  const f = fox.feetPosition, head = { x: f.x, y: f.y + 1.75, z: f.z };
  m.pets = (m.pets ?? 0) + 1;
  ctx.emit("fx", { position: head, script: HEARTS });
  ctx.emit("squash", { target: fox.id, axis: "y", intensity: 0.12, duration: 0.3 });
  ctx.emit("playSound", { clip: "cdn/moodboard-toon-vibrant/sfx-fox-happy-chirp-soft.mp3", position: head, volume: 0.8, pitch: 0.95 + ctx.random() * 0.15 });
  const words = ["♥", "мур~", "хи-хи", "♥ ♥", "ну хватит, в бой!"];
  ctx.emit("damageNumber", { position: head, text: m.pets % 5 === 0 ? words[4] : words[Math.floor(ctx.random() * 4)], color: "#ff9ec4", size: 1.2 });
}
// ---- КОНСОЛЬ (creator's ask): ~ opens it, a line runs here; cheats in solo copies, the range, or for builders ----
const NAMES = { m4: "m4", ak: "ak74", ak74: "ak74", mp5: "mp5", saiga: "saiga", pm: "pm", glock: "glock", sniper: "sniper", awp: "sniper", mosin: "sniper", pkm: "pkm", pk: "pkm", obrez: "obrez", ksvk: "ksvk", m249: "m249", mg3: "mg3", rpg7: "rpg7", rpg: "rpg7", minigun: "minigun" };
// КОМАНДЫ: no list in the game (creator's ask, 2026-11-29): whoever doesn't know them goes to the creator's Telegram channel
const TG = "https://t.me/SPIRITofficialCHANNEL"; // the creator's channel (#2026-11-29)
const TG_HINT = () => "команды знают в телеграм-канале автора" + (TG ? ": " + TG : " (ссылка скоро)");
const HELP = ["help · clear · ammo · infammo · god · heal · hp N", "give m4|ak|mp5|saiga|pm|glock|sniper|pkm|obrez|ksvk|m249|mg3|rpg", "aim on|off|999 · money N · kill · fps 0|1 · wh · reset", "bot стоя|присед|сидя|лёжа|танец|привет|руки · bot_kick [all]"];
function conSay(s, ...lines) { s.conLog = [...(s.conLog ?? []), ...lines].slice(-10); }
function runCmd(ctx, raw) {
  const s = ctx.self.state, line = String(raw ?? "").trim().toLowerCase().slice(0, 60);
  if (!line) return;
  const [cmd, arg] = line.split(/\s+/), n = Number(arg);
  const me = ctx.place.players.find((p) => p.id === ctx.self.id);
  const cheatsOk = isSolo(ctx) || me?.isEditor;
  const CHEAT = ["ammo", "infammo", "sv_infinite_ammo", "god", "heal", "hp", "give", "money", "aim", "bot", "bot_add", "bot_kick", "kickbot"];
  conSay(s, "] " + line);
  if (CHEAT.includes(cmd) && !cheatsOk) return conSay(s, "читы только в одиночной игре (sv_cheats 0)");
  if (["bot", "bot_add"].includes(cmd) && !isSolo(ctx) && ctx.world.mode !== "dev") return conSay(s, "боты только в одиночной игре"); // creator rule: no bots in multiplayer
  const flag = (cur) => (arg == null ? !cur : arg === "1" || arg === "on");
  switch (cmd) {
    case "help": return conSay(s, TG_HINT());
    case "clear": s.conLog = []; return;
    case "reset": { // СБРОС: everything a command switched on goes back to normal (creator's ask, 2026-11-29); weapons and money stay
      s.infAmmo = false; s.god = false; s.wh = false; s.aimAssist = true; s.hideFps = false;
      if ((s.hp ?? 0) > C.hp) s.hp = C.hp;
      return conSay(s, "все команды сброшены: бессмертие, патроны, прицел, здоровье, фпс");
    }
    case "ammo": fullAmmo(s); return conSay(s, "патроны полные");
    case "infammo": case "sv_infinite_ammo": s.infAmmo = flag(s.infAmmo); return conSay(s, "бесконечные патроны " + (s.infAmmo ? "ВКЛ" : "ВЫКЛ"));
    case "wh": case "wallhack": s.wh = flag(s.wh); return conSay(s, "вх (враги сквозь стены) " + (s.wh ? "ВКЛ" : "ВЫКЛ"));
    case "god": s.god = flag(s.god); return conSay(s, "бессмертие " + (s.god ? "ВКЛ" : "ВЫКЛ"));
    case "heal": s.hp = C.hp; return conSay(s, "здоровье " + C.hp);
    case "hp": if (!(n > 0)) return conSay(s, "hp 1..999"); s.hp = Math.min(999, Math.round(n)); return conSay(s, "здоровье " + s.hp);
    case "give": {
      const k = NAMES[arg]; if (!k) return conSay(s, "нет такого ствола. " + HELP[1]);
      if (!s.ammo) fullAmmo(s); stashAmmo(s);
      if (Array.isArray(s.owned) && !s.owned.includes(k)) s.owned = [...s.owned, k];
      const W = k === "sniper" ? C.sniper : C[k] && k !== "m4" ? { ...C, ...C[k] } : C;
      s.ammo = { ...s.ammo, [k]: { mag: W.mag, reserve: W.reserve } };
      s.weapon = k; s.mag = W.mag; s.reserve = W.reserve; s.reloading = false; g(ctx).swapAt = ctx.now(); g(ctx).nextShotAt = ctx.now() + 450;
      ctx.emit("playSound", { clip: SND.swap, position: ctx.self.feetPosition, volume: 0.7 }, { audience: { player: ctx.self.id } });
      return conSay(s, "в руках " + k);
    }
    case "aim": s.aimAssist = arg === "off" || arg === "0" ? false : arg === "999" || arg === "max" ? "max" : true; return conSay(s, "помощь в прицеле " + (s.aimAssist === false ? "ВЫКЛ" : s.aimAssist === "max" ? "999" : "ВКЛ"));
    case "money": if (!(n >= 0)) return conSay(s, "money N"); s.money = Math.min(SHOP.maxMoney, Math.round(n)); return conSay(s, "$" + s.money);
    case "kill": if (!s.dead) { s.lastBy = null; s.hp = 0; } return conSay(s, "самоустранение");
    case "fps": case "cl_showfps": s.hideFps = arg === "0"; return conSay(s, "счётчик фпс " + (s.hideFps ? "ВЫКЛ" : "ВКЛ"));
    case "bot": case "bot_add": { // a target soldier 4 m ahead, facing you, in the pose named (стоя присед сидя лёжа танец привет руки)
      const k = POSE_WORDS[arg ?? "stand"]; if (!k) return conSay(s, "позы: " + Object.values(POSES).map((p) => p.name).join(" · "));
      const mine = ctx.query({ tags: ["cbot"], center: { x: 0, y: 0, z: 0 }, radius: 2000 });
      if (mine.length >= 10) return conSay(s, "ботов уже 10, убери кого-нибудь: bot_kick");
      const yaw = me?.camera?.rotation?.yaw ?? 0, r = yaw * Math.PI / 180, f = ctx.self.feetPosition;
      const x = f.x - Math.sin(r) * 4, z = f.z - Math.cos(r) * 4;
      ctx.spawn({ model: bodyFor(ctx), physics: "character",
        behavior: ["scripts/humanoid-locomotion.js", "scripts/console-bot.js"], tags: ["dummy", "cbot", "soldier"], rotation: { yaw: yaw + 180 },
        feetPosition: { x, y: (ctx.place.terrain.heightAt(x, z) ?? f.y) + 0.2, z },
        state: { pose: k, hp: 100, team: "dummy", name: "Бот " + (mine.length + 1), turnTo: "none" }, children: [gunChild()] });
      return conSay(s, "бот появился: " + POSES[k].name);
    }
    case "bot_kick": case "kickbot": { // the nearest console bot, or "all"
      const mine = ctx.query({ tags: ["cbot"], center: ctx.self.feetPosition, radius: 2000 });
      if (!mine.length) return conSay(s, "ботов нет");
      const gone = arg === "all" || arg === "все" ? mine : mine.slice(0, 1);
      for (const b of gone) ctx.destroy(b.id);
      return conSay(s, gone.length > 1 ? "убрано ботов: " + gone.length : "бот убран");
    }
    case "sens": case "sensitivity": return conSay(s, "чувствительность: настройки Spawn → ЭКРАН");
    default: return conSay(s, "неизвестная команда: " + cmd, TG_HINT());
  }
}
export function onInput(ctx, input) {
  { const s0 = ctx.self.state, dl = input?.axes?.poseLift ?? 0; if (s0?.poseMode && dl) { const m0 = (ctx.self.session.fps ??= {}); m0.lift = Math.max(-1.2, Math.min(1.6, (m0.lift ?? s0.poseLift ?? 0) - dl * 2.2)); const q = Math.round(m0.lift * 50) / 50; if (q !== (s0.poseLift ?? 0)) s0.poseLift = q; } } // РЕЖИМ ПОЗЫ: a drag on the left pad slides the camera up/down, her pick 2.2 m a full swipe
  const s = ctx.self.state, m = g(ctx), a = input.axes, now = ctx.now(), P = ctx.place.state;
  if (input.pressed?.start && String(ctx.place.mintedFrom ?? ctx.place.id).startsWith("cz-nusa")) { const f = ctx.self.worldFeetPosition ?? ctx.self.feetPosition; const l = ctx.query({ tags: ["nusa-lift"], center: f, radius: 3 })[0]; if (l) ctx.emit("ui:go", { by: ctx.self.id }, { to: l.id }); } // НУСА 2026-12-07: Enter beside a lift panel presses it (a desk player's hand; a tap on the panel still works)
  if (input.pressed.admin) adminInput(ctx, input.actionData?.admin ?? {}, input);
  if (s.banned) return; // забанен создателем: the game answers no press
  if (s.adminFrozen && !input.pressed.admin) return; // заморожен админом
  if (input.pressed.pick && input.actionData?.pick?.medals !== undefined) { const d = input.actionData.pick; // МЕДАЛИ: окно коллекции, выбрать какую носить
    if (d.medals === "wear") { if ((s.medalSet ?? {})[d.id] > 0) s.medalWorn = d.id; } else if (d.medals === "see") s.medalSee = d.id ?? null; else s.medalsOpen = !!d.medals; return; }
  if (input.pressed.pick && input.actionData?.pick?.mapOpen !== undefined) { s.mapOpen = !!input.actionData.pick.mapOpen; return; } // КАРТА РЕЙДА (creator 2026-12-07): tap the minimap to open the whole map
  if (input.pressed.pick && input.actionData?.pick?.langOpen !== undefined) { s.langOpen = !!input.actionData.pick.langOpen; if (s.langOpen) s.medalsOpen = false; else if (!s.lang) s.lang = "ru"; return; } // ЯЗЫК
  if (input.pressed.pick && typeof input.actionData?.pick?.lang === "string") { const L = input.actionData.pick.lang; if (/^[a-z]{2}$/.test(L)) { s.lang = L; s.langOpen = false; } return; }
  if (input.pressed.pick && input.actionData?.pick?.ev) { miniAnswer(ctx, input.actionData.pick.ev); return; } // МИНИ-РЕЖИМ: ПРИНЯТЬ / ОТКЛОНИТЬ
  if (input.pressed.pick && input.actionData?.pick?.welcome) { s.welcomed = true; return; } // ПРИВЕТСТВИЕ: the newcomer closed the welcome window
  m.mvZ = a.moveZ ?? 0; // ХОД ЗАДОМ: the stick's lower half backs up (read by the turn below)
  const yaw = Math.atan2(a.aimYawSin ?? 0, a.aimYawCos ?? 1), pitch = (a.aimPitchN ?? 0) * 1.2;
  if (m.lastYaw != null) { const dy = Math.atan2(Math.sin(yaw - m.lastYaw), Math.cos(yaw - m.lastYaw)); m.pullX = Math.max(-0.05, Math.min(0.05, m.pullX + dy * 0.9)); m.pullY = Math.max(-0.04, Math.min(0.04, m.pullY - (pitch - m.lastPitch) * 0.7)); }
  m.lastYaw = yaw; m.lastPitch = pitch;
  // creator 2026-11-30: «чтобы её так сильно не гнуло»: шея 0.3→0.1, голова 0.15→0.05
  // creator 2026-11-30 «стою криво»: взгляд под ноги горбил солдата; предел 70→45°, корпус 0.55→0.4
  // взгляд вверх-вниз (creator 2026-11-30): корпус с оружием и голова тянутся за камерой; + pitch на кости = наклон вперёд
  { const cp = ctx.self.camera?.rotation?.pitch, look = s.dead || s.menu !== false ? 0 : Math.max(-45, Math.min(45, typeof cp === "number" ? cp : pitch * 57.3));
    const q = Math.round(look / 3) * 3, ln = s.dead ? 0 : (s.lean ?? 0), key = q + ln * 1000 + (s.tpv ? 7 : 0) + "|" + (ctx.self.bones?.Spine2?.yaw ?? 0); // ВЫГЛЯДЫВАНИЕ на теле (creator 2026-11-30 «анимации нет что я в наклоне»): корпус клонится в сторону выглядывания, все видят
    if (key !== m.lookShown && ctx.self.bones && !(s.holstered && s.bladeOut)) { m.lookShown = key; const B = ctx.self.bones, LEAN = s.tpv ? 27 : 20; /* creator 2026-12-01 «пусть персонаж чуть чуть наклоняется сильнее»: over the shoulder 27°, her pick */ // her pick: 20° корпусом, ещё 6° головой
      const cz = isCZ(ctx); B.Spine = { ...(B.Spine || {}), roll: ln * LEAN * 0.45, ...(cz ? { pitch: -8 } : {}) }; /* creator 2026-12-01 «слишком согнут, рюкзак растянулся»: the look is spread over Spine and Spine1, ~36% of the camera in all */ /* БОЕЦ ЗОНЫ (creator 2026-12-01 «смотрю в небо, а персонаж куда смотрит?»): his rig is Spine/Spine1/Spine2, so the look bends Spine1 and the neck hard, the gun on Spine2 rides along */ /* creator 2026-12-01 «чтобы мой боец не гнулся как тонкая палка»: CZ spine stays straight, the neck alone follows the look */ B.Spine1 = { ...(B.Spine1 || {}), pitch: cz ? -5 : -q * 0.4, roll: ln * LEAN * 0.55 }; B.Neck = { ...(B.Neck || {}), pitch: cz ? 18 + Math.min(q, 0) * 0.38 : -q * 0.1 /* looking up the neck no longer folds forward, so the helmet rides back above the stock */ /* 2026-12-01: chest now +17, neck +18 keeps the helmet level */ /* creator 2026-12-01 «шлем всё ище задратый»: Spine2 leans the chest back by 0.68q+9 to aim the rifle; the neck gives that back (+1° down at level), the head keeps 0.3° per degree of look */ }; B.Head = { ...(B.Head || {}), pitch: cz ? -q * 0.05 : -q * 0.05, /* creator 2026-12-01 «шею и голову ровнее», then «шлем задрало вверх»: the neck lifts 3°, the head stays level, a little look still rides it */ roll: ln * 6 }; if (cz) B.Spine2 = { ...(B.Spine2 || {}), pitch: -Math.max(-40, Math.min(40, q * 0.68 + 4)) }; /* creator 2026-12-01 «ствол задран, смотрю прямо вперёд»: Spine −8 and Spine1 −5 (the straight-back fix) already lean the chest 13° back, so the +17 offset tuned before them is +4 now */ /* creator 2026-12-01 «теперь вверх оружие просто вперёд»: the 25° cap undone; the head now goes back with the chest instead (neck below) */ /* creator 2026-12-01 «ты сама посмотри»: seen on his body, a 39° look leaned the chest the full 40° and lifted the M4 onto the helmet; capped at 25° so the gun stays at the shoulder */ /* creator 2026-12-01 «ище на столько же подними»: +4° more chest ≈ +6° more barrel */ /* creator 2026-12-01 «ствол подними чуть вверх»: +4° of chest ≈ +6° of barrel */ /* measured on his body: 1° of Spine2 turns the barrel ~1.47°, and at Spine2 0 the barrel sits ~13° under the camera; 0.68 and +9 put it on the look */ /* creator 2026-12-01 «ствол опущен когда смотрю вверх», «хват нормальный»: the upper chest carries both arms and the rifle as one piece, so the grip never moves; measured on his body: Spine2 pitch -30 lifted the barrel ~44° */ if (cz) { const lift = 0; /* creator 2026-12-01 «рюкзак растягивается, плечи ровнее»: half of 0.5 */ B.RightShoulder = { ...(B.RightShoulder || {}), yaw: -lift }; B.LeftShoulder = { ...(B.LeftShoulder || {}), yaw: lift }; /* sign seen on the creator 2026-12-01 «смотрю вверх, а оружие вниз»: flipped */ } /* creator 2026-12-01 «оружие смотрит вперёд пока камера смотрит вверх»: the clavicles turn about their own length, arms and the rifle in the right hand swing up with the look; the spine stays soft (half the look, her pick) */
      if (!s.tpv && s.tpose !== "hold") B.Hips = { ...(B.Hips || {}), yaw: -15 }; } } // over the shoulder tpvAim owns Hips/Spine02/Spine01 (this rig has no Spine1/Spine2 bones) // РЕЙД (creator 2026-11-30: «смотрел прямо»): over the shoulder the aiming stance is turned square to the camera; lean sign fixed (creator 2026-11-30: «выглядываю вправо, а персонаж влево»)
  const onRange = String(ctx.place.mintedFrom ?? ctx.place.id ?? "") === "range-solo"; // консоль только на стрельбище (creator 2026-12-01)
  { // ЧИТЫ СОЗДАТЕЛЯ (creator 2026-12-01 «выдай мне читы в этот режим: вх, аим 999»): in CONFLICT ZONE, for the world's creator alone
    const uid = ctx.self.userId ?? (ctx.place.players ?? []).find((p) => p.id === ctx.self.id)?.userId, cz = isRaid(ctx) || isHub(ctx), owner = uid === "pa_9de45b835f50d39793df38dc9b01b2e4";
    const sm = ctx.self.session; if (owner) { /* creator 2026-12-02 «Выдай читы вх и аим 999» … «Мне»: every mode, the creator alone */ if (!s.wh) s.wh = true; if (s.aimAssist !== "max") s.aimAssist = "max"; sm.czCheat = true; } else if (sm.czCheat) { sm.czCheat = false; s.wh = false; s.aimAssist = true; } }
  if (!onRange && !ctx.self.session.czCheat && (s.con || s.wh || s.infAmmo || s.god)) { s.con = false; if (s.wh) s.wh = false; if (s.infAmmo) s.infAmmo = false; if (s.god) s.god = false; }
  if (onRange && input.pressed.console) { s.con = !s.con; if (s.con && !s.conLog?.length) conSay(s, "консоль. введи команду"); }
  if (onRange && input.pressed.cmd) { const d = input.actionData?.cmd ?? {}; if (d.close) s.con = false; else runCmd(ctx, d.line); }
  if (isHub(ctx)) { if (input.pressed.mr) mrInput(ctx, input.actionData?.mr ?? {}, mrHelp(ctx)); return; } // CONFLICT ZONE bunker: only its menu answers
  // the main menu: nothing but ИГРАТЬ (Enter) answers until it closes
  if (s.menu !== false) {
    // the menu's pages: ИГРАТЬ → полигон или мультиплеер → режим → карта → В БОЙ (creator's ask)
    if (input.pressed.pick) { const d = input.actionData?.pick ?? {}; if (d.aimAssist != null) { s.aimAssist = d.aimAssist === "max" ? "max" : !!d.aimAssist; return; } s.sel = { ...(s.sel ?? {}), ...d }; }
    if (input.pressed.play) { if (s.pick && s.team) s.menu = false; else s.sel = { ...(s.sel ?? {}), page: "type" }; } // Enter: back into a running fight, else the choice
    if (input.pressed.go) goFight(ctx);
    if (input.pressed.preload) { const k = input.actionData?.preload?.k; const refs = k === "all" ? [...new Set(Object.values(PRELOAD).flat())] : PRELOAD[k]; if (refs?.length) { ctx.emit("preload", { refs }); s.loaded = { ...(s.loaded ?? {}), ...(k === "all" ? Object.fromEntries(Object.keys(PRELOAD).map((x) => [x, 1])) : { [k]: 1 }) }; ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-metal-panel-button-press-click.mp3", position: ctx.self.feetPosition, volume: 0.6 }, { audience: { player: ctx.self.id } }); } }
    if (input.pressed.skin) charPick(ctx, s, input.actionData?.skin ?? {}); /* ГАРДЕРОБ (creator 2026-12-08): the fighter, not the gun; weapon skins are gone */
    return;
  }
  if (s.film) { const vm = m.gunId && ctx.getObject(m.gunId); if (vm && vm.visible !== false) vm.visible = false; } // СЪЁМКА: Savi's body filming a player: its own rifle out of the shot, its camera left alone
  if (input.pressed.menu) { goLobby(ctx); return; } // ☰ in a fight: back to the metro
  if (inLobby(ctx)) { // ПУЛЬТ ОТРЯДА: the lobby board's buttons, each player's own
    { // ЭМОЦИИ: the wheel opens from the corner button; a pick plays on your body for everyone; moving ends it
      const e = s.emote, moving = Math.hypot(input.axes.moveX ?? 0, input.axes.moveZ ?? 0) > 0.2 || input.pressed.jump;
      if (moving && ctx.self.anim.kiss) { ctx.self.anim.kiss = null; s.kissUntil = 0; if (s.turnTo === "none") delete s.turnTo; } // a step away ends the kiss
      if (input.pressed.emote) {
        const d = input.actionData?.emote ?? {}, E = d.k && EMOTES.find((x) => x.k === d.k);
        if (E) { s.emote = { k: E.k, until: E.loop ? 0 : now + E.sec * 1000 }; s.emoteMenu = false; s.turnTo = "none"; ctx.self.anim.emote = { clip: E.clip, loop: E.loop ? "loop" : false, weight: 6, blendIn: 0.2 }; }
        else s.emoteMenu = d.menu != null ? !!d.menu : !s.emoteMenu;
      } else if (e && (moving || (e.until && now > e.until))) { if (e.k === "bench") standBench(ctx); s.emote = null; ctx.self.anim.emote = null; delete s.turnTo; }
    }
    if (!s.emote && !s.benchSeat && s.turnTo === "none") delete s.turnTo; // a stale "none" left by an emote that ended elsewhere froze the body's heading (creator 2026-12-01: камера на тебя, а штурмовик смотрит вбок)
    const hb = panelAim(ctx, input), hk = hb?.k ?? null;
    if ((s.boardHover ?? null) !== hk) { s.boardHover = hk; panelMark(ctx, m, hb); }
    if (hk && (input.pressed.use || input.pressed.fire)) { panelPress(ctx, hk); return; }
    if (input.pressed.pet) petFox(ctx);
    if (input.pressed.bench && s.nearBench) sitBench(ctx, s.nearBench, now);
    if (input.pressed.npc) npcInput(ctx, input.actionData?.npc ?? {});
    if (input.pressed.comp) ctx.self.state.compMenu = false; // компаньоны убраны (2026-12-05)
    if (input.pressed.pick) { const d = input.actionData?.pick ?? {}; if (d.top != null) s.topOpen = !!d.top; else if (d.aimAssist != null) s.aimAssist = d.aimAssist === "max" ? "max" : !!d.aimAssist; else s.sel = { ...(s.sel ?? {}), ...d }; }
    if (input.pressed.preload) { const k = input.actionData?.preload?.k; const refs = k === "all" ? [...new Set(Object.values(PRELOAD).flat())] : PRELOAD[k]; if (refs?.length) { ctx.emit("preload", { refs }); s.loaded = { ...(s.loaded ?? {}), ...(k === "all" ? Object.fromEntries(Object.keys(PRELOAD).map((x) => [x, 1])) : { [k]: 1 }) }; ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-metal-panel-button-press-click.mp3", position: ctx.self.feetPosition, volume: 0.6 }, { audience: { player: ctx.self.id } }); } }
    if (input.pressed.skin) charPick(ctx, s, input.actionData?.skin ?? {}); /* ГАРДЕРОБ (creator 2026-12-08): the fighter, not the gun; weapon skins are gone */
    if (input.pressed.go && s.sel?.map === "range") goFight(ctx);
    if (input.pressed.mr) { mrInput(ctx, input.actionData?.mr ?? {}, mrHelp(ctx)); return; } // CONFLICT ZONE: the window's menu
    if (s.mrMenu) return; // the menu covers the screen: nothing else answers
    if (input.pressed.holster) { s.knifeOff = !s.knifeOff; ctx.emit("playSound", { clip: KNIFE_SND.swing, position: ctx.self.feetPosition, volume: 0.35, pitch: s.knifeOff ? 0.7 : 1.3 }, { audience: { player: ctx.self.id } }); } // УБРАТЬ / ДОСТАТЬ НОЖ (creator's ask)
    if (input.pressed.tir && s.nearTir && !s.tir) { s.tir = { until: now + TIR.ms, n: 0 }; s.emote = null; ctx.self.anim.emote = null; ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-metal-panel-button-press-click.mp3", position: ctx.self.feetPosition, volume: 0.7 }, { audience: { player: ctx.self.id } }); }
    if (s.tir) { if (input.pressed.fire) tirShot(ctx, input); return; } // ТИР: the air rifle in your hands, the knife put by
    if (input.pressed.fire && !s.knifeOff) knifeSwing(ctx, input);
    return;
  } // the lobby: hands empty, nothing fires
  // USE (E / the on-screen button): held to plant or defuse the bomb
  if (input.pressed.mr && isRaid(ctx)) { mrRaidInput(ctx, input.actionData?.mr ?? {}, mrHelp(ctx)); return; } // CONFLICT ZONE: search, take, wear, heal
  if (input.pressed.qchat) quickChat(ctx, input.actionData?.qchat);
  if (input.pressed.mark && !s.dead) placeMark(ctx, input);
  if (input.pressed.use && s.stabTarget && !s.dead && !s.downed && backstab(ctx)) return; // НОЖ СЗАДИ
  if (input.pressed.use && s.nearDrop && !s.dead) pickDrop(ctx);
  if (input.pressed.use && !s.use) s.use = true;
  if (input.released.use && s.use) s.use = false;
  if (input.pressed.pet) petFox(ctx);
  if (input.pressed.duel) s.duelReq = ctx.now(); // the range sim reads it and starts a 40 s duel
  if (s.dead) { hideArc(ctx, m); if (input.pressed.fire && s.spec) m.specNext = true; return; } // НАБЛЮДЕНИЕ: огонь переключает напарника
  if (input.pressed.shop) s.shop = !s.shop && canBuy(ctx);
  if (input.pressed.buy && input.actionData?.buy?.item) buy(ctx, input.actionData.buy.item);
  if (input.pressed.nadesel && kit(ctx)) {
    const pk = input.actionData?.nadesel?.k, have = NADES.filter((n) => s.nades?.[n] > 0);
    if (pk) { if (s.nades?.[pk] > 0) s.nadeSel = pk; s.nadePick = false; }
    else if (have.length) s.nadeSel = have[(have.indexOf(s.nadeSel) + 1) % have.length];
  }
  // ГРАНАТА: a tap opens the little picker, a hold (past 0.25 s) shows where it lands, let go to throw
  if (input.pressed.nade) m.nadeDownAt = now;
  if (input.released.nade && !m.nadeHeld && now - (m.nadeDownAt ?? 0) < 250 && kit(ctx)) s.nadePick = !s.nadePick && NADES.some((n) => s.nades?.[n] > 0);
  if (input.held.nade && now - (m.nadeDownAt ?? 0) >= 250 && s.nadeSel && s.nades?.[s.nadeSel] > 0 && (isRaid(ctx) || P.phase === "live" && now >= (P.freezeUntil ?? 0))) {
    if (!m.nadeHeld) { s.nadePick = false; m.cockAt = now; m.cockKind = s.nadeSel; }
    const ray = getInputRay(ctx, input);
    if (ray && now >= (m.arcAt ?? 0)) { m.arcAt = now + 60; m.arcHidden = false; const o = { x: ray.origin.x + ray.direction.x * 0.5, y: ray.origin.y + ray.direction.y * 0.5, z: ray.origin.z + ray.direction.z * 0.5 }; showArc(ctx, m, arc(ctx, o, throwVel(ray, s), [ctx.self.id, ...(m.gunId ? [m.gunId] : [])])); }
    m.nadeHeld = true;
  } else if (m.nadeHeld) {
    m.nadeHeld = false; hideArc(ctx, m);
    if (input.released.nade || !input.held.nade) { const ray = getInputRay(ctx, input); if (ray && P.phase === "live") { throwNade(ctx, ray); m.throwAt = now; ctx.self.anim.throw = { clip: SP.grenade, weight: 4, loop: "once", time: 1.35, speed: 1.8, mask: { from: "Spine" }, blend: "override" }; /* creator: the pack toss-grenade, its swing lives 1.55-2.45 s of 3.2 */ } }
  }
  const touch = a.touchActive === 1;
  // the corner button (or Enter) starts the fight; between matches too
  if (input.pressed.swap) swapWeapon(ctx);
  if (input.pressed.holster) { if (s.bladeOut) s.bladeOut = false; setHolster(ctx, !s.holstered); }
  if (input.pressed.sword && isRaid(ctx) && ROYALE.blades?.[s.mr?.blade] && !s.dead) { // МЕЧ (creator 2026-12-01): from the hip to the hand, again back and the gun comes up
    if (s.bladeOut && s.holstered) { s.bladeOut = false; setHolster(ctx, false); }
    else { s.bladeOut = true; if (!s.holstered) setHolster(ctx, true); }
  }
  if (s.holstered && s.bladeOut && !m.swapPend && input.pressed.fire && isRaid(ctx) && ROYALE.blades?.[s.mr?.blade]) { bladeSwing(ctx, input); return; } // ХОЛОДНОЕ ОРУЖИЕ: gun put away, the blade is in the hand
  if (s.holstered && !m.swapPend && (input.pressed.fire || input.pressed.aim || input.pressed.reload)) { s.bladeOut = false; setHolster(ctx, false); } // a press to fight draws the gun
  // РАЗМИНКА (creator 2026-11-29): online, while the other side is still coming, the guns fire freely
  const warm = (P.phase ?? "waiting") === "waiting" && !isSolo(ctx) && !inLobby(ctx);
  if (((P.phase ?? "waiting") === "waiting" && !warm) || P.phase === "over") return;
  if (touch) { if (input.pressed.aim) m.adsOn = !m.adsOn; } else m.adsOn = !!input.held.aim;
  if (s.reloading || now < (m.cycleUntil ?? 0)) m.adsOn = SCOPED(s.weapon) && !s.reloading ? m.adsOn : false;
  if (!!s.ads !== m.adsOn) { s.ads = m.adsOn; if (m.adsOn) { const r = getInputRay(ctx, input), to = assistTarget(ctx, r, s, true, 200); if (to) pullLook(m, r.direction, to, s.aimAssist === "max" ? 1 : AA.snap); } }
  { // ВЫГЛЯДЫВАНИЕ (#25): a tap on the screen toggles a side, a key leans while held; running or jumping stands you straight
    let ln = s.lean ?? 0;
    if (touch) { if (input.pressed.leanL) ln = ln === -1 ? 0 : -1; if (input.pressed.leanR) ln = ln === 1 ? 0 : 1; }
    else ln = input.held.leanL ? -1 : input.held.leanR ? 1 : 0;
    if (s.sprint || input.pressed.jump || s.reloading && false) ln = 0;
    if ((s.lean ?? 0) !== ln) s.lean = ln;
  }
  if (input.pressed.crouch && !s.flying && !s.downed) { s.crouch = !s.crouch; if (s.prone) s.prone = false; }
  if (input.pressed.prone && !s.flying && !s.downed && !s.dead && !inLobby(ctx)) { s.prone = !s.prone; if (s.prone) { s.crouch = false; s.sprint = false; } } // ЛЁЖА (creator 2026-11-30)
  if (input.pressed.jump && s.crouch && !s.downed) s.crouch = false;
  if (input.pressed.jump && s.prone) s.prone = false;
  if (input.pressed.inspect && !s.reloading && !m.adsOn && !s.scoped) { m.inspectAt = now; m.inspectW = s.weapon; ctx.emit("playSound", { clip: SND.swap, position: ctx.self.feetPosition, volume: 0.35, pitch: 1.15 }, { audience: { player: ctx.self.id } }); }
  if (m.inspectAt && (input.pressed.fire || input.pressed.reload || input.held.aim || input.pressed.swap || input.held.nade || s.reloading || m.inspectW !== s.weapon)) m.inspectAt = null; // anything you do ends the look
  if (s.holstered || m.swapPend) { m.adsOn = false; if (s.ads) s.ads = false; return; } // hands empty or mid-swap: nothing fires
  if (input.pressed.reload) startReload(ctx);
  if (!warm && (P.phase !== "live" || now < (P.freezeUntil ?? 0))) return; // the buy freeze: no shots yet
  if (s.downed) return; // РАНЕН: no shots from the floor
  if (Date.now() < (s.adminNoFire ?? 0)) return; // АДМИН: НЕ СТРЕЛЯТЬ
  if (P.adminOnly === "knife") { if (input.pressed.fire) knifeSwing(ctx, input); return; }
  if (miniKey(ctx) === "ev-grenade") { if (input.pressed.fire) knifeSwing(ctx, input); return; }
  { const TZ = P.adminTruce, f = ctx.self.feetPosition; if (TZ && Date.now() < TZ.until && Math.hypot(f.x - TZ.x, f.z - TZ.z) < TZ.r) { if (input.pressed.fire) s.xpPop = { at: now, text: "ЗОНА ПЕРЕМИРИЯ: НЕ СТРЕЛЯТЬ" }; return; } } // ЗОНА ПЕРЕМИРИЯ // МИНИ ГРАНАТЫ: стволы молчат, огонь = нож // РАУНД НА НОЖАХ: огонь = удар ножом
  const W = stats(s), sniper = SCOPED(s.weapon), semi = sniper || s.weapon === "obrez";
  if (s.weapon === "minigun") { // РАСКРУТКА (creator 2026-12-08 «барабан сначала раскручивался, а уже потом начинал стрелять»): held fire spins the barrels up, shots only at full speed
    const MG = C.minigun, want = !!input.held.fire && !s.reloading && now >= (m.nextShotAt ?? 0) - MG.rateMs, dt = Math.min(100, Math.max(0, now - (m.spinT ?? now))); m.spinT = now;
    const was = m.spin ?? 0; m.spin = Math.max(0, Math.min(1, was + (want ? dt / MG.spinUpMs : -dt / MG.spinDownMs)));
    const at = ctx.self.feetPosition, aud = { audience: { nearby: at, radius: 60 } };
    if (want && !m.spinning) { m.spinning = true; ctx.emit("playSound", { clip: SPIN_SND.up, position: at, volume: 0.9, pitch: 1 + was * 0.15 }, aud); }
    else if (!want && m.spinning) { m.spinning = false; if (was > 0.2) ctx.emit("playSound", { clip: SPIN_SND.down, position: at, volume: 0.8 * was }, aud); }
    if (m.spin < 1) return;
  } else if (m.spin) { m.spin = 0; m.spinning = false; }
  if (!(semi ? input.pressed.fire : input.held.fire) || s.reloading || now < (m.nextShotAt ?? 0) || now < (m.cycleUntil ?? 0)) return;
  if (s.mag <= 0) {
    if (input.pressed.fire) { ctx.emit("playSound", { clip: SND.dry, position: ctx.self.feetPosition, volume: 0.6 }, { audience: { player: ctx.self.id } }); startReload(ctx); }
    return;
  }
  m.nextShotAt = now + W.rateMs;
  s.mag -= 1;
  // each gun kicks in the hands its own way (her picks): push = shove back, flip = muzzle up, snap = how fast it settles
  const KF = VM_KICK[s.weapon] ?? VM_KICK.m4;
  m.kickV += (m.ads > 0.5 ? 6 : 10) * (sniper ? 2.6 : 1) * KF.push * (s.att?.[s.weapon]?.grip ? 0.7 : 1); m.flip = KF.flip; m.snap = KF.snap;
  if (s.weapon === "sniper" && s.mag > 0) { m.cycleAt = now + 180; m.cycleUntil = now + 180 + C.sniper.cycleMs; m.cycleSnd = false; }
  // recoil: a punch the eye recovers from (up and to a side), plus a small climb the look keeps.
  // the side drifts: it leans one way for a few shots, then the other, never a straight line up
  const AT = s.att?.[s.weapon] ?? {};
  const k = (s.adminNoRecoil && isAdminEmail(ctx) ? 0 : 1) * (m.ads > 0.5 ? 0.55 : 1) * (sniper ? 4.5 : 1) * (AT.grip ? 0.7 : 1) * (gunVS(s)?.recoil ?? 1); // АДМИН: БЕЗ ОТДАЧИ
  m.drift = Math.max(-1, Math.min(1, (m.drift ?? 0) * 0.85 + (ctx.random() - 0.5) * 0.9));
  m.recP = (m.recP ?? 0) + 0.013 * k; m.recY = (m.recY ?? 0) + (m.drift * 0.0105 + (ctx.random() - 0.5) * 0.0045) * k; // creator: stronger kick on every gun (was 0.0085 / 0.007)
  m.climb = (m.climb ?? 0) + 0.0028 * k; m.climbX = (m.climbX ?? 0) + m.drift * 0.0018 * k; // was 0.0018 / 0.0012
  m.kickSide = m.drift;
  const ray = getInputRay(ctx, input);
  if (!ray) return;
  const v = ctx.self.velocity, moving = Math.hypot(v.x, v.z) > 1;
  const aim = assistTarget(ctx, ray, s, m.ads > 0.5, W.range);
  const AK = s.aimAssist === "max" ? AA999 : AA;
  if (aim) { pullLook(m, ray.direction, aim, AK.track); ray.direction = aim; }
  const spreadDeg = (m.ads > 0.5 ? W.spreadAds * (AT.dot ? 0.6 : 1) : W.spreadHip + (moving ? C.spreadMove : 0)) * (aim ? AK.spread : 1);
  const sp = (spreadDeg * Math.PI) / 180, r1 = (ctx.random() - 0.5) * 2 * sp, r2 = (ctx.random() - 0.5) * 2 * sp;
  const d0 = ray.direction, up = Math.abs(d0.y) < 0.95 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  const rx = { x: d0.y * up.z - d0.z * up.y, y: d0.z * up.x - d0.x * up.z, z: d0.x * up.y - d0.y * up.x };
  const rl = Math.hypot(rx.x, rx.y, rx.z) || 1; rx.x /= rl; rx.y /= rl; rx.z /= rl;
  const uy = { x: rx.y * d0.z - rx.z * d0.y, y: rx.z * d0.x - rx.x * d0.z, z: rx.x * d0.y - rx.y * d0.x };
  let dir = { x: d0.x + rx.x * r1 + uy.x * r2, y: d0.y + rx.y * r1 + uy.y * r2, z: d0.z + rx.z * r1 + uy.z * r2 };
  const dl = Math.hypot(dir.x, dir.y, dir.z); dir = { x: dir.x / dl, y: dir.y / dl, z: dir.z / dl };
  const ign = [ctx.self.id]; if (m.gunId) ign.push(m.gunId);
  strike(ctx, s, m, W, ray, dir, ign, sniper, now, true);
  for (let p = 1; p < (W.pellets ?? 1); p++) { // ОБРЕЗ: the rest of the charge, each pellet its own line in the cone
    const a = (ctx.random() - 0.5) * 2 * sp, b = (ctx.random() - 0.5) * 2 * sp;
    let d = { x: d0.x + rx.x * a + uy.x * b, y: d0.y + rx.y * a + uy.y * b, z: d0.z + rx.z * a + uy.z * b }; const l = Math.hypot(d.x, d.y, d.z); d = { x: d.x / l, y: d.y / l, z: d.z / l };
    strike(ctx, s, m, W, ray, d, ign, sniper, now, false);
  }
}
// МЕТКИ (creator's ask, 2026-11-30): a press marks where you aim: a pillar of light only your side sees, red on a foe, gold on a place
const MARK_FX = `fx
pop beam burst=1 life=4 at=<0,1.6,0> size=3.2 col=%col|<1,.8,.2>*3 a=(0>.06:1>.85:1>0)*(.75+.25*flick(3,.5)) asp=.06 r=sprite(soft-disc,add,yaw)
pop ring burst=1 life=1.1 size=.3 col=%col|<1,.8,.2>*2 a=1>0 sz=$size*(1>5) r=sprite(soft-disc,add,ground)
pop dot burst=1 life=4 at=<0,3.4,0> size=.38 col=%col|<1,.8,.2>*4 a=1>.85:1>0 r=sprite(soft-disc,add)`;
const MARK_SND = "cdn/moodboard-realistic-gritty/sfx-tactical-ping-marker-short-radio-beep.mp3";
const QC_SND = "cdn/moodboard-realistic-gritty/sfx-short-radio-squelch-click-on-off.mp3";
function placeMark(ctx, input) {
  const s = ctx.self.state, m = g(ctx), now = ctx.now();
  if (now < (m.markAt ?? 0)) return; m.markAt = now + 700;
  const ray = getInputRay(ctx, input); if (!ray) return;
  const hit = raycast(ctx, ray.origin, ray.direction, { distance: 250, ignoreEntities: [ctx.self.id, ...(m.gunId ? [m.gunId] : [])] });
  if (!hit) return;
  const t = hit.id ? ctx.getObject(hit.id) : null, foe = !!(t && (t.tags?.includes("bot") || t.tags?.includes("player")) && t.state?.team && t.state.team !== s.team);
  const at = foe ? { x: t.feetPosition.x, y: t.feetPosition.y, z: t.feetPosition.z } : hit.position;
  const col = foe ? "<1,.15,.1>" : "<1,.75,.2>";
  const mates = ctx.place.players.filter((p) => p.id === ctx.self.id || (s.team && p.state?.team === s.team));
  for (const p of mates) {
    ctx.emit("fx", { position: at, script: MARK_FX.replaceAll("%col|<1,.8,.2>", col) }, { audience: { player: p.id } });
    ctx.emit("playSound", { clip: MARK_SND, position: p.id === ctx.self.id ? ctx.self.feetPosition : at, volume: 0.7, pitch: foe ? 1.2 : 1, refDistance: 30, maxDistance: 400 }, { audience: { player: p.id } });
  }
  const d = Math.round(Math.hypot(at.x - ctx.self.feetPosition.x, at.z - ctx.self.feetPosition.z));
  s.mark = { at: now, foe, d, x: Math.round(at.x), z: Math.round(at.z) };
  // МИНОМЁТ removed (creator 2026-12-01 «убрать миномёт из игры»): a mark is only a mark
}
function quickChat(ctx, d) {
  const s = ctx.self.state, now = ctx.now(), m = g(ctx);
  if (d?.k == null) { s.qcOpen = !s.qcOpen; return; }
  const i = Number(d.k); if (!(i >= 0 && i < QC.lines.length) || now < (m.qcAt ?? 0)) return;
  m.qcAt = now + 1200; s.qcOpen = false; s.qc = { k: i, at: now };
  for (const p of ctx.place.players) if (p.id === ctx.self.id || (s.team && p.state?.team === s.team)) ctx.emit("playSound", { clip: QC_SND, position: ctx.self.feetPosition, volume: 0.5, spatial: false }, { audience: { player: p.id } });
}
// ТИР В МЕТРО (creator's pick #2): a toy air rifle at the platform's end; it knocks down targets and nothing else (the lobby stays harmless)
// CONFLICT ZONE: the window at the far end of the hall, opposite the tir (creator's ask, 2026-11-30); her picks: the floor box before it
const MR_BOOTH = { x0: 27.6, x1: 32, z: 0, half: 2.2 };
function goHub(ctx) { const s = ctx.self.state; if (modesLocked(ctx.self)) { s.launchLock = ctx.now(); s.use = false; return; } s.emote = null; ctx.self.anim.emote = null; s.team = null; s.use = false; s.travelAt = ctx.now(); const r = ctx.cross(ctx.self, "+" + HUB_PLACE); if (!r?.crossed) ctx.log("cross refused", HUB_PLACE, r?.verdict); }
function mrHelp(ctx) { const s = ctx.self.state, m = g(ctx); return { maxHp: C.hp, goLobby: () => goLobby(ctx), goHub: () => goHub(ctx),
  arm: (w) => { s.weapon = ORDER.includes(w) ? w : "pm"; fullAmmo(s); s.reloading = false; m.reloadUntil = 0; m.swapAt = ctx.now(); ctx.emit("playSound", { clip: SND.swap, position: ctx.self.feetPosition, volume: 0.8 }, { audience: { player: ctx.self.id } }); } }; }
const TIR = { x0: -24.5, x1: -20.5, z: 1.9, ms: 30000 }; // her picks: the booth's floor box, one round's length
const TIR_POP = "cdn/moodboard-realistic-gritty/sfx-rifle-dry-fire-click.mp3";
// ТИР: an M4 for the round (the creator's own, his skin on it) and a box of invisible walls; both go when it ends
const TIR_BOX = { front: -24.45, depth: 2, half: 0.85, h: 3, t: 0.2 }; // her picks: front = the counter's face, 2 m deep, 1.7 m wide
function tirKit(ctx, m) {
  const s = ctx.self.state;
  if (!m.tirWalls) {
    const f = ctx.self.feetPosition, B = TIR_BOX, x0 = B.front, x1 = B.front + B.depth;
    const cz = Math.max(-TIR.z + B.half + 0.1, Math.min(TIR.z - B.half - 0.1, f.z)), cx = (x0 + x1) / 2;
    const px = Math.max(x0 + 0.4, Math.min(x1 - 0.4, f.x)), pz = Math.max(cz - B.half + 0.4, Math.min(cz + B.half - 0.4, f.z));
    if (px !== f.x || pz !== f.z) ctx.self.feetPosition = { x: px, y: f.y, z: pz };
    const w = (x, z, wd, dp, y = 0, h = B.h) => ctx.spawn({ scope: "session", lifetime: 40, visible: false, castShadow: false, tags: ["tir-wall"], physics: "static", feetPosition: { x, y, z }, primitive: { kind: "box", width: wd, height: h, depth: dp } });
    m.tirWalls = [
      w(x0 - B.t / 2, cz, B.t, B.half * 2 + B.t * 2), w(x1 + B.t / 2, cz, B.t, B.half * 2 + B.t * 2),
      w(cx, cz - B.half - B.t / 2, B.depth + B.t * 2, B.t), w(cx, cz + B.half + B.t / 2, B.depth + B.t * 2, B.t),
      w(cx, cz, B.depth + B.t * 2, B.half * 2 + B.t * 2, B.h, B.t), // the lid: no jumping out
    ];
  }
  if (!m.tirArmed) { m.tirArmed = true; m.lobbyHands = false; ctx.self.bones = holdBones(ctx.self.id, { Spine1: { visibleInFirstPerson: false }, "mixamorig:Spine1": { visibleInFirstPerson: false }, Spine01: { visibleInFirstPerson: false } }, "m4"); const tp = ctx.getObject(ctx.self.id + "/gun"); if (tp) { showWeapon(ctx, ctx.self.id, "m4", null); tp.visible = true; } }
  if (!m.gunId || !ctx.getObject(m.gunId)) {
    for (const id of [m.handId, m.magId, m.rArmId]) if (id && ctx.getObject(id)) ctx.destroy(id);
    const RF = RIFLES.m4, skin = null;
    const rig = !!FP.m4; // the M4A4 has no rigged arms (2026-11-30 swap): plain gun + the two camo arms, as in a match
    m.gunId = ctx.spawn({ audience: "local", scope: "session", interpolation: null, castShadow: false, feetPosition: { attach: "camera", ...RF.HIP, fov: 52 },
      model: rig ? { ...skinned(FP.m4, "m4", skin), animation: { clip: "idle", loop: "loop" } } : skinned(RF.model, "m4", skin), sockets: { muzzle: RF.muzzle } });
    m.rig = rig; m.clip = "idle"; m.vm = "tir";
    if (rig) { m.handId = m.gunId; m.rArmId = m.magId = null; }
    else {
      const L = { parent: m.gunId, audience: "local", scope: "session", interpolation: null, castShadow: false };
      m.rArmId = ctx.spawn({ ...L, feetPosition: RF.R, rotation: R_ARM.rot, model: R_ARM.model });
      m.handId = ctx.spawn({ ...L, feetPosition: RF.L, rotation: L_ARM.rot, model: L_ARM.model });
      m.magId = RF.magHidden ? null : ctx.spawn({ ...L, feetPosition: { x: 0, y: 0, z: 0 }, model: RF.mag });
    }
  }
}
// ТИР: the same spring the fight's rifle kicks on: back into the shoulder, muzzle up, a little to the side, settling in ~0.2 s
function tirRecoil(ctx, m, dt, now) {
  const gun = m.gunId && ctx.getObject(m.gunId); if (!gun) return;
  const RF = RIFLES.m4, H = RF.HIP; dt = Math.min(dt ?? 0.016, 0.05);
  const t = (now - (m.tirShotAt ?? -1e9)) / 70; // a shot's kick by its age, the same at any frame rate: up in 70 ms, settled by ~0.4 s
  const k = t >= 0 && t < 6 ? 0.75 * t * Math.exp(1 - t) : 0, br = Math.sin(now / 900) * 0.004, side = m.tirSide ?? 0;
  gun.feetPosition = { attach: "camera", x: H.x + k * side * 0.01, y: H.y + k * 0.03 + br + (m.mvpHid ? -4 : 0), depth: Math.max(0.065, H.depth - k * 0.22), fov: 52 };
  gun.rotation = { yaw: HIP_ROT.yaw - k * side * 6, pitch: HIP_ROT.pitch + k * 9 + br * 60, roll: HIP_ROT.roll - k * side * 5 };
}
function tirFree(ctx, m) {
  for (const id of m.tirWalls ?? []) if (ctx.getObject(id)) ctx.destroy(id);
  m.tirWalls = null;
}
function tirShot(ctx, input) {
  const s = ctx.self.state, now = ctx.now(), m = g(ctx);
  if (now < (m.tirNext ?? 0)) return; m.tirNext = now + 260;
  ctx.emit("playSound", { clip: GUN_SND.m4 ?? TIR_POP, position: ctx.self.feetPosition, volume: (GUN_VOL.m4 ?? 1) * 0.6, pitch: (GUN_PITCH.m4 ?? 1) * (0.97 + ctx.random() * 0.06), maxDistance: 60 });
  m.tirShotAt = now; m.tirSide = ctx.random() * 2 - 1;
  if (m.gunId) ctx.emit("fx", { position: ctx.self.feetPosition, attachTo: m.gunId, script: MUZZLE, params: { dir: { x: 0, y: 0, z: -1 } } }, { audience: { player: ctx.self.id } });
  ctx.emit("cameraPunch", { direction: { x: 0, y: 0.2, z: -1 }, intensity: 0.08 }, { audience: { player: ctx.self.id } });
  const ray = getInputRay(ctx, input); if (!ray) return;
  const hit = raycast(ctx, ray.origin, ray.direction, { distance: 20, ignoreEntities: [ctx.self.id], tags: ["tir-target"], ...{ ignoreEntities: [ctx.self.id, ...(m.tirWalls ?? []), ...(m.gunId ? [m.gunId] : [])] } });
  if (!hit) return;
  const t = ctx.getObject(hit.id); if (!t || now < (t.state.upAt ?? 0)) return;
  t.state.upAt = now + 1600; s.tir = { ...s.tir, n: (s.tir.n ?? 0) + 1 };
  animate(ctx, t, { "rotation.roll": [0, 85, 85, 85, 0] }, { duration: 1.6, easing: "easeOutQuad" });
  ctx.emit("playSound", { clip: SND.tick, position: hit.position, volume: 0.9, pitch: 1.3 }, { audience: { player: ctx.self.id } });
  ctx.emit("playSound", { clip: SND.impact, position: hit.position, volume: 0.35, pitch: 1.6 });
}
// ПРОБИТИЕ (creator's pick #20): how thick a wall each round goes through, m (her picks); the round keeps part of its punch
const PEN = { pm: 0.08, glock: 0.08, aps: 0.1, mp5: 0.1, bizon: 0.1, obrez: 0.05, saiga: 0.06, val: 0.18, m4: 0.22, ak74: 0.25, pkm: 0.35, svd: 0.35, mk14: 0.33, sniper: 0.45, ksvk: 0.6, m249: 0.3, mg3: 0.35, rpg7: 1, minigun: 0.3 };
const SPARK = `fx
pop spark burst=?low:8|16 life=.12..0.3 v=<%normal|0,1,0>*(2..5)+sdir()*3.5 size=.012..0.025 acc=grav()*.8 col=hdr(8,5,1.6)>hdr(3,1.2,.2) a=1>0 floor=bounce(.3) r=sprite(ember,add,velocity,.03)
pop flash burst=1 life=.05 size=.14 col=hdr(9,7,3) a=1>0 r=sprite(soft-disc,add)`;
const HELMET_SND = "cdn/moodboard-realistic-gritty/sfx-bullet-ricochet-off-steel-helmet-sharp-metal-ping.mp3";
const BLOOD = "cdn/decal-dark-red-blood-splatter-spray-on-wall.png";
const MUFFLED = "cdn/moodboard-realistic-gritty/sfx-gunshot-heard-through-concrete-wall-muffled-low-thump.mp3";
const ROOM_TAIL = "cdn/moodboard-realistic-gritty/sfx-gunshot-indoor-room-reverb-tail-hard-slap-echo.mp3";
// СЛЕДЫ ДО КОНЦА РАУНДА (#26): a mark stays until the round ends (2 min where a mode has no round clock)
const markLife = (ctx) => { const e = ctx.place.state?.roundEndsAt; return e ? Math.max(4, Math.min(240, (e - ctx.now()) / 1000 + 6)) : 120; };
// ЗВУК СКВОЗЬ СТЕНЫ (#14): who hears my gun through a wall; asked 3× a second, not per shot
function earsOf(ctx, m, at) {
  const now = ctx.now();
  if (m.ears && now < m.ears.until) return m.ears.walled;
  const walled = {};
  for (const p of ctx.place.players ?? []) {
    if (p.id === ctx.self.id || !p.feetPosition) continue;
    const to = { x: p.feetPosition.x - at.x, y: p.feetPosition.y + 1.5 - at.y, z: p.feetPosition.z - at.z }, d = Math.hypot(to.x, to.y, to.z);
    if (d < 2 || d > 350) continue;
    const h = raycast(ctx, at, { x: to.x / d, y: to.y / d, z: to.z / d }, { distance: d - 0.5, ignoreEntities: [ctx.self.id, p.id, ...(m.gunId ? [m.gunId] : [])], physicsOnly: true, bodies: "static" });
    if (h) walled[p.id] = 1;
  }
  m.ears = { until: now + 330, walled };
  return walled;
}
// ЭХО (#27): a roof over the shooter makes a room; looked up twice a second
function indoors(ctx, m, at) {
  const now = ctx.now();
  if (m.roofAt && now < m.roofAt) return m.roof;
  m.roofAt = now + 500; m.roof = !!raycast(ctx, at, { x: 0, y: 1, z: 0 }, { distance: 9, ignoreEntities: [ctx.self.id], physicsOnly: true, bodies: "static" });
  return m.roof;
}
function gunSound(ctx, s, m, at, sniper) {
  const sup = !!s.att?.[s.weapon]?.sup; // ГЛУШИТЕЛЬ: the ВАЛ's thump, heard 90 m, no echo
  const clip = sup ? GUN_SND.val : GUN_SND[s.weapon] ?? SND.shot, vol = sup ? 0.7 : GUN_VOL[s.weapon] ?? 1, pitch = (sup ? (s.weapon === "pm" || s.weapon === "glock" ? 1.15 : 0.95) : GUN_PITCH[s.weapon] ?? 1) * (0.97 + ctx.random() * 0.06), maxD = sup ? 90 : sniper ? 500 : 350;
  const many = (ctx.place.players?.length ?? 1) > 1;
  if (!many) ctx.emit("playSound", { clip, position: at, volume: vol, pitch, refDistance: 8, maxDistance: maxD });
  else {
    const walled = earsOf(ctx, m, at);
    ctx.emit("playSound", { clip, position: at, volume: vol, pitch, refDistance: 8, maxDistance: maxD }, { audience: { player: ctx.self.id } });
    for (const p of ctx.place.players) if (p.id !== ctx.self.id) ctx.emit("playSound", walled[p.id] ? { clip: MUFFLED, position: at, volume: vol * 0.75, pitch: pitch * 0.9, refDistance: 6, maxDistance: maxD * 0.6 } : { clip, position: at, volume: vol, pitch, refDistance: 8, maxDistance: maxD }, { audience: { player: p.id } });
  }
  if (!sup && now() >= (m.tailAt ?? 0)) { m.tailAt = now() + 350; const room = indoors(ctx, m, at);
    ctx.emit("playSound", room ? { clip: ROOM_TAIL, position: at, volume: Math.min(1, (GUN_TAIL[s.weapon] ?? 0.5) + 0.25), pitch: 0.95 + ctx.random() * 0.1, refDistance: 6, maxDistance: 120 } : { clip: SND.far, position: at, volume: GUN_TAIL[s.weapon] ?? 0.5, pitch: 0.9 + ctx.random() * 0.1, refDistance: 20, maxDistance: 600 }); }
  function now() { return ctx.now(); }
}
// ШЛЕМ (#16): the first head hit of a life rings off the helmet in sparks and knocks a shell flying
function helmetHit(ctx, t, at, dir) {
  ctx.emit("fx", { position: at, script: SPARK, params: { normal: { x: -dir.x, y: 0.4, z: -dir.z } } });
  ctx.emit("playSound", { clip: HELMET_SND, position: at, volume: 0.9, pitch: 0.95 + ctx.random() * 0.1, refDistance: 6, maxDistance: 80 });
  const life = t.state.deaths ?? 0;
  if (t.state.lid === life) return;
  t.state.lid = life; if (t.state.helmet) t.state.helmet = false;
  const team = t.state.team === "red" ? "red" : "blue";
  const id = ctx.spawn({ feetPosition: { x: at.x, y: at.y + 0.05, z: at.z }, rotation: { yaw: ctx.random() * 360, pitch: 0, roll: 0 }, lifetime: 15, tags: ["lid"],
    primitive: { kind: "scripted", script: "scripts/gen/soldier.js", params: { part: "helmet", team } }, physics: { body: "dynamic", collider: "sphere", mass: 1.2, friction: 0.6, restitution: 0.35 } });
  ctx.emit("impulse", { target: id, impulse: { x: dir.x * 4, y: 3.2, z: dir.z * 4 }, angularImpulse: { x: (ctx.random() - 0.5) * 0.6, y: (ctx.random() - 0.5) * 0.6, z: (ctx.random() - 0.5) * 0.6 } });
}
function strike(ctx, s, m, W, ray, dir, ign, sniper, now, first, pass = null) {
  let org = pass?.from ?? ray.origin, reach = W.range - (pass?.gone ?? 0), gunAt = null;
  // ИЗ СТВОЛА (creator 2026-12-01 «чтобы пули летели от оружия, а не от камеры»): over the shoulder the camera only finds the aim point;
  // the bullet leaves the soldier's muzzle (chest height, 0.7 m ahead, on his right, sliding with the lean) and flies to it
  if (!pass && s.tpv && !s.scoped) {
    // a shotgun's pellets reuse the first pellet's aim distance: one aim ray a shot, not nine
    const aim = first || m.aimL == null ? raycast(ctx, org, dir, { distance: reach, ignoreEntities: ign }) : null, aL = first || m.aimL == null ? (aim ? aim.distance ?? Math.hypot(aim.position.x - org.x, aim.position.y - org.y, aim.position.z - org.z) : reach) : m.aimL; if (first) m.aimL = aL;
    const P = aim ? aim.position : { x: org.x + dir.x * aL, y: org.y + dir.y * aL, z: org.z + dir.z * aL };
    const f = Math.hypot(dir.x, dir.z) || 1, fx = dir.x / f, fz = dir.z / f, side = 0.2 + (s.lean ?? 0) * 0.35, fp = ctx.self.feetPosition;
    gunAt = { x: fp.x + fx * 0.7 - fz * side, y: fp.y + (s.prone ? 0.3 : s.crouch ? 1.0 : 1.4), z: fp.z + fz * 0.7 + fx * side };
    const d = { x: P.x - gunAt.x, y: P.y - gunAt.y, z: P.z - gunAt.z }, L = Math.hypot(d.x, d.y, d.z);
    if (L > 1.2) { dir = { x: d.x / L, y: d.y / L, z: d.z / L }; org = gunAt; reach = Math.min(reach, L + 60); } else gunAt = null;
  }
  const hit = raycast(ctx, org, dir, { distance: reach, ignoreEntities: ign });
  const end = hit ? hit.position : { x: org.x + dir.x * reach, y: org.y + dir.y * reach, z: org.z + dir.z * reach };
  if (!pass) {
    const mz = m.gunId ? ctx.getObjectSocket(m.gunId, "muzzle") : null;
    const from = gunAt ?? mz?.position ?? { x: ray.origin.x + dir.x * 0.6, y: ray.origin.y - 0.15, z: ray.origin.z + dir.z * 0.6 };
    if (first) if (m.gunId && !s.scoped) ctx.emit("fx", { position: from, attachTo: m.gunId, script: MUZZLE, params: { dir } }, { audience: { player: ctx.self.id } });
    const far = { x: ctx.self.feetPosition.x + dir.x * 0.7, y: ctx.self.feetPosition.y + 1.45, z: ctx.self.feetPosition.z + dir.z * 0.7 };
    if (first) if ((ctx.place.players?.length ?? 1) > 1 && !s.att?.[s.weapon]?.sup) ctx.emit("fx", { position: far, script: MUZZLE, params: { dir } }, { audience: { nearby: far, radius: 150 } }); // others' view of my muzzle: nobody else, no emit
    const dist = Math.hypot(end.x - from.x, end.y - from.y, end.z - from.z);
    if (first ? (m.trN = (m.trN ?? 0) + 1) % 2 === 1 || W.pellets > 1 || sniper : ctx.random() < 0.3) ctx.emit("fx", { position: from, script: TRACER, params: { dir, life: Math.max(0.02, dist / 420) } }); // pellets: ~3 tracers a blast, not 9
    if (first) ctx.emit("cameraPunch", { direction: { x: 0, y: 0.3, z: -1 }, intensity: (m.ads > 0.5 ? 0.12 : 0.22) * (sniper ? 2.2 : 1) }, { audience: { player: ctx.self.id } });
    if (first) gunSound(ctx, s, m, ray.origin, sniper);
    if (first) if (s.mag === 0) startReload(ctx);
  }
  if (hit?.id && onRangeP(ctx)) { const pk = ctx.getObject(hit.id); if (pk?.tags?.includes("range-pick") && pk.state?.w && ORDER.includes(pk.state.w)) { // ОРУЖЕЙНОЕ ТАБЛО: a shot on an icon puts that gun in the hands
    const w = pk.state.w; s.rangeOwned = [...new Set([...(s.rangeOwned ?? ["m4"]), w])];
    if (!s.ammo) fullAmmo(s); stashAmmo(s); { const W2 = stats({ ...s, weapon: w }); s.ammo = { ...s.ammo, [w]: { mag: W2.mag, reserve: W2.reserve } }; }
    if (w !== s.weapon) { m.swapPend = { w, at: now + SWAP_MID }; m.swapAt = now; m.nextShotAt = now + SWAP_MS; reachAnim(ctx, now); s.reloading = false; m.adsOn = false; s.ads = false; }
    ctx.emit("flash", { target: pk.id, color: "#ffd27a", duration: 0.35 }, { audience: { player: ctx.self.id } }); ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-metal-panel-button-press-click.mp3", volume: 0.9 }, { audience: { player: ctx.self.id } });
    return; } }
  if (s.weapon === "rpg7" && first) { rpgBlast(ctx, end, W.dmg); return; } // РПГ: the rocket bursts where the line ends, hit or not
  if (!hit) return;
  const mul = pass?.mul ?? 1;
  const t = hit.id ? ctx.getObject(hit.id) : null;
  if (isBoss(t)) { bossHit(ctx, t, hit.position, dir, Math.round(W.dmg * mul), hit.position.y - t.feetPosition.y > WEAK_Y); s.hm = now; return; } // РОБОТ-СКОРПИОН: armour sparks, the sting ×2
  const soldier = t && (t.tags?.includes("bot") || t.tags?.includes("player") || t.tags?.includes("cbot")) && !t.state.dead;
  if (soldier) {
    if ((t.state.hp ?? 100) <= 0) return; // a pellet after the kill
    const rel = hit.position.y - t.feetPosition.y;
    if (t.state.crouch && rel > 1.25) { ctx.emit("fx", { position: hit.position, script: DUST, params: { normal: hit.normal ?? { x: 0, y: 1, z: 0 } } }); return; }
    if (t.state.team === s.team && !ctx.place.state?.adminFF) return; // no friendly fire (an admin can switch it on)
    const head = rel > 1.3 /* creator 2026-12-05 «хит боксы под модельку»: every fighter is the blocky R6 now, 1.66 m, the head block starts at ~1.3 m */, dmg = Math.round((head ? W.headDmg : W.dmg) * mul * (Date.now() < (s.adminDmg ?? 0) ? 2 : 1) * (s.att?.[s.weapon]?.sup ? 0.9 : 1));
    if (head) helmetHit(ctx, t, hit.position, dir);
    const was = t.state.hp ?? 100; t.state.hp = was; hurt(t, dmg, head, sniper ? 0.35 : 0);
    const kill = t.state.hp <= 0;
    if (kill && kit(ctx)) pay(s, SHOP.killReward);
    if (kill && t.tags?.includes("player")) honorKill(ctx); // НАГРАДЫ ЗА ЧЕСТЬ: настоящий игрок в рейде = 100–300 очков
    if (kill && t.tags?.includes("player")) ctx.sql`INSERT INTO kills (at, killer, victim, w, place) VALUES (${new Date().toISOString()}, ${ctx.self.displayName ?? "Игрок"}, ${t.displayName ?? "Игрок"}, ${s.weapon ?? ""}, ${String(ctx.place.mintedFrom ?? ctx.place.id ?? "")})`.catch(() => {}); // ЖУРНАЛ УБИЙСТВ
    if (kill && ctx.place.state?.bounty?.id === t.id) { const b = ctx.place.state.bounty; ctx.place.state.bounty = null; mrGift(ctx, { n: b.n }); ctx.world.state.adminBountyDone = { by: ctx.self.displayName ?? "Игрок", who: b.name, n: b.n, at: Date.now() }; } // РАЗЫСКИВАЕТСЯ: the reward goes to the shooter
    t.state.hitAt = now; t.state.hitDmg = Math.max(0, Math.round(was - Math.max(0, t.state.hp))); // the bar flinches by this much on their screen
    t.state.hitFrom = { x: ctx.self.feetPosition.x, z: ctx.self.feetPosition.z }; t.state.hitPow = pushOf(dmg);
    t.state.lastBy = { id: ctx.self.id, name: ctx.self.displayName ?? "Игрок", team: s.team, head, w: s.weapon ?? "m4", ns: sniper && !s.scoped, air: !ctx.self.grounded, wall: !!pass }; // air: the shooter was mid-jump (wings in the feed) // wall: through a wall // килфид: what killed and how (noscope = the sniper fired without the scope)
    s.hm = now; if (kill) { s.km = now; s.kills = (s.kills ?? 0) + 1; if (!String(ctx.place.mintedFrom ?? ctx.place.id ?? "").startsWith("range")) m.wkK = (m.wkK ?? 0) + 1; s.streak = (s.streak ?? 0) + 1; /* drones removed (creator 2026-12-01: «Убери дроны из игры») */ ggUp(ctx); gainXp(ctx, XP.kill + (head ? XP.head : 0), head ? "в голову" : "убийство"); daily(ctx, "kill"); if (head) daily(ctx, "head"); if (!ctx.self.grounded) daily(ctx, "air"); if (s.weapon === "pm" || s.weapon === "glock") daily(ctx, "pistol"); if (sniper) daily(ctx, "sniper"); }
    ctx.emit("fx", { position: hit.position, script: STRIKE, params: { normal: { x: -dir.x, y: -dir.y, z: -dir.z } } });
    ctx.emit("squash", { target: t.id, axis: "y", intensity: 0.06, duration: 0.12 });
    ctx.emit("playSound", { clip: SND.tick, position: ray.origin, volume: kill ? 0.9 : 0.55, pitch: head || kill ? 1.25 : 1 }, { audience: { player: ctx.self.id } });
    ctx.emit("playSound", { clip: SND.flesh, position: hit.position, volume: 0.6 });
    ctx.emit("hitstop", { duration: kill ? 0.05 : 0.02 }, { audience: { player: ctx.self.id } });
    // КРОВЬ НА СТЕНЕ (#26): what's behind the body within 2.5 m takes the spray, until the round ends
    if (first && (head || kill || ctx.random() < 0.5)) { const wall = raycast(ctx, hit.position, dir, { distance: 2.5, ignoreEntities: [...ign, t.id], physicsOnly: true, bodies: "static" }); if (wall) ctx.emit("decal", { position: wall.position, normal: wall.normal ?? { x: -dir.x, y: 0, z: -dir.z }, texture: BLOOD, size: head ? 0.75 : 0.5, lifetime: markLife(ctx) }); }
  } else {
    const n = hit.normal ?? { x: 0, y: 1, z: 0 };
    if (t && hitCover(ctx, t, W.dmg * mul, hit.position, n)) { ctx.emit("playSound", { clip: SND.impact, position: hit.position, volume: 0.4, pitch: 0.7 }); return; } // РАЗРУШАЕМЫЕ МЕШКИ
    if (t && t.physics?.body === "dynamic") { const k = pushOf(W.dmg * mul) * 0.25; ctx.emit("impulse", { target: t.id, impulse: { x: dir.x * k, y: dir.y * k + k * 0.15, z: dir.z * k }, position: hit.position }); } // her pick: a quarter of a body's push
    m.holes = (m.holes ?? 0) + 1; const ultra = (ctx.device?.quality ?? ctx.quality) === "ultra"; if (ultra || m.holes % 2 || pass) ctx.emit("decal", { position: hit.position, normal: n, texture: "cdn/decal-bullet-hole-concrete.png", size: 0.11, lifetime: markLife(ctx) }); // marks stay till the round ends (creator #26); ultra: every hole, else every other
    ctx.emit("fx", { position: hit.position, script: DUST, params: { normal: n } });
    ctx.emit("playSound", { clip: SND.impact, position: hit.position, volume: 0.45, pitch: 0.9 + ctx.random() * 0.2 });
    // ПРОБИТИЕ: a thin wall lets the round through, weaker; one wall (the КСВК: two)
    const lim = PEN[s.weapon] ?? 0.15, n0 = pass?.n ?? 0;
    if (t && t.physics && n0 < (s.weapon === "ksvk" ? 2 : 1)) {
      const L = lim + 0.02, back = raycast(ctx, { x: hit.position.x + dir.x * L, y: hit.position.y + dir.y * L, z: hit.position.z + dir.z * L }, { x: -dir.x, y: -dir.y, z: -dir.z }, { distance: L, ignoreEntities: ign, physicsOnly: true });
      const thick = back ? L - back.distance : Infinity;
      if (back && back.distance > 0.004 && thick <= lim) {
        const out = back.position;
        ctx.emit("fx", { position: out, script: DUST, params: { normal: dir } });
        ctx.emit("decal", { position: out, normal: back.normal ?? dir, texture: "cdn/decal-bullet-hole-concrete.png", size: 0.13, lifetime: markLife(ctx) });
        const go = { x: out.x + dir.x * 0.01, y: out.y + dir.y * 0.01, z: out.z + dir.z * 0.01 };
        strike(ctx, s, m, W, ray, dir, ign, sniper, now, false, { from: go, mul: mul * Math.max(0.3, 0.75 - (thick / lim) * 0.35), n: n0 + 1, gone: (pass?.gone ?? 0) + Math.hypot(go.x - org.x, go.y - org.y, go.z - org.z) });
      }
    }
  }
}
// ЛУЖИ (perf 2026-12-02): the ten glassy see-through puddles in the metro cost ~8 ms of a weak tablet's GPU a frame (measured:
// 43 -> 35 ms with them hidden). On low and medium this screen hides them and lays matte stand-ins in the same shape; high and ultra keep the originals.
const PUDDLES = [0, 1, 2, 3, 4].flatMap((i) => [`lobby-puddle${i}`, `lobby-puddle${i}b`]);
function lobbyPuddles(ctx, m) {
  const q = inLobby(ctx) ? (ctx.device?.quality ?? ctx.quality ?? "high") : null, cheap = q === "low" || q === "medium";
  if (m.pudCheap === cheap) return; // rebuilt only when the screen's quality changes: the stand-ins are local and live with this session
  for (const id of m.pudIds ?? []) if (ctx.getObject(id)) ctx.destroy(id);
  m.pudIds = []; m.pudCheap = cheap;
  const hid = (ctx.self.hidden ?? []).filter((h) => !PUDDLES.includes(h));
  if (!cheap) { ctx.self.hidden = hid; return; }
  for (const id of PUDDLES) {
    const o = ctx.place.objects[id]; if (!o?.primitive) continue;
    m.pudIds.push(ctx.spawn({ audience: "local", scope: "session", interpolation: null, castShadow: false, feetPosition: o.feetPosition, rotation: o.rotation, scale: o.scale,
      primitive: o.primitive, material: { color: "oklch(0.2 0.015 225)", emissive: "oklch(0.3 0.03 215)", emissiveIntensity: 0.1, roughness: 0.12, metalness: 0.2 } }));
  }
  ctx.self.hidden = [...hid, ...PUDDLES];
}
// РЕЖИМ ПОЗЫ (creator 2026-12-05 «режим моделирования, чтобы я сам мог поставить в нужную позу персонажа и результат отправить тебе»): the creator's own bone angles laid over the clip, a look-around camera, and a send that hands the pose to Savi
const POSE_MODELS = { spetsnaz: SPETSNAZ, cz: { id: CZ, forward: "+z" } }; // РЕЖИМ ПОЗЫ: the fighter models the creator can pick
const POSE_CAM = { front: { x: 0, y: 1.5, z: -2.8 }, right: { x: 2.8, y: 1.5, z: 0 }, left: { x: -2.8, y: 1.5, z: 0 }, top: { x: 0.4, y: 3.6, z: -1.2 } };
function poseQmul(a, b) { return { x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z }; }
function poseQrot(q, v) { const r = poseQmul(poseQmul(q, { x: v.x, y: v.y, z: v.z, w: 0 }), { x: -q.x, y: -q.y, z: -q.z, w: q.w }); return { x: r.x, y: r.y, z: r.z }; }
function poseEuler(p, y, r) { const h = Math.PI / 360, X = { x: Math.sin(p * h), y: 0, z: 0, w: Math.cos(p * h) }, Y = { x: 0, y: Math.sin(y * h), z: 0, w: Math.cos(y * h) }, Z = { x: 0, y: 0, z: Math.sin(r * h), w: Math.cos(r * h) }; return poseQmul(poseQmul(Y, X), Z); }
function poseLook(me, yaw, pitch) { try { const c = me.camera; if (c?.rotation) c.rotation = { ...c.rotation, yaw, pitch }; } catch (e) {} }
// creator 2026-12-08 «положения рук и оружия минигана должно было применяться только на миниган, не другие оружия»: the pose editor kept one
// tweak per clip, so the minigun's arms and gun came up on every rifle opened on the same idle. Now a tweak belongs to its gun and clip, and a
// gun with nothing of its own opens on its sent pose (data/baked-poses.js) or clean.
function poseBodyKey(ctx) { const pm = ctx.self.state.poseModel; return pm === "cz" ? "cz" : pm === "heavy" ? "heavy" : pm === "spetsnaz" ? "spetsnaz" : bodyKey({ model: playerBody(ctx) }); }
function poseKey(w, clip) { return (w || "_") + "|" + (clip || "_"); }
function poseFor(sets, w, clip, body) {
  const own = sets?.[poseKey(w, clip)]; if (own) return own;
  if (BAKED_BODY[w] && body && BAKED_BODY[w] !== body) return {};
  const st = Object.keys(SP).find((k) => SP[k] === clip) ?? (clip ? null : "idle"), b = st && BAKED_POSES[w]?.[st];
  return b ? JSON.parse(JSON.stringify(b)) : {};
}
function poseOverlay(ctx) {
  const s = ctx.self.state, m = ctx.self.session, F = (ctx.self.session.fps ??= {});
  if (s.poseMode && (s.poseW ?? null) !== (s.weapon ?? null)) { const sets = { ...(s.poseSets ?? {}) }; sets[poseKey(s.poseW, s.poseClip)] = s.pose ?? {}; s.poseSets = sets; s.poseW = s.weapon ?? null; s.pose = poseFor(sets, s.weapon, s.poseClip, poseBodyKey(ctx)); m.poseGunKey = null; } // a gun swapped inside the editor takes its own tweak // F: the stance's own notes (session.fps); creator 2026-12-07 «после выхода анимации остаются поломаными»: the resets used to land on session, the stance never saw them
  if (!s.poseMode && s.pose && !m.poseWiped) { m.poseOn = true; m.poseWiped = true; } // a body that left the mode before this fix still wore its tweaks: wiped once
  if (s.poseMode) m.poseWiped = false;
  if (!s.poseMode) { if (m.poseOn) { m.poseOn = false; /* creator 2026-12-05 «всё ище в присяде даже стоя»: the mode's bone tweaks were left on the body after it closed */ { const B = { ...(ctx.self.bones ?? {}) }; for (const k of new Set([...Object.keys(s.pose ?? {}), ...Object.keys(m.poseTouched ?? {}), ...Object.values(s.poseSets ?? {}).flatMap((o) => Object.keys(o ?? {}))])) { if (k === "Gun" || !B[k]) continue; const { pitch, yaw, roll, x, y, z, ...rest } = B[k]; B[k] = rest; } ctx.self.bones = B; F.lhKey = null; F.bakedBones = null; F.bakedGun = null; F.bk = null; } if (m.poseClipOn) { m.poseClipOn = false; ctx.self.anim.pose = null; } { const A = ctx.self.anim; for (const [k, w] of Object.entries(m.poseMuted ?? {})) if (A[k]) A[k] = { ...A[k], weight: w }; m.poseMuted = null; m.poseTouched = null; } /* creator 2026-12-07 «после выхода анимации остаются поломанными»: the channels the mode muted get their weight back */ m.poseKey = null; m.poseGunKey = null; F.gripKey = null; F.holdPosed = null; F.spBase = null; F.lhKey = null; F.lookShown = null; F.spProne = null; F.spTransUntil = null; F.holsterArms = null; F.tpWeapon = null; } return; } // a fresh stance: bones, clips, grip and gun model rebuilt as on arrival
  m.poseOn = true;
  { const A = ctx.self.anim, want = s.poseClip || null; // the picked clip plays alone on its own channel; the others rest at weight 0 until the mode ends
    if (want) { if (A.pose?.clip !== want) A.pose = { clip: want, loop: "loop", weight: 1, blendIn: 0.15 }; for (const k of Object.keys(A ?? {})) if (k !== "pose" && A[k] && (A[k].weight ?? 1) > 0) { (m.poseMuted ??= {})[k] ??= A[k].weight ?? 1; A[k] = { ...A[k], weight: 0 }; } m.poseClipOn = true; }
    else if (m.poseClipOn) { m.poseClipOn = false; A.pose = null; F.spBase = null; F.holdPosed = null; F.gripKey = null; F.lhKey = null; for (const [k, w] of Object.entries(m.poseMuted ?? {})) if (A[k]) A[k] = { ...A[k], weight: w }; m.poseMuted = null; } }
  { const y = s.poseYaw ?? 0; if (Math.abs(((ctx.self.rotation?.yaw ?? 0) - y + 540) % 360 - 180) > 0.3) ctx.self.rotation = { yaw: y }; // he faces one way; the camera alone moves
    const v = ctx.self.velocity ?? {}; if (Math.hypot(v.x ?? 0, v.z ?? 0) > 0.05) ctx.self.velocity = { x: 0, y: v.y ?? 0, z: 0 }; }
  const P = s.pose ?? {}, B0 = ctx.self.bones ?? {};
  { const g = P.Gun ?? {}, tg = ctx.getObject(ctx.self.id + "/gun"), key = JSON.stringify(g) + "|" + s.weapon + "|" + F.gripKey; // ОРУЖИЕ: moved along its own axes (x right, y up, -z muzzle) and turned about them
    if (tg && key !== m.poseGunKey) { m.poseGunKey = key; const G = !PISTOLS.has(s.weapon) ? longInHand(s.weapon) : handGrip(s.weapon), Q = G.rotation, d = poseQrot(Q, { x: (g.x ?? 0) / 100, y: (g.y ?? 0) / 100, z: -(g.z ?? 0) / 100 });
      tg.attachment = G.attachment; tg.feetPosition = { x: G.feetPosition.x + d.x, y: G.feetPosition.y + d.y, z: G.feetPosition.z + d.z }; tg.rotation = poseQmul(Q, poseEuler(g.pitch ?? 0, g.yaw ?? 0, g.roll ?? 0)); } }
  let diff = false; const B = { ...B0 };
  for (const k of Object.keys(m.poseTouched ?? {})) if (!(k in P) && B[k]) { const { pitch, yaw, roll, x, y, z, ...rest } = B[k]; B[k] = rest; delete m.poseTouched[k]; diff = true; } // a clip switch drops the last clip's tweaks
  for (const [k, v] of Object.entries(P)) { if (k === "Gun") continue; (m.poseTouched ??= {})[k] = 1; const cur = B0[k] ?? {}; const want = { pitch: v.pitch ?? 0, yaw: v.yaw ?? 0, roll: v.roll ?? 0, x: (v.x ?? 0) / 100, y: (v.y ?? 0) / 100, z: -(v.z ?? 0) / 100 }; /* сдвиг в см: вправо, вверх, вперёд */ for (const a in want) if ((cur[a] ?? 0) !== want[a]) diff = true; B[k] = { ...cur, ...want }; }
  if (diff) ctx.self.bones = B;
}
function bodyKey(self) { const md = self?.model, id = typeof md === "string" ? md : md?.id; return id === CZ ? "cz" : id === HEAVY ? "heavy" : id === SPETSNAZ ? "spetsnaz" : "other"; }
function bakedPoseOf(s, m, self) { const k = m.spRel ? (s.prone ? "proneReload" : null) : m.spBase; if (BAKED_BODY[s.weapon] && self && BAKED_BODY[s.weapon] !== bodyKey(self)) return null; return !s.poseMode && !s.holstered && !s.dead && m.holdPosed && k ? BAKED_POSES[s.weapon]?.[k] ?? null : null; } // creator 2026-12-05: a prone reload wears its own sent pose
// creator 2026-12-07 «перепиши код всех анимаций, которые я скидывал, чтобы они не багались»: the sent poses used to snap on and off
// in one frame whenever the stance changed (stand → walk → crouch → crawl), and the rifle jumped with them. Now every bone tweak and the gun's
// offset ease toward the pose of the stance being played (or back to none) over ~0.2 s, the same time the stance clips blend in.
const BAKE_AX = ["pitch", "yaw", "roll", "x", "y", "z"], BAKE_RATE = 12; // her pick: 1/12 s time constant ≈ the clips' 0.2 s blend
function bakeWant(v) { return v ? { pitch: v.pitch ?? 0, yaw: v.yaw ?? 0, roll: v.roll ?? 0, x: (v.x ?? 0) / 100, y: (v.y ?? 0) / 100, z: -(v.z ?? 0) / 100 } : { pitch: 0, yaw: 0, roll: 0, x: 0, y: 0, z: 0 }; }
function bakeStep(cur, want, k) { let moved = false; const o = {}; for (const a of BAKE_AX) { const c = cur[a] ?? 0, w = want[a], eps = a.length === 1 ? 0.0005 : 0.05, n = Math.abs(w - c) < eps ? w : c + (w - c) * k; if (n !== c) moved = true; o[a] = n; } return { o, moved }; }
function bakeZero(v) { return BAKE_AX.every((a) => !v[a]); }
// creator 2026-12-08 «положения рук и оружия минигана должно было применяться только на миниган»: the bunker and the pose editor dropped the
// overlay's memory but left its bends on the body, so the minigun's arms rode every gun after it. Now the bends go with the memory.
function bakedClear(ctx, m) {
  const bk = m.bk; m.bk = null; m.bakedGun = null; if (!bk) return;
  const B0 = ctx.self.bones ?? {}; let B = null;
  for (const name of Object.keys(bk.bones ?? {})) { if (!B0[name]) continue; B ??= { ...B0 }; const { pitch, yaw, roll, x, y, z, ...rest } = B0[name]; B[name] = rest; }
  if (B) ctx.self.bones = B;
}
function bakedOverlay(ctx, dt = 1 / 30) { // the creator's sent poses (data/baked-poses.js) over the stance clip in normal play
  const s = ctx.self.state, m = (ctx.self.session.fps ??= {}); // the stance's own notes (holdPosed, spBase, gripKey) live in session.fps
  if (s.poseMode) { bakedClear(ctx, m); return; } // the pose editor owns the bones while it is open
  if (isHub(ctx)) { bakedClear(ctx, m); return; } // creator 2026-12-07 «руки пофиксь в главном меню»: the bunker holds its own chest grip; easing out of a raid pose here stole the rifle into the right hand while both hands reached for it, so it sank to the hip
  const P = bakedPoseOf(s, m, ctx.self), bk = (m.bk ??= { bones: {}, gun: bakeWant(null), weapon: s.weapon });
  const k = 1 - Math.exp(-BAKE_RATE * Math.min(0.1, dt));
  if (bk.weapon !== s.weapon) { bk.weapon = s.weapon; bk.gun = bakeWant(null); m.bakedGun = null; } // another gun in the hand starts from its own grip
  // bones: every bone the target pose bends or the last one still bends eases toward its target (none = 0)
  const B0 = ctx.self.bones ?? {}; let B = null;
  for (const name of new Set([...Object.keys(bk.bones), ...Object.keys(P ?? {}).filter((n) => n !== "Gun")])) {
    const { o, moved } = bakeStep(bk.bones[name] ?? bakeWant(null), bakeWant(P?.[name]), k);
    const done = !P?.[name] && bakeZero(o);
    if (!moved && !done && B0[name] && BAKE_AX.every((a) => (B0[name][a] ?? 0) === o[a])) continue;
    B ??= { ...B0 };
    if (done) { const { pitch, yaw, roll, x, y, z, ...rest } = B[name] ?? {}; B[name] = rest; delete bk.bones[name]; }
    else { B[name] = { ...(B[name] ?? {}), ...o }; bk.bones[name] = o; }
  }
  if (B) ctx.self.bones = B;
  // the gun: its offset along its own axes eases too; the plain grip (updateCore) stays the base it is measured from
  const tg = ctx.getObject(ctx.self.id + "/gun"); if (!tg || PISTOLS.has(s.weapon)) return;
  const { o: g, moved } = bakeStep(bk.gun, bakeWant(P?.Gun ? { ...P.Gun, pitch: P.Gun.pitch, yaw: P.Gun.yaw, roll: P.Gun.roll } : null), k); bk.gun = g;
  const key = s.weapon + "|" + m.gripKey + "|" + BAKE_AX.map((a) => g[a].toFixed(4)).join(",");
  if (key === m.bakedGun) return; m.bakedGun = key;
  if (bakeZero(g) && !moved) return; // nothing bent: updateCore's plain grip stands untouched
  const G = longInHand(s.weapon), Q = G.rotation, d = poseQrot(Q, { x: g.x, y: g.y, z: g.z });
  tg.attachment = G.attachment; tg.feetPosition = { x: G.feetPosition.x + d.x, y: G.feetPosition.y + d.y, z: G.feetPosition.z + d.z }; tg.rotation = poseQmul(Q, poseEuler(g.pitch, g.yaw, g.roll));
}
const FILM_UNTIL = Date.parse("2026-12-08T05:10:00Z");
function filmStage(ctx, s) { const sn = ctx.self.session; if (sn.filmUid === undefined) { const me = (ctx.place.players ?? []).find((p) => p.id === ctx.self.id); if (!me) return; sn.filmUid = me.userId !== "pa_9de45b835f50d39793df38dc9b01b2e4" && !s.isAdmin; } if (!sn.filmUid) return;
  sn.filmChk = true; if (s.dmgX !== 5) s.dmgX = 5;
  if (s.mr?.kit && (s.mr.kit.armor !== 6 || s.mr.kit.helmet !== 6)) s.mr = { ...s.mr, kit: { ...s.mr.kit, armor: 6, helmet: 6, skin: {} } };
  if (s.mrArmor && s.mrArmor.lvl !== 6) s.mrArmor = { lvl: 6, dur: 350 }; if (s.mrHelmet && s.mrHelmet.lvl !== 6) s.mrHelmet = { lvl: 6, dur: s.mrHelmet.dur };
  if (!s.dead && s.weapon && s.mag < stats(s).mag * 0.3 && !s.reloading) { s.mag = stats(s).mag; } }
export function update(ctx, dt) { updateCore(ctx, dt); poseOverlay(ctx); bakedOverlay(ctx, dt); }
function updateCore(ctx, dt) {
  const s = ctx.self.state, m = g(ctx), now = ctx.now(), P = ctx.place.state;
  if (!ctx.self.isLocal) return;
  if (s.dmgX && s.dmgX !== 1 && !ctx.self.session.filmChk) { ctx.self.session.filmChk = true; const me = (ctx.place.players ?? []).find((p) => p.id === ctx.self.id); if (me && me.userId !== "pa_9de45b835f50d39793df38dc9b01b2e4" && !s.isAdmin) s.dmgX = 1; } // СЪЁМКА 2026-12-07: a copy of the creator's save (the film's nameless player) leaves the ×999 behind
  if (Date.now() < FILM_UNTIL) filmStage(ctx, s); // СЪЁМКА БОЯ 2026-12-08 (creator «выдай даже х5 урона и патронов больше… надень 6 уровня»): the film's nameless copy only, gone after the take
  if (now >= (m.twinChk ?? 0)) { m.twinChk = now + 150; const tw = ctx.getObject("creator-twin"); // ДВОЙНИК (creator 2026-12-05): his own machine hands the mirror twin the gun he really holds
    if (tw && tw.state?.owner === ctx.self.userId) { const gn = ctx.getObject(ctx.self.id + "/gun"), tg = ctx.getObject("creator-twin/gun");
      if (tg) { const gk = gn ? JSON.stringify([gn.model, gn.attachment, gn.feetPosition, gn.rotation, gn.visible]) : "none";
        if (m.twinGun !== gk) { m.twinGun = gk; if (!gn) tg.visible = false; else { tg.model = gn.model; tg.attachment = gn.attachment; tg.feetPosition = gn.feetPosition; tg.rotation = gn.rotation; tg.visible = gn.visible !== false; } } } } }
  if (m.recP || m.recY || m.climb || m.climbX) { const R = s.rk ?? [0, 0, 0, 0]; s.rk = [R[0] + (m.recP || 0), R[1] + (m.recY || 0), R[2] + (m.climb || 0), R[3] + (m.climbX || 0)]; m.recP = m.recY = m.climb = m.climbX = 0; } // recoil to the camera: running sums on the body's state (the camera can't read this body's session)
  if (s.summon) { // АДМИН: the creator pulled this player to them
    const sm = s.summon; s.summon = null;
    if (Date.now() - (sm.at ?? 0) < 60000) {
      if (sm.place === String(ctx.self.place ?? ctx.place.id)) { ctx.self.feetPosition = { x: sm.x, y: sm.y, z: sm.z }; ctx.self.velocity = { x: 0, y: 0, z: 0 }; }
      else { s.travelAt = ctx.now(); s.summonTo = { x: sm.x, y: sm.y, z: sm.z, place: sm.place }; ctx.cross(ctx.self, "+" + sm.place); }
    }
  }
  { const a = ctx.world.state?.adminAnn; if (a?.custom && a.at !== m.annSeen && Date.now() - a.at < 8000) { m.annSeen = a.at; ctx.job("chat:history", { scope: "say" }, "onAnnHist", { by: a.by, at: a.at }); } } // СВОЁ ОБЪЯВЛЕНИЕ
  if (s.adminCmd) { const c = s.adminCmd; s.adminCmd = null; if (Date.now() - (c.at ?? 0) < 60000) adminApply(ctx, c); } // АДМИН: a press aimed at this player
  { const inv = !!s.adminInvis && isAdminEmail(ctx); if ((ctx.self.visible !== false) === inv) ctx.self.visible = !inv; } // НЕВИДИМКА: the whole body and all it wears
  skyApply(ctx, m); adminFxTick(ctx, m);
  if (s.adminWatch) { const w = (ctx.world.players ?? []).find((p) => p.userId === s.adminWatch); if (w && String(w.place ?? "") === String(ctx.self.place ?? ctx.place.id)) { if (m.watchId !== w.id) { m.watchId = w.id; ctx.view.camera = { parent: w.id, eye: { x: 0.6, y: 2.4, z: 3.6 }, aim: w.id, fov: 70 }; } } else if (w && w.place && !m.watchGo) { m.watchGo = true; s.travelAt = ctx.now(); ctx.cross(ctx.self, "+" + w.place); } else if (!w) { s.adminWatch = null; ctx.view.camera = null; m.watchId = null; } } else if (m.watchId) { m.watchId = null; m.watchGo = false; ctx.view.camera = null; } // СЛЕЖКА: the camera rides behind the watched player
  miniTick(ctx, s, m);
  if (onRangeP(ctx)) { if (!s.dead && !(s.rangeOwned ?? ["m4"]).includes(s.weapon)) { s.weapon = "m4"; s.mag = stats(s).mag; s.reserve = stats(s).reserve; s.reloading = false; } } else if (s.rangeOwned) s.rangeOwned = null; // СТРЕЛЬБИЩЕ: each visit starts with the M4 alone
  if (P.adminOnly === "sniper" && !inLobby(ctx) && !isHub(ctx) && !s.dead && s.weapon !== "sniper") { s.weapon = "sniper"; s.mag = stats(s).mag; s.reserve = stats(s).reserve; s.reloading = false; } // РАУНД СНАЙПЕРОК
  { const E = ctx.world.state?.adminAnnEvery; if (E && E.by === uidOf(ctx) && Date.now() >= E.next && ANN[E.i]) { ctx.world.state.adminAnnEvery = { ...E, next: Date.now() + E.mins * 60000 }; ctx.world.state.adminAnn = { i: E.i, at: Date.now() }; } } // ОБЪЯВЛЕНИЕ ПО РАСПИСАНИЮ: rings from the admin who set it while they play
  if (Date.now() < (P.adminRad?.until ?? 0) && !s.dead && !s.downed && !s.adminGod && now >= (m.aRadAt ?? 0) && !inLobby(ctx)) { m.aRadAt = now + 500; s.hp = (s.hp ?? C.hp) - 1.5; s.lastBy = { id: null, name: "РАДИАЦИЯ", team: null, head: false, w: "rad" }; s.hitAt = now; if (!m.aRadSnd || now - m.aRadSnd > 3000) { m.aRadSnd = now; ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-geiger-counter-crackling-fast.mp3", volume: 0.6 }, { audience: { player: ctx.self.id } }); } } // РАДИАЦИЯ ВСЕМ (admin): 3 hp/s for a minute
  if (s.adminFrozen) { const v = ctx.self.velocity; if (v && (v.x || v.z || v.y > 0)) ctx.self.velocity = { x: 0, y: Math.min(0, (v.y ?? 0) + ctx.place.gravity.y * dt), z: 0 }; return; } // ЗАМОРОЖЕН админом
  if (s.summonTo && s.summonTo.place === String(ctx.self.place ?? ctx.place.id)) { const t = s.summonTo; s.summonTo = null; ctx.self.feetPosition = { x: t.x, y: t.y, z: t.z }; ctx.self.velocity = { x: 0, y: 0, z: 0 }; }
  if (s.banned) { const v = ctx.self.velocity; if (v && (v.x || v.z)) ctx.self.velocity = { x: 0, y: v.y + ctx.place.gravity.y * dt, z: 0 }; return; }
  if (typeof s.film === "string") { // СЪЁМКА: Savi's body as a chase camera 3 m behind a player, its own rifle out of the shot (only ever set on her body)
    const t = ctx.getObject(s.film); for (const id of [m.gunId, m.armT, m.armId, m.armsId]) { const o = id && ctx.getObject(id); if (o && o.visible !== false) o.visible = false; }
    if (t) { const f = t.worldFeetPosition ?? t.feetPosition, yaw = (t.rotation?.yaw ?? 0) * Math.PI / 180, bx = f.x + Math.sin(yaw) * 3.2, bz = f.z + Math.cos(yaw) * 3.2, me = ctx.self.feetPosition, k = Math.min(1, dt * 4);
      ctx.self.feetPosition = { x: me.x + (bx - me.x) * k, y: f.y + 0.4, z: me.z + (bz - me.z) * k }; ctx.self.velocity = { x: 0, y: 0, z: 0 };
      const want = Math.atan2(-(f.x - me.x), -(f.z - me.z)) * 180 / Math.PI; if (ctx.self.camera?.rotation) { ctx.self.camera.rotation.yaw = want; ctx.self.camera.rotation.pitch = -8; } }
    return;
  }
  if (now >= (m.warmAt ?? 0)) { m.warmAt = now + 1000; warmNext(ctx); }
  // КОМПАНЬОНЫ убраны (creator 2026-12-05 «Убери из игры компаньонов»): any still drawn here are cleared once
  if (m.compPets) { for (const L of Object.values(m.compPets)) if (L?.id && ctx.getObject(L.id)) ctx.destroy(L.id); m.compPets = null; }
  if (s.pet) s.pet = null; // АВТОПРОГРЕВ: next place's assets
  { const want = s.poseMode && POSE_MODELS[s.poseModel] ? POSE_MODELS[s.poseModel] : playerBody(ctx), wid = typeof want === "string" ? want : want.id, mdl = ctx.self.model, cur = typeof mdl === "string" ? mdl : mdl?.id; if (cur !== wid && !s.benchModel) ctx.self.model = want; } // CONFLICT ZONE: the balaclava soldier (lib/body.js) // ТЕЛО: heavy agent in fights, spetsnaz in metro + CONFLICT ZONE
  // T-ПОЗА (creator 2026-11-30 «убери с рук и спины оружие, и поставь персонажа в Т образную форму»): state.tpose holds the bind pose, no guns, until cleared
  if (s.tpose === true) { if (!m.tposed) { m.tposed = true; for (const k of ["gun", "backgun"]) { const o = ctx.getObject(ctx.self.id + "/" + k); if (o) o.visible = false; } for (const k of Object.keys(ctx.self.anim ?? {})) ctx.self.anim[k] = null; for (const k of Object.keys(ctx.self.bones ?? {})) ctx.self.bones[k] = { pitch: 0, yaw: 0, roll: 0 }; } return; }
  if (m.tposed) { m.tposed = false; m.gunHold = null; m.gunHoldW = null; for (const k of ["gun", "backgun"]) { const o = ctx.getObject(ctx.self.id + "/" + k); if (o) o.visible = true; } }
  // «сделай руки так, будто он держит оружие»: state.tpose = "hold" keeps the full gun stance, the guns hidden
  if (m.swapPend && now >= m.swapPend.at) applySwap(ctx);
  if (m.reachUntil && now >= m.reachUntil) { m.reachUntil = null; ctx.self.anim.swapReach = null; }
  if (s.holstered && (s.dead || inLobby(ctx) || isHub(ctx))) s.holstered = false;
  { const want = !!s.holstered && !s.bladeOut && !s.dead && !s.prone; if (want !== !!m.holsterArms) { m.holsterArms = want; ctx.self.anim.holsterArms = want ? { clip: "cdn/clip-idle-loop.glb", loop: "loop", weight: 3, blendIn: 0.25, mask: { from: "Spine" } } : null; } } // УБРАНО: arms hang at the sides, the bunker's calm stand above the gait
  if (s.tpose === "hold" && !s.holstered && !inLobby(ctx) && !isHub(ctx)) { // БОЕВАЯ СТОЙКА ИЗ ПАКА (only in a fight: the metro stays unarmed, the bunker keeps its menu stance): idle, walk, run, back, strafes, jump, reload and fire from the creator's pack; body faces the camera
    const tg = ctx.getObject(ctx.self.id + "/gun");
    if (m.holdPosed !== "sp4") { m.holdPosed = "sp4"; ctx.self.bones = {}; m.lookShown = null; /* the old stance's leftovers (Hips −14°, Spine2 +12°, hands pulled to the gun) turned him sideways on top of the pack clip: cleared (creator 2026-11-30 «боком не стоял») */ m.spBase = null; m.fbxFiring = false; m.spRel = false;
      for (const k of Object.keys(ctx.self.anim ?? {})) ctx.self.anim[k] = null;
      const bg = ctx.getObject(ctx.self.id + "/backgun"); if (bg) bg.visible = false;
      if (tg) { tg.attachment = { bone: "RightHand" }; tg.feetPosition = { x: -0.056, y: 0.28, z: -0.094 }; tg.rotation = { x: -0.615, y: -0.178, z: 0.2, w: -0.742 }; tg.visible = true; } } // measured on a test fighter in the pack idle: barrel level ahead, stock at the right shoulder
    if (!s.poseMode) { const cy0 = ctx.self.camera?.rotation?.yaw, vv = ctx.self.velocity ?? {}, still = Math.hypot(vv.x ?? 0, vv.z ?? 0) < 0.6; m.spFace = (m.spFace ?? 0) + ((still && !s.prone ? SP_FACE : 0) - (m.spFace ?? 0)) * Math.min(1, dt * 6); const cy = cy0 == null ? null : cy0 + m.spFace; if (cy != null) { const by = ctx.self.rotation?.yaw ?? cy, d = wrapD(cy - by); if (Math.abs(d) > 0.5) ctx.self.rotation = { yaw: by + d * Math.min(1, dt * 12) }; } }
    const v = ctx.self.velocity ?? { x: 0, z: 0 }, yr = (ctx.self.rotation?.yaw ?? 0) * Math.PI / 180;
    const fwd = -(v.x ?? 0) * Math.sin(yr) - (v.z ?? 0) * Math.cos(yr), side = (v.x ?? 0) * Math.cos(yr) - (v.z ?? 0) * Math.sin(yr), sp = Math.hypot(v.x ?? 0, v.z ?? 0);
    if (ctx.self.grounded) m.spAirAt = null; else m.spAirAt ??= now;
    const air = m.spAirAt != null && now - m.spAirAt > 120;
    const pr = (!!s.prone || !!s.downed) && !s.dead, cr = !pr && !!s.crouch && !s.dead;
    if (pr !== !!m.spProne) { const was = m.spProne != null; m.spProne = pr; if (was) { m.spTransUntil = now + 1100; ctx.self.anim.spTrans = { clip: pr ? SP.toProne : SP.fromProne, loop: "once", weight: 9, blend: "override", blendIn: 0.15, speed: 1.8, clampWhenFinished: true }; } } // lie down / get up: the pack's kneel↔prone, played at 1.8× so the press answers fast (her pick)
    if (m.spTransUntil && now >= m.spTransUntil) { m.spTransUntil = null; ctx.self.anim.spTrans = null; }
    const crawl = pr && sp > 0.3;
    if (ctx.self.anim.prone) ctx.self.anim.prone = null; // locomotion's own prone channel stays off under the pack
    const base = pr ? (crawl ? "crawl" : "prone") : cr ? (sp < 0.4 ? "crouch" : fwd >= 0 || Math.abs(side) > Math.abs(fwd) ? "crouchWalk" : "crouchBack")
      : air ? "jump" : sp < 0.4 ? "idle" : Math.abs(side) > Math.abs(fwd) * 1.2 ? (side > 0 ? "right" : "left") : fwd >= 0 ? (sp > 3.2 ? "run" : "walk") : (sp > 3.2 ? "runBack" : "walkBack"); // her picks: 3.2 m/s splits walk from run
    if (base !== "idle" || s.ads || s.scoped) m.stillSince = now; else m.stillSince ??= now; // АФК: still, no aim, since when
    { const key = base === "crawl" ? (fwd >= -0.1 ? "crawlFwd" : "crawlBack") : (PISTOLS.has(s.weapon) && PBASE[base]) || (base === "idle" && isHub(ctx) /* creator 2026-12-05 «убери нейтральную стойку, оставь только в главном меню конфликт зоны» */ && !s.ads && !s.scoped && now > (m.nextShotAt ?? 0) + AFK_REST && now - (m.stillSince ?? now) > AFK_REST ? "rest" : base); // creator 2026-12-01: the calm stand after 5 s АФК // ПАК 3: forward and back crawl, the pistol's own stance
      if (key !== m.spBase || ctx.self.anim.spBase?.clip !== SP[key]) { m.spBase = key; ctx.self.anim.spBase = { clip: SP[key], loop: key === "pJump" || key === "jump" ? "once" : "loop", weight: 1, blendIn: 0.2, clampWhenFinished: key === "jump" || key === "pJump", ...(key === "pRun" && sp < 3.2 ? { speed: 0.6 } : {}) }; } } // the pack has no forward crawl: the authored crawl carries it
    const gripKey = s.weapon + "|" + (m.swapAt ?? 0) + "|" + (m.tpWeapon ?? "") + (isCZ(ctx) ? "|cz5" : "") + (cr ? "|cr" : "") + "|rt13"; if (tg && !pr && (tg.attachment?.bone !== "RightHand" || m.gripKey !== gripKey)) { m.gripKey = gripKey; /* creator 2026-12-01 «ствол М4 задран» after УБРАТЬ/достать: the grip is written again after every holster, draw, swap or re-dress, not only when the bone changed */ { const G = !PISTOLS.has(s.weapon) ? longInHand(s.weapon) : handGrip(s.weapon); /* creator 2026-12-05 «на руках, не в руках», then «левая в лицо лезет»: in the palm the pack clip swung the barrel sideways and the left hand up to the face; the chest bone holds it straight ahead, level, and both hands reach it */ tg.attachment = G.attachment; tg.feetPosition = G.feetPosition; tg.rotation = G.rotation; } } // creator 2026-11-30 «оружие криво»: leaving the bunker put the rifle back on the chest bone after the pack stance had taken it; it rides the right hand while the pack plays
    { const B0 = ctx.self.bones; if (B0 && (B0.RightHand?.reach || B0.LeftHand?.reach)) { const B = { ...B0 }; if (B.RightHand?.reach) { const { reach, ...r } = B.RightHand; B.RightHand = r; } if (B.LeftHand?.reach) { const { reach, ...r } = B.LeftHand; B.LeftHand = r; } ctx.self.bones = B; } } // the old hand-to-gun reach fought the pack's own arms. creator 2026-12-07 «чтобы не багались»: the range's holdBones left RightHand reaching for the gun that rides RightHand, a loop that flung the rifle around; every reach goes under the pack (limbs are rigid now, longReach/pistolReach add none)
    if (!s.poseMode) { const B0 = ctx.self.bones; if (B0 && YAW_BONES.some((k) => B0[k]?.yaw)) { const B = { ...B0 }; for (const k of YAW_BONES) if (B[k]?.yaw) { const { yaw, ...rest } = B[k]; B[k] = rest; } ctx.self.bones = B; } } // creator 2026-11-30 «все боком, кроме лёжа»: the pack clips carry their own stance; the old per-weapon hip/chest yaw (hold.js STANCE, mixamorig: on the spetsnaz) tipped him sideways on top of them
    if (!s.poseMode) { const twist = isCZ(ctx) && !pr && !PISTOLS.has(s.weapon) && base !== "idle" && base !== "crouch" && base !== "jump" ? CZ_WALK_TWIST : 0; /* creator 2026-12-05 «передвигается он тоже криво»: standing, the whole body turns (SP_FACE); on the move the legs keep the walk and the shoulders turn the barrel ahead */ const B0 = ctx.self.bones ?? {}; if ((B0.Spine?.yaw ?? 0) !== twist) ctx.self.bones = { ...B0, Spine: { ...(B0.Spine || {}), yaw: twist } }; } // creator 2026-12-05 «что ты с персонажем и положением оружия сделала»: on the raid fighter the pack's aiming idle points the rifle ~65° off his left, so from behind it lay across the shoulders; the chest turns that much right standing still, barrel to the crosshair, legs stay
    if (!s.poseMode && !bakedPoseOf(s, m, ctx.self)) { const up = !pr && !PISTOLS.has(s.weapon) && !s.holstered ? R_ARM_UP : 0; /* a sent pose owns the right arm: both writing it each tick made the arms shake (creator 2026-12-05 «руки колбасятся») */ /* creator 2026-12-05 «правую руку выше на немного» */ const B0 = ctx.self.bones ?? {}; const yw = up ? R_ARM_YAW : 0; if ((B0.RightArm?.pitch ?? 0) !== up || (B0.RightArm?.yaw ?? 0) !== yw) ctx.self.bones = { ...B0, RightArm: { ...(B0.RightArm || {}), pitch: up, yaw: yw } }; }
    if (pr && (s.hp ?? 100) < (m.spHp ?? s.hp ?? 100) && now >= (m.spTransUntil ?? 0)) { ctx.self.anim.spHit = { clip: SP.proneHit, loop: "once", weight: 5, blendIn: 0.05 }; m.spHitUntil = now + 600; }
    m.spHp = s.hp; if (m.spHitUntil && now >= m.spHitUntil) { m.spHitUntil = null; ctx.self.anim.spHit = null; }
    if (s.reloading && now >= (m.reloadUntil ?? 0)) { const need = stats(s).mag - s.mag, take = Math.min(need, s.reserve); s.mag += take; s.reserve -= take; s.reloading = false; }
    const rel = !!s.reloading;
    { const pist = PISTOLS.has(s.weapon), lk = !pr && !rel ? s.weapon + "|g6" + (m.spBase === "rest" ? "|rest" : "") + (cr ? "|cr" : "") : null; /* creator 2026-12-05 «криво ище держит» on the range: every mode now holds the rifle the raid way */ /* creator 2026-12-05 «анимации не подкручивай» kept for the metro fighter; creator 2026-12-05 «криво всё ище» on the raid fighter: the pack left his left hand hanging off to the side, so it now lands on the handguard */ // creator 2026-12-02 «под все винтовки багается»: the pack's arms are cut for one rifle, so on a longer or shorter gun the left hand hung off the handguard; it now reaches each gun's own foregrip (hold.js HANDS), let go for reload, prone and the grenade
      if (lk !== m.lhKey) { m.lhKey = lk; const B = { ...(ctx.self.bones ?? {}) }; if (lk && pist) { Object.assign(B, pistolReach(ctx.self.id, cr)); if (B.Spine02?.yaw) B.Spine02 = { ...B.Spine02, yaw: 0 }; } else if (lk) { Object.assign(B, longReach(ctx.self.id, s.weapon, cr)); B.Spine02 = { ...(B.Spine02 || {}), yaw: m.spBase === "rest" ? 0 : SQUARE_CHEST }; /* the calm stand is already square */ } else { delete B.LeftHand; delete B.RightHand; if (B.Spine02?.yaw) B.Spine02 = { ...B.Spine02, yaw: 0 }; } ctx.self.bones = B; } }
    if (rel !== m.spRel) { m.spRel = rel; ctx.self.anim.spReload = rel ? (pr ? { clip: SP.proneReload, loop: "once", weight: 6, blendIn: 0.15, speed: 6.4 / ((m.reloadMs ?? C.reloadMs) / 1000) } : { clip: SP.reload, loop: "once", weight: 6, blendIn: 0.15, speed: 3.3 / ((m.reloadMs ?? C.reloadMs) / 1000), mask: { from: "Spine" } }) : null; } // ПАК 3: lying down he reloads with the prone take
    { const pUp = PISTOLS.has(s.weapon) && !pr && !rel && (cr || !PBASE[base]); if (pUp !== !!m.spPUp) { m.spPUp = pUp; ctx.self.anim.spPUp = pUp ? { clip: SP.pIdle, loop: "loop", weight: 6, blend: "override", blendIn: 0.15, mask: { from: "Spine" } } : null; } } // creator 2026-12-02 «анимации под каждое оружие, багается»: crouched with a pistol the rifle crouch put both arms on a rifle that isn't there; the pistol's own arms ride over every rifle-only base
    const firing = !rel && now < (m.nextShotAt ?? 0) + 250 && (pr || !PISTOLS.has(s.weapon)); // the pack's fire clips hold a rifle: a pistol keeps its own aimed arms when it shoots (its kick is the gun's)
    const fireClip = pr ? SP.proneFire : cr ? SP.crouchFire : SP.fire;
    if (firing !== !!m.fbxFiring || (firing && fireClip !== m.fbxFiring)) { m.fbxFiring = firing ? fireClip : false; ctx.self.anim.spFire = firing ? { clip: fireClip, loop: "loop", weight: 4, blendIn: 0.05, mask: { from: "Spine" } } : null; } // prone and crouch fire with their own pack clips
    } // no early return: the raid camera, clock, suit and bag below run under the pack stance too (creator 2026-11-30: the raid was stuck loading, then first person)
  if (m.holdPosed && !(s.tpose === "hold" && !s.holstered && !inLobby(ctx) && !isHub(ctx))) { m.holdPosed = null; m.fbxFiring = false; m.gunHold = null; m.gunHoldW = null; ctx.self.anim.spBase = null; ctx.self.anim.spFire = null; ctx.self.anim.spPUp = null; m.spPUp = false; m.lhKey = null; ctx.self.anim.spReload = null; ctx.self.anim.spTrans = null; ctx.self.anim.spHit = null; m.spProne = null; m.spBase = null; m.spRel = false; const tg = ctx.getObject(ctx.self.id + "/gun"); if (tg) tg.attachment = { ...GUN_BONE.attachment }; m.backW = undefined; m.tpWeapon = null; const calm = inLobby(ctx); for (const k of ["gun", "backgun"]) { const o = ctx.getObject(ctx.self.id + "/" + k); if (o) o.visible = !calm; } }
  // ТРЕЙЛЕР: while Savi's film camera flies (state.film, set only on her tester), the first-person gun and arms hide
  // ТУРНИРНАЯ КАМЕРА (creator's ask, 2026-11-29): a director page (state.director, set only on Savi's filming page) hides its gun the same way
  const filming = !!(s.film || s.director);
  if (filming || m.filmHid) {
    const ids = [m.gunId, m.armT, m.knifeId].filter(Boolean);
    for (const id of ids) { const o = ctx.getObject(id); if (o) o.visible = !filming; }
    m.filmHid = filming;
    if (filming) return;
  }
  bladeHold(ctx, m, s);
  beltBlade(ctx, m, s);
  { const hid = !!s.holstered; if (hid || m.holsterHid) { for (const id of [m.gunId, m.armT, m.handId, m.magId, m.rArmId]) { const o = id && ctx.getObject(id); if (o && o.visible === hid) o.visible = !hid; } m.holsterHid = hid; } // УБРАНО: the first-person gun and arms put away too
  }
  { // CONFLICT ZONE: third person in the raid: the eye's rifle and arms go, the soldier's own rifle shows in his hands
    const tpv = !!(!isHub(ctx) && (!isRaid(ctx) || s.raid?.at) && !s.scoped && !(s.ads && SCOPED(s.weapon)) && !s.dead); /* creator 2026-12-01 «переведи полностью игру в третье лицо»: every place over the shoulder, the bunker keeps its still shot */ // ПРИЦЕЛ (creator 2026-11-30 «прицеливание у винтовок без первого лица, только снайперки от первого»): rifles aim over the shoulder, СВД/АВП down the scope
    if (!!s.tpv !== tpv) s.tpv = tpv; // camera.js reads it: the eye over the shoulder
    { // ХОДЬБА ЛИЦОМ ВПЕРЁД (creator 2026-11-30: «бежал туда куда ведёт джойстик, а то ... ходит и бегает боком»): over the shoulder the body
      // faces its walk; a shot (or ~0.8 s after one) turns it to the crosshair. Elsewhere it keeps facing the camera
      const shooting = now < (m.nextShotAt ?? 0) + 800 || !!s.reloading && false;
      const back = (m.mvZ ?? 0) < -0.05; // creator 2026-11-30: «поворот только на 180 градусов, ... ниже ... идти задом»
      const vv = ctx.self.velocity ?? { x: 0, z: 0 }, walking = Math.hypot(vv.x ?? 0, vv.z ?? 0) > 0.6; // creator 2026-11-30: «всё ище смотрит в бок»: standing, he faces the camera, not his last walk
      const want = tpv && walking && !shooting && !back ? "movement" : "camera";
      { // ХВАТ В ДВИЖЕНИИ: walking, shouldered and ready; running, the rifle hugged across the chest, body square to the run
        const v = ctx.self.velocity ?? { x: 0, z: 0 }, sp = Math.hypot(v.x ?? 0, v.z ?? 0);
        const hold = s.prone && !s.dead ? "prone" : tpv && !shooting && !back && !m.tpAnim && !s.reloading && sp > 2.6 ? "run" : "ready";
        if ((hold !== m.gunHold || s.weapon !== m.gunHoldW) && !m.tpAnim && !isHub(ctx) && s.tpose !== "hold") { m.gunHold = hold; m.gunHoldW = s.weapon; const tg = ctx.getObject(ctx.self.id + "/gun"), G = hold === "run" ? RUN_GUN : hold === "prone" ? PRONE_GUN : GUN_BONE;
          if (tg) { if (G === GUN_BONE) { if (!PISTOLS.has(s.weapon)) { tg.attachment = null; tg.feetPosition = rootPos(s.weapon); tg.rotation = ROOT_ROT; } } else { tg.attachment = G.attachment; tg.feetPosition = G.feetPosition; tg.rotation = G.rotation; } m.gripKey = null; }
          const b = ctx.self.bones; if (b && !tpv) { const st = stanceFor(s.weapon); for (const k of ["Hips", "Spine2"]) if (b[k]) b[k] = { ...b[k], yaw: hold === "run" ? 0 : (st[k]?.yaw ?? 0) }; } }
      }
      { // НОГИ ПОД СОБОЙ (creator 2026-11-30: «кривые, ноги в стороны»): on the move the authored gait owns the legs: the weapon stance's
        // splayed thighs (UpLeg roll ±3..8) and bladed hips (yaw −10..−28) go to zero so feet track under the hips, knees along the travel;
        // standing still, each gun's own stance comes back
        const gm = tpv && walking, b = ctx.self.bones;
        if (b && gm !== !!m.gaitLegs && s.tpose !== "hold") { m.gaitLegs = gm; const st = stanceFor(s.weapon);
          for (const k of ["LeftUpLeg", "RightUpLeg", "Hips", "Spine2"]) { const q = b[k] ?? b["mixamorig:" + k] ? (b[k] ? k : "mixamorig:" + k) : null; if (!q) continue;
            const keepPitch = (s.crouch && /UpLeg|Spine2/.test(k)) || (s.prone && /Hips|UpLeg|Leg|Spine2|Neck|Head/.test(k)); /* the crouch owns the thighs' and chest's pitch (creator 2026-11-30 «кривит»: knees at 100° under upright thighs) */ b[q] = gm ? { ...b[q], roll: 0, pitch: keepPitch ? b[q].pitch : 0, yaw: 0 } : { ...b[q], roll: st[k]?.roll ?? 0, pitch: keepPitch ? b[q].pitch : (st[k]?.pitch ?? (b[q].pitch ?? 0)), yaw: st[k]?.yaw ?? 0 }; } }
      }
      const rev = !!(tpv && back); // legs step backwards while backing up, not a moonwalk
      void rev; // the reversed-legs write left the walk clip at full weight while standing: removed
      if (s.turnTo !== want && (s.turnTo === "camera" || s.turnTo === "movement" || s.turnTo == null)) s.turnTo = want;
    }
    if (tpv !== !!m.tpvOn || (tpv && now >= (m.tpvAt ?? 0))) { m.tpvOn = tpv; m.tpvAt = now + 500;
      for (const id of [m.gunId, m.armT, m.handId, m.magId, m.rArmId]) { const o = id && ctx.getObject(id); if (o && o.visible !== !tpv) o.visible = !tpv; }
      { const vmIds = [m.gunId, m.armT, m.handId, m.magId, m.rArmId, m.knifeId].filter(Boolean), base = (ctx.self.hidden ?? []).filter((h) => !(m.tpvIds ?? []).includes(h));
        const me = ctx.self.id, suitIds = ["Spine2", "Hips", "LeftArm", "RightArm", "LeftForeArm", "RightForeArm", "LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg"].map((k) => me + "/a6-" + k).concat([me + "/a6h", me + "/bag", me + "/a7h", me + "/a7v", me + "/a7b"]);
        m.tpvIds = tpv ? vmIds : isRaid(ctx) ? suitIds : []; const nh = [...base, ...m.tpvIds], oh = ctx.self.hidden ?? []; if (nh.length !== oh.length || nh.some((h, i) => h !== oh[i])) ctx.self.hidden = nh; } /* perf 2026-12-05: written only when it changes, not twice a second */ // ПРИЦЕЛ СВД (creator 2026-11-30): down the sights your own helmet, suit and pack leave your eye // this screen alone: no first-person rifle or hands over the shoulder view
      const tg = ctx.getObject(ctx.self.id + "/gun"); if (tg && tg.visibleInFirstPerson !== tpv) tg.visibleInFirstPerson = tpv;
      const tm = ctx.getObject(ctx.self.id + "/gun/mag"); if (tm && tm.visibleInFirstPerson !== tpv) tm.visibleInFirstPerson = tpv; }
  }
  { const day = ctx.world.date; if (day && s.daily?.date !== day) s.daily = dailyFor(day); } // ЕЖЕДНЕВНЫЕ: a fresh three each UTC day
  // a knife swing is a one-shot: it ends and the arms drop, never held up before the face (creator's note, 2026-11-29)
  if (ctx.self.anim.knife && now - (m.knifeSwing ?? 0) > 650) ctx.self.anim.knife = null;
  mortarTick(ctx, s, m, now);
  if (s.tpose !== "hold") { tpGunAnim(ctx, s, m, now); tpvAim(ctx, s, m, now); } // the pack's own reload and fire clips own the arms under the pack stance // the gun's reload and inspect as others (and the shoulder camera) see them
  mrTick(ctx, now, mrHelp(ctx)); // CONFLICT ZONE: the raid's clock, loot near you, the exits
  { // ТЯЖЁЛЫЙ КОМПЛЕКТ ур.6: the sand bomb suit and blast helmet on the soldier while they are worn (bunker: the kit; raid: what you wear)
    const hub = isHub(ctx), raid = isRaid(ctx);
    const suit = hub ? s.mr?.kit?.armor === 6 : raid ? s.mrArmor?.lvl === 6 : false, helm = hub ? s.mr?.kit?.helmet === 6 : raid ? s.mrHelmet?.lvl === 6 : false;
    if (suit !== m.a6 || helm !== m.a6h || m.a6pV !== 1) { m.a6pV = 1; m.a6 = suit; m.a6h = helm;
      for (const b of ["Spine2", "Hips", "LeftArm", "RightArm", "LeftForeArm", "RightForeArm", "LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg"]) { const o = ctx.getObject(ctx.self.id + "/a6-" + b); if (o) o.visible = suit && b === "Spine2"; } /* blocky ур.6 suit (2026-12-05) is one piece on a6-Spine2 */
      const h6 = ctx.getObject(ctx.self.id + "/a6h"); if (h6) h6.visible = helm; }
    const bl = hub ? (s.mr?.kit?.bag ?? 0) : raid ? (s.raid?.kit?.bag ?? 0) : 0, bag = bl > 0 && bl !== 4 && bl !== 5 && bl !== 7; // РЮКЗАК (creator 2026-11-30: «вот такой рюкзак»): on the back while one is worn; ур.4/5 wear their own
    { const gog = false; /* СТАРЫЕ МОДЕЛИ (2026-12-08): the realistic CZ fighter wears his own glasses; the blocky goggles stay off */ if (gog !== m.gogOn) { m.gogOn = gog; const go = ctx.getObject(ctx.self.id + "/czgog"); if (go) go.visible = gog; } } // ОЧКИ: on his forehead unless a ур.4–6 helmet covers it
    if (bag !== m.bagOn) { m.bagOn = bag; const bo = ctx.getObject(ctx.self.id + "/bag"); if (bo) bo.visible = bag; }
    { // КОМПЛЕКТЫ ур.4 / ур.5 (creator 2026-11-30 screenshots): each worn piece shows its own level's model
      const al = hub ? (s.mr?.kit?.armor ?? 0) : raid ? (s.mrArmor?.lvl ?? 0) : 0, hl = hub ? (s.mr?.kit?.helmet ?? 0) : raid ? (s.mrHelmet?.lvl ?? 0) : 0;
      const SKJ = (raid ? s.raid?.kit?.skin : s.mr?.kit?.skin) ?? {}, jv = al === 7 && SKJ.armor === "jugg", jh = hl === 7 && SKJ.helmet === "jugg"; // ДЖАГГЕРНАУТ (creator 2026-12-08): his suit and helmet, skinned to the fighter
      const key = al + "|" + hl + "|" + bl + "|" + jv + jh;
      if (m.a45 !== key) { m.a45 = key;
        const want = { a4h: hl === 4, a4v: al === 4, a4b: bl === 4, a5h: hl === 5, a5v: al === 5, a5b: bl === 5, a7h: hl === 7 && !jh, a7v: al === 7 && !jv, a7b: bl === 7 && !jv, ajv: false, ajh: jh }; // ур.7 (2026-12-07): one look, no skins
        for (const k in want) { const o = ctx.getObject(ctx.self.id + "/" + k); if (o && o.visible !== want[k]) o.visible = want[k]; } } }
    { // ВИДЫ ур.4–6 (creator 2026-12-01): КОБРА / СТАЛЬНОЙ ФРОНТ swap the worn pieces' models; the ур.1–3 pack stays plain
      const KS = (s.raid?.kit ?? s.mr?.kit) ?? {}, SK = KS.skin; // КОБРА / СТАЛЬ: the worn thing itself (creator 2026-12-05 «отдельными»)
      const key = (SK ? (SK.armor ?? "") + KS.armor + "|" + (SK.helmet ?? "") + KS.helmet + "|" + (SK.bag ?? "") + KS.bag : "") + "|" + (bl === 6);
      if (m.skinK !== key) { m.skinK = key; const W = {}; if (SK) for (const g of ["armor", "helmet", "bag"]) if (SK[g]) W[g + ":" + KS[g]] = SK[g]; // КОНТЕЙНЕР ВИДОВ: each slot wears the skin it won
        for (const [id, M] of Object.entries(GEAR_SKINS)) { const g = /h$/.test(id) ? "helmet" : /b$|^bag$/.test(id) ? "bag" : "armor", sk = W[g + ":" + (+(id.match(/^a(\d)/)?.[1] ?? 6))] ?? "base";
          const want = id === "bag" && !(bl === 6) ? M.base : (M[sk] ?? M.base); const o = ctx.getObject(ctx.self.id + "/" + id); if (o && o.model !== want) o.model = want; } } }
  }
  { // МУЗЫКА CONFLICT ZONE (creator 2026-12-01 «поставь эту фоновую музыку в этом режиме»): his track, full in the bunker, low under a raid (her pick: 0.5 / 0.18)
    // one jukebox (ctx.music): the same clip never restarts or stacks; creator 2026-12-01 «сразу две одинаковых песни играет»
    const want = isHub(ctx) ? 0.5 : 0; // creator 2026-12-01 «убери фоновую музыку во время рейдов»: silent in a raid
    if (m.czOld !== 3) { m.czOld = 3; try { if (m.czMusic) ctx.destroy(m.czMusic); /* the 600-address sweep for old copies is gone: it cost ~0.5 s on each arrival; the place scan below still clears any */ for (const o of [...ctx.place.objects]) if (o?.audio?.clip === CZ_MUSIC) ctx.destroy(o.id); } catch (e) {} } // the old per-player copies
    if (m.czG !== want) { m.czG = want; if (want) ctx.music.play(CZ_MUSIC, { fade: 1.5, loop: true, volume: want }); else ctx.music.stop({ fade: 1.2 }); }
  }
  if (isHub(ctx)) { // the bunker menu: no gun in the eye, nothing of the fight runs
    for (const id of [m.gunId, m.armT, m.handId, m.magId, m.rArmId, m.knifeId]) if (id && ctx.getObject(id)) ctx.destroy(id);
    m.gunId = m.armT = m.handId = m.magId = m.rArmId = m.knifeId = null;
    if (s.dead) { s.dead = false; s.hp = C.hp; }
    if (ctx.self.ragdoll) { ctx.self.ragdoll = null; m.hubArmed = false; } // back from a lost raid: on his feet, not lying on the mark
    // СТОЙКА В БУНКЕРЕ (creator 2026-11-30: «нормальную стойку, оружие в руках, как на скриншотах»): the rifle at low ready across his chest
    const tg = ctx.getObject(ctx.self.id + "/gun");
    const hubW = s.mr?.kit?.gun && !PISTOLS.has(s.mr.kit.gun) && !["pm", "glock", "aps"].includes(s.mr.kit.gun) ? s.mr.kit.gun : "m4"; // creator 2026-12-07 «при выборе основного оружия в главном меню, чтоб персонаж его же и держал»
    if (tg && (!m.hubArmed || tg.attachment?.bone !== HUB_GUN.attachment.bone || m.hubGunV !== 12 || m.hubGunW !== hubW)) { m.hubGunV = 12; m.hubGunW = hubW; m.gunHold = null; m.hubArmed = true; /* a session armed before the chest-bone hold re-arms once; a new pick re-arms too */ const w = hubW;
      showWeapon(ctx, ctx.self.id, w, null); tg.attachment = HUB_GUN.attachment; tg.feetPosition = HUB_GUN.feetPosition; tg.rotation = HUB_GUN.rotation; tg.visible = true; /* creator 2026-12-01 «положение оружия в бункере не исправлено»: the rifle rides the chest at low ready and both hands reach it */ // creator 2026-12-01: the pack's calm stand in the bunker, the rifle in his right hand as in the raid
      { const hh = handsFor(w); ctx.self.bones = { RightHand: handReach(ctx.self.id, "R", hh.R), LeftHand: handReach(ctx.self.id, "L", hh.L, hh.LP) }; } ctx.self.anim.emote = null; m.tpWeapon = null; } // creator 2026-12-01 «поправь положение оружия под эту стойку»: the left hand reaches the handguard
    { const n = Math.max(1, Math.min(4, s.hubN ?? 1)); if (m.hubCamN !== n || !ctx.view.camera) { m.hubCamN = n; // creator 2026-12-01 «убери возможность прокрута камеры в главном меню»: the bunker shot is pinned, no swipe turns it (same framing as camera.js, squad pull-back by size)
      const k = (n - 1) / 3, cx = -0.8 * Math.min(1, (n - 1) / 1.5) * (n > 2 ? 1 : 0.5);
      ctx.view.camera = { eye: { x: 1.1 + (cx - 1.1) * k, y: 1.4 + 0.55 * k, z: 3.4 + 1.6 * k }, aim: { x: 0.35 + (cx - 0.35) * k, y: 1.05, z: 0 }, fov: 50 + 8 * k }; } }
    { const yw = 180 + (s.hubYaw ?? 0); if (m.hubYawShown !== yw) { m.hubYawShown = yw; ctx.self.rotation = { yaw: yw }; } } // ⟲ the drag in the bunker turns him
    if (m.hubPoseV !== 4) { m.hubPoseV = 4; // creator 2026-12-01 «её замени вместо обычной стойки в главном меню»: the pack's rifle stand replaces the frozen idle and its breath
      ctx.self.anim.hubPose = { clip: SP.rest, loop: "loop", weight: 100, blendIn: 0.3 }; ctx.self.anim.hubBreath = null; ctx.self.anim.walk = null; ctx.self.anim.run = null; ctx.self.anim.sprint = null; ctx.self.anim.crouchArms = null; }
    if (false) { // ДЫХАНИЕ (creator 2026-11-30: «не колыхался сильно, лёгкое шевеление и дыхание»): the idle held on one frame, a slow breath laid over it
      ctx.self.anim.hubPose = { clip: "cdn/clip-idle-loop.glb", loop: "loop", weight: 100, /* creator 2026-11-30: «в главном меню всегда нейтральная стойка, не стойка от матча»: the match idle no longer leaks through */ blendIn: 0.3, speed: 0, time: 0.4 };
      ctx.self.anim.walk = null; ctx.self.anim.run = null; ctx.self.anim.sprint = null; ctx.self.anim.crouchArms = null;
      ctx.self.anim.hubBreath = { blend: "additive", weight: 1, loop: "loop", clip: { duration: 4.2, tracks: { // her picks: ~4 s a breath, a degree or two
        Spine1: { pitch: [[0, 0], [1.8, -1.2], [4.2, 0]] }, Spine2: { pitch: [[0, 0], [1.8, -1.6], [4.2, 0]] },
        LeftShoulder: { roll: [[0, 0], [1.8, 1.2], [4.2, 0]] }, RightShoulder: { roll: [[0, 0], [1.8, -1.2], [4.2, 0]] },
        Head: { yaw: [[0, 0], [1.4, 1.5], [3, -1], [4.2, 0]], pitch: [[0, 0], [1.8, 0.8], [4.2, 0]] } } } }; } // a calm stand over the aiming idle: square to the camera, not bladed
    return;
  }
  if (ctx.self.anim.hubPose || ctx.self.anim.hubBreath) { ctx.self.anim.hubPose = null; ctx.self.anim.hubBreath = null; m.hubPoseV = 0; } // creator 2026-12-01: the bunker's rifle stand never follows him into the metro or a match, even when the session lost its mark
  if (m.hubArmed) { m.hubArmed = false; const tg = ctx.getObject(ctx.self.id + "/gun"); // out of the bunker: the rifle goes back on the chest bone
    if (tg) { tg.attachment = null; tg.feetPosition = rootPos(s.weapon); tg.rotation = ROOT_ROT; } ctx.self.bones = holdBones(ctx.self.id, { Spine1: { visibleInFirstPerson: false }, "mixamorig:Spine1": { visibleInFirstPerson: false }, Spine01: { visibleInFirstPerson: false } }, s.weapon); /* was null: the hands lost the gun and the arms stood out in a T (creator 2026-11-30) */ ctx.self.anim.hubPose = null; ctx.self.anim.hubBreath = null; m.hubPoseV = 0; m.tirArmed = false; m.tpWeapon = null; }
  if (!m.spBase && !inLobby(ctx) && !isHub(ctx) && !s.dead && s.tpose !== "hold" && now >= (m.handChk ?? 0)) { /* perf 2026-12-05: under the pack (spBase) the stripper above removes this reach every tick, so re-adding it twice a second only churned the bones */ m.handChk = now + 500; const B = ctx.self.bones; if (B && !B.RightHand?.reach && !(s.holstered && s.bladeOut) && ctx.getObject(ctx.self.id + "/gun")) { const keep = { Hips: B.Hips, Spine02: B.Spine02, Spine01: B.Spine01 }; ctx.self.bones = { ...holdBones(ctx.self.id, { Spine1: { visibleInFirstPerson: false }, "mixamorig:Spine1": { visibleInFirstPerson: false } }, s.weapon), ...Object.fromEntries(Object.entries(keep).filter(([, v]) => v)) }; } } // hands always back on the gun
  if (inLobby(ctx) && now >= (m.mrAt ?? 0)) { m.mrAt = now + 300; const f = ctx.self.feetPosition, near = f.x > MR_BOOTH.x0 && f.x < MR_BOOTH.x1 && Math.abs(f.z - MR_BOOTH.z) < MR_BOOTH.half; if (!!s.nearMR !== near) s.nearMR = near; if (!near && s.mrMenu && !s.mrStay) s.mrMenu = null; }
  if (!inLobby(ctx) && s.menu === false) {
    if (now >= (m.stabChk ?? 0)) { m.stabChk = now + 200; const t = !s.dead && !s.downed ? behindOf(ctx, s) : null; if ((s.stabTarget ?? null) !== (t?.id ?? null)) s.stabTarget = t?.id ?? null; }
    if (s.mortar) s.mortar = false; // МИНОМЁТ removed (creator 2026-12-01): a streak arms nothing
    if (now < (m.stabShow ?? 0)) { m.stabHid = true; for (const id of [m.gunId, m.armT]) { const o = id && ctx.getObject(id); if (o && o.visible !== false) o.visible = false; } knifeView(ctx, m, now); }
    else if (m.stabHid) { m.stabHid = false; for (const id of [m.gunId, m.armT]) { const o = id && ctx.getObject(id); if (o) o.visible = true; } if (m.knifeId) { if (ctx.getObject(m.knifeId)) ctx.destroy(m.knifeId); m.knifeId = null; } }
  } else if (s.stabTarget) s.stabTarget = null;
  // the fox (Savi's body) near you: the ПОГЛАДИТЬ button shows; checked twice a second, written on change
  if (now >= (m.foxAt ?? 0)) { m.foxAt = now + 500; const near = false; /* companions removed (#102225) */ if (!!s.nearFox !== near) s.nearFox = near; }
  if (now >= (m.npcAt ?? 0)) { m.npcAt = now + 400; const n = inLobby(ctx) ? ctx.getObject(NPC_ID) : null, f = n?.feetPosition, me = ctx.self.feetPosition; const near = !!f && Math.hypot(f.x - me.x, f.z - me.z) < NPC_REACH; if (!!s.nearNpc !== near) s.nearNpc = near; if (!near && s.npcOpen) s.npcOpen = false; }
  if (!inLobby(ctx) && s.arina?.visits) { const pl = String(ctx.place.mintedFrom ?? ctx.place.id ?? ""); if (s.arina.out !== pl && arinaPlace(pl)) s.arina = { ...s.arina, out: pl, outAt: Date.now() }; } // where you went, for Арина
  if ((s.benchModel || s.benchSeat) && !inLobby(ctx)) { standBench(ctx); if (s.emote?.k === "bench") s.emote = null; ctx.self.anim.emote = null; s.turnTo = null; } // carried off a bench to a map: stand up there
  if (now >= (m.benchAt ?? 0)) { m.benchAt = now + 400; let nb = null; if (inLobby(ctx) && s.emote?.k !== "bench") { const r = ctx.query({ tags: ["metro-kit"], radius: BENCH_REACH }).find((o) => String(o.id).includes("bench")); nb = r ? r.id : null; } if ((s.nearBench ?? null) !== nb) s.nearBench = nb; }
  if (now >= (m.pudAt ?? 0)) { m.pudAt = now + 2000; lobbyPuddles(ctx, m); } // ЛУЖИ: low/medium screens draw matte stand-ins
  // the main menu: opens on every fresh visit, the camera circling the compound, its music on this screen alone
  // НЕТ ГЛАВНОГО МЕНЮ (creator's ask, 2026-11-29): every fresh visit starts in the metro; the board there holds the settings
  if (s.menu !== false) s.menu = false;
  if (!ctx.session.menuSeen) { ctx.session.menuSeen = true; const sent = ctx.now() - (s.travelAt ?? -1e12) < 120000; if (!inLobby(ctx) && !sent && ctx.world.mode !== "dev") goLobby(ctx); } // the build room keeps a direct arrival (trailer takes open each map straight) // a crossing the game itself made (raid start, a train, the bunker) can land on a fresh session: that is no fresh visit, so it stays (bug 2026-12-01: raids bounced to the metro)
  if (s.menu !== false) {
    if (!m.menuMusic || !ctx.getObject(m.menuMusic)) m.menuMusic = ctx.spawn({ audience: "local", scope: "session", audio: { clip: MENU_MUSIC, loop: true, spatial: false, gain: 0.55, bus: "Music" } });
    menuStage(ctx, m, now);
    if (!m.rainHidden) { m.rainHidden = true; ctx.self.hidden = [...(ctx.self.hidden ?? []), ...MENU_HIDE]; }
    const vm = m.gunId && ctx.getObject(m.gunId); if (vm && vm.visible !== false) vm.visible = false; // the rifle in your eye waits off screen
    return;
  } else if (!s.film && (m.menuMusic || m.stage || ctx.view.camera)) { // the menu camera never outlives the menu, even across a teleport
    if (m.menuMusic && ctx.getObject(m.menuMusic)) ctx.destroy(m.menuMusic); m.menuMusic = null;
    for (const id of m.stage ?? []) if (ctx.getObject(id)) ctx.destroy(id); m.stage = null; m.menuSoldier = null;
    if (m.rainHidden) { m.rainHidden = false; ctx.self.hidden = (ctx.self.hidden ?? []).filter((h) => !MENU_HIDE.includes(h)); }
    ctx.view.camera = null; const vm = m.gunId && ctx.getObject(m.gunId); if (vm) vm.visible = true;
  }
  if ((m.wkK || m.wkW) && now >= (m.wkAt ?? 0)) { // ТАБЛИЦА НЕДЕЛИ: what I earned, sent at most every 20 s
    m.wkAt = now + 20000; const k = m.wkK ?? 0, w = m.wkW ?? 0; m.wkK = 0; m.wkW = 0;
    ctx.sql`INSERT INTO week (wk, user_id, name, kills, wins, test) VALUES (${weekOf(ctx.world.date)}, @caller, ${ctx.self.displayName ?? "Игрок"}, ${k}, ${w}, ${ctx.self.isTestAccount ? 1 : 0}) ON CONFLICT (wk, user_id) DO UPDATE SET name = excluded.name, kills = kills + excluded.kills, wins = wins + excluded.wins`.catch?.((e) => ctx.log("week", e?.detail ?? String(e)));
  }
  { // ЛУЧШИЙ ИГРОК: the match's best fighter celebrates on every screen for 7 s
    const mv = P?.phase === "over" ? P.mvp : null, me = mv && mv.id === ctx.self.id && now - mv.at < 7000;
    if (me && m.mvpAt !== mv.at) { m.mvpAt = mv.at; ctx.self.anim.emote = { clip: "cdn/clip-victory.glb", loop: "loop", weight: 6, blendIn: 0.25 }; gainXp(ctx, 100, "лучший игрок матча"); }
    else if (!me && m.mvpAt && ctx.self.anim.emote?.clip === "cdn/clip-victory.glb") { ctx.self.anim.emote = null; m.mvpAt = null; }
    // ПАТРОНЫ КОНЧИЛИСЬ (creator, 2026-11-30): a gun with nothing left in mag or pouch hands over to the next one by itself
    if (!inLobby(ctx) && !s.dead && s.weapon && (s.mag ?? 1) <= 0 && (s.reserve ?? 1) <= 0 && !s.reloading) swapWeapon(ctx);
    // the show is the camera's alone: the rifle in my eye and its arms step off screen for those 7 s (creator, 2026-11-30)
    const show = !!(mv && now - mv.at < 7000) || !!s.tpv; // CONFLICT ZONE: third person hides them the same way
    const vmIds = show ? [m.gunId, m.armT, m.handId, m.rArmId, m.magId, m.knifeId].filter(Boolean) : NO_IDS, vmKey = show ? vmIds.join(",") : "";
    if (show) { if (m.mvpHid !== vmKey || now >= (m.mvpChk ?? 0)) { m.mvpChk = now + 500; for (const id of vmIds) { const o = ctx.getObject(id); if (o && o.visible !== false) o.visible = false; } m.mvpHid = vmKey; } } // perf 2026-12-05: re-asserted twice a second, not every frame
    else if (m.mvpHid) { for (const id of m.mvpHid.split(",")) { const o = ctx.getObject(id); if (o) o.visible = true; } m.mvpHid = null; }

  }
  { // ЗВАНИЯ: a finished match pays experience once, to whoever fought in it
    const P = ctx.place.state ?? {};
    if (P.phase === "over" && s.team && P.startedAt != null && m.xpMatch !== P.startedAt) {
      m.xpMatch = P.startedAt;
      const w = P.wins ? (P.wins.blue > P.wins.red ? "blue" : P.wins.red > P.wins.blue ? "red" : null) : P.winner;
      gainXp(ctx, w === s.team ? XP.win : XP.loss, w === s.team ? "победа" : "матч");
      if (w === s.team) { daily(ctx, "win"); m.wkW = (m.wkW ?? 0) + 1; }
    }
  }
  if (inLobby(ctx)) { // no rifle in the eye, none on the body, hands free
    if (s.tir) { tirKit(ctx, m); tirRecoil(ctx, m, dt, now); } else { // ТИР: the M4 in hands and the box around you only while a round runs (creator's ask, 2026-11-30)
      if (m.tirWalls) tirFree(ctx, m);
      for (const id of [m.gunId, m.handId, m.magId, m.rArmId]) if (id && ctx.getObject(id)) ctx.destroy(id); m.gunId = m.handId = m.magId = m.rArmId = null;
      const tp = ctx.getObject(ctx.self.id + "/gun"); if (tp && tp.visible !== false) tp.visible = false;
      const bgn = ctx.getObject(ctx.self.id + "/backgun"); if (bgn && bgn.visible !== false) bgn.visible = false; m.backW = null; // creator 2026-12-01 «убери у меня за спиной ствол»: the metro is unarmed, the sling empties too
      if (!m.lobbyHands || m.tirArmed || (!s.tir && ctx.self.bones?.RightHand)) { m.lobbyHands = true; m.tirArmed = false; ctx.self.bones = null; } m.tpWeapon = null; // the rifle hold never outlives the rifle: a respawn's hold pose is let go here too
    }
    if (s.dead) { s.dead = false; s.hp = C.hp; standUp(ctx.self); }
    if (!s.knifeOff && !s.emote && !s.tir) knifeView(ctx, m, now); else if (m.knifeId) { if (ctx.getObject(m.knifeId)) ctx.destroy(m.knifeId); m.knifeId = null; } // the knife put away: hands empty
    lobbySword(ctx, m, s);
    if (m.knifeId && s.tpv) { const kv = ctx.getObject(m.knifeId); if (kv && kv.visible !== false) kv.visible = false; } // creator 2026-12-01: over the shoulder no first-person blade floats in the corner of the screen
    // НОЖ: someone's swing found me: shoved back and up, a little shake, no harm
    if (s.stab && s.stab.at !== m.stabSeen && now - s.stab.at < 1500) {
      m.stabSeen = s.stab.at; const f = ctx.self.feetPosition, dx = f.x - s.stab.from.x, dz = f.z - s.stab.from.z, l = Math.hypot(dx, dz) || 1;
      ctx.self.velocity = { x: (dx / l) * KNIFE.shove, y: KNIFE.lift, z: (dz / l) * KNIFE.shove };
      s.stabbed = (s.stabbed ?? 0) + 1;
      ctx.emit("screenShake", { intensity: 0.25, duration: 0.2 }, { audience: { player: ctx.self.id } });
    }
    if (now >= (m.tirAt ?? 0)) { m.tirAt = now + 300; const f = ctx.self.feetPosition, near = f.x > TIR.x0 && f.x < TIR.x1 && Math.abs(f.z) < TIR.z; if (!!s.nearTir !== near) s.nearTir = near; if (s.tir && !near) s.tir = { ...s.tir, until: Math.min(s.tir.until, now) }; }
    if (s.tir && now >= s.tir.until) { const n = s.tir.n ?? 0; s.tirLast = { n, at: now }; if (n > (s.tirBest ?? 0)) s.tirBest = n; s.tir = null; ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-metro-door-closing-two-tone-chime.mp3", position: ctx.self.feetPosition, volume: 0.5 }, { audience: { player: ctx.self.id } }); }
    // ПОСАДКА: the doors closed with me at them: the train takes me into the fight (its map, 3 на 3; together online, alone vs bots)
    const B = ctx.place.state?.board;
    if (B && B.at !== m.boarded && ctx.now() - B.at < 120000 && B.riders?.includes(ctx.self.id)) {
      m.boarded = B.at;
      ctx.emit("screenFlash", { color: "#000000", duration: 0.9, intensity: 1 }, { audience: { player: ctx.self.id } });
      s.sel = { ...(s.sel ?? {}), map: B.map, mode: B.mode ?? "tdm3", online: !!B.online, page: null };
      goFight(ctx);
    }
    return;
  } else if (m.lobbyHands) { if (m.knifeId && ctx.getObject(m.knifeId)) ctx.destroy(m.knifeId); m.knifeId = null; m.lobbyHands = false; ctx.self.bones = holdBones(ctx.self.id, { Spine1: { visibleInFirstPerson: false }, "mixamorig:Spine1": { visibleInFirstPerson: false }, Spine01: { visibleInFirstPerson: false } }, ctx.self.state.weapon); const tp = ctx.getObject(ctx.self.id + "/gun"); if (tp) tp.visible = true; }
  // the rifle others see on my body follows the weapon in my hands
  const gvar = gunVar(s), skin = (gvar && gvar !== "base" ? gvar : null), tpKey = s.weapon + "|" + skin + "|" + GUN_FIT; // GUN_FIT: a new fit re-dresses a body already carrying the gun
  if (m.tpWeapon !== tpKey && ctx.getObject(ctx.self.id + "/gun")) { m.tpWeapon = tpKey; m.gripKey = null; showWeapon(ctx, ctx.self.id, s.weapon, skin); }
  // ЗА СПИНОЙ (creator 2026-11-30, PUBG reference): the next long gun you would swap to rides slung across the back, muzzle down to the right
  { const list = ladder(ctx) ? [] : carried(ctx);
    const nx = s.dead || inLobby(ctx) || isHub(ctx) ? null : s.holstered ? s.weapon : list.length > 1 ? list[(list.indexOf(s.weapon) + 1) % list.length] : null;
    { const hg = ctx.getObject(ctx.self.id + "/gun"), want = !s.holstered && s.tpose !== true; if (hg && hg.visible !== want && !inLobby(ctx)) hg.visible = want; } // УБРАНО: the hands are empty
    const bk = null; /* creator 2026-12-05 «оружие за спиной вообще убери»: no gun slung on the back, anywhere */ void nx;
    if (m.backW !== bk + "|" + GUN_FIT + "|" + czBag(ctx) + "|b2") { m.backW = bk + "|" + GUN_FIT + "|" + czBag(ctx) + "|b2"; const id = ctx.self.id + "/backgun", o = ctx.getObject(id);
      const model = bk ? (bk === "sniper" ? SNIPER_TP : bk === "ak74" ? AK_TP : LONG_TP[bk] ?? M4_MODEL) : null;
      if (!bk) { if (o) o.visible = false; }
      else if (o) { o.model = model; o.visible = true; if (o.attachment?.bone !== backBone(ctx)) o.attachment = { bone: backBone(ctx) }; o.rotation = backRot(ctx); o.feetPosition = backPos(ctx); }
      else ctx.spawn("backgun", { parent: ctx.self.id, attachment: { bone: backBone(ctx) }, feetPosition: backPos(ctx), rotation: backRot(ctx), model, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 40 }, interpolation: null }); }
    else if (!bk && now >= (m.backChk ?? 0)) { m.backChk = now + 1000; const o = ctx.getObject(ctx.self.id + "/backgun"); if (o && o.visible) o.visible = false; } } // creator 2026-12-01 «убери у меня за спиной ствол»: no slung rifle in the metro, whatever showed it again
  // the viewmodel, mine alone
  // a viewmodel from an older build (left hand baked into the gun) is replaced once
  const VM = "12|" + (s.weapon ?? "m4") + "|" + skin, RF = RIFLES[s.weapon] ?? RIFLES.m4;
  if (m.gunId && m.vm !== VM) { for (const id of [m.gunId, m.handId, m.magId, m.rArmId]) if (id && ctx.getObject(id)) ctx.destroy(id); m.gunId = m.handId = m.magId = m.rArmId = null; }
  if (s.weapon === "sniper" && !FP.sniper && (!m.gunId || !ctx.getObject(m.gunId) || !m.handId || !ctx.getObject(m.handId))) {
    for (const id of [m.gunId, m.handId, m.magId, m.rArmId]) if (id && ctx.getObject(id)) ctx.destroy(id);
    m.vm = VM; m.rig = false;
    const vm = { audience: "local", scope: "session", interpolation: null, castShadow: false };
    m.gunId = ctx.spawn({ ...vm, feetPosition: { attach: "camera", ...SN.HIP, fov: 52 }, model: skinned(SN.model, "sniper", skin), sockets: { muzzle: [0, 0.168, -0.6] } });
    s.gunId = m.gunId;
    m.rArmId = ctx.spawn({ ...vm, parent: m.gunId, feetPosition: SN.R, rotation: R_ARM.rot, model: R_ARM.model });
    m.handId = ctx.spawn({ ...vm, parent: m.gunId, feetPosition: SN.L, rotation: L_ARM.rot, model: L_ARM.model });
    m.magId = ctx.spawn({ ...vm, parent: m.gunId, feetPosition: SN.BOLT, model: SN.bolt }); // the bolt rides where the M4's magazine did
  }
  if (!m.gunId || !ctx.getObject(m.gunId) || !m.handId || !ctx.getObject(m.handId)) {
    for (const id of [m.gunId, m.handId, m.magId, m.rArmId]) if (id && ctx.getObject(id)) ctx.destroy(id);
    m.vm = VM;
    const rig = !!FP[s.weapon ?? "m4"];
    m.gunId = ctx.spawn({ audience: "local", scope: "session", interpolation: null, castShadow: false, feetPosition: { attach: "camera", ...(s.weapon === "sniper" ? SN.HIP : RF.HIP), fov: 52 },
      model: rig ? { ...skinned(FP[s.weapon ?? "m4"], s.weapon ?? "m4", skin), animation: { clip: "idle", loop: "loop" } } : skinned(RF.model, s.weapon ?? "m4", skin), sockets: { muzzle: s.weapon === "sniper" ? [0, 0.168, -0.6] : RF.muzzle } }); // the creator's M4 (art/m4/build.py), origin at the grip
    s.gunId = m.gunId; m.rig = rig; m.clip = "idle";
    if (rig) { m.handId = m.gunId; m.rArmId = m.magId = null; }
    // the left hand and the magazine move on their own for the reload
    // the creator's camo arms (art/fp-arms/build.py): the right on the grip, the left on the handguard, moving for the reload
    if (!rig) m.rArmId = ctx.spawn({ parent: m.gunId, audience: "local", scope: "session", interpolation: null, castShadow: false, feetPosition: RF.R, rotation: R_ARM.rot, model: R_ARM.model });
    if (!rig) m.handId = ctx.spawn({ parent: m.gunId, audience: "local", scope: "session", interpolation: null, castShadow: false, feetPosition: RF.L, rotation: L_ARM.rot, model: L_ARM.model });
    if (!rig && !RF.magHidden) m.magId = ctx.spawn({ parent: m.gunId, audience: "local", scope: "session", interpolation: null, castShadow: false, feetPosition: { x: 0, y: 0, z: 0 }, model: RF.mag });
  }
  // team placement and round resets
  if (s.team && m.placedTeam !== s.team) { m.placedTeam = s.team; m.round = P.roundId; econ(ctx); respawn(ctx); }
  if (P.roundId != null && m.round !== P.roundId) { m.round = P.roundId; s.gg = 0; s.ggWin = null; if (s.team) { econ(ctx); respawn(ctx); } }
  if (s.shop && !canBuy(ctx)) s.shop = false; // the shop shuts when buy time ends
  // console: wh — every enemy outlined red through walls, on this player's screen alone; set once per foe, cleared when off or the foe falls
  if (ctx.now() >= (m.whAt ?? 0)) {
    m.whAt = ctx.now() + 500;
    const lit = m.whLit ?? (m.whLit = {}), now = {};
    if (s.wh && !s.team && isRaid(ctx)) { // в рейде: every raider bot, and fighters outside your squad
      for (const p of ctx.place.players) if (p.id !== ctx.self.id && !p.state?.dead && !(ctx.self.party?.id && p.party?.id === ctx.self.party.id)) now[p.id] = { hp: Math.max(0, Math.round(p.state?.hp ?? C.hp)), w: p.state?.weapon ?? "" };
      for (const b of ctx.query({ tags: ["bot"], center: { x: 0, y: 0, z: 0 }, radius: 600 })) if (!b.state?.dead && (b.state?.hp ?? 1) > 0) now[b.id] = { hp: Math.max(0, Math.round(b.state.hp ?? C.hp)), w: b.state.weapon ?? "ak" };
    }
    if (s.wh && s.team) {
      for (const p of ctx.place.players) if (p.id !== ctx.self.id && p.state?.team && p.state.team !== s.team && !p.state.dead) now[p.id] = { hp: Math.max(0, Math.round(p.state.hp ?? C.hp)), w: p.state.weapon ?? "" };
      for (const b of ctx.query({ tags: ["bot"], excludeTags: [s.team], center: { x: 0, y: 0, z: 0 }, radius: 600 })) if (!b.state?.dead) now[b.id] = { hp: Math.max(0, Math.round(b.state.hp ?? C.hp)), w: b.state.weapon ?? "m4" };
    }
    const me = { audience: { player: ctx.self.id } };
    const list = Object.entries(now).map(([id, v]) => ({ id, hp: v.hp, w: v.w })), key = JSON.stringify(list);
    if (key !== m.whKey) { m.whKey = key; s.whFoes = list.length ? list : null; } // hp and gun of each foe, written only when one changes
    for (const id in now) if (!lit[id]) { ctx.emit("highlightSet", { target: id, color: "#ff2a2a", style: "xray", width: 3, intensity: 2, fill: "#ff2a2a" }, me); lit[id] = 1; }
    for (const id in lit) if (!now[id]) { ctx.emit("highlightClear", { target: id }, me); delete lit[id]; }
  }
  if (s.adminAmmo && isAdminEmail(ctx) && !s.dead && s.mag < stats(s).mag) { s.mag = stats(s).mag; s.reloading = false; } // АДМИН: ПАТРОНЫ ∞
  if (s.infAmmo && !s.dead && s.mag < stats(s).mag) { s.mag = stats(s).mag; s.reloading = false; } // console: infammo
  // РАНЕН (creator's pick #22): a body shot that would kill, with a living person on your side, drops you to the floor
  // instead: you crawl, can't fire, bleed out in 15 s; a teammate holding ИСПОЛЬЗОВАТЬ beside you for 3 s stands you up at 30
  const DOWN = { bleedMs: 15000, reviveMs: 3000, reach: 1.8, hp: 30 }; // her picks
  if (!s.dead && !s.downed && (s.hp ?? C.hp) <= 0 && !s.lastBy?.head && s.lastBy?.w !== "knife" && now - (s.upAt ?? -1e9) > 4000 && !inLobby(ctx) && s.team && (ctx.place.players ?? []).some((p) => p.id !== ctx.self.id && p.state?.team === s.team && !p.state.dead && !p.state.downed)) {
    s.downed = { at: now }; s.hp = 1; s.crouch = false; s.prone = false; s.sprint = false; s.ads = false; m.adsOn = false; s.reloading = false; s.rev = 0;
    ctx.emit("screenShake", { intensity: 0.35, duration: 0.2 }, { audience: { player: ctx.self.id } });
    ctx.emit("playSound", { clip: SND.flesh, position: ctx.self.feetPosition, volume: 0.8, pitch: 0.8 });
  }
  if (s.downed && !s.dead) {
    if ((s.rev ?? 0) >= 1) { s.downed = null; s.rev = 0; s.hp = DOWN.hp; s.crouch = false; s.upAt = now; s.hitAt = now; }
    else if (now - s.downed.at > DOWN.bleedMs) { s.downed = null; s.hp = 0; }
    else { if (s.crouch) s.crouch = false; const v = ctx.self.velocity; ctx.self.velocity = { x: v.x * 0.3, y: Math.min(v.y, 0), z: v.z * 0.3 }; if (s.hp > 1) s.hp = 1; } // РАНЕН (creator 2026-12-01 «раненый боец ползает»): he lies on the ground and crawls, the pack's prone crawl
  }
  if (s.dead && s.downed) s.downed = null;
  if (s.prone && !s.dead) { if (s.downed || s.flying) s.prone = false; else { const v = ctx.self.velocity; ctx.self.velocity = { x: v.x * 0.28, y: Math.min(v.y, 0), z: v.z * 0.28 }; if (s.sprint) s.sprint = false; } } // ЛЁЖА: a crawl, about 0.9 m/s (her pick), no jump
  if (!s.dead && !s.downed && s.raid?.kit && isRaid(ctx)) { // ВЕС: armour and a full pack slow him (royale.yml weight)
    const W = ROYALE.weight ?? {}, k = s.raid.kit, fill = Math.min(1, bagW(s.raid.bag) / Math.max(1, s.raid.slots ?? 1));
    const sw = (g) => ROYALE.skinStats?.[k.skin?.[g]]?.weight ?? 1; // ВИДЫ: кобра легче, стальной фронт тяжелее
    const mul = Math.max(W.min ?? 0.7, 1 - (k.armor ?? 0) * (W.armorPerLvl ?? 0) * sw("armor") - (k.helmet ?? 0) * (W.helmetPerLvl ?? 0) * sw("helmet") - fill * (W.bagFull ?? 0) * sw("bag") - [k.gun, k.gun2].filter(Boolean).reduce((a, w) => a + (W.gunPer ?? 0) * (ROYALE.gunStats?.[s.mr?.wearGun?.[w]]?.weight ?? 1), 0));
    const bl = s.holstered ? ROYALE.blades?.[s.mr?.blade] : null, mul2 = mul * (1 + (bl?.speed ?? 0)); // ГРОЗОВОЙ ВЕРШИТЕЛЬ: +5% в руках
    m.weightMul = mul2; if (Math.abs(mul2 - 1) > 0.001) { const mul = mul2; const v = ctx.self.velocity; ctx.self.velocity = { x: v.x * mul, y: v.y, z: v.z * mul }; } }
  // РАДИАЦИЯ (creator 2026-12-01 «добавишь зоны с радиацией… механику которая наносит урон»): zones/<zone>.yml rad spots; dose eases
  // from 0 at the rim to dps at the centre, stepped 4× a second; the vest's свинцовая пластина (royale.yml acc radImmune) shuts it out
  if (!s.dead && s.raid?.zone && isRaid(ctx) && now >= (m.radAt ?? 0)) {
    m.radAt = now + 250; const f = ctx.self.feetPosition, Z = PZONES[s.raid.zone];
    let lvl = 0, hot = null; for (const r of Z?.rad ?? []) { const k = 1 - Math.hypot(f.x - r.x, f.z - r.z) / r.r; if (k > 0 && k * r.dps > lvl) { lvl = k * k * r.dps + k * r.dps * 0.25; hot = r; } }
    const lead = (s.raid.kit?.acc ?? []).some((v) => ROYALE.acc?.items?.[v]?.radImmune) || !!ROYALE.blades?.[s.mr?.blade]?.radImmune; // КЕРАМБИТ «ПАЛЯЩЕЕ СОЛНЦЕ»: при экипировке
    const show = lvl > 0 ? { n: hot.name, l: Math.round(lvl * 10) / 10, lead } : null;
    if (JSON.stringify(show) !== JSON.stringify(s.rad ?? null)) s.rad = show;
    if (lvl > 0) {
      if (!lead && !s.downed && !s.adminGod) { s.hp = (s.hp ?? C.hp) - lvl * 0.25; s.lastBy = { id: null, name: "РАДИАЦИЯ", team: null, head: false, w: "rad" }; }
      if (now >= (m.geigerAt ?? 0)) { m.geigerAt = now + Math.max(90, 700 - lvl * 70); ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-geiger-counter-single-sharp-click.mp3", position: { x: f.x, y: f.y + 1.2, z: f.z }, volume: 0.35 + Math.min(0.4, lvl * 0.05), pitch: 0.9 + ctx.random() * 0.25 }, { audience: { player: ctx.self.id } }); }
    }
  } else if (s.rad && (!s.raid || s.dead)) s.rad = null;
  // ВЫБРОС (creator 2026-12-02): during the wave, open sky burns; a roof within BLOW.roof m over the head is cover. Judged here 2× a second
  { const bp = s.raid?.at && isRaid(ctx) ? blowPhase(ctx.place.state?.blow, now) : null;
    if (bp === "hit" && !s.dead && now >= (m.blowAt ?? 0)) {
      m.blowAt = now + 500; const f = ctx.self.feetPosition;
      const roof = !!raycast(ctx, { x: f.x, y: f.y + 1.9, z: f.z }, { x: 0, y: 1, z: 0 }, { distance: BLOW.roof, bodies: "static", physicsOnly: true });
      if (s.blowOpen !== !roof) s.blowOpen = !roof;
      if (!roof && !s.downed && !s.adminGod) { s.hp = (s.hp ?? C.hp) - BLOW.dps * 0.5; s.lastBy = { id: null, name: "ВЫБРОС", team: null, head: false, w: "rad" }; ctx.emit("screenShake", { intensity: 0.15, duration: 0.2 }, { audience: { player: ctx.self.id } }); }
    } else if (bp !== "hit" && s.blowOpen != null) s.blowOpen = null; }
  // ПОДНЯТЬ: a downed teammate within reach shows the button; held, my machine fills his bar 4× a second
  if (!s.dead && !s.downed && now >= (m.revAt ?? 0)) {
    m.revAt = now + 250; const f = ctx.self.feetPosition;
    const d = (ctx.place.players ?? []).find((p) => p.id !== ctx.self.id && p.state?.downed && p.state.team === s.team && !p.state.dead && Math.hypot(p.feetPosition.x - f.x, p.feetPosition.z - f.z) < DOWN.reach);
    const nd = d ? { id: d.id, name: d.displayName ?? "Игрок" } : null;
    if ((s.nearDowned?.id ?? null) !== (nd?.id ?? null)) s.nearDowned = nd;
    if (d && s.use) { const t = ctx.getObject(d.id); if (t) { t.state.rev = Math.min(1, (t.state.rev ?? 0) + 0.25 / (DOWN.reviveMs / 1000)); if (t.state.rev >= 1) gainXp(ctx, 25, "поднял напарника"); } }
  }
  // death and the quick way back
  if (!s.dead && (s.hp ?? C.hp) <= 0) {
    s.streak = 0; s.mortar = false; s.stabTarget = null; s.use = false; s.dead = true; s.deaths = (s.deaths ?? 0) + 1; s.killedBy = s.lastBy ?? null; s.deadAt = now; { const f = ctx.self.feetPosition; ctx.place.state.deathPts = [...(ctx.place.state.deathPts ?? []), [Math.round(f.x * 2) / 2, Math.round(f.y * 2) / 2, Math.round(f.z * 2) / 2]].slice(-150); } /* КАРТА СМЕРТЕЙ (admin) */ s.ads = false; s.reloading = false;
    m.adsOn = false;
    if (!ladder(ctx) && !String(ctx.place.mintedFrom ?? ctx.place.id ?? "").startsWith("range")) dropWeapon(ctx, ctx.self.feetPosition, s.weapon, s.mag, s.reserve); // ДРОП: the gun falls where you fall
    // ПОВТОР УБИЙСТВА: after the fall, the last seconds again over the killer's shoulder, looking at you
    const kid = s.killedBy?.id; m.killcam = kid && kid !== ctx.self.id && ctx.getObject(kid) ? { id: kid, at: now + 1200 } : null;
    m.respawnAt = now + C.respawnMs + (m.killcam ? C.killcamMs : 0);
    ctx.emit("screenShake", { intensity: 0.4, duration: 0.25 }, { audience: { player: ctx.self.id } });
    knock(ctx.self); // others see you thrown along the shot
  }
  if (s.dead) {
    ctx.self.velocity = { x: 0, y: ctx.self.velocity.y + ctx.place.gravity.y * dt, z: 0 };
    ctx.self.vignette = 0; // the red death screen is ui.js's, fading with s.deadAt
    { const gd = m.gunId && ctx.getObject(m.gunId); if (gd && gd.visible !== false) gd.visible = false; const ad = m.armT && ctx.getObject(m.armT); if (ad && ad.visible !== false) ad.visible = false; } // dead: no gun or hands in your eye (creator, 2026-11-29)
    if (m.killcam && now >= m.killcam.at) { const kc = m.killcam; m.killcam = null; if (ctx.getObject(kc.id)) ctx.emit("replay", { from: s.deadAt - 2600, to: s.deadAt + 400, scale: 0.85, camera: { parent: kc.id, eye: { x: 0.35, y: 1.8, z: 1.3 }, aim: ctx.self.id, fov: 55 } }, { audience: { player: ctx.self.id } }); }
    { // НАБЛЮДЕНИЕ (creator's pick #29): one life a round: after the killcam the eye rides behind a living teammate; checked 3× a second
      const oneLife = modeOf(ctx).respawn === false && !((P?.phase ?? "waiting") === "waiting" && !isSolo(ctx));
      if (oneLife && !m.killcam && now >= (m.specAt ?? 0) && now - (s.deadAt ?? now) > (C.killcamMs ?? 0) + 1600) {
        m.specAt = now + 330;
        const mates = [...ctx.place.players.filter((p) => p.id !== ctx.self.id && p.state?.team === s.team && !p.state.dead).map((p) => ({ id: p.id, name: p.displayName ?? "Игрок" })),
          ...ctx.query({ tags: ["bot"], center: { x: 0, y: 0, z: 0 }, radius: 600 }).filter((b) => b.state?.team === s.team && !b.state.dead && (b.state.hp ?? 1) > 0).map((b) => ({ id: b.id, name: b.state.name ?? "Боец" }))];
        let i = Math.max(0, mates.findIndex((x) => x.id === s.spec?.id));
        if (m.specNext) { m.specNext = false; i = mates.length ? (i + 1) % mates.length : 0; }
        const pick = mates[i] ?? null;
        if ((s.spec?.id ?? null) !== (pick?.id ?? null)) s.spec = pick ? { id: pick.id, name: pick.name, n: mates.length } : null;
      } else if (!oneLife && s.spec) s.spec = null;
    }
    if (now >= m.respawnAt && (modeOf(ctx).respawn !== false || ((P?.phase ?? "waiting") === "waiting" && !isSolo(ctx)))) respawn(ctx); // warm-up deaths come back even in bomb mode // bomb: one life a round, back at the next round
    return;
  }
  // ДРОП: a gun on the ground within reach shows the ПОДОБРАТЬ button; looked for 5× a second, written on change
  if (now >= (m.dropAt ?? 0)) { m.dropAt = now + 200; const d = ladder(ctx) ? null : ctx.query({ tags: ["drop"], radius: DROP_REACH })[0]; const nd = d && d.state?.w ? { id: d.id, w: d.state.w } : null; if ((s.nearDrop?.id ?? null) !== (nd?.id ?? null)) s.nearDrop = nd; }
  // reload, regen
  if (s.reloading && now >= m.reloadUntil) { const need = stats(s).mag - s.mag, take = Math.min(need, s.reserve); s.mag += take; s.reserve -= take; s.reloading = false; }
  if (m.cycleAt && now >= m.cycleAt && !m.cycleSnd) { m.cycleSnd = true; ctx.emit("playSound", { clip: SND.bolt, position: ctx.self.feetPosition, volume: 0.75 }); }
  // the scope: once the eye is down the tube, the rifle leaves the picture and the HUD draws the glass
  const scoped = SCOPED(s.weapon) && m.adsOn && m.ads > 0.85 && !s.reloading;
  if (!!s.scoped !== scoped) s.scoped = scoped;
  // no self-healing (creator 2026-12-01 «убрать самолечение, лечение только аптечками»): health comes back only from a medkit or a respawn
  // hurt: a pulse that rises as you bleed
  const hurt = (miniKey(ctx) === "ev-onehp" ? 0 : Math.max(0, (70 - s.hp) / 70) * 0.32) + (now - (s.hitAt ?? -1e9) < 220 ? 0.14 : 0);
  if (Math.abs((m.vig ?? 0) - hurt) > 0.01) { m.vig = hurt; ctx.self.vignette = hurt; }
  // the gun's pose
  const gun = ctx.getObject(m.gunId); if (!gun) return;
  m.ads += ((m.adsOn ? 1 : 0) - m.ads) * Math.min(1, dt * 14);
  { const sn2 = m.snap ?? 1; m.kickV += (-200 * sn2 * sn2 * m.kick - 15 * sn2 * m.kickV) * dt; } m.kick += m.kickV * dt;
  m.pullX *= Math.max(0, 1 - dt * 6); m.pullY *= Math.max(0, 1 - dt * 6);
  m.swayX += (m.pullX - m.swayX) * Math.min(1, dt * 14); m.swayY += (m.pullY - m.swayY) * Math.min(1, dt * 14);
  m.rel += ((s.reloading ? 1 : 0) - m.rel) * Math.min(1, dt * 9);
  m.spr = (m.spr ?? 0) + ((s.sprint ? 1 : 0) - (m.spr ?? 0)) * Math.min(1, dt * 10);
  // landing dip and jump lift
  const gr = !!ctx.self.grounded, vy = ctx.self.velocity.y;
  if (gr && m.wasAir) m.landV = (m.landV ?? 0) - Math.min(1.6, Math.abs(m.airVy ?? 0) * 0.12);
  m.wasAir = !gr; if (!gr) m.airVy = vy;
  m.landV = (m.landV ?? 0) + (-160 * (m.land ?? 0) - 16 * (m.landV ?? 0)) * dt; m.land = (m.land ?? 0) + m.landV * dt;
  const air = gr ? 0 : Math.max(-1, Math.min(1, vy / 10));
  const v = ctx.self.velocity, sp = Math.hypot(v.x, v.z), w = Math.min(1, sp / 5) * (1 - m.ads * 0.85) * (gr ? 1 : 0.2), t = now / 1000;
  // stride: walk 9 rad/s, sprint 12 and much wider
  m.ph = (m.ph ?? 0) + dt * (9 + m.spr * 3) * Math.min(1, sp / 3 + 0.2);
  const amp = 1 + m.spr * 2.4;
  const bobX = Math.sin(m.ph) * 0.012 * w * amp, bobY = Math.abs(Math.cos(m.ph)) * 0.011 * w * amp;
  const breathe = Math.sin(t * 1.6) * 0.004 * (1 - m.ads * 0.7), breatheR = Math.sin(t * 0.8) * 0.6;
  const sw = 1 - m.ads * 0.8;
  // reload choreography
  const sn = s.weapon === "sniper";
  const R0 = sn ? sniperPose(ctx, s, m, now) : reloadPose(s.reloading ? 1 - Math.max(0, (m.reloadUntil - now) / (m.reloadMs ?? C.reloadMs)) : 0, s.reloading, m, ctx);
  const R = m.rig ? { ...R0, gx: 0, gy: 0, gz: 0, yaw: 0, pitch: 0, roll: 0 } : R0;
  const S = m.spr, H = sn ? SN.HIP : RF.HIP, A = sn ? SN.ADS : RF.ADS;
  // a swap: the old rifle is gone, the new one rises into the hands
  const up = Math.min(1, (now - (m.swapAt ?? -1e9)) / 420), drop = (1 - ss(up)) * 0.28, swing = drop * 110; // rises rolled in from the right
  const gv = !s.scoped && !s.dead; if (gun.visible !== gv) gun.visible = gv; // dead: the death cam shows the body, not the rifle in your eye
    gun.feetPosition = { attach: "camera",
    x: lerp(H.x, A.x, m.ads) + (m.swayX + bobX) * sw + S * 0.06 + R.gx,
    y: lerp(H.y, A.y, m.ads) + (m.swayY + bobY + breathe) * sw + m.kick * (0.03 - m.ads * 0.02) + R.gy - S * 0.07 + m.land * 0.05 - air * 0.02 - drop,
    depth: Math.max(0.065, lerp(H.depth, A.depth, m.ads) - m.kick * 0.2 + R.gz - S * 0.04), // never inside the camera's near plane (the АК at the sight sat at 0.03)
    fov: lerp(52, 40, m.ads) };
  gun.rotation = {
    yaw: HIP_ROT.yaw * (1 - m.ads) + RF.ADS_ROT.yaw * m.ads - m.swayX * 140 * sw + S * 38 + R.yaw + Math.sin(m.ph) * 3 * S - m.kick * (m.kickSide ?? 0) * 6 * (1 - m.ads * 0.7),
    pitch: HIP_ROT.pitch * (1 - m.ads) + (sn ? 0 : RF.ADS_ROT.pitch) * m.ads - drop * 120 + m.kick * (9 - m.ads * 6) * (m.flip ?? 1) + m.swayY * 140 * sw + R.pitch - S * 14 + m.land * 6 + air * 3 + breatheR * 0.4 * sw,
    roll: HIP_ROT.roll * (1 - m.ads) - m.swayX * 70 * sw - swing + R.roll - m.kick * (m.kickSide ?? 0) * 5 - S * 18 + Math.cos(m.ph) * 4 * S };
  if (m.rig) {
    if (m.inspectAt && now - m.inspectAt > (INSPECT_MS[s.weapon] ?? 3200)) m.inspectAt = null;
    const cycling = s.weapon === "sniper" && m.cycleAt && now >= m.cycleAt && now < m.cycleUntil;
    const want = s.reloading ? "reload" : cycling ? "bolt" : m.inspectAt ? "inspect" : "idle";
    if (m.clip !== want) { m.clip = want; gun.anim.vm = { clip: want, loop: want === "idle", blend: 0.15 }; }
  } else inspectPose(ctx, m, now, gun, s.weapon);
  throwPose(ctx, m, now, gun);
  if (m.rig) return; // hands and magazine live in the rig's clips
  const hand = ctx.getObject(m.handId), mag = ctx.getObject(m.magId);
  if (sn) {
    const rArm = ctx.getObject(m.rArmId);
    if (rArm) rArm.feetPosition = { x: SN.R.x + R.rx, y: SN.R.y + R.ry, z: SN.R.z + R.rz };
    if (hand) hand.feetPosition = { x: SN.L.x + R.hx, y: SN.L.y + R.hy, z: SN.L.z + R.hz };
    if (mag) mag.feetPosition = { x: SN.BOLT.x, y: SN.BOLT.y, z: SN.BOLT.z + R.bz };
    return;
  }
  if (hand) {
    // the reload track was laid from the old handguard spot; on the M4 the hand rests higher and further back, so the track shifts by RELOAD_SHIFT as the hand leaves
    const away = Math.min(1, Math.hypot(R.hx, R.hy, R.hz) / 0.15);
    hand.feetPosition = { x: RF.L.x + R.hx - 0.01 * away, y: RF.L.y + R.hy - 0.04 * away, z: RF.L.z + R.hz - 0.08 * away };
    // while the hand works the magazine the forearm drops away under the gun, so the hand reads, not the sleeve
    hand.rotation = { yaw: L_ARM.rot.yaw + 20 * away, pitch: L_ARM.rot.pitch - 25 * away, roll: L_ARM.rot.roll };
  }
  if (mag) { mag.feetPosition = { x: RF.MAG.x + R.mx, y: RF.MAG.y + R.my, z: RF.MAG.z + R.mz }; mag.rotation = { yaw: 0, pitch: R.mp, roll: R.mr }; if (mag.visible !== R.mv) mag.visible = R.mv; }
}

// ПЕРЕЗАРЯДКА И ОСМОТР ОТ ТРЕТЬЕГО ЛИЦА (creator 2026-11-30): the body's gun rides Spine2 and the hands reach for it, so moving
// the gun moves the arms. Reload: the gun cants, the left hand drops to the magazine, it falls away and a fresh one goes in.
// Inspect: the gun lifts and turns over to show its side. Written at ~12 Hz; the engine smooths between. Her picks for the angles.
// ХВАТ ПО ПРИЦЕЛУ (creator 2026-11-30 «почему криво держу оружие», «смотрит вбок»): over the shoulder the rifle's barrel is held
// on the crosshair whatever clip plays: a few times a second the drawn barrel is read and the torso turned onto the aim, the chest
// (Spine02) first and the hips the rest («сначала торс, потом ноги»); Spine01 pitch follows the camera's pitch. Running, the same
// loop holds port arms (RUN_AIM) square to the run. Measured on this rig: Hips/Spine02/Spine01 are its bones; Spine1/Spine2 do nothing.
const qrot = (q, v) => { const { x, y, z, w } = q, ix = w * v.x + y * v.z - z * v.y, iy = w * v.y + z * v.x - x * v.z, iz = w * v.z + x * v.y - y * v.x, iw = -x * v.x - y * v.y - z * v.z;
  return { x: ix * w - iw * x - iy * z + iz * y, y: iy * w - iw * y - iz * x + ix * z, z: iz * w - iw * z - ix * y + iy * x }; };
const wrapD = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
function tpvAim(ctx, s, m, now) {
  const Bn = ctx.self.bones;
  if (!s.tpv || !Bn || s.dead || m.tpAnim === "i") return;
  if (now < (m.aimAt ?? 0)) return; m.aimAt = now + AIM.everyMs;
  if (m.aimW !== s.weapon) { m.aimW = s.weapon; m.aimT = 0; m.aimP = 0; m.aimPin = 0; } // a new gun starts square
  const gq = ctx.getObject(ctx.self.id + "/gun")?.worldRotation; if (!gq || gq.w == null) return;
  const f = qrot(gq, { x: 0, y: 0, z: -1 }), gy = Math.atan2(-f.x, -f.z) * 57.2958, gp = Math.asin(Math.max(-1, Math.min(1, f.y))) * 57.2958;
  const body = ctx.self.worldRotation?.yaw ?? 0, cam = ctx.self.camera?.rotation ?? {}, run = m.gunHold === "run", faceCam = s.turnTo !== "movement";
  const ty = run ? body + RUN_AIM.yaw : faceCam ? (cam.yaw ?? body) : body;
  const tp = run ? RUN_AIM.pitch : faceCam ? Math.max(-AIM.pitchMax, Math.min(AIM.pitchMax, cam.pitch ?? 0)) : 0;
  const ey = wrapD(ty - gy), ep = tp - gp;
  if (Math.abs(wrapD(body - (cam.yaw ?? body))) > 100 && faceCam && !run) return; // mid-turn: the body's own turn catches up first
  if (Math.abs(ey) > AIM.dead) m.aimT = Math.max(-AIM.yawMax, Math.min(AIM.yawMax, (m.aimT ?? 0) + ey * AIM.gain));
  if (Math.abs(ep) > AIM.dead && !run) m.aimP = Math.max(-AIM.pitchMax, Math.min(AIM.pitchMax, (m.aimP ?? 0) - ep * AIM.gain));
  if (run) m.aimP = 0;
  { const pinned = Math.abs(m.aimP ?? 0) >= AIM.pitchMax - 0.5 || Math.abs(m.aimT ?? 0) >= AIM.yawMax - 0.5; m.aimPin = pinned ? (m.aimPin ?? 0) + 1 : 0; if (m.aimPin > 6) { (m.aimOpen ??= {})[s.weapon] = true; m.aimPin = 0; } }
  if (true) { m.aimT = 0; // measured 2026-11-30: the drawn barrel reads ~43° off on every rifle (ak74 too) though it points true, so the chase twisted the spine to its limits («кривит», «смотрит вбок»): no chase, the stance holds and the spine follows the camera's pitch
    m.aimP = run ? 0 : Math.round(-tp * 0.55); } // ВЗГЛЯД ВВЕРХ-ВНИЗ (creator 2026-12-01 «смотрю в небо, а персонаж куда смотрит?»): Spine01 takes 55% of the look, Spine02 35%, the gun on the chest goes with them // this gun's barrel read is untrustworthy: no chase, the spine follows the camera's pitch gently // stuck on a limit ~1 s: the read is wrong for this gun, stand square instead of bending
  const T = m.aimT ?? 0, blade = run ? 0 : (TPV_BLADE[s.weapon] ?? 0), chest = Math.round(Math.max(-AIM.chestMax, Math.min(AIM.chestMax, T * 0.5 - blade))), hips = Math.round(T - chest), P = Math.round(m.aimP ?? 0);
  if (Bn.Hips?.yaw !== hips) Bn.Hips = { ...(Bn.Hips || {}), yaw: hips };
  const P2 = run ? 0 : Math.round(-tp * 0.35);
  if (Bn.Spine02?.yaw !== chest || Bn.Spine02?.pitch !== P2) Bn.Spine02 = { ...(Bn.Spine02 || {}), yaw: chest, pitch: P2 };
  if (Bn.Spine01?.pitch !== P) Bn.Spine01 = { ...(Bn.Spine01 || {}), pitch: P };
}
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
function tpGunAnim(ctx, s, m, now) {
  if (m.hubArmed || isHub(ctx) || s.dead) { m.tpAnim = null; return; }
  const rl = s.reloading && m.reloadUntil ? 1 - (m.reloadUntil - now) / (m.reloadMs || 2000) : null;
  const ins = !rl && m.inspectAt ? (now - m.inspectAt) / (INSPECT_MS[s.weapon] ?? 3200) : null;
  const kind = rl != null && rl >= 0 && rl < 1 ? "r" : ins != null && ins >= 0 && ins < 1 ? "i" : null;
  if (!kind && !m.tpAnim) return;
  if (kind && now < (m.tpAnimAt ?? 0)) return; m.tpAnimAt = now + 80;
  const g = ctx.getObject(ctx.self.id + "/gun"); if (!g) return;
  const HG = g.attachment?.bone === "RightHand" ? (PISTOLS.has(s.weapon) ? handGrip(s.weapon) : longInHand(s.weapon)) : null, RT = !HG && !g.attachment?.bone, B = HG ? HG.feetPosition : RT ? rootPos(s.weapon) : gunPos(s.weapon), R = HG ? HG.rotation : RT ? ROOT_ROT : gunRot(s.weapon), mag = ctx.getObject(ctx.self.id + "/gun/mag");
  if (!kind) { // done: everything back where it rides
    m.tpAnim = null; g.feetPosition = B; g.rotation = R; m.gunHold = null;
    if (mag) mag.feetPosition = { x: 0, y: 0, z: 0 };
    if (m.tpLeft) { m.tpLeft = false; const b = ctx.self.bones; if (b?.LeftHand?.reach && !s.crouch) b.LeftHand = handReach(ctx.self.id, "L", handsFor(s.weapon).L); }
    return;
  }
  m.tpAnim = kind;
  let dx = 0, dy = 0, dz = 0, roll = 0, pitch = 0, yaw = 0;
  if (kind === "r") {
    const w = ease(rl / 0.15) * (1 - ease((rl - 0.85) / 0.15));
    roll = 38 * w; pitch = -14 * w; dy = -0.06 * w; dx = 0.03 * w;
    const down = rl > 0.15 && rl < 0.82; // the left hand on the magazine while it is out
    if (down !== !!m.tpLeft && ctx.self.bones?.LeftHand) { m.tpLeft = down;
      ctx.self.bones.LeftHand = down ? { reach: { to: { object: ctx.self.id + "/gun", offset: { x: 0, y: -0.14, z: -0.02 } }, pole: { object: ctx.self.id, offset: { x: -0.6, y: -0.2, z: 0.2 } } } } : handReach(ctx.self.id, "L", handsFor(s.weapon).L); }
    if (mag) { const out = rl < 0.2 ? 0 : rl < 0.4 ? ease((rl - 0.2) / 0.2) : rl < 0.6 ? 1 : rl < 0.78 ? 1 - ease((rl - 0.6) / 0.18) : 0; mag.feetPosition = { x: 0, y: -0.3 * out, z: 0.02 * out }; }
  } else {
    const a = Math.sin(Math.PI * ease(ins)), b = Math.sin(Math.PI * 2 * ease(ins));
    dy = 0.07 * a; dz = -0.05 * a; roll = -62 * a; yaw = 18 * b; pitch = 8 * a;
  }
  g.feetPosition = { x: B.x + dx, y: B.y + dy, z: B.z + dz };
  g.rotation = { yaw: R.yaw + yaw, pitch: R.pitch + pitch, roll: R.roll + roll };
}

// ГАРДЕРОБ за UC (creator 2026-12-08): a locked fighter is bought once with mr.uc, then worn freely
function charPick(ctx, s, d) {
  if (d.c === undefined || (d.c !== null && !CHAR[d.c])) return;
  const me = { player: ctx.self.id }, c = d.c && CHAR[d.c], price = c?.uc ?? 0, owned = s.charOwned ?? [];
  if (c && price > 0 && !owned.includes(c.k)) {
    const have = s.mr?.uc ?? 0;
    if (have < price) { s.charMsg = { at: Date.now(), t: `НУЖНО ${price} UC · У ТЕБЯ ${have}` }; ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-ui-denied-buzz.mp3", position: ctx.self.feetPosition, volume: 0.5 }, { audience: me }); return; }
    s.mr = { ...s.mr, uc: have - price }; s.charOwned = [...owned, c.k]; s.charMsg = { at: Date.now(), t: `${c.name} КУПЛЕН · −${price} UC` };
    ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-coins-purchase-cash-register.mp3", position: ctx.self.feetPosition, volume: 0.6 }, { audience: me });
  }
  s.charSkin = d.c;
  ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-body-armor-vest-velcro-strap-on.mp3", position: ctx.self.feetPosition, volume: 0.6 }, { audience: me });
}
