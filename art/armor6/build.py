# ТЯЖЁЛЫЙ КОМПЛЕКТ ур.6: the EOD bomb suit, 11 bone-frame pieces + one shared 1024 atlas (albedo / normal / ORM).
# Bone frame (x, y, z): +Y along the bone, +Z the body's front, +X body left. Blender (x, -z, y) exports back to it.
import bpy, bmesh, math, os
import numpy as np
from PIL import Image, ImageDraw
OUT = "/workspace/armor6"; os.makedirs(OUT, exist_ok=True)
W = 1024
R = {"FAB": (0, .5, .5, 1), "FABP": (.5, .5, 1, 1), "PLAS": (0, .25, .25, .5), "MOLLE": (.25, .25, .5, .5),
     "STRT": (.5, .25, .75, .5), "STRD": (.75, .25, 1, .5), "RUB": (0, 0, .25, .25), "VIS": (.25, 0, .375, .25),
     "MET": (.375, 0, .5, .25), "FABD": (.5, 0, 1, .25)}
PAD = 5 / W
def ruv(reg, s, t):
    u0, v0, u1, v1 = R[reg]; u0 += PAD; v0 += PAD; u1 -= PAD; v1 -= PAD
    s = min(1, max(0, s)); t = min(1, max(0, t))
    return (u0 + (u1 - u0) * s, v0 + (v1 - v0) * t)

# ---------------- texture atlas ----------------
def fnoise(h, w, scale, octaves=4, seed=0):
    r = np.random.default_rng(seed); out = np.zeros((h, w), np.float32); amp = 1; tot = 0
    for o in range(octaves):
        gh = max(2, int(h / scale * 2 ** o)); gw = max(2, int(w / scale * 2 ** o))
        g = r.random((gh, gw)).astype(np.float32)
        out += np.asarray(Image.fromarray(g, "F").resize((w, h), Image.BICUBIC)) * amp; tot += amp; amp *= .5
    return out / tot
def hexc(s): return np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
alb = np.zeros((W, W, 3), np.float32); hgt = np.zeros((W, W), np.float32)
rough = np.full((W, W), .9, np.float32); metal = np.zeros((W, W), np.float32)
def rect(reg):
    u0, v0, u1, v1 = R[reg]; x0, x1 = int(round(u0 * W)), int(round(u1 * W)); y0, y1 = int(round((1 - v1) * W)), int(round((1 - v0) * W))
    h, w = y1 - y0, x1 - x0
    U, V = np.meshgrid((np.arange(w) + .5) / w, 1 - (np.arange(h) + .5) / h)
    return (slice(y0, y1), slice(x0, x1)), U, V, h, w
def lerp(a, b, t): return a + (b - a) * t[..., None]
BASE, SEAM, DUST, GRIME = hexc("#8a7a5e"), hexc("#6b5d45"), hexc("#a69a7f"), hexc("#4f4433")
def scratches(h, w, n, seed, lw=1):
    im = Image.new("L", (w, h), 0); d = ImageDraw.Draw(im); r = np.random.default_rng(seed)
    for _ in range(n):
        x, y = r.random() * w, r.random() * h; a = r.random() * 6.28; L = 4 + r.random() * w * .12
        d.line([(x, y), (x + math.cos(a) * L, y + math.sin(a) * L)], fill=int(120 + r.random() * 135), width=lw)
    return np.asarray(im, np.float32) / 255
def fabric_panel(reg, base, cols, rows, seed, panel=True):
    sl, U, V, h, w = rect(reg)
    weave = np.sin(U * w * np.pi / 1.5) * np.sin(V * h * np.pi / 1.5)
    n1 = fnoise(h, w, 96, 4, seed); n2 = fnoise(h, w, 10, 2, seed + 1); n3 = fnoise(h, w, 40, 3, seed + 2)
    fu = (U * cols) % 1; fv = (V * rows) % 1
    du = np.minimum(fu, 1 - fu) / cols * w; dv = np.minimum(fv, 1 - fv) / rows * h
    dpx = np.minimum(du, dv)
    pill = (np.sin(np.pi * fu) ** .5) * (np.sin(np.pi * fv) ** .5)
    groove = np.exp(-(dpx / 2.6) ** 2)
    st = (((np.abs(du - 6) < 1.1) & (((V * h) % 7) < 4)) | ((np.abs(dv - 6) < 1.1) & (((U * w) % 7) < 4))).astype(np.float32)
    H = pill * 7 - groove * 5 + weave * .45 + n2 * 1.6 - st * .8 + n3 * 2
    col = base[None, None] * (.9 + .2 * n1)[..., None]
    col = lerp(col, DUST, np.clip((n3 - .45) * 2.2, 0, 1) * pill * .55)
    col = lerp(col, SEAM * .9, groove * .75)
    col = lerp(col, GRIME, st * .55)
    col *= (1 + weave * .03)[..., None]
    alb[sl] = col; hgt[sl] = H; rough[sl] = .86 + .1 * n2 - .05 * pill
fabric_panel("FAB", BASE, 8, 6, 1)
fabric_panel("FABP", BASE * 1.02, 1, 1, 3)
fabric_panel("FABD", SEAM * 1.05, 2, 1, 5)
# hard tan plastic: knee cups, shin guards, helmet shell
sl, U, V, h, w = rect("PLAS")
n1 = fnoise(h, w, 80, 4, 11); n2 = fnoise(h, w, 6, 2, 12); sc = scratches(h, w, 90, 13)
alb[sl] = lerp(lerp(hexc("#8d7d5f")[None, None] * (.88 + .22 * n1)[..., None], DUST, np.clip(n1 - .5, 0, 1) * 1.2), hexc("#b5a888"), sc * .6)
hgt[sl] = n2 * .6 - sc * 1.2 + n1 * 2; rough[sl] = .58 + .15 * n1 + .15 * sc
# MOLLE plate: six webbing rows with bar-tacked slots
sl, U, V, h, w = rect("MOLLE")
n1 = fnoise(h, w, 80, 4, 21); n2 = fnoise(h, w, 8, 2, 22)
fv = (V * 6) % 1; row = (np.abs(fv - .5) < .3).astype(np.float32)
slot = ((((U * 8) % 1) < .045) | (((U * 8) % 1) > .955)).astype(np.float32) * row
edge = np.minimum(np.minimum(U, 1 - U) * w, np.minimum(V, 1 - V) * h)
bord = ((np.abs(edge - 7) < 1.1) & ((((U + V) * w) % 7) < 4)).astype(np.float32)
web = np.sin(V * h * np.pi / 1.2) * row
col = hexc("#76674c")[None, None] * (.9 + .2 * n1)[..., None]
col = lerp(col, hexc("#86775a") * (1 + .04 * web[..., None]), row * (1 - slot))
col = lerp(col, GRIME, np.maximum(slot * .7, bord * .5))
col = lerp(col, DUST, np.clip(n1 - .55, 0, 1) * 1.5)
alb[sl] = col
hgt[sl] = row * 3 - slot * 3 - np.exp(-((np.abs(fv - .5) - .3) * h / 6 / 1.5) ** 2) * 1.2 + n2 * .8 - bord + web * .3
rough[sl] = .88 + .08 * n2
for reg, c, seed in (("STRT", "#7c6d52", 31), ("STRD", "#3b342a", 33)):
    sl, U, V, h, w = rect(reg)
    n1 = fnoise(h, w, 50, 3, seed); n2 = fnoise(h, w, 3, 1, seed + 1)
    wv = np.sin(U * w * np.pi / 1.3) * .5 + np.sin(V * h * np.pi / 2.0) * .5
    alb[sl] = hexc(c)[None, None] * (.88 + .2 * n1 + .06 * wv)[..., None]
    hgt[sl] = wv * .5 + n2 * (1.5 if reg == "STRD" else .4); rough[sl] = .92
# black ribbed rubber hose: 40 ribs along the length
sl, U, V, h, w = rect("RUB")
rib = np.sin(V * 40 * 2 * np.pi); n1 = fnoise(h, w, 30, 3, 41)
alb[sl] = hexc("#191918")[None, None] * (.85 + .35 * n1 + .12 * rib)[..., None]
hgt[sl] = rib * 2.5 + n1; rough[sl] = .55 + .15 * n1
# smoked visor
sl, U, V, h, w = rect("VIS")
n1 = fnoise(h, w, 40, 3, 51)
alb[sl] = hexc("#0e1217")[None, None] * (.8 + .5 * V + .2 * n1)[..., None]
hgt[sl] = n1 * .3; rough[sl] = .07 + .06 * n1
# dark gunmetal: grill slats, buckles
sl, U, V, h, w = rect("MET")
n1 = fnoise(h, w, 30, 3, 61); sc = scratches(h, w, 60, 62)
alb[sl] = lerp(hexc("#4a4842")[None, None] * (.85 + .3 * n1)[..., None], hexc("#8a877e"), sc * .7)
hgt[sl] = n1 * .5 - sc * .6; rough[sl] = .42 + .15 * n1; metal[sl] = 1
# normal from height (OpenGL / glTF: +Y = +v)
gy, gx = np.gradient(hgt)
nrm = np.dstack([-gx * .9, gy * .9, np.ones_like(hgt)]); nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
def save(name, arr):
    p = f"{OUT}/{name}.png"; Image.fromarray((np.clip(arr, 0, 1) * 255 + .5).astype(np.uint8)).save(p); return p
pA = save("suit_albedo", alb); pN = save("suit_normal", nrm * .5 + .5)
pO = save("suit_orm", np.dstack([np.ones_like(rough), rough, metal]))

# ---------------- geometry builders (bone frame) ----------------
class M:
    def __init__(s): s.v = []; s.f = []
def grid(m, P, UV, wrap_i):
    ni, nj = len(P), len(P[0]); idx = [[None] * nj for _ in range(ni)]
    for i in range(ni):
        for j in range(nj): m.v.append(P[i][j]); idx[i][j] = len(m.v) - 1
    for i in range(ni - 1 + (1 if wrap_i else 0)):
        for j in range(nj - 1):
            a, b = i, i + 1
            m.f.append(((idx[a % ni][j], idx[b % ni][j], idx[b % ni][j + 1], idx[a % ni][j + 1]),
                        (UV[a][j], UV[b][j], UV[b][j + 1], UV[a][j + 1])))
def pillow(N, amp):
    def q(s, t):
        fu = (s * N) % 1; fv = (t * 6) % 1
        return amp * (abs(math.sin(math.pi * fu)) ** .5) * (abs(math.sin(math.pi * fv)) ** .5) - amp * .3
    return q
def lathe(m, prof, nu, reg, cx=0, cz=0, ex=1, ez=1, scol=1., quilt=None):
    P = [[None] * len(prof) for _ in range(nu)]; UV = [[None] * len(prof) for _ in range(nu + 1)]
    for i in range(nu + 1):
        s = i / nu; a = -math.pi / 2 + 2 * math.pi * s
        for j, (r, y, t, o) in enumerate(prof):
            if i < nu:
                rr = r + (quilt(s, t) if (o and quilt) else 0)
                P[i][j] = (cx + math.cos(a) * rr * ex, y, cz + math.sin(a) * rr * ez)
            UV[i][j] = ruv(reg, s * scol, t)
    grid(m, P, UV, True)
def tube_prof(y0, y1, r0, r1, t0, rows, th, per=3, bulge=0.):
    d = 1 if y1 > y0 else -1; n = rows * per; pts = []
    for k in range(n + 1):
        f = k / n; pts.append((r0 + (r1 - r0) * f + bulge * math.sin(math.pi * f), y0 + (y1 - y0) * f, t0 + rows / 6 * f, True))
    te = t0 + rows / 6
    pts += [(r1 - th * .45, y1 + d * th * .5, te + .02, False), (r1 - th, y1, te + .03, False),
            (r0 - th, y0, t0 - .03, False), (r0 - th * .45, y0 - d * th * .5, t0 - .02, False), pts[0]]
    return pts
def band(m, y, h, r_out, r_in, nu, cx=0, cz=0, reg="STRD"):
    lathe(m, [(r_out, y, 0, False), (r_out + .002, y + h * .5, .5, False), (r_out, y + h, 1, False), (r_in, y + h, 1, False), (r_in, y, 0, False), (r_out, y, 0, False)], nu, reg, cx, cz)
def sgp(x, e): return math.copysign(abs(x) ** e, x)
def sq(m, c, a, b, cc, e1, e2, nu, nv, reg):
    P = [[None] * (nv + 1) for _ in range(nu)]; UV = [[None] * (nv + 1) for _ in range(nu + 1)]
    for i in range(nu + 1):
        s = i / nu; u = -math.pi / 2 + 2 * math.pi * s
        for j in range(nv + 1):
            v = -math.pi / 2 + math.pi * j / nv
            if i < nu: P[i][j] = (c[0] + a * sgp(math.cos(v), e1) * sgp(math.cos(u), e2), c[1] + b * sgp(math.sin(v), e1), c[2] + cc * sgp(math.cos(v), e1) * sgp(math.sin(u), e2))
            UV[i][j] = ruv(reg, s, j / nv)
    grid(m, P, UV, True)
def rbox(m, c, hs, reg, n=(6, 6, 1), rr=.006, k=0., puff=0.):
    def coords(N, h):
        e = min(.45, rr / h); base = list(np.linspace(-1 + e, 1 - e, N + 1)); return [-1.] + base + [1.]
    for ax in range(3):
        b_, c_ = [a for a in range(3) if a != ax]
        for sgn in (-1, 1):
            cb, ccs = coords(n[b_], hs[b_]), coords(n[c_], hs[c_])
            P = [[None] * len(ccs) for _ in cb]; UV = [[None] * len(ccs) for _ in cb]
            for i, pb in enumerate(cb):
                for j, pc in enumerate(ccs):
                    p = [0, 0, 0]; p[ax] = sgn; p[b_] = pb; p[c_] = pc
                    q = [p[a] * hs[a] for a in range(3)]; inner = [max(-(hs[a] - rr), min(hs[a] - rr, q[a])) for a in range(3)]
                    d = [q[a] - inner[a] for a in range(3)]; L = math.sqrt(sum(x * x for x in d)) or 1
                    q = [inner[a] + d[a] / L * rr for a in range(3)]
                    if puff and q[2] > 0: q[2] += puff * max(0, 1 - (q[0] / hs[0]) ** 2) * max(0, 1 - (q[1] / hs[1]) ** 2)
                    X, Y, Z = c[0] + q[0], c[1] + q[1], c[2] + q[2]
                    P[i][j] = (X, Y, Z - k * X * X)
                    UV[i][j] = ruv(reg, (q[0] / hs[0] + 1) / 2, (q[1] / hs[1] + 1) / 2)
            grid(m, P, UV, False)
def V3(a): return np.array(a, float)
def catmull(pts, n):
    p = [V3(pts[0])] + [V3(x) for x in pts] + [V3(pts[-1])]; out = []
    segs = len(pts) - 1
    for k in range(n + 1):
        f = k / n * segs; i = min(int(f), segs - 1); t = f - i
        p0, p1, p2, p3 = p[i], p[i + 1], p[i + 2], p[i + 3]
        out.append(.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    return out
def sweep(m, pts, w, h, reg, nseg, nside, up, e=1.):
    C = catmull(pts, nseg); P = [[None] * (nseg + 1) for _ in range(nside)]; UV = [[None] * (nseg + 1) for _ in range(nside + 1)]
    frames = []
    for i in range(nseg + 1):
        T = C[min(i + 1, nseg)] - C[max(i - 1, 0)]; T /= np.linalg.norm(T)
        U = V3(up(C[i]) if callable(up) else up); U = U - T * U.dot(T); U /= np.linalg.norm(U); S = np.cross(T, U); frames.append((S, U))
    for k in range(nside + 1):
        a = 2 * math.pi * k / nside
        for i in range(nseg + 1):
            S, U = frames[i]
            if k < nside: P[k][i] = tuple(C[i] + S * w * sgp(math.cos(a), e) + U * h * sgp(math.sin(a), e))
            UV[k][i] = ruv(reg, k / nside, i / nseg)
    grid(m, P, UV, True)
    for i, (S, U) in ((0, frames[0]), (nseg, frames[-1])):   # end caps
        m.v.append(tuple(C[i])); ci = len(m.v) - 1; base = len(m.v) - 1 - (nside * (nseg + 1)) - 1
        ring = [P[k][i] for k in range(nside)]
        ids = []
        for p in ring: m.v.append(p); ids.append(len(m.v) - 1)
        for k in range(nside): m.f.append(((ci, ids[k], ids[(k + 1) % nside]), (ruv(reg, .5, .5),) * 3))

# ---------------- the pieces ----------------
def helmet():
    m = M()
    sq(m, (0, .13, .04), .158, .172, .17, .85, .75, 18, 12, "PLAS")                          # the blast shell
    lathe(m, [(.98, .05, .05, False), (1.04, 0., .3, False), (1.13, -.045, .6, False), (1.26, -.085, .95, False),
              (1.22, -.098, 1, False), (1.1, -.09, 1, False), (.98, -.04, .5, False), (.9, .04, .1, False), (.98, .05, .05, False)],
          18, "FABD", 0, .03, .16, .16)                                                       # flared padded neck guard
    K = 1.6
    rbox(m, (0, .12, .23), (.104, .085, .018), "VIS", (5, 4, 1), .01, K)                     # smoked visor
    for y in (.212, .028): rbox(m, (0, y, .232), (.118, .013, .024), "PLAS", (5, 1, 1), .008, K)
    for x in (-.113, .113): rbox(m, (x, .12, .228), (.013, .1, .026), "PLAS", (1, 4, 1), .008, K)
    rbox(m, (0, -.035, .19), (.135, .055, .095), "PLAS", (4, 2, 2), .03, 1.2)                 # chin guard over the mask and filters
    rbox(m, (0, .12, .175), (.15, .105, .045), "PLAS", (3, 3, 1), .02, 1.2)                   # visor frame body joining the shell
    rbox(m, (0, .12, .252), (.007, .085, .006), "MET", (1, 3, 1), .003, K)                      # vertical grill bar
    for y in (.06, .09, .12, .15, .18): rbox(m, (0, y, .251), (.101, .004, .006), "MET", (2, 1, 1), .003, K)  # slats
    ridge = []
    for ph in (50, 72, 94, 116, 138, 160):
        r = math.radians(ph); ridge.append((0, .13 + .175 * math.sin(r), .04 + .175 * math.cos(r)))
    sweep(m, ridge, .02, .014, "PLAS", 10, 6, lambda p: V3(p) - V3((0, .13, .04)), .6)        # raised crown ridge
    for x in (-.16, .16): rbox(m, (x, .12, .03), (.009, .036, .036), "MET", (1, 1, 1), .006)    # side bolts
    return m
EX, EZ = .258, .208
def chest():
    m = M(); q = pillow(8, .05)
    prof = []
    for k in range(11):
        f = k / 10; prof.append((.95 + .05 * math.sin(math.pi * (f * .8 + .1)), -.42 + .54 * f, 1 / 6 + 4 / 6 * f, True))
    prof += [(.94, .165, .86, False), (.82, .198, .9, False), (.7, .21, .93, False), (.6, .19, .95, False),
             (.84, -.41, .97, False), (.9, -.44, .12, False), prof[0]]
    lathe(m, prof, 26, "FAB", 0, .02, EX, EZ, 1, q)                                           # quilted jacket shell
    cp = [(1.0, .18, 0, True), (1.04, .23, 1 / 18, True), (1.08, .27, 2 / 18, True), (1.1, .31, 3 / 18, True),
          (1.06, .337, .19, False), (.92, .337, .2, False), (.86, .31, .2, False), (.86, .2, .02, False), (.95, .17, .01, False), None]
    cp[-1] = cp[0]
    lathe(m, cp, 22, "FAB", 0, 0, .162, .152, 1, pillow(8, .05))                             # stand-up padded collar
    rbox(m, (0, -.16, .26), (.19, .26, .07), "MOLLE", (5, 5, 2), .02, 1.4, .01)          # front ballistic plate
    rbox(m, (0, -.1, -.215), (.18, .17, .02), "FABP", (4, 4, 1), .012, -2.9)                  # back plate
    for sx in (-1, 1):
        sweep(m, [(sx * .14, .08, .318), (sx * .145, .15, .2), (sx * .155, .21, .07), (sx * .155, .218, -.02), (sx * .15, .19, -.12), (sx * .14, .1, -.19), (sx * .14, .04, -.23)],
              .022, .006, "STRT", 12, 4, lambda p: V3((0, p[1] + .1, p[2] * 1.3)), .5)      # shoulder straps
        sweep(m, [(sx * .05, .31, .14), (sx * .07, .24, .23), (sx * .09, .15, .33), (sx * .11, .05, .332), (sx * .13, -.05, .33),
                  (sx * .16, -.15, .325), (sx * .2, -.22, .29), (sx * .23, -.26, .18)], .012, .012, "RUB", 18, 5, (0, 0, 1))  # breathing hoses
    return m
def apron():
    m = M()
    lathe(m, [(1.0, -.005, 0, False), (1.01, .035, .5, False), (1.0, .075, 1, False), (.92, .075, 1, False), (.92, -.005, 0, False), (1.0, -.005, 0, False)],
          22, "STRD", 0, .01, .236, .196)                                                     # belt
    lathe(m, [(.97, .0, 1 / 6, True), (1.0, -.04, 2 / 6, True), (1.06, -.1, 3 / 6, True), (1.14, -.26, 4 / 6, True),
              (1.1, -.27, .7, False), (.9, -.24, .72, False), (.9, .0, .15, False), (.97, .0, 1 / 6, True)],
          22, "FAB", 0, .0, .292, .25, 1, pillow(8, .03))                                    # padded hip skirt under the belt
    rbox(m, (0, .035, .21), (.032, .026, .008), "MET", (1, 1, 1), .004, 1.0)                  # buckle
    rbox(m, (0, -.03, .212), (.14, .07, .016), "MOLLE", (4, 3, 1), .01, 2.0, .006)            # apron: three shingled plates
    rbox(m, (0, -.14, .206), (.12, .055, .014), "FABP", (4, 2, 1), .01, 2.0, .006)
    rbox(m, (0, -.228, .2), (.088, .045, .013), "FABP", (3, 2, 1), .01, 2.0, .006)
    return m
def buckle(m, y, r, cz=0): rbox(m, (r + .004, y, cz), (.006, .015, .017), "MET", (1, 1, 1), .003)
def pad():
    m = M(); q = pillow(6, .008); t0 = 1 / 6
    cap = [(0, -.075, t0, False), (.053, -.066, t0 + 1 / 18, True), (.088, -.042, t0 + 2 / 18, True), (.106, -.01, t0 + 3 / 18, True),
           (.113, .02, t0 + 4 / 18, True), (.111, .05, t0 + 5 / 18, True), (.105, .08, t0 + 6 / 18, True),
           (.096, .09, .55, False), (.086, .074, .56, False), (.075, -.03, .4, False), (0, -.06, .2, False), None]
    cap[-1] = cap[0]
    lathe(m, cap, 14, "FAB", 0, 0, 1, 1, .75, q)                                              # big padded shoulder cap
    lathe(m, tube_prof(.06, .28, .096, .089, t0, 2, .012), 14, "FAB", 0, 0, 1, 1, .75, q)      # upper-arm tube
    for y in (.13, .225): band(m, y, .022, .104, .086, 14)
    buckle(m, .14, .104)
    return m
def fore():
    m = M()
    lathe(m, tube_prof(.025, .225, .087, .074, 1 / 6, 2, .011), 14, "FAB", 0, 0, 1, 1, .75, pillow(6, .007))
    band(m, .13, .02, .091, .074, 14); buckle(m, .14, .09)
    return m
def thigh():
    m = M()
    lathe(m, tube_prof(-.06, .5, .15, .118, 1 / 6, 3, .013, 2, .006), 14, "FAB", 0, .01, 1, 1, .75, pillow(6, .009))
    for y in (.09, .29): band(m, y, .026, .146 - y * .07, .113 - y * .07, 14, 0, .01)
    buckle(m, .103, .14, .01); buckle(m, .303, .126, .01)
    sq(m, (0, .47, .045), .125, .1, .115, .75, .75, 12, 8, "FAB")                                  # knee sleeve: closes the bend over the soldier's knee pad
    return m
def shin():
    m = M()
    sq(m, (0, -.02, .07), .132, .135, .11, .75, .75, 12, 8, "PLAS")                             # hard knee cup
    ys = [-.08, .08, .18, .27, .34, .41]; rs = [.108, .093, .087, .087, .091, .099]
    prof = [(r, y, k / 5 * .9, False) for k, (r, y) in enumerate(zip(rs, ys))]
    prof += [(.095, .422, .95, False), (.087, .412, 1, False), (.078, .065, .02, False), (.087, .051, .01, False), prof[0]]
    lathe(m, prof, 14, "PLAS", 0, .02, 1, 1.06)                                               # tall shin guard
    ridge = [(0, y, .02 + 1.06 * np.interp(y, ys, rs) + .003) for y in (.085, .17, .26, .35, .4)]
    sweep(m, ridge, .014, .009, "PLAS", 8, 5, (0, 0, 1), .6)                                  # raised centre ridge
    band(m, .23, .024, .095, .078, 14, 0, .02); buckle(m, .242, .094, .02)
    return m
def bag():   # raid pack on Spine2, behind the back: front z -.25, back ~-.5, y -.36..+.4
    m = M()
    rbox(m, (0, -.03, -.375), (.21, .29, .115), "FAB", (4, 6, 2), .04, 0, 0)                  # main bag
    rbox(m, (0, .275, -.375), (.195, .05, .118), "FABP", (3, 1, 2), .03)                      # top lid pocket
    sweep(m, [(-.2, .375, -.37), (0, .38, -.37), (.2, .375, -.37)], .052, .052, "FABD", 4, 10, (0, 1, 0))  # rolled mat on top
    for x in (-.13, .13): rbox(m, (x, .372, -.37), (.012, .056, .058), "STRD", (1, 1, 1), .006)        # its two ties
    rbox(m, (0, -.1, -.505), (.15, .16, .03), "MOLLE", (3, 3, 1), .015, 0, 0)                 # front stuff pocket with MOLLE
    for sx in (-1, 1):
        rbox(m, (sx * .235, -.12, -.38), (.035, .1, .075), "FABP", (1, 2, 1), .015)           # side pouches
        sweep(m, [(sx * .1, .32, -.49), (sx * .105, .1, -.495), (sx * .105, -.1, -.54), (sx * .1, -.3, -.49)], .016, .004, "STRD", 8, 4, (0, 0, -1))  # back compression straps
        sweep(m, [(sx * .213, .2, -.32), (sx * .216, -.02, -.33), (sx * .213, -.25, -.32)], .004, .016, "STRD", 4, 4, (1, 0, 0))  # side compression straps
        sweep(m, [(sx * .2, -.4, -.265), (sx * .2, .0, -.262), (sx * .2, .4, -.265)], .011, .011, "MET", 4, 6, (0, 0, 1))  # external frame rails
        sweep(m, [(sx * .1, .3, -.255), (sx * .16, .335, -.15), (sx * .19, .31, -.02), (sx * .2, .24, .1), (sx * .2, .13, .2)], .028, .007, "STRD", 10, 4,
              lambda p: V3((p[0] * .3, p[1] - .05, p[2])), .5)                                  # dark shoulder straps
        sweep(m, [(sx * .1, -.37, -.27), (sx * .2, -.38, -.22), (sx * .24, -.39, -.1), (sx * .235, -.39, .02)], .006, .03, "STRD", 8, 4, (0, 1, 0))  # hip belt
        rbox(m, (sx * .237, -.39, .03), (.01, .02, .022), "MET", (1, 1, 1), .004)               # belt buckle
    for y in (-.38, .39): sweep(m, [(-.2, y, -.265), (.2, y, -.265)], .01, .01, "MET", 2, 6, (0, 0, 1))  # frame cross bars
    return m

# ---------------- material, meshes, export ----------------
bpy.ops.wm.read_factory_settings(use_empty=True)
def img(p, nc):
    i = bpy.data.images.load(p); i.colorspace_settings.name = "Non-Color" if nc else "sRGB"; return i
mat = bpy.data.materials.new("suit"); mat.use_nodes = True; nt = mat.node_tree; bs = nt.nodes["Principled BSDF"]
ta = nt.nodes.new("ShaderNodeTexImage"); ta.image = img(pA, False); nt.links.new(ta.outputs["Color"], bs.inputs["Base Color"])
tn = nt.nodes.new("ShaderNodeTexImage"); tn.image = img(pN, True); nm = nt.nodes.new("ShaderNodeNormalMap")
nt.links.new(tn.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs["Normal"], bs.inputs["Normal"])
to = nt.nodes.new("ShaderNodeTexImage"); to.image = img(pO, True); sp = nt.nodes.new("ShaderNodeSeparateColor")
nt.links.new(to.outputs["Color"], sp.inputs["Color"]); nt.links.new(sp.outputs["Green"], bs.inputs["Roughness"]); nt.links.new(sp.outputs["Blue"], bs.inputs["Metallic"])
bagmat = mat.copy(); bagmat.name = "bag"
def build(name, m, mirror=False, mt=None):
    bm = bmesh.new(); sx = -1 if mirror else 1
    vs = [bm.verts.new((sx * p[0], -p[2], p[1])) for p in m.v]; uvl = bm.loops.layers.uv.new("UVMap")
    for idx, uvs in m.f:
        if len(set(idx)) < len(idx): continue
        try: f = bm.faces.new([vs[i] for i in idx])
        except ValueError: continue
        for lp, uv in zip(f.loops, uvs): lp[uvl].uv = uv
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces: f.smooth = True
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); me.materials.append(mt or mat)
    for o in bpy.context.scene.objects: o.select_set(False)
    ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.export_scene.gltf(filepath=f"{OUT}/{name}.glb", use_selection=True, export_format="GLB", export_apply=True, export_yup=True, export_image_format="JPEG", export_jpeg_quality=88)
    tris = sum(len(p.vertices) - 2 for p in me.polygons); vv = [(v.co.x, v.co.z, -v.co.y) for v in me.vertices]; print("PIECE", name, tris, "BB", [round(min(c[i] for c in vv), 4) for i in range(3)], [round(max(c[i] for c in vv), 4) for i in range(3)]); bpy.data.objects.remove(ob)
    return tris
tot = 0
tot += build("a6_helmet", helmet()); tot += build("a6_chest", chest()); tot += build("a6_apron", apron())
for nm_, fn in (("pad", pad), ("fore", fore), ("thigh", thigh), ("shin", shin)):
    tot += build(f"a6_{nm_}_L", fn()); tot += build(f"a6_{nm_}_R", fn(), True)
print("TOTAL", tot); print("BAG", build("a6_bag", bag(), mt=bagmat))
