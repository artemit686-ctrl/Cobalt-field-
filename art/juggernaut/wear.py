# ДЖАГГЕРНАУТ: броня и шлем как НОСИМЫЕ вещи (creator 2026-12-08 «выбить броню и шлем джагернаута с шансом 3%, чтобы броня поддерживала все анимации»).
# The creator's suit + helmet fitted on the CZ fighter at the PLAYER's own size (S=1: the suit shrinks 1/1.05 instead of the man growing),
# suit weights copied from his body, helmet whole on Head. Exports /workspace/jug/wear_suit.glb and wear_helm.glb, each skinned to a copy of Human.rig.
import bpy, math, os, sys
from mathutils import Vector, Matrix
J = "/workspace/jug"; PROOF = J + "/wproof"; os.makedirs(PROOF, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=J + "/cz.glb")
rig = bpy.data.objects["Human.rig"]
body = [o for o in bpy.data.objects if o.type == "MESH"]
def obj(path):
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.wm.obj_import(filepath=path, forward_axis="Y", up_axis="Z")
    o = bpy.context.selected_objects[0]
    o.scale = (0.01 / 1.05,) * 3; o.rotation_euler = (0, 0, math.radians(-90))
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o
suit = obj(J + "/bsrc/body_juggernaut_nohelmet_LOD0.obj")
def band(vs, z0, z1, xm): s = [v for v in vs if z0 < v.z < z1 and abs(v.x) < xm]; return (min(v.y for v in s) + max(v.y for v in s)) / 2
fv = [o.matrix_world @ v.co for o in body if o.name != "glasses" for v in o.data.vertices]
sv = [v.co for v in suit.data.vertices]
k = 1 / 1.05
dy = (band(fv, 0.45 * k, 0.55 * k, 0.3) - band(sv, 0.45 * k, 0.55 * k, 0.3) + band(fv, 1.25 * k, 1.35 * k, 0.2) - band(sv, 1.25 * k, 1.35 * k, 0.2)) / 2
suit.data.transform(Matrix.Translation((0, dy, 0)))
helm = obj(J + "/hsrc/dub_juggernaut_helmet_LOD0.obj")
# creator 2026-12-08 «шлем джагернаута криво надет»: its visor pointed at his right ear; a quarter turn puts the face forward
helm.data.transform(Matrix.Rotation(math.radians(90), 4, "Z"))
TEX = {"mtl_jugg_upperbody": "upperbody", "mtl_jugg_lowerbody": "lowerbody", "mtl_jugg_loadout": "gear", "mtl_jugg_headgear": "headgear", "mtl_jugg_alpha": "alpha"}
for o in (suit, helm):
    for m in o.data.materials:
        kk = TEX[m.name]; m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
        c = nt.nodes.new("ShaderNodeTexImage"); c.image = bpy.data.images.load(f"{J}/tex/juggernaut_{kk}_col.tga.png")
        nt.links.new(c.outputs[0], b.inputs["Base Color"])
        if kk == "alpha": nt.links.new(c.outputs[1], b.inputs["Alpha"]); m.blend_method = "CLIP"
        if os.path.exists(f"{J}/tex/juggernaut_{kk}_nml.tga.png"):
            n = nt.nodes.new("ShaderNodeTexImage"); n.image = bpy.data.images.load(f"{J}/tex/juggernaut_{kk}_nml.tga.png"); n.image.colorspace_settings.name = "Non-Color"
            nm = nt.nodes.new("ShaderNodeNormalMap"); nt.links.new(n.outputs[0], nm.inputs["Color"]); nt.links.new(nm.outputs[0], b.inputs["Normal"])
        b.inputs["Roughness"].default_value = 0.55; b.inputs["Metallic"].default_value = 0.35
        m.name = "jugg_" + kk
# helmet: centred over his head, sitting on top
hd = [o.matrix_world @ v.co for o in body if o.name in ("Human", "glasses") for v in o.data.vertices if (o.matrix_world @ v.co).z > 1.56 * k]
hc = sum(hd, Vector()) / len(hd); top = max(v.z for v in hd)
hb = [v.co for v in helm.data.vertices]; mn = Vector([min(v[i] for v in hb) for i in range(3)]); mx = Vector([max(v[i] for v in hb) for i in range(3)])
hcen = (mn + mx) / 2
helm.data.transform(Matrix.Translation(Vector((hc.x, hc.y, top + 0.05 - mx.z)) - Vector((hcen.x, hcen.y, 0))))
# the alpha strap cards drew as black shards on the engine's skinned mesh: they go; the suit grows 2.5 cm along its normals so his own camo trousers stay under it
import bmesh
for o in (suit, helm):
    ai = [i for i, m in enumerate(o.data.materials) if m.name == "jugg_alpha"]
    if ai:
        bm = bmesh.new(); bm.from_mesh(o.data); kill = [f for f in bm.faces if f.material_index in ai]
        bmesh.ops.delete(bm, geom=kill, context="FACES"); bm.to_mesh(o.data); bm.free(); print("ALPHA cut", o.name, len(kill))
bm = bmesh.new(); bm.from_mesh(suit.data); bm.normal_update()
grp = {}  # the mesh is split at every UV seam: verts at one spot move together along their shared normal, or the plates tear apart
for v in bm.verts: grp.setdefault(tuple(round(c, 4) for c in v.co), []).append(v)
for vs in grp.values():
    n = sum((v.normal for v in vs), Vector());
    if n.length > 1e-6: n.normalize(); d = n * 0.018
    else: d = Vector()
    for v in vs: v.co += d
bm.to_mesh(suit.data); bm.free()
# suit weights from his body
bpy.ops.object.select_all(action="DESELECT"); src = []
for o in body:
    if o.name == "glasses": continue
    d = o.copy(); d.data = o.data.copy(); bpy.context.scene.collection.objects.link(d); d.modifiers.clear(); src.append(d)
for d in src: d.select_set(True)
bpy.context.view_layer.objects.active = src[0]; bpy.ops.object.join(); srcm = src[0]
dt = suit.modifiers.new("dt", "DATA_TRANSFER"); dt.object = srcm; dt.use_vert_data = True; dt.data_types_verts = {"VGROUP_WEIGHTS"}
dt.vert_mapping = "POLYINTERP_NEAREST"; dt.layers_vgroup_select_src = "ALL"; dt.layers_vgroup_select_dst = "NAME"
bpy.ops.object.select_all(action="DESELECT"); bpy.context.view_layer.objects.active = suit; suit.select_set(True)
bpy.ops.object.datalayout_transfer(modifier="dt"); bpy.ops.object.modifier_apply(modifier="dt")
bpy.data.objects.remove(srcm)
bpy.ops.object.mode_set(mode="WEIGHT_PAINT"); bpy.ops.object.vertex_group_smooth(group_select_mode="ALL", factor=0.5, repeat=3)
bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False)
bpy.ops.object.mode_set(mode="OBJECT")
# one point, one weight set: copies of a point split at a UV seam take the average, or the plates open along the seams when he moves
grp = {}
for v in suit.data.vertices: grp.setdefault(tuple(round(c, 4) for c in v.co), []).append(v)
VG = suit.vertex_groups; fixed = 0
for vs in grp.values():
    if len(vs) < 2: continue
    acc = {}
    for v in vs:
        for g_ in v.groups: acc[g_.group] = acc.get(g_.group, 0) + g_.weight / len(vs)
    top = sorted(acc.items(), key=lambda kv: -kv[1])[:4]; tot = sum(w for _, w in top) or 1
    for v in vs:
        for g_ in list(v.groups): VG[g_.group].remove([v.index])
        for gi, w in top: VG[gi].add([v.index], w / tot, "REPLACE")
    fixed += 1
print("WELDED", fixed)
g = helm.vertex_groups.new(name="Head"); g.add(list(range(len(helm.data.vertices))), 1.0, "REPLACE")
for o in (suit, helm):
    o.parent = rig; o.matrix_parent_inverse = rig.matrix_world.inverted(); a = o.modifiers.new("skin", "ARMATURE"); a.object = rig
    for p in o.data.polygons: p.use_smooth = True
print("TRIS suit", sum(len(p.vertices) - 2 for p in suit.data.polygons), "helm", sum(len(p.vertices) - 2 for p in helm.data.polygons))
def export(o, path):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    o.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format="GLB", export_skins=True, export_animations=False,
        export_apply=False, export_yup=True, export_image_format="JPEG", export_jpeg_quality=85)
    print("EXPORT", path, os.path.getsize(path))
export(suit, J + "/wear_suit.glb"); export(helm, J + "/wear_helm.glb")
# proof: him under it, rest + stride
sc = bpy.context.scene; sc.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "CYCLES"
sc.render.resolution_x = sc.render.resolution_y = 600
w = bpy.data.worlds.new("w"); w.color = (0.55, 0.55, 0.55); sc.world = w
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = "ORTHO"; cam.data.ortho_scale = 2.2
for r in ((0.7, 0.2, 0.4), (1.2, 0, 3.4)):
    l = bpy.data.objects.new("l", bpy.data.lights.new("l", "SUN")); l.data.energy = 3; sc.collection.objects.link(l); l.rotation_euler = r
def shot(n, loc, rot):
    cam.location = loc; cam.rotation_euler = rot; sc.render.filepath = f"{PROOF}/{n}.png"; bpy.ops.render.render(write_still=True)
shot("front", (0, -6, 1.0), (math.pi / 2, 0, 0)); shot("side", (6, 0, 1.0), (math.pi / 2, 0, math.pi / 2))
pb = rig.pose.bones
for b, e in (("LeftUpLeg", (-35, 0, 0)), ("LeftLeg", (40, 0, 0)), ("RightUpLeg", (25, 0, 0)), ("RightArm", (0, 0, 60)), ("LeftArm", (-50, 0, 0)), ("Spine1", (15, 0, 0))):
    pb[b].rotation_mode = "XYZ"; pb[b].rotation_euler = [math.radians(x) for x in e]
bpy.context.view_layer.update()
shot("pose", (4.2, -4.2, 1.0), (math.pi / 2, 0, math.pi / 4))
# ONE body (v3, creator 2026-12-08 «что за дефекты брони»): the suit and his head in a single skinned file, so nothing of him pokes through and the engine
# measures a whole man. His faces below the collar go (gloves to boots are the suit's); head, balaclava and glasses stay under the helmet.
import bmesh as _bm
for o in body:
    b = _bm.new(); b.from_mesh(o.data); mw = o.matrix_world
    kill = [f for f in b.faces if (mw @ f.calc_center_median()).z < 1.40]
    _bm.ops.delete(b, geom=kill, context="FACES"); b.to_mesh(o.data); b.free()
for pbn in rig.pose.bones: pbn.rotation_mode = "QUATERNION"; pbn.rotation_quaternion = (1, 0, 0, 0); pbn.location = (0, 0, 0)
bpy.context.view_layer.update()
for x in bpy.context.view_layer.objects: x.select_set(False)
for o in body + [suit]: o.select_set(True)
rig.select_set(True); bpy.context.view_layer.objects.active = rig
bpy.ops.export_scene.gltf(filepath=J + "/wear_full.glb", use_selection=True, export_format="GLB", export_skins=True, export_animations=False, export_apply=False, export_yup=True, export_image_format="JPEG", export_jpeg_quality=85)
print("EXPORT full", os.path.getsize(J + "/wear_full.glb"))
