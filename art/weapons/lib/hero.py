# Hero-detail gun kit (metres). Blender: +Y = muzzle (exports glTF -Z), +Z up, +X right; origin = top of the pistol grip.
# Every part is a profile prism / lathe / rod, bevelled; steel bevels take the worn-edge slot (steel_edge) so every edge reads rubbed.
# Slots: steel, steel_dark, steel_edge, polymer, wood, brass, copper, steel_green, hole.
import bpy, bmesh, math, os, json
from mathutils import Vector, Matrix
import numpy as np
D2R = math.pi / 180
bpy.ops.wm.read_factory_settings(use_empty=True)
_M = {}
def mat(name, col, metal, rough):
    if name in _M: return _M[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rough
    _M[name] = m; return m
STEEL = mat("steel", (0.043, 0.043, 0.046), 0.85, 0.47)        # blued/parkerized receiver steel
DARK = mat("steel_dark", (0.026, 0.026, 0.028), 0.75, 0.58)     # phosphate-dark small parts
EDGE = mat("steel_edge", (0.13, 0.128, 0.124), 1.0, 0.33)      # rubbed edges
POLY = mat("polymer", (0.022, 0.022, 0.024), 0.0, 0.66)
WOOD = mat("wood", (0.13, 0.05, 0.034), 0.0, 0.55)              # plum-brown furniture
BRASS = mat("brass", (0.55, 0.37, 0.13), 1.0, 0.34)
COPPER = mat("copper", (0.45, 0.21, 0.1), 0.95, 0.38)
GREEN = mat("steel_green", (0.075, 0.088, 0.05), 0.35, 0.62)
HOLE = mat("hole", (0.006, 0.006, 0.006), 0.0, 0.9)
WORN = {STEEL, DARK}
G = {"body": [], "mag": []}; CUR = ["body"]
def group(g): CUR[0] = g
def T(x, y, z): return Matrix.Translation((x, y, z))
def R(axis, deg): return Matrix.Rotation(deg * D2R, 4, axis)
def Rp(deg, y, z): return T(0, y, z) @ R('X', deg) @ T(0, -y, -z)   # pitch about a point on the YZ plane
def arc(cx, cy, r, a0, a1, n): return [(cx + r * math.cos(a * D2R), cy + r * math.sin(a * D2R)) for a in np.linspace(a0, a1, n)]
def rr(x0, y0, x1, y1, r, n=4):
    if r <= 0: return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    return arc(x1 - r, y0 + r, r, -90, 0, n) + arc(x1 - r, y1 - r, r, 0, 90, n) + arc(x0 + r, y1 - r, r, 90, 180, n) + arc(x0 + r, y0 + r, r, 180, 270, n)
def circ(cx, cy, r, n=16): return arc(cx, cy, r, 0, 360 - 360 / n, n)
def _apply(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    old = o.data; o.modifiers.clear(); o.data = me; bpy.data.meshes.remove(old); return o
def _fin(o, m, bev, seg, angle=32):
    o.data.materials.append(m)
    if bev:
        md = o.modifiers.new("bv", "BEVEL"); md.width = bev; md.segments = seg; md.limit_method = "ANGLE"; md.angle_limit = angle * D2R; md.use_clamp_overlap = True
        if m in WORN: o.data.materials.append(EDGE); md.material = 1
        _apply(o)
    G[CUR[0]].append(o); return o
def _mk(name, bm, M):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if M is not None: me.transform(M)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def _P(axis, p, a): return {'x': (a, p[0], p[1]), 'y': (p[0], a, p[1]), 'z': (p[0], p[1], a)}[axis]
def _prism(name, pts, axis, a0, a1, M):
    cl = []
    for p in pts:
        if not cl or abs(p[0] - cl[-1][0]) + abs(p[1] - cl[-1][1]) > 1e-6: cl.append(p)
    if abs(cl[0][0] - cl[-1][0]) + abs(cl[0][1] - cl[-1][1]) < 1e-6: cl.pop()
    bm = bmesh.new(); v0 = [bm.verts.new(_P(axis, p, a0)) for p in cl]; v1 = [bm.verts.new(_P(axis, p, a1)) for p in cl]; n = len(cl)
    bm.faces.new(v0); bm.faces.new(v1[::-1])
    for i in range(n): j = (i + 1) % n; bm.faces.new((v0[i], v1[i], v1[j], v0[j]))
    return _mk(name, bm, M)
def side(name, pts, w, m, x=0.0, bev=0.001, seg=2, M=None, cuts=(), angle=32):
    """profile (y, z) extruded across X, centred on x"""
    o = _prism(name, pts, 'x', x - w / 2, x + w / 2, M); cut(o, cuts); return _fin(o, m, bev, seg, angle)
def plan(name, pts, z0, z1, m, bev=0.001, seg=2, M=None, cuts=(), angle=32):
    """profile (x, y) extruded up Z"""
    o = _prism(name, pts, 'z', z0, z1, M); cut(o, cuts); return _fin(o, m, bev, seg, angle)
def front(name, pts, y0, y1, m, bev=0.001, seg=2, M=None, cuts=(), angle=32):
    """profile (x, z) extruded along Y"""
    o = _prism(name, pts, 'y', y0, y1, M); cut(o, cuts); return _fin(o, m, bev, seg, angle)
def box(name, c, s, m, bev=0.001, seg=2, M=None, cuts=()):
    x, y, z = c; w, l, h = s
    return side(name, [(y - l / 2, z - h / 2), (y + l / 2, z - h / 2), (y + l / 2, z + h / 2), (y - l / 2, z + h / 2)], w, m, x, bev, seg, M, cuts)
def lathe(name, prof, m, segs=24, c=(0, 0, 0), axis='y', bev=0.0, seg=1, M=None, closed=False, cuts=(), angle=32):
    """prof [(r, h)] along axis through c; r=0 = a pole"""
    bm = bmesh.new(); rings = []; ts = np.linspace(0, 2 * math.pi, segs, endpoint=False)
    def at(u, v, h):
        p = {'y': (u, h, v), 'x': (h, u, v), 'z': (u, v, h)}[axis]; return (p[0] + c[0], p[1] + c[1], p[2] + c[2])
    for r, h in prof:
        rings.append([bm.verts.new(at(0, 0, h))] if r <= 1e-7 else [bm.verts.new(at(r * math.cos(t), r * math.sin(t), h)) for t in ts])
    pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else [])
    for A, B in pairs:
        if len(A) == 1 and len(B) == 1: continue
        if len(A) == 1: [bm.faces.new((A[0], B[(i + 1) % segs], B[i])) for i in range(segs)]
        elif len(B) == 1: [bm.faces.new((A[i], A[(i + 1) % segs], B[0])) for i in range(segs)]
        else: [bm.faces.new((A[i], A[(i + 1) % segs], B[(i + 1) % segs], B[i])) for i in range(segs)]
    if not closed:
        if len(rings[0]) > 1: bm.faces.new(rings[0])
        if len(rings[-1]) > 1: bm.faces.new(rings[-1])
    o = _mk(name, bm, M); cut(o, cuts); return _fin(o, m, bev, seg, angle)
def cyl(name, c, r, l, m, axis='y', segs=20, bev=0.0006, seg=1, M=None, cuts=()):
    return lathe(name, [(r, -l / 2), (r, l / 2)], m, segs, c, axis, bev, seg, M, cuts=cuts)
def tube(name, c, ro, ri, l, m, axis='y', segs=24, bev=0.0006):
    return lathe(name, [(ri, -l / 2), (ro, -l / 2), (ro, l / 2), (ri, l / 2)], m, segs, c, axis, bev, 1, closed=True)
def torus(name, c, R_, r, m, axis='x', segs=16, rs=6, M=None):
    return lathe(name, [(R_ + r * math.cos(a), r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, rs, endpoint=False)], m, segs, c, axis, 0, 1, M, closed=True)
def rod(name, a, b, r, m, segs=10, bev=0.0, M=None):
    a, b = Vector(a), Vector(b); d = b - a
    o = lathe(name, [(r, 0), (r, d.length)], m, segs, (0, 0, 0), 'z', bev, 1)
    o.data.transform(T(*a) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    if M is not None: o.data.transform(M)
    return o
def rivet(p, sx, r=0.0021, m=None):
    """domed rivet head on a side face at p, facing +X (sx=1) or -X"""
    x, y, z = p; h = r * 0.55
    prof = [(r * 1.0, 0), (r, h * 0.35)] + [(r * math.cos(a), h * 0.35 + h * 0.65 * math.sin(a)) for a in np.linspace(0.35, 1.45, 3)] + [(0, h)]
    o = lathe("rivet", [(rr_, sx * hh) for rr_, hh in prof], m or STEEL, 10, (x - sx * 0.0004, y, z), 'x', 0, 1)
    return o
def screw(p, sx, r=0.0028, m=None):
    rivet(p, sx, r, m or DARK); x, y, z = p
    box("slot", (x + sx * r * 0.6, y, z), (r * 0.5, r * 1.8, r * 0.35), HOLE, bev=0)
def pin(p, sx, r=0.0019, m=None):
    x, y, z = p; cyl("pin", (x + sx * 0.0004, y, z), r, 0.0016, m or EDGE, 'x', 10, 0)
def cut(o, cutters):
    for c in cutters:
        md = o.modifiers.new("b", "BOOLEAN"); md.operation = "DIFFERENCE"; md.object = c; md.solver = "EXACT"
        _apply(o)
        o.data.materials.clear()
        for f in o.data.polygons: f.material_index = 0
        for g in G.values():
            if c in g: g.remove(c)
        bpy.data.objects.remove(c)
    return o
def K_side(pts, w, x=0.0, M=None): return _prism("k", pts, 'x', x - w / 2, x + w / 2, M)
def K_plan(pts, z0, z1, M=None): return _prism("k", pts, 'z', z0, z1, M)
def K_front(pts, y0, y1, M=None): return _prism("k", pts, 'y', y0, y1, M)
def K_box(c, s, M=None):
    x, y, z = c; w, l, h = s; return K_side([(y - l / 2, z - h / 2), (y + l / 2, z - h / 2), (y + l / 2, z + h / 2), (y - l / 2, z + h / 2)], w, x, M)
def K_cyl(c, r, l, axis='y', segs=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=segs, radius=r, depth=l, location=c, rotation={'y': (90 * D2R, 0, 0), 'x': (0, 90 * D2R, 0), 'z': (0, 0, 0)}[axis])
    return bpy.context.object
def mirror(objs):
    out = []
    for o in objs:
        me = o.data.copy(); me.transform(Matrix.Scale(-1, 4, (1, 0, 0))); me.flip_normals()
        n = bpy.data.objects.new(o.name + "_L", me); bpy.context.scene.collection.objects.link(n); G[CUR[0]].append(n); out.append(n)
    return out
def collect(fn):
    """run fn and return the objects it added to the current group"""
    n0 = len(G[CUR[0]]); fn(); return G[CUR[0]][n0:]
# ---------- export, audit, proof
def joined(objs, name):
    objs = [o for o in objs if o.name in bpy.data.objects]
    with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs, selected_objects=objs): bpy.ops.object.join()
    o = objs[0]; o.name = name
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(o.data); bm.free()
    o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=40 * D2R)
    # one material per name, unused slots dropped
    return o
def tris(o): o.data.calc_loop_triangles(); return len(o.data.loop_triangles)
def export(o, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format="GLB", export_yup=True, export_apply=True)
def bounds(o):
    co = np.array([list(v.co) for v in o.data.vertices]); return [round(x, 4) for x in co.min(0)], [round(x, 4) for x in co.max(0)]
def proof(out, center, span, close=None):
    """side (right), top, 3/4 from the right-front, each lit from its own camera side; one png per view"""
    os.makedirs(out, exist_ok=True); sc = bpy.context.scene
    sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.render.resolution_x = 1300; sc.render.resolution_y = 600
    try: sc.cycles.device = "CPU"
    except Exception: pass
    wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True
    wd.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.56, 0.6, 1); wd.node_tree.nodes["Background"].inputs[1].default_value = 0.55
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    key = bpy.data.objects.new("key", bpy.data.lights.new("key", "SUN")); key.data.energy = 3.2; sc.collection.objects.link(key)
    rim = bpy.data.objects.new("rim", bpy.data.lights.new("rim", "SUN")); rim.data.energy = 1.2; sc.collection.objects.link(rim)
    C = Vector(center); views = [("side", (1.0, 0.0, 0.08), True), ("top", (0.15, 0.0, 1.0), True), ("q34", (0.55, 0.62, 0.32), False)]
    if close: views.append(("close", close, False))
    shots = []
    for nm, off, ortho in views:
        if nm == "close": cam.location = Vector(off[0]); tgt = Vector(off[1])
        else: cam.location = C + Vector(off) * (span * 0.9); tgt = C
        q = (tgt - cam.location).to_track_quat("-Z", "Y"); cam.rotation_euler = q.to_euler()
        if ortho: cam.data.type = "ORTHO"; cam.data.ortho_scale = span * 1.08
        else: cam.data.type = "PERSP"; cam.data.lens = 50 if nm == "q34" else 35
        key.rotation_euler = (q @ __import__("mathutils").Quaternion((1, 0, 0), 0.35)).to_euler()          # from the camera's side, a little above
        rim.rotation_euler = (Vector((0, 0.3, -1.0)) - (cam.location - tgt).normalized() * 0.4).to_track_quat("-Z", "Y").to_euler()
        p = f"{out}/{nm}.png"; sc.render.filepath = p; bpy.ops.render.render(write_still=True); shots.append(p)
    return shots
def finish_gun(gid, outdir, info, center, span, close=None):
    import sys
    b = joined(G["body"], gid); m = joined(G["mag"], gid + "_mag")
    tb, tm = tris(b), tris(m)
    export(b, f"{outdir}/{gid}.glb"); export(m, f"{outdir}/{gid}_mag.glb")
    info.update({"tris": tb, "magTris": tm, "bodyBounds": bounds(b), "magBounds": bounds(m)})
    print("TRIS", gid, tb, tm, "BODY", bounds(b), "MAG", bounds(m), flush=True)
    if os.environ.get("PROOF"): proof(f"/tmp/{gid}_proof", center, span, close)
    return info
def strip(path, t):
    """a 2D polyline thickened to t: a closed polygon (for guards, struts, springs)"""
    P = [Vector((p[0], p[1])) for p in path]; L, Rt = [], []
    for i, p in enumerate(P):
        a = P[max(i - 1, 0)]; b = P[min(i + 1, len(P) - 1)]; d = (b - a).normalized(); n = Vector((-d.y, d.x)) * (t / 2)
        L.append((p + n)[:]); Rt.append((p - n)[:])
    return L + Rt[::-1]
def sweep(name, path, r, m, sides=6, bev=0.0):
    """a round wire along a 3D path (springs, belts, helix ribs)"""
    P = [Vector(p) for p in path]; bm = bmesh.new(); rings = []
    for i, p in enumerate(P):
        a = P[max(i - 1, 0)]; b = P[min(i + 1, len(P) - 1)]; d = (b - a).normalized()
        u = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))).normalized(); v = d.cross(u)
        rings.append([bm.verts.new(p + (u * math.cos(k * 2 * math.pi / sides) + v * math.sin(k * 2 * math.pi / sides)) * r) for k in range(sides)])
    for A, B in zip(rings, rings[1:]):
        for k in range(sides): bm.faces.new((A[k], A[(k + 1) % sides], B[(k + 1) % sides], B[k]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    return _fin(_mk(name, bm, None), m, bev, 1)
