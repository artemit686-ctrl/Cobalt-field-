# M249 rig config (creator 2026-12-07 «смоделируй M249»), from cfg_pkm.py: the shared templates from make_cfgs.py (their dump loops stripped, other weapons' files untouched) + poses measured on art/weapons/pkm.
import json, os, re
D = os.path.dirname(os.path.abspath(__file__))
src = open(f"{D}/make_cfgs.py").read()
src = src.split("RIFLES = {")[0]          # templates only: SHAPES, OLD, rifle(), IDLE, INSPECT, common(); no dumps
G = {"__file__": f"{D}/make_cfgs.py"}; exec(src, G)
PKM = dict(sec=4.5, rack="over", body="a19d3463652a027248ed9bc0002b638d0883bda2e47e353ff3d10d8eae6bee94", mag="dd9bc79aa6b9fcc3e0df89c51556ece8eae4919dcdf5268cc4de4b8851493a37",
  hip=[0.19, -0.12, 0.60],
  poses={"gripR": {"c": [0.02, -0.08, 0.0], "d": [0, -0.6, -0.8], "n": [-1, 0, 0]},
         "foreL": {"c": [-0.005, -0.03, -0.31], "d": [0.5, 0.05, -0.86], "n": [0.15, 1, 0]},          # under the wooden handguard
         "magL": {"c": [-0.075, -0.14, -0.07], "d": [0.85, 0.3, 0], "n": [0, 0, 1]},          # the green box on the right feed
         "slapL": {"c": [0.0, 0.095, -0.05], "d": [0.3, 0, -1], "n": [0, -1, 0]},            # palm down on the feed cover
         "rackL": {"c": [0.06, 0.01, -0.195], "d": [-0.2, 0.5, -0.85], "n": [-1, 0, 0]},   # from below, fingers hooked up round the right-side charging handle
         "vestL": {"c": [-0.02, -0.36, 0.1], "d": [0.2, -1, 0], "n": [0.3, 0, 1]}})
cfg = G["rifle"]("m249", PKM["sec"], PKM, rack=PKM["rack"])

# inspect: a tamer turn that keeps both hands inside arm's reach (the template's 58° roll pulled the arms through the gun)
_Z = [0, 0, 0, 0, 0, 0]
cfg["clips"]["inspect"]["gun"] = [[0, _Z], [0.12, [0.004, -0.005, 0.004, -2, -2, 3]], [0.45, [-0.04, 0.03, 0.02, 20, 6, 18]], [1.1, [-0.045, 0.035, 0.02, 22, 5, 20]],
    [1.25, [-0.04, 0.035, 0.02, 18, 8, 10]], [1.55, [-0.025, 0.04, 0.015, -14, 12, -40]], [2.0, [-0.026, 0.042, 0.015, -16, 11, -44]], [2.5, [-0.025, 0.04, 0.015, -15, 11, -42]],
    [2.85, [0.004, -0.006, 0.004, 2, -2, -3]], [3.2, _Z]]

# reload tail: seat the box, drop under it, rise up the LEFT side to slap the feed cover shut from above, back down, rack the handle from BELOW on the right, return under the handguard
_L = [k for k in cfg["clips"]["reload"]["L"] if k[0] <= 2.79]
_L += [[2.86, {"p": "magL", "o": [0.02, -0.1, 0.0]}], [3.1, {"p": "magL", "o": [0.0, -0.03, 0.0]}], [3.25, {"p": "magL", "o": [0.0, -0.045, 0.0]}],
       [3.6, {"p": "foreL", "o": [-0.03, -0.12, 0.0]}], [3.75, {"p": "foreL", "o": [-0.02, -0.075, 0.0]}], [3.9, {"p": "foreL", "o": [-0.005, -0.03, 0.0]}],
       [4.12, [0, -0.012, 0.0, 0, -4, 3]], [4.3364, _Z], [4.5, _Z]]
R = cfg["clips"]["reload"]; R["L"] = _L
R["Lf"] = [k for k in R["Lf"] if k[0] <= 2.79] + [[2.82, "magg"], [2.9, "open"], [3.1, "flat"], [3.3, "flat"], [3.45, "open"], [3.98, "open"], [4.2, "fore"], [4.5, "fore"]]
R["poleL"] = [k for k in R["poleL"] if k[0] < 2.7] + [[2.86, [0.1, -0.7, 0.0]], [3.3, [0.1, -0.7, 0.0]], [3.8, [0, -0.2, 0.0]], [4.1, [0, 0, 0]], [4.5, [0, 0, 0]]]
cfg["shoulders"] = [0.06, 0.36, -0.30, -30]   # bladed stance: left elbow bent ~135°, right ~88°
cfg["hip"] = [0.22, 0.0, 0.40]; cfg["shoulderOff"] = {"R": [0.05, -0.18, 0.02], "L": [0.0, -0.04, -0.09]}   # M4 stance: the right hand low-right in frame on the grip, the eye close behind it
json.dump(cfg, open(f"{D}/m249.json", "w"), indent=1)
print("m249 ok")
