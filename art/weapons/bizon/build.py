# ПП-19 «Бизон» for Cobalt Field, hero detail. Blender: +Y = muzzle (glTF -Z), +Z up, +X right; origin = top of the pistol grip.
# Body: AK-derived stamped receiver, ribbed dust cover, leaf rear sight on the front trunnion, exposed barrel, front sight block with the
# magazine catch bracket, short muzzle nut, AKS-style skeleton stock folded out. Mag group: the 64-round helical magazine under the barrel.
# Frame kept from the old build: rear sight notch (0, .15, .073), muzzle (0, .395, .035), length -.378 .. .395.
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "lib"))
exec(open(os.path.join(HERE, "..", "lib", "hero.py")).read())
BZ = 0.035
# ---------- receiver: stamped sheet, flanges, trunnions, rivets
side("receiver", rr(-0.108, -0.004, 0.122, 0.041, 0.003), 0.040, STEEL, bev=0.0012)
for s in (-1, 1):
    side("flange_lo", [(-0.104, 0.0), (0.118, 0.0), (0.118, 0.004), (-0.104, 0.004)], 0.0012, STEEL, x=s * 0.0204, bev=0.0004)
    side("stamp_rail", [(-0.06, 0.017), (0.1, 0.017), (0.1, 0.0195), (-0.06, 0.0195)], 0.0010, STEEL, x=s * 0.0203, bev=0.0003)
side("rear_trunnion", rr(-0.108, -0.004, -0.086, 0.04, 0.002), 0.0412, DARK, bev=0.0008)
side("front_trunnion", rr(0.118, -0.006, 0.176, 0.047, 0.004), 0.0405, STEEL, bev=0.0015)
for s in (-1, 1):
    for y, z in ((-0.1, 0.008), (-0.094, 0.03), (0.128, 0.004), (0.142, 0.03), (0.158, 0.004), (0.168, 0.03)): rivet((s * 0.0206, y, z), s)
    for y, z in ((0.024, 0.009), (-0.004, 0.012), (-0.062, 0.016)): pin((s * 0.0203, y, z), s)
sweep("pin_spring", [(-0.0214, -0.064, 0.016), (-0.0216, -0.03, 0.014), (-0.0216, -0.004, 0.012), (-0.0215, 0.01, 0.008), (-0.0214, 0.024, 0.009)], 0.0007, EDGE, 5)
# ---------- dust cover with its ribs and the rear latch button
def cover_prof(g=0.0): return [(-0.0212 - g, 0.038), (0.0212 + g, 0.038)] + [((0.0212 + g) * math.cos(a), 0.046 + (0.010 + g) * math.sin(a)) for a in np.linspace(0, math.pi, 13)]
front("dust_cover", cover_prof(), -0.112, 0.118, STEEL, bev=0.0008)
for i in range(7): front("cover_rib", cover_prof(0.0009), -0.094 + i * 0.0135, -0.094 + i * 0.0135 + 0.0045, STEEL, bev=0.0005)
cyl("cover_button", (0, -0.115, 0.045), 0.004, 0.009, DARK, 'y', 14)
box("cover_spring_cap", (0, -0.113, 0.034), (0.012, 0.008, 0.008), DARK, bev=0.0008)
# right side: ejection port, bolt carrier and its handle, the long AK selector
box("eject_port", (0.0203, 0.056, 0.034), (0.0008, 0.058, 0.012), HOLE, bev=0)
box("carrier", (0.0186, 0.052, 0.034), (0.003, 0.054, 0.010), EDGE, bev=0.0004)
side("ch_stem", [(0.098, 0.04), (0.108, 0.04), (0.108, 0.048), (0.098, 0.048)], 0.012, DARK, x=0.026, bev=0.0006)
lathe("ch_knob", [(0, 0), (0.0045, 0.0008), (0.0062, 0.004), (0.0062, 0.009), (0.0048, 0.0125), (0, 0.0135)], DARK, 14, (0.031, 0.104, 0.0445), 'x', 0.0, 1)
side("selector", [(-0.096, 0.024), (-0.09, 0.021), (0.022, 0.026), (0.033, 0.022), (0.038, 0.028), (0.033, 0.036), (0.022, 0.037), (-0.09, 0.039), (-0.097, 0.034)], 0.0024, DARK, x=0.0218, bev=0.0006)
cyl("selector_hub", (0.0222, -0.09, 0.03), 0.0068, 0.003, DARK, 'x', 18, 0.0006)
for k in range(3): box("selector_grip", (0.0234, 0.03 + k * 0.0025, 0.03), (0.0008, 0.0011, 0.009), EDGE, bev=0)
box("selector_stop", (0.0205, 0.012, 0.018), (0.0015, 0.004, 0.006), DARK, bev=0.0003)
# ---------- trigger group: stamped guard, curved trigger, slanted AK grip
side("trigger_guard", strip([(0.074, -0.002), (0.072, -0.02), (0.064, -0.032), (0.05, -0.037), (0.0, -0.037), (-0.014, -0.032), (-0.02, -0.022), (-0.021, -0.006)], 0.0032), 0.011, STEEL, bev=0.0006)
rivet((0.0055, 0.07, -0.012), 1, 0.0016); rivet((-0.0055, 0.07, -0.012), -1, 0.0016)
side("trigger", [(0.024, -0.002), (0.030, -0.002), (0.0295, -0.012), (0.026, -0.021), (0.019, -0.028), (0.016, -0.026), (0.021, -0.019), (0.024, -0.010)], 0.0055, DARK, bev=0.0006)
grip_p = [(0.004, -0.001), (-0.032, -0.001), (-0.04, -0.03), (-0.056, -0.088), (-0.063, -0.104), (-0.06, -0.11), (-0.032, -0.111), (-0.027, -0.104), (-0.022, -0.08), (-0.017, -0.06), (-0.011, -0.044), (-0.012, -0.03), (-0.005, -0.016), (0.001, -0.008)]
side("grip", grip_p, 0.030, POLY, bev=0.0055, seg=3, angle=20)
for s in (-1, 1):
    for k in range(4):
        y0 = -0.03 + k * 0.0055
        side("grip_rib", [(y0, -0.014), (y0 + 0.0024, -0.014), (y0 + 0.0024 - 0.024, -0.094), (y0 - 0.024, -0.094)], 0.0014, POLY, x=s * 0.0148, bev=0.0005)
side("grip_cap", [(-0.062, -0.106), (-0.03, -0.107), (-0.031, -0.114), (-0.06, -0.113)], 0.022, DARK, bev=0.001)
screw((0, -0.046, -0.1138), 1, 0.003)
# ---------- leaf rear sight on the front trunnion: base, leaf, slider, notch at (0, .15, .073)
side("rs_base", rr(0.132, 0.045, 0.176, 0.058, 0.002), 0.03, STEEL, bev=0.0008)
for s in (-1, 1): side("rs_wall", [(0.14, 0.055), (0.176, 0.055), (0.176, 0.063), (0.15, 0.064)], 0.003, STEEL, x=s * 0.0125, bev=0.0005)
side("rs_leaf", [(0.146, 0.0605), (0.19, 0.058), (0.19, 0.0615), (0.146, 0.0655)], 0.017, DARK, bev=0.0004)
for k in range(5): box("rs_mark", (0.0086, 0.155 + k * 0.007, 0.0635 - k * 0.0006), (0.0003, 0.0011, 0.0008), EDGE, bev=0)
box("rs_slider", (0, 0.165, 0.0625), (0.023, 0.008, 0.006), STEEL, bev=0.0006)
for s in (-1, 1): cyl("rs_button", (s * 0.0125, 0.165, 0.0625), 0.0025, 0.003, DARK, 'x', 10, 0.0003)
side("rs_notch", [(0.1475, 0.062), (0.1525, 0.062), (0.1525, 0.0735), (0.1475, 0.0735)], 0.016, DARK, bev=0.0004,
     cuts=[K_front([(-0.0018, 0.068), (0.0018, 0.068), (0.0028, 0.075), (-0.0028, 0.075)], 0.14, 0.16)])
# ---------- barrel, front sight block with the mag catch bracket, muzzle nut
lathe("barrel", [(0, 0.17), (0.0115, 0.17), (0.0115, 0.19), (0.0092, 0.196), (0.0088, 0.3), (0.0085, 0.372), (0, 0.372)], STEEL, 22, (0, 0, BZ), 'y', 0.0005)
tube("barrel_nut", (0, 0.183, BZ), 0.0128, 0.0105, 0.012, DARK, 'y', 22)
fsb = [(0.338, 0.0), (0.37, 0.0), (0.372, 0.03), (0.37, 0.05), (0.338, 0.05), (0.336, 0.03)]
side("fs_block", fsb, 0.022, STEEL, bev=0.0012, cuts=[K_box((0, 0.354, 0.012), (0.03, 0.016, 0.01))])
for s in (-1, 1):
    side("fs_ear", [(0.346, 0.048), (0.366, 0.048), (0.366, 0.066)] + arc(0.356, 0.066, 0.01, 0, 90, 5) + [(0.346, 0.074)], 0.0025, STEEL, x=s * 0.0085, bev=0.0004)
    rivet((s * 0.011, 0.344, 0.035), s, 0.0018); rivet((s * 0.011, 0.364, 0.02), s, 0.0018)
lathe("fs_post", [(0, 0.073), (0.0012, 0.0725), (0.0018, 0.068), (0.0018, 0.05), (0, 0.05)], DARK, 10, (0, 0.357, 0), 'z')
cyl("fs_drum", (0, 0.357, 0.052), 0.0045, 0.006, DARK, 'z', 16, 0.0004)
torus("sling_swivel_f", (-0.0135, 0.354, 0.012), 0.0055, 0.0011, DARK, 'x', 14, 6)
lathe("muzzle_nut", [(0, 0.37), (0.0102, 0.37), (0.0116, 0.3725), (0.0116, 0.391), (0.0104, 0.395), (0.0044, 0.395), (0.0044, 0.384), (0, 0.384)], DARK, 24, (0, 0, BZ), 'y', 0.0003)
for k in range(8): box("nut_knurl", (0.0116 * math.cos(k * math.pi / 4), 0.3815, BZ + 0.0116 * math.sin(k * math.pi / 4)), (0.0016, 0.014, 0.0016), DARK, bev=0, M=None)
cyl("bore", (0, 0.3842, BZ), 0.0043, 0.0004, HOLE, 'y', 16, 0)
# ---------- stock: hinge block, two stamped struts, butt plate (folded out)
side("hinge_block", rr(-0.126, -0.004, -0.106, 0.043, 0.003), 0.044, DARK, bev=0.0012)
cyl("hinge_barrel", (-0.024, -0.12, 0.02), 0.0055, 0.046, STEEL, 'z', 16, 0.0006)
cyl("hinge_cap", (-0.024, -0.12, 0.044), 0.0065, 0.003, DARK, 'z', 16, 0.0005)
cyl("lock_button", (0.0225, -0.118, 0.02), 0.0042, 0.005, EDGE, 'x', 14, 0.0005)
side("strut_top", strip([(-0.124, 0.033), (-0.24, 0.03), (-0.362, 0.027)], 0.012), 0.014, STEEL, bev=0.0012,
     cuts=[K_side(strip([(-0.14, 0.033), (-0.24, 0.03), (-0.35, 0.0275)], 0.006), 0.01, 0.0)])
side("strut_bot", strip([(-0.124, 0.004), (-0.2, -0.018), (-0.362, -0.052)], 0.010), 0.013, STEEL, bev=0.0012)
side("strut_web", strip([(-0.15, 0.03), (-0.16, -0.002)], 0.007), 0.011, STEEL, bev=0.001)
butt = [(-0.356, -0.074), (-0.371, -0.077), (-0.378, -0.068), (-0.378, 0.034), (-0.372, 0.043), (-0.358, 0.042), (-0.352, 0.028), (-0.352, -0.062)]
side("butt", butt, 0.034, STEEL, bev=0.003, seg=3, angle=25, cuts=[K_side(rr(-0.374, -0.04, -0.364, 0.008, 0.004), 0.05)])
for k in range(9): box("butt_rib", (0, -0.3784, -0.062 + k * 0.011), (0.03, 0.0012, 0.0028), DARK, bev=0.0004)
for s in (-1, 1):
    for y, z in ((-0.355, 0.028), (-0.355, -0.05), (-0.13, 0.034), (-0.13, 0.004)): rivet((s * 0.0072 if y < -0.2 else s * 0.0222, y, z), s, 0.0019)
torus("sling_swivel_r", (-0.0175, -0.36, 0.03), 0.006, 0.0012, DARK, 'x', 14, 6)
# ---------- MAG: 64-round helical magazine under the barrel, feed tower at the back, catch lug at the front
group("mag")
MC = (0, 0, -0.02); R0 = 0.0262
prof = [(0, 0.092), (0.016, 0.0925), (0.023, 0.095), (0.0262, 0.1)]
for k in range(10):
    y = 0.115 + k * 0.0275; prof += [(R0, y - 0.004), (R0 - 0.0012, y - 0.0025), (R0 - 0.0012, y + 0.0025), (R0, y + 0.004)]
prof += [(R0, 0.374), (0.0272, 0.376), (0.0272, 0.383), (0.024, 0.387), (0.014, 0.389), (0, 0.389)]
lathe("helix_body", prof, POLY, 28, MC, 'y', 0.0)
H = [(R0 + 0.0007) * 1.0 for _ in range(1)]
pts = []
for i in range(121):
    t = i / 120; a = t * 2 * math.pi * 5.5 + 0.6; y = 0.108 + t * 0.258
    pts.append((math.cos(a) * (R0 + 0.0004), y, -0.02 + math.sin(a) * (R0 + 0.0004)))
sweep("helix_rib", pts, 0.0011, POLY, 5)
for s in (-1, 1): side("side_rib", [(0.11, -0.0228), (0.37, -0.0228), (0.37, -0.0172), (0.11, -0.0172)], 0.004, POLY, x=s * 0.0262, bev=0.001)
side("bottom_rib", [(0.1, -0.05), (0.375, -0.05), (0.375, -0.044), (0.1, -0.044)], 0.008, POLY, bev=0.0015)
side("feed_tower", rr(0.092, -0.008, 0.124, 0.006, 0.003), 0.03, POLY, bev=0.0015)
side("feed_lips", [(0.095, 0.004), (0.12, 0.004), (0.12, 0.009), (0.095, 0.009)], 0.026, DARK, bev=0.0006)
side("front_lug", [(0.36, -0.002), (0.376, -0.002), (0.376, 0.01), (0.364, 0.01)], 0.012, DARK, bev=0.0008)
cyl("lug_pin", (0, 0.369, 0.004), 0.002, 0.014, EDGE, 'x', 10, 0)
side("rear_latch", [(0.093, -0.034), (0.1, -0.034), (0.1, -0.022), (0.093, -0.022)], 0.02, DARK, bev=0.0006)
for s in (-1, 1): box("count_slot", (s * 0.0258, 0.25, -0.0335), (0.002, 0.18, 0.0024), HOLE, bev=0)
info = finish_gun("bizon", "/workspace/wpn/out", {"id": "bizon", "name": "ПП-19 «Бизон»", "kind": "smg"}, (0, 0.0, -0.01), 0.82,
                  close=((0.2, 0.26, 0.09), (0.0, 0.08, 0.02)))
g = lambda x, y, z: [x, z, -y]
info.update({"rearSight": g(0, 0.15, 0.073), "frontSight": g(0, 0.357, 0.073), "muzzle": g(0, 0.395, BZ)})
json.dump(info, open(os.path.join(HERE, "info.json"), "w"), ensure_ascii=False)
