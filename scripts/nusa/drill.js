// НУСА: буровая в кратере (creator 2026-12-07 «включаешь её, ждёшь 15 секунд и оттуда вываливаются кристаллы»).
// Rides the drill's panel (nusa-drill-<i>/panel). ЗАПУСТИТЬ БУРЕНИЕ → 15 s: the string turns and sinks, the rig shakes,
// dust and purple sparks, the engine roars (and draws the crater's beasts: fauna.js reads state.busy && !state.notRun);
// at 0 a burst and a heap of crystals to search (mr-loot kind drill, royale.yml). Once per raid: then «ВЫРАБОТАНА».
// state: { n, left, busy, notRun, notDone, end }. Numbers: scripts/lib/data/nusa-fauna.yml drill.
import F from "../lib/data/nusa-fauna.yml";
import { animate } from "builtin/tween";
import { rotate } from "builtin/vec3";
const D = F.drill;
const SND = { loop: "cdn/moodboard-realistic-gritty/sfx-diesel-drilling-rig-grinding-rock-loop.mp3", start: "cdn/moodboard-realistic-gritty/sfx-diesel-engine-start-heavy-clank.mp3",
  burst: "cdn/moodboard-realistic-gritty/sfx-crystal-burst-shatter-rocks-erupt.mp3" };
const RUN = `fx
pop dust rate=?mobile:7|16 on=disc(.5) life=1.2..2.2 v=up(.8..1.6)+sdir()*(.8..1.6) size=.35..0.6 acc=buoy(.3)+drag(1.2)+wind()*.3 sz=$size*(.6>2.6) col=<.42,.36,.4> a=0>.15:.45>.6:.25>0 rot=spin(.2) r=sprite(smoke-puff,alpha)
pop spark rate=flick(3,.6)*?mobile:10|22 on=disc(.2) life=.25..0.5 v=up(2..4)+sdir()*(2..4) size=.02..0.035 acc=grav()*.8 col=hdr(2.2,.7,4.5)>hdr(.8,.2,1.6) a=1>0 floor=bounce(.3) r=sprite(ember,add,velocity,.03)
pop grit rate=?mobile:4|9 on=disc(.25) life=.5..0.8 v=up(2..3.5)+sdir()*(1..2) size=.04..0.08 spin=-8..8 acc=grav() col=<.32,.22,.36> a=1 rot=$age*$spin floor=stick r=sprite(chip,alpha,velocity,.02)
pop glow n=1 at=point().c(.4) g=flick(6,.5) r=light(<.75,.35,1>,$g*6,7)`;
const BURST = `fx
pop shard burst=30..44 life=.7..1.3 v=up(4..7)+sdir()*(2..4) size=.06..0.14 spin=-10..10 acc=grav() col=hdr(1.8,.6,3.2)>hdr(.7,.2,1.2) a=1>.7:1>0 rot=$age*$spin floor=bounce(.25) r=sprite(shard,add,velocity,.02)
pop dust burst=10..14 life=1.6..2.6 v=sdir()*(2..3.5)+up(1..2) size=.7..1.2 acc=drag(1.6)+buoy(.4) sz=$size*(.6>2.8) col=<.45,.38,.46> a=0>.1:.55>.6:.3>0 rot=spin(.15) r=sprite(smoke-puff,alpha)
pop ring burst=1 life=.6 sz=1*(.4>6) col=hdr(1.6,.6,3) a=.8>0 r=sprite(soft-disc,add)
pop flash burst=1 life=.7 g=1>0 r=light(<.8,.4,1>,$g*30,14)`;
const panelOf = (ctx) => ctx.self;
const rootId = (ctx) => ctx.self.parent?.id ?? String(ctx.self.id).split("/")[0];
export function onSpawn(ctx) {
  ctx.on("ui:start", (c, ev) => start(c, ev?.by));
  const st = ctx.self.state; st.left ??= D.sec; st.busy ??= false; st.notRun ??= true; st.notDone ??= true;
}
function start(ctx, by) {
  const st = panelOf(ctx).state; if (st.busy) return;
  const now = ctx.now(), rid = rootId(ctx), root = ctx.getObject(rid);
  st.busy = true; st.notRun = false; st.end = now + D.sec * 1000; st.left = D.sec; st.by = by ?? null;
  if (root) { root.fx = { script: RUN }; root.audio = { clip: SND.loop, loop: true, gain: 1, spatial: true, maxDistance: 110 }; }
  animate(ctx, rid + "/bit", { "rotation.yaw": "+=" + 360 * D.turns, "feetPosition.y": "-=" + D.sink }, { duration: D.sec, easing: "easeInQuad" });
  ctx.emit("shake", { target: rid, intensity: 0.05, duration: D.sec }, { audience: { place: ctx.place.id } });
  if (root) ctx.emit("playSound", { clip: SND.start, position: root.feetPosition, volume: 0.9, maxDistance: 90 }, { audience: { place: ctx.place.id } });
}
export function update(ctx) {
  const st = ctx.self.state;
  if (!st.busy || st.notRun) { ctx.sleep(); return; }
  const now = ctx.now(), left = Math.max(0, Math.ceil((st.end - now) / 1000));
  if (left !== st.left) st.left = left;
  if (now >= st.end) finish(ctx); else ctx.sleep(0.25);
}
function finish(ctx) {
  const st = ctx.self.state; st.notRun = true; st.notDone = false; st.left = 0;
  const rid = rootId(ctx), root = ctx.getObject(rid); if (!root) return;
  root.audio = null; root.fx = null;
  const f = root.feetPosition, at = add3(f, rotate(root.rotation ?? { yaw: 0 }, { x: 1.7, y: 0, z: -1.9 }));
  at.y = (ctx.place.terrain?.heightAt?.(at.x, at.z) ?? f.y);
  ctx.emit("fx", { position: { x: f.x, y: f.y + 0.4, z: f.z }, script: BURST }, { audience: { place: ctx.place.id } });
  ctx.emit("playSound", { clip: SND.burst, position: f, volume: 1, maxDistance: 120 }, { audience: { place: ctx.place.id } });
  ctx.emit("screenShake", { intensity: 0.35, duration: 0.4 }, { audience: { nearby: f, radius: 20 } });
  ctx.spawn(rid + "-loot", { tags: ["mr-loot", "nusa-crystals"], feetPosition: at, rotation: { yaw: ctx.random() * 360 },
    primitive: { kind: "scripted", script: "scripts/gen/nusa-crystal.js", params: { kind: "pile" } }, visibleRange: { max: 120 },
    state: { kind: "drill", name: "КРИСТАЛЛЫ ИЗ БУРОВОЙ" } });
}
const add3 = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
