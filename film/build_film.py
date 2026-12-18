"""Meet Popo: a 24-second intro film, built in Blender from Popo's own model and clips.

  "D:\\New folder\\blender.exe" --background ..\\art\\popo\\popo.blend --python build_film.py
Saves meet_popo.blend next to this script (open it and press Space to play).
Then: render_film.py renders the frames, encode_film.py writes meet_popo.mp4 with the sound.

Timeline (24 fps, frame = seconds * 24):
  0-4 s    sky, sun and clouds; the camera tilts down to the meadow
  4 s      Popo pops up out of the grass and waves: "Hi! I'm Popo!"
  8.5-15 s five activity toys pop up around him, one per line
  16.5 s   Popo cheers, the toys burst into stars, "Popo" drops in letter by letter
  19.5 s   "Come and play with me!"   21 s  "Learn & Play" pill, happy jump
"""
import bpy
import math
import os
import random
from mathutils import Vector, Euler

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, "..", "art", "popo", "build_art.py")
FPS, END = 24, 588
random.seed(7)

# the art helpers (mat, ball, box, cyl, text, tube, flat_shape, group, icon_*) from build_art.py
src = open(ART, encoding="utf-8").read().split("\nART = {")[0]
A = {"__file__": ART}
exec(compile(src, ART, "exec"), A)
lin, mat, ball, cyl, text, tube, flat_shape, group = (A[k] for k in
    ("lin", "mat", "ball", "cyl", "text", "tube", "flat_shape", "group"))

scene = bpy.context.scene
S = lambda sec: int(round(sec * FPS))


# ---------------------------------------------------------------- keyframes
def key(obj, path, frame, value, interp="BEZIER", easing="AUTO"):
    setattr(obj, path, value)
    obj.keyframe_insert(path, frame=frame)
    ad = obj.animation_data
    act = ad.action
    for fc in _fcurves(act, obj):
        if fc.data_path == path:
            for kp in fc.keyframe_points:
                if abs(kp.co.x - frame) < 0.01:
                    kp.interpolation = interp
                    kp.easing = easing


def _fcurves(act, obj):
    if hasattr(act, "fcurves") and len(getattr(act, "fcurves", [])):
        return act.fcurves
    out = []   # slotted actions (Blender 4.4+)
    for layer in getattr(act, "layers", []):
        for strip in layer.strips:
            for bag in strip.channelbags:
                out += list(bag.fcurves)
    return out


def ease_all(obj, interp="BEZIER"):
    if obj.animation_data and obj.animation_data.action:
        for fc in _fcurves(obj.animation_data.action, obj):
            for kp in fc.keyframe_points:
                kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"


# ---------------------------------------------------------------- clean the stage
for name in ("Stage_ground", "Stage_camera", "Key", "Fill", "Rim", "Stage_target"):
    o = bpy.data.objects.get(name)
    if o:
        bpy.data.objects.remove(o, do_unlink=True)

scene.frame_start, scene.frame_end = 0, END - 1
scene.render.fps = FPS
scene.render.resolution_x, scene.render.resolution_y = 1920, 1080
scene.render.resolution_percentage = 100
scene.render.film_transparent = False
for engine in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
    try:
        scene.render.engine = engine
        break
    except TypeError:
        continue
scene.eevee.taa_render_samples = 32
try:
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
except TypeError:
    pass


def no_shadow(o):
    for attr in ("visible_shadow",):
        if hasattr(o, attr):
            setattr(o, attr, False)


def emit_mat(name, hex_str, strength=1.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = lin(hex_str)
    em.inputs["Strength"].default_value = strength
    if alpha < 1:
        tr = nt.nodes.new("ShaderNodeBsdfTransparent")
        mix = nt.nodes.new("ShaderNodeMixShader")
        mix.inputs["Fac"].default_value = alpha
        nt.links.new(tr.outputs[0], mix.inputs[1])
        nt.links.new(em.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], out.inputs["Surface"])
        if hasattr(m, "surface_render_method"):
            m.surface_render_method = "BLENDED"
        else:
            m.blend_method = "BLEND"
    else:
        nt.links.new(em.outputs[0], out.inputs["Surface"])
    return m


def set_mat(o, m):
    o.data.materials.clear()
    o.data.materials.append(m)


# ---------------------------------------------------------------- sky and light
world = bpy.data.worlds.new("FilmSky")
scene.world = world
world.use_nodes = True
nt = world.node_tree
nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputWorld")
amb = nt.nodes.new("ShaderNodeBackground")
amb.inputs["Color"].default_value = lin("#DCEEFF")
amb.inputs["Strength"].default_value = 0.55
tc = nt.nodes.new("ShaderNodeTexCoord")
sep = nt.nodes.new("ShaderNodeSeparateXYZ")
ramp = nt.nodes.new("ShaderNodeValToRGB")
cr = ramp.color_ramp
cr.elements[0].position, cr.elements[0].color = 0.0, lin("#EAF7FF")
cr.elements[1].position, cr.elements[1].color = 1.0, lin("#4FB0F2")
e = cr.elements.new(0.45)
e.color = lin("#A6DBFF")
sky = nt.nodes.new("ShaderNodeBackground")
sky.inputs["Strength"].default_value = 1.0
lp = nt.nodes.new("ShaderNodeLightPath")
mix = nt.nodes.new("ShaderNodeMixShader")
nt.links.new(tc.outputs["Window"], sep.inputs[0])
nt.links.new(sep.outputs["Y"], ramp.inputs["Fac"])
nt.links.new(ramp.outputs["Color"], sky.inputs["Color"])
nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs["Fac"])
nt.links.new(amb.outputs[0], mix.inputs[1])
nt.links.new(sky.outputs[0], mix.inputs[2])
nt.links.new(mix.outputs[0], out.inputs["Surface"])

bpy.ops.object.light_add(type="SUN", rotation=(math.radians(52), 0, math.radians(-28)))
sun_light = bpy.context.active_object
sun_light.name = "Sunlight"
sun_light.data.energy = 2.6
sun_light.data.angle = math.radians(5)
sun_light.data.color = (1.0, 0.97, 0.9)

bpy.ops.object.light_add(type="AREA", location=(1.5, 4.5, 4.0))
rim = bpy.context.active_object
rim.name = "Popo_rim"
rim.data.energy = 260
rim.data.size = 3.0
rim.data.color = (0.85, 0.93, 1.0)
tgt = bpy.data.objects.new("rim_target", None)
scene.collection.objects.link(tgt)
tgt.location = (0, 0, 1.2)
rim.constraints.new("TRACK_TO").target = tgt

# ---------------------------------------------------------------- the land
A["MATTE"] = True
A["MATS"].clear()
bpy.ops.mesh.primitive_plane_add(size=500)
ground = bpy.context.active_object
ground.name = "Ground"
set_mat(ground, mat("#66C75F"))

HILLS = [  # (y, colour, ry, [(x, rx, height)])   back rows lighter, like air in between
    (46, "#BDEBA6", 9, [(-34, 24, 11), (0, 26, 13), (34, 24, 10), (-66, 22, 9), (66, 22, 9)]),
    (31, "#98DC82", 7, [(-22, 17, 7.5), (12, 18, 8.5), (42, 16, 6.5), (-50, 16, 6.5)]),
    (19, "#78CF6A", 5, [(-13, 12, 4.6), (15, 13, 4.2), (-36, 12, 4.2), (38, 12, 4.6)]),
]
hill_list = []
for y, c, ry, hs in HILLS:
    for x, rx, hz in hs:
        ball(c, (x, y, 0), 1.0, (rx, ry, hz))
        hill_list.append((x, y, rx, ry, hz))


def hill_z(x, y):
    z = 0.0
    for hx, hy, rx, ry, hz in hill_list:
        d = 1 - ((x - hx) / rx) ** 2 - ((y - hy) / ry) ** 2
        if d > 0:
            z = max(z, hz * math.sqrt(d))
    return z


def tree(x, y, s=1.0):
    z = hill_z(x, y) - 0.2
    cyl("#B9845A", (x, y, z + 0.9 * s), 0.28 * s, 1.8 * s)
    ball("#3E9E4E", (x, y, z + 2.3 * s), 1.25 * s, (1, 1, 1.1))
    ball("#4FB55C", (x - 0.45 * s, y - 0.55 * s, z + 2.6 * s), 0.75 * s)


for x, y, s in [(-14, 18, 1.2), (-11.5, 18.5, 0.9), (13, 19, 1.3), (17, 17.5, 0.85),
                (-24, 30, 1.6), (5, 30, 1.4), (27, 29, 1.5), (-40, 18, 1.2), (40, 18.5, 1.2)]:
    tree(x, y, s)

# flowers in the meadow, kept out of Popo's spot
FLOWER = ["#FF8FAB", "#FFE27A", "#FFFFFF", "#C9B6FF"]
placed = 0
while placed < 70:
    x, y = random.uniform(-11, 11), random.uniform(-3.5, 10)
    if abs(x) < 2.2 and y < 3:
        continue
    c = random.choice(FLOWER)
    s = random.uniform(0.75, 1.15)
    g = group((x, y, 0.1 * s), (0, 0, random.uniform(0, 360)), s)
    for k in range(5):
        a = math.radians(k * 72)
        ball(c, (0.15 * math.cos(a), 0.15 * math.sin(a), 0), 0.12, (1, 1, 0.55), parent=g)
    ball("#FFB43D", (0, 0, 0.03), 0.09, (1, 1, 0.7), parent=g)
    placed += 1

# ---------------------------------------------------------------- the sky things
A["MATTE"] = False
A["MATS"].clear()
sun = group((-9, 72, 33))
sb = ball(None, (0, 0, 0), 4.2, parent=sun)
set_mat(sb, emit_mat("sun_core", "#FFD447", 1.0))
halo = ball(None, (0, 1.0, 0), 6.6, (1, 0.05, 1), parent=sun)
set_mat(halo, emit_mat("sun_halo", "#FFF0A8", 1.0, alpha=0.35))
rays = group((0, 1.5, 0))
rays.parent = sun
for k in range(12):
    a = math.radians(k * 30)
    r = ball(None, (7.6 * math.cos(a), 0, 7.6 * math.sin(a)), 1.0, (1.25, 0.2, 0.42),
             parent=rays, rot=(0, -k * 30, 0))
    set_mat(r, emit_mat("sun_ray", "#FFE06B", 1.0))
face = emit_mat("sun_face", "#8A5A1E", 1.0)
for sx in (-1, 1):
    e = ball(None, (sx * 1.3, -4.0, 0.7), 0.42, (1, 0.5, 1.3), parent=sun)
    set_mat(e, face)
    ch = ball(None, (sx * 2.3, -3.5, -0.6), 0.6, (1, 0.4, 0.6), parent=sun)
    set_mat(ch, emit_mat("sun_cheek", "#FFA86B", 1.0))
smile = tube(None, [(1.4 * math.cos(math.radians(a)), -4.1, -0.5 + 1.0 * math.sin(math.radians(a)))
                    for a in range(205, 336, 10)], 0.2, parent=sun)
set_mat(smile, face)
for o in [sun] + list(sun.children_recursive):
    no_shadow(o)
key(rays, "rotation_euler", 0, Euler((0, 0, 0)), "LINEAR")
key(rays, "rotation_euler", END, Euler((0, math.radians(-40), 0)), "LINEAR")

cloud_mat = bpy.data.materials.new("cloud")
cloud_mat.use_nodes = True
b = cloud_mat.node_tree.nodes["Principled BSDF"]
b.inputs["Base Color"].default_value = (1, 1, 1, 1)
b.inputs["Roughness"].default_value = 0.9
b.inputs["Emission Color"].default_value = (1, 1, 1, 1)
b.inputs["Emission Strength"].default_value = 0.35
for i, (x, y, z, s) in enumerate([(-30, 58, 22, 4.5), (20, 63, 31, 3.4), (14, 56, 19, 4.2), (34, 60, 25, 4.0),
                                  (-46, 64, 15, 3.4), (50, 62, 14, 3.6), (2, 52, 13, 2.6)]):
    c = group((x, y, z), scale=s)
    for cx, cz, r in [(-1.2, 0, 0.9), (0, 0.45, 1.25), (1.25, 0.05, 0.95), (0.5, -0.2, 0.8), (-0.6, -0.25, 0.8)]:
        p = ball(None, (cx, 0, cz), r, (1, 0.7, 1), parent=c)
        set_mat(p, cloud_mat)
        no_shadow(p)
    key(c, "location", 0, Vector((x, y, z)), "LINEAR")
    key(c, "location", END, Vector((x + 6 + 3 * (i % 3), y, z)), "LINEAR")

# ---------------------------------------------------------------- Popo
arm = bpy.data.objects["Popo"]
mover = bpy.data.objects.new("Popo_mover", None)
scene.collection.objects.link(mover)
arm.parent = mover
ad = arm.animation_data
for t in ad.nla_tracks:
    t.mute = True
ad.action = None
acts = bpy.data.actions


def nla_track(name):
    t = ad.nla_tracks.new()
    t.name = name
    return t


base = nla_track("film_idle")
st = base.strips.new("idle", 0, acts["idle_loop"])
st.repeat = math.ceil(END / 48) + 1
st.extrapolation = "HOLD"
tracks = [nla_track("film_A"), nla_track("film_B")]
CLIPS = [  # (seconds, action, repeats)
    (4.6, "wave", 1),
    (8.45, "talk_loop", 1.35), (10.0, "talk_loop", 0.83), (11.5, "talk_loop", 0.83),
    (13.0, "talk_loop", 0.94), (14.5, "talk_loop", 1.11),
    (16.5, "cheer", 2), (19.4, "wave", 1), (21.0, "happy_jump", 1),
]
for i, (sec, act, rep) in enumerate(CLIPS):
    s = tracks[i % 2].strips.new(f"{act}_{i}", S(sec), acts[act])
    s.repeat = rep
    s.extrapolation = "NOTHING"
    s.blend_type = "REPLACE"
    s.blend_in = s.blend_out = 4

# pop up out of the grass at 4 s
P0 = S(4.0)
key(mover, "location", 0, Vector((0, 0, -2.9)), "CONSTANT")
key(mover, "location", P0, Vector((0, 0, -2.9)), "QUAD", "EASE_OUT")
key(mover, "location", P0 + 7, Vector((0, 0, 0.55)), "QUAD", "EASE_IN")
key(mover, "location", P0 + 12, Vector((0, 0, 0.0)))
key(mover, "scale", P0 + 11, Vector((1, 1, 1)))
key(mover, "scale", P0 + 12, Vector((1.14, 1.14, 0.82)))
key(mover, "scale", P0 + 16, Vector((0.96, 0.96, 1.06)))
key(mover, "scale", P0 + 20, Vector((1, 1, 1)))

# ---------------------------------------------------------------- sparkle bursts
SPARK_COLS = ["#FF6B6B", "#FFB43D", "#5CCB7A", "#43A8F2", "#A78BFA", "#FFE27A"]
star_pts = [((1.0 if k % 2 == 0 else 0.45) * math.cos(math.radians(90 + k * 36)),
             (1.0 if k % 2 == 0 else 0.45) * math.sin(math.radians(90 + k * 36))) for k in range(10)]
spark_base = {}
for c in SPARK_COLS:
    o = flat_shape(c, star_pts, extrude=0.18, bevel=0.12, loc=(0, 0, -50))
    o.name = "spark_base"
    o.hide_render = o.hide_viewport = True
    spark_base[c] = o.data


def burst(center, frame, n, speed=5.0, size=0.2, life=1.1, yr=(-0.9, 0.1)):
    center = Vector(center)
    g = Vector((0, 0, -7.0))
    for _ in range(n):
        c = random.choice(SPARK_COLS)
        o = bpy.data.objects.new("spark", spark_base[c])
        scene.collection.objects.link(o)
        no_shadow(o)
        d = Vector((random.uniform(-1, 1), random.uniform(*yr), random.uniform(0.2, 1.2))).normalized()
        v = d * speed * random.uniform(0.55, 1.0)
        spin = Vector([random.uniform(-9, 9) for _ in range(3)])
        s = size * random.uniform(0.7, 1.3)
        rot0 = Euler((math.radians(90), 0, random.uniform(0, 6.28)))
        key(o, "scale", frame - 1, Vector((0, 0, 0)))
        steps = int(life * FPS)
        for f in range(0, steps + 1, 2):
            t = f / FPS
            o.location = center + v * t + 0.5 * g * t * t
            o.keyframe_insert("location", frame=frame + f)
            o.rotation_euler = Euler((rot0.x + spin.x * t, rot0.y + spin.y * t, rot0.z + spin.z * t))
            o.keyframe_insert("rotation_euler", frame=frame + f)
        key(o, "scale", frame + 2, Vector((s, s, s)))
        key(o, "scale", frame + int(steps * 0.6), Vector((s, s, s)))
        key(o, "scale", frame + steps, Vector((0, 0, 0)))


burst((0, 0.6, 0.7), P0 + 6, 14, speed=4.5, yr=(0.0, 0.8))

# ---------------------------------------------------------------- the five toys
ICONS = [  # (builder, the view it was designed for, arc angle, second it pops)
    ("icon_abc", (0.35, -1.0, 0.35), 160, 8.5),
    ("icon_letters", (0.0, -1.0, 0.2), 125, 10.0),
    ("icon_trace", (0.0, -1.0, 0.3), 90, 11.5),
    ("icon_dots", (0.25, -1.0, 0.2), 55, 13.0),
    ("icon_animals", (0.25, -1.0, 0.15), 20, 14.5),
]
ARC_C, ARC_R, TOY = Vector((0, 0.8, 1.5)), 3.8, 2.2
VANISH = S(16.25)
toys = []
for i, (name, view, ang, sec) in enumerate(ICONS):
    before = set(bpy.data.objects)
    A[name]()
    new = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in new:
        if o.type in {"MESH", "CURVE", "FONT"}:
            ev = o.evaluated_get(deps)
            pts += [ev.matrix_world @ Vector(c) for c in ev.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    toy = group((lo + hi) / 2)
    toy.name = name
    bpy.context.view_layer.update()
    for o in new:
        if o.parent is None:
            mw = o.matrix_world.copy()
            o.parent = toy
            o.matrix_world = mw
    s0 = TOY / max(hi.x - lo.x, hi.z - lo.z)
    # turn the toy so the side it was designed to show faces the camera
    v = Vector(view).normalized()
    phi = math.atan2(v.x, -v.y)
    from mathutils import Quaternion
    q_yaw = Quaternion((0, 0, 1), -phi)
    v2 = q_yaw @ v
    q = v2.rotation_difference(Vector((0, -1, 0.1)).normalized()) @ q_yaw
    base_rot = q.to_euler("XYZ")
    a = math.radians(ang)
    holder = group(ARC_C + Vector((ARC_R * math.cos(a), 0, ARC_R * math.sin(a))))
    holder.name = name + "_spot"
    toy.parent = holder
    toy.location = (0, 0, 0)
    fc = holder.driver_add("location", 2)
    fc.driver.type = "SCRIPTED"
    fc.driver.expression = f"{holder.location.z:.3f} + sin(frame*0.12 + {i * 1.3:.2f})*0.09"
    f0 = S(sec)
    toy.rotation_mode = "XYZ"
    spun = base_rot.copy()
    spun.z -= math.radians(70)
    key(toy, "scale", f0 - 1, Vector((0, 0, 0)))
    key(toy, "rotation_euler", f0 - 1, spun)
    key(toy, "scale", f0 + 5, Vector([s0 * 1.28] * 3))
    key(toy, "scale", f0 + 9, Vector([s0 * 0.9] * 3))
    key(toy, "rotation_euler", f0 + 9, base_rot)
    key(toy, "scale", f0 + 13, Vector([s0] * 3))
    fv = VANISH + 3 * i
    key(toy, "scale", fv, Vector([s0] * 3))
    key(toy, "scale", fv + 3, Vector([s0 * 1.2] * 3))
    key(toy, "scale", fv + 7, Vector((0, 0, 0)))
    burst(holder.location, fv + 6, 9, speed=3.5, size=0.17, life=0.9)
    toys.append((holder.location.x, f0))

# Popo turns to look at each toy, then back to the camera
key(mover, "rotation_euler", 0, Euler((0, 0, 0)))
for x, f0 in toys:
    ang = math.radians(6.5 * x)
    key(mover, "rotation_euler", f0 + 6, Euler((0, 0, ang)))
    key(mover, "rotation_euler", f0 + 30, Euler((0, 0, ang)))
key(mover, "rotation_euler", S(16.0), Euler((0, 0, 0)))

burst((0, -0.4, 2.0), S(16.7), 40, speed=7.5, size=0.22, life=1.3)

# ---------------------------------------------------------------- the title
A["MATTE"] = False
A["MATS"].clear()
TITLE_Z = 5.25
letters = []
for ch, col in zip("Popo", ["#FF6B6B", "#FFB43D", "#5CCB7A", "#43A8F2"]):
    t = text(ch, col, (0, 0.6, TITLE_Z), size=1.9, extrude=0.24)
    t.data.bevel_depth = 0.06
    # a white sticker border behind each letter, so it reads against the sky
    w = text(ch, "#FFFFFF", (0, 0, -0.22), size=1.9, rot=(0, 0, 0), parent=t, extrude=0.04)
    w.data.bevel_depth = 0.15
    letters.append(t)
bpy.context.view_layer.update()
widths = [t.dimensions.x for t in letters]
gap = 0.1
total = sum(widths) + gap * (len(widths) - 1)
x = -total / 2
for i, t in enumerate(letters):
    cx = x + widths[i] / 2
    x += widths[i] + gap
    f0 = S(17.0 + 0.5 * i)
    top = Vector((cx, 0.6, TITLE_Z + 5.5))
    rest = Vector((cx, 0.6, TITLE_Z))
    key(t, "scale", f0 - 1, Vector((0, 0, 0)), "CONSTANT")
    key(t, "scale", f0, Vector((1, 1, 1)))
    key(t, "location", 0, top, "CONSTANT")
    key(t, "location", f0, top, "QUAD", "EASE_IN")
    key(t, "location", f0 + 7, rest, "QUAD", "EASE_OUT")
    key(t, "scale", f0 + 6, Vector((1, 1, 1)))
    key(t, "scale", f0 + 7, Vector((1.18, 0.8, 1)))
    key(t, "location", f0 + 11, rest + Vector((0, 0, 0.35)), "QUAD", "EASE_IN")
    key(t, "scale", f0 + 11, Vector((0.95, 1.08, 1)))
    key(t, "location", f0 + 15, rest)
    key(t, "scale", f0 + 15, Vector((1, 1, 1)))
    # a little wobble afterwards, each letter on its own beat
    t.rotation_mode = "XYZ"
    fc = t.driver_add("rotation_euler", 1)
    fc.driver.type = "SCRIPTED"
    fc.driver.expression = f"sin(frame*0.16 + {i * 1.6:.1f})*0.05*(frame>{f0 + 15})"

pill = group((0, 0.2, 3.95))
cap = [(1.35 + 0.42 * math.cos(math.radians(a)), 0.42 * math.sin(math.radians(a))) for a in range(-90, 91, 15)]
cap += [(-1.35 + 0.42 * math.cos(math.radians(a)), 0.42 * math.sin(math.radians(a))) for a in range(90, 271, 15)]
flat_shape("#FFFFFF", cap, extrude=0.1, bevel=0.1, parent=pill)
text("Learn & Play", "#2F80D8", (0, -0.3, -0.02), size=0.52, parent=pill, extrude=0.05)
fp = S(21.0)
key(pill, "scale", fp - 1, Vector((0, 0, 0)))
key(pill, "scale", fp + 5, Vector((1.2, 1.2, 1.2)))
key(pill, "scale", fp + 9, Vector((0.94, 0.94, 0.94)))
key(pill, "scale", fp + 13, Vector((1, 1, 1)))
burst((0, -0.1, 3.95), fp + 3, 12, speed=4.0, size=0.15, life=0.9)

# ---------------------------------------------------------------- camera
cam_data = bpy.data.cameras.new("FilmCam")
cam_data.lens = 35
cam = bpy.data.objects.new("FilmCam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
look = bpy.data.objects.new("cam_look", None)
scene.collection.objects.link(look)
tr = cam.constraints.new("TRACK_TO")
tr.target = look
tr.track_axis, tr.up_axis = "TRACK_NEGATIVE_Z", "UP_Y"

CAM = [  # (second, camera, look-at)
    (0.0, (0, -8.6, 1.9), (0, 30, 16)),
    (0.6, (0, -8.5, 1.85), (0, 30, 15.5)),
    (3.6, (0, -7.6, 1.5), (0, 0, 1.25)),
    (4.6, (0, -7.5, 1.5), (0, 0, 1.25)),
    (7.2, (0, -6.9, 1.45), (0, 0, 1.3)),
    (8.2, (0, -13.4, 2.95), (0, 0, 2.95)),
    (15.6, (0.5, -13.0, 2.9), (0.1, 0, 2.95)),
    (16.9, (0, -12.6, 2.95), (0, 0, 3.1)),
    (24.5, (0, -11.9, 2.9), (0, 0, 3.1)),
]
for sec, c, l in CAM:
    key(cam, "location", S(sec), Vector(c))
    key(look, "location", S(sec), Vector(l))

# ---------------------------------------------------------------- sound
mix_wav = os.path.join(HERE, "mix.wav")
if os.path.exists(mix_wav):
    se = scene.sequence_editor_create()
    coll = se.strips if hasattr(se, "strips") else se.sequences
    snd = coll.new_sound("mix", mix_wav, 1, 0)
    scene.sync_mode = "AUDIO_SYNC"

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "meet_popo.blend"), relative_remap=True)
print("FILM built", flush=True)
