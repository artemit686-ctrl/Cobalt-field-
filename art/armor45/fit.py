# КОМПЛЕКТЫ ур.4 / ур.5 под бойца ЗОНЫ КОНФЛИКТА (creator 2026-12-01: «переделай полностью ... уже под нового персонажа»).
# Every surface is sampled off the fighter's own mesh (art/cz-soldier) by rays, pushed out a margin: nothing of him pokes through.
# Each piece is SKINNED to his rig (weights from his jacket / one bone), so it bends with him (creator #47929).
# Out: /workspace/armor45fit/{a4_helmet,a4_vest,a4_bag,a5_helmet,a5_vest,a5_bag}.glb, proofs, icon renders.
import bpy, bmesh, math, os, random
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from PIL import Image, ImageFilter
OUT = "/workspace/armor45fit"; os.makedirs(OUT + "/tex", exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/workspace/czsoldier/cz_soldier.glb")
for o in list(bpy.context.scene.objects):
    if o.name.startswith("Icosphere"): bpy.data.objects.remove(o)
rig = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
JK = bpy.data.objects["Human.male_casualsuit05"]; BODY = bpy.data.objects["Human"]; GL = bpy.data.objects["glasses"]
CHAR = [o for o in bpy.context.scene.objects if o.type == "MESH"]
def bone(n, tail=False): b = rig.data.bones[n]; return rig.matrix_world @ (b.tail_local if tail else b.head_local)

# ---------- region BVHs: faces whose every vertex leans on the named bones ----------
def region(objs, names, th=.5):
    V, F = [], []
    for o in objs:
        idx = {o.vertex_groups[n].index for n in names if n in o.vertex_groups}
        me = o.data; mw = o.matrix_world
        w = np.zeros(len(me.vertices))
        for v in me.vertices:
            w[v.index] = sum(g.weight for g in v.groups if g.group in idx) if idx else 1
        base = len(V); V += [mw @ v.co for v in me.vertices]
        F += [[base + i for i in p.vertices] for p in me.polygons if all(w[i] >= th for i in p.vertices)]
    used = sorted({i for f in F for i in f}); rm = {o: n for n, o in enumerate(used)}
    return BVHTree.FromPolygons([V[i] for i in used], [[rm[i] for i in f] for f in F]), np.array([V[i][:] for i in used])
TORSO = ["Hips", "Spine", "Spine1", "Spine2", "Neck", "LeftShoulder", "RightShoulder"]
bT, vT = region([JK], TORSO, .55)
bH, vH = region([BODY], ["Head", "Neck"], .6); bHG, _ = region([BODY, GL], ["Head", "Neck"], .6)
bHG = BVHTree.FromObject(GL, bpy.context.evaluated_depsgraph_get())  # glasses alone (object space = world here)
def legreg(s): return region([JK], [s + "UpLeg", s + "Leg"], .6)
def armreg(s): return region([JK], [s + "Arm", s + "Shoulder"], .6)
def ray_in(bvh, c, d, far=.6):
    d = d.normalized(); h = bvh.ray_cast(c + d * far, -d, far - .004)
    return None if h[0] is None else far - h[3]
def fill(R):
    R = [row[:] for row in R]
    for _ in range(30):
        miss = False
        for i in range(len(R)):
            for j in range(len(R[0])):
                if R[i][j] is None:
                    nb = [R[i2][j2 % len(R[0])] for i2, j2 in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)) if 0 <= i2 < len(R) and R[i2][j2 % len(R[0])] is not None]
                    if nb: R[i][j] = max(nb)
                    else: miss = True
        if not miss: break
    return R
def smooth_up(R, k=2, ring=True):  # smooth, never inside the original
    A = np.array(R, float); B = A.copy()
    for _ in range(k):
        C = B.copy()
        for i in range(A.shape[0]):
            for j in range(A.shape[1]):
                js = [(j - 1) % A.shape[1], (j + 1) % A.shape[1]] if ring else [max(0, j - 1), min(A.shape[1] - 1, j + 1)]
                n = [B[i, jj] for jj in js] + [B[ii, j] for ii in (i - 1, i + 1) if 0 <= ii < A.shape[0]]
                C[i, j] = .5 * B[i, j] + .5 * sum(n) / len(n)
        B = np.maximum(C, A)
    return B

# ---------- torso field: r(a, z) around the slice centroid; a=0 front (-Y), +90 his left (+X) ----------
def axis(z):
    s = vT[np.abs(vT[:, 2] - z) < .03]
    return Vector((0, float(s[:, 1].mean()) if len(s) else 0, z))
def tdir(a): a = math.radians(a); return Vector((math.sin(a), -math.cos(a), 0))
def torso_r(a, z): return ray_in(bT, axis(z), tdir(a))
def tpt(a, z, off): c = axis(z); return c + tdir(a) * (torso_r(a, z) or .15) + tdir(a) * off

# ---------- bmesh assembly ----------
class Part:
    def __init__(s, name): s.bm = bmesh.new(); s.name = name; s.mats = []
    def mi(s, m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
def grid(P, keep, mat, ring, flip=False):
    """P[i][j] points; keep[i][j] for cell (i,j)-(i+1,j+1)"""
    bm = P_.bm; k = P_.mi(mat); nI, nJ = len(P), len(P[0])
    vv = [[bm.verts.new(p) for p in row] for row in P]
    for i in range(nI - 1):
        for j in range(nJ if ring else nJ - 1):
            if not keep(i, j): continue
            j2 = (j + 1) % nJ
            q = (vv[i][j], vv[i][j2], vv[i + 1][j2], vv[i + 1][j])
            try: f = bm.faces.new(q[::-1] if flip else q); f.material_index = k
            except ValueError: pass
def cube(c, hs, X, Y, Z, mat, bev=.006):
    """box centered c, half sizes hs along frame X (tangent), Y (up), Z (out)"""
    bm2 = bmesh.new(); bmesh.ops.create_cube(bm2, size=2)
    if bev > 0: bmesh.ops.bevel(bm2, geom=list(bm2.edges), offset=bev / max(min(hs), 1e-3) * .6, segments=2, affect="EDGES", profile=.5)
    M = Matrix((X * hs[0], Y * hs[1], Z * hs[2])).transposed()
    for v in bm2.verts: v.co = c + M @ v.co
    merge(bm2, mat)
def cyl(c, r, h, Zax, mat, seg=14, r2=None):
    bm2 = bmesh.new(); bmesh.ops.create_cone(bm2, cap_ends=True, segments=seg, radius1=r, radius2=r2 if r2 is not None else r, depth=h)
    q = Vector((0, 0, 1)).rotation_difference(Zax.normalized())
    for v in bm2.verts: v.co = c + q @ v.co
    merge(bm2, mat)
def tube(pts, w, t, mat, upf):
    """flat strap through pts, width w across, thickness t along upf(p) (its normal)"""
    bm2 = bmesh.new(); rows = []
    for i, p in enumerate(pts):
        tg = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); n = upf(p).normalized(); s = tg.cross(n).normalized()
        rows.append([bm2.verts.new(p + s * sx * w / 2 + n * sy * t / 2) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for i in range(len(rows) - 1):
        for k in range(4): bm2.faces.new((rows[i][k], rows[i][(k + 1) % 4], rows[i + 1][(k + 1) % 4], rows[i + 1][k]))
    bm2.faces.new(rows[0][::-1]); bm2.faces.new(rows[-1])
    merge(bm2, mat)
def merge(bm2, mat):
    k = P_.mi(mat); me = bpy.data.meshes.new("t"); bm2.to_mesh(me); bm2.free()
    for p in me.polygons: p.material_index = k
    P_.bm.from_mesh(me); bpy.data.meshes.remove(me)
    # from_mesh keeps material_index
def finish(part, thick=None):
    me = bpy.data.meshes.new(part.name); part.bm.normal_update(); part.bm.to_mesh(me); part.bm.free()
    o = bpy.data.objects.new(part.name, me); bpy.context.scene.collection.objects.link(o)
    return o
def solid(o, t):
    md = o.modifiers.new("s", "SOLIDIFY"); md.thickness = t; md.offset = 1; md.use_even_offset = False; md.use_rim = True
    act(o); bpy.ops.object.modifier_apply(modifier="s")
def act(o):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
def outward_fix(o, center_fn):
    me = o.data; mw = o.matrix_world; s = 0
    for p in me.polygons: s += (p.normal).dot((p.center - center_fn(p.center)).normalized())
    if s < 0:
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(me); bm.free()

# ---------- textures (PIL, tileable) and materials ----------
rng = np.random.default_rng(7)
def noise(sz=512, blur=3):
    a = rng.random((sz, sz)); im = Image.fromarray((a * 255).astype(np.uint8))
    big = Image.new("L", (sz * 3, sz * 3))
    for x in range(3):
        for y in range(3): big.paste(im, (x * sz, y * sz))
    big = big.filter(ImageFilter.GaussianBlur(blur)); a = np.asarray(big.crop((sz, sz, 2 * sz, 2 * sz))).astype(float) / 255
    return (a - a.mean()) / (a.std() + 1e-6)
def hexc(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
def tex(name, kind, col, var=.06):
    sz = 512; c = hexc(col); n1, n2 = noise(sz, 2), noise(sz, 10)
    L = 1 + n1 * var * .6 + n2 * var
    yy, xx = np.mgrid[0:sz, 0:sz]
    if kind == "web":     # MOLLE webbing rows: 2.5 cm pitch, bar tacks every 2.5 cm
        ph = yy % 64; band = (ph >= 6) & (ph < 30)
        L = L * np.where(band, 1.12, .86); L = L * np.where(band & (np.abs(ph - 6) < 2) | band & (np.abs(ph - 29) < 2), .7, 1)
        tack = band & ((xx % 64) < 3); L = L * np.where(tack, .72, 1)
        L = L * (1 + .05 * np.sin(yy * 2.1))
    elif kind == "canvas":
        L = L * (1 + .06 * ((xx + yy) % 4 < 2)) * (1 - .04 * ((xx // 2 + yy // 2) % 2))
    elif kind == "shell":
        sc = noise(sz, 1.2) > 2.6; L = L * np.where(sc, 1.35, 1)
    elif kind == "rubber":
        L = L * (1 + .04 * noise(sz, .8))
    rgb = np.clip(c[None, None, :] * L[..., None], 0, 1)
    p = f"{OUT}/tex/{name}.png"; Image.fromarray((rgb * 255).astype(np.uint8)).save(p); return p
MATS = {}
def mat(name, kind, col, rough=.85, metal=0., var=.06):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(tex(name, kind, col, var)); nt.links.new(t.outputs[0], bs.inputs["Base Color"])
    bs.inputs["Roughness"].default_value = rough; bs.inputs["Metallic"].default_value = metal
    MATS[name] = m; return m
def uvbox(o, s=.2):
    me = o.data; uv = me.uv_layers.new(name="UV")
    for p in me.polygons:
        n = p.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for li in p.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            u, v = ((co.y, co.z) if ax == 0 else (co.x, co.z) if ax == 1 else (co.x, co.y))
            uv.data[li].uv = (u / s, v / s)

# ---------- weights ----------
def skin_from(o, src):
    md = o.modifiers.new("dt", "DATA_TRANSFER"); md.object = src; md.use_vert_data = True; md.data_types_verts = {"VGROUP_WEIGHTS"}
    md.vert_mapping = "POLYINTERP_NEAREST"; md.layers_vgroup_select_src = "ALL"; md.layers_vgroup_select_dst = "NAME"
    act(o); bpy.ops.object.datalayout_transfer(modifier="dt"); bpy.ops.object.modifier_apply(modifier="dt")
def skin_bone(o, b):
    g = o.vertex_groups.get(b) or o.vertex_groups.new(name=b); g.add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
def bind(o):
    o.parent = rig; o.matrix_parent_inverse = rig.matrix_world.inverted()
    md = o.modifiers.new("skin", "ARMATURE"); md.object = rig
def join(objs, name):
    act(objs[0])
    for x in objs: x.select_set(True)
    bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name; return o

# ================= measurements =================
Z_ARMPIT = bone("LeftArm").z - .095
HEADC = Vector(vH[vH[:, 2] > bone("Head").z].mean(0)); HEADC.z = (vH[:, 2].max() + bone("Head").z) / 2 - .01
print("ARMPIT", Z_ARMPIT, "HEADC", HEADC)
def hdir(a, e): a, e = math.radians(a), math.radians(e); return Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))

# ================= VEST =================
def vest(lvl):
    global P_
    pal = {4: dict(web="#6b6646", pouch="#5c5a3e", strap="#3b3a2a", dark="#262620"),
           5: dict(web="#6f6b5e", pouch="#625e52", strap="#4a4740", dark="#2a2926")}[lvl]
    MW = mat(f"a{lvl}_webbing", "web", pal["web"], .9); MP = mat(f"a{lvl}_pouch", "canvas", pal["pouch"], .88)
    MS = mat(f"a{lvl}_strap", "web", pal["strap"], .9, var=.04); MK = mat(f"a{lvl}_kneepad", "shell", "#1c1d1f", .5, var=.04)
    MM = mat("hw_metal", "shell", "#3a3b3d", .45, .8, .03)
    parts = []
    zb = 1.08 if lvl == 4 else 1.05; zt = Z_ARMPIT + .12
    ZS = list(np.linspace(zb, zt, 15)); AS = list(np.arange(0, 360, 8))
    R = fill([[torso_r(a, z) for a in AS] for z in ZS]); R = smooth_up(R, 3)
    off = .016 if lvl == 4 else .028
    win = 52 if lvl == 4 else 58
    def keepc(i, j):
        z = ZS[i + 1]; a = (AS[j] + 4) % 360; a = a - 360 if a > 180 else a
        if z <= Z_ARMPIT + .005: return True
        return abs(a) < win or abs(a) > 180 - win - 4
    P_ = Part("shell"); P = [[axis(z) + tdir(a) * (R[i][j] + off) for j, a in enumerate(AS)] for i, z in enumerate(ZS)]
    grid(P, keepc, MW, True)
    o = finish(P_); outward_fix(o, lambda c: axis(c.z)); solid(o, .012 if lvl == 4 else .02); parts.append(o)
    # straps over the shoulders: from the front panel top over the trapezius to the back panel top
    P_ = Part("straps")
    for sx in (-1, 1):
        x = sx * (.105 if lvl == 4 else .115); pts = []
        for t in np.linspace(0, 1, 13):
            a = sx * (win - 14) * (1 - t) + sx * (180 - (win - 14)) * t   # unused; use top arc instead
        yF = (axis(zt) + tdir(sx * (win - 16)) * (torso_r(sx * (win - 16), zt) or .15)).y - off - .01
        yB = (axis(zt) + tdir(180 - sx * (win - 16)) * (torso_r(180 - sx * (win - 16), zt) or .15)).y + off + .01
        for t in np.linspace(0, 1, 14):
            y = yF + (yB - yF) * t; h = bT.ray_cast(Vector((x, y, 1.9)), Vector((0, 0, -1)), 1.0)
            ztop = h[0].z if h[0] else zt
            pts.append(Vector((x, y, max(ztop, zt) + off + .006)))
        pts = [Vector((x, yF, zt - .02))] + pts + [Vector((x, yB, zt - .02))]
        tube(pts, .05 if lvl == 4 else .065, .012 if lvl == 4 else .022, MS if lvl == 4 else MP, lambda p: Vector((0, (p.y - axis(p.z).y) * .4, 1)) if abs(p.y - axis(p.z).y) < .1 else Vector((0, p.y - axis(p.z).y, .2)))
    o = finish(P_); parts.append(o)
    # pouches on the front / back, seated on the shell
    P_ = Part("kit"); top = off + (.012 if lvl == 4 else .02)
    def onT(a, z, d): c = axis(z); n = tdir(a); p = c + n * ((torso_r(a, z) or .15) + top + d); X = Vector((0, 0, 1)).cross(n).normalized() * -1; return p, X, Vector((0, 0, 1)), n
    if lvl == 4:
        for a in (-24, 0, 24):                                   # triple rifle-mag pouch, flaps, bungee
            p, X, Y, Z = onT(a, 1.17, .028); cube(p, (.036, .062, .026), X, Y, Z, MP, .008)
            cube(p + Y * .055 + Z * .006, (.038, .016, .027), X, Y, Z, MS, .005)
        for a in (-50, 50):                                      # pistol-mag / grenade pouches at the flanks
            p, X, Y, Z = onT(a, 1.15, .022); cube(p, (.024, .045, .02), X, Y, Z, MP, .006)
        p, X, Y, Z = onT(-30, 1.33, .022); cube(p, (.028, .05, .02), X, Y, Z, MP, .007)        # radio pouch, his right chest
        cyl(p + Y * .09 + Z * .006, .005, .1, Y, MM, 6)                                         # antenna
        p, X, Y, Z = onT(24, 1.32, .016); cube(p, (.04, .034, .014), X, Y, Z, MP, .006)        # admin panel
        for a in (150, 180, 210):                                # back: hydration sleeve + two utility pouches
            p, X, Y, Z = onT(a, 1.2 if a == 180 else 1.14, .02); cube(p, (.055 if a == 180 else .03, .09 if a == 180 else .04, .02), X, Y, Z, MP, .008)
    else:
        p, X, Y, Z = onT(0, 1.25, .018); cube(p, (.13, .15, .018), X, Y, Z, MW, .012)          # front plate bag
        p, X, Y, Z = onT(180, 1.25, .018); cube(p, (.13, .16, .018), X, Y, Z, MW, .012)        # back plate bag
        for a in (-22, 0, 22):                                   # kangaroo + triple mag shingles
            p, X, Y, Z = onT(a, 1.15, .05); cube(p, (.035, .05, .02), X, Y, Z, MP, .008)
            cube(p + Y * .045 + Z * .004, (.037, .012, .021), X, Y, Z, MS, .004)
        p, X, Y, Z = onT(0, 1.36, .042); cube(p, (.07, .028, .01), X, Y, Z, MS, .005)          # name-tape / velcro panel
        p, X, Y, Z = onT(180, Z_ARMPIT + .09, .04); tube([p - X * .04 + Z * .0, p - X * .03 + Y * .03 + Z * .02, p + X * .03 + Y * .03 + Z * .02, p + X * .04], .025, .008, MS, lambda q: Z)  # drag handle
        for a in (-62, 62):                                      # side cummerbund plates
            p, X, Y, Z = onT(a, 1.15, .012); cube(p, (.05, .07, .012), X, Y, Z, MW, .008)
        # battle belt with cobra buckle and pouches
        zz = list(np.linspace(.955, 1.015, 4)); RB = fill([[torso_r(a, z) for a in AS] for z in zz]); RB = smooth_up(RB, 2)
        P2 = [[axis(z) + tdir(a) * (RB[i][j] + .022) for j, a in enumerate(AS)] for i, z in enumerate(zz)]
        Pkeep = P_; grid(P2, lambda i, j: True, MS, True)
        n0 = tdir(0); cube(axis(.985) + n0 * (RB[1][0] + .022 + .006 + .01), (.03, .022, .01), Vector((-1, 0, 0)), Vector((0, 0, 1)), n0, MM, .004)  # cobra buckle
        for a in (-48, 48, -120, 120):                              # pouches hang on the belt itself, not off his torso
            jj = int(round((a % 360) / 8)) % len(AS); n = tdir(AS[jj]); c0 = axis(.985); p = c0 + n * (RB[1][jj] + .022 + .006 + .022)
            X = Vector((0, 0, 1)).cross(n).normalized() * -1; cube(p, (.03, .04, .022), X, Vector((0, 0, 1)), n, MP, .008)
    o = finish(P_); parts.append(o)
    for o in parts: skin_from(o, JK)
    # knee pads: rigid on the shin
    for s in ("Left", "Right"):
        bL, _ = legreg(s); k = bone(s + "Leg"); P_ = Part("knee" + s)
        zs = list(np.linspace(k.z - .07, k.z + .07, 7)); As = list(np.linspace(-70, 70, 11))
        RR = fill([[ray_in(bL, Vector((k.x, k.y, z)), tdir(a), .3) for a in As] for z in zs]); RR = smooth_up(RR, 2, False)
        Pk = [[Vector((k.x, k.y, z)) + tdir(a) * (RR[i][j] + .012) for j, a in enumerate(As)] for i, z in enumerate(zs)]
        grid(Pk, lambda i, j: True, MK, False)
        o = finish(P_); outward_fix(o, lambda c: Vector((k.x, k.y, c.z))); solid(o, .014); skin_bone(o, s + "Leg"); parts.append(o)
        if lvl == 5:  # shoulder pads: shells round the upper arm, rigid on the arm bone
            bA, _ = armreg(s); h0, h1 = bone(s + "Arm"), bone(s + "Arm", True); d = (h1 - h0).normalized()
            u = Vector((1 if s == "Left" else -1, 0, 0)); u = (u - d * u.dot(d)).normalized(); w = d.cross(u).normalized()
            P_ = Part("pad" + s); ts = list(np.linspace(-.02, .2, 8)); fs = list(np.linspace(-115, 115, 13))
            def adir(f): f = math.radians(f); return u * math.cos(f) + w * math.sin(f)
            RR = fill([[ray_in(bA, h0 + d * t, adir(f), .3) for f in fs] for t in ts]); RR = smooth_up(RR, 2, False)
            Pa = [[h0 + d * t + adir(f) * (RR[i][j] + .016 + .01 * (1 - i / 7)) for j, f in enumerate(fs)] for i, t in enumerate(ts)]
            grid(Pa, lambda i, j: True, MW, False)
            o = finish(P_); outward_fix(o, lambda c: h0 + d * (c - h0).dot(d)); solid(o, .016); skin_bone(o, s + "Arm"); parts.append(o)
    for o in parts:
        for m in P_mats(o): pass
    return parts
def P_mats(o): return []

# materials for finished objects: Part keeps the list; attach after finish
_finish = finish
def finish(part, thick=None):
    o = _finish(part)
    for m in part.mats: o.data.materials.append(m)
    return o

# ================= HELMET + MASK =================
def helmet(lvl):
    global P_
    if lvl == 4: MSH = mat("a4_shell", "shell", "#1b2030", .3, .1, .05)
    else: MSH = mat("a5_shell", "shell", "#4f5639", .75, 0, .07)
    MR = mat("hw_rubber", "rubber", "#141414", .7, 0, .05); MM = mat("hw_metal", "shell", "#3a3b3d", .45, .8, .03)
    ML = mat("hw_lens", "shell", "#20272a" if lvl == 5 else "#2c2410", .08, .5, .02); MP = mat(f"a{lvl}_pouch", "canvas", "#5c5a3e" if lvl == 4 else "#6c675a", .88)
    parts = []
    AS = list(np.arange(-180, 180, 6)); NE = 22
    def emin(a):
        a = abs(((a + 180) % 360) - 180); t = min(1, max(0, (a - 40) / 45)); t = t * t * (3 - 2 * t)
        f, s, b = (8, -50, -48) if lvl == 4 else (16, -4, -16)
        if a < 85: return f + (s - f) * t
        u = min(1, (a - 85) / 60); u = u * u * (3 - 2 * u); return s + (b - s) * u
    EG = [[emin(a) + (88 - emin(a)) * i / (NE - 1) for a in AS] for i in range(NE)]
    R = fill([[ray_in(bH, HEADC, hdir(a, EG[i][j]), .4) for j, a in enumerate(AS)] for i in range(NE)]); R = smooth_up(R, 3)
    off = .03 if lvl == 4 else .024
    P_ = Part("shell"); P = [[HEADC + hdir(a, EG[i][j]) * (R[i][j] + off) for j, a in enumerate(AS)] for i in range(NE)]
    grid(P, lambda i, j: True, MSH, True)
    o = finish(P_); outward_fix(o, lambda c: HEADC); solid(o, .012 if lvl == 4 else .01); parts.append(o)
    ES = [88]
    P_ = Part("cap")                                             # closes the crown
    top = [HEADC + hdir(a, 88) * (R[-1][j] + off + (.012 if lvl == 4 else .01)) for j, a in enumerate(AS)]
    bm = P_.bm; vs = [bm.verts.new(p) for p in top]; f = bm.faces.new(vs[::-1] if lvl else vs); f.material_index = P_.mi(MSH)
    o = finish(P_); parts.append(o)
    P_ = Part("gear")
    def onH(a, e, d): n = hdir(a, e); return HEADC + n * ((ray_in(bH, HEADC, n, .4) or .1) + d), n
    def frame(n): X = Vector((0, 0, 1)).cross(n).normalized() * -1; Y = n.cross(X).normalized() * -1; return X, -Y if Y.z < 0 else Y, n
    # gas mask face piece sampled on his face, over the balaclava, under the glasses line
    FA, FE = list(np.linspace(-62, 62, 13)), list(np.linspace(-58, -6, 9))
    RF = fill([[ray_in(bH, HEADC, hdir(a, e), .4) for a in FA] for e in FE]); RF = smooth_up(RF, 2, False)
    PF = [[HEADC + hdir(a, e) * (RF[i][j] + .014 + .02 * max(0, 1 - abs(a) / 40) * max(0, 1 - abs(e + 32) / 26)) for j, a in enumerate(FA)] for i, e in enumerate(FE)]
    grid(PF, lambda i, j: True, MR, False)
    mo = finish(P_); outward_fix(mo, lambda c: HEADC); solid(mo, .01); parts.append(mo)
    P_ = Part("bits")
    if lvl == 4:
        p, n = onH(0, -34, .05); cyl(p, .036, .034, n, MM, 16); cyl(p + n * .02, .03, .008, n, MR, 16)       # front filter canister
        p, n = onH(0, -18, .035); X, Y, Z = frame(n); cube(p, (.022, .014, .012), X, Y, Z, MR, .004)        # exhale valve
        # moto goggles in front of the eyes, outside the glasses
        for sx in (-1, 1):
            n = hdir(sx * 20, 6); hg = bHG.ray_cast(HEADC + n * .4, -n, .4); r = max((.4 - hg[3]) if hg[0] else 0, ray_in(bH, HEADC, n, .4) or .1)
            p = HEADC + n * (r + .022); cyl(p, .03, .022, n, MR, 16); cyl(p + n * .012, .025, .004, n, ML, 16)
        n0 = hdir(0, 6); hg = bHG.ray_cast(HEADC + n0 * .4, -n0, .4); r0 = max((.4 - hg[3]) if hg[0] else 0, ray_in(bH, HEADC, n0, .4) or .1)
        X, Y, Z = frame(n0); cube(HEADC + n0 * (r0 + .024), (.012, .008, .008), X, Y, Z, MR, .003)
        # goggle strap round the shell
        sp = [HEADC + hdir(a, 10) * ((ray_in(bH, HEADC, hdir(a, 10), .4) or .1) + off + .014) for a in np.linspace(32, 328, 34)]
        tube(sp, .028, .005, MR, lambda q: q - HEADC)
        p, n = onH(180, -30, off + .02); X, Y, Z = frame(n)                                                    # padded neck roll
        cube(p, (.08, .022, .02), X, Y, Z, MP, .015)
    else:
        for sx in (-1, 1):                                                                                       # twin filters
            p, n = onH(sx * 38, -38, .03); d = (n + Vector((sx * .5, 0, -.2))).normalized(); cyl(p + d * .02, .034, .04, d, MM, 16); cyl(p + d * .043, .029, .008, d, MR, 16)
        p, n = onH(0, -30, .03); X, Y, Z = frame(n); cube(p, (.02, .02, .014), X, Y, Z, MR, .005)
        # rails, NVG shroud, counterweight
        for sx in (-1, 1):
            rp = [HEADC + hdir(sx * a, 2) * ((ray_in(bH, HEADC, hdir(sx * a, 2), .4) or .1) + off + .016) for a in np.linspace(60, 130, 9)]
            tube(rp, .014, .008, MM, lambda q: q - HEADC)
        p, n = onH(0, 40, off + .02); X, Y, Z = frame(n); cube(p, (.03, .022, .012), X, Y, Z, MM, .005)
        p, n = onH(180, 18, off + .028); X, Y, Z = frame(n); cube(p, (.045, .03, .018), X, Y, Z, MP, .01)
        # helmet cover band
        bp = [HEADC + hdir(a, 30) * ((ray_in(bH, HEADC, hdir(a, 30), .4) or .1) + off + .012) for a in np.linspace(0, 351, 40)]
        tube(bp + [bp[0]], .03, .004, mat("hw_rubber", "rubber", "#141414"), lambda q: q - HEADC)
    o = finish(P_); parts.append(o)
    for o in parts: skin_bone(o, "Head")
    return parts

# ================= BACKPACK =================
def backpack(lvl):
    global P_
    MB = mat(f"b{lvl}_canvas", "canvas", "#5a4a34" if lvl == 4 else "#5b5a40", .9, 0, .08)
    MW = mat(f"b{lvl}_web", "web", "#4a3e2c" if lvl == 4 else "#4d4c36", .9)
    MS = mat(f"b{lvl}_strap", "web", "#2b2720", .9, 0, .04); MM = mat("hw_metal", "shell", "#3a3b3d", .45, .8, .03)
    MR = mat("hw_rubber", "rubber", "#141414", .7, 0, .05)
    zc = 1.29 if lvl == 4 else 1.33
    yb = max((axis(z) + tdir(180) * (torso_r(180, z) or .15)).y for z in np.linspace(zc - .15, zc + .15, 7)) + .045 + (.0 if lvl == 4 else .012)
    X, Y, Z = Vector((-1, 0, 0)), Vector((0, 0, 1)), Vector((0, 1, 0))     # Z = away from his back (+Y)
    P_ = Part("bag")
    if lvl == 4:
        w, h, d = .15, .2, .075; c = Vector((0, yb + d, zc))
        cube(c, (w, h, d), X, Y, Z, MB, .045)
        cube(c + Z * (d + .016) + Y * -.06, (.11, .09, .018), X, Y, Z, MW, .014)            # MOLLE front pouch
        cube(c + Z * (d + .012) + Y * .1, (.09, .045, .012), X, Y, Z, MB, .01)              # admin pocket
        for sx in (-1, 1):
            cube(c + X * sx * (w + .018) + Y * -.05, (.02, .08, .05), X, Y, Z, MB, .012)     # side pockets
            tube([c + X * sx * .09 + Y * (h - .02) + Z * (d + .004), c + X * sx * .09 + Y * -(h - .03) + Z * (d + .004)], .022, .005, MS, lambda q: Z)
        tube([c + X * -.05 + Y * (h + .004), c + Y * (h + .03), c + X * .05 + Y * (h + .004)], .02, .008, MS, lambda q: Y)   # grab handle
        hs = h
    else:
        w, h, d = .17, .31, .1; c = Vector((0, yb + d, zc + .02))
        cube(c, (w, h, d), X, Y, Z, MB, .05)
        for k in range(3): cube(c + Z * (d + .014) + Y * (-.18 + k * .14), (.13, .055, .014), X, Y, Z, MW, .012)    # MOLLE pouches stacked
        cyl(c + Y * (h + .055) + Z * .0, .055, .3, X, mat("b5_roll", "canvas", "#3e4a33", .9), 16)                 # bedroll on top
        for sx in (-1, 1):
            tube([c + X * sx * .1 + Y * (h + .1) + Z * .06, c + X * sx * .1 + Y * (h + .1) + Z * -.06], .02, .006, MS, lambda q: Y)
            cyl(c + X * sx * (w + .035) + Y * -.12, .032, .19, Y, mat("b5_bottle", "shell", "#3a4030", .6), 12)        # side bottles
            cube(c + X * sx * (w + .02) + Y * .12, (.022, .09, .06), X, Y, Z, MB, .015)
            cyl(c + X * sx * (w + .006) + Z * -d + Y * 0, .009, 2 * h + .08, Y, MM, 8)                            # frame tubes
            tube([c + X * sx * .1 + Y * (h + .02) + Z * (d + .004), c + X * sx * .1 + Y * -(h - .03) + Z * (d + .004)], .024, .005, MS, lambda q: Z)
        cube(c + Y * -(h + .02) + Z * -.02, (w - .02, .03, d * .8), X, Y, Z, MW, .02)        # hip pad base
        sweep_pts = [c + X * .12 + Y * (h + .02) + Z * -.04, c + X * .2 + Y * (h + .13) + Z * .02, c + X * .13 + Y * (h + .2) + Z * .1]
        tube(sweep_pts, .016, .016, MR, lambda q: Z)                                         # hose over the top
        hs = h
    # shoulder straps from the pack top over his shoulders down the front onto the vest
    for sx in (-1, 1):
        x = sx * .1; pts = [Vector((x, yb + .005, c.z + hs - .03))]
        for t in np.linspace(.15, .85, 8):
            y = (yb - .02) + (axis(1.4).y - .17 - (yb - .02)) * t; hh = bT.ray_cast(Vector((x, y, 1.9)), Vector((0, 0, -1)), 1.0)
            pts.append(Vector((x, y, (hh[0].z if hh[0] else 1.5) + .05)))
        fy = (axis(1.36) + tdir(sx * 30) * (torso_r(sx * 30, 1.36) or .15)).y - .05
        pts.append(Vector((x * 1.05, fy, 1.36)))
        tube(pts, .045, .01, MS, lambda q: Vector((0, (q.y - axis(q.z).y) * .5, 1)) if abs(q.y - axis(q.z).y) < .1 else Vector((0, q.y - axis(q.z).y, .1)))
    o = finish(P_); skin_bone(o, "Spine2"); return [o]

# ================= build, bind, export =================
SETS = {"a4_vest": lambda: vest(4), "a4_helmet": lambda: helmet(4), "a4_bag": lambda: backpack(4),
        "a5_vest": lambda: vest(5), "a5_helmet": lambda: helmet(5), "a5_bag": lambda: backpack(5)}
BUILT = {}
for name, fn in SETS.items():
    parts = fn()
    for o in parts:
        if not o.data.uv_layers: uvbox(o)
    o = join(parts, name)
    act(o); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    for v in o.data.vertices:                      # clean tiny weights
        pass
    bind(o); BUILT[name] = o
    tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    print("PIECE", name, "tris", tris, "groups", [g.name for g in o.vertex_groups][:8], "mats", [m.name for m in o.data.materials])
def export(o, path):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    o.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format="GLB", export_skins=True, export_animations=False,
                              export_apply=False, export_yup=True, export_image_format="JPEG", export_jpeg_quality=85, export_morph=False)
for name, o in BUILT.items(): export(o, f"{OUT}/{name}.glb")

# ================= proofs =================
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 12; sc.render.resolution_x = 520; sc.render.resolution_y = 800
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[1].default_value = .45
for loc, e in (((2, -3, 3), 500), ((-2, 3, 2.5), 400), ((-3, -1, 1), 150), ((3, 2, 1.5), 200)):
    bpy.ops.object.light_add(type="AREA", location=loc); L = bpy.context.object; L.data.energy = e; L.data.size = 2
    L.rotation_euler = (Vector((0, 0, 1.2)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
def cam(loc, tgt, lens):
    bpy.ops.object.camera_add(location=loc); c = bpy.context.object; c.data.lens = lens
    c.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.camera = c; return c
VIEWS = (("front", (1.0, -3.0, 1.35), (0, 0, 1.0), 42), ("back", (-1.0, 3.0, 1.35), (0, 0, 1.0), 42), ("side", (3.1, -.3, 1.4), (0, 0, 1.0), 42), ("head", (.35, -.95, 1.72), (0, 0, 1.6), 55))
def show(lvl):
    for n, o in BUILT.items(): o.hide_render = not n.startswith(f"a{lvl}_")
for lvl in (4, 5):
    show(lvl)
    for tag, loc, tgt, lens in VIEWS:
        cam(loc, tgt, lens); sc.render.filepath = f"{OUT}/proof{lvl}_{tag}.png"; bpy.ops.render.render(write_still=True)
# bend test: spine forward, arm raised, knee bent
pb = rig.pose.bones
for b, e in (("Spine1", (math.radians(25), 0, 0)), ("LeftArm", (0, 0, math.radians(-55))), ("RightUpLeg", (math.radians(-50), 0, 0)), ("RightLeg", (math.radians(70), 0, 0))):
    pb[b].rotation_mode = "XYZ"; pb[b].rotation_euler = e
bpy.context.view_layer.update()
for lvl in (4, 5):
    show(lvl); cam((2.2, -2.4, 1.4), (0, 0, 1.0), 40); sc.render.filepath = f"{OUT}/proof{lvl}_bend.png"; bpy.ops.render.render(write_still=True)
for b in pb: b.rotation_euler = (0, 0, 0); b.rotation_quaternion = (1, 0, 0, 0)
bpy.context.view_layer.update()
# icons: each piece alone on a clear backdrop
sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = 512
for o in CHAR: o.hide_render = True
for n, o in BUILT.items():
    for m, x in BUILT.items(): x.hide_render = (m != n)
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]; ctr = sum(bb, Vector()) / 8; size = max((max(v[i] for v in bb) - min(v[i] for v in bb)) for i in range(3))
    dirv = Vector((.55, -1, .3)) if "bag" not in n else Vector((-.55, 1, .3))
    cam(ctr + dirv.normalized() * size * 3.0, ctr, 50); sc.render.filepath = f"{OUT}/icon_{n}.png"; bpy.ops.render.render(write_still=True)
print("DONE")
