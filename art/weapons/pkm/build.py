# ПКМ for Cobalt Field: 7.62x54R general-purpose machine gun. Blender +Y forward (glTF -Z), +Z up, +X right; origin = grip top behind the trigger.
# Body: stamped receiver + feed cover, heavy barrel, folded carry handle, gas tube under the barrel, folded bipod, tall front sight, slotted flash hider,
# skeleton plum stock. Mag group: the green 100-round box hung on the right with a short brass belt running up into the feed tray.
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE, "..", "lib_head.py")).read())
OUT = "/workspace/pkm"; os.makedirs(OUT, exist_ok=True)
GREEN = mat("green_steel", (0.07, 0.085, 0.045), 0.35, 0.6)
BRASS = mat("brass", (0.55, 0.36, 0.12), 1.0, 0.33)
JACKET = mat("bullet_jacket", (0.42, 0.2, 0.09), 0.9, 0.38)
DARK = mat("hole", (0.01, 0.01, 0.01), 0, 0.8)
def cut(o, cutters):
    for h in cutters:
        md = o.modifiers.new("cut", "BOOLEAN"); md.object = h; md.operation = "DIFFERENCE"; bpy.context.view_layer.objects.active = o
        o.modifiers.move(len(o.modifiers) - 1, 0); bpy.ops.object.modifier_apply(modifier="cut")
        for g in parts.values():
            if h in g: g.remove(h)
        bpy.data.objects.remove(h)
    return o
def rod(name, a, b, r, m, grp="body", seg=10, bev=0.0005):   # a cylinder from point a to point b
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object; o.name = name; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = d.to_track_quat("Z", "Y"); return fin(o, m, grp, bev)
BZ = 0.042          # bore axis height above the grip top
# ---------- receiver: stamped box, ribs, rivets, ports
box("receiver", (0, 0.07, 0.022), (0.046, 0.40, 0.07), STEEL, bev=0.003)
for s in (-1, 1):
    box("side_rib", (s * 0.0235, 0.06, 0.004), (0.003, 0.30, 0.006), STEEL, bev=0.001)
    box("side_rib2", (s * 0.0235, 0.10, 0.044), (0.003, 0.22, 0.004), STEEL, bev=0.0008)
    for y in (-0.115, -0.09, 0.0, 0.06, 0.2, 0.235, 0.255):
        for z in (-0.006, 0.05):
            cyl("rivet", (s * 0.0236, y, z), 0.0022, 0.003, STEEL2, axis="x", seg=10, bev=0.0004)
box("rear_plate", (0, -0.133, 0.022), (0.05, 0.008, 0.074), STEEL2, bev=0.002)
box("front_trunnion", (0, 0.275, 0.03), (0.05, 0.03, 0.074), STEEL2, bev=0.003)
for s in (-1, 1): cyl("trunnion_pin", (s * 0.026, 0.275, 0.008), 0.003, 0.004, STEEL2, axis="x", seg=12)
box("eject_port", (-0.0235, 0.075, 0.02), (0.002, 0.06, 0.018), DARK, bev=0)
box("eject_cover", (-0.025, 0.075, 0.032), (0.002, 0.064, 0.008), STEEL2, bev=0.0006)
box("feed_port", (0.0235, 0.065, 0.034), (0.002, 0.085, 0.024), DARK, bev=0)
box("feed_tray_lip", (0.025, 0.065, 0.021), (0.004, 0.09, 0.003), STEEL2, bev=0.0006)
box("belt_mount", (0.0255, 0.13, -0.008), (0.004, 0.03, 0.01), STEEL2, bev=0.001)
# charging handle on the right, low and forward
box("ch_slot", (0.0235, 0.11, 0.006), (0.002, 0.09, 0.006), DARK, bev=0)
box("ch_stem", (0.03, 0.15, 0.006), (0.014, 0.008, 0.006), STEEL2, bev=0.001)
cyl("ch_knob", (0.04, 0.15, 0.006), 0.0065, 0.014, STEEL2, axis="x", seg=14, bev=0.001)
# ---------- feed cover with its stamping, hinge, latch; the rear leaf sight ahead of it
box("feed_cover", (0, 0.035, 0.068), (0.05, 0.2, 0.022), STEEL, bev=0.004)
box("cover_crown", (0, 0.04, 0.081), (0.03, 0.17, 0.006), STEEL, bev=0.0025)
for i in range(7): box("cover_dimple", (0, -0.03 + i * 0.022, 0.0845), (0.02, 0.005, 0.002), STEEL2, bev=0.0006)
cyl("cover_hinge", (0, 0.138, 0.062), 0.006, 0.052, STEEL2, axis="x", seg=14)
box("cover_latch", (0, -0.071, 0.075), (0.026, 0.012, 0.014), STEEL2, bev=0.002)
for s in (-1, 1): box("latch_tab", (s * 0.017, -0.071, 0.07), (0.008, 0.008, 0.01), STEEL2, bev=0.0015)
box("rs_base", (0, 0.19, 0.064), (0.036, 0.05, 0.016), STEEL2, bev=0.002)
for s in (-1, 1): box("rs_wall", (s * 0.015, 0.19, 0.075), (0.004, 0.044, 0.01), STEEL2, bev=0.001)
box("rs_leaf", (0, 0.175, 0.083), (0.024, 0.006, 0.022), STEEL2, rot=(-8, 0, 0), bev=0.001)
for s in (-1, 1): box("rs_notch", (s * 0.0075, 0.174, 0.095), (0.009, 0.006, 0.01), STEEL2, bev=0.0005)
box("rs_slider", (0, 0.18, 0.076), (0.03, 0.01, 0.008), STEEL, bev=0.001)
for i in range(6): box("rs_tick", (0.0122, 0.176 - i * 0.0008, 0.074 + i * 0.003), (0.0006, 0.003, 0.0006), STEEL2, bev=0)
cyl("rs_knob", (0.018, 0.18, 0.076), 0.003, 0.008, STEEL2, axis="x", seg=10)
# ---------- trigger group and pistol grip
box("trig_housing", (0, -0.025, -0.02), (0.03, 0.13, 0.016), STEEL, bev=0.002)
box("trigger", (0, 0.022, -0.035), (0.006, 0.006, 0.026), STEEL2, rot=(12, 0, 0))
box("guard", (0, 0.025, -0.058), (0.013, 0.09, 0.004), STEEL, bev=0.001)
box("guard_front", (0, 0.068, -0.042), (0.013, 0.004, 0.036), STEEL, bev=0.001)
box("safety", (-0.017, -0.01, -0.018), (0.003, 0.03, 0.008), STEEL2, rot=(-20, 0, 0), bev=0.0008)
cyl("safety_pin", (-0.016, 0.0, -0.016), 0.004, 0.004, STEEL2, axis="x", seg=12)
box("grip", (0, -0.03, -0.075), (0.032, 0.04, 0.105), PLUM, rot=(-18, 0, 0), bev=0.007)
for i in range(7): box("grip_rib", (0, -0.009 - i * 0.0055, -0.045 - i * 0.014), (0.0335, 0.004, 0.003), PLUM, rot=(-18, 0, 0), bev=0.001)
box("grip_cap", (0, -0.048, -0.127), (0.034, 0.046, 0.008), STEEL2, rot=(-18, 0, 0), bev=0.002)
# ---------- skeleton stock: top comb, bottom strut, front web, butt with its steel plate and shoulder flap
box("stock_neck", (0, -0.16, 0.012), (0.04, 0.05, 0.075), PLUM, bev=0.008)
box("stock_top", (0, -0.29, 0.033), (0.036, 0.25, 0.026), PLUM, rot=(4, 0, 0), bev=0.009)
box("stock_bottom", (0, -0.295, -0.06), (0.032, 0.26, 0.022), PLUM, rot=(-11, 0, 0), bev=0.008)
box("stock_web", (0, -0.2, -0.02), (0.03, 0.03, 0.07), PLUM, rot=(-20, 0, 0), bev=0.008)
box("butt", (0, -0.41, -0.025), (0.042, 0.035, 0.15), PLUM, bev=0.009)
box("butt_plate", (0, -0.43, -0.025), (0.044, 0.008, 0.155), STEEL2, bev=0.003)
cyl("butt_screw_a", (0, -0.434, 0.03), 0.004, 0.003, STEEL, axis="y", seg=10)
cyl("butt_screw_b", (0, -0.434, -0.08), 0.004, 0.003, STEEL, axis="y", seg=10)
box("shoulder_flap", (0, -0.437, 0.075), (0.04, 0.005, 0.05), STEEL2, rot=(-10, 0, 0), bev=0.002)
cyl("flap_hinge", (0, -0.437, 0.05), 0.0035, 0.042, STEEL2, axis="x", seg=10)
box("sling_loop", (-0.024, -0.35, -0.07), (0.004, 0.03, 0.012), STEEL2, bev=0.001)
box("trap_lid", (0, -0.41, 0.04), (0.043, 0.02, 0.008), PLUM, bev=0.002)
# ---------- barrel, carry handle (folded left), gas system, handguard
cyl("barrel", (0, 0.5, BZ), 0.0125, 0.46, STEEL, seg=28)
cyl("barrel_ext", (0, 0.31, BZ), 0.0165, 0.05, STEEL2, seg=28)
cyl("barrel_lock", (0, 0.288, BZ), 0.019, 0.014, STEEL2, seg=28, bev=0.001)
tube("handle_clamp", (0, 0.33, BZ), 0.019, 0.0124, 0.022, STEEL2, seg=24)
for s in (-1, 1): box("clamp_ear", (-0.019, 0.33 + s * 0.008, BZ), (0.012, 0.004, 0.012), STEEL2, bev=0.001)
cyl("handle_pivot", (-0.026, 0.33, BZ), 0.005, 0.03, STEEL2, axis="y", seg=12)
box("handle_arm", (-0.04, 0.305, BZ), (0.008, 0.05, 0.012), STEEL2, rot=(0, 0, -25), bev=0.002)
box("handle_grip", (-0.056, 0.23, BZ), (0.022, 0.12, 0.026), PLUM, bev=0.008)
for i in range(5): box("handle_groove", (-0.067, 0.185 + i * 0.022, BZ), (0.002, 0.006, 0.02), PLUM, bev=0.0008)
cyl("gas_tube", (0, 0.43, 0.012), 0.0105, 0.33, STEEL, seg=18)
box("gas_block", (0, 0.605, 0.027), (0.03, 0.04, 0.05), STEEL2, bev=0.004)
cyl("gas_reg", (0.017, 0.6, 0.012), 0.0075, 0.012, STEEL2, axis="x", seg=14)
for i in range(4): box("reg_notch", (0.0235, 0.6 + (i - 1.5) * 0.004, 0.012), (0.002, 0.0015, 0.012), STEEL, bev=0)
cyl("gas_pin", (-0.016, 0.61, 0.04), 0.0035, 0.004, STEEL2, axis="x", seg=10)
box("handguard", (0, 0.36, 0.012), (0.034, 0.13, 0.034), PLUM, bev=0.01)
for i in range(8):
    for s in (-1, 1): box("hg_rib", (s * 0.0168, 0.305 + i * 0.016, 0.012), (0.003, 0.006, 0.026), PLUM, bev=0.001)
box("hg_ferrule", (0, 0.428, 0.012), (0.036, 0.008, 0.036), STEEL2, bev=0.003)
# ---------- folded bipod under the gas block: hinge, two legs along the tube, feet, the retaining clip
box("bipod_yoke", (0, 0.585, -0.004), (0.03, 0.03, 0.014), STEEL2, bev=0.002)
cyl("bipod_hinge", (0, 0.585, -0.007), 0.004, 0.036, STEEL2, axis="x", seg=12)
for s in (-1, 1):
    rod("bipod_leg", (s * 0.011, 0.58, -0.01), (s * 0.011, 0.38, -0.012), 0.0055, STEEL2, seg=12)
    rod("bipod_leg_lo", (s * 0.011, 0.45, -0.012), (s * 0.011, 0.36, -0.013), 0.0045, STEEL, seg=12)
    box("bipod_foot", (s * 0.011, 0.355, -0.014), (0.012, 0.016, 0.008), STEEL2, bev=0.002)
    box("bipod_lock", (s * 0.011, 0.52, -0.011), (0.009, 0.01, 0.012), STEEL2, bev=0.001)
box("bipod_clip", (0, 0.39, -0.006), (0.034, 0.008, 0.01), STEEL2, bev=0.001)
# ---------- front sight on its tall base, slotted flash hider
box("fs_band", (0, 0.685, BZ), (0.03, 0.03, 0.03), STEEL2, bev=0.004)
box("fs_base", (0, 0.688, 0.072), (0.016, 0.022, 0.034), STEEL2, rot=(-4, 0, 0), bev=0.002)
for s in (-1, 1): box("fs_ear", (s * 0.011, 0.69, 0.096), (0.004, 0.016, 0.03), STEEL2, bev=0.0012)
cyl("fs_post", (0, 0.69, 0.1), 0.0022, 0.022, STEEL2, axis="z", seg=10)
cyl("fs_drum", (0, 0.69, 0.088), 0.006, 0.014, STEEL2, axis="z", seg=14)
hider = tube("flash_hider", (0, 0.745, BZ), 0.0145, 0.0095, 0.075, STEEL2, seg=28)
slots = []
for k in range(5):
    a = k * 72 + 36
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0.015 * math.cos(math.radians(a)), 0.752, BZ + 0.015 * math.sin(math.radians(a))), rotation=(0, math.radians(90 - a), 0))
    h = bpy.context.object; h.scale = (0.012, 0.05, 0.004); bpy.ops.object.transform_apply(scale=True); slots.append(h)
cut(hider, slots)
cyl("hider_collar", (0, 0.705, BZ), 0.0155, 0.01, STEEL, seg=28, bev=0.001)
# ---------- MAG: the green 100-round box hanging on the right, a brass belt rising into the feed tray
MY, MX = 0.13, 0.046
box("box_body", (MX, MY, -0.095), (0.07, 0.15, 0.13), GREEN, grp="mag", bev=0.004)
for s in (-1, 1):
    for i in range(3): box("box_rib", (MX + s * 0.0355, MY, -0.06 - i * 0.03), (0.003, 0.13, 0.008), GREEN, grp="mag", bev=0.0015)
for i in range(2): box("box_rib_e", (MX, MY + (i * 2 - 1) * 0.0755, -0.095), (0.05, 0.003, 0.1), GREEN, grp="mag", bev=0.0015)
box("box_lid", (MX, MY - 0.01, -0.027), (0.072, 0.13, 0.008), GREEN, grp="mag", bev=0.002)
cyl("lid_hinge", (MX, MY - 0.076, -0.03), 0.004, 0.068, GREEN, axis="x", grp="mag", seg=12)
box("lid_latch", (MX, MY + 0.077, -0.035), (0.02, 0.006, 0.02), STEEL2, grp="mag", bev=0.001)
box("box_mouth", (MX + 0.012, MY + 0.06, -0.026), (0.03, 0.022, 0.01), STEEL2, grp="mag", bev=0.001)
box("box_mount", (0.016, MY - 0.005, -0.026), (0.012, 0.04, 0.012), STEEL2, grp="mag", bev=0.001)
for s in (-1, 1): rod("bail", (MX + 0.0385, MY + s * 0.045, -0.05), (MX + 0.046, MY + s * 0.04, -0.075), 0.0018, STEEL2, grp="mag", seg=8)
rod("bail_bar", (MX + 0.046, MY - 0.04, -0.075), (MX + 0.046, MY + 0.04, -0.075), 0.0022, STEEL2, grp="mag", seg=8)
box("box_stencil", (MX + 0.036, MY + 0.02, -0.12), (0.0008, 0.05, 0.012), mat("stencil", (0.55, 0.52, 0.4), 0, 0.8), grp="mag", bev=0)
def round_at(x, z, y0, tilt=0):
    # case along +Y (bullet forward), rim at y0; a steel link clipping it
    rod("case", (x, y0, z), (x, y0 + 0.04, z), 0.0062, BRASS, grp="mag", seg=12, bev=0)
    rod("case_rim", (x, y0 - 0.0015, z), (x, y0 + 0.0005, z), 0.0072, BRASS, grp="mag", seg=12, bev=0)
    cyl("shoulder", (x, y0 + 0.045, z), 0.0062, 0.01, BRASS, grp="mag", seg=12, bev=0, r2=0.0043)
    rod("neck", (x, y0 + 0.05, z), (x, y0 + 0.056, z), 0.0043, BRASS, grp="mag", seg=12, bev=0)
    cyl("bullet", (x, y0 + 0.07, z), 0.0040, 0.028, JACKET, grp="mag", seg=12, bev=0, r2=0.0008)
    rod("link", (x, y0 + 0.012, z), (x, y0 + 0.026, z), 0.0068, STEEL2, grp="mag", seg=12, bev=0)
belt = [(0.068, -0.03), (0.066, -0.017), (0.061, -0.004), (0.054, 0.008), (0.046, 0.019), (0.037, 0.028), (0.028, 0.034)]
for i, (x, z) in enumerate(belt):
    round_at(x, z, MY - 0.085 + 0.003 * i)
    if i: rod("link_tab", (belt[i - 1][0], MY - 0.06, belt[i - 1][1]), (x, MY - 0.06, z), 0.0018, STEEL2, grp="mag", seg=6, bev=0)
tb = export(parts["body"], f"{OUT}/pkm.glb"); tm = export(parts["mag"], f"{OUT}/pkm_mag.glb")
g = lambda x, y, z: [x, z, -y]
json.dump({"id": "pkm", "name": "ПКМ", "kind": "lmg", "rearSight": g(0, 0.174, 0.1), "frontSight": g(0, 0.69, 0.111), "muzzle": g(0, 0.783, BZ),
           "support": g(0, 0.36, -0.006), "length": 1.215, "tris": tb, "magTris": tm}, open(os.path.join(HERE, "info.json"), "w"), ensure_ascii=False)
print("TRIS", tb, tm)
# ---------- proof: side, top, 3/4 (lit from each camera's side)
if os.environ.get("PROOF"):
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 16; sc.render.resolution_x = 1000; sc.render.resolution_y = 560
    wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.5, 0.52, 1); wd.node_tree.nodes["Background"].inputs[1].default_value = 0.6
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    L = bpy.data.objects.new("key", bpy.data.lights.new("key", "SUN")); L.data.energy = 3.0; sc.collection.objects.link(L)
    C = Vector((0, 0.17, 0.0))
    for nm, off, lens in (("side", (0.9, 0, 0.05), 0.0), ("left", (-0.9, 0, 0.05), 0.0), ("top", (0, 0, 1.0), 0.0), ("q34", (0.55, 0.45, 0.35), 0.0), ("close", (0.22, 0.12, 0.1), 0.0)):
        cam.location = C + Vector(off); cam.rotation_euler = (C - cam.location).to_track_quat("-Z", "Y").to_euler()
        if nm in ("side", "left", "top"): cam.data.type = "ORTHO"; cam.data.ortho_scale = 1.3
        else: cam.data.type = "PERSP"; cam.data.lens = 35 if nm != "close" else 28
        if nm == "close": cam.location = Vector((0.22, 0.0, 0.08)); cam.rotation_euler = (Vector((0.03, 0.13, -0.03)) - cam.location).to_track_quat("-Z", "Y").to_euler()
        L.rotation_euler = cam.rotation_euler
        sc.render.filepath = f"/tmp/pkm_proof/{nm}.png"; bpy.ops.render.render(write_still=True)
