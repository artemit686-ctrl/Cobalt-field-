# M249 SAW for Cobalt Field. Blender: +Y = muzzle (glTF -Z), +Z up, +X right; origin = grip top behind the trigger (pkm's frame).
# Body: stamped receiver w/ rivets, top feed cover with picatinny + rear sight drum, tubular buttstock w/ buffer cap,
# polymer pistol grip, heat shield, folding carry handle, gas tube, folded bipod, front sight tower, birdcage hider.
# Mag group: 200-round polymer box under the left side, belt rising into the left feed tray.
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "lib"))
exec(open(os.path.join(HERE, "..", "lib", "hero.py")).read())
BZ = 0.036; W = 0.05; HX = W / 2
TAN = mat("polymer_tan", (0.22, 0.18, 0.12), 0.0, 0.7)
# receiver
side("receiver", rr(-0.12, -0.016, 0.24, 0.054, 0.003), W, STEEL, bev=0.0014)
for s in (-1, 1):
    side("rail_side", [(-0.11, 0.036), (0.23, 0.036), (0.23, 0.042), (-0.11, 0.042)], 0.003, STEEL, x=s * (HX + 0.0012), bev=0.0006)
    for y in (-0.1, -0.04, 0.02, 0.08, 0.14, 0.2): rivet((s * (HX + 0.0006), y, 0.026), s, 0.002)
    for y in (-0.1, 0.22): rivet((s * (HX + 0.0006), y, -0.006), s, 0.0024)
    side("stamp", rr(-0.08, -0.008, 0.0, 0.016, 0.004), 0.001, STEEL, x=s * (HX + 0.0003), bev=0.0003)
box("eject_port", (HX + 0.0002, 0.06, 0.006), (0.0008, 0.07, 0.02), HOLE, bev=0)
side("eject_cover", rr(0.02, 0.016, 0.1, 0.026, 0.002), 0.002, DARK, x=HX + 0.0012, bev=0.0004)
box("feed_port", (-HX - 0.0002, 0.06, 0.016), (0.0008, 0.07, 0.024), HOLE, bev=0)
side("feed_tray", [(0.02, 0.004), (0.1, 0.004), (0.1, 0.008), (0.02, 0.008)], 0.016, DARK, x=-HX - 0.007, bev=0.0006)
# charging handle on the right
box("ch_slot", (HX + 0.0002, 0.17, 0.016), (0.0008, 0.1, 0.006), HOLE, bev=0)
side("ch_stem", [(0.19, 0.012), (0.2, 0.012), (0.2, 0.02), (0.19, 0.02)], 0.016, DARK, x=HX + 0.008, bev=0.0006)
lathe("ch_knob", [(0, 0), (0.005, 0.001), (0.007, 0.004), (0.007, 0.013), (0.005, 0.016), (0, 0.017)], DARK, 14, (HX + 0.014, 0.195, 0.016), 'x', 0, 1)
# feed cover + rail
def cov(g=0.0): return [(-HX - g, 0.052), (HX + g, 0.052)] + [((HX + g) * math.cos(a), 0.058 + (0.014 + g) * math.sin(a)) for a in np.linspace(0, math.pi, 15)]
front("feed_cover", cov(), -0.06, 0.15, STEEL, bev=0.0009)
box("top_rail", (0, 0.05, 0.078), (0.022, 0.18, 0.008), DARK, bev=0.0006)
for k in range(15): box("rail_slot", (0, -0.035 + k * 0.012, 0.0825), (0.023, 0.004, 0.0022), HOLE, bev=0)
side("cover_latch", [(-0.072, 0.052), (-0.056, 0.052), (-0.056, 0.074), (-0.072, 0.07)], 0.03, DARK, bev=0.0008)
cyl("cover_hinge", (0, 0.152, 0.058), 0.0058, W + 0.004, DARK, 'x', 16, 0.0005)
# rear sight drum
side("rs_base", rr(-0.055, 0.052, -0.02, 0.068, 0.003), 0.034, STEEL, bev=0.0008)
side("rs_leaf", [(-0.045, 0.068), (-0.035, 0.068), (-0.035, 0.094), (-0.045, 0.094)], 0.022, DARK, bev=0.0005,
     cuts=[K_front(circ(0, 0.086, 0.0022, 10), -0.06, -0.02)])
cyl("rs_drum", (0.019, -0.038, 0.074), 0.007, 0.006, DARK, 'x', 16, 0.0004)
# trigger group + grip
side("trig_housing", rr(-0.07, -0.03, 0.07, -0.012, 0.003), 0.03, POLY, bev=0.001)
side("trigger_guard", strip([(0.064, -0.028), (0.062, -0.046), (0.05, -0.058), (0.0, -0.058), (-0.014, -0.05), (-0.018, -0.03)], 0.0036), 0.014, POLY, bev=0.0006)
side("trigger", [(0.024, -0.028), (0.03, -0.028), (0.029, -0.038), (0.024, -0.047), (0.018, -0.05), (0.016, -0.047), (0.021, -0.04)], 0.006, DARK, bev=0.0006)
side("safety", rr(-0.03, -0.024, -0.012, -0.016, 0.002), 0.036, DARK, bev=0.0006)
grip_p = [(0.004, -0.03), (-0.034, -0.03), (-0.044, -0.055), (-0.06, -0.12), (-0.064, -0.134), (-0.058, -0.14), (-0.032, -0.14), (-0.026, -0.13), (-0.02, -0.1), (-0.012, -0.07), (-0.004, -0.045)]
side("grip", grip_p, 0.032, POLY, bev=0.005, seg=3, angle=20)
for s in (-1, 1):
    for k in range(8):
        y0 = -0.03 + k * 0.004
        side("grip_tex", [(y0, -0.05), (y0 + 0.0018, -0.05), (y0 + 0.0018 - 0.022, -0.12), (y0 - 0.022, -0.12)], 0.001, POLY, x=s * 0.016, bev=0.0003)
# tubular stock: buffer tube + polymer frame + butt pad
lathe("buffer_tube", [(0, -0.12), (0.016, -0.12), (0.016, -0.25), (0, -0.25)], DARK, 22, (0, 0, 0.026), 'y', 0.0005)
stk = [(-0.12, 0.05), (-0.34, 0.05), (-0.36, 0.044), (-0.36, -0.08), (-0.34, -0.086), (-0.22, -0.05), (-0.13, -0.02), (-0.12, -0.016)]
hol = [(-0.2, 0.004), (-0.32, 0.004), (-0.33, -0.004), (-0.33, -0.056), (-0.31, -0.064), (-0.22, -0.034)]
side("stock", stk, 0.04, POLY, bev=0.005, seg=3, angle=22, cuts=[K_side(hol, 0.06)])
side("butt_pad", [(-0.36, 0.052), (-0.372, 0.05), (-0.374, -0.082), (-0.362, -0.09)], 0.044, mat("rubber", (0.015, 0.015, 0.015), 0.0, 0.9), bev=0.002)
for k in range(9): box("pad_rib", (0, -0.3745, -0.074 + k * 0.014), (0.036, 0.0012, 0.004), HOLE, bev=0)
for s in (-1, 1): screw((s * 0.021, -0.14, 0.02), s, 0.0028)
torus("sling_loop_r", (0, -0.3, -0.07), 0.008, 0.0016, DARK, 'x', 14, 6)
# barrel, heat shield, carry handle
lathe("barrel", [(0, 0.24), (0.016, 0.24), (0.016, 0.28), (0.012, 0.286), (0.011, 0.68), (0, 0.68)], STEEL, 26, (0, 0, BZ), 'y', 0.0005)
lathe("barrel_lock", [(0, 0), (0.019, 0), (0.0198, 0.003), (0.0198, 0.014), (0.019, 0.016), (0, 0.016)], DARK, 26, (0, 0.24, BZ), 'y', 0, 1)
hs = [(0.019 * math.cos(a), BZ + 0.019 * math.sin(a)) for a in np.linspace(-0.2, math.pi + 0.2, 14)]
front("heat_shield", strip(hs, 0.0016), 0.3, 0.47, DARK, bev=0.0005)
for i in range(6): box("hs_vent", (0, 0.315 + i * 0.026, BZ + 0.0195), (0.012, 0.012, 0.002), HOLE, bev=0)
box("handle_base", (0, 0.27, BZ + 0.018), (0.02, 0.024, 0.012), DARK, bev=0.0008)
cyl("handle_pivot", (0, 0.27, BZ + 0.024), 0.0045, 0.03, EDGE, 'x', 12, 0.0004)
plan("handle_arm", strip([(0.0, 0.27), (-0.02, 0.29), (-0.032, 0.33)], 0.008), BZ + 0.02, BZ + 0.03, DARK, bev=0.001)
lathe("handle_grip", [(0, 0.33), (0.008, 0.33), (0.011, 0.336), (0.011, 0.43), (0.008, 0.436), (0, 0.436)], POLY, 16, (-0.034, 0, BZ + 0.026), 'y', 0, 1)
for i in range(5): torus("handle_groove", (-0.034, 0.35 + i * 0.018, BZ + 0.026), 0.011, 0.001, POLY, 'y', 16, 5)
# gas tube, handguard, gas block
lathe("gas_tube", [(0, 0.24), (0.011, 0.24), (0.011, 0.56), (0, 0.56)], STEEL, 20, (0, 0, 0.0), 'y', 0.0004)
hg = [(0.024 * math.cos(a), -0.002 + 0.02 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 18, endpoint=False)]
front("handguard", hg, 0.24, 0.4, TAN, bev=0.003, seg=2, angle=25)
for i in range(8):
    for s in (-1, 1): side("hg_rib", rr(0.25 + i * 0.018, -0.016, 0.258 + i * 0.018, 0.012, 0.002), 0.003, TAN, x=s * 0.0235, bev=0.0008)
side("gas_block", [(0.54, -0.014), (0.58, -0.014), (0.58, 0.05), (0.566, 0.054), (0.54, 0.05)], 0.03, STEEL, bev=0.0014)
lathe("gas_reg", [(0, 0), (0.008, 0), (0.008, 0.008), (0, 0.008)], DARK, 16, (0.015, 0.56, 0.0), 'x', 0, 1)
# bipod folded
side("bipod_yoke", rr(0.5, -0.026, 0.53, -0.012, 0.003), 0.03, DARK, bev=0.0008)
for s in (-1, 1):
    rod("bipod_leg", (s * 0.012, 0.51, -0.022), (s * 0.012, 0.34, -0.024), 0.0058, DARK, 12)
    rod("bipod_leg_lo", (s * 0.012, 0.38, -0.024), (s * 0.012, 0.28, -0.025), 0.0046, STEEL, 12)
    side("bipod_foot", [(0.27, -0.032), (0.288, -0.032), (0.29, -0.022), (0.272, -0.018)], 0.012, DARK, x=s * 0.012, bev=0.0008)
# front sight tower + birdcage
side("fs_base", [(0.6, BZ + 0.01), (0.624, BZ + 0.01), (0.624, 0.09), (0.604, 0.094)], 0.016, DARK, bev=0.001)
for s in (-1, 1): side("fs_ear", [(0.602, 0.088), (0.622, 0.088), (0.622, 0.104), (0.602, 0.104)], 0.003, DARK, x=s * 0.009, bev=0.0004)
lathe("fs_post", [(0, 0.104), (0.0012, 0.1035), (0.002, 0.1), (0.002, 0.088), (0, 0.088)], DARK, 10, (0, 0.612, 0), 'z')
lathe("fs_band", [(0, 0), (0.016, 0), (0.016, 0.026), (0, 0.026)], DARK, 22, (0, 0.6, BZ), 'y', 0, 1)
slots = []
for k in range(4):
    a = k * 90 + 45; ca, sa = math.cos(a * D2R), math.sin(a * D2R)
    slots.append(K_box((0, 0, 0), (0.004, 0.03, 0.012), M=T(0.013 * ca, 0.705, BZ + 0.013 * sa) @ R('Y', -(a - 90))))
lathe("flash_hider", [(0.008, 0.68), (0.013, 0.68), (0.013, 0.73), (0.008, 0.73)], DARK, 28, (0, 0, BZ), 'y', 0.0003, 1, closed=True, cuts=slots)
cyl("bore", (0, 0.731, BZ), 0.008, 0.0006, HOLE, 'y', 20, 0)
# MAG: 200-round polymer box under the left side, belt up into the feed tray
group("mag")
MY, MX = 0.07, -0.04
box("box_body", (MX, MY, -0.1), (0.064, 0.13, 0.12), TAN, bev=0.004, seg=2)
for s in (-1, 1):
    for i in range(3): box("box_rib", (MX + s * 0.0325, MY, -0.07 - i * 0.028), (0.003, 0.116, 0.007), TAN, bev=0.0012)
box("box_lid", (MX, MY, -0.038), (0.068, 0.134, 0.008), TAN, bev=0.0018)
box("box_window", (MX - 0.0325, MY + 0.03, -0.09), (0.0008, 0.04, 0.05), mat("window", (0.05, 0.05, 0.04), 0, 0.3), bev=0)
box("box_clip", (-0.026, MY, -0.03), (0.014, 0.05, 0.012), DARK, bev=0.0008)
box("box_stencil", (MX - 0.0325, MY - 0.03, -0.12), (0.0008, 0.04, 0.01), mat("stencil", (0.08, 0.08, 0.06), 0, 0.8), bev=0)
def cartridge(x, z, y0):
    lathe("case", [(0, y0 - 0.0012), (0.0048, y0 - 0.0012), (0.0048, y0), (0.004, y0 + 0.0008), (0.0048, y0 + 0.002), (0.0048, y0 + 0.036), (0.003, y0 + 0.041), (0.003, y0 + 0.045), (0, y0 + 0.045)], BRASS, 10, (x, 0, z), 'y')
    lathe("bullet", [(0, y0 + 0.045), (0.0029, y0 + 0.045), (0.0029, y0 + 0.052), (0.0006, y0 + 0.062), (0, y0 + 0.062)], COPPER, 10, (x, 0, z), 'y')
belt = [(-0.06, -0.034), (-0.056, -0.022), (-0.05, -0.01), (-0.042, 0.0), (-0.034, 0.008)]
for i, (x, z) in enumerate(belt):
    cartridge(x, z, MY - 0.04)
    if i: rod("link_tab", (belt[i - 1][0], MY - 0.02, belt[i - 1][1]), (x, MY - 0.02, z), 0.0016, DARK, 6)
info = finish_gun("m249", "/workspace/wpn/out", {"id": "m249", "name": "M249", "kind": "lmg"}, (0, 0.17, -0.02), 1.2,
                  close=((0.24, 0.3, 0.12), (0.0, 0.1, 0.02)))
g = lambda x, y, z: [x, z, -y]
info.update({"rearSight": g(0, -0.04, 0.09), "frontSight": g(0, 0.612, 0.104), "muzzle": g(0, 0.73, BZ), "support": g(0, 0.32, -0.006), "length": 1.1})
json.dump(info, open(os.path.join(HERE, "info.json"), "w"), ensure_ascii=False)
