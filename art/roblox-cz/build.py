# art/roblox-cz/build.py: the blocky CONFLICT ZONE fighter (jacket, pants, gloves, balaclava, goggles) and his gear ур.4/5/6 + the raid pack,
# every piece on the blocky spetsnaz rig (creator 2026-12-05 «создашь бронь шлем, рюкзаки под новые модели в конфликт зоне»)
exec(open("/workspace/art/roblox-cz/head.py").read())
OUT = "/workspace/art/roblox-cz/"
M.update(jacket=mat("jacket", (74,78,58)), jacketD=mat("jacketD", (56,60,44)), pants=mat("pants", (48,50,46)), glove=mat("glove", (18,18,19), rough=0.6),
  skin=mat("skin", (176,132,102), rough=0.7), gogframe=mat("gogframe", (120,104,72), rough=0.6), amber=mat("amber", (200,120,30), rough=0.08, emit=(60,30,5), es=0.2),
  smoke=mat("smoke", (22,24,26), rough=0.05), navy=mat("navy", (32,38,62), rough=0.45), olive4=mat("olive4", (70,74,56)), oliveD=mat("oliveD", (48,52,38)),
  green5=mat("green5", (58,74,48), rough=0.55), grey5=mat("grey5", (88,90,92), rough=0.6), greyD=mat("greyD", (52,54,56)), sand=mat("sand", (112,100,72), rough=0.78),
  sandD=mat("sandD", (70,64,48), rough=0.82), visor=mat("visor", (40,62,44), rough=0.04, emit=(6,12,8), es=0.3), bagc=mat("bagc", (88,78,56)), bagD=mat("bagD", (62,54,40)),
  frame=mat("frame", (96,90,64)), roll=mat("roll", (60,72,50)))
GROUPS = {}; CUR = ["body"]
_finish = finish
def finish(*a, **k):
    ob = _finish(*a, **k); GROUPS.setdefault(CUR[0], []).append(ob); return ob
P_ = {1: Vector((AX, 0, SZ)), -1: Vector((-AX, 0, SZ))}
def droop(ob, sx, deg=16):
    R = Matrix.Rotation(math.radians(deg * sx), 4, "Y"); P = P_[sx]
    for v in ob.data.vertices: v.co = P + (R @ (v.co - P))
def armbox(name, s, sx, a, b, grow, material, bone, bevel=0.03, seg=3):
    hw, hd = U * 0.39, TD; lo, hi = (min(a*sx, b*sx), max(a*sx, b*sx))
    ob = box(name, (lo, -hd - grow, SZ + 0.14 - 2*hw - grow), (hi, hd + grow, SZ + 0.14 + grow), material, bone, bevel, seg=seg); droop(ob, sx); return ob
X0, X1, X2, X3 = TW + 0.004, AX + 0.31, AX + 0.50, AX + 0.62
hz = 1.40; HR = 0.165
# ================= BODY =================
CUR[0] = "body"
box("torso", (-TW, -TD, LEG_TOP + 0.06), (TW, TD, TORSO_TOP), "jacket", spine, 0.03)
box("zip", (-0.012, -TD - 0.006, LEG_TOP + 0.08), (0.012, -TD + 0.002, TORSO_TOP - 0.02), "jacketD", spine, 0.003)
for sx in (-1, 1):
    box("chest_pocket", (sx*0.17 - 0.08, -TD - 0.02, 1.0), (sx*0.17 + 0.08, -TD + 0.002, 1.14), "jacketD", "Spine", 0.008)
    box("pocket_flap", (sx*0.17 - 0.085, -TD - 0.028, 1.12), (sx*0.17 + 0.085, -TD + 0.002, 1.16), "jacket", "Spine", 0.006)
box("belt", (-TW - 0.006, -TD - 0.006, LEG_TOP - 0.01), (TW + 0.006, TD + 0.006, LEG_TOP + 0.07), "black", "Hips", 0.02)
box("buckle", (-0.045, -TD - 0.02, LEG_TOP + 0.0), (0.045, -TD - 0.004, LEG_TOP + 0.06), "metal", "Hips", 0.005)
for s, sx in (("Left", 1), ("Right", -1)):
    armbox(s+"_upper", s, sx, X0, X1, 0, "jacket", s+"Arm")
    armbox(s+"_fore", s, sx, X1, X2, 0, "jacket", s+"ForeArm")
    armbox(s+"_cuff", s, sx, X2, X3 + 0.01, 0.008, "glove", s+"Hand", 0.035)
    xa, xb = (0.002, U - 0.002) if sx > 0 else (-U + 0.002, -0.002)
    box(s+"_thigh", (xa, -TD, 0.33), (xb, TD, LEG_TOP + 0.04), "pants", s+"UpLeg", 0.03, seamless=("z-",))
    box(s+"_shin", (xa, -TD, 0.11), (xb, TD, 0.33), "pants", s+"Leg", 0.03, seamless=("z-", "z+"))
    box(s+"_boot", (xa - 0.004, -TD - 0.004, 0.0), (xb + 0.004, TD + 0.004, 0.115), "boot", s+"Foot", 0.03, seamless=("z+",))
    ox = xb if sx > 0 else xa
    box(s+"_cargo", (min(ox, ox + 0.045*sx), -0.085, 0.36), (max(ox, ox + 0.045*sx), 0.075, 0.53), "jacketD", s+"UpLeg", 0.01)
    box(s+"_cargoflap", (min(ox, ox + 0.05*sx), -0.09, 0.5), (max(ox, ox + 0.05*sx), 0.08, 0.545), "pants", s+"UpLeg", 0.006)
    box(s+"_knee", (xa + 0.04, -TD - 0.014, 0.26), (xb - 0.04, -TD + 0.004, 0.38), "black", s+"Leg", 0.012)
    armbox(s+"_cuffband", s, sx, X2 - 0.04, X2 + 0.005, 0.01, "jacketD", s+"ForeArm", 0.01)
cyl("head", (0, 0, hz), Z, HR, 0.3, "headcore", "Head", 32, 0.07, 5)
cyl("collar", (0, 0, TORSO_TOP + 0.02), Z, 0.13, 0.06, "jacketD", "neck", 24, 0.012)
box("eyeslit", (-0.1, -HR - 0.004, hz - 0.005), (0.1, -HR + 0.02, hz + 0.065), "skin", "Head", 0.012)
for ex in (-0.045, 0.045): box("eye", (ex - 0.014, -HR - 0.009, hz + 0.012), (ex + 0.014, -HR, hz + 0.05), "black", "Head", 0.005)
CUR[0] = "gog"
cyl("gog_band", (0, 0.0, hz + 0.115), (0, 0.25, 1), HR + 0.008, 0.035, "gogframe", "Head", 32, 0.006)
box("gog_body", (-0.13, -HR - 0.05, hz + 0.095), (0.13, -HR + 0.03, hz + 0.18), "gogframe", "Head", 0.025)
box("gog_lens", (-0.115, -HR - 0.058, hz + 0.105), (0.115, -HR - 0.04, hz + 0.17), "amber", "Head", 0.015)
box("gog_buckle", (-0.03, HR - 0.005, hz + 0.1), (0.03, HR + 0.02, hz + 0.135), "metal", "Head", 0.004)
CUR[0] = "body"
# ================= ур.4 =================
CUR[0] = "a4h"
sphere("a4_dome", (0, 0.01, hz + 0.07), (0.198, 0.208, 0.172), "navy", "Head", keep=lambda c: c.z > -0.25, seg=32)
cyl("a4_rim", (0, 0.01, hz + 0.045), Z, 0.2, 0.035, "navy", "Head", 32, 0.01)
for ex in (-1, 1): cyl("a4_ear", (ex * 0.2, 0.0, hz - 0.01), X, 0.06, 0.035, "black", "Head", 20, 0.01)
box("a4_gogband", (-0.2, -0.2, hz + 0.1), (0.2, 0.12, hz + 0.135), "black", "Head", 0.01)
for ex in (-0.065, 0.065):
    cyl("a4_gog", (ex, -0.215, hz + 0.12), (0, -1, 0.3), 0.048, 0.035, "black", "Head", 22, 0.008)
    cyl("a4_lens", (ex, -0.234, hz + 0.126), (0, -1, 0.3), 0.038, 0.006, "smoke", "Head", 22)
CUR[0] = "a4v"
box("a4_panel", (-0.25, -TD - 0.05, 0.82), (0.25, -TD + 0.01, 1.13), "olive4", spine, 0.014)
for px in (-0.15, 0.0, 0.15):
    box("a4_mag", (px - 0.06, -TD - 0.12, 0.84), (px + 0.06, -TD - 0.045, 1.02), "oliveD", "Spine01", 0.01)
    box("a4_magflap", (px - 0.062, -TD - 0.126, 0.98), (px + 0.062, -TD - 0.043, 1.03), "olive4", "Spine01", 0.006)
for sx in (-1, 1): box("a4_strap", (sx*0.17 - 0.045, -TD - 0.03, 1.1), (sx*0.17 + 0.045, TD + 0.02, TORSO_TOP + 0.02), "olive4", "Spine", 0.01)
box("a4_band", (-TW - 0.01, -TD - 0.01, 0.82), (TW + 0.01, TD + 0.01, 0.9), "olive4", spine, 0.01)
CUR[0] = "a4b"
box("a4b_body", (-0.19, TD + 0.008, 0.8), (0.19, TD + 0.15, 1.16), "olive4", "Spine", 0.03)
box("a4b_flap", (-0.195, TD + 0.0, 1.1), (0.195, TD + 0.16, 1.18), "oliveD", "Spine", 0.02)
box("a4b_pocket", (-0.13, TD + 0.145, 0.84), (0.13, TD + 0.2, 1.02), "oliveD", "Spine", 0.015)
for sx in (-1, 1): box("a4b_strap", (sx*0.15 - 0.03, -TD - 0.015, 0.86), (sx*0.15 + 0.03, TD + 0.02, TORSO_TOP + 0.015), "black", "Spine", 0.008)
# ================= ур.5 =================
CUR[0] = "a5h"
sphere("a5_dome", (0, 0.01, hz + 0.075), (0.205, 0.215, 0.178), "green5", "Head", keep=lambda c: c.z > -0.22, seg=32)
cyl("a5_rim", (0, 0.01, hz + 0.055), Z, 0.207, 0.03, "green5", "Head", 32, 0.008)
for ex in (-1, 1): box("a5_rail", (ex*0.205 - 0.018, -0.12, hz + 0.05), (ex*0.205 + 0.018, 0.12, hz + 0.09), "black", "Head", 0.006)
box("a5_mount", (-0.04, -0.235, hz + 0.12), (0.04, -0.19, hz + 0.19), "black", "Head", 0.008)
for tx in (-0.045, 0.045):
    cyl("a5_tube", (tx, -0.23, hz + 0.24), (0, -0.25, 1), 0.03, 0.1, "black", "Head", 20, 0.006)
    cyl("a5_tlens", (tx, -0.218, hz + 0.29), (0, -0.25, 1), 0.024, 0.005, "nvglens", "Head", 18)
box("a5_battery", (-0.06, 0.18, hz + 0.08), (0.06, 0.235, hz + 0.16), "black", "Head", 0.01)
CUR[0] = "a5v"
box("a5_front", (-0.26, -TD - 0.07, 0.8), (0.26, -TD + 0.01, 1.2), "grey5", spine, 0.02)
box("a5_back", (-0.26, TD - 0.01, 0.8), (0.26, TD + 0.07, 1.2), "grey5", spine, 0.02)
box("a5_cumm", (-TW - 0.02, -TD - 0.02, 0.8), (TW + 0.02, TD + 0.02, 0.94), "greyD", spine, 0.015)
for px in (-0.17, -0.06, 0.06, 0.17):
    box("a5_pouch", (px - 0.05, -TD - 0.135, 0.83), (px + 0.05, -TD - 0.065, 1.0), "greyD", "Spine01", 0.01)
box("a5_collar", (-0.22, -TD - 0.06, 1.17), (0.22, TD + 0.06, TORSO_TOP + 0.05), "greyD", "Spine", 0.03)
for s, sx in (("Left", 1), ("Right", -1)):
    armbox(s+"_pad5", s, sx, X0 - 0.02, X0 + 0.22, 0.035, "grey5", s+"Arm", 0.04, 4)
CUR[0] = "a5b"
box("a5b_body", (-0.22, TD + 0.03, 0.72), (0.22, TD + 0.23, 1.4), "frame", "Spine", 0.035)
box("a5b_lid", (-0.225, TD + 0.02, 1.34), (0.225, TD + 0.245, 1.43), "bagD", "Spine", 0.03)
for px in (-1, 1):
    box("a5b_bar", (px*0.24 - 0.015, TD + 0.01, 0.68), (px*0.24 + 0.015, TD + 0.04, 1.46), "black", "Spine", 0.006)
    box("a5b_side", (px*0.22 - (0.0 if px > 0 else 0.06), TD + 0.07, 0.8), (px*0.22 + (0.06 if px > 0 else 0.0), TD + 0.2, 1.05), "bagD", "Spine", 0.015)
box("a5b_pocket", (-0.15, TD + 0.225, 0.8), (0.15, TD + 0.29, 1.1), "bagD", "Spine", 0.02)
cyl("a5b_roll", (0, TD + 0.13, 1.5), X, 0.075, 0.5, "roll", "Spine", 24, 0.02)
for px in (-0.17, 0.17): cyl("a5b_rollstrap", (px, TD + 0.13, 1.5), X, 0.079, 0.025, "black", "Spine", 24)
for sx in (-1, 1): box("a5b_strap", (sx*0.15 - 0.035, -TD - 0.02, 0.8), (sx*0.15 + 0.035, TD + 0.04, TORSO_TOP + 0.02), "black", "Spine", 0.008)
# ================= ур.6 =================
# ТЯЖЁЛЫЙ ШТУРМОВОЙ КОМПЛЕКТ (creator 2026-12-05 «переделай 6 уровня бронь, выглядит как скафандр астронавта»):
# no full suit, no bubble: an Altyn-style angular helmet with a flat slit visor, a thick plate carrier with pouches,
# neck guard, pauldrons, groin flap, thigh plates and shin guards strapped OVER the jacket and pants, which still show
CUR[0] = "a6h"
sphere("a6_dome", (0, 0.01, hz + 0.06), (0.212, 0.222, 0.178), "sand", "Head", keep=lambda c: c.z > -0.12, seg=32)
cyl("a6_rim", (0, 0.01, hz + 0.04), Z, 0.214, 0.035, "sandD", "Head", 32, 0.008)
for ex in (-1, 1):
    box("a6_ear", (min(ex*0.185, ex*0.228), -0.11, hz - 0.1), (max(ex*0.185, ex*0.228), 0.11, hz + 0.06), "sand", "Head", 0.02)
    box("a6_earbolt", (min(ex*0.226, ex*0.236), -0.025, hz - 0.035), (max(ex*0.226, ex*0.236), 0.025, hz + 0.015), "metal", "Head", 0.004)
    cyl("a6_hinge", (ex * 0.222, -0.13, hz + 0.05), X, 0.03, 0.03, "sandD", "Head", 16, 0.006)
    box("a6_rail", (min(ex*0.2, ex*0.222), -0.06, hz + 0.08), (max(ex*0.2, ex*0.222), 0.13, hz + 0.11), "black", "Head", 0.005)
box("a6_visor", (-0.172, -0.262, hz - 0.095), (0.172, -0.212, hz + 0.08), "sand", "Head", 0.022)
box("a6_visorlip", (-0.176, -0.27, hz + 0.055), (0.176, -0.215, hz + 0.09), "sandD", "Head", 0.012)
box("a6_slit", (-0.13, -0.268, hz + 0.005), (0.13, -0.258, hz + 0.042), "smoke", "Head", 0.006)
box("a6_slitframe", (-0.138, -0.264, hz - 0.003), (0.138, -0.26, hz + 0.05), "black", "Head", 0.004)
box("a6_mount", (-0.035, -0.235, hz + 0.1), (0.035, -0.2, hz + 0.16), "black", "Head", 0.006)
box("a6_counter", (-0.07, 0.19, hz + 0.02), (0.07, 0.24, hz + 0.12), "sandD", "Head", 0.012)
box("a6_strap", (-0.005, -0.21, hz + 0.17), (0.005, 0.22, hz + 0.24), "sandD", "Head", 0.003)
CUR[0] = "a6"
# plate carrier: front and back plates, thick, over the jacket
box("a6_front", (-0.235, -TD - 0.085, 0.8), (0.235, -TD + 0.006, 1.22), "sand", spine, 0.03, seg=3)
box("a6_back", (-0.235, TD - 0.006, 0.8), (0.235, TD + 0.075, 1.22), "sand", spine, 0.03, seg=3)
box("a6_cumm", (-TW - 0.028, -TD - 0.03, 0.76), (TW + 0.028, TD + 0.03, 0.95), "sandD", spine, 0.02)
for sx in (-1, 1):
    box("a6_shstrap", (sx*0.15 - 0.055, -TD - 0.05, 1.18), (sx*0.15 + 0.055, TD + 0.045, TORSO_TOP + 0.035), "sandD", "Spine", 0.015)
    box("a6_sidebuckle", (min(sx*(TW+0.02), sx*(TW+0.04)), -0.05, 0.82), (max(sx*(TW+0.02), sx*(TW+0.04)), 0.05, 0.9), "black", "Spine01", 0.005)
    box("a6_radio", (min(sx*(TW+0.02), sx*(TW+0.085)), -0.07, 0.84), (max(sx*(TW+0.02), sx*(TW+0.085)), 0.06, 1.0), "sandD", "Spine01", 0.012) if sx < 0 else None
# neck guard: an upright collar plate on the carrier
box("a6_neck", (-0.16, -TD - 0.095, 1.2), (0.16, -TD - 0.02, TORSO_TOP + 0.075), "sand", "Spine", 0.025)
box("a6_neckback", (-0.18, TD - 0.01, 1.2), (0.18, TD + 0.08, TORSO_TOP + 0.09), "sand", "Spine", 0.025)
# front: three double mag pouches + admin panel + molle rows
box("a6_admin", (-0.15, -TD - 0.115, 1.06), (0.15, -TD - 0.08, 1.18), "sandD", spine, 0.01)
box("a6_patch", (-0.06, -TD - 0.12, 1.1), (0.06, -TD - 0.112, 1.15), "black", spine, 0.004)
for px in (-0.15, 0.0, 0.15):
    box("a6_mag", (px - 0.065, -TD - 0.165, 0.82), (px + 0.065, -TD - 0.08, 1.02), "sandD", "Spine01", 0.012)
    box("a6_magflap", (px - 0.068, -TD - 0.172, 0.97), (px + 0.068, -TD - 0.078, 1.035), "sand", "Spine01", 0.008)
    box("a6_magtab", (px - 0.015, -TD - 0.18, 0.95), (px + 0.015, -TD - 0.168, 1.0), "black", "Spine01", 0.003)
for zz in (0.83, 0.88): box("a6_molle", (-0.24, -TD - 0.091, zz), (0.24, -TD - 0.083, zz + 0.018), "sandD", spine, 0.003)
# groin flap
box("a6_groin", (-0.13, -TD - 0.055, 0.46), (0.13, -TD - 0.012, 0.77), "sand", "Hips", 0.025)
box("a6_groinedge", (-0.135, -TD - 0.06, 0.45), (0.135, -TD - 0.01, 0.49), "sandD", "Hips", 0.01)
for s, sx in (("Left", 1), ("Right", -1)):
    # pauldrons: two stacked plates on the upper arm, the sleeve shows below
    armbox(s+"_a6pad", s, sx, X0 - 0.03, X0 + 0.17, 0.05, "sand", s+"Arm", 0.04, 3)
    armbox(s+"_a6pad2", s, sx, X0 + 0.12, X0 + 0.24, 0.03, "sandD", s+"Arm", 0.03, 3)
    armbox(s+"_a6elb", s, sx, X1 - 0.03, X1 + 0.05, 0.022, "black", s+"ForeArm", 0.02, 3)
    xa, xb = (0.0, U) if sx > 0 else (-U, 0.0)
    # thigh plate on the front, two straps round the leg
    box(s+"_a6th", (xa + 0.02, -TD - 0.05, 0.38), (xb - 0.02, -TD + 0.004, LEG_TOP - 0.03), "sand", s+"UpLeg", 0.025)
    for zz in (0.42, 0.53): box(s+"_a6thstrap", (xa - 0.004, -TD - 0.01, zz), (xb + 0.004, TD + 0.008, zz + 0.03), "black", s+"UpLeg", 0.006)
    # knee cap + shin guard
    box(s+"_a6kn", (xa + 0.035, -TD - 0.075, 0.26), (xb - 0.035, -TD - 0.0, 0.39), "sandD", s+"Leg", 0.03)
    box(s+"_a6sh", (xa + 0.03, -TD - 0.045, 0.125), (xb - 0.03, -TD + 0.004, 0.27), "sand", s+"Leg", 0.02)
    box(s+"_a6shstrap", (xa - 0.004, -TD - 0.008, 0.17), (xb + 0.004, TD + 0.008, 0.195), "black", s+"Leg", 0.005)
# ================= raid pack ур.1–3, 6 =================
CUR[0] = "bag"
# БОЛЬШОЙ КАРКАСНЫЙ (creator 2026-12-05 «рюкзаки 6 уровня что-то маленькие»): frame pack over the head, rigid on Spine
B0 = TD + 0.035   # pack's back face, off the torso by the frame's depth
for px in (-1, 1):
    box("bag_frame", (px*0.235 - 0.018, TD + 0.0, 0.66), (px*0.235 + 0.018, B0 + 0.03, 1.66), "metal", "Spine", 0.008)
box("bag_frame_top", (-0.25, TD + 0.0, 1.63), (0.25, B0 + 0.03, 1.67), "metal", "Spine", 0.008)
box("bag_frame_low", (-0.25, TD + 0.0, 0.66), (0.25, B0 + 0.03, 0.70), "metal", "Spine", 0.008)
box("bag_body", (-0.22, B0, 0.72), (0.22, B0 + 0.30, 1.52), "bagc", "Spine", 0.05)
box("bag_lid", (-0.228, B0 - 0.005, 1.42), (0.228, B0 + 0.315, 1.58), "bagD", "Spine", 0.045)
box("bag_lidstrap", (-0.12, B0 + 0.30, 1.2), (-0.08, B0 + 0.325, 1.56), "black", "Spine", 0.006)
box("bag_lidstrap", (0.08, B0 + 0.30, 1.2), (0.12, B0 + 0.325, 1.56), "black", "Spine", 0.006)
box("bag_pocket", (-0.17, B0 + 0.29, 0.78), (0.17, B0 + 0.38, 1.12), "bagD", "Spine", 0.03)
box("bag_pocket2", (-0.15, B0 + 0.37, 0.82), (0.15, B0 + 0.40, 0.92), "black", "Spine", 0.008)
for px in (-1, 1):
    x0 = px*0.22; x1 = px*0.31
    box("bag_side", (min(x0, x1), B0 + 0.05, 0.78), (max(x0, x1), B0 + 0.25, 1.12), "bagD", "Spine", 0.025)
    box("bag_side_hi", (min(x0, x1), B0 + 0.07, 1.16), (max(x0, x1), B0 + 0.23, 1.36), "bagD", "Spine", 0.02)
    box("bag_comp", (min(x0, x1) - 0.005, B0 + 0.0, 1.0), (max(x0, x1) + 0.005, B0 + 0.30, 1.03), "black", "Spine", 0.005)
cyl("bag_roll", (0, B0 + 0.15, 1.68), (1, 0, 0), 0.11, 0.56, "oliveD", "Spine", 24, 0.02)
for px in (-0.2, 0.2): cyl("bag_rollstrap", (px, B0 + 0.15, 1.68), (1, 0, 0), 0.118, 0.035, "black", "Spine", 24, 0.004)
box("bag_hipbelt", (-0.26, TD - 0.06, 0.66), (0.26, B0 + 0.06, 0.74), "black", "Spine", 0.015)
for sx in (-1, 1):
    box("bag_strap", (sx*0.15 - 0.035, -TD - 0.018, 0.84), (sx*0.15 + 0.035, TD + 0.03, TORSO_TOP + 0.02), "black", "Spine", 0.01)
    box("bag_strappad", (sx*0.15 - 0.04, -TD - 0.03, 1.0), (sx*0.15 + 0.04, -TD - 0.005, 1.2), "bagD", "Spine", 0.012)
box("bag_sternum", (-0.15, -TD - 0.035, 1.08), (0.15, -TD - 0.02, 1.11), "black", "Spine", 0.005)
# ---- export each group with the rig
TR = {}
for g, obs in GROUPS.items():
    bpy.ops.object.select_all(action="DESELECT"); arm.select_set(True)
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(filepath=OUT + f"cz-{g}.glb", use_selection=True, export_apply=True, export_animations=False)
    TR[g] = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs)
print("TRIS", TR)
# ---- ВИДЫ (creator 2026-12-01): КОБРА: yellow lines on the trim; СТАЛЬНОЙ ФРОНТ: dark navy all over, the gear's shapes still read
def lum(m):
    c = m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value; return 0.3*c[0] + 0.59*c[1] + 0.11*c[2]
VCACHE = {}
def variant(m, v):
    k = (m.name, v)
    if k in VCACHE: return VCACHE[k]
    n = m.copy(); n.name = m.name + "_" + v; b = n.node_tree.nodes["Principled BSDF"]
    if v == "steel" and m.name not in ("visor", "smoke", "nvglens", "amber"):
        L = lum(m) ** (1/2.2); t = 0.35 + 0.9 * L
        b.inputs["Base Color"].default_value = ((14/255*t)**2.2*3, (22/255*t)**2.2*3, (48/255*t)**2.2*3, 1); b.inputs["Metallic"].default_value = 0.35; b.inputs["Roughness"].default_value = 0.45
    # КОБРА заметнее (creator 2026-12-05 «стиль кобра сделай более заметнее»): black snake body, every trim, strap, pouch and lid in bright yellow
    if v == "cobra" and m.name in ("olive4", "green5", "grey5", "sand", "bagc", "navy"):
        b.inputs["Base Color"].default_value = ((22/255)**2.2, (22/255)**2.2, (24/255)**2.2, 1); b.inputs["Roughness"].default_value = 0.4; b.inputs["Metallic"].default_value = 0.2
    if v == "cobra" and m.name in ("oliveD", "greyD", "sandD", "bagD", "black", "jacketD", "frame", "roll"):
        y = ((250/255)**2.2, (196/255)**2.2, (12/255)**2.2, 1)
        b.inputs["Base Color"].default_value = y; b.inputs["Roughness"].default_value = 0.35
        b.inputs["Emission Color"].default_value = y; b.inputs["Emission Strength"].default_value = 0.35
    VCACHE[k] = n; return n
for g, obs in GROUPS.items():
    if g in ("body", "gog"): continue
    for v in ("cobra", "steel"):
        keep = {o.name: [s_.material for s_ in o.material_slots] for o in obs}
        for o in obs:
            for s_ in o.material_slots: s_.material = variant(s_.material, v)
        bpy.ops.object.select_all(action="DESELECT"); arm.select_set(True)
        for o in obs: o.select_set(True)
        bpy.ops.export_scene.gltf(filepath=OUT + f"cz-{g}-{v}.glb", use_selection=True, export_apply=True, export_animations=False)
        for o in obs:
            for s_, m_ in zip(o.material_slots, keep[o.name]): s_.material = m_
print("VARIANTS done")
