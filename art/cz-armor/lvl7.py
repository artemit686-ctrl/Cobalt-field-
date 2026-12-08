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
if not os.path.exists(f"{TEX}/steel.jpg"):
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
    rust = np.clip(fbm(N, 9) - .62, 0, 1) * 2.2   # forge scale / rust bloom in the worst spots
    def tint(c, k=1.0): return g[..., None] * np.array(c) * k * (1 - rust[..., None] * .5) + rust[..., None] * np.array((.30, .17, .08)) * .5
    save("steel", tint((.80, .81, .83))); save("steeld", tint((.58, .59, .61))); save("exo", tint((.20, .205, .215)))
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
    save("under", us[..., None] * np.array((.17, .18, .16)))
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
mat("steel", "steel", .38, .75, True); mat("steeld", "steeld", .45, .7, True); mat("exo", "exo", .5, .6, True); mat("yellow", "yellow", .55, .2)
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
    bm.normal_update(); f = bm.faces[0]; c = f.calc_center_median()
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
