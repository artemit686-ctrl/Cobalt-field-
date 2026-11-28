# Shared kit for the hand-built firearms: prisms from profiles, lathes, bevels with worn-edge material, booleans,
# box UVs, procedural normal/roughness pictures, finishing, export and a proof render. Units: mm while building.
import bpy, bmesh, math, numpy as np
from mathutils import Vector, Matrix
D2R = math.pi / 180

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def T(x, y, z): return Matrix.Translation((x, y, z))
def R(axis, deg): return Matrix.Rotation(deg * D2R, 4, axis)
def S(x, y, z):
    m = Matrix.Identity(4); m[0][0], m[1][1], m[2][2] = x, y, z; return m

def _link(name, me):
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

def from_bm(name, bm, mats, M=None):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = _link(name, me)
    for m in (mats if isinstance(mats, (list, tuple)) else [mats]):
        if m is not None: me.materials.append(m)
    if M is not None: me.transform(M)
    return o

def _P(axis, p, a):
    return {'x': (a, p[0], p[1]), 'y': (p[0], a, p[1]), 'z': (p[0], p[1], a)}[axis]

def prism(name, pts, axis, a0, a1, mats, M=None):
    """pts: 2D polygon in the plane across `axis` (x: (y,z), y: (x,z), z: (x,y)); extruded a0..a1."""
    clean = []
    for p in pts:
        if not clean or (abs(p[0] - clean[-1][0]) + abs(p[1] - clean[-1][1])) > 1e-4: clean.append(p)
    if (abs(clean[0][0] - clean[-1][0]) + abs(clean[0][1] - clean[-1][1])) < 1e-4: clean.pop()
    bm = bmesh.new()
    v0 = [bm.verts.new(_P(axis, p, a0)) for p in clean]; v1 = [bm.verts.new(_P(axis, p, a1)) for p in clean]
    n = len(clean)
    bm.faces.new(v0); bm.faces.new(v1[::-1])
    for i in range(n):
        j = (i + 1) % n; bm.faces.new((v0[i], v1[i], v1[j], v0[j]))
    return from_bm(name, bm, mats, M)

def box(name, x0, x1, y0, y1, z0, z1, mats, M=None):
    return prism(name, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], 'z', z0, z1, mats, M)

def arc(cx, cy, r, a0, a1, n):
    return [(cx + r * math.cos(a * D2R), cy + r * math.sin(a * D2R)) for a in np.linspace(a0, a1, n)]

def rrect(x0, y0, x1, y1, r, n=5):
    if r <= 0: return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    return (arc(x1 - r, y0 + r, r, -90, 0, n) + arc(x1 - r, y1 - r, r, 0, 90, n)
            + arc(x0 + r, y1 - r, r, 90, 180, n) + arc(x0 + r, y0 + r, r, 180, 270, n))

def circle(cx, cy, r, n=16): return arc(cx, cy, r, 0, 360 - 360 / n, n)

def star(cx, cy, ro, ri, up=90):
    return [(cx + (ro if k % 2 == 0 else ri) * math.cos((up + 36 * k) * D2R),
             cy + (ro if k % 2 == 0 else ri) * math.sin((up + 36 * k) * D2R)) for k in range(10)]

def _ax(axis, u, v, h):
    return {'y': (u, h, v), 'x': (h, u, v), 'z': (u, v, h)}[axis]

def lathe(name, prof, segs, mats, M=None, axis='y', mi=None, closed=False):
    """prof: [(r, h)] along `axis`; r=0 is a pole. mi: material index per band. closed: last ring joins first (torus)."""
    bm = bmesh.new(); rings = []
    ts = np.linspace(0, 2 * math.pi, segs, endpoint=False)
    for r, h in prof:
        if r <= 1e-6: rings.append([bm.verts.new(_ax(axis, 0, 0, h))])
        else: rings.append([bm.verts.new(_ax(axis, r * math.cos(t), r * math.sin(t), h)) for t in ts])
    pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else [])
    for k, (A, B) in enumerate(pairs):
        idx = mi[k] if mi else 0
        if len(A) == 1 and len(B) == 1: continue
        fs = []
        if len(A) == 1: fs = [bm.faces.new((A[0], B[(i + 1) % segs], B[i])) for i in range(segs)]
        elif len(B) == 1: fs = [bm.faces.new((A[i], A[(i + 1) % segs], B[0])) for i in range(segs)]
        else: fs = [bm.faces.new((A[i], A[(i + 1) % segs], B[(i + 1) % segs], B[i])) for i in range(segs)]
        for f in fs: f.material_index = idx
    if not closed:
        if len(rings[0]) > 1: bm.faces.new(rings[0]).material_index = mi[0] if mi else 0
        if len(rings[-1]) > 1: bm.faces.new(rings[-1]).material_index = mi[-1] if mi else 0
    return from_bm(name, bm, mats, M)

def apply(o):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    old = o.data; o.modifiers.clear(); o.data = me; bpy.data.meshes.remove(old)
    return o

def bevel(o, w, seg=2, angle=30, worn=None):
    md = o.modifiers.new("bv", 'BEVEL'); md.width = w; md.segments = seg
    md.limit_method = 'ANGLE'; md.angle_limit = angle * D2R; md.use_clamp_overlap = True
    if worn is not None: md.material = worn
    return apply(o)

def boolean(o, cutters, op='DIFFERENCE', transfer=False):
    cs = cutters if isinstance(cutters, (list, tuple)) else [cutters]
    if not cs: return o
    c = join(cs, "cut") if len(cs) > 1 else cs[0]
    md = o.modifiers.new("b", 'BOOLEAN'); md.operation = op; md.object = c; md.solver = 'EXACT'; md.use_self = True
    if transfer: md.material_mode = 'TRANSFER'
    apply(o); bpy.data.objects.remove(c)
    return o

def join(objs, name=None):
    objs = [o for o in objs if o is not None]
    if len(objs) == 1: return objs[0]
    with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs, selected_objects=objs):
        bpy.ops.object.join()
    if name: objs[0].name = name
    return objs[0]

def mirror_x(o, name=None):
    me = o.data.copy(); me.transform(S(-1, 1, 1)); me.flip_normals()
    return _link(name or o.name + "_L", me)

def copy(o, M=None, name=None):
    me = o.data.copy()
    if M is not None: me.transform(M)
    return _link(name or o.name + "_c", me)

def text_mesh(body, size, extrude, M=None):
    cu = bpy.data.curves.new("t", 'FONT'); cu.body = body; cu.size = size; cu.extrude = extrude
    o = bpy.data.objects.new("t", cu); bpy.context.scene.collection.objects.link(o)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    if M is not None: me.transform(M)
    t = _link("text", me)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bm.to_mesh(me); bm.free()
    return t

# ---------- pictures ----------
def _fftnoise(n, sigma, seed):
    rng = np.random.default_rng(seed); w = rng.standard_normal((n, n))
    f = np.fft.fftfreq(n); k2 = f[:, None] ** 2 + f[None, :] ** 2
    out = np.real(np.fft.ifft2(np.fft.fft2(w) * np.exp(-2 * (math.pi * sigma) ** 2 * k2)))
    return (out - out.mean()) / (out.std() + 1e-9)

def image(name, arr, noncolor=True):
    h, w = arr.shape[:2]; img = bpy.data.images.new(name, w, h, alpha=False)
    px = np.ones((h, w, 4), np.float32); px[..., :3] = arr if arr.ndim == 3 else arr[..., None]
    img.pixels.foreach_set(px.ravel()); img.file_format = 'PNG'; img.pack()
    if noncolor: img.colorspace_settings.name = 'Non-Color'
    return img

def normal_from_height(h, strength):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5 * strength
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5 * strength
    n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n * 0.5 + 0.5

def checker_normal(k=15, n=512, strength=8):
    u = (np.arange(n) + 0.5) / n; U, V = np.meshgrid(u, u)
    a = np.mod((U + V) * k, 1); b = np.mod((U - V) * k, 1)
    h = 1 - np.maximum(np.abs(2 * a - 1), np.abs(2 * b - 1))
    h = np.minimum(h, 0.8)                      # flat-topped diamonds like cut checkering
    return image("checker_n", normal_from_height(h, strength))

def stipple_normal(n=512, sigma=5, strength=5, seed=3):
    h = _fftnoise(n, sigma, seed); h = np.tanh(h * 1.4)
    return image("stipple_n", normal_from_height(h, strength))

def rough_map(base, amp, name, n=256, sigma=18, seed=1):
    h = _fftnoise(n, sigma, seed) * 0.6 + _fftnoise(n, 3, seed + 7) * 0.4
    return image(name, np.clip(base + amp * h, 0.05, 1))

def material(name, color, metal, rough, normal=None, nstr=1.0, rimg=None):
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    if rimg is not None:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = rimg; nt.links.new(t.outputs["Color"], b.inputs["Roughness"])
    if normal is not None:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = normal
        nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = nstr
        nt.links.new(t.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    return m

# ---------- finishing ----------
def box_uv(o, s=1 / 24.0):
    me = o.data
    uv = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name="UVMap")
    co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    lv = np.zeros(len(me.loops), int); me.loops.foreach_get("vertex_index", lv)
    out = np.zeros((len(me.loops), 2))
    for p in me.polygons:
        n = p.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        a, b = [(1, 2), (0, 2), (0, 1)][ax]
        for li in p.loop_indices:
            v = co[lv[li]]; out[li] = (v[a] * s, v[b] * s)
    uv.data.foreach_set("uv", out.ravel())

def finish(o, angle=34, weld=0.004):
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=weld)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5)
    bm.to_mesh(o.data); bm.free()
    o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=angle * D2R)
    return o

def tris(o):
    o.data.calc_loop_triangles(); return len(o.data.loop_triangles)

def bounds(o):
    co = np.array([list(v.co) for v in o.data.vertices]); return co.min(0), co.max(0)

def export(objs, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_apply=True, export_yup=True)

def proof(objs, out, center, dist=0.42):
    """Three 656-px views (right side, left side, behind the right shoulder) in metres."""
    import os; os.makedirs(os.path.dirname(out), exist_ok=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24
    sc.render.resolution_x = sc.render.resolution_y = 656
    w = bpy.data.worlds.new("w"); sc.world = w
    try: w.use_nodes = True
    except Exception: pass
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (0.42, 0.44, 0.48, 1); bg.inputs[1].default_value = 0.7
    for rot, e in (((0.9, 0.2, 0.6), 3.5), ((-0.6, -0.5, -2.4), 1.5)):
        bpy.ops.object.light_add(type='SUN', rotation=rot); bpy.context.object.data.energy = e
    c = Vector(center); shots = []
    for tag, off in (("right", (dist, 0, 0.02)), ("left", (-dist, 0, 0.02)), ("shoulder", (0.16, -0.33, 0.13))):
        bpy.ops.object.camera_add(location=c + Vector(off)); cam = bpy.context.object
        cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 50
        sc.camera = cam; p = f"{out}_{tag}.png"; sc.render.filepath = p
        bpy.ops.render.render(write_still=True); shots.append(p)
    return shots
