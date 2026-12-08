// CONFLICT ZONE: its screens (creator's ask, 2026-11-30): the window's button in the metro, the mode's main menu
// (ИГРАТЬ · ЧЁРНЫЙ РЫНОК · СКЛАД), and the raid's HUD (clock, exits, armor, backpack, the search window).
import R from "./data/royale.yml";
import ICO from "./data/cz-icons.yml";
import { ICON3D } from "./data/icons3d.js";
const ico = (src, alt, px) => (src ? `<img src="${src}" style="width:${px}px;height:${px}px;object-fit:contain;vertical-align:middle;filter:drop-shadow(0 2px 3px #000)">` : `<span style="font-size:${Math.round(px * 0.8)}px">${alt ?? "?"}</span>`);
import { WNAME } from "./extras.js";
import SHOTS from "./data/mega-shots.yml";
import { weekend, span } from "./weekend.js";
import { HONOR as HN, honView, rankOf, rankName, mProgress } from "./honor.js"; // НАГРАДЫ ЗА ЧЕСТЬ
import { qSplit, qKey, priceOf as gPrice } from "./royale.js"; // КАЧЕСТВО ОРУЖИЯ
import { ZONES, exitsOf, BAG_BUYS, bagBuy, raidSecOf, BOARD_SPANS, repairCost, bagW, contractsFor, TIER as ZTIER, tierOf } from "./royale.js";

export const ART = { vest: "/cdn/value.a3035644d883572ccdd72f4b0987cdafaca11051f398a9ed8b5ef8f645434194.png", helmet: "/cdn/value.c27c8c9977d974479c64ea038ca33e26110cc91aa1d078b80fe2c7111730688b.png", bag: "/cdn/value.172108293c138671ae83c81e7ec8c49f5632a97bac3150d61ed6d280b85604e7.png",
  maps: { // creator 2026-12-05 «карточки по снимкам самой карты»: real frames of each map, shot in the game
    nusa: "/cdn/value.9c1cc6c7d949282eb5d28ae0f9de2a09b338876b730e64948514907345c33335.jpeg", chaes: "/cdn/value.d66fad0b96cdd7f4b710d448bd12b54e49dfd341812382a04996a7588af858fe.jpg", blockade: "/cdn/value.03ff4409be4f3b0beab73a39c70324da48faadaff8a08f54af2934f6483c3527.jpg", arctic: "/cdn/value.4efb038522e1153af7b4e0e5399b1b7b82fa3cf773900070cbdff60584d77736.jpg", fogport: "/cdn/value.5dbc20fc02d439c4c04493635f46b2209124996747f520babb408502ab8c2f3c.jpg", sealtown: "/cdn/value.03665d7c7cacf0e8701444eb2009313575d94ac5461ee4463b4c97dad3a050c9.jpg" } };
const EMBLEM = "/cdn/value.ef071f652a481f08cdedd06d777cce597d677750724ad0f05450ffa0e9f72ff5.png";
// ЗАСТАВКА (creator 2026-11-30: «сделай такую же загрузку в режим, только своё»): the ride from the metro into the zone,
// and its first half-second there: dark navy, our emblem, the mode's name, «Запуск CONFLICT ZONE…». Only on the way into a raid.
export function mrSplash(s, now) {
  const r = s.raid; if (!r) return "";
  const t = r.at ? now - r.at : 0; if (r.at && t > 500) return ""; // creator 2026-11-30: «загрузка в рейд такая долгая»: it lifts the moment you stand, no 3 s hold
  const fade = r.at ? Math.max(0, Math.min(1, (500 - t) / 400)) : 1;
  return `<div style="position:fixed;inset:0;z-index:40;background:#090d18;opacity:${fade};pointer-events:${fade > 0.5 ? "auto" : "none"};display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:inherit;color:#c9cfdc">
    <div style="display:flex;align-items:center;gap:min(80px,8vw)">
      <img src="${EMBLEM}" style="height:min(130px,24vh);filter:drop-shadow(0 0 12px #3a5aa066)">
      <div style="width:2px;height:min(110px,20vh);background:linear-gradient(transparent,#c8a24a,transparent)"></div>
      <div style="text-align:left"><div style="font-size:min(46px,8vh);font-weight:900;letter-spacing:6px;color:#e8a23a;line-height:1">METRO</div><div style="font-size:min(46px,8vh);font-weight:900;letter-spacing:6px;color:#efe6d2;line-height:1">ROYALE</div><div style="font-size:min(12px,2.2vh);letter-spacing:5px;color:#8a93a8;margin-top:6px">COBALT FIELD</div></div>
    </div>
    <div style="position:absolute;bottom:18vh;font-size:min(15px,2.8vh);color:#9aa3b8;letter-spacing:1px">Запуск CONFLICT ZONE<span style="animation:mrdots 1.2s steps(4) infinite;display:inline-block;width:1.2em;overflow:hidden;vertical-align:bottom;white-space:nowrap">...</span></div>
    <div style="position:absolute;bottom:7vh;text-align:center;font-size:min(10px,1.9vh);color:#4a5268;line-height:1.6">© 2026 COBALT FIELD, tenebris_1<br>${(ZONES[s.raid?.zone] ?? ZONES.blockade).name}, ${Math.round(raidSecOf(s.raid?.zone, s.raid?.tier) / 60)} МИН, 3 ВЫХОДА</div>
    <style>@keyframes mrdots{from{width:0}to{width:1.2em}}</style></div>`;
}
// ЗОНЫ (creator 2026-12-01: her names): blockade stands; the other three open once their builders walk them (zones/<k>.yml open)
const ZART = { blockade: "blockade", sever: "arctic", gavan: "fogport", nerpa: "sealtown", chaes: "chaes", nusa: "nusa" };
const MAPS = Object.entries(ZONES).map(([k, z]) => ({ k, art: ZART[k], name: z.name, open: !!z.open, mp: !!z.mpOnly, sub: z.open ? z.sub : "строится" }));
// РЕДКИЕ ТРОФЕИ: painted 2026-12-01, cut out
const TROPHY = { a_bigmono: "/cdn/value.9f637bb8c9f496dac313d2007bc604da5f266c903f9822518194d75a1b8660e1.png", a_compass: "/cdn/value.a1303dd1815e175d04e453bfe819a2a9fec5467bbc904a3b4eaabbc2331654df.png", a_flower: "/cdn/value.23045ec1062314371e62bbd32ba3ce89046834a7f9fda8d72acc09869cc0220d.png", a_jelly: "/cdn/value.9ff3f8a1e1bee0a46f96eb1effdc53c5485e8f5ac638760ec6ea9c928f0ec133.png", a_slime: "/cdn/value.9d1d4103f840f3fad14251159d55cd6b21389e8670da2a0b353bc9d24bc85985.png", a_monolith: "/cdn/value.993041bc05d204defc524e414ef901f57dfd34bbae89334909169e5ffc449bce.png", t_dev: "/cdn/value.0eb57ce6db8ccc95ed31cf35995fb9864781302684f65068d7925a4d9320df8c.png", t_ak: "/cdn/value.94ddea5124fbd010a1c6e0b67348394bd51c755697e3923faaa8354dda88e83f.png", t_egg: "/cdn/value.10d4a72865119460a6f1a8655654ff4ba3bcf7b9d885339fd62d999335ae03dd.png", t_icon: "/cdn/value.17eb965bd5fbdc0b25a0e72a1685dcbc0d5517f3cfc88fa6f8689b6ede5c8fdf.png", t_meteor: "/cdn/value.669af18902b58af5a9f83aaf4b165b16523d1c18b1516ee4f674f68b535dc32e.png", t_order: "/cdn/value.49cf40d4b7eafb699c7fd182193c621134a5e40ac014c67f1022178a4c26343a.png", t_samovar: "/cdn/value.926e806cf0c0aac1a7d9209870980d0ce754743889e1fa75671631e5abba69d7.png", t_skull: "/cdn/value.92f8410f8eefbb0f6cfd0de50862e8ace3eb2e39ee49a9fa90654d8eb0e1a191.png", t_tape: "/cdn/value.bf23115e9a3b4ea4107582b1af8e84682d187927d0397c2f98e80aaa982841fe.png" };
const ticon = (k, px) => TROPHY[k] ? `<img src="${TROPHY[k]}" style="width:${px}px;height:${px}px;object-fit:contain;vertical-align:middle;filter:drop-shadow(0 0 4px #e0a03a88)">` : ico(ICO.items?.[k], R.items[k]?.icon, px);
const ACC = "#e8a23a", INK = "#efe6d2", DIM = "#9a907c", BG = "#12110ef4", PANEL = "#1d1b16", LINE = "#3b3529", CASH = "#9be07a";
const esc = (v) => String(v ?? "").replace(/[<>&"]/g, "");
// МЕТРОВАЛЮТА (creator 2026-11-30: «значком большой буквой М»): the badge before every sum
const MC = `<span style="display:inline-block;background:#e8c766;color:#14110b;font-weight:900;font-family:Georgia,serif;line-height:1;padding:1px 3px 0;border-radius:2px;font-size:0.85em;margin-right:4px;vertical-align:1px;text-shadow:none">M</span>`;
const esc_ = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const money = (n) => Math.round(n ?? 0).toLocaleString("ru-RU").replace(/,/g, " ");
const act = (o) => `onclick="sendAction('mr', ${JSON.stringify(o).replace(/"/g, "&quot;")})"`;
// РЕДКОСТЬ (creator 2026-12-01): ур.6 мифический красный, 5 розовый, 4 фиолетовый, 3 синий, 2 зелёный, 1 серый
const TIER = ["#8f8f8f", "#5fbf5a", "#4a8fe0", "#a35ae0", "#ff5fb8", "#e8342a", "#ffcf3a"]; // ур.7 золотой (2026-12-07, her pick)
const gradeCol = (g) => TIER[Math.max(1, Math.min(5, g ?? 1)) - 1]; // аксессуар: качество 5..1 → розовый..серый
const tierCol = (l) => TIER[Math.max(0, Math.min(6, (l ?? 1) - 1))];
const pic = (src, alt, size) => (src ? `<img src="${src}" style="width:${size}px;height:${size}px;object-fit:contain;filter:drop-shadow(0 2px 3px #000)">` : `<div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;font-size:${Math.round(size * 0.55)}px">${alt}</div>`);
const GEARIC = { armor: { 1: "/cdn/value.c6a271477fbe5eb709b86ac7e38deb813e138cab0da9a144bac5a64decc604e1.webp", 2: "/cdn/value.59536c7a26643cb176f82e69e44505c21b62922eaec6d04c749f33a4b03fbf75.webp", 3: "/cdn/value.71ec0c3823fe8a823197c8dd16d3e891287be5842efe3b707d45927e2934595a.webp", 4: "/cdn/value.cccde0348e98ebdf00ae61d5e92e942c8dbbcee610bd88103419292675ccc1a8.webp", 5: "/cdn/value.5d7e6b5acf014923af2e07e9a13ef9e5e6d6f23d06a8464675a7f984c6f96ae8.webp", 6: "/cdn/value.8edb8b42a9131710d9368b2ffbd85d4a19726e3b73611d8c3760893705cd5f30.webp" }, helmet: { 1: "/cdn/value.0212096fca789bdc47b27ca49d36a858e649869ca0a6b39c30fa0c5d3b42fbcc.webp", 2: "/cdn/value.959761d2a09fd91af3e2bc0298c5cfda6841e1ac8922d4623c05561f39a2299b.webp", 3: "/cdn/value.90513a0bac86f3d7ae6a66db00362c765f3a2d33e493387aa5ef4ee43e84c486.webp", 4: "/cdn/value.be082c78dbb56e65d50d70093bfd73e1b708b331acf662617e404879306a8c56.webp", 5: "/cdn/value.25a3e157971c830ccf4877691bb8bcdb84eb51c960c34ef11ab47fb0319f6c83.webp", 6: "/cdn/value.7f51878d8f36de48a95655367c0406a1d3f204d2b38764b6d0be37095e2eb43e.webp" }, bag: { 1: "/cdn/value.359753853f5729c257354affa334446824d28234a9238aad5b4f8d66900eb261.webp", 2: "/cdn/value.8a52c46fcfd5d7b2d0df9f229a49d0b7ef6b9483b20b006f606df2bf3e7dbe18.webp", 3: "/cdn/value.4e0bc87c34652132139d72ffc377b0b4a28d7cb89d52802dd29a4e3703ae1a1e.webp", 4: "/cdn/value.998540d37ff78dfa0275369cf666193adc6aa7fc2195db224ecf3393df4b1ae3.webp", 5: "/cdn/value.013fb2ed9a345000ef3d8aa925351c617b532f385982ca3850cbe0dbf55b6056.webp", 6: "/cdn/value.0a032bc05acca3a312de65424214975f38f59adb71d6a53b802b866e00ca99c9.webp" } }; // per-level 3D renders (creator 2026-12-01)
// ДЖАГГЕРНАУТ (creator 2026-12-08 «свои иконки и названия»): 3D renders of his suit and helmet (art/juggernaut/icons.py)
const JICON = { armor: "/cdn/value.8db965046abc5d293d737499d56ba1543c0b882a1ed142270d25066731c0a31a.webp", helmet: "/cdn/value.88d1a4129f275ba1417d559d6f4cf200841cfac7d421acde56ee2c742d1da94f.webp" }, JNAME = { armor: "БРОНЯ ДЖАГГЕРНАУТА", helmet: "ШЛЕМ ДЖАГГЕРНАУТА" };
const gearPic = (g, size, v, sk) => (sk === "jugg" && JICON[g]) ? pic(JICON[g], "", size) : ((g === "gun" || g === "gun2") && ICON3D.gun[qSplit(v)[0]] ? pic(ICON3D.gun[qSplit(v)[0]], "", size) : ICON3D[g]?.[+v] ? pic(ICON3D[g][+v], "", size) : GEARIC[g]?.[+v] ? pic(GEARIC[g][+v], "", size) : g === "armor" ? pic(ART.vest, "🦺", size) : g === "helmet" ? pic(ART.helmet, "⛑", size) : g === "bag" ? pic(ART.bag, "🎒", size) : `<svg viewBox="0 0 64 64" width="${size}" height="${size}" style="filter:drop-shadow(0 2px 3px #000)"><g fill="#3a3d40" stroke="#8a8f94" stroke-width="1.2" stroke-linejoin="round"><path d="M4 30h30l4-3h18v6H44l-2 2h-6l-3 9h-6l2-9H18l-3 6H8l2-6H4z"/><rect x="22" y="21" width="12" height="4" rx="1"/><path d="M26 35l-2 9h5l2-9z" fill="#2a2c2e"/></g></svg>`);
const GN = { armor: "БРОНЯ", helmet: "ШЛЕМ", bag: "РЮКЗАК", gun: "ОРУЖИЕ", gun2: "ВТОРОЕ ОРУЖИЕ" };
const supPic = (v, size) => `<div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center">${ico(ICO.sup?.[v], R.supplies?.[v]?.icon, size)}</div>`;
const gq = (v) => qSplit(v)[1]; // 1..5
const qTag = (v) => { const q = gq(v); return `<span style="display:block;font-size:9px;letter-spacing:1px;font-weight:800;color:${tierCol(q)}">${R.gunQ?.[q]?.name?.toUpperCase() ?? ""}</span>`; };
const label = (g, v, sk) => (sk === "jugg" && JNAME[g]) ? JNAME[g] : (g === "sup" ? R.supplies?.[v]?.name ?? v : (g === "gun" || g === "gun2") ? (WNAME[qSplit(v)[0]] ?? String(qSplit(v)[0]).toUpperCase()) + qTag(v) : `${GN[g]} ${v} УР.`);
const btn = (on, txt, extra = "", style = "") => `<button ${on} ${extra} style="pointer-events:auto;touch-action:manipulation;font-family:inherit;font-weight:800;letter-spacing:1px;cursor:pointer;${style}">${txt}</button>`;

// the window in the metro: walk up to it and a button says what it is
export function mrBooth(s) {
  if (!s.nearMR || s.mrMenu) return "";
  return btn(act({ op: "hub" }), `<div style="font-size:11px;letter-spacing:4px;color:${DIM}">ОКНО</div><div style="font-size:19px;letter-spacing:3px;color:${ACC}">CONFLICT ZONE</div>`, "", `position:absolute;left:50%;top:64%;transform:translateX(-50%);background:#16130ee8;border:2px solid ${ACC};color:${INK};padding:8px 22px;border-radius:4px;box-shadow:0 0 18px #e8a23a44`);
}

// the mode's main menu: a full screen over the metro
export function mrMenu(s) {
  const mr = s.mr ?? { cash: R.startCash, inv: {}, loot: {}, kit: {} }, tab = s.mrMenu ?? "play";
  let h = `<div data-interactive style="pointer-events:auto;position:fixed;inset:0;z-index:20;background:${BG};color:${INK};font-family:inherit;display:flex;flex-direction:column;overflow:hidden">`;
  // the strip on top: name, tabs, cash, close
  h += `<div style="display:flex;align-items:center;gap:6px;padding:8px 14px;border-bottom:2px solid ${LINE};background:#0d0c0a;flex-wrap:wrap">
    <div style="font-size:min(22px,4vh);font-weight:900;letter-spacing:4px;color:${ACC};margin-right:12px">CONFLICT ZONE</div>`;
  for (const [k, t] of [["play", "ИГРАТЬ"], ["market", "ЧЁРНЫЙ РЫНОК"], ["stash", "СКЛАД"]]) h += btn(act({ op: "menu", tab: k }), t, "", `background:${tab === k ? ACC : "transparent"};color:${tab === k ? "#14110b" : INK};border:1px solid ${tab === k ? ACC : LINE};padding:6px 12px;font-size:13px;border-radius:3px`);
  h += `<div style="flex:1"></div><div style="font-size:min(20px,3.6vh);font-weight:900;color:${CASH};letter-spacing:1px">${MC}${money(mr.cash)}</div>`;
  h += btn(act({ op: "menu", open: false }), "✕", "", `margin-left:10px;background:#2a241a;border:1px solid ${LINE};color:${INK};padding:5px 12px;font-size:16px;border-radius:3px`) + `</div>`;
  h += `<div style="flex:1;overflow:auto;padding:min(14px,2vh) 14px">`;
  if (mr.last) h += lastRaid(mr.last);
  h += tab === "market" ? market(s, mr) : tab === "stash" ? stash(mr) : play(mr);
  return h + `</div></div>`;
}
function lastRaid(L) {
  const col = L.ok ? CASH : "#e0503a";
  return `<div style="display:flex;align-items:center;gap:12px;border:2px solid ${col};background:${L.ok ? "#1a2614" : "#2a1410"};padding:8px 12px;margin-bottom:10px;border-radius:3px">
    <div style="font-size:min(20px,3.6vh);font-weight:900;letter-spacing:2px;color:${col}">${L.ok ? "ВЫШЕЛ ЖИВЫМ" : "НЕ ВЫБРАЛСЯ"}</div>
    <div style="flex:1;font-size:13px;color:${INK}">${esc(L.why)}. ${L.ok ? `вынес ${L.n} шт. на ${MC}${money(L.value)}${L.sup && (L.sup.ammo || L.sup.he || L.sup.meds) ? `, назад ${L.sup.ammo} маг ${L.sup.he} гран ${L.sup.meds} апт` : ""}` : L.saved != null ? `уцелело ${L.saved} шт. снаряги и хабара, прочее в зоне` : L.n ? `в зоне осталось ${L.n} шт. на ${MC}${money(L.value)} и вся снаряга` : "снаряга осталась в зоне"}</div>
    ${btn(act({ op: "seen" }), "ОК", "", `background:transparent;border:1px solid ${col};color:${col};padding:4px 12px;font-size:12px`)}</div>`;
}
function slot(mr, g) {
  const v = (g === "gun" || g === "gun2") && mr.kit?.[g] ? qKey(mr.kit[g], mr.kit.gq?.[g]) : mr.kit?.[g];
  return `<div style="flex:1 1 120px;min-width:110px;background:${PANEL};border:1px solid ${v ? tierCol((g === "gun" || g === "gun2") ? gq(v) : v) : LINE};border-radius:3px;padding:6px;display:flex;flex-direction:column;align-items:center;gap:3px">
    <div style="font-size:10px;letter-spacing:3px;color:${DIM}">${GN[g]}</div>${gearPic(g, 54, v, mr.kit?.skin?.[g])}
    <div style="font-size:12px;font-weight:800;color:${v ? (mr.kit?.skin?.[g] === "jugg" ? "#e0482c" : INK) : DIM};text-align:center">${v ? label(g, v, mr.kit?.skin?.[g]) : g === "gun" ? "ПМ (дадут)" : "пусто"}</div>
    ${v ? btn(act({ op: "off", g }), "СНЯТЬ", "", `background:#2a1a14;border:1px solid #e0503a;color:#f0b8a8;padding:6px 14px;font-size:12px;font-weight:800;border-radius:3px`) : ""}</div>`;
}
function play(mr) {
  let h = `<div style="font-size:11px;letter-spacing:4px;color:${DIM};margin-bottom:6px">КАРТА</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">`;
  for (const M of MAPS) {
    
    h += `<div style="flex:1 1 180px;min-height:min(120px,20vh);position:relative;border:2px solid ${M.open ? ACC : LINE};border-radius:3px;overflow:hidden;background:#222 ${ART.maps[M.art] ? `url(${ART.maps[M.art]}) center/cover` : ""};${M.open ? "" : "filter:grayscale(1) brightness(.5)"}">
      <div style="position:absolute;inset:auto 0 0 0;padding:6px 8px;background:linear-gradient(transparent,#000d)"><div style="font-size:min(15px,2.8vh);font-weight:900;letter-spacing:1px">${M.name}</div><div style="font-size:11px;color:${M.open ? ACC : DIM}">${M.open ? M.sub : "закрыто. " + M.sub}</div></div></div>`;
  }
  h += `</div><div style="font-size:11px;letter-spacing:4px;color:${DIM};margin-bottom:6px">СНАРЯЖЕНИЕ НА РЕЙД</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${["gun", "gun2", "armor", "helmet", "bag"].map((g) => slot(mr, g)).join("")}</div>`;
  h += `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
    ${btn(act({ op: "go" }), "В РЕЙД ▸", "", `background:${ACC};color:#14110b;border:none;padding:min(14px,2.4vh) 40px;font-size:min(22px,4vh);letter-spacing:4px;border-radius:3px;box-shadow:0 0 20px #e8a23a55`)}
    <div style="flex:1;min-width:200px;font-size:12px;color:${DIM};line-height:1.45">15 минут. шмонай ящики, шкафы, сейфы, рейдеров. выходы откроются через 2 мин, на выходе стой ${R.exitSec} с. лёг в зоне: всё твоё там и осталось. рейдов ${mr.raids ?? 0}, вышел ${mr.outs ?? 0}</div></div>`;
  return h;
}
// БЫСТРЫЙ НАБОР (creator 2026-12-07): фул 4/5/6/7 = броня + шлем + рюкзак одного уровня, один тап покупает и надевает
function fullKits(mr) {
  const row = [4, 5, 6, 7].map((L) => {
    const need = ["armor", "helmet", "bag"].filter((g) => !(mr.kit?.[g] === L && !mr.kit?.skin?.[g]) && R[g]?.[L]);
    const pr = need.reduce((a, g) => a + (R[g][L].price ?? 0), 0), done = !need.length, poor = !done && mr.cash < pr;
    return `<div style="flex:1;min-width:120px;background:${PANEL};border:1px solid ${LINE};border-top:3px solid ${tierCol(Math.min(L, 6))};border-radius:3px;padding:6px;display:flex;flex-direction:column;gap:3px;align-items:center">
      <div style="display:flex;gap:2px">${gearPic("armor", 30, L)}${gearPic("helmet", 30, L)}${gearPic("bag", 30, L)}</div>
      <div style="font-size:14px;font-weight:900;letter-spacing:2px">ФУЛ ${L}</div>
      ${btn(act({ op: "full", l: L }), done ? "НАДЕТ" : `${MC}${money(pr)}`, done || poor ? "disabled" : "", `width:100%;background:${done ? "#1e2a1e" : poor ? "#221d16" : "#2e3a1e"};border:1px solid ${poor || done ? LINE : CASH};color:${done ? "#7fae6a" : poor ? "#7a5a4a" : CASH};padding:6px;font-size:13px;font-weight:800;border-radius:3px`)}</div>`;
  }).join("");
  return `<div style="font-size:11px;color:${DIM};letter-spacing:2px;margin-bottom:4px">БЫСТРЫЙ НАБОР: броня, шлем, рюкзак</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${row}</div>`;
}
function market(s, mr) {
  const cat = s.mrCat ?? "armor", cats = [["armor", "БРОНЯ"], ["helmet", "ШЛЕМЫ"], ["bag", "РЮКЗАКИ"], ["sup", "РАСХОДНИКИ"], ["gun", "ОРУЖИЕ"], ["acc", "АКСЕССУАРЫ"], ["box", "КОНТЕЙНЕРЫ"]];
  let h = `<div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">${cats.map(([k, t]) => btn(act({ op: "cat", cat: k }), t, "", `background:${cat === k ? "#3a2f1c" : "transparent"};border:1px solid ${cat === k ? ACC : LINE};color:${cat === k ? ACC : INK};padding:5px 14px;font-size:12px;border-radius:3px`)).join("")}</div>`;
  h += fullKits(mr); // БЫСТРЫЙ НАБОР фул 4–7
  if (cat === "acc") return h + accView(mr);
  if (cat === "box") return h + boxView(s, mr);
  h += `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px">`;
  const rows = cat === "sup" ? Object.entries(R.supplies ?? {}).map(([k, v]) => ({ v: k, price: v.price, lvl: 2, row: v })) : cat === "gun" ? Object.entries(R.guns).filter(([, v]) => !v.jugg).map(([w, v]) => ({ v: w, price: v.price, lvl: v.price > 40000 ? 6 : v.price > 20000 ? 5 : v.price > 9000 ? 4 : v.price > 3000 ? 3 : 2 })) : Object.entries(R[cat]).map(([l, v]) => ({ v: +l, price: v.price, lvl: +l, row: v }));
  for (const r of rows) {
    const poor = mr.cash < r.price, have = cat === "sup" ? mr.sup?.[r.v] ?? 0 : (mr.inv?.[`${cat}:${r.v}`] ?? 0) + (mr.kit?.[cat] === r.v ? 1 : 0);
    const stat = cat === "sup" ? r.row.note : cat === "armor" || cat === "helmet" ? `−${Math.round(r.row.soak * 100)}% урона, прочн. ${r.row.dur}` : cat === "bag" ? `вместимость ${r.row.cap}` : `${WNAME[r.v] ? "" : ""}с патронами`;
    const on = s.mrSel?.g === cat && (cat === "gun" ? qSplit(s.mrSel?.v)[0] === r.v : s.mrSel?.v === r.v);
    h += `<div ${act({ op: "sel", g: cat, v: r.v })} style="cursor:pointer;background:${PANEL};border:${on ? 2 : 1}px solid ${on ? ACC : LINE};border-top:3px solid ${tierCol(r.lvl)};border-radius:3px;padding:7px;display:flex;flex-direction:column;align-items:center;gap:3px">
      ${cat === "sup" ? supPic(r.v, 58) : gearPic(cat, 58, r.v)}<div style="font-size:13px;font-weight:900;text-align:center">${label(cat, r.v)}</div>
      <div style="font-size:10px;color:${DIM};text-align:center;min-height:13px">${stat}${have ? `, есть ${have}` : ""}</div>
      ${btn(act({ op: "buy", g: cat, v: r.v }), `${MC}${money(r.price)}`, poor ? "disabled" : "", `width:100%;margin-top:2px;background:${poor ? "#221d16" : "#2e3a1e"};border:1px solid ${poor ? LINE : CASH};color:${poor ? "#7a5a4a" : CASH};padding:5px;font-size:13px;border-radius:3px`)}</div>`;
  }
  return h + `</div><div style="font-size:11px;color:${DIM};margin-top:8px">купил: сразу на тебя, если слот пуст. иначе на склад</div>`;
}
// КОНТЕЙНЕР ВИДОВ (creator 2026-12-01): 2 млн, выбивает вид на броню, шлем или рюкзак (4–6 ур.); выбитое надевается и снимается здесь
const SKN = { jugg: ["ДЖАГГЕРНАУТ", "#e0482c", "трофей с Джаггернаута, 3%"], cobra: ["КОБРА", "#f2b81c", "легче: замедление −40%"], steel: ["СТАЛЬНОЙ ФРОНТ", "#7f9bd6", "тяжелее +40%, защита +5%"] }, SLT = { armor: "БРОНЯ", helmet: "ШЛЕМ", bag: "РЮКЗАК" };
function boxView(s, mr) {
  const B = R.gearBox ?? {}, O = B.odds ?? { base: .7, cobra: .15, steel: .15 }, own = mr.skins ?? {}, wear = mr.wearSkin ?? {}, peek = s.mrBoxPeek;
  let h = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px">`;
  for (const L of [4, 5, 6]) { const price = B[L]?.price ?? L * 250000, free = L === 6 && (mr.gearFree6 ?? 0) > 0, poor = mr.cash < price && !free, on = peek === L;
    h += `<div style="background:${PANEL};border:${on ? 2 : 1}px solid ${on ? ACC : LINE};border-top:3px solid ${tierCol(L)};border-radius:3px;padding:7px;display:flex;flex-direction:column;align-items:center;gap:4px">
      <div style="width:64px;height:52px;position:relative"><div style="position:absolute;inset:6px 2px 2px;background:linear-gradient(#5a5040,#3a3226);border:2px solid ${tierCol(L)};border-radius:3px"></div><div style="position:absolute;left:2px;right:2px;top:20px;height:4px;background:${tierCol(L)}"></div><div style="position:absolute;left:25px;top:15px;width:14px;height:14px;background:#14110b;border:2px solid ${tierCol(L)};border-radius:2px"></div></div>
      <div style="font-size:13px;font-weight:900;text-align:center">КОНТЕЙНЕР УР.${L}</div><div style="font-size:10px;color:${DIM};text-align:center">броня, шлем или рюкзак ${L} ур.</div>
      ${btn(act({ op: "boxPeek", v: on ? 0 : L }), on ? "СКРЫТЬ" : "СОДЕРЖИМОЕ", "", `width:100%;background:transparent;border:1px solid ${LINE};color:${INK};padding:4px;font-size:11px;border-radius:3px`)}
      ${btn(act({ op: "gearBox", v: L }), free ? `ПОДАРОК ×${mr.gearFree6}` : `${MC}${money(price)}`, poor ? "disabled" : "", `width:100%;background:${poor ? "#221d16" : "#2e3a1e"};border:1px solid ${poor ? LINE : CASH};color:${poor ? "#7a5a4a" : CASH};padding:5px;font-size:13px;font-weight:800;border-radius:3px`)}</div>`; }
  h += `</div>`;
  if (peek) { const pct = (x) => `${Math.round(x * 1000 / 3) / 10}%`;
    h += `<div style="margin-top:8px;background:${PANEL};border:1px solid ${ACC};border-radius:3px;padding:8px"><div style="font-size:11px;letter-spacing:3px;color:${DIM};margin-bottom:6px">ЧТО ВНУТРИ: КОНТЕЙНЕР УР.${peek}</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px">`;
    for (const g of ["armor", "helmet", "bag"]) for (const [v, nm, col] of [["base", "ОБЫЧНЫЙ", INK], ["cobra", SKN.cobra[0], SKN.cobra[1]], ["steel", SKN.steel[0], SKN.steel[1]]]) { const got = v !== "base" && ((mr.vinv ?? {})[`${g}:${peek}:${v}`] > 0 || (mr.kit?.[g] === peek && mr.kit?.skin?.[g] === v));
      h += `<div style="border:1px solid ${LINE};border-radius:3px;padding:4px;display:flex;flex-direction:column;align-items:center;gap:1px;opacity:${got ? .5 : 1}">${gearPic(g, 34, peek)}<div style="font-size:9px;font-weight:900;color:${col};text-align:center">${nm}</div><div style="font-size:9px;color:${DIM}">${SLT[g]}</div><div style="font-size:11px;font-weight:800;color:${ACC}">${pct(O[v])}</div>${got ? `<div style="font-size:9px;color:${DIM}">уже есть</div>` : ""}</div>`; }
    h += `</div><div style="font-size:10px;color:${DIM};margin-top:6px">выпавшая кобра или сталь ложится на полку отдельной вещью и теряется при смерти, как любое снаряжение<br><b style="color:${SKN.cobra[1]}">КОБРА</b>: ${SKN.cobra[2]}; <b style="color:${SKN.steel[1]}">СТАЛЬНОЙ ФРОНТ</b>: ${SKN.steel[2]} (у рюкзака только вес)</div></div>`; }
  const W = s.mrBoxWon; if (W && SLT[W.g]) { const sk = SKN[W.v]; h += `<div style="margin-top:8px;text-align:center;background:#1c1810;border:1px solid ${sk ? sk[1] : tierCol(W.l)};border-radius:3px;padding:8px"><div style="font-size:10px;letter-spacing:3px;color:${DIM}">ВЫПАЛО</div><div style="font-size:18px;font-weight:900;color:${sk ? sk[1] : tierCol(W.l)}">${SLT[W.g]} ${W.l} УР.${sk ? ", " + sk[0] : ""}</div><div style="font-size:10px;color:${DIM}">${sk ? "лежит на полке ниже, жми НАДЕТЬ" : "лежит на складе"}</div></div>`; }
  // КОБРА / СТАЛЬ ОТДЕЛЬНЫМИ ВЕЩАМИ (creator 2026-12-05): the shelf; НАДЕТЬ swaps it into the kit, what was worn goes back
  const shelf = Object.entries(mr.vinv ?? {}).filter(([, n]) => n > 0), K = mr.kit ?? {};
  const worn = ["armor", "helmet", "bag"].filter((g) => K.skin?.[g] && K[g]);
  if (shelf.length || worn.length) { h += `<div style="font-size:11px;letter-spacing:2px;color:${DIM};margin:10px 0 5px">ПОЛКА: КОБРА, СТАЛЬ, ДЖАГГЕРНАУТ</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px">`;
    for (const g of worn) { const v = K.skin[g]; if (!SKN[v]) continue; h += `<div style="background:${PANEL};border:1px solid ${SKN[v][1]};border-radius:3px;padding:6px;display:flex;flex-direction:column;gap:3px;align-items:center">${gearPic(g, 36, +K[g], v)}<div style="font-size:11px;font-weight:900;color:${SKN[v][1]}">${v === "jugg" ? JNAME[g] ?? SKN[v][0] : SKN[v][0]}</div><div style="font-size:10px;color:${DIM}">${SLT[g]} ${K[g]} ур.</div><div style="font-size:11px;font-weight:900;color:${INK}">НАДЕТО</div></div>`; }
    for (const [k, n] of shelf) { const [g, l, v] = k.split(":"); if (!SKN[v] || !SLT[g]) continue;
      h += `<div style="background:${PANEL};border:1px solid ${LINE};border-radius:3px;padding:6px;display:flex;flex-direction:column;gap:3px;align-items:center">${gearPic(g, 36, +l, v)}<div style="font-size:11px;font-weight:900;color:${SKN[v][1]}">${v === "jugg" ? JNAME[g] ?? SKN[v][0] : SKN[v][0]}${n > 1 ? ` x${n}` : ""}</div><div style="font-size:10px;color:${DIM}">${SLT[g]} ${l} ур.</div><div style="font-size:9px;color:${SKN[v][1]};text-align:center">${g === "bag" && v === "steel" ? "тяжелее +40%" : SKN[v][2]}</div>${btn(act({ op: "vWear", g, l: +l, v }), "НАДЕТЬ", "", `width:100%;background:#1e2a18;border:1px solid ${CASH};color:${CASH};padding:4px;font-size:11px;font-weight:800;border-radius:3px`)}</div>`; }
    h += `</div>`; }
  return h + megaView(s, mr);
}
// МЕГАОРУЖИЕ (creator 2026-12-01): every gun in КОБРА and СТАЛЬНОЙ ФРОНТ; the won look goes on that gun in CONFLICT ZONE
const GSK = { cobra: ["КОБРА", "#f2b81c", "отдача −30%, в голову +20%, легче, урон −5%"], steel: ["СТАЛЬНОЙ ФРОНТ", "#7f9bd6", "перезарядка −25%, тяжелее, урон −5%"] };
const shot = (w, v, h) => SHOTS?.[`${w}:${v}`] ? `<img src="${SHOTS[`${w}:${v}`]}" style="width:100%;height:${h}px;object-fit:cover;border-radius:2px">` : `<div style="height:${h}px;display:flex;align-items:center;justify-content:center;font-weight:900;color:${GSK[v][1]}">${WNAME[w] ?? w}</div>`;
function megaView(s, mr) {
  const price = R.megaBox?.price ?? 3000000, own = mr.gunSkins ?? {}, wear = mr.wearGun ?? {}, guns = Object.keys(R.guns).filter((w) => !R.guns[w].jugg), left = guns.length * 2 - Object.keys(own).length, poor = (mr.cash < price && !(mr.megaFree > 0)) || left <= 0;
  let h = `<div style="margin-top:14px;background:linear-gradient(135deg,#1d1608,#0d1220);border:1px solid #f2b81c;border-top:3px solid #f2b81c;border-radius:3px;padding:9px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">
    <div style="flex:1;min-width:160px"><div style="font-size:16px;font-weight:900;letter-spacing:2px;color:#f2b81c">МЕГАОРУЖИЕ</div><div style="font-size:10px;color:${DIM};margin-top:2px">любое оружие в виде <b style="color:${GSK.cobra[1]}">КОБРА</b> или <b style="color:${GSK.steel[1]}">СТАЛЬНОЙ ФРОНТ</b>. повторов не бывает, осталось ${left}</div>
    <div style="font-size:10px;margin-top:3px"><b style="color:${GSK.cobra[1]}">КОБРА</b>: ${GSK.cobra[2]}<br><b style="color:${GSK.steel[1]}">СТАЛЬНОЙ ФРОНТ</b>: ${GSK.steel[2]}</div></div>
    ${btn(act({ op: "megaBox" }), left <= 0 ? "ВСЁ СОБРАНО" : mr.megaFree > 0 ? `ПОДАРОК ×${mr.megaFree}` : `${MC}${money(price)}`, poor ? "disabled" : "", `min-width:130px;background:${poor ? "#221d16" : "#3a2e0e"};border:1px solid ${poor ? LINE : "#f2b81c"};color:${poor ? "#7a5a4a" : "#f2b81c"};padding:8px;font-size:14px;font-weight:900;border-radius:3px`)}</div>`;
  const W = s.mrMegaWon; if (W && GSK[W.v]) h += `<div style="margin-top:8px;text-align:center;background:#1c1810;border:1px solid ${GSK[W.v][1]};border-radius:3px;padding:8px"><div style="font-size:10px;letter-spacing:3px;color:${DIM}">ВЫПАЛО</div>${shot(W.w, W.v, 90)}<div style="font-size:18px;font-weight:900;color:${GSK[W.v][1]}">${WNAME[W.w] ?? W.w}, ${GSK[W.v][0]}</div><div style="font-size:10px;color:${DIM}">вид надет, оружие на складе</div></div>`;
  const mine = Object.keys(own).filter((k) => own[k]);
  if (mine.length) { h += `<div style="font-size:11px;letter-spacing:3px;color:${DIM};margin:10px 0 5px">ТВОЁ МЕГАОРУЖИЕ</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px">`;
    for (const k of mine) { const [w, v] = k.split(":"); if (!GSK[v]) continue; const on = wear[w] === v;
      h += `<div style="background:${PANEL};border:1px solid ${on ? GSK[v][1] : LINE};border-radius:3px;padding:5px;display:flex;flex-direction:column;gap:3px;align-items:center">${shot(w, v, 54)}<div style="font-size:11px;font-weight:900;color:${GSK[v][1]};text-align:center">${WNAME[w] ?? w}, ${GSK[v][0]}</div>${btn(act({ op: "gunWear", w, v: on ? "base" : v }), on ? "СНЯТЬ ВИД" : "НАДЕТЬ ВИД", "", `width:100%;background:transparent;border:1px solid ${on ? GSK[v][1] : LINE};color:${INK};padding:4px;font-size:11px;border-radius:3px`)}</div>`; }
    h += `</div>`; }
  return h;
}
// АКСЕССУАРЫ К БРОНЕЖИЛЕТУ (creator 2026-12-01): slots by the vest on you (ур.4: 1, ур.5: 2, ур.6: 3, ниже: нет)
function accView(mr) {
  const A = R.acc ?? { slots: {}, items: {} }, lvl = mr.kit?.armor ?? 0, n = A.slots?.[lvl] ?? 0, on = mr.kit?.acc ?? [];
  let h = `<div style="background:${PANEL};border:1px solid ${LINE};border-radius:3px;padding:8px;margin-bottom:10px"><div style="font-size:11px;letter-spacing:3px;color:${DIM};margin-bottom:6px">НА БРОНЕЖИЛЕТЕ ${lvl ? `УР.${lvl}` : ""}</div>`;
  if (!n) h += `<div style="font-size:12px;color:#f0b8a8">${lvl ? `на бронежилет ур.${lvl} аксессуары не ставятся` : "надень бронежилет"}, от ур.4</div>`;
  else { h += `<div style="display:flex;gap:6px">`; for (let i = 0; i < n; i++) { const v = on[i], I = v && A.items[v]; h += `<div style="flex:1;min-height:52px;border:1px ${I ? "solid " + ACC : "dashed " + LINE};border-radius:3px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px">${I ? `<div>${ico(ICO.acc?.[I.kind], I.icon, 30)}</div><div style="font-size:10px;font-weight:800;text-align:center;color:${gradeCol(I.grade)}">${I.name}</div>${btn(act({ op: "accOff", v }), "СНЯТЬ", "", `background:#2a1a14;border:1px solid #e0503a;color:#f0b8a8;padding:1px 6px;font-size:10px;border-radius:3px`)}` : `<div style="font-size:10px;color:${DIM}">слот ${i + 1}</div>`}</div>`; } h += `</div>`; }
  h += `</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px">`;
  const KIND = { lead: "СВИНЦОВАЯ ПЛАСТИНА", steel: "СТАЛЬНАЯ ПЛАСТИНА", strap: "НЕЙЛОНОВЫЙ РЕМЕНЬ", pouch: "ТАКТИЧЕСКИЙ ПОДСУМОК" }; let lastK = null;
  for (const [k, I] of Object.entries(A.items ?? {})) { if (I.kind !== lastK) { lastK = I.kind; h += `<div style="grid-column:1/-1;font-size:11px;letter-spacing:3px;color:${DIM};margin-top:4px">${KIND[I.kind] ?? ""}</div>`; } const poor = mr.cash < I.price, have = mr.acc?.[k] ?? 0, free = n - on.length;
    h += `<div style="background:${PANEL};border:1px solid ${LINE};border-top:3px solid ${gradeCol(I.grade)};border-radius:3px;padding:7px;display:flex;flex-direction:column;align-items:center;gap:3px;box-shadow:inset 0 -26px 30px -26px ${gradeCol(I.grade)}88"><div>${ico(ICO.acc?.[I.kind], I.icon, 58)}</div><div style="font-size:13px;font-weight:900;text-align:center;color:${gradeCol(I.grade)}">${I.name}</div><div style="font-size:10px;color:${DIM};text-align:center">${I.note}${have ? `, на складе ${have}` : ""}</div>
      ${have && free > 0 ? btn(act({ op: "accOn", v: k }), "ПОСТАВИТЬ", "", `width:100%;background:transparent;border:1px solid ${ACC};color:${ACC};padding:4px;font-size:12px;border-radius:3px`) : ""}
      ${btn(act({ op: "accBuy", v: k }), `${MC}${money(I.price)}`, poor ? "disabled" : "", `width:100%;margin-top:2px;background:${poor ? "#221d16" : "#2e3a1e"};border:1px solid ${poor ? LINE : CASH};color:${poor ? "#7a5a4a" : CASH};padding:5px;font-size:13px;border-radius:3px`)}</div>`; }
  return h + `</div><div style="font-size:11px;color:${DIM};margin-top:8px">купил: в свободный слот или на склад. одинаковые ставятся стопкой, бонус суммируется. вышел живым: вернётся, лёг: пропал</div>`;
}
function stash(mr) {
  const gear = Object.entries(mr.inv ?? {}).filter(([, n]) => n > 0), loot = Object.entries(mr.loot ?? {}).filter(([k, n]) => n > 0 && R.items[k]);
  let total = 0; for (const [k, n] of loot) total += R.items[k].value * n;
  let h = `<div style="display:flex;align-items:center;gap:10px;margin-bottom:6px"><div style="font-size:11px;letter-spacing:4px;color:${DIM}">ДОБЫЧА ИЗ ЗОНЫ</div><div style="flex:1"></div>${total ? btn(act({ op: "sellAll" }), `ПРОДАТЬ ВСЁ ЗА ${MC}${money(total)}`, "", `background:#2e3a1e;border:1px solid ${CASH};color:${CASH};padding:5px 12px;font-size:12px;border-radius:3px`) : ""}</div>`;
  h += loot.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px;margin-bottom:14px">${loot.map(([k, n]) => { const I = R.items[k]; return `<div style="background:${PANEL};border:1px solid ${LINE};border-top:3px solid ${tierCol(I.tier + 1)};padding:6px;border-radius:3px;display:flex;gap:6px;align-items:center"><div>${ticon(k, 34)}</div><div style="flex:1;min-width:0"><div style="font-size:12px;font-weight:800">${I.name}${n > 1 ? ` ×${n}` : ""}</div>${btn(act({ op: "sell", k }), `${MC}${money(I.value)}`, "", `margin-top:3px;background:transparent;border:1px solid ${CASH}88;color:${CASH};padding:2px 8px;font-size:11px`)}</div></div>`; }).join("")}</div>` : `<div style="font-size:13px;color:${DIM};margin-bottom:14px">пусто. тащи хабар из зоны</div>`;
  if ((mr.gold ?? 0) > 0) h += `<div style="display:flex;align-items:center;gap:10px;background:linear-gradient(90deg,#3a2a0c,#14110b);border:2px solid #e0a03a;border-radius:3px;padding:8px;margin-bottom:14px;box-shadow:0 0 14px #e0a03a44"><div style="font-size:34px"></div><div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:900;color:#ffd77a">Золотой билет ×${mr.gold}</div><div style="font-size:11px;color:${DIM}">крутить в ЗОЛОТОМ ВООРУЖЕНИИ. не продаётся</div></div>${btn(act({ op: "gold", open: true }), "ИСПОЛЬЗОВАТЬ", "", `background:linear-gradient(#ffe39a,#d9a640);color:#2a1d05;border:none;padding:8px 14px;font-size:13px;font-weight:900;border-radius:3px;text-shadow:none`)}</div>`; // creator 2026-12-01: «непродаваемым, кнопка использовать»
  h += `<div style="font-size:11px;letter-spacing:4px;color:${DIM};margin-bottom:6px">НА ТЕБЕ</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">${["gun", "gun2", "armor", "helmet", "bag"].map((g) => slot(mr, g)).join("")}</div>`;
  // creator 2026-12-08 «куда со склада комплект джагернаута пропал»: the shelf (джаггернаут, кобра, сталь) lives on the СКЛАД too, not only at the market
  const vs = Object.entries(mr.vinv ?? {}).filter(([k, n]) => n > 0 && SKN[k.split(":")[2]] && SLT[k.split(":")[0]]);
  if (vs.length) h += `<div style="font-size:11px;letter-spacing:4px;color:${DIM};margin-bottom:6px">ОСОБОЕ СНАРЯЖЕНИЕ</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin-bottom:14px">${vs.map(([k, n]) => { const [g, l, v] = k.split(":"); return `<div style="background:${PANEL};border:1px solid ${LINE};border-top:3px solid ${SKN[v][1]};padding:6px;border-radius:3px;display:flex;gap:6px;align-items:center">${gearPic(g, 40, +l, v)}<div style="flex:1;min-width:0"><div style="font-size:12px;font-weight:800;color:${SKN[v][1]}">${v === "jugg" ? JNAME[g] ?? SKN[v][0] : `${SLT[g]} ${SKN[v][0]}`}${n > 1 ? ` ×${n}` : ""}</div><div style="font-size:10px;color:${DIM}">${l} ур.</div>${btn(act({ op: "vWear", g, l: +l, v }), "НАДЕТЬ", "", `margin-top:3px;background:transparent;border:1px solid ${ACC};color:${ACC};padding:2px 6px;font-size:10px`)}</div></div>`; }).join("")}</div>`;
  h += `<div style="font-size:11px;letter-spacing:4px;color:${DIM};margin-bottom:6px">СНАРЯЖЕНИЕ НА СКЛАДЕ</div>`;
  h += gear.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px">${gear.map(([key, n]) => { const [g, v0] = key.split(":"), v = (g === "gun" || g === "gun2") ? v0 : +v0; return `<div style="background:${PANEL};border:1px solid ${LINE};border-top:3px solid ${tierCol((g === "gun" || g === "gun2") ? gq(v) : v)};padding:6px;border-radius:3px;display:flex;gap:6px;align-items:center">${gearPic(g, 40, v)}<div style="flex:1;min-width:0"><div style="font-size:12px;font-weight:800">${label(g, v)}${n > 1 ? ` ×${n}` : ""}</div><div style="display:flex;gap:4px;margin-top:3px">${btn(act({ op: "wear", g, v }), "НАДЕТЬ", "", `background:transparent;border:1px solid ${ACC};color:${ACC};padding:2px 6px;font-size:10px`)}${btn(act({ op: "sell", g, v }), "ПРОДАТЬ", "", `background:transparent;border:1px solid ${LINE};color:${DIM};padding:2px 6px;font-size:10px`)}</div></div></div>`; }).join("")}</div>` : `<div style="font-size:13px;color:${DIM}">пусто. купи на рынке или найди в зоне</div>`;
  return h;
}

// ── the raid's HUD ──
const thing = (t) => (t.k ? { icon: ticon(t.k, 26), name: R.items[t.k]?.name ?? t.k, val: R.items[t.k]?.value ?? 0, tier: (R.items[t.k]?.tier ?? 1) + 1 } : { icon: gearPic(t.g === "gun2" ? "gun" : t.g, 26, t.g === "gun" ? t.w : t.lvl, t.v), name: t.v === "jugg" ? (t.g === "helmet" ? "ШЛЕМ ДЖАГГЕРНАУТА" : "БРОНЯ ДЖАГГЕРНАУТА") : label(t.g, t.g === "gun" ? qKey(t.w, t.q) : t.lvl), val: t.g === "gun" ? gPrice("gun", qKey(t.w, t.q)) : R[t.g]?.[t.lvl]?.price ?? 0, tier: t.g === "gun" ? t.q ?? 3 : t.lvl });
// full-screen tints (ВЫБРОС red, радиация green): drawn on the whole screen, never inside the movable raid panel
export function mrScreenFx(ctx, s, now) {
  if (!s.raid?.at) return ""; let h = "";
  if (s.rad && !s.rad.lead) { const l = s.rad.l; h += `<div style="position:fixed;inset:0;pointer-events:none;box-shadow:inset 0 0 ${80 + l * 14}px ${20 + l * 5}px rgba(150,190,20,${Math.min(0.45, 0.12 + l * 0.04)})"></div>`; }
  const b = ctx.place.state?.blow;
  if (b && now >= b.warn && now < b.end + 18000) { const warn = now < b.hit, hit = !warn && now < b.end, k = warn ? (now - b.warn) / (b.hit - b.warn) : hit ? 1 : Math.max(0, 1 - (now - b.end) / 18000);
    h += `<div style="position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 20%,rgba(255,60,20,${(0.08 + k * 0.22).toFixed(3)}),rgba(90,0,0,${(0.12 + k * 0.33).toFixed(3)}));mix-blend-mode:multiply"></div>`;
    if (hit && s.blowOpen) h += `<div style="position:fixed;inset:0;pointer-events:none;box-shadow:inset 0 0 140px 50px rgba(255,40,10,.55)"></div>`; }
  return h;
}
export function mrRaidHud(ctx, s, now, me) {
  const r = s.raid; if (!r?.at) return "";
  const left = Math.max(0, Math.ceil((r.ends - now) / 1000)), open = now >= r.opens, mm = String(Math.floor(left / 60)).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");
  let h = "";
  if (s.honGain && now - s.honGain.at < 2600) { const g = s.honGain, k = (now - g.at) / 2600, ic = g.k === "kill" ? HN.ranks[rankOf(honView(s.mr).pts).i].icon : HN.icons?.[g.k]; // НАГРАДЫ ЗА ЧЕСТЬ: +очки
    h += `<div style="position:absolute;top:32%;left:50%;transform:translate(-50%,${Math.round(-k * 30)}px) scale(${k < 0.1 ? 0.7 + k * 3 : 1});opacity:${k > 0.75 ? (1 - k) * 4 : 1};pointer-events:none;display:flex;align-items:center;gap:8px;background:linear-gradient(90deg,#3a1210e8,#140b09e8);border:2px solid #ffb04a;padding:5px 14px;border-radius:3px;box-shadow:0 0 18px #c9302c88"><img src="${ic}" style="width:34px;height:34px;object-fit:contain"><div style="font-size:20px;font-weight:900;color:#ffd0a0;text-shadow:0 2px 0 #000">+${g.n} ЧЕСТИ</div></div>`; }
  h += `<div style="position:absolute;top:8px;left:50%;transform:translateX(-50%);text-align:center;pointer-events:none;background:#0d0c0acc;border:1px solid ${LINE};padding:3px 14px;border-radius:3px">
    <div style="font-size:10px;letter-spacing:4px;color:${DIM}">${(ZONES[r.zone] ?? ZONES.blockade).name}</div><div style="font-size:22px;font-weight:900;letter-spacing:2px;color:${left < 120 ? "#e0503a" : INK}">${mm}:${ss}</div>${weekend().on ? `<div style="font-size:10px;font-weight:900;letter-spacing:1px;color:#4ade80">ВЫХОДНЫЕ УДАЧИ ×${R.weekend?.mult ?? 2}</div>` : ""}</div>`;
  if (s.rad) { const R2 = s.rad, hot = R2.lead ? "#8fe08a" : R2.l > 5 ? "#ff5a3a" : "#ffd23a"; // ДОЗИМЕТР
    h += `<div style="position:absolute;top:64px;left:50%;transform:translateX(-50%);pointer-events:none;background:#14120bdd;border:2px solid ${hot};color:${hot};padding:3px 12px;border-radius:3px;font-weight:900;font-size:13px;letter-spacing:1px;white-space:nowrap">☢ ${R2.n}, ${R2.lead ? "СВИНЦОВАЯ ПЛАСТИНА ДЕРЖИТ" : `−${R2.l} ЗД/С`}</div>`; }
  { const b = ctx.place.state?.blow; // ВЫБРОС (ЧАЭС): the sky's tint on screen, the countdown, the cover word
    if (b && now >= b.warn - 0 && now < b.end + 18000) {
      const warn = now < b.hit, hit = !warn && now < b.end, k = warn ? (now - b.warn) / (b.hit - b.warn) : hit ? 1 : Math.max(0, 1 - (now - b.end) / 18000);
      if (warn || hit) h += `<div style="position:absolute;top:30%;left:50%;transform:translateX(-50%);pointer-events:none;text-align:center;background:#1a0606e6;border:2px solid #ff3a1a;padding:8px 22px;border-radius:3px"><div style="font-size:11px;letter-spacing:5px;color:#ff8a6a">${warn ? "ПРИБЛИЖАЕТСЯ" : "ИДЁТ"}</div><div style="font-size:26px;font-weight:900;letter-spacing:3px;color:#ffd0c0">ВЫБРОС${warn ? `, ${Math.ceil((b.hit - now) / 1000)} с` : ""}</div><div style="font-size:12px;font-weight:800;letter-spacing:1px;color:${hit ? (s.blowOpen ? "#ff5a3a" : "#8fe08a") : "#ffb08a"}">${warn ? "ЛЕЗЬ ПОД КРЫШУ" : s.blowOpen ? "ТЫ НА ОТКРЫТОМ, −12 ЗД/С" : "ТЫ В УКРЫТИИ"}</div></div>`;
    } }
  // exits: name, how far, open or not
  const f = me ?? { x: 0, z: 0 };
  { const B = ctx.place.state?.boss, sc = ctx.place.objects?.scorpion; // РОБОТ-СКОРПИОН (creator 2026-12-01): the event banner, then its health bar when you're near
    if (B?.on) { const bf = sc?.feetPosition ?? B, d = Math.round(Math.hypot(bf.x - f.x, bf.z - f.z)), hp = Math.max(0, sc?.state?.hp ?? 0), mx = sc?.state?.max ?? 1200, dead = B.dead || !sc || sc.state?.dead;
      if (dead) { if (now - (B.at ?? 0) < 9000) h += `<div style="position:absolute;top:34%;left:50%;transform:translateX(-50%);pointer-events:none;text-align:center;background:#120c06e6;border:2px solid #e0a03a;padding:10px 22px;border-radius:4px"><div style="font-size:12px;letter-spacing:4px;color:#e0a03a">СОБЫТИЕ</div><div style="font-size:24px;font-weight:900;color:#ffe2a0">РОБОТ-СКОРПИОН УНИЧТОЖЕН</div><div style="font-size:12px;color:${DIM}">${B.by ? `добил ${String(B.by).slice(0, 20)}, ` : ""}обыщи обломки</div></div>`; }
      else if (d < 90) h += `<div style="position:absolute;top:70px;left:50%;transform:translateX(-50%);width:min(440px,70vw);pointer-events:none;text-align:center"><div style="font-size:12px;font-weight:900;letter-spacing:3px;color:#ff6a4a;text-shadow:0 1px 3px #000">РОБОТ-СКОРПИОН${sc?.state?.enr ? ", В ЯРОСТИ" : ""}</div><div style="height:12px;background:#1a0d0add;border:1px solid #8a2a1a;border-radius:2px;overflow:hidden"><div style="height:100%;width:${(hp / mx * 100).toFixed(1)}%;background:linear-gradient(#ff7a4a,#b8261a)"></div></div><div style="font-size:10px;color:${DIM};text-shadow:0 1px 2px #000">${Math.ceil(hp)} / ${mx}, жало ×2</div></div>`;
      else if (now - (B.at ?? 0) < 60000) h += `<div style="position:absolute;top:70px;left:50%;transform:translateX(-50%);pointer-events:none;background:#1a0d0ae0;border:1px solid #8a2a1a;color:#ffb08a;padding:4px 14px;border-radius:3px;font-size:12px;font-weight:800;letter-spacing:1px;white-space:nowrap">у ядра бродит РОБОТ-СКОРПИОН, ${d} м</div>`; } }
  { const D = ctx.place.state?.drop; // АИРДРОП (creator 2026-12-01): a strip under the clock, from a minute out until the crate is down and emptied
    const crate = ctx.place.objects?.airdrop, gone = D?.phase === "landed" && (!crate || (Array.isArray(crate.state?.items) && !crate.state.items.length));
    if (D && !gone && (D.phase !== "wait" || now >= D.at - 60000)) {
      const dist = Math.round(Math.hypot(f.x - D.x, f.z - D.z)), ang = Math.atan2(D.x - f.x, -(D.z - f.z)) * 57.3;
      const txt = D.phase === "wait" ? `АИРДРОП ЧЕРЕЗ ${Math.max(0, Math.ceil((D.at - now) / 1000))} с` : D.phase === "plane" ? "САМОЛЁТ НАД ЗОНОЙ" : D.phase === "fall" ? `ГРУЗ ПОД КУПОЛОМ, ${Math.max(0, Math.ceil((D.landAt - now) / 1000))} с` : "ГРУЗ ВНИЗУ, ИДИ НА КРАСНЫЙ ДЫМ";
      h += `<div style="position:absolute;top:${s.rad ? 96 : 66}px;left:50%;transform:translateX(-50%);pointer-events:none;background:#1a0e0cdd;border:2px solid #e0503a;color:#ffd9c8;padding:3px 12px;border-radius:3px;font-weight:900;font-size:12px;letter-spacing:1px;white-space:nowrap;display:flex;gap:8px;align-items:center">
        <span style="color:#ff6a4a">▼</span>${txt}${D.phase === "wait" ? "" : `<span style="color:#e0503a">·</span><span style="display:inline-block;transform:rotate(${Math.round(ang)}deg)">↑</span>${dist} м`}</div>`;
    } }
  h += `<div style="position:absolute;top:62px;right:14px;pointer-events:none;background:#0d0c0acc;border:1px solid ${LINE};padding:5px 9px;border-radius:3px;font-size:11px;min-width:170px">
    <div style="letter-spacing:3px;color:${open ? CASH : DIM};margin-bottom:2px">${open ? "ВЫХОДЫ ОТКРЫТЫ" : `ВЫХОДЫ ЧЕРЕЗ ${Math.ceil((r.opens - now) / 1000)} с`}</div>
    ${exitsOf(ctx, r.zone).map((e) => `<div style="display:flex;justify-content:space-between;gap:10px;color:${r.exitAt === e.id ? CASH : INK}"><span>${e.name}</span><span style="color:${DIM}">${Math.round(Math.hypot(f.x - e.x, f.z - e.z))} м</span></div>`).join("")}</div>`;
  // armor, helmet, backpack: bars under the clock's corner
  const bar = (lbl, g, L) => (g ? `<div style="display:flex;align-items:center;gap:5px"><span style="width:52px;color:${tierCol(g.lvl)}">${lbl} ${g.lvl}</span><div style="width:70px;height:5px;background:#000a"><div style="height:100%;width:${Math.round((g.dur / L[g.lvl].dur) * 100)}%;background:${g.dur > 0 ? tierCol(g.lvl) : "#555"}"></div></div></div>` : "");
  const meds = ((r.bag ?? []) ?? []).filter((t) => t.k === "meds").length + (r.meds ?? 0);
  h += `<div style="position:absolute;left:14px;top:56px;background:#0d0c0acc;border:1px solid ${LINE};padding:5px 8px;border-radius:3px;font-size:11px;font-weight:800;display:flex;flex-direction:column;gap:3px;pointer-events:auto">
    ${bar("БРОНЯ", s.mrArmor, R.armor)}${bar("ШЛЕМ", s.mrHelmet, R.helmet)}
    <div style="display:flex;gap:5px;align-items:center">${btn(act({ op: "bag" }), `${pic(ART.bag, "🎒", 18)} ${bagW((r.bag ?? []))}/${r.slots}`, "", `background:${s.mrBag ? "#3a2f1c" : "transparent"};border:1px solid ${(r.bag ?? []).length >= r.slots ? "#e0503a" : ACC};color:${INK};padding:3px 8px;font-size:12px;border-radius:3px`)}
    ${meds ? btn(act({ op: "heal" }), `АПТ ${meds}`, "", `background:transparent;border:1px solid ${CASH};color:${CASH};padding:3px 8px;font-size:12px;border-radius:3px`) : ""}
    <span style="color:${CASH}">${MC}${money((r.bag ?? []).reduce((a, t) => a + thing(t).val, 0))}</span></div></div>`;
  if (s.mrBag) h += `<div data-interactive style="pointer-events:auto;position:absolute;right:calc(var(--spawn-chrome-reservation-right-inset, 50px) + 8px);top:8px;bottom:8px;width:calc(50vw - var(--spawn-chrome-reservation-right-inset, 50px) - 8px);overflow:auto;background:${BG};border:1px solid ${ACC};border-radius:3px;padding:8px;z-index:5"><div style="display:flex;align-items:center;margin-bottom:6px"><div style="flex:1;font-size:14px;font-weight:900;letter-spacing:2px;color:${ACC}">РЮКЗАК</div>${btn(act({ op: "bag" }), "✕", "", `background:transparent;border:1px solid ${LINE};color:${INK};padding:2px 10px;font-size:14px`)}</div>
    <div style="font-size:10px;letter-spacing:3px;color:${DIM};margin-bottom:4px">НА ТЕБЕ</div>
    ${[["armor", s.mrArmor, R.armor], ["helmet", s.mrHelmet, R.helmet]].map(([g, w, L]) => `<div style="display:flex;align-items:center;gap:6px;padding:3px 0;border-bottom:1px solid ${LINE}">${gearPic(g, 24, w?.lvl ?? 1)}<span style="flex:1;font-size:12px;color:${w?.lvl ? tierCol(w.lvl) : DIM}">${w?.lvl ? `${label(g, w.lvl)}, ${Math.round(100 * w.dur / (L[w.lvl]?.dur || 1))}%` : (g === "armor" ? "без брони" : "без шлема")}</span>${w?.lvl ? btn(act({ op: "strip", g }), "СНЯТЬ", "", `background:#2a1a14;border:1px solid #e0503a;color:#f0b8a8;padding:4px 10px;font-size:12px;font-weight:800;border-radius:3px`) : ""}</div>`).join("")}
    <div style="font-size:10px;letter-spacing:3px;color:${DIM};margin:6px 0 4px">РЮКЗАК, вес ${bagW((r.bag ?? []))}/${r.slots}</div>
    ${(r.bag ?? []).length ? (r.bag ?? []).map((t, i) => { const T = thing(t); return `<div style="display:flex;align-items:center;gap:6px;padding:3px 0;border-bottom:1px solid ${LINE}"><span style="font-size:18px">${T.icon}</span><span style="flex:1;font-size:12px;color:${tierCol(T.tier)}">${T.name}</span>${t.g === "armor" || t.g === "helmet" ? btn(act({ op: "don", i }), "НАДЕТЬ", "", `background:transparent;border:1px solid ${ACC};color:${ACC};padding:2px 6px;font-size:11px`) : ""}<span style="font-size:11px;color:${CASH}">${MC}${money(T.val)}</span>${btn(act({ op: "drop", i }), "✕", "", `background:transparent;border:1px solid ${LINE};color:${DIM};padding:1px 6px;font-size:11px`)}</div>`; }).join("") : `<div style="font-size:12px;color:${DIM}">пусто</div>`}</div>`;
  // the search window, or the button that opens it
  const box = r.open ? ctx.place.objects?.[r.open] : null;
  if (box && Array.isArray(box.state?.items)) {
    const items = box.state.items, full = bagW((r.bag ?? [])) + (R.wt?.item ?? 10) > r.slots;
    h += `<div data-interactive style="pointer-events:auto;position:absolute;right:max(14px,9vw);top:50%;transform:translateY(-50%);width:min(340px,62vw);max-height:70vh;overflow:auto;background:${BG};border:2px solid ${ACC};border-radius:3px;padding:8px">
      <div style="display:flex;align-items:center;margin-bottom:6px"><div style="font-size:14px;font-weight:900;letter-spacing:2px;color:${ACC};flex:1">${esc(s.nearLoot?.name ?? "ЯЩИК").toUpperCase()}</div>${items.length ? btn(act({ op: "takeAll" }), "ВЗЯТЬ ВСЁ", "", `background:#2e3a1e;border:1px solid ${CASH};color:${CASH};padding:5px 12px;font-size:12px;font-weight:900;letter-spacing:1px;margin-right:6px;border-radius:3px`) : ""}${btn(act({ op: "close" }), "✕", "", `background:transparent;border:1px solid ${LINE};color:${INK};padding:2px 9px;font-size:14px`)}</div>
      ${items.length ? items.map((t, i) => { const T = thing(t), better = t.g && t.g !== "gun" && t.lvl > (t.g === "armor" ? s.mrArmor?.lvl ?? 0 : t.g === "helmet" ? s.mrHelmet?.lvl ?? 0 : r.kit.bag ?? 0); return `<div style="display:flex;align-items:center;gap:6px;padding:4px 0;border-bottom:1px solid ${LINE}"><span style="font-size:22px">${T.icon}</span><div style="flex:1;min-width:0"><div style="font-size:12px;font-weight:800;color:${tierCol(T.tier)}">${T.name}</div><div style="font-size:10px;color:${CASH}">${MC}${money(T.val)}</div></div>
        ${t.g ? btn(act({ op: "wear", i }), t.g === "gun" ? "В РУКИ" : "НАДЕТЬ", "", `background:${better || t.g === "gun" ? "#3a2f1c" : "transparent"};border:1px solid ${ACC};color:${ACC};padding:4px 8px;font-size:11px`) : ""}
        ${btn(act({ op: "take", i }), "ВЗЯТЬ", full ? "disabled" : "", `background:${full ? "#221d16" : "#2e3a1e"};border:1px solid ${full ? LINE : CASH};color:${full ? DIM : CASH};padding:4px 8px;font-size:11px`)}</div>`; }).join("") : `<div style="font-size:12px;color:${DIM}">пусто</div>`}
      ${full ? `<div style="font-size:11px;color:#e0503a;margin-top:5px">рюкзак забит. скинь что подешевле</div>` : ""}</div>`;
  } else if (s.nearLoot && !s.dead && s.mrPry?.id === s.nearLoot.id) { // ВСКРЫТИЕ: the bar fills over R.openSec
    const T = (R.openSec ?? 8) * 1000, p = Math.max(0, Math.min(1, (now - s.mrPry.at) / T)), left = Math.max(0, Math.ceil((T - (now - s.mrPry.at)) / 1000));
    h += `<div style="position:absolute;left:50%;top:60%;transform:translateX(-50%);width:min(280px,60vw);pointer-events:none;text-align:center;background:#16130ee8;border:2px solid ${ACC};border-radius:4px;padding:8px 12px"><div style="font-size:13px;font-weight:900;color:${ACC};letter-spacing:1px">ВСКРЫВАЮ ${esc(s.nearLoot.name).toUpperCase()}, ${left}</div><div style="margin-top:6px;height:8px;background:#000a;border:1px solid ${LINE}"><div style="height:100%;width:${Math.round(p * 100)}%;background:linear-gradient(90deg,${ACC},#ffe39a)"></div></div><div style="font-size:10px;color:${DIM};margin-top:3px">стой у ящика</div></div>`;
  } else if (s.nearLoot && !s.dead) h += btn(act({ op: "open" }), `ОБЫСКАТЬ: ${esc(s.nearLoot.name).toUpperCase()}`, "", `position:absolute;left:50%;top:62%;transform:translateX(-50%);background:#16130ee8;border:2px solid ${ACC};color:${ACC};padding:9px 18px;font-size:15px;border-radius:4px`);
  // the exit's countdown
  if (r.exitP > 0) { const ex = exitsOf(ctx, r.zone).find((e) => e.id === r.exitAt); h += `<div style="position:absolute;left:50%;top:30%;transform:translateX(-50%);text-align:center;pointer-events:none"><div style="font-size:12px;letter-spacing:4px;color:${CASH}">${ex?.heli ? "ВЕРТУШКА САДИТСЯ" : "ЭВАКУАЦИЯ"}: ${esc(ex?.name)}</div>${ex?.heli ? `<div style="font-size:11px;color:${INK};opacity:.75">стой в круге, пока не сядет</div>` : ""}<div style="font-size:40px;font-weight:900;color:${INK}">${Math.max(0, Math.ceil((ex?.heli ? (R.heliSec ?? 20) : R.exitSec) * (1 - r.exitP)))}</div><div style="width:220px;height:6px;background:#000a;margin:0 auto"><div style="height:100%;width:${Math.round(r.exitP * 100)}%;background:${CASH}"></div></div></div>`; }
  if (s.dead) h += `<div style="position:absolute;left:50%;top:22%;transform:translateX(-50%);text-align:center;pointer-events:none"><div style="font-size:30px;font-weight:900;letter-spacing:4px;color:#e0503a">ТЫ ЛЁГ В ЗОНЕ</div><div style="font-size:13px;color:${INK}">снаряга и хабар остаются тут</div></div>`;
  return h;
}

// ── the bunker: the mode's own main menu (creator 2026-11-30, after PUBG's Metro Royale screens) ──
// left: your kit and НАЧАТЬ; the middle stays open for your soldier; right: the zones, the black market or the stash
let _now = 0, _day = null; export function setNow(t, day) { _now = t; if (day) _day = day; } // the world clock for the hub (the search timer)
export function mrHub(s, team = [], metro = []) {
  const mr = s.mr ?? { cash: R.startCash, inv: {}, loot: {}, kit: {} }, tab = s.mrMenu ?? "play";
  const L = mr.last;
  if (L?.ok && L.items?.length && !L.seen) return got(L); // «ТЫ ВЫНЕС»: what came out of the zone, before anything else
  let h = `<style>@media (max-width:520px){.mrhub{zoom:.62;width:161.3vw;height:161.3vh}}</style><div class="mrhub" style="position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:20;pointer-events:none;color:${INK};font-family:inherit;text-shadow:0 1px 2px #000">`; // narrow phones: the whole bunker menu is laid out on a wider page and shrunk to fit, so its panels never cross
  // the soldier's ground: a drag here turns him (her pick: the middle third of the screen, under the panels)
  h += `<div data-interactive onpointerdown="spinDown(event)" onpointermove="spinMove(event)" onpointerup="spinUp()" onpointercancel="spinUp()" style="pointer-events:auto;touch-action:none;position:absolute;left:32%;right:32%;top:12%;bottom:6%;cursor:grab"></div>
    <div style="position:absolute;left:50%;top:min(130px,22vh);transform:translateX(-50%);font-size:10px;letter-spacing:2px;color:${DIM};opacity:.7;pointer-events:none;white-space:nowrap">⟲ КРУТИ ПАЛЬЦЕМ ⟳</div>`;
  // ОТРЯД: who stands on the plinth with you (Spawn's party, up to 4); invite opens Spawn's own
  h += `<div data-interactive style="pointer-events:auto;position:absolute;left:calc(min(290px,30vw) + 22px);right:calc(min(500px,44vw) + 70px);top:min(52px,9vh);display:flex;flex-wrap:wrap;gap:5px;align-items:center;justify-content:center;background:#0d0c0ad0;border:1px solid ${LINE};border-radius:3px;padding:4px 6px"><div style="font-size:9px;letter-spacing:3px;color:${DIM};margin-right:3px">ОТРЯД ${team.length}/4</div>`;
  for (const p of team) h += `<div style="display:flex;align-items:center;gap:4px;background:${PANEL};border:1px solid ${p.party?.leader ? ACC : LINE};border-radius:3px;padding:2px 6px 2px 2px">${p.portraitUrl ? `<img src="${esc(p.portraitUrl)}" style="width:22px;height:22px;border-radius:2px;object-fit:cover">` : ""}<span style="font-size:11px;font-weight:800;max-width:90px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${p.party?.leader ? "★ " : ""}${esc(p.displayName)}</span></div>`;
  if (team.length < 4) h += btn(act({ op: "metro" }), s.mrMetro ? "✕ ЗАКРЫТЬ" : "＋ ПОЗВАТЬ ИЗ МЕТРО", "", `background:#2a241acc;border:1px solid ${ACC};color:${ACC};padding:5px 9px;font-size:11px;border-radius:3px`);
  h += `</div>`;
  if (!s.mrMetro) { const have = bagBuy(s); // ДОНАТ: место в рюкзаке за спойны (creator 2026-12-07)
    h += `<div data-interactive style="pointer-events:auto;position:absolute;left:calc(min(290px,30vw) + 22px);right:calc(min(500px,44vw) + 70px);top:min(100px,18vh);display:flex;flex-wrap:wrap;gap:5px;align-items:center;justify-content:center;background:#0d0c0ad0;border:1px solid ${ACC};border-radius:3px;padding:5px 7px">
      <div style="flex:1 1 100%;text-align:center;font-size:10px;letter-spacing:2px;color:${ACC};font-weight:900">МЕСТО В РЮКЗАКЕ${have ? ` · КУПЛЕНО +${have.toLocaleString("ru-RU")}` : ""}</div>
      ${BAG_BUYS.map(([id, n, sp]) => btn(act({ op: "donate", id }), `+${n / 1000}К · ${sp} SP`, "", `background:#2a241acc;border:1px solid ${ACC};color:#ffd27a;padding:5px 8px;font-size:11px;font-weight:900;border-radius:3px`)).join("")}</div>`; }
  if (s.mrMetro && team.length < 4) { // В МЕТРО СЕЙЧАС: who stands on the platforms of this room; ПОЗВАТЬ sends Spawn's party ask (friends on Spawn)
    const inTeam = new Set(team.map((p) => p.id)), asked = s.mrAsked ?? {};
    h += `<div data-interactive style="pointer-events:auto;position:absolute;left:calc(min(290px,30vw) + 22px);right:calc(min(500px,44vw) + 70px);top:min(96px,17vh);max-height:46vh;overflow:auto;background:#0d0c0ae8;border:1px solid ${ACC};border-radius:3px;padding:6px"><div style="font-size:9px;letter-spacing:3px;color:${DIM};margin-bottom:4px">В МЕТРО СЕЙЧАС</div>`;
    const rows = metro.filter((p) => !inTeam.has(p.id));
    if (!rows.length) h += `<div style="font-size:11px;color:${DIM};padding:6px 2px">на станции пусто. друзей зови через панель справа</div>`;
    for (const p of rows) h += `<div style="display:flex;align-items:center;gap:6px;padding:3px 0;border-top:1px solid ${LINE}">${p.portraitUrl ? `<img src="${esc(p.portraitUrl)}" style="width:26px;height:26px;border-radius:2px;object-fit:cover">` : `<div style="width:26px;height:26px;background:${PANEL}"></div>`}<span style="flex:1;font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.displayName)}</span>${asked[p.id] ? `<span style="font-size:10px;color:${CASH};font-weight:800">ЗОВ ОТПРАВЛЕН</span>` : btn(act({ op: "call", id: p.id }), "ПОЗВАТЬ", "", `background:${ACC};color:#14110b;border:none;padding:4px 9px;font-size:11px;border-radius:3px;text-shadow:none`)}</div>`;
    h += `<div style="font-size:9px;color:${DIM};margin-top:4px;line-height:1.3">зов уходит как приглашение в пати. принял: сам придёт к тебе в бункер</div></div>`;
  }
  // top strip: the name (a tap opens what the mode is), the cash, В МЕТРО; every other button lives bottom-right (creator 2026-12-01)
  h += `<div data-interactive style="pointer-events:auto;position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:6px;padding:7px 0 7px 14px;padding-right:clamp(14px, (80px - var(--spawn-chrome-reservation-right-top, 0px)) * 999, var(--spawn-chrome-reservation-right-inset, 50px) + 14px);box-sizing:border-box;background:linear-gradient(#000d,#0000)">
    ${btn(act({ op: "about" }), `CONFLICT ZONE <span style="font-size:0.55em;letter-spacing:1px;color:${DIM};vertical-align:3px">ⓘ</span>`, "", `background:transparent;border:none;padding:0;margin-right:6px;min-width:0;white-space:nowrap;font-size:min(22px,4vh,4.6vw);font-weight:900;letter-spacing:min(4px,0.6vw);color:${ACC};text-shadow:0 1px 3px #000`)}`;
  h += `<div style="flex:1"></div><div style="flex-shrink:0;font-size:min(20px,3.6vh,4.2vw);font-weight:900;color:${CASH};text-align:right;line-height:1"><div style="font-size:9px;letter-spacing:3px;color:${DIM};font-weight:700">МЕТРОВАЛЮТА</div>${MC}${money(mr.cash)}</div>`;
  h += btn(act({ op: "leave" }), "⟵ В МЕТРО", "", `margin-left:6px;flex-shrink:0;white-space:nowrap;background:#2a241acc;border:1px solid ${LINE};color:${INK};padding:6px 12px;font-size:12px;border-radius:3px`) + `</div>`;
  // left column: the result of the last raid, the kit, the zone plate, НАЧАТЬ
  h += `<div data-interactive style="pointer-events:auto;position:absolute;left:12px;top:min(56px,10vh);bottom:12px;width:min(290px,30vw);display:flex;flex-direction:column;gap:8px;overflow:hidden">`;
  if (L && !L.seen) h += `<div style="background:${L.ok ? "#1a2614e8" : "#2a1410e8"};border:1px solid ${L.ok ? CASH : "#e0503a"};padding:6px 8px;border-radius:3px;font-size:12px"><b style="color:${L.ok ? CASH : "#e0503a"};letter-spacing:2px">${L.ok ? "ВЫШЕЛ ЖИВЫМ" : "НЕ ВЫБРАЛСЯ"}</b>, ${esc(L.why)}${L.ok ? "" : L.n ? `, потерял на ${MC}${money(L.value)}` : ""}${L.kills ? `, фрагов ${L.kills}` : ""} ${btn(act({ op: "seen" }), "✕", "", `float:right;background:transparent;border:none;color:${DIM};font-size:12px;padding:0 2px`)}</div>`;
  const kitBox = !(tab === "market" && s.mrSel);
  if (!kitBox) h += card(s.mrSel, mr);
  else h += `<div style="background:#0d0c0ad0;border:1px solid ${LINE};border-radius:3px;padding:7px;overflow:auto"><div style="font-size:10px;letter-spacing:3px;color:${DIM}">СНАРЯЖЕНИЕ НА РЕЙД</div><div style="display:flex;align-items:baseline;gap:6px;margin-bottom:5px;white-space:nowrap"><div style="font-size:9px;letter-spacing:1px;color:${DIM}">ЦЕНА</div><div style="font-size:13px;font-weight:900;color:${CASH}">${MC}${money(kitValue(mr))}</div></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:5px">`;
  if (kitBox) for (const g of ["gun", "gun2", "armor", "helmet", "bag"]) { const v = (g === "gun" || g === "gun2") && mr.kit?.[g] ? qKey(mr.kit[g], mr.kit.gq?.[g]) : mr.kit?.[g]; h += `<div style="position:relative;background:${PANEL};border:1px solid ${v ? tierCol((g === "gun" || g === "gun2") ? gq(v) : v) : LINE};border-radius:3px;padding:4px;display:flex;align-items:center;gap:4px">${gearPic(g, 34, v, mr.kit?.skin?.[g])}<div style="min-width:0;flex:1"><div style="font-size:9px;letter-spacing:2px;color:${DIM}">${GN[g]}</div><div style="font-size:11px;font-weight:800;color:${v ? (mr.kit?.skin?.[g] === "jugg" ? "#e0482c" : INK) : DIM};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${v ? label(g, v, mr.kit?.skin?.[g]) : g === "gun" ? "ПМ (дадут)" : "пусто"}</div></div>${(g === "armor" || g === "helmet") && v && mr.dur?.[g] != null ? (() => { const full = R[g]?.[v]?.dur || 1, p = Math.max(0, Math.min(1, mr.dur[g] / full)), c = repairCost(g, v, mr.dur[g]); return `<div style="position:absolute;left:4px;right:4px;bottom:2px;height:3px;background:#000a"><div style="height:100%;width:${Math.round(p * 100)}%;background:${p > 0.5 ? "#8fe08a" : p > 0.2 ? "#e8c766" : "#e0503a"}"></div></div>${btn(act({ op: "repair", g }), `${p <= 0 ? "СЛОМАНО, " : ""}РЕМОНТ ${MC}${money(c)}`, mr.cash < c ? "disabled" : "", `position:absolute;right:34px;top:2px;background:#1e2a1a;border:1px solid ${p <= 0 ? "#e0503a" : CASH};color:${p <= 0 ? "#f0b8a8" : CASH};padding:2px 6px;font-size:10px;border-radius:3px;min-height:24px`)}`; })() : ""}${v ? btn(act({ op: "off", g }), "✕", "", `position:absolute;right:2px;top:2px;background:#2a1a14;border:1px solid #e0503a;color:#f0b8a8;padding:2px 7px;font-size:12px;border-radius:3px;min-width:26px;min-height:24px`) : ""}</div>`; }
  if (kitBox) { const bk = mr.blade, B = bk ? R.blades?.[bk] : null, own = Object.keys(mr.blades ?? {}); // ХОЛОДНОЕ ОРУЖИЕ (creator 2026-12-01): its own slot; a tap cycles what you own
    h += `<div ${own.length ? act({ op: "blade", k: own[(own.indexOf(bk) + 1) % (own.length + 1)] ?? null }) : act({ op: "gold" })} style="grid-column:1/3;cursor:pointer;position:relative;background:${B ? "linear-gradient(90deg,#2a2210,#14110b)" : PANEL};border:1px solid ${B ? B.col : LINE};border-radius:3px;padding:4px;display:flex;align-items:center;gap:6px">${B ? `<img src="${B.art}" style="width:34px;height:34px;object-fit:contain;filter:drop-shadow(0 0 4px ${B.col}aa)">` : `<div style="width:34px;height:34px;display:flex;align-items:center;justify-content:center;font-size:20px;opacity:.5">–</div>`}<div style="min-width:0;flex:1"><div style="font-size:9px;letter-spacing:2px;color:${DIM}">ХОЛОДНОЕ ОРУЖИЕ</div><div style="font-size:11px;font-weight:800;color:${B ? B.col : DIM};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${B ? B.name : own.length ? "не выбрано, жми" : "выбей в ЗОЛОТОМ ВООРУЖЕНИИ"}</div></div>${own.length > 1 ? `<div style="font-size:9px;color:${DIM}">⟳ сменить</div>` : ""}</div>`; }
  if (kitBox) { const S = mr.sup ?? {};
    h += `<div style="grid-column:1/3;display:flex;gap:8px;align-items:center;font-size:12px;font-weight:800;padding:3px 2px">${S.ammo ? `<span>МАГ ${S.ammo}</span>` : `<span style="color:#e0503a">БЕЗ ПАТРОНОВ</span>`}<span style="color:${S.meds ? INK : DIM}">АПТ ${S.meds ?? 0}</span><span style="color:${S.he ? INK : DIM}">ГРАН ${S.he ?? 0}</span><span style="flex:1"></span><span style="font-size:9px;color:${DIM};font-weight:400">✕ на склад</span></div>`; }
  h += kitBox ? `</div></div><div style="flex:1"></div>` : `<div style="flex:1"></div>`;
  // ВЫБОР КАРТЫ (creator 2026-12-01): the plate over НАЧАТЬ; a tap opens the zones, the mode and автоподбор
  { const zk = ZONES[s.mrZone]?.open && (!ZONES[s.mrZone].mpOnly || team.length > 1) ? s.mrZone : "blockade", Z = ZONES[zk]; // an mpOnly zone (ЧАЭС) alone: the plate shows where НАЧАТЬ really goes, as royale.js zoneOk does
    h += `<div ${act({ op: "zones" })} style="cursor:pointer;background:#0d0c0ad0;border:1px solid ${ACC};border-radius:3px;overflow:hidden"><div style="position:relative;height:min(64px,10vh);background:url(${ART.maps[ZART[zk]]}) center/cover"><div style="position:absolute;right:5px;top:4px;background:#000b;border:1px solid ${ACC};color:${ACC};font-size:10px;font-weight:900;letter-spacing:1px;padding:2px 6px;border-radius:2px">СМЕНИТЬ ▾</div></div><div style="padding:5px 8px;font-size:12px;font-weight:900;letter-spacing:1px">${Z.name}<div style="font-size:10px;font-weight:400;color:${DIM}">${ZONES[s.mrZone]?.mpOnly && zk !== s.mrZone ? `<span style="color:#f0b8a8">${ZONES[s.mrZone].name}: только группой, нужен второй боец</span><br>` : ""}${Z.mpOnly ? "МУЛЬТИПЛЕЕР" : "ОДИНОЧНЫЙ"}, автоподбор ${s.mrAuto ? "вкл" : "выкл"}. рейдов ${mr.raids ?? 0}, вышел ${mr.outs ?? 0}</div></div></div>`; }
  if (s.mrSearch) { const el = Math.max(0, Math.floor((_now - s.mrSearch) / 1000)); h += btn(act({ op: "cancel" }), `ИЩУ РЕЙД 0:${String(el).padStart(2, "0")}${s.mrPeers ? `, НАШЛОСЬ ${s.mrPeers}` : ""}`, "", `background:#1a1712;color:${ACC};border:1px solid ${ACC};padding:min(10px,2vh) 0 min(4px,1vh);font-size:min(18px,3.4vh);letter-spacing:3px;border-radius:3px;box-shadow:0 0 22px #e8a23a33;text-shadow:none`) + `<div style="text-align:center;font-size:min(10px,1.8vh);letter-spacing:2px;color:${DIM};margin-top:3px">СОБИРАЮ ГРУППУ. ЖМИ, ЧТОБЫ ОТМЕНИТЬ</div>`; }
  else h += btn(act({ op: "go" }), "НАЧАТЬ", "", `background:${ACC};color:#14110b;border:none;padding:min(14px,2.6vh) 0;font-size:min(24px,4.4vh);letter-spacing:6px;border-radius:3px;box-shadow:0 0 22px #e8a23a55;text-shadow:none`);
  h += `</div>`;
  // right: the open tab's panel above the button row (tabs moved down-right, creator 2026-12-01: «все верхние кнопки вниз к правому углу кроме В МЕТРО»)
  const TABS = [["market", "ЧЁРНЫЙ РЫНОК"], ["ctr", "КОНТРАКТЫ"], ["stash", "СКЛАД"], ["trade", "ТРЕЙД"], ["board", "ЛИДЕРЫ"], ["coll", "КОЛЛЕКЦИЯ"]];
  if (tab !== "play") {
    h += `<div data-interactive style="pointer-events:auto;position:absolute;right:58px;top:min(56px,10vh);bottom:calc(min(46px,8vh) + 18px);width:min(500px,44vw);overflow:auto;background:#0d0c0ad8;border:1px solid ${LINE};border-radius:3px;padding:8px">
      <div style="display:flex;justify-content:flex-end;margin:-2px -2px 4px 0">${btn(act({ op: "menu", tab: "play" }), "✕", "", `background:transparent;border:1px solid ${LINE};color:${DIM};padding:2px 9px;font-size:13px;border-radius:3px`)}</div>`;
    if (tab === "market") h += market(s, mr);
    else if (tab === "stash") h += stash(mr);
    else if (tab === "trade") h += trade(s, mr, team);
    else if (tab === "board") h += boardView(s);
    else if (tab === "coll") h += collView(s, mr);
    else if (tab === "ctr") h += ctrView(mr);
    h += `</div>`;
  }
  h += `<div data-interactive style="pointer-events:auto;position:absolute;right:58px;bottom:12px;display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end;max-width:calc(100vw - min(290px,30vw) - 90px)">`;
  for (const [k, t] of TABS) h += btn(k === "board" ? act({ op: "board" }) : act({ op: "menu", tab: tab === k ? "play" : k }), t + (k === "coll" && s.mrNewTrophy && ctx_new(s) ? " ●" : ""), "", `background:${tab === k ? ACC : "#0d0c0ae0"};color:${tab === k ? "#14110b" : INK};border:1px solid ${tab === k ? ACC : LINE};padding:0 12px;height:min(46px,8vh);min-height:36px;font-size:12px;border-radius:3px;text-shadow:none`);
  h += `</div>`;
  // СОБЫТИЯ (creator 2026-12-05 «перемести события чтобы они не мешали»): with a tab window open they step left of it, narrower, under the squad strip; on the main screen they keep the empty right side
  const evOpen = tab !== "play", evRight = evOpen ? "calc(58px + min(500px,44vw) + 8px)" : "58px", evTop = evOpen ? "min(114px,21vh)" : "min(56px,10vh)", evW = evOpen ? "min(128px,15vw)" : "min(170px,22vw)";
  // СОБЫТИЯ (creator 2026-12-08 «плашки налаживаются друг на друга»): one column, each tile its own height, a gap between, never stacked by guessed offsets
  h += `<div style="position:absolute;right:${evRight};top:${evTop};width:${evW};display:flex;flex-direction:column;gap:min(6px,1.2vh);pointer-events:none">`;
  // ЗОЛОТОЕ ВООРУЖЕНИЕ (creator 2026-12-01): the event's gold tile under the squad strip, the tickets on it
  h += `<div data-interactive ${act({ op: "gold" })} style="pointer-events:auto;cursor:pointer;border:2px solid #e0a03a;border-radius:3px;overflow:hidden;background:linear-gradient(135deg,#3a2a0c,#120d05);box-shadow:0 0 16px #e0a03a55"><div style="display:flex;justify-content:center;gap:2px;padding:4px 4px 0">${Object.values(R.blades ?? {}).map((B) => `<img src="${B.art}" style="width:30%;height:min(${evOpen ? 32 : 44}px,${evOpen ? 6 : 8}vh);object-fit:contain;filter:drop-shadow(0 0 5px ${B.col}aa)">`).join("")}</div><div style="padding:2px 6px 4px;text-align:center"><div style="font-size:${evOpen ? 8.5 : 10}px;font-weight:900;letter-spacing:${evOpen ? 1 : 2}px;color:#ffd77a">ЗОЛОТОЕ ВООРУЖЕНИЕ</div><div style="font-size:9px;color:#d8c8a0">билетов: ${mr.gold ?? 0}</div></div></div>`;
  { // ВЫХОДНЫЕ УДАЧИ (creator 2026-12-01): the event's card under the gold tile: what it does, the countdown
    const wk = weekend(), WK = R.weekend ?? {}, c = wk.on ? "#4ade80" : "#7fb2ff";
    h += `<div style="pointer-events:none;border:2px solid ${c};border-radius:3px;background:linear-gradient(135deg,${wk.on ? "#0e2a17" : "#0d1a2e"},#0a0d12);box-shadow:0 0 12px ${c}44;padding:4px 6px;text-align:center">
      <div style="font-size:10px;font-weight:900;letter-spacing:2px;color:${c}">${WK.title ?? "ВЫХОДНЫЕ УДАЧИ"} ×${WK.mult ?? 2}</div>
      ${evOpen ? "" : `<div style="font-size:8.5px;line-height:1.25;color:#c8d0dc;margin:2px 0">${WK.desc ?? ""}</div>`}
      <div style="font-size:11px;font-weight:900;color:#fff">${wk.on ? "ИДЁТ, ещё " : "до выходных "}${span(wk.left)}</div></div>`;
  }
  { // НАГРАДЫ ЗА ЧЕСТЬ (creator 2026-12-08): the event's tile under the weekend card: the rank, the points
    const v = honView(mr), rk = rankOf(v.pts), ready = (HN.rankRewards ?? []).some((x) => !v.got[x.id] && rk.i >= x.at) || (HN.missions ?? []).some((M) => !v.mg[M.id] && mProgress(v, M) >= M.n);
    h += `<div data-interactive ${act({ op: "honor" })} style="pointer-events:auto;cursor:pointer;border:2px solid #c9302c;border-radius:3px;overflow:hidden;background:linear-gradient(135deg,#3a1210,#100a09);box-shadow:0 0 14px #c9302c55;display:flex;align-items:center;gap:4px;padding:3px 5px">
      <img src="${rk.R.icon}" style="width:min(${evOpen ? 30 : 40}px,8vh);height:min(${evOpen ? 30 : 40}px,8vh);object-fit:contain;filter:drop-shadow(0 2px 3px #000)"><div style="flex:1;min-width:0;text-align:left"><div style="font-size:${evOpen ? 8 : 9.5}px;font-weight:900;letter-spacing:1px;color:#ffb0a0;white-space:nowrap">НАГРАДЫ ЗА ЧЕСТЬ</div><div style="font-size:${evOpen ? 9 : 11}px;font-weight:900;color:${rk.R.col};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${rk.name}</div>${evOpen ? "" : `<div style="font-size:9px;color:#d8c0b8">сезон ${v.S.n}, ${money(v.pts)} очков</div>`}</div>${ready ? `<div style="width:9px;height:9px;border-radius:50%;background:#ff4a3a;box-shadow:0 0 6px #ff4a3a;flex:none"></div>` : ""}</div>`;
  }
  h += `</div>`;
  if (s.mrHonor) h += honorView(s, mr);
  if (s.mrGold) h += goldView(s, mr);
  if (s.mrZones) h += zonesView(s, (team?.length ?? 1) < 2);
  if (s.mrAbout) h += aboutView(s);
  return h + `</div>`;
}
// КОНТРАКТЫ У ТОРГОВЦА: three a day; the bar fills from raids, ЗАБРАТЬ pays
function ctrView(mr) {
  const day = _day || mr.ctr?.day, C = mr.ctr?.day === day ? mr.ctr : { p: {}, got: {} };
  let h = `<div style="display:flex;align-items:center;margin-bottom:6px"><div style="flex:1;font-size:10px;letter-spacing:3px;color:${DIM}">КОНТРАКТЫ НА СЕГОДНЯ</div><div style="font-size:10px;color:${DIM}">обновятся в 00:00 UTC</div></div>`;
  for (const c of contractsFor(day)) { const p = Math.min(c.n, C.p?.[c.id] ?? 0), done = p >= c.n, got = C.got?.[c.id];
    h += `<div style="background:${PANEL};border:1px solid ${got ? LINE : done ? CASH : ACC};border-radius:3px;padding:8px;margin-bottom:6px;${got ? "opacity:.55" : ""}"><div style="display:flex;align-items:center;gap:8px"><div style="flex:1;font-size:13px;font-weight:900">${c.text}</div><div style="font-size:13px;font-weight:900;color:${CASH}">${MC}${money(c.pay)}</div></div>
      <div style="display:flex;align-items:center;gap:8px;margin-top:5px"><div style="flex:1;height:6px;background:#2a261e;border-radius:3px;overflow:hidden"><div style="height:100%;width:${Math.round(p / c.n * 100)}%;background:${done ? CASH : ACC}"></div></div><div style="font-size:11px;color:${DIM};min-width:60px;text-align:right">${c.kind === "haul" ? money(p) + " / " + money(c.n) : p + " / " + c.n}</div>
      ${got ? `<div style="font-size:11px;font-weight:900;color:${DIM}">ПОЛУЧЕНО</div>` : btn(act({ op: "claim", id: c.id }), "ЗАБРАТЬ", done ? "" : "disabled", `background:${done ? CASH : "#2a261e"};color:${done ? "#0c140a" : DIM};border:none;padding:5px 10px;font-size:11px;font-weight:900;border-radius:3px;text-shadow:none`)}</div></div>`; }
  return h + `<div style="font-size:11px;color:${DIM};line-height:1.4">засчёт после рейда. фраги идут и при смерти, остальное только если вышел.</div>`;
}
// ЗОЛОТОЕ ВООРУЖЕНИЕ: the creator's screenshot rebuilt — title, rule line, the operation banner, three blade cards, the cost and СЛУЧАЙНАЯ КОВКА
function goldView(s, mr) {
  const ks = Object.keys(R.blades ?? {}), G = R.goldEvent ?? {}, have = mr.gold ?? 0, W = s.mrGoldWon, t = W ? (_now - W.at) / 1000 : 99, spinning = t < 3.6;
  let lit = -1; if (W && t < 4.2) { const end = 12 + ks.indexOf(W.k), u = Math.min(1, t / 3.6), steps = Math.floor(end * (1 - Math.pow(1 - u, 3))); lit = steps % ks.length; }
  let h = `<div data-interactive style="pointer-events:auto;position:fixed;inset:0;z-index:27;background:radial-gradient(ellipse at 50% 40%,#2a2a2e,#0b0b0d 75%);font-family:inherit;color:${INK};overflow:auto">
    <div style="max-width:960px;margin:0 auto;padding:min(16px,3vh) min(22px,3vw)">
    <div style="display:flex;align-items:center;gap:10px"><div style="flex:1;font-size:min(30px,5.4vh);font-weight:900;letter-spacing:2px;color:#f0d58a;text-shadow:0 2px 0 #000">${G.title ?? "ЗОЛОТОЕ ВООРУЖЕНИЕ"}</div>
      <div style="background:#1e2128;border:1px solid #4a4f5a;padding:4px 12px;border-radius:2px;font-size:15px;font-weight:900">БИЛЕТЫ ${have}</div>${btn(act({ op: "gold", open: false }), "✕", "", `background:transparent;border:none;color:${INK};font-size:26px;padding:0 6px`)}</div>
    <div style="font-size:min(12px,2.2vh);color:#c8c8cc;margin:2px 0 min(10px,2vh)">Один золотой билет = один прокрут. Падает одно из трёх.</div>
    <div style="display:flex;align-items:center;gap:12px;background:linear-gradient(90deg,#1c1d22,#2a2416 70%,#1c1d22);border:1px solid #6a5a30;border-radius:3px;padding:min(8px,1.5vh) 12px;margin-bottom:min(12px,2vh)"><div style="font-size:min(34px,6vh)"></div><div style="flex:1"><div style="font-size:min(16px,3vh);font-weight:900">Операция «Жнец»</div><div style="font-size:min(11px,2vh);color:#c8c8cc">Завали РОБОТА-СКОРПИОНА на СЕВЕРЕ-9. С него иногда падает золотой билет.</div></div><div style="font-size:min(11px,2vh);color:#e0b050;text-align:right;max-width:34%">у ядра станции, шанс 10%</div></div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:min(14px,2vw)">`;
  ks.forEach((k, i) => { const B = R.blades[k], on = lit === i, won = W && !spinning && t < 8 && W.k === k, own = !!mr.blades?.[k];
    h += `<div style="position:relative;background:linear-gradient(#3a3d44,#24262b);border:2px solid ${on || won ? "#ffd77a" : "#4a4f5a"};border-radius:2px;overflow:hidden;${on || won ? "box-shadow:0 0 26px #ffd77a99;transform:scale(1.03)" : ""};transition:transform .08s">
      <div style="height:min(150px,26vh);display:flex;align-items:center;justify-content:center;background:repeating-linear-gradient(135deg,#ffffff06 0 6px,transparent 6px 12px)"><img src="${B.art}" style="max-width:86%;max-height:92%;object-fit:contain;transform:rotate(-8deg);filter:drop-shadow(0 6px 8px #000c)${on || won ? ` drop-shadow(0 0 14px ${B.col})` : ""}"></div>
      <div style="background:#1c1e23e8;padding:min(8px,1.4vh) 10px;min-height:min(74px,13vh)"><div style="font-size:min(15px,2.8vh);font-weight:900;color:${B.col}">${B.name}</div><div style="font-size:min(11px,2vh);color:#c8c8cc;line-height:1.35">${B.desc}</div></div>
      ${own ? `<div style="position:absolute;left:6px;top:6px;background:#14301ae8;border:1px solid #5fd06a;color:#bff5c4;font-size:9px;font-weight:900;padding:2px 6px;border-radius:2px">ЕСТЬ${mr.blade === k ? ", В СЛОТЕ" : ""}</div>` : ""}</div>`; });
  h += `</div>`;
  if (W && !spinning && t < 8) { const B = R.blades[W.k]; h += `<div style="text-align:center;margin-top:min(10px,2vh);font-size:min(18px,3.2vh);font-weight:900;color:${B.col};text-shadow:0 0 12px ${B.col}">${W.dup ? `ПОВТОР: ${B.name}, +${MC}${money(G.dupCash ?? 0)}` : `ВЫКОВАН: ${B.name}!`}</div>`; }
  h += `<div style="display:flex;flex-direction:column;align-items:center;margin-top:min(12px,2vh);gap:6px"><div style="background:#1e2128;border:1px solid #4a4f5a;padding:2px 12px;font-size:12px">билетов за раз: ${G.cost ?? 1}</div>
    ${btn(act({ op: "goldSpin" }), spinning ? "КОВКА…" : "КОВАТЬ", have < (G.cost ?? 1) || spinning ? "disabled" : "", `min-width:min(260px,60vw);background:linear-gradient(#ffe39a,#d9a640);color:#2a1d05;border:2px solid #fff1c4;padding:min(12px,2.2vh) 24px;font-size:min(20px,3.6vh);font-weight:900;border-radius:3px;text-shadow:none;box-shadow:0 0 20px #e0a03a77${have < (G.cost ?? 1) ? ";filter:grayscale(.7) brightness(.7)" : ""}`)}
    ${have < (G.cost ?? 1) ? `<div style="font-size:11px;color:#c8c8cc">билета нет. падает со скорпиона, шанс 3%</div>` : ""}</div></div></div>`;
  return h;
}
// НАГРАДЫ ЗА ЧЕСТЬ (creator 2026-12-08): на весь экран, на фоне подземелье метро; слева ранги и их награды, справа задания недели
const left_ = (ms) => { const m = Math.max(0, Math.floor(ms / 60000)), d = Math.floor(m / 1440), hh = Math.floor(m / 60) % 24, mm = m % 60; return d ? `${d}д ${hh}ч` : hh ? `${hh}ч ${mm}м` : `${mm}м`; };
function honorView(s, mr) {
  const t = Date.now(), v = honView(mr, t), rk = rankOf(v.pts), W = s.mrHonWon && _now - s.mrHonWon.at < 2500 ? s.mrHonWon.id : null;
  const plate = `background:linear-gradient(#1b171466,#0e0c0b73);border:1px solid #4a3a30;border-radius:3px;box-shadow:inset 0 0 0 1px #00000088,0 4px 14px #000a`;
  const claim = (on, done, got, id) => got ? `<div style="font-size:11px;font-weight:900;color:${DIM};letter-spacing:1px">ПОЛУЧЕНО</div>` : btn(act({ op: on, id }), "ЗАБРАТЬ", done ? "" : "disabled", `background:${done ? "linear-gradient(#ffcf6a,#d8902a)" : "#2a241e"};color:${done ? "#2a1605" : "#6a5e50"};border:${done ? "1px solid #ffe6a8" : `1px solid ${LINE}`};padding:min(7px,1.3vh) 12px;font-size:12px;font-weight:900;border-radius:3px;text-shadow:none;${done ? "box-shadow:0 0 12px #ffb04a88" : ""}`);
  let h = `<div data-interactive style="pointer-events:auto;position:fixed;inset:0;z-index:27;background:#000 url(${HN.bg}) center/cover;font-family:inherit;color:${INK};overflow:hidden">
    <div style="position:absolute;inset:0;background:linear-gradient(90deg,#0006 0%,#0002 45%,#0000 70%,#0005 100%);text-shadow:0 1px 2px #000"></div>
    <div style="position:relative;height:100%;display:flex;flex-direction:column;padding:min(12px,2vh) min(16px,2vw) min(10px,2vh);box-sizing:border-box;max-width:1240px;margin:0 auto">
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:min(8px,1.4vh)">
      <div style="flex:1;min-width:0"><div style="font-size:min(28px,5vh);font-weight:900;letter-spacing:3px;color:#ffd0a0;text-shadow:0 2px 0 #000,0 0 18px #c9302c88">${HN.title ?? "НАГРАДЫ ЗА ЧЕСТЬ"}</div>
        <div style="font-size:min(11px,2vh);color:#c8b8a8;letter-spacing:1px">СЕЗОН ${v.S.n} · конец через ${left_(v.S.end - t)} · задания обновятся через ${left_(v.W.end - t)}</div></div>
      <div style="display:flex;gap:6px;font-size:min(11px,2vh);font-weight:900">${[["UC", mr.uc ?? 0, "#ffd77a"]].map(([a, n, c]) => `<div style="${plate};padding:3px 9px;color:${c}">${a} ${n}</div>`).join("")}</div>
      ${btn(act({ op: "honBoard", open: !s.mrHonBoard }), s.mrHonBoard ? "ЗАДАНИЯ" : "ЛИДЕРЫ ЧЕСТИ", "", `background:${s.mrHonBoard ? "#2a241e" : "linear-gradient(#ffcf6a,#d8902a)"};color:${s.mrHonBoard ? INK : "#2a1605"};border:1px solid #ffe6a8;padding:min(6px,1.2vh) 12px;font-size:min(12px,2.2vh);font-weight:900;border-radius:3px;text-shadow:none`)}
      ${btn(act({ op: "honor", open: false }), "✕", "", `background:transparent;border:none;color:${INK};font-size:min(28px,5vh);padding:0 6px`)}</div>
    <div style="flex:1;min-height:0;display:flex;gap:min(14px,1.6vw)">`;
  // LEFT: the rank, its bar, the ladder of rewards
  h += `<div style="flex:1.25;min-width:0;display:flex;flex-direction:column;gap:min(8px,1.4vh)">
    <div style="${plate};display:flex;align-items:center;gap:12px;padding:min(8px,1.4vh) 12px">
      <img src="${rk.R.icon}" style="width:min(86px,15vh);height:min(86px,15vh);object-fit:contain;filter:drop-shadow(0 0 12px ${rk.R.col}88) drop-shadow(0 4px 4px #000)">
      <div style="flex:1;min-width:0"><div style="font-size:min(10px,1.8vh);letter-spacing:3px;color:${DIM}">ТВОЙ РАНГ</div><div style="font-size:min(26px,4.6vh);font-weight:900;color:${rk.R.col};text-shadow:0 2px 0 #000">${rk.name}</div>
        <div style="display:flex;align-items:center;gap:8px;margin-top:4px"><div style="flex:1;height:min(10px,1.8vh);background:#000a;border:1px solid #4a3a30;border-radius:2px;overflow:hidden"><div style="height:100%;width:${rk.top ? 100 : Math.round(rk.into / rk.need * 100)}%;background:linear-gradient(90deg,#c9302c,#ffb04a)"></div></div><div style="font-size:min(12px,2.2vh);font-weight:900;white-space:nowrap">${rk.top ? "МАКС" : `${rk.into} / ${rk.need}`}</div></div>
        <div style="font-size:min(10px,1.9vh);color:#c8b8a8;margin-top:3px">очков чести за сезон: <b style="color:#ffd0a0">${money(v.pts)}</b>${rk.top ? "" : ` · дальше: ${rankName(rk.d === 4 ? rk.i + 1 : rk.i, rk.d === 4 ? 0 : rk.d + 1)}`}</div></div></div>
    <div style="font-size:min(10px,1.8vh);letter-spacing:3px;color:#ffb0a0">НАГРАДЫ ЗА РАНГ</div>
    <div style="flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:min(5px,1vh)">`;
  for (const RW of HN.rankRewards ?? []) { const Rr = HN.ranks[RW.at], got = !!v.got[RW.id], done = rk.i >= RW.at, glow = W === RW.id;
    h += `<div style="${plate};display:flex;align-items:center;gap:10px;padding:min(5px,1vh) 10px;border-color:${got ? "#3a3229" : done ? "#ffb04a" : "#4a3a30"};${got ? "opacity:.6" : ""};${glow ? "box-shadow:0 0 22px #ffd77a" : ""}">
      <img src="${Rr.icon}" style="width:min(38px,7vh);height:min(38px,7vh);object-fit:contain;flex:none;${done ? "" : "filter:grayscale(.8) brightness(.6)"}">
      <div style="width:min(110px,16vw);flex:none"><div style="font-size:min(13px,2.4vh);font-weight:900;color:${Rr.col}">${rankName(RW.at, 0)}</div><div style="font-size:min(9px,1.7vh);color:${DIM}">${done ? "ранг достигнут" : "не достигнут"}</div></div>
      <img src="${RW.icon}" style="width:min(40px,7vh);height:min(40px,7vh);object-fit:contain;flex:none;filter:drop-shadow(0 2px 3px #000)">
      <div style="flex:1;min-width:0;font-size:min(12px,2.2vh);font-weight:800;line-height:1.2">${String(RW.text).replace("{s}", v.S.n)}</div>${claim("honorRank", done, got, RW.id)}</div>`; }
  h += `</div></div>`;
  // RIGHT: ЛИДЕРЫ ЧЕСТИ (creator 2026-12-08) in place of the missions while open: очки без потолка, после Легенды тоже
  if (s.mrHonBoard) { const B = s.mrHonBoard, rows = B.rows, chip = (on, span, t) => btn(act({ op: "honBoard", span }), t, "", `background:${on ? "#ffb04a" : "#0d0c0a99"};color:${on ? "#2a1605" : INK};border:1px solid ${on ? "#ffe6a8" : "#4a3a30"};padding:min(5px,1vh) 12px;font-size:min(11px,2vh);font-weight:900;border-radius:3px;text-shadow:none`);
    h += `<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:min(6px,1.2vh)"><div style="display:flex;align-items:center;gap:6px"><div style="flex:1;font-size:min(10px,1.8vh);letter-spacing:3px;color:#ffb0a0">ЛИДЕРЫ ЧЕСТИ</div>${chip(B.span !== "all", "season", `СЕЗОН ${v.S.n}`)}${chip(B.span === "all", "all", "ВСЁ ВРЕМЯ")}</div>
      <div style="${plate};flex:1;min-height:0;overflow:auto;padding:min(4px,.8vh) 8px">`;
    if (!rows) h += `<div style="padding:14px;text-align:center;color:${DIM};font-size:12px">загрузка таблицы…</div>`;
    else if (!rows.length) h += `<div style="padding:14px;text-align:center;color:${DIM};font-size:12px">пока никого. убей игрока в рейде или найди медаль чести, и ты первый</div>`;
    else rows.forEach((r, i) => { const rr = rankOf(r.v), medal = ["#ffd77a", "#d8dde6", "#d08a52"][i];
      h += `<div style="display:flex;align-items:center;gap:8px;padding:min(4px,.8vh) 4px;border-bottom:1px solid #ffffff12;${r.me ? "background:#ffb04a26;border-radius:2px" : ""}">
        <div style="width:26px;text-align:right;font-weight:900;font-size:min(14px,2.6vh);color:${medal ?? DIM}">${i + 1}</div>
        <img src="${rr.R.icon}" style="width:min(28px,5vh);height:min(28px,5vh);object-fit:contain;flex:none">
        <div style="flex:1;min-width:0"><div style="font-size:min(13px,2.4vh);font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${r.me ? "#ffd0a0" : INK}">${esc_(r.n)}${r.me ? " (ты)" : ""}</div><div style="font-size:min(9.5px,1.8vh);color:${rr.R.col}">${B.span === "all" ? "за все сезоны" : rr.name}</div></div>
        <div style="font-weight:900;font-size:min(14px,2.6vh);color:#ffd0a0;white-space:nowrap">${money(r.v)}</div></div>`; });
    h += `</div><div style="font-size:min(9.5px,1.8vh);color:${DIM}">честь копится без потолка, после Легенды тоже. новый сезон: таблица с нуля, «всё время» помнит всё</div></div></div></div></div>`;
    return h; }
  // RIGHT: the week's three missions, then where honour comes from
  h += `<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:min(6px,1.2vh)"><div style="display:flex;align-items:baseline"><div style="flex:1;font-size:min(10px,1.8vh);letter-spacing:3px;color:#ffb0a0">ЗАДАНИЯ НЕДЕЛИ</div><div style="font-size:min(10px,1.8vh);color:${DIM}">новые через ${left_(v.W.end - t)}</div></div>
    <div style="flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:min(6px,1.2vh)">`;
  for (const M of HN.missions ?? []) { const p = mProgress(v, M), done = p >= M.n, got = !!v.mg[M.id], glow = W === M.id;
    h += `<div style="${plate};padding:min(7px,1.3vh) 10px;border-color:${got ? "#3a3229" : done ? "#ffb04a" : "#4a3a30"};${got ? "opacity:.6" : ""};${glow ? "box-shadow:0 0 22px #ffd77a" : ""}">
      <div style="display:flex;align-items:center;gap:10px"><img src="${M.icon}" style="width:min(52px,9vh);height:min(52px,9vh);object-fit:contain;flex:none;filter:drop-shadow(0 3px 4px #000)">
        <div style="flex:1;min-width:0"><div style="font-size:min(14px,2.6vh);font-weight:900">${M.text}</div><div style="font-size:min(11px,2vh);color:#c8b8a8">${M.cond}</div></div>${claim("honorMis", done, got, M.id)}</div>
      <div style="display:flex;align-items:center;gap:8px;margin-top:min(5px,1vh)"><div style="flex:1;height:min(7px,1.3vh);background:#000a;border:1px solid #3a3229;border-radius:2px;overflow:hidden"><div style="height:100%;width:${Math.round(p / M.n * 100)}%;background:${done ? "#9be07a" : "linear-gradient(90deg,#c9302c,#ffb04a)"}"></div></div><div style="font-size:min(11px,2vh);color:${DIM};white-space:nowrap">${M.kind === "haul" ? `${money(p)} / ${money(M.n)}` : M.kind === "min" ? `${p} / ${M.n} мин` : `${p} / ${M.n}`}</div></div></div>`; }
  const T = HN.tokens ?? {}, [ka, kb] = HN.kill ?? [100, 300];
  h += `<div style="${plate};padding:min(7px,1.3vh) 10px"><div style="font-size:min(10px,1.8vh);letter-spacing:3px;color:${DIM};margin-bottom:4px">ОТКУДА ЧЕСТЬ</div>
      <div style="font-size:min(12px,2.2vh);font-weight:800;margin-bottom:5px">☠ убийство настоящего игрока в рейде: <span style="color:#ffd0a0">+${ka}…${kb}</span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${[["h_bronze", "бронзовая"], ["h_silver", "серебряная"], ["h_gold", "золотая"]].map(([k, n]) => `<div style="display:flex;align-items:center;gap:4px;font-size:min(11px,2vh)"><img src="${HN.icons[k]}" style="width:min(26px,4.6vh);height:min(26px,4.6vh)">${n} <b style="color:#ffd0a0">+${T[k]?.pts ?? 0}</b></div>`).join("")}</div>
      <div style="font-size:min(9.5px,1.8vh);color:${DIM};margin-top:4px">медали лежат в ящиках, места не занимают. новый сезон: ранг с нуля, полученные награды остаются</div></div>`;
  h += `</div></div></div></div></div>`;
  return h;
}
const ctx_new = (s) => !(s.mr?.collSeen >= (s.mrNewTrophy?.at ?? 0));
// ВЫБОР КАРТЫ: zones, solo / multiplayer, автоподбор (creator 2026-12-01)
function zonesView(s, solo = true) {
  const sel = ZONES[s.mrZone]?.open ? s.mrZone : "blockade";
  let h = `<div data-interactive style="pointer-events:auto;position:fixed;inset:0;z-index:25;background:#000b;display:flex;align-items:center;justify-content:center"><div style="width:min(720px,92vw);max-height:90vh;overflow:auto;background:${BG};border:2px solid ${ACC};border-radius:4px;padding:10px">
    <div style="display:flex;align-items:center;margin-bottom:8px"><div style="flex:1;font-size:min(18px,3.4vh);font-weight:900;letter-spacing:3px;color:${ACC}">КУДА ИДЁМ</div>${btn(act({ op: "zones", open: false }), "✕", "", `background:transparent;border:1px solid ${LINE};color:${INK};padding:3px 11px;font-size:15px;border-radius:3px`)}</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:7px;margin-bottom:10px">`;
  for (const M of MAPS) { const lock = M.mp && solo, no = s.mrZoneNo?.k === M.k; h += `<div ${M.open ? act({ op: "zone", k: M.k }) : ""} style="cursor:${M.open ? "pointer" : "default"};height:min(96px,17vh);position:relative;border:2px solid ${M.k === sel ? ACC : no ? "#e0503a" : LINE};border-radius:3px;overflow:hidden;background:#222 url(${ART.maps[M.art]}) center/cover;${M.open && !lock ? "" : "filter:grayscale(.85) brightness(.6)"}">${M.mp ? `<div style="position:absolute;right:5px;top:4px;background:${lock ? "#3a1a14" : "#14301a"};border:1px solid ${lock ? "#e0503a" : "#5fd06a"};color:${lock ? "#f0b8a8" : "#bff5c4"};font-size:9px;font-weight:900;letter-spacing:1px;padding:2px 5px;border-radius:2px">ТОЛЬКО ГРУППОЙ</div>` : ""}<div style="position:absolute;inset:auto 0 0 0;padding:4px 7px;background:linear-gradient(transparent,#000e)"><div style="font-size:13px;font-weight:900">${M.name}</div><div style="font-size:10px;color:${M.k === sel ? ACC : no ? "#f0b8a8" : DIM}">${M.k === sel ? "ВЫБРАНО. " : lock ? "ЗАКРЫТО. " : M.open ? "" : "ЗАКРЫТО. "}${no && lock ? "одному сюда нельзя, зови бойца" : M.sub}</div></div></div>`; }
  { // РЕЖИМ ЗОНЫ (creator 2026-12-05): базовый хоть голым, продвинутый от ценности выкладки; ЧАЭС только продвинутый
    const T = tierOf(sel, s.mrTier), only = tierOf(sel, "basic") === "adv", no = s.mrTierNo && _now - s.mrTierNo.at < 4000;
    const card = (k, name, sub) => { const on = T === k, dis = only && k === "basic"; return `<div ${dis ? "" : act({ op: "tier", t: k })} style="flex:1 1 200px;cursor:${dis ? "default" : "pointer"};border:${on ? 2 : 1}px solid ${on ? ACC : LINE};background:${on ? "#2a2214" : "#15130f"};border-radius:3px;padding:8px;${dis ? "opacity:.4" : ""}"><div style="font-weight:900;letter-spacing:2px;color:${on ? ACC : INK}">${name}</div><div style="font-size:11px;color:${DIM}">${sub}</div></div>`; };
    h += `</div><div style="font-size:10px;letter-spacing:3px;color:${DIM};margin-bottom:5px">ЗАХОД</div><div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:${no ? 4 : 10}px">${card("basic", "БАЗОВЫЙ", only ? "на этой карте нет" : "хоть с голыми руками. хабар бедный, дорогое редко")}${card("adv", "ПРОДВИНУТЫЙ", `выкладка от ${MC}${money(ZONES[sel]?.advMin ?? ZTIER.advMin)}. хабар дороже, топ падает чаще`)}</div>${no ? `<div style="font-size:11px;font-weight:900;color:#f0b8a8;margin-bottom:10px">не пустили: выкладка на ${MC}${money(s.mrTierNo.have)}, надо ${MC}${money(s.mrTierNo.need)}</div>` : ""}`;
  }
  h += `<div style="font-size:10px;letter-spacing:3px;color:${DIM};margin-bottom:5px">РЕЖИМ</div><div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:10px">
    <div style="flex:1 1 200px;border:2px solid ${ACC};background:#2a2214;border-radius:3px;padding:8px"><div style="font-weight:900;color:${ACC};letter-spacing:2px">ОДИНОЧНЫЙ</div><div style="font-size:11px;color:${DIM}">ты с отрядом против рейдеров</div></div>
    <div style="flex:1 1 200px;border:1px solid ${LINE};background:#15130f;border-radius:3px;padding:8px;position:relative;opacity:.85"><div style="font-weight:900;color:${DIM};letter-spacing:2px">МУЛЬТИПЛЕЕР</div><div style="font-size:11px;color:${DIM}">отряды заходят с разных точек, подбор игроков</div><div style="margin-top:5px;background:#3a1a14;border:1px solid #e0503a;color:#f0b8a8;font-size:10px;font-weight:900;letter-spacing:1px;padding:3px 6px;border-radius:2px;text-align:center">ПОКА ЗАКРЫТ: МАЛО НАРОДУ</div></div></div>
    <div ${act({ op: "auto" })} style="cursor:pointer;display:flex;align-items:center;gap:10px;border:1px solid ${LINE};background:${PANEL};border-radius:3px;padding:8px;margin-bottom:10px"><div style="width:42px;height:22px;border-radius:11px;background:${s.mrAuto ? ACC : "#3a352a"};position:relative"><div style="position:absolute;top:2px;left:${s.mrAuto ? 22 : 2}px;width:18px;height:18px;border-radius:9px;background:${INK}"></div></div><div><div style="font-weight:900;letter-spacing:1px">АВТОПОДБОР В ОТРЯД</div><div style="font-size:11px;color:${DIM}">кто ищет ту же карту, идёт с тобой. лёг: потерял всё</div></div></div>
    ${btn(act({ op: "zones", open: false }), "ГОТОВО", "", `width:100%;background:${ACC};color:#14110b;border:none;padding:10px;font-size:16px;letter-spacing:4px;border-radius:3px;text-shadow:none`)}</div></div>`;
  return h;
}
// CONFLICT ZONE: what the mode is (video removed, creator 2026-12-08)
function aboutView(s) {
  let h = `<div data-interactive style="pointer-events:auto;position:fixed;inset:0;z-index:26;background:#000c;display:flex;align-items:center;justify-content:center"><div style="width:min(640px,92vw);max-height:90vh;overflow:auto;background:${BG};border:2px solid ${ACC};border-radius:4px;padding:12px;line-height:1.5">
    <div style="display:flex;align-items:center;margin-bottom:6px"><div style="flex:1;font-size:min(22px,4vh);font-weight:900;letter-spacing:4px;color:${ACC}">CONFLICT ZONE</div>${btn(act({ op: "about", open: false }), "✕", "", `background:transparent;border:1px solid ${LINE};color:${INK};padding:3px 11px;font-size:15px;border-radius:3px`)}</div>`;
  h += `<div style="font-size:13px;color:${INK}">Закрытые зоны вокруг метро. Хабар, стволы и те, кто их стережёт.</div>
    <div style="font-size:12px;color:${DIM};margin-top:8px">
    <b style="color:${ACC}">1. СОБЕРИСЬ</b> Броня, шлем, рюкзак, ствол, патроны: всё на ЧЁРНОМ РЫНКЕ. Без патронов не ходи.<br>
    <b style="color:${ACC}">2. ВЫБЕРИ КАРТУ</b> на плашке над НАЧАТЬ. Отряд до 4 человек.<br>
    <b style="color:${ACC}">3. ОБЫСКИВАЙ</b> ящики, шкафы, сейфы, дохлых рейдеров. Сколько унесёшь, решает рюкзак. Бывают РЕДКИЕ ТРОФЕИ.<br>
    <b style="color:${ACC}">4. ВЫХОДИ</b> Через ${R.exitOpenSec / 60} мин откроются выходы, стой на выходе ${R.exitSec} сек. Всего ${R.raidSec / 60} минут.<br>
    <b style="color:${ACC}">5. ЛЁГ</b> в одиночке: часть вещей уцелеет. В мультиплеере ничего.<br>
    <b style="color:${ACC}">6. ПРОДАВАЙ</b> хабар на СКЛАДЕ. Проданный трофей идёт в шкаф КОЛЛЕКЦИИ, лучший вынос в ЛИДЕРЫ.</div>
    </div></div>`;
  return h;
}
// ЛИДЕРЫ (creator 2026-12-01): вынос and frags; за матч, всё время, неделя, день, сервер, регион, отряд
function boardView(s) {
  const B = s.mrBoard, by = s.mrBoardBy ?? "value", span = s.mrBoardSpan ?? "raid";
  const chip = (on, o, t) => btn(act(o), t, "", `background:${on ? "#3a2f1c" : "transparent"};border:1px solid ${on ? ACC : LINE};color:${on ? ACC : INK};padding:5px 9px;font-size:11px;border-radius:3px`);
  let h = `<div style="display:flex;gap:5px;margin-bottom:6px">${chip(by === "value", { op: "board", by: "value" }, "ВЫНОС")}${chip(by === "kills", { op: "board", by: "kills" }, "ФРАГИ")}</div>`;
  h += `<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:8px">${BOARD_SPANS.map(([k, t]) => chip(span === k, { op: "board", span: k }, t)).join("")}</div>`;
  const what = by === "kills" ? (span === "raid" ? "больше всех фрагов за рейд" : "фрагов в сумме") : (span === "raid" ? "самый жирный вынос за рейд" : "вынесено в сумме");
  h += `<div style="font-size:10px;color:${DIM};margin-bottom:5px">${what}${span === "server" ? ", сервер за сегодня" : span === "region" ? ", твой регион" : span === "squad" ? ", кто в бункере" : span === "week" ? ", за неделю" : span === "day" ? ", за сегодня" : ""}</div>`;
  if (span === "server" && s.mrBoardTotal?.at === B?.at) h += `<div style="background:${PANEL};border:1px solid ${ACC};border-radius:3px;padding:6px;text-align:center;margin-bottom:6px"><div style="font-size:9px;letter-spacing:3px;color:${DIM}">СЕРВЕР ЗА СЕГОДНЯ: ${s.mrBoardTotal.n} РЕЙДОВ</div><div style="font-size:22px;font-weight:900;color:${CASH}">${by === "kills" ? "" : MC}${money(s.mrBoardTotal.t)}${by === "kills" ? " фрагов" : ""}</div></div>`;
  if (!B || B.rows == null) return h + `<div style="font-size:12px;color:${DIM};padding:10px 2px">загрузка…</div>`;
  if (B.noRegion) return h + `<div style="font-size:12px;color:${DIM};padding:10px 2px">регион не определился</div>`;
  if (!B.rows.length) return h + `<div style="font-size:12px;color:${DIM};padding:10px 2px;line-height:1.4">пусто. выйди живым и будешь первым</div>`;
  B.rows.forEach((r, i) => { h += `<div style="display:flex;align-items:center;gap:8px;padding:5px 6px;border-top:1px solid ${LINE};background:${r.me ? "#2a2214" : "transparent"}"><div style="width:24px;font-weight:900;color:${i < 3 ? ["#e8c766", "#c8ccd4", "#c8864a"][i] : DIM}">${i + 1}</div><div style="flex:1;font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${r.me ? ACC : INK}">${esc(r.n)}</div><div style="font-size:13px;font-weight:900;color:${CASH}">${by === "kills" ? "" : MC}${money(r.v)}</div></div>`; });
  return h;
}
// КОЛЛЕКЦИЯ (creator 2026-12-01): the cabinet; a sold trophy stands here for good
function collView(s, mr) {
  const ks = Object.keys(R.items).filter((k) => R.items[k].trophy), C = mr.coll ?? {}, n = ks.filter((k) => C[k] > 0).length;
  let h = `<div style="display:flex;align-items:center;margin-bottom:6px"><div style="flex:1;font-size:10px;letter-spacing:3px;color:${DIM}">ШКАФ КОЛЛЕКЦИИ</div><div style="font-size:13px;font-weight:900;color:${ACC}">${n} / ${ks.length}</div></div>`;
  h += `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:7px">`;
  for (const k of ks) { const I = R.items[k], have = C[k] > 0, fresh = s.mrNewTrophy?.k === k;
    h += `<div style="background:linear-gradient(#2a2214,#14110b);border:${fresh ? 2 : 1}px solid ${have ? "#e0a03a" : LINE};border-radius:3px;padding:6px;text-align:center"><div style="height:74px;display:flex;align-items:center;justify-content:center;${have ? "" : "filter:brightness(0) opacity(.45)"}">${TROPHY[k] ? `<img src="${TROPHY[k]}" style="max-width:74px;max-height:74px;object-fit:contain${have ? ";filter:drop-shadow(0 0 8px #e0a03a99)" : ""}">` : I.icon}</div><div style="font-size:11px;font-weight:800;color:${have ? INK : DIM};min-height:28px">${have ? I.name : "???"}</div>${have && I.desc ? `<div style="font-size:9.5px;font-style:italic;color:${DIM};line-height:1.3;margin:2px 0 3px">${I.desc}</div>` : ""}<div style="font-size:10px;color:${have ? CASH : DIM}">${have ? (C[k] > 1 ? `×${C[k]}` : "в шкафу") : "не найден"}</div></div>`; }
  return h + `</div><div style="font-size:11px;color:${DIM};margin-top:8px;line-height:1.4">трофеи ищи в сейфах, оружейных ящиках, у рейдеров. продал на СКЛАДЕ: деньги тебе, трофей в шкаф.</div>`;
}
function got(L) { // after an exit: what you carried out, tap to go on (PUBG's «YOU GOT», our own)
  const items = L.items.map((t) => thing(t));
  return `<div data-interactive ${act({ op: "seen" })} style="pointer-events:auto;position:fixed;inset:0;z-index:30;background:#000c;display:flex;flex-direction:column;justify-content:center;font-family:inherit;color:${INK}">
    <div style="position:relative;background:linear-gradient(90deg,#3a3730,#6a665c 40%,#3a3730);border-bottom:4px solid ${ACC};padding:min(26px,5vh) 8vw min(30px,6vh)">
      <div style="position:absolute;left:6vw;top:calc(-1 * min(44px,8vh));font-size:min(54px,10vh);font-weight:900;letter-spacing:2px;color:${ACC};text-shadow:0 3px 0 #000">ТЫ ВЫНЕС</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:min(14px,2vh)">${items.map((T) => `<div style="width:min(78px,13vh);background:#14130fe0;border:1px solid ${tierCol(T.tier)};border-bottom:3px solid ${tierCol(T.tier)};padding:5px 3px;text-align:center"><div style="font-size:min(28px,5vh)">${T.icon}</div><div style="font-size:9px;line-height:1.1;height:20px;overflow:hidden">${T.name}</div><div style="font-size:10px;color:${CASH};font-weight:800">${MC}${money(T.val)}</div></div>`).join("")}</div>
      <div style="text-align:center;margin-top:10px;font-size:min(20px,3.6vh);font-weight:900;color:${CASH}">на ${MC}${money(L.value)}, ${esc(L.why)}</div></div>
    <div style="text-align:center;margin-top:14px;font-size:12px;color:${DIM}">жми куда угодно</div></div>`;
}

// the picked item's card (PUBG's black market card on the left, our own): picture, tier, what it does, the price and КУПИТЬ
function card(sel, mr) {
  const { g, v } = sel, isG = g === "gun" || g === "gun2", [w, q] = isG ? qSplit(v) : [v, 3], row0 = g === "sup" ? R.supplies?.[v] : isG ? R.guns[w] : R[g]?.[v]; if (!row0) return "";
  const row = isG ? { ...row0, price: gPrice("gun", v) } : row0; // КАЧЕСТВО: цена выбранного
  const lvl = g === "sup" ? 2 : isG ? q : +v, col = tierCol(lvl), poor = mr.cash < row.price;
  const qPick = isG ? `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:3px">${[1, 2, 3, 4, 5].map((k) => btn(act({ op: "sel", g, v: qKey(w, k) }), ["", "ПОВР.", "РЕМОНТ", "ЦЕЛАЯ", "УЛУЧШ.", "ВЫСШ."][k], "", `background:${k === q ? tierCol(k) + "44" : "transparent"};border:${k === q ? 2 : 1}px solid ${tierCol(k)};color:${tierCol(k)};padding:6px 0;font-size:9px;line-height:1.1;border-radius:3px;white-space:nowrap;overflow:hidden;min-width:0`)).join("")}</div><div style="font-size:10px;color:${DIM}">урон ×${R.gunQ?.[q]?.dmg ?? 1}</div>` : "";
  const have = g === "sup" ? mr.sup?.[v] ?? 0 : (mr.inv?.[`${g}:${v}`] ?? 0) + (mr.kit?.[g] === v ? 1 : 0);
  const bar = (t, x) => `<div style="display:flex;align-items:center;gap:6px;font-size:10px;color:${DIM}"><div style="width:70px">${t}</div><div style="flex:1;height:5px;background:#2a261e"><div style="width:${Math.round(Math.min(1, x) * 100)}%;height:100%;background:${col}"></div></div></div>`;
  const stats = g === "sup" ? `<div style="font-size:11px;color:${DIM}">${row.note}</div>` : g === "armor" || g === "helmet" ? bar("защита", row.soak / 0.7) + bar("прочность", row.dur / 350) : g === "bag" ? bar("вместимость", row.cap / 20) : bar("цена", row.price / 60000);
  return `<div style="background:#0d0c0ae8;border:1px solid ${col};border-top:4px solid ${col};border-radius:3px;padding:8px;display:flex;flex-direction:column;gap:5px">
    <div style="font-size:10px;letter-spacing:3px;color:${col}">${g === "sup" ? "РАСХОДНИК" : (g === "gun" || g === "gun2") ? "ОРУЖИЕ" : "УРОВЕНЬ " + lvl}</div>
    <div style="display:flex;justify-content:center;background:radial-gradient(${col}33,transparent 70%)">${g === "sup" ? supPic(v, 84) : gearPic(g, 84, v)}</div>
    <div style="font-size:15px;font-weight:900">${label(g, v)}</div>${qPick}${stats}
    ${have ? `<div style="font-size:10px;color:${CASH}">у тебя: ${have}</div>` : ""}
    ${btn(act({ op: "buy", g, v }), `КУПИТЬ ЗА ${MC}${money(row.price)}`, poor ? "disabled" : "", `background:${poor ? "#221d16" : ACC};color:${poor ? "#7a5a4a" : "#14110b"};border:none;padding:8px;font-size:14px;font-weight:900;border-radius:3px;text-shadow:none`)}</div>`;
}

// ТРЕЙД (creator 2026-11-30): hand metro-cash to a soldier standing in this bunker
function trade(s, mr, team) {
  const give = Math.min(s.mrGive ?? 0, mr.cash), mates = team.filter((p) => !p.isLocal);
  const chip = (n, t) => btn(act({ op: "amt", n }), t, "", `background:${PANEL};border:1px solid ${LINE};color:${INK};padding:6px 8px;font-size:12px;border-radius:3px`);
  let h = `<div style="font-size:10px;letter-spacing:3px;color:${DIM};margin-bottom:6px">ТРЕЙД: ПЕРЕВОД МЕТРОВАЛЮТЫ</div>`;
  const G = s.mrGot, S = s.mrSent;
  if (G) h += `<div style="background:#1a2614e8;border:1px solid ${CASH};border-radius:3px;padding:5px 8px;font-size:12px;margin-bottom:6px">получено ${MC}${money(G.n)} от <b>${esc(G.from)}</b></div>`;
  if (S) h += `<div style="background:#14130fe0;border:1px solid ${LINE};border-radius:3px;padding:5px 8px;font-size:12px;margin-bottom:6px;color:${DIM}">отправлено ${MC}${money(S.n)} → <b style="color:${INK}">${esc(S.to)}</b></div>`;
  h += `<div style="background:${PANEL};border:1px solid ${ACC};border-radius:3px;padding:8px;text-align:center;margin-bottom:6px"><div style="font-size:9px;letter-spacing:3px;color:${DIM}">СУММА</div><div style="font-size:26px;font-weight:900;color:${CASH}">${MC}${money(give)}</div><div style="font-size:10px;color:${DIM}">на счету ${money(mr.cash)}</div></div>`;
  h += `<div style="display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin-bottom:8px">${chip(1000, "+1 000")}${chip(10000, "+10 000")}${chip(50000, "+50 000")}${chip(100000, "+100 000")}${btn(act({ op: "amt", all: true }), "ВСЁ", "", `background:${PANEL};border:1px solid ${ACC};color:${ACC};padding:6px 8px;font-size:12px;border-radius:3px`)}${chip(0, "СБРОС")}</div>`;
  if (!mates.length) return h + `<div style="font-size:12px;color:${DIM};padding:8px 2px;line-height:1.4">в бункере пусто. позови бойца в отряд, он появится тут</div>`;
  for (const p of mates) h += `<div style="display:flex;align-items:center;gap:6px;padding:5px 0;border-top:1px solid ${LINE}">${p.portraitUrl ? `<img src="${esc(p.portraitUrl)}" style="width:30px;height:30px;border-radius:2px;object-fit:cover">` : `<div style="width:30px;height:30px;background:${PANEL}"></div>`}<span style="flex:1;font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.displayName)}</span>${btn(act({ op: "give", id: p.id }), give > 0 ? "ПЕРЕДАТЬ " + money(give) : "ПЕРЕДАТЬ", give > 0 ? "" : "disabled", `background:${give > 0 ? ACC : "#2a261e"};color:${give > 0 ? "#14110b" : DIM};border:none;padding:6px 10px;font-size:12px;border-radius:3px;text-shadow:none`)}</div>`;
  return h;
}

export function mrFindBanner(ctx, now) { // «ВЫТАЩИЛИ РЕДКИЙ ТРОФЕЙ»: top of the screen, 6 s, for everyone in this raid copy (you and your squad)
  const f = ctx.place.state?.mrFind; if (!f || !(now - f.at < 6000) || now < f.at - 1000) return "";
  const t = (now - f.at) / 6000, op = t < 0.06 ? t / 0.06 : t > 0.85 ? (1 - t) / 0.15 : 1;
  if (f.jugg) return `<div style="position:fixed;top:max(10px,2vh);left:50%;transform:translateX(-50%) scale(${(0.92 + 0.08 * Math.min(1, op)).toFixed(3)});opacity:${op.toFixed(2)};z-index:40;pointer-events:none;padding:10px 28px;background:linear-gradient(90deg,#0a0503f0,#2a0c06f0 50%,#0a0503f0);border:2px solid #ff6a3a;box-shadow:0 0 28px #ff4a2a88;text-align:center;font-family:inherit">
    <div style="font-size:10px;letter-spacing:3px;color:#ff9a6a;font-weight:900">ВСЕМУ РЕЙДУ</div><div style="font-size:20px;font-weight:900;color:#fff3d6;letter-spacing:2px">ДЖАГГЕРНАУТ ПОВЕРЖЕН</div>
    <div style="font-size:11px;color:#d8c8a0">${esc(f.who ?? "")} · эвакуация открыта в центре зала</div></div>`; // creator 2026-12-07 «сообщение всему рейду о том что джагернаут повержен»
  const TH = f.t ? thing(f.t) : null, I = f.k ? (R.items[f.k] ?? {}) : { name: TH?.name, value: TH?.val };
  return `<div style="position:fixed;top:max(10px,2vh);left:50%;transform:translateX(-50%) scale(${(0.92 + 0.08 * Math.min(1, op)).toFixed(3)});opacity:${op.toFixed(2)};z-index:40;pointer-events:none;display:flex;align-items:center;gap:12px;padding:8px 22px 8px 10px;background:linear-gradient(90deg,#1a1408f0,#3a2a0cf0 50%,#1a1408f0);border:2px solid #e0a03a;border-radius:4px;box-shadow:0 0 24px #e0a03a88;max-width:86vw">
    <div style="width:min(64px,11vh);height:min(64px,11vh);flex:none;display:flex;align-items:center;justify-content:center">${f.k ? ticon(f.k, 60) : thing(f.t).icon.replace(/26px/g, "60px")}</div>
    <div><div style="font-size:10px;letter-spacing:3px;color:#e0a03a;font-weight:900">ВЫТАЩИЛИ РЕДКИЙ ТРОФЕЙ</div>
    <div style="font-size:16px;font-weight:900;color:#fff3d6">${I.name ?? f.k}</div>
    <div style="font-size:11px;color:#d8c8a0">${f.who}, ${((I.value ?? 0) >= 1e15 ? money(I.value) : (I.value ?? 0) / 1e6 >= 1 ? ((I.value / 1e6).toFixed(1).replace(".0", "") + " млн") : (I.value ?? 0).toLocaleString("ru-RU"))}</div></div></div>`;
}

export function mrLegendBanner(ctx, now) { // «МОНОЛИТ НАЙДЕН»: 12 s, on every screen in the room, metro, bunker and raids (creator 2026-12-02)
  const f = ctx.world.state?.mrLegend; if (!f || !(now - f.at < 12000) || now < f.at - 1000) return "";
  const t = (now - f.at) / 12000, op = t < 0.04 ? t / 0.04 : t > 0.88 ? (1 - t) / 0.12 : 1, pulse = 0.6 + 0.4 * Math.sin(now / 180);
  return `<div style="position:fixed;top:max(64px,12vh);left:50%;transform:translateX(-50%);opacity:${op.toFixed(2)};z-index:45;pointer-events:none;display:flex;align-items:center;gap:14px;padding:10px 26px 10px 12px;background:linear-gradient(90deg,#05040af2,#1a0f2af2 50%,#05040af2);border:2px solid #b48cff;border-radius:4px;box-shadow:0 0 ${(20 + 20 * pulse).toFixed(0)}px #9a6cff;max-width:90vw">
    <div style="width:min(78px,13vh);height:min(78px,13vh);flex:none">${ticon(f.k, 74)}</div>
    <div><div style="font-size:11px;letter-spacing:4px;color:#c8a8ff;font-weight:900">ЗОНА ОТДАЛА СЕРДЦЕ</div>
    <div style="font-size:20px;font-weight:900;color:#fff;letter-spacing:2px">${esc(f.who)} НАШЁЛ МОНОЛИТ</div>
    <div style="font-size:12px;color:#d8c8ff">таких один на всю игру. 100 млн</div></div></div>`;
}
export function kitValue(mr) { // ЦЕНА СНАРЯЖЕНИЯ (creator 2026-12-02): what the kit and supplies you take in cost on the market
  const K = mr?.kit ?? {}, P = (g, v) => (g === "gun" || g === "gun2" ? gPrice("gun", qKey(v, K.gq?.[g])) : R[g]?.[v]?.price) ?? 0;
  let v = 0; for (const g of ["gun", "gun2", "armor", "helmet", "bag"]) if (K[g]) v += P(g, K[g]);
  for (const a of K.acc ?? []) v += R.acc?.items?.[a]?.price ?? 0;
  for (const [k, n] of Object.entries(mr?.sup ?? {})) v += (R.supplies?.[k]?.price ?? 0) * (n || 0);
  return v;
}
