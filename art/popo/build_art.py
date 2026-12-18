"""Popo's app art, made in Blender in the same soft toy style as Popo:
five activity icons, the home-screen hills and a cloud. Transparent PNGs into renders/art/,
then post_art.py writes WebP files to app/assets/.

  "D:\\New folder\\blender.exe" --background --factory-startup --python build_art.py [-- name ...]
"""
import bpy
import math
import os
import sys
from mathutils import Vector, Euler
from bpy_extras.object_utils import world_to_camera_view

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "renders", "art")
os.makedirs(OUT, exist_ok=True)
FONT = "C:/Windows/Fonts/ARLRDBD.TTF"   # Arial Rounded MT Bold, for the 3D letters
only = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
scene = bpy.context.scene


# ---------------------------------------------------------------- basics
def lin(hex_str):
    h = hex_str.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


MATS = {}
MATTE = False


def mat(hex_str, rough=0.5, coat=0.15):
    if MATTE:
        rough, coat = 0.85, 0.0
    key = (hex_str, rough)
    if key in MATS:
        return MATS[key]
    m = bpy.data.materials.new(hex_str)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(hex_str)
    b.inputs["Roughness"].default_value = rough
    for k in ("Specular IOR Level", "Specular"):
        if k in b.inputs:
            b.inputs[k].default_value = 0.35
            break
    if "Coat Weight" in b.inputs:
        b.inputs["Coat Weight"].default_value = coat
    MATS[key] = m
    return m


def smooth(o, angle=40):
    try:
        with bpy.context.temp_override(active_object=o, selected_objects=[o], object=o):
            bpy.ops.object.shade_auto_smooth(angle=math.radians(angle))
    except Exception:
        for p in o.data.polygons:
            p.use_smooth = True


def put(o, color, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), parent=None, rough=0.5):
    o.location = loc
    o.rotation_euler = Euler([math.radians(a) for a in rot])
    o.scale = scale
    if color:
        o.data.materials.clear()
        o.data.materials.append(mat(color, rough))
    if parent:
        o.parent = parent
    return o


def ball(color, loc, r=1.0, scale=(1, 1, 1), parent=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=r)
    o = bpy.context.active_object
    for p in o.data.polygons:
        p.use_smooth = True
    return put(o, color, loc, rot, scale, parent)


def box(color, loc, size, bevel=0.18, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.active_object
    put(o, color, loc, rot, size, parent)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    m = o.modifiers.new("bevel", "BEVEL")
    m.width = bevel
    m.segments = 6
    m.limit_method = "NONE"
    smooth(o, 35)
    return o


def cyl(color, loc, r, depth, verts=48, rot=(0, 0, 0), parent=None, bevel=0.0, r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=depth)
    o = bpy.context.active_object
    put(o, color, loc, rot, (1, 1, 1), parent)
    if bevel:
        m = o.modifiers.new("bevel", "BEVEL")
        m.width = bevel
        m.segments = 4
        m.limit_method = "ANGLE"
    smooth(o, 50 if verts > 8 else 20)
    return o


def text(body, color, loc, size=1.0, rot=(90, 0, 0), parent=None, extrude=0.12):
    bpy.ops.object.text_add()
    o = bpy.context.active_object
    o.data.body = body
    if os.path.exists(FONT):
        o.data.font = bpy.data.fonts.load(FONT, check_existing=True)
    o.data.size = size
    o.data.extrude = extrude
    o.data.bevel_depth = 0.035
    o.data.bevel_resolution = 4
    o.data.align_x = "CENTER"
    o.data.align_y = "CENTER"
    return put(o, color, loc, rot, (1, 1, 1), parent)


def tube(color, pts, r, parent=None, radii=None, closed=False):
    cu = bpy.data.curves.new("tube", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = 8
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (*p, 1)
        if radii:
            sp.points[i].radius = radii[i]
    sp.use_cyclic_u = closed
    o = bpy.data.objects.new("tube", cu)
    scene.collection.objects.link(o)
    return put(o, color, parent=parent)


def flat_shape(color, pts2d, extrude=0.25, bevel=0.15, loc=(0, 0, 0), rot=(90, 0, 0), parent=None):
    """A puffy 2D outline (cookie-cutter shape with rounded edges)."""
    cu = bpy.data.curves.new("shape", "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    cu.extrude = extrude
    cu.bevel_depth = bevel
    cu.bevel_resolution = 6
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts2d) - 1)
    for i, (x, y) in enumerate(pts2d):
        sp.points[i].co = (x, y, 0, 1)
    sp.use_cyclic_u = True
    o = bpy.data.objects.new("shape", cu)
    scene.collection.objects.link(o)
    return put(o, color, loc, rot, (1, 1, 1), parent)


def group(loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
    o = bpy.data.objects.new("group", None)
    scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = Euler([math.radians(a) for a in rot])
    o.scale = (scale,) * 3
    return o


# ---------------------------------------------------------------- stage
def reset():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for c in (bpy.data.meshes, bpy.data.curves, bpy.data.lights, bpy.data.cameras):
        for d in list(c):
            if d.users == 0:
                c.remove(d)


def setup_render(w, h):
    for engine in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            scene.render.engine = engine
            break
        except TypeError:
            continue
    try:
        scene.eevee.taa_render_samples = 64
    except AttributeError:
        pass
    scene.render.resolution_x, scene.render.resolution_y = w, h
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    s = scene.render.image_settings
    if hasattr(s, "media_type"):
        s.media_type = "IMAGE"
    s.file_format = "PNG"
    s.color_mode = "RGBA"
    try:
        scene.view_settings.view_transform = "Standard"
    except TypeError:
        pass
    world = bpy.data.worlds.get("ArtWorld") or bpy.data.worlds.new("ArtWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = lin("#FFF3E2")
    bg.inputs["Strength"].default_value = 0.75


def lights(target=(0, 0, 0), scale=1.0, sun=False):
    t = bpy.data.objects.new("target", None)
    scene.collection.objects.link(t)
    t.location = target

    def area(loc, energy, size, color=(1, 1, 1)):
        bpy.ops.object.light_add(type="AREA", location=[v * scale + target[i] for i, v in enumerate(loc)])
        L = bpy.context.active_object
        L.data.energy = energy * scale * scale
        L.data.size = size * scale
        L.data.color = color
        c = L.constraints.new("TRACK_TO")
        c.target = t
    area((-4.0, -5.0, 5.5), 420, 4.0, (1.0, 0.96, 0.9))
    area((5.0, -4.0, 2.0), 130, 5.0, (0.9, 0.95, 1.0))
    area((2.0, 5.0, 4.5), 380, 3.0)
    if sun:
        bpy.ops.object.light_add(type="SUN", rotation=(math.radians(50), 0, math.radians(-30)))
        bpy.context.active_object.data.energy = 2.2


def camera_fit(view_dir=(0.0, -1.0, 0.45), margin=1.1, ortho=True, lens=60, aspect=1.0):
    """Point a camera along view_dir and fit every visible object in the frame."""
    bpy.ops.object.camera_add()
    cam = bpy.context.active_object
    scene.camera = cam
    d = Vector(view_dir).normalized()
    cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    pts = []
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    for o in scene.objects:
        if o.type in {"MESH", "CURVE", "FONT"}:
            ev = o.evaluated_get(deps)
            pts += [ev.matrix_world @ Vector(c) for c in ev.bound_box]
    centre = sum(pts, Vector()) / len(pts)
    cam.data.type = "ORTHO" if ortho else "PERSP"
    cam.data.ortho_scale = 10
    cam.location = centre + d * 30
    bpy.context.view_layer.update()
    for _ in range(2):
        uv = [world_to_camera_view(scene, cam, p) for p in pts]
        u0, u1 = min(p.x for p in uv), max(p.x for p in uv)
        v0, v1 = min(p.y for p in uv), max(p.y for p in uv)
        R = cam.matrix_world.to_quaternion() @ Vector((1, 0, 0))
        U = cam.matrix_world.to_quaternion() @ Vector((0, 1, 0))
        sc = cam.data.ortho_scale
        w_x = sc if aspect >= 1 else sc * aspect
        w_y = sc / aspect if aspect >= 1 else sc
        cam.location += R * ((u0 + u1) / 2 - 0.5) * w_x + U * ((v0 + v1) / 2 - 0.5) * w_y
        need = max((u1 - u0) * w_x / (1 if aspect >= 1 else aspect), (v1 - v0) * w_y * (aspect if aspect >= 1 else 1))
        cam.data.ortho_scale = need * margin
        bpy.context.view_layer.update()
    return cam


def render(name):
    scene.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True)
    print("POPO art", name, flush=True)


# ---------------------------------------------------------------- the pictures
def icon_abc():
    for (L, col, letcol, loc, size, rz) in [
        ("A", "#FF6B6B", "#FFF6E8", (-0.75, 0, 0), 1.7, 18),
        ("B", "#43A8F2", "#FFE27A", (1.05, 0.35, -0.22), 1.25, -14),
        ("C", "#5CCB7A", "#FFF6E8", (-0.45, 0.25, 1.48), 1.25, -8),
    ]:
        g = group(loc, (0, 0, rz))
        box(col, (0, 0, 0), (size, size, size), bevel=size * 0.16, parent=g)
        text(L, letcol, (0, -size / 2 - 0.01, -size * 0.04), size=size * 0.78, parent=g, extrude=0.06)


def icon_letters():
    g = group((0, 0, 0), (0, -38, 0))
    cyl("#FFC93D", (0, 0, 0.4), 0.36, 2.8, verts=6, parent=g, bevel=0.04)
    cyl("#C9D3E0", (0, 0, 1.95), 0.37, 0.32, parent=g, bevel=0.03)
    cyl("#FF8FAB", (0, 0, 2.35), 0.36, 0.5, parent=g, bevel=0.12)
    cyl("#F6CF9A", (0, 0, -1.4), 0.36, 0.82, r2=0.11, parent=g)
    cyl("#3A3F55", (0, 0, -1.93), 0.115, 0.26, r2=0.0, parent=g)
    text("a", "#A78BFA", (0.2, 0.3, -1.45), size=1.7, extrude=0.16)


def icon_trace():
    cols = ["#FF6B6B", "#FFB43D", "#5CCB7A", "#43A8F2"]
    for i, c in enumerate(cols):
        R = 1.9 - i * 0.36
        tube(c, [(R * math.cos(math.radians(a)), 0, R * math.sin(math.radians(a)) - 0.4) for a in range(0, 181, 6)], 0.17)
    ball("#FFFFFF", (-1.55, -0.3, -0.45), 0.5, (1.25, 0.8, 0.7))
    ball("#FFFFFF", (1.55, -0.3, -0.45), 0.5, (1.25, 0.8, 0.7))
    ball("#FFFFFF", (-1.1, -0.45, -0.5), 0.38)
    ball("#FFFFFF", (1.1, -0.45, -0.5), 0.38)


def icon_dots():
    pts = []
    for k in range(10):
        a = math.radians(90 + k * 36)
        r = 1.9 if k % 2 == 0 else 0.85
        pts.append((r * math.cos(a), r * math.sin(a)))
    flat_shape("#FFC93D", pts, extrude=0.28, bevel=0.22)
    for k in range(5):
        x, y = pts[k * 2]
        ball("#FFFFFF", (x * 1.02, -0.55, y * 1.02), 0.3)
        ball("#43A8F2", (x * 1.02, -0.8, y * 1.02), 0.13)
    ball("#3A3F55", (-0.36, -0.5, 0.15), 0.12, (1, 0.6, 1.25))
    ball("#3A3F55", (0.36, -0.5, 0.15), 0.12, (1, 0.6, 1.25))
    tube("#3A3F55", [(0.3 * math.cos(math.radians(a)), -0.52, -0.2 + 0.25 * math.sin(math.radians(a))) for a in range(200, 341, 10)], 0.045)


def icon_animals():
    grey, inner = "#A3B1D6", "#FFB3C4"
    ball(grey, (0, 0, 0), 1.15, (1.0, 0.95, 0.95))
    for s in (-1, 1):
        ball(grey, (s * 1.25, 0.25, 0.1), 0.95, (0.32, 0.75, 1.0), rot=(0, 0, s * 25))
        ball(inner, (s * 1.18, 0.02, 0.1), 0.72, (0.2, 0.6, 0.85), rot=(0, 0, s * 25))
        ball("#232842", (s * 0.4, -0.98, 0.3), 0.16, (1, 0.7, 1.2))
        ball("#FFFFFF", (s * 0.4 + 0.05, -1.1, 0.38), 0.05)
        ball("#FF9DB2", (s * 0.68, -0.85, -0.15), 0.2, (1, 0.5, 0.7))
    trunk = [(0, -0.95, -0.05), (0, -1.25, -0.45), (0, -1.38, -0.85), (0, -1.38, -1.2), (0, -1.55, -1.45), (0, -1.8, -1.45)]
    tube(grey, trunk, 1.0, radii=[0.34, 0.3, 0.26, 0.23, 0.21, 0.2])


def hills():
    global MATTE
    MATTE = True
    MATS.clear()
    greens = ["#A8E58A", "#7FD36B", "#5CC15F", "#47AE55"]
    rows = [  # (y depth, colour, [(x, radius x, height)])
        (6, greens[0], [(-11, 7, 3.2), (-1, 8, 4.0), (10, 7.5, 3.4)]),
        (4, greens[1], [(-7, 7, 2.6), (5, 8, 2.9), (15, 6, 2.2), (-17, 6, 2.0)]),
        (2, greens[2], [(-13, 8, 1.9), (0, 9, 2.1), (13, 8, 1.8), (-24, 7, 1.7), (24, 7, 1.7)]),
        (0, greens[3], [(-8, 10, 1.2), (8, 10, 1.25), (-22, 9, 1.4), (22, 9, 1.4)]),
    ]
    for y, c, hs in rows:
        for x, rx, hz in hs:
            ball(c, (x, y, 0), 1.0, (rx, 2.5, hz))
    for x, y, z, s in [(-12.5, 3.0, 1.7, 1.0), (-10.8, 3.2, 1.6, 0.75), (11.5, 3.0, 1.5, 1.05), (6.0, 5.0, 2.6, 0.7)]:
        cyl("#B9845A", (x, y, z + 0.6 * s), 0.22 * s, 1.4 * s)
        ball("#3E9E4E", (x, y, z + 1.7 * s), 0.95 * s, (1, 1, 1.1))
        ball("#4FB55C", (x - 0.35 * s, y - 0.4, z + 2.0 * s), 0.6 * s)
    for x, c in [(-4, "#FF8FAB"), (-3.3, "#FFE27A"), (3.6, "#FFFFFF"), (4.4, "#FF8FAB"), (-15, "#FFE27A"), (16, "#FFFFFF")]:
        ball(c, (x, -1.6, 0.95), 0.22, (1, 1, 0.8))
        ball("#FFB43D", (x, -1.8, 0.98), 0.09)


def cloud():
    global MATTE
    MATTE = False
    MATS.clear()
    for x, z, r in [(-1.2, 0, 0.9), (0, 0.45, 1.25), (1.25, 0.05, 0.95), (0.5, -0.2, 0.8), (-0.6, -0.25, 0.8)]:
        ball("#FFFFFF", (x, 0, z), r, (1, 0.7, 1))


ART = {
    "icon_abc": (icon_abc, 512, 512, (0.35, -1.0, 0.35)),
    "icon_letters": (icon_letters, 512, 512, (0.0, -1.0, 0.2)),
    "icon_trace": (icon_trace, 512, 512, (0.0, -1.0, 0.3)),
    "icon_dots": (icon_dots, 512, 512, (0.25, -1.0, 0.2)),
    "icon_animals": (icon_animals, 512, 512, (0.25, -1.0, 0.15)),
    "hills": (hills, 2400, 560, (0.0, -1.0, 0.55)),
    "cloud": (cloud, 512, 320, (0.0, -1.0, 0.1)),
}

for name, (build, w, h, view) in ART.items():
    if only and name not in only:
        continue
    reset()
    setup_render(w, h)
    build()
    lights(scale=3.0 if name == "hills" else 1.0, sun=name == "hills")
    camera_fit(view, margin=1.02 if name == "hills" else 1.1, aspect=w / h)
    render(name)
