# MG3 for Cobalt Field. Blender: +Y = muzzle (glTF -Z), +Z up, +X right; origin = grip top behind the trigger (pkm's frame).
# Body: long stamped receiver with feed cover + rear sight, perforated barrel jacket with the side barrel-change door,
# muzzle booster cone, folding AA front sight, bipod, polymer butt with recoil buffer, pistol grip. Mag group: 50-round drum + belt.
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "lib"))
exec(open(os.path.join(HERE, "..", "lib", "hero.py")).read())
BZ = 0.034; W = 0.044; HX = W / 2
side("receiver", rr(-0.13, -0.014, 0.17, 0.05, 0.003), W, STEEL, bev=0.0012)
for s in (-1, 1):
    side("rail", [(-0.12, 0.03), (0.16, 0.03), (0.16, 0.036), (-0.12, 0.036)], 0.003, STEEL, x=s * (HX + 0.0012), bev=0.0006)
    for y in (-0.1, -0.04, 0.02, 0.08, 0.14): rivet((s * (HX + 0.0006), y, 0.022), s, 0.0019)
    side("stamp", rr(-0.09, -0.006, -0.02, 0.014, 0.003), 0.001, STEEL, x=s * (HX + 0.0003), bev=0.0003)
box("eject_port", (0, 0.02, -0.0145), (0.024, 0.07, 0.001), HOLE, bev=0)
box("feed_port", (-HX - 0.0002, 0.04, 0.026), (0.0008, 0.06, 0.02), HOLE, bev=0)
side("ch_slot", rr(0.06, 0.006, 0.16, 0.014, 0.002), 0.002, HOLE, x=HX + 0.001, bev=0)
side("ch_handle", rr(0.14, 0.004, 0.156, 0.016, 0.003), 0.03, DARK, x=HX + 0.014, bev=0.001)
def cov(g=0.0): return [(-HX - g, 0.048), (HX + g, 0.048)] + [((HX + g) * math.cos(a), 0.054 + (0.012 + g) * math.sin(a)) for a in np.linspace(0, math.pi, 15)]
front("feed_cover", cov(), -0.05, 0.12, STEEL, bev=0.0009)
cyl("cover_hinge", (0, 0.122, 0.054), 0.005, W + 0.004, DARK, 'x', 14, 0.0004)
side("cover_latch", [(-0.064, 0.048), (-0.05, 0.048), (-0.05, 0.07), (-0.064, 0.066)], 0.028, DARK, bev=0.0008)
side("rs_base", rr(-0.12, 0.048, -0.08, 0.058, 0.002), 0.03, DARK, bev=0.0006)
side("rs_leaf", [(-0.104, 0.058), (-0.096, 0.058), (-0.096, 0.082), (-0.104, 0.082)], 0.018, DARK, bev=0.0004, cuts=[K_front([(-0.002, 0.074), (0.002, 0.074), (0.003, 0.084), (-0.003, 0.084)], -0.11, -0.09)])
# trigger + grip
side("trig_housing", rr(-0.07, -0.028, 0.06, -0.012, 0.003), 0.028, STEEL, bev=0.001)
side("trigger_guard", strip([(0.054, -0.026), (0.052, -0.044), (0.04, -0.056), (0.0, -0.056), (-0.014, -0.048), (-0.018, -0.028)], 0.0034), 0.012, STEEL, bev=0.0006)
side("trigger", [(0.022, -0.026), (0.028, -0.026), (0.027, -0.036), (0.022, -0.045), (0.016, -0.048), (0.014, -0.045), (0.019, -0.038)], 0.0058, DARK, bev=0.0006)
grip = [(0.004, -0.028), (-0.034, -0.028), (-0.044, -0.054), (-0.06, -0.12), (-0.064, -0.134), (-0.058, -0.14), (-0.032, -0.14), (-0.026, -0.13), (-0.02, -0.1), (-0.012, -0.07), (-0.004, -0.044)]
side("grip", grip, 0.032, POLY, bev=0.005, seg=3, angle=20)
# butt stock with buffer
stk = [(-0.13, 0.046), (-0.26, 0.044), (-0.4, 0.04), (-0.42, 0.036), (-0.42, -0.088), (-0.4, -0.094), (-0.28, -0.06), (-0.16, -0.024), (-0.13, -0.014)]
side("stock", stk, 0.04, POLY, bev=0.005, seg=3, angle=22)
lathe("buffer", [(0, -0.13), (0.015, -0.13), (0.015, -0.2), (0, -0.2)], DARK, 20, (0, 0, 0.018), 'y', 0.0004)
side("butt_plate", [(-0.42, 0.04), (-0.432, 0.038), (-0.434, -0.088), (-0.422, -0.096)], 0.044, mat("rubber", (0.015, 0.015, 0.015), 0, 0.9), bev=0.002)
for k in range(9): box("plate_rib", (0, -0.4345, -0.08 + k * 0.013), (0.036, 0.0012, 0.004), HOLE, bev=0)
# barrel jacket: perforated round holes + side door
jack_cuts = []
for i in range(9):
    for a in (0, 60, 120, 180, 240, 300):
        ca, sa = math.cos(a * D2R), math.sin(a * D2R)
        jack_cuts.append(K_cyl((0.022 * ca, 0.2 + i * 0.033, BZ + 0.022 * sa), 0.0055, 0.012, 'y', 10) if False else K_box((0, 0, 0), (0.009, 0.014, 0.01), M=T(0.022 * ca, 0.2 + i * 0.033, BZ + 0.022 * sa) @ R('Y', -a)))
lathe("jacket", [(0.019, 0.17), (0.024, 0.17), (0.024, 0.5), (0.019, 0.5)], STEEL, 28, (0, 0, 0), 'y', 0.0004, 1, closed=True, cuts=jack_cuts)
lathe("barrel", [(0, 0.17), (0.012, 0.17), (0.011, 0.56), (0, 0.56)], DARK, 20, (0, 0, BZ), 'y', 0.0003)
side("door", rr(0.2, BZ - 0.018, 0.4, BZ + 0.018, 0.003), 0.003, STEEL, x=HX + 0.002, bev=0.0006)
cyl("door_hinge", (HX + 0.003, 0.2, BZ - 0.018), 0.003, 0.006, DARK, 'y', 10, 0.0003)
lathe("booster", [(0.012, 0.5), (0.026, 0.5), (0.026, 0.52), (0.021, 0.58), (0.014, 0.6), (0.012, 0.6)], DARK, 26, (0, 0, BZ), 'y', 0.0004, 1, closed=True)
cyl("bore", (0, 0.601, BZ), 0.012, 0.0006, HOLE, 'y', 20, 0)
side("fs_base", rr(0.47, BZ + 0.022, 0.49, BZ + 0.03, 0.002), 0.014, DARK, bev=0.0005)
lathe("fs_post", [(0, BZ + 0.054), (0.0012, BZ + 0.053), (0.002, BZ + 0.05), (0.002, BZ + 0.03), (0, BZ + 0.03)], DARK, 10, (0, 0.48, 0), 'z')
side("aa_sight", strip([(0.44, BZ + 0.026), (0.44, BZ + 0.06), (0.47, BZ + 0.06)], 0.003), 0.03, DARK, bev=0.0004)
side("bipod_yoke", rr(0.46, BZ - 0.032, 0.49, BZ - 0.02, 0.003), 0.03, DARK, bev=0.0008)
for s in (-1, 1):
    rod("bipod_leg", (s * 0.012, 0.47, BZ - 0.03), (s * 0.012, 0.28, BZ - 0.034), 0.0055, DARK, 12)
    side("bipod_foot", [(0.27, BZ - 0.042), (0.29, BZ - 0.042), (0.292, BZ - 0.032), (0.272, BZ - 0.028)], 0.012, DARK, x=s * 0.012, bev=0.0008)
torus("sling_f", (-0.026, 0.42, BZ), 0.007, 0.0014, DARK, 'x', 14, 6); torus("sling_r", (0, -0.36, -0.08), 0.008, 0.0016, DARK, 'x', 14, 6)
# MAG: 50-round drum on the left, belt into the feed
group("mag")
cyl("drum", (-0.062, 0.04, -0.01), 0.048, 0.05, mat("drum_olive", (0.07, 0.08, 0.05), 0.4, 0.6), 'x', 28, 0.002)
for s in (-1, 1): torus("drum_rib", (-0.062 + s * 0.02, 0.04, -0.01), 0.048, 0.0015, DARK, 'x', 28, 6)
box("drum_clip", (-0.03, 0.04, 0.02), (0.016, 0.04, 0.014), DARK, bev=0.0008)
for i in range(4):
    x = -0.04 + i * 0.006; z = 0.012 + i * 0.006
    lathe("case", [(0, -0.02), (0.0058, -0.02), (0.0058, 0.03), (0.004, 0.036), (0, 0.036)], BRASS, 10, (x, 0.04, z), 'y')
info = finish_gun("mg3", "/workspace/wpn/out", {"id": "mg3", "name": "MG3", "kind": "lmg"}, (0, 0.1, -0.02), 1.3, close=((0.24, 0.3, 0.12), (0.0, 0.05, 0.02)))
g = lambda x, y, z: [x, z, -y]
info.update({"rearSight": g(0, -0.1, 0.082), "frontSight": g(0, 0.48, BZ + 0.054), "muzzle": g(0, 0.6, BZ), "support": g(0, 0.3, -0.006), "length": 1.03})
json.dump(info, open(os.path.join(HERE, "info.json"), "w"), ensure_ascii=False)
