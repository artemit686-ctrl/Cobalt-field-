# ПКМ rig config: the shared templates from make_cfgs.py (their dump loops stripped, other weapons' files untouched) + poses measured on art/weapons/pkm.
import json, os, re
D = os.path.dirname(os.path.abspath(__file__))
src = open(f"{D}/make_cfgs.py").read()
src = src.split("RIFLES = {")[0]          # templates only: SHAPES, OLD, rifle(), IDLE, INSPECT, common(); no dumps
G = {"__file__": f"{D}/make_cfgs.py"}; exec(src, G)
PKM = dict(sec=4.5, rack="over", body="c1aa7ba3276db2d3f91a497e1fcd4a6aeda023a8c921fd18e338d30195cf7041", mag="309242ed664c9bd6ef2c858c9b21bd77657eea7a7529cdbaf091d520fd7cc146",
  hip=[0.19, -0.12, 0.60],
  poses={"gripR": {"c": [0.02, -0.08, 0.0], "d": [0, -0.6, -0.8], "n": [-1, 0, 0]},
         "foreL": {"c": [-0.005, -0.02, -0.29], "d": [0.5, 0.05, -0.86], "n": [0.15, 1, 0]},          # under the wooden handguard
         "magL": {"c": [0.04, -0.15, -0.13], "d": [0.85, 0.3, 0], "n": [0, 0, 1]},          # the green box on the right feed
         "slapL": {"c": [0.0, 0.11, -0.04], "d": [0.3, 0, -1], "n": [0, -1, 0]},            # palm down on the feed cover
         "rackL": {"c": [0.075, 0.0, -0.15], "d": [-0.2, 0.5, -0.85], "n": [-1, 0, 0]},   # from below, fingers hooked up round the right-side charging handle
         "vestL": {"c": [-0.02, -0.36, 0.1], "d": [0.2, -1, 0], "n": [0.3, 0, 1]}})
cfg = G["rifle"]("pkm", PKM["sec"], PKM, rack=PKM["rack"])

# inspect: a tamer turn that keeps both hands inside arm's reach (the template's 58° roll pulled the arms through the gun)
_Z = [0, 0, 0, 0, 0, 0]
cfg["clips"]["inspect"]["gun"] = [[0, _Z], [0.12, [0.004, -0.005, 0.004, -2, -2, 3]], [0.45, [-0.04, 0.03, 0.02, 30, 6, 22]], [1.1, [-0.045, 0.035, 0.02, 34, 5, 25]],
    [1.25, [-0.04, 0.035, 0.02, 28, 8, 12]], [1.55, [-0.025, 0.04, 0.015, -14, 12, -40]], [2.0, [-0.026, 0.042, 0.015, -16, 11, -44]], [2.5, [-0.025, 0.04, 0.015, -15, 11, -42]],
    [2.85, [0.004, -0.006, 0.004, 2, -2, -3]], [3.2, _Z]]

# reload tail: seat the box, drop under it, rise up the LEFT side to slap the feed cover shut from above, back down, rack the handle from BELOW on the right, return under the handguard
_L = [k for k in cfg["clips"]["reload"]["L"] if k[0] <= 2.79]
_L += [[2.86, {"p": "magL", "o": [0.02, -0.1, 0.0]}], [2.95, {"p": "slapL", "o": [-0.14, -0.02, 0.0]}], [3.02, {"p": "slapL", "o": [-0.03, 0.07, 0.0]}], [3.08, {"p": "slapL", "o": [0.0, 0.03, 0.0]}],
       [3.14, {"p": "slapL", "o": [-0.1, 0.06, 0.0]}], [3.24, {"p": "foreL", "o": [0.0, -0.13, 0.12]}], [3.34, {"p": "rackL", "o": [0.05, -0.1, 0.0]}], [3.42, {"p": "rackL"}],
       [3.56, {"p": "rackL", "o": [0.012, 0, 0.07]}], [3.66, {"p": "rackL"}], [3.76, {"p": "rackL", "o": [0.04, -0.12, 0.0]}], [3.92, {"p": "foreL", "o": [0.0, -0.1, 0.06]}],
       [4.09, [0, -0.008, 0.01, 0, -4, 3]], [4.3364, _Z], [4.5, _Z]]
R = cfg["clips"]["reload"]; R["L"] = _L
R["Lf"] = [k for k in R["Lf"] if k[0] <= 2.79] + [[2.82, "magg"], [2.9, "open"], [3.02, "flat"], [3.12, "flat"], [3.2, "open"], [3.38, "hook"], [3.66, "hook"], [3.74, "open"], [4.0, "open"], [4.3, "fore"], [4.5, "fore"]]
R["poleL"] = [k for k in R["poleL"] if k[0] < 2.7] + [[2.86, [0, -0.1, 0.05]], [3.0, [-0.05, -0.2, 0.05]], [3.16, [-0.05, -0.2, 0.05]], [3.3, [0, -0.25, 0.05]], [3.8, [0, -0.25, 0.05]], [4.1, [0, 0, 0]], [4.5, [0, 0, 0]]]
cfg["shoulders"] = [0.06, 0.36, -0.30, -30]   # bladed stance: left elbow bent ~135°, right ~88°
cfg["hip"] = [0.20, -0.05, 0.40]; cfg["shoulderOff"] = {"R": [0.05, -0.18, 0.02]}   # M4 stance: the right hand low-right in frame on the grip, the eye close behind it
json.dump(cfg, open(f"{D}/pkm.json", "w"), indent=1)
print("pkm ok")
