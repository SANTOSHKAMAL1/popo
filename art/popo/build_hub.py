"""Art for the new home hub and the sticker book, in the same soft toy style as Popo.
Big buttons (play, watch, gift), balloons for the sky, and 18 stickers. Transparent PNGs
into renders/hub/, then post_hub.py writes WebP files to app/assets/.

  "D:\\New folder\\blender.exe" --background --factory-startup --python build_hub.py [-- name ...]
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, "build_art.py")
src = open(ART, encoding="utf-8").read().split("\nART = {")[0]
A = {"__file__": ART}
exec(compile(src, ART, "exec"), A)
ball, box, cyl, text, tube, flat_shape, group = (A[k] for k in
    ("ball", "box", "cyl", "text", "tube", "flat_shape", "group"))
A["OUT"] = os.path.join(HERE, "renders", "hub")
os.makedirs(A["OUT"], exist_ok=True)
only = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
DARK = "#3A3F55"


def arc(r, a0, a1, step=8):
    return [(r * math.cos(math.radians(a)), r * math.sin(math.radians(a))) for a in range(a0, a1 + 1, step)]


def face(y, z=0.0, s=1.0, x=0.0):
    """Two eyes and a smile on a surface facing the camera (-y)."""
    for sx in (-1, 1):
        ball(DARK, (x + sx * 0.32 * s, y, z + 0.12 * s), 0.11 * s, (1, 0.6, 1.25))
        ball("#FFFFFF", (x + sx * 0.32 * s + 0.04 * s, y - 0.06 * s, z + 0.18 * s), 0.035 * s)
    tube(DARK, [(x + 0.24 * s * math.cos(math.radians(a)), y, z - 0.16 * s + 0.18 * s * math.sin(math.radians(a)))
                for a in range(205, 336, 10)], 0.04 * s)


def star_pts(r=1.0, inner=0.45, n=5):
    return [((r if k % 2 == 0 else r * inner) * math.cos(math.radians(90 + k * 180 / n)),
             (r if k % 2 == 0 else r * inner) * math.sin(math.radians(90 + k * 180 / n))) for k in range(2 * n)]


def heart_pts(s=1.0):
    pts = []
    for k in range(10, 351, 8):   # skip the dip at the top: a bevel turns it into a spike
        t = math.radians(k)
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((x / 16 * s, y / 16 * s))
    return pts


# ---------------------------------------------------------------- hub buttons
def hub_play():
    # a chunky game pad
    pad = [(-1.6 + 0.75 * math.cos(math.radians(a)), -0.1 + 0.75 * math.sin(math.radians(a))) for a in range(90, 271, 10)]
    pad += [(1.6 + 0.75 * math.cos(math.radians(a)), -0.1 + 0.75 * math.sin(math.radians(a))) for a in range(-90, 91, 10)]
    flat_shape("#5CCB7A", pad, extrude=0.35, bevel=0.25)
    box("#FFFFFF", (-1.55, -0.62, -0.1), (0.95, 0.2, 0.3), bevel=0.1)
    box("#FFFFFF", (-1.55, -0.62, -0.1), (0.3, 0.2, 0.95), bevel=0.1)
    for (x, z, c) in [(1.35, 0.25, "#FF6B6B"), (1.85, -0.15, "#FFB43D"), (1.35, -0.55, "#43A8F2"), (0.85, -0.15, "#FFE27A")]:
        ball(c, (x, -0.6, z), 0.21, (1, 0.6, 1))
    face(-0.62, z=0.35, s=0.8)


def hub_watch():
    # a little TV with a play sign and antennae
    box("#FF6B6B", (0, 0, 0), (3.4, 1.1, 2.5), bevel=0.4)
    box("#BDE8FF", (-0.25, -0.5, 0.05), (2.4, 0.2, 1.75), bevel=0.25)
    flat_shape("#FFFFFF", [(-0.35, 0.45), (-0.35, -0.45), (0.45, 0.0)], extrude=0.08, bevel=0.08, loc=(-0.25, -0.65, 0.05))
    for z in (0.55, 0.05, -0.45):
        ball("#FFE27A", (1.35, -0.55, z), 0.16, (1, 0.6, 1))
    for s in (-1, 1):
        tube(DARK, [(s * 0.3, 0, 1.2), (s * 0.95, 0, 2.05)], 0.06)
        ball("#FFB43D", (s * 0.98, 0, 2.1), 0.2)
    for s in (-1, 1):
        cyl("#D94848", (s * 1.1, 0, -1.45), 0.18, 0.4)


def hub_gift():
    box("#A78BFA", (0, 0, -0.35), (2.5, 2.5, 2.0), bevel=0.22)
    box("#C4B0FF", (0, 0, 0.82), (2.8, 2.8, 0.55), bevel=0.2)
    box("#FFE27A", (0, -1.27, -0.35), (0.5, 0.1, 2.02), bevel=0.06)
    box("#FFE27A", (0, -1.42, 0.82), (0.55, 0.1, 0.58), bevel=0.06)
    for s in (-1, 1):
        ball("#FFE27A", (s * 0.55, 0, 1.4), 0.55, (1.1, 0.45, 0.8), rot=(0, s * 30, 0))
    ball("#FFB43D", (0, -0.1, 1.3), 0.25)
    for (x, z) in [(-0.8, -0.8), (0.8, 0.1), (-0.7, 0.3), (0.75, -0.9)]:
        ball("#FFFFFF", (x, -1.27, z), 0.1, (1, 0.5, 1))


def balloon(col):
    ball(col, (0, 0, 0), 1.0, (0.9, 0.9, 1.1))
    ball("#FFFFFF", (-0.35, -0.75, 0.4), 0.18, (1, 0.5, 1.4))
    cyl(col, (0, 0, -1.15), 0.14, 0.18, r2=0.06)
    tube("#8A93A8", [(0, 0, -1.25), (0.15, 0, -1.8), (-0.1, 0, -2.4), (0.1, 0, -3.0)], 0.02)


def balloon_red(): balloon("#FF6B6B")
def balloon_yellow(): balloon("#FFC93D")
def balloon_blue(): balloon("#43A8F2")
def balloon_purple(): balloon("#A78BFA")


def rainbow():
    for i, c in enumerate(["#FF6B6B", "#FFB43D", "#FFE27A", "#5CCB7A", "#43A8F2", "#A78BFA"]):
        R = 6.0 - i * 0.42
        tube(c, [(R * math.cos(math.radians(a)), 0, R * math.sin(math.radians(a))) for a in range(0, 181, 3)], 0.22)


# ---------------------------------------------------------------- stickers
def st_apple():
    ball("#FF6B6B", (0, 0, 0), 1.0, (1.05, 0.95, 0.95))
    cyl("#8B5A2B", (0, 0, 1.0), 0.07, 0.45, rot=(0, 12, 0))
    ball("#5CCB7A", (0.35, 0, 1.15), 0.32, (1.2, 0.35, 0.6), rot=(0, -30, 0))
    face(-0.92, s=1.0)


def st_bug():
    ball("#FF6B6B", (0, 0.1, 0), 1.0, (1, 0.9, 0.85))
    tube(DARK, [(0, -0.95, 0.45), (0, -0.98, -0.6)], 0.04)
    for x, z in [(-0.5, 0.35), (0.5, 0.35), (-0.55, -0.3), (0.55, -0.3), (-0.2, -0.05), (0.25, 0.65)]:
        ball(DARK, (x, -0.82, z), 0.15, (1, 0.5, 1))
    ball(DARK, (0, -0.6, 0.85), 0.5, (1, 0.8, 0.7))
    for sx in (-1, 1):
        ball("#FFFFFF", (sx * 0.18, -1.05, 0.9), 0.1, (1, 0.5, 1))
        tube(DARK, [(sx * 0.15, -0.7, 1.15), (sx * 0.45, -0.8, 1.6)], 0.03)
        ball(DARK, (sx * 0.47, -0.8, 1.63), 0.08)


def st_flower():
    for k in range(6):
        a = math.radians(k * 60)
        ball("#FF8FAB", (0.6 * math.cos(a), 0, 0.6 * math.sin(a)), 0.42, (1, 0.4, 1))
    ball("#FFE27A", (0, -0.12, 0), 0.45, (1, 0.6, 1))
    face(-0.4, s=0.7)


def st_heart():
    # two puffy lobes and a turned square: a heart with no sharp points for a bevel to spoil
    for sx in (-1, 1):
        ball("#FF6B6B", (sx * 0.46, 0, 0.32), 0.6, (1, 0.55, 1))
    box("#FF6B6B", (0, 0, -0.22), (1.15, 0.66, 1.15), bevel=0.32, rot=(0, 45, 0))
    face(-0.4, z=0.05, s=0.9)


def st_star():
    flat_shape("#FFC93D", star_pts(1.3), extrude=0.3, bevel=0.22)
    face(-0.55, z=-0.05, s=0.85)


def st_sun():
    ball("#FFD447", (0, 0, 0), 0.9)
    for k in range(10):
        a = math.radians(k * 36)
        ball("#FFB43D", (1.25 * math.cos(a), 0.1, 1.25 * math.sin(a)), 0.3, (1.0, 0.35, 0.45), rot=(0, -k * 36, 0))
    face(-0.86, s=0.95)


def st_cloud():
    for x, z, r in [(-0.9, 0, 0.7), (0, 0.35, 0.95), (0.95, 0.05, 0.72), (0.4, -0.2, 0.62), (-0.45, -0.22, 0.62)]:
        ball("#FFFFFF", (x, 0, z), r, (1, 0.75, 1))
    face(-0.75, z=0.05, s=0.85)


def st_tree():
    cyl("#B9845A", (0, 0, -0.9), 0.25, 1.2)
    ball("#5CCB7A", (0, 0, 0.35), 1.0, (1, 0.9, 1.0))
    ball("#7FD36B", (-0.45, -0.4, 0.65), 0.45)
    for x, z in [(0.4, 0.6), (-0.5, 0.1), (0.3, 0.0)]:
        ball("#FF6B6B", (x, -0.85, z), 0.13)


def st_house():
    box("#FFE3DF", (0, 0, -0.35), (1.8, 1.4, 1.4), bevel=0.12)
    flat_shape("#FF6B6B", [(-1.2, 0.0), (1.2, 0.0), (0, 1.1)], extrude=0.8, bevel=0.15, loc=(0, 0, 0.35))
    box("#B9845A", (0, -0.72, -0.62), (0.5, 0.1, 0.85), bevel=0.08)
    box("#BDE8FF", (-0.55, -0.72, -0.15), (0.4, 0.1, 0.4), bevel=0.05)
    box("#BDE8FF", (0.55, -0.72, -0.15), (0.4, 0.1, 0.4), bevel=0.05)


def st_icecream():
    cyl("#F6CF9A", (0, 0, -0.75), 0.6, 1.5, r2=0.06, rot=(180, 0, 0))
    ball("#FF8FAB", (0, 0, 0.25), 0.65)
    ball("#A3E4FF", (0, 0, 0.85), 0.5)
    ball("#FF6B6B", (0, 0, 1.38), 0.17)
    face(-0.62, z=0.2, s=0.75)


def st_cupcake():
    cyl("#43A8F2", (0, 0, -0.5), 0.55, 0.8, r2=0.75)
    ball("#FFE3F0", (0, 0, 0.15), 0.85, (1, 1, 0.6))
    ball("#FFE3F0", (0, 0, 0.55), 0.5, (1, 1, 0.8))
    ball("#FF6B6B", (0, 0, 1.0), 0.2)
    for x, z in [(-0.45, 0.25), (0.35, 0.4), (0.05, 0.15)]:
        ball("#FFC93D", (x, -0.72, z), 0.06)
    face(-0.75, z=-0.45, s=0.6)


def st_fish():
    ball("#FFB43D", (0, 0, 0), 1.0, (1.2, 0.6, 0.8))
    flat_shape("#FF6B6B", [(1.0, 0.0), (1.8, 0.6), (1.75, -0.6)], extrude=0.12, bevel=0.1)
    ball(DARK, (-0.65, -0.48, 0.2), 0.12)
    ball("#FFFFFF", (-0.62, -0.57, 0.25), 0.04)
    for x in (-0.1, 0.3):
        tube("#FF6B6B", [(x + 0.2 * math.cos(math.radians(a)), -0.6, 0.45 * math.sin(math.radians(a))) for a in range(-60, 61, 10)], 0.05)


def st_moon():
    pts = [(math.cos(math.radians(a)), math.sin(math.radians(a))) for a in range(60, 301, 8)]
    pts += [(0.45 + 0.75 * math.cos(math.radians(a)), 0.75 * math.sin(math.radians(a))) for a in range(270, 89, -8)]
    flat_shape("#FFE27A", pts, extrude=0.3, bevel=0.2)
    ball(DARK, (-0.55, -0.55, 0.15), 0.08, (1, 0.6, 1.2))
    ball("#FFB3C4", (-0.6, -0.5, -0.15), 0.12, (1, 0.5, 0.7))


def st_rocket():
    ball("#FFFFFF", (0, 0, 0.2), 0.6, (1, 1, 1.9))
    ball("#FF6B6B", (0, 0, 1.15), 0.32, (1, 1, 1.2))
    ball("#43A8F2", (0, -0.5, 0.35), 0.24, (1, 0.5, 1))
    for s in (-1, 1):
        flat_shape("#FF6B6B", [(s * 0.45, -0.5), (s * 0.95, -1.1), (s * 0.45, -0.95)], extrude=0.1, bevel=0.08)
    ball("#FFB43D", (0, 0, -1.05), 0.3, (1, 1, 1.4))


def st_car():
    box("#43A8F2", (0, 0, -0.1), (2.4, 1.0, 0.8), bevel=0.3)
    box("#43A8F2", (-0.1, 0, 0.5), (1.3, 0.9, 0.7), bevel=0.3)
    box("#BDE8FF", (-0.1, -0.46, 0.5), (1.0, 0.05, 0.45), bevel=0.1)
    for x in (-0.75, 0.75):
        cyl(DARK, (x, -0.35, -0.55), 0.35, 0.3, rot=(90, 0, 0))
        cyl("#C9D3E0", (x, -0.52, -0.55), 0.15, 0.05, rot=(90, 0, 0))
    ball("#FFE27A", (1.15, -0.4, -0.05), 0.12)


def st_umbrella():
    pts = arc(1.3, 0, 180, 6)
    scallop = []
    for k in range(6):
        x0 = -1.3 + k * 0.433
        scallop += [(x0 + 0.2165 + 0.2165 * math.cos(math.radians(a)), 0.18 * math.sin(math.radians(a))) for a in range(180, 361, 30)]
    flat_shape("#A78BFA", pts + scallop, extrude=0.2, bevel=0.15, loc=(0, 0, 0.1))
    tube("#3A3F55", [(0, 0, 0.1), (0, 0, -1.2), (0.1, 0, -1.35), (0.3, 0, -1.3)], 0.06)


def st_crown():
    pts = [(-1.0, -0.5), (1.0, -0.5), (1.0, 0.45), (0.6, 0.0), (0.3, 0.6), (0.0, 0.05), (-0.3, 0.6), (-0.6, 0.0), (-1.0, 0.45)]
    flat_shape("#FFC93D", pts, extrude=0.25, bevel=0.15)
    for x, z, c in [(-0.5, -0.22, "#FF6B6B"), (0, -0.22, "#43A8F2"), (0.5, -0.22, "#5CCB7A")]:
        ball(c, (x, -0.42, z), 0.13)


def st_rainbow():
    for i, c in enumerate(["#FF6B6B", "#FFB43D", "#5CCB7A", "#43A8F2"]):
        R = 1.5 - i * 0.3
        tube(c, [(R * math.cos(math.radians(a)), 0, R * math.sin(math.radians(a)) - 0.3) for a in range(0, 181, 6)], 0.15)
    for s in (-1, 1):
        ball("#FFFFFF", (s * 1.2, -0.2, -0.35), 0.38, (1.3, 0.8, 0.8))


def icon_words():
    # an open picture book: a cat on the left page, the word on the right
    box("#5CCB7A", (0, 0.12, -0.08), (3.5, 0.16, 2.3), bevel=0.12)
    for sx in (-1, 1):
        box("#FFFDF5", (sx * 0.83, 0, 0), (1.6, 0.14, 2.05), bevel=0.06, rot=(0, sx * -4, 0))
    ball("#FFB43D", (-0.85, -0.12, -0.05), 0.5, (1, 0.5, 0.95))
    for sx in (-1, 1):
        flat_shape("#FFB43D", [(-0.18, 0), (0.18, 0), (0, 0.3)], extrude=0.08, bevel=0.05, loc=(-0.85 + sx * 0.3, -0.12, 0.3))
    face(-0.32, z=-0.02, s=0.6, x=-0.85)
    for i, (ch, col) in enumerate([("c", "#FF6B6B"), ("a", "#43A8F2"), ("t", "#A78BFA")]):
        text(ch, col, (0.38 + i * 0.42, -0.14, -0.2), size=0.75)
    ball("#FFC93D", (1.45, -0.3, 0.95), 0.2)


STICKERS = ["st_apple", "st_bug", "st_star", "st_flower", "st_heart", "st_sun", "st_cloud", "st_tree", "st_house",
            "st_icecream", "st_cupcake", "st_fish", "st_moon", "st_rocket", "st_car", "st_umbrella", "st_crown", "st_rainbow"]
ITEMS = {"hub_play": (0.15, -1, 0.25), "hub_watch": (0.25, -1, 0.15), "hub_gift": (0.45, -1, 0.35),
         "balloon_red": (0, -1, 0.1), "balloon_yellow": (0, -1, 0.1), "balloon_blue": (0, -1, 0.1), "balloon_purple": (0, -1, 0.1),
         "rainbow": (0, -1, 0.05)}
ITEMS.update({s: (0.2, -1, 0.15) for s in STICKERS})
ITEMS["icon_words"] = (0.25, -1, 0.35)
for s in ("st_car", "st_house"):
    ITEMS[s] = (0.35, -1, 0.25)

for name, view in ITEMS.items():
    if only and name not in only:
        continue
    A["reset"]()
    A["MATS"].clear()
    w, h = (1200, 640) if name == "rainbow" else (512, 512)
    A["setup_render"](w, h)
    globals()[name]()
    A["lights"]()
    A["camera_fit"](view, margin=1.06, aspect=w / h)
    A["render"](name)
