# art/cz-armor/lvl4.py: CONFLICT ZONE ур.4 light kit, realistic, fitted to the realistic CZ fighter (cz_soldier.glb, mpfb on Human.rig).
# a4h FAST high-cut charcoal helmet + smoked goggles pushed up + comms headset; a4v olive plate carrier / chest rig; a4b small olive assault pack.
# Design from art/roblox-cz/lvl4.py; fitting/skinning as art/armor6/fit6.py (ray-conformed to his surface, weights by data transfer from his suit).
# Variants: base, cobra (near-black + bold yellow trims/stripes), steel (navy). Run: blender -b --factory-startup --python-exit-code 1 --python art/cz-armor/lvl4.py
import bpy, bmesh, math, os, sys, random
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from PIL import Image, ImageDraw, ImageFilter
OUT = "/workspace/czarmor/lvl4"; TEX = OUT + "/tex"; os.makedirs(TEX, exist_ok=True)
STOP = os.environ.get("STOP", "")
random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/workspace/czsoldier/cz_soldier.glb")
for o in list(bpy.context.scene.objects):
    if o.name.startswith("Icosphere"): bpy.data.objects.remove(o)
rig = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
JK = bpy.data.objects["Human.male_casualsuit05"]; BODY = bpy.data.objects["Human"]
CHAR = [o for o in bpy.context.scene.objects if o.type == "MESH"]
dg = bpy.context.evaluated_depsgraph_get()
BV_JK = BVHTree.FromObject(JK, dg); BV_BODY = BVHTree.FromObject(BODY, dg)
def cast(o, d, bvs=(BV_JK, BV_BODY), far=2.0):
    best = None
    for bv in bvs:
        h = bv.ray_cast(Vector(o), Vector(d).normalized(), far)
        if h[0] is not None and (best is None or h[3] < best[3]): best = h
    return best
def bone(n): return rig.matrix_world @ rig.data.bones[n].matrix_local

# ======================= textures (numpy, procedural) =======================
def smooth_noise(n, cells, seed):
    r = np.random.default_rng(seed).random((cells, cells)).astype(np.float32)
    r = np.tile(r, (3, 3))
    im = Image.fromarray((r * 255).astype(np.uint8)).resize((n * 3, n * 3), Image.BICUBIC)
    return np.asarray(im, np.float32)[n:2 * n, n:2 * n] / 255.0
def fbm(n, seed, oct=(4, 8, 16, 32, 64, 128)):
    a = sum(smooth_noise(n, c, seed + i) * (0.6 ** i) for i, c in enumerate(oct)); return (a - a.min()) / (a.max() - a.min() + 1e-6)
def weave(n, p):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    ch = ((x // p + y // p) % 2).astype(bool)
    a = np.abs(np.sin(np.pi * (y % p) / p)); b = np.abs(np.sin(np.pi * (x % p) / p))
    return np.where(ch, a, b) * 0.8 + 0.2
def ribs(n, p):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32); return 0.55 + 0.45 * np.abs(np.sin(np.pi * y / p))
def scratches(n, seed, count, col=1.0, w=(1, 2)):
    im = Image.new("L", (n, n), 0); d = ImageDraw.Draw(im); r = random.Random(seed)
    for _ in range(count):
        x, y = r.random() * n, r.random() * n; a = r.random() * 6.28; L = r.random() * n * 0.08 + 4
        pts = [(x, y)]
        for k in range(4): x += math.cos(a) * L / 4; y += math.sin(a) * L / 4; a += r.uniform(-.3, .3); pts.append((x, y))
        d.line(pts, fill=int(255 * col * r.uniform(.4, 1)), width=r.randint(*w))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(0.6)), np.float32) / 255.0
def to_png(rgb, name):
    p = f"{TEX}/{name}.png"; Image.fromarray(np.clip(rgb * 255, 0, 255).astype(np.uint8)).save(p); return p
def normal_png(h, name, k=2.0):
    gy, gx = np.gradient(h); nx, ny = -gx * k, gy * k; nz = np.ones_like(h)
    L = np.sqrt(nx * nx + ny * ny + nz * nz); rgb = np.dstack([nx / L, ny / L, nz / L]) * 0.5 + 0.5
    return to_png(rgb, name)
def albedo(kind, col, wear, seed, n):
    c = np.array(col, np.float32) / 255.0; w = np.array(wear, np.float32) / 255.0
    lo = fbm(n, seed, (3, 6, 12)); hi = fbm(n, seed + 50, (64, 128, 256))
    if kind == "cordura":
        h = weave(n, 6); v = (0.80 + 0.2 * h) * (0.88 + 0.2 * lo) * (0.95 + 0.08 * hi)
        sc = np.clip((fbm(n, seed + 7, (8, 16, 32)) - 0.72) * 5, 0, 1) * hi   # rubbed patches
        out = c * v[..., None]; out = out * (1 - sc[..., None] * .6) + w * sc[..., None] * .6
    elif kind == "web":
        h = ribs(n, 5); out = c * ((0.78 + 0.25 * h) * (0.9 + 0.15 * lo))[..., None]
    elif kind == "paint":   # scuffed paint: grain, rubs, scratches to primer and bare
        v = (0.9 + 0.12 * hi) * (0.94 + 0.1 * lo)
        s = np.clip(scratches(n, seed, 260) + np.clip((fbm(n, seed + 9, (16, 32, 64)) - 0.74) * 4, 0, 1) * hi, 0, 1)
        out = c * v[..., None]; out = out * (1 - s[..., None]) + w * s[..., None]
    elif kind == "metal":
        y, x = np.mgrid[0:n, 0:n]; st = smooth_noise(n, 256, seed)[:, :1].repeat(n, 1) if False else np.repeat(np.random.default_rng(seed).random((n, 1)), n, 1)
        v = 0.85 + 0.15 * st * 0.6 + 0.1 * lo; s = scratches(n, seed, 120, 1.0, (1, 1))
        out = c * v[..., None] * (1 - s[..., None] * .3) + w * s[..., None] * .3
    elif kind == "velcro":
        out = c * ((0.75 + 0.35 * hi ** 1.5) * (0.9 + 0.15 * lo))[..., None]
    elif kind == "rubber":
        out = c * ((0.88 + 0.14 * hi) * (0.93 + 0.1 * lo))[..., None]
    else:  # plastic / smooth
        out = c * ((0.92 + 0.1 * lo) * (0.97 + 0.05 * hi))[..., None]
    return out
NWEAVE = None
def weave_normal():
    global NWEAVE
    if NWEAVE is None:
        n = 512; h = weave(n, 6) * 0.7 + fbm(n, 3, (64, 128)) * 0.3
        NWEAVE = bpy.data.images.load(normal_png(h, "n_weave", 3.0)); NWEAVE.colorspace_settings.name = "Non-Color"
    return NWEAVE
NRIB = None
def rib_normal():
    global NRIB
    if NRIB is None:
        NRIB = bpy.data.images.load(normal_png(ribs(256, 5), "n_rib", 3.0)); NRIB.colorspace_settings.name = "Non-Color"
    return NRIB

# ======================= palette: key -> (kind, rgb, wear rgb, rough, metal, size, normal) =======================
PAL = {
 "fabric":  ("cordura", (74, 78, 57),  (120, 118, 96), .88, 0, 1024, "weave"),
 "fabricD": ("cordura", (52, 56, 41),  (96, 96, 78),  .9, 0, 512, "weave"),
 "pouch":   ("cordura", (84, 87, 64),  (128, 124, 100), .88, 0, 1024, "weave"),
 "flap":    ("cordura", (80, 83, 61),  (126, 122, 98), .88, 0, 512, "weave"),
 "web":     ("web",     (60, 64, 47),  (60, 64, 47),  .85, 0, 256, "rib"),
 "bind":    ("web",     (50, 54, 39),  (50, 54, 39),  .85, 0, 256, "rib"),
 "velcro":  ("velcro",  (58, 61, 47),  (58, 61, 47),  .98, 0, 256, None),
 "plastic": ("plastic", (24, 25, 24),  (24, 25, 24),  .55, 0, 256, None),
 "rubber":  ("rubber",  (22, 23, 23),  (22, 23, 23),  .75, 0, 256, None),
 "metal":   ("metal",   (128, 130, 132), (190, 190, 190), .35, 1, 256, None),
 "paint":   ("paint",   (40, 42, 42),  (92, 90, 84),  .62, 0, 1024, None),
 "head":    ("cordura", (60, 62, 50),  (100, 100, 84), .8, 0, 512, "weave"),
 "cup":     ("plastic", (44, 46, 38),  (44, 46, 38),  .5, 0, 256, None),
 "mag":     ("plastic", (30, 30, 31),  (70, 70, 70),  .5, 0, 256, None),
 "red":     ("web",     (150, 30, 24), (150, 30, 24), .8, 0, 128, "rib"),
 "smoke":   ("plastic", (14, 16, 19),  (14, 16, 19),  .04, 0, 64, None),
 "bag":     ("cordura", (68, 72, 52),  (116, 114, 92), .88, 0, 1024, "weave"),
 "stripe":  ("web",     (250, 196, 12), (250, 196, 12), .45, 0, 128, None),
}
YEL = (250, 196, 12)
def variant_spec(key, v):
    kind, col, wear, r, m, n, nm = PAL[key]
    if v == "cobra":
        if key in ("fabric", "pouch", "bag", "head", "fabricD"): col, wear = (30, 30, 32), (78, 76, 70)
        elif key == "paint": col, wear, r = (24, 24, 26), (80, 78, 72), .45
        elif key in ("flap", "web", "bind", "stripe"): col, wear, r = YEL, YEL, .45
        elif key == "velcro": col = wear = (36, 36, 38)
        elif key == "cup": col = wear = (30, 30, 32)
    if v == "steel" and key not in ("smoke", "red"):
        L = (0.3 * col[0] + 0.59 * col[1] + 0.11 * col[2]) / 255; t = 0.55 + 1.4 * L
        col = tuple(int(min(255, c * t)) for c in (26, 38, 72)); wear = tuple(int(min(255, c * 1.9)) for c in col)
        if key == "metal": col, wear = (70, 84, 112), (150, 160, 180)
        m = 0.3 if key in ("paint", "cup", "plastic") else m; r = min(r, .6) if key == "paint" else r
    return kind, col, wear, r, m, n, nm
MATS = {}
def mat(key, v="base"):
    k = (key, v)
    if k in MATS: return MATS[k]
    kind, col, wear, r, m, n, nm = variant_spec(key, v)
    M = bpy.data.materials.new(f"{key}_{v}"); M.use_nodes = True; M["key"] = key
    nt = M.node_tree; b = nt.nodes["Principled BSDF"]
    img = bpy.data.images.load(to_png(albedo(kind, col, wear, hash(key) % 997, n), f"{key}_{v}"))
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = img; nt.links.new(t.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = r; b.inputs["Metallic"].default_value = m
    if key == "smoke": b.inputs["Specular IOR Level"].default_value = 0.8
    if v == "cobra" and col == YEL:
        b.inputs["Emission Color"].default_value = (1.0, 0.55, 0.004, 1); b.inputs["Emission Strength"].default_value = 0.25
    if nm:
        nt_ = nt.nodes.new("ShaderNodeTexImage"); nt_.image = weave_normal() if nm == "weave" else rib_normal()
        nn = nt.nodes.new("ShaderNodeNormalMap"); nn.inputs["Strength"].default_value = 0.6
        nt.links.new(nt_.outputs[0], nn.inputs["Color"]); nt.links.new(nn.outputs[0], b.inputs["Normal"])
    MATS[k] = M; return M

# ======================= mesh helpers =======================
PIECE = {"a4h": [], "a4v": [], "a4b": []}; CUR = ["a4h"]; COBRA_ONLY = set()
def link(o, key):
    bpy.context.scene.collection.objects.link(o); o.data.materials.append(mat(key)); PIECE[CUR[0]].append(o); return o
def from_bm(name, bm, key, tile=0.12, uvmode="box"):
    me = bpy.data.meshes.new(name)
    if uvmode == "box":
        uv = bm.loops.layers.uv.verify()
        for f in bm.faces:
            nx, ny, nz = (abs(c) for c in f.normal)
            for l in f.loops:
                p = l.vert.co
                l[uv].uv = (p.y / tile, p.z / tile) if nx >= ny and nx >= nz else ((p.x / tile, p.z / tile) if ny >= nz else (p.x / tile, p.y / tile))
    for f in bm.faces: f.smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); return link(o, key)
def frame(p, n, up=(0, 0, 1)):
    z = Vector(n).normalized(); u = Vector(up); y = (u - z * u.dot(z)).normalized() if abs(u.dot(z)) < .99 else Vector((0, 1, 0))
    x = y.cross(z); M = Matrix((x, y, z)).transposed().to_4x4(); M.translation = Vector(p); return M
def rbox(name, w, h, d, M, key, bev=.004, seg=2, tile=.12, taper=1.0):
    """box w(x) h(y) d(z), back face at z=0 (on the host surface), bevelled; M = frame()"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co.x *= w; v.co.y *= h; v.co.z = (v.co.z + .5) * d
        if v.co.z > d * .5 and taper != 1.0: v.co.x *= taper; v.co.y *= taper
    if bev: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bev, w * .45, h * .45, d * .45), segments=seg, profile=.5, affect="EDGES")
    bm.transform(M); bm.normal_update(); return from_bm(name, bm, key, tile)
def cyl(name, r, h, M, key, seg=16, bev=.002, r2=None):
    """cylinder along local z from 0..h"""
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, h / 2))
    if bev: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if not e.is_manifold or abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6], offset=bev, segments=1, affect="EDGES")
    bm.transform(M); bm.normal_update(); return from_bm(name, bm, key, .06)
def tube(name, pts, r, key, seg=8, rr=None):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; sp = cu.splines.new("NURBS" if len(pts) > 2 else "POLY")
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
    if len(pts) > 2: sp.use_endpoint_u = True; sp.order_u = 3
    cu.bevel_depth = r; cu.bevel_resolution = 2; cu.resolution_u = 6; cu.use_fill_caps = True
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    bm = bmesh.new(); bm.from_mesh(me); return from_bm(name, bm, key, .05)
def sheet(name, P, key, thick, closed_u=False, out=None, bev=.0025, tile=.12, uv=None, sidekey=None):
    """P: (nu,nv,3) points on a surface; solidified `thick` toward `out` (fn p->outward vec)."""
    nu, nv = P.shape[:2]; bm = bmesh.new(); V = [[bm.verts.new(P[i, j]) for j in range(nv)] for i in range(nu)]
    uvl = bm.loops.layers.uv.verify(); su = np.zeros((nu, nv)); sv = np.zeros((nu, nv))
    for i in range(1, nu): su[i] = su[i - 1] + np.linalg.norm(P[i] - P[i - 1], axis=1)
    for j in range(1, nv): sv[:, j] = sv[:, j - 1] + np.linalg.norm(P[:, j] - P[:, j - 1], axis=1)
    if uv is not None: su, sv = uv
    for i in range(nu - (0 if closed_u else 1)):
        i2 = (i + 1) % nu
        for j in range(nv - 1):
            f = bm.faces.new((V[i][j], V[i2][j], V[i2][j + 1], V[i][j + 1]))
            for l, (a, b) in zip(f.loops, ((i, j), (i2, j), (i2, j + 1), (i, j + 1))):
                l[uvl].uv = ((su[a, b] if not (closed_u and a == 0 and i2 == 0) else su[nu - 1, b] + np.linalg.norm(P[0, b] - P[nu - 1, b])) / tile, sv[a, b] / tile)
    bm.normal_update()
    if out is not None:
        bm.faces.ensure_lookup_table(); f0 = bm.faces[len(bm.faces) // 2]
        if f0.normal.dot(Vector(out(f0.calc_center_median()))) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.normal_update()
    if thick:
        r = bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=-thick)   # outward along normals
    bm.normal_update()
    if bev and thick:
        ed = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.8]
        bmesh.ops.bevel(bm, geom=ed, offset=min(bev, thick * .45), segments=1, affect="EDGES")
    return from_bm(name, bm, key, tile, uvmode="keep")
def smooth_grid(R, MIN, passes=8, wrap_u=False):
    for _ in range(passes):
        S = R.copy()
        if wrap_u: S[:, 1:-1] = (np.roll(R, 1, 0) + np.roll(R, -1, 0) + R[:, :-2] + R[:, 2:] + R[:, 1:-1] * 2)[:, 1:-1] / 6 if False else (np.roll(R, 1, 0)[:, 1:-1] + np.roll(R, -1, 0)[:, 1:-1] + R[:, :-2] + R[:, 2:] + 2 * R[:, 1:-1]) / 6
        else: S[1:-1, 1:-1] = (R[:-2, 1:-1] + R[2:, 1:-1] + R[1:-1, :-2] + R[1:-1, 2:] + 2 * R[1:-1, 1:-1]) / 6
        R = np.maximum(S, MIN)
    return R

# ======================= a4h: FAST high-cut helmet =======================
CUR[0] = "a4h"
HC = Vector((0, -0.04, 1.672))           # cranium centre (measured: head top 1.781, brow y -0.155)
PH = np.radians(np.arange(0, 360, 5.0)); EL = np.radians(np.arange(-24, 91, 3.0))
def hdir(p, e): return Vector((math.sin(p) * math.cos(e), -math.cos(p) * math.cos(e), math.sin(e)))
HIT = np.full((len(PH), len(EL)), .1)
for i, p in enumerate(PH):
    for j, e in enumerate(EL):
        d = hdir(p, e); h = cast(HC + d * .5, -d, (BV_BODY,), .6)
        if h: HIT[i, j] = (h[0] - HC).length
HR_ = smooth_grid(HIT + .021, HIT + .02, 14, wrap_u=True)
def hR(p, e):
    fi = (p % (2 * math.pi)) / math.radians(5); fj = (math.degrees(e) + 24) / 3
    i0 = int(fi) % len(PH); i1 = (i0 + 1) % len(PH); a = fi - int(fi); j0 = max(0, min(len(EL) - 2, int(fj))); b = min(1, max(0, fj - j0))
    return (HR_[i0, j0] * (1 - a) + HR_[i1, j0] * a) * (1 - b) + (HR_[i0, j0 + 1] * (1 - a) + HR_[i1, j0 + 1] * a) * b
def hpt(p, e, raise_=0): return HC + hdir(p, e) * (hR(p, e) + raise_)
CUT = [(0, 9), (35, 10), (58, 15), (72, 27), (108, 27), (122, 16), (145, -3), (180, -13)]   # high cut: up over the ears, down at the nape
def elmin(p):
    a = abs(((math.degrees(p) + 180) % 360) - 180)
    for (a0, e0), (a1, e1) in zip(CUT, CUT[1:]):
        if a <= a1: t = (a - a0) / (a1 - a0); t = t * t * (3 - 2 * t); return math.radians(e0 + (e1 - e0) * t)
    return math.radians(CUT[-1][1])
def hout(p): return (Vector(p) - HC)
def hstrip(name, p0, p1, e0, e1, raise_, thick, key, nu=24, nv=6, bev=.002, tile=.08):
    """a band on the shell between azimuths p0..p1 (deg) and elevations e0..e1 (deg or fn(phi rad)->deg)."""
    P = np.zeros((nu, nv, 3))
    for i in range(nu):
        p = math.radians(p0 + (p1 - p0) * i / (nu - 1)); a = e0(p) if callable(e0) else e0; b = e1(p) if callable(e1) else e1
        for j in range(nv): P[i, j] = hpt(p, math.radians(a + (b - a) * j / (nv - 1)), raise_)
    return sheet(name, P, key, thick, out=hout, bev=bev, tile=tile)
# shell
NU, NV = 72, 22
P = np.zeros((NU, NV, 3))
for i in range(NU):
    p = 2 * math.pi * i / NU; e0 = elmin(p)
    for j in range(NV):
        t = j / (NV - 1); e = e0 + (math.radians(89.3) - e0) * (1 - (1 - t) ** 1.4); P[i, j] = hpt(p, e)
shell = sheet("h_shell", P, "paint", .011, closed_u=True, out=hout, bev=.003, tile=.25)
# rubber edge bead round the rim
rim = [tuple(hpt(2 * math.pi * i / 48, elmin(2 * math.pi * i / 48) + math.radians(.6), .005)) for i in range(49)]
tube("h_rim", rim, .0065, "rubber", seg=6)
# ARC side rails with slots + bolts, both sides; bungee hooks
dE = lambda d: (lambda p: math.degrees(elmin(p)) + d)
for s, nm in ((1, "L"), (-1, "R")):
    a0, a1 = (52, 132) if s > 0 else (-132, -52)
    hstrip(f"h_rail{nm}", a0, a1, lambda p: max(math.degrees(elmin(p)) + 4, 14 if abs(math.degrees(p)) < 70 else 30), lambda p: max(math.degrees(elmin(p)) + 4, 14 if abs(math.degrees(p)) < 70 else 30) + 10, .010, .011, "plastic", nu=30, nv=4)
    for k in range(5):
        ph = math.radians(s * (62 + k * 15)); el = math.radians(max(math.degrees(elmin(ph)) + 4, 14 if abs(math.degrees(ph)) < 70 else 30) + 5)
        q = hpt(ph, el, .021); n = hdir(ph, el)
        rbox(f"h_slot{nm}{k}", .014, .006, .003, frame(q, n), "rubber", bev=.001, seg=1)
    for k in (0, 1):
        ph = math.radians(s * (57 + k * 70)); el = math.radians(max(math.degrees(elmin(ph)) + 4, 14 if abs(math.degrees(ph)) < 70 else 30) + 5)
        cyl(f"h_bolt{nm}{k}", .0055, .004, frame(hpt(ph, el, .02), hdir(ph, el)), "metal", seg=10, bev=.001)
# velcro fields: crown (loop field) and rear; IR tab
hstrip("h_velT", -28, 28, 46, 74, .0, .004, "velcro", nu=14, nv=8)
hstrip("h_velB", 150, 210, 4, 30, .0, .004, "velcro", nu=14, nv=8)
pt = hpt(math.radians(8), math.radians(62), .004); rbox("h_irtab", .022, .016, .006, frame(pt, hdir(math.radians(8), math.radians(62)), (0, -1, .3)), "plastic", bev=.002)
# NVG shroud: plate on the brow curve, two screws
hstrip("h_shroud", -16, 16, 36, 50, .0, .006, "plastic", nu=10, nv=6, bev=.002)
q = hpt(0, math.radians(43), .006); rbox("h_shroudM", .03, .018, .012, frame(q, hdir(0, math.radians(43))), "plastic", bev=.003)
for s in (-1, 1): cyl(f"h_scr{s}", .004, .003, frame(hpt(math.radians(s * 11), math.radians(47), .006), hdir(math.radians(s * 11), math.radians(47))), "metal", seg=8, bev=0)
# goggles pushed up on the brow: band around the shell, foam-backed frame, two smoked lenses, vents
hstrip("h_gband", 38, 322, lambda p: max(math.degrees(elmin(p)) + 4, 14 if 70 < abs(((math.degrees(p) + 180) % 360) - 180) < 110 else 13) + 10, lambda p: max(math.degrees(elmin(p)) + 4, 14) + 18 if False else max(math.degrees(elmin(p)) + 4, 14 if 70 < abs(((math.degrees(p) + 180) % 360) - 180) < 110 else 13) + 16, .013, .003, "web", nu=48, nv=3)
GE0, GE1 = 13, 31
hstrip("h_gframe", -44, 44, lambda p: GE0 - 4 * math.cos(p * 2.2), lambda p: GE1 - 2 * abs(math.sin(p * 2)), .006, .022, "rubber", nu=28, nv=7, bev=.004)
for s in (-1, 1):
    a, b = (-39, -4) if s < 0 else (4, 39)
    hstrip(f"h_lens{s}", a, b, lambda p: GE0 - 3 * math.cos(p * 2.2) + 2.2, lambda p: GE1 - 2 * abs(math.sin(p * 2)) - 2.5, .0285, .003, "smoke", nu=16, nv=5, bev=.001)
    for k in range(3):
        ph = math.radians(s * (14 + k * 9)); rbox(f"h_vent{s}{k}", .008, .003, .002, frame(hpt(ph, math.radians(GE1 - 1.5), .028), hdir(ph, math.radians(GE1 - 1.5))), "plastic", bev=0)
# comms headset: cups over the ears below the cut, rubber seals, arms up to the rails, PTT knob, boom mic on the left
for s, nm in ((1, "L"), (-1, "R")):
    ear = cast(Vector((s * .5, -.035, 1.655)), (-s, 0, 0), (BV_BODY,))
    ex = ear[0].x if ear else s * .075
    c0 = Vector((ex + s * .008, -.035, 1.655)); ax = Vector((s, 0, 0))
    cyl(f"h_seal{nm}", .046, .012, frame(c0, ax), "rubber", seg=24, bev=.004)
    cyl(f"h_cup{nm}", .044, .028, frame(c0 + ax * .011, ax), "cup", seg=24, bev=.006, r2=.038)
    cyl(f"h_cap{nm}", .022, .006, frame(c0 + ax * .038, ax), "rubber", seg=16, bev=.002)
    ph = math.radians(s * 95); el = math.radians(31); top = hpt(ph, el, .018)
    tube(f"h_arm{nm}", [tuple(c0 + ax * .02 + Vector((0, 0, .03))), tuple((c0 + Vector((0, 0, .045)) + top) / 2 + ax * .028), tuple(top)], .0045, "plastic")
    if s < 0: cyl("h_ptt", .009, .012, frame(c0 + ax * .04 + Vector((0, -.012, .012)), ax), "rubber", seg=12)
    else:
        m0 = c0 + ax * .03 + Vector((0, -.03, -.015))
        tube("h_boom", [tuple(m0), tuple(m0 + Vector((-.008, -.05, -.035))), tuple(Vector((.03, -.145, 1.592)))], .003, "rubber")
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=.011); bmesh.ops.scale(bm, vec=(1, 1.4, 1), verts=bm.verts)
        bmesh.ops.translate(bm, vec=(.026, -.148, 1.592), verts=bm.verts); from_bm("h_mic", bm, "velcro", .03)
# counterweight / battery pouch on the back of the shell
ph, el = math.pi, math.radians(10)
rbox("h_batt", .07, .045, .022, frame(hpt(ph, el, .004), hdir(ph, el)), "fabricD", bev=.006, tile=.1)
rbox("h_battF", .072, .02, .024, frame(hpt(ph, el + math.radians(9), .004), hdir(ph, el + math.radians(9))), "flap", bev=.004, tile=.1)
# КОБРА: bold yellow stripes front-to-back over the crown and along the rails (exported only in cobra)
for s in (-1, 1):
    o = hstrip(f"h_cobra{s}", -30, 210, lambda p, s=s: 52 + 0 * p, lambda p: 57, .0015, .0015, "stripe", nu=40, nv=3) if False else None
    P2 = np.zeros((40, 3, 3))
    for i in range(40):
        t = i / 39; el_ = math.radians(-8 + 100 * t) if False else None
        # great-circle band from the brow to the nape, offset sideways s*24 deg
        a = math.radians(-60 + 230 * t); dd = Vector((0, -math.cos(a), math.sin(a)))   # meridian in the y-z plane
        for j in range(3):
            off = math.radians(s * (22 + j * 3.5)); dvec = (Matrix.Rotation(-off, 3, Vector((0, math.sin(a), math.cos(a)))) @ dd).normalized() if False else Vector((math.sin(off), -math.cos(a) * math.cos(off), math.sin(a) * math.cos(off)))
            ph_ = math.atan2(dvec.x, -dvec.y); el2 = math.asin(max(-1, min(1, dvec.z)))
            P2[i, j] = hpt(ph_, el2, .0115)
    keep = [i for i in range(40) if all(math.asin(max(-1, min(1, (Vector(P2[i, j]) - HC).normalized().z))) > elmin(math.atan2((Vector(P2[i, j]) - HC).x, -(Vector(P2[i, j]) - HC).y)) + math.radians(3) for j in range(3))]
    o = sheet(f"h_cobra{s}", P2[keep[0]:keep[-1] + 1], "stripe", .0015, out=hout, bev=0, tile=.08); COBRA_ONLY.add(o.name)
print("HELMET parts", len(PIECE["a4h"]))
pass
# ======================= a4v: olive plate carrier / chest rig =======================
def conform(nu, nv, ray, bvs, margin, passes=6, inward=True, fallback=None):
    """ray(i,j)->(origin, dir). inward: ray comes from outside, surface sits `margin` before the hit; else from inside, margin past it."""
    O = np.zeros((nu, nv, 3)); Dv = np.zeros((nu, nv, 3)); D = np.full((nu, nv), np.nan)
    for i in range(nu):
        for j in range(nv):
            o, d = ray(i, j); d = Vector(d).normalized(); O[i, j] = o; Dv[i, j] = d; h = cast(o, d, bvs)
            if h: D[i, j] = h[3]
    if np.isnan(D).any(): D[np.isnan(D)] = np.nanmean(D) if fallback is None else fallback
    if inward: R = -(D - margin); R = smooth_grid(R, R.copy(), passes); D2 = -R
    else: R = D + margin; R = smooth_grid(R, R.copy(), passes); D2 = R
    return O + Dv * D2[..., None]
def border(P, out, k):
    L = list(P[:, 0]) + list(P[-1, 1:]) + list(P[-2::-1, -1]) + list(P[0, -2:0:-1]); L.append(L[0])
    return [tuple(Vector(p) + Vector(out(Vector(p))).normalized() * k) for p in L]
def bvh_of(objs):
    V, F = [], []
    for o in objs:
        me = o.data; base = len(V); V += [o.matrix_world @ v.co for v in me.vertices]; F += [[base + i for i in p.vertices] for p in me.polygons]
    return BVHTree.FromPolygons(V, F)
def onsurf(bv, x, z, front=True):
    o = Vector((x, -1 if front else 1, z)); h = bv.ray_cast(o, Vector((0, 1 if front else -1, 0)), 2)
    if h[0] is None: return None, None
    n = h[1] if h[1].y * (1 if front else -1) < 0 else -h[1]
    return h[0], n
CUR[0] = "a4v"
def smooth01(t): t = max(0, min(1, t)); return t * t * (3 - 2 * t)
def hw_front(z): return .138 - .06 * smooth01((z - 1.35) / .10)
def hw_back(z): return .145 - .04 * smooth01((z - 1.40) / .08)
FZ0, FZ1, BZ0, BZ1 = 1.10, 1.445, 1.08, 1.47
NUF, NVF = 22, 26
OUTF = lambda p: (0, -1, 0); OUTB = lambda p: (0, 1, 0)
PF = conform(NUF, NVF, lambda i, j: (((-1 + 2 * i / (NUF - 1)) * hw_front(FZ0 + (FZ1 - FZ0) * j / (NVF - 1)), -1, FZ0 + (FZ1 - FZ0) * j / (NVF - 1)), (0, 1, 0)), (BV_JK, BV_BODY), .013, 8)
front = sheet("v_front", PF, "fabric", .030, out=OUTF, bev=.006, tile=.25)
PB = conform(NUF, NVF, lambda i, j: (((-1 + 2 * i / (NUF - 1)) * hw_back(BZ0 + (BZ1 - BZ0) * j / (NVF - 1)), 1, BZ0 + (BZ1 - BZ0) * j / (NVF - 1)), (0, -1, 0)), (BV_JK, BV_BODY), .013, 8)
back = sheet("v_back", PB, "fabric", .028, out=OUTB, bev=.006, tile=.25)
tube("v_bindF", border(PF, OUTF, .015), .0065, "bind", seg=6); tube("v_bindB", border(PB, OUTB, .014), .0065, "bind", seg=6)
# cummerbund: from inside his trunk outward, so the hanging arms never catch a ray; tucks under both plates
AX = lambda z: Vector((0, -.02, z))
for s, nm in ((1, "L"), (-1, "R")):
    NU_, NV_ = 16, 8
    def cray(i, j, s=s):
        th = math.radians(28 + 124 * i / (NU_ - 1)); z = 1.095 + .16 * j / (NV_ - 1)
        return AX(z), (s * math.sin(th), -math.cos(th), 0)
    PC = conform(NU_, NV_, cray, (BV_JK,), .011, 6, inward=False)
    outc = lambda p: (p.x, p.y + .02, 0)
    sheet(f"v_cumm{nm}", PC, "fabric", .011, out=outc, bev=.003, tile=.25)
    tube(f"v_cbind{nm}", border(PC, outc, .0055), .004, "bind", seg=6)
    for r in range(2):   # PALS rows on the cummerbund
        PR = PC[2:-2, 2 + r * 3:4 + r * 3]; sheet(f"v_cmolle{nm}{r}", conform(PR.shape[0], 2, lambda i, j, PR=PR: (AX(PR[i, j][2]), Vector(PR[i, j]) - AX(PR[i, j][2])), (bvh_of([o for o in PIECE["a4v"] if o.name == f"v_cumm{nm}"]),), .0008, 0, inward=False), "web", .0022, out=outc, bev=0, tile=.1)
# shoulder straps: padded, over the trapezius from the front plate to the back plate
SC = lambda x: Vector((x, -.012, 1.36))
for s, nm in ((1, "L"), (-1, "R")):
    NU_, NV_ = 5, 22
    def sray(i, j, s=s):
        x = s * (.062 + .055 * i / (NU_ - 1)); a = math.radians(14 + 150 * j / (NV_ - 1)); d = Vector((0, -math.cos(a), math.sin(a)))
        return SC(x), d
    PS = conform(NU_, NV_, sray, (BV_JK,), .015, 6, inward=False)
    outs = lambda p: (0, p.y + .012, p.z - 1.36)
    sheet(f"v_strap{nm}", PS, "fabricD", .012, out=outs, bev=.004, tile=.2)
    tube(f"v_sbind{nm}", border(PS, outs, .006), .0042, "bind", seg=6)
VBV = bvh_of([front])
def on_front(x, z, lift=0):
    p, n = onsurf(VBV, x, z); return p + n * lift, n
# MOLLE / PALS rows across the front (behind the pouches) with bar tacks
def molle_row(name, bv, x0, x1, z, front_=True, h=.025, key="web", tack=.038):
    NU_ = max(4, int((x1 - x0) / .02))
    P_ = conform(NU_, 2, lambda i, j: (Vector((x0 + (x1 - x0) * i / (NU_ - 1), -1 if front_ else 1, z + h * (j - .5))), (0, 1 if front_ else -1, 0)), (bv,), .0006, 0)
    sheet(name, P_, key, .0024, out=OUTF if front_ else OUTB, bev=0, tile=.1)
    x = x0 + tack * .5
    while x < x1 - .005:
        o = Vector((x, -1 if front_ else 1, z)); hh = bv.ray_cast(o, Vector((0, 1 if front_ else -1, 0)), 2)
        if hh[0] is not None: rbox(f"{name}t{x:.2f}", .0035, h * .96, .0034, frame(hh[0], hh[1] if hh[1].y * (1 if front_ else -1) < 0 else -hh[1]), "bind", bev=0)
        x += tack
for k, z in enumerate((1.145, 1.19, 1.235, 1.28, 1.325, 1.37)): molle_row(f"v_mf{k}", VBV, -.128, .128, z)
BBV = bvh_of([back])
for k, z in enumerate((1.12, 1.165, 1.21, 1.255, 1.30, 1.345, 1.39)): molle_row(f"v_mb{k}", BBV, -.13, .13, z, front_=False)
# drag handle at the back collar
p0, n0 = onsurf(BBV, -.05, 1.43, False); p1, n1 = onsurf(BBV, .05, 1.43, False)
tube("v_drag", [tuple(p0), tuple((p0 + p1) / 2 + n0 * .035 + Vector((0, 0, .01))), tuple(p1)], .008, "web")
# layer 2: three rifle mag pouches (middle one open-top bungee with its mag showing), pistol mag, admin velcro + ID patch
for k, x in enumerate((-.084, 0, .084)):
    p, n = on_front(x, 1.135, .002); M = frame(p, n)
    rbox(f"v_mag{k}", .074, .12, .048, M @ Matrix.Translation((0, .06, 0)), "pouch", bev=.008, tile=.15)
    for sx in (-.03, .03): rbox(f"v_magseam{k}{sx}", .002, .116, .0015, M @ Matrix.Translation((sx, .06, .048)), "bind", bev=0)
    rbox(f"v_magweb{k}", .076, .024, .0025, M @ Matrix.Translation((0, .035, .048)), "web", bev=0)
    if k == 1:
        rbox("v_mag1m", .062, .065, .024, M @ Matrix.Translation((0, .14, .012)), "mag", bev=.004)
        rbox("v_mag1r", .058, .012, .026, M @ Matrix.Translation((0, .115, .011)), "mag", bev=.002)
        tube("v_bungee", [tuple(M @ Vector((-.033, .118, .045))), tuple(M @ Vector((0, .175, .036))), tuple(M @ Vector((.033, .118, .045)))], .0035, "rubber")
        rbox("v_bpull", .018, .018, .006, M @ Matrix.Translation((0, .178, .03)), "rubber", bev=.002)
    else:
        rbox(f"v_flap{k}", .078, .052, .012, M @ Matrix.Translation((0, .108, .04)) @ Matrix.Rotation(math.radians(-8), 4, "X"), "flap", bev=.004, tile=.15)
        rbox(f"v_tab{k}", .022, .016, .003, M @ Matrix.Translation((0, .088, .051)), "velcro", bev=.001)
p, n = on_front(.072, 1.305, .002); M = frame(p, n)
rbox("v_pmag", .044, .08, .03, M @ Matrix.Translation((0, .04, 0)), "pouch", bev=.006, tile=.15)
rbox("v_pmagF", .048, .03, .008, M @ Matrix.Translation((0, .075, .028)), "flap", bev=.003, tile=.15)
p, n = on_front(-.06, 1.31, .002); M = frame(p, n)
rbox("v_velc", .11, .072, .004, M @ Matrix.Translation((0, .036, 0)), "velcro", bev=.002)
rbox("v_patch", .075, .045, .004, M @ Matrix.Translation((0, .036, .004)), "fabricD", bev=.002)
for i in range(3): rbox(f"v_pstr{i}", .068, .006, .001, M @ Matrix.Translation((0, .022 + i * .014, .008)), "bind" if i != 1 else "red", bev=0)
# carabiner off the plate's lower left + a dangling ring
p, n = on_front(.115, 1.112, .01)
tube("v_carab", [tuple(p + Vector((dx, -.004, dz))) for dx, dz in ((0, 0), (.012, -.01), (.012, -.05), (0, -.062), (-.012, -.05), (-.012, -.01), (0, 0))], .0028, "metal")
# layer 3: buckles on the shoulder straps, PTT on the left, tourniquet on the right
for s, nm in ((1, "L"), (-1, "R")):
    x = s * .087; o = Vector((x, -1, 1.415)); h = cast(o, (0, 1, 0), (bvh_of([PIECE["a4v"][[q.name for q in PIECE["a4v"]].index(f"v_strap{nm}")]]),))
    if h:
        M = frame(h[0], h[1] if h[1].y < 0 else -h[1]); rbox(f"v_buck{nm}", .05, .03, .008, M, "plastic", bev=.003)
        rbox(f"v_buckc{nm}", .03, .008, .003, M @ Matrix.Translation((0, 0, .008)), "plastic", bev=.001)
        if s > 0:
            rbox("v_ptt", .03, .04, .016, M @ Matrix.Translation((0, -.048, .004)), "plastic", bev=.005)
            cyl("v_pttb", .009, .006, M @ Matrix.Translation((0, -.048, .02)), "rubber", seg=12, bev=.002)
        else:
            Mt = M @ Matrix.Translation((0, -.055, .02)) @ Matrix.Rotation(math.radians(90), 4, "Y") @ Matrix.Translation((0, 0, -.04))
            cyl("v_tq", .017, .08, Mt, "plastic", seg=12, bev=.003)
            rbox("v_tqtab", .02, .025, .004, M @ Matrix.Translation((0, -.085, .012)), "red", bev=.001)
            for dx in (-.03, .03): rbox(f"v_tqband{dx}", .006, .038, .036, M @ Matrix.Translation((dx, -.055, 0)), "web", bev=.001)
# radio pouch on the left side, radio, stubby antenna angled back, coiled PTT cable up to the strap
cb = bvh_of([o for o in PIECE["a4v"] if o.name == "v_cummL"])
h = cb.ray_cast(AX(1.17), Vector((1, .25, 0)).normalized(), 1)
if h[0] is not None:
    M = frame(h[0], h[1] if h[1].x > 0 else -h[1]); rbox("v_rpouch", .07, .12, .042, M, "pouch", bev=.006, tile=.15)
    rbox("v_radio", .056, .07, .032, M @ Matrix.Translation((0, .085, .005)), "plastic", bev=.005)
    cyl("v_rknob", .007, .014, M @ Matrix.Translation((.014, .12, .02)) @ Matrix.Rotation(math.radians(-90), 4, "X"), "rubber", seg=10, bev=.001)
    a0 = M @ Vector((-.012, .12, .02)); tube("v_ant", [tuple(a0), tuple(a0 + Vector((0, .02, .09))), tuple(a0 + Vector((-.012, .05, .15)))], .004, "rubber", rr=.002)
    c0 = M @ Vector((.012, .12, .03)); tube("v_cable", [tuple(c0), tuple(c0 + Vector((-.01, -.06, .06))), tuple(Vector((.105, -.17, 1.36))), tuple(Vector((.09, -.205, 1.40)))], .0028, "rubber")
print("VEST parts", len(PIECE["a4v"]))
# ======================= a4b: small olive assault pack, rigid on Spine2 =======================
CUR[0] = "a4b"
VALL = bvh_of(PIECE["a4v"])
yb = max(cast(Vector((x, 1, z)), (0, -1, 0), (VALL,))[0].y for x in (-.1, 0, .1) for z in (1.15, 1.25, 1.35, 1.42))
PY0 = yb + .012; PW, PH_, PD, PZ0 = .30, .42, .155, 1.06   # body side y, width, height, depth, bottom
def pack_body():
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=5, use_grid_fill=True)
    for v in bm.verts:
        x, y, z = v.co; zz = z + .5   # 0..1 bottom..top
        w = PW * (.92 + .08 * math.sin(math.pi * min(1, zz * 1.2)))
        d = PD * (.75 + .25 * math.sin(math.pi * (zz * .85 + .1))) * (1 - .12 * (2 * x) ** 2)
        v.co = Vector((x * w, PY0 + (y + .5) * d, PZ0 + zz * PH_))
        if y > 0: v.co.z -= .03 * zz * zz           # top slopes back to the face
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .5], offset=.012, segments=2, affect="EDGES")
    return from_bm("b_body", bm, "bag", .25)
pack_body()
PBV = bvh_of([o for o in PIECE["a4b"] if o.name == "b_body"])
def on_pack(x, z, side=None):
    if side is None: o, d = Vector((x, 2, z)), Vector((0, -1, 0))
    else: o, d = Vector((side * 2, x, z)), Vector((-side, 0, 0))
    h = PBV.ray_cast(o, d, 3); n = h[1] if h[1].dot(d) < 0 else -h[1]; return h[0], n
# zip track round the top and its two pullers
zp = [tuple(Vector(on_pack(.0, 0)[0]) if False else Vector((x, 0, 0))) for x in ()]
ring = []
for i in range(25):
    t = i / 24; x = -PW * .47 + PW * .94 * t; z = PZ0 + PH_ * (.86 + .1 * math.sin(math.pi * t))
    h = PBV.ray_cast(Vector((x, PY0 + PD * .5, 2)), Vector((0, 0, -1)), 3); ring.append(tuple(h[0] + Vector((0, 0, .003))) if h[0] is not None else None)
ring = [r for r in ring if r]
tube("b_zip", ring, .004, "plastic", seg=6)
for k in (0, -1): cyl(f"b_zpull{k}", .006, .025, frame(Vector(ring[k]) + Vector((0, .01, -.01)), (0, 0, -1)), "metal", seg=8, bev=.001)
# front stash pocket: own zip, velcro field, two PALS rows
p, n = on_pack(0, PZ0 + .1); M = frame(p, n)
rbox("b_pock", .23, .2, .04, M @ Matrix.Translation((0, .0, 0)), "bag", bev=.012, tile=.2)
rbox("b_pzip", .2, .006, .004, M @ Matrix.Translation((0, .085, .04)), "plastic", bev=.001)
rbox("b_pvel", .1, .055, .003, M @ Matrix.Translation((0, .045, .04)), "velcro", bev=.001)
for r in range(2):
    rbox(f"b_ppals{r}", .2, .025, .003, M @ Matrix.Translation((0, -.025 - r * .042, .04)), "web", bev=0)
    for k in range(5): rbox(f"b_ptack{r}{k}", .004, .025, .0035, M @ Matrix.Translation((-.076 + k * .038, -.025 - r * .042, .04)), "bind", bev=0)
rbox("b_pbind", .232, .012, .006, M @ Matrix.Translation((0, -.1, .02)), "bind", bev=.002)
# PALS on the upper face above the pocket
for r in range(2):
    p, n = on_pack(0, PZ0 + .27 + r * .045); M = frame(p, n)
    rbox(f"b_upals{r}", .22, .025, .003, M, "web", bev=0)
# compression straps with ladder locks on both sides (left low one with a long tail)
for s in (-1, 1):
    for k, z in enumerate((PZ0 + .12, PZ0 + .3)):
        p, n = on_pack(PY0 + PD * .55, z, s); M = frame(p, n)
        rbox(f"b_cs{s}{k}", PD * .9, .025, .003, M @ Matrix.Rotation(math.radians(90), 4, "Z") @ Matrix.Rotation(math.radians(90), 4, "Z"), "web", bev=0)
        rbox(f"b_ll{s}{k}", .03, .032, .007, M @ Matrix.Translation((0, 0, .003)), "plastic", bev=.002)
        if s > 0 and k == 0: rbox("b_tail", .025, .09, .003, M @ Matrix.Translation((0, -.05, .006)), "web", bev=0)
# bottle sleeve on the left (+x) only
p, n = on_pack(PY0 + PD * .45, PZ0 + .06, 1)
cyl("b_bottle", .037, .17, frame(p + n * .036, (0, 0, 1)), "bag", seg=16, bev=.006)
cyl("b_bcap", .018, .03, frame(p + n * .036 + Vector((0, 0, .17)), (0, 0, 1)), "plastic", seg=12, bev=.003)
rbox("b_bweb", .08, .025, .08, frame(p + n * .036 + Vector((0, 0, .11)), (0, 0, 1)), "web", bev=.003) if False else None
# grab handle on top
t0 = Vector((-.04, PY0 + .04, 0)); t1 = Vector((.04, PY0 + .04, 0))
for tt in (t0, t1):
    h = PBV.ray_cast(Vector((tt.x, tt.y, 2)), Vector((0, 0, -1)), 3); tt.z = h[0].z
tube("b_handle", [tuple(t0), tuple((t0 + t1) / 2 + Vector((0, 0, .04))), tuple(t1)], .008, "web")
# shoulder straps: padded, from the pack top over his shoulders (outside the carrier's straps) down the chest, then webbing back to the bottom corners
TOPS = [o for o in PIECE["a4v"] if o.name.startswith("v_strap") or o.name.startswith("v_s") or o.name in ("v_front", "v_back", "v_bindF", "v_bindB", "v_buckL", "v_buckR", "v_ptt", "v_tq", "v_tqtab")]
SBV = bvh_of(TOPS)
for s, nm in ((1, "L"), (-1, "R")):
    NU_, NV_ = 5, 20
    def bray(i, j, s=s):
        x = s * (.082 + .05 * i / (NU_ - 1)); a = math.radians(26 + 128 * j / (NV_ - 1)); d = Vector((0, -math.cos(a), math.sin(a)))
        return SC(x) + d * .6, -d
    PS2 = conform(NU_, NV_, bray, (BV_JK, SBV), .010, 6)
    outs = lambda p: (0, p.y + .012, p.z - 1.36)
    sheet(f"b_strap{nm}", PS2, "bag", .014, out=outs, bev=.005, tile=.2)
    tube(f"b_sbind{nm}", border(PS2, outs, .007), .004, "bind", seg=6)
    f0 = Vector(PS2[NU_ // 2, 0]); b0 = Vector(PS2[NU_ // 2, -1])
    lo = Vector((s * (PW * .46), PY0 + .03, PZ0 + .03))
    tube(f"b_web{nm}", [tuple(f0 + Vector((0, -.01, -.005))), tuple(f0 + Vector((s * .07, -.0, -.09))), tuple(Vector((s * .215, -.02, 1.2))), tuple(Vector((s * .2, PY0 - .03, 1.12))), tuple(lo)], .006, "web")
    M = frame(f0 + Vector((0, -.012, -.005)), (0, -1, .2)); rbox(f"b_slock{nm}", .03, .035, .008, M, "plastic", bev=.002)
    rbox(f"b_dring{nm}", .02, .02, .004, frame(Vector(PS2[NU_ // 2, 4]) + Vector((0, -.01, 0)), (0, -1, .3)), "metal", bev=.002)
print("PACK parts", len(PIECE["a4b"]), "y", round(PY0, 3))

# ======================= skin, variants, export =======================
# extreme pose: both arms forward 80-90° (rifle), right knee up 70°, torso leaning 15°
POSE = (("LeftArm", (85, 0, 0)), ("RightArm", (80, 0, 10)), ("RightUpLeg", (70, 0, 0)), ("Spine1", (15, 0, 0)), ("LeftUpLeg", (-20, 0, 0)))
if STOP not in ("b", "v", "h"):
    def act(o):
        for x in bpy.context.view_layer.objects: x.select_set(False)
        o.select_set(True); bpy.context.view_layer.objects.active = o
    TRUNK = ("Hips", "Spine", "Spine1", "Spine2", "Neck")
    def skin_trunk(o):          # body weights from his jacket, kept to the trunk so an arm reaching for the rifle never drags the carrier
        md = o.modifiers.new("dt", "DATA_TRANSFER"); md.object = JK; md.use_vert_data = True; md.data_types_verts = {"VGROUP_WEIGHTS"}
        md.vert_mapping = "POLYINTERP_NEAREST"; md.layers_vgroup_select_src = "ALL"; md.layers_vgroup_select_dst = "NAME"
        act(o); bpy.ops.object.datalayout_transfer(modifier="dt"); bpy.ops.object.modifier_apply(modifier="dt")
        idx = {g.index: g.name for g in o.vertex_groups}
        for v in o.data.vertices:
            ws = {idx[g.group]: g.weight for g in v.groups}; t = sum(w for n, w in ws.items() if n in TRUNK)
            for n, w in ws.items():
                if n not in TRUNK or t == 0: o.vertex_groups[n].remove([v.index])
                else: o.vertex_groups[n].add([v.index], w / t, "REPLACE")
            if t == 0: (o.vertex_groups.get("Spine2") or o.vertex_groups.new(name="Spine2")).add([v.index], 1.0, "REPLACE")
    def skin_rigid(o, bn):
        o.vertex_groups.clear(); o.vertex_groups.new(name=bn).add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
    def build_variant(pid, v):
        src = [o for o in PIECE[pid] if v == "cobra" or o.name not in COBRA_ONLY]
        cp = []
        for o in src:
            c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c)
            for i, m in enumerate(c.data.materials): c.data.materials[i] = mat(m["key"], v)
            cp.append(c)
        act(cp[0])
        for x in cp: x.select_set(True)
        bpy.ops.object.join(); J = bpy.context.view_layer.objects.active; J.name = f"{pid}_{v}"
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=0.0003); bpy.ops.object.mode_set(mode="OBJECT")
        for p in J.data.polygons: p.use_smooth = True
        tris = sum(len(p.vertices) - 2 for p in J.data.polygons)
        if tris > 24000:      # tablet budget: collapse to 24k, UV seams and material borders kept
            d = J.modifiers.new("dec", "DECIMATE"); d.ratio = 23500 / tris; d.delimit = {"UV", "MATERIAL", "SEAM"}
            act(J); bpy.ops.object.modifier_apply(modifier="dec")
        if pid == "a4h": skin_rigid(J, "Head")
        elif pid == "a4b":
            skin_rigid(J, "Spine2")
        else: skin_trunk(J)
        J.parent = rig; J.matrix_parent_inverse = rig.matrix_world.inverted()
        J.modifiers.new("skin", "ARMATURE").object = rig
        return J
    def export(o, path):
        for x in bpy.context.view_layer.objects: x.select_set(False)
        o.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
        bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format="GLB", export_skins=True, export_animations=False,
                                  export_apply=False, export_yup=True, export_image_format="JPEG", export_jpeg_quality=85, export_morph=False)
    for o in [o for L in PIECE.values() for o in L]: o.hide_render = True
    BUILT = {}
    for pid in PIECE:
        for v in ("base", "cobra", "steel"):
            J = build_variant(pid, v); BUILT[(pid, v)] = J; J.hide_render = True
            export(J, f"{OUT}/{pid}_{v}.glb")
            print("TRIS", pid, v, sum(len(p.vertices) - 2 for p in J.data.polygons))
    # ---------- proofs: the fighter wearing each set; front 3/4, back, side, extreme pose ----------
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 16; sc.render.resolution_x = sc.render.resolution_y = 656
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.16, .17, .18, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .6
    for loc, e in (((2, -3, 3), 500), ((-2, 3, 2.5), 400), ((-3, -1, 1), 150), ((3, 2, 1.5), 200)):
        bpy.ops.object.light_add(type="AREA", location=loc); L = bpy.context.object; L.data.energy = e; L.data.size = 2
        L.rotation_euler = (Vector((0, 0, 1.2)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add(); CAM = bpy.context.object; CAM.data.lens = 45; sc.camera = CAM
    def shot(loc, tgt, f):
        CAM.location = loc; CAM.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = f"{OUT}/proof_{f}.png"; bpy.ops.render.render(write_still=True)
    def wear(v):
        for (pid, vv), J in BUILT.items(): J.hide_render = vv != v
    wear("base")
    shot((1.25, -2.2, 1.45), (0, 0, 1.25), "base_a"); shot((-1.25, 2.2, 1.45), (0, 0, 1.25), "base_b"); shot((2.5, -.05, 1.35), (0, 0, 1.25), "base_c")
    pb = rig.pose.bones
    for b in pb: b.rotation_mode = "XYZ"
    for b, e in POSE: pb[b].rotation_euler = tuple(math.radians(a) for a in e)
    bpy.context.view_layer.update(); shot((2.0, -2.2, 1.35), (0, 0, 1.15), "base_pose"); shot((-2.4, -1.3, 1.5), (0, 0, 1.15), "base_pose2")
    for b in pb: b.rotation_euler = (0, 0, 0)
    bpy.context.view_layer.update()
    for v in ("cobra", "steel"):
        wear(v); shot((1.25, -2.2, 1.45), (0, 0, 1.25), f"{v}_a"); shot((-1.25, 2.2, 1.45), (0, 0, 1.25), f"{v}_b")
    print("DONE")
