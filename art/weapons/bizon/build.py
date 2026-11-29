# АК-74М for Cobalt Field, modelled from parts (her build). Blender: +Y forward (glTF -Z), +Z up, +X right; origin = grip top behind the trigger.
import bpy, bmesh, math, json
from mathutils import Vector, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name, col, metal, rough):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rough; return m
STEEL = mat("steel", (0.035, 0.035, 0.038), 0.9, 0.42)
STEEL2 = mat("steel_worn", (0.08, 0.078, 0.075), 0.95, 0.32)
PLUM = mat("plum_polymer", (0.11, 0.035, 0.03), 0.0, 0.58)
BLACK = mat("polymer_black", (0.018, 0.018, 0.02), 0.0, 0.62)
parts = {"body": [], "mag": []}
def fin(o, m, grp="body", bev=0.0015, seg=2):
    o.data.materials.append(m)
    if bev:
        md = o.modifiers.new("b", "BEVEL"); md.width = bev; md.segments = seg; md.limit_method = "ANGLE"
    parts[grp].append(o); return o
def box(name, c, s, m, grp="body", rot=(0, 0, 0), bev=0.0015):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=[math.radians(a) for a in rot]); o = bpy.context.object; o.name = name; o.scale = s
    bpy.ops.object.transform_apply(scale=True); return fin(o, m, grp, bev)
def cyl(name, c, r, l, m, axis="y", grp="body", seg=20, bev=0.0008, r2=None):
    rot = {"y": (math.radians(90), 0, 0), "x": (0, math.radians(90), 0), "z": (0, 0, 0)}[axis]
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=l, location=c, rotation=rot)
    else: bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r2, depth=l, location=c, rotation=rot)
    o = bpy.context.object; o.name = name; return fin(o, m, grp, bev)
def tube(name, c, ro, ri, l, m, axis="y", seg=20):
    o = cyl(name, c, ro, l, m, axis, seg=seg); h = cyl(name + "_h", c, ri, l * 1.1, m, axis, seg=seg, bev=0)
    md = o.modifiers.new("hole", "BOOLEAN"); md.object = h; md.operation = "DIFFERENCE"; bpy.context.view_layer.objects.active = o
    o.modifiers.move(len(o.modifiers) - 1, 0); bpy.ops.object.modifier_apply(modifier="hole"); parts["body"].remove(h); bpy.data.objects.remove(h); return o
# ПП-19 «Бизон» (her build): AK receiver, the long helical magazine under the handguard, side-folding stock. origin = grip top
box("receiver", (0, 0.02, 0.025), (0.044, 0.24, 0.05), STEEL)
box("dust_cover", (0, 0.01, 0.056), (0.042, 0.22, 0.014), STEEL, bev=0.004)
for i in range(6): box("cover_rib", (0, -0.06 + i * 0.012, 0.0635), (0.03, 0.0035, 0.0025), STEEL, bev=0.0008)
cyl("charging_handle", (0.033, 0.09, 0.043), 0.0045, 0.02, STEEL2, axis="x", seg=12)
box("selector", (0.0245, 0.0, 0.03), (0.003, 0.1, 0.02), STEEL, rot=(-6, 0, 0))
box("trigger", (0, 0.022, -0.02), (0.006, 0.006, 0.026), STEEL2, rot=(12, 0, 0))
box("guard_bottom", (0, 0.025, -0.045), (0.012, 0.085, 0.004), STEEL)
box("grip", (0, -0.025, -0.06), (0.03, 0.036, 0.1), BLACK, rot=(-18, 0, 0), bev=0.006)
cyl("barrel", (0, 0.28, 0.035), 0.009, 0.2, STEEL, seg=20)
cyl("muzzle", (0, 0.38, 0.035), 0.0125, 0.03, STEEL2, seg=20)
box("front_sight", (0, 0.36, 0.06), (0.012, 0.018, 0.026), STEEL2, bev=0.002)
box("rear_sight", (0, 0.15, 0.066), (0.026, 0.024, 0.014), STEEL2, bev=0.002)
box("stock_hinge", (0, -0.118, 0.022), (0.048, 0.014, 0.05), STEEL2)
box("stock_arm", (0, -0.25, 0.03), (0.016, 0.24, 0.02), STEEL, bev=0.003)
box("stock_lower", (0, -0.25, -0.02), (0.012, 0.24, 0.012), STEEL, rot=(8, 0, 0), bev=0.002)
box("butt", (0, -0.37, 0.0), (0.03, 0.016, 0.11), STEEL2, bev=0.004)
cyl("helix", (0, 0.24, -0.02), 0.026, 0.3, BLACK, grp="mag", seg=24, bev=0.003)
for i in range(10): cyl("helix_rib", (0, 0.105 + i * 0.03, -0.02), 0.0275, 0.006, BLACK, grp="mag", seg=24, bev=0.001)
box("helix_latch", (0, 0.1, 0.0), (0.02, 0.02, 0.02), STEEL2, grp="mag")
def export(names, path):
    bpy.ops.object.select_all(action="DESELECT")
    for o in names: o.select_set(True)
    bpy.context.view_layer.objects.active = names[0]
    for o in names:
        bpy.context.view_layer.objects.active = o
        for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.ops.object.select_all(action="DESELECT")
    for o in names: o.select_set(True)
    bpy.context.view_layer.objects.active = names[0]; bpy.ops.object.join(); j = bpy.context.object
    bpy.context.scene.cursor.location = (0, 0, 0); bpy.ops.object.origin_set(type="ORIGIN_CURSOR")   # the origin stays the grip, not the first part
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35)) if hasattr(bpy.ops.object, "shade_smooth_by_angle") else bpy.ops.object.shade_smooth()
    tris = sum(len(p.vertices) - 2 for p in j.data.polygons)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format="GLB", export_yup=True, export_apply=True)
    return tris

tb = export(parts["body"], "/workspace/world/art/weapons/bizon/bizon.glb")
tm = export(parts["mag"], "/workspace/world/art/weapons/bizon/bizon_mag.glb")
print("TRIS", tb, tm)
