"""Bunny clips (renders/<clip>/*.png) -> app/assets/bunny_<clip>.webp, animated at 12 fps.
One shared crop box for every clip, and the same pixel scale as Popo's clips (popo_*.webp are
360 px tall from a 295 px box), so the two keep their true sizes side by side.
"""
import glob
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
DST = os.path.join(HERE, "..", "..", "app", "assets")
CLIPS = ["idle", "wave", "cheer", "dance"]
SCALE = 360 / 295

clips = {c: [Image.open(f).convert("RGBA") for f in sorted(glob.glob(os.path.join(HERE, "renders", c, "*.png")))]
         for c in CLIPS}
box = None
for frames in clips.values():
    for im in frames:
        b = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
        box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
pad = 6
box = (max(0, box[0] - pad), max(0, box[1] - pad), box[2] + pad, box[3] + pad)
size = (round((box[2] - box[0]) * SCALE), round((box[3] - box[1]) * SCALE))
print("shared box", box, "->", size)
for c, frames in clips.items():
    out = [im.crop(box).resize(size, Image.LANCZOS) for im in frames]
    path = os.path.join(DST, f"bunny_{c}.webp")
    out[0].save(path, save_all=True, append_images=out[1:], duration=83, loop=0,
                quality=82, alpha_quality=90, method=6, lossless=False)
    print(c, len(out), "frames", os.path.getsize(path) // 1024, "KB")
