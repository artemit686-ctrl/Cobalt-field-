// ЯЗЫКИ (creator's ask, 2026-12-02 «смена языков: всех стран»): the game is written in Russian; a player's pick (player.state.lang)
// swaps every Russian text the screen shows for its translation. Dictionaries are scripts/lib/i18n/<lang>.js, loaded on first pick,
// built from scripts/lib/i18n/src.json (every Russian fragment in the game's code) by Savi's translator.
export const LANGS = [
  ["ru", "Русский"], ["en", "English"], ["es", "Español"], ["pt", "Português"], ["fr", "Français"], ["de", "Deutsch"], ["it", "Italiano"],
  ["tr", "Türkçe"], ["pl", "Polski"], ["uk", "Українська"], ["kk", "Қазақша"], ["uz", "Oʻzbekcha"], ["ar", "العربية"], ["hi", "हिन्दी"],
  ["id", "Indonesia"], ["vi", "Tiếng Việt"], ["th", "ไทย"], ["zh", "中文"], ["ja", "日本語"], ["ko", "한국어"],
];
export const LANG_NAME = Object.fromEntries(LANGS);
const LOAD = {
  en: () => import("./i18n/en.js"), es: () => import("./i18n/es.js"), pt: () => import("./i18n/pt.js"), fr: () => import("./i18n/fr.js"),
  de: () => import("./i18n/de.js"), it: () => import("./i18n/it.js"), tr: () => import("./i18n/tr.js"), pl: () => import("./i18n/pl.js"),
  uk: () => import("./i18n/uk.js"), kk: () => import("./i18n/kk.js"), uz: () => import("./i18n/uz.js"), ar: () => import("./i18n/ar.js"),
  hi: () => import("./i18n/hi.js"), id: () => import("./i18n/id.js"), vi: () => import("./i18n/vi.js"), th: () => import("./i18n/th.js"),
  zh: () => import("./i18n/zh.js"), ja: () => import("./i18n/ja.js"), ko: () => import("./i18n/ko.js"),
};
const CY = "А-Яа-яЁё";
const packs = {}; // lang -> { re, dict, memo } | "loading"
function pack(lang) {
  const p = packs[lang];
  if (p && p !== "loading") return p;
  if (!p && LOAD[lang]) { packs[lang] = "loading"; LOAD[lang]().then((m) => { const dict = m.default ?? {}; const keys = Object.keys(dict).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")); const low = {}; for (const k in dict) low[k.toLowerCase()] ??= dict[k]; packs[lang] = { dict, low, memo: new Map(), re: new RegExp(`(?<![${CY}])(?:${keys.join("|")})(?![${CY}])`, "giu") }; }).catch(() => { delete packs[lang]; }); }
  return null;
}
export function trText(t, lang) {
  if (!lang || lang === "ru" || !t || !/[А-Яа-яЁё]/.test(t)) return t;
  const p = pack(lang); if (!p) return t;
  let o = p.memo.get(t); if (o !== undefined) return o;
  o = t.replace(p.re, (k) => p.dict[k] ?? p.low[k.toLowerCase()] ?? k);
  if (p.memo.size > 4000) p.memo.clear();
  p.memo.set(t, o); return o;
}
// text between tags, and placeholder/title words; never inside onclick (its words are the game's own commands)
export function trHtml(html, lang) {
  if (!lang || lang === "ru" || !LOAD[lang]) return html;
  if (!pack(lang)) return html;
  return html.replace(/>([^<>]*[А-Яа-яЁё][^<>]*)</g, (m, t) => ">" + trText(t, lang) + "<").replace(/(placeholder|title)="([^"]*[А-Яа-яЁё][^"]*)"/g, (m, a, t) => `${a}="${trText(t, lang)}"`);
}
export function warm(lang) { if (lang && lang !== "ru") pack(lang); }
