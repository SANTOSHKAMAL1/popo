"""renders/hub/*.png -> app/assets/: hub_*.webp (360 px), balloon_*.webp (220 px tall),
rainbow.webp (900 px wide) and st_*.webp stickers (240 px), each trimmed to its picture."""
import glob
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
DST = os.path.join(HERE, "..", "..", "app", "assets")
total = 0
for f in sorted(glob.glob(os.path.join(HERE, "renders", "hub", "*.png"))):
    name = os.path.splitext(os.path.basename(f))[0]
    im = Image.open(f).convert("RGBA")
    im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
    if name == "rainbow":
        im = im.resize((900, round(900 * im.height / im.width)), Image.LANCZOS)
    else:
        size = 360 if name.startswith(("hub_", "icon_")) else 240 if name.startswith("st_") else 220
        im.thumbnail((size, size), Image.LANCZOS)
    out = os.path.join(DST, ("art_" if name.startswith("icon_") else "") + name + ".webp")
    im.save(out, quality=84, alpha_quality=90, method=6)
    total += os.path.getsize(out)
print("wrote", len(glob.glob(os.path.join(HERE, "renders", "hub", "*.png"))), "files,", total // 1024, "KB")
