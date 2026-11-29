# ПКМ rig config: the shared templates from make_cfgs.py (their dump loops stripped, other weapons' files untouched) + poses measured on art/weapons/pkm.
import json, os, re
D = os.path.dirname(os.path.abspath(__file__))
src = open(f"{D}/make_cfgs.py").read()
src = "\n".join(l for l in src.split("\n") if not re.match(r"\s*(for w, a in|json\.dump\(|print\()", l))
src = src.split("# the sniper")[0]
G = {"__file__": f"{D}/make_cfgs.py"}; exec(src, G)
PKM = dict(sec=4.5, rack="over", body="c1aa7ba3276db2d3f91a497e1fcd4a6aeda023a8c921fd18e338d30195cf7041", mag="309242ed664c9bd6ef2c858c9b21bd77657eea7a7529cdbaf091d520fd7cc146",
  hip=[0.165, -0.185, 0.38],
  poses={"gripR": {"c": [0.02, -0.06, 0.022], "d": [0, -0.34, -0.94], "n": [-1, 0, 0]},
         "foreL": {"c": [-0.005, -0.02, -0.29], "d": [0.5, 0.05, -0.86], "n": [0.15, 1, 0]},          # under the wooden handguard
         "magL": {"c": [0.04, -0.15, -0.13], "d": [0.85, 0.3, 0], "n": [0, 0, 1]},          # the green box on the right feed
         "slapL": {"c": [0.0, 0.1, -0.04], "d": [0.3, 0, -1], "n": [0, -1, 0]},            # palm down on the feed cover
         "rackL": {"c": [0.07, 0.02, -0.15], "d": [-0.1, -0.95, -0.3], "n": [-1, 0, 0]},   # fingers down over the right-side charging handle
         "vestL": {"c": [-0.02, -0.36, 0.1], "d": [0.2, -1, 0], "n": [0.3, 0, 1]}})
cfg = G["rifle"]("pkm", PKM["sec"], PKM, rack=PKM["rack"])

# inspect: a tamer turn that keeps both hands inside arm's reach (the template's 58° roll pulled the arms through the gun)
_Z = [0, 0, 0, 0, 0, 0]
cfg["clips"]["inspect"]["gun"] = [[0, _Z], [0.12, [0.004, -0.005, 0.004, -2, -2, 3]], [0.45, [-0.04, 0.03, 0.02, 30, 6, 22]], [1.1, [-0.045, 0.035, 0.02, 34, 5, 25]],
    [1.25, [-0.04, 0.035, 0.02, 28, 8, 12]], [1.55, [-0.025, 0.04, 0.015, -14, 12, -40]], [2.0, [-0.026, 0.042, 0.015, -16, 11, -44]], [2.5, [-0.025, 0.04, 0.015, -15, 11, -42]],
    [2.85, [0.004, -0.006, 0.004, 2, -2, -3]], [3.2, _Z]]

# reload tail: seat the box, swing out to the right, close the feed cover from ABOVE, rack, back under the handguard
_L = [k for k in cfg["clips"]["reload"]["L"] if k[0] <= 2.79]
_L += [[2.86, {"p": "magL", "o": [0.08, 0.06, 0.0]}], [2.98, {"p": "slapL", "o": [0.06, 0.12, 0.0]}], [3.07, {"p": "slapL"}], [3.15, {"p": "slapL", "o": [0.05, 0.12, 0.0]}],
       [3.30, {"p": "rackL", "o": [0.03, 0.08, -0.01]}], [3.42, {"p": "rackL"}], [3.58, {"p": "rackL", "o": [0, 0, 0.07]}], [3.70, {"p": "rackL", "o": [0.04, 0.1, 0.06]}],
       [3.86, {"p": "foreL", "o": [0.0, -0.1, 0.06]}], [4.09, [0, -0.008, 0.01, 0, -4, 3]], [4.3364, _Z], [4.5, _Z]]
cfg["clips"]["reload"]["L"] = _L
_P = cfg["clips"]["reload"]["poleL"]
cfg["clips"]["reload"]["poleL"] = [k for k in _P if k[0] < 2.7] + [[2.86, [0, -0.1, 0.05]], [3.05, [-0.1, 0.3, 0.0]], [3.7, [-0.1, 0.3, 0.0]], [4.0, [0, 0, 0]], [4.5, [0, 0, 0]]]   # elbow up and out: the forearm crosses OVER the receiver to the right-side handle
cfg["shoulders"] = [0.08, 0.2, -0.42, -35]   # bladed stance: left elbow bent ~135°, right ~88°
json.dump(cfg, open(f"{D}/pkm.json", "w"), indent=1)
print("pkm ok")
