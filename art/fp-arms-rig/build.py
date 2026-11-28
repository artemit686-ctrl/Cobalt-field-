# Rigged first-person arms holding the creator's M4: one skinned file, its own clips (idle, reload, inspect).
# Source: /workspace/arms/arms.glb (the creator's arms, rigged), the M4 body + magazine glbs (art/m4/build.py).
# Frame: the M4's own glb frame (Blender Z up, barrel +Y); the game draws it like the old M4 (bottom-centre + offset).
# Hands sit exactly where the static arms sat (scripts/fps.js R_ARM / L_ARM), solved by IK from the shoulders.
import bpy, math, bmesh, json, sys
from mathutils import Vector, Matrix, Quaternion, Euler
OUT = "/workspace/fprig"; FPS = 30
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.fps = FPS
def b(v): return Vector((v[0], -v[2], v[1]))           # engine (x right, y up, z back) -> Blender
def Rb(yaw=0, pitch=0, roll=0):                        # engine YXZ euler (deg) -> Blender 4x4
    return (Matrix.Rotation(math.radians(yaw), 4, "Z") @ Matrix.Rotation(math.radians(pitch), 4, "X") @ Matrix.Rotation(math.radians(roll), 4, Vector((0, -1, 0))))
# ---------- the gun
def imp(path):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        if o.type == "MESH": mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    for o in new:
        if o.type != "MESH": bpy.data.objects.remove(o, do_unlink=True)
    return [o for o in new if o.name in bpy.data.objects]
body = imp(OUT + "/818edfb3581bf350108ed92c160e810affc930258d876d49f0a90eb923dce168.glb")
mag = imp(OUT + "/53a5d7faaf3bbee4c55f992700a7fa7634fb5257b250106cad9a32c5f47c47af.glb")
def bounds(objs):
    P = [o.matrix_world @ v.co for o in objs for v in o.data.vertices]
    return Vector([min(p[i] for p in P) for i in range(3)]), Vector([max(p[i] for p in P) for i in range(3)])
mn, mx = bounds(body); BC = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))   # where the game stood the old M4
mmn, mmx = bounds(mag); MAGC = (mmn + mmx) / 2
print("BC_M4", tuple(round(c, 4) for c in BC))
# ---------- the arms
bpy.ops.import_scene.gltf(filepath="/workspace/arms/arms.glb")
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
for o in amesh:
    o.parent = arm; o.matrix_parent_inverse = Matrix.Identity(4)
    if not any(m.type == "ARMATURE" for m in o.modifiers): o.modifiers.new("skin", "ARMATURE").object = arm
    for m in o.modifiers:
        if m.type == "ARMATURE": m.object = arm
def find(prefix): return next(bn.name for bn in arm.data.bones if bn.name.startswith(prefix + "_"))
SIDES = {
  "L": dict(sh="joint", el="joint2", wr="joint3", hd="joint4", fingers=[["joint5","joint18","joint19"],["joint6","joint7","joint8"],["joint10","joint11","joint12"],["joint14","joint15","joint16"]], thumb=["joint21","joint22"], sign=-1,
            at=(-0.035, -0.015, -0.19), rot=(-30, 40, -10), shoulder="joint_00"),
  "R": dict(sh="joint24", el="joint25", wr="joint26", hd="joint27", fingers=[["joint28","joint29","joint30"],["joint32","joint33","joint34"],["joint36","joint37","joint38"],["joint40","joint41","joint42"]], thumb=["joint44","joint45"], sign=1,
            at=(0.036, -0.09, 0.185), rot=(15, 18, 0), shoulder=None),
}
SIDES["L"]["shoulder"] = "joint_00"; SIDES["R"]["shoulder"] = find("joint24")
SIDES["L"]["el"] = find("joint2"); SIDES["R"]["el"] = find("joint25")
for S in SIDES.values(): S["wr"] = find(S["wr"]); S["hd"] = find(S["hd"])
# the old static-arm pipeline, replayed to learn where each hand stood in the game (wrist frame + bottom-centre)
def turn(name, world_axis, deg):
    pb = arm.pose.bones[name]; bn = pb.bone
    ax = (bn.matrix_local.to_3x3().inverted() @ Vector(world_axis)).normalized()
    pb.rotation_mode = "QUATERNION"; pb.rotation_quaternion = Quaternion(ax, math.radians(deg)) @ pb.rotation_quaternion
for k, S in SIDES.items():
    for chain in S["fingers"]:
        for j, n in enumerate(chain): turn(find(n), (0, 1, 0), S["sign"] * (45 if j == 0 else 60))
    for n in S["thumb"]: turn(find(n), (0, 0, 1), S["sign"] * 40)
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
HAND = {}
for k, S in SIDES.items():
    w = arm.pose.bones[S["wr"]].head.copy(); h = arm.pose.bones[S["hd"]].head.copy(); d = (h - w).normalized()
    Rd = d.rotation_difference(Vector((0, 1, 0))).to_matrix().to_4x4()
    F = Rd @ Matrix.Translation(-w)
    pts = []
    for m in amesh:
        up = {g.index for g in m.vertex_groups if g.name.startswith(("joint_00", "joint24_"))}
        ev = m.evaluated_get(dg); me = ev.to_mesh()
        orig = m.data
        for i, v in enumerate(me.vertices):
            ov = orig.vertices[i] if i < len(orig.vertices) else None
            if ov and sum(g.weight for g in ov.groups if g.group in up) > 0.5: continue
            p = m.matrix_world @ v.co
            side = "L" if p.x < 0 else "R"
            if side == k: pts.append(F @ p)
        ev.to_mesh_clear()
    lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
    bc = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    T = Matrix.Translation(BC + b(S["at"])) @ Rb(*S["rot"]) @ Matrix.Translation(-bc) @ F
    HAND[k] = T @ arm.pose.bones[S["wr"]].matrix      # the hand bone's frame where the game drew it (gun at rest)
    print("HAND", k, tuple(round(c, 3) for c in HAND[k].translation))
# ---------- shoulders: the rig moved so the arms come up from below the screen
CAM = BC + b((-0.115, 0.225, 0.47))
shL = arm.data.bones[SIDES["L"]["shoulder"]].head_local.copy(); shR = arm.data.bones[SIDES["R"]["shoulder"]].head_local.copy()
mid = (shL + shR) / 2
place = Matrix.Translation(BC + Vector((-0.09, -0.24, -0.13))) @ Matrix.Rotation(math.radians(-22), 4, "Z") @ Matrix.Translation(-mid)
# move rig + skin together (data transform), so rest = placed
arm.data.transform(place)
for o in amesh: o.data.transform(place)
# tidy tails so IK chains run shoulder->elbow->wrist
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT")
eb = arm.data.edit_bones
for S in SIDES.values():
    s, e, w = eb[S["shoulder"]], eb[S["el"]], eb[S["wr"]]
    s.use_connect = e.use_connect = w.use_connect = False
    s.tail = e.head.copy(); e.tail = w.head.copy()
g = eb.new("gun"); g.head = BC; g.tail = BC + Vector((0, 0.1, 0)); g.roll = 0
mg = eb.new("mag"); mg.head = MAGC; mg.tail = MAGC + Vector((0, 0.06, 0)); mg.roll = 0; mg.parent = g
root = eb.get("_rootJoint")
if root: g.parent = root
bpy.ops.object.mode_set(mode="OBJECT")
for o in body + mag:
    vg = o.vertex_groups.new(name="gun" if o in body else "mag"); vg.add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
    o.parent = arm; o.matrix_parent_inverse = arm.matrix_world.inverted()
    o.modifiers.new("skin", "ARMATURE").object = arm
print("SHOULDERS", tuple(round(c,3) for c in (place @ shL)), tuple(round(c,3) for c in (place @ shR)), "CAM", tuple(round(c,3) for c in CAM))
# ---------- targets (children of the gun bone) and constraints
def empty(name, parent_bone=None):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.empty_display_size = 0.03
    if parent_bone: e.parent = arm; e.parent_type = "BONE"; e.parent_bone = parent_bone
    return e
bpy.context.view_layer.update()
P_REST = Matrix.Translation(BC + Vector((0, 0.1, 0)))   # the gun bone's tail frame at rest
TGT = {}
for k, S in SIDES.items():
    t = empty("tgt_" + k, "gun"); t.matrix_parent_inverse = Matrix.Identity(4); t.matrix_basis = P_REST.inverted() @ HAND[k]; TGT[k] = t
    sh = place @ (shL if k == "L" else shR)
    pole = empty("pole_" + k); out = -1 if k == "L" else 1
    pole.location = sh + Vector((0.35 * out, 0.15, -0.45))
    pbE = arm.pose.bones[S["el"]]; ik = pbE.constraints.new("IK"); ik.target = t; ik.chain_count = 2; ik.pole_target = pole; ik.pole_angle = math.radians(-90)
    pbW = arm.pose.bones[S["wr"]]; cr = pbW.constraints.new("COPY_ROTATION"); cr.target = t
    S["sh_world"] = sh
# ---------- clips
pg = arm.pose.bones["gun"]; pm = arm.pose.bones["mag"]
for pb in arm.pose.bones: pb.rotation_mode = "QUATERNION"
def lerp(a, c, u): return [x + (y - x) * u for x, y in zip(a, c)]
def ss(x): return x * x * (3 - 2 * x)
def track(keys, u):   # keys: [(u, [values...])]
    for i in range(len(keys) - 1):
        u0, a = keys[i]; u1, c = keys[i + 1]
        if u <= u1: return lerp(a, c, ss(max(0, min(1, (u - u0) / ((u1 - u0) or 1)))))
    return keys[-1][1]
Z7 = [0, 0, 0, 0, 0, 0]
CLIPS = {
  # gun: [x, y, z (engine, m), yaw, pitch, roll (deg)]; left: [x, y, z, yaw, pitch, roll] offset of the left hand in the gun's frame
  "idle": dict(sec=3.0, loop=True,
    gun=[(0, Z7), (0.5, [0, 0.0025, 0, 0, 0.5, 0.3]), (1, Z7)],
    left=[(0, Z7), (0.5, [0, 0.002, 0, 0, 0, 0]), (1, Z7)]),
  "reload": dict(sec=2.2, loop=False,
    gun=[(0, Z7), (0.12, [-0.02, 0.02, 0, 6, 8, -24]), (0.66, [-0.02, 0.025, 0, 6, 10, -26]), (0.72, [-0.01, 0.03, 0, 4, 14, -18]), (0.8, [0.0, 0.01, 0.01, 0, 6, -6]), (0.86, [0.0, 0.0, 0.02, 0, 4, -4]), (1, Z7)],
    left=[(0, Z7), (0.1, [0.06, -0.12, 0.17, 20, -30, 40]), (0.18, [0.06, -0.12, 0.17, 20, -30, 40]), (0.28, [0.06, -0.24, 0.2, 25, -40, 50]),
          (0.34, [-0.12, -0.22, 0.24, 30, -50, 40]), (0.44, [-0.08, -0.45, 0.3, 30, -60, 40]), (0.52, [-0.08, -0.45, 0.3, 30, -60, 40]),
          (0.64, [0.06, -0.25, 0.2, 25, -40, 50]), (0.71, [0.06, -0.12, 0.17, 20, -30, 40]), (0.75, [0.06, -0.13, 0.17, 20, -30, 40]),
          (0.8, [0.03, 0.06, 0.4, 0, -10, 0]), (0.84, [0.03, 0.06, 0.47, 0, -10, 0]), (0.88, [0.03, 0.06, 0.4, 0, -10, 0]), (1, Z7)],
    mag=dict(grab=0.18, toss=0.31, fresh=0.44, seat=0.71)),
  "inspect": dict(sec=3.2, loop=False,
    gun=[(0, Z7), (0.18, [-0.06, 0.05, -0.03, 50, 10, 35]), (0.42, [-0.06, 0.05, -0.03, 56, 8, 40]), (0.55, [-0.03, 0.07, -0.04, -18, 22, -65]), (0.8, [-0.03, 0.06, -0.04, -22, 18, -70]), (1, Z7)],
    left=[(0, Z7), (1, Z7)]),
}
def gun_mat(v):   # pose of the gun bone (rest axes == armature axes)
    return Matrix.Translation(b(v[:3])) @ Rb(*v[3:])
def set_left(v):
    p = HAND["L"].translation
    M = Matrix.Translation(b(v[:3])) @ Matrix.Translation(p) @ Rb(*v[3:]) @ Matrix.Translation(-p) @ HAND["L"]
    TGT["L"].matrix_basis = P_REST.inverted() @ M
arm.animation_data_create()
for name, C in CLIPS.items():
    N = round(C["sec"] * FPS)
    act = bpy.data.actions.new(name); act.use_fake_user = True; arm.animation_data.action = act
    TGT["L"].animation_data_clear(); 
    for f in range(0, N + 1):
        u = f / N
        G = gun_mat(track(C["gun"], u)); pg.location = G.translation; pg.rotation_quaternion = G.to_quaternion()
        pg.keyframe_insert("location", frame=f + 1); pg.keyframe_insert("rotation_quaternion", frame=f + 1)
        set_left(track(C["left"], u)); TGT["L"].keyframe_insert("location", frame=f + 1); TGT["L"].keyframe_insert("rotation_euler", frame=f + 1)
    sc.frame_start, sc.frame_end = 1, N + 1
    bpy.ops.object.select_all(action="DESELECT"); arm.select_set(True); bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="POSE"); bpy.ops.pose.select_all(action="SELECT")
    bpy.ops.nla.bake(frame_start=1, frame_end=N + 1, only_selected=True, visual_keying=True, clear_constraints=False, use_current_action=True, bake_types={"POSE"})
    bpy.ops.object.mode_set(mode="OBJECT")
    C["action"] = arm.animation_data.action; C["action"].name = name; C["N"] = N
# constraints off: the baked keys are the motion now
for S in SIDES.values():
    for n in (S["el"], S["wr"]):
        for c in list(arm.pose.bones[n].constraints): arm.pose.bones[n].constraints.remove(c)
# ---------- the magazine rides the left hand through the reload
C = CLIPS["reload"]; arm.animation_data.action = C["action"]; N = C["N"]; MG = C["mag"]
def lw(f): sc.frame_set(f); bpy.context.view_layer.update(); return arm.matrix_world @ arm.pose.bones[SIDES["L"]["wr"]].matrix
def magw(f): sc.frame_set(f); bpy.context.view_layer.update(); return arm.matrix_world @ pm.matrix
fg = round(MG["grab"] * N) + 1; OFF = lw(fg).inverted() @ magw(fg)
ft = round(MG["toss"] * N) + 1; ff = round(MG["fresh"] * N) + 1; fs = round(MG["seat"] * N) + 1
toss0 = lw(ft) @ OFF
fc = act_fc = None
rows = {}
for f in range(1, N + 2):
    if fg <= f < ft or ff <= f < fs: W = lw(f) @ OFF
    elif ft <= f < ff:
        t = (f - ft) / FPS; W = Matrix.Translation(Vector((-1.4 * t, 0.4 * t, 0.9 * t - 4.9 * t * t))) @ toss0 @ Matrix.Rotation(t * 9, 4, "Y")
    else: continue
    rows[f] = W
for f, W in rows.items():
    sc.frame_set(f); bpy.context.view_layer.update()
    pm.matrix = arm.matrix_world.inverted() @ W; bpy.context.view_layer.update()
    pm.keyframe_insert("location", frame=f); pm.keyframe_insert("rotation_quaternion", frame=f)
for f in (fs, fs + 1):  # back home, seated
    pm.location = (0, 0, 0); pm.rotation_quaternion = (1, 0, 0, 0); pm.keyframe_insert("location", frame=f); pm.keyframe_insert("rotation_quaternion", frame=f)
def fcurves(act):
    if hasattr(act, "fcurves"): return list(act.fcurves)
    out = []
    for L in act.layers:
        for st in L.strips:
            for cb in st.channelbags: out += list(cb.fcurves)
    return out
for fcv in fcurves(C["action"]):
    if 'pose.bones["mag"]' in fcv.data_path:
        for kp in fcv.keyframe_points: kp.interpolation = "LINEAR"
for o in list(bpy.data.objects):
    if o.type == "EMPTY": bpy.data.objects.remove(o, do_unlink=True)
# ---------- proofs from the game's eye
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_fit = "VERTICAL"; cam.data.angle = math.radians(52); cam.data.clip_start = 0.02
cam.location = CAM; cam.rotation_euler = (math.radians(90 - 3), 0, 0)
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); sun.data.energy = 3; sun.rotation_euler = (0.8, 0.3, 0.4); sc.collection.objects.link(sun)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.5, 0.42, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.6
sc.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y = 640, 300
shots = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["idle:0", "reload:0.15", "reload:0.3", "reload:0.48", "reload:0.6", "reload:0.82", "inspect:0.3", "inspect:0.7"]
side = "--side" in shots
for s in shots:
    if s == "--side": continue
    clip, u = s.split(":"); u = float(u); Cc = CLIPS[clip]; arm.animation_data.action = Cc["action"]
    sc.frame_set(round(u * Cc["N"]) + 1)
    sc.render.filepath = f"/tmp/fprig/{clip}_{u:.2f}.png"; bpy.ops.render.render(write_still=True)
# side view for the arms' line
cam.location = BC + Vector((0.9, -0.3, 0.05)); cam.rotation_euler = (math.radians(88), 0, math.radians(90)); cam.data.angle = math.radians(60)
arm.animation_data.action = CLIPS["idle"]["action"]; sc.frame_set(1); sc.render.filepath = "/tmp/fprig/side.png"; bpy.ops.render.render(write_still=True)
cam.location = BC + Vector((-0.9, -0.3, 0.05)); cam.rotation_euler = (math.radians(88), 0, math.radians(-90))
sc.render.filepath = "/tmp/fprig/side_l.png"; bpy.ops.render.render(write_still=True)
# ---------- export
bpy.ops.object.select_all(action="DESELECT")
for o in [arm] + amesh + body + mag: o.select_set(True)
arm.animation_data.action = CLIPS["idle"]["action"]; sc.frame_set(1)
bpy.ops.export_scene.gltf(filepath=OUT + "/fp_m4.glb", use_selection=True, export_animation_mode="ACTIONS", export_force_sampling=True, export_apply=False)
# rest-pose bounds, for the game's offset
for pb in arm.pose.bones: pb.matrix_basis = Matrix.Identity(4)
arm.animation_data.action = None; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
P = []
for o in amesh + body + mag:
    ev = o.evaluated_get(dg); me = ev.to_mesh(); P += [o.matrix_world @ v.co for v in me.vertices]; ev.to_mesh_clear()
lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)])
bcN = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
json.dump({"BC_M4": list(BC), "BC_REST": list(bcN), "clips": {k: c["sec"] for k, c in CLIPS.items()}}, open(OUT + "/fp_m4.json", "w"))
print("BC_REST", tuple(round(c, 4) for c in bcN))
