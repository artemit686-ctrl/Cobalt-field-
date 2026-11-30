# КОМПЛЕКТЫ ур.4 и ур.5 (CONFLICT ZONE, creator 2026-11-30 screenshots): helmet, vest, pack per level.
# Reuses armor6's atlas painter and mesh helpers, repainted per set. Bone frames as armor6:
# Head: shell centre (0,.13,.05); Spine2: torso y -.44..+.2, front +Z; packs sit behind z -.25.
import math
from mathutils import Vector
SRC = open("/workspace/world/art/armor6/build.py").read()
HELP = SRC.split("# ---------------- the pieces")[0]
PIECES = SRC.split("# ---------------- the pieces ----------------")[1].split("# ---------------- material")[0]
MATS = SRC.split("# ---------------- material, meshes, export ----------------")[1].split("tot = 0")[0]
PAL = {
  # ур.4: olive webbing vest, dark navy moto shell, small olive assault pack
  "4": {"#8a7a5e": "#6f6a4a", "#6b5d45": "#55513a", "#a69a7f": "#8a8568", "#4f4433": "#3a3828", "#8d7d5f": "#262c3d", "#b5a888": "#4c5672",
        "#76674c": "#5d5a3d", "#86775a": "#76724f", "#7c6d52": "#5f5b40"},
  # ур.5: grey-sand laser-cut plate carrier, olive drab helmet
  "5": {"#8a7a5e": "#7c776a", "#6b5d45": "#5e5a50", "#a69a7f": "#958f80", "#4f4433": "#48463e", "#8d7d5f": "#50553c", "#b5a888": "#767c5c",
        "#76674c": "#726e61", "#86775a": "#868173", "#7c6d52": "#625e50"},
  # ур.5 pack: brown-olive canvas
  "b5": {"#8a7a5e": "#6a604a", "#6b5d45": "#4f4736", "#a69a7f": "#857b62", "#4f4433": "#36312a", "#76674c": "#5c5440", "#86775a": "#6e6550", "#7c6d52": "#5a523f"},
}
def F(x): return False
def dome(m, cy, ex, ez, b, cz, reg, nu=20, nv=8, th=.012, front_hi=72, back_lo=104):
    """helmet dome: ellipsoid cap, rim higher at the brow, closed with an inner skin"""
    cols = []
    for i in range(nu):
        a = -math.pi / 2 + 2 * math.pi * i / nu; fr = max(0, math.sin(a)) ** 2   # +z = front
        pm = math.radians(back_lo + (front_hi - back_lo) * fr)
        out = []
        for j in range(nv + 1):
            p = pm * j / nv; out.append((math.cos(a) * math.sin(p) * ex, cy + b * math.cos(p), cz + math.sin(a) * math.sin(p) * ez))
        k = 1 - th / ex
        inn = [(x * k, cy + (y - cy) * k, cz + (z - cz) * k) for (x, y, z) in reversed(out)]
        cols.append(out + inn)
    nj = len(cols[0]); UV = [[ruv(reg, i / nu, j / (nj - 1)) for j in range(nj)] for i in range(nu + 1)]
    grid(m, cols, UV, True)
def ring(m, y, h, ex, ez, cz, reg, nu=20, out=1.02):
    lathe(m, [(out, y, 0, False), (out + .01, y + h / 2, .5, False), (out, y + h, 1, False), (.97, y + h, 1, False), (.97, y, 0, False), (out, y, 0, False)], nu, reg, 0, cz, ex, ez)
def mask(m, filters_side):
    sq(m, (0, .03, .175), .09, .075, .085, .8, .8, 12, 8, "RUB")                                  # rubber face piece
    rbox(m, (0, .0, .262), (.026, .03, .02), "MET", (1, 1, 1), .01)                              # speech / exhale valve
    for sx in ((-1, 1) if filters_side else (1,)):
        x0 = sx * (.075 if filters_side else .055)
        sweep(m, [(x0, .0, .23), (x0 * 1.35, -.02, .275)], .036, .036, "MET", 2, 12, (0, 1, 0))  # round filter canister
        sweep(m, [(x0 * 1.36, -.02, .276), (x0 * 1.38, -.021, .282)], .03, .03, "RUB", 1, 12, (0, 1, 0))
def helmet4():
    m = M()
    dome(m, .12, .186, .206, .205, .035, "PLAS", 22, 9, .014, 80, 116)                            # glossy navy moto shell, open face, deep cheeks
    lathe(m, [(.99, .03, 0, False), (1.04, .0, .4, False), (1.06, -.035, .9, False), (.98, -.035, 1, False), (.94, .01, .4, False), (.99, .03, 0, False)], 18, "FABD", 0, .02, .16, .165)  # padded neck roll
    ring(m, .16, .03, .19, .21, .035, "RUB")                                                        # goggle strap round the shell
    for sx in (-1, 1):
        rbox(m, (sx * .05, .14, .222), (.052, .038, .02), "RUB", (2, 2, 1), .014, 1.4)            # goggle frames
        rbox(m, (sx * .05, .141, .238), (.041, .028, .01), "VIS", (2, 2, 1), .012, 1.4)           # tinted lenses
    rbox(m, (0, .13, .232), (.014, .012, .012), "RUB", (1, 1, 1), .005)                            # bridge
    mask(m, False)
    rbox(m, (0, .31, .1), (.045, .01, .05), "MET", (1, 1, 1), .006, 0)                             # top vent
    return m
def helmet5():
    m = M()
    dome(m, .12, .178, .2, .2, .035, "PLAS")                                                        # MICH-cut olive shell, brow higher
    ring(m, .105, .02, .182, .204, .035, "STRD")                                                    # rubber edge band
    rbox(m, (0, .24, .215), (.04, .03, .014), "MET", (1, 1, 1), .006, 1.2)                         # NVG shroud
    for sx in (-1, 1):
        sweep(m, [(sx * .176, .2, -.06), (sx * .184, .16, .04), (sx * .176, .17, .13)], .007, .013, "MET", 6, 4, (sx, 0, 0))  # ARC side rails
        sweep(m, [(sx * .14, .08, .06), (sx * .12, .02, .1), (sx * .07, -.04, .13)], .014, .004, "STRD", 6, 4, (sx, 0, .3))  # chin straps
    rbox(m, (0, .2, -.18), (.05, .03, .02), "FABP", (1, 1, 1), .01, -1.2)                          # counterweight pouch
    mask(m, True)
    return m
VX, VZ = .262, .214
def vest_shell(m, reg, y0, y1):
    prof = [(1.02, y0, 0, False)]
    for k in range(7): f = k / 6; prof.append((1.05 + .02 * math.sin(math.pi * f), y0 + .01 + (y1 - y0 - .02) * f, .05 + .9 * f, False))
    prof += [(1.02, y1, 1, False), (.97, y1, 1, False), (.97, y0, 0, False), prof[0]]
    lathe(m, prof, 26, reg, 0, .02, VX, VZ, 4)
def straps(m, reg, w=.03):
    for sx in (-1, 1):
        sweep(m, [(sx * .12, .06, .245), (sx * .13, .15, .18), (sx * .14, .21, .06), (sx * .14, .22, -.03), (sx * .135, .19, -.13), (sx * .125, .08, -.215)],
              w, .009, reg, 12, 4, lambda p: V3((0, p[1] + .1, p[2] * 1.3)), .5)
def vest4():
    m = M()
    vest_shell(m, "MOLLE", -.40, .1)                                                                # webbing wrap, full rows round
    rbox(m, (0, -.06, .262), (.185, .2, .03), "MOLLE", (5, 5, 1), .02, 1.3, .006)                  # front panel
    rbox(m, (0, -.08, -.235), (.18, .2, .02), "MOLLE", (5, 5, 1), .015, -1.3)                      # back panel
    straps(m, "STRT", .036)
    for x in (-.115, 0, .115):
        rbox(m, (x, -.27, .3), (.05, .07, .028), "FABP", (2, 2, 1), .012, 1.0)                     # triple mag pouch
        rbox(m, (x, -.205, .325), (.05, .012, .01), "STRD", (2, 1, 1), .005, 1.0)                  # flap strap
    rbox(m, (-.13, .0, .29), (.035, .06, .02), "FABP", (1, 2, 1), .01, 1.3)                        # radio pouch
    sweep(m, [(-.13, .06, .3), (-.13, .2, .3)], .006, .006, "MET", 2, 6, (0, 0, 1))               # antenna stub
    ring(m, -.42, .03, VX, VZ, .02, "STRD", 26, 1.06)                                              # hem binding
    return m
def vest5():
    m = M()
    vest_shell(m, "MOLLE", -.38, .1)
    rbox(m, (0, -.06, .27), (.2, .22, .04), "MOLLE", (5, 5, 1), .025, 1.3, .008)                  # front plate bag, laser-cut
    rbox(m, (0, -.1, -.24), (.195, .22, .03), "MOLLE", (5, 5, 1), .02, -1.3)                       # back plate bag
    rbox(m, (0, -.22, .315), (.17, .06, .014), "FABP", (4, 2, 1), .01, 1.3)                        # kangaroo pouch
    for sx in (-1, 1):
        rbox(m, (sx * .24, -.18, .04), (.03, .14, .15), "MOLLE", (1, 3, 3), .015)                  # side cummerbund plates
        rbox(m, (sx * .085, .04, .305), (.06, .03, .012), "STRT", (2, 1, 1), .008, 1.3)             # drag-handle loops
    straps(m, "FABP", .05)                                                                          # padded shoulders
    lathe(m, [(1.0, -.47, 0, False), (1.01, -.43, .5, False), (1.0, -.39, 1, False), (.95, -.39, 1, False), (.95, -.47, 0, False), (1.0, -.47, 0, False)], 26, "STRD", 0, .01, .25, .21)  # battle belt
    rbox(m, (0, -.43, .222), (.035, .028, .01), "MET", (1, 1, 1), .005, 1.0)                        # cobra buckle
    for x, z in ((-.17, .17), (.17, .17), (-.23, -.02), (.23, -.02)):
        rbox(m, (x, -.45, z * 1.15), (.035, .045, .025), "FABP", (1, 1, 1), .01)                   # belt pouches
    return m
def fit(m, k, piv, sh):
    m.v = [tuple(piv[i] + (p[i] - piv[i]) * k[i] + sh[i] for i in range(3)) for p in m.v]; return m
_v4, _v5 = vest4, vest5
def vest4(): return fit(_v4(), (.82, .9, .82), (0, -.2, .02), (0, -.04, -.03))
def vest5(): return fit(_v5(), (.82, .9, .82), (0, -.2, .02), (0, -.04, -.03))
def pad5():
    m = M(); t0 = 1 / 6
    cap = [(0, -.07, t0, False), (.05, -.062, t0 + .06, True), (.083, -.04, t0 + .12, True), (.1, -.01, t0 + .18, True), (.105, .03, t0 + .24, True),
           (.1, .07, .55, False), (.088, .07, .56, False), (.08, -.02, .4, False), (0, -.055, .2, False), None]
    cap[-1] = cap[0]
    lathe(m, cap, 14, "FAB", 0, 0, 1, 1, .75, pillow(6, .007))                                     # shoulder pauldron
    band(m, .045, .018, .1, .085, 14)
    return m
def bag4():
    m = M()
    rbox(m, (0, -.06, -.33), (.15, .18, .075), "FAB", (3, 4, 2), .035)                             # compact assault pack
    rbox(m, (0, -.13, -.415), (.12, .09, .025), "MOLLE", (3, 2, 1), .012)                          # lower MOLLE pouch
    rbox(m, (0, .03, -.413), (.1, .05, .022), "FABP", (2, 1, 1), .012)                             # admin pouch
    sweep(m, [(-.05, .12, -.32), (0, .15, -.32), (.05, .12, -.32)], .012, .006, "STRD", 6, 4, (0, 1, 0))  # grab handle
    for sx in (-1, 1):
        rbox(m, (sx * .17, -.1, -.33), (.025, .08, .055), "FABP", (1, 2, 1), .01)                  # side pockets
        sweep(m, [(sx * .1, .1, -.405), (sx * .1, -.22, -.405)], .012, .003, "STRD", 4, 4, (0, 0, -1))  # compression straps
    sweep(m, [(.06, -.05, -.44), (.065, -.09, -.452)], .012, .012, "VIS", 1, 8, (0, 1, 0))         # zip charm
    return m
def bag5():
    m = bag()                                                                                     # armor6's tall frame pack
    for sx in (-1, 1):
        sweep(m, [(sx * .14, .3, -.44), (sx * .2, .45, -.36), (sx * .12, .5, -.25)], .012, .012, "RUB", 8, 8, (0, 1, 0))  # hoses over the top
        rbox(m, (sx * .17, .1, -.5), (.035, .08, .03), "FABP", (1, 2, 1), .012)                     # upper outer pouches
    return m
SETS = {"4": [("a4_helmet", helmet4), ("a4_vest", vest4), ("a4_bag", bag4)],
        "5": [("a5_helmet", helmet5), ("a5_vest", vest5), ("a5_pad_L", pad5), ("a5_pad_R", pad5)],
        "b5": [("a5_bag", bag5)]}
import sys
key = sys.argv[sys.argv.index("--") + 1]   # one set per blender run: 4 | 5 | b5
src = HELP.replace('OUT = "/workspace/armor6"', 'OUT = "/workspace/armor45/s%s"' % key)
for a_, b_ in PAL[key].items(): src = src.replace('"%s"' % a_, '"%s"' % b_)
src = src.replace('save("suit_', 'save("s%s_' % key)
exec(src, globals()); exec(PIECES, globals()); exec(MATS, globals())
for name, fn in SETS[key]: build(name, fn(), mirror=name.endswith("_R"))
# proof: the set re-imported, laid out roughly as worn (helmet above the vest, pads at the shoulders), front-3/4 and back
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 16; sc.render.resolution_x = 700; sc.render.resolution_y = 700
LAY = {"helmet": (0, 0, .55, 0), "pad_L": (.3, 0, .12, 180), "pad_R": (-.3, 0, .12, 180)}
for name, fn in SETS[key]:
    bpy.ops.import_scene.gltf(filepath=f"{OUT}/{name}.glb")
    o = bpy.context.selected_objects[0]
    for k_, (x, y, z, r) in LAY.items():
        if name.endswith(k_): o.location = (x, y, z); o.rotation_mode = "XYZ"; o.rotation_euler = (0, math.radians(r), 0)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[1].default_value = .6
for loc, e in (((2, -3, 3), 900), ((-2, 3, 2), 600), ((0, -2, -1), 200)):
    bpy.ops.object.light_add(type="AREA", location=loc); L = bpy.context.object; L.data.energy = e; L.data.size = 2
    L.rotation_euler = (Vector((0, 0, .2)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
for tag, loc in (("front", (1.0, -1.7, .55)), ("back", (-.9, 1.7, .5))):
    bpy.ops.object.camera_add(location=loc); c = bpy.context.object; c.data.lens = 50
    c.rotation_euler = (Vector((0, 0, .15)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.camera = c
    sc.render.filepath = f"{OUT}/proof_{tag}.png"; bpy.ops.render.render(write_still=True)
