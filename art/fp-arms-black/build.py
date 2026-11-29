# Black spetsnaz first-person arms: ripstop camo sleeves with a bunched cuff, tactical gloves with hard knuckle armour,
# padded fingers, velcro strap, a watch on the left wrist. One skinned mesh on the SAME armature as /workspace/arms/arms.glb
# (bone names, rest pose untouched) so art/fp-arms-rig/build.py keeps driving it. Slots: "sleeve", "glove".
# Rest frame (Blender, metres): Z up, arms hang, left arm at x=-0.226, palm faces the body (+x for L), thumb forward (+y).
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix, Quaternion
SRC = "/workspace/arms/arms.glb"; OUT = os.environ.get("OUT", "/workspace/arms/arms_black.glb"); TEX = "/workspace/arms"
PROOF = os.environ.get("PROOF", "1"); PD = "/tmp/arms_black"; os.makedirs(PD, exist_ok=True)
DENS = 6.0                      # texture tiles per metre
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
for o in list(bpy.data.objects):
    if o.type == "MESH": bpy.data.objects.remove(o, do_unlink=True)
mw = arm.matrix_world.copy(); arm.parent = None; arm.matrix_world = mw
for o in list(bpy.data.objects):
    if o.type == "EMPTY": bpy.data.objects.remove(o, do_unlink=True)
bpy.context.view_layer.objects.active = arm; arm.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
B = {bn.name.rsplit("_", 1)[0]: bn for bn in arm.data.bones}
def H(n): return B[n].head_local.copy()
def full(n): return B[n].name
# ---------------------------------------------------------------- mesh builder
V, F, FM, FUV, W = [], [], [], [], []
def addv(p, w): V.append(Vector(p)); W.append(w); return len(V) - 1
def face(ids, mat, uvs): F.append(ids); FM.append(mat); FUV.append(uvs)
def blend(a, b, t):
    t = max(0.0, min(1.0, t)); t = t * t * (3 - 2 * t)
    d = {}
    for k, v in a.items(): d[k] = d.get(k, 0) + v * (1 - t)
    for k, v in b.items(): d[k] = d.get(k, 0) + v * t
    return {k: v for k, v in d.items() if v > 1e-4}
def frame(t, ref):
    t = t.normalized(); n = (ref - t * t.dot(ref)).normalized(); return t, n, t.cross(n)
def loft(rings, mat, M, cap0=True, cap1=False, uspan=None, v0=0.0):
    """rings: [(centre, t, nref, rfun(theta)->(a_n, a_s) radii incl. detail, weight dict)] ; theta 0 = nref side (the seam)."""
    idx = []; vacc = v0; prev = None; circs = []
    for c, t, nref, rf, w in rings:
        _, n, s = frame(t, nref); row = []
        for j in range(M):
            th = 2 * math.pi * j / M; an, as_ = rf(th)
            p = c + n * (math.cos(th) * an) + s * (math.sin(th) * as_)
            row.append(addv(p, w(p) if callable(w) else w))
        if prev is not None: vacc += (c - prev).length * DENS
        prev = c; idx.append((row, vacc))
        circs.append(sum((V[row[j]] - V[row[(j + 1) % M]]).length for j in range(M)))
    span = uspan if uspan is not None else sum(circs) / len(circs) * DENS
    for r in range(len(idx) - 1):
        (a, va), (b_, vb) = idx[r], idx[r + 1]
        for j in range(M):
            j2 = (j + 1) % M; u1 = span * j / M; u2 = span * (j + 1) / M
            face([a[j], a[j2], b_[j2], b_[j]], mat, [(u1, va), (u2, va), (u2, vb), (u1, vb)])
    for which, on in ((0, cap0), (-1, cap1)):
        if not on: continue
        row, vv = idx[which]; c = sum((V[i] for i in row), Vector()) / M
        ci = addv(c, W[row[0]])
        for j in range(M):
            j2 = (j + 1) % M; uv = [(span * j / M, vv), (span * (j + 1) / M, vv), (span * (j + .5) / M, vv + .02)]
            face([row[j], row[j2], ci] if which == -1 else [row[j2], row[j], ci], mat, uv if which == -1 else [uv[1], uv[0], uv[2]])
    return idx
def chain_weights(pts, names, win):
    """weights along a polyline of joints pts[0..]; segment i belongs to names[i]; blend +-win at each inner joint."""
    def w(s):   # s = arc length along chain
        acc = 0; L = [0]
        for i in range(len(pts) - 1): acc += (pts[i + 1] - pts[i]).length; L.append(acc)
        for i in range(1, len(names)):
            if s < L[i] + win:
                if s <= L[i] - win: return {names[i - 1]: 1.0}
                return blend({names[i - 1]: 1.0}, {names[i]: 1.0}, (s - (L[i] - win)) / (2 * win))
        return {names[-1]: 1.0}
    return w
def poly_sample(pts, s):
    for i in range(len(pts) - 1):
        L = (pts[i + 1] - pts[i]).length
        if s <= L or i == len(pts) - 2:
            u = s / L; return pts[i].lerp(pts[i + 1], u), (pts[i + 1] - pts[i]).normalized(), i, u
        s -= L
GLOVE, SLEEVE = 1, 0
MED = Vector((1, 0, 0))          # palm normal of the left hand (toward the body)
# ---------------------------------------------------------------- the left arm
def palm_dims(z):
    """palm/wrist cross-section at height z: centre (x,y), half thickness (x), half width (y)."""
    k = [(0.300, -0.226, 0.000, .030, .034), (0.250, -0.226, 0.000, .025, .032), (0.205, -0.226, 0.000, .019, .029),
         (0.185, -0.2255, 0.002, .0175, .034), (0.150, -0.2255, 0.003, .0155, .0405), (0.120, -0.2258, 0.003, .0145, .0435),
         (0.095, -0.226, 0.002, .0135, .0435), (0.086, -0.226, 0.002, .013, .041)]
    for i in range(len(k) - 1):
        a, b_ = k[i], k[i + 1]
        if b_[0] <= z <= a[0]:
            u = (a[0] - z) / (a[0] - b_[0]); u2 = u * u * (3 - 2 * u)
            return [a[j] + (b_[j] - a[j]) * (u2 if j >= 3 else u) for j in range(1, 5)]
    return list(k[0][1:]) if z > k[0][0] else list(k[-1][1:])
def palm_r(z):
    cx, cy, rx, ry = palm_dims(z)
    def rf(th):   # th 0 = +x (palm). superellipse, thenar bulge on the thumb (+y) palm side, padded heel
        c, s = math.cos(th), math.sin(th); e = 2.6
        k = (abs(c) ** e + abs(s) ** e) ** (-1 / e)
        an, as_ = rx * k, ry * k
        if 0.115 < z < 0.2:
            g = math.exp(-((th - 0.95) / 0.55) ** 2) * math.sin(math.pi * (z - 0.115) / 0.085)
            an *= 1 + 0.32 * g; as_ *= 1 + 0.08 * g
        return an, as_
    return (cx, cy), rf
def build_palm():
    zs = [0.262, 0.255, 0.245, 0.235, 0.225, 0.215, 0.208, 0.2, 0.19, 0.18, 0.168, 0.155, 0.142, 0.13, 0.118, 0.106, 0.096, 0.088]
    rings = []
    for z in zs:
        (cx, cy), rf = palm_r(z)
        if z > 0.235: w = {"joint2": 1.0}
        elif z > 0.198: w = blend({"joint3": 1.0}, {"joint2": 1.0}, (z - 0.198) / 0.037)
        elif z > 0.15: w = blend({"joint4": 1.0}, {"joint3": 1.0}, (z - 0.15) / 0.048)
        else: w = {"joint4": 1.0}
        rings.append((Vector((cx, cy, z)), Vector((0, 0, -1)), MED, rf, w))
    for z, sc_ in ((0.083, .93), (0.079, .78), (0.0765, .55), (0.0752, .28)):   # the knuckle-end dome
        (cx, cy), rf = palm_r(0.088)
        rings.append((Vector((cx, cy, z)), Vector((0, 0, -1)), MED, (lambda rf, sc_: lambda th: tuple(x * sc_ for x in rf(th)))(rf, sc_), {"joint4": 1.0}))
    loft(rings, GLOVE, 28, cap0=True, cap1=True, uspan=1.0)
FING = [("joint5", "joint18", "joint19", "joint20", .0094), ("joint6", "joint7", "joint8", "joint9", .0097),
        ("joint10", "joint11", "joint12", "joint13", .0092), ("joint14", "joint15", "joint16", "joint17", .0081)]
def build_finger(names, r0):
    P = [H(n) for n in names]
    base = P[0] + (P[0] - P[1]).normalized() * 0.014
    pts = [base] + P
    segL = [(pts[i + 1] - pts[i]).length for i in range(4)]
    total = sum(segL); jl = [0, segL[0], segL[0] + segL[1], segL[0] + segL[1] + segL[2], total]
    wfun = chain_weights(pts, ["joint4", names[0], names[1], names[2]], 0.0045)
    rings = []; M = 14
    s_list = []
    s = 0.0
    while s < total - r0 * 0.9:
        s_list.append(s); s += 0.0035
    for s in s_list:
        c, t, i, u = poly_sample(pts, s)
        if i > 0 and u < 0.25:   # smooth the bend direction through each joint
            t = ((pts[i] - pts[i - 1]).normalized().lerp(t, 0.5 + 2 * u)).normalized()
        taper = 1.0 - 0.12 * (s / total)
        r = r0 * taper
        def rf(th, s=s, r=r):
            c_ = math.cos(th); back = max(0.0, -c_); palm = max(0.0, c_)
            a = r * 0.9; b_ = r
            d = 0.0
            for J in (1, 2, 3):   # crease pinch on the palm side, knuckle bump on the back
                q = (s - jl[J]) / 0.0032; g = math.exp(-q * q)
                d += g * (-0.0016 * palm ** 2 + 0.0007 * back ** 3)
            for J0, J1, hgt in ((1, 2, 0.0016), (2, 3, 0.0011)):   # padded segment on the back
                mid = (jl[J0] + jl[J1]) / 2; half = (jl[J1] - jl[J0]) / 2 - 0.003
                if half > 0 and abs(s - mid) < half:
                    e = math.cos(math.pi / 2 * (s - mid) / half) ** 0.5
                    d += hgt * e * max(0.0, -c_ - 0.25) / 0.75
            q = (s - (jl[3] + jl[4]) / 2) / 0.008; d += 0.0007 * math.exp(-q * q) * palm   # fingertip pad
            return a + d * 1.0, b_ + d * 0.35
        rings.append((c, t, MED, rf, wfun(s)))
    c, t, _, _ = poly_sample(pts, total - 0.0001)
    last = s_list[-1]; rem = total - last
    for k in range(1, 5):   # rounded tip
        a = k / 5 * math.pi / 2; s = last + rem * math.sin(a); sc_ = math.cos(a)
        cc, _, _, _ = poly_sample(pts, min(s, total - 1e-4)); rf0 = rings[-1][3]
        rings.append((cc, t, MED, (lambda rf0, sc_: lambda th: tuple(x * max(sc_, 0.12) for x in rf0(th)))(rf0, sc_), wfun(s)))
    loft(rings, GLOVE, M, cap0=True, cap1=True, uspan=0.5)
def build_thumb():
    j21, j22, j23 = H("joint21"), H("joint22"), H("joint23")
    tip = j23 + (j23 - j22).normalized() * 0.031
    base = Vector((-0.220, 0.022, 0.172))
    pts = [base, j21, j22, j23, tip]
    wfun = chain_weights(pts, ["joint4", "joint21", "joint22", "joint23"], 0.006)
    segL = [(pts[i + 1] - pts[i]).length for i in range(4)]; total = sum(segL); jl = [0, segL[0], segL[0] + segL[1], sum(segL[:3]), total]
    nref = Vector((1, -0.6, 0)).normalized()   # the thumb's pad faces the fingers
    rings = []; s = 0.0; R = [0.0135, 0.0118, 0.0108, 0.0098]
    while s < total - 0.009:
        c, t, i, u = poly_sample(pts, s)
        if i > 0 and u < 0.25: t = ((pts[i] - pts[i - 1]).normalized().lerp(t, 0.5 + 2 * u)).normalized()
        r = R[min(i, 3)] + (R[min(i + 1, 3)] - R[min(i, 3)]) * u
        def rf(th, s=s, r=r):
            c_ = math.cos(th); d = 0
            for J in (2, 3):
                q = (s - jl[J]) / 0.0035; d += math.exp(-q * q) * (-0.0014 * max(0, c_) ** 2 + 0.0008 * max(0, -c_) ** 3)
            mid = (jl[3] + jl[4]) / 2; q = (s - mid) / 0.009; d += 0.0012 * math.exp(-q * q) * max(0, -c_ - 0.2)   # padded thumb back
            return r * 0.88 + d, r + d * 0.3
        rings.append((c, t, nref, rf, wfun(s))); s += 0.0038
    last = s - 0.0038; rem = total - last; rf0 = rings[-1][3]; t = (tip - j23).normalized()
    for k in range(1, 5):
        a = k / 5 * math.pi / 2; ss = last + rem * math.sin(a); sc_ = math.cos(a)
        cc, _, _, _ = poly_sample(pts, min(ss, total - 1e-4))
        rings.append((cc, t, nref, (lambda rf0, sc_: lambda th: tuple(x * max(sc_, 0.12) for x in rf0(th)))(rf0, sc_), wfun(ss)))
    loft(rings, GLOVE, 14, cap0=True, cap1=True, uspan=0.5)
    # the web: a flattened lofted wedge from the thumb's first two bones to the index metacarpal
    rings = []
    for k in range(9):
        u = k / 8
        T = base.lerp(j21, min(1, u * 1.6)) if u < 0.62 else j21.lerp(j22, (u - 0.62) / 0.38 * 0.75)
        E = Vector((-0.2245, 0.034, 0.172 - 0.068 * u))
        mid = T.lerp(E, 0.5); span = (T - E); half = span.length / 2
        ax = Vector((0, 0, -1)); n = MED
        wt = {"joint4": 1.0} if u < 0.35 else blend({"joint4": 1.0}, {"joint21": 0.55, "joint4": 0.45}, (u - 0.35) / 0.65)
        sd = span.normalized(); thick = 0.0105 * (1 - 0.45 * u)
        def rf(th, half=half, thick=thick): return thick, half * 0.95
        tt = sd.cross(MED).normalized()
        if tt.z > 0: tt = -tt
        rings.append((mid, tt, MED, rf, wt))
    loft(rings, GLOVE, 14, cap0=True, cap1=True, uspan=0.5)
def shell(surf, u0, u1, v0, v1, nu, nv, height, wfun, mat, thick=0.0035):
    """a raised hard piece on a surface: surf(u,v)->(point, outward normal); height(u,v) extra; closed slab."""
    top, bot = [], []
    for i in range(nu + 1):
        rt, rb = [], []
        for j in range(nv + 1):
            u = u0 + (u1 - u0) * i / nu; v = v0 + (v1 - v0) * j / nv
            p, n = surf(u, v); eu = min(i, nu - i) / nu; ev = min(j, nv - j) / nv
            edge = min(1.0, min(eu, ev) * 7)          # bevelled rim
            h = (thick * (0.35 + 0.65 * edge) + height(u, v) * edge)
            rt.append(addv(p + n * h, wfun(p))); rb.append(addv(p - n * 0.0012, wfun(p)))
        top.append(rt); bot.append(rb)
    sc_ = DENS * 0.02
    for i in range(nu):
        for j in range(nv):
            uv = [(i * sc_, j * sc_), ((i + 1) * sc_, j * sc_), ((i + 1) * sc_, (j + 1) * sc_), (i * sc_, (j + 1) * sc_)]
            face([top[i][j], top[i + 1][j], top[i + 1][j + 1], top[i][j + 1]], mat, uv)
            face([bot[i][j + 1], bot[i + 1][j + 1], bot[i + 1][j], bot[i][j]], mat, uv)
    ring = [(i, 0) for i in range(nu)] + [(nu, j) for j in range(nv)] + [(i, nv) for i in range(nu, 0, -1)] + [(0, j) for j in range(nv, 0, -1)]
    for k in range(len(ring)):
        (a1, b1), (a2, b2) = ring[k], ring[(k + 1) % len(ring)]
        face([bot[a1][b1], bot[a2][b2], top[a2][b2], top[a1][b1]], mat, [(0, 0), (.05, 0), (.05, .02), (0, .02)])
def palm_surf(th, z):
    (cx, cy), rf = palm_r(z); an, as_ = rf(th)
    p = Vector((cx + math.cos(th) * an, cy + math.sin(th) * as_, z))
    p2 = Vector((cx + math.cos(th + 0.01) * rf(th + 0.01)[0], cy + math.sin(th + 0.01) * rf(th + 0.01)[1], z))
    tan = (p2 - p).normalized(); n = tan.cross(Vector((0, 0, 1))).normalized()
    if n.dot(p - Vector((cx, cy, z))) < 0: n = -n
    return p, n
def build_knuckles():
    ky = [H(f[0]).y for f in FING]
    def hgt(th, z):   # four moulded domes over the knuckle row + a ridge line
        (cx, cy), rf = palm_r(z); y = cy + math.sin(th) * rf(th)[1]; h = 0
        for yy in ky: h = max(h, 0.0042 * math.exp(-((y - yy) / 0.0085) ** 2 - ((z - 0.097) / 0.0075) ** 2))
        return h
    shell(palm_surf, math.pi - 1.25, math.pi + 1.35, 0.091, 0.121, 26, 10, hgt, lambda p: {"joint4": 1.0}, GLOVE, 0.0028)
    # back-of-hand padded panel and the finger pads on the proximal bones
    shell(palm_surf, math.pi - 0.9, math.pi + 1.0, 0.128, 0.172, 14, 8, lambda u, v: 0.0012, lambda p: {"joint4": 1.0}, GLOVE, 0.0018)
def build_strap():
    zs = [0.214, 0.2125, 0.2015, 0.2]
    rings = []
    for i, z in enumerate(zs):
        (cx, cy), rf = palm_r(z); grow = [0.0005, 0.0026, 0.0026, 0.0005][i]
        w = blend({"joint3": 1.0}, {"joint2": 1.0}, (z - 0.198) / 0.037)
        rings.append((Vector((cx, cy, z)), Vector((0, 0, -1)), MED, (lambda rf, g: lambda th: tuple(x + g + 0.0012 * max(0, -math.cos(th)) for x in rf(th)))(rf, grow), w))
    loft(rings, GLOVE, 28, cap0=False, cap1=False, uspan=1.0)
    # the velcro tab on the back of the wrist
    shell(palm_surf, math.pi - 0.55, math.pi + 0.45, 0.199, 0.215, 8, 4, lambda u, v: 0.0018, lambda p: blend({"joint3": 1.0}, {"joint2": 1.0}, (p.z - 0.198) / 0.037), GLOVE, 0.002)
def sleeve_axis(z):   # the sleeve rides the bones: wrist -> elbow -> shoulder
    if z < 0.426: u = (z - 0.2) / 0.226; return Vector((-0.226 - 0.009 * u, 0, z))
    u = (z - 0.426) / 0.222; return Vector((-0.235 + 0.014 * u, 0, z))
def build_sleeve():
    zs = []; z = 0.247
    while z < 0.67: zs.append(z); z += 0.006 if z < 0.33 else 0.012
    def base_r(z):
        if z < 0.426: return 0.043 + 0.008 * (z - 0.247) / 0.18
        return 0.051 + 0.010 * min(1, (z - 0.426) / 0.15)
    def wfun(z):
        if z < 0.29: return blend({"joint3": 0.35, "joint2": 0.65}, {"joint2": 1.0}, (z - 0.25) / 0.04)
        if z < 0.47: return blend({"joint2": 1.0}, {"joint_00": 1.0}, (z - 0.39) / 0.07)
        return {"joint_00": 1.0}
    rings = []
    # the rolled lip: from inside the cuff, round the edge, out onto the sleeve
    for z, dr in ((0.272, -0.0105), (0.258, -0.0098), (0.249, -0.0075), (0.2445, -0.0035), (0.2435, 0.0)):
        rings.append((sleeve_axis(z), Vector((0, 0, 1)), Vector((-1, 0, 0)), (lambda z, dr: lambda th: (base_r(0.247) + dr + 0.002 * math.sin(3 * th), base_r(0.247) * 1.05 + dr))(z, dr), wfun(z)))
    for z in zs:
        r = base_r(z)
        def rf(th, z=z, r=r):
            k = 1 + 0.045 * math.sin(3 * th + 31 * z) + 0.03 * math.sin(5 * th - 47 * z + 1.3) + 0.02 * math.sin(2 * th + 13 * z)
            fold = 0
            for z0, amp, ph in ((0.256, 0.0062, 0.0), (0.279, 0.0068, 1.7), (0.303, 0.005, 3.1)):   # the bunched cuff
                q = (z - z0) / 0.0085; fold += amp * math.exp(-q * q) * (0.55 + 0.45 * math.sin(2 * th + ph))
            q = (z - 0.43) / 0.03; fold += 0.004 * math.exp(-q * q) * max(0, math.cos(th))   # elbow bunching
            return r * k * 0.97 + fold, r * k + fold
        rings.append((sleeve_axis(z), Vector((0, 0, 1)), Vector((-1, 0, 0)), rf, wfun(z)))
    for z, sc_ in ((0.672, .9), (0.676, .65), (0.678, .3)):
        r = base_r(0.67); rings.append((sleeve_axis(min(z, 0.648)) + Vector((0, 0, z - min(z, 0.648))), Vector((0, 0, 1)), Vector((-1, 0, 0)), (lambda r, sc_: lambda th: (r * sc_, r * sc_))(r, sc_), {"joint_00": 1.0}))
    loft(rings, SLEEVE, 32, cap0=False, cap1=True, uspan=2.0)
def build_watch():
    # military style: face on the inside of the left wrist, over the glove cuff, under the sleeve lip
    z0 = 0.2265; (cx, cy), rf = palm_r(z0); an, as_ = rf(0.0)
    c = Vector((cx + an + 0.0015, cy, z0)); n = MED; up = Vector((0, 0, 1)); side = Vector((0, 1, 0))
    w = {"joint2": 0.8, "joint3": 0.2}
    def rbox(cent, hx, hy, h0, h1, rr, mat, M=24):   # rounded-rect prism along n
        rings = []
        for hh, sc_ in ((h0, 1.0), (h1 - 0.0008, 1.0), (h1, 0.86)):
            def rf(th, sc_=sc_):
                c_, s_ = math.cos(th), math.sin(th); e = 4.0; k = (abs(c_) ** e + abs(s_) ** e) ** (-1 / e)
                return hx * k * sc_, hy * k * sc_
            rings.append((cent + n * hh, n, up, rf, w))
        loft(rings, mat, M, cap0=True, cap1=True, uspan=0.3)
    rbox(c, 0.0175, 0.0175, 0.0, 0.0105, 0.004, GLOVE)                  # case
    rings = []                                                          # knurled bezel
    for hh, rr in ((0.0098, 0.0172), (0.0128, 0.0168), (0.0128, 0.0128), (0.0112, 0.0122)):
        rings.append((c + n * hh, n, up, (lambda rr, hh: lambda th: (rr * (1 + 0.025 * (math.cos(th * 30) > 0) * (hh > 0.012)),) * 2)(rr, hh), w))
    loft(rings, GLOVE, 60, cap0=False, cap1=True, uspan=0.3)
    for sgn in (-1, 1):   # buttons
        bc = c + side * sgn * 0.0182 + n * 0.006 + up * 0.004
        rings = [(bc + side * sgn * d, side * sgn, up, (lambda th: (0.0016, 0.0016)), w) for d in (-0.001, 0.0022)]
        loft(rings, GLOVE, 8, cap0=True, cap1=True, uspan=0.1)
    rings = []                                                          # the band round the cuff
    for z in (z0 - 0.0105, z0 - 0.0095, z0 + 0.0095, z0 + 0.0105):
        (cx2, cy2), rf2 = palm_r(z); g = 0.0006 if abs(z - z0) > 0.01 else 0.0022
        rings.append((Vector((cx2, cy2, z)), Vector((0, 0, -1)), MED, (lambda rf2, g: lambda th: tuple(x + g for x in rf2(th)))(rf2, g), w))
    loft(rings, GLOVE, 28, cap0=False, cap1=False, uspan=1.0)
build_palm()
for f in FING: build_finger(f[:4], f[4])
build_thumb(); build_knuckles(); build_strap(); build_sleeve()
NL = len(V); FL = len(F)
# ---------------------------------------------------------------- mirror to the right arm, then the watch on the left
def mirror_name(n):
    h = H(n); m = Vector((-h.x, h.y, h.z))
    return min(B, key=lambda k: (B[k].head_local - m).length if B[k].parent and k != "_rootJoint" else 9)
MIR = {n: mirror_name(n) for n in B if n != "_rootJoint"}
for i in range(NL):
    p = V[i]; addv((-p.x, p.y, p.z), {MIR[k]: v for k, v in W[i].items()})
for k in range(FL):
    ids = [i + NL for i in F[k]][::-1]; face(ids, FM[k], FUV[k][::-1])
build_watch()
# ---------------------------------------------------------------- the object
me = bpy.data.meshes.new("arms_black"); me.from_pydata([tuple(v) for v in V], [], F)
uvl = me.uv_layers.new(name="UVMap")
for poly in me.polygons:
    poly.material_index = FM[poly.index]; poly.use_smooth = True
    for li, uv in zip(poly.loop_indices, FUV[poly.index]): uvl.data[li].uv = uv
ob = bpy.data.objects.new("arms_black", me); bpy.context.scene.collection.objects.link(ob)
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bm.to_mesh(me); bm.free()
def mat(name, col, nrm, rough):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(col); nt.links.new(t.outputs[0], bs.inputs["Base Color"])
    n = nt.nodes.new("ShaderNodeTexImage"); n.image = bpy.data.images.load(nrm); n.image.colorspace_settings.name = "Non-Color"
    nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = 0.8
    nt.links.new(n.outputs[0], nm.inputs["Color"]); nt.links.new(nm.outputs[0], bs.inputs["Normal"])
    bs.inputs["Roughness"].default_value = rough
    return m
ob.data.materials.append(mat("sleeve", f"{TEX}/sleeve_c.jpg", f"{TEX}/sleeve_n.jpg", 0.88))
ob.data.materials.append(mat("glove", f"{TEX}/glove_c.jpg", f"{TEX}/glove_n.jpg", 0.55))
for bn in arm.data.bones: ob.vertex_groups.new(name=bn.name)
for vi, w in enumerate(W):
    if vi >= len(me.vertices): break
for i, v in enumerate(V):
    tot = sum(W[i].values())
    for k, wv in W[i].items(): ob.vertex_groups[full(k)].add([i], wv / tot, "REPLACE")
ob.parent = arm; ob.matrix_parent_inverse = Matrix.Identity(4); ob.modifiers.new("skin", "ARMATURE").object = arm
tris = sum(len(p.vertices) - 2 for p in me.polygons)
print(f"ARMS verts={len(me.vertices)} tris={tris}")
# ---------------------------------------------------------------- export
bpy.ops.object.select_all(action="DESELECT"); arm.select_set(True); ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, use_selection=True, export_apply=False, export_animation_mode="ACTIONS", export_image_format="JPEG")
print("WROTE", OUT, os.path.getsize(OUT))
# ---------------------------------------------------------------- proof: open and fist, palm and back, lit from the camera
if PROOF:
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.render.resolution_x = 656; sc.render.resolution_y = 656
    wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.48, 0.44, 1)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 50; cam.data.clip_start = 0.01
    lt = bpy.data.objects.new("key", bpy.data.lights.new("key", "AREA")); lt.data.energy = 40; lt.data.size = 0.5; sc.collection.objects.link(lt)
    for pb in arm.pose.bones: pb.rotation_mode = "QUATERNION"
    LF = [["joint5","joint18","joint19"],["joint6","joint7","joint8"],["joint10","joint11","joint12"],["joint14","joint15","joint16"]]
    def pose(curl, tc):
        for side, sg in (("L", -1), ("R", 1)):
            for ch in LF:
                for j, n in enumerate(ch):
                    nn = n if side == "L" else MIR[n]; bn = B[nn]; ml = bn.matrix_local.to_3x3().inverted()
                    arm.pose.bones[bn.name].rotation_quaternion = Quaternion((ml @ Vector((0, 1, 0))).normalized(), math.radians(sg * curl[j]))
            for j, n in enumerate(["joint21", "joint22", "joint23"]):
                nn = n if side == "L" else MIR[n]; bn = B[nn]; ml = bn.matrix_local.to_3x3().inverted()
                arm.pose.bones[bn.name].rotation_quaternion = Quaternion((ml @ Vector((0, 0, 1))).normalized(), math.radians(sg * tc[j]))
        bpy.context.view_layer.update()
    def shoot(path, eye, at):
        cam.location = Vector(eye); cam.rotation_euler = (Vector(at) - cam.location).to_track_quat("-Z", "Y").to_euler()
        lt.location = cam.location + Vector((0, 0, 0.15)); lt.rotation_euler = cam.rotation_euler
        sc.render.filepath = path; bpy.ops.render.render(write_still=True)
    shots = []
    for nm, curl, tc in (("open", (5, 8, 5), (5, 5, 0)), ("fist", (85, 100, 75), (35, 40, 35))):
        pose(curl, tc)
        shoot(f"{PD}/{nm}_palm.png", (0.18, 0.12, 0.13), (-0.226, 0.0, 0.11)); shots.append(f"{PD}/{nm}_palm.png")
        shoot(f"{PD}/{nm}_back.png", (-0.56, 0.2, 0.14), (-0.226, 0.0, 0.12)); shots.append(f"{PD}/{nm}_back.png")
    pose((5, 8, 5), (5, 5, 0))
    shoot(f"{PD}/whole.png", (0.0, 1.25, 0.42), (0.0, 0.0, 0.34)); shots.append(f"{PD}/whole.png")
    shoot(f"{PD}/watch.png", (0.05, 0.16, 0.26), (-0.21, 0.0, 0.22)); shots.append(f"{PD}/watch.png")
    print("SHOTS", " ".join(shots))
