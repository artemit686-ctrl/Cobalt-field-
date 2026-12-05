# raw 768 render → 512 icon with a faint baked drop shadow, png + webp q85; contact sheet on #0d0c0a
import glob, os
from PIL import Image, ImageFilter
OUT = "/workspace/icons3d/out"
for f in sorted(glob.glob(f"{OUT}/raw-*.png")):
    im = Image.open(f).convert("RGBA"); n = os.path.basename(f)[4:-4]
    a = im.split()[3]
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0)); sh.putalpha(a.point(lambda v: int(v * 0.55)))
    sh = sh.filter(ImageFilter.GaussianBlur(10))
    base = Image.new("RGBA", im.size, (0, 0, 0, 0)); base.alpha_composite(sh, (8, 14)); base.alpha_composite(im)
    ic = base.resize((512, 512), Image.LANCZOS)
    ic.save(f"{OUT}/{n}.png"); ic.save(f"{OUT}/{n}.webp", "WEBP", quality=85, method=6)
