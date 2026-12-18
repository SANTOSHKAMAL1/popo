"""Crop rendered Popo poses with one shared box (so Popo stays the same size
in every pose) and write them, plus app icons, to D:/popo/app/assets."""
import glob
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "renders", "poses")
DST = os.path.join(HERE, "..", "..", "app", "assets")
os.makedirs(DST, exist_ok=True)

files = sorted(glob.glob(os.path.join(SRC, "popo_*.png")))
imgs = {os.path.basename(f): Image.open(f).convert("RGBA") for f in files}

box = None
for im in imgs.values():
    b = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
pad = 12
box = (max(0, box[0] - pad), max(0, box[1] - pad), box[2] + pad, box[3] + pad)

H = 420
for name, im in imgs.items():
    c = im.crop(box)
    c = c.resize((round(c.width * H / c.height), H), Image.LANCZOS)
    c.save(os.path.join(DST, name), optimize=True)
    print("wrote", name, c.size)

# icons: Popo (idle) on a warm cream square, safe for Android "maskable" cropping
idle = imgs["popo_idle.png"].crop(imgs["popo_idle.png"].getchannel("A").getbbox())
for size in (192, 512):
    bg = Image.new("RGBA", (size, size), (255, 230, 194, 255))
    s = size * 0.66 / max(idle.size)
    p = idle.resize((round(idle.width * s), round(idle.height * s)), Image.LANCZOS)
    bg.alpha_composite(p, ((size - p.width) // 2, (size - p.height) // 2 + round(size * 0.02)))
    bg.convert("RGB").save(os.path.join(DST, f"icon-{size}.png"), optimize=True)
    print("wrote icon", size)
