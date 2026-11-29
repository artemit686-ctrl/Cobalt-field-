# Runs build.py in this Blender session, then measures how deep the arms sink into the gun, every frame of every clip.
import bpy, os, sys
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
D = os.path.dirname(os.path.abspath(__file__)); P = os.path.join(D, "build.py")
G = {"__file__": P, "__name__": "__main__"}; exec(compile(open(P).read(), P, "exec"), G)
arm, amesh, body, EXTRA, ACT, sc, fr = G["arm"], G["amesh"], G["body"], G["EXTRA"], G["ACT"], G["sc"], G["fr"]
SIDES = G["SIDES"]
# rest-pose BVH per rigid group (gun body on bone "gun", each extra on its own bone)
for pb in arm.pose.bones: pb.matrix_basis = Matrix.Identity(4)
arm.animation_data.action = None; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
def bvh_of(objs):
    V, F = [], []
    for o in objs:
        ev = o.evaluated_get(dg); me = ev.to_mesh(); base = len(V)
        V += [o.matrix_world @ v.co for v in me.vertices]; F += [[base + i for i in p.vertices] for p in me.polygons]; ev.to_mesh_clear()
    return BVHTree.FromPolygons(V, F)
GROUPS = [("gun", bvh_of(body))] + [(nm, bvh_of(objs)) for nm, objs in EXTRA.items()]
REST = {nm: (arm.matrix_world @ arm.pose.bones[nm].matrix).copy() for nm, _ in GROUPS}
# which arm vertices are hand (wrist and below) per side
handgrp = {}
for m in amesh:
    names = {g.index: g.name for g in m.vertex_groups}
    hand = set()
    for k, S in SIDES.items():
        hb = {S["wr"], S["hd"]} | {n for ch in S["fingers"] for n in ch} | set(S["thumb"])
        for v in m.data.vertices:
            if sum(g.weight for g in v.groups if names.get(g.group) in hb) > 0.5: hand.add((v.index, k))
    handgrp[m.name] = dict(hand)
DIRS = (Vector((0.577, 0.577, 0.577)), Vector((-0.6, 0.48, -0.64)))
def parity(T, p, d):   # odd crossings along a ray = inside a closed shell; open sheets and thin parts stop fooling the normal test
    n, o = 0, p.copy()
    for _ in range(40):
        h = T.ray_cast(o, d, 1.0)
        if h[0] is None: break
        n += 1; o = h[0] + d * 1e-5
    return n % 2 == 1
def depths(frame):
    sc.frame_set(frame); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    worst, n8, near = 0.0, 0, {"L": 9, "R": 9}; who = set(); depths.who = who
    XF = {nm: REST[nm] @ (arm.matrix_world @ arm.pose.bones[nm].matrix).inverted() for nm, _ in GROUPS}
    for m in amesh:
        ev = m.evaluated_get(dg); me = ev.to_mesh(); hg = handgrp[m.name]
        for v in me.vertices:
            pw = m.matrix_world @ v.co
            for nm, T in GROUPS:
                p = XF[nm] @ pw; hit = T.find_nearest(p, 0.25)
                if not hit[0]: continue
                loc, nrm, _, dist = hit; inside = (p - loc).dot(nrm) < 0 and (dist < 0.004 or (parity(T, p, DIRS[0]) and parity(T, p, DIRS[1])))
                if v.index in hg and not inside: near[hg[v.index]] = min(near[hg[v.index]], dist)
                if inside:
                    if v.index in hg: near[hg[v.index]] = min(near[hg[v.index]], -dist)
                    if dist > worst: worst = dist
                    if dist > 0.008: n8 += 1; who.add(hg.get(v.index, "arm") + ":" + nm)
        ev.to_mesh_clear()
    return worst, n8, near
STEP = int(os.environ.get("CSTEP", "1"))
for name, (a, N, C) in ACT.items():
    arm.animation_data.action = a; W = (0, 1, 0); bad = 0; badl = []
    for f in range(1, N + 2, STEP):
        w, n8, near = depths(f)
        if n8: bad += 1; badl.append(f"{(f-1)/30:.2f}s {w*1000:.0f}mm {n8}v {','.join(sorted(depths.who))}")
        if w > W[0]: W = (w, f, n8)
        if f == 1: print(f"CONTACT {name} f1 nearest hand-to-gun L {near['L']*1000:.1f} mm R {near['R']*1000:.1f} mm (negative = inside)")
    if badl: print(f"BAD {name}: " + " | ".join(badl))
    print(f"PEN {name} frames={N+1} badframes(>8mm)={bad} worst={W[0]*1000:.1f}mm at frame {W[1]} (t={(W[1]-1)/30:.2f}s, {W[2]} verts>8mm)")
