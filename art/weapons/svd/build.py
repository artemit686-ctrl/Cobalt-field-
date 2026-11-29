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
# СВД (her build): long skeleton wooden stock with cheek rest, long thin barrel, flash hider, PSO-1 scope. origin = grip top
WOOD = mat("Wood", (0.25, 0.1, 0.04), 0.0, 0.55)
box("receiver", (0, 0.03, 0.025), (0.044, 0.24, 0.05), STEEL)
box("dust_cover", (0, 0.02, 0.056), (0.042, 0.22, 0.014), STEEL, bev=0.004)
box("side_mount", (-0.027, 0.03, 0.04), (0.008, 0.12, 0.03), STEEL2)
cyl("scope", (-0.01, 0.04, 0.12), 0.016, 0.3, BLACK, seg=24, bev=0.002)
cyl("scope_obj", (-0.01, 0.2, 0.12), 0.022, 0.04, BLACK, seg=24, r2=0.019)
cyl("scope_eye", (-0.01, -0.12, 0.12), 0.019, 0.05, mat("rubber", (0.01, 0.01, 0.01), 0, 0.9), seg=24)
box("scope_turret", (-0.01, 0.04, 0.142), (0.02, 0.022, 0.016), BLACK, bev=0.002)
box("scope_ring", (-0.018, 0.04, 0.095), (0.022, 0.07, 0.03), STEEL2)
box("trigger", (0, 0.022, -0.02), (0.006, 0.006, 0.026), STEEL2, rot=(12, 0, 0))
box("guard_bottom", (0, 0.025, -0.045), (0.012, 0.085, 0.004), STEEL)
box("handguard", (0, 0.25, 0.03), (0.05, 0.2, 0.05), WOOD, bev=0.01)
for i in range(6): box("hg_vent", (0.026, 0.18 + i * 0.03, 0.03), (0.002, 0.016, 0.008), BLACK, bev=0)
cyl("barrel", (0, 0.58, 0.035), 0.009, 0.5, STEEL, seg=20)
box("gas_block", (0, 0.38, 0.05), (0.026, 0.03, 0.04), STEEL2, bev=0.003)
box("front_sight", (0, 0.74, 0.055), (0.014, 0.02, 0.03), STEEL2, bev=0.002)
tube("flash_hider", (0, 0.86, 0.035), 0.013, 0.006, 0.08, STEEL)
box("stock_top", (0, -0.21, 0.035), (0.04, 0.22, 0.03), WOOD, bev=0.008)
box("cheek", (0, -0.21, 0.058), (0.036, 0.13, 0.024), WOOD, bev=0.01)
box("stock_bottom", (0, -0.23, -0.07), (0.036, 0.2, 0.025), WOOD, rot=(10, 0, 0), bev=0.008)
box("grip_wood", (0, -0.06, -0.04), (0.034, 0.03, 0.09), WOOD, rot=(-22, 0, 0), bev=0.006)
box("butt", (0, -0.33, -0.015), (0.04, 0.022, 0.14), WOOD, bev=0.008)
box("butt_plate", (0, -0.344, -0.015), (0.041, 0.006, 0.142), STEEL2, bev=0.002)
box("mag_body", (0, 0.1, -0.07), (0.026, 0.06, 0.12), STEEL2, grp="mag", rot=(-12, 0, 0), bev=0.003)
for i in range(3): box("mag_rib", (0, 0.1, -0.03 - i * 0.03), (0.028, 0.058, 0.004), STEEL2, grp="mag", rot=(-12, 0, 0), bev=0.001)
box("mag_floor", (0, 0.088, -0.132), (0.03, 0.066, 0.008), STEEL, grp="mag", rot=(-12, 0, 0), bev=0.002)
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

tb = export(parts["body"], "/workspace/world/art/weapons/svd/svd.glb")
tm = export(parts["mag"], "/workspace/world/art/weapons/svd/svd_mag.glb")
print("TRIS", tb, tm)
