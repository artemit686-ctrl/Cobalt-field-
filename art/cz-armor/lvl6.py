# art/cz-armor/lvl6.py: CONFLICT ZONE ур.6 — тяжёлый сапёрный костюм (EOD bomb suit) + бронешлем с забралом + большой каркасный рюкзак,
# fitted to the realistic CZ fighter (/workspace/czsoldier/cz_soldier.glb, Human.rig). Ring-shells raycast onto his surface, pushed out
# by a margin, skinned by his own weights (cloth) or one bone (plates, helmet=Head, bag=Spine2). Variants: base, cobra (black+yellow), steel (navy).
# run: /opt/blender/blender -b --factory-startup --python-exit-code 1 --python art/cz-armor/lvl6.py   (-- noproof to skip renders)
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from PIL import Image, ImageDraw, ImageFont, ImageFilter
OUT = "/workspace/czarmor/lvl6"; TEX = OUT + "/tex"; os.makedirs(TEX, exist_ok=True)
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
TAU = math.tau
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/workspace/czsoldier/cz_soldier.glb")
rig = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
BODY = bpy.data.objects["Human"]; JK = bpy.data.objects["Human.male_casualsuit05"]; SHOES = bpy.data.objects["Human.shoes03"]; GL = bpy.data.objects["glasses"]
CHAR = [o for o in bpy.context.scene.objects if o.type == "MESH"]
RNG = np.random.default_rng(6)

# ================= TEXTURES (numpy, tiling, PBR-ish albedo) =================
def noise(n, scale, oct=4, seed=0):
    r = np.random.default_rng(seed); acc = np.zeros((n, n)); amp = 1; tot = 0
    for o in range(oct):
        k = max(2, int(scale * 2 ** o)); g = r.random((k, k))
        im = np.array(Image.fromarray((g * 255).astype(np.uint8)).resize((n, n), Image.BICUBIC), float) / 255
        # make tiling: blend with rolled copy
        acc += amp * im; tot += amp; amp *= .5
    a = acc / tot; return (a - a.min()) / (np.ptp(a) + 1e-6)
def tile(a):  # cheap seamless: average with half-rolled mirror
    w = np.linspace(0, 1, a.shape[0]); m = np.minimum(w, 1 - w) * 2
    b = np.roll(np.roll(a, a.shape[0] // 2, 0), a.shape[1] // 2, 1); W = np.minimum.outer(m, m)[..., None] if a.ndim == 3 else np.minimum.outer(m, m)
    return a * W + b * (1 - W)
def save(name, rgb):
    Image.fromarray(np.clip(rgb * 255, 0, 255).astype(np.uint8)).save(f"{TEX}/{name}.png"); return f"{TEX}/{name}.png"
def weave(n, freq):
    y, x = np.mgrid[0:n, 0:n] / n * TAU * freq
    w = .5 + .25 * np.sin(x) * np.sign(np.sin(y / 2 + .3)) + .25 * np.sin(y) * np.sign(np.sin(x / 2))
    return w
def cloth_tex(n, base, freq=160, grime=.35, seed=1, stitch_rows=0, scuffs=.0):
    c = np.array(base, float)
    wv = weave(n, freq); g = tile(noise(n, 4, 5, seed)); fine = tile(noise(n, 40, 2, seed + 7))
    v = (0.86 + 0.14 * wv) * (1 - grime * (g - .5) * .9) * (0.95 + 0.1 * fine)
    img = c[None, None, :] * v[..., None]
    if scuffs:
        s = tile(noise(n, 12, 3, seed + 3)); m = np.clip((s - (1 - scuffs)) * 8, 0, 1)
        img = img * (1 - m[..., None] * .35) + m[..., None] * c * .35 * 1.6
    if stitch_rows:
        yy = (np.arange(n) / n * stitch_rows) % 1; xx = np.arange(n)
        for off in (.0, .03):
            d = np.abs(yy - off - .015) < .5 / n * stitch_rows * 2.2
            dash = ((xx // 6) % 2 == 0)
            img[np.ix_(d, dash)] *= .55
        sh = np.exp(-((yy - .015) % 1) * 30)[:, None]   # seam shadow
        img *= (1 - .25 * sh)[..., None]
    return np.clip(img, 0, 1)
def paint_tex(n, base, under, seed=4):
    g = tile(noise(n, 5, 5, seed)); s = tile(noise(n, 22, 3, seed + 1)); fine = tile(noise(n, 90, 2, seed + 2))
    img = np.array(base)[None, None] * (0.9 + 0.12 * g[..., None]) * (0.96 + .06 * fine[..., None])
    chip = np.clip((s - .74) * 10, 0, 1) * np.clip((g - .35) * 3, 0, 1)
    img = img * (1 - chip[..., None]) + np.array(under)[None, None] * chip[..., None]
    # long scratches
    im = Image.fromarray(np.zeros((n, n), np.uint8)); d = ImageDraw.Draw(im); r = np.random.default_rng(seed)
    for _ in range(70):
        x, y = r.random(2) * n; a = r.random() * TAU; L = r.random() * n * .12
        d.line([(x, y), (x + math.cos(a) * L, y + math.sin(a) * L)], fill=int(120 + r.random() * 135), width=1)
    sc = np.array(im, float) / 255; img = img * (1 - sc[..., None] * .45) + np.array(under)[None, None] * .6 * sc[..., None] * .45 + sc[..., None] * .08
    return np.clip(img, 0, 1)
def metal_tex(n, base, seed=5):
    g = tile(noise(n, 6, 5, seed)); br = tile(noise(n, 60, 2, seed + 1))
    img = np.array(base)[None, None] * (0.75 + .4 * g[..., None]) * (0.92 + .16 * br[..., None]); return np.clip(img, 0, 1)
def web_tex(n, base, seed=6):
    y, x = np.mgrid[0:n, 0:n] / n
    rib = .82 + .18 * (np.sin(x * TAU * 96) > 0); edge = .9 + .1 * np.sin(y * TAU * 300)
    g = tile(noise(n, 6, 4, seed)); img = np.array(base)[None, None] * (rib * edge * (0.9 + .2 * g))[..., None]; return np.clip(img, 0, 1)
def velcro_tex(n, base, seed=7):
    f = tile(noise(n, 120, 1, seed)); g = tile(noise(n, 8, 3, seed + 1))
    img = np.array(base)[None, None] * (0.7 + .45 * f[..., None]) * (0.9 + .15 * g[..., None]); return np.clip(img, 0, 1)
def patch_tex(n, base, ink, text):
    img = cloth_tex(n, base, freq=50, grime=.2, seed=9)
    im = Image.fromarray((img * 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", int(n * .42))
    tw = d.textlength(text, font=f); d.text(((n - tw) / 2, n * .22), text, fill=tuple(int(c * 255) for c in ink), font=f)
    for i in range(0, n, 10): d.line([(i, 8), (i + 5, 8)], fill=(40, 36, 30)); d.line([(i, n - 9), (i + 5, n - 9)], fill=(40, 36, 30))
    return np.array(im, float) / 255

PAL = {  # base (sand/khaki EOD), cobra (black + yellow), steel (navy) per slot
 "base":  dict(cloth=(.60, .52, .36), pad=(.56, .48, .33), plate=(.52, .45, .31), web=(.40, .36, .26), rubber=(.06, .06, .06), metal=(.20, .20, .21),
               paint=(.62, .55, .40), velcro=(.48, .43, .31), bag=(.29, .30, .20), bagweb=(.08, .08, .08), yellow=(.98, .80, .05), ink=(.08, .07, .05)),
 "cobra": dict(cloth=(.12, .12, .12), pad=(.10, .10, .10), plate=(.08, .08, .085), web=(.05, .05, .05), rubber=(.04, .04, .04), metal=(.16, .16, .17),
               paint=(.10, .10, .10), velcro=(.14, .14, .14), bag=(.09, .09, .09), bagweb=(.05, .05, .05), yellow=(1., .82, .02), ink=(1., .82, .02)),
 "steel": dict(cloth=(.055, .075, .17), pad=(.05, .068, .155), plate=(.042, .058, .135), web=(.03, .04, .09), rubber=(.02, .025, .045), metal=(.11, .13, .19),
               paint=(.05, .07, .16), velcro=(.045, .06, .13), bag=(.045, .062, .14), bagweb=(.025, .03, .065), yellow=(.98, .80, .05), ink=(.75, .78, .85)),
}
def make_textures(v):
    p = PAL[v]; T = {}
    T["cloth"] = save(f"{v}_cloth", cloth_tex(1024, p["cloth"], seed=1, scuffs=.12))
    T["pad"] = save(f"{v}_pad", cloth_tex(1024, p["pad"], seed=2, stitch_rows=5))       # quilt seam every 10 cm (UV = m*2)
    T["plate"] = save(f"{v}_plate", cloth_tex(1024, p["plate"], freq=120, grime=.5, seed=3, scuffs=.2))
    T["web"] = save(f"{v}_web", web_tex(512, p["web"]))
    T["rubber"] = save(f"{v}_rubber", metal_tex(256, p["rubber"], 11))
    T["metal"] = save(f"{v}_metal", paint_tex(512, p["metal"], (.45, .45, .46), 12))
    T["paint"] = save(f"{v}_paint", paint_tex(1024, p["paint"], (.10, .10, .10) if v != "cobra" else (.35, .35, .35), 13))
    T["velcro"] = save(f"{v}_velcro", velcro_tex(256, p["velcro"]))
    T["bag"] = save(f"{v}_bag", cloth_tex(1024, p["bag"], seed=21, scuffs=.15))
    T["bagweb"] = save(f"{v}_bagweb", web_tex(512, p["bagweb"], 22))
    T["yellow"] = save(f"{v}_yellow", cloth_tex(256, p["yellow"], freq=40, grime=.25, seed=23, scuffs=.15))
    T["patch"] = save(f"{v}_patch", patch_tex(256, p["velcro"] if v != "base" else (.70, .62, .45), p["ink"], "EOD"))
    return T
ROUGH = dict(cloth=.9, pad=.9, plate=.85, web=.8, rubber=.6, metal=.45, paint=.55, velcro=.95, bag=.9, bagweb=.8, yellow=.7, patch=.9, visor=.05)
MATS = {}
def mat(slot):
    if slot in MATS: return MATS[slot]
    m = bpy.data.materials.new(slot); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes["Principled BSDF"]
    bs.inputs["Roughness"].default_value = ROUGH.get(slot, .8)
    if slot == "visor":
        bs.inputs["Base Color"].default_value = (.015, .03, .028, 1); bs.inputs["Metallic"].default_value = .6
    else:
        tx = nt.nodes.new("ShaderNodeTexImage"); tx.name = "TEX"; nt.links.new(tx.outputs[0], bs.inputs["Base Color"])
        if slot in ("metal",): bs.inputs["Metallic"].default_value = .7
    MATS[slot] = m; return m
def set_variant_images(T):
    for slot, m in MATS.items():
        if slot in T: m.node_tree.nodes["TEX"].image = bpy.data.images.load(T[slot], check_existing=True)

# ================= SAMPLING THE BODY =================
def region_bvh(groups, th=.45, objs=None):
    objs = objs or (BODY, JK, SHOES); V = []; F = []
    for o in objs:
        idx = {o.vertex_groups[n].index for n in groups if n in o.vertex_groups}
        mw = o.matrix_world; base = len(V)
        keep = [sum(g.weight for g in v.groups if g.group in idx) >= th for v in o.data.vertices]
        V += [mw @ v.co for v in o.data.vertices]
        F += [[base + i for i in p.vertices] for p in o.data.polygons if all(keep[i] for i in p.vertices)]
    return BVHTree.FromPolygons(V, F)
def vpts(o, groups, th=.5):
    idx = {o.vertex_groups[n].index for n in groups if n in o.vertex_groups}
    return np.array([(o.matrix_world @ v.co)[:] for v in o.data.vertices if sum(g.weight for g in v.groups if g.group in idx) >= th])
def resample(pts, step):
    pts = [Vector(p) for p in pts]; L = [0]
    for a, b in zip(pts, pts[1:]): L.append(L[-1] + (b - a).length)
    n = max(2, int(round(L[-1] / step)) + 1); out = []
    for k in range(n):
        s = L[-1] * k / (n - 1); i = max(0, min(len(pts) - 2, next((j for j in range(len(L) - 1) if L[j + 1] >= s), len(L) - 2)))
        t = (s - L[i]) / max(1e-6, L[i + 1] - L[i]); out.append(pts[i].lerp(pts[i + 1], t))
    return out, L[-1]

class Shell:
    """tube of rings round a polyline axis; r(i,j) = outermost body surface (region bvh) + margin. angle 0 = ref (front)."""
    def __init__(s, axis, segs, step, bvh, margin, rout, ref=(0, -1, 0), quilt=0.0, qper=.1, rmin=.03, flare=None, smooth=2):
        s.C, s.len = resample(axis, step); n = len(s.C); s.segs = segs; s.step = s.len / (n - 1)
        s.T = []
        for i in range(n):
            a = s.C[max(0, i - 2)]; b = s.C[min(n - 1, i + 2)]; s.T.append((b - a).normalized())
        for _ in range(3): s.T = [(s.T[max(0, i - 1)] + s.T[i] * 2 + s.T[min(n - 1, i + 1)]).normalized() for i in range(n)]
        s.N = []; s.B = []
        for t in s.T:
            nn = Vector(ref) - t * Vector(ref).dot(t); nn.normalize(); s.N.append(nn); s.B.append(t.cross(nn))
        R = np.full((n, segs), np.nan)
        for i in range(n):
            for j in range(segs):
                d = s.dir(i, j); o = s.C[i] + d * rout
                hit = bvh.ray_cast(o, -d, rout)
                if hit[0] is not None: R[i, j] = rout - hit[3]
        for i in range(n):   # fill misses round the ring
            row = R[i]; ok = ~np.isnan(row)
            if ok.sum() == 0: R[i] = rmin; continue
            if ok.sum() < segs:
                xs = np.arange(segs); R[i] = np.interp(xs, np.concatenate([xs[ok] - segs, xs[ok], xs[ok] + segs]), np.concatenate([row[ok]] * 3))
        R = np.maximum(R, rmin); raw = R.copy()
        for _ in range(smooth):
            R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4
            R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4
        R = np.maximum(R, raw)
        for _ in range(2): R = np.maximum((np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4, raw)
        R += (np.array([margin(TAU * j / segs) for j in range(segs)])[None, :] if callable(margin) else margin)
        if flare: R *= np.array([flare(i * s.step, s.len) for i in range(n)])[:, None]
        s.R0 = R.copy()
        if quilt: R = R + quilt * (np.sin(np.arange(n) * s.step / qper * math.pi) ** 2)[:, None]
        s.R = R
    def dir(s, i, j, a=None):
        a = TAU * j / s.segs if a is None else a
        return s.N[i] * math.cos(a) + s.B[i] * math.sin(a)
    def at(s, sm, a, base=True):
        """surface point at arc length sm (m) and angle a (rad): (point, normal, along, around)"""
        R = s.R0 if base else s.R; n = len(s.C)
        fi = min(max(sm / s.step, 0), n - 1.001); i = int(fi); t = fi - i
        fj = (a % TAU) / TAU * s.segs; j = int(fj) % s.segs; u = fj - int(fj); j2 = (j + 1) % s.segs
        r = (R[i, j] * (1 - u) + R[i, j2] * u) * (1 - t) + (R[i + 1, j] * (1 - u) + R[i + 1, j2] * u) * t
        C = s.C[i].lerp(s.C[i + 1], t); N = s.N[i].lerp(s.N[i + 1], t).normalized(); B = s.B[i].lerp(s.B[i + 1], t).normalized()
        T = s.T[i].lerp(s.T[i + 1], t).normalized(); d = N * math.cos(a) + B * math.sin(a)
        return C + d * r, d, T, (-N * math.sin(a) + B * math.cos(a))
    def normal(s, sm, a, base=True):
        p, d, T, A = s.at(sm, a, base)
        e = .01; pa = s.at(sm, a + e / max(.05, (p - s.C[0]).length), base)[0]; ps = s.at(sm + e, a, base)[0]
        nn = (ps - p).cross(pa - p)
        if nn.length < 1e-9: return d
        nn.normalize(); return nn if nn.dot(d) > 0 else -nn
    def mesh(s, name, slot, s0=0, s1=None, cap0=False, cap1=False):
        n = len(s.C); i0 = int(s0 / s.step); i1 = n - 1 if s1 is None else min(n - 1, int(round(s1 / s.step)))
        V = []; F = []; UV = []
        circ = float(np.mean(s.R)) * TAU
        for i in range(i0, i1 + 1):
            for j in range(s.segs): V.append(s.C[i] + s.dir(i, j) * s.R[i, j])
        rows = i1 - i0 + 1
        for i in range(rows - 1):
            for j in range(s.segs):
                j2 = (j + 1) % s.segs; F.append((i * s.segs + j, i * s.segs + j2, (i + 1) * s.segs + j2, (i + 1) * s.segs + j))
                u0 = j / s.segs * circ * 2; u1 = (j + 1) / s.segs * circ * 2; v0 = (i0 + i) * s.step * 2; v1 = v0 + s.step * 2
                UV.append(((u0, v0), (u1, v0), (u1, v1), (u0, v1)))
        return build(name, V, F, slot, UV)

def build(name, V, F, slot, UV=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], F); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(mat(slot))
    if UV:
        uvl = me.uv_layers.new(name="UVMap")
        for p, uvs in zip(me.polygons, UV):
            for li, uv in zip(p.loop_indices, uvs): uvl.data[li].uv = uv
    else: cube_uv(o)
    if smooth: me.shade_smooth()
    fix_normals(o); return o
def fix_normals(o):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
def cube_uv(o, k=2.0):
    me = o.data; uvl = me.uv_layers.get("UVMap") or me.uv_layers.new(name="UVMap")
    for p in me.polygons:
        n = p.normal; ax = max(range(3), key=lambda i: abs(n[i])); a, b = [(1, 2), (0, 2), (0, 1)][ax]
        for li in p.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co; uvl.data[li].uv = (co[a] * k, co[b] * k)
def rbox(name, M, size, slot, bevel=.008, seg=2):
    """rounded box, local x=width y=height z=depth, its back face at local z=0, placed by 4x4 M"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], (v.co.z + .5) * size[2]))
    if bevel > 0: bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=min(bevel, min(size) * .45), segments=seg, affect="EDGES", profile=.6)
    bm.transform(M); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat(slot)); cube_uv(o)
    for p in me.polygons: p.use_smooth = True
    return o
def cyl(name, a, b, r, slot, n=12, r2=None):
    a, b = Vector(a), Vector(b); bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=(b - a).length)
    q = Vector((0, 0, 1)).rotation_difference((b - a).normalized())
    bm.transform(Matrix.Translation((a + b) / 2) @ q.to_matrix().to_4x4()); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat(slot)); cube_uv(o)
    for p in me.polygons: p.use_smooth = len(p.vertices) == 4
    return o
def frame_at(sh, sm, a, out=0.0, base=False, roll=0.0):
    p, d, T, A = sh.at(sm, a, base); n = sh.normal(sm, a, base); A = (A - n * A.dot(n)).normalized(); T2 = n.cross(A)
    if roll: q = Matrix.Rotation(roll, 3, n); A = q @ A; T2 = q @ T2
    M = Matrix((A, T2, n)).transposed().to_4x4(); M.translation = p + n * out; return M
def panel(name, sh, s0, s1, a0, a1, off, thick, slot, ns=12, na=14, round_=.18, taper_top=0.0):
    """pillowed rigid panel lying on a shell: arc s0..s1 (m), angle a0..a1 (rad), raised off, thick at centre"""
    V = []; F = []; UV = []
    def pt(u, w, outer):
        sm = s0 + (s1 - s0) * u; aa0 = a0 + (a1 - a0) * (taper_top * u * .5); aa1 = a1 - (a1 - a0) * (taper_top * u * .5)
        a = aa0 + (aa1 - aa0) * w; p, d, T, A = sh.at(sm, a, False); n = sh.normal(sm, a, False)
        e = min(u, 1 - u, w, 1 - w); k = math.sin(min(1, e / round_) * math.pi / 2) if round_ > 0 else 1
        return p + n * (off + (thick * (.25 + .75 * k) if outer else 0)), (a * (p - sh.at(sm, 0)[0]).length * 0 + a * .2 * 2, sm * 2)
    grid = {}
    for side in (1, 0):
        for i in range(ns + 1):
            for j in range(na + 1):
                p, uv = pt(i / ns, j / na, side); grid[side, i, j] = len(V); V.append(p); UV.append(uv)
    def q(a, b, c, d, flip): F.append((a, b, c, d) if not flip else (d, c, b, a))
    for side in (1, 0):
        for i in range(ns):
            for j in range(na): q(grid[side, i, j], grid[side, i, j + 1], grid[side, i + 1, j + 1], grid[side, i + 1, j], side == 0)
    ring = [(i, 0) for i in range(ns)] + [(ns, j) for j in range(na)] + [(i, na) for i in range(ns, 0, -1)] + [(0, j) for j in range(na, 0, -1)]
    for k in range(len(ring)):
        a = ring[k]; b = ring[(k + 1) % len(ring)]; q(grid[1, a[0], a[1]], grid[0, a[0], a[1]], grid[0, b[0], b[1]], grid[1, b[0], b[1]], False)
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], F); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat(slot)); cube_uv(o)
    me.shade_smooth(); fix_normals(o); return o
def stripe(name, sh, s0, s1, a, width, off, slot="yellow", ns=20):
    """flat raised band along a shell (cobra line) at angle a (or a(u)), width in m"""
    V = []; F = []; af = a if callable(a) else (lambda u, a=a: a)
    for i in range(ns + 1):
        sm = s0 + (s1 - s0) * i / ns; a = af(i / ns); p, d, T, A = sh.at(sm, a, False); n = sh.normal(sm, a, False); r = max(.03, (p - sh.at(sm, a + math.pi)[0]).length / 2)
        da = width / 2 / r
        for k in (-1, 1):
            pp, *_ = sh.at(sm, a + k * da, False); nn = sh.normal(sm, a + k * da, False); V.append(pp + nn * off)
    for i in range(ns): F.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    o = build(name, V, F, slot); return o

def slab(name, f, ns, na, thick, slot, round_=.15):
    """closed pillowed slab: f(u,w)->(point, outward normal) for u,w in 0..1"""
    V = []; F = []; grid = {}
    for side in (1, 0):
        for i in range(ns + 1):
            for j in range(na + 1):
                u, w = i / ns, j / na; p, n = f(u, w); e = min(u, 1 - u, w, 1 - w); k = math.sin(min(1, e / round_) * math.pi / 2)
                grid[side, i, j] = len(V); V.append(p + n * (thick * (.25 + .75 * k) if side else 0))
    for side in (1, 0):
        for i in range(ns):
            for j in range(na):
                q = (grid[side, i, j], grid[side, i, j + 1], grid[side, i + 1, j + 1], grid[side, i + 1, j]); F.append(q if side else q[::-1])
    ring = [(i, 0) for i in range(ns)] + [(ns, j) for j in range(na)] + [(i, na) for i in range(ns, 0, -1)] + [(0, j) for j in range(na, 0, -1)]
    for k in range(len(ring)):
        a = ring[k]; b = ring[(k + 1) % len(ring)]; F.append((grid[1, a[0], a[1]], grid[0, a[0], a[1]], grid[0, b[0], b[1]], grid[1, b[0], b[1]]))
    return build(name, V, F, slot)
def band(name, sh, s0, w, off, thick, slot, a0=0.0, a1=TAU, na=24):
    return panel(name, sh, s0, s0 + w, a0, a1, off, thick, slot, ns=2, na=na, round_=0.01)

# ================= THE SUIT (a6-Spine2) =================
PARTS = {"suit": [], "helm": [], "bag": [], "y_suit": [], "y_helm": [], "y_bag": []}
def add(group, o, mode="cloth"): o["mode"] = mode; PARTS[group].append(o); return o
TRUNK = ["Hips", "Spine", "Spine1", "Spine2", "LeftShoulder", "RightShoulder", "Neck"]
cy = float(np.median(vpts(BODY, ["Spine1", "Spine2"])[:, 1]))
def tmargin(a):  # bulky in front (blast padding), slimmer at the sides where the arms hang
    c = math.cos(a); return .028 + .03 * max(0, c) + .012 * max(0, -c)
TOR = Shell([(0, cy, .90), (0, cy, 1.53)], 44, .022, region_bvh(TRUNK), tmargin, .45, quilt=.006, qper=.1, rmin=.06)
add("suit", TOR.mesh("jacket", "pad"))
PEL = Shell([(0, cy, .80), (0, cy, 1.05)], 44, .025, region_bvh(["Hips", "Spine", "LeftUpLeg", "RightUpLeg"], th=.3), lambda a: .03 + .012 * max(0, math.cos(a)), .45, rmin=.06)
add("suit", PEL.mesh("trouser_top", "cloth"))
ARM = {}; LEG = {}
for side, sg in (("Left", 1), ("Right", -1)):
    bn = rig.data.bones; W = rig.matrix_world
    h = W @ bn[side + "Arm"].head_local; e = W @ bn[side + "ForeArm"].head_local; w = W @ bn[side + "Hand"].head_local
    ARM[side] = Shell([h - (e - h).normalized() * .06, e, w + (w - e).normalized() * .005], 26, .022, region_bvh([side + "Arm", side + "ForeArm"]), .026, .17, quilt=.005, qper=.09, rmin=.035,
                      flare=lambda s, L: 1 + .16 * max(0, (s - (L - .07)) / .07))
    add("suit", ARM[side].mesh(side + "_sleeve", "pad"))
    hp = W @ bn[side + "UpLeg"].head_local; k = W @ bn[side + "Leg"].head_local; an = W @ bn[side + "Foot"].head_local
    LEG[side] = Shell([hp + Vector((0, 0, -.02)), k, an + Vector((0, 0, .035))], 30, .024, region_bvh([side + "UpLeg", side + "Leg", side + "Foot"]), .03, .2, quilt=.005, qper=.1, rmin=.05,
                      flare=lambda s, L: 1 + .22 * max(0, (s - (L - .1)) / .1) ** 1.5)
    add("suit", LEG[side].mesh(side + "_trouser", "pad"))
TL = TOR.len
# -- big rigid blast panel, chest to belly, narrowing to the throat; spine plate behind
add("suit", panel("chest_panel", TOR, .07, TL - .03, -1.0, 1.0, .004, .034, "plate", ns=16, na=16, taper_top=.55), "trunk")
add("suit", panel("back_plate", TOR, .12, TL - .05, math.pi - .62, math.pi + .62, .003, .02, "plate", ns=12, na=10), "trunk")
add("suit", band("belt", TOR, .045, .05, .0, .008, "web", 1.15, TAU - 1.15, 22), "trunk")
add("suit", band("belt_b", PEL, .20, .045, .0, .008, "web"), "trunk")
add("suit", rbox("belt_buckle", frame_at(TOR, .07, 1.12, .012), (.07, .055, .018), "rubber", .006), "trunk")
add("suit", rbox("belt_buckle2", frame_at(TOR, .07, -1.12, .012), (.07, .055, .018), "rubber", .006), "trunk")
# MOLLE rows on the lower panel, both sides, with bar tacks
for r in range(3):
    for sgn in (1, -1):
        sm = .13 + r * .045
        add("suit", stripe(f"molle{r}{sgn}", TOR, sm, sm + .028, (lambda u, sgn=sgn: sgn * (.30 + .45 * u)) if False else sgn * .55, .32, .042, "web", 2), "trunk")
        for t in range(5):
            add("suit", rbox(f"tack{r}{sgn}{t}", frame_at(TOR, sm + .014, sgn * (.33 + .11 * t), .04), (.006, .03, .006), "web", .002, 1), "trunk")
# radio pouch on the left chest + antenna, admin/velcro EOD patch centre, quick-release tab right
rp = frame_at(TOR, .40, .62, .036); add("suit", rbox("radio_pouch", rp, (.085, .15, .055), "web", .012), "trunk")
add("suit", rbox("radio", rp @ Matrix.Translation((0, .085, .012)), (.06, .05, .035), "rubber", .008), "trunk")
add("suit", rbox("radio_knob", rp @ Matrix.Translation((.018, .11, .025)), (.014, .02, .014), "metal", .004, 1), "trunk")
ant0 = rp @ Vector((-.016, .11, .03)); add("suit", cyl("antenna", ant0, ant0 + Vector((.05, .03, .30)), .0045, "rubber", 6, .0025), "trunk")
pm = frame_at(TOR, .43, 0, .040); add("suit", rbox("patch", pm, (.12, .07, .004), "patch", .002, 1), "trunk")
o = PARTS["suit"][-1]; me = o.data; uvl = me.uv_layers["UVMap"]; Pi = pm.inverted()
for p in me.polygons:
    for li in p.loop_indices:
        c = Pi @ me.vertices[me.loops[li].vertex_index].co; uvl.data[li].uv = (c.x / .12 + .5, c.y / .07 + .5)
add("suit", rbox("qr_tab", frame_at(TOR, .50, -.55, .036), (.05, .07, .012), "web", .006), "trunk")
add("suit", rbox("qr_ring", frame_at(TOR, .46, -.55, .046), (.03, .03, .01), "metal", .006), "trunk")
# drag handle at the upper back
dh = frame_at(TOR, TL - .10, math.pi, .02); add("suit", rbox("drag_handle", dh, (.16, .04, .03), "web", .012), "trunk")
# -- high blast collar (rigid on the trunk), lower at the chin, tall at the back
nk = vpts(BODY, ["Neck"]); nc = Vector((float(nk[:, 0].mean()), float(nk[:, 1].mean()), 0)); nr = float(np.percentile(np.hypot(nk[:, 0] - nc.x, nk[:, 1] - nc.y), 90))
V = []; F = []; NA = 36; NB = 12
for i in range(NA):
    a = TAU * i / NA; d = Vector((math.sin(a), -math.cos(a), 0)); back = (1 - math.cos(a)) / 2
    rc = nr + .072 + .012 * back; zc = 1.505 + .03 * back; hz = .045 + .028 * back; hr = .05
    for j in range(NB):
        b = TAU * j / NB; V.append(nc + d * (rc + hr * math.cos(b)) + Vector((0, 0, zc + hz * math.sin(b))))
for i in range(NA):
    for j in range(NB): F.append((i * NB + j, ((i + 1) % NA) * NB + j, ((i + 1) % NA) * NB + (j + 1) % NB, i * NB + (j + 1) % NB))
add("suit", build("collar", V, F, "pad"), "trunk")
# -- groin flap: rigid at the top, the bottom half shared with the thighs so a raised knee pushes it
yf = min(LEG["Left"].at(.25, 0)[0].y, PEL.at(.05, 0)[0].y) - .012
def flap(u, w):
    z = 1.0 - u * .40; hw = .20 - .07 * u; x = (w * 2 - 1) * hw
    y = yf - .03 + .045 * (w * 2 - 1) ** 2 - .02 * (1 - u)
    return Vector((x, y, z)), Vector((0, -1, 0))
add("suit", slab("groin_flap", flap, 12, 10, .028, "plate"), "flap")
add("suit", rbox("flap_strap", Matrix.Translation((0, yf - .062, .985)) @ Matrix.Rotation(math.pi / 2, 4, "X"), (.30, .03, .008), "web", .003), "trunk")
# -- arms: big quilted shoulder pads, elbow cops, velcro flag patch, wrist straps
for side, out in (("Left", -math.pi / 2), ("Right", math.pi / 2)):
    A = ARM[side]; L = A.len; ek = .06 + (rig.matrix_world @ rig.data.bones[side + "ForeArm"].head_local - rig.matrix_world @ rig.data.bones[side + "Arm"].head_local).length
    add("suit", panel(side + "_pauldron", A, .0, .17, out - 1.45, out + 1.45, .004, .03, "plate", ns=10, na=14, round_=.25))
    add("suit", panel(side + "_pauldron2", A, .15, .22, out - 1.2, out + 1.2, .004, .022, "plate", ns=4, na=12, round_=.3))
    add("suit", rbox(side + "_flag", frame_at(A, .26, out, .012), (.07, .05, .004), "velcro", .002, 1))
    add("suit", panel(side + "_elbow", A, ek - .07, ek + .07, math.pi - 1.1, math.pi + 1.1, .004, .03, "plate", ns=8, na=10, round_=.3))
    add("suit", band(side + "_wrist", A, L - .07, .03, .0, .007, "web"))
    add("suit", rbox(side + "_wbuckle", frame_at(A, L - .055, out, .012), (.03, .035, .012), "rubber", .004, 1))
# -- legs: thigh blast panels, side cargo pocket, knee cops, shin guards, ankle straps
for side, out in (("Left", -math.pi / 2), ("Right", math.pi / 2)):
    G = LEG[side]; L = G.len; kn = .02 + (rig.matrix_world @ rig.data.bones[side + "Leg"].head_local - rig.matrix_world @ rig.data.bones[side + "UpLeg"].head_local).length
    add("suit", panel(side + "_thigh", G, .10, kn - .08, -1.25, 1.25, .004, .03, "plate", ns=12, na=12))
    add("suit", rbox(side + "_cargo", frame_at(G, .24, out, .01), (.13, .17, .05), "cloth", .012))
    add("suit", rbox(side + "_cargo_flap", frame_at(G, .30, out, .055), (.135, .06, .01), "velcro", .004, 1))
    add("suit", panel(side + "_knee", G, kn - .09, kn + .09, -1.15, 1.15, .006, .042, "plate", ns=10, na=10, round_=.3))
    add("suit", panel(side + "_shin", G, kn + .10, L - .12, -1.0, 1.0, .004, .026, "plate", ns=12, na=10))
    add("suit", band(side + "_kstrap", G, kn - .02, .03, .0, .006, "web", out - 1.8, out + 1.8, 18))
    add("suit", band(side + "_astrap", G, L - .09, .03, .0, .007, "web"))
    add("suit", rbox(side + "_abuckle", frame_at(G, L - .075, out, .012), (.035, .04, .012), "rubber", .004, 1))
# -- cobra: bold yellow lines (built always, joined only into the cobra export)
YW = .032
for sgn in (1, -1):
    add("y_suit", stripe(f"y_chest{sgn}", TOR, .06, TL - .02, sgn * 1.12, YW, .009), "trunk")
    add("y_suit", stripe(f"y_back{sgn}", TOR, .10, TL - .06, math.pi + sgn * .72, YW, .009), "trunk")
    add("y_suit", stripe(f"y_chev{sgn}", TOR, .30, .44, (lambda u, sgn=sgn: sgn * (.12 + .55 * u)), YW, .042), "trunk")
for side, out in (("Left", -math.pi / 2), ("Right", math.pi / 2)):
    add("y_suit", stripe("y_arm" + side, ARM[side], .2, ARM[side].len - .1, out, YW, .009))
    add("y_suit", band("y_fore" + side, ARM[side], ARM[side].len - .14, .03, .009, .003, "yellow"))
    add("y_suit", stripe("y_leg" + side, LEG[side], .06, LEG[side].len - .12, out, YW + .006, .009))
    add("y_suit", band("y_shin" + side, LEG[side], LEG[side].len - .16, .03, .03, .003, "yellow", -1.05, 1.05, 12))
print("SUIT built", len(PARTS["suit"]), "parts")

# ================= BLAST HELMET (a6h): big round shell, flat smoked visor in a rubber gasket, chin guard, fan housing =================
hd = np.concatenate([vpts(BODY, ["Head"], .6), np.array([(GL.matrix_world @ v.co)[:] for v in GL.data.vertices])])
hmin, hmax = hd.min(0), hd.max(0); hcen = (hmin + hmax) / 2
HX, HY = (hmax[0] - hmin[0]) / 2 + .06, (hmax[1] - hmin[1]) / 2 + .065; HZ0 = hmin[2] - .015; HTOP = hmax[2] + .05
HZC = hcen[2] + .005; HAZ = HTOP - HZC
class EShell(Shell):
    def __init__(s, segs=40, rings=26):
        s.C = []; s.segs = segs; zs = [HZ0 + (HTOP - .006 - HZ0) * (math.sin(k / (rings - 1) * math.pi / 2) ** .8 if False else k / (rings - 1)) for k in range(rings)]
        s.C = [Vector((hcen[0], hcen[1] + .004, z)) for z in zs]; s.len = zs[-1] - zs[0]; s.step = s.len / (rings - 1)
        s.T = [Vector((0, 0, 1))] * rings; s.N = [Vector((0, -1, 0))] * rings; s.B = [Vector((1, 0, 0))] * rings
        R = np.zeros((rings, segs))
        for i, z in enumerate(zs):
            k = math.sqrt(max(1e-4, 1 - ((z - HZC) / HAZ) ** 2)) if z > HZC else 1 - .10 * ((HZC - z) / (HZC - HZ0)) ** 2
            for j in range(segs):
                a = TAU * j / segs; r = k / math.sqrt((math.sin(a) / HX) ** 2 + (math.cos(a) / HY) ** 2)
                if math.cos(a) > .3 and z < HZC + .07: r = min(r, HY * .93 * k ** .3 / math.cos(a) ** .6)   # flattened face for the visor
                R[i, j] = r
        s.R = s.R0 = R
H = EShell(); HL = H.len
add("helm", H.mesh("helmet_shell", "paint"), "Head")
zr = lambda z: z - HZ0
eye = float(np.median(np.array([(GL.matrix_world @ v.co)[:] for v in GL.data.vertices])[:, 2]))
add("helm", panel("visor_gasket", H, zr(HZ0 + .02), zr(eye + .075), -1.08, 1.08, .0, .016, "rubber", ns=10, na=16, round_=.12), "Head")
add("helm", panel("visor", H, zr(HZ0 + .032), zr(eye + .062), -.98, .98, .014, .008, "visor", ns=10, na=16, round_=.08), "Head")
for sgn in (1, -1):   # visor hinge screws + ear comms housings + cable
    add("helm", cyl(f"screw{sgn}", H.at(zr(eye + .02), sgn * 1.12)[0], H.at(zr(eye + .02), sgn * 1.12)[0] + H.normal(zr(eye + .02), sgn * 1.12) * .02, .012, "metal", 10), "Head")
    ep = H.at(zr(hcen[2] - .01), sgn * math.pi / 2)[0]; en = H.normal(zr(hcen[2] - .01), sgn * math.pi / 2)
    add("helm", cyl(f"ear{sgn}", ep - en * .01, ep + en * .03, .055, "paint", 18, .048), "Head")
    add("helm", cyl(f"earcap{sgn}", ep + en * .03, ep + en * .038, .036, "rubber", 14), "Head")
    add("helm", rbox(f"vent{sgn}", frame_at(H, zr(HZC + .06), sgn * 1.9, .004), (.06, .018, .008), "rubber", .004, 1), "Head")
add("helm", rbox("lamp", frame_at(H, zr(eye + .115), 0, .0), (.07, .035, .03), "rubber", .008), "Head")
add("helm", rbox("lamp_lens", frame_at(H, zr(eye + .115), 0, .0) @ Matrix.Translation((0, 0, .03)) @ Matrix.Rotation(-math.pi / 2, 4, "X") @ Matrix.Translation((0, .0, -.0)), (.05, .004, .018), "metal", .002, 1), "Head")
add("helm", rbox("fan_housing", frame_at(H, zr(HZC - .01), math.pi, -.004), (.13, .09, .045), "rubber", .015), "Head")
for k in range(4):
    add("helm", rbox(f"fan_slot{k}", frame_at(H, zr(HZC - .035 + k * .017), math.pi, .038), (.09, .006, .006), "metal", .002, 1), "Head")
add("helm", rbox("chin_vent", frame_at(H, zr(HZ0 + .012), 0, .012), (.09, .012, .012), "rubber", .004, 1), "Head")
add("y_helm", stripe("y_crest", H, zr(HZC + .02), HL - .03, math.pi, .036, .004, ns=14), "Head")
for sgn in (1, -1):
    add("y_helm", stripe(f"y_side{sgn}", H, zr(HZ0 + .03), HL - .05, sgn * 2.0, .03, .004, ns=16), "Head")
    add("y_helm", stripe(f"y_brow{sgn}", H, zr(eye + .09), zr(eye + .092), sgn * 1.2, .05, .005, ns=1), "Head")
add("y_helm", panel("y_gasket", H, zr(eye + .072), zr(eye + .088), -1.1, 1.1, .0, .018, "yellow", ns=2, na=16, round_=.05), "Head")
print("HELMET built", HX, HY, HZ0, HTOP)

# ================= BIG FRAME PACK (bag): rigid on Spine2 =================
def suit_bvh():
    V = []; F = []
    for o in PARTS["suit"]:
        b = len(V); V += [o.matrix_world @ v.co for v in o.data.vertices]; F += [[b + i for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(V, F)
SB = suit_bvh()
def back_y(z):
    hit = SB.ray_cast(Vector((0, 1.0, z)), Vector((0, -1, 0)), 2); return hit[0].y if hit[0] else .2
yb0, yb1 = back_y(1.02), back_y(1.42); zb0, zb1 = .93, 1.60
tilt = math.atan2(yb1 - yb0, 1.42 - 1.02)      # pack leans with the back
BM = Matrix.Translation((0, max(yb0, yb1) + .02, zb0)) @ Matrix.Rotation(-tilt, 4, "X") @ Matrix.Rotation(math.pi, 4, "Z") @ Matrix.Rotation(math.pi / 2, 4, "X")
# BM local: x = -x world, y = up, z = out (behind him, +y world)
def B(m=Matrix()): return BM @ m
T_ = Matrix.Translation
add("bag", rbox("pack_pad", B(T_((0, .10, 0))), (.32, .46, .03), "bagweb", .012), "Spine2")
add("bag", rbox("pack_main", B(T_((0, .06, .03))), (.40, .55, .23), "bag", .06, 3), "Spine2")
add("bag", rbox("pack_lid", B(T_((0, .58, .02)) @ Matrix.Rotation(-.08, 4, "X")), (.41, .10, .27), "bag", .045, 3), "Spine2")
add("bag", rbox("pocket", B(T_((0, .12, .25))), (.30, .30, .075), "bag", .03, 2), "Spine2")
add("bag", rbox("pocket_flap", B(T_((0, .37, .27)) @ Matrix.Rotation(.12, 4, "X")), (.31, .09, .05), "bag", .02, 2), "Spine2")
for r in range(3):
    add("bag", rbox(f"pmolle{r}", B(T_((0, .16 + r * .055, .323))), (.28, .025, .004), "bagweb", .002, 1), "Spine2")
    for t in range(6): add("bag", rbox(f"ptack{r}{t}", B(T_((-.125 + t * .05, .16 + r * .055, .326))), (.006, .03, .004), "bagweb", .001, 1), "Spine2")
for sx in (-1, 1):
    add("bag", cyl(f"rail{sx}", BM @ Vector((sx * .175, -.04, .0)), BM @ Vector((sx * .17, .70, -.005)), .011, "metal", 8), "Spine2")
    add("bag", rbox(f"side_pouch{sx}", B(T_((sx * .225, .05, .05)) @ Matrix.Rotation(sx * math.pi / 2, 4, "Y") @ T_((0, 0, -.02))), (.17, .24, .08), "bag", .025, 2), "Spine2")
    add("bag", rbox(f"side_flap{sx}", B(T_((sx * .265, .175, .05)) @ Matrix.Rotation(sx * math.pi / 2, 4, "Y") @ T_((0, 0, -.01))), (.175, .06, .02), "bag", .01, 1), "Spine2")
    for k in (0, 1): add("bag", rbox(f"comp{sx}{k}", B(T_((sx * .205, .30 + k * .14, .02)) @ Matrix.Rotation(sx * math.pi / 2, 4, "Y")), (.25, .03, .006), "bagweb", .002, 1), "Spine2")
    add("bag", rbox(f"lidstrap{sx}", B(T_((sx * .10, .48, .27))), (.035, .18, .006), "bagweb", .002, 1), "Spine2")
    add("bag", rbox(f"lidbuckle{sx}", B(T_((sx * .10, .40, .277))), (.045, .035, .012), "rubber", .004, 1), "Spine2")
    add("bag", rbox(f"hipwing{sx}", B(T_((sx * .22, -.02, -.06)) @ Matrix.Rotation(sx * -.5, 4, "Y")), (.14, .09, .04), "bagweb", .015, 2), "Spine2")
add("bag", cyl("crossbar_top", BM @ Vector((-.17, .70, -.005)), BM @ Vector((.17, .70, -.005)), .01, "metal", 8), "Spine2")
add("bag", cyl("crossbar_bot", BM @ Vector((-.175, -.04, 0)), BM @ Vector((.175, -.04, 0)), .01, "metal", 8), "Spine2")
add("bag", cyl("bedroll", BM @ Vector((-.22, -.08, .13)), BM @ Vector((.22, -.08, .13)), .075, "bagweb", 16), "Spine2")
for sx in (-.12, .12): add("bag", cyl(f"rollstrap{sx}", BM @ Vector((sx - .015, -.08, .13)), BM @ Vector((sx + .015, -.08, .13)), .079, "bag", 16), "Spine2")
add("bag", cyl("handle", BM @ Vector((-.05, .66, .03)), BM @ Vector((.05, .66, .03)), .01, "bagweb", 6), "Spine2")
# shoulder straps: over the suit, pushed out of it, down to the chest; sternum strap with buckle
def strap(name, pts, w=.065, t=.014, slot="bagweb"):
    P, _ = resample(pts, .03); V = []; F = []; n = len(P)
    for i in range(n):
        tg = (P[min(n - 1, i + 1)] - P[max(0, i - 1)]).normalized()
        hit = SB.find_nearest(P[i]); nrm = (P[i] - hit[0]).normalized() if hit[0] else Vector((0, 0, 1))
        p = hit[0] + nrm * .012 if hit[0] and (P[i] - hit[0]).length < .03 else P[i]
        sd = tg.cross(nrm).normalized()
        for a, b in ((-1, 0), (1, 0), (1, 1), (-1, 1)): V.append(p + sd * a * w / 2 + nrm * b * t)
    for i in range(n - 1):
        for k in range(4): F.append((i * 4 + k, i * 4 + (k + 1) % 4, (i + 1) * 4 + (k + 1) % 4, (i + 1) * 4 + k))
    o = build(name, V, F, slot); return o
def surf_pt(x, z, front):
    hit = SB.ray_cast(Vector((x, -1 if front else 1, z)), Vector((0, 1 if front else -1, 0)), 2); return hit[0]
for sx in (-1, 1):
    path = [BM @ Vector((sx * .12, .52, -.01))]
    for x, z, f in ((.15, 1.52, 0), (.17, 1.585, None), (.16, 1.50, 1), (.15, 1.38, 1), (.14, 1.24, 1)):
        if f is None:
            top = SB.ray_cast(Vector((sx * x, cy, 2.2)), Vector((0, 0, -1)), 2)[0]; path.append(top + Vector((0, 0, .01)))
        else:
            p = surf_pt(sx * x, z, f); path.append(p + Vector((0, -.012 if f else .012, 0)))
    add("bag", strap(f"shoulder_strap{sx}", path), "Spine2")
    end = path[-1]; add("bag", rbox(f"strap_ladder{sx}", T_(end + Vector((0, -.012, .04))) @ Matrix.Rotation(math.pi / 2, 4, "X"), (.05, .04, .01), "rubber", .003, 1), "Spine2")
zs_ = 1.34; pl, pr = surf_pt(-.15, zs_, 1), surf_pt(.15, zs_, 1); yy = min(pl.y, pr.y) - .03
add("bag", cyl("sternum", Vector((-.15, yy, zs_)), Vector((.15, yy, zs_)), .012, "bagweb", 8), "Spine2")
add("bag", rbox("sternum_buckle", T_((0, yy - .006, zs_)) @ Matrix.Rotation(math.pi / 2, 4, "X"), (.06, .035, .014), "rubber", .005, 1), "Spine2")
# cobra lines on the pack
for sx in (-1, 1):
    add("y_bag", rbox(f"y_edge{sx}", B(T_((sx * .16, .06, .262))), (.03, .5, .006), "yellow", .002, 1), "Spine2")
    add("y_bag", rbox(f"y_lid{sx}", B(T_((sx * .13, .61, .29))), (.03, .1, .006), "yellow", .002, 1), "Spine2")
add("y_bag", rbox("y_pocket", B(T_((0, .30, .328))), (.30, .03, .006), "yellow", .002, 1), "Spine2")
add("y_bag", rbox("y_lidband", B(T_((0, .555, .285))), (.40, .03, .006), "yellow", .002, 1), "Spine2")
print("BAG built", len(PARTS["bag"]), "tilt", round(math.degrees(tilt), 1), "yb", round(yb0, 3), round(yb1, 3))
# ================= PROOF RIG =================
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.cycles.use_denoising = True
sc.render.resolution_x = 656; sc.render.resolution_y = 900
wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes["Background"].inputs[0].default_value = (.8, .8, .82, 1); wd.node_tree.nodes["Background"].inputs[1].default_value = .35
for loc, e in (((2.2, -3, 3.2), 700), ((-2.5, 2.5, 2.6), 500), ((-3, -2, 1.2), 250), ((3, 2.2, 1.6), 300)):
    bpy.ops.object.light_add(type="AREA", location=loc); Lt = bpy.context.object; Lt.data.energy = e; Lt.data.size = 2.5
    Lt.rotation_euler = (Vector((0, 0, 1.1)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
bpy.ops.mesh.primitive_plane_add(size=8); bpy.context.object.data.materials.append(bpy.data.materials.new("floor"))
def cam(loc, tgt, lens=45):
    c = bpy.data.objects.get("PCam")
    if not c: bpy.ops.object.camera_add(); c = bpy.context.object; c.name = "PCam"
    c.location = loc; c.data.lens = lens; c.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.camera = c
def shot(path, loc, tgt=(0, 0, 1.0), lens=45):
    cam(loc, tgt, lens); sc.render.filepath = path; bpy.ops.render.render(write_still=True)
if "stage1" in ARGS:
    T = make_textures("base"); set_variant_images(T)
    shot(OUT + "/s1_front.png", (1.4, -3.4, 1.4)); shot(OUT + "/s1_back.png", (-1.2, 3.4, 1.4)); shot(OUT + "/s1_head.png", (.6, -1.2, 1.7), (0, 0, 1.62), 50); shot(OUT + "/s1_side.png", (3.4, -.2, 1.3)); sys.exit(0)

# ================= FIT (push out of him), SKIN, JOIN =================
dg = bpy.context.evaluated_depsgraph_get()
BV = [BVHTree.FromObject(o, dg) for o in (BODY, JK, SHOES)]
def push_out(o, margin=.012):
    n = 0
    for v in o.data.vertices:
        for bvh in BV:
            p, nrm, _, dist = bvh.find_nearest(v.co)
            if p is None or dist > .2: continue
            sd = (v.co - p).dot(nrm)
            if sd < margin: v.co = p + nrm * margin + (v.co - p - nrm * sd); n += 1
    return n
def act(o):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
RTRUNK = ("Hips", "Spine", "Spine1", "Spine2", "Neck")
BW_CO = []; BW_P = []; BW = []
for _o in (BODY, JK, SHOES):
    _nm = {g.index: g.name for g in _o.vertex_groups}; _b = len(BW_CO)
    BW_CO += [_o.matrix_world @ v.co for v in _o.data.vertices]
    BW += [{_nm[g.group]: g.weight for g in v.groups if g.weight > .001} for v in _o.data.vertices]
    _keep = {i for i, v in enumerate(_o.data.vertices) if v.groups}
    BW_P += [[_b + i for i in p.vertices] for p in _o.data.polygons if all(i in _keep for i in p.vertices)]
BW_BV = BVHTree.FromPolygons(BW_CO, BW_P)
def transfer_w(o):
    acc_g = {}; Wm = o.matrix_world
    for v in o.data.vertices:
        p, n, fi, d = BW_BV.find_nearest(Wm @ v.co)
        if fi is None: continue
        ws = {}; tot = 0
        for vi in BW_P[fi]:
            k = 1 / max(.002, (BW_CO[vi] - p).length); tot += k
            for name, w in BW[vi].items(): ws[name] = ws.get(name, 0) + w * k
        for name, w in ws.items():
            if w / tot < .01: continue
            g = acc_g.get(name) or o.vertex_groups.get(name) or o.vertex_groups.new(name=name); acc_g[name] = g
            g.add([v.index], w / tot, "REPLACE")
def skin(o):
    mode = o.get("mode", "cloth"); o.vertex_groups.clear(); nv = len(o.data.vertices)
    if mode in ("cloth", "trunk", "flap"):
        transfer_w(o)
    if mode == "trunk":
        idx = {g.index: g.name for g in o.vertex_groups}
        for v in o.data.vertices:
            ws = {idx[g.group]: g.weight for g in v.groups}; t = sum(w for k, w in ws.items() if k in RTRUNK)
            for k, w in ws.items():
                if k not in RTRUNK: o.vertex_groups[k].remove([v.index])
                elif t > 0: o.vertex_groups[k].add([v.index], w / t, "REPLACE")
            if t == 0: (o.vertex_groups.get("Spine2") or o.vertex_groups.new(name="Spine2")).add([v.index], 1.0, "REPLACE")
    elif mode == "flap":
        o.vertex_groups.clear(); g = {k: o.vertex_groups.new(name=k) for k in ("Hips", "LeftUpLeg", "RightUpLeg")}
        for v in o.data.vertices:
            u = min(1, max(0, (1.0 - v.co.z) / .40)); sv = .7 * u ** 1.4; wl = min(1, max(0, .5 + v.co.x / .12))
            g["Hips"].add([v.index], 1 - sv, "REPLACE"); g["LeftUpLeg"].add([v.index], sv * wl, "REPLACE"); g["RightUpLeg"].add([v.index], sv * (1 - wl), "REPLACE")
    elif mode in ("Head", "Spine2"):
        o.vertex_groups.new(name=mode).add(list(range(nv)), 1.0, "REPLACE")
    act(o)
    if mode in ("cloth", "trunk", "flap"):
        bpy.ops.object.vertex_group_clean(group_select_mode="ALL", limit=.01)
        bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
        bpy.ops.object.vertex_group_normalize_all(lock_active=False)
for o in PARTS["suit"] + PARTS["y_suit"]:
    if o.get("mode", "cloth") != "flap": push_out(o, .012 if o.get("mode") != "trunk" else .02)
for grp in PARTS.values():
    for o in grp: skin(o)
def join(objs, name):
    act(objs[0])
    for x in objs: x.select_set(True)
    bpy.ops.object.join(); J = bpy.context.view_layer.objects.active; J.name = name; J.data.name = name
    bm = bmesh.new(); bm.from_mesh(J.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0002); bm.to_mesh(J.data); bm.free()
    J.parent = rig; J.matrix_parent_inverse = rig.matrix_world.inverted()
    J.modifiers.new("skin", "ARMATURE").object = rig; return J
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
PIECE = {"a6h": join(PARTS["helm"], "a6h"), "a6-Spine2": join(PARTS["suit"], "a6-Spine2"), "bag": join(PARTS["bag"], "bag")}
YP = {"a6h": join(PARTS["y_helm"], "y_a6h"), "a6-Spine2": join(PARTS["y_suit"], "y_suit"), "bag": join(PARTS["y_bag"], "y_bag")}
for k, o in PIECE.items():
    t = tris(o) + tris(YP[k])
    if t > 25000:
        act(o); md = o.modifiers.new("dec", "DECIMATE"); md.ratio = (24500 - tris(YP[k])) / tris(o); bpy.ops.object.modifier_move_to_index(modifier="dec", index=0); bpy.ops.object.modifier_apply(modifier="dec")
    print("TRIS", k, tris(o), "+cobra", tris(YP[k]))
for y in YP.values(): y.hide_render = True
# ================= PROOF RIG =================
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.cycles.use_denoising = True
sc.render.resolution_x = 656; sc.render.resolution_y = 900
wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes["Background"].inputs[0].default_value = (.8, .8, .82, 1); wd.node_tree.nodes["Background"].inputs[1].default_value = .35
for loc, e in (((2.2, -3, 3.2), 700), ((-2.5, 2.5, 2.6), 500), ((-3, -2, 1.2), 250), ((3, 2.2, 1.6), 300)):
    bpy.ops.object.light_add(type="AREA", location=loc); Lt = bpy.context.object; Lt.data.energy = e; Lt.data.size = 2.5
    Lt.rotation_euler = (Vector((0, 0, 1.1)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
bpy.ops.mesh.primitive_plane_add(size=8); bpy.context.object.data.materials.append(bpy.data.materials.new("floor"))
def cam(loc, tgt, lens=45):
    c = bpy.data.objects.get("PCam")
    if not c: bpy.ops.object.camera_add(); c = bpy.context.object; c.name = "PCam"
    c.location = loc; c.data.lens = lens; c.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.camera = c
def shot(path, loc, tgt=(0, 0, 1.0), lens=45):
    cam(loc, tgt, lens); sc.render.filepath = path; bpy.ops.render.render(write_still=True)
def export(o, path):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    o.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format="GLB", export_skins=True, export_animations=False, export_apply=True,
                              export_yup=True, export_image_format="JPEG", export_jpeg_quality=88, export_morph=False)
def aim(name, d):
    bpy.context.view_layer.update(); pb = rig.pose.bones[name]; M = pb.matrix.copy()
    q = Vector(M.col[1][:3]).normalized().rotation_difference(Vector(d).normalized())
    NM = (q.to_matrix() @ M.to_3x3()).to_4x4(); NM.translation = M.translation; pb.matrix = NM; bpy.context.view_layer.update()
def rest():
    for pb in rig.pose.bones: pb.matrix_basis = Matrix()
    bpy.context.view_layer.update()
def extreme():
    rest(); aim("Spine1", (0, -.12, 1))
    aim("LeftArm", (.12, -1, -.02)); aim("LeftForeArm", (-.45, -1, .08)); aim("RightArm", (-.15, -1, -.05)); aim("RightForeArm", (.35, -1, .1))
    aim("RightUpLeg", (0, -.94, -.34)); aim("RightLeg", (0, .15, -1)); aim("LeftUpLeg", (.05, -.25, -1)); aim("LeftLeg", (.08, .3, -1))
PROOF = "noproof" not in ARGS; sc.view_settings.exposure = -0.5
for v in ("base", "steel", "cobra"):
    T = make_textures(v); set_variant_images(T)
    if v == "cobra":
        for k in PIECE:
            YP[k].hide_render = False; act(PIECE[k]); YP[k].select_set(True); bpy.ops.object.join()
    for k, o in PIECE.items(): export(o, f"{OUT}/{k}_{v}.glb")
    if PROOF:
        rest(); shot(f"{OUT}/p_{v}_front.png", (1.5, -3.4, 1.35))
        if v == "base":
            shot(f"{OUT}/p_base_back.png", (-1.4, 3.3, 1.35)); shot(f"{OUT}/p_base_side.png", (3.5, -.3, 1.3)); shot(f"{OUT}/p_base_head.png", (.7, -1.3, 1.72), (0, 0, 1.6), 50)
            extreme(); shot(f"{OUT}/p_base_pose.png", (1.9, -2.8, 1.3)); shot(f"{OUT}/p_base_pose_side.png", (3.4, .4, 1.2)); shot(f"{OUT}/p_base_pose_back.png", (-1.8, 2.9, 1.3)); rest()
print("DONE")
