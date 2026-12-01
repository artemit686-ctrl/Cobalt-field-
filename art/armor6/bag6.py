# РЮКЗАК на костюме ур.6 (creator 2026-12-01 «рюкзак тоже поправь»): the pack set on his Spine2 as the template did,
# then slid back until its front rests on the refit suit's back (art/armor6/fit6.py), skinned to Spine2.
import bpy, os
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
OUT = "/workspace/armor6fit"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/workspace/czsoldier/cz_soldier.glb")
for o in list(bpy.context.scene.objects):
    if o.name.startswith("Icosphere"): bpy.data.objects.remove(o)
rig = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
CHAR = [o for o in bpy.context.scene.objects if o.type == "MESH"]
def imp(f):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f)
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        if o.type != "MESH": continue
        o.data.transform(o.matrix_world) if o.parent is None else None
    return [o for o in new if o.type == "MESH"], [o for o in new if o.type != "MESH"]
sm, sx = imp(OUT + "/a6_suit.glb")
for o in sx:
    if o.type == "ARMATURE": o.hide_render = True
dg = bpy.context.evaluated_depsgraph_get()
SV = []
for o in sm:
    SV += [(o.matrix_world @ v.co)[:] for v in o.data.vertices]
SV = np.array(SV); print("SUIT", SV.min(0).round(3), SV.max(0).round(3))
bm, bx = imp(OUT + "/bag_src.glb")
for o in bx: bpy.data.objects.remove(o)
for o in bm:
    mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
bpy.ops.object.select_all(action="DESELECT")
for o in bm: o.select_set(True)
bpy.context.view_layer.objects.active = bm[0]
if len(bm) > 1: bpy.ops.object.join()
G = bpy.context.view_layer.objects.active; G.name = "a6_bag"
G.data.transform(G.matrix_world); G.matrix_world = Matrix()
B = rig.matrix_world @ rig.data.bones["Spine2"].matrix_local
C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
G.data.transform(B @ Matrix.Translation((0, -.30, -.13)) @ C)
import bmesh as _b0   # the frame's bottom bar and legs hung at his seat: every loose part lying wholly under the pack goes (creator 2026-12-01 «что за хрень у меня на жопе»)
bb = _b0.new(); bb.from_mesh(G.data); bb.verts.ensure_lookup_table(); zmin = min(v.co.z for v in bb.verts); seen = set(); cut = []; ISL = []
for v0 in bb.verts:
    if v0 in seen: continue
    isl, st = [], [v0]; seen.add(v0)
    while st:
        v = st.pop(); isl.append(v)
        for e in v.link_edges:
            o = e.other_vert(v)
            if o not in seen: seen.add(o); st.append(o)
    if max(v.co.z for v in isl) < zmin + .2: cut += isl
    else: ISL.append(isl)
# then «убери торчащую хрень у меня из жопы»: the frame's poles and plates that hang below the pack body go too
main = max(ISL, key=len); mz = min(v.co.z for v in main)
for isl in ISL:
    if isl is main: continue
    xs = [v.co.x for v in isl]; ys = [v.co.y for v in isl]; zs = [v.co.z for v in isl]
    d = sorted((max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs)))
    thin = d[1] < .04 and d[2] > .15          # a pole: thin across, long along
    low = min(zs) < mz - .03                  # hangs below the pack body
    if thin or low: cut += isl
print("ISLANDS", len(ISL), "main bottom", round(mz, 3))
_b0.ops.delete(bb, geom=cut, context="VERTS"); bb.to_mesh(G.data); bb.free(); print("CUT", len(cut), "verts")
V = np.array([v.co[:] for v in G.data.vertices]); print("BAG0", V.min(0).round(3), V.max(0).round(3))
# his back is +Y. find the suit's back surface over the bag's height and width, rest the pack 1 cm behind it
z0, z1 = V[:, 2].min(), V[:, 2].max(); xm = np.abs(V[:, 0]).max()
band = SV[(SV[:, 2] > z0) & (SV[:, 2] < z1) & (np.abs(SV[:, 0]) < xm)]
import bmesh as _bm
bmS = _bm.new()
for o in sm:
    t = o.data.copy(); t.transform(o.matrix_world); bmS.from_mesh(t)
bvS = BVHTree.FromBMesh(bmS); hits = []
for zz in np.linspace(z0 + .1 * (z1 - z0), z1 - .1 * (z1 - z0), 7):
    for xx in (-.12, 0, .12):
        h = bvS.ray_cast(Vector((xx, 1.5, zz)), Vector((0, -1, 0)), 2.0)
        if h[0] is not None: hits.append(h[0].y)
print("HITS", np.round(hits, 3))
back = float(np.percentile(hits, 50)) if hits else .2
dy = (back + .03) - float(np.percentile(V[:, 1], 40))  # the pack body, not its straps, rests on his back
# keep the pack's top under his shoulders/helmet: no higher than suit shoulder line
G.data.transform(Matrix.Translation((0, dy, 0)))
print("BAG shift cm", round(dy * 100, 1), "back", round(back, 3))
# the pack takes the suit back's own weights (trunk bones alone), so it bends with the back it rests on (creator 2026-12-01 «ты уверена что рюкзак прижат?»)
SRC = max(sm, key=lambda o: len(o.data.vertices))
for x in bpy.context.view_layer.objects: x.select_set(False)
md = G.modifiers.new("dt", "DATA_TRANSFER"); md.object = SRC; md.use_vert_data = True; md.data_types_verts = {"VGROUP_WEIGHTS"}
md.vert_mapping = "NEAREST"; md.layers_vgroup_select_src = "ALL"; md.layers_vgroup_select_dst = "NAME"
G.select_set(True); bpy.context.view_layer.objects.active = G
bpy.ops.object.datalayout_transfer(modifier="dt"); bpy.ops.object.modifier_apply(modifier="dt")
trunk = ("Hips", "Spine", "Spine1", "Spine2", "Neck"); idx = {g.index: g.name for g in G.vertex_groups}
for v in G.data.vertices:
    ws = {idx[g.group]: g.weight for g in v.groups}; t = sum(w for n, w in ws.items() if n in trunk)
    for n, w in ws.items():
        if n not in trunk: G.vertex_groups[n].remove([v.index])
        elif t > 0: G.vertex_groups[n].add([v.index], w / t, "REPLACE")
    if t == 0: (G.vertex_groups.get("Spine2") or G.vertex_groups.new(name="Spine2")).add([v.index], 1.0, "REPLACE")
# creator 2026-12-01 «рюкзак отдели от тела, и просто прикрепи к телу чтобы он не гнулся»: every vertex rides Spine2 alone, so the pack moves as one rigid piece
# then «рюкзак ровнее»: on Spine2 it swung with the chest the rifle aims by; it rides Spine1, below the aim
for g in list(G.vertex_groups):
    if g.name != "Spine1": G.vertex_groups.remove(g)
(G.vertex_groups.get("Spine1") or G.vertex_groups.new(name="Spine1")).add(list(range(len(G.data.vertices))), 1.0, "REPLACE")
print("BAG groups", [g.name for g in G.vertex_groups])
G.parent = rig; G.matrix_parent_inverse = rig.matrix_world.inverted(); G.modifiers.new("skin", "ARMATURE").object = rig
for x in bpy.context.view_layer.objects: x.select_set(False)
G.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
bpy.ops.export_scene.gltf(filepath=OUT + "/a6_bag_fit.glb", use_selection=True, export_format="GLB", export_skins=True, export_animations=False,
                          export_apply=False, export_yup=True, export_image_format="JPEG", export_jpeg_quality=85, export_morph=False)
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 10; sc.render.resolution_x = 520; sc.render.resolution_y = 800
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[1].default_value = .5
for loc, e in (((2, -3, 3), 500), ((-2, 3, 2.5), 400), ((3, 2, 1.5), 200)):
    bpy.ops.object.light_add(type="AREA", location=loc); L = bpy.context.object; L.data.energy = e; L.data.size = 2
    L.rotation_euler = (Vector((0, 0, 1.2)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
pb = rig.pose.bones
for b in ("Spine", "Spine1", "Spine2"):
    pb[b].rotation_mode = "XYZ"; pb[b].rotation_euler = (__import__("math").radians(12), 0, 0)
S2 = [o for o in sm]
bpy.context.view_layer.update()
for v, loc in (("back", (-1.0, 3.0, 1.4)), ("side", (3.6, .4, 1.3))):
    bpy.ops.object.camera_add(location=loc); c = bpy.context.object; c.data.lens = 42
    c.rotation_euler = (Vector((0, .3, 1.0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.camera = c
    sc.render.filepath = f"{OUT}/bag_{v}.png"; bpy.ops.render.render(write_still=True)
