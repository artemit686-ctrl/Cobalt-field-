# lane 3: sniper hold tuned from the eye (2.18:1); patches sniper.json with absolute values (safe to rerun)
import json
c = json.load(open("sniper.json")); P = c["poses"]
c["hip"] = [0.13, -0.2, 0.58]                       # gun raised toward the eye line so stock wrist and forend both read
c["shoulderOff"] = {"L": [0.03, -0.12, -0.02]}           # the support shoulder reaches forward so the left hand lands on the forend
P["foreL"] = {"c": [-0.004, 0.104, -0.115], "d": [0.9, 0, -0.4], "n": [0, 1, 0]}
K = [0.031, 0.123, 0.177]                            # the bolt knob: pinched from its right side, palm facing left, back of the hand off the scope
P["boltR"] = {"c": [K[0] + 0.03, K[1] + 0.002, K[2] + 0.012], "d": [-0.1, -0.45, -0.88], "n": [-0.95, 0.15, 0.2]}
C = c["clips"]
for k in ("bolt", "reload"):                         # the bolting elbow stays low and out: the sleeve never climbs over the scope
    C[k]["poleR"] = [[t, [0.08, -0.12, 0.05] if 0 < t < C[k]["sec"] else [0, 0, 0]] for t, _ in C[k]["poleR"]]
c["shapes"]["pinch"] = {"f": [[40, 55, 35], [80, 90, 60], [85, 90, 60], [85, 88, 55]], "t": [35, 20, 10], "ts": 10}   # thumb and hooked index on the knob, the rest curled
json.dump(c, open("sniper.json", "w"), indent=1)
print("sniper cfg ok")
