# art/roblox-cz/lvl7.py: CONFLICT ZONE ур.7 — СВЕРХТЯЖЁЛЫЙ ДЖАГГЕРНАУТ (creator 2026-12-07 «сверхтяжёлой, сверхпрочной, сверхзащищенной», «не похожей на уровень 6 видом»)
# built to concept-lvl7-armor-3: polished worn chrome steel everywhere, tan ceramic plate grid on the chest, crested dome helmet with a chrome face plate and one slit,
# gorget, domed pauldrons over stacked lames, full vambraces + gauntlets, tassets, greaves, sabatons; a big frame pack with a steel panel. One look only (no КОБРА / СТАЛЬ).
import re
_src = open("/workspace/art/roblox-cz/lvl6.py").read().split("# ================= a6h")[0]
exec(_src.replace('OUT = "/workspace/art/roblox-cz/lvl6/"', 'OUT = "/workspace/art/roblox-cz/lvl7/"'))
M.update(c7=mat("c7", (178,181,188), rough=0.38, metal=0.35), c7d=mat("c7d", (128,131,138), rough=0.42, metal=0.35), c7k=mat("c7k", (72,74,78), rough=0.45, metal=0.4),
  t7=mat("t7", (150,132,98), rough=0.75), t7d=mat("t7d", (112,96,70), rough=0.8), u7=mat("u7", (32,32,30), rough=0.9), w7=mat("w7", (66,52,34), rough=0.85),
  s7=mat("s7", (4,5,6), rough=0.05, emit=(40,90,120), es=0.35), f7=mat("f7", (92,72,52), rough=0.95),
  o7=mat("o7", (104,112,80), rough=0.85), o7d=mat("o7d", (78,84,60), rough=0.88), r7=mat("r7", (96,104,72), rough=0.88))
GROUPS.clear()
# КОВАНАЯ СТАЛЬ + ПОТЁРТЫЙ БРЕЗЕНТ (creator 2026-12-07 «текстуры брони потёртыми, будто броня выкованная», «рюкзаку тоже текстуры»):
# greyscale worn maps from forged_tex.py / canvas_tex.py, tinted per slot; the steel also carries the hammer-blow normal map
def tmat(name, col, tex, rough, metal, nrm=None, emit=None):
    m = mat(name, col, rough=rough, metal=metal); nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = img(tex)
    mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1.0
    mx.inputs[6].default_value = (*[(c/255)**2.2 for c in col], 1)
    nt.links.new(t.outputs["Color"], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs["Base Color"])
    if nrm:
        n = nt.nodes.new("ShaderNodeTexImage"); n.image = img(nrm); n.image.colorspace_settings.name = "Non-Color"
        nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = 1.0
        nt.links.new(n.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    return m
M.update(c7=tmat("c7", (196,198,202), "forged7.png", 0.42, 0.55, "forged7_n.png"), c7d=tmat("c7d", (150,152,156), "forged7.png", 0.48, 0.55, "forged7_n.png"),
  c7k=tmat("c7k", (92,94,98), "forged7.png", 0.5, 0.5, "forged7_n.png"),
  e7=tmat("e7", (46,47,50), "forged7.png", 0.55, 0.6, "forged7_n.png"),            # ЭКЗОСКЕЛЕТ: blackened forged steel, dark against the silver plates
  y7=tmat("y7", (210,150,30), "forged7.png", 0.6, 0.2),                            # hazard-yellow paint on the drives, worn
  t7=tmat("t7", (170,150,112), "canvas7.png", 0.8, 0.0), t7d=tmat("t7d", (128,110,80), "canvas7.png", 0.85, 0.0),
  o7=tmat("o7", (124,132,96), "canvas7.png", 0.88, 0.0), o7d=tmat("o7d", (92,100,72), "canvas7.png", 0.9, 0.0), r7=tmat("r7", (112,120,86), "canvas7.png", 0.9, 0.0),
  w7=tmat("w7", (92,70,44), "leather7.png", 0.7, 0.0), f7=tmat("f7", (110,86,60), "canvas7.png", 0.95, 0.0))
def bolt7(c, axis, bone, r=0.009, h=0.012): return cyl("b7", c, axis, r, h, "c7k", bone, 6)
X3 = AX + 0.64
# ================= a7h: ШЛЕМ-КУПОЛ С ГРЕБНЯМИ =================
CUR[0] = "a7h"; H = "Head"
hull("a7h_dome", ring(1.30, 0.235, 12) + ring(1.50, 0.238, 12) + ring(1.60, 0.20, 12, 1.04) + ring(1.665, 0.12, 12, 1.08), "c7", H, 0.014, 2)
hull("a7h_rim", ring(1.285, 0.247, 12) + ring(1.33, 0.247, 12), "c7d", H, 0.006, 1)
for cx in (-0.075, 0.0, 0.075):  # three raised crests front to back
    rbox("a7h_crest", (cx, 0.0, 1.66 - abs(cx) * 0.5), (0.03, 0.40, 0.04), (0, 0, 0), "c7d", H, 0.01)
hull("a7h_brow", ring(1.47, 0.252, 12) + ring(1.50, 0.252, 12), "c7k", H, 0.004, 1)
# chrome face plate with one narrow slit, a pressed centre ridge and breathing slots
box("a7h_face_up", (-0.225, -0.268, 1.42), (0.225, -0.215, 1.49), "c7", H, 0.02)
box("a7h_slit", (-0.18, -0.262, 1.385), (0.18, -0.22, 1.418), "s7", H, 0.004, seg=1)
box("a7h_face_lo", (-0.225, -0.272, 1.25), (0.225, -0.215, 1.387), "c7", H, 0.022)
rbox("a7h_ridge", (0, -0.282, 1.32), (0.03, 0.03, 0.13), (0, 0, 0), "c7d", H, 0.008)
for sx in (-1, 1):
    for i in range(3): box("a7h_vent", (min(sx*0.05, sx*0.15), -0.276, 1.27 + i*0.022), (max(sx*0.05, sx*0.15), -0.268, 1.282 + i*0.022), "u7", H, 0)
    for bz in (1.27, 1.47): bolt7((sx * 0.2, -0.274, bz), (0, -1, 0), H)
    rbox("a7h_cheek", (sx * 0.24, -0.08, 1.36), (0.03, 0.26, 0.2), (0, 0, 0), "c7d", H, 0.014)
    for by in (-0.17, 0.0): bolt7((sx * 0.258, by, 1.42), X, H)
# fabric face guard showing under the plate at the chin
box("a7h_chin", (-0.18, -0.24, 1.225), (0.18, -0.18, 1.26), "f7", H, 0.01)
for i in range(5): box("a7h_rib", (-0.17, -0.245, 1.229 + i*0.006), (0.17, -0.241, 1.231 + i*0.006), "u7", H, 0)
# back neck plates
plate("a7h_nape1", -0.2, 0.2, 1.27, 1.34, 0.21, 0.25, "c7", H, (0.02, 0.02, 0, 0), 0.008, ytop=-0.01)
plate("a7h_nape2", -0.18, 0.18, 1.215, 1.285, 0.232, 0.27, "c7d", H, (0.03, 0.03, 0, 0), 0.008, ytop=-0.01)

# ================= a7: СВЕРХТЯЖЁЛЫЙ КОСТЮМ =================
CUR[0] = "a7"; HB = "Hips"
box("a7_under", (-TW - 0.01, -TD - 0.01, 0.62), (TW + 0.01, TD + 0.01, TORSO_TOP - 0.004), "u7", spine, 0.03)
# chest: steel frame and a 2x3 grid of thick tan ceramic plates
plate("a7_frame", -0.33, 0.33, 0.70, 1.21, -0.25, -0.185, "c7d", spine, (0, 0, 0.06, 0.06), 0.014)
for r, z0 in enumerate((1.035, 0.88, 0.725)):
    for cx in (-0.15, 0.15):
        plate("a7_cer", cx - 0.14, cx + 0.14, z0, z0 + 0.14, -0.29, -0.245, "t7", spine, (0.015,)*4, 0.012)
        for bx in (-0.115, 0.115): bolt7((cx + bx, -0.293, z0 + 0.12), (0, -1, 0), spine, 0.007)
box("a7_stern", (-0.012, -0.296, 0.72), (0.012, -0.24, 1.19), "c7", spine, 0.005)
# back: big steel plate + tan lower
plate("a7_back", -0.33, 0.33, 0.80, 1.21, 0.185, 0.25, "c7", spine, (0, 0, 0.06, 0.06), 0.014)
plate("a7_back2", -0.31, 0.31, 0.64, 0.82, 0.18, 0.235, "t7d", spine, (0.03, 0.03, 0, 0), 0.012)
for sx in (-1, 1):
    box("a7_side", (min(sx*0.35, sx*0.39), -0.2, 0.68), (max(sx*0.35, sx*0.39), 0.2, 1.14), "c7", spine, 0.014)
    for zz in (0.75, 0.9, 1.05): bolt7((sx * 0.393, -0.15, zz), X, spine)
    box("a7_strap", (min(sx*0.13, sx*0.27), -0.262, 1.17), (max(sx*0.13, sx*0.27), 0.262, 1.27), "w7", "Spine", 0.012)
# gorget: steel collar ring around the neck, front taller
hull("a7_gorget", ring(1.19, 0.25, 12, 0.9) + ring(1.30, 0.21, 12, 0.92, -0.01), "c7", "Spine", 0.012, 2)
hull("a7_gorget2", ring(1.285, 0.215, 12, 0.92, -0.01) + ring(1.31, 0.205, 12, 0.92, -0.01), "c7d", "Spine", 0.004, 1)
# heavy belt, broad squared groin plate, tassets, butt plate
box("a7_belt", (-0.39, -0.24, 0.585), (0.39, 0.24, 0.71), "w7", HB, 0.016)
box("a7_buckle", (-0.06, -0.258, 0.6), (0.06, -0.235, 0.69), "c7", HB, 0.006)
plate("a7_groin", -0.17, 0.17, 0.36, 0.60, -0.27, -0.215, "t7", HB, (0.01, 0.01, 0, 0), 0.012)
box("a7_groinrim", (-0.17, -0.276, 0.36), (0.17, -0.262, 0.38), "c7", HB, 0.004)
for sx in (-1, 1): bolt7((sx * 0.14, -0.276, 0.57), (0, -1, 0), HB)
plate("a7_butt", -0.32, 0.32, 0.46, 0.66, 0.225, 0.27, "c7d", HB, (0.03, 0.03, 0, 0), 0.01)
for s, sx in (("Left", 1), ("Right", -1)):
    box(s+"_tasset", (min(sx*0.34, sx*0.395), -0.2, 0.47), (max(sx*0.34, sx*0.395), 0.2, 0.70), "c7", HB, 0.014)
    # ---- arms: domed pauldron, 3 stacked lames, rerebrace, couter, vambrace, gauntlet
    armbox(s+"_pad", s, sx, X0, X3 - 0.12, 0.008, "u7", s+"Arm", 0.02)
    armbox(s+"_dome", s, sx, X0 - 0.06, X0 + 0.22, 0.085, "c7", s+"Arm", 0.07, 4, top=0.05)
    armbox(s+"_domerim", s, sx, X0 + 0.20, X0 + 0.225, 0.09, "c7d", s+"Arm", 0.01, 1, top=0.05)
    for i in range(3): armbox(s+"_lame", s, sx, X0 + 0.20 + i*0.065, X0 + 0.275 + i*0.065, 0.06 - i*0.008, "c7" if i % 2 == 0 else "c7d", s+"Arm", 0.018, 2)
    armbox(s+"_rere", s, sx, X0 + 0.39, X1 + 0.01, 0.03, "c7", s+"Arm", 0.02)
    armbox(s+"_couter", s, sx, X1 - 0.04, X1 + 0.08, 0.05, "c7d", s+"ForeArm", 0.035, 3)
    armcyl(s+"_cbolt", sx, X1 + 0.02, 0.0, ATOP + 0.06, Z, 0.018, 0.014, "c7k", s+"ForeArm", 10)
    armbox(s+"_vamb", s, sx, X1 + 0.075, X2 + 0.01, 0.036, "c7", s+"ForeArm", 0.022, front=0.012)
    armbox(s+"_vstrap", s, sx, X1 + 0.13, X1 + 0.155, 0.042, "w7", s+"ForeArm", 0.005, 1)
    armbox(s+"_gaunt", s, sx, X2 + 0.005, X3 + 0.012, 0.03, "c7d", s+"Hand", 0.03, 3)
    armbox(s+"_knuck", s, sx, X3 - 0.06, X3 + 0.014, 0.04, "c7", s+"Hand", 0.015, 2, top=0.01)
    # ---- legs: cuisse plates, poleyn with wings, greave, sabaton
    xi, xo = 0.002 * sx, 0.37 * sx; lo, hi = min(xi, xo), max(xi, xo); cx = 0.18 * sx
    box(s+"_thpad", (lo, -TD - 0.01, 0.30), (hi, TD + 0.01, 0.62), "u7", s+"UpLeg", 0.02, seamless=("z-",))
    box(s+"_shpad", (lo, -TD - 0.01, 0.10), (hi, TD + 0.01, 0.33), "u7", s+"Leg", 0.02, seamless=("z-", "z+"))
    box(s+"_cuisse", (lo - 0.004, -TD - 0.05, 0.38), (hi + 0.004, TD + 0.03, 0.62), "c7", s+"UpLeg", 0.03, seg=3)
    for zz in (0.43, 0.53): box(s+"_cband", (lo - 0.008, -TD - 0.058, zz), (hi + 0.008, TD + 0.038, zz + 0.022), "w7", s+"UpLeg", 0.004, seg=1)
    plate(s+"_poleyn", cx - 0.16, cx + 0.16, 0.24, 0.42, -0.29, -0.2, "c7", s+"Leg", (0.05,)*4, 0.02, 3)
    plate(s+"_boss", cx - 0.07, cx + 0.07, 0.29, 0.37, -0.305, -0.28, "c7d", s+"Leg", (0.02,)*4, 0.008)
    bolt7((cx, -0.31, 0.33), (0, -1, 0), s+"Leg", 0.013)
    box(s+"_greave", (lo - 0.006, -TD - 0.045, 0.10), (hi + 0.006, TD + 0.04, 0.27), "c7", s+"Leg", 0.03, seg=3)
    box(s+"_grib", (cx - 0.015, -TD - 0.058, 0.11), (cx + 0.015, -TD - 0.04, 0.26), "c7d", s+"Leg", 0.006)
    box(s+"_sabaton", (lo - 0.012, -TD - 0.11, -0.005), (hi + 0.012, TD + 0.035, 0.11), "c7d", s+"Foot", 0.03, seg=3)
    box(s+"_toecap", (lo - 0.008, -TD - 0.12, 0.0), (hi + 0.008, -TD - 0.03, 0.08), "c7", s+"ToeBase", 0.025, seg=3)

# ---- ЭКЗОСКЕЛЕТ (creator 2026-12-07 «добавь на модель броню экзоскелет»): steel struts on the outside of arms and legs, hip/knee/elbow/ankle drives with a blue core, pistons beside each strut
CUR[0] = "a7"
for s, sx in (("Left", 1), ("Right", -1)):
    # legs: hip drive on the pelvis, thigh strut + piston, knee drive, shin strut + piston, ankle drive
    xo = 0.425 * sx
    cyl(s+"_ehip", (sx * 0.43, 0.02, 0.62), X, 0.12, 0.08, "y7", HB, 16, 0.006)
    cyl(s+"_ehipc", (sx * 0.468, 0.02, 0.62), X, 0.045, 0.012, "s7", HB, 12)
    box(s+"_ethigh", (xo - 0.05, -0.045, 0.36), (xo + 0.05, 0.075, 0.60), "e7", s+"UpLeg", 0.008, seg=1)
    cyl(s+"_epist1", (xo, 0.10, 0.47), Z, 0.032, 0.2, "e7", s+"UpLeg", 8)
    cyl(s+"_epist1r", (xo, 0.10, 0.53), Z, 0.032, 0.07, "c7", s+"UpLeg", 8)
    cyl(s+"_eknee", (sx * 0.435, 0.02, 0.335), X, 0.10, 0.08, "y7", s+"Leg", 16, 0.006)
    cyl(s+"_eknec", (sx * 0.472, 0.02, 0.335), X, 0.038, 0.012, "s7", s+"Leg", 12)
    box(s+"_eshin", (xo - 0.05, -0.045, 0.10), (xo + 0.05, 0.075, 0.30), "e7", s+"Leg", 0.008, seg=1)
    cyl(s+"_epist2", (xo, 0.10, 0.20), Z, 0.032, 0.18, "e7", s+"Leg", 8)
    cyl(s+"_epist2r", (xo, 0.10, 0.15), Z, 0.032, 0.07, "c7", s+"Leg", 8)
    cyl(s+"_eankle", (sx * 0.43, 0.02, 0.07), X, 0.06, 0.06, "e7", s+"Foot", 12, 0.004)
    box(s+"_estirrup", (xo - 0.03, -0.14, -0.01), (xo + 0.03, 0.07, 0.04), "e7", s+"Foot", 0.006, seg=1)
    # arms: strut along the back of the upper arm, elbow drive, forearm strut, pistons on top
    armcyl(s+"_eupper", sx, 0.675, 0.0, SZ + 0.20, X, 0.05, 0.30, "e7", s+"Arm", 8)
    armcyl(s+"_eupp", sx, 0.66, TD + 0.05, SZ + 0.12, X, 0.022, 0.24, "e7", s+"Arm", 8)
    armcyl(s+"_eelbow", sx, X1 + 0.02, 0.0, SZ + 0.20, Z, 0.085, 0.08, "y7", s+"ForeArm", 16)
    armcyl(s+"_eelbc", sx, X1 + 0.02, 0.0, SZ + 0.24, Z, 0.032, 0.012, "s7", s+"ForeArm", 12)
    armcyl(s+"_efore", sx, 0.905, 0.0, SZ + 0.19, X, 0.045, 0.17, "e7", s+"ForeArm", 8)
    armcyl(s+"_ewrist", sx, X2 + 0.01, 0.0, SZ + 0.18, Z, 0.045, 0.05, "e7", s+"Hand", 12)
    # shoulder link: a drive on the back of the shoulder tying the arm frame to the spine
    cyl(s+"_eshould", (sx * (TW + 0.05), 0.0, SZ + 0.24), Z, 0.095, 0.08, "y7", "Spine", 16, 0.006)
    cyl(s+"_eshc", (sx * (TW + 0.05), 0.0, SZ + 0.28), Z, 0.036, 0.012, "s7", "Spine", 12)
# waist ring the leg frame hangs from
box("a7_ewaist", (-0.44, -0.26, 0.64), (0.44, 0.27, 0.69), "e7", HB, 0.01, seg=1)

# ================= b7: ОГРОМНЫЙ РАМНЫЙ РЮКЗАК ур.7 — rigid on Spine (creator 2026-12-07 «смоделируй рюкзак 7 уровня огромным») =================
# a towering expedition frame pack: rises well above the helmet, twice the body's depth behind, side pouches, top roll, bedroll, steel panel. Her pick of sizes.
CUR[0] = "b7"; S = "Spine"
box("b7_pad", (-0.24, TD + 0.06, 0.66), (0.24, 0.30, 1.26), "o7d", S, 0.03)
# steel frame: two tall uprights, cross bars, a hip shelf
for sx in (-1, 1):
    box("b7_up", (sx*0.40 - 0.022, 0.29, 0.40), (sx*0.40 + 0.022, 0.33, 2.02), "c7d", S, 0.01)
    box("b7_shstrap", (min(sx*0.1, sx*0.21), -0.265, 1.2), (max(sx*0.1, sx*0.21), 0.3, 1.28), "w7", S, 0.015)
    box("b7_hipbelt", (min(sx*0.30, sx*0.41), -0.05, 0.56), (max(sx*0.30, sx*0.41), 0.33, 0.66), "w7", S, 0.015)
for zz in (0.44, 1.30, 2.0): box("b7_cross", (-0.42, 0.29, zz - 0.02), (0.42, 0.33, zz + 0.02), "c7d", S, 0.008)
# main bag: wide, deep, tall
box("b7_main", (-0.37, 0.31, 0.50), (0.37, 0.80, 1.62), "o7", S, 0.06, seg=3)
box("b7_lid", (-0.38, 0.30, 1.50), (0.38, 0.83, 1.72), "o7d", S, 0.05, seg=3)
box("b7_frontpocket", (-0.27, 0.78, 0.62), (0.27, 0.92, 1.12), "o7d", S, 0.04, seg=2)
box("b7_frontflap", (-0.275, 0.77, 1.02), (0.275, 0.93, 1.14), "o7", S, 0.03)
for sx in (-1, 1):
    for zz in (0.70, 1.0, 1.30, 1.60): box("b7_buck", (sx*0.12 - 0.03, 0.80, zz), (sx*0.12 + 0.03, 0.835, zz + 0.05), "c7k", S, 0.004, seg=1)
    box("b7_strap", (sx*0.12 - 0.022, 0.80, 0.52), (sx*0.12 + 0.022, 0.825, 1.70), "w7", S, 0.004, seg=1)
    # big side pouches, two stacked
    for z0, z1 in ((0.58, 0.98), (1.04, 1.42)):
        box("b7_side", (min(sx*0.36, sx*0.53), 0.36, z0), (max(sx*0.36, sx*0.53), 0.74, z1), "o7", S, 0.04, seg=2)
        box("b7_sideflap", (min(sx*0.355, sx*0.535), 0.35, z1 - 0.10), (max(sx*0.355, sx*0.535), 0.75, z1 + 0.01), "o7d", S, 0.025)
        box("b7_sbuck", (min(sx*0.53, sx*0.545), 0.53, z1 - 0.14), (max(sx*0.53, sx*0.545), 0.58, z1 - 0.06), "c7k", S, 0.004, seg=1)
    box("b7_compress", (min(sx*0.37, sx*0.55), 0.50, 0.99), (max(sx*0.37, sx*0.55), 0.62, 1.03), "w7", S, 0.004, seg=1)
# steel armour panel on the back face and a bolted plate on the lid
plate("b7_panel", -0.26, 0.26, 1.16, 1.48, 0.80, 0.84, "c7", S, (0.04, 0.04, 0.04, 0.04), 0.012)
for bx in (-0.21, 0.21):
    for bz in (1.21, 1.43): bolt7((bx, 0.845, bz), (0, 1, 0), S)
box("b7_x1", (-0.18, 0.84, 1.31), (0.18, 0.852, 1.33), "c7d", S, 0.004)
# top: a fat rolled tent across the lid, a handle
cyl("b7_toproll", (0, 0.56, 1.86), X, 0.15, 0.86, "r7", S, 20, 0.02)
for px in (-0.28, 0.28): cyl("b7_trstrap", (px, 0.56, 1.86), X, 0.156, 0.035, "w7", S, 20)
rbox("b7_handle", (0, 0.31, 2.06), (0.18, 0.03, 0.04), (0, 0, 0), "w7", S, 0.01)
# bedroll slung under the bag
cyl("b7_roll", (0, 0.58, 0.40), X, 0.14, 0.84, "r7", S, 20, 0.02)
for px in (-0.26, 0.26): cyl("b7_rstrap", (px, 0.58, 0.40), X, 0.146, 0.035, "w7", S, 20)

# ---- export each group with the rig
os.makedirs(OUT, exist_ok=True); TR = {}
for g, obs in GROUPS.items():
    bpy.ops.object.select_all(action="DESELECT"); arm.select_set(True)
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(filepath=OUT + f"cz-{g}.glb", use_selection=True, export_apply=True, export_animations=False)
    TR[g] = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs)
print("TRIS", TR)
