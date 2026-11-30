// ИКОНКИ (creator 2026-11-30: «всем смайликам которые на кнопках, замени их на нормальные 2д картинки»)
// one painted atlas, 10 x 7 cells of 128 px, cream silhouettes with a dark outline; every emoji the HUD prints becomes its picture
export const ATLAS = "/cdn/value.0c14a1ad0ce8f2d2fde42e6bc7460b5818edd128789f5583ed3f01ea21da7bd8.png";
const COLS = 10, ROWS = 7;
const NAMES = "chat bomb swords target skull lock check download globe hammer gear metro palette trophy smile fire gun knife tap hand chair fox cutters helmet shield vest warning blast radio eye smoke wave dance walk stop bag radiation bandage search ammo hiphop spiral chicken thumb no salute ok clap laugh shrug angry flip sit sup dot scrap wires canned vodka battery docs gpu laptop goldbar diamond key".split(" ");
const E = {
  "💬": "chat", "💣": "bomb", "⚔": "swords", "🎯": "target", "☠": "skull", "🔒": "lock", "✅": "check", "✔": "check", "⬇": "download",
  "🌐": "globe", "🔨": "hammer", "⚙": "gear", "🚇": "metro", "🎨": "palette", "🏆": "trophy", "😀": "smile", "🔥": "fire", "🔫": "gun",
  "🔪": "knife", "👆": "tap", "✋": "hand", "🪑": "chair", "🦊": "fox", "✂": "cutters", "⛑": "helmet", "🛡": "shield", "🦺": "vest",
  "⚠": "warning", "💥": "blast", "📻": "radio", "👁": "eye", "💨": "smoke", "👋": "wave", "💃": "dance", "🚶": "walk", "🛑": "stop",
  "🎒": "bag", "☢": "radiation", "🩹": "bandage", "🔍": "search", "🔸": "ammo", "🕺": "hiphop", "🌀": "spiral", "🐔": "chicken",
  "👍": "thumb", "🙅": "no", "🫡": "salute", "👌": "ok", "👏": "clap", "😂": "laugh", "🤷": "shrug", "😠": "angry", "🤸": "flip",
  "🧘": "sit", "🔇": "sup", "🔴": "dot", "🔩": "scrap", "🧵": "wires", "🥫": "canned", "🍾": "vodka", "🔋": "battery", "📁": "docs",
  "💾": "gpu", "💻": "laptop", "🥇": "goldbar", "💎": "diamond", "🗝": "key",
};
const cell = {};
NAMES.forEach((n, i) => { const x = i % COLS, y = Math.floor(i / COLS); cell[n] = `${(x / (COLS - 1)) * 100}% ${(y / (ROWS - 1)) * 100}%`; });
// sized in em: it grows with the text it stands in, a 26px knife glyph becomes a 26px knife picture
export const ic = (name, em = 1.2) => cell[name] ? `<span style="display:inline-block;width:${em}em;height:${em}em;vertical-align:-0.22em;background-image:url(${ATLAS});background-size:${COLS * 100}% ${ROWS * 100}%;background-position:${cell[name]};background-repeat:no-repeat;filter:drop-shadow(0 1px 1px #0008)"></span>` : "";
const RE = new RegExp(`(${Object.keys(E).join("|")})\\uFE0F?`, "gu");
// text between tags only: an emoji inside an attribute, a script or an <svg> stays as it was
export function deemoji(html) {
  if (!html || !RE.test(html)) return html; RE.lastIndex = 0;
  let out = "", svg = 0;
  for (const part of html.split(/(<[^>]*>)/)) {
    if (part.startsWith("<")) { if (/^<svg\b/i.test(part)) svg++; else if (/^<\/svg/i.test(part)) svg = Math.max(0, svg - 1); out += part; }
    else out += svg ? part : part.replace(RE, (m, e) => ic(E[e]));
  }
  return out;
}
