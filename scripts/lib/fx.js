// One-off effect programs for the fight.
export const MUZZLE = `fx
pop flash burst=?low:3|medium:5|7 life=.04..0.07 v=<%dir|0,0,-1>*(1.5..5)+sdir()*.7 size=.07..0.15 col=hdr(7,4,1.4) a=1>0 sz=$size*(1>.4) rot=spin(1) r=sprite(flame-wisp,add)
pop smoke burst=?low:0|1 life=.4..0.7 v=<%dir|0,0,-1>*(.6..1.2)+sdir()*.2 size=.06..0.12 acc=buoy(.4)+drag(2) col=<.6,.58,.55> a=0>.25:.2>0 sz=$size*(.6>2.2) r=sprite(smoke-puff,alpha)
pop glow burst=?low:0|medium:0|1 life=.06 r=light(<1,.7,.35>,6,5)`;
// low/medium screens: no muzzle light (a light born and gone each shot), no smoke: the tablet keeps its frame in a firefight
// a bot's flash: no light, no smoke (ten rifles at once)
export const BOT_MUZZLE = `fx
pop flash burst=4 life=.04..0.06 v=<%dir|0,0,-1>*(1.5..4)+sdir()*.6 size=.07..0.13 col=hdr(7,4,1.4) a=1>0 sz=$size*(1>.4) rot=spin(1) r=sprite(flame-wisp,add)`;
export const TRACER = `fx
pop t burst=1 life=%life|.1 v=<%dir|0,0,-1>*420 size=.022 col=hdr(3.2,2.2,.9) a=1 sz=$size r=sprite(ember,add,velocity,.003)`; // creator 2026-12-01 «сделай их меньше, а не целым лазером»: a ~1.3 m glowing streak flying the path, was a 38 m beam
export const DUST = `fx
pop chips burst=?low:3|5..7 life=.35..0.6 v=<%normal|0,1,0>*(2..4.5)+sdir()*1.2 size=.015..0.035 acc=grav() col=<.42,.38,.32> a=1>0 sz=$size floor=die r=sprite(stalk,alpha,velocity,.02)
pop dust burst=?low:0|2 life=.5..0.9 v=<%normal|0,1,0>*(.5..1.1)+sdir()*.3 size=.1..0.18 acc=buoy(.2)+drag(1.8) col=<.74,.65,.52> a=0>.45:.15>0 sz=$size*(.6>1.6) rot=spin(.3) r=sprite(smoke-puff,alpha)
pop spark burst=?low:1|1..2 life=.08..0.16 v=<%normal|0,1,0>*3+sdir()*3 size=.018 col=hdr(5,3,1) a=1>0 r=sprite(ember,add,velocity,.02)`;
export const STRIKE = `fx
pop puff burst=3..4 life=.25..0.45 v=<%normal|0,1,0>*(1..2.5)+sdir()*.8 size=.08..0.16 acc=drag(3) col=<.38,.34,.28> a=.8>0 sz=$size*(.7>1.6) r=sprite(smoke-puff,alpha)
pop thread burst=3 life=.2..0.35 v=sdir()*(1.5..3) size=.012 acc=grav() col=<.3,.28,.2> a=1>0 r=sprite(stalk,alpha,velocity,.015)`;
// one shot per gun (creator's ask, 2026-11-28): loud, close, each with its own body
const G = "cdn/moodboard-realistic-gritty/";
export const GUN_SND_NEW = { // v2 (creator 2026-11-29: «погромче и приблизь к оригиналу»): real-recording takes, one per gun
  m4: G + "sfx-m4a1-carbine-real-gunshot-recording-loud-sharp-supersonic-crack-v2.mp3",
  ak74: G + "sfx-ak74-real-gunshot-recording-loud-heavy-5-45-bark-v2.mp3",
  mp5: G + "sfx-mp5-real-gunshot-recording-loud-9mm-snappy-v2.mp3",
  saiga: G + "sfx-saiga-12-real-shotgun-recording-loud-deep-boom-v2.mp3",
  pm: G + "sfx-makarov-pm-real-pistol-recording-loud-sharp-crack-v2.mp3",
  glock: G + "sfx-glock-17-real-pistol-recording-loud-hard-crack-v2.mp3",
  sniper: G + "sfx-sniper-rifle-real-recording-loud-thunder-crack-echo-v2.mp3",
  pkm: G + "sfx-pkm-machine-gun-real-recording-loud-heavy-7-62-v2.mp3",
  m249: G + "sfx-m249-saw-light-machine-gun-burst-real.mp3",
  minigun: G + "sfx-m134-minigun-rotary-six-barrel-continuous-roaring-buzz.mp3",
  mg3: G + "sfx-mg3-machine-gun-fast-burst-buzzsaw.mp3",
  rpg7: G + "sfx-rpg7-rocket-launch-whoosh-backblast.mp3",
  obrez: G + "sfx-sawn-off-double-barrel-real-recording-loud-boom-v2.mp3",
  ksvk: G + "sfx-ksvk-12-7mm-anti-materiel-real-recording-huge-blast-v2.mp3",
  val: G + "sfx-as-val-suppressed-rifle-gunshot-muffled-thump-and-bolt-clack.mp3",
  aps: G + "sfx-stechkin-aps-automatic-pistol-real-gunshot-sharp-9mm-crack.mp3",
  bizon: G + "sfx-pp19-bizon-smg-real-gunshot-9mm-light-snappy-rattle.mp3",
  svd: G + "sfx-svd-dragunov-sniper-rifle-real-gunshot-heavy-7-62-crack-echo.mp3",
  mk14: G + "sfx-m14-ebr-marksman-rifle-real-gunshot-sharp-7-62-crack-echo.mp3",
};
export const GUN_SND = GUN_SND_NEW; // all seven serve now (checked 2026-11-28 22:36); CRACK/BOOM stay as spares
export const GUN_PITCH = { minigun: 1, m249: 1, mg3: 1, rpg7: 1, m4: 1, ak74: 1, mp5: 1, saiga: 1, pm: 1, glock: 1, sniper: 1, pkm: 1, obrez: 1, ksvk: 1, val: 1, aps: 1, bizon: 1, svd: 1, mk14: 1 };
export const GUN_VOL = { minigun: 1, m249: 1, mg3: 1, rpg7: 1, m4: 1, ak74: 1, mp5: 1, saiga: 1, pm: 1, glock: 1, sniper: 1, pkm: 1, obrez: 1, ksvk: 1, val: 1, aps: 1, bizon: 1, svd: 1, mk14: 1 }; // all at full (creator: louder)
export const GUN_TAIL = { minigun: 0.6, m249: 0.7, mg3: 0.7, rpg7: 1, sniper: 1, ksvk: 1, saiga: 0.8, obrez: 0.8, pkm: 0.7, ak74: 0.6, m4: 0.6, mp5: 0.45, pm: 0.45, glock: 0.45, val: 0.2, aps: 0.45, bizon: 0.45, svd: 0.9, mk14: 0.85 }; // the echo off the walls under each shot
export const SND = {
  sniper: "cdn/moodboard-realistic-gritty/sfx-sniper-rifle-shot-heavy-boom.mp3",
  bolt: "cdn/moodboard-realistic-gritty/sfx-bolt-action-rifle-cycle-click-clack.mp3",
  boltReload: "cdn/moodboard-realistic-gritty/sfx-bolt-action-rifle-loading-rounds.mp3",
  swap: "cdn/moodboard-realistic-gritty/sfx-weapon-swap-rifle-shoulder-rattle.mp3",
  shot: "cdn/moodboard-realistic-gritty/sfx-rifle-shot-sharp-crack.mp3",
  far: "cdn/moodboard-realistic-gritty/sfx-rifle-shot-distant-echo.mp3",
  reload: "cdn/moodboard-realistic-gritty/sfx-rifle-reload-magazine-swap.mp3",
  dry: "cdn/moodboard-realistic-gritty/sfx-rifle-dry-fire-click.mp3",
  tick: "cdn/moodboard-realistic-gritty/sfx-hitmarker-tick.mp3",
  impact: "cdn/moodboard-realistic-gritty/sfx-bullet-impact-concrete.mp3",
  flesh: "cdn/moodboard-realistic-gritty/sfx-bullet-hit-body-thud.mp3",
  whiz: "cdn/moodboard-realistic-gritty/sfx-bullet-whiz-by.mp3",
};
