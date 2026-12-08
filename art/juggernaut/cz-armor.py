# ДЖАГГЕРНАУТ v2 (creator 2026-12-08 «модель бойца конфликт зоны надень на джагернаута, а эти два файла: броня и шлем»):
# the CZ fighter (Human.rig, mixamo names) wearing the creator's juggernaut suit + helmet (OBJ, no bones, cm, Z-up, X front).
# The suit takes its skin weights from the fighter's body (nearest face), the helmet rides Head whole. Exports /workspace/jug/jugg2.glb.
import bpy, math, os, sys
from mathutils import Vector
J = "/workspace/jug"; OUT = J + "/jugg2.glb"; PROOF = J + "/proof"
S = 1.05           # the fighter grown so his neck meets the suit collar (suit neck 1.6 m, his 1.53)
HELM = Vector((0, 0.0, 0.0))  # helmet nudge after centring on the head
POSE = "--pose" in sys.argv
os.makedirs(PROOF, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=J + "/cz.glb")
rig = bpy.data.objects["Human.rig"]
rig.scale = (S, S, S)
bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.transform_apply(scale=True)
body = [o for o in bpy.data.objects if o.type == "MESH"]
for o in body: print("CZ", o.name, len(o.vertex_groups))
def obj(path):
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.wm.obj_import(filepath=path, forward_axis="Y", up_axis="Z")
    o = bpy.context.selected_objects[0]
    o.scale = (0.01,) * 3; o.rotation_euler = (0, 0, math.radians(-90))
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o
suit = obj(J + "/bsrc/body_juggernaut_nohelmet_LOD0.obj")
# seat the suit on him: match the y centre of legs (knee band) and chest (torso only), and the x centre
def band(vs, z0, z1, xm): s = [v for v in vs if z0 < v.z < z1 and abs(v.x) < xm]; return (min(v.y for v in s) + max(v.y for v in s)) / 2
fv = [o.matrix_world @ v.co for o in body if o.name != "glasses" for v in o.data.vertices]
sv = [v.co for v in suit.data.vertices]
dy = (band(fv, 0.45, 0.55, 0.3) - band(sv, 0.45, 0.55, 0.3) + band(fv, 1.25, 1.35, 0.2) - band(sv, 1.25, 1.35, 0.2)) / 2
print("DY", round(dy, 3))
from mathutils import Matrix
suit.data.transform(Matrix.Translation((0, dy, 0)))
helm = obj(J + "/hsrc/dub_juggernaut_helmet_LOD0.obj")
# textures: colour + normal per slot
TEX = {"mtl_jugg_upperbody": "upperbody", "mtl_jugg_lowerbody": "lowerbody", "mtl_jugg_loadout": "gear", "mtl_jugg_headgear": "headgear", "mtl_jugg_alpha": "alpha"}
for o in (suit, helm):
    for i, m in enumerate(o.data.materials):
        k = TEX[m.name]; m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
        c = nt.nodes.new("ShaderNodeTexImage"); c.image = bpy.data.images.load(f"{J}/tex/juggernaut_{k}_col.tga.png")
        nt.links.new(c.outputs[0], b.inputs["Base Color"])
        if k == "alpha": nt.links.new(c.outputs[1], b.inputs["Alpha"]); m.blend_method = "CLIP" if hasattr(m, "blend_method") else None
        if os.path.exists(f"{J}/tex/juggernaut_{k}_nml.tga.png"):
            n = nt.nodes.new("ShaderNodeTexImage"); n.image = bpy.data.images.load(f"{J}/tex/juggernaut_{k}_nml.tga.png"); n.image.colorspace_settings.name = "Non-Color"
            nm = nt.nodes.new("ShaderNodeNormalMap"); nt.links.new(n.outputs[0], nm.inputs["Color"]); nt.links.new(nm.outputs[0], b.inputs["Normal"])
        b.inputs["Roughness"].default_value = 0.55; b.inputs["Metallic"].default_value = 0.35
        m.name = "jugg_" + k
# helmet on the head: centre of the helmet over the centre of the head
hd = [v.co for o in body if o.name in ("Human", "glasses") for v in o.data.vertices if v.co.z > 1.56 * S]
hc = sum(hd, Vector()) / len(hd); top = max(v.z for v in hd)
hb = [v.co for v in helm.data.vertices]; mn = Vector([min(v[i] for v in hb) for i in range(3)]); mx = Vector([max(v[i] for v in hb) for i in range(3)])
hcen = (mn + mx) / 2
helm.data.transform(__import__("mathutils").Matrix.Translation(Vector((hc.x, hc.y, top + 0.05 - mx.z + 0.0)) - Vector((hcen.x, hcen.y, 0)) + HELM))
print("HEAD", [round(x, 3) for x in hc], round(top, 3), "HELM", [round(x, 3) for x in mn], [round(x, 3) for x in mx])
# weights: the suit copies the body's (one joined source)
bpy.ops.object.select_all(action="DESELECT")
src = []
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
# smooth the seams a little so plates don't tear between bones
bpy.ops.object.mode_set(mode="WEIGHT_PAINT"); bpy.ops.object.vertex_group_smooth(group_select_mode="ALL", factor=0.5, repeat=3); bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False); bpy.ops.object.mode_set(mode="OBJECT")
g = helm.vertex_groups.new(name="Head"); g.add(list(range(len(helm.data.vertices))), 1.0, "REPLACE")
for o in (suit, helm):
    o.parent = rig; a = o.modifiers.new("skin", "ARMATURE"); a.object = rig
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.shade_smooth()
# his own clothes and skin stay under the suit only where the suit leaves him bare: covered faces go (they poked through at the knees and sleeves)
from mathutils.bvhtree import BVHTree
dg = bpy.context.evaluated_depsgraph_get(); bv = BVHTree.FromObject(suit, dg)
import bmesh
for o in body:
    bm = bmesh.new(); bm.from_mesh(o.data); kill = []
    for f in bm.faces:
        c = o.matrix_world @ f.calc_center_median(); hit = bv.find_nearest(c)
        if True: kill.append(f)  # v3: the suit covers him head to boot; every face of his went poking at the shins and fingers, so only his skeleton and weights carry the suit
    bmesh.ops.delete(bm, geom=kill, context="FACES"); bm.to_mesh(o.data); bm.free(); print("HID", o.name, len(kill), len(o.data.polygons))
print("SUITW", len(suit.vertex_groups), "unweighted", sum(1 for v in suit.data.vertices if not v.groups))
if not POSE:
    bpy.ops.object.select_all(action="DESELECT")
    for o in [rig, suit, helm] + body: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=OUT, use_selection=True, export_apply=False, export_skins=True, export_animations=False, export_image_format="JPEG", export_jpeg_quality=85)
    print("EXPORT", os.path.getsize(OUT))
# proof: rest front/side + a stride with an arm raised
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 12; sc.render.resolution_x = sc.render.resolution_y = 700
w = bpy.data.worlds.new("w"); w.color = (0.55, 0.55, 0.55); sc.world = w
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = "ORTHO"; cam.data.ortho_scale = 2.3
for r in ((0.7, 0.2, 0.4), (1.2, 0, 3.4)):
    l = bpy.data.objects.new("l", bpy.data.lights.new("l", "SUN")); l.data.energy = 3; sc.collection.objects.link(l); l.rotation_euler = r
def shot(n, loc, rot):
    cam.location = loc; cam.rotation_euler = rot; sc.render.filepath = f"{PROOF}/{n}.png"; bpy.ops.render.render(write_still=True)
shot("front", (0, -6, 1.05), (math.pi / 2, 0, 0)); shot("side", (6, 0, 1.05), (math.pi / 2, 0, math.pi / 2))
pb = rig.pose.bones
for b, e in (("LeftUpLeg", (-35, 0, 0)), ("LeftLeg", (40, 0, 0)), ("RightUpLeg", (25, 0, 0)), ("RightArm", (0, 0, 60)), ("LeftArm", (-50, 0, 0)), ("Spine1", (15, 0, 0))):
    pb[b].rotation_mode = "XYZ"; pb[b].rotation_euler = [math.radians(x) for x in e]
bpy.context.view_layer.update()
shot("pose", (4.2, -4.2, 1.05), (math.pi / 2, 0, math.pi / 4))
