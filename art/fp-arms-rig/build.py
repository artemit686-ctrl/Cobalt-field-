# Rigged first-person arms holding a gun: one skinned file per weapon, clips keyed by hand (idle / reload / inspect).
# The creator's camo arms (/workspace/arms/arms.glb, full skeleton: shoulder, elbow, wrist, hand, three bones a finger,
# thumb) + the weapon's own glb parts. Hands are IK'd to targets that ride the gun; fingers are keyed hand shapes;
# every track is a bezier through keys (anticipation, overshoot, settle), then baked to the bones.
# Frame: the gun's own glb frame (Blender Z up, barrel +Y). The game draws it with model.offset (printed BC_*).
import bpy, math, json, sys, os
from mathutils import Vector, Matrix, Quaternion, Euler
W = os.environ.get("FPW", "m4"); OUT = "/workspace/fprig"; FPS = 30
PROOF = os.environ.get("PROOF", "")      # "clip:t,clip:t" seconds; "pose" = rest only
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.fps = FPS
def b(v): return Vector((v[0], -v[2], v[1]))           # engine (x right, y up, z back) -> Blender
def Rb(yaw=0, pitch=0, roll=0):
    return (Matrix.Rotation(math.radians(yaw), 4, "Z") @ Matrix.Rotation(math.radians(pitch), 4, "X") @ Matrix.Rotation(math.radians(roll), 4, Vector((0, -1, 0))))
CFG = json.load(open(os.path.join(os.path.dirname(__file__), W + ".json")))
# ---------- the gun
def imp(path):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        if o.type == "MESH": mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    for o in new:
        if o.type != "MESH": bpy.data.objects.remove(o, do_unlink=True)
    return [o for o in new if o.name in bpy.data.objects]
body = imp(CFG["body"]); mag = imp(CFG["mag"]) if CFG.get("mag") else []
# a heavy gun body on a tablet (КСВК housing 30.5k tris, creator: 10 fps in a fight): Decimate collapse down to GUN_TRIS (her pick 9000), UVs kept
GUN_TRIS = int(CFG.get("gunTris", 0))
for o in body:
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if GUN_TRIS and n > GUN_TRIS:
        d = o.modifiers.new("lite", "DECIMATE"); d.ratio = GUN_TRIS / n; d.use_collapse_triangulate = True
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier="lite")
        print("DECIMATE", o.name, n, "->", sum(len(p.vertices) - 2 for p in o.data.polygons))
EXTRA = {nm: imp(e["file"]) for nm, e in CFG.get("extra", {}).items()}
def bounds(objs):
    P = [o.matrix_world @ v.co for o in objs for v in o.data.vertices]
    return Vector([min(p[i] for p in P) for i in range(3)]), Vector([max(p[i] for p in P) for i in range(3)])
mn, mx = bounds(body); BC = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))
if CFG.get("frame") == "raw": BC = Vector((0, 0, 0))   # the gun's own origin is where the game stands it (grip top)
MAGC = sum(bounds(mag), Vector()) / 2 if mag else BC
# ---------- the arms
ARMS = os.environ.get("ARMS", "/workspace/arms/arms_black.glb")
bpy.ops.import_scene.gltf(filepath=ARMS)
if "Icosphere" in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects["Icosphere"], do_unlink=True)
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
amesh = [o for o in bpy.data.objects if o.type == "MESH" and o.find_armature() == arm]
for o in [arm] + amesh: mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
for o in list(bpy.data.objects):
    if o.type == "EMPTY": bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.object.select_all(action="DESELECT")
for o in [arm] + amesh: o.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
# ---------- arms material lift: black camo/glove must read from the eye (albedo ~0.08-0.12 linear, roughness 0.7, faint sheen)
import numpy as _np
_LIFT = {"sleeve": 0.045, "glove": 0.04}   # linear means: x3.8 read near-white in the eye proof; ~x2 keeps it black-camo yet readable
for _m in {s.material for o in amesh for s in o.material_slots if s.material}:
    _k = next((k for k in _LIFT if k in _m.name.lower()), None)
    if not _k or not _m.use_nodes: continue
    _bs = next((n for n in _m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not _bs: continue
    _l = _bs.inputs["Base Color"].links
    _img = _l[0].from_node.image if _l and getattr(_l[0].from_node, "image", None) else None
    if _img and not _img.get("lifted"):
        _px = _np.empty(len(_img.pixels), dtype=_np.float32); _img.pixels.foreach_get(_px); _px = _px.reshape(-1, 4)
        _s = _px[:, :3]; _lin = _np.where(_s <= 0.04045, _s / 12.92, ((_s + 0.055) / 1.055) ** 2.4)
        _mean = float(_lin.mean()); _gain = max(1.0, _LIFT[_k] / max(_mean, 1e-4))
        _lin = _np.clip(_lin * _gain, 0, 1); _s = _np.where(_lin <= 0.0031308, _lin * 12.92, 1.055 * _lin ** (1 / 2.4) - 0.055)
        _px[:, :3] = _s; _img.pixels.foreach_set(_px.ravel()); _img.update(); _img.pack(); _img["lifted"] = 1
        print("LIFT", _m.name, "mean %.4f -> x%.2f" % (_mean, _gain))
    _bs.inputs["Roughness"].default_value = 0.7
    _rl = _bs.inputs["Roughness"].links
    for _ln in list(_rl):
        if _ln.from_node.type == "SEPARATE_COLOR" or _ln.from_node.type == "SEPRGB": _m.node_tree.links.remove(_ln)
    for _nm in ("Sheen Weight", "Sheen"):
        if _nm in _bs.inputs: _bs.inputs[_nm].default_value = 0.06; break
    if "Sheen Roughness" in _bs.inputs: _bs.inputs["Sheen Roughness"].default_value = 0.6
for o in amesh:
    o.parent = arm; o.matrix_parent_inverse = Matrix.Identity(4)
    if not any(m.type == "ARMATURE" for m in o.modifiers): o.modifiers.new("skin", "ARMATURE").object = arm
    for m in o.modifiers:
        if m.type == "ARMATURE": m.object = arm
def find(prefix): return next(bn.name for bn in arm.data.bones if bn.name.startswith(prefix + "_"))
SIDES = {
  "L": dict(sh="joint", el="joint2", wr="joint3", hd="joint4", fingers=[["joint5","joint18","joint19"],["joint6","joint7","joint8"],["joint10","joint11","joint12"],["joint14","joint15","joint16"]], thumb=["joint21","joint22","joint23"], sign=-1),
  "R": dict(sh="joint24", el="joint25", wr="joint26", hd="joint27", fingers=[["joint28","joint29","joint30"],["joint32","joint33","joint34"],["joint36","joint37","joint38"],["joint40","joint41","joint42"]], thumb=["joint44","joint45","joint46"], sign=1),
}
for k, S in SIDES.items():
    S["shoulder"] = "joint_00" if k == "L" else find("joint24")
    for key in ("el", "wr", "hd"): S[key] = find(S[key])
    S["fingers"] = [[find(n) for n in ch] for ch in S["fingers"]]; S["thumb"] = [find(n) for n in S["thumb"]]
# local axes of each finger bone: curl (world Y in the source rest), spread (world X), thumb curl (world Z)
AX = {}
for S in SIDES.values():
    for ch in S["fingers"] + [S["thumb"]]:
        for n in ch:
            ml = arm.data.bones[n].matrix_local.to_3x3().inverted()
            AX[n] = dict(curl=(ml @ Vector((0, 1, 0))).normalized(), spread=(ml @ Vector((1, 0, 0))).normalized(), tc=(ml @ Vector((0, 0, 1))).normalized())
LOC0 = {}
for k, S in SIDES.items():
    ml = arm.data.bones[S["wr"]].matrix_local.to_3x3().inverted()
    LOC0[k] = ((ml @ Vector((0, 0, -1))).normalized(), (ml @ Vector((1 if k == "L" else -1, 0, 0))).normalized())
def finger_q(S, n, chain_i, j, ang, spread=0, thumb=False):
    if thumb: return Quaternion(AX[n]["tc"], math.radians(S["sign"] * ang)) @ Quaternion(AX[n]["curl"], math.radians(S["sign"] * spread))
    return Quaternion(AX[n]["curl"], math.radians(S["sign"] * ang)) @ Quaternion(AX[n]["spread"], math.radians(spread if j == 0 else 0))
# ---------- where the old game hands stood (the calibrated grip): the static-arm pipeline replayed
OLD = CFG["old"]
for pb in arm.pose.bones: pb.rotation_mode = "QUATERNION"
for k, S in SIDES.items():
    for ch in S["fingers"]:
        for j, n in enumerate(ch[:3]): arm.pose.bones[n].rotation_quaternion = finger_q(S, n, 0, 1, 45 if j == 0 else 60)
    for n in S["thumb"][:2]: arm.pose.bones[n].rotation_quaternion = finger_q(S, n, 0, 0, 40, thumb=True)
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
HAND = {}
for k, S in SIDES.items():
    w = arm.pose.bones[S["wr"]].head.copy(); h = arm.pose.bones[S["hd"]].head.copy(); d = (h - w).normalized()
    F = d.rotation_difference(Vector((0, 1, 0))).to_matrix().to_4x4() @ Matrix.Translation(-w)
    pts = []
    for m in amesh:
        up = {g.index for g in m.vertex_groups if g.name.startswith(("joint_00", "joint24_"))}
        ev = m.evaluated_get(dg); me = ev.to_mesh()
        for i, v in enumerate(me.vertices):
            ov = m.data.vertices[i]
            if sum(g.weight for g in ov.groups if g.group in up) > 0.5: continue
            p = m.matrix_world @ v.co
            if ("L" if p.x < 0 else "R") == k: pts.append(F @ p)
        ev.to_mesh_clear()
    lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
    bc = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    at, rot = OLD[k]
    T = Matrix.Translation(BC + b(at)) @ Rb(*rot) @ Matrix.Translation(-bc) @ F
    HAND[k] = T @ arm.pose.bones[S["wr"]].matrix
for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0)
# ---------- shoulders below the view, arms up into it
CAM = BC + b((-CFG["hip"][0], -CFG["hip"][1], CFG["hip"][2]))
shL = arm.data.bones[SIDES["L"]["shoulder"]].head_local.copy(); shR = arm.data.bones[SIDES["R"]["shoulder"]].head_local.copy()
mid = (shL + shR) / 2
sp = json.loads(os.environ["SHOULDERS"]) if os.environ.get("SHOULDERS") else CFG.get("shoulders", [0.025, 0.23, -0.355, -22])   # from the eye: a little right, ahead and well below
place = Matrix.Translation(CAM + Vector(sp[:3])) @ Matrix.Rotation(math.radians(sp[3]), 4, "Z") @ Matrix.Translation(-mid)
arm.data.transform(place)
for o in amesh: o.data.transform(place)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT")
eb = arm.data.edit_bones
for S in SIDES.values():
    s, e, w = eb[S["shoulder"]], eb[S["el"]], eb[S["wr"]]
    s.use_connect = e.use_connect = w.use_connect = False
    s.tail = e.head.copy(); e.tail = w.head.copy()
g = eb.new("gun"); g.head = BC; g.tail = BC + Vector((0, 0.1, 0)); g.roll = 0
if eb.get("_rootJoint"): g.parent = eb["_rootJoint"]
if mag: mg = eb.new("mag"); mg.head = MAGC; mg.tail = MAGC + Vector((0, 0.06, 0)); mg.roll = 0; mg.parent = g
for nm, part in CFG.get("parts", {}).items():   # moving gun parts (bolt, slide): a bone each
    pc = sum(bounds([o for o in body if o.name.startswith(part)]), Vector()) / 2
    pbn = eb.new(nm); pbn.head = pc; pbn.tail = pc + Vector((0, 0.04, 0)); pbn.roll = 0; pbn.parent = g
for nm, e in CFG.get("extra", {}).items():
    xb = eb.new(nm); pv = Vector(e["pivot"]); xb.head = pv; xb.tail = pv + Vector((0, 0.04, 0)); xb.roll = 0; xb.parent = g
bpy.ops.object.mode_set(mode="OBJECT")
for nm, objs in EXTRA.items():
    for o in objs:
        vg = o.vertex_groups.new(name=nm); vg.add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
        o.parent = arm; o.matrix_parent_inverse = arm.matrix_world.inverted(); o.modifiers.new("skin", "ARMATURE").object = arm
for o in body + mag:
    grp = "mag" if o in mag else next((nm for nm, part in CFG.get("parts", {}).items() if o.name.startswith(part)), "gun")
    vg = o.vertex_groups.new(name=grp); vg.add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
    o.parent = arm; o.matrix_parent_inverse = arm.matrix_world.inverted()
    o.modifiers.new("skin", "ARMATURE").object = arm
# ---------- IK targets riding the gun, poles beside the elbows
def empty(name, parent_bone=None):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.rotation_mode = "QUATERNION"
    if parent_bone: e.parent = arm; e.parent_type = "BONE"; e.parent_bone = parent_bone
    return e
bpy.context.view_layer.update()
P_REST = Matrix.Translation(BC + Vector((0, 0.1, 0)))
TGT, POLE = {}, {}
SHOFF = json.loads(os.environ["SHOFF"]) if os.environ.get("SHOFF") else CFG.get("shoulderOff", {})   # per-arm shoulder nudge, Blender axes from the placed shoulder
for k, v in SHOFF.items():
    bn = arm.data.bones[SIDES[k]["shoulder"]]; arm.pose.bones[bn.name].location = bn.matrix_local.to_3x3().inverted() @ Vector(v)
    if k == "L": shL = shL + place.to_3x3().inverted() @ Vector(v)
    else: shR = shR + place.to_3x3().inverted() @ Vector(v)
for k, S in SIDES.items():
    t = empty("tgt_" + k, "gun"); t.matrix_parent_inverse = Matrix.Identity(4); t.matrix_basis = P_REST.inverted() @ HAND[k]; TGT[k] = t
    sh = place @ (shL if k == "L" else shR); out = -1 if k == "L" else 1
    pole = empty("pole_" + k); pole.location = sh + Vector((0.35 * out, 0.1, -0.5)); POLE[k] = pole; S["pole0"] = pole.location.copy()
    pbE = arm.pose.bones[S["el"]]; ik = pbE.constraints.new("IK"); ik.target = t; ik.chain_count = 2; ik.pole_target = pole; ik.pole_angle = math.radians(-90)
    cr = arm.pose.bones[S["wr"]].constraints.new("COPY_ROTATION"); cr.target = t
# ---------- hand shapes: four fingers [base, middle, tip] degrees, thumb [base, mid, tip], spread per finger
SH = CFG["shapes"]
def shape(name): s = SH[name]; return s
def mix(a, c, u): return [x + (y - x) * u for x, y in zip(a, c)]
# ---------- clips
pg = arm.pose.bones["gun"]; pm = arm.pose.bones.get("mag")
def fr(t): return 1 + round(t * FPS)
def key_obj(o, f):
    o.keyframe_insert("location", frame=f); o.keyframe_insert("rotation_quaternion", frame=f)
# a contact pose: c = the palm's centre on the thing (engine axes, from the gun's feet), d = where the fingers point, n = the palm's face
LOC = LOC0
def frame3(x, y):
    x = x.normalized(); y = (y - x * x.dot(y)).normalized(); return Matrix((x, y, x.cross(y))).transposed()
def pose_mat(k, spec):
    P = CFG["poses"][spec["p"]]; d = b(P["d"]).normalized(); n = b(P["n"]); n = (n - d * d.dot(n)).normalized()
    c = BC + b(P["c"]) + b(spec.get("o", [0, 0, 0]))
    wrist = c - d * 0.075 - n * 0.016
    R = frame3(d, n) @ frame3(LOC[k][0], LOC[k][1]).inverted()
    return Matrix.Translation(wrist) @ R.to_4x4()
QPREV = {}
def set_hand(k, v):
    if isinstance(v, dict): M = pose_mat(k, v)
    else:
        p = HAND[k].translation
        M = Matrix.Translation(b(v[:3])) @ Matrix.Translation(p) @ Rb(*v[3:6]) @ Matrix.Translation(-p) @ HAND[k]
    TGT[k].matrix_basis = P_REST.inverted() @ M
    q = TGT[k].rotation_quaternion.copy()
    if k in QPREV and q.dot(QPREV[k]) < 0: q.negate(); TGT[k].rotation_quaternion = q
    QPREV[k] = q.copy()
def set_shape(k, nm):
    S = SIDES[k]; s = SH[nm]
    for i, ch in enumerate(S["fingers"]):
        for j, n in enumerate(ch):
            pb = arm.pose.bones[n]; pb.rotation_quaternion = finger_q(S, n, i, j, s["f"][i][j], s.get("s", [0, 0, 0, 0])[i])
    for j, n in enumerate(S["thumb"]):
        pb = arm.pose.bones[n]; pb.rotation_quaternion = finger_q(S, n, 0, 0, s["t"][j], s.get("ts", 0) if j == 0 else 0, thumb=True)
def key_shape(k, f):
    S = SIDES[k]
    for n in [n for ch in S["fingers"] for n in ch] + S["thumb"]: arm.pose.bones[n].keyframe_insert("rotation_quaternion", frame=f)
Z6 = [0, 0, 0, 0, 0, 0]
for k, spec in CFG.get("restPose", {}).items(): HAND[k] = pose_mat(k, spec)   # the hold measured on the gun, not the old static arms

# ---------- contact: the gun's surface as a signed distance (rest frame), the palm seated on it, each finger curled joint by joint until it touches
from mathutils.bvhtree import BVHTree
def bvh_of(objs):
    out = []
    for o in objs:
        V = [o.matrix_world @ v.co for v in o.data.vertices]; Pl = [tuple(p.vertices) for p in o.data.polygons]
        if Pl: out.append(BVHTree.FromPolygons(V, Pl))
    return out
PARTS = [o for o in body if not any(o.name.startswith(p) for p in CFG.get("parts", {}).values())]
GUNBVH = bvh_of(PARTS)
DIRS = (Vector((0.577, 0.577, 0.577)), Vector((-0.6, 0.48, -0.64)), Vector((0.31, -0.81, 0.5)).normalized())
def parity(T, p, d):
    n, o = 0, p.copy()
    for _ in range(40):
        h = T.ray_cast(o, d, 1.0)
        if h[0] is None: break
        n += 1; o = h[0] + d * 1e-5
    return n % 2 == 1
def sdist(Ts, p, lim=0.12):
    best = lim
    for T in Ts:
        loc, nrm, idx, dist = T.find_nearest(p, lim)
        if loc is None: continue
        if (p - loc).dot(nrm) < 0 and sum(parity(T, p, d) for d in DIRS) >= 2: dist = -dist
        if dist < best: best = dist
    return best
DOM = {}
for m in amesh:
    names = {g.index: g.name.rsplit("_", 1)[0] for g in m.vertex_groups}
    DOM[m.name] = [(names[max(v.groups, key=lambda g: g.weight).group] if v.groups else "", frozenset(names[g.group] for g in v.groups if g.weight > 0.2)) for v in m.data.vertices]
def bone_short(n): return n.rsplit("_", 1)[0]
def arm_verts(dg):   # world positions with their dominant bone (short name)
    out = []
    for m in amesh:
        ev = m.evaluated_get(dg); me = ev.to_mesh(); dm = DOM[m.name]
        out += [(m.matrix_world @ v.co, dm[i][0], dm[i][1]) for i, v in enumerate(me.vertices)]; ev.to_mesh_clear()
    return out
def side_bones(k):
    S = SIDES[k]; return S, {bone_short(S["hd"]), bone_short(S["wr"])}, [[bone_short(n) for n in ch] for ch in S["fingers"]] + [[bone_short(n) for n in S["thumb"]]]
FMAX = [[85, 100, 75]] * 4 + [[50, 45, 40]]
SOLVED = {}
def solve_hold(k, pname, others=()):
    S, palmB, chains = side_bones(k)
    P = CFG["poses"][pname]; nE = b(P["n"]).normalized(); Ts = GUNBVH + list(others)
    caps = P.get("caps", [1, 1, 1, 1, 1]); gap = P.get("gap", 0.002)
    start = SH[P.get("from", "open")]
    for it in range(4):   # seat the palm: its closest point to the gun at `gap`
        HAND[k] = pose_mat(k, {"p": pname}); TGT[k].matrix_basis = P_REST.inverted() @ HAND[k]; set_shape(k, P.get("from", "open"))
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
        pv = [p for p, bn, bs in arm_verts(dg) if bn in palmB or bn == chains[4][0] or (P.get("whole") and bs & {c[0] for c in chains})]   # the thumb web seats with the palm: it never sinks into a grip
        sd = min(sdist(Ts, p) for p in pv)
        if abs(sd - gap) < 0.001 or P.get("noseat"): break
        mv = (sd - gap) * nE
        P["c"] = [P["c"][0] + mv.x, P["c"][1] + mv.z, P["c"][2] - mv.y]
    wr = arm.pose.bones[S["wr"]].head; err = (wr - HAND[k].translation).length
    sp = arm.pose.bones[S["el"]].head; sh = arm.pose.bones[S["shoulder"]].head
    ang = math.degrees((sh - sp).angle(wr - sp))
    print(f"SEAT {k} {pname} palm_sd={sd*1000:.1f}mm wrist_err={err*1000:.1f}mm elbow={ang:.0f}deg c={[round(x, 4) for x in P['c']]}")
    res = [list(r) for r in start["f"]] + [list(start["t"])]
    ts0 = start.get("ts", 0); best = (-1, ts0)
    for ts in range(-40, 45, 10):
        SH["_t"] = {"f": res[:4], "t": res[4], "s": start.get("s", [0, 0, 0, 0]), "ts": ts}; set_shape(k, "_t")
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
        cl = min([sdist(Ts, p, 0.03) for p, bn, bs in arm_verts(dg) if bs & set(chains[4])] or [0.03])
        if cl > best[0] + 0.001: best = (cl, ts)
    start = {**start, "ts": best[1]}
    for i, ch in enumerate(chains):
        for j in range(3):
            lim = FMAX[i][j] * (caps[i] if i < len(caps) else 1)
            while res[i][j] > -30:   # starts inside the gun: open it out first
                SH["_t"] = {"f": res[:4], "t": res[4], "s": start.get("s", [0, 0, 0, 0]), "ts": start.get("ts", 0)}; set_shape(k, "_t")
                bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
                fv = [p for p, bn, bs in arm_verts(dg) if bs & set(ch[j:])]
                if not fv or min(sdist(Ts, p, 0.03) for p in fv) > 0.0005: break
                res[i][j] -= 5
            while res[i][j] + 5 <= lim:
                res[i][j] += 5
                SH["_t"] = {"f": res[:4], "t": res[4], "s": start.get("s", [0, 0, 0, 0]), "ts": start.get("ts", 0)}; set_shape(k, "_t")
                bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
                seg = set(ch[j:]); fv = [p for p, bn, bs in arm_verts(dg) if bs & seg]
                if not fv: res[i][j] -= 5; break
                if min(sdist(Ts, p, 0.03) for p in fv) < 0.0015: res[i][j] -= 5; break
    SH["_t"] = {"f": res[:4], "t": res[4], "s": start.get("s", [0, 0, 0, 0]), "ts": start.get("ts", 0)}; set_shape(k, "_t")
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); V = arm_verts(dg)
    rep = []
    for i, ch in enumerate(chains):
        seg = set(ch); rep.append(round(min([sdist(Ts, p, 0.05) for p, bn, bs in V if bs & seg] or [0.05]) * 1000, 1))
    print(f"FINGERS {k} {pname} curls={res} gaps_mm={rep}")
    SOLVED[pname] = dict(SH["_t"]); return SOLVED[pname]
def hand_mesh_bvh(k):
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); out = []
    for m in amesh:
        ev = m.evaluated_get(dg); me = ev.to_mesh(); V = [m.matrix_world @ v.co for v in me.vertices]
        ks = {i for i, p in enumerate(V) if (p.x < CAM.x) == (k == "L")}
        Pl = [tuple(p.vertices) for p in me.polygons if all(i in ks for i in p.vertices)]; ev.to_mesh_clear()
        if Pl: out.append(BVHTree.FromPolygons(V, Pl))
    return out
if os.environ.get("NOSOLVE") is None:
    for k in ("R", "L"):
        rp = CFG.get("restPose", {}).get(k)
        if not rp: continue
        oth = hand_mesh_bvh("R") if k == "L" and CFG.get("solveOnHand") else ()
        SH[CFG["rest"][k]] = solve_hold(k, rp["p"], oth); HAND[k] = pose_mat(k, rp)
        TGT[k].matrix_basis = P_REST.inverted() @ HAND[k]
        bpy.context.view_layer.update()
    for pname in CFG.get("seat", [n for n in CFG["poses"] if n.startswith(("bolt", "rack"))]):
        P = CFG["poses"][pname]; k = pname[-1]; nE = b(P["n"]).normalized(); sh0 = P.get("shape", "flat" if pname.startswith("slap") else "open")
        for it in range(14):
            HAND[k] = pose_mat(k, {"p": pname}); TGT[k].matrix_basis = P_REST.inverted() @ HAND[k]; set_shape(k, sh0)
            bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
            sd = min([sdist(GUNBVH, p) for p, bn, bs in arm_verts(dg) if bn in side_bones(k)[1] or bs & {c[0] for c in side_bones(k)[2]}] or [0.1])
            if it == 0:
                byb = {}
                for p, bn, bs in arm_verts(dg):
                    if bn in side_bones(k)[1] or bs & {c[0] for c in side_bones(k)[2]}: byb[bn] = round(max(-1.0, min(byb.get(bn, 1), sdist(GUNBVH, p), 1.0)) * 1000)
                print("SEAT2-0", pname, byb)
            if 0.002 <= sd <= 0.008: break
            mv = (-0.003 if sd < 0.002 else 0.003) * nE; P["c"] = [P["c"][0] + mv.x, P["c"][1] + mv.z, P["c"][2] - mv.y]
        print(f"SEAT2 {pname} sd={sd*1000:.1f}mm c={[round(x, 4) for x in P['c']]}")
        rp = CFG.get("restPose", {}).get(k); HAND[k] = pose_mat(k, rp); TGT[k].matrix_basis = P_REST.inverted() @ HAND[k]
    gR = SH.get(CFG["rest"]["R"])
    for nm in ("press", "trig"):   # one-finger variants of the solved grip: only the index changes
        if nm in SH and gR and nm != CFG["rest"]["R"]: SH[nm] = {**gR, "f": [list(SH[nm]["f"][0])] + [list(r) for r in gR["f"][1:]]}
    if "fore2" in SH and CFG["rest"]["L"] == "fore":
        s0 = SH["fore"]; SH["fore2"] = {**s0, "f": [[max(0, a - 6) for a in r] if i in (1, 2) else r for i, r in enumerate(s0["f"])]}

# ---------- keep every frame out of the gun: where a hand sinks, its target is pushed out along the surface normal (smoothed, a few rounds)
SIDEB = {}
for k, S in SIDES.items():
    bb = arm.data.bones[S["shoulder"]]; SIDEB[k] = {bone_short(bb.name)} | {bone_short(c.name) for c in bb.children_recursive}
def sdn(Ts, p, lim=0.05):
    best = (lim, None)
    for T in Ts:
        loc, nrm, idx, dist = T.find_nearest(p, lim)
        if loc is None: continue
        if (p - loc).dot(nrm) < 0 and sum(parity(T, p, d) for d in DIRS) >= 2: dist = -dist
        if dist < best[0]: best = (dist, nrm.normalized())
    return best
def frame_depth():
    lo, hi = GBOX; Gi = (pg.matrix @ pg.bone.matrix_local.inverted()).inverted()
    dg = bpy.context.evaluated_depsgraph_get(); out = {"L": (0, None), "R": (0, None)}
    for p, bn, bs in arm_verts(dg):
        q = Gi @ p
        if not all(lo[i] <= q[i] <= hi[i] for i in range(3)): continue
        d, nr = sdn(GUNBVH, q)
        if nr is None or d >= 0: continue
        k = "L" if bn in SIDEB["L"] else "R"
        if -d > out[k][0]: out[k] = (-d, nr)
    return out
_lo, _hi = bounds(PARTS); GBOX = (_lo - Vector((0.01,) * 3), _hi + Vector((0.01,) * 3))
def resolve_clip(name, N):
    F = range(1, N + 2); base = {"L": {}, "R": {}}
    for f in F:
        sc.frame_set(f)
        for k in ("L", "R"): base[k][f] = TGT[k].location.copy()
    corr = {k: {f: Vector() for f in F} for k in ("L", "R")}; touched = False
    for rnd in range(6):
        add = {k: {} for k in ("L", "R")}; worst = 0
        for f in F:
            sc.frame_set(f)
            for k in ("L", "R"):
                if touched: TGT[k].location = base[k][f] + corr[k][f]
            bpy.context.view_layer.update()
            for k, (d, nr) in frame_depth().items():
                worst = max(worst, d)
                if d > 0.0: add[k][f] = nr * (d + 0.004)   # 0 mm: any vertex inside is pushed out
        print(f"RESOLVE {name} round {rnd} worst={worst*1000:.1f}mm frames={sum(len(v) for v in add.values())}")
        if not any(add.values()): break
        touched = True
        for k in ("L", "R"):
            for f in F:   # spread each push over its neighbours so the hand eases out and back
                v = Vector()
                for g, w in ((f - 3, .25), (f - 2, .5), (f - 1, .85), (f, 1), (f + 1, .85), (f + 2, .5), (f + 3, .25)):
                    if g in add[k] and add[k][g].length * w > v.length: v = add[k][g] * w
                corr[k][f] += v
            for f in F:
                TGT[k].location = base[k][f] + corr[k][f]; TGT[k].keyframe_insert("location", frame=f)
arm.animation_data_create()
ACT = {}
for name, C in CFG["clips"].items():
    N = round(C["sec"] * FPS)
    for o in list(TGT.values()) + list(POLE.values()): o.animation_data_clear()
    act = bpy.data.actions.new(name); act.use_fake_user = True; arm.animation_data.action = act
    for pb in arm.pose.bones: pb.location = (0, 0, 0); pb.rotation_quaternion = (1, 0, 0, 0)
    for k, v in SHOFF.items():
        bn = arm.data.bones[SIDES[k]["shoulder"]]; pb = arm.pose.bones[bn.name]; pb.location = bn.matrix_local.to_3x3().inverted() @ Vector(v)
        pb.keyframe_insert("location", frame=1); pb.keyframe_insert("location", frame=N + 1)
    for k in ("L", "R"):   # a shoulder that rolls back / drops for a close reach (rack, inspect): offsets on top of SHOFF, Blender axes
        if "sh" + k not in C: continue
        bn = arm.data.bones[SIDES[k]["shoulder"]]; pb = arm.pose.bones[bn.name]; base = Vector(SHOFF.get(k, [0, 0, 0]))
        for t, v in C["sh" + k]:
            pb.location = bn.matrix_local.to_3x3().inverted() @ (base + Vector(v)); pb.keyframe_insert("location", frame=fr(t))
    for t, v in C["gun"]:
        G = Matrix.Translation(b(v[:3])) @ Rb(*v[3:6]); pg.location = G.translation; q = G.to_quaternion(); q = -q if q.w < 0 else q; pg.rotation_quaternion = q; pg.keyframe_insert("location", frame=fr(t)); pg.keyframe_insert("rotation_quaternion", frame=fr(t))
    QPREV.clear()
    for k in ("L", "R"):
        for t, v in C.get(k, [(0, Z6), (C["sec"], Z6)]): set_hand(k, v); key_obj(TGT[k], fr(t))
        for t, nm in C.get(k + "f", [(0, CFG["rest"][k])]): set_shape(k, nm); key_shape(k, fr(t))
        for t, v in C.get("pole" + k, [(0, [0, 0, 0])]): POLE[k].location = SIDES[k]["pole0"] + b(v); POLE[k].keyframe_insert("location", frame=fr(t))
    for nm in list(CFG.get("parts", {})) + list(CFG.get("extra", {})):
        pp = arm.pose.bones[nm]
        for t, v in C.get(nm, [(0, [0, 0, 0])]):
            pp.location = b(v[:3]); pp.keyframe_insert("location", frame=fr(t))
            q = Rb(*(list(v[3:6]) + [0, 0, 0])[:3]).to_quaternion(); pp.rotation_quaternion = q; pp.keyframe_insert("rotation_quaternion", frame=fr(t))
    sc.frame_start, sc.frame_end = 1, N + 1
    if os.environ.get("NORESOLVE") is None: resolve_clip(name, N)
    bpy.ops.object.select_all(action="DESELECT"); arm.select_set(True); bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="POSE"); bpy.ops.pose.select_all(action="SELECT")
    bpy.ops.nla.bake(frame_start=1, frame_end=N + 1, only_selected=True, visual_keying=True, clear_constraints=False, use_current_action=True, bake_types={"POSE"})
    bpy.ops.object.mode_set(mode="OBJECT")
    a = arm.animation_data.action; a.name = name; ACT[name] = (a, N, C)
    errs = {"L": (0, 0), "R": (0, 0)}; DREACH = {}
    for f in range(1, N + 2, 2):
        sc.frame_set(f); bpy.context.view_layer.update()
        for k in ("L", "R"):
            e = (arm.pose.bones[SIDES[k]["wr"]].head - (TGT[k].matrix_world.translation)).length
            if e > errs[k][0]:
                S = SIDES[k]; sh_ = arm.pose.bones[S["shoulder"]].head; L_ = arm.pose.bones[S["shoulder"]].length + arm.pose.bones[S["el"]].length
                errs[k] = (e, f); DREACH[k] = (round((TGT[k].matrix_world.translation - sh_).length, 3), round(L_, 3), [round(x, 3) for x in (TGT[k].matrix_world.translation - sh_)])
    print(f"REACH {name} " + " ".join(f"{k}:{e*1000:.0f}mm@{(f-1)/FPS:.2f}s" for k, (e, f) in errs.items()), DREACH)
if os.environ.get("DEBUG"):
    for name, (a, N, C) in ACT.items():
        arm.animation_data.action = a
        for tt in (0, 0.27, 0.6, 1.0):
            if tt > C["sec"]: continue
            sc.frame_set(fr(tt)); bpy.context.view_layer.update(); m = pg.matrix_basis
            print("DBG", name, tt, [round(math.degrees(x), 1) for x in m.to_euler()], [round(x, 3) for x in m.translation], [round(math.degrees(x),1) for x in pg.matrix.to_euler()])
    sys.exit(0)
for S in SIDES.values():
    for n in (S["el"], S["wr"]):
        for c in list(arm.pose.bones[n].constraints): arm.pose.bones[n].constraints.remove(c)
for o in list(bpy.data.objects):
    if o.type == "EMPTY": bpy.data.objects.remove(o, do_unlink=True)
# ---------- the magazine rides the left hand where the clip says, and flies when thrown
def fcurves(act):
    if hasattr(act, "fcurves"): return list(act.fcurves)
    out = []
    for L in act.layers:
        for st in L.strips:
            for cb in st.channelbags: out += list(cb.fcurves)
    return out
def lw(f): sc.frame_set(f); bpy.context.view_layer.update(); return arm.matrix_world @ arm.pose.bones[SIDES["L"]["wr"]].matrix
def gw(f): sc.frame_set(f); bpy.context.view_layer.update(); return arm.matrix_world @ pg.matrix
if pm:
    for name, (a, N, C) in ACT.items():
        MG = C.get("mag"); arm.animation_data.action = a
        if not MG: continue
        rows = {}
        for seg in MG:   # [kind, t0, t1]: "hand" rides the hand (offset taken at t0 from where the mag sits), "home" in the well, "fly" thrown, "hide" far below
            kind, t0, t1 = seg[0], fr(seg[1]), fr(seg[2])
            if kind == "hand":
                if seg[3] == "grab": OFF = lw(t0).inverted() @ (gw(t0) @ (pg.bone.matrix_local.inverted() @ pm.bone.matrix_local))
                else: OFF = lw(t1).inverted() @ (gw(t1) @ (pg.bone.matrix_local.inverted() @ pm.bone.matrix_local) @ Matrix.Translation(b(seg[4])))
                for f in range(t0, t1 + 1): rows[f] = lw(f) @ OFF
            elif kind == "fly":
                W0 = rows[t0 - 1] if t0 - 1 in rows else lw(t0) @ OFF
                v = (lw(t0).translation - lw(t0 - 2).translation) * (FPS / 2)
                for f in range(t0, t1 + 1):
                    t = (f - t0) / FPS
                    rows[f] = Matrix.Translation(v * t + Vector((0, 0, -4.9 * t * t))) @ W0 @ Matrix.Rotation(t * 7, 4, "X")
            elif kind == "drop":   # released from the well, falls free
                H0 = gw(t0) @ (pg.bone.matrix_local.inverted() @ pm.bone.matrix_local)
                for f in range(t0, t1 + 1):
                    t = (f - t0) / FPS
                    rows[f] = Matrix.Translation(Vector((-0.2 * t, -0.05 * t, -4.9 * t * t))) @ H0 @ Matrix.Rotation(-t * 2.5, 4, "Y")
            elif kind == "hide":
                for f in range(t0, t1 + 1): rows[f] = Matrix.Translation(Vector((0, 0, -3))) @ gw(f) @ (pg.bone.matrix_local.inverted() @ pm.bone.matrix_local)
        for f in sorted(rows):
            sc.frame_set(f); bpy.context.view_layer.update()
            pm.matrix = arm.matrix_world.inverted() @ rows[f]; bpy.context.view_layer.update()
            pm.keyframe_insert("location", frame=f); pm.keyframe_insert("rotation_quaternion", frame=f)
        for f in range(1, N + 2):
            if f not in rows:
                pm.location = (0, 0, 0); pm.rotation_quaternion = (1, 0, 0, 0); pm.keyframe_insert("location", frame=f); pm.keyframe_insert("rotation_quaternion", frame=f)
        for fcv in fcurves(a):
            if 'pose.bones["mag"]' in fcv.data_path:
                for kp in fcv.keyframe_points: kp.interpolation = "LINEAR"
# ---------- pass-through: arm vertices inside the gun body deeper than 8 mm, every frame of every clip
WHO = {}; WHO0 = {}
def pen_check():
    lo, hi = bounds(PARTS); lo -= Vector((0.01,) * 3); hi += Vector((0.01,) * 3)
    gl = pg.bone.matrix_local.inverted(); res = {}; WHO.clear()
    for name, (a, N, C) in ACT.items():
        arm.animation_data.action = a; worst = (0, 1, 0); bad = 0; bad0 = 0; v0 = 0; WHO[name] = {}; WHO0[name] = {}
        for f in range(1, N + 2):
            sc.frame_set(f); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
            Gi = (pg.matrix @ gl).inverted(); dmax = 0; cnt = 0; cnt0 = 0
            for p, bn, bs in arm_verts(dg):
                q = Gi @ p
                if not all(lo[i] <= q[i] <= hi[i] for i in range(3)): continue
                d = -sdist(GUNBVH, q, 0.05)
                if d > 0.0001: cnt0 += 1; WHO0[name][bn] = max(WHO0[name].get(bn, 0), round(d * 1000, 1))
                if d > 0.008: cnt += 1; WHO[name][bn] = max(WHO[name].get(bn, 0), round(d * 1000))
                dmax = max(dmax, d)
            if cnt: bad += 1
            if cnt0: bad0 += 1; v0 = max(v0, cnt0)
            if dmax > worst[0]: worst = (dmax, f, cnt)
        res[name] = worst
        print(f"PEN0 {name} frames>0mm={bad0}/{N+1} maxverts>0mm={v0} bones={WHO0[name]}")
        print(f"PEN {name} worst={worst[0]*1000:.1f}mm at t={(worst[1]-1)/FPS:.2f}s verts>8mm={worst[2]} frames>8mm={bad}/{N+1} bones={WHO[name]}")
    return res
if os.environ.get("EXPORT") or os.environ.get("CHECK"): PEN = pen_check()
# ---------- proofs from the game's eye
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_fit = "VERTICAL"; cam.data.angle = math.radians(52); cam.data.clip_start = 0.02
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); sun.data.energy = 3.5; sun.rotation_euler = (0.9, 0.2, -0.5); sc.collection.objects.link(sun)
fill = bpy.data.objects.new("fill", bpy.data.lights.new("fill", "SUN")); fill.data.energy = 1.2; fill.rotation_euler = (-1.2, 0, 2.5); sc.collection.objects.link(fill)
wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.52, 0.46, 1); wd.node_tree.nodes["Background"].inputs[1].default_value = 0.7
sc.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
PD = os.environ.get("PROOFDIR", "/workspace/fprig/proof"); os.makedirs(PD, exist_ok=True)
def shoot(path, clip, t, view):
    a, N, C = ACT[clip]; arm.animation_data.action = a; sc.frame_set(fr(t)); bpy.context.view_layer.update()
    if view == "eye":
        sc.render.resolution_x, sc.render.resolution_y = (960, 540) if os.environ.get("EYE169") else (1272, 584); cam.data.angle = math.radians(52)
        cam.location = CAM; cam.rotation_euler = (math.radians(90 - 3), 0, 0)
    else:   # close: around the hands, from the left-below
        sc.render.resolution_x, sc.render.resolution_y = 420, 294; cam.data.angle = math.radians(40)
        c = (arm.matrix_world @ pg.matrix).translation
        cam.location = c + Vector(view); d = c - cam.location; cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
if PROOF:
    for i, s in enumerate(PROOF.split(",")):
        clip, t, *v = s.split(":")
        view = "eye" if not v or v[0] == "eye" else {"left": (-0.45, -0.2, 0.05), "right": (0.45, -0.25, 0.05), "under": (-0.2, -0.1, -0.45), "front": (0.1, 0.55, 0.05), "fl": (-0.3, 0.35, -0.1)}[v[0]]
        shoot(f"{PD}/{W}_{i:02d}_{clip}_{t}.png", clip, float(t), view)
# ---------- export
if os.environ.get("EXPORT"):
    bpy.ops.object.select_all(action="DESELECT")
    for o in [arm] + amesh + body + mag + [o for v in EXTRA.values() for o in v]: o.select_set(True)
    arm.animation_data.action = ACT["idle"][0]; sc.frame_set(1)
    bpy.ops.export_scene.gltf(filepath=f"{OUT}/fp_{W}.glb", use_selection=True, export_animation_mode="ACTIONS", export_force_sampling=True, export_apply=False)
    for pb in arm.pose.bones: pb.matrix_basis = Matrix.Identity(4)
    arm.animation_data.action = None; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    P = []
    for o in amesh + body + mag + [o for v in EXTRA.values() for o in v]:
        ev = o.evaluated_get(dg); me = ev.to_mesh(); P += [o.matrix_world @ v.co for v in me.vertices]; ev.to_mesh_clear()
    lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)])
    bcN = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    off = [round(-BC.x, 4), round(lo.z - BC.z, 4), round(BC.y, 4)]   # the engine stands a model on its lowest point: this puts the gun back where it stood
    json.dump({"BC": list(BC), "BC_REST": list(bcN), "offset": off, "clips": {k: c["sec"] for k, c in CFG["clips"].items()}}, open(f"{OUT}/fp_{W}.json", "w"))
    print("OFFSET", off)
