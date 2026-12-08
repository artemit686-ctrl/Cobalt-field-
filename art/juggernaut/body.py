# ДЖАГГЕРНАУТ v2: a real human body (mpfb, heavy muscular male) posed with straight arms on the minigun and straight legs,
# its skin turned into clothes: baggy grey trousers, a bulky black jacket, a grey balaclava over the face, black gloves,
# inflated along normals with two scales of cloth folds; soft weights mapped onto the boss rig's 8 bones. Then build.py dresses it.
import bpy, math, sys
from mathutils import Vector, Matrix, noise
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.preferences.addon_enable(module="bl_ext.blender_org.mpfb")
from bl_ext.blender_org.mpfb.services import HumanService, TargetService
mc = TargetService.get_default_macro_info_dict(); mc.update({"gender": 1.0, "age": 0.5, "muscle": 0.9, "weight": 0.95, "height": 0.6, "proportions": 0.6})
body = HumanService.create_human(macro_detail_dict=mc); HumanService.add_builtin_rig(body, "mixamo")
rig = body.parent
zs = [(body.matrix_world @ v.co).z for v in body.data.vertices]
K = 1.83 / (max(zs) - min(zs)); rig.scale = (K, K, K); rig.location.z = -min(zs) * K
bpy.context.view_layer.update()
P = rig.pose.bones; W = rig.matrix_world; Wi = W.inverted()
def head(n): return W @ P["mixamorig:" + n].head
def aim(chain, d_world):
    for n in chain:
        pb = P["mixamorig:" + n]; bpy.context.view_layer.update()
        d = (Wi.to_3x3() @ d_world).normalized(); rest = pb.bone.matrix_local.to_3x3()
        q = (rest @ Vector((0, 1, 0))).rotation_difference(d)
        R = (q.to_matrix() @ rest).to_4x4(); R.translation = pb.head; pb.matrix = R
    bpy.context.view_layer.update()
# engine coords → blender: (x, y, z) → (−x, z, y)
def E2B(p): return Vector((-p[0], p[2], p[1]))
def B2E(v): return (-v.x, v.z, v.y)
FD = {sd: (W @ P[f"mixamorig:{sd}Foot"].tail) - head(sd + "Foot") for sd in ("Left", "Right")}
for side, sx in (("Left", 1), ("Right", -1)):  # Blender +X is the body's left; wide, braced against the gun's weight
    aim([side + "UpLeg", side + "Leg"], Vector((sx * 0.17, -0.02, -1)))
    aim([side + "Foot"], FD[side])
dg = bpy.context.evaluated_depsgraph_get(); ev = body.evaluated_get(dg)
rig.location.z -= min((ev.matrix_world @ v.co).z for v in ev.data.vertices); bpy.context.view_layer.update()
shR, shL = head("RightArm"), head("LeftArm")
hipY = B2E(head("Hips"))[1]
tR = E2B((0.2, hipY + 0.02, -0.02)); aim(["RightArm", "RightForeArm", "RightHand"], tR - shR)
wR = (head("RightHand") + W @ P["mixamorig:RightHand"].tail) / 2
eR = B2E(wR); GX, GY = eR[0] + 0.0, eR[1] + 0.04
tL = E2B((GX - 0.05, GY + 0.08, -0.4)); aim(["LeftArm", "LeftForeArm", "LeftHand"], tL - shL)
for side in ("Left", "Right"):  # fists
    for f in ("Index", "Middle", "Ring", "Pinky"):
        for i in (1, 2, 3):
            pb = P[f"mixamorig:{side}Hand{f}{i}"]; pb.rotation_mode = "XYZ"; pb.rotation_euler = (math.radians(75), 0, 0)
    for i in (1, 2, 3): pb = P[f"mixamorig:{side}HandThumb{i}"]; pb.rotation_mode = "XYZ"; pb.rotation_euler = (math.radians(25), 0, 0)
bpy.context.view_layer.update()
wL = (head("LeftHand") + W @ P["mixamorig:LeftHand"].tail) / 2
L = {n: B2E(head(n)) for n in ("Hips", "Spine1", "Neck", "Head", "LeftArm", "RightArm", "LeftUpLeg", "RightUpLeg", "LeftLeg")}
# bake the pose
bpy.ops.object.select_all(action="DESELECT"); body.select_set(True); bpy.context.view_layer.objects.active = body
bpy.ops.object.convert(target="MESH")
mw = body.matrix_world.copy(); body.parent = None; body.matrix_world = mw
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.data.objects.remove(rig)
# soft weights onto the boss rig, a region per vertex
MAP = {"Hips": "hips", "Spine": "torso", "Spine1": "torso", "Spine2": "torso", "Neck": "head", "Head": "head"}
def boss_of(g):
    n = g.replace("mixamorig:", "")
    if n in MAP: return MAP[n]
    for side, s in (("Left", "L"), ("Right", "R")):
        if n.startswith(side):
            r = n[len(side):]
            if r.startswith(("UpLeg", "Leg", "Foot", "Toe")): return "leg" + s
            if r.startswith("Shoulder"): return "torso"
            return "arm" + s
    return None
def region_of(g):
    n = g.replace("mixamorig:", "")
    if n.startswith(("Head", "Neck")) or n in ("Head", "Neck"): return "mask"
    if "Hand" in n: return "glove"
    if "Foot" in n or "Toe" in n: return "boot"
    if "UpLeg" in n or n.endswith("Leg") or n == "Hips": return "pants"
    return "jacket"
gname = {g.index: g.name for g in body.vertex_groups}
bosses = {}
for b in ("hips", "torso", "head", "armL", "armR", "legL", "legR"): bosses[b] = body.vertex_groups.new(name="__" + b)
region = []
for v in body.data.vertices:
    acc = {}; best, bw = None, -1
    for ge in v.groups:
        n = gname.get(ge.group);
        if not n or not n.startswith("mixamorig:"): continue
        bb = boss_of(n)
        if bb: acc[bb] = acc.get(bb, 0) + ge.weight
        if ge.weight > bw: bw, best = ge.weight, n
    tot = sum(acc.values()) or 1
    for bb, w in acc.items():
        if w / tot > 0.02: bosses[bb].add([v.index], w / tot, "REPLACE")
    if not acc: bosses["torso"].add([v.index], 1.0, "REPLACE")
    reg = region_of(best) if best else "jacket"
    if reg == "pants" and v.co.z > (hipY + 0.06): reg = "jacket"  # the jacket hangs over the belt line
    if reg == "pants" and v.co.z < 0.24: reg = "boot"  # boot shafts laced over the trouser hems
    region.append(reg)
for g in list(body.vertex_groups):
    if not g.name.startswith("__"): body.vertex_groups.remove(g)
for g in body.vertex_groups: g.name = g.name[2:]
# clothes: inflate + folds
OFF = {"pants": 0.03, "jacket": 0.04, "mask": 0.006, "glove": 0.01, "boot": 0.03}
AMP = {"pants": 0.011, "jacket": 0.007, "mask": 0.003, "glove": 0.002, "boot": 0.003}
me = body.data
import bmesh as _bm
_b = _bm.new(); _b.from_mesh(me); _b.verts.ensure_lookup_table()
for reg, it in (("jacket", 14), ("pants", 8), ("boot", 40), ("glove", 10)):  # cloth hides anatomy: no pecs, no toes
    vs = [_b.verts[i] for i, r in enumerate(region) if r == reg]
    for _ in range(it): _bm.ops.smooth_vert(_b, verts=vs, factor=0.6, use_axis_x=True, use_axis_y=True, use_axis_z=True)
_b.to_mesh(me); _b.free(); me.update()
for v in me.vertices:
    r = region[v.index]; c = v.co
    big = noise.noise(Vector((c.x * 7, c.y * 7, c.z * 3.5)))
    small = noise.noise(Vector((c.x * 22, c.y * 22, c.z * 11)))
    off = OFF[r] + AMP[r] * (0.7 * big + 0.45 * small)
    v.co = c + v.normal * off
# the balaclava smooths the face under it: features soften into knit over a skull
import bmesh
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
mv = [bm.verts[i] for i, r in enumerate(region) if r == "mask"]
for _ in range(70): bmesh.ops.smooth_vert(bm, verts=mv, factor=0.7, use_axis_x=True, use_axis_y=True, use_axis_z=True)
bm.to_mesh(me); bm.free()
# materials by region (faces take their first vertex's region majority)
import collections
REG_MAT = {"pants": "pants", "jacket": "jacket", "mask": "mask", "glove": "boot", "boot": "boot"}
def BODY_HOOK(M, parts, finish):
    order = list(dict.fromkeys(REG_MAT.values()))
    for n in order: body.data.materials.append(M[n])
    for poly in body.data.polygons:
        cnt = collections.Counter(region[i] for i in poly.vertices); poly.material_index = order.index(REG_MAT[cnt.most_common(1)[0][0]])
    d = body.modifiers.new("dec", "DECIMATE"); d.ratio = 0.6
    SS = 1.4; body.scale = (SS, SS, SS); bpy.context.view_layer.objects.active = body
    bpy.ops.object.select_all(action="DESELECT"); body.select_set(True); bpy.ops.object.transform_apply(scale=True)
    for poly in body.data.polygons: poly.use_smooth = True
    body["bone"] = ""; parts.append(body)
# landmarks → the gear's height map and the rig's pivots (engine human metres)
top = max(v.co.z for v in me.vertices)
hd = L["Head"][1]
YMAP = [(0, 0), (0.52, L["LeftLeg"][1]), (0.92, L["LeftUpLeg"][1]), (0.975, L["Hips"][1] + 0.06), (1.47, L["RightArm"][1] - 0.01), (1.555, L["Neck"][1] + 0.0),
        (1.72, hd + 0.085), (1.755, top - 0.07), (1.95, top + 0.12), (2.1, top + 0.3)]
# body-fit offsets, measured on the dressed body (engine coords): gear was laid out for a jacket 0.172 deep, 0.262 wide, a shin 0.088 deep, 0.1 wide
def E(v): return B2E(v.co)
ev = [(E(v), region[v.index]) for v in me.vertices]
torso_y = L["Spine1"][1] + 0.1
band = [e for e, r in ev if r == "jacket" and abs(e[1] - torso_y) < 0.04 and abs(e[0]) < 0.14]
front = -min(e[2] for e in band); back = max(e[2] for e in band)
side = max(abs(e[0]) for e, r in ev if r == "jacket" and abs(e[1] - (L["Hips"][1] + 0.12)) < 0.04)
knee = [e for e, r in ev if r == "pants" and abs(e[1] - L["LeftLeg"][1]) < 0.03 and e[0] < 0]
kf = -min(e[2] for e in knee); kw = (max(e[0] for e in knee) - min(e[0] for e in knee)) / 2; kc = -(max(e[0] for e in knee) + min(e[0] for e in knee)) / 2
arm = [e for e, r in ev if r == "jacket" and e[0] > abs(L["RightArm"][0]) + 0.12]
OFS = {"zf": front - 0.172, "zb": back - 0.172, "xs": side - 0.245, "lz": kf - 0.088, "lw": kw - 0.1, "lx": kc}
ARMR = 0.085
print("FIT", {k: round(v, 3) for k, v in OFS.items()}, "front", round(front, 3), "back", round(back, 3), "side", round(side, 3))
def inv(y):
    for (a0, b0), (a1, b1) in zip(YMAP, YMAP[1:]):
        if y <= b1 or (a1, b1) == YMAP[-1]: return a0 + (y - b0) * (a1 - a0) / (b1 - b0)
def g(e): return (e[0], inv(e[1]), e[2])
eL = B2E(wL)
GXY = (GX, inv(GY))
ARMS = (g(B2E(shR)), g((eR[0], eR[1], eR[2])), g(B2E(shL)), g(eL))
LEGX = kc
LEGLINE = (abs(L["LeftUpLeg"][0]), L["LeftUpLeg"][1], (abs(L["LeftLeg"][0]) - abs(L["LeftUpLeg"][0])) / (L["LeftUpLeg"][1] - L["LeftLeg"][1]))
print("GUNBODY", round(GX, 3), round(GY, 3), "LEGLINE", LEGLINE)
PIVOTS = {"hips": g(L["Hips"]), "torso": g(L["Spine1"]), "head": g(L["Neck"]), "armL": g(L["LeftArm"]), "armR": g(L["RightArm"]), "legL": g(L["LeftUpLeg"]), "legR": g(L["RightUpLeg"])}
mk=[e for e, r in ev if r == "mask" and e[1] > L["Head"][1]]
HEADFIT = ((max(e[0] for e in mk) - min(e[0] for e in mk)) / 2 / 0.092, ((max(e[2] for e in mk) + min(e[2] for e in mk)) / 2), (max(e[2] for e in mk) - min(e[2] for e in mk)) / 2 / 0.1)
print("HEADFIT", HEADFIT); print("MASKBOX", [round(min(e[i] for e in mk),3) for i in range(3)], [round(max(e[i] for e in mk),3) for i in range(3)], "YMAP", [(a, round(b,3)) for a,b in YMAP]); print("LANDMARKS", {k: tuple(round(x, 3) for x in v) for k, v in L.items()}, "TOP", round(top, 3), "GUN", GXY, "ARMS", ARMS)
MPFB_BODY = body
exec(open("/workspace/world/art/juggernaut/build.py").read())
