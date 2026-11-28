// The squad carbine: M4-pattern, tan M-LOK handguard, red-dot with flip magnifier mount, PEQ box, weapon light,
// vertical grip, curved PMAG, flash hider. −Z forward, origin at the grip. Muzzle at [0, 0.04, -0.67].
// params.hands: first-person spec-ops hands: tan gloves with knuckle pads, fingers wrapped on grip and handguard,
// multicam sleeves with a watch on the left wrist.
import { box, cylZ, cylY } from "./shapes.js";
function camo(ctx, x0, y0, z0, x1, y1, z1, rnd) {
  ctx.color("#6b6a4b"); box(ctx, x0, y0, z0, x1, y1, z1);
  const cols = ["#8a7a55", "#4a4a33", "#a39572", "#5d5a3c", "#3b3a2a"];
  for (let i = 0; i < 9; i++) {
    const u = rnd(), w = 0.02 + rnd() * 0.04, zc = z0 + (z1 - z0) * rnd(), l = 0.03 + rnd() * 0.06;
    ctx.color(cols[i % cols.length]);
    const side = Math.floor(u * 3), e = 0.0015;
    if (side === 0) box(ctx, x1, y0 + (y1 - y0) * rnd() * 0.6, zc, x1 + e, Math.min(y1, y0 + (y1 - y0) * 0.4 + w), Math.min(z1, zc + l));
    else if (side === 1) box(ctx, x0 - e, y0 + (y1 - y0) * rnd() * 0.6, zc, x0, Math.min(y1, y0 + (y1 - y0) * 0.4 + w), Math.min(z1, zc + l));
    else box(ctx, x0 + (x1 - x0) * rnd() * 0.5, y1, zc, Math.min(x1, x0 + (x1 - x0) * 0.5 + w), y1 + e, Math.min(z1, zc + l));
  }
}
function leftHand(ctx, fine, rnd) {
  const seg = (x0, y0, z0, x1, y1, z1) => box(ctx, x0, y0, z0, x1, y1, z1);
  ctx.metalness(0); ctx.roughness(0.88);
  const glove = "#7d6b4d", leather = "#5a4a35", pad = "#2f2a22", seam = "#3d3427";
  // LEFT HAND wrapped on the handguard: palm under, thumb along the left rail, four fingers over the top and down the right
  ctx.color(leather); seg(-0.046, -0.03, -0.322, 0.004, 0.006, -0.218);          // palm leather
  ctx.color(glove); seg(-0.056, -0.028, -0.32, -0.032, 0.05, -0.22);           // heel of the hand on the left side
  ctx.color(seam); seg(-0.0565, 0.0, -0.32, -0.0555, 0.003, -0.22);
  // thumb: two segments forward along the rail, tip pad
  ctx.color(glove); seg(-0.046, 0.04, -0.3, -0.03, 0.06, -0.26); seg(-0.044, 0.044, -0.34, -0.031, 0.06, -0.3);
  ctx.color(leather); seg(-0.043, 0.046, -0.352, -0.032, 0.059, -0.34);
  for (let i = 0; i < 4; i++) {
    const z = -0.318 + i * 0.025, wdt = i === 3 ? 0.017 : 0.02, k = i === 3 ? 0.85 : 1;
    ctx.color(glove);
    seg(-0.028, 0.07, z, 0.006, 0.085 * k + 0.0, z + wdt);                     // proximal over the top
    ctx.color(seam); seg(0.006, 0.07, z, 0.009, 0.086, z + wdt);                  // knuckle crease
    ctx.color(glove); seg(0.009, 0.068, z + 0.001, 0.031, 0.084, z + wdt - 0.001); // middle
    seg(0.031, 0.03, z + 0.001, 0.047, 0.08, z + wdt - 0.001);                    // down the right side
    ctx.color(leather); seg(0.032, 0.012, z + 0.002, 0.045, 0.03, z + wdt - 0.002); // fingertip
    ctx.color(pad); if (fine) { seg(0.047, 0.05, z + 0.002, 0.052, 0.074, z + wdt - 0.002); seg(-0.006, 0.085, z + 0.002, 0.004, 0.089, z + wdt - 0.002); } // armoured knuckles
  }
  ctx.color(pad); seg(-0.062, 0.0, -0.31, -0.056, 0.042, -0.235);                // hard pad on the back
  ctx.color("#2a2921"); seg(-0.072, -0.045, -0.225, -0.004, 0.032, -0.19);
  ctx.color("#1e1d18"); seg(-0.075, -0.02, -0.215, -0.071, 0.02, -0.195);
  camo(ctx, -0.115, -0.09, -0.2, -0.02, 0.02, 0.06, rnd);
  camo(ctx, -0.2, -0.2, 0.04, -0.075, -0.06, 0.36, rnd);
  // watch on the left wrist: strap, case, lit face
  ctx.color("#151515"); seg(-0.077, -0.034, -0.19, -0.064, 0.034, -0.165);
  ctx.metalness(0.6); ctx.color("#222"); seg(-0.08, -0.016, -0.189, -0.075, 0.016, -0.166);
  ctx.metalness(0); ctx.color("#2e3a2c"); ctx.emissive("#3f6a3f"); seg(-0.0815, -0.011, -0.185, -0.08, 0.011, -0.17); ctx.emissive(null);
}
function mag(ctx, fine) {
  // curved PMAG with ribs
  ctx.metalness(0.05); ctx.roughness(0.9); ctx.color("#232425");
  box(ctx, -0.016, -0.08, -0.035, 0.016, -0.035, 0.03);
  box(ctx, -0.016, -0.13, -0.045, 0.016, -0.08, 0.022);
  box(ctx, -0.016, -0.175, -0.06, 0.016, -0.13, 0.012);
  box(ctx, -0.018, -0.185, -0.066, 0.018, -0.175, 0.016);
  if (fine) for (let y = -0.16; y < -0.05; y += 0.03) box(ctx, -0.0175, y, -0.04 + y * 0.18, 0.0175, y + 0.008, 0.0);
}
export function geometry(ctx) {
  const hands = ctx.params?.hands, fine = ctx.lod <= 2, part = ctx.params?.part, split = !!ctx.params?.split;
  if (part === "mag") { mag(ctx, fine); return; }
  if (part === "lhand") { let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); leftHand(ctx, fine, rnd); return; }
  const metal = "#2a2c2e", tan = "#8c7757", dark = "#18191a", mid = "#3a3c3e";
  // far away (a bot's gun across the valley): one dark silhouette
  if (!hands && ctx.lod >= 4) { ctx.roughness(0.7); ctx.color(metal); box(ctx, -0.02, -0.03, -0.66, 0.02, 0.09, 0.45); box(ctx, -0.016, -0.17, -0.05, 0.016, -0.03, 0.03); return; }
  ctx.roughness(0.5); ctx.metalness(0.65);
  // receivers with a chamfered top edge
  ctx.color(metal);
  box(ctx, -0.024, 0.0, -0.06, 0.024, 0.062, 0.2);
  box(ctx, -0.019, 0.062, -0.06, 0.019, 0.07, 0.2);
  box(ctx, -0.021, -0.035, -0.04, 0.021, 0.0, 0.17);           // lower receiver
  ctx.color(mid);
  box(ctx, 0.024, 0.026, 0.0, 0.029, 0.052, 0.11);              // dust cover
  box(ctx, 0.024, 0.03, 0.12, 0.036, 0.05, 0.15);               // forward assist
  cylZ(ctx, 0.03, 0.04, 0.008, 0.15, 0.175, 6);
  box(ctx, -0.012, 0.055, 0.19, 0.012, 0.068, 0.23);             // charging handle
  box(ctx, -0.028, 0.055, 0.215, 0.028, 0.068, 0.232);
  box(ctx, -0.026, -0.015, 0.11, -0.021, -0.005, 0.14);          // safety selector
  box(ctx, 0.021, -0.02, 0.0, 0.027, 0.0, 0.025);                // mag release
  // picatinny on top, full length
  ctx.color(metal);
  box(ctx, -0.019, 0.07, -0.38, 0.019, 0.079, 0.2);
  if (fine) for (let z = -0.375; z < 0.19; z += 0.024) box(ctx, -0.021, 0.079, z, 0.021, 0.085, z + 0.011);
  // barrel, gas block, flash hider with prongs
  ctx.color(dark);
  cylZ(ctx, 0, 0.04, 0.011, -0.63, -0.38, 10);
  box(ctx, -0.014, 0.026, -0.46, 0.014, 0.056, -0.43);
  cylZ(ctx, 0, 0.04, 0.016, -0.645, -0.625, 10);
  if (fine) for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; box(ctx, Math.cos(a) * 0.013 - 0.004, 0.04 + Math.sin(a) * 0.013 - 0.004, -0.675, Math.cos(a) * 0.013 + 0.004, 0.04 + Math.sin(a) * 0.013 + 0.004, -0.645); }
  else cylZ(ctx, 0, 0.04, 0.015, -0.675, -0.645, 8);
  // tan M-LOK handguard, octagon-ish with slots
  ctx.metalness(0.1); ctx.roughness(0.75); ctx.color(tan);
  box(ctx, -0.031, 0.008, -0.39, 0.031, 0.07, -0.06);
  box(ctx, -0.026, 0.0, -0.39, 0.026, 0.008, -0.06);
  if (fine) { ctx.color("#2e2618"); for (let z = -0.37; z < -0.1; z += 0.045) { box(ctx, 0.031, 0.03, z, 0.0325, 0.046, z + 0.028); box(ctx, -0.0325, 0.03, z, -0.031, 0.046, z + 0.028); box(ctx, -0.007, -0.0015, z, 0.007, 0.0, z + 0.028); } }
  // vertical foregrip
  ctx.color(tan); box(ctx, -0.014, -0.075, -0.33, 0.014, 0.0, -0.3);
  if (fine) { ctx.color("#2e2618"); for (let y = -0.07; y < -0.01; y += 0.012) box(ctx, -0.0145, y, -0.331, 0.0145, y + 0.005, -0.299); }
  // PEQ box on the top-right rail and a weapon light on the left
  ctx.color("#6d6146"); box(ctx, 0.021, 0.075, -0.33, 0.05, 0.11, -0.23);
  ctx.color(dark); cylZ(ctx, 0.032, 0.1, 0.006, -0.335, -0.33, 6, true);
  ctx.metalness(0.6); ctx.color(dark); cylZ(ctx, -0.042, 0.04, 0.013, -0.37, -0.25, 10);
  ctx.emissive("#fff6dc"); ctx.color("#e8e2cf"); cylZ(ctx, -0.042, 0.04, 0.011, -0.3715, -0.369, 10, true); ctx.emissive(null);
  // folded back-up sights
  ctx.color(dark);
  box(ctx, -0.012, 0.085, -0.37, 0.012, 0.095, -0.34); box(ctx, -0.012, 0.085, 0.16, 0.012, 0.095, 0.19);
  // pistol grip, trigger, guard
  ctx.metalness(0.1); ctx.roughness(0.85); ctx.color(tan);
  box(ctx, -0.016, -0.115, 0.075, 0.016, -0.035, 0.115);
  box(ctx, -0.016, -0.12, 0.085, 0.016, -0.11, 0.128);
  if (fine) { ctx.color("#3b3122"); for (let y = -0.1; y < -0.045; y += 0.014) box(ctx, -0.0165, y, 0.074, 0.0165, y + 0.006, 0.076); }
  ctx.color(dark); ctx.metalness(0.5);
  box(ctx, -0.003, -0.06, 0.04, 0.003, -0.035, 0.05);
  box(ctx, -0.008, -0.068, 0.02, 0.008, -0.063, 0.085);
  if (!split) mag(ctx, fine);
  // buffer tube and adjustable stock
  ctx.metalness(0.6); ctx.color(metal); cylZ(ctx, 0, 0.035, 0.016, 0.2, 0.42, 10);
  ctx.metalness(0.1); ctx.color(tan);
  box(ctx, -0.021, 0.01, 0.3, 0.021, 0.07, 0.44);
  box(ctx, -0.019, -0.045, 0.36, 0.019, 0.01, 0.44);
  ctx.color("#1d1d1d"); box(ctx, -0.023, -0.05, 0.44, 0.023, 0.075, 0.455);
  ctx.color(metal); box(ctx, -0.004, -0.04, 0.31, 0.004, 0.01, 0.33);
  // red-dot on a riser, lens glass and the dot
  ctx.metalness(0.55); ctx.color(dark);
  box(ctx, -0.016, 0.085, -0.08, 0.016, 0.098, 0.03);
  cylZ(ctx, 0, 0.118, 0.023, -0.09, 0.03, 14, false);
  cylZ(ctx, 0, 0.118, 0.026, -0.095, -0.08, 14, false);
  cylY(ctx, 0.024, -0.02, 0.008, 0.11, 0.13, 8);
  box(ctx, 0.0, 0.142, -0.035, 0.004, 0.148, -0.01);
  ctx.metalness(0.2); ctx.roughness(0.05); ctx.color("#2f6b70", 0.35);
  if (fine) { box(ctx, -0.02, 0.1, -0.087, 0.02, 0.136, -0.085); }
  ctx.color("#ff2a1a"); ctx.emissive("#ff3a20");
  if (fine) box(ctx, -0.0012, 0.1168, -0.0845, 0.0012, 0.1192, -0.0838);
  ctx.emissive(null); ctx.color(null);
  // sling swivel
  ctx.metalness(0.7); ctx.color(mid); box(ctx, -0.022, 0.02, 0.25, -0.017, 0.04, 0.28);
  if (!hands) return;
  // ---- hands ----
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  ctx.metalness(0); ctx.roughness(0.88);
  const glove = "#7d6b4d", leather = "#5a4a35", pad = "#2f2a22", seam = "#3d3427";
  // a finger: three phalanges, each a little narrower, joints with a dark crease, a leather tip
  const seg = (x0, y0, z0, x1, y1, z1) => { box(ctx, x0, y0, z0, x1, y1, z1); };
  if (!split) leftHand(ctx, fine, rnd);
  // RIGHT HAND on the pistol grip
  ctx.color(leather); seg(-0.02, -0.115, 0.115, 0.022, -0.03, 0.15);            // palm
  ctx.color(glove); seg(-0.024, -0.112, 0.13, 0.026, -0.02, 0.16);             // back of the hand
  ctx.color(pad); if (fine) { seg(0.026, -0.1, 0.13, 0.03, -0.04, 0.155); seg(-0.03, -0.1, 0.13, -0.024, -0.04, 0.155); }
  for (let i = 0; i < 3; i++) {
    const y = -0.107 + i * 0.025;
    ctx.color(glove); seg(0.012, y, 0.075, 0.026, y + 0.021, 0.115);            // proximal down the right side
    ctx.color(seam); seg(0.012, y, 0.072, 0.026, y + 0.021, 0.075);
    ctx.color(glove); seg(-0.02, y, 0.056, 0.024, y + 0.021, 0.072);            // middle across the front
    ctx.color(leather); seg(-0.024, y + 0.002, 0.06, -0.016, y + 0.019, 0.085); // tips on the left
  }
  // index finger straight along the frame above the trigger guard, three segments
  ctx.color(glove); seg(0.017, -0.03, 0.04, 0.03, -0.014, 0.09); ctx.color(seam); seg(0.017, -0.03, 0.037, 0.03, -0.014, 0.04);
  ctx.color(glove); seg(0.018, -0.029, 0.005, 0.029, -0.015, 0.037); ctx.color(leather); seg(0.019, -0.028, -0.012, 0.028, -0.016, 0.005);
  // thumb over the left of the receiver
  ctx.color(glove); seg(-0.034, -0.012, 0.09, -0.021, 0.012, 0.14); seg(-0.033, -0.008, 0.06, -0.022, 0.01, 0.09);
  ctx.color(leather); seg(-0.032, -0.006, 0.048, -0.023, 0.008, 0.06);
  // cuffs with velcro tabs
  ctx.color("#2a2921"); seg(-0.032, -0.135, 0.155, 0.036, -0.018, 0.19);
  ctx.color("#1e1d18"); seg(0.036, -0.11, 0.16, 0.04, -0.06, 0.185);
  // multicam sleeves back to the elbows, a shoulder-pocket flap on the right
  camo(ctx, -0.035, -0.15, 0.18, 0.05, -0.03, 0.42, rnd);
  camo(ctx, 0.01, -0.28, 0.38, 0.14, -0.12, 0.64, rnd);
  ctx.color("#585638"); seg(0.14, -0.25, 0.42, 0.146, -0.16, 0.52);
  ctx.color("#3f3e2a"); seg(0.146, -0.18, 0.43, 0.15, -0.16, 0.51);
}
