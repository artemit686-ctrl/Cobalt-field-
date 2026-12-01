# СТОЙКА С МЕЧОМ (creator 2026-12-01 «сделай анимацию стойки с мечом»): the guard the creator's slash take starts from, held and breathing, 2.4 s loop
# source: the creator's pack (/cdn/source-download-ufh1l8xm.zip → /workspace/pack), Mixamo rig, read from the FBX itself
import bpy, math
from mathutils import Quaternion, Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath="/workspace/pack/Stable Sword Inward Slash.fbx")
arm = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
src = arm.animation_data.action; f0, f1 = src.frame_range
sc = bpy.context.scene; sc.frame_set(int(f0) + 2)
pose = {}
for b in arm.pose.bones:
    b.rotation_mode = "QUATERNION"; pose[b.name] = (b.location.copy(), b.rotation_quaternion.copy())
arm.animation_data.action = None
new = bpy.data.actions.new("sword-idle"); arm.animation_data.action = new
SW = {"Spine": ("X", 0.9, 0), "Spine1": ("X", 0.7, .1), "Spine2": ("X", 0.6, .2), "Neck": ("X", -1.0, .3), "Head": ("Y", 1.5, .55),
      "RightArm": ("Z", 1.8, .25), "RightForeArm": ("X", 2.2, .4), "RightHand": ("Z", 2.5, .5), "LeftArm": ("Z", -1.4, .25), "LeftForeArm": ("X", -1.6, .4)}
N = 72  # 2.4 s at 30 fps
STRAIGHT = {"Hips": 0.6, "Spine": 0.7, "Spine1": 0.7, "Spine2": 0.7, "Neck": 0.5, "Head": 0.4,  # her pick: share of the way back to upright
            "LeftUpLeg": 0.6, "RightUpLeg": 0.6, "LeftLeg": 0.6, "RightLeg": 0.6, "LeftFoot": 0.5, "RightFoot": 0.5}
rest_hips = arm.data.bones[0].head_local.copy()
print("bones", [b.name for b in arm.pose.bones][:6])
for fr in range(0, N + 1, 6):
    t = fr / N
    for b in arm.pose.bones:
        loc, q = pose[b.name]; short = b.name.split(":")[-1]
        st = STRAIGHT.get(short)
        if st: q = q.slerp(Quaternion(), st)  # creator 2026-12-01 «сделай анимацию этой стойки ровнее»: torso and legs eased toward standing straight
        sw = SW.get(short); qq = q.copy()
        if sw: qq = q @ Quaternion(Vector({"X": (1, 0, 0), "Y": (0, 1, 0), "Z": (0, 0, 1)}[sw[0]]), math.radians(sw[1] * math.sin(2 * math.pi * (t + sw[2]))))
        b.rotation_quaternion = qq; b.keyframe_insert("rotation_quaternion", frame=fr + 1)
        if b.parent is None:
            l = loc.lerp(Vector((0, 0, 0)), 0.6); b.location = l; b.keyframe_insert("location", frame=fr + 1)  # the hips rise with the straighter knees
bpy.data.actions.remove(src)
sc.frame_start, sc.frame_end = 1, N + 1; sc.render.fps = 30
bpy.ops.export_scene.gltf(filepath="/tmp/sw/sword-idle3.glb", export_animation_mode="ACTIVE_ACTIONS")
print("done", f0, f1)
