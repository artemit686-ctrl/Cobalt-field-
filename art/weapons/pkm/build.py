# ПКМ for Cobalt Field, hero detail. Blender: +Y = muzzle (glTF -Z), +Z up, +X right; origin = grip top behind the trigger.
# Body: stamped receiver with rivets and side rails, feed cover with hinge, latch and leaf rear sight, feed tray, fluted heavy barrel,
# carry handle on its clamp, gas tube + gas block below, folded bipod, tall front sight, slotted flash hider, skeleton plum-wood stock.
# Mag group: green 100-round box hung on the right (as the old build, FP rig keeps its grab point), brass belt rising into the feed tray.
# Frame kept: rear notch (0, .174, .1), front post (0, .69, .111), muzzle (0, .783, .042), length -.44 .. .783.
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "lib"))
exec(open(os.path.join(HERE, "..", "lib", "hero.py")).read())
BZ = 0.042; W = 0.046; HX = W / 2
JACKET = COPPER
# ---------- receiver: stamped box, side rails, rivets, ejection port (left), feed opening (right)
side("receiver", rr(-0.13, -0.013, 0.262, 0.058, 0.003), W, STEEL, bev=0.0013)
for s in (-1, 1):
    side("side_rail", [(-0.12, 0.04), (0.24, 0.04), (0.24, 0.046), (-0.12, 0.046)], 0.003, STEEL, x=s * (HX + 0.0012), bev=0.0007)
    side("flange_lo", [(-0.126, -0.01), (0.258, -0.01), (0.258, -0.005), (-0.126, -0.005)], 0.0012, STEEL, x=s * (HX + 0.0004), bev=0.0004)
    side("stamp_panel", rr(-0.1, -0.002, 0.04, 0.03, 0.004), 0.001, STEEL, x=s * (HX + 0.0003), bev=0.0003)
    for y in (-0.12, -0.06, 0.0, 0.06, 0.12, 0.18, 0.235): rivet((s * (HX + 0.0006), y, 0.034), s, 0.0021)
    for y, z in ((-0.115, 0.0), (0.05, 0.0), (0.245, 0.0), (0.245, 0.02)): rivet((s * (HX + 0.0006), y, z), s, 0.0024)
side("rear_plate", rr(-0.138, -0.016, -0.128, 0.062, 0.003), W + 0.004, DARK, bev=0.001)
side("front_trunnion", rr(0.258, -0.012, 0.292, 0.066, 0.004), W + 0.004, STEEL, bev=0.0015)
for s in (-1, 1): cyl("trunnion_pin", (s * (HX + 0.0025), 0.275, 0.008), 0.003, 0.003, DARK, 'x', 12, 0.0003)
box("eject_port", (-HX - 0.0002, 0.075, 0.02), (0.0008, 0.06, 0.018), HOLE, bev=0)
side("eject_cover", rr(0.042, 0.026, 0.108, 0.036, 0.002), 0.002, DARK, x=-HX - 0.0012, bev=0.0004)
box("feed_port", (HX + 0.0002, 0.065, 0.032), (0.0008, 0.085, 0.022), HOLE, bev=0)
side("feed_tray", [(0.02, 0.018), (0.11, 0.018), (0.11, 0.022), (0.02, 0.022)], 0.012, DARK, x=HX + 0.005, bev=0.0006)
side("feed_guide", [(0.03, 0.022), (0.1, 0.022), (0.1, 0.036), (0.03, 0.03)], 0.002, DARK, x=HX + 0.011, bev=0.0004)
side("belt_mount", rr(0.112, -0.016, 0.148, -0.004, 0.002), 0.006, DARK, x=HX + 0.003, bev=0.0006)
box("ch_slot", (HX + 0.0002, 0.11, 0.004), (0.0008, 0.11, 0.006), HOLE, bev=0)
side("ch_stem", [(0.144, 0.0), (0.156, 0.0), (0.156, 0.008), (0.144, 0.008)], 0.014, DARK, x=HX + 0.007, bev=0.0006)
lathe("ch_knob", [(0, 0), (0.005, 0.001), (0.0068, 0.004), (0.0068, 0.012), (0.0052, 0.0155), (0, 0.0165)], DARK, 14, (HX + 0.012, 0.15, 0.004), 'x', 0, 1)
# ---------- feed cover: crowned stamping, dimples, front hinge, rear latch, leaf rear sight
def cov(g=0.0): return [(-HX - g, 0.056), (HX + g, 0.056)] + [((HX + g) * math.cos(a), 0.064 + (0.019 + g) * math.sin(a) * (0.75 + 0.25 * math.sin(a))) for a in np.linspace(0, math.pi, 17)]
front("feed_cover", cov(), -0.07, 0.14, STEEL, bev=0.0009)
for i in range(6): front("cover_rib", [(p[0] * 0.6, p[1] + 0.0006) for p in cov()[2:]], -0.045 + i * 0.026, -0.045 + i * 0.026 + 0.004, STEEL, bev=0.0004)
for s in (-1, 1):
    for y in (-0.05, 0.02, 0.1): rivet((s * (HX + 0.0005), y, 0.062), s, 0.0018, DARK)
cyl("cover_hinge", (0, 0.142, 0.062), 0.0062, W + 0.006, DARK, 'x', 16, 0.0005)
for s in (-1, 1): cyl("hinge_head", (s * (HX + 0.0035), 0.142, 0.062), 0.0072, 0.002, EDGE, 'x', 16, 0.0003)
side("cover_latch", [(-0.084, 0.056), (-0.068, 0.056), (-0.068, 0.084), (-0.078, 0.086), (-0.086, 0.078)], 0.026, DARK, bev=0.0008)
for s in (-1, 1): side("latch_tab", [(-0.088, 0.06), (-0.078, 0.06), (-0.078, 0.078), (-0.088, 0.074)], 0.006, DARK, x=s * 0.016, bev=0.0005)
for k in range(4): box("latch_grip", (0, -0.0875, 0.064 + k * 0.004), (0.022, 0.0012, 0.0015), EDGE, bev=0)
side("rs_base", rr(0.15, 0.06, 0.212, 0.076, 0.003), 0.036, STEEL, bev=0.0009)
for s in (-1, 1): side("rs_wall", [(0.158, 0.074), (0.21, 0.074), (0.21, 0.084), (0.17, 0.087)], 0.003, STEEL, x=s * 0.0155, bev=0.0005)
side("rs_leaf", [(0.168, 0.081), (0.218, 0.078), (0.218, 0.082), (0.168, 0.087)], 0.022, DARK, bev=0.0004)
for k in range(6): box("rs_mark", (0.0112, 0.18 + k * 0.006, 0.084 - k * 0.0006), (0.0003, 0.001, 0.0008), EDGE, bev=0)
box("rs_slider", (0, 0.19, 0.083), (0.03, 0.009, 0.0075), STEEL, bev=0.0006)
for s in (-1, 1): cyl("rs_button", (s * 0.016, 0.19, 0.083), 0.0028, 0.003, DARK, 'x', 10, 0.0003)
side("rs_notch", [(0.1715, 0.082), (0.1765, 0.082), (0.1765, 0.1), (0.1715, 0.1)], 0.02, DARK, bev=0.0004,
     cuts=[K_front([(-0.002, 0.094), (0.002, 0.094), (0.003, 0.102), (-0.003, 0.102)], 0.16, 0.19)])
cyl("rs_wheel", (0.019, 0.205, 0.08), 0.005, 0.004, DARK, 'x', 14, 0.0003)
# ---------- trigger group, safety, guard, plum pistol grip
side("trig_housing", rr(-0.09, -0.026, 0.08, -0.01, 0.003), 0.03, STEEL, bev=0.001)
side("trigger_guard", strip([(0.074, -0.024), (0.072, -0.04), (0.064, -0.052), (0.05, -0.057), (0.0, -0.057), (-0.012, -0.052), (-0.018, -0.042), (-0.019, -0.026)], 0.0034), 0.012, STEEL, bev=0.0006)
side("trigger", [(0.024, -0.024), (0.03, -0.024), (0.0295, -0.034), (0.026, -0.043), (0.019, -0.05), (0.016, -0.048), (0.021, -0.041), (0.024, -0.032)], 0.0058, DARK, bev=0.0006)
side("safety", [(-0.016, -0.019), (0.01, -0.024), (0.012, -0.018), (-0.014, -0.012)], 0.0025, DARK, x=-0.0165, bev=0.0005)
cyl("safety_hub", (-0.0165, -0.014, -0.017), 0.0055, 0.003, DARK, 'x', 16, 0.0004)
for s in (-1, 1):
    for y in (-0.07, 0.06): pin((s * 0.0152, y, -0.018), s, 0.0018)
grip_p = [(0.004, -0.024), (-0.036, -0.024), (-0.045, -0.05), (-0.062, -0.11), (-0.068, -0.126), (-0.064, -0.133), (-0.034, -0.134), (-0.029, -0.126), (-0.024, -0.102), (-0.018, -0.082), (-0.012, -0.066), (-0.013, -0.052), (-0.005, -0.04), (0.001, -0.032)]
side("grip", grip_p, 0.033, WOOD, bev=0.006, seg=3, angle=20)
for s in (-1, 1):
    for k in range(6):
        y0 = -0.034 + k * 0.005
        side("grip_check", [(y0, -0.04), (y0 + 0.002, -0.04), (y0 + 0.002 - 0.024, -0.116), (y0 - 0.024, -0.116)], 0.0012, WOOD, x=s * 0.0163, bev=0.0004)
    screw((s * 0.0168, -0.036, -0.07), s, 0.0028)
side("grip_cap", [(-0.066, -0.129), (-0.033, -0.13), (-0.034, -0.137), (-0.064, -0.136)], 0.025, DARK, bev=0.001)
# ---------- skeleton stock: neck, top comb, lower strut, hollow, butt with plate and shoulder flap
stk = [(-0.128, 0.05), (-0.2, 0.052), (-0.33, 0.05), (-0.4, 0.052), (-0.425, 0.054), (-0.425, -0.1), (-0.405, -0.104), (-0.33, -0.084), (-0.22, -0.05), (-0.15, -0.032), (-0.128, -0.026)]
hol = [(-0.182, 0.034), (-0.33, 0.034), (-0.392, 0.034), (-0.4, 0.024), (-0.4, -0.074), (-0.388, -0.082), (-0.33, -0.064), (-0.22, -0.032), (-0.186, -0.018), (-0.176, 0.0)]
side("stock", stk, 0.038, WOOD, bev=0.0055, seg=3, angle=22, cuts=[K_side(hol, 0.06)])
side("stock_tang", rr(-0.17, -0.02, -0.126, 0.05, 0.003), 0.042, DARK, bev=0.001)
for s in (-1, 1):
    screw((s * 0.0212, -0.15, 0.03), s, 0.0028); screw((s * 0.0212, -0.15, -0.008), s, 0.0028)
side("butt_plate", [(-0.425, 0.056), (-0.437, 0.056), (-0.44, 0.048), (-0.44, -0.096), (-0.436, -0.103), (-0.425, -0.102)], 0.042, DARK, bev=0.0015)
for k in range(10): box("plate_rib", (0, -0.4404, -0.088 + k * 0.012), (0.034, 0.0012, 0.003), EDGE, bev=0)
side("shoulder_flap", [(-0.441, 0.006), (-0.446, 0.006), (-0.446, 0.05), (-0.441, 0.05)], 0.038, DARK, bev=0.001)
cyl("flap_hinge", (0, -0.444, 0.05), 0.0035, 0.042, DARK, 'x', 12, 0.0003)
side("trap_lid", rr(-0.418, 0.051, -0.402, 0.056, 0.002), 0.03, DARK, bev=0.0005)
torus("sling_swivel_r", (0, -0.33, -0.088), 0.007, 0.0014, DARK, 'x', 14, 6)
for y, z in ((-0.432, 0.035), (-0.432, -0.08)): cyl("butt_screw", (0, y - 0.0085, z), 0.004, 0.002, EDGE, 'y', 12, 0.0003)
# ---------- fluted heavy barrel, quick-change lock, carry handle
lathe("barrel", [(0, 0.29), (0.0165, 0.29), (0.0165, 0.33), (0.014, 0.336), (0.0128, 0.4), (0.0125, 0.7), (0, 0.7)], STEEL, 28, (0, 0, BZ), 'y', 0.0005)
for k in range(4):
    a = k * math.pi / 2 + math.pi / 8
    box("barrel_flute", (0.0127 * math.cos(a), 0.52, BZ + 0.0127 * math.sin(a)), (0.0022, 0.32, 0.0022), STEEL, bev=0.0004)
for k in range(4):
    a = k * math.pi / 2 + math.pi / 4
    rod("flute_fin", (0.0128 * math.cos(a), 0.36, BZ + 0.0128 * math.sin(a)), (0.0128 * math.cos(a), 0.68, BZ + 0.0128 * math.sin(a)), 0.0016, STEEL, 6)
lathe("barrel_lock", [(0, 0), (0.019, 0), (0.0198, 0.002), (0.0198, 0.012), (0.019, 0.014), (0, 0.014)], DARK, 28, (0, 0.281, BZ), 'y', 0, 1)
side("lock_lever", [(0.27, 0.05), (0.3, 0.05), (0.31, 0.062), (0.27, 0.06)], 0.012, DARK, x=0.016, bev=0.0006)
tube("handle_clamp", (0, 0.34, BZ), 0.0185, 0.0128, 0.024, DARK, 'y', 26)
for s in (-1, 1): box("clamp_ear", (-0.02, 0.34 + s * 0.008, BZ), (0.012, 0.004, 0.014), DARK, bev=0.0006)
cyl("handle_pivot", (-0.027, 0.34, BZ), 0.0052, 0.032, EDGE, 'y', 12, 0.0004)
plan("handle_arm", strip([(-0.026, 0.348), (-0.044, 0.33), (-0.054, 0.306)], 0.008), BZ - 0.006, BZ + 0.006, DARK, bev=0.0012)
lathe("handle_grip", [(0, 0.17), (0.009, 0.17), (0.0125, 0.176), (0.0125, 0.296), (0.009, 0.302), (0, 0.302)], WOOD, 18, (-0.056, 0, BZ), 'y', 0.0, 1)
for i in range(6): torus("handle_groove", (-0.056, 0.192 + i * 0.019, BZ), 0.0124, 0.0012, WOOD, 'y', 18, 5)
cyl("handle_cap", (-0.056, 0.168, BZ), 0.0095, 0.004, DARK, 'y', 16, 0.0004)
# ---------- gas tube, wooden handguard, gas block with regulator
lathe("gas_tube", [(0, 0.262), (0.0108, 0.262), (0.0108, 0.6), (0, 0.6)], STEEL, 20, (0, 0, 0.012), 'y', 0.0004)
for i in range(3): box("gt_vent", (0.0105, 0.47 + i * 0.03, 0.012), (0.0012, 0.01, 0.004), HOLE, bev=0)
hg = [(0.0172 * math.cos(a), 0.012 + 0.0172 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 18, endpoint=False)]
front("handguard", hg, 0.298, 0.426, WOOD, bev=0.003, seg=2, angle=25)
for i in range(7):
    for s in (-1, 1): side("hg_rib", rr(0.308 + i * 0.016, 0.0, 0.314 + i * 0.016, 0.024, 0.002), 0.003, WOOD, x=s * 0.0172, bev=0.0008)
tube("hg_ferrule_r", (0, 0.296, 0.012), 0.0184, 0.0108, 0.006, DARK, 'y', 20)
tube("hg_ferrule_f", (0, 0.429, 0.012), 0.0184, 0.0108, 0.008, DARK, 'y', 20)
side("gas_block", [(0.586, -0.006), (0.626, -0.006), (0.628, 0.02), (0.626, 0.058), (0.614, 0.062), (0.598, 0.062), (0.586, 0.05)], 0.032, STEEL, bev=0.0014, angle=25)
lathe("gas_reg", [(0, 0), (0.0078, 0), (0.008, 0.007), (0.0066, 0.013), (0, 0.013)], DARK, 16, (0.016, 0.604, 0.012), 'x', 0, 1)
for k in range(4): box("reg_notch", (0.0292, 0.598 + k * 0.004, 0.012), (0.0008, 0.0014, 0.012), HOLE, bev=0)
pin((-0.016, 0.612, 0.04), -1, 0.0032)
# ---------- folded bipod under the gas tube
side("bipod_yoke", rr(0.57, -0.014, 0.6, 0.0, 0.003), 0.03, DARK, bev=0.0008)
cyl("bipod_hinge", (0, 0.585, -0.008), 0.0042, 0.036, EDGE, 'x', 12, 0.0004)
for s in (-1, 1):
    rod("bipod_leg", (s * 0.011, 0.58, -0.012), (s * 0.011, 0.42, -0.013), 0.0055, DARK, 12)
    rod("bipod_leg_lo", (s * 0.011, 0.46, -0.013), (s * 0.011, 0.362, -0.014), 0.0045, STEEL, 12)
    for k in range(3): torus("leg_ring", (s * 0.011, 0.4 + k * 0.006, -0.014), 0.0047, 0.0008, DARK, 'y', 12, 4)
    side("bipod_foot", [(0.348, -0.022), (0.366, -0.022), (0.37, -0.012), (0.352, -0.008)], 0.012, DARK, x=s * 0.011, bev=0.0008)
    box("bipod_lock", (s * 0.011, 0.52, -0.012), (0.01, 0.012, 0.013), DARK, bev=0.0008)
side("bipod_clip", rr(0.385, -0.012, 0.393, 0.0, 0.002), 0.034, DARK, bev=0.0005)
torus("sling_swivel_f", (-0.019, 0.6, 0.0), 0.0065, 0.0013, DARK, 'x', 14, 6)
# ---------- front sight: barrel band, tall base, protective ears, post; flash hider with five slots
lathe("fs_band", [(0, 0), (0.0175, 0), (0.0182, 0.004), (0.0182, 0.026), (0.0175, 0.03), (0, 0.03)], DARK, 24, (0, 0.67, BZ), 'y', 0, 1)
side("fs_base", [(0.676, 0.056), (0.698, 0.056), (0.7, 0.084), (0.68, 0.088)], 0.016, DARK, bev=0.0012)
for s in (-1, 1): side("fs_ear", [(0.68, 0.082), (0.7, 0.082), (0.7, 0.1)] + arc(0.69, 0.1, 0.01, 0, 90, 5) + [(0.68, 0.11)], 0.0032, DARK, x=s * 0.0105, bev=0.0004)
lathe("fs_post", [(0, 0.111), (0.0012, 0.1105), (0.0021, 0.106), (0.0021, 0.086), (0, 0.086)], DARK, 10, (0, 0.69, 0), 'z')
cyl("fs_drum", (0, 0.69, 0.09), 0.0058, 0.008, DARK, 'z', 16, 0.0004)
slots = []
for k in range(5):
    a = k * 72 + 36; ca, sa = math.cos(a * D2R), math.sin(a * D2R)
    slots.append(K_box((0, 0, 0), (0.004, 0.05, 0.012), M=T(0.0145 * ca, 0.757, BZ + 0.0145 * sa) @ R('Y', -(a - 90))))
lathe("flash_hider", [(0.0094, 0.71), (0.0145, 0.71), (0.0145, 0.779), (0.0138, 0.783), (0.0094, 0.783)], DARK, 30, (0, 0, BZ), 'y', 0.0003, 1, closed=True, cuts=slots)
lathe("hider_collar", [(0, 0.7), (0.0155, 0.7), (0.0158, 0.702), (0.0158, 0.709), (0.0155, 0.711), (0, 0.711)], STEEL, 28, (0, 0, BZ), 'y', 0, 1)
cyl("bore", (0, 0.712, BZ), 0.0094, 0.0006, HOLE, 'y', 20, 0)
# ---------- MAG: green 100-round box on the right, ribs, lid, latch, bail, stencil; belt rising into the feed tray
group("mag")
MY, MX = 0.13, 0.046
box("box_body", (MX, MY, -0.095), (0.068, 0.148, 0.126), GREEN, bev=0.003, seg=2)
for s in (-1, 1):
    for i in range(3): box("box_rib", (MX + s * 0.0345, MY, -0.06 - i * 0.03), (0.003, 0.13, 0.008), GREEN, bev=0.0012)
for i in range(2): box("box_rib_e", (MX, MY + (i * 2 - 1) * 0.0745, -0.098), (0.05, 0.003, 0.1), GREEN, bev=0.0012)
box("box_seam", (MX, MY, -0.157), (0.07, 0.15, 0.004), GREEN, bev=0.001)
box("box_lid", (MX, MY - 0.008, -0.029), (0.072, 0.132, 0.008), GREEN, bev=0.0018)
cyl("lid_hinge", (MX, MY - 0.075, -0.031), 0.004, 0.07, DARK, 'x', 12, 0.0003)
box("lid_latch", (MX, MY + 0.077, -0.036), (0.02, 0.006, 0.02), DARK, bev=0.0008)
box("box_mouth", (MX + 0.012, MY + 0.06, -0.026), (0.03, 0.022, 0.01), DARK, bev=0.0008)
box("box_mount", (0.016, MY - 0.005, -0.026), (0.012, 0.04, 0.012), DARK, bev=0.0008)
for s in (-1, 1): rod("bail", (MX + 0.0365, MY + s * 0.045, -0.05), (MX + 0.044, MY + s * 0.04, -0.075), 0.0018, DARK, 8)
rod("bail_bar", (MX + 0.044, MY - 0.04, -0.075), (MX + 0.044, MY + 0.04, -0.075), 0.0022, DARK, 8)
box("box_stencil", (MX + 0.0345, MY + 0.02, -0.12), (0.0008, 0.05, 0.012), mat("stencil", (0.55, 0.52, 0.4), 0, 0.8), bev=0)
for s in (-1, 1):
    for y in (-0.06, 0.06): rivet((MX + s * 0.0345, MY + y, -0.04), s, 0.0016, DARK)
def cartridge(x, z, y0):
    prof = [(0, y0 - 0.0016), (0.0072, y0 - 0.0016), (0.0072, y0), (0.0058, y0 + 0.0008), (0.0062, y0 + 0.0024), (0.0062, y0 + 0.043), (0.0044, y0 + 0.049), (0.0043, y0 + 0.055)]
    lathe("case", prof + [(0, y0 + 0.055)], BRASS, 12, (x, 0, z), 'y')
    lathe("bullet", [(0, y0 + 0.055), (0.0041, y0 + 0.055), (0.0041, y0 + 0.064), (0.003, y0 + 0.074), (0.0008, y0 + 0.082), (0, y0 + 0.083)], JACKET, 12, (x, 0, z), 'y')
    lathe("link", [(0.0063, y0 + 0.012), (0.0072, y0 + 0.012), (0.0072, y0 + 0.026), (0.0063, y0 + 0.026)], DARK, 12, (x, 0, z), 'y', closed=True)
belt = [(0.068, -0.03), (0.066, -0.017), (0.061, -0.004), (0.054, 0.008), (0.046, 0.019), (0.037, 0.028), (0.028, 0.034)]
for i, (x, z) in enumerate(belt):
    cartridge(x, z, MY - 0.085 + 0.003 * i)
    if i: rod("link_tab", (belt[i - 1][0], MY - 0.06, belt[i - 1][1]), (x, MY - 0.06, z), 0.0018, DARK, 6)
info = finish_gun("pkm", "/workspace/wpn/out", {"id": "pkm", "name": "ПКМ", "kind": "lmg"}, (0, 0.17, -0.02), 1.32,
                  close=((0.26, 0.3, 0.12), (0.0, 0.12, 0.02)))
g = lambda x, y, z: [x, z, -y]
info.update({"rearSight": g(0, 0.174, 0.1), "frontSight": g(0, 0.69, 0.111), "muzzle": g(0, 0.783, BZ), "support": g(0, 0.36, -0.006), "length": 1.215})
json.dump(info, open(os.path.join(HERE, "info.json"), "w"), ensure_ascii=False)
