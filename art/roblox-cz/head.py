# РОБЛОКС-СПЕЦНАЗ R6 (creator 2026-12-05 «надо было делать прямо как на концепте»): built to concept-r6-spetsnaz:
# wide R6 blocks (torso 2 units, arms and legs 1), rounded head, black tiger camo, ghillie net to the shoulders,
# twin NVG on the helmet front, gas mask with dark green lenses, olive pouches, radio + antenna, stained tan patch,
# two olive bands on the left thigh, black cuffs and boots. NO weapon on the chest.
# Same bone names as the spetsnaz rig, joints moved to R6 places, so every clip drives it.
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
A = "/workspace/art/roblox-spetsnaz/"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=A + "src.glb")
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
for o in list(bpy.data.objects):
    if o.type != "ARMATURE": bpy.data.objects.remove(o, do_unlink=True)
MW = arm.matrix_world.copy(); MWi = MW.inverted()
# ---- R6 layout (metres; front −Y, the body's left +X). 1 unit = 0.35 m
U = 0.35
TW, TD = U, U / 2                  # torso half width (2 units wide), half depth
LEG_TOP, TORSO_TOP = 0.62, 1.24    # legs 0..0.62, torso 0.62..1.24
AX = TW + U * 0.39                 # arm centre line beside the torso
SZ = TORSO_TOP - 0.14              # shoulder pivot, inside the arm's top
NEW = {"Hips": (0, 0, 0.66), "Spine02": (0, 0, 0.76), "Spine01": (0, 0, 0.88), "Spine": (0, 0, 1.0),
  "neck": (0, 0, 1.22), "Head": (0, 0, 1.27), "head_end": (0, 0, 1.6), "headfront": (0, -0.3, 1.27)}
for s, sx in (("Left", 1), ("Right", -1)):
    NEW.update({s+"Shoulder": (0.08*sx, 0, SZ + 0.02), s+"Arm": (AX*sx, 0, SZ), s+"ForeArm": ((AX + 0.33)*sx, 0, SZ), s+"Hand": ((AX + 0.52)*sx, 0, SZ),
      s+"UpLeg": (U/2*sx, 0, 0.58), s+"Leg": (U/2*sx, 0, 0.33), s+"Foot": (U/2*sx, 0.02, 0.1), s+"ToeBase": (U/2*sx, -0.11, 0.03)})
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT")
eb = arm.data.edit_bones
for b in eb: b.use_connect = False
for b in eb:
    if b.name not in NEW: continue
    d = MWi.to_3x3() @ (Vector(NEW[b.name]) - MW @ b.head)
    b.head = b.head + d; b.tail = b.tail + d
bpy.ops.object.mode_set(mode="OBJECT")
def J(n): return MW @ arm.data.bones[n].head_local
# ---- materials
def img(name): i = bpy.data.images.load(A + "tex/" + name); i.pack(); return i
def mat(name, col=None, tex=None, rough=0.85, metal=0.0, alpha=False, emit=None, es=0.6):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if col: b.inputs["Base Color"].default_value = (*[(c/255)**2.2 for c in col], 1)
    if tex:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = img(tex); t.interpolation = "Closest"
        nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
        if alpha: nt.links.new(t.outputs["Alpha"], b.inputs["Alpha"]); m.blend_method = "CLIP"; m.use_backface_culling = False
    if emit: b.inputs["Emission Color"].default_value = (*[(c/255)**2.2 for c in emit], 1); b.inputs["Emission Strength"].default_value = es
    return m
M = dict(camo=mat("camo", tex="camo_body.png"), camo_arm=mat("camo_arm", tex="camo_arm.png"),
  black=mat("black", (14,14,15), rough=0.7), boot=mat("boot", (12,12,13), rough=0.55), rig=mat("rig", (22,23,23)),
  pouch=mat("pouch", (40,43,36)), olive=mat("olive", (70,74,58)), strap=mat("strap", (17,18,18)),
  mask=mat("mask", (20,21,22), rough=0.5), lens=mat("lens", (24,52,30), rough=0.06, emit=(10,30,14), es=0.25),
  nvglens=mat("nvglens", (120,150,135), rough=0.08, emit=(150,200,170), es=0.35), tan=mat("tan", (140,118,80), rough=0.7),
  helmet=mat("helmet", (26,27,24), rough=0.65), metal=mat("metal", (36,38,40), rough=0.4, metal=1.0),
  net=mat("net", tex="net.png", alpha=True), ghillie=mat("ghillie", tex="ghillie.png", alpha=True),
  patch=mat("patch", tex="patch.png"), headcore=mat("headcore", (20,21,22)))
PARTS = []
def finish(bm, name, material, bones, uvscale=1.3, place=None):
    if place is not None: bmesh.ops.transform(bm, matrix=place, verts=bm.verts[:])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    uv = bm.loops.layers.uv.new()
    for f in bm.faces:
        n = f.normal; ax = max(range(3), key=lambda i: abs(n[i])); a, b = [i for i in range(3) if i != ax]
        for l in f.loops: l[uv].uv = (l.vert.co[a] * uvscale, l.vert.co[b] * uvscale)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); me.materials.append(M[material])
    ob.parent = arm; ob.matrix_parent_inverse = MWi
    if isinstance(bones, str): ob.vertex_groups.new(name=bones).add(range(len(me.vertices)), 1.0, "REPLACE")
    else:
        gs = {}
        for v in me.vertices: gs.setdefault(bones(v.co), []).append(v.index)
        for bn, ids in gs.items(): ob.vertex_groups.new(name=bn).add(ids, 1.0, "REPLACE")
    ob.modifiers.new("skin", "ARMATURE").object = arm
    PARTS.append(ob); return ob
def box(name, mn, mx, material, bones, bevel=0.02, seamless=(), uvscale=1.3, seg=3):
    """axis box; seamless names the faces that meet a neighbour block ('x-','x+','z-','z+'): their rims stay sharp so two blocks read as one"""
    mn, mx = Vector(mn), Vector(mx); c = (mn + mx) / 2; s = mx - mn
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * s.x, v.co.y * s.y, v.co.z * s.z))
    if bevel:
        def on(v, f): i = "xyz".index(f[0]); return abs(v.co[i] - (s[i] / 2 if f[1] == "+" else -s[i] / 2)) < 1e-6
        edges = [e for e in bm.edges if not any(all(on(v, f) for v in e.verts) for f in seamless)]
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=seg, affect="EDGES", profile=0.5, clamp_overlap=True)
    return finish(bm, name, material, bones, uvscale, Matrix.Translation(c))
def cyl(name, c, axis, r, h, material, bone, verts=24, bevel=0.0, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r, depth=h)
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, affect="EDGES", profile=0.5, clamp_overlap=True)
    q = Z.rotation_difference(Vector(axis).normalized())
    return finish(bm, name, material, bone, place=Matrix.Translation(Vector(c)) @ q.to_matrix().to_4x4())
def sphere(name, c, s, material, bone, keep=None, seg=24):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1.0)
    if keep: bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keep(v.co)], context="VERTS")
    for v in bm.verts: v.co = Vector(c) + Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
    return finish(bm, name, material, bone, uvscale=4.0)
def card(name, pts, material, bone):
    bm = bmesh.new(); vs = [bm.verts.new(Vector(p)) for p in pts]; f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new()
    for l, u in zip(f.loops, ((0, 1), (1, 1), (1, 0), (0, 0))): l[uv].uv = u
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); me.materials.append(M[material])
    ob.parent = arm; ob.matrix_parent_inverse = MWi; ob.vertex_groups.new(name=bone).add(range(4), 1.0, "REPLACE")
    ob.modifiers.new("skin", "ARMATURE").object = arm; PARTS.append(ob); return ob
X, Y, Z = Vector((1,0,0)), Vector((0,1,0)), Vector((0,0,1))
spine = lambda co: "Spine02" if co.z < 0.8 else ("Spine01" if co.z < 0.95 else "Spine")