// one-off translator (Savi, 2026-12-02): reads scripts/lib/i18n/src.json, asks llm:generate per batch, writes scripts/lib/i18n/out/<lang>-<n>.json
const LANGS = { en: "English", es: "Spanish", pt: "Portuguese (Brazil)", fr: "French", de: "German", it: "Italian", tr: "Turkish", pl: "Polish", uk: "Ukrainian", kk: "Kazakh", uz: "Uzbek (Latin)", ar: "Arabic", hi: "Hindi", id: "Indonesian", vi: "Vietnamese", th: "Thai", zh: "Simplified Chinese", ja: "Japanese", ko: "Korean" };
const N = 110;
const SYS = "You translate UI fragments of a Russian tactical military shooter game (metro lobby, raids in an exclusion zone, medals, ranks, weapons, armor, loot, admin panel). Each fragment may be a piece of a sentence that sits next to numbers or names. Translate each fragment faithfully and short, matching its case style (UPPERCASE stays UPPERCASE), keep numbers, symbols, punctuation and proper weapon names (AK, M4, SVD, AWP) as is; game place names (КОБАЛЬТОВАЯ, ЧАЭС, СЕВЕР-9) are transliterated or kept natural. Return exactly one translation per input, same order, same count.";
function ask(ctx, lang, b, tries) {
  const SRC = ctx.self.state.src ?? "src"; const src = JSON.parse(ctx.files.read(`scripts/lib/i18n/${SRC}.json`)).slice(b * N, b * N + N);
  ctx.job("llm:generate", { system: SYS, message: `Target language: ${LANGS[lang]}. ${src.length} fragments, JSON array:\n${JSON.stringify(src)}`, schema: { type: "object", properties: { t: { type: "array", items: { type: "string" } } }, required: ["t"] }, model: "fast" }, "got", { lang, b, tries, n: src.length });
}
export function onSpawn(ctx) {
  const SRC = ctx.self.state.src ?? "src", PRE = SRC === "src" ? "" : SRC + "-"; const total = Math.ceil(JSON.parse(ctx.files.read(`scripts/lib/i18n/${SRC}.json`)).length / N);
  const langs = ctx.self.state.langs ?? Object.keys(LANGS);
  let i = 0;
  for (const lang of langs) for (let b = 0; b < total; b++) { if (ctx.files.read(`scripts/lib/i18n/out/${PRE}${lang}-${b}.json`)) continue; ctx.after(1.2 * i++, "kick", { lang, b }); }
}
export function kick(ctx, p) { ask(ctx, p.lang, p.b, 0); }
export function got(ctx, r, p) {
  const t = r?.data?.object?.t;
  if (r?.ok && Array.isArray(t) && t.length === p.n) { ctx.files.write(`scripts/lib/i18n/out/${(ctx.self.state.src ?? "src") === "src" ? "" : ctx.self.state.src + "-"}${p.lang}-${p.b}.json`, JSON.stringify(t)); ctx.self.state.done = (ctx.self.state.done ?? 0) + 1; return; }
  ctx.log("retry", p.lang, p.b, r?.error?.code, t?.length, p.n);
  if (p.tries < 15) ctx.after(((r?.error?.retryAfterMs ?? 5000) / 1000) + 3 + ctx.random() * 10, "kick2", { ...p, tries: p.tries + 1 });
}
export function kick2(ctx, p) { ask(ctx, p.lang, p.b, p.tries); }
