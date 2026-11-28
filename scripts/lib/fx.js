// One-off effect programs for the fight.
export const MUZZLE = `fx
pop flash burst=7 life=.04..0.07 v=<%dir|0,0,-1>*(1.5..5)+sdir()*.7 size=.07..0.15 col=hdr(7,4,1.4) a=1>0 sz=$size*(1>.4) rot=spin(1) r=sprite(flame-wisp,add)
pop smoke burst=1 life=.4..0.7 v=<%dir|0,0,-1>*(.6..1.2)+sdir()*.2 size=.06..0.12 acc=buoy(.4)+drag(2) col=<.6,.58,.55> a=0>.25:.2>0 sz=$size*(.6>2.2) r=sprite(smoke-puff,alpha)
pop glow burst=1 life=.06 r=light(<1,.7,.35>,6,5)`;
// a bot's flash: no light, no smoke (ten rifles at once)
export const BOT_MUZZLE = `fx
pop flash burst=4 life=.04..0.06 v=<%dir|0,0,-1>*(1.5..4)+sdir()*.6 size=.07..0.13 col=hdr(7,4,1.4) a=1>0 sz=$size*(1>.4) rot=spin(1) r=sprite(flame-wisp,add)`;
export const TRACER = `fx
pop t burst=1 life=%life|.1 v=<%dir|0,0,-1>*420 size=.045 col=hdr(6,4,1.6) a=1 sz=$size r=sprite(ember,add,velocity,.09)`;
export const DUST = `fx
pop chips burst=?low:3|5..7 life=.35..0.6 v=<%normal|0,1,0>*(2..4.5)+sdir()*1.2 size=.015..0.035 acc=grav() col=<.42,.38,.32> a=1>0 sz=$size floor=die r=sprite(stalk,alpha,velocity,.02)
pop dust burst=?low:1|2 life=.5..0.9 v=<%normal|0,1,0>*(.5..1.1)+sdir()*.3 size=.1..0.18 acc=buoy(.2)+drag(1.8) col=<.74,.65,.52> a=0>.45:.15>0 sz=$size*(.6>1.6) rot=spin(.3) r=sprite(smoke-puff,alpha)
pop spark burst=1..2 life=.08..0.16 v=<%normal|0,1,0>*3+sdir()*3 size=.018 col=hdr(5,3,1) a=1>0 r=sprite(ember,add,velocity,.02)`;
export const STRIKE = `fx
pop puff burst=3..4 life=.25..0.45 v=<%normal|0,1,0>*(1..2.5)+sdir()*.8 size=.08..0.16 acc=drag(3) col=<.38,.34,.28> a=.8>0 sz=$size*(.7>1.6) r=sprite(smoke-puff,alpha)
pop thread burst=3 life=.2..0.35 v=sdir()*(1.5..3) size=.012 acc=grav() col=<.3,.28,.2> a=1>0 r=sprite(stalk,alpha,velocity,.015)`;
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
