"""Turn Blender renders into app assets (D:/popo/app/assets):
  - each Popo clip in renders/sprites/<clip>/ -> popo_<name>.webp, an animated WebP at 12 fps,
    all cropped with one shared box so Popo stays the same size whichever clip is playing;
  - renders/art/*.png -> art_<name>.webp (icons trimmed, hills cropped to a strip of ground).
"""
import glob
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
DST = os.path.join(HERE, "..", "..", "app", "assets")
NAMES = {"idle_loop": "idle", "wave": "wave", "cheer": "cheer",
         "think": "think", "oops": "oops", "talk_loop": "talk"}
H = 360

clips = {}
for clip in NAMES:
    files = sorted(glob.glob(os.path.join(HERE, "renders", "sprites", clip, "*.png")))
    clips[clip] = [Image.open(f).convert("RGBA") for f in files]

box = None
for frames in clips.values():
    for im in frames:
        b = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
        box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
pad = 6
box = (max(0, box[0] - pad), max(0, box[1] - pad), box[2] + pad, box[3] + pad)
print("shared box", box)

for clip, frames in clips.items():
    out = []
    for im in frames:
        c = im.crop(box)
        out.append(c.resize((round(c.width * H / c.height), H), Image.LANCZOS))
    path = os.path.join(DST, f"popo_{NAMES[clip]}.webp")
    out[0].save(path, save_all=True, append_images=out[1:], duration=83, loop=0,
                quality=82, method=6, lossless=False, alpha_quality=90)
    print("wrote", os.path.basename(path), len(out), "frames", os.path.getsize(path) // 1024, "KB", out[0].size)

for f in sorted(glob.glob(os.path.join(HERE, "renders", "art", "*.png"))):
    name = os.path.splitext(os.path.basename(f))[0]
    im = Image.open(f).convert("RGBA")
    if name == "hills":
        # keep the middle, where the hills fill the width, and cut the round bottoms off
        w, h = im.size
        im = im.crop((int(w * 0.15), 0, int(w * 0.85), int(h * 0.80)))
        im = im.crop((0, im.getchannel("A").getbbox()[1], im.width, im.height))
    else:
        im = im.crop(im.getchannel("A").getbbox())
        if name.startswith("icon"):
            im.thumbnail((360, 360), Image.LANCZOS)
    path = os.path.join(DST, f"art_{name}.webp")
    im.save(path, quality=85, method=6, alpha_quality=90)
    print("wrote", os.path.basename(path), im.size, os.path.getsize(path) // 1024, "KB")
