# art/cz-armor/lvl5.py: CONFLICT ZONE ур.5 for the REALISTIC zone fighter (cz_soldier.glb, mpfb male on Human.rig).
# a5h green ballistic helmet (mid-cut, ARC rails, NVG shroud + flipped tubes, cover bands, counterweight, chin strap)
# a5v grey plate carrier (shooter's-cut plates, cummerbund, MOLLE, mag/admin/radio/grenade pouches, deltoid pads)
# a5b tall frame pack (alloy frame, rigid on Spine2, lid, pockets, compression straps, bedroll, harness)
# Shells are ray-sampled off his surface (Field), pushed out by a margin, skinned by bone name. base / cobra / steel.
import bpy, bmesh, math, os, sys, subprocess
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
OUT = "/workspace/czarmor/lvl5"; os.makedirs(OUT + "/tex", exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/workspace/czsoldier/cz_soldier.glb")
rig = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
JK = bpy.data.objects["Human.male_casualsuit05"]; BODY = bpy.data.objects["Human"]
CHAR = [o for o in bpy.context.scene.objects if o.type == "MESH"]
V3 = lambda *a: Vector(a)
# ================= textures (seamless, numpy) =================
N = 512; rng = np.random.default_rng(7)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
def blur(a, s):
    f = np.fft.fftfreq(N); g = np.exp(-2 * (np.pi * s) ** 2 * (f[:, None] ** 2 + f[None, :] ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(a) * g)).astype(np.float32)
def nz(s):
    a = blur(rng.random((N, N)).astype(np.float32), s); a -= a.min(); return a / (a.max() + 1e-6)
def scratches(n, lo=6, hi=60):
    m = np.zeros((N, N), np.float32)
    for _ in range(n):
        x0, y0 = rng.uniform(0, N, 2); a = rng.uniform(0, 6.283); L = rng.uniform(lo, hi)
        for k in range(int(L)):
            m[int(y0 + math.sin(a) * k) % N, int(x0 + math.cos(a) * k) % N] = 1
    return np.clip(blur(m, .6) * 3, 0, 1)
weave = 0.5 + 0.5 * np.sin(2 * np.pi * xx / 4) * np.sin(2 * np.pi * yy / 4)
D = {}
D["cordura"] = (0.86 + 0.08 * weave + 0.10 * (nz(1) - .5) - 0.16 * np.clip(nz(40) - .55, 0, 1) - 0.10 * np.clip(nz(12) - .6, 0, 1) * 2
                + 0.10 * scratches(70), None)
chip = np.clip((nz(5) - .70) * 12, 0, 1); edge = np.clip((nz(5) - .66) * 12, 0, 1) - chip
D["paint"] = (0.93 + 0.06 * (nz(2) - .5) - 0.12 * np.clip(nz(35) - .5, 0, 1) + 0.12 * scratches(90, 4, 30), chip * 0.85 + edge * 0.0)
D["web"] = (0.80 + 0.14 * np.sin(2 * np.pi * yy / 3) ** 2 + 0.08 * (nz(.8) - .5) - 0.10 * np.clip(nz(30) - .5, 0, 1), None)
D["plastic"] = (0.92 + 0.08 * (nz(1.5) - .5) + 0.18 * scratches(60, 4, 25), None)
brushed = blur(rng.random((N, N)).astype(np.float32), .5); brushed = sum(np.roll(brushed, k, 1) for k in range(-12, 13)) / 25
D["metal"] = (0.82 + 1.6 * (brushed - brushed.mean()) - 0.15 * np.clip(nz(25) - .5, 0, 1) + 0.25 * scratches(140, 5, 50), None)
D["velcro"] = (0.75 + 0.35 * (nz(.7) - .5) + 0.1 * (nz(3) - .5), None)
for k, (a, m) in D.items(): D[k] = (np.clip(a, 0, 1.3), m)
def save_img(name, rgb):
    img = bpy.data.images.new(name, N, N, alpha=False)
    rgba = np.concatenate([np.clip(rgb, 0, 1), np.ones((N, N, 1), np.float32)], 2)
    img.pixels.foreach_set(rgba.astype(np.float32).ravel()); img.filepath_raw = f"{OUT}/tex/{name}.png"; img.file_format = "PNG"; img.save()
    return img
# surface -> detail map, roughness, metallic ; colours per variant (sRGB 0-255)
SURF = {"carrier": ("cordura", .85, 0), "pack": ("cordura", .85, 0), "helmet": ("paint", .55, 0), "web": ("web", .8, 0),
        "hw": ("plastic", .45, 0), "metal": ("metal", .35, 1), "velcro": ("velcro", .95, 0), "patch": ("cordura", .85, 0),
        "stripe": ("paint", .45, 0), "orange": ("plastic", .6, 0), "roll": ("cordura", .9, 0), "pad": ("cordura", .9, 0), "glass": (None, .05, 0)}
COL = {"base": {"carrier": (118, 122, 124), "pack": (108, 112, 110), "helmet": (62, 80, 50), "web": (34, 35, 36), "hw": (20, 20, 21), "metal": (120, 122, 124),
                "velcro": (60, 62, 60), "patch": (140, 122, 86), "stripe": (58, 60, 62), "orange": (196, 84, 24), "roll": (70, 82, 52), "pad": (50, 52, 54), "glass": (8, 14, 10)},
       "cobra": {"carrier": (34, 34, 36), "pack": (34, 34, 36), "helmet": (30, 30, 32), "web": (250, 196, 12), "hw": (18, 18, 19), "metal": (90, 90, 92),
                 "velcro": (42, 42, 42), "patch": (250, 196, 12), "stripe": (255, 204, 0), "orange": (250, 196, 12), "roll": (40, 40, 42), "pad": (28, 28, 30), "glass": (8, 10, 12)},
       "steel": {"carrier": (30, 42, 74), "pack": (28, 40, 70), "helmet": (32, 46, 82), "web": (18, 26, 48), "hw": (14, 18, 32), "metal": (70, 84, 120),
                 "velcro": (24, 32, 56), "patch": (52, 70, 112), "stripe": (60, 82, 132), "orange": (52, 70, 112), "roll": (24, 34, 60), "pad": (18, 24, 44), "glass": (8, 10, 20)}}
MAT = {}
for var, cols in COL.items():
    for s, (det, rough, metal) in SURF.items():
        c = np.array(cols[s], np.float32) / 255
        m = bpy.data.materials.new(f"{s}_{var}" if var != "base" else s); m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
        if det:
            a, chipm = D[det]; rgb = c[None, None, :] * a[:, :, None]
            if chipm is not None:   # worn chips show dark primer / bare grey
                rgb = rgb * (1 - chipm[:, :, None]) + np.array([.16, .16, .15])[None, None, :] * chipm[:, :, None]
            img = save_img(m.name, rgb); t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = img
            m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"])
        else:
            b.inputs["Base Color"].default_value = (*(c ** 2.2), 1)
        if var == "cobra" and s in ("stripe", "web", "patch", "orange"):
            b.inputs["Emission Color"].default_value = (1, .55, 0, 1); b.inputs["Emission Strength"].default_value = .25
        MAT[(s, var)] = m
# ================= sampling his surface =================
def region_bvh(objs, groups, th=.5):
    verts, polys = [], []
    for o in objs:
        idx = {o.vertex_groups[n].index for n in groups if n in o.vertex_groups}
        ok = [sum(g.weight for g in v.groups if g.group in idx) >= th for v in o.data.vertices]
        base = len(verts); mw = o.matrix_world; verts += [mw @ v.co for v in o.data.vertices]
        for p in o.data.polygons:
            if sum(ok[i] for i in p.vertices) * 2 >= len(p.vertices): polys.append([base + i for i in p.vertices])
    return BVHTree.FromPolygons(verts, polys)
def fill_smooth(R, passes, wrap_axis=1):
    for i in range(R.shape[0]):
        r = R[i]; ok = ~np.isnan(r)
        if ok.sum() == 0: continue
        n = len(r); idx = np.arange(n); good = idx[ok]
        R[i] = np.interp(idx, np.concatenate([good - n, good, good + n]), np.concatenate([r[ok]] * 3))
    for i in range(R.shape[0]):
        if np.isnan(R[i]).all():
            j = min((k for k in range(R.shape[0]) if not np.isnan(R[k]).all()), key=lambda k: abs(k - i)); R[i] = R[j]
    S = R.copy()
    for _ in range(passes):
        S = (S + np.roll(S, 1, 1) + np.roll(S, -1, 1)) / 3
        S[1:-1] = (S[1:-1] * 2 + S[:-2] + S[2:]) / 4
    return R, S
class Field:   # radius of his surface around an axis: r(t, s), t radians from 'front', s metres along the axis
    def __init__(s, c0, axis, front, s0, s1, ds, dt, bvh, passes=3):
        s.c0 = Vector(c0); s.ax = Vector(axis).normalized(); f = Vector(front); s.f = (f - s.ax * f.dot(s.ax)).normalized(); s.sd = s.ax.cross(s.f)
        s.S = np.arange(s0, s1 + 1e-6, ds); s.dt = math.radians(dt); s.T = np.arange(0, 2 * math.pi - 1e-6, s.dt)
        R = np.full((len(s.S), len(s.T)), np.nan)
        for i, ss in enumerate(s.S):
            c = s.c0 + s.ax * ss
            for j, t in enumerate(s.T):
                d = s.dir(t); h = bvh.ray_cast(c + d * .7, -d, .7)
                if h[0] is not None: R[i, j] = (h[0] - c).dot(d)
        raw, sm = fill_smooth(R, passes); s.R = np.maximum(raw, sm)
    def dir(s, t): return s.f * math.cos(t) + s.sd * math.sin(t)
    def tan(s, t): return -s.f * math.sin(t) + s.sd * math.cos(t)
    def r(s, t, ss):
        fi = np.clip((ss - s.S[0]) / (s.S[1] - s.S[0]), 0, len(s.S) - 1.001); i = int(fi); a = fi - i
        fj = (t % (2 * math.pi)) / s.dt; j = int(fj) % len(s.T); b = fj - int(fj); j2 = (j + 1) % len(s.T)
        R = s.R; return (R[i, j] * (1 - b) + R[i, j2] * b) * (1 - a) + (R[i + 1, j] * (1 - b) + R[i + 1, j2] * b) * a
    def pt(s, t, ss, rad): return s.c0 + s.ax * ss + s.dir(t) * rad
    def frame(s, t, ss, rad):   # X tangent, Y outward, Z along axis
        Y = s.dir(t); Z = s.ax; X = Y.cross(Z); M = Matrix.Identity(4)
        for k in range(3): M[k][0], M[k][1], M[k][2], M[k][3] = X[k], Y[k], Z[k], s.pt(t, ss, rad)[k]
        return M
TRUNK = ("Hips", "Spine", "Spine1", "Spine2", "Neck", "LeftShoulder", "RightShoulder")
TB = region_bvh([JK, BODY], TRUNK)
CY = 0.0
TF = Field((0, CY, 0), (0, 0, 1), (0, -1, 0), .90, 1.62, .01, 3, TB)
print("torso r at chest front/side/back", [round(TF.r(math.radians(a), 1.35), 3) for a in (0, 90, 180, 270)])
# ================= mesh helpers =================
PARTS = {"a5h": [], "a5v": [], "a5b": []}; CUR = ["a5h"]
def mk(name, bm, mats, wt):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    uv = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        n = f.normal; ax = max(range(3), key=lambda k: abs(n[k])); u, v = [k for k in range(3) if k != ax]
        for l in f.loops: l[uv].uv = (l.vert.co[u] * 4.0, l.vert.co[v] * 4.0)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for s in (mats if isinstance(mats, (list, tuple)) else [mats]): me.materials.append(MAT[(s, "base")])
    o["wt"] = wt; PARTS[CUR[0]].append(o); return o
def box(name, M, w, d, h, mat, wt, bev=.004, seg=2, y0=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * w, y0 + (v.co.y + .5) * d, v.co.z * h))
    if bev > 0: bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=min(bev, w / 2.2, d / 2.2, h / 2.2), segments=seg, affect="EDGES", profile=.5)
    bmesh.ops.transform(bm, matrix=M, verts=bm.verts); return mk(name, bm, mat, wt)
def cyl(name, p0, p1, r, mat, wt, seg=10, r2=None):
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=d.length)
    R = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation((p0 + p1) / 2) @ R, verts=bm.verts); return mk(name, bm, mat, wt)
def sweep(name, pts, nrms, w, th, mat, wt):
    bm = bmesh.new(); rings = []
    for i, p in enumerate(pts):
        tg = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); n = (nrms[i] - tg * nrms[i].dot(tg)).normalized()
        sd = tg.cross(n).normalized() * w / 2
        rings.append([bm.verts.new(p - sd), bm.verts.new(p + sd), bm.verts.new(p + sd + n * th), bm.verts.new(p - sd + n * th)])
    for a, b in zip(rings, rings[1:]):
        for k in range(4): bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1]); return mk(name, bm, mat, wt)
def panel(name, F, tc, half, s0, s1, radf, th, mats, wt, nt=18, ns=10, cut=None):
    """closed shell over F between angles tc±half(v) and s0..s1; radf(t,s) inner radius; face mat 0, rim mat 1"""
    bm = bmesh.new(); O, I = [], []
    for k in range(ns + 1):
        v = k / ns; ss = s0 + (s1 - s0) * v; h = half * (cut(v) if cut else 1); ro, ri = [], []
        for m in range(nt + 1):
            t = tc - h + 2 * h * m / nt; r = radf(t, ss)
            ro.append(bm.verts.new(F.pt(t, ss, r + th))); ri.append(bm.verts.new(F.pt(t, ss, r)))
        O.append(ro); I.append(ri)
    for k in range(ns):
        for m in range(nt):
            bm.faces.new((O[k][m], O[k][m + 1], O[k + 1][m + 1], O[k + 1][m]))
            bm.faces.new((I[k][m], I[k + 1][m], I[k + 1][m + 1], I[k][m + 1]))
    rim = []
    for k in range(ns): rim += [bm.faces.new((O[k][0], O[k + 1][0], I[k + 1][0], I[k][0])), bm.faces.new((O[k][nt], I[k][nt], I[k + 1][nt], O[k + 1][nt]))]
    for m in range(nt): rim += [bm.faces.new((O[0][m], I[0][m], I[0][m + 1], O[0][m + 1])), bm.faces.new((O[ns][m], O[ns][m + 1], I[ns][m + 1], I[ns][m]))]
    if len(mats) > 1:
        for f in rim: f.material_index = 1
    return mk(name, bm, mats, wt)
def strip_rows(name, F, tc, half, zs, radf, mat, wt, hgt=.025, th=.004):   # MOLLE webbing rows with bar-tack gaps
    for z in zs:
        for a, b in ((tc - half, tc - half / 3 - .01), (tc - half / 3 + .01, tc + half / 3 - .01), (tc + half / 3 + .01, tc + half)):
            panel(name, F, (a + b) / 2, (b - a) / 2, z - hgt / 2, z + hgt / 2, radf, th, [mat], wt, nt=6, ns=1)
R_ = math.radians
# ======================= a5h: green ballistic helmet =======================
CUR[0] = "a5h"; HW = "bone:Head"
hi = BODY.vertex_groups["Head"].index
HP = np.array([(BODY.matrix_world @ v.co)[:] for v in BODY.data.vertices if any(g.group == hi and g.weight > .5 for g in v.groups)])
lo_, hi_ = HP.min(0), HP.max(0); HC = Vector(((lo_[0] + hi_[0]) / 2, (lo_[1] + hi_[1]) / 2, (lo_[2] + hi_[2]) / 2 + .01))
print("HEAD bbox", lo_.round(3), hi_.round(3), "centre", HC)
HB = region_bvh([BODY] + [o for o in CHAR if o.name not in ("glasses", "Human", "Human.male_casualsuit05", "Human.shoes03")], ("Head",), .3)
AZ = np.radians(np.arange(0, 360, 7.5)); EL = np.radians(np.arange(-40, 90.1, 5))
def hdir(a, e): return Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
RH = np.full((len(EL), len(AZ)), np.nan)
for i, e in enumerate(EL):
    for j, a in enumerate(AZ):
        d = hdir(a, e); h = HB.ray_cast(HC + d * .4, -d, .4)
        if h[0] is not None: RH[i, j] = (h[0] - HC).length
raw, sm = fill_smooth(RH, 8); RH = np.maximum(raw, sm); RH[-1, :] = RH[-1].max()
def hr(a, e):
    fi = np.clip((e - EL[0]) / (EL[1] - EL[0]), 0, len(EL) - 1.001); i = int(fi); u = fi - i
    fj = (a % (2 * math.pi)) / (AZ[1] - AZ[0]); j = int(fj) % len(AZ); b = fj - int(fj); j2 = (j + 1) % len(AZ)
    return (RH[i, j] * (1 - b) + RH[i, j2] * b) * (1 - u) + (RH[i + 1, j] * (1 - b) + RH[i + 1, j2] * b) * u
HM, HT = .022, .011          # air gap, shell thickness
CUTT = [(0, 30), (35, 24), (60, 14), (80, 22), (105, 22), (125, 4), (150, -14), (180, -20)]   # mid-cut rim: brow, temple, over the ear, nape
def ecut(a):
    d = abs(((math.degrees(a) + 180) % 360) - 180); xs, ys = zip(*CUTT); return R_(np.interp(d, xs, ys))
def hpt(a, e, off=0.0): return HC + hdir(a, e) * (hr(a, e) + HM + off)
def hframe(a, e, off=0.0):
    Y = hdir(a, e); Z = (hdir(a, e + .02) - hdir(a, e - .02)).normalized(); X = Y.cross(Z); M = Matrix.Identity(4); p = hpt(a, e, off)
    for k in range(3): M[k][0], M[k][1], M[k][2], M[k][3] = X[k], Y[k], Z[k], p[k]
    return M
def hshell(name, mats, off, th, e_lo, e_hi, a0=0, a1=2 * math.pi, na=48, ne=14, cap=True):
    bm = bmesh.new(); O, I = [], []; full = cap
    for k in range(ne + 1):
        v = k / ne; ro, ri = [], []
        for m in range(na if full else na + 1):
            a = a0 + (a1 - a0) * m / na; lo = e_lo(a); e = lo + (e_hi(a) - lo) * v
            ro.append(bm.verts.new(hpt(a, e, off + th))); ri.append(bm.verts.new(hpt(a, e, off)))
        O.append(ro); I.append(ri)
    M_ = na if full else na + 1; rim = []
    for k in range(ne):
        for m in range(na):
            m2 = (m + 1) % M_
            bm.faces.new((O[k][m], O[k][m2], O[k + 1][m2], O[k + 1][m])); bm.faces.new((I[k][m], I[k + 1][m], I[k + 1][m2], I[k][m2]))
    for m in range(na):
        m2 = (m + 1) % M_; rim.append(bm.faces.new((O[0][m], I[0][m], I[0][m2], O[0][m2])))
    if cap:
        to = bm.verts.new(HC + Vector((0, 0, RH[-1, 0] + HM + off + th))); ti = bm.verts.new(HC + Vector((0, 0, RH[-1, 0] + HM + off)))
        for m in range(na):
            m2 = (m + 1) % M_; bm.faces.new((O[ne][m], O[ne][m2], to)); bm.faces.new((I[ne][m2], I[ne][m], ti))
    else:
        rim.append(bm.faces.new([O[ne][m] for m in range(M_)][::-1] + [I[ne][m] for m in range(M_)]) if False else None); rim = [f for f in rim if f]
        for k in range(ne):
            rim.append(bm.faces.new((O[k][0], O[k + 1][0], I[k + 1][0], I[k][0]))); rim.append(bm.faces.new((O[k][na], I[k][na], I[k + 1][na], O[k + 1][na])))
        for m in range(na): rim.append(bm.faces.new((O[ne][m], O[ne][m + 1], I[ne][m + 1], I[ne][m])))
    if len(mats) > 1:
        for f in rim: f.material_index = 1
    return mk(name, bm, mats, HW)
TOP = lambda a: R_(84)
hshell("a5h_shell", ["helmet", "hw"], 0, HT, ecut, TOP, ne=16)
# rubber edge trim round the rim
rp = [hpt(a, ecut(a) + R_(1.2), HT * .5) for a in np.linspace(0, 2 * math.pi, 73)]
sweep("a5h_trim", rp, [hdir(a, ecut(a)) for a in np.linspace(0, 2 * math.pi, 73)], .014, .008, "hw", HW)
# cover bands (stretch cord): one round the crown, two over the top, cobra/base stripe down the centre
hshell("a5h_band", ["web"], HT, .004, lambda a: R_(38), lambda a: R_(44), na=48, ne=1)
for a0 in (R_(-28), R_(22), R_(152), R_(202)):
    hshell("a5h_bandtop", ["web"], HT, .004, lambda a: R_(-25) if abs(((math.degrees(a)+180)%360)-180) > 90 else R_(30), lambda a: R_(84), a0=a0, a1=a0 + R_(5), na=2, ne=10, cap=False)
for a0 in (R_(-5), R_(175)):
    hshell("a5h_stripe", ["stripe"], HT, .003, lambda a: R_(28) if abs(((math.degrees(a)+180)%360)-180) < 90 else R_(-12), lambda a: R_(83), a0=a0, a1=a0 + R_(10), na=2, ne=14, cap=False)
for s_ in (-1, 1):   # bold side stripes along the rim
    hshell("a5h_stripe", ["stripe"], HT, .003, lambda a: ecut(a) + R_(7), lambda a: ecut(a) + R_(13), a0=R_(s_ * 40), a1=R_(s_ * 140), na=12, ne=1, cap=False)
# ARC side rails with slots and end bolts
for s_ in (-1, 1):
    a = R_(90 * s_)
    for i, aa in enumerate(np.linspace(R_(70), R_(118), 7)):
        box("a5h_rail", hframe(s_ * aa, R_(26), HT), .028, .012, .026, "hw", HW, bev=.003, seg=1)
    for aa in (R_(66), R_(122)): cyl("a5h_bolt", hpt(s_ * aa, R_(26), HT), hpt(s_ * aa, R_(26), HT + .016), .006, "metal", HW, 8)
    box("a5h_velcro_side", hframe(s_ * R_(95), R_(50), HT + .003), .07, .003, .05, "velcro", HW, bev=0)
# NVG shroud on the brow, mount arm, flipped-up twin tubes
box("a5h_shroud", hframe(0, R_(38), HT), .075, .012, .055, "hw", HW, bev=.006)
for bx in (-.022, .022): cyl("a5h_shbolt", hframe(0, R_(38), HT + .012) @ V3(bx, 0, -.015), hframe(0, R_(38), HT + .016) @ V3(bx, 0, -.015), .005, "metal", HW, 8)
M0 = hframe(0, R_(40), HT + .012)
box("a5h_mount", M0 @ Matrix.Translation((0, 0, .0)), .05, .03, .045, "hw", HW, bev=.006)
box("a5h_arm", M0 @ Matrix.Translation((0, .028, .02)), .03, .02, .06, "hw", HW, bev=.005)
for tx in (-.032, .032):
    p0 = M0 @ V3(tx, .045, .015); p1 = M0 @ V3(tx, .06, .095)
    cyl("a5h_tube", p0, p1, .019, "hw", HW, 14); cyl("a5h_lens", p1, p1 + (p1 - p0).normalized() * .004, .015, "glass", HW, 14)
    cyl("a5h_ring", p1 - (p1 - p0).normalized() * .01, p1, .021, "metal", HW, 14)
box("a5h_bridge", M0 @ Matrix.Translation((0, .045, .045)), .06, .03, .03, "hw", HW, bev=.006)
# counterweight battery pouch on the back, velcro and IR strobe on top
Mb = hframe(R_(180), R_(18), HT)
box("a5h_cw", Mb, .11, .035, .065, "pad", HW, bev=.012, seg=3); box("a5h_cwflap", Mb @ Matrix.Translation((0, .03, .02)), .112, .008, .03, "pad", HW, bev=.004)
box("a5h_cwstripe", Mb @ Matrix.Translation((0, .035, -.012)), .112, .003, .012, "stripe", HW, bev=0)
box("a5h_velcro_top", hframe(R_(180), R_(55), HT + .003), .09, .003, .06, "velcro", HW, bev=0)
box("a5h_ir", hframe(R_(180), R_(55), HT + .006), .025, .014, .025, "hw", HW, bev=.004)
box("a5h_patch", hframe(R_(180), R_(55), HT + .007) @ Matrix.Translation((0, 0, -.022)), .05, .002, .012, "patch", HW, bev=0)
# chin strap: from the ear down under the jaw, pushed out of his face
def push(ps, bvh, m):
    out = []
    for p in ps:
        q, n, _, dist = bvh.find_nearest(p)
        if q is not None and (p - q).dot(n) < m: p = q + n * m
        out.append(p)
    return out
CS = []
for s_ in (-1, 1):
    p0 = hpt(R_(100) * s_, ecut(R_(100)), 0); p1 = HC + Vector((s_ * .075, -.035, -.075)); p2 = HC + Vector((s_ * .035, -.07, -.125)); p3 = HC + Vector((0, -.075, -.135))
    CS += [p0 + (p1 - p0) * u for u in np.linspace(0, 1, 5)][:-1] + [p1 + (p2 - p1) * u for u in np.linspace(0, 1, 4)][:-1] + [p2 + (p3 - p2) * u for u in np.linspace(0, 1, 3)]
    if s_ < 0: CS = CS[::-1][:-1]
CS = push(push(CS, HB, .009), HB, .009)
sweep("a5h_chin", CS, [(p - HC).normalized() for p in CS], .02, .004, "web", HW)
box("a5h_buckle", Matrix.Translation(CS[len(CS) // 2 + 2]) @ Vector((0, -1, 0)).rotation_difference((CS[len(CS) // 2 + 2] - HC).normalized()).to_matrix().to_4x4() @ Matrix.Rotation(R_(90), 4, "X") if False else
    Matrix.Translation(CS[len(CS) // 2 + 2]), .03, .012, .02, "hw", HW, bev=.003, y0=-.012)
print("HELMET parts", len(PARTS["a5h"]))
# ======================= a5v: grey plate carrier =======================
CUR[0] = "a5v"; SP2 = "bone:Spine2"; TRW = "trunk"
def plate_rad(tc, half, s0, s1, m):
    ts = np.linspace(tc - half - .1, tc + half + .1, 40); rr = np.array([max(TF.r(t, z) for z in np.linspace(s0, s1, 12)) for t in ts])
    rr = np.maximum(rr, np.convolve(np.pad(rr, 3, mode="edge"), np.ones(7) / 7, "valid")) + m
    return lambda t, z: float(np.interp(t, ts, rr))
PTH = .028
FP = (0, R_(37), 1.13, 1.45); BP = (math.pi, R_(40), 1.10, 1.47)
frad = plate_rad(FP[0], FP[1], FP[2], FP[3], .02); brad = plate_rad(BP[0], BP[1], BP[2], BP[3], .02)
shooter = lambda v: 1 if v < .62 else 1 - (v - .62) / .38 * .5
panel("a5v_front", TF, FP[0], FP[1], FP[2], FP[3], frad, PTH, ["carrier", "web"], SP2, nt=22, ns=12, cut=shooter)
panel("a5v_back", TF, BP[0], BP[1], BP[2], BP[3], brad, PTH, ["carrier", "web"], SP2, nt=22, ns=12, cut=lambda v: 1 if v < .8 else 1 - (v - .8) / .2 * .25)
cb = lambda t, z: TF.r(t, z) + .017
for s_ in (-1, 1):
    panel("a5v_cummer", TF, s_ * R_(91), R_(56), 1.10, 1.29, cb, .013, ["carrier", "web"], TRW, nt=20, ns=6)
    strip_rows("a5v_molle", TF, s_ * R_(91), R_(40), (1.14, 1.18, 1.22, 1.26), lambda t, z: cb(t, z) + .013, "web", TRW)
    panel("a5v_stripe", TF, s_ * R_(91), R_(48), 1.105, 1.12, lambda t, z: cb(t, z) + .013, .003, ["stripe"], TRW, nt=16, ns=1)
# MOLLE + bold stripe across both plates, binding shows on the rims (web material)
strip_rows("a5v_molle", TF, math.pi, R_(30), (1.17, 1.21, 1.25, 1.29, 1.33, 1.37), lambda t, z: brad(t, z) + PTH, "web", SP2)
panel("a5v_stripe", TF, math.pi, R_(38), 1.415, 1.445, lambda t, z: brad(t, z) + PTH, .003, ["stripe"], SP2, nt=16, ns=1, cut=None)
panel("a5v_stripe", TF, 0, R_(35), 1.135, 1.16, lambda t, z: frad(t, z) + PTH, .003, ["stripe"], SP2, nt=16, ns=1)
for s_ in (-1, 1):
    panel("a5v_stripe", TF, s_ * R_(31), R_(3.5), 1.16, 1.36, lambda t, z: frad(t, z) + PTH, .003, ["stripe"], SP2, nt=2, ns=6)
def onF(t, z, off=0.0): return TF.frame(t, z, frad(t, z) + PTH + off)
def onB(t, z, off=0.0): return TF.frame(t, z, brad(t, z) + PTH + off)
# three rifle-mag pouches: body, flap, pull tab, bungee, stitch bands
for i, xo in enumerate((-.08, 0, .08)):
    t = math.asin(xo / .19); M = onF(t, 1.215)
    box("a5v_mag", M, .07, .045, .12, "carrier", SP2, bev=.008, seg=2)
    box("a5v_magflap", M @ Matrix.Translation((0, .0, .045)), .074, .05, .034, "carrier", SP2, bev=.006)
    box("a5v_magvel", M @ Matrix.Translation((0, .049, .04)), .03, .003, .022, "velcro", SP2, bev=0)
    box("a5v_tab", M @ Matrix.Translation((0, .044, .02)), .022, .006, .03, "web", SP2, bev=.002)
    box("a5v_bungee", M @ Matrix.Translation((0, .044, -.02)), .074, .004, .006, "hw", SP2, bev=0)
    box("a5v_magband", M @ Matrix.Translation((0, .044, -.045)), .072, .003, .012, "stripe", SP2, bev=0)
# admin pouch, name tape, unit patch
M = onF(0, 1.35); box("a5v_admin", M, .14, .028, .075, "carrier", SP2, bev=.008)
box("a5v_name", M @ Matrix.Translation((0, .028, .01)), .10, .003, .028, "velcro", SP2, bev=0)
box("a5v_patch", M @ Matrix.Translation((.0, .031, .01)), .06, .002, .02, "patch", SP2, bev=0)
box("a5v_zip", M @ Matrix.Translation((0, .028, -.025)), .12, .004, .006, "hw", SP2, bev=0)
# tourniquet upright right of the admin, orange tab
M = TF.frame(R_(-62), 1.2, cb(R_(-62), 1.2) + .013); box("a5v_tq", M, .035, .03, .07, "hw", SP2, bev=.008); box("a5v_tqtab", M @ Matrix.Translation((0, .03, .03)), .02, .004, .018, "orange", SP2, bev=0)
# shoulder straps over the shoulders, front plate to back plate, padded, with a stripe
def shoulder_path(x, lift):
    pts, nrm = [], []
    for y in np.linspace(-.20, .20, 33):
        h = TB.ray_cast(Vector((x, y, 1.95)), Vector((0, 0, -1)), 1.0)
        if h[0] is not None and h[0].z > 1.455: pts.append(h[0] + h[1] * lift); nrm.append(h[1])
    tf = math.asin(x / .2); tb = math.pi - math.asin(x / .2)
    pf = TF.pt(tf, 1.43, frad(tf, 1.43) + PTH * .5); pb = TF.pt(tb, 1.45, brad(tb, 1.45) + PTH * .5)
    P = [pf] + pts + [pb]; Nn = [TF.dir(tf)] + nrm + [TF.dir(tb)]
    # smooth and keep clear of him
    for _ in range(3): P = [P[0]] + [(P[i - 1] + P[i] * 2 + P[i + 1]) / 4 for i in range(1, len(P) - 1)] + [P[-1]]
    P = push(P, TB, lift); return P, Nn
SH = {}
for s_ in (-1, 1):
    P, Nn = shoulder_path(s_ * .105, .016); SH[s_] = (P, Nn)
    sweep("a5v_strap", P, Nn, .065, .014, "carrier", SP2)
    sweep("a5v_strapstripe", push(P, TB, .029), Nn, .022, .003, "stripe", SP2)
# radio in its pouch on the left-back, antenna up behind the shoulder, cable to a PTT on the strap
M = TF.frame(R_(128), 1.20, cb(R_(128), 1.20) + .013)
box("a5v_radiopouch", M, .075, .045, .13, "carrier", SP2, bev=.008)
box("a5v_radio", M @ Matrix.Translation((0, .005, .07)), .06, .036, .04, "hw", SP2, bev=.005)
top = M @ V3(-.015, .025, .09); cyl("a5v_knob", M @ V3(.015, .025, .09), M @ V3(.015, .025, .105), .008, "hw", SP2, 10)
cyl("a5v_antbase", top, top + V3(0, .01, .03), .007, "hw", SP2, 8)
cyl("a5v_antenna", top + V3(0, .01, .03), top + V3(.02, .05, .40), .0035, "hw", SP2, 6, r2=.002)
cab = [top + V3(0, 0, .005)] + [SH[1][0][len(SH[1][0]) // 2 + k] + V3(0, 0, .01) for k in (2, 0, -2, -4)]
sweep("a5v_cable", cab, [V3(0, 0, 1)] * len(cab), .007, .007, "hw", SP2)
pt = SH[1][0][len(SH[1][0]) // 2 - 5]; box("a5v_ptt", Matrix.Translation(pt), .035, .02, .035, "hw", SP2, bev=.005, y0=-.01)
# grenade pouch and dump roll on the right
M = TF.frame(R_(-118), 1.19, cb(R_(-118), 1.19) + .013); box("a5v_gren", M, .07, .055, .09, "carrier", SP2, bev=.015, seg=3)
box("a5v_grenflap", M @ Matrix.Translation((0, 0, .04)), .072, .06, .02, "carrier", SP2, bev=.006)
# drag handle and IFAK on the back plate
M = onB(math.pi, 1.44); box("a5v_drag", M, .12, .02, .03, "web", SP2, bev=.006)
M = onB(math.pi, 1.155); box("a5v_ifak", M, .16, .045, .07, "carrier", SP2, bev=.012, seg=3)
box("a5v_ifakcross", M @ Matrix.Translation((0, .045, 0)), .04, .003, .04, "orange", SP2, bev=0)
# deltoid pads on the upper arms
for s_, side in ((1, "Left"), (-1, "Right")):
    b = rig.data.bones[side + "Arm"]; h0 = b.head_local; ax = (b.tail_local - b.head_local)
    out = Vector((s_, 0, 1)); AB = region_bvh([JK], (side + "Arm",), .5)
    AF = Field(h0, ax, out, -.02, .20, .01, 6, AB, passes=2)
    pr = lambda t, z, AF=AF: AF.r(t, z) + .017
    panel("a5v_delt", AF, 0, R_(80), .025, .16, pr, .012, ["carrier", "web"], "bone:" + side + "Arm", nt=16, ns=8, cut=lambda v: 1 - .3 * abs(v - .5))
    panel("a5v_deltstripe", AF, 0, R_(74), .125, .145, lambda t, z, pr=pr: pr(t, z) + .012, .003, ["stripe"], "bone:" + side + "Arm", nt=12, ns=1)
    M = AF.frame(0, .075, pr(0, .075) + .012); box("a5v_deltvel", M, .06, .003, .045, "velcro", "bone:" + side + "Arm", bev=0)
    box("a5v_deltpatch", M @ Matrix.Translation((0, .003, 0)), .045, .002, .03, "patch", "bone:" + side + "Arm", bev=0)
print("CARRIER parts", len(PARTS["a5v"]))
# ======================= a5b: tall frame pack (rigid on Spine2) =======================
CUR[0] = "a5b"; PK = "bone:Spine2"
YB = CY + brad(math.pi, 1.3) + PTH + .02; YM = YB + .045; DM = .24
print("PACK back face y", round(YB, 3))
for x in (-.15, .15):
    cyl("a5b_rail", V3(x, YB + .02, .95), V3(x, YB + .02, 1.80), .011, "metal", PK, 10)
    cyl("a5b_cap", V3(x, YB + .02, 1.80), V3(x, YB + .02, 1.815), .013, "hw", PK, 10)
    cyl("a5b_foot", V3(x, YB + .02, .935), V3(x, YB + .02, .95), .013, "hw", PK, 10)
for z in (.97, 1.42, 1.79): cyl("a5b_bar", V3(-.15, YB + .02, z), V3(.15, YB + .02, z), .009, "metal", PK, 8)
for s_ in (-1, 1): cyl("a5b_diag", V3(s_ * .15, YB + .02, .99), V3(-s_ * .15, YB + .02, 1.40), .006, "metal", PK, 6)
box("a5b_backpad", Matrix.Translation((0, YB - .005, 1.33)), .30, .03, .50, "pad", PK, bev=.012, seg=2)
box("a5b_main", Matrix.Translation((0, YM, 1.38)), .36, DM, .60, "pack", PK, bev=.05, seg=3)
box("a5b_lid", Matrix.Translation((0, YM - .005, 1.715)), .37, DM + .02, .10, "pack", PK, bev=.035, seg=3)
box("a5b_lidzip", Matrix.Translation((0, YM + DM + .012, 1.715)), .30, .004, .008, "hw", PK, bev=0)
box("a5b_handle", Matrix.Translation((0, YM + .03, 1.77)), .10, .025, .02, "web", PK, bev=.006)
FY = YM + DM - .01
box("a5b_front", Matrix.Translation((0, FY, 1.34)), .27, .065, .32, "pack", PK, bev=.03, seg=3)
for z in (1.23, 1.28, 1.33, 1.38, 1.43):
    for x0, x1 in ((-.13, -.05), (-.04, .04), (.05, .13)): box("a5b_molle", Matrix.Translation(((x0 + x1) / 2, FY + .064, z)), x1 - x0, .004, .025, "web", PK, bev=0)
box("a5b_frontvel", Matrix.Translation((0, FY + .068, 1.475)), .10, .003, .05, "velcro", PK, bev=0)
box("a5b_frontpatch", Matrix.Translation((0, FY + .071, 1.475)), .06, .002, .035, "patch", PK, bev=0)
for x in (-.135, .135):   # bold vertical stripes down the pack, over the lid
    box("a5b_stripe", Matrix.Translation((x * .82, YM + DM, 1.38)), .03, .004, .56, "stripe", PK, bev=0)
box("a5b_lidstripe", Matrix.Translation((0, YM + DM + .01, 1.69)), .33, .004, .025, "stripe", PK, bev=0)
# side pockets: tall bottle pocket left with cap, flat flapped pocket right; compression straps + buckles both sides
box("a5b_bottle", Matrix.Translation((.205, YM + .07, 1.13)), .08, .10, .26, "pack", PK, bev=.035, seg=3)
cyl("a5b_bcap", V3(.205, YM + .12, 1.26), V3(.205, YM + .12, 1.30), .025, "hw", PK, 12)
box("a5b_flat", Matrix.Translation((-.198, YM + .05, 1.25)), .05, .15, .30, "pack", PK, bev=.02, seg=2)
box("a5b_flatflap", Matrix.Translation((-.2, YM + .045, 1.40)), .055, .16, .04, "pack", PK, bev=.012)
for s_ in (-1, 1):
    for z in (1.50, 1.62):
        box("a5b_comp", Matrix.Translation((s_ * .183, YM + .01, z)), .008, DM + .015, .025, "web", PK, bev=0)
        box("a5b_buckle", Matrix.Translation((s_ * .19, YM + DM * .55, z)), .012, .04, .035, "hw", PK, bev=.004)
    box("a5b_sidestripe", Matrix.Translation((s_ * .181, YM + .02, 1.38)), .006, DM - .04, .03, "stripe", PK, bev=0)
# bedroll under the bag on two straps
cyl("a5b_roll", V3(-.25, YM + .12, 1.0), V3(.25, YM + .12, 1.0), .072, "roll", PK, 16)
for x in (-.25, .25): cyl("a5b_rollend", V3(x, YM + .12, 1.0), V3(x * 1.02, YM + .12, 1.0), .06, "roll", PK, 16)
for x in (-.13, .13):
    cyl("a5b_rollstrap", V3(x - .013, YM + .12, 1.0), V3(x + .013, YM + .12, 1.0), .076, "web", PK, 16)
    box("a5b_rollbk", Matrix.Translation((x, YM + .12, 1.0 - .08)), .03, .02, .012, "hw", PK, bev=.003, y0=-.01)
# harness: shoulder straps from the frame over the carrier straps down the chest, ladder locks, sternum strap
for s_ in (-1, 1):
    x = s_ * .105; tf = math.asin(x / .2)
    mid = [p for p in shoulder_path(x, .046)[0][1:-1]]
    front = [TF.pt(tf, z, frad(tf, z) + PTH + .016) for z in (1.29, 1.35, 1.41)]
    P = front + mid + [V3(x * 1.1, YB + .01, 1.60), V3(x * 1.2, YB + .005, 1.52)]
    Nn = [(p - V3(0, 0, 1.22)).normalized() for p in P]
    sweep("a5b_strap", P, Nn, .058, .016, "pad", PK)
    sweep("a5b_strapweb", [p + n * .016 for p, n in zip(P[:3], Nn[:3])], Nn[:3], .026, .003, "web", PK)
    box("a5b_ladder", TF.frame(tf, 1.285, frad(tf, 1.285) + PTH + .03), .035, .008, .022, "hw", PK, bev=.003)
zst = 1.415; yst = -(frad(0, zst) + PTH + .035)
box("a5b_sternum", Matrix.Translation((0, yst, zst)), .19, .006, .02, "web", PK, bev=0, y0=-.003)
box("a5b_sbuckle", Matrix.Translation((0, yst, zst)), .04, .012, .028, "hw", PK, bev=.004, y0=-.008)
print("PACK parts", len(PARTS["a5b"]))
# ======================= skin, weld, export =======================
def act(o):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
KEEP = ("Hips", "Spine", "Spine1", "Spine2")
def trunk_skin(o):
    md = o.modifiers.new("dt", "DATA_TRANSFER"); md.object = JK; md.use_vert_data = True; md.data_types_verts = {"VGROUP_WEIGHTS"}
    md.vert_mapping = "POLYINTERP_NEAREST"; md.layers_vgroup_select_src = "ALL"; md.layers_vgroup_select_dst = "NAME"
    act(o); bpy.ops.object.datalayout_transfer(modifier="dt"); bpy.ops.object.modifier_apply(modifier="dt")
    idx = {g.index: g.name for g in o.vertex_groups}
    for v in o.data.vertices:
        ws = {idx[g.group]: g.weight for g in v.groups}; t = sum(w for n, w in ws.items() if n in KEEP)
        for n, w in ws.items():
            if n not in KEEP: o.vertex_groups[n].remove([v.index])
            elif t > 0: o.vertex_groups[n].add([v.index], w / t, "REPLACE")
        if t == 0: (o.vertex_groups.get("Spine2") or o.vertex_groups.new(name="Spine2")).add([v.index], 1.0, "REPLACE")
PIECE = {}; TRIS = {}
for pid, obs in PARTS.items():
    for o in obs:
        wt = o["wt"]
        if wt.startswith("bone:"): o.vertex_groups.new(name=wt[5:]).add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
        else: trunk_skin(o)
    act(obs[0])
    for o in obs: o.select_set(True)
    bpy.ops.object.join(); P = bpy.context.view_layer.objects.active; P.name = pid
    bm = bmesh.new(); bm.from_mesh(P.data); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.0002)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.link_faces[0].normal.angle(e.link_faces[1].normal, 0) > R_(38): e.smooth = False
    bm.to_mesh(P.data); bm.free()
    P.parent = rig; P.matrix_parent_inverse = rig.matrix_world.inverted(); P.modifiers.new("skin", "ARMATURE").object = rig
    PIECE[pid] = P; TRIS[pid] = sum(len(p.vertices) - 2 for p in P.data.polygons)
print("TRIS", TRIS)
def set_variant(var):
    for P in PIECE.values():
        for sl in P.material_slots:
            s = sl.material.name.split("_")[0]; sl.material = MAT[(s, var)]
def export(P, path):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    P.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format="GLB", export_skins=True, export_animations=False,
                              export_apply=True, export_yup=True, export_image_format="JPEG", export_jpeg_quality=86, export_morph=False)
for var in ("base", "cobra", "steel"):
    set_variant(var)
    for pid, P in PIECE.items(): export(P, f"{OUT}/cz-{pid}" + ("" if var == "base" else "-" + var) + ".glb")
set_variant("base")
# ======================= proofs =======================
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = int(os.environ.get("SAMPLES", "16")); sc.render.resolution_x = 600; sc.render.resolution_y = 780
sc.cycles.use_denoising = True
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.55, .56, .58, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .4
for loc, e in (((2, -3, 3), 600), ((-2, 3, 2.5), 450), ((-3, -1.5, 1.2), 200), ((3, 2, 1.5), 250)):
    bpy.ops.object.light_add(type="AREA", location=loc); L = bpy.context.object; L.data.energy = e; L.data.size = 2.5
    L.rotation_euler = (Vector((0, 0, 1.2)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
def shot(tag, loc, tgt=(0, 0, 1.15), lens=42):
    bpy.ops.object.camera_add(location=loc); c = bpy.context.object; c.data.lens = lens
    c.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.camera = c
    sc.render.filepath = f"{OUT}/proof_{tag}.png"; bpy.ops.render.render(write_still=True)
VIEWS = sys.argv[sys.argv.index("--") + 1].split(",") if "--" in sys.argv else ["front", "back", "side", "pose", "cobra", "steel"]
if "front" in VIEWS: shot("front", (1.3, -2.9, 1.55))
if "back" in VIEWS: shot("back", (-1.2, 2.9, 1.6))
if "side" in VIEWS: shot("side", (3.2, -.2, 1.45))
if "head" in VIEWS: shot("head", (.45, -.75, 1.75), (0, 0, 1.62), 50)
if "chest" in VIEWS: shot("chest", (.7, -1.3, 1.45), (0, 0, 1.3), 45)
if "cobra" in VIEWS: set_variant("cobra"); shot("cobra", (1.6, 2.6, 1.6)); set_variant("base")
if "steel" in VIEWS: set_variant("steel"); shot("steel", (1.3, -2.9, 1.55)); set_variant("base")
def aim(bn, d):
    bpy.context.view_layer.update(); pb = rig.pose.bones[bn]; h = pb.head.copy()
    q = (pb.tail - pb.head).normalized().rotation_difference(Vector(d).normalized())
    pb.matrix = Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h) @ pb.matrix; bpy.context.view_layer.update()
if "pose" in VIEWS:
    aim("Spine1", (0, -.25, 1)); aim("LeftArm", (-.2, -1, 0)); aim("LeftForeArm", (-.45, -.9, .05)); aim("RightArm", (.05, -1, -.1)); aim("RightForeArm", (.55, -.75, .1))
    aim("RightUpLeg", (0, -.94, -.34)); aim("RightLeg", (0, .05, -1)); aim("Head", (0, -.2, 1))
    shot("pose", (1.9, -2.3, 1.5))
print("DONE", TRIS)
