# Обрез rig config: borrows the shared templates from make_cfgs.py (exec'd without its dump lines), own poses and a break-open reload.
import json, os, re
D = os.path.dirname(os.path.abspath(__file__))
src = open(f"{D}/make_cfgs.py").read()
src = "\n".join(l for l in src.splitlines() if not l.startswith("for w, a in"))
src = "\n".join(l for l in src.split("# the sniper")[0].splitlines() if not l.lstrip().startswith(("json.dump(", "print(")))   # templates only: never rewrite another gun's json
G = {"__file__": f"{D}/make_cfgs.py"}; exec(src, G)
Z, F, rifle, scale, common = G["Z"], G["F"], G["rifle"], G["scale"], G["common"]
SEC = 2.4
A = dict(body="3540849234264bf3e438eef3aa01495c7b4d7cad7b1842c95fa83dcf4e97bd74", mag="5c23455365778861a09f3bc474bac62e902bde94e1ef49ec4715557de5f27d9e",
         barrels="6ec6036ec1e59556b577137a2bc7cadfb1365ea415e3e2be5e7c39d2e5bd3d4c", hip=[0.12, -0.092, 0.3],
         poses={"gripR": {"c": [0.02, -0.055, 0.058], "d": [0, -0.34, -0.94], "n": [-1, 0, 0]},
                "foreL": {"c": [-0.005, -0.02, -0.18], "d": [0.5, 0.05, -0.86], "n": [0.15, 1, 0]},
                "magL": common([-0.012, 0.05, -0.08]),
                "slapL": {"c": [0.0, -0.06, -0.2], "d": [0.3, 0, -1], "n": [0, 1, 0]},
                "rackL": {"c": [0.01, 0.07, -0.05], "d": [1, -0.35, 0], "n": [0, -1, 0]},
                "vestL": {"c": [-0.02, -0.34, 0.1], "d": [0.2, -1, 0], "n": [0.3, 0, 1]}})
cfg = rifle("obrez", SEC, A, rack="none")
OPEN = [-0.012, 0.03, 0.028, 8, -12, -24]
gun = [[0, Z], [0.16, [-0.008, 0.016, 0.018, 5, -4, -14]], [0.3, [-0.01, 0.024, 0.024, 7, -6, -20]], [0.42, [-0.012, 0.03, 0.028, 8, -14, -25]], [0.5, [-0.012, 0.022, 0.028, 8, -18, -26]],
       [0.6, OPEN], [1.0, [-0.012, 0.031, 0.028, 8, -11, -24]], [1.4, [-0.012, 0.03, 0.028, 8, -12, -23]], [1.56, [-0.012, 0.026, 0.028, 8, -14, -24]], [1.66, [-0.008, 0.036, 0.024, 5, 9, -14]],
       [1.74, [-0.006, 0.03, 0.02, 3, 5, -8]], [1.84, [-0.004, 0.032, 0.018, 2, 6, -6]], [2.05, [0.002, -0.004, -0.002, -1, -1.5, 2]], [2.4, Z]]
brl = [[0, Z], [0.3, Z], [0.44, [0, 0, 0, 0, -44, 0]], [0.52, [0, 0, 0, 0, -37, 0]], [0.6, [0, 0, 0, 0, -40, 0]], [1.58, [0, 0, 0, 0, -40, 0]], [1.68, [0, 0, 0, 0, 1.5, 0]], [1.73, Z], [2.4, Z]]
L = [[0, Z], [0.3, Z], [0.44, {"p": "foreL", "o": [0, -0.05, 0.016]}], [0.56, {"p": "foreL", "o": [0, -0.046, 0.014]}], [0.66, {"p": "foreL", "o": [-0.06, -0.1, 0.06]}],
     [0.86, {"p": "vestL"}], [0.96, {"p": "vestL", "o": [0, -0.03, 0]}], [1.18, {"p": "magL", "o": [-0.05, 0.06, 0.07]}], [1.38, {"p": "magL", "o": [0, 0.02, 0.025]}], [1.5, {"p": "magL"}],
     [1.58, {"p": "foreL", "o": [-0.01, -0.07, 0.02]}], [1.67, {"p": "foreL", "o": [0, 0.006, 0]}], [1.76, [0, -0.006, 0.006, 0, -3, 3]], [1.95, Z], [2.4, Z]]
Lf = [[0, "fore"], [0.56, "fore"], [0.64, "open"], [0.84, "reach"], [0.96, "magg"], [1.5, "magg"], [1.55, "open"], [1.62, "flat"], [1.7, "flat"], [1.86, "fore"], [2.4, "fore"]]
cfg["extra"] = {"barrels": {"file": F + A["barrels"] + ".glb", "pivot": [0, 0.112, 0.004]}}
cfg["clips"]["reload"] = {"sec": SEC, "gun": gun, "barrels": brl, "L": L, "Lf": Lf,
    "Rf": [[0, "grip"], [SEC, "grip"]],
    "poleL": [[0, [0, 0, 0]], [0.4, [0, -0.08, 0.04]], [0.9, [0.05, -0.2, 0]], [1.45, [0, -0.1, 0.05]], [SEC, [0, 0, 0]]],
    "mag": [["drop", 0.5, 0.8], ["hide", 0.81, 0.94], ["hand", 0.96, 1.5, "seat", [0, 0, 0]]]}

# inspect: a tamer turn that keeps both hands inside arm's reach (the template's 58° roll pulled the arms through the gun)
_Z = [0, 0, 0, 0, 0, 0]
cfg["clips"]["inspect"]["gun"] = [[0, _Z], [0.12, [0.004, -0.005, 0.004, -2, -2, 3]], [0.45, [-0.04, 0.03, 0.02, 30, 6, 22]], [1.1, [-0.045, 0.035, 0.02, 34, 5, 25]],
    [1.25, [-0.04, 0.035, 0.02, 28, 8, 12]], [1.55, [-0.025, 0.04, 0.015, -14, 12, -40]], [2.0, [-0.026, 0.042, 0.015, -16, 11, -44]], [2.5, [-0.025, 0.04, 0.015, -15, 11, -42]],
    [2.85, [0.004, -0.006, 0.004, 2, -2, -3]], [3.2, _Z]]

cfg["clips"]["inspect"]["L"] = [[0, _Z], [3.2, _Z]]; cfg["clips"]["inspect"]["Lf"] = [[0, "fore"], [3.2, "fore"]]   # no magazine to check on a double barrel
cfg["clips"]["inspect"].pop("mag", None)
cfg["shoulders"] = [0.06, 0.02, -0.3, -25]
json.dump(cfg, open(f"{D}/obrez.json", "w"), indent=1)
print("ok", list(cfg["clips"]))
