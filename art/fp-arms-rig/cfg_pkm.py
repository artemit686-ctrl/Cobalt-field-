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
         "rackL": {"c": [0.05, 0.01, -0.15], "d": [-0.2, -0.3, -0.93], "n": [-1, 0, 0]},   # hooks the right-side charging handle
         "vestL": {"c": [-0.02, -0.36, 0.1], "d": [0.2, -1, 0], "n": [0.3, 0, 1]}})
cfg = G["rifle"]("pkm", PKM["sec"], PKM, rack=PKM["rack"])
cfg["shoulders"] = [0.08, 0.2, -0.42, -35]   # bladed stance: left elbow bent ~135°, right ~88°
json.dump(cfg, open(f"{D}/pkm.json", "w"), indent=1)
print("pkm ok")
