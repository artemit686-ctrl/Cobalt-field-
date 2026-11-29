# КСВК 12.7 for Cobalt Field: bullpup anti-materiel rifle, 5-round box behind the grip, 1П69 scope on a rail.
# Blender: +Y forward (glTF -Z), +Z up, +X right; origin = grip top. Renders proofs to /tmp/ksvk/.
import os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = "/workspace/art/weapons/ksvk"
exec(open(os.path.join(HERE, "..", "lib_head.py")).read())
GREEN = mat("polymer_green", (0.062, 0.07, 0.058), 0.0, 0.66)
RUBBER = mat("rubber", (0.014, 0.014, 0.015), 0.0, 0.9)
BRASS = mat("brass", (0.62, 0.42, 0.14), 1.0, 0.3)
TIP = mat("bullet_tip", (0.32, 0.2, 0.1), 1.0, 0.35)
PORT = mat("port_dark", (0.004, 0.004, 0.005), 0.2, 0.7)
GLASS = mat("glass_blue", (0.01, 0.025, 0.09), 0.6, 0.05)
gb = GLASS.node_tree.nodes["Principled BSDF"]; gb.inputs["Emission Color"].default_value = (0.03, 0.08, 0.35, 1); gb.inputs["Emission Strength"].default_value = 0.6
BZ = 0.03   # bore height above the grip top
SZ = 0.135  # scope axis height
def cut(o, cutters):
    for c in cutters:
        md = o.modifiers.new("cut", "BOOLEAN"); md.object = c; md.operation = "DIFFERENCE"
        bpy.context.view_layer.objects.active = o; o.modifiers.move(len(o.modifiers) - 1, 0); bpy.ops.object.modifier_apply(modifier="cut")
        for g in parts.values():
            if c in g: g.remove(c)
        bpy.data.objects.remove(c)
def ring(name, c, ro, ri, l, m, axis="y", seg=28): return tube(name, c, ro, ri, l, m, axis, seg)
def knurl(name, c, r, l, m, axis="y", n=24, grp="body"):
    cyl(name, c, r, l, m, axis, grp=grp, seg=32)
    for i in range(n):
        a = 2 * math.pi * i / n
        if axis == "y": p, rot, s = (c[0] + math.cos(a) * r, c[1], c[2] + math.sin(a) * r), (0, -math.degrees(a), 0), (0.002, l * 0.9, 0.0025)
        elif axis == "z": p, rot, s = (c[0] + math.cos(a) * r, c[1] + math.sin(a) * r, c[2]), (0, 0, math.degrees(a)), (0.0025, 0.002, l * 0.9)
        else: p, rot, s = (c[0], c[1] + math.cos(a) * r, c[2] + math.sin(a) * r), (math.degrees(a), 0, 0), (l * 0.9, 0.0025, 0.002)
        box(name + "_k", p, s, m, grp=grp, rot=rot, bev=0)
# ---------- housing: the long bullpup body, butt behind the magazine
box("housing", (0, -0.11, 0.01), (0.072, 0.58, 0.11), GREEN, bev=0.009)
box("housing_front", (0, 0.195, 0.004), (0.068, 0.07, 0.094), GREEN, rot=(-14, 0, 0), bev=0.012)
box("butt_lower", (0, -0.345, -0.07), (0.07, 0.15, 0.07), GREEN, rot=(4, 0, 0), bev=0.01)
box("butt_web", (0, -0.29, -0.05), (0.062, 0.05, 0.04), GREEN, rot=(-35, 0, 0), bev=0.008)
for s in (-1, 1):   # moulded side panels, panel lines and screws
    box("panel", (s * 0.0365, -0.12, 0.012), (0.003, 0.36, 0.07), GREEN, bev=0.0015)
    box("panel_line", (s * 0.0372, 0.07, 0.012), (0.002, 0.003, 0.08), PORT, bev=0)
    box("panel_line", (s * 0.0372, -0.31, 0.012), (0.002, 0.003, 0.08), PORT, bev=0)
    box("butt_panel", (s * 0.0355, -0.355, -0.05), (0.003, 0.11, 0.05), GREEN, bev=0.002)
    for y, z in ((0.05, 0.05), (0.05, -0.03), (-0.05, 0.05), (-0.15, 0.05), (-0.25, 0.05), (-0.29, -0.03), (-0.39, 0.04), (-0.39, -0.08), (0.18, 0.03), (0.16, -0.025), (-0.33, -0.09)):
        cyl("screw", (s * 0.0385, y, z), 0.0032, 0.003, STEEL2, axis="x", seg=12, bev=0.0005)
        box("screw_slot", (s * 0.0402, y, z), (0.001, 0.0045, 0.0009), PORT, bev=0)
    for i in range(5): box("grip_texture", (s * 0.0368, -0.33 + i * 0.012, -0.075), (0.002, 0.006, 0.035), GREEN, bev=0.0008)
# cheek rest, rubber butt pad
box("cheek_rest", (0, -0.31, 0.077), (0.06, 0.2, 0.026), BLACK, bev=0.008)
for i in range(7): box("cheek_rib", (0, -0.385 + i * 0.024, 0.091), (0.056, 0.004, 0.004), BLACK, bev=0.001)
box("cheek_post", (0, -0.235, 0.07), (0.03, 0.02, 0.02), STEEL, bev=0.002)
box("butt_plate", (0, -0.408, -0.005), (0.074, 0.016, 0.205), STEEL, bev=0.003)
box("butt_pad", (0, -0.43, -0.005), (0.082, 0.032, 0.215), RUBBER, bev=0.012)
for i in range(9): box("pad_groove", (0, -0.447, -0.09 + i * 0.021), (0.07, 0.003, 0.006), PORT, bev=0)
# bolt handle on the right, ejection port, safety
box("ejection_port", (0.0365, -0.17, 0.03), (0.004, 0.1, 0.03), PORT, bev=0.001)
box("port_bolt", (0.0362, -0.17, 0.03), (0.002, 0.09, 0.018), STEEL2, bev=0.001)
box("bolt_slot", (0.0368, -0.28, 0.03), (0.003, 0.07, 0.008), PORT, bev=0)
cyl("bolt_arm", (0.05, -0.30, 0.03), 0.0055, 0.03, STEEL, axis="x", seg=14)
bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.011, location=(0.069, -0.30, 0.028)); o = bpy.context.object; o.scale = (1, 1, 0.9); fin(o, BLACK, bev=0)
box("safety", (-0.038, 0.02, 0.02), (0.004, 0.025, 0.008), STEEL2, rot=(-15, 0, 0), bev=0.001)
cyl("safety_pin", (-0.039, 0.008, 0.022), 0.005, 0.004, STEEL2, axis="x", seg=14)
box("mag_release", (0, -0.258, -0.05), (0.02, 0.008, 0.02), STEEL2, rot=(15, 0, 0), bev=0.001)
box("mag_well_lip", (0, -0.165, -0.048), (0.066, 0.19, 0.008), STEEL, bev=0.002)
# pistol grip, trigger, guard
box("grip", (0, -0.01, -0.095), (0.034, 0.046, 0.11), GREEN, rot=(-20, 0, 0), bev=0.008)
for i in range(7): box("grip_rib", (0, 0.014 + i * 0.0035, -0.06 - i * 0.012), (0.035, 0.004, 0.004), GREEN, rot=(-20, 0, 0), bev=0.001)
box("grip_cap", (0, -0.03, -0.152), (0.038, 0.05, 0.01), GREEN, rot=(-20, 0, 0), bev=0.003)
box("trigger", (0, 0.04, -0.07), (0.007, 0.007, 0.03), STEEL2, rot=(15, 0, 0))
box("guard", (0, 0.055, -0.098), (0.016, 0.085, 0.006), GREEN, bev=0.002)
box("guard_front", (0, 0.096, -0.073), (0.016, 0.007, 0.055), GREEN, bev=0.002)
# ---------- Picatinny rail over the receiver
box("rail", (0, 0.0, 0.0705), (0.024, 0.4, 0.011), BLACK, bev=0.001)
for s in (-1, 1): box("rail_lip", (s * 0.0125, 0.0, 0.073), (0.004, 0.4, 0.005), BLACK, rot=(0, s * 45, 0), bev=0)
for i in range(30): box("rail_slot", (0, -0.19 + i * 0.0131, 0.077), (0.026, 0.005, 0.004), PORT, bev=0)
# ---------- barrel, fore-end, bipod, carry handle
cyl("barrel", (0, 0.6, BZ), 0.0175, 0.84, STEEL, seg=28, r2=0.0155)
cyl("barrel_ext", (0, 0.27, BZ), 0.026, 0.12, STEEL, seg=28)
for i in range(4): cyl("ext_ring", (0, 0.22 + i * 0.03, BZ), 0.0275, 0.006, STEEL2, seg=28)
cyl("barrel_collar", (0, 0.95, BZ), 0.02, 0.02, STEEL2, seg=24)
box("foreend", (0, 0.39, 0.005), (0.064, 0.34, 0.05), GREEN, bev=0.008)
box("foreend_top", (0, 0.36, 0.033), (0.05, 0.28, 0.012), GREEN, bev=0.004)
for s in (-1, 1):
    for i in range(9): box("fe_vent", (s * 0.032, 0.25 + i * 0.03, 0.006), (0.004, 0.016, 0.026), PORT, bev=0.002)
    box("fe_rail", (s * 0.033, 0.48, -0.012), (0.006, 0.08, 0.01), BLACK, bev=0.001)
    for i in range(5): box("fe_rail_slot", (s * 0.0365, 0.448 + i * 0.016, -0.012), (0.002, 0.005, 0.011), PORT, bev=0)
box("bipod_block", (0, 0.555, -0.008), (0.05, 0.03, 0.04), STEEL, bev=0.004)
cyl("bipod_pivot", (0, 0.555, -0.022), 0.006, 0.062, STEEL2, axis="x", seg=16)
for s in (-1, 1):   # the legs folded back along the fore-end
    cyl("leg_outer", (s * 0.019, 0.44, -0.033), 0.0075, 0.22, STEEL, seg=16)
    cyl("leg_inner", (s * 0.019, 0.295, -0.033), 0.0055, 0.08, STEEL2, seg=16)
    cyl("leg_lock", (s * 0.019, 0.335, -0.033), 0.0095, 0.012, BLACK, seg=16)
    cyl("leg_foot", (s * 0.019, 0.25, -0.036), 0.011, 0.016, RUBBER, seg=18, r2=0.008)
    cyl("leg_spring", (s * 0.019, 0.53, -0.03), 0.008, 0.03, STEEL2, seg=16)
box("leg_yoke", (0, 0.535, -0.03), (0.05, 0.012, 0.012), STEEL, bev=0.002)
cyl("swivel", (0, 0.5, -0.026), 0.008, 0.004, STEEL2, axis="z", seg=16)
for s in (-1, 1): box("handle_arm", (s * 0.024, 0.33, 0.045), (0.006, 0.17, 0.008), BLACK, bev=0.002)
cyl("handle_grip", (0, 0.415, 0.047), 0.009, 0.054, BLACK, axis="x", seg=18)
cyl("handle_hinge", (0, 0.245, 0.044), 0.006, 0.058, STEEL2, axis="x", seg=16)
# ---------- muzzle brake: a big double-chamber box
br = box("brake", (0, 1.05, BZ), (0.064, 0.13, 0.05), STEEL, bev=0.004)
cs = []
for y in (1.015, 1.07):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, y, BZ)); c = bpy.context.object; c.scale = (0.1, 0.034, 0.036); bpy.ops.object.transform_apply(scale=True); cs.append(c)
bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.011, depth=0.3, location=(0, 1.05, BZ), rotation=(math.radians(90), 0, 0)); cs.append(bpy.context.object)
cut(br, cs)
for y in (1.015, 1.07): box("brake_baffle", (0, y + 0.017, BZ), (0.058, 0.004, 0.044), PORT, bev=0)
for s in (-1, 1):
    for i in range(3): box("brake_slot", (s * 0.0322, 0.995 + i * 0.008, BZ + 0.019), (0.003, 0.003, 0.006), PORT, bev=0)
cyl("brake_clamp", (0, 0.982, BZ), 0.022, 0.012, STEEL2, seg=24)
cyl("brake_bolt", (0.022, 0.982, BZ - 0.01), 0.004, 0.012, STEEL2, axis="x", seg=12)
# folded iron sights
box("front_sight_fold", (0, 0.93, BZ + 0.021), (0.012, 0.04, 0.006), BLACK, bev=0.001)
box("rear_sight_fold", (0, 0.17, 0.081), (0.022, 0.03, 0.007), BLACK, bev=0.001)
# ---------- 1П69 scope on two rings
for y in (-0.08, 0.1):
    box("mount_base", (0, y, 0.087), (0.03, 0.03, 0.016), BLACK, bev=0.002)
    box("mount_neck", (0, y, 0.104), (0.016, 0.026, 0.02), BLACK, bev=0.002)
    ring("mount_ring", (0, y, SZ), 0.0205, 0.0148, 0.026, BLACK)
    box("ring_cap_bolt", (0.019, y, SZ + 0.006), (0.008, 0.02, 0.004), STEEL2, bev=0.001)
    cyl("clamp_knob", (-0.024, y, 0.085), 0.008, 0.012, STEEL2, axis="x", seg=16)
    cyl("clamp_lever", (-0.032, y + 0.008, 0.085), 0.003, 0.03, STEEL2, axis="y", seg=10)
cyl("scope_tube", (0, -0.03, SZ), 0.015, 0.38, BLACK, seg=32)
cyl("obj_bell", (0, 0.195, SZ), 0.015, 0.07, BLACK, seg=32, r2=0.0265)
cyl("obj_housing", (0, 0.26, SZ), 0.0275, 0.06, BLACK, seg=32)
ring("sunshade", (0, 0.31, SZ), 0.0268, 0.0235, 0.04, BLACK, seg=32)
for i in range(3): cyl("obj_band", (0, 0.24 + i * 0.016, SZ), 0.0282, 0.004, STEEL2, seg=32)
cyl("glass_front", (0, 0.302, SZ), 0.0236, 0.003, GLASS, seg=32, bev=0)
cyl("oc_bell", (0, -0.235, SZ), 0.015, 0.03, BLACK, seg=32, r2=0.021)
knurl("mag_ring", (0, -0.27, SZ), 0.021, 0.035, BLACK, n=28)
cyl("eyepiece", (0, -0.305, SZ), 0.0215, 0.035, BLACK, seg=32)
ring("eyecup", (0, -0.335, SZ), 0.0225, 0.0165, 0.025, RUBBER, seg=32)
cyl("glass_rear", (0, -0.322, SZ), 0.0165, 0.002, GLASS, seg=32, bev=0)
box("saddle", (0, 0.01, SZ), (0.036, 0.07, 0.036), BLACK, bev=0.005)
knurl("turret_elev", (0, 0.01, SZ + 0.031), 0.0135, 0.022, BLACK, axis="z", n=24)
cyl("turret_elev_cap", (0, 0.01, SZ + 0.043), 0.012, 0.003, STEEL2, axis="z", seg=24)
knurl("turret_wind", (0.031, 0.01, SZ), 0.0125, 0.02, BLACK, axis="x", n=24)
cyl("turret_wind_cap", (0.042, 0.01, SZ), 0.011, 0.003, STEEL2, axis="x", seg=24)
for i in range(12):   # turret graduations
    a = 2 * math.pi * i / 12; box("grad", (math.cos(a) * 0.0137, 0.01 + math.sin(a) * 0.0137, SZ + 0.036), (0.0012, 0.0012, 0.006), STEEL2, rot=(0, 0, math.degrees(a)), bev=0)
box("illum_box", (-0.03, 0.01, SZ - 0.004), (0.022, 0.05, 0.026), BLACK, bev=0.004)
cyl("illum_knob", (-0.043, 0.0, SZ - 0.004), 0.008, 0.006, STEEL2, axis="x", seg=16)
cyl("battery_cap", (-0.036, 0.03, SZ + 0.008), 0.006, 0.008, STEEL2, axis="z", seg=16)
box("scope_rail_shim", (0, 0.27, SZ - 0.03), (0.012, 0.03, 0.004), BLACK, bev=0.001)
# ---------- the 5-round box: behind the grip, fat 12.7 rounds on top
box("mag_body", (0, -0.165, -0.085), (0.054, 0.17, 0.15), BLACK, grp="mag", bev=0.006)
for s in (-1, 1):
    for i in range(3): box("mag_rib", (s * 0.0275, -0.165, -0.06 - i * 0.03), (0.004, 0.15, 0.006), BLACK, grp="mag", bev=0.0015)
    box("mag_window", (s * 0.0272, -0.165, -0.07), (0.002, 0.13, 0.085), PORT, grp="mag", bev=0)
    for i in range(5):   # the fat 12.7 rounds seen through the witness window, tips forward
        zz = -0.04 - i * 0.016
        box("win_case", (s * 0.0276, -0.18, zz), (0.002, 0.09, 0.012), BRASS, grp="mag", bev=0.0008)
        box("win_tip", (s * 0.0276, -0.118, zz), (0.002, 0.034, 0.008), TIP, grp="mag", bev=0.0008)
    for i in range(5): box("mag_count", (s * 0.0282, -0.19, -0.035 - i * 0.016), (0.001, 0.008, 0.002), STEEL2, grp="mag", bev=0)
box("mag_floor", (0, -0.165, -0.165), (0.06, 0.18, 0.012), STEEL, grp="mag", bev=0.003)
box("mag_floor_tab", (0, -0.258, -0.16), (0.03, 0.012, 0.012), STEEL, grp="mag", bev=0.002)
box("mag_catch_notch", (0, -0.252, -0.03), (0.02, 0.004, 0.02), STEEL2, grp="mag", bev=0)
for s, z in ((-0.0105, 0.004), (0.0105, -0.012)):
    for k in (0, 1):
        x = s if k == 0 else -s; zz = z if k == 0 else z - 0.03
        if k: continue
        cyl("case", (x, -0.188, zz), 0.0108, 0.104, BRASS, grp="mag", seg=20)
        cyl("case_neck", (x, -0.127, zz), 0.0108, 0.018, BRASS, grp="mag", seg=20, r2=0.0075)
        cyl("bullet", (x, -0.098, zz), 0.0068, 0.04, TIP, grp="mag", seg=20, r2=0.0012)
        cyl("rim", (x, -0.241, zz), 0.0112, 0.004, BRASS, grp="mag", seg=20)
box("mag_lips", (0, -0.17, -0.012), (0.056, 0.15, 0.006), STEEL2, grp="mag", bev=0.001)
tb = export(parts["body"], f"{OUT}/ksvk.glb"); tm = export(parts["mag"], f"{OUT}/ksvk_mag.glb")
g = lambda x, y, z: [x, z, -y]
json.dump({"id": "ksvk", "name": "КСВК", "kind": "sniper", "rearSight": g(0, -0.347, SZ), "frontSight": g(0, 0.303, SZ), "muzzle": g(0, 1.115, BZ),
           "boltHandle": g(0.069, -0.30, 0.028), "magCenter": g(0, -0.165, -0.09), "tris": tb, "magTris": tm}, open(os.path.join(HERE, "info.json"), "w"))
print("TRIS", tb, tm)
# ---------- proofs: side, top, 3/4 (each lit from its camera's side)
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 16; sc.render.resolution_x, sc.render.resolution_y = 1000, 420
wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.5, 0.52, 1); wd.node_tree.nodes["Background"].inputs[1].default_value = 0.6
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = "ORTHO"; cam.data.ortho_scale = 1.65
key = bpy.data.objects.new("key", bpy.data.lights.new("key", "SUN")); key.data.energy = 3.0; sc.collection.objects.link(key)
os.makedirs("/tmp/ksvk", exist_ok=True)
C = Vector((0, 0.33, 0.0))
for nm, d, up in (("side", (1, 0, 0), (0, 0, 1)), ("left", (-1, 0, 0.0), (0, 0, 1)), ("top", (0, 0, 1), (0, 1, 0)), ("q34", (1, -0.9, 0.6), (0, 0, 1))):
    dv = Vector(d).normalized(); cam.location = C + dv * 2
    cam.rotation_euler = (-dv).to_track_quat("-Z", "Y" if nm != "top" else "Y").to_euler()
    if nm == "top": cam.rotation_euler = (0, 0, 0)
    cam.data.type = "PERSP" if nm == "q34" else "ORTHO"; cam.data.lens = 50
    if nm == "q34": cam.location = C + dv * 1.7
    key.rotation_euler = (dv + Vector((0, 0, 0.8))).to_track_quat("Z", "Y").to_euler()
    sc.render.filepath = f"/tmp/ksvk/{nm}.png"; bpy.ops.render.render(write_still=True)
# close-up of the scope and receiver
cam.data.type = "PERSP"; cam.data.lens = 50; c2 = Vector((0, -0.05, 0.06)); dv = Vector((0.9, -0.6, 0.4)).normalized(); cam.location = c2 + dv * 0.75
cam.rotation_euler = (-dv).to_track_quat("-Z", "Y").to_euler(); key.rotation_euler = (dv + Vector((0, 0, 0.8))).to_track_quat("Z", "Y").to_euler()
sc.render.filepath = "/tmp/ksvk/close.png"; bpy.ops.render.render(write_still=True)
