import { animate } from "builtin/tween";
import { modesLocked } from "./launch.js"; // ЗАПУСК
// CONFLICT ZONE (creator's ask, 2026-11-30): the black market, the stash, the raid. Runs on the player's own machine
// from scripts/fps.js (onInput → mrInput, update → mrTick). Persistent: player.state.mr. In a raid: player.state.raid.
// mr = { cash, inv: { "armor:3": 1, "helmet:2": 1, "bag:1": 1, "gun:m4": 1 }, loot: { goldbar: 2 }, kit: { armor, helmet, bag, gun }, raids, outs, last }
// raid = { at, slots, bag: [{ k } | { g: "armor"|"helmet"|"bag"|"gun", lvl?, w? }], kit, open: id|null }
import R from "./data/royale.yml";
import CB from "./data/combat.yml"; // magazine sizes for each gun's own ammo
const magOf = (w) => CB[w]?.mag ?? CB.mag ?? 30;
import { medalBonus } from "./medals.js"; // МЕДАЛИ: +% к продаже добычи
import { dropSpec } from "./drop-models.js";
import Z_SEVER from "./data/zones/sever.yml";
import Z_GAVAN from "./data/zones/gavan.yml";
import Z_NERPA from "./data/zones/nerpa.yml";
import Z_CHAES from "./data/zones/chaes.yml";
import Z_NUSA from "./data/zones/nusa.yml";
import AD from "./data/airdrops.yml";
import { luck } from "./weekend.js";
import { HONOR, honOf, honView, rankOf, grant, honRaid, mProgress } from "./honor.js"; // НАГРАДЫ ЗА ЧЕСТЬ
// ЗОНЫ (creator 2026-12-01: «названия карт на те, которые ты предпочитаешь», «помощники смоделируют остальные карты»): her names
// ЭВАКУАЦИЯ ИЗ ПОДЗЕМЕЛЬЯ (creator 2026-12-07 «при победе джагернаута появлялась посередине зона эвакуации»): scripts/nusa/juggernaut.js writes place.state.juggExit
export function exitsOf(ctx, zk) { const Z = ZONES[zk] ?? ZONES.blockade, j = ctx?.place?.state?.juggExit; return j ? [...(Z.exits ?? []), j] : (Z.exits ?? []); }
export const ZONES = { blockade: { ...R.map, name: "ГЛУХОЙ КВАРТАЛ", place: "royale-solo", map: "royale", sub: "городок за стеной, рейдеры, три выхода", open: true },
  sever: { ...Z_SEVER, map: "cz-sever" }, gavan: { ...Z_GAVAN, map: "cz-gavan" }, nerpa: { ...Z_NERPA, map: "cz-nerpa" }, chaes: { ...Z_CHAES, map: "cz-chaes" }, nusa: { ...Z_NUSA, map: "cz-nusa" } };
// ЧАЭС (creator 2026-12-01 «доступна будет только в мультиплеере»): mpOnly zones open to a squad of live players (2+ in the bunker or matched)
// The standalone shell derives rights from the signed-in email: only
// artemit686@gmail.com (state.email) is an admin; the OWNER uid alone no
// longer counts, and a stale state.isAdmin from an old save is ignored.
const ADMIN_EMAIL = "artemit686@gmail.com";
const isAdm = (ctx) => String(ctx.self?.state?.email ?? "").trim().toLowerCase() === ADMIN_EMAIL;
// АДМИН: closed zones stay shut to players (НА ОБСЛУЖИВАНИИ); admins walk into ЧАЭС alone to test it
export const zoneOk = (ctx, k, mm) => !!ZONES[k]?.open && (isAdm(ctx) || !ctx.world.state?.adminClosed?.[ZONES[k].map ?? k]) && (!ZONES[k].mpOnly || !!mm || (ctx.place.players ?? []).length > 1 || isAdm(ctx));
// РЕЖИМЫ ЗОНЫ (creator 2026-12-05 «ЧАЭС всегда продвинутый, остальные базовый и продвинутый; на базовый хоть голым, на продвинутый нужна ценность выкладки»)
// Savi's picks: the advanced door wants 400 000 of kit; basic loot is thin, advanced rolls richer
export const TIER = { advMin: 400000, basic: { luck: 0.6, topKeep: 0.2, gearKeep: 0.2, rolls: 0 }, adv: { luck: 1.8, topKeep: 1, gearKeep: 1, rolls: 1 } }; // basic: the top tier and level 4+ gear survive a roll 1 time in 5 (rare, not never); adv: luck ×1.8 on rare rolls and trophies, one extra roll per box
const _TIERDOC = { };
export const tierOf = (zk, t) => (ZONES[zk]?.advOnly || zk === "chaes") ? "adv" : t === "adv" ? "adv" : "basic";
export function kitWorth(mr) { const K = mr?.kit ?? {}, P = (g, v) => (g === "gun" || g === "gun2" ? priceOf("gun", qKey(v, K.gq?.[g])) : R[g]?.[v]?.price) ?? 0;
  let v = 0; for (const g of ["gun", "gun2", "armor", "helmet", "bag"]) if (K[g]) v += P(g, K[g]);
  for (const a of K.acc ?? []) v += R.acc?.items?.[a]?.price ?? 0;
  for (const [k, n] of Object.entries(mr?.sup ?? {})) v += (R.supplies?.[k]?.price ?? 0) * (n || 0); return v; }
const RAID_SET = new Set(Object.values(ZONES).map((z) => z.place));
export const zoneOf = (k) => ZONES[k] ?? ZONES.blockade;
// НУСА (creator 2026-12-07): a zone may set its own length, 45 min base and an hour advanced
export const raidSecOf = (zk, tier) => { const Z = ZONES[zk] ?? {}; return (tier === "adv" ? Z.raidSecAdv : null) ?? Z.raidSec ?? R.raidSec; };

export const ROYALE = R;
export const RAID_PLACE = "royale-solo";
export const HUB_PLACE = "royale-hub"; // the mode's own main menu: a bunker, your soldier in the middle (creator 2026-11-30: «отдельный режим»)
export const isHub = (ctx) => String(ctx.place.mintedFrom ?? ctx.place.id ?? "") === HUB_PLACE;
export const isRaid = (ctx) => RAID_SET.has(String(ctx.place.mintedFrom ?? ctx.place.id ?? ""));
const SND = {
  buy: "cdn/moodboard-realistic-gritty/sfx-gun-shop-purchase-cash-click-and-gear-rattle.mp3",
  open: "cdn/moodboard-realistic-gritty/sfx-rummaging-through-wooden-crate-and-metal-locker-search.mp3",
  take: "cdn/moodboard-realistic-gritty/sfx-pick-up-item-into-backpack-zipper-rustle.mp3",
  wear: "cdn/moodboard-realistic-gritty/sfx-body-armor-vest-velcro-strap-on.mp3",
  sell: "cdn/moodboard-realistic-gritty/sfx-cash-register-coins-and-banknotes-counted.mp3",
  exit: "cdn/moodboard-realistic-gritty/sfx-helicopter-extraction-rotor-approach-radio-confirm.mp3",
  tick: "cdn/moodboard-realistic-gritty/sfx-geiger-counter-short-click-tick.mp3",
  heal: "cdn/moodboard-realistic-gritty/sfx-bandage-wrap-and-medkit-zip.mp3",
  deny: "cdn/moodboard-realistic-gritty/sfx-ui-error-buzz-short-low.mp3",
};
const SLOTS = ["armor", "helmet", "bag", "gun", "gun2"];
// КАЧЕСТВО ОРУЖИЯ (creator 2026-12-08): на складе ствол хранится как "gun:m4" (целая) или "gun:m4~5"; в руках kit.gun = "m4", kit.gq.gun = 5
export const qSplit = (v) => { const [w, q] = String(v ?? "").split("~"); return [w, Math.min(5, Math.max(1, +q || 3))]; };
export const qKey = (w, q) => (q && +q !== 3 ? `${w}~${q}` : w);
const rollQ = (ctx, L, best) => { const W = (R.gunQOdds ?? [0.3, 0.3, 0.24, 0.12, 0.04]).map((w, i) => (i >= 3 ? w * L : best && i < 2 ? 0 : w)); let r = ctx.random() * W.reduce((a, b) => a + b, 0); for (let i = 0; i < 5; i++) if ((r -= W[i]) < 0) return i + 1; return 3; };
const key = (g, v) => `${g === "gun2" ? "gun" : g}:${v}`; // the second gun (creator 2026-11-30: «брать два оружия») keeps its stash key "gun:<w>"
export const gearName = (g, v) => (g === "gun" ? null : R[g]?.[v]?.name) ?? String(v);
export const priceOf = (g, v) => (g === "sup" ? R.supplies?.[v]?.price : g === "gun" || g === "gun2" ? (([w, q]) => Math.round((R.guns[w]?.price ?? 0) * (R.gunQ?.[q]?.price ?? 1)))(qSplit(v)) : R[g]?.[v]?.price) ?? 0;
const me = (ctx, clip, vol = 0.8, pitch = 1) => ctx.emit("playSound", { clip, position: ctx.self.feetPosition, volume: vol, pitch }, { audience: { player: ctx.self.id } });

export function mrState(s) { // a fresh player's black-market account
  if (!s.mr) s.mr = { cash: R.startCash, inv: {}, loot: {}, kit: { armor: 0, helmet: 0, bag: 0, gun: null }, raids: 0, outs: 0, last: null };
  return s.mr;
}
// КОБРА / СТАЛЬНОЙ ФРОНТ ОТДЕЛЬНЫМИ ВЕЩАМИ (creator 2026-12-05 «сделай снаряжение кобра и стального фронта отдельными», «пусть теряются»):
// mr.vinv = { "helmet:5:cobra": n } on the shelf; the worn one is mr.kit[g] = level + mr.kit.skin[g] = variant; it rides the kit into the raid and dies with it
const vk = (g, l, v) => `${g}:${l}:${v}`;
const backTo = (mr, kit, g, v) => { const sk = (g === "armor" || g === "helmet" || g === "bag") ? kit?.skin?.[g] : null; if (sk) { mr.vinv = { ...(mr.vinv ?? {}) }; put(mr.vinv, vk(g, v, sk)); } else put(mr.inv, key(g, g === "gun" || g === "gun2" ? qKey(v, kit?.gq?.[g]) : v)); };
const setQ = (kit, g, q) => { kit.gq = { ...(kit.gq ?? {}) }; if (q && q !== 3) kit.gq[g] = q; else delete kit.gq[g]; };
const dropSkin = (mr, g) => { if (mr.kit?.skin?.[g]) { const sk = { ...mr.kit.skin }; delete sk[g]; mr.kit.skin = sk; } };
function vMigrate(mr) { if (mr.vMig) return; mr.vMig = true; const own = mr.skins ?? {}; mr.vinv = { ...(mr.vinv ?? {}) }; for (const k in own) if (own[k]) put(mr.vinv, k); const W = mr.wearSkin ?? {}; mr.kit = { ...mr.kit, skin: { ...(mr.kit?.skin ?? {}) } }; for (const g of ["armor", "helmet", "bag"]) { const v = W[`${g}:${mr.kit[g]}`]; if (v && v !== "base" && mr.vinv[vk(g, mr.kit[g], v)] > 0) { mr.kit.skin[g] = v; put(mr.vinv, vk(g, mr.kit[g], v), -1); } } mr.skins = {}; mr.wearSkin = {}; }
const skinSet = (sk, g, v) => { const o = { ...(sk ?? {}) }; if (v) o[g] = v; else delete o[g]; return o; }; // a raid kit slot's variant rides the piece (ДЖАГГЕРНАУТ, КОБРА, СТАЛЬ)
const put = (inv, k, n = 1) => { const v = (inv[k] ?? 0) + n; if (v > 0) inv[k] = v; else delete inv[k]; return inv; };

// ── the metro: the menu's buttons ──
export const BAG_BUYS = [["bag-1k", 1000, 49], ["bag-5k", 5000, 199], ["bag-10k", 10000, 349], ["bag-20k", 20000, 599]]; // id, slots, Spoins (her picks)
export const bagBuy = (s) => BAG_BUYS.reduce((a, [id, n]) => { const P = s.purchases?.[id]; return a + (P ? (P.count ?? 1) * n : 0); }, 0); // the platform's record: every rise in count is one more buy
export function mrInput(ctx, d, h) {
  // Any admin-shaped payload riding along with mr is dropped for non-admins;
  // the menu ops themselves (buy/sell/hub/…) are checked per-op below.
  if (d && typeof d === "object" && d.admin !== undefined && !isAdm(ctx)) return;
  const s = ctx.self.state, mr = { ...mrState(s) }, op = d?.op;
  if (!mr.vMig) { mr.kit = { ...mr.kit }; vMigrate(mr); s.mr = mr; }
  mr.inv = { ...mr.inv }; mr.loot = { ...mr.loot }; mr.kit = { ...mr.kit };
  if (op === "donate" && BAG_BUYS.some(([id]) => id === d.id)) { ctx.proposePurchase(ctx.self, d.id); return; } // РЮКЗАК ЗА СПОЙНЫ: the platform's checkout
  if (op === "hub") { if (!isHub(ctx)) h.goHub(); return; } // the metro window: into the mode
  if (op === "leave") { s.mrMenu = null; s.hub = false; h.goLobby(); return; } // В МЕТРО
  if (op === "menu" && d.tab === "coll") { mr.collSeen = ctx.now(); s.mr = mr; }
  if (op === "menu") { s.mrMenu = d.tab ?? (d.open === false ? null : "play"); if (d.cat) s.mrCat = d.cat; if (d.open === false) s.mrMenu = null; if (s.mrMenu) { s.emote = null; ctx.self.anim.emote = null; } return; }
  if (op === "spin") { s.hubYaw = (((s.hubYaw ?? 0) + Math.max(-60, Math.min(60, +d.dx || 0)) * 0.7) % 360 + 360) % 360; return; } // the bunker soldier turns under your finger
  if (op === "cat") { s.mrCat = d.cat; s.mrSel = null; return; }
  if (op === "sel") { s.mrSel = { g: d.g, v: d.v }; return; } // ЧЁРНЫЙ РЫНОК: the card on the left
  if (op === "seen") { mr.last = mr.last ? { ...mr.last, seen: true, items: [] } : null; s.mr = mr; return; }
  if ((op === "buy" || op === "full" || op === "sell" || op === "megaBox") && Date.now() < (ctx.world.state?.adminMarket?.lockUntil ?? 0)) { s.mrGot = { from: "РЫНОК", n: 0, item: "рынок закрыт админом", at: ctx.now() }; me(ctx, SND.deny, 0.6); return; } // АДМИН: РЫНОК ЗАМОРОЖЕН
  if (op === "buy") { // ЧЁРНЫЙ РЫНОК
    const SALE = Date.now() < (ctx.world.state?.adminMarket?.saleUntil ?? 0) ? 0.5 : 1; // АДМИН: РАСПРОДАЖА −50%
    const g = d.g, v = d.v, pr = Math.round(priceOf(g, v) * SALE);
    if (g === "sup") { // РАСХОДНИКИ: they wait in the stash and all go with you into the next raid
      if (!pr || !R.supplies?.[v]) return; if (mr.cash < pr) { me(ctx, SND.deny, 0.6); return; }
      mr.cash -= pr; mr.sup = { ...(mr.sup ?? {}), [v]: (mr.sup?.[v] ?? 0) + 1 }; s.mr = mr; me(ctx, SND.buy, 0.6); return;
    }
    const [w0, q0] = g === "gun" ? qSplit(v) : [v, 3]; // РЫНОК: любое из пяти качеств (creator 2026-12-08), цена по качеству
    if (!pr || !(g === "gun" ? R.guns[w0] && !R.guns[w0].jugg : R[g]?.[v])) return; // the minigun is never sold
    if (mr.cash < pr) { me(ctx, SND.deny, 0.6); return; }
    mr.cash -= pr; put(mr.inv, key(g, v));
    if (g === "gun" && mr.kit.gun && !mr.kit.gun2) { mr.kit.gun2 = w0; setQ(mr.kit, "gun2", q0); put(mr.inv, key(g, v), -1); } // the second gun slot
    else if (!mr.kit[g]) { mr.kit[g] = w0; if (g === "gun") setQ(mr.kit, "gun", q0); put(mr.inv, key(g, v), -1); } // an empty slot takes it on at once
    s.mr = mr; me(ctx, SND.buy, 0.8); return;
  }
  if (op === "full") { // БЫСТРЫЙ НАБОР (creator 2026-12-07): фул N = броня + шлем + рюкзак уровня N одним тапом; уже надетое того же уровня не покупается, старое уходит на склад
    const L = +d.l; if (![4, 5, 6, 7].includes(L)) return;
    const SALE = Date.now() < (ctx.world.state?.adminMarket?.saleUntil ?? 0) ? 0.5 : 1;
    const need = ["armor", "helmet", "bag"].filter((g) => !(mr.kit[g] === L && !mr.kit.skin?.[g]) && R[g]?.[L]);
    const pr = need.reduce((a, g) => a + Math.round(priceOf(g, L) * SALE), 0);
    if (!need.length || mr.cash < pr) { me(ctx, SND.deny, 0.6); return; }
    mr.cash -= pr; mr.kit = { ...mr.kit };
    for (const g of need) { if (g === "armor" || g === "helmet") stowWear(mr, g); if (mr.kit[g]) backTo(mr, mr.kit, g, mr.kit[g]); dropSkin(mr, g); mr.kit[g] = L; }
    accFit(mr); s.mr = mr; s.mrGot = { from: "РЫНОК", n: need.length, item: `ФУЛ ${L} надет`, at: ctx.now() }; me(ctx, SND.buy, 0.9); me(ctx, SND.wear, 0.6); return;
  }
  if (op === "wear") { // from the stash into the loadout; what was there goes back
    let g = d.g; const v = d.v; if (!SLOTS.includes(g) || !(mr.inv[key(g, v)] > 0)) return;
    if (g === "gun" && mr.kit.gun && !mr.kit.gun2) g = "gun2"; // a second gun fills the free slot
    const worn = g === "armor" || g === "helmet"; if (worn) stowWear(mr, g);
    mr.kit = { ...mr.kit }; if (mr.kit[g]) backTo(mr, mr.kit, g, mr.kit[g]); dropSkin(mr, g);
    put(mr.inv, key(g, v), -1); if (g === "gun" || g === "gun2") { const [w, q] = qSplit(v); mr.kit[g] = w; setQ(mr.kit, g, q); } else mr.kit[g] = v; if (worn) takeWear(mr, g, v); if (g === "armor") accFit(mr); s.mr = mr; me(ctx, SND.wear, 0.6); return;
  }
  // АКСЕССУАРЫ: mr.acc = owned stock { id: n }, mr.kit.acc = mounted ids, as many as the vest's level allows
  if (op === "accBuy") { const A = R.acc?.items?.[d.v]; if (!A) return; if (mr.cash < A.price) { me(ctx, SND.deny, 0.6); return; }
    mr.cash -= A.price; mr.acc = { ...(mr.acc ?? {}) }; put(mr.acc, d.v); mr.kit = { ...mr.kit }; accFit(mr); if (accFree(mr) > 0) { mr.kit.acc = [...(mr.kit.acc ?? []), d.v]; put(mr.acc, d.v, -1); } s.mr = mr; me(ctx, SND.buy, 0.7); return; }
  if (op === "accOn") { if (!(mr.acc?.[d.v] > 0)) return; mr.kit = { ...mr.kit }; accFit(mr); if (accFree(mr) <= 0) { me(ctx, SND.deny, 0.5); return; } mr.acc = { ...mr.acc }; put(mr.acc, d.v, -1); mr.kit.acc = [...(mr.kit.acc ?? []), d.v]; s.mr = mr; me(ctx, SND.wear, 0.5); return; }
  if (op === "repair") { const g = d.g; if (g !== "armor" && g !== "helmet") return; const lvl = mr.kit[g], dur = mr.dur?.[g]; if (!lvl || dur == null) return; // ПОЧИНИТЬ за метровалюту
    const c = repairCost(g, lvl, dur); if (mr.cash < c) { me(ctx, SND.deny, 0.6); return; } mr.cash -= c; mr.dur = { ...mr.dur }; delete mr.dur[g]; s.mr = mr; me(ctx, SND.wear, 0.8); return; }
  if (op === "accOff") { const L = [...(mr.kit.acc ?? [])], i = L.indexOf(d.v); if (i < 0) return; L.splice(i, 1); mr.kit = { ...mr.kit, acc: L }; mr.acc = { ...(mr.acc ?? {}) }; put(mr.acc, d.v); s.mr = mr; me(ctx, SND.wear, 0.5); return; }
  if (op === "off") { const g = d.g; if (!mr.kit[g]) return; if (g === "armor" || g === "helmet") stowWear(mr, g); mr.kit = { ...mr.kit }; backTo(mr, mr.kit, g, mr.kit[g]); dropSkin(mr, g); mr.kit[g] = g === "gun" || g === "gun2" ? null : 0; if (g === "gun" || g === "gun2") setQ(mr.kit, g, 3); if (g === "armor") accFit(mr); if (g === "gun" && mr.kit.gun2) { mr.kit.gun = mr.kit.gun2; setQ(mr.kit, "gun", mr.kit.gq?.gun2); setQ(mr.kit, "gun2", 3); mr.kit.gun2 = null; } s.mr = mr; me(ctx, SND.wear, 0.5); return; } // СНЯТЬ: броня, шлем, рюкзак и оружие (creator 2026-12-01) на склад
  if (op === "sell") { // a found thing, or a piece of gear, for cash
    if (d.k && mr.loot[d.k] > 0 && R.items[d.k]) { mr.cash += Math.round(R.items[d.k].value * (1 + medalBonus(s, "cash"))); put(mr.loot, d.k, -1); if (R.items[d.k].trophy) { mr.coll = { ...(mr.coll ?? {}) }; put(mr.coll, d.k); s.mrNewTrophy = { k: d.k, at: ctx.now() }; } }
    else if (d.g && mr.inv[key(d.g, d.v)] > 0) { mr.cash += Math.round(priceOf(d.g, d.v) * R.cashBack); put(mr.inv, key(d.g, d.v), -1); }
    else return;
    s.mr = mr; me(ctx, SND.sell, 0.7); return;
  }
  if (op === "sellAll") { let n = 0; for (const [k, c] of Object.entries(mr.loot)) if (R.items[k]) { n += R.items[k].value * c; if (R.items[k].trophy) { mr.coll = { ...(mr.coll ?? {}) }; put(mr.coll, k, c); s.mrNewTrophy = { k, at: ctx.now() }; } } if (!n) return; mr.cash += Math.round(n * (1 + medalBonus(s, "cash"))); mr.loot = {}; s.mr = mr; me(ctx, SND.sell, 0.9); return; } // a trophy sold goes into the cabinet (creator 2026-12-01)
  if (op === "boxPeek") { s.mrBoxPeek = [4, 5, 6].includes(d.v) ? d.v : 0; return; }
  if (op === "gearBox") { // КОНТЕЙНЕРЫ СНАРЯЖЕНИЯ (creator 2026-12-01): ур.4 500к, ур.5 1 млн, ур.6 2 млн; обычная вещь или вид
    const L = d.v, B = R.gearBox ?? {}, O = B.odds ?? { base: .7, cobra: .15, steel: .15 }, price = B[L]?.price; if (![4, 5, 6].includes(L) || !price) return;
    const free = L === 6 && (mr.gearFree6 ?? 0) > 0; // НАГРАДЫ ЗА ЧЕСТЬ: подаренный ящик ур.6 открывается бесплатно
    if (!free && mr.cash < price) { me(ctx, SND.deny, 0.6); return; }
    const g = ["armor", "helmet", "bag"][Math.floor(ctx.random() * 3)], x = ctx.random(); let v = x < O.base ? "base" : x < O.base + O.cobra ? "cobra" : "steel";
    if (free) mr.gearFree6 -= 1; else mr.cash -= price;
    if (v === "base") { put(mr.inv, key(g, L)); if (!mr.kit[g]) { mr.kit[g] = L; put(mr.inv, key(g, L), -1); } }
    else { mr.vinv = { ...(mr.vinv ?? {}) }; put(mr.vinv, vk(g, L, v)); } // a separate thing on the shelf
    s.mr = mr; s.mrBoxWon = { g, l: L, v, at: ctx.now() }; me(ctx, v === "base" ? SND.buy : (SND.trophy ?? SND.buy), 0.9); return; }
  if (op === "megaBox") { // МЕГАОРУЖИЕ (creator 2026-12-01): a gun in КОБРА or СТАЛЬНОЙ ФРОНТ you don't own yet; the gun lands in the stash, the look on it
    const free = (mr.megaFree ?? 0) > 0, price = free ? 0 : R.megaBox?.price ?? 3000000, own = { ...(mr.gunSkins ?? {}) }; // АДМИН: подаренный ящик открывается бесплатно
    const pool = []; for (const w of Object.keys(R.guns).filter((w) => !R.guns[w].jugg)) for (const v of ["cobra", "steel"]) if (!own[`${w}:${v}`]) pool.push([w, v]);
    if (!pool.length || mr.cash < price) { me(ctx, SND.deny, 0.6); return; }
    const [w, v] = pool[Math.floor(ctx.random() * pool.length)];
    mr.cash -= price; if (free) mr.megaFree -= 1; own[`${w}:${v}`] = true; mr.gunSkins = own; mr.wearGun = { ...(mr.wearGun ?? {}), [w]: v };
    if (mr.kit.gun !== w && mr.kit.gun2 !== w) { put(mr.inv, key("gun", w)); if (!mr.kit.gun) { mr.kit.gun = w; setQ(mr.kit, "gun", 3); put(mr.inv, key("gun", w), -1); } }
    s.mr = mr; s.mrMegaWon = { w, v, at: ctx.now() }; me(ctx, SND.trophy ?? SND.buy, 0.9); return; }
  if (op === "claim") { const C = ctrOf(ctx, mr), c = contractsFor(C.day).find((x) => x.id === d.id); if (!c || C.got?.[c.id] || (C.p[c.id] ?? 0) < c.n) { me(ctx, SND.deny, 0.6); return; } C.got = { ...(C.got ?? {}), [c.id]: true }; mr.cash += c.pay; s.mr = mr; me(ctx, SND.sell, 1); return; } // КОНТРАКТЫ: забрать награду
  if (op === "honor") { s.mrHonor = d.open === true ? true : d.open !== false && !s.mrHonor; if (s.mrHonor) s.mrMenu = "play"; return; } // НАГРАДЫ ЗА ЧЕСТЬ: the event on the whole screen
  if (op === "honBoard") { if (d.open === false) { delete s.mrHonBoard; return; } honSync(ctx, { hon: honOf({ ...mrState(s) }) }); return honBoard(ctx, s, d.span === "all" ? "all" : "season"); } // ЛИДЕРЫ ЧЕСТИ
  if (op === "honorRank") { const RW = (HONOR.rankRewards ?? []).find((x) => x.id === d.id), h = honOf(mr); if (!RW || h.got[RW.id] || rankOf(h.pts).i < RW.at) { me(ctx, SND.deny, 0.6); return; } h.got[RW.id] = true; grant(mr, RW.give, h.s); s.mr = mr; s.mrHonWon = { id: RW.id, at: ctx.now() }; me(ctx, SND.trophy ?? SND.sell, 1); return; }
  if (op === "honorMis") { const M = (HONOR.missions ?? []).find((x) => x.id === d.id), h = honOf(mr); if (!M || h.mg[M.id] || mProgress(honView(mr), M) < M.n) { me(ctx, SND.deny, 0.6); return; } h.mg[M.id] = true; grant(mr, M.give, h.s); s.mr = mr; if (M.give?.pts) honSync(ctx, mr); s.mrHonWon = { id: M.id, at: ctx.now() }; me(ctx, SND.trophy ?? SND.sell, 1); return; }
  if (op === "gold") { s.mrGold = d.open === true ? true : d.open !== false && !s.mrGold; if (s.mrGold) s.mrMenu = "play"; return; } // ЗОЛОТОЕ ВООРУЖЕНИЕ: the event on the whole screen
  if (op === "goldSpin") { // СЛУЧАЙНАЯ КОВКА: one golden ticket, one of three blades; one you own already pays its dupCash
    const G = R.goldEvent ?? {}, cost = G.cost ?? 1, ks = Object.keys(R.blades ?? {}); if (!ks.length || (mr.gold ?? 0) < cost || (s.mrGoldWon && ctx.now() - s.mrGoldWon.at < 4200)) { me(ctx, SND.deny, 0.6); return; }
    const k = ks[Math.floor(ctx.random() * ks.length)], dup = !!mr.blades?.[k];
    mr.gold -= cost; if (dup) mr.cash += G.dupCash ?? 0; else { mr.blades = { ...(mr.blades ?? {}), [k]: true }; if (!mr.blade) mr.blade = k; }
    s.mr = mr; s.mrGoldWon = { k, dup, at: ctx.now() }; me(ctx, "cdn/moodboard-realistic-gritty/sfx-roulette-wheel-spinning-ticks-slowing-down.mp3", 0.8); return; }
  if (op === "blade") { const k = d.k; if (k && !mr.blades?.[k]) return; mr.blade = mr.blade === k ? null : k; s.mr = mr; me(ctx, SND.wear, 0.6); return; } // ХОЛОДНОЕ ОРУЖИЕ: the slot
  if (op === "gunWear") { const w = d.w, v = d.v; if (!R.guns[w] || !["base", "cobra", "steel"].includes(v) || (v !== "base" && !mr.gunSkins?.[`${w}:${v}`])) return;
    mr.wearGun = { ...(mr.wearGun ?? {}), [w]: v }; s.mr = mr; me(ctx, SND.wear, 0.6); return; }
  if (op === "vWear") { const g = d.g, l = +d.l, v = d.v; if (!["armor", "helmet", "bag"].includes(g) || !(mr.vinv?.[vk(g, l, v)] > 0)) return; // НАДЕТЬ кобру / сталь с полки
    mr.kit = { ...mr.kit }; mr.vinv = { ...mr.vinv }; if (g !== "bag") stowWear(mr, g); if (mr.kit[g]) backTo(mr, mr.kit, g, mr.kit[g]);
    put(mr.vinv, vk(g, l, v), -1); mr.kit[g] = l; mr.kit.skin = { ...(mr.kit.skin ?? {}), [g]: v }; if (g === "armor") accFit(mr); s.mr = mr; me(ctx, SND.wear, 0.6); return; }
  if (op === "metro") { s.mrMetro = !s.mrMetro; return; }
  if (op === "zone") { if (zoneOk(ctx, d.k)) s.mrZone = d.k; else if (ZONES[d.k]?.mpOnly) { s.mrZoneNo = { k: d.k, at: ctx.now() }; me(ctx, SND.deny ?? SND.sell, 0.5); } return; } // ВЫБОР КАРТЫ (creator 2026-12-01): the plate over НАЧАТЬ
  if (op === "zones") { s.mrZones = d.open !== false && !s.mrZones; return; }
  if (op === "auto") { s.mrAuto = !s.mrAuto; return; } // АВТОПОДБОР в отряд: matters in multiplayer (locked till players come)
  if (op === "about") { s.mrAbout = d.open !== false && !s.mrAbout; s.mrVideo = false; return; } // CONFLICT ZONE: the description window
  if (op === "video") { s.mrVideo = !!d.open; return; }
  if (op === "board") { s.mrMenu = "board"; s.mrBoardBy = d.by ?? s.mrBoardBy ?? "value"; s.mrBoardSpan = d.span ?? s.mrBoardSpan ?? "raid"; return board(ctx, s); } // ЛИДЕРБОРД
  if (op === "call" && d.id) { ctx.emit("partyAdd", { player: d.id }); s.mrAsked = { ...(s.mrAsked ?? {}), [d.id]: ctx.now() }; me(ctx, SND.wear, 0.4); return; } // Spawn's own party ask; a yes brings them to the bunker
  if (op === "invite") { ctx.emit("openInvite", {}, { audience: { player: ctx.self.id } }); return; } // Spawn's own invite: friends join the party, the bunker fills
  if (op === "tier") { s.mrTier = d.t === "adv" ? "adv" : "basic"; return; } // РЕЖИМ: базовый / продвинутый
  if (op === "go" && tierOf(s.mrZone, s.mrTier) === "adv" && kitWorth(mr) < (ZONES[s.mrZone]?.advMin ?? TIER.advMin) && !isAdm(ctx)) { s.mrTierNo = { at: ctx.now(), need: ZONES[s.mrZone]?.advMin ?? TIER.advMin, have: kitWorth(mr) }; me(ctx, SND.deny ?? SND.sell, 0.5); return; } // продвинутый: не пускает с дешёвой выкладкой
  if (op === "go") { if (!s.raid && !s.mrSearch) { s.mrSearch = ctx.now(); me(ctx, SND.wear, 0.4); } return; } // ПОИСК РЕЙДА (creator 2026-12-01): НАЧАТЬ starts matchmaking; the hub tick seats you when it's found
  if (op === "cancel") { delete s.mrSearch; return; }
  if (op === "amt") { s.mrGive = Math.max(0, Math.min(mr.cash, (s.mrGive ?? 0) + (+d.n || 0))); if (d.n === 0) s.mrGive = 0; if (d.all) s.mrGive = mr.cash; return; } // ТРЕЙД: the sum you're about to hand over
  if (op === "give") { // ТРЕЙД (creator 2026-11-30): metro-cash to a soldier in this bunker
    const n = Math.floor(+s.mrGive || 0), to = (ctx.place.players ?? []).find((p) => p.id === d.id && p.id !== ctx.self.id);
    if (!to || n <= 0 || mr.cash < n) { me(ctx, SND.deny, 0.6); return; }
    mr.cash -= n; s.mr = mr; s.mrGive = 0;
    s.mrSent = { to: to.displayName, n, at: ctx.now() };
    ctx.emit("mrGift", { n, from: ctx.self.displayName ?? "боец", id: ctx.self.id }, { to: to.id });
    me(ctx, SND.sell, 0.9); return;
  }
}
// ТРЕЙД: the cash lands on the receiver's own machine, in their own account
// ВЫДАТЬ ПРЕДМЕТ (admin, creator 2026-12-02): a pick of the loot grid lands in the stash: { k } loot/trophy/artifact, { g: "gun", w }, { g, lvl }
export function adminGive(ctx, it) {
  const s = ctx.self.state; if (!it) return false;
  const mr = { ...mrState(s) }; mr.inv = { ...mr.inv }; mr.loot = { ...mr.loot };
  if (it.k && R.items?.[it.k]) { if (R.items[it.k].ticket) mr.gold = (mr.gold ?? 0) + 1; else put(mr.loot, it.k); }
  else if (it.g === "gun" && R.guns?.[it.w]) put(mr.inv, key("gun", it.w));
  else if (it.g && it.lvl) put(mr.inv, key(it.g, it.lvl));
  else return false;
  s.mr = mr; s.mrGot = { from: "АДМИН", n: 0, item: it.k ? R.items[it.k]?.name : it.g === "gun" ? String(it.w).toUpperCase() : gearName(it.g, it.lvl), at: ctx.now() }; me(ctx, SND.wear, 0.8); return true;
}
export function mrGift(ctx, g) {
  const s = ctx.self.state, n = Math.floor(+g?.n || 0);
  if (g?.admin) { // АДМИН (creator 2026-12-02 «любое количество денег»): no cap; set = поставить ровно столько
    const mr = { ...mrState(s) }; mr.cash = Math.max(0, Math.min(1e15, g.set ? n : mr.cash + n)); s.mr = mr;
    s.mrGot = { from: "АДМИН", n, at: ctx.now() }; me(ctx, SND.sell, 1); return;
  }
  if (n <= 0 || n > 10000000) return;
  const mr = { ...mrState(s) }; mr.cash += n; s.mr = mr;
  s.mrGot = { from: String(g.from ?? "боец"), n, at: ctx.now() };
  me(ctx, SND.sell, 1);
}

// КОНТРАКТЫ: three a day, the same for everyone (the day picks them); mr.ctr = { day, p: { id: progress }, got: { id: true } }
export function contractsFor(day) { const L = R.contracts ?? []; let h = 0; for (const c of String(day)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const out = [], pool = [...L]; while (out.length < 3 && pool.length) { h = (h * 1103515245 + 12345) >>> 0; out.push(pool.splice(h % pool.length, 1)[0]); } return out; }
function ctrOf(ctx, mr) { const day = ctx.world.date; if (mr.ctr?.day !== day) mr.ctr = { day, p: {}, got: {} }; else mr.ctr = { ...mr.ctr, p: { ...mr.ctr.p } }; return mr.ctr; }
export function ctrBump(ctx, mr, kind, n = 1, extra = {}) { const C = ctrOf(ctx, mr); for (const c of contractsFor(C.day)) { if (c.kind !== kind || C.got?.[c.id]) continue; if (c.zone && c.zone !== extra.zone) continue; if (c.k && c.k !== extra.k) continue; if (c.what && c.what !== extra.what) continue;
  C.p[c.id] = kind === "haul" ? Math.max(C.p[c.id] ?? 0, n) : (C.p[c.id] ?? 0) + n; } }
const SQUAD_X = [0, -1.6, 1.6, -3.2]; // the bunker plinth: leader in the middle, mates beside (her pick)
export const wOf = (t) => (t?.k && R.items?.[t.k]?.ticket ? 0 : t?.k ? R.wt?.item ?? 10 : R.wt?.[t?.g === "gun2" ? "gun" : t?.g] ?? 10); // ВЕС одной вещи
export const bagW = (bag) => (bag ?? []).reduce((n, t) => n + wOf(t), 0);
export const accSlots = (lvl) => R.acc?.slots?.[lvl] ?? 0;
export const accPlus = (kit, f) => (kit?.acc ?? []).reduce((n, v) => n + (R.acc?.items?.[v]?.[f] ?? 0), 0); // a sum over the mounted accessories
// ПОЛОМКА (creator 2026-12-01): mr.dur = { armor, helmet } on the worn ones (absent = new), mr.dmg = { "armor:6": dur } the stash's worn copy
const FULL = (g, lvl) => R[g]?.[lvl]?.dur ?? 0;
export const repairCost = (g, lvl, dur) => Math.ceil((R[g]?.[lvl]?.price ?? 0) * (R.repair ?? 0.3) * Math.max(0, 1 - (dur ?? FULL(g, lvl)) / Math.max(1, FULL(g, lvl))));
function stowWear(mr, g) { const lvl = mr.kit[g], dur = mr.dur?.[g]; if (!lvl || dur == null) return; mr.dur = { ...mr.dur }; delete mr.dur[g]; if (dur < FULL(g, lvl)) { const k = key(g, lvl); mr.dmg = { ...(mr.dmg ?? {}) }; mr.dmg[k] = Math.min(mr.dmg[k] ?? 1e9, dur); } }
function takeWear(mr, g, lvl) { const k = key(g, lvl); if (mr.dmg?.[k] == null) return; mr.dmg = { ...mr.dmg }; mr.dur = { ...(mr.dur ?? {}), [g]: mr.dmg[k] }; delete mr.dmg[k]; }
const accFree = (mr) => accSlots(mr.kit.armor) - (mr.kit.acc?.length ?? 0);
function accFit(mr) { const L = [...(mr.kit.acc ?? [])], n = accSlots(mr.kit.armor); if (L.length <= n) return; mr.acc = { ...(mr.acc ?? {}) }; for (const v of L.splice(n)) put(mr.acc, v); mr.kit.acc = L; } // a lighter vest sheds what it can't hold back to the stash
export const squad = (ctx) => [...(ctx.place.players ?? [])].sort((a, b) => (b.party?.leader ? 1 : 0) - (a.party?.leader ? 1 : 0) || String(a.id).localeCompare(String(b.id))).slice(0, 4);
function goRaid(ctx, mr, h, ins = null, mm = null) { // mm: { place, followers } from ПОДБОР ИГРОКОВ // В РЕЙД: the loadout goes on you; it comes back only through an exit
  if (modesLocked(ctx.self)) { ctx.self.state.launchLock = ctx.now(); return; } // ЗАПУСК: no raid till the countdown ends
  const s = ctx.self.state, lent = !mr.kit.gun, kit = { ...mr.kit, gun: mr.kit.gun || "pm" };
  const zk0 = zoneOk(ctx, s.mrZone, mm) ? s.mrZone : "blockade"; let tier = tierOf(zk0, s.mrTier); if (tier === "adv" && zk0 !== "chaes" && kitWorth(mr) < (ZONES[zk0]?.advMin ?? TIER.advMin) && !isAdm(ctx)) tier = "basic"; // a follower short of the bar walks the basic raid // no gun bought: the market lends a ПМ
  s.mrPrev = { mr: JSON.parse(JSON.stringify(mr)), at: Date.now() }; // ОТКАТ (admin): the account as it stood at the raid's door
  ctx.self.session.mr = { going: ctx.now() }; s.raidGo = ctx.now(); // mates in the bunker follow this stamp
  const sup = { ...(mr.sup ?? {}) }; mr.sup = {}; // the supplies go in with you, used or lost there
  kit.dur = { ...(mr.dur ?? {}) }; mr.dur = {};
  mr.kit = { armor: 0, helmet: 0, bag: 0, gun: null, gun2: null, acc: [] }; mr.raids = (mr.raids ?? 0) + 1; mr.last = null;
  s.mr = mr;
  const mp = squad(ctx).length > 1 || !!mm; // с отрядом живых игроков рейд мультиплеерный: смерть забирает всё
  const zk = zoneOk(ctx, s.mrZone, mm) ? s.mrZone : "blockade", Z = zoneOf(zk);
  s.raid = { at: null, kit, sup, slots: Math.max(s.bagBoost ?? 0, (kit.bag ? R.bag[kit.bag].cap : R.pockets) + accPlus(kit, "slots")) + bagBuy(s), bag: [], /* АДМИН-РЮКЗАК (creator 2026-12-02 «10000 места в рюкзаке»): player.state.bagBoost floors the raid capacity */ open: null, lent, mp, zone: zk, tier, ins: ins ?? Math.floor(ctx.random() * Z.inserts.length), mm: mm?.followers?.length ? mm.followers : null }; // the squad lands together at one point
  s.mrMenu = null; s.emote = null; ctx.self.anim.emote = null;
  s.pick = { map: Z.map, mode: "royale", online: false, at: ctx.now() };
  s.menu = false; s.use = false; s.team = null;
  ctx.self.state.travelAt = ctx.now(); const r = ctx.cross(ctx.self, "+" + (mm?.place ?? Z.place)); // matched: straight into the leader's copy of the zone
  if (!r?.crossed) { // refused: everything back in the stash
    const back = { ...mrState(s) }; back.kit = { ...s.raid.kit }; back.sup = { ...(s.raid.sup ?? {}) }; if (s.raid.lent) back.kit.gun = null; s.mr = back; s.raid = null; ctx.log("raid cross refused", r?.verdict);
  }
}

// ── the raid ──
function roll(ctx, kind, at) { // a container's contents, rolled once
  const AL = ctx.self.state?.adminLoot; // АДМИН (creator 2026-12-02 «выбирать что выпадет с ящика»): the creator's pick fills every box he opens
  if (AL && ctx.self.state?.adminOK) return [AL.k ? { k: AL.k } : AL.g === "gun" ? { g: "gun", w: AL.w } : { g: AL.g, lvl: AL.lvl }];
  if (kind === "anomaly") { // АРТЕФАКТ: only the blowout's anomalies hold one; the monolith shard is as rare as the dev sculpture
    const L0 = luck(), A = Object.keys(R.items).filter((k) => R.items[k].art), out0 = [];
    const big = A.filter((k) => R.items[k].odds && R.items[k].odds < 0.001).find((k) => ctx.random() < R.items[k].odds * L0); if (big) return [{ k: big }]; // МОНОЛИТ: its own 0.01%, rolled first
    if (ctx.random() < (R.anomaly?.chance ?? 0.3) * L0) { const mono = A.find((k) => R.items[k].odds && R.items[k].odds >= 0.001 && ctx.random() < R.items[k].odds * L0); if (mono) out0.push({ k: mono }); else { const ws = A.filter((k) => !R.items[k].odds), tot = ws.reduce((a, k) => a + (R.items[k].w ?? 1), 0); let r = ctx.random() * tot; out0.push({ k: ws.find((k) => (r -= R.items[k].w ?? 1) < 0) ?? ws[0] }); } }
    return out0; }
  const HALL = at && at.y < -150 && Math.abs(at.x + 142) < 41 && Math.abs(at.z + 10) < 41; // НУСА, главное здание подземелья (creator 2026-12-07 «лут с ящиков в главном здании должны всегда сыпать, никакого бомжатского лута»)
  if (HALL && kind !== "juggernaut" && kind !== "nusaboss") { const items = Object.keys(R.items), top = items.filter((k) => R.items[k].tier >= 3 && !R.items[k].boss && !R.items[k].art && !R.items[k].odds), out = [];
    const n = 3 + Math.floor(ctx.random() * 3); for (let i = 0; i < n; i++) out.push({ k: top[Math.floor(ctx.random() * top.length)] }); // 3–5 things, every one tier 3–4: her picks
    if (ctx.random() < 0.35) { const ts = items.filter((k) => R.items[k].trophy && !R.items[k].odds && !R.items[k].boss && !R.items[k].art); out.push({ k: ts[Math.floor(ctx.random() * ts.length)] }); }
    if (kind !== "medbox" || ctx.random() < 0.5) out.push({ g: ["armor", "helmet", "bag"][Math.floor(ctx.random() * 3)], lvl: ctx.random() < 0.15 ? 7 : ctx.random() < 0.6 ? 6 : 5 }); // gear ур.5–7 in nearly every box
    if (ctx.random() < 0.2) out.push({ k: ctx.random() < 0.2 ? "c_myth" : "c_legend" });
    return out.filter((t) => t.g || t.k); }
  const T = /-solo$/.test(RAID_PLACE) || String(ctx.place.mintedFrom ?? ctx.place.id ?? "").endsWith("-solo") ? R.containersSolo ?? R.containers : R.containers; // solo raid: poor pickings
  const C = T[kind] ?? T.crate, out = [];
  if (C.crystals) { // НУСА (creator 2026-12-07): the drill spills crystals, rare to mythic
    const K = { rare: "c_rare", epic: "c_epic", legendary: "c_legend", mythic: "c_myth" }, Lc = luck(), [lo, hi] = C.count ?? [3, 5], n = lo + Math.floor(ctx.random() * (hi - lo + 1));
    for (let i = 0; i < n; i++) { let r = ctx.random(), pick = "rare"; const ent = Object.entries(C.crystals).reverse(); // rarest first, luck lifts them
      for (const [rk, w] of ent) { const ww = rk === "rare" ? w : w * Lc; if (r < ww) { pick = rk; break; } r -= ww; } out.push({ k: K[pick] }); }
    return out; }
  const AB = ctx.world.state?.adminBoost, L = luck() * (AB?.loot && Date.now() < (AB.until ?? 0) ? 2 : 1); // ВЫХОДНЫЕ УДАЧИ: ×2 on every rare roll below; АДМИН: двойной лут
  const TT = TIER[ctx.self.state?.raid?.tier === "adv" ? "adv" : "basic"]; // РЕЖИМ: базовый беднее, продвинутый богаче
  const byTier = [1, 2, 3, 4].map((t) => Object.keys(R.items).filter((k) => R.items[k].tier === t && (!C.meds || t > 1 || k === "meds" || k === "canned")));
  const LT = L * TT.luck;
  for (let i = 0; i < C.rolls + TT.rolls; i++) {
    let r = ctx.random(), t = 0; for (; t < 3 && r > C.tiers[t]; t++) r -= C.tiers[t]; if (LT > 1 && t < 3 && ctx.random() < (C.tiers[3] ?? 0) * (LT - 1)) t = 3; if (t === 3 && ctx.random() > TT.topKeep) t = 2;
    const pool = byTier[t].length ? byTier[t] : byTier[0];
    if (ctx.random() < 0.8 || C.meds) out.push({ k: pool[Math.floor(ctx.random() * pool.length)] });
  }
  if (C.meds) out.push({ k: "meds" });
  if (kind === "scorpion") { if (ctx.random() < (R.scorpion?.tailChance ?? 0) * L) out.push({ k: "t_tail" }); if (ctx.self.state?.forceTicket || ctx.random() < (R.scorpion?.ticketChance ?? 0) * L) { out.push({ k: "gticket" }); if (ctx.self.state?.forceTicket) ctx.self.state.forceTicket = false; } } // the boss's own: its tail, the golden ticket
  if (ctx.random() < (R.trophyChance?.[kind] ?? 0) * LT) { const ts = Object.keys(R.items).filter((k) => R.items[k].trophy && !R.items[k].odds && !R.items[k].boss && !R.items[k].art), rare = Object.keys(R.items).find((k) => R.items[k].odds && !R.items[k].boss && !R.items[k].art && ctx.random() < R.items[k].odds * L); out.push({ k: rare ?? ts[Math.floor(ctx.random() * ts.length)] }); } // РЕДКИЙ ТРОФЕЙ (creator 2026-12-01): sold, it goes into the cabinet
  if (ctx.random() < (C.gear ?? 0)) { const g = ["armor", "helmet", "bag"][Math.floor(ctx.random() * 3)], lvl0 = 1 + Math.floor(Math.pow(ctx.random(), 1.8) * (kind === "weaponbox" || kind === "core" || kind === "airdrop" ? 6 : 4)), lvl1 = lvl0 > 3 && ctx.random() > TT.gearKeep ? 3 : lvl0, lvl = lvl1 === 6 && (kind === "airdrop" || kind === "core") && ctx.random() < 0.12 * TT.gearKeep ? 7 : lvl1; out.push({ g, lvl }); } // ур.7: only from an airdrop or a core, ~1 in 8 of the ур.6 rolls there (her pick)
  if (kind === "nusaboss") { out.push({ k: "k_plate" }); if (ctx.random() < 0.5) out.push({ k: "k_plate" }); } // НУСА: компоненты с босса
  if (C.best) { out.push({ k: "k_core" }, { k: "k_plate" }, { k: "k_plate" }, { k: "c_legend" }); for (const g of ["armor", "helmet", "bag"]) out.push({ g, lvl: ctx.random() < 0.5 ? 7 : 6 }); } // ДЖАГГЕРНАУТ: самое лучшее снаряжение
  if (C.jgear) for (const g of ["armor", "helmet"]) if (ctx.random() < C.jgear * L) out.push({ g, lvl: 7, v: "jugg" }); // БРОНЯ / ШЛЕМ ДЖАГГЕРНАУТА (creator 2026-12-08): 3% each, off him alone, luck lifts it
  if (C.minigun && ctx.random() < C.minigun * L) out.push({ g: "gun", w: "minigun", q: rollQ(ctx, L, true) }); // МИНИГАН (creator 2026-12-08): 5% off the Juggernaut, luck lifts it
  if (ctx.random() < (C.gun ?? 0)) { const ws = Object.keys(R.guns).filter((w) => !R.guns[w].jugg); out.push({ g: "gun", w: ws[Math.floor(Math.pow(ctx.random(), 1.4) * ws.length)], q: rollQ(ctx, L, C.best || kind === "nusaboss" || kind === "scorpion") }); }
  return out;
}
// МЕДАЛИ ЧЕСТИ (creator 2026-12-08): бронзовая 4, серебряная 8, золотая 16; шанс на открытый ящик в honor.yml
function honTokens(ctx, kind) { if (kind === "drill" || kind === "anomaly" || kind === "drop") return []; const out = [];
  for (const [k, T] of Object.entries(HONOR.tokens ?? {}).reverse()) if (ctx.random() < (T.chance ?? 0)) { out.push({ k }); break; } return out; }
// ЧЕСТЬ ЗА ИГРОКА (creator 2026-12-08): убил настоящего игрока в рейде: сразу 100–300 очков
export function honorKill(ctx) { const s = ctx.self.state; if (!isRaid(ctx)) return; const [a, b] = HONOR.kill ?? [100, 300], n = Math.round(a + ctx.random() * (b - a)); const mr = { ...mrState(s) }; honOf(mr).pts += n; s.mr = mr; s.honGain = { n, k: "kill", at: ctx.now() }; honSync(ctx, mr); }
// ЛИДЕРЫ ЧЕСТИ (creator 2026-12-08 «даже после легенды честь может накапливаться хоть миллиардами»): the season's points go to hon_pts on every gain
export function honSync(ctx, mr) { const h = mr?.hon; if (!h) return; const me_ = ctx.self;
  ctx.sql`INSERT INTO hon_pts (user_id, season, name, pts, test) VALUES (@caller, ${h.s}, ${me_.displayName ?? "Боец"}, ${Math.round(h.pts)}, ${me_.isTestAccount ? 1 : 0}) ON CONFLICT (user_id, season) DO UPDATE SET pts = excluded.pts, name = excluded.name`.catch?.((e) => ctx.log("hon_pts", e?.detail ?? String(e))); }
function honBoard(ctx, s, span) { const self = ctx.self, season = honView(s.mr).S.n, stamp = `${span}:${ctx.now()}`; s.mrHonBoard = { span, rows: null, at: stamp };
  const q = span === "all" ? ctx.sql`SELECT name, SUM(pts) AS v, user_id = @caller AS me FROM hon_pts WHERE NOT test GROUP BY user_id ORDER BY v DESC LIMIT 50` : ctx.sql`SELECT name, pts AS v, user_id = @caller AS me FROM hon_pts WHERE NOT test AND season = ${season} ORDER BY v DESC LIMIT 50`;
  q?.then?.((r) => { const st = self.state; if (st.mrHonBoard?.at === stamp) st.mrHonBoard = { span, at: stamp, rows: (r?.rows ?? []).map((x) => ({ n: String(x.name ?? "Боец").slice(0, 24), v: Math.round(x.v ?? 0), me: !!x.me })) }; },
    (e) => { ctx.log("hon_board", e?.detail ?? String(e)); const st = self.state; if (st.mrHonBoard?.at === stamp) st.mrHonBoard = { span, at: stamp, rows: [] }; }); }
const thingName = (t) => (t.k ? R.items[t.k]?.name : t.g === "gun" ? null : gearName(t.g, t.lvl));
const valueOf = (t) => (t.k ? R.items[t.k]?.value ?? 0 : t.g === "gun" ? priceOf("gun", qKey(t.w, t.q)) : priceOf(t.g, t.lvl));
export const raidValue = (bag) => (bag ?? []).reduce((a, t) => a + valueOf(t), 0);

function nearLoot(ctx) { // the nearest thing to search: a container or a fallen raider
  const f = ctx.self.feetPosition;
  const c = ctx.query({ tags: ["mr-loot"], radius: R.lootReach }).find((o) => o.state?.kind !== "airdrop" || o.state?.landed)
    ?? ctx.query({ tags: ["scorpion-wreck"], radius: 7 })[0]; // the boss's hull is 6 m long: its wreck searches from anywhere beside it // a crate still under its parachute is out of reach
  const b = ctx.query({ tags: ["bot"], radius: R.lootReach }).find((o) => o.state?.dead || (o.state?.hp ?? 1) <= 0);
  const pick = [c, b].filter(Boolean).sort((a, z) => Math.hypot(a.feetPosition.x - f.x, a.feetPosition.z - f.z) - Math.hypot(z.feetPosition.x - f.x, z.feetPosition.z - f.z))[0];
  if (!pick) return null;
  const kind = pick.tags?.includes("bot") ? "raider" : pick.state?.kind ?? "crate";
  return { id: pick.id, kind, name: pick.state?.name ?? R.containers[kind]?.name ?? "Ящик" };
}

// grades 1..7: серый, зелёный, синий, фиолетовый, розовый, мифический красный (royale-ui.js TIER), 7 ЗОЛОТОЙ: билеты и трофеи (creator 2026-12-01 «чтобы он прям вспыхнул невероятно»)
const RAY_HEX = ["#8f8f8f", "#5fbf5a", "#4a8fe0", "#a35ae0", "#ff5fb8", "#e8342a", "#ffc94a"];
const GOLD_FX = `fx
pop flash burst=1 life=.5 sz=6*(.3>1.4) col=hdr(4.5,2.6,.4) a=1>0 r=sprite(soft-disc,add)
pop ring burst=1 life=.9 sz=1*(.5>9) col=hdr(3,1.7,.25) a=.9>0 r=sprite(soft-disc,add)
pop beam rate=12 life=1.1..1.4 v=up(2.2..2.6) size=.65..0.85 sz=$size*(1>.7) col=<1,.66,.1>*1.5 a=0>.1:.6>.6:.4>0 win=0;3 r=sprite(soft-disc,alpha,velocity,3)
pop core rate=6 life=1..1.3 v=up(2.3..2.6) size=.18..0.24 col=hdr(2.6,1.5,.2) a=0>.1:.7>.6:.5>0 win=0;3 r=sprite(soft-disc,add,velocity,3)
pop burst burst=90..120 life=.9..1.6 v=sdir()*(3..6)+up(2) size=.04..0.08 acc=grav()*.4+drag(1.5) sz=$size*(1>.5:1>0) col=hdr(6,4,1.2)>hdr(2.4,1.2,.3) a=1>.7:1>0 r=sprite(ember,add,velocity,.05)
pop rain rate=40 win=0;3.5 on=disc(.4) life=1.4..2.4 v=up(3..5)+cone(16)*(.3..1) size=.05..0.09 acc=grav()*.45+drag(.6) sz=$size*(1>.6:.8>0) col=hdr(4,2.2,.3)*flick(9,.4) a=0>.1:1>.7:.8>0 r=sprite(ember,add,velocity,.1)
pop lamp burst=1 life=4 k=1>.7:.6>0 r=light(<1,.78,.3>,$k*40,12)`;
const RAY_RGB = RAY_HEX.map((h) => [1, 3, 5].map((i) => +(parseInt(h.slice(i, i + 2), 16) / 255).toFixed(2)));
const RAY_FX = `fx
pop beam burst=3 life=1.4..1.8 v=up(%h|2*.32) size=.22..0.34 sz=$size col=<%cr|1,%cg|1,%cb|1>*2.2 a=0>.1:.8>.6:.5>0 r=sprite(soft-disc,add,velocity,4)
pop rays burst=%n|12 on=disc(.25) life=.9..1.6 v=up(2.2..4.2)+cone(10)*(.2..0.6) size=.05..0.09 acc=drag(.6) sz=$size*(1>.7:.8>0) col=<%cr|1,%cg|1,%cb|1>*3 a=0>.1:1>.7:.8>0 r=sprite(ember,add,velocity,.12)
pop sparks burst=%n|12 life=.6..1.1 v=sdir()*(1..2.4)+up(1) size=.02..0.04 acc=grav()*.5+drag(1) col=<%cr|1,%cg|1,%cb|1>*3.5 a=1>0 r=sprite(ember,add,velocity,.03)
pop lamp burst=1 life=1.5 k=1>0 r=light(<%cr|1,%cg|1,%cb|1>,$k*10,6)`;
export function mrRaidInput(ctx, d, h) {
  const s = ctx.self.state, raid = s.raid; if (!raid || s.dead) return;
  const op = d?.op, rd = { ...raid, bag: [...raid.bag] };
  if (op === "open") {
    const n = s.nearLoot; if (!n) return;
    const o = ctx.getObject(n.id); if (!o) return;
    if (!Array.isArray(o.state.items) && !d.now) { // ВСКРЫТИЕ (creator 2026-12-01 «подождать 8 секунд пока оно откроется»): a sealed box takes R.openSec; one already opened opens at once
      if (s.mrPry?.id !== n.id) { s.mrPry = { id: n.id, at: ctx.now() }; me(ctx, "cdn/moodboard-realistic-gritty/sfx-crowbar-prying-open-wooden-crate-rummaging.mp3", 0.6, 1); }
      return;
    }
    if (!Array.isArray(o.state.items)) o.state.items = [...roll(ctx, n.kind, o.feetPosition), ...honTokens(ctx, n.kind)];
    if (!o.state.glowed && o.state.items.length) { // ЛУЧИ РЕДКОСТИ (creator 2026-12-01): the box throws light the colour of its rarest thing, grey → mythic, the same palette as the menus
      o.state.glowed = true; const at = o.worldFeetPosition ?? o.feetPosition;
      const grade = Math.max(...o.state.items.map((t) => t.k ? (R.items[t.k]?.trophy || R.items[t.k]?.ticket ? 7 : (R.items[t.k]?.tier ?? 1) + 1) : t.g === "gun" || t.g === "gun2" ? 4 : (t.lvl ?? 1)));
      const g = Math.max(1, Math.min(7, grade)), [cr, cg, cb] = RAY_RGB[g - 1], big = g >= 5;
      if (g === 7) { const me1 = { audience: { player: ctx.self.id } }, top = { x: at.x, y: at.y + 0.6, z: at.z };
        ctx.emit("fx", { position: top, script: GOLD_FX }, me1); ctx.emit("shockwave", { position: top, speed: 14, thickness: 1.2, intensity: 1 }, me1);
        ctx.emit("screenFlash", { color: "#ffd66a", duration: 0.35, intensity: 0.55 }, me1); ctx.emit("cameraPunch", { direction: { x: 0, y: 1, z: 0 }, intensity: 0.4 }, me1); }
      else ctx.emit("fx", { position: { x: at.x, y: at.y + 0.3, z: at.z }, script: RAY_FX, params: { cr, cg, cb, n: [10, 14, 18, 24, 34, 48][g - 1], h: 1.6 + g * 0.5 } }, { audience: { player: ctx.self.id } });
      if (big) ctx.emit("highlightSet", { target: o.id, color: RAY_HEX[g - 1], style: "glow", duration: 6, intensity: 1.6 }, { audience: { player: ctx.self.id } });
      if (g >= 6) ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-rare-loot-reveal-deep-metallic-hit-rising-crystal-chime-v2.mp3", position: at, volume: 0.7 }, { audience: { player: ctx.self.id } });
      else if (g >= 4) ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-loot-box-rarity-reveal-shimmer.mp3", position: at, volume: 0.35 + (g - 4) * 0.15 }, { audience: { player: ctx.self.id } });
    }
    if ((n.kind === "airdrop" || n.kind === "scorpion") && !(rd.opened ?? []).includes(n.kind)) rd.opened = [...(rd.opened ?? []), n.kind];
    if (n.kind === "scorpion") rd.boss = true; // КОНТРАКТ «уничтожь скорпиона»: whoever stood over the wreck
    rd.open = n.id; rd.openAt = ctx.now(); s.raid = rd; me(ctx, SND.open, 0.8, 0.9 + ctx.random() * 0.2); return;
  }
  if (op === "close") { rd.open = null; s.raid = rd; return; }
  if (op === "bag") { s.mrBag = !s.mrBag; return; }
  if (op === "takeAll") { // ВЗЯТЬ ВСЁ (creator 2026-12-08): everything that fits goes into the bag in the box's order, honor medals straight to points, the rest stays
    const o = rd.open && ctx.getObject(rd.open); if (!o || !Array.isArray(o.state.items)) return;
    const keep = []; let pts = 0, tk = null, took = 0, rare = null, full = false;
    for (const t of o.state.items) {
      if (t.k && HONOR.tokens?.[t.k]) { pts += HONOR.tokens[t.k].pts; tk = t.k; continue; }
      if (bagW(rd.bag) + wOf(t) > rd.slots) { keep.push(t); full = true; continue; }
      rd.bag.push(t); took++;
      if ((t.k && R.items[t.k]?.trophy) || (t.g && t.g !== "gun" && t.g !== "gun2" && (t.lvl ?? 0) >= 6)) rare = t;
    }
    if (!took && !pts) { me(ctx, SND.deny, 0.6); s.mrFull = ctx.now(); return; }
    if (pts) { const mr = { ...mrState(s) }; honOf(mr).pts += pts; s.mr = mr; s.honGain = { n: pts, k: tk, at: ctx.now() }; honSync(ctx, mr); }
    if (rare) { const who = (ctx.place.players ?? []).find((p) => p.id === ctx.self.id)?.displayName ?? "боец"; ctx.place.state.mrFind = { who, k: rare.k ?? null, t: rare.k ? null : { g: rare.g, lvl: rare.lvl }, at: ctx.now() };
      if (rare.k === "a_bigmono") ctx.world.state.mrLegend = { who, k: rare.k, at: ctx.now() };
      ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-rare-loot-reveal-deep-metallic-hit-rising-crystal-chime-v2.mp3", volume: 0.8 }, { audience: { place: ctx.place.id } }); }
    if (full) s.mrFull = ctx.now();
    o.state.items = keep; if (o.state.kind === "drop" && !keep.length) { rd.open = null; ctx.destroy(o.id); }
    s.raid = rd; me(ctx, SND.take, 0.8, 0.9); return;
  }
  if (op === "take" || op === "wear") {
    const o = rd.open && ctx.getObject(rd.open); if (!o || !Array.isArray(o.state.items)) return;
    const items = [...o.state.items], t = items[d.i]; if (!t) return;
    if (t.k && HONOR.tokens?.[t.k]) { // МЕДАЛЬ ЧЕСТИ: места не занимает, очки сразу
      items.splice(d.i, 1); o.state.items = items; const mr = { ...mrState(s) }, pts = HONOR.tokens[t.k].pts; honOf(mr).pts += pts; s.mr = mr; s.honGain = { n: pts, k: t.k, at: ctx.now() }; honSync(ctx, mr);
      if (o.state.kind === "drop" && !items.length) { rd.open = null; ctx.destroy(o.id); } s.raid = rd; me(ctx, "cdn/moodboard-realistic-gritty/sfx-loot-box-rarity-reveal-shimmer.mp3", 0.5, t.k === "h_gold" ? 1.25 : t.k === "h_silver" ? 1.1 : 0.95); return; }
    if (op === "wear" && t.g && t.g !== "gun") { // НАДЕТЬ: the old one goes into the box
      const cur = rd.kit[t.g], cv = rd.kit.skin?.[t.g]; items.splice(d.i, 1); if (cur) items.push(cv ? { g: t.g, lvl: cur, v: cv } : { g: t.g, lvl: cur });
      rd.kit = { ...rd.kit, [t.g]: t.lvl, skin: skinSet(rd.kit.skin, t.g, t.v) };
      if (t.g === "armor") s.mrArmor = { lvl: t.lvl, dur: R.armor[t.lvl].dur };
      if (t.g === "helmet") s.mrHelmet = { lvl: t.lvl, dur: R.helmet[t.lvl].dur };
      if (t.g === "bag") rd.slots = Math.max(s.bagBoost ?? 0, R.bag[t.lvl].cap + accPlus(rd.kit, "slots"));
      o.state.items = items; if (o.state.kind === "drop" && !items.length) { rd.open = null; ctx.destroy(o.id); } s.raid = rd; me(ctx, SND.wear, 0.7); return;
    }
    if (op === "wear" && t.g === "gun") { // В РУКИ: a free second slot takes it; else the gun in your hands goes into the box
      items.splice(d.i, 1);
      const sl = !rd.kit.gun2 && !rd.lent ? "gun2" : s.weapon === rd.kit.gun2 ? "gun2" : "gun";
      if (rd.kit[sl] && !(sl === "gun" && rd.lent)) items.push({ g: "gun", w: rd.kit[sl], q: rd.kit.gq?.[sl] ?? 3 });
      rd.kit = { ...rd.kit, [sl]: t.w }; setQ(rd.kit, sl, t.q ?? 3); if (sl === "gun") rd.lent = false; o.state.items = items; if (o.state.kind === "drop" && !items.length) { rd.open = null; ctx.destroy(o.id); } s.raid = rd; h.arm(t.w); return;
    }
    if (bagW(rd.bag) + wOf(t) > rd.slots) { me(ctx, SND.deny, 0.6); s.mrFull = ctx.now(); return; }
    items.splice(d.i, 1); rd.bag.push(t); o.state.items = items; if ((t.k && R.items[t.k]?.trophy) || (t.g && t.g !== "gun" && t.g !== "gun2" && (t.lvl ?? 0) >= 6)) { const who = (ctx.place.players ?? []).find((p) => p.id === ctx.self.id)?.displayName ?? "боец"; ctx.place.state.mrFind = { who, k: t.k ?? null, t: t.k ? null : { g: t.g, lvl: t.lvl }, at: ctx.now() }; /* creator 2026-12-07: gear from mythic (ур.6) up gets the same banner */ if (t.k === "a_bigmono") ctx.world.state.mrLegend = { who, k: t.k, at: ctx.now() }; /* МОНОЛИТ: every screen in the room hears it (creator 2026-12-02) */ ctx.emit("playSound", { clip: "cdn/moodboard-realistic-gritty/sfx-rare-loot-reveal-deep-metallic-hit-rising-crystal-chime-v2.mp3", volume: 0.8 }, { audience: { place: ctx.place.id } }); } /* a rare find: the raid copy is the squad's alone (creator 2026-12-01) */ if (o.state.kind === "drop" && !items.length) { rd.open = null; ctx.destroy(o.id); } s.raid = rd; me(ctx, SND.take, 0.7, 0.95 + ctx.random() * 0.1); return;
  }
  if (op === "strip") { // СНЯТЬ в рейде (creator 2026-12-01): броня или шлем с себя в рюкзак, прочность едет с ней
    const g = d.g; if (g !== "armor" && g !== "helmet") return;
    const cur = g === "armor" ? s.mrArmor : s.mrHelmet; if (!cur?.lvl) return;
    if (bagW(rd.bag) + wOf({ g }) > rd.slots) { me(ctx, SND.deny, 0.6); s.mrFull = ctx.now(); return; }
    const sv = rd.kit.skin?.[g]; rd.bag.push(sv ? { g, lvl: cur.lvl, dur: cur.dur, v: sv } : { g, lvl: cur.lvl, dur: cur.dur }); rd.kit = { ...rd.kit, [g]: 0, skin: skinSet(rd.kit.skin, g, null) };
    if (g === "armor") s.mrArmor = null; else s.mrHelmet = null;
    s.raid = rd; me(ctx, SND.wear, 0.6); return;
  }
  if (op === "don") { // НАДЕТЬ из рюкзака: что было на тебе, ложится на его место
    const t = rd.bag[d.i]; if (!t || (t.g !== "armor" && t.g !== "helmet")) return;
    const L = t.g === "armor" ? R.armor : R.helmet, cur = t.g === "armor" ? s.mrArmor : s.mrHelmet;
    const on = { lvl: t.lvl, dur: t.dur ?? L[t.lvl].dur };
    const cv = rd.kit.skin?.[t.g]; if (cur?.lvl) rd.bag[d.i] = cv ? { g: t.g, lvl: cur.lvl, dur: cur.dur, v: cv } : { g: t.g, lvl: cur.lvl, dur: cur.dur }; else rd.bag.splice(d.i, 1);
    rd.kit = { ...rd.kit, [t.g]: t.lvl, skin: skinSet(rd.kit.skin, t.g, t.v) };
    if (t.g === "armor") s.mrArmor = on; else s.mrHelmet = on;
    s.raid = rd; me(ctx, SND.wear, 0.7); return;
  }
  if (op === "drop") { const t = rd.bag[d.i]; if (!t) return; rd.bag.splice(d.i, 1); s.raid = rd; try { ctx.spawn(dropSpec(ctx, t, ctx.self.feetPosition)); } catch (e) { ctx.log("drop model", e?.message); } me(ctx, SND.take, 0.6, 0.75); return; } // lies on the ground as its model (creator 2026-12-01)
  if (op === "heal") {
    if (s.hp >= h.maxHp) return;
    if ((rd.meds ?? 0) > 0) rd.meds -= 1; // the bought ones first
    else { const i = rd.bag.findIndex((t) => t.k === "meds"); if (i < 0) return; rd.bag.splice(i, 1); } s.hp = Math.min(h.maxHp, s.hp + (R.items.meds.heal ?? 60)); s.raid = rd; me(ctx, SND.heal, 0.8); return;
  }
}

// every frame on the player in the raid (cheap: checks at 4 Hz)
export const SEARCH_MS = 4000;
const MM_WAIT = (s) => (s.mrAuto ? 12000 : SEARCH_MS); // her picks: with АВТОПОДБОР the search waits 12 s for another fighter before going alone
const MM_GIVEUP = 25000, MM_MAX = 8; // a follower the leader never fetched goes alone after 25 s; at most 8 fighters per matched raid // her pick: a short search so the start reads as matchmaking, not a cut
export function mrTick(ctx, now, h) {
  const s = ctx.self.state, m = ctx.self.session.mr ??= {};
  if (isHub(ctx)) { // the bunker: the menu stays up, the soldier stands on his mark facing the camera
    if (!s.hub) s.hub = true; if (!s.mrMenu) s.mrMenu = "play";
    if (s.raid && now - (m.going ?? -1e9) > 20000) abandon(ctx, "ушёл из рейда");
    const mates = squad(ctx); if ((s.hubN ?? 1) !== mates.length) s.hubN = mates.length; // the camera pulls back as the squad grows (creator 2026-12-01)
    const slot = SQUAD_X[Math.max(0, mates.findIndex((p) => p.id === ctx.self.id))] ?? 0; // the squad stands in a row on the long plinth
    const f = ctx.self.feetPosition; if (Math.hypot(f.x - slot, f.z) > 0.3 || Math.abs(f.y) > 0.5) { ctx.self.feetPosition = { x: slot, y: 0.05, z: 0 }; ctx.self.velocity = { x: 0, y: 0, z: 0 }; }
    if (s.mrSearch && !s.raid && !m.going) { // ПОДБОР ИГРОКОВ (creator 2026-12-01 «ожидание подбора игроков в один рейд»): with АВТОПОДБОР on, everyone in this room searching the same zone goes into ONE raid copy
      const zk = ZONES[s.mrZone]?.open ? s.mrZone : "blockade", mine = (ctx.place.players ?? []).map((p) => p.id);
      const peers = !s.mrAuto ? [] : (ctx.world.players ?? []).filter((p) => !mine.includes(p.id) && p.state?.mrSearch && p.state?.mrAuto && !p.state?.raid && String(p.place ?? "").startsWith(HUB_PLACE) && ((ZONES[p.state.mrZone]?.open ? p.state.mrZone : "blockade") === zk));
      if ((s.mrPeers ?? 0) !== peers.length) s.mrPeers = peers.length; // the search button shows who was found
      const J = s.mrJoin; if (J && now - (J.at ?? 0) < 20000 && J.zone === zk) { delete s.mrSearch; delete s.mrJoin; s.mrPeers = 0; s.mrZone = zk; const mr = { ...mrState(s) }; mr.kit = { ...mr.kit }; return goRaid(ctx, mr, h, J.ins, { place: J.place }); } // the leader's copy stands: in we go
      const lead = [{ id: ctx.self.id, at: s.mrSearch }, ...peers.map((p) => ({ id: p.id, at: p.state.mrSearch }))].sort((a, b) => a.at - b.at || String(a.id).localeCompare(String(b.id)))[0];
      const waited = now - s.mrSearch;
      if (lead.id === ctx.self.id ? waited >= (peers.length ? SEARCH_MS : MM_WAIT(s)) : waited >= MM_GIVEUP) { // the leader opens the raid; a follower nobody fetched goes alone
        delete s.mrSearch; s.mrPeers = 0; const mr = { ...mrState(s) }; mr.kit = { ...mr.kit };
        return goRaid(ctx, mr, h, null, lead.id === ctx.self.id && peers.length ? { followers: peers.slice(0, MM_MAX - 1).map((p) => p.id) } : null);
      }
    } // the search ends: solo seats at once after the countdown (multiplayer stays locked)
    if (!s.raid && !m.going) { const go = mates.find((p) => p.id !== ctx.self.id && now - (p.state?.raidGo ?? -1e9) < 6000); if (go) { const mr = { ...mrState(s) }; mr.kit = { ...mr.kit }; if (go.state?.mrZone) s.mrZone = go.state.mrZone; return goRaid(ctx, mr, h, go.state?.raid?.ins ?? null); } } // a mate pressed НАЧАТЬ: the squad goes in together
    if (s.turnTo !== "none") s.turnTo = "none"; if (!m.faced) { m.faced = true; ctx.self.rotation = { yaw: 180, pitch: 0, roll: 0 }; } // he faces the camera
    return;
  }
  if (!isRaid(ctx) && ctx.self.party?.id && String(ctx.self.place ?? "") === "lobby" && m.joinedParty !== ctx.self.party.id) { // a yes to a squad call: walk down to the mate's bunker
    const mate = (ctx.world.players ?? []).find((p) => p.id !== ctx.self.id && p.party?.id === ctx.self.party.id && String(p.place ?? "").startsWith("royale-hub"));
    if (mate) { m.joinedParty = ctx.self.party.id; if (!s.raid) return h.goHub(); }
  }
  if (s.hub) { s.hub = false; if (s.turnTo === "none") s.turnTo = "camera"; m.faced = false; } // out of the bunker: the body turns with the camera again (creator 2026-11-30)
  if (isRaid(ctx) && s.turnTo === "none" && !s.emote) s.turnTo = "camera";
  if (!isRaid(ctx)) { if (s.raid && now - (m.going ?? -1e9) > 20000) abandon(ctx, "ушёл из рейда"); return; }
  m.going = null;
  const raid = s.raid;
  if (!raid) { if (!m.kicked) { m.kicked = true; h.goHub(); } return; } // no ticket in: back to the bunker
  if (!raid.kit) raid.kit = {};
  if (!raid.at) { // first frame in the zone: an insertion point, the loadout on your body
    const Z = zoneOf(raid.zone), ins = Z.inserts[(raid.ins ?? Math.floor(ctx.random() * 4)) % Z.inserts.length];
    // СБРОС КАРТЫ (creator 2026-12-01): the first squad into a fresh copy finds every container full again
    if (!(ctx.place.players ?? []).some((p) => p.id !== ctx.self.id && p.state?.raid?.at)) { for (const o of ctx.query({ tags: ["mr-loot"], radius: 1000, center: { x: 0, y: 0, z: 0 } })) if (o.state?.items) delete o.state.items; planDrop(ctx, raid.zone, now); planBoss(ctx, raid.zone); }
    const y = (ctx.place.terrain.heightAt(ins.x, ins.z) ?? 0) + 0.4;
    ctx.self.feetPosition = { x: ins.x + (ctx.random() - 0.5) * 4, y, z: ins.z + (ctx.random() - 0.5) * 4 }; ctx.self.velocity = { x: 0, y: 0, z: 0 };
    s.mrArmor = raid.kit.armor ? { lvl: raid.kit.armor, dur: raid.kit.dur?.armor ?? R.armor[raid.kit.armor].dur } : null; // износ едет с бронёй
    s.mrHelmet = raid.kit.helmet ? { lvl: raid.kit.helmet, dur: raid.kit.dur?.helmet ?? R.helmet[raid.kit.helmet].dur } : null;
    s.armor = 0; s.helmet = false;
    const sup = raid.sup ?? {};
    s.raid = { ...raid, at: now, ends: now + raidSecOf(raid.zone, raid.tier) * 1000, opens: now + R.exitOpenSec * 1000, meds: sup.meds ?? 0, k0: s.kills ?? 0 };
    if (raid.mm?.length) { const n = Z.inserts.length; raid.mm.forEach((id, i) => { const row = (ctx.world.players ?? []).find((p) => p.id === id); if (row && row.state?.mrSearch && !row.state?.raid) row.state.mrJoin = { place: ctx.self.place, zone: raid.zone, ins: ((raid.ins ?? 0) + i + 1) % n, at: now }; }); s.raid.mm = null; } // ПОДБОР: each matched fighter lands at his own insertion point, one by one across the map
    h.arm(raid.kit.gun || "pm");
    { // only the rounds you bought: each pack is one full magazine of the gun you carry; none bought, an empty gun
      // СВОИ ПАТРОНЫ (creator 2026-12-07): each gun loads only its own packs (ammo_<gun>); the old universal packs feed the primary
      const am = {}; for (const g of [raid.kit.gun || "pm", raid.kit.gun2].filter(Boolean)) { const n = magOf(g), rounds = ((sup["ammo_" + g] ?? 0) + (g === (raid.kit.gun || "pm") ? sup.ammo ?? 0 : 0)) * n; am[g] = { mag: Math.min(n, rounds), reserve: Math.max(0, rounds - n) }; }
      const w = s.weapon; s.raid.magSize = magOf(w); s.ammo = am; s.mag = am[w]?.mag ?? 0; s.reserve = am[w]?.reserve ?? 0;
      s.nades = sup.he ? { he: sup.he } : {}; s.nadeSel = sup.he ? "he" : null; }
    s.hp = h.maxHp; s.dead = false;
    /* raid-entry voice muted with the match radio (creator 2026-12-01) */
    return;
  }
  if (now < (m.at ?? 0)) return; m.at = now + 250;
  if (s.dead) { // dead in the zone: everything stays here
    m.deadAt ??= now;
    if (now - m.deadAt > 5500) { m.deadAt = null; finish(ctx, false, s.killedBy?.name ? `убит: ${s.killedBy.name}` : "погиб в зоне", h); }
    return;
  }
  m.deadAt = null;
  { const AR = ctx.place.state?.adminRaid; if (AR && AR.at !== s.raid.adminAt && Date.now() - AR.at < 60000) { s.raid = { ...s.raid, adminAt: AR.at, ends: AR.end ? now + 3000 : raid.ends + AR.add * 1000 }; return; } } // АДМИН: таймер рейда
  if (now >= raid.ends) return finish(ctx, false, "зона закрылась", h);
  dropTick(ctx, now);
  // loot nearby
  if (now >= (m.lootAt ?? 0)) { m.lootAt = now + 200; const nl = nearLoot(ctx); if ((s.nearLoot?.id ?? null) !== (nl?.id ?? null)) s.nearLoot = nl; } const n = s.nearLoot; // 5 Hz: three queries a tick were the raid's heaviest steady cost
  if (s.mrPry) { const P = s.mrPry; if (s.dead || !n || n.id !== P.id || s.raid?.open) s.mrPry = null; else if (now - P.at >= (R.openSec ?? 8) * 1000) { s.mrPry = null; mrRaidInput(ctx, { op: "open", now: true }); } } // walk off, die or open something else: the pry resets
  if (raid.open && (!n || n.id !== raid.open)) s.raid = { ...s.raid, open: null };
  // exits: open after two minutes; stand in one for exitSec
  const f = ctx.self.feetPosition, open = now >= raid.opens && !ctx.place.state?.adminExitsShut; // АДМИН: эвакуация закрыта
  const ex = open ? exitsOf(ctx, raid.zone).find((e) => Math.hypot(f.x - e.x, f.z - e.z) < e.r && (e.y == null || Math.abs(f.y - e.y) < 8)) : null;
  if (ex) {
    const secs = ex.heli ? (R.heliSec ?? 20) : R.exitSec;
    if (ex.heli && !raid.exitP) callHeli(ctx, ex, secs);
    const p = Math.min(1, (raid.exitP ?? 0) + 0.25 / secs);
    if (Math.floor(p * secs) !== Math.floor((raid.exitP ?? 0) * secs)) me(ctx, SND.tick, 0.5, 1 + p * 0.5);
    if (p >= 1) return finish(ctx, true, ex.name, h);
    s.raid = { ...s.raid, exitP: Math.round(p * 1000) / 1000, exitAt: ex.id };
  } else if (raid.exitP) s.raid = { ...s.raid, exitP: 0, exitAt: null };
}

// ВЕРТОЛЁТ (creator 2026-12-01 «идея норм»): stepping into a heli exit calls it in; it drops from the sky beside the circle over the countdown,
// rotor beating, and sits there a while after. One per exit per room copy: a second caller rides the one already coming.
const HELI_SND = "cdn/moodboard-realistic-gritty/sfx-military-transport-helicopter-rotor-loop-heavy-close.mp3";
function callHeli(ctx, ex, secs) {
  const id = `heli-${ex.id}`; if (ctx.getObject(id)) return;
  const lx = ex.x + ex.r + 7, lz = ex.z, gy = ctx.place.terrain?.heightAt?.(lx, lz) ?? 0;
  ctx.spawn(id, { tags: ["heli"], lifetime: secs + 25, feetPosition: { x: lx + 40, y: gy + 60, z: lz - 30 }, rotation: { yaw: 90 },
    primitive: { kind: "scripted", script: "scripts/gen/heli.js", params: { kind: "body" } }, physics: "none",
    audio: { clip: HELI_SND, loop: true, gain: 1, spatial: true, maxDistance: 400 },
    children: [
      { id: "rotor", feetPosition: { x: 0, y: 3.8, z: -0.6 }, primitive: { kind: "scripted", script: "scripts/gen/heli.js", params: { kind: "rotor" } } },
      { id: "tail", feetPosition: { x: 0.3, y: 3.2, z: 9.3 }, rotation: { yaw: 90 }, primitive: { kind: "scripted", script: "scripts/gen/heli.js", params: { kind: "tail" } } },
    ] });
  animate(ctx, `${id}/rotor`, { "rotation.yaw": [0, 360] }, { duration: 0.25, loop: true, easing: "linear" });
  animate(ctx, `${id}/tail`, { "rotation.pitch": [0, 360] }, { duration: 0.12, loop: true, easing: "linear" });
  animate(ctx, id, { "feetPosition.x": lx, "feetPosition.z": lz }, { duration: secs * 0.6, easing: "easeOutCubic" });
  animate(ctx, id, { "feetPosition.y": gy }, { duration: secs * 0.92, easing: "easeOutQuad" });
  me(ctx, SND.exit, 0.9);
  ctx.place.state.rally = { x: ex.x, z: ex.z, until: ctx.now() + (secs + 15) * 1000, why: "heli" }; // ЭВАКУАЦИЯ ПОД ОГНЁМ: the rotor is heard across the zone, raiders come for it
}
// АИРДРОП (creator 2026-12-01 «аирдроп на всех картах этого режима»): once a raid a transport crosses the zone and a crate
// comes down on a parachute at an open spot, red smoke on landing. place.state.drop = { at, x, z, phase: wait|plane|fall|landed }.
// The first raider in the copy (lowest id) runs it; everyone's HUD reads the row.
const AD_PLANE = "cdn/moodboard-realistic-gritty/sfx-military-cargo-plane-four-turboprop-flyover-loop.mp3";
const AD_WARN = "cdn/moodboard-realistic-gritty/sfx-military-radio-static-airdrop-incoming-alert.mp3";
const AD_LAND = "cdn/moodboard-realistic-gritty/sfx-heavy-supply-crate-lands-on-ground-thud-dust.mp3";
const AD_SMOKE = `fx
pop smoke rate=?low:5|mobile:8|26 on=disc(.35) life=?low:2.5..3.5|4..6 v=up(3.2..4.4)+sdir()*.4 size=.7..1.2 acc=buoy(.4)+curl(.4)*.6+drag(.5)+wind()*.6 sz=$size*(.6>4.5) col=<.85,.12,.08>><.55,.1,.08> a=0>.08:.8>.6:.5>0 rot=spin(.15) r=sprite(smoke-puff,alpha)
pop glow n=1 at=disc(.1).c(.5) r=light(<1,.25,.15>,6,10)`;
const AD_DUST = `fx
pop dust burst=26..34 on=disc(.9) life=.8..1.4 v=sdir()*(2..4)+up(.6..1.2) size=.5..0.9 acc=drag(2.2)+buoy(.2) sz=$size*(.6>2.4) col=<.62,.56,.46> a=0>.06:.55>.6:.3>0 rot=spin(.2) r=sprite(smoke-puff,alpha)`;
// РОБОТ-СКОРПИОН (creator 2026-12-01): on СЕВЕР-9 a fresh copy rolls the event once (10%); the boss stands at the ЯДРО's edge.
function planBoss(ctx, zone) {
  for (const id of ["scorpion", "scorpion-wreck"]) if (ctx.getObject(id)) ctx.destroy(id);
  const B = R.scorpion; ctx.place.state.boss = null; ctx.place.state.rally = null;
  if (!B || zone !== B.zone || ctx.random() >= (ctx.self.state.forceBoss ? 1 : B.chance)) return;
  const [x, z] = B.spots[Math.floor(ctx.random() * B.spots.length)], y = ctx.place.terrain?.heightAt?.(x, z) ?? 0;
  ctx.spawn("scorpion", { tags: ["boss", "scorpion"], feetPosition: { x, y, z }, rotation: { yaw: Math.atan2(x, z + 2) * 57.2958 },
    primitive: { kind: "scripted", script: "scripts/gen/scorpion.js" }, physics: { body: "kinematic", collider: "box" },
    behavior: "scripts/scorpion.js", state: { hp: B.hp, max: B.hp, home: { x, z } } });
  ctx.place.state.boss = { on: true, x, z, at: ctx.now() };
  if (ctx.self.state.forceBoss) ctx.self.state.forceBoss = false; // a creator's one-shot test: spent on this raid
  ctx.emit("playSound", { clip: AD_WARN, volume: 0.7, pitch: 0.8 }, { audience: { place: ctx.place.id } });
}
function planDrop(ctx, zone, now) {
  for (const id of ["airdrop", "airdrop-plane"]) if (ctx.getObject(id)) ctx.destroy(id);
  const L = AD.spots?.[zone] ?? AD.spots?.blockade ?? []; if (!L.length) { ctx.place.state.drop = null; return; }
  const [x, z] = L[Math.floor(ctx.random() * L.length)], [a, b] = AD.atSec ?? [240, 420];
  ctx.place.state.drop = { at: now + (a + ctx.random() * (b - a)) * 1000, x, z, phase: "wait" };
}
function dropTick(ctx, now) {
  const D = ctx.place.state.drop; if (!D || D.phase === "landed") return;
  const host = (ctx.place.players ?? []).filter((p) => p.state?.raid?.at && !p.state?.dead).map((p) => String(p.id)).sort()[0];
  if (host !== String(ctx.self.id)) return;
  const gy = ctx.place.terrain?.heightAt?.(D.x, D.z) ?? 0, fall = AD.fallSec ?? 24;
  if (D.phase === "wait" && now >= D.at - 14000) { // the plane: a straight pass over the spot, the crate leaves it overhead
    const a = ctx.random() * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), v = AD.planeSpeed ?? 45, half = v * 14, y = gy + (AD.dropY ?? 95) + 6;
    ctx.spawn("airdrop-plane", { tags: ["airdrop-plane"], lifetime: 32, feetPosition: { x: D.x - dx * half, y, z: D.z - dz * half }, rotation: { yaw: Math.atan2(-dx, -dz) * 57.2958 },
      primitive: { kind: "scripted", script: "scripts/gen/airdrop.js", params: { kind: "plane" } }, physics: "none", castShadow: false,
      audio: { clip: AD_PLANE, loop: true, gain: 1, spatial: true, maxDistance: 900 } });
    animate(ctx, "airdrop-plane", { "feetPosition.x": D.x + dx * half, "feetPosition.z": D.z + dz * half }, { duration: 28, easing: "linear" });
    ctx.emit("playSound", { clip: AD_WARN, volume: 0.7 }, { audience: { place: ctx.place.id } });
    ctx.place.state.drop = { ...D, phase: "plane" }; return;
  }
  if (D.phase === "plane" && now >= D.at) { // the crate leaves the ramp; the canopy opens over it
    ctx.spawn("airdrop", { tags: ["mr-loot", "airdrop"], feetPosition: { x: D.x, y: gy + (AD.dropY ?? 95), z: D.z }, rotation: { yaw: ctx.random() * 360 },
      primitive: { kind: "scripted", script: "scripts/gen/airdrop.js", params: { kind: "crate" } }, physics: "none", state: { kind: "airdrop", name: "АИРДРОП" },
      children: [{ id: "chute", primitive: { kind: "scripted", script: "scripts/gen/airdrop.js", params: { kind: "chute" } } }] });
    animate(ctx, "airdrop", { "feetPosition.y": gy }, { duration: fall, easing: "linear" });
    animate(ctx, "airdrop/chute", { "rotation.yaw": [0, 40, 0], "rotation.roll": [-4, 4, -4] }, { duration: 6, loop: true, easing: "easeInOutSine" });
    ctx.place.state.drop = { ...D, phase: "fall", landAt: now + fall * 1000 }; return;
  }
  if (D.phase === "fall" && now >= D.landAt) { // down: the canopy goes, red smoke marks it for the whole zone
    const o = ctx.getObject("airdrop");
    if (o) { o.feetPosition = { x: D.x, y: gy, z: D.z }; if (ctx.getObject("airdrop/chute")) ctx.destroy("airdrop/chute"); o.physics = { body: "static", collider: "box" }; o.fx = { script: AD_SMOKE }; o.state.landed = true; }
    ctx.emit("fx", { position: { x: D.x, y: gy + 0.2, z: D.z }, script: AD_DUST }, { audience: { place: ctx.place.id } });
    ctx.emit("playSound", { clip: AD_LAND, position: { x: D.x, y: gy, z: D.z }, volume: 1, maxDistance: 160 }, { audience: { place: ctx.place.id } });
    ctx.place.state.drop = { ...D, phase: "landed" };
    ctx.place.state.rally = { x: D.x, z: D.z, until: now + 180000, why: "drop" }; // РЕЙДЕРЫ ИДУТ К АИРДРОПУ: three minutes of a fight over the crate
  }
}
function leftovers(s, raid) { // what's still unspent: whole magazines, grenades, the bought meds
  const out = { he: s.nades?.he ?? 0, meds: raid.meds ?? 0 }; // СВОИ ПАТРОНЫ: whole magazines go back as that gun's own packs
  const am = { ...(s.ammo ?? {}) }; if (s.weapon) am[s.weapon] = { mag: s.mag ?? 0, reserve: s.reserve ?? 0 };
  for (const [w, a] of Object.entries(am)) { if (!R.supplies?.["ammo_" + w]) continue; const n = Math.floor(((a?.mag ?? 0) + (a?.reserve ?? 0)) / magOf(w)); if (n > 0) out["ammo_" + w] = n; }
  return out;
}
function finish(ctx, ok, why, h) { // the end of a raid: an exit keeps it all, a death loses it all
  const s = ctx.self.state, raid = { ...(s.raid ?? {}) }, mr = { ...mrState(s) };
  if (!Array.isArray(raid.bag)) raid.bag = []; if (!raid.kit) raid.kit = {}; // a raid row written without a bag (a test or a half-made start) still ends cleanly
  mr.inv = { ...mr.inv }; mr.loot = { ...mr.loot }; mr.kit = { ...mr.kit };
  const value = raidValue(raid.bag);
  const left = leftovers(s, raid); // непотраченные патроны, гранаты, аптечки
  if (ok) {
    mr.sup = { ...(mr.sup ?? {}) }; for (const [k, n] of Object.entries(left)) if (n > 0) mr.sup[k] = (mr.sup[k] ?? 0) + n;
    for (const t of raid.bag) { if (t.k && R.items[t.k]?.ticket) mr.gold = (mr.gold ?? 0) + 1; else if (t.k) put(mr.loot, t.k); else if (t.v) { mr.vinv = { ...(mr.vinv ?? {}) }; put(mr.vinv, vk(t.g, t.lvl, t.v)); } else put(mr.inv, key(t.g, t.g === "gun" ? qKey(t.w, t.q) : t.lvl)); }
    const worn = { armor: s.mrArmor, helmet: s.mrHelmet }; // what's left of the worn vest and helmet
    for (const g of SLOTS) { const v = raid.kit[g]; if (!v || (g === "gun" && raid.lent)) continue; const w = worn[g]?.lvl === v && worn[g].dur < FULL(g, v) ? worn[g].dur : null;
      if (!mr.kit[g]) { mr.kit = { ...mr.kit }; mr.kit[g] = v; if (g === "gun" || g === "gun2") setQ(mr.kit, g, raid.kit.gq?.[g]); const sk = raid.kit.skin?.[g]; if (sk) mr.kit.skin = { ...(mr.kit.skin ?? {}), [g]: sk }; if (w != null) mr.dur = { ...(mr.dur ?? {}), [g]: w }; } else { backTo(mr, raid.kit, g, v); if (w != null) { mr.dmg = { ...(mr.dmg ?? {}) }; mr.dmg[key(g, v)] = Math.min(mr.dmg[key(g, v)] ?? 1e9, w); } } }
    for (const t of raid.bag) if ((t.g === "armor" || t.g === "helmet") && t.dur != null && t.dur < FULL(t.g, t.lvl)) { mr.dmg = { ...(mr.dmg ?? {}) }; mr.dmg[key(t.g, t.lvl)] = Math.min(mr.dmg[key(t.g, t.lvl)] ?? 1e9, t.dur); }
    if (raid.kit.acc?.length) { mr.acc = { ...(mr.acc ?? {}) }; for (const v of raid.kit.acc) put(mr.acc, v); } // аксессуары вынесены: back to the stash
    mr.outs = (mr.outs ?? 0) + 1;
    me(ctx, SND.exit, 1);
  }
  let saved = null;
  if (!ok && !raid.mp) { // соло: смерть забирает не всё, каждая вещь уцелеет с шансом
    const P = R.soloKeep ?? 0.5, keep = () => ctx.random() < P; saved = [];
    for (const t of raid.bag) if (keep()) { if (t.k && R.items[t.k]?.ticket) mr.gold = (mr.gold ?? 0) + 1; else if (t.k) put(mr.loot, t.k); else if (t.v) { mr.vinv = { ...(mr.vinv ?? {}) }; put(mr.vinv, vk(t.g, t.lvl, t.v)); } else put(mr.inv, key(t.g, t.g === "gun" ? qKey(t.w, t.q) : t.lvl)); saved.push(t); }
    for (const g of SLOTS) { const v = raid.kit[g]; if (!v || (g === "gun" && raid.lent)) continue; if (keep()) { backTo(mr, raid.kit, g, v); saved.push(g === "gun" || g === "gun2" ? { g: "gun", w: v, q: raid.kit?.gq?.[g] ?? 3 } : { g, lvl: v }); } }
    mr.sup = { ...(mr.sup ?? {}) }; for (const [k, n] of Object.entries(left)) { let c = 0; for (let i = 0; i < n; i++) if (keep()) c++; if (c) mr.sup[k] = (mr.sup[k] ?? 0) + c; }
  }
  const kills = Math.max(0, (s.kills ?? 0) - (raid.k0 ?? s.kills ?? 0));
  if (kills) ctrBump(ctx, mr, "kill", kills);
  honRaid(mr, kills, ok ? value : 0, raid.at ? (ctx.now() - raid.at) / 1000 : 0); // НАГРАДЫ ЗА ЧЕСТЬ: задания недели
  if (ok) { ctrBump(ctx, mr, "exit", 1, { zone: raid.zone }); ctrBump(ctx, mr, "haul", value); for (const t of raid.bag) if (t.k) ctrBump(ctx, mr, "bring", 1, { k: t.k }); }
  for (const w of raid.opened ?? []) ctrBump(ctx, mr, "open", 1, { what: w });
  if (raid.boss) ctrBump(ctx, mr, "boss", 1);
  record(ctx, ok ? value : 0, kills, raid.zone);
  mr.best = Math.max(mr.best ?? 0, ok ? value : 0); mr.frags = (mr.frags ?? 0) + kills;
  mr.last = { ok, why, value, kills, n: raid.bag.length, at: ctx.world.date, items: ok ? raid.bag.slice(0, 24) : saved ? saved.slice(0, 24) : [], saved: saved ? saved.length : null, sup: ok ? left : null };
  s.mr = mr; s.raid = null; s.mrArmor = null; s.mrHelmet = null; s.nearLoot = null; s.nades = {}; s.nadeSel = null; s.mrBag = false;
  s.mrMenu = "play";
  ctx.self.session.mr = {};
  h.goHub(); // back to the bunker: the result banner waits there
}
function abandon(ctx, why) { // left the zone some other way (☰, a reload): the gear stays in the zone
  const s = ctx.self.state, mr = { ...mrState(s) }, raid = s.raid;
  let saved = null;
  if (raid && !raid.mp) { // соло: a crash or reload is no worse than a death: each thing survives with soloKeep's chance
    mr.inv = { ...mr.inv }; mr.loot = { ...mr.loot }; const P = R.soloKeep ?? 0.5, keep = () => ctx.random() < P; saved = [];
    for (const t of raid.bag ?? []) if (keep()) { if (t.k && R.items[t.k]?.ticket) mr.gold = (mr.gold ?? 0) + 1; else if (t.k) put(mr.loot, t.k); else if (t.v) { mr.vinv = { ...(mr.vinv ?? {}) }; put(mr.vinv, vk(t.g, t.lvl, t.v)); } else put(mr.inv, key(t.g, t.g === "gun" ? qKey(t.w, t.q) : t.lvl)); saved.push(t); }
    for (const g of SLOTS) { const v = raid.kit?.[g]; if (!v || (g === "gun" && raid.lent)) continue; if (keep()) { backTo(mr, raid.kit, g, v); saved.push(g === "gun" || g === "gun2" ? { g: "gun", w: v, q: raid.kit?.gq?.[g] ?? 3 } : { g, lvl: v }); } }
  }
  if (raid?.at) honRaid(mr, Math.max(0, (s.kills ?? 0) - (raid.k0 ?? s.kills ?? 0)), 0, (ctx.now() - raid.at) / 1000); // НАГРАДЫ ЗА ЧЕСТЬ: фраги и минуты и тут
  mr.last = { ok: false, why, value: raidValue(s.raid?.bag), n: s.raid?.bag?.length ?? 0, items: saved ? saved.slice(0, 24) : [], saved: saved ? saved.length : null };
  s.mr = mr; s.raid = null; s.mrArmor = null; s.mrHelmet = null; s.nearLoot = null; s.nades = {}; s.nadeSel = null;
}

// ── ЛИДЕРБОРД (creator 2026-12-01): вынос (what an exit carried out, in metro-cash) and frags, per raid ──
// one row per finished raid in cz_runs (scripts/db.js); boards read it by span. Friends: none (the game cannot know them);
// ОТРЯД is the squad in your bunker; РЕГИОН is Spawn's connection region of the player.
const weekOf = (d) => { const t = Date.parse(d + "T00:00:00Z"), day = (new Date(t).getUTCDay() + 6) % 7; return new Date(t - day * 864e5).toISOString().slice(0, 10); };
function record(ctx, value, kills, zone) {
  const me_ = ctx.self, d = ctx.world.date;
  ctx.sql`INSERT INTO cz_runs (user_id, name, value, kills, zone, day, wk, region, test) VALUES (@caller, ${me_.displayName ?? "Боец"}, ${Math.round(value)}, ${kills}, ${zone ?? "blockade"}, ${d}, ${weekOf(d)}, ${me_.region ?? null}, ${me_.isTestAccount ? 1 : 0})`.catch?.((e) => ctx.log("cz_runs", e?.detail ?? String(e)));
}
export const BOARD_SPANS = [["raid", "ЗА МАТЧ"], ["all", "ВСЁ ВРЕМЯ"], ["week", "НЕДЕЛЯ"], ["day", "ДЕНЬ"], ["server", "СЕРВЕР"], ["region", "РЕГИОН"], ["squad", "ОТРЯД"]];
function board(ctx, s) {
  const by = s.mrBoardBy === "kills" ? "kills" : "value", span = s.mrBoardSpan, d = ctx.world.date, self = ctx.self;
  const col = by === "kills" ? "kills" : "value";
  const agg = span === "raid" ? `MAX(${col})` : `SUM(${col})`;
  const squadIds = JSON.stringify(squad(ctx).map((p) => p.userId).filter(Boolean));
  const stamp = `${by}:${span}:${ctx.now()}`; s.mrBoard = { by, span, rows: null, at: stamp };
  const done = (r) => { const st = self.state; if (st.mrBoard?.at !== stamp) return; st.mrBoard = { by, span, at: stamp, rows: (r?.rows ?? []).map((x) => ({ n: String(x.name ?? "Боец").slice(0, 24), v: Math.round(x.v ?? 0), me: !!x.me })), total: r?.total ?? null }; };
  const fail = (e) => { ctx.log("board", e?.detail ?? String(e)); const st = self.state; if (st.mrBoard?.at === stamp) st.mrBoard = { by, span, at: stamp, rows: [] }; };
  let q;
  if (span === "raid" || span === "all") q = by === "kills" // creator #65772: «наибольший вынос за всё время» = the single best raid ever, not a sum
    ? ctx.sql`SELECT name, MAX(kills) AS v, user_id = @caller AS me FROM cz_runs WHERE NOT test GROUP BY user_id ORDER BY v DESC LIMIT 20`
    : ctx.sql`SELECT name, MAX(value) AS v, user_id = @caller AS me FROM cz_runs WHERE NOT test GROUP BY user_id ORDER BY v DESC LIMIT 20`;
  else if (span === "week") q = by === "kills" ? ctx.sql`SELECT name, SUM(kills) AS v, user_id = @caller AS me FROM cz_runs WHERE NOT test AND wk = ${weekOf(d)} GROUP BY user_id ORDER BY v DESC LIMIT 20` : ctx.sql`SELECT name, SUM(value) AS v, user_id = @caller AS me FROM cz_runs WHERE NOT test AND wk = ${weekOf(d)} GROUP BY user_id ORDER BY v DESC LIMIT 20`;
  else if (span === "day") q = by === "kills" ? ctx.sql`SELECT name, SUM(kills) AS v, user_id = @caller AS me FROM cz_runs WHERE NOT test AND day = ${d} GROUP BY user_id ORDER BY v DESC LIMIT 20` : ctx.sql`SELECT name, SUM(value) AS v, user_id = @caller AS me FROM cz_runs WHERE NOT test AND day = ${d} GROUP BY user_id ORDER BY v DESC LIMIT 20`;
  else if (span === "server") { // СЕРВЕР: the whole server's haul today, and who carried it
    q = by === "kills" ? ctx.sql`SELECT name, SUM(kills) AS v, user_id = @caller AS me FROM cz_runs WHERE NOT test AND day = ${d} GROUP BY user_id ORDER BY v DESC LIMIT 20` : ctx.sql`SELECT name, SUM(value) AS v, user_id = @caller AS me FROM cz_runs WHERE NOT test AND day = ${d} GROUP BY user_id ORDER BY v DESC LIMIT 20`;
    const tq = by === "kills" ? ctx.sql`SELECT SUM(kills) AS t, COUNT(*) AS n FROM cz_runs WHERE NOT test AND day = ${d}` : ctx.sql`SELECT SUM(value) AS t, COUNT(*) AS n FROM cz_runs WHERE NOT test AND day = ${d}`;
    tq?.then?.((r) => { const st = self.state; if (st.mrBoard?.at === stamp) st.mrBoardTotal = { t: r?.rows?.[0]?.t ?? 0, n: r?.rows?.[0]?.n ?? 0, at: stamp }; }, fail);
  }
  else if (span === "region") { const rg = self.region ?? null; if (!rg) { s.mrBoard = { by, span, at: stamp, rows: [], noRegion: true }; return; }
    q = by === "kills" ? ctx.sql`SELECT name, SUM(kills) AS v, user_id = @caller AS me FROM cz_runs WHERE NOT test AND region = ${rg} GROUP BY user_id ORDER BY v DESC LIMIT 20` : ctx.sql`SELECT name, SUM(value) AS v, user_id = @caller AS me FROM cz_runs WHERE NOT test AND region = ${rg} GROUP BY user_id ORDER BY v DESC LIMIT 20`; }
  else q = by === "kills" ? ctx.sql`SELECT name, SUM(kills) AS v, user_id = @caller AS me FROM cz_runs WHERE user_id IN (SELECT value FROM json_each(${squadIds})) GROUP BY user_id ORDER BY v DESC LIMIT 20` : ctx.sql`SELECT name, SUM(value) AS v, user_id = @caller AS me FROM cz_runs WHERE user_id IN (SELECT value FROM json_each(${squadIds})) GROUP BY user_id ORDER BY v DESC LIMIT 20`;
  q?.then?.(done, fail);
}

// ── АДМИН-ПАНЕЛЬ (creator 2026-12-02 «заспавнить событие определенной карты»): the creator starts a map's event where he stands
const ADMIN_UID = "pa_9de45b835f50d39793df38dc9b01b2e4";
export const ADMIN_LOOT = { items: Object.keys(R.items).map((k) => ({ k, name: R.items[k].name, tier: R.items[k].tier })), guns: Object.keys(R.guns) };
export function adminEvent(ctx, ev) {
  if (!isRaid(ctx)) return false; // only fps.js adminInput calls it, after its creator check
  return adminEventAt(ctx, ev, ctx.self.feetPosition, ctx.self.rotation?.yaw ?? 0);
}
// СОБЫТИЕ НА ВЫБРАННОЙ КАРТЕ (creator #84693): the referee of a raid copy fires it around a raider there; the player path above uses its own feet
export function adminEventAt(ctx, ev, f, yawDeg) {
  if (!isRaid(ctx) || !f) return false;
  const now = ctx.now(), yaw = ((yawDeg ?? 0) * Math.PI) / 180;
  const ahead = (d) => ({ x: f.x - Math.sin(yaw) * d, z: f.z - Math.cos(yaw) * d });
  if (ev === "drop") { // the plane in 14 s, the crate 40 m ahead
    for (const id of ["airdrop", "airdrop-plane"]) if (ctx.getObject(id)) ctx.destroy(id);
    const a = ahead(40); ctx.place.state.drop = { at: now + 16000, x: a.x, z: a.z, phase: "wait" }; return true;
  }
  if (ev === "boss") { // РОБОТ-СКОРПИОН 30 m ahead, any raid map
    for (const id of ["scorpion", "scorpion-wreck"]) if (ctx.getObject(id)) ctx.destroy(id);
    const B = R.scorpion, a = ahead(30), y = ctx.place.terrain?.heightAt?.(a.x, a.z) ?? f.y;
    ctx.spawn("scorpion", { tags: ["boss", "scorpion"], feetPosition: { x: a.x, y, z: a.z }, rotation: { yaw: Math.atan2(f.x - a.x, f.z - a.z) * 57.2958 },
      primitive: { kind: "scripted", script: "scripts/gen/scorpion.js" }, physics: { body: "kinematic", collider: "box" },
      behavior: "scripts/scorpion.js", state: { hp: B.hp, max: B.hp, home: { x: a.x, z: a.z } } });
    ctx.place.state.boss = { on: true, x: a.x, z: a.z, at: now };
    ctx.emit("playSound", { clip: AD_WARN, volume: 0.7, pitch: 0.8 }, { audience: { place: ctx.place.id } }); return true;
  }
  if (ev === "blow") { // ВЫБРОС: the siren now, the wave after the usual minute (ЧАЭС's sim runs it)
    const BW = R.blowAdmin ?? { warnSec: 60, hitSec: 22 }; const t0 = now + 1000;
    ctx.place.state.blow = { warn: t0, hit: t0 + BW.warnSec * 1000, end: t0 + (BW.warnSec + BW.hitSec) * 1000, ph: "idle" }; return true;
  }
  return false;
}
