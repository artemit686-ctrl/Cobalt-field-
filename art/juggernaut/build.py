# ДЖАГГЕРНАУТ (НУСА) — realistic heavy minigunner after the creator's render reference (2026-12-08).
# One mesh on an 8-bone rigid rig named like scripts/gen/nusa-juggernaut.js's skeleton (hips torso head armL armR gun legL legR).
# Built in human metres (engine axes: x right, y up, z back, front -Z), scaled by S to ~7 m. Exports /workspace/jugg/juggernaut.glb.
import bpy, bmesh, math, os, sys
from mathutils import Vector
S = 3.6
OUT = "/workspace/jugg"; PROOF = "/tmp/jugg"
MPFB = globals().get("MPFB_BODY") is not None
if not MPFB: bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
YM = globals().get("YMAP") or [(0, 0), (3, 3)]  # my gear heights → the body's heights (piecewise linear)
def ymap(y):
    for (a0, b0), (a1, b1) in zip(YM, YM[1:]):
        if y <= a1 or (a1, b1) == YM[-1]: return b0 + (y - a0) * (b1 - b0) / (a1 - a0)
def yslope(y):
    for (a0, b0), (a1, b1) in zip(YM, YM[1:]):
        if y <= a1 or (a1, b1) == YM[-1]: return (b1 - b0) / (a1 - a0)
OFS = globals().get("OFS") or {}  # body-fit offsets: torso front/back/side, leg front/side, leg centre
def fit(p, bone):
    x, y, z = p
    if bone == "torso" and z > 0.19: y = 1.0 + (y - 1.0) * 0.8  # the case rides the back, its lid level with the helmet
    if bone in ("torso", "hips") and OFS:
        if z < -0.05: z -= OFS["zf"]
        elif z > 0.05: z += OFS["zb"]
        if abs(x) > 0.12: x += math.copysign(OFS["xs"], x)
    elif bone in ("legL", "legR") and OFS:
        LL = globals().get("LEGLINE")
        xc = LL[0] + (LL[1] - ymap(y)) * LL[2] if LL else OFS["lx"]  # the leg's centre at this height (the stance is wide)
        x += math.copysign(xc - LEGX, x)
        c = math.copysign(xc, x); d = x - c
        if abs(d) > 0.04: x += math.copysign(OFS["lw"], d)
        if z < -0.05: z -= OFS["lz"]
        elif z > 0.05: z += OFS["lz"]
    return (x, y, z)
def B(p, bone=None):
    x, y, z = fit(p, bone)
    return Vector((-x * S, z * S, ymap(y) * S))  # engine right (+x) is the model's right: Blender −X (it turns 180° on placing)
def lin(c): return tuple(((x / 255) ** 2.2) for x in c)
M = {}
def mat(name, rgb, rough=0.8, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*lin(rgb), 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal; M[name] = m
mat("fab_black", (38, 39, 41), 0.92); mat("jacket", (44, 45, 48), 0.9); mat("pants", (98, 100, 104), 0.92); mat("tan", (178, 158, 112), 0.9)
mat("tan_dark", (150, 130, 90), 0.9); mat("carrier", (52, 54, 46), 0.9); mat("helmet", (82, 84, 86), 0.7, 0.1); mat("mask", (96, 97, 99), 0.95)
mat("lens", (12, 13, 16), 0.08, 0.6); mat("case", (30, 31, 33), 0.55, 0.05); mat("frame", (104, 114, 104), 0.5, 0.6); mat("gun", (28, 29, 31), 0.38, 0.85)
mat("armor", (66, 68, 71), 0.42, 0.6); mat("visor", (255, 110, 30), 0.3)
M["visor"].node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (1.0, 0.32, 0.05, 1); M["visor"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 6.0
mat("silver", (170, 172, 176), 0.25, 0.95); mat("boot", (26, 26, 27), 0.75); mat("red", (150, 30, 28), 0.8); mat("patch", (108, 110, 112), 0.85)
parts = []
def tex_clouds(scale, depth=2):
    t = bpy.data.textures.new("n", "CLOUDS"); t.noise_scale = scale; t.noise_depth = depth; return t
FOLD = tex_clouds(0.22 * S / 3.6 * 1.0)
def finish(o, m, bone, fold=0.0, bev=0.0, bseg=2, sub=0):
    o.data.materials.append(M[m])
    if bev > 0: md = o.modifiers.new("bev", "BEVEL"); md.width = bev * S; md.segments = bseg; md.limit_method = "NONE"
    if sub: o.modifiers.new("sub", "SUBSURF").levels = sub
    if fold > 0: d = o.modifiers.new("fold", "DISPLACE"); d.texture = FOLD; d.texture_coords = "GLOBAL"; d.strength = fold * S; d.mid_level = 0.5
    o["bone"] = bone; parts.append(o); return o
def box(c, h, m, bone, bev=0.0, fold=0.0, sub=0, bseg=2):
    if max(h) < 0.035: sub = 0
    fold *= 1.8
    bpy.ops.mesh.primitive_cube_add(size=2, location=B(c, bone)); o = bpy.context.object
    h = (h[0], h[1] * yslope(c[1]) * (0.8 if bone == "torso" and c[2] > 0.19 else 1), h[2])
    o.scale = (h[0] * S, h[2] * S, h[1] * S); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, m, bone, fold, min(bev, min(h) * 0.98), bseg, sub)
def obox(p0, p1, hw, hd, m, bone, bev=0.0, fold=0.0, sub=0, t0=0.0, t1=1.0):  # a box along p0→p1
    A0, A1 = B(p0, bone), B(p1, bone); a, b = A0.lerp(A1, t0), A0.lerp(A1, t1); d = b - a
    bpy.ops.mesh.primitive_cube_add(size=2, location=(a + b) / 2); o = bpy.context.object
    o.scale = (hw * S, hd * S, d.length / 2); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = d.to_track_quat("Z", "Y")
    return finish(o, m, bone, fold * 1.8, min(bev, hw * 0.98, hd * 0.98), 2, sub)
def cyl(p0, p1, r, m, bone, n=16, bev=0.0):
    a, b = B(p0, bone), B(p1, bone); d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r * S, depth=d.length, location=(a + b) / 2); o = bpy.context.object
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = d.to_track_quat("Z", "Y")
    return finish(o, m, bone, 0, bev, 2)
def ball(c, h, m, bone, fold=0.0, seg=20):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=1, location=B(c, bone)); o = bpy.context.object
    o.scale = (h[0] * S, h[2] * S, h[1] * S); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return finish(o, m, bone, fold)
def tube(pts, r, m, bone, ribs=0):
    cu = bpy.data.curves.new("hose", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r * S; cu.bevel_resolution = 3
    sp = cu.splines.new("NURBS"); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*B(p, bone if i < 2 else None), 1)
    sp.use_endpoint_u = True; sp.order_u = 3; o = bpy.data.objects.new("hose", cu); sc.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target="MESH"); o.select_set(False)
    return finish(o, m, bone)

GX, GY = globals().get("GXY", (0.21, 1.0))
SH_R, HAND_R, SH_L, HAND_L = globals().get("ARMS", ((0.28, 1.45, 0.0), (GX, GY - 0.035, 0.07), (-0.28, 1.45, 0.0), (GX - 0.085, GY + 0.085, -0.36)))
LEGX = globals().get("LEGX", 0.13)
if MPFB: BODY_HOOK(M, parts, finish)

# ── legs ──
for bone, s in (("legL", -1), ("legR", 1)):
    x = s * LEGX
    if not MPFB:
        box((x, 0.72, 0), (0.1, 0.21, 0.105), "pants", bone, bev=0.06, fold=0.012, sub=2)            # thigh, baggy, wrinkled
        box((x, 0.36, 0.005), (0.083, 0.2, 0.088), "pants", bone, bev=0.05, fold=0.012, sub=2)       # shin
    box((x + s * 0.098, 0.68, -0.005), (0.018, 0.07, 0.06), "pants", bone, bev=0.012, fold=0.004, sub=1)  # cargo pocket
    if not MPFB:
        box((x, 0.165, 0.0), (0.078, 0.085, 0.085), "boot", bone, bev=0.03, sub=1)                   # boot shaft
        box((x, 0.07, -0.045), (0.076, 0.055, 0.145), "boot", bone, bev=0.04, sub=1)                 # foot
        box((x, 0.016, -0.045), (0.082, 0.018, 0.155), "boot", bone, bev=0.012, bseg=2)              # sole
        box((x, 0.1, -0.175), (0.06, 0.04, 0.02), "boot", bone, bev=0.018, sub=1)                    # toe cap
        for i in range(4): box((x, 0.115 + i * 0.03, -0.085 + i * 0.004), (0.036, 0.004, 0.006), "fab_black", bone, bev=0.003)  # laces
    else:
        box((x + math.copysign(0.012, x), 0.012, -0.06), (0.07, 0.014, 0.135), "boot", bone, bev=0.01, bseg=2)   # lugged sole under the foot-shaped boot
        for i in range(5): box((x + math.copysign(0.012, x), 0.13 + i * 0.022, -0.1 + i * 0.006), (0.03, 0.003, 0.004), "fab_black", bone, bev=0.002)  # laces
        box((x, 0.235, 0.0), (0.09, 0.012, 0.095), "boot", bone, bev=0.008, sub=1)  # the shaft's padded collar
    box((x, 0.52, -0.09), (0.072, 0.078, 0.035), "tan", bone, bev=0.03, sub=2, fold=0.003)       # knee pad
    box((x, 0.52, -0.122), (0.04, 0.05, 0.006), "tan_dark", bone, bev=0.006, sub=1)               # its cap
    for y in (0.575, 0.465): box((x, y, -0.005), (0.094, 0.011, 0.1), "fab_black", bone, bev=0.008, sub=1)  # straps
    box((x + s * 0.01, 0.775, -0.1), (0.07, 0.11, 0.022), "armor", bone, bev=0.018, sub=1)   # thigh plate
    box((x, 0.33, -0.105), (0.062, 0.12, 0.02), "armor", bone, bev=0.015, sub=1)                # shin greave
    for z0 in (-0.02, 0.02): cyl((x + s * 0.098, 0.52, z0), (x + s * 0.125, 0.52, z0), 0.042 if z0 < 0 else 0.0, "silver", bone, 20, bev=0.004) if z0 < 0 else None
    cyl((x + s * 0.124, 0.52, -0.02), (x + s * 0.13, 0.52, -0.02), 0.026, "fab_black", bone, 16)  # knee servo hub
    cyl((x + s * 0.11, 0.9, 0.0), (x + s * 0.112, 0.56, -0.01), 0.018, "fab_black", bone, 12)    # thigh ram
    cyl((x + s * 0.112, 0.66, -0.01), (x + s * 0.11, 0.5, -0.02), 0.009, "silver", bone, 10)
    cyl((x + s * 0.11, 0.5, -0.02), (x + s * 0.1, 0.18, 0.0), 0.016, "fab_black", bone, 12)     # shin ram
    cyl((x + s * 0.104, 0.3, -0.01), (x + s * 0.098, 0.1, 0.01), 0.008, "silver", bone, 10)
    for y in (0.7, 0.85): box((x + s * 0.01, y, -0.124), (0.06, 0.004, 0.004), "fab_black", bone, bev=0.003)
    if s < 0:
        for i in range(3): box((x - 0.108, 0.68, -0.05 + i * 0.05), (0.024, 0.07, 0.022), "tan", bone, bev=0.012, sub=1, fold=0.002)  # drop-leg triple
        for i in range(3): box((x - 0.131, 0.735, -0.05 + i * 0.05), (0.004, 0.03, 0.02), "tan_dark", bone, bev=0.003)
        for y in (0.8, 0.6): box((x, y, 0), (0.106, 0.012, 0.112), "fab_black", bone, bev=0.008, sub=1)
    else:
        box((x + 0.102, 0.78, -0.04), (0.02, 0.055, 0.024), "red", bone, bev=0.012, sub=1)        # tourniquet
        box((x + 0.102, 0.72, -0.04), (0.022, 0.012, 0.026), "fab_black", bone, bev=0.006)

# ── hips ──
if not MPFB: box((0, 0.89, 0.005), (0.23, 0.1, 0.13), "pants", "hips", bev=0.07, fold=0.01, sub=2)
box((0, 0.975, 0), (0.245, 0.035, 0.145), "fab_black", "hips", bev=0.02, sub=1)
box((0, 0.975, -0.148), (0.032, 0.024, 0.008), "silver", "hips", bev=0.004)
for px, pz, w, d in ((-0.15, -0.128, 0.05, 0.03), (0.235, -0.04, 0.03, 0.06), (-0.245, -0.02, 0.03, 0.06), (-0.11, 0.142, 0.06, 0.03), (0.11, 0.142, 0.06, 0.03), (0.2, 0.1, 0.035, 0.04)):
    box((px, 0.92, pz), (w, 0.065, d), "tan", "hips", bev=0.015, sub=1, fold=0.003)
    sx = 1.06 if abs(px) < 0.2 else 1.0
    box((px, 0.97, pz + (0.004 if pz > 0 else -0.004)), (w * 1.04, 0.022, d * 1.06), "tan_dark", "hips", bev=0.008, sub=1)
    ox = 0 if abs(px) < 0.2 else math.copysign(w + 0.002, px); oz = math.copysign(d + 0.003, pz) if abs(px) < 0.2 else 0
    box((px + ox, 0.948, pz + oz), (0.009 if abs(px) < 0.2 else 0.003, 0.014, 0.003 if abs(px) < 0.2 else 0.009), "fab_black", "hips", bev=0.002)  # buckle tab
box((0.19, 0.84, -0.09), (0.05, 0.07, 0.036), "tan", "hips", bev=0.018, sub=1, fold=0.003); box((0.13, 0.85, -0.125), (0.03, 0.06, 0.026), "tan", "hips", bev=0.012, sub=1)

# ── torso ──
if not MPFB:
    box((0, 1.25, 0), (0.262, 0.28, 0.172), "jacket", "torso", bev=0.12, fold=0.014, sub=2)
    box((0, 1.48, 0.01), (0.22, 0.07, 0.15), "jacket", "torso", bev=0.06, fold=0.01, sub=2)
box((0, 1.29, -0.118), (0.2, 0.17, 0.055), "carrier", "torso", bev=0.025, sub=1, fold=0.003)
box((0, 1.31, 0.118), (0.2, 0.18, 0.05), "carrier", "torso", bev=0.025, sub=1, fold=0.003)
box((0, 1.14, 0), (0.238, 0.05, 0.158), "carrier", "torso", bev=0.02, sub=1)
for y in (1.36, 1.41): box((0, y, -0.175), (0.17, 0.006, 0.004), "fab_black", "torso", bev=0.003)   # MOLLE rows
for s in (-1, 1): box((s * 0.1, 1.47, -0.03), (0.04, 0.03, 0.135), "carrier", "torso", bev=0.015, sub=1)
for xx in (-0.105, -0.035, 0.035, 0.105):
    box((xx, 1.2, -0.178), (0.032, 0.06, 0.026), "tan", "torso", bev=0.012, sub=1, fold=0.002)
    box((xx, 1.25, -0.2), (0.031, 0.017, 0.007), "tan_dark", "torso", bev=0.005, sub=1)
    box((xx, 1.226, -0.206), (0.008, 0.012, 0.003), "fab_black", "torso", bev=0.002)
box((-0.09, 1.37, -0.176), (0.06, 0.038, 0.02), "tan", "torso", bev=0.01, sub=1)
box((-0.09, 1.375, -0.197), (0.045, 0.022, 0.003), "patch", "torso", bev=0.003)            # velcro ID patch
box((0, 1.43, -0.176), (0.07, 0.012, 0.004), "tan_dark", "torso", bev=0.002)               # name tape
for xx in (-0.15, 0.15): box((xx, 1.31, -0.18), (0.012, 0.012, 0.006), "fab_black", "torso", bev=0.003)  # carrier side buckles
for s in (-1, 1): box((s * 0.215, 1.19, -0.06), (0.032, 0.012, 0.052), "tan_dark", "torso", bev=0.006, sub=1)  # side pouch flaps
for s in (-1, 1): box((s * 0.215, 1.14, -0.06), (0.03, 0.05, 0.05), "tan", "torso", bev=0.012, sub=1)
box((0.1, 1.385, -0.18), (0.035, 0.05, 0.02), "patch", "torso", bev=0.008, sub=1); cyl((0.115, 1.42, -0.185), (0.12, 1.52, -0.175), 0.006, "fab_black", "torso", 8)

# the pack: frame, shelf, hard case, ribs, latches, tan straps, the hose
for s in (-1, 1):
    cyl((s * 0.18, 0.96, 0.2), (s * 0.18, 1.9, 0.2), 0.013, "frame", "torso", 12)
    cyl((s * 0.18, 1.5, 0.2), (s * 0.15, 1.46, 0.12), 0.012, "frame", "torso", 10)
    cyl((s * 0.18, 0.985, 0.46), (s * 0.18, 1.12, 0.2), 0.011, "frame", "torso", 10)
box((0, 0.975, 0.33), (0.2, 0.012, 0.135), "frame", "torso", bev=0.006); cyl((-0.19, 1.06, 0.2), (0.19, 1.06, 0.2), 0.012, "frame", "torso", 10)
box((0, 1.48, 0.33), (0.175, 0.47, 0.12), "case", "torso", bev=0.035, sub=1)
for y in (1.06, 1.3, 1.62, 1.9): box((0, y, 0.33), (0.181, 0.012, 0.126), "case", "torso", bev=0.008, sub=1)
for y in (1.36, 1.68):
    for s in (-1, 1): box((s * 0.18, y, 0.33), (0.012, 0.035, 0.03), "case", "torso", bev=0.006)
box((0, 1.96, 0.33), (0.06, 0.012, 0.02), "case", "torso", bev=0.008, sub=1)
box((0.07, 1.85, 0.452), (0.04, 0.012, 0.002), "patch", "torso")
for s in (-1, 1): box((s * 0.09, 1.48, 0.455), (0.016, 0.47, 0.004), "tan", "torso", bev=0.003)
for y in (1.2, 1.74): box((0, y, 0.33), (0.183, 0.014, 0.128), "tan", "torso", bev=0.004)
obox((-0.17, 1.9, 0.456), (0.17, 1.14, 0.456), 0.014, 0.003, "tan", "torso")
obox((0.17, 1.9, 0.456), (-0.05, 1.6, 0.456), 0.014, 0.003, "tan", "torso")
for y in (1.2, 1.74): box((0.15, y, 0.462), (0.016, 0.02, 0.004), "fab_black", "torso", bev=0.003)  # buckles
tube([(0.16, 1.04, 0.28), (0.3, 0.98, 0.3), (0.34, 0.9, 0.18), (GX + 0.03, GY - 0.03, 0.12), (GX + 0.01, GY - 0.02, 0.08)], 0.022, "boot", "torso")

# ── head: a closed robot helm (creator 2026-12-08: «джагернаут робот», the balaclava head was out) ──
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1, location=B((0, 1.75, 0.005))); hm = bpy.context.object
hm.scale = (0.128 * S, 0.135 * S, 0.13 * S); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
bm = bmesh.new(); bm.from_mesh(hm.data); zc = B((0, 1.75, 0)).z
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < zc - 0.075 * S or (v.co.y < -0.035 * S and v.co.z < zc + 0.012 * S)], context="VERTS"); bm.to_mesh(hm.data); bm.free()
sol = hm.modifiers.new("sol", "SOLIDIFY"); sol.thickness = 0.012 * S; finish(hm, "armor", "head", sub=1)      # the cranium shell
box((0, 1.695, -0.095), (0.088, 0.075, 0.03), "armor", "head", bev=0.02, sub=1)                          # faceplate
box((0, 1.742, -0.112), (0.094, 0.014, 0.022), "armor", "head", bev=0.008, sub=1)                        # brow ridge
box((0, 1.712, -0.124), (0.092, 0.026, 0.008), "fab_black", "head", bev=0.006)                             # visor recess
box((0, 1.712, -0.131), (0.084, 0.016, 0.004), "visor", "head", bev=0.004)
for xx in (-0.03, 0, 0.03): box((xx, 1.712, -0.134), (0.003, 0.017, 0.002), "fab_black", "head")   # visor ribs                                 # the burning visor slit
box((0, 1.65, -0.123), (0.042, 0.024, 0.006), "fab_black", "head", bev=0.005)                             # mouth grille
for i in range(4): box((0, 1.636 + i * 0.009, -0.128), (0.036, 0.0025, 0.002), "silver", "head")
box((0, 1.612, -0.09), (0.062, 0.03, 0.042), "armor", "head", bev=0.015, sub=1)                          # chin
for s in (-1, 1):
    box((s * 0.093, 1.67, -0.05), (0.022, 0.056, 0.062), "armor", "head", bev=0.012, sub=1)              # cheek plates
    cyl((s * 0.112, 1.71, 0.0), (s * 0.136, 1.71, 0.0), 0.036, "silver", "head", 20, bev=0.004)          # ear servos
    cyl((s * 0.135, 1.71, 0.0), (s * 0.141, 1.71, 0.0), 0.022, "fab_black", "head", 16)
    cyl((s * 0.06, 1.53, 0.045), (s * 0.05, 1.645, 0.02), 0.009, "silver", "head", 10)                   # neck pistons
    cyl((s * 0.06, 1.53, 0.045), (s * 0.056, 1.585, 0.034), 0.016, "fab_black", "head", 10)
box((0, 1.895, 0.0), (0.014, 0.012, 0.105), "armor", "head", bev=0.008, sub=1)                           # crest
box((0.132, 1.785, 0.03), (0.016, 0.026, 0.042), "fab_black", "head", bev=0.006)                         # side sensor pod
cyl((0.148, 1.785, 0.0), (0.15, 1.785, 0.0), 0.012, "visor", "head", 12)
cyl((0, 1.52, 0.0), (0, 1.585, 0.0), 0.128, "armor", "torso", 28, bev=0.01)                             # armoured collar ring

# ── arms ──
for bone, s, A, Hd in (("armR", 1, SH_R, HAND_R), ("armL", -1, SH_L, HAND_L)):
    if not MPFB: obox(A, Hd, 0.068, 0.068, "jacket", bone, bev=0.05, fold=0.01, sub=2, t0=0.06, t1=0.92)
    SX = abs(A[0]) + 0.05; box((s * SX, 1.46, 0), (0.095, 0.1, 0.115), "armor", bone, bev=0.05, sub=2)   # armoured shoulder
    box((s * (SX - 0.01), 1.55, 0), (0.085, 0.02, 0.105), "armor", bone, bev=0.012, sub=1)                    # upper lame
    box((s * (SX + 0.02), 1.37, 0), (0.08, 0.02, 0.1), "armor", bone, bev=0.012, sub=1)                       # lower lame
    av = [Hd[i] - A[i] for i in range(3)]; off = (s * 0.085, 0.0, 0.03); P = lambda t: tuple(A[i] + av[i] * t + off[i] for i in range(3))
    cyl(P(0.12), P(0.55), 0.016, "fab_black", bone, 12); cyl(P(0.5), P(0.86), 0.008, "silver", bone, 10)       # arm ram
    cyl((s * (SX + 0.092), 1.45, -0.01), (s * (SX + 0.098), 1.45, -0.01), 0.048, "patch", bone, 20)
    box((s * (SX + 0.099), 1.45, -0.01), (0.002, 0.024, 0.01), "fab_black", bone); box((s * (SX + 0.099), 1.466, -0.01), (0.002, 0.007, 0.024), "fab_black", bone)
    AR = globals().get("ARMR", 0.07); obox(A, Hd, AR + 0.004, AR + 0.004, "fab_black", bone, bev=0.03, sub=1, t0=0.38, t1=0.56)                  # elbow pad
    obox(A, Hd, AR, AR, "fab_black", bone, bev=0.025, sub=1, t0=0.64, t1=0.88)                # gauntlet
    obox(A, Hd, AR + 0.003, AR + 0.003, "tan", bone, bev=0.01, t0=0.6, t1=0.625)
    box(Hd, (0.05, 0.055, 0.06), "boot", bone, bev=0.03, sub=1)                                  # glove
    for i in range(4): obox((Hd[0] - 0.03 + i * 0.02, Hd[1] + 0.035, Hd[2] - 0.02), (Hd[0] - 0.03 + i * 0.02, Hd[1] + 0.035, Hd[2] + 0.04), 0.011, 0.013, "boot", bone, bev=0.009)
cyl((-0.2, 1.47, 0.12), (-0.23, 1.93, 0.16), 0.005, "fab_black", "armL", 8)                        # antenna

# ── minigun ──
box((GX, GY, -0.05), (0.058, 0.07, 0.16), "gun", "armR", bev=0.012, sub=1)
box((GX, GY - 0.065, 0.07), (0.022, 0.05, 0.03), "gun", "armR", bev=0.01, sub=1)
cyl((GX, GY, -0.3), (GX, GY, -0.19), 0.068, "gun", "armR", 24, bev=0.006)
for z in (-0.25, -0.22): cyl((GX, GY, z - 0.004), (GX, GY, z + 0.004), 0.071, "gun", "armR", 24)
cyl((GX, GY + 0.085, -0.17), (GX, GY + 0.085, 0.01), 0.011, "gun", "armR", 10)
for z in (-0.15, 0.0): cyl((GX, GY + 0.07, z), (GX, GY + 0.09, z), 0.01, "gun", "armR", 8)
cyl((GX - 0.04, GY + 0.02, -0.36), HAND_L, 0.014, "gun", "armR", 10)
box((GX + 0.06, GY + 0.01, -0.05), (0.003, 0.03, 0.08), "silver", "armR", bev=0.002)
for i in range(6):
    a = i / 6 * 6.283; cx, cy = GX + math.cos(a) * 0.036, GY + math.sin(a) * 0.036
    cyl((cx, cy, -1.12), (cx, cy, -0.28), 0.0125, "gun", "gun", 10)
cyl((GX, GY, -1.0), (GX, GY, -0.3), 0.012, "gun", "gun", 8)
cyl((GX, GY, -0.95), (GX, GY, -0.9), 0.056, "silver", "gun", 24, bev=0.004)
cyl((GX, GY, -0.74), (GX, GY, -0.7), 0.054, "gun", "gun", 24, bev=0.004)
cyl((GX, GY, -1.1), (GX, GY, -1.075), 0.052, "gun", "gun", 24, bev=0.004)

# ── apply, join, rig ──
for o in parts:
    if o.get("bone"): vg = o.vertex_groups.new(name=o["bone"]); vg.add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
bpy.ops.object.select_all(action="DESELECT")
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.convert(target="MESH")
for o in parts:
    vg = o.vertex_groups.get(o["bone"]) if o.get("bone") else None
    if vg: vg.add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
for o in parts:
    ws=[o.matrix_world @ v.co for v in o.data.vertices]
    if ws and (min(w.z for w in ws) < -0.05 or max(w.z for w in ws) > 7.4 or max(abs(w.x) for w in ws) > 2.5 or max(abs(w.y) for w in ws) > 4.5): print("STRAY", o.name, o.get("bone"), [round(min(w[i] for w in ws),2) for i in range(3)], [round(max(w[i] for w in ws),2) for i in range(3)], tuple(round(x,2) for x in o.location))
bpy.ops.object.join(); body = bpy.context.object; body.name = "Juggernaut"
bpy.ops.object.shade_auto_smooth(angle=math.radians(40))
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.cube_project(cube_size=1.0 * S / 3.6 * 1.0, scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT")
arm = bpy.data.armatures.new("rig"); rig = bpy.data.objects.new("rig", arm); sc.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode="EDIT")
PIV = globals().get("PIVOTS") or {"hips": (0, 0.92, 0), "torso": (0, 1.2, 0), "head": (0, 1.6, 0), "armL": (-0.27, 1.47, 0), "armR": (0.27, 1.47, 0), "legL": (-0.13, 0.92, 0), "legR": (0.13, 0.92, 0)}
PAR = {"hips": None, "torso": "hips", "head": "torso", "armL": "torso", "armR": "torso", "gun": "armR", "legL": "hips", "legR": "hips"}
BONES = {n: (PAR[n], PIV.get(n, (GX, GY, 0))) for n in PAR}
for n, (par, p) in BONES.items():
    e = arm.edit_bones.new(n); e.head = B(p); e.tail = B(p) + Vector((0, 0, 0.3 * S / 3.6 * 3.6 * 0.3)); e.roll = 0
    if par: e.parent = arm.edit_bones[par]
bpy.ops.object.mode_set(mode="OBJECT")
body.parent = rig; md = body.modifiers.new("skin", "ARMATURE"); md.object = rig
dg = bpy.context.evaluated_depsgraph_get(); tris = sum(len(p.vertices) - 2 for p in body.evaluated_get(dg).data.polygons)
zs = [v.co.z for v in body.data.vertices]; print("TRIS", tris, "HEIGHT", round(max(zs) - min(zs), 2), "MIN", round(min(zs), 3))
bpy.ops.object.select_all(action="DESELECT"); body.select_set(True); rig.select_set(True)
os.makedirs(OUT, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT + "/juggernaut.glb", use_selection=True, export_apply=False, export_yup=True, export_animations=False)

# ── white studio proof ──
if "--proof" in sys.argv:
    sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.render.resolution_x = 900; sc.render.resolution_y = 1100
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.9, 0.9, 0.92, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.6
    bpy.ops.mesh.primitive_plane_add(size=200); fl = bpy.context.object; fm = bpy.data.materials.new("fl"); fm.use_nodes = True; fm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.85, 0.85, 0.86, 1); fl.data.materials.append(fm)
    for loc, en in (((-12, -14, 16), 2500), ((14, -6, 10), 1200), ((4, 16, 14), 1500)):
        L = bpy.data.lights.new("l", "AREA"); L.energy = en * 2; L.size = 10; lo = bpy.data.objects.new("l", L); sc.collection.objects.link(lo); lo.location = loc
        lo.rotation_mode = "QUATERNION"; lo.rotation_quaternion = (Vector((0, 0, 3.5)) - Vector(loc)).to_track_quat("-Z", "Y")
    cam = bpy.data.cameras.new("c"); cam.lens = 60; co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
    for name, loc in (("a", (-10, -16, 6.5)), ("b", (19, -2, 5.5)), ("c", (9, 17, 7))):
        co.location = loc; co.rotation_mode = "QUATERNION"; co.rotation_quaternion = (Vector((0, 0, 3.4)) - Vector(loc)).to_track_quat("-Z", "Y")
        sc.render.filepath = f"{PROOF}/p_{name}.png"; bpy.ops.render.render(write_still=True)
