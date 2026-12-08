# art/cz-armor/lvl7.py: CONFLICT ZONE ур.7, REALISTIC, for the cz_soldier body (mpfb male on Human.rig).
# Design from art/roblox-cz/lvl7.py (approved): worn forged chrome steel, tan ceramic grid on the chest, crested closed helmet with one glowing slit,
# gorget, domed pauldrons + lames, vambraces, tassets, cuisses, poleyns, greaves, sabatons; a blackened EXOSKELETON with hazard-yellow drives and
# blue cores (spine strut, shoulder yoke, hip/knee/elbow/ankle actuators, struts and hydraulic pistons down arms and legs); a towering frame pack
# with a power unit. Fit method from art/armor6/fit6.py: every plate is ray-sampled off his own surface (region BVH by bone weights) plus a margin,
# then rigid on ONE bone; the undersuit is his own suit/hands/neck pushed out and keeps his weights. Exports a7h, a7v, a7b skinned to a copy of Human.rig.
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from PIL import Image
OUT = "/workspace/czarmor/7"; TEX = OUT + "/tex"; os.makedirs(TEX, exist_ok=True)
STAGE = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "all"
rng = np.random.default_rng(77)
# ---------------- textures (numpy, seamless) ----------------
def wnoise(N, cells, seed):
    r = np.random.default_rng(seed).random((cells, cells)).astype(np.float32)
    big = np.tile(r, (3, 3)); im = Image.fromarray((big * 255).astype(np.uint8)).resize((N * 3, N * 3), Image.BICUBIC)
    return np.asarray(im, np.float32)[N:2 * N, N:2 * N] / 255
def fbm(N, seed, oct=(4, 8, 16, 32, 64), amp=.55):
    o = np.zeros((N, N), np.float32); a = 1; t = 0
    for i, c in enumerate(oct): o += wnoise(N, c, seed + i) * a; t += a; a *= amp
    return o / t
def scratches(img, n, N, lo, hi, seed):
    from PIL import ImageDraw
    r = np.random.default_rng(seed); dr = ImageDraw.Draw(img)
    for _ in range(n):
        x0, y0 = r.uniform(0, N, 2); a = r.uniform(0, 6.28); L = r.uniform(15, 140)
        c = int(r.uniform(lo, hi))
        for ox in (-N, 0, N):
            for oy in (-N, 0, N): dr.line([(x0 + ox, y0 + oy), (x0 + ox + math.cos(a) * L, y0 + oy + math.sin(a) * L)], fill=c, width=1)
    return img
def save(name, rgb):
    Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).convert("RGB").save(f"{TEX}/{name}.jpg", quality=88); return f"{TEX}/{name}.jpg"
N = 1024
if not os.path.exists(f"{TEX}/steel.jpg") or True:
    y, x = np.mgrid[0:512, 0:512].astype(np.float32); H = np.zeros((512, 512), np.float32)
    for _ in range(420):   # hammer blows: hand-forged
        cx, cy, r = rng.uniform(0, 512), rng.uniform(0, 512), rng.uniform(7, 24)
        dx = (x - cx + 256) % 512 - 256; dy = (y - cy + 256) % 512 - 256; d2 = (dx * dx + dy * dy) / (r * r)
        H -= np.where(d2 < 1, (1 - d2) ** 2, 0) * rng.uniform(.5, 1)
    H = np.asarray(Image.fromarray(((H - H.min()) / (H.max() - H.min()) * 255).astype(np.uint8)).resize((N, N), Image.BICUBIC), np.float32) / 255
    gr = fbm(N, 3); scale = np.clip(.45 - H, 0, 1) * .9
    base = .62 + .3 * H - scale * .5 - np.clip(gr - .55, 0, 1) * .6
    im = scratches(Image.fromarray((np.clip(base, 0, 1) * 255).astype(np.uint8)), 380, N, 215, 255, 1)
    im = scratches(im, 60, N, 30, 70, 2); g = np.asarray(im, np.float32) / 255
    rust = np.clip(fbm(N, 9) - .70, 0, 1) * 1.6   # forge scale / rust bloom in the worst spots
    def tint(c, k=1.0): return g[..., None] * np.array(c) * k * (1 - rust[..., None] * .5) + rust[..., None] * np.array((.30, .17, .08)) * .5
    save("steel", tint((.33, .35, .38))); save("steeld", tint((.17, .18, .20))); save("exo", tint((.13, .135, .145)))
    gx = np.roll(H, -1, 1) - np.roll(H, 1, 1); gy = np.roll(H, -1, 0) - np.roll(H, 1, 0); k = 6.0
    nrm = np.dstack((-gx * k, -gy * k, np.ones_like(H))); nrm /= np.linalg.norm(nrm, axis=2, keepdims=True); save("steel_n", nrm * .5 + .5)
    chip = (fbm(N, 21, (8, 16, 32, 64, 128)) > .60).astype(np.float32); edge = ((fbm(N, 21, (8, 16, 32, 64, 128)) > .57) & (chip < .5)).astype(np.float32)
    paint = np.array((.86, .60, .08)) * (.82 + .25 * fbm(N, 31))[..., None]
    save("yellow", paint * (1 - chip[..., None]) * (1 - edge[..., None] * .45) + g[..., None] * np.array((.7, .7, .72)) * chip[..., None])
    w = (np.sin(np.arange(N) * math.pi / 3)[None, :] * .5 + .5) * .5 + (np.sin(np.arange(N) * math.pi / 3)[:, None] * .5 + .5) * .5
    grime = fbm(N, 41); cv = .78 + .12 * w + .2 * (grime - .5) - np.clip(fbm(N, 43) - .6, 0, 1) * .8
    save("canvas", cv[..., None] * np.array((.47, .50, .36))); save("canvasd", cv[..., None] * np.array((.35, .38, .27)))
    save("roll", cv[..., None] * np.array((.43, .46, .34)))
    # ballistic undersuit: dark weave, quilted diamond stitching
    yy, xx = np.mgrid[0:N, 0:N]; d1 = (xx + yy) % 128; d2 = (xx - yy) % 128
    stitch = (((d1 < 3) | (d2 < 3)) & (((xx // 4) % 2) == 0)).astype(np.float32)
    puff = (np.minimum(np.minimum(d1, 128 - d1), np.minimum(d2, 128 - d2)) / 64.0) ** .5
    us = (.55 + .25 * puff + .08 * w + .25 * (grime - .5)) * (1 - stitch * .55)
    save("under", us[..., None] * np.array((.21, .23, .15)))
    # webbing / leather straps, stitched both edges
    lw = (.7 + .3 * fbm(N, 51)) * (1 - ((np.abs(((yy % 64) - 32)) > 27) & ((xx % 10) < 5)) * .4) * (.9 + .1 * (np.sin(yy * math.pi / 2) > 0))
    save("webbing", lw[..., None] * np.array((.36, .27, .17)))
    cer = .78 + .18 * fbm(N, 61) - np.clip(fbm(N, 62, (16, 32, 64, 128)) - .66, 0, 1) * 2.5
    cim = scratches(Image.fromarray((np.clip(cer, 0, 1) * 255).astype(np.uint8)), 150, N, 60, 110, 3)
    save("ceramic", (np.asarray(cim, np.float32) / 255)[..., None] * np.array((.66, .58, .43)))
    save("rubber", (.6 + .4 * fbm(N, 71))[..., None] * np.array((.07, .07, .075)))
# ---------------- scene, body ----------------
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/workspace/czsoldier/cz_soldier.glb")
rig = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
JK = bpy.data.objects["Human.male_casualsuit05"]; BODY = bpy.data.objects["Human"]; SHOE = bpy.data.objects["Human.shoes03"]; GL = bpy.data.objects["glasses"]
BONE = {b.name: rig.matrix_world @ b.matrix_local for b in rig.data.bones}
def head(n): return rig.matrix_world @ rig.data.bones[n].head_local
def tail(n): return rig.matrix_world @ rig.data.bones[n].tail_local
WT = {}
def wsum(o, names):
    if o.name not in WT:
        gi = {g.index: g.name for g in o.vertex_groups}
        WT[o.name] = [{gi[g.group]: g.weight for g in v.groups} for v in o.data.vertices]
    return np.array([sum(d.get(n, 0) for n in names) for d in WT[o.name]])
def bvh_region(names, th=.45, objs=None):
    V, F = [], []
    for o in objs or (JK, BODY, SHOE):
        w = wsum(o, names); mw = o.matrix_world; base = len(V); keep = {}
        for p in o.data.polygons:
            if all(w[i] >= th for i in p.vertices):
                f = []
                for i in p.vertices:
                    if i not in keep: keep[i] = len(V); V.append(mw @ o.data.vertices[i].co)
                    f.append(keep[i])
                F.append(f)
    return BVHTree.FromPolygons(V, F)
MATS = {}
def mat(name, tex, rough, metal, nrm=False, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if tex:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(f"{TEX}/{tex}.jpg"); nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    if nrm:
        n = nt.nodes.new("ShaderNodeTexImage"); n.image = bpy.data.images.load(f"{TEX}/steel_n.jpg"); n.image.colorspace_settings.name = "Non-Color"
        nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = .7
        nt.links.new(n.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    if emit:
        b.inputs["Base Color"].default_value = (.01, .02, .03, 1); b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = 4.0
    MATS[name] = m; return m
mat("steel", "steel", .36, .85, True); mat("steeld", "steeld", .45, .8, True); mat("exo", "exo", .5, .6, True); mat("yellow", "yellow", .55, .2)
mat("ceramic", "ceramic", .75, 0); mat("canvas", "canvas", .9, 0); mat("canvasd", "canvasd", .9, 0); mat("roll", "roll", .92, 0)
mat("under", "under", .85, 0); mat("webbing", "webbing", .8, 0); mat("rubber", "rubber", .7, 0); mat("glow", None, .2, 0, emit=(.25, .75, 1.0))
PIECE = {"a7h": [], "a7v": [], "a7b": []}; CUR = ["a7v"]
def finish(o, m, bone, piece=None):
    o.data.materials.clear(); o.data.materials.append(MATS[m])
    if bone: o.vertex_groups.new(name=bone).add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
    PIECE[piece or CUR[0]].append(o); return o
def link(name, bm):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def apply_mods(o):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
    for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
# ---------------- shell sampling: rays from outside in onto his outermost surface ----------------
def perp(axis, ref):
    a = axis.normalized(); f = (ref - a * ref.dot(a)).normalized(); return a, f, a.cross(f)
def cylframe(p0, p1, ref=Vector((0, -1, 0))):
    a, f, l = perp(p1 - p0, ref)
    return (lambda u: p0 + (p1 - p0) * u), (lambda u, v: f * math.cos(math.radians(v)) + l * math.sin(math.radians(v)))
def sample(frame, us, vs, bvh, R, wrap=False):
    org, dr = frame; r = np.full((len(us), len(vs)), np.nan)
    for i, u in enumerate(us):
        o = org(u)
        for j, v in enumerate(vs):
            d = dr(u, v); h = bvh.ray_cast(o + d * R, -d, R)
            if h[0] is not None: r[i, j] = R - h[3]
    for i in range(len(us)):
        if np.isnan(r[i]).all(): continue
        r[i][np.isnan(r[i])] = np.nanmedian(r[i])
    if np.isnan(r).all(): r[:] = R * .3
    else:
        rows = ~np.isnan(r).all(1); idx = np.arange(len(us))
        for j in range(len(vs)): r[~rows, j] = np.interp(idx[~rows], idx[rows], r[rows, j])
    raw = r.copy(); p = np.pad(r, 1, mode="wrap" if wrap else "edge")
    d = np.max([p[1 + di:1 + di + len(us), 1 + dj:1 + dj + len(vs)] for di in (-1, 0, 1) for dj in (-1, 0, 1)], 0)  # dilate: conservative
    p = np.pad(d, 1, mode="wrap" if wrap else "edge")
    s = np.mean([p[1 + di:1 + di + len(us), 1 + dj:1 + dj + len(vs)] for di in (-1, 0, 1) for dj in (-1, 0, 1)], 0)
    return np.maximum(s, raw)
def plate(name, frame, u0, u1, v0, v1, nu, nv, bvh, R, margin, thick, m, bone, wrap=False, roll=.45, bev=.004, piece=None, rmin=0):
    us = np.linspace(u0, u1, nu); vs = np.linspace(v0, v1, nv, endpoint=not wrap)
    r = np.maximum(sample(frame, us, vs, bvh, R, wrap) + margin, rmin); org, dr = frame
    bm = bmesh.new(); G = []
    for i, u in enumerate(us):
        row = []
        for j, v in enumerate(vs):
            edge = (i in (0, nu - 1)) or (not wrap and j in (0, nv - 1))
            row.append(bm.verts.new(org(u) + dr(u, v) * (r[i, j] - (thick * roll if edge else 0))))
        G.append(row)
    for i in range(nu - 1):
        for j in range(nv if wrap else nv - 1):
            jj = (j + 1) % nv; bm.faces.new((G[i][j], G[i + 1][j], G[i + 1][jj], G[i][jj]))
    bm.normal_update(); bm.faces.ensure_lookup_table(); f = bm.faces[0]
    if f.normal.dot(dr(us[0], vs[0])) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    o = link(name, bm)
    s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = thick; s.offset = 1; s.use_rim = True; s.use_even_offset = True
    if bev:
        b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = 1; b.limit_method = "ANGLE"; b.angle_limit = math.radians(50)
    apply_mods(o); o["S"] = 1
    PT[name] = (frame, us, vs, r + thick); return finish(o, m, bone, piece)
PT = {}
def at(name, u, v, off=0.0):   # a point on a built plate's outer face (bilinear in its grid), and the outward direction
    frame, us, vs, r = PT[name]; org, dr = frame
    i = np.interp(u, us, np.arange(len(us))); j = np.interp(v, vs, np.arange(len(vs)))
    i0, j0 = int(min(i, len(us) - 2)), int(min(j, len(vs) - 2)); fi, fj = i - i0, j - j0
    rr = r[i0, j0] * (1 - fi) * (1 - fj) + r[i0 + 1, j0] * fi * (1 - fj) + r[i0, j0 + 1] * (1 - fi) * fj + r[i0 + 1, j0 + 1] * fi * fj
    d = dr(u, v); return org(u) + d * (rr + off), d
# ---------------- solid parts ----------------
def frame_m(c, z, y=None):   # matrix with local Z along z
    z = z.normalized(); y = (y or (Vector((0, 0, 1)) if abs(z.z) < .9 else Vector((0, 1, 0))))
    x = y.cross(z).normalized(); y = z.cross(x)
    M = Matrix((x, y, z)).transposed().to_4x4(); M.translation = c; return M
def cyl(name, p0, p1, r, m, bone, seg=10, r2=None, piece=None, bev=0):
    bm = bmesh.new(); L = (p1 - p0).length
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=L)
    bmesh.ops.transform(bm, matrix=frame_m((p0 + p1) / 2, p1 - p0), verts=bm.verts)
    o = link(name, bm)
    if bev: b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = 1; b.limit_method = "ANGLE"; apply_mods(o)
    return finish(o, m, bone, piece)
def disc(name, c, n, r, h, m, bone, seg=16, piece=None): return cyl(name, c - n.normalized() * h / 2, c + n.normalized() * h / 2, r, m, bone, seg, piece=piece, bev=.004)
def box(name, c, size, m, bone, z=Vector((0, 0, 1)), y=None, bev=.006, seg=1, piece=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts); bmesh.ops.transform(bm, matrix=frame_m(c, z, y), verts=bm.verts)
    o = link(name, bm)
    if bev: b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = seg; apply_mods(o)
    return finish(o, m, bone, piece)
def bar(name, p0, p1, w, h, m, bone, up=None, bev=.005, piece=None):   # a box from p0 to p1, w wide, h deep (along up)
    d = p1 - p0; up = up or Vector((0, 0, 1))
    return box(name, (p0 + p1) / 2, (h, w, d.length), m, bone, z=d, y=up.cross(d).normalized(), bev=bev, piece=piece)
def bolt(c, n, bone, r=.008, piece=None): return disc("bolt", c + n * .004, n, r, .008, "steeld", bone, 6, piece)
# ================= a7v: SUPER-HEAVY SUIT + EXOSKELETON =================
CUR[0] = "a7v"
# --- undersuit: his own suit, neck and hands pushed out, keeping HIS weights: ballistic quilted layer, rubber gloves
def shell_copy(src, keepnames, th, off, m, dec=None):
    o = src.copy(); o.data = src.data.copy(); bpy.context.collection.objects.link(o); o.modifiers.clear(); o.parent = None
    o.matrix_world = src.matrix_world.copy()
    bm = bmesh.new(); bm.from_mesh(o.data)
    if keepnames:
        w = wsum(src, keepnames); bmesh.ops.delete(bm, geom=[v for v in bm.verts if w[v.index] < th], context="VERTS")
    bm.normal_update()
    for v in bm.verts: v.co += v.normal * off
    bm.to_mesh(o.data); bm.free(); o.data.transform(o.matrix_world); o.matrix_world = Matrix()
    if dec: d = o.modifiers.new("d", "DECIMATE"); d.ratio = dec; apply_mods(o)
    o.data.materials.clear(); o.data.materials.append(MATS[m]); PIECE["a7v"].append(o); return o
FING = [b.name for b in rig.data.bones if "Hand" in b.name and ("Left" in b.name or "Right" in b.name)]
shell_copy(JK, None, 0, .008, "under", .28)
shell_copy(BODY, FING, .3, .004, "rubber", .4)
shell_copy(BODY, ["Neck"], .25, .010, "under", .7)
TB = bvh_region(["Hips", "Spine", "Spine1", "Spine2", "Neck", "LeftShoulder", "RightShoulder"])
TOR = cylframe(Vector((0, 0, .86)), Vector((0, 0, 1.56)))
def tu(z): return (z - .86) / .70
# chest frame plate (steel) + 2x3 ceramic tiles, sternum ridge
plate("chest", TOR, tu(1.16), tu(1.50), -64, 64, 12, 15, TB, .45, .026, .014, "steeld", "Spine2")
for r, (z0, z1) in enumerate(((1.375, 1.47), (1.275, 1.365), (1.18, 1.265))):
    for c, (v0, v1) in enumerate(((-52, -6), (6, 52))):
        nm = f"cer{r}{c}"; plate(nm, TOR, tu(z0), tu(z1), v0, v1, 5, 6, TB, .45, .042, .018, "ceramic", "Spine2", roll=.6)
        for vv in (v0 + 5, v1 - 5): p, n = at(nm, tu(z1) - .01, vv); bolt(p, n, "Spine2", .006)
plate("stern", TOR, tu(1.17), tu(1.49), -4, 4, 8, 3, TB, .45, .042, .022, "steel", "Spine2", roll=.2)
p, n = at("stern", tu(1.42), 0, .012); disc("reactor", p, n, .048, .03, "yellow", "Spine2"); disc("reactorc", p + n * .018, n, .028, .016, "glow", "Spine2", 14)
for k in range(6):
    a = k * math.pi / 3; bolt(p + n * .016 + (Vector((1, 0, 0)) * math.cos(a) + n.cross(Vector((1, 0, 0))).normalized() * math.sin(a)) * .04, n, "Spine2", .005)
# abdomen: three overlapping lames, lower first; back plate, kidney plate, side plates
for i, (z0, z1, mg, bn) in enumerate(((.99, 1.08, .030, "Spine"), (1.06, 1.15, .038, "Spine1"), (1.13, 1.21, .046, "Spine1"))):
    plate(f"lame{i}", TOR, tu(z0), tu(z1), -60, 60, 4, 13, TB, .45, mg, .012, "steel" if i % 2 == 0 else "steeld", bn, roll=.3)
plate("back", TOR, tu(1.14), tu(1.52), 118, 242, 11, 13, TB, .45, .026, .016, "steel", "Spine2")
plate("kidney", TOR, tu(.97), tu(1.16), 124, 236, 5, 12, TB, .45, .032, .014, "steeld", "Spine1")
for sg in (1, -1):
    plate("side", TOR, tu(1.0), tu(1.27), sg * 64 if sg > 0 else -116, 116 if sg > 0 else -64, 7, 7, TB, .45, .03, .014, "steel", "Spine1")
# gorget: steel collar, two rings
NB = bvh_region(["Neck", "Spine2"], .5, (BODY, JK))
NECK = cylframe(Vector((0, -.01, 1.46)), Vector((0, -.01, 1.62)))
plate("gorget", NECK, .12, .62, 0, 360, 6, 22, NB, .35, .028, .014, "steel", "Spine2", wrap=True, rmin=.085)
plate("gorget2", NECK, .55, .85, 0, 360, 3, 22, NB, .35, .022, .01, "steeld", "Neck", wrap=True, rmin=.075)
# belt, buckle, pouches, groin plate, butt plate, exo waist ring
HB = bvh_region(["Hips"], .5)
plate("belt", TOR, tu(.895), tu(.995), 0, 360, 3, 26, HB, .45, .022, .016, "webbing", "Hips", wrap=True, roll=.1)
p, n = at("belt", tu(.945), 0); box("buckle", p + n * .006, (.075, .06, .012), "steel", "Hips", z=n, bev=.003)
for v in (-120, -150, 150, 120, 35, -35):
    p, n = at("belt", tu(.94), v); box("pouch", p + n * .03, (.09, .11, .055), "canvas", "Hips", z=n, bev=.012, seg=2)
    box("pflap", p + n * .032 + Vector((0, 0, .045)), (.096, .03, .062), "canvasd", "Hips", z=n, bev=.006)
plate("groin", TOR, tu(.79), tu(.905), -22, 22, 5, 5, HB, .45, .03, .014, "ceramic", "Hips", rmin=.0)
plate("butt", TOR, tu(.80), tu(.92), 140, 220, 4, 9, HB, .45, .028, .014, "steeld", "Hips")
plate("waist", TOR, tu(.995), tu(1.03), 0, 360, 2, 26, HB, .45, .045, .012, "exo", "Hips", wrap=True, roll=0)
# --- legs
for S, sg in (("Left", 1), ("Right", -1)):
    LB = bvh_region([S + "UpLeg"], .5); KB = bvh_region([S + "Leg"], .5); FB = bvh_region([S + "Foot", S + "ToeBase"], .4, (SHOE, JK, BODY))
    TH = cylframe(head(S + "UpLeg"), tail(S + "UpLeg")); SH = cylframe(head(S + "Leg"), tail(S + "Leg"))
    FT = cylframe(head(S + "Foot"), tail(S + "ToeBase"), Vector((0, 0, 1)))
    o = -90 * sg
    v0, v1 = (o - 60, o + 105) if sg > 0 else (o - 105, o + 60)
    plate(S + "tasset", TH, -.04, .24, v0, v1, 5, 10, LB, .3, .052, .012, "steel", S + "UpLeg")
    pv0, pv1 = sorted((o - 40 * sg, 55 * sg)); plate(S + "cuisse", TH, .36, .80, pv0, pv1, 8, 12, LB, .3, .026, .012, "steel", S + "UpLeg")
    plate(S + "poleyn", SH, -.14, .14, -95, 95, 6, 10, KB, .3, .038, .016, "steel", S + "Leg", rmin=.07)
    plate(S + "boss", SH, -.05, .06, -35, 35, 3, 5, KB, .3, .058, .012, "steeld", S + "Leg", rmin=.09)
    plate(S + "greave", SH, .16, .86, pv0, pv1, 8, 12, KB, .3, .024, .012, "steel", S + "Leg")
    p, n = at(S + "greave", .5, 0); bar(S + "grib", *(at(S + "greave", .2, 0, .004)[0], at(S + "greave", .85, 0, .004)[0]), .025, .012, "steeld", S + "Leg", up=n)
    plate(S + "sabaton", FT, -.15, .52, -125, 125, 6, 11, FB, .3, .018, .014, "steeld", S + "Foot", rmin=.05)
    plate(S + "toecap", FT, .48, 1.06, -120, 120, 5, 11, FB, .3, .02, .014, "steel", S + "ToeBase", rmin=.03)
    # exo leg: hip drive, thigh strut + piston, knee drive, shin strut + piston, ankle drive, heel stirrup
    out = Vector((sg, 0, 0)); hp = head(S + "UpLeg") + Vector((sg * .135, .0, .0))
    disc(S + "ehip", hp, out, .085, .05, "yellow", "Hips"); disc(S + "ehipc", hp + out * .03, out, .035, .02, "glow", "Hips", 12)
    for k in range(6):
        a = k * math.pi / 3; bolt(hp + out * .026 + Vector((0, math.cos(a), math.sin(a))) * .064, out, "Hips", .007)
    t0, _ = at(S + "cuisse", .3, o, .03); t1, _ = at(S + "cuisse", .86, o, .03)
    bar(S + "ethigh", hp + out * .01 - Vector((0, 0, .06)), t1, .05, .03, "exo", S + "UpLeg", up=out)
    kp = head(S + "Leg") + Vector((sg * .115, .0, 0))
    disc(S + "eknee", kp, out, .07, .05, "yellow", S + "Leg"); disc(S + "ekc", kp + out * .03, out, .03, .02, "glow", S + "Leg", 12)
    s1, _ = at(S + "greave", .85, o, .03); bar(S + "eshin", kp - Vector((0, 0, .05)), s1, .045, .03, "exo", S + "Leg", up=out)
    ap = head(S + "Foot") + Vector((sg * .085, .01, 0)); disc(S + "eankle", ap, out, .045, .04, "exo", S + "Foot", 12)
    bar(S + "estir", s1 + Vector((0, 0, -.02)), ap + Vector((0, 0, .01)), .035, .025, "exo", S + "Leg", up=out)
    bk = Vector((0, .06, 0))
    cyl(S + "pist1", hp + out * .02 + bk + Vector((0, 0, -.08)), kp + out * .02 + bk + Vector((0, 0, .2)), .024, "exo", S + "UpLeg", 8)
    cyl(S + "pist1r", kp + out * .02 + bk + Vector((0, 0, .24)), kp + out * .02 + bk, .013, "steel", S + "Leg", 8)
    cyl(S + "pist2", kp + out * .015 + bk + Vector((0, 0, -.06)), ap + out * .02 + bk + Vector((0, 0, .18)), .02, "exo", S + "Leg", 8)
    cyl(S + "pist2r", ap + out * .02 + bk + Vector((0, 0, .2)), ap + out * .02 + bk, .011, "steel", S + "Foot", 8)
# --- arms
for S, sg in (("Left", 1), ("Right", -1)):
    AB = bvh_region([S + "Arm", S + "Shoulder"], .4); FB = bvh_region([S + "ForeArm"], .45)
    HB2 = bvh_region([S + "Hand"] + [f for f in FING if f.startswith(S)], .3, (BODY,))
    UA = cylframe(head(S + "Arm") - (tail(S + "Arm") - head(S + "Arm")) * .0, tail(S + "Arm")); FA = cylframe(head(S + "ForeArm"), tail(S + "ForeArm"), Vector((0, 0, 1)))
    HA = cylframe(head(S + "Hand"), head(S + "Hand") + (tail(S + "Hand") - head(S + "Hand")).normalized() * .1, Vector((0, 0, 1)))
    o = -90 * sg; v0, v1 = sorted((o - 100, o + 100))
    plate(S + "pauldron", UA, -.42, .30, v0, v1, 9, 13, AB, .3, .068, .018, "steel", S + "Arm", rmin=.09)
    plate(S + "pstripe", UA, -.06, .04, v0 + 12, v1 - 12, 2, 12, AB, .3, .088, .004, "yellow", S + "Arm", rmin=.1, roll=0)
    plate(S + "prim", UA, .22, .30, v0, v1, 2, 13, AB, .3, .07, .006, "steeld", S + "Arm", rmin=.09, roll=0)
    for i in range(2): plate(S + f"plame{i}", UA, .28 + i * .1, .40 + i * .1, v0 + 15, v1 - 15, 3, 10, AB, .3, .05 - i * .008, .012, "steeld" if i == 0 else "steel", S + "Arm", rmin=.06)
    av0, av1 = sorted((o - 40 * sg, 55 * sg)); plate(S + "rere", UA, .50, .90, av0, av1, 6, 10, AB, .3, .022, .010, "steeld", S + "Arm")
    plate(S + "couter", FA, -.18, .16, 0, 360, 6, 14, FB, .3, .032, .014, "steeld", S + "ForeArm", wrap=True, rmin=.06)
    plate(S + "vamb", FA, .18, .90, av0, av1, 8, 10, FB, .3, .022, .010, "steel", S + "ForeArm")
    plate(S + "cuff", HA, -.25, .35, 0, 360, 4, 14, HB2, .2, .018, .01, "steeld", S + "Hand", wrap=True)
    # exo arm: upper strut, elbow drive, forearm strut, wrist ring
    a0, n0 = at(S + "rere", .5, o + 40 * sg, .02); a1, _ = at(S + "rere", .95, o + 40 * sg, .02)
    bar(S + "eupper", a0, a1, .04, .025, "exo", S + "Arm", up=n0)
    ep = head(S + "ForeArm"); en = Vector((sg * .7, .5, .1)).normalized()
    disc(S + "eelbow", ep + en * .065, en, .05, .04, "yellow", S + "ForeArm"); disc(S + "eelc", ep + en * .088, en, .022, .015, "glow", S + "ForeArm", 10)
    f0, nf = at(S + "vamb", .2, -90 * sg, .015); f1, _ = at(S + "vamb", .9, -90 * sg, .015)
    bar(S + "efore", f0, f1, .035, .02, "exo", S + "ForeArm", up=nf)
    cyl(S + "eapist", a0 + n0 * .03, ep + en * .07 + (a0 - ep) * .25, .016, "exo", S + "Arm", 8)
# --- exo spine: vertebrae per bone on the back plate, shoulder yoke with drives, side pistons
yb = max((v.co.y for o in PIECE["a7v"] if o.get("S") and o.name.startswith(("back", "kidney")) for v in o.data.vertices), default=.16)
VERT = [("Hips", .93, 1.0), ("Spine", 1.0, 1.10), ("Spine1", 1.10, 1.20), ("Spine1", 1.20, 1.30), ("Spine2", 1.30, 1.40), ("Spine2", 1.40, 1.50)]
for bn, z0, z1 in VERT:
    yy = yb + .02 if z0 >= 1.14 else yb - .005
    box("evert", Vector((0, yy + .015, (z0 + z1) / 2)), (.11, .035, z1 - z0 - .012), "exo", bn, bev=.006)
    box("evcap", Vector((0, yy + .036, (z0 + z1) / 2)), (.05, .012, z1 - z0 - .03), "yellow", bn, bev=.003)
    for sx in (-1, 1): bolt(Vector((sx * .042, yy + .034, (z0 + z1) / 2)), Vector((0, 1, 0)), bn, .007)
for sx in (-1, 1):
    cyl("spist", Vector((sx * .075, yb + .03, .98)), Vector((sx * .075, yb + .03, 1.26)), .017, "exo", "Spine1", 8)
    cyl("spistr", Vector((sx * .075, yb + .045, 1.24)), Vector((sx * .075, yb + .045, 1.46)), .010, "steel", "Spine2", 8)
    sp = Vector((sx * .17, yb + .01, 1.47))
    bar("yoke", Vector((0, yb + .03, 1.47)), sp, .05, .03, "exo", "Spine2", up=Vector((0, 1, 0)))
    disc("eshould", sp + Vector((0, .02, 0)), Vector((0, 1, 0)), .06, .045, "yellow", "Spine2"); disc("eshc", sp + Vector((0, .045, 0)), Vector((0, 1, 0)), .025, .015, "glow", "Spine2", 10)
# ================= a7h: CLOSED CRESTED HELMET, chrome face plate, one glowing slit =================
CUR[0] = "a7h"
HV = [BODY.matrix_world @ v.co for v, w in zip(BODY.data.vertices, wsum(BODY, ["Head"])) if w > .6]
HC = Vector(((min(p.x for p in HV) + max(p.x for p in HV)) / 2, (min(p.y for p in HV) + max(p.y for p in HV)) / 2 + .01, 1.70))
HBV = bvh_region(["Head"], .55, (BODY, GL))
F, L, U = Vector((0, -1, 0)), Vector((1, 0, 0)), Vector((0, 0, 1))
def rad(a): return math.radians(a)
SPH = (lambda u: HC, lambda u, v: (F * math.cos(rad(v)) + L * math.sin(rad(v))) * math.cos(rad(u)) + U * math.sin(rad(u)))
MER = (lambda u: HC, lambda u, v: (F * math.cos(rad(v)) + U * math.sin(rad(v))) * math.cos(rad(u)) + L * math.sin(rad(u)))
plate("dome", SPH, -58, 87, 0, 360, 13, 26, HBV, .3, .026, .014, "steel", "Head", wrap=True, rmin=.095)
plate("face", SPH, -52, 9, -52, 52, 7, 11, HBV, .3, .047, .014, "steel", "Head", rmin=.11)
plate("slit", SPH, 11, 17, -46, 46, 2, 11, HBV, .3, .036, .006, "glow", "Head", rmin=.1, roll=0, bev=0)
plate("brow", SPH, 19, 31, -75, 75, 3, 14, HBV, .3, .044, .012, "steeld", "Head", rmin=.11)
for sg in (1, -1):
    v0, v1 = sorted((sg * 58, sg * 112)); plate("cheek", SPH, -50, 6, v0, v1, 6, 5, HBV, .3, .05, .014, "steeld", "Head", rmin=.11)
    for vv in (sg * 66, sg * 104): p, n = at("cheek", 0, vv); bolt(p, n, "Head", .008)
plate("crest1", MER, -4, 4, 35, 200, 2, 14, HBV, .3, .038, .02, "steeld", "Head", rmin=.11, roll=.3)
plate("slitv", SPH, -22, 12, -3.5, 3.5, 5, 2, HBV, .3, .05, .006, "glow", "Head", rmin=.11, roll=0, bev=0)
plate("nape1", SPH, -52, -32, 125, 235, 3, 9, HBV, .3, .05, .012, "steel", "Head", rmin=.1)
plate("nape2", SPH, -66, -48, 130, 230, 3, 9, HBV, .3, .066, .012, "steeld", "Head", rmin=.1)
p0, n0 = at("face", -12, 0, .004); bar("ridge", at("face", -48, 0, .002)[0], at("face", -25, 0, .002)[0], .028, .014, "steeld", "Head", up=n0)
for sg in (1, -1):
    for k in range(3):
        p, n = at("face", -40 + k * 8, sg * 24); box("vent", p, (.004, .05, .012), "rubber", "Head", z=n, y=Vector((0, 0, 1)), bev=0)
    for uu in (-40, 2): p, n = at("face", uu, sg * 42); bolt(p, n, "Head", .008)
p, n = at("dome", 0, 90); box("comms", p + n * .015, (.07, .05, .03), "exo", "Head", z=n, bev=.006, seg=2)
cyl("ant", p + n * .03 + Vector((0, .02, 0)), p + n * .05 + Vector((0, .05, .16)), .004, "rubber", "Head", 6)
# ================= a7b: TOWERING FRAME PACK + POWER UNIT, rigid on Spine2 =================
CUR[0] = "a7b"; B = "Spine2"
y0 = yb + .04; V3 = Vector
for sx in (-1, 1):
    box("up", V3((sx * .21, y0 + .018, 1.38)), (.04, .036, 1.20), "steeld", B, bev=.008)
    box("shpad", V3((sx * .11, y0 - .02, 1.36)), (.07, .04, .34), "canvasd", B, bev=.015, seg=2)
for zz in (.82, 1.30, 1.96): box("cross", V3((0, y0 + .018, zz)), (.46, .03, .035), "steeld", B, bev=.006)
# power unit
box("pu", V3((0, y0 + .125, .93)), (.40, .18, .25), "exo", B, bev=.02, seg=2)
for k in range(3):
    cyl("cell", V3((-.17, y0 + .2 - k * .0, .865 + k * .065)), V3((.17, y0 + .2, .865 + k * .065)), .022, "glow", B, 10)
    box("grille", V3((0, y0 + .218, .865 + k * .065)), (.36, .012, .012), "steeld", B, bev=.002) if False else None
for k in range(7): box("grille", V3((-.15 + k * .05, y0 + .222, .93)), (.012, .014, .22), "steeld", B, bev=.003)
for k in range(5): box("fin", V3((0, y0 + .12, 1.075 + k * .016)), (.36, .15, .006), "steel", B, bev=0)
for sx in (-1, 1): box("ycap", V3((sx * .21, y0 + .125, .93)), (.025, .19, .26), "yellow", B, bev=.006)
# bag
box("main", V3((0, y0 + .19, 1.37)), (.44, .30, .58), "canvas", B, bev=.05, seg=3)
box("lid", V3((0, y0 + .2, 1.69)), (.46, .33, .12), "canvasd", B, bev=.04, seg=3)
box("pocket", V3((0, y0 + .375, 1.27)), (.32, .09, .30), "canvasd", B, bev=.03, seg=2)
box("pflap", V3((0, y0 + .38, 1.40)), (.33, .105, .07), "canvas", B, bev=.015, seg=2)
for sx in (-1, 1):
    box("strap", V3((sx * .1, y0 + .43, 1.34)), (.035, .008, .62), "webbing", B, bev=.002)
    for zz in (1.12, 1.38, 1.62): box("buck", V3((sx * .1, y0 + .437, zz)), (.045, .01, .035), "steel", B, bev=.003)
    for z0 in (1.17, 1.48):
        box("side", V3((sx * .27, y0 + .19, z0)), (.10, .22, .26), "canvas", B, bev=.03, seg=2)
        box("sflap", V3((sx * .27, y0 + .19, z0 + .12)), (.11, .23, .05), "canvasd", B, bev=.012, seg=2)
        box("sbuck", V3((sx * .325, y0 + .19, z0 + .06)), (.01, .035, .045), "steel", B, bev=.002)
    for zz in (1.15, 1.47, 1.6): box("molle", V3((sx * .224, y0 + .19, zz)), (.006, .26, .022), "webbing", B, bev=0)
box("panel", V3((0, y0 + .432, 1.56)), (.30, .018, .14), "steel", B, bev=.006, seg=2)
for bx in (-.12, .12): bolt(V3((bx, y0 + .442, 1.53)), V3((0, 1, 0)), B, .008); bolt(V3((bx, y0 + .442, 1.6)), V3((0, 1, 0)), B, .008)
cyl("roll", V3((-.25, y0 + .2, 1.84)), V3((.25, y0 + .2, 1.84)), .095, "roll", B, 14)
for px in (-.16, .16): cyl("rstrap", V3((px - .015, y0 + .2, 1.84)), V3((px + .015, y0 + .2, 1.84)), .1, "webbing", B, 14)
box("handle", V3((0, y0 + .02, 2.0)), (.16, .025, .03), "webbing", B, bev=.008)
# radio + whip antenna, left side; hoses power unit -> shoulder drives
box("radio", V3((.33, y0 + .27, 1.62)), (.07, .09, .17), "exo", B, bev=.01, seg=2)
cyl("knob", V3((.33, y0 + .25, 1.705)), V3((.33, y0 + .25, 1.73)), .012, "rubber", B, 8)
cyl("whip", V3((.33, y0 + .29, 1.70)), V3((.37, y0 + .31, 2.05)), .0045, "rubber", B, 6, r2=.002)
for sx in (-1, 1):
    a, c = V3((sx * .19, y0 + .12, 1.06)), V3((sx * .17, yb + .055, 1.47)); m = V3((sx * .33, y0 + .05, 1.25))
    P = [(1 - t) ** 2 * a + 2 * (1 - t) * t * m + t * t * c for t in map(float, np.linspace(0, 1, 7))]
    for p, q in zip(P, P[1:]): cyl("hose", p, q + (q - p) * .08, .013, "rubber", B, 8)
# shoulder straps over the armour: ride the top of a7v
VV, FF = [], []
for o in PIECE["a7v"]:
    b = len(VV); VV += [v.co.copy() for v in o.data.vertices]; FF += [[b + i for i in p.vertices] for p in o.data.polygons]
ARM = BVHTree.FromPolygons(VV, FF)
for sx in (-1, 1):
    pts = []
    for yy in (y0 - .03,):
        pts.append(V3((sx * .11, yy, 1.36)))
    for yy in (.12, .06, 0, -.06):
        h = ARM.ray_cast(V3((sx * .115, yy, 2.0)), V3((0, 0, -1)), 1.0)
        if h[0] and h[0].z < 1.62: pts.append(h[0] + V3((0, 0, .012)))
    for zz in (1.40, 1.30, 1.21):
        h = ARM.ray_cast(V3((sx * .12, -.6, zz)), V3((0, 1, 0)), 1.0)
        if h[0]: pts.append(h[0] + V3((0, -.012, 0)))
    for p, q in zip(pts, pts[1:]): bar("shstrap", p, q + (q - p).normalized() * .02, .055, .012, "webbing", B, up=V3((0, 0, 1)) if abs((q - p).z) < .5 * (q - p).length else V3((0, -1, 0)))
    if len(pts) > 5: box("sbuckle", pts[-2] + V3((0, -.008, 0)), (.06, .05, .01), "steel", B, z=V3((0, -1, 0)), bev=.003)
print("STRAP pts", len(pts))
# creator 2026-12-08 «я на кусок металла ходячего похож»: the pack shrinks to 72% about its seat so the fighter reads past it
PIV = Vector((0, y0, 1.12))
for o in PIECE["a7b"]:
    if o.name.startswith(("shstrap", "sbuckle")): continue
    for v in o.data.vertices: v.co = PIV + (v.co - PIV) * .72
# creator 2026-12-08 «Пластины верни»: the plates stay (tried a plateless suit, he asked them back)
# ================= join, weld, box-UV, smooth, skin, export =================
def act(o):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
TRIS = {}; FINAL = {}
for pid, obs in PIECE.items():
    act(obs[0])
    for x in obs: x.select_set(True)
    bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = pid
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0003)
    uvl = bm.loops.layers.uv.verify(); T = .45   # box projection: a texture tile per 45 cm, every face
    for f in bm.faces:
        n = f.normal; ax = max(range(3), key=lambda k: abs(n[k]))
        for lp in f.loops:
            c = lp.vert.co; uv = (c.y, c.z) if ax == 0 else (c.x, c.z) if ax == 1 else (c.x, c.y)
            lp[uvl].uv = (uv[0] / T, uv[1] / T)
    bm.to_mesh(o.data); bm.free()
    nt = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if nt > 24000:   # tablet budget: collapse the flattest triangles first, weights and UVs ride along
        d = o.modifiers.new("d", "DECIMATE"); d.ratio = 23500 / nt; apply_mods(o)
    for p in o.data.polygons: p.use_smooth = True
    try: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
    except Exception as e: print("smooth", e)
    o.parent = rig; o.matrix_parent_inverse = rig.matrix_world.inverted()
    md = o.modifiers.new("skin", "ARMATURE"); md.object = rig
    TRIS[pid] = sum(len(p.vertices) - 2 for p in o.data.polygons); FINAL[pid] = o
print("TRIS", TRIS)
def export(o, path):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    o.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format="GLB", export_skins=True, export_animations=False,
                              export_apply=True, export_yup=True, export_image_format="JPEG", export_jpeg_quality=85, export_morph=False)
if STAGE != "proof":
    for pid, o in FINAL.items(): export(o, f"{OUT}/{pid}.glb")
# ================= proofs: wearing the set, rest + extreme pose =================
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.cycles.use_denoising = True
sc.render.resolution_x = 600; sc.render.resolution_y = 860
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[1].default_value = .45
w.node_tree.nodes["Background"].inputs[0].default_value = (.55, .58, .62, 1)
for loc, e in (((2.5, -3, 3.2), 700), ((-2.5, 3, 2.8), 600), ((-3, -1.5, 1.2), 220), ((3, 2.5, 1.5), 300)):
    bpy.ops.object.light_add(type="AREA", location=loc); Lt = bpy.context.object; Lt.data.energy = e; Lt.data.size = 2.5
    Lt.rotation_euler = (Vector((0, 0, 1.2)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
bpy.ops.mesh.primitive_plane_add(size=8); fl = bpy.context.object; fm = bpy.data.materials.new("fl"); fm.use_nodes = True
fm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.3, .3, .32, 1); fl.data.materials.append(fm)
def cam(loc, tgt, lens):
    bpy.ops.object.camera_add(location=loc); c = bpy.context.object; c.data.lens = lens
    c.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.camera = c
def shot(tag, loc, tgt=(0, 0, 1.05), lens=38):
    cam(loc, tgt, lens); sc.render.filepath = f"{OUT}/proof_{tag}.png"; bpy.ops.render.render(write_still=True)
VIEWS = sys.argv[sys.argv.index("--") + 2].split(",") if "--" in sys.argv and len(sys.argv) > sys.argv.index("--") + 2 else ["front", "back", "side", "pose"]
if "front" in VIEWS: shot("front", (1.7, -3.0, 1.45))
if "back" in VIEWS: shot("back", (-1.5, 3.1, 1.55))
if "side" in VIEWS: shot("side", (3.4, -.15, 1.35))
if "head" in VIEWS: shot("head", (.7, -1.1, 1.75), (0, 0, 1.62), 50)
pb = rig.pose.bones
def aim(bn, d):
    bpy.context.view_layer.update(); p = pb[bn]; M = p.matrix.copy(); cur = M.col[1].xyz.normalized()
    q = cur.rotation_difference(Vector(d).normalized()); T = M.translation.copy()
    p.matrix = Matrix.Translation(T) @ q.to_matrix().to_4x4() @ Matrix.Translation(-T) @ M; bpy.context.view_layer.update()
for bn, d in (("Spine1", (0, -.25, 1)), ("RightArm", (-.15, -1, .02)), ("RightForeArm", (.35, -1, .05)), ("LeftArm", (.2, -1, .05)), ("LeftForeArm", (-.45, -1, .1)),
              ("RightUpLeg", (-.05, -.94, -.34)), ("RightLeg", (0, .12, -1)), ("LeftUpLeg", (.05, -.25, -1)), ("LeftLeg", (0, .3, -1))):
    aim(bn, d)
if "pose" in VIEWS: shot("pose", (2.0, -2.6, 1.5), (0, -.1, 1.0))
if "pose2" in VIEWS: shot("pose2", (-2.4, -1.6, 1.4), (0, -.1, 1.0))
print("DONE", TRIS)
