# The creator's uploaded body for the bots, re-rigged: its own skeleton's rest pose does not sit on its mesh,
# so a fresh Mixamo-named skeleton is measured from the mesh's own skin weights (each joint where two
# limbs' weights meet), and the original weights are carried over (twists into limbs, cape into the chest,
# fingers into the hand). Every library clip then plays on it. Lightened for six soldiers on a tablet.
import bpy, re
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/workspace/omen/game.glb")
for n in ("Icosphere",):
    if n in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)
old = next(o for o in bpy.data.objects if o.type == "ARMATURE")
meshes = [o for o in bpy.data.objects if o.type == "MESH"]
base = lambda n: re.sub(r"_0\d*$|_\d+$", "", n)

# world-space deformed points and their weights by base group name
pts = []  # (pos, {base: w})
dg = bpy.context.evaluated_depsgraph_get()
for m in meshes:
    ev = m.evaluated_get(dg); me = ev.to_mesh()
    names = {g.index: base(g.name) for g in m.vertex_groups}
    for v, vo in zip(me.vertices, m.data.vertices):
        w = {}
        for g in vo.groups: w[names[g.group]] = w.get(names[g.group], 0) + g.weight
        pts.append((m.matrix_world @ v.co, w))
    ev.to_mesh_clear()
def joint(a, b, t=0.15):
    s, n = Vector(), 0
    for p, w in pts:
        if w.get(a, 0) > t and w.get(b, 0) > t: s += p; n += 1
    return s / n if n else None
def cen(a, t=0.5):
    s, n = Vector(), 0
    for p, w in pts:
        if w.get(a, 0) > t: s += p; n += 1
    return s / n if n else None
zs = [p.z for p, _ in pts]; print("MESH Z", min(zs), max(zs))

J = {}
for s, S in (("L", "Left"), ("R", "Right")):
    J[S+"UpLeg"] = joint("Pelvis", s+"_Hip") or joint("Pelvis", s+"_Hip_Twst1")
    J[S+"Leg"] = joint(s+"_Hip", s+"_Knee") or joint(s+"_Hip_Twst3", s+"_Knee")
    J[S+"Foot"] = joint(s+"_Knee", s+"_Foot")
    J[S+"ToeBase"] = joint(s+"_Foot", s+"_Toe")
    J[S+"ToeEnd"] = cen(s+"_Toe")
    J[S+"Shoulder"] = joint("Spine4", s+"_Clavicle")
    J[S+"Arm"] = joint(s+"_Clavicle", s+"_Shoulder", 0.05) or joint(s+"_Clavicle", s+"_Shoulder_Twst1", 0.05) or joint("Spine4", s+"_Shoulder", 0.05)
    if J[S+"Arm"] is None:  # where the collarbone's weight ends along the line toward the elbow
        J[S+"Arm"] = J[S+"Shoulder"].lerp(J[S+"ForeArm"], 0.3)
    J[S+"ForeArm"] = joint(s+"_Shoulder", s+"_Elbow") or joint(s+"_Shoulder_Twst3", s+"_Elbow")
    J[S+"Hand"] = joint(s+"_Elbow", s+"_Hand") or joint(s+"_Elbow_Twst3", s+"_Hand")
    J[S+"HandEnd"] = cen(s+"_Middle2") or cen(s+"_Hand")
J["Spine"] = joint("Pelvis", "Spine1"); J["Spine1"] = joint("Spine1", "Spine2") or joint("Spine2", "Spine3")
J["Spine2"] = joint("Spine3", "Spine4") or joint("Spine2", "Spine3"); J["Neck"] = joint("Spine4", "Neck"); J["Head"] = joint("Neck", "Head")
J["HeadEnd"] = Vector((J["Head"].x, J["Head"].y, max(zs)))
J["Hips"] = (J["LeftUpLeg"] + J["RightUpLeg"]) / 2; J["Hips"].z = (J["Hips"].z + J["Spine"].z) / 2
for k, v in J.items(): print("J", k, None if v is None else tuple(round(c, 3) for c in v))
missing = [k for k, v in J.items() if v is None]
assert not missing, missing

# the new skeleton, rest = the mesh as it stands
arm_data = bpy.data.armatures.new("Armature"); arm = bpy.data.objects.new("Armature", arm_data)
bpy.context.scene.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT"); eb = arm_data.edit_bones
def bone(name, head, tail, parent=None):
    b = eb.new("mixamorig:" + name); b.head = head; b.tail = tail if (tail - head).length > 0.01 else head + Vector((0, 0, 0.05)); b.roll = 0
    if parent: b.parent = eb["mixamorig:" + parent]
    return b
bone("Hips", J["Hips"], J["Spine"]); bone("Spine", J["Spine"], J["Spine1"], "Hips"); bone("Spine1", J["Spine1"], J["Spine2"], "Spine")
bone("Spine2", J["Spine2"], J["Neck"], "Spine1"); bone("Neck", J["Neck"], J["Head"], "Spine2"); bone("Head", J["Head"], J["HeadEnd"], "Neck")
for S in ("Left", "Right"):
    bone(S+"Shoulder", J[S+"Shoulder"], J[S+"Arm"], "Spine2"); bone(S+"Arm", J[S+"Arm"], J[S+"ForeArm"], S+"Shoulder")
    bone(S+"ForeArm", J[S+"ForeArm"], J[S+"Hand"], S+"Arm"); bone(S+"Hand", J[S+"Hand"], J[S+"HandEnd"], S+"ForeArm")
    bone(S+"UpLeg", J[S+"UpLeg"], J[S+"Leg"], "Hips"); bone(S+"Leg", J[S+"Leg"], J[S+"Foot"], S+"UpLeg")
    bone(S+"Foot", J[S+"Foot"], J[S+"ToeBase"], S+"Leg"); bone(S+"ToeBase", J[S+"ToeBase"], J[S+"ToeEnd"], S+"Foot")
bpy.ops.object.mode_set(mode="OBJECT")

# carry the weights over
def target(b):
    if b in ("Pelvis", "Holster") or "Foot_IKpv" in b: return "Hips"
    if b == "Spine1": return "Spine"
    if b in ("Spine2", "Spine3"): return "Spine1"
    if b == "Spine4" or b.startswith(("Cape", "L_Cape", "R_Cape")): return "Spine2"
    if b in ("Neck", "Collar"): return "Neck"
    if b in ("Head", "L_Hood", "R_Hood"): return "Head"
    m = re.match(r"([LR])_(.*)", b)
    if not m: return "Spine2"
    S = "Left" if m.group(1) == "L" else "Right"; r = m.group(2)
    if r.startswith("Clavicle"): return S+"Shoulder"
    if r.startswith("Shoulder"): return S+"Arm"
    if r.startswith("Elbow"): return S+"ForeArm"
    if r.startswith(("Hand", "Thumb", "Index", "Middle", "Ring", "Pinky", "Weapon")): return S+"Hand"
    if r.startswith("Hip"): return S+"UpLeg"
    if r.startswith("Knee"): return S+"Leg"
    if r.startswith("Foot"): return S+"Foot"
    if r.startswith("Toe"): return S+"ToeBase"
    return "Hips"
for m in meshes:
    mw = m.matrix_world.copy()
    dgm = m.evaluated_get(dg).to_mesh()
    co = [mw @ v.co for v in dgm.vertices]; m.evaluated_get(dg).to_mesh_clear()
    names = {g.index: g.name for g in m.vertex_groups}
    acc = [dict() for _ in m.data.vertices]
    for v in m.data.vertices:
        for g in v.groups:
            t = "mixamorig:" + target(base(names[g.group])); acc[v.index][t] = acc[v.index].get(t, 0) + g.weight
    for md in list(m.modifiers): m.modifiers.remove(md)
    m.parent = None; m.matrix_world = mw
    for i, v in enumerate(m.data.vertices): v.co = m.matrix_world.inverted() @ co[i]  # bake the deformed rest into the mesh
    m.vertex_groups.clear()
    vg = {}
    for i, w in enumerate(acc):
        tot = sum(w.values()) or 1
        for t, x in w.items():
            if t not in vg: vg[t] = m.vertex_groups.new(name=t)
            vg[t].add([i], x / tot, "REPLACE")
    bpy.context.view_layer.objects.active = m; m.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    m.parent = arm; mod = m.modifiers.new("skin", "ARMATURE"); mod.object = arm
bpy.data.objects.remove(old, do_unlink=True)
for o in list(bpy.data.objects):
    if o.type == "EMPTY": bpy.data.objects.remove(o, do_unlink=True)
# one skinned mesh at ~4k triangles: six soldiers on a tablet skin and draw as six parts, not dozens
total = sum(len(m.data.polygons) for m in meshes); BUDGET = 4000  # her pick
for m in meshes:
    bpy.ops.object.select_all(action="DESELECT"); bpy.context.view_layer.objects.active = m; m.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode="OBJECT")
    r = min(1.0, BUDGET / total)
    if r < 1:
        d = m.modifiers.new("lighten", "DECIMATE"); d.ratio = r; d.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier="lighten")
    bpy.ops.object.vertex_group_limit_total(limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False)
bpy.ops.object.select_all(action="DESELECT")
for m in meshes: m.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]; bpy.ops.object.join()
body = meshes[0]
for i, s in enumerate(body.material_slots): pass
print("TRIS", body.name, len(body.data.polygons), "slots", len(body.material_slots), "from", total)
bpy.ops.export_scene.gltf(filepath="/workspace/omen/bot-body-lite.glb", export_apply=False)
