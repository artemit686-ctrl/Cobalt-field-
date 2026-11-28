# Makes places/<map>-solo from places/<map>: the same ground for ПОЛИГОН С БОТАМИ, every id suffixed "-s"
# (an id is one object in the whole world), the squad brain left out (the referee spawns its own).
import sys, re, os, glob, shutil
m = sys.argv[1]; src = f"places/{m}"; dst = f"places/{m}-solo"
os.makedirs(f"{dst}/cells", exist_ok=True)
for f in glob.glob(f"{dst}/cells/*.scene"): os.remove(f)
for f in glob.glob(f"{src}/cells/*.scene"):
    t = open(f).read()
    out, skip = [], False
    for line in t.split("\n"):
        k = re.match(r"^([^\s#][^:]*|\"[^\"]+\"):\s*$", line)
        if k:
            key = k.group(1).strip('"')
            skip = key == "squad-brain"
            if skip: continue
            out.append(f'"{key}-s":' if ("/" in key or key.startswith('"')) else f"{key}-s:"); continue
        if skip and (line.startswith(" ") or line == ""):
            if line == "": skip = False; out.append(line)
            continue
        skip = False
        line = re.sub(r"^(\s+id:\s*)(\"?)([^\"\s]+)(\"?)\s*$", lambda g: f"{g.group(1)}{g.group(2)}{g.group(3)}-s{g.group(4)}", line)
        line = re.sub(r"^(\s+parent:\s*)(\"?)([^\"\s]+)(\"?)\s*$", lambda g: f"{g.group(1)}{g.group(2)}{g.group(3)}-s{g.group(4)}" if g.group(3) not in ("null",) else g.group(0), line)
        out.append(line)
    open(f"{dst}/cells/{os.path.basename(f)}", "w").write("\n".join(out))
cfg = open(f"{src}/config.yaml").read()
open(f"{dst}/config.yaml", "w").write("instance: solo        # ПОЛИГОН С БОТАМИ: a copy per player, you and the bots alone\npersistence: ephemeral\n" + cfg)
open(f"{dst}/sim.js", "w").write("// this map's referee: the shared one (scripts/referee.js)\nexport { tick, cadence } from \"../../scripts/referee.js\";\n")
print("ok", m)
