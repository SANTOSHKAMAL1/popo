"""Build Popo the owlet mascot in Blender, render previews, export GLB.

Run headless:
  "D:\\New folder\\blender.exe" --background --factory-startup --python build_popo.py
Optional args after `--`:  --no-render   --no-export
"""
import bpy
import math
import os
import sys
from mathutils import Vector, Quaternion, Euler

HERE = os.path.dirname(os.path.abspath(__file__))
RENDER_DIR = os.path.join(HERE, "renders")
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
os.makedirs(RENDER_DIR, exist_ok=True)

# ---------------------------------------------------------------- palette
PALETTE = {
    "body":   "#43A8F2",   # sky blue
    "accent": "#2F8FE0",   # deeper blue (wings, tufts)
    "face":   "#B9E4FF",   # pale face disc
    "belly":  "#FFEBC4",   # cream belly
    "beak":   "#FFA53D",   # orange beak + feet
    "cheek":  "#FF8FAB",   # pink blush
    "eye":    "#FFFFFF",
    "pupil":  "#1E2240",
    "ground": "#FFDDB0",
    "sky":    "#FFF6E8",
}


def srgb_to_linear(hex_str):
    h = hex_str.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


def make_mat(name, hex_str, rough=0.55, spec=0.3, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*srgb_to_linear(hex_str), 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    for key in ("Specular IOR Level", "Specular"):
        if key in bsdf.inputs:
            bsdf.inputs[key].default_value = spec
            break
    if coat and "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    return m


# ---------------------------------------------------------------- helpers
def ellipsoid_surface(center, axes, direction):
    """Point on an ellipsoid surface along `direction`, plus outward normal."""
    d = Vector(direction).normalized()
    a, b, c = axes
    t = 1.0 / math.sqrt((d.x / a) ** 2 + (d.y / b) ** 2 + (d.z / c) ** 2)
    p = Vector(center) + d * t
    rel = p - Vector(center)
    n = Vector((rel.x / a ** 2, rel.y / b ** 2, rel.z / c ** 2)).normalized()
    return p, n


def face_quat(normal, roll_up=Vector((0, 0, 1))):
    """Quaternion that points local +Z along `normal` (local +Y roughly up)."""
    return normal.to_track_quat("Z", "Y")


def finish(o, name, material, parent, subd):
    o.name = name
    bpy.ops.object.shade_smooth()
    if subd:
        mod = o.modifiers.new("Subdivision", "SUBSURF")
        mod.levels = subd
        mod.render_levels = subd
    o.data.materials.append(material)
    o.parent = parent
    return o


def sphere(name, loc, scale, material, parent, quat=None, subd=1, segs=24, rings=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=1.0, location=loc)
    o = bpy.context.active_object
    o.scale = scale
    if quat is not None:
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = quat
    return finish(o, name, material, parent, subd)


def cone(name, loc, r1, depth, material, parent, quat=None, subd=0):
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=r1, radius2=0.0, depth=depth, location=loc)
    o = bpy.context.active_object
    if quat is not None:
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = quat
    return finish(o, name, material, parent, subd)


# ---------------------------------------------------------------- scene reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

M = {k: make_mat(f"Popo_{k}", v) for k, v in PALETTE.items() if k not in ("ground", "sky")}
M["eye"] = make_mat("Popo_eye", PALETTE["eye"], rough=0.15, spec=0.6, coat=0.6)
M["pupil"] = make_mat("Popo_pupil", PALETTE["pupil"], rough=0.1, spec=0.7, coat=1.0)
M["beak"] = make_mat("Popo_beak", PALETTE["beak"], rough=0.35)

bpy.ops.object.empty_add(type="PLAIN_AXES", location=(0, 0, 0))
root = bpy.context.active_object
root.name = "Popo_parts"

# bone name -> (head, tail, parent); filled in while building the parts
BONES = {
    "root": (Vector((0, 0, 0)), Vector((0, 0.6, 0)), None),
    "body": (Vector((0, 0, 0)), Vector((0, 0, 1.05)), "root"),
}

# ---------------------------------------------------------------- body
BODY_C = Vector((0.0, 0.0, 1.05))
BODY_AX = (1.0, 0.92, 1.05)
body = sphere("Popo_body", BODY_C, BODY_AX, M["body"], root, subd=1, segs=48, rings=24)

# belly patch: a second ellipsoid poking through the lower front
sphere("Popo_belly", (0.0, -0.36, 0.80), (0.70, 0.60, 0.70), M["belly"], root, subd=1, segs=32, rings=16)

# ---------------------------------------------------------------- face
for side in (-1, 1):
    p, n = ellipsoid_surface(BODY_C, BODY_AX, (side * 0.36, -1.0, 0.34))
    q = face_quat(n)
    tag = "L" if side < 0 else "R"
    # pale facial disc behind each eye (overlapping -> owl "heart" face)
    sphere(f"Popo_face_{tag}", p - n * 0.02, (0.40, 0.40, 0.12), M["face"], root, quat=q)
    # eye white
    eye_c = p + n * 0.06
    BONES[f"eye_{tag}"] = (eye_c.copy(), eye_c + Vector((0, 0, 0.3)), "body")
    sphere(f"Popo_eye_{tag}", eye_c, (0.255, 0.275, 0.12), M["eye"], root, quat=q)
    # pupil, nudged inward and slightly down -> cute, friendly gaze
    pupil_c = eye_c + n * 0.075 + Vector((-side * 0.025, 0, -0.02))
    sphere(f"Popo_pupil_{tag}", pupil_c, (0.155, 0.175, 0.075), M["pupil"], root, quat=q)
    # sparkle highlights (light from upper-left)
    sphere(f"Popo_shine_{tag}", pupil_c + n * 0.06 + Vector((-0.055, 0, 0.065)),
           (0.05, 0.05, 0.025), M["eye"], root, quat=q, subd=0)
    sphere(f"Popo_shine2_{tag}", pupil_c + n * 0.06 + Vector((0.05, 0, -0.06)),
           (0.022, 0.022, 0.012), M["eye"], root, quat=q, subd=0, segs=12, rings=6)
    # cheeks
    pc, nc = ellipsoid_surface(BODY_C, BODY_AX, (side * 0.74, -1.0, -0.10))
    sphere(f"Popo_cheek_{tag}", pc + nc * 0.005, (0.14, 0.09, 0.03), M["cheek"], root,
           quat=face_quat(nc), subd=0)

# beak: small rounded drop pointing forward and a bit down
pb, nb = ellipsoid_surface(BODY_C, BODY_AX, (0.0, -1.0, 0.12))
beak_dir = (nb + Vector((0, 0, -0.55))).normalized()
sphere("Popo_beak", pb + beak_dir * 0.06, (0.10, 0.085, 0.16), M["beak"], root,
       quat=beak_dir.to_track_quat("Z", "Y"))

# ---------------------------------------------------------------- ear tufts
for side in (-1, 1):
    p, n = ellipsoid_surface(BODY_C, BODY_AX, (side * 0.50, -0.10, 1.0))
    tag = 'L' if side < 0 else 'R'
    tilt = Euler((math.radians(-10), side * math.radians(32), 0)).to_quaternion()
    tuft_c = p + Vector((side * 0.05, 0, 0.14))
    cone(f"Popo_tuft_{tag}", tuft_c, 0.22, 0.62, M["accent"], root, quat=tilt, subd=2)
    BONES[f"tuft_{tag}"] = (tuft_c - tilt @ Vector((0, 0, 0.31)), tuft_c + tilt @ Vector((0, 0, 0.31)), "body")
    # small secondary feather for a fluffier look
    tilt2 = Euler((math.radians(-10), side * math.radians(55), 0)).to_quaternion()
    cone(f"Popo_tuft2_{tag}", p + Vector((side * 0.16, 0, 0.02)), 0.15, 0.40,
         M["accent"], root, quat=tilt2, subd=2)

# ---------------------------------------------------------------- wings
for side in (-1, 1):
    p, n = ellipsoid_surface(BODY_C, BODY_AX, (side * 1.0, -0.15, -0.05))
    rot = Euler((math.radians(6), side * math.radians(-22), side * math.radians(8))).to_quaternion()
    tag = 'L' if side < 0 else 'R'
    wing_c = p + Vector((-side * 0.06, 0, 0))
    sphere(f"Popo_wing_{tag}", wing_c, (0.15, 0.34, 0.50), M["accent"], root, quat=rot)
    # pivot at the shoulder (top of the wing), bone runs down to the tip
    BONES[f"wing_{tag}"] = (wing_c + rot @ Vector((0, 0, 0.38)), wing_c + rot @ Vector((0, 0, -0.45)), "body")

# ---------------------------------------------------------------- tail
pt, nt = ellipsoid_surface(BODY_C, BODY_AX, (0.0, 1.0, -0.45))
for i, s in enumerate((-1, 0, 1)):
    d = Vector((s * 0.45, 1.0, 0.35 - abs(s) * 0.1)).normalized()
    o = cone(f"Popo_tail_{i}", pt + d * 0.16, 0.13, 0.42, M["accent"], root,
             quat=d.to_track_quat("Z", "Y"), subd=2)
    o.scale = (1.0, 0.5, 1.0)
BONES["tail"] = (pt - nt * 0.1, pt + Vector((0, 0.35, 0.12)), "body")

# ---------------------------------------------------------------- feet
for side in (-1, 1):
    tag = "L" if side < 0 else "R"
    fx = side * 0.36
    sphere(f"Popo_foot_{tag}", (fx, -0.50, 0.07), (0.22, 0.26, 0.08), M["beak"], root)
    for i, dx in enumerate((-0.11, 0.0, 0.11)):
        sphere(f"Popo_toe_{tag}{i}", (fx + dx, -0.72 + abs(dx) * 0.4, 0.06),
               (0.075, 0.09, 0.06), M["beak"], root, subd=0, segs=16, rings=8)
    BONES[f"foot_{tag}"] = (Vector((fx, -0.40, 0.07)), Vector((fx, -0.80, 0.07)), "root")


# ---------------------------------------------------------------- rig
def bone_for(obj_name):
    n = obj_name.replace("Popo_", "")
    tag = n.split("_")[-1][:1]
    if n.startswith(("eye_", "pupil_", "shine")):
        return f"eye_{tag}"
    if n.startswith("wing_"):
        return f"wing_{tag}"
    if n.startswith("tuft"):
        return f"tuft_{tag}"
    if n.startswith(("foot_", "toe_")):
        return f"foot_{tag}"
    if n.startswith("tail_"):
        return "tail"
    return "body"


def build_rig():
    """Bake all parts into one skinned mesh driven by an armature named 'Popo'."""
    parts = list(root.children)
    for o in parts:
        bone = bone_for(o.name)
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.convert(target="MESH")          # applies subdivision
        mw = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = mw
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        vg = o.vertex_groups.new(name=bone)
        vg.add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    mesh = bpy.context.active_object
    mesh.name = "Popo_mesh"
    mesh.data.name = "Popo_mesh"
    bpy.data.objects.remove(root)

    arm_data = bpy.data.armatures.new("Popo_rig")
    arm = bpy.data.objects.new("Popo", arm_data)
    scene.collection.objects.link(arm)
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    for name, (head, tail, parent) in BONES.items():   # parents are inserted first
        eb = arm_data.edit_bones.new(name)
        eb.head, eb.tail, eb.roll = head, tail, 0.0
        if parent:
            eb.parent = arm_data.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")

    mesh.parent = arm
    mod = mesh.modifiers.new("Armature", "ARMATURE")
    mod.object = arm
    print("POPO rig:", len(BONES), "bones,", len(mesh.data.polygons), "faces")
    return arm, mesh


# ---------------------------------------------------------------- animation
X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)
SIDES = (("L", -1), ("R", 1))


def _local_rot(pb, rots):
    """World-space rotations [(axis, degrees), ...] -> bone-local quaternion."""
    R = pb.bone.matrix_local.to_quaternion()
    qw = Quaternion()
    for axis, deg in rots:
        qw = Quaternion(Vector(axis), math.radians(deg)) @ qw
    return R.inverted() @ qw @ R


def _local_loc(pb, v):
    return pb.bone.matrix_local.to_3x3().inverted() @ Vector(v)


def wings(*frames):
    """Helper: same raise angle on both wings. frames = (frame, degrees_up)."""
    out = {}
    for tag, side in SIDES:
        out[f"wing_{tag}"] = [(f, {"r": [(Y, -side * deg)]}) for f, deg in frames]
    return out


def tufts(*frames):
    """Both tufts flop outward by degrees (negative = inward)."""
    out = {}
    for tag, side in SIDES:
        out[f"tuft_{tag}"] = [(f, {"r": [(Y, side * deg)]}) for f, deg in frames]
    return out


def eyes(*frames):
    """Eye squash (1 = open, 0.1 = closed)."""
    return {f"eye_{t}": [(f, {"s": (1, v, 1)}) for f, v in frames] for t, _ in SIDES}


def squash(v):
    """Volume-ish preserving body squash: v<1 squashes, v>1 stretches."""
    w = 1.0 / math.sqrt(v)
    return {"s": (w, v, w)}


def merge(*dicts):
    out = {}
    for d in dicts:
        for k, v in d.items():
            out.setdefault(k, []).extend(v)
    return out


CLIPS = {
    # name: (length in frames, {bone: [(frame, spec), ...]})
    "idle_loop": (48, merge(
        {"body": [(24, squash(1.03))]},
        wings((24, 6)), tufts((24, -5)),
        {"tail": [(12, {"r": [(Z, 8)]}), (36, {"r": [(Z, -8)]})]},
        eyes((30, 1), (32, 0.1), (34, 1)),
    )),
    "blink": (8, eyes((3, 0.1), (6, 1))),
    "wave": (40, merge(
        {"body": [(8, {"r": [(Y, -6)]}), (32, {"r": [(Y, -6)]})]},
        {"wing_R": [(8, {"r": [(Y, -125)]}), (14, {"r": [(Y, -95)]}), (20, {"r": [(Y, -130)]}),
                    (26, {"r": [(Y, -95)]}), (32, {"r": [(Y, -125)]})]},
        {"tail": [(10, {"r": [(Z, 12)]}), (20, {"r": [(Z, -12)]}), (30, {"r": [(Z, 12)]})]},
        eyes((16, 1), (18, 0.15), (20, 1)),
    )),
    "happy_jump": (32, merge(
        {"root": [(6, {"l": (0, 0, 0)}), (12, {"l": (0, 0, 0.85)}), (16, {"l": (0, 0, 1.0)}),
                  (20, {"l": (0, 0, 0.75)}), (24, {"l": (0, 0, 0)})]},
        {"body": [(6, squash(0.8)), (10, squash(1.15)), (16, squash(1.0)),
                  (24, squash(0.8)), (28, squash(1.04))]},
        wings((6, -5), (12, 75), (16, 45), (20, 75), (24, 0)),
        tufts((10, -12), (16, 12), (24, 18), (28, -6)),
    )),
    "cheer": (36, merge(
        wings((4, 140), (10, 115), (16, 140), (22, 115), (28, 140)),
        {"root": [(6, {"l": (0, 0, 0.3)}), (12, {"l": (0, 0, 0)}),
                  (18, {"l": (0, 0, 0.3)}), (24, {"l": (0, 0, 0)})]},
        {"body": [(12, squash(0.88)), (15, squash(1.03)), (24, squash(0.88)), (27, squash(1.03))]},
        {"tail": [(6, {"r": [(Z, 12)]}), (18, {"r": [(Z, -12)]}), (30, {"r": [(Z, 8)]})]},
    )),
    "think": (48, merge(
        {"body": [(10, {"r": [(Y, 8)]}), (38, {"r": [(Y, 8)]})]},
        # scratch the head with the right wing
        {"wing_R": [(10, {"r": [(Y, -150), (X, -25)]}), (16, {"r": [(Y, -162), (X, -25)]}),
                    (22, {"r": [(Y, -148), (X, -25)]}), (28, {"r": [(Y, -162), (X, -25)]}),
                    (38, {"r": [(Y, -150), (X, -25)]})]},
        {"tuft_R": [(20, {"r": [(Y, 10)]}), (26, {"r": [(Y, -4)]}), (32, {"r": [(Y, 10)]})]},
        eyes((28, 1), (30, 0.1), (32, 1)),
    )),
    "oops": (32, merge(
        {"body": [(5, {"r": [(Z, 12)], **squash(0.96)}), (11, {"r": [(Z, -12)], **squash(0.96)}),
                  (17, {"r": [(Z, 9)], **squash(0.96)}), (23, {"r": [(Z, -5)], **squash(0.97)})]},
        tufts((6, 25), (24, 25)),
        wings((6, 35), (24, 35)),
    )),
    "talk_loop": (24, merge(
        {"body": [(3, squash(1.03)), (9, squash(0.97)), (15, squash(1.03)), (21, squash(0.99))]},
        {"wing_R": [(6, {"r": [(Y, -30)]}), (18, {"r": [(Y, -12)]})]},
        {"wing_L": [(12, {"r": [(Y, 22)]})]},
    )),
}


def _set_pose(pb, spec):
    pb.rotation_quaternion = _local_rot(pb, spec.get("r", []))
    pb.location = _local_loc(pb, spec.get("l", (0, 0, 0)))
    pb.scale = spec.get("s", (1, 1, 1))


def build_clips(arm):
    """Create one action per clip and lay them end to end on an NLA track (for the showreel)."""
    ad = arm.animation_data_create()
    for pb in arm.pose.bones:
        pb.rotation_mode = "QUATERNION"
    track = ad.nla_tracks.new()
    track.name = "showreel"
    starts, cursor = {}, 0
    for name, (length, keys) in CLIPS.items():
        act = bpy.data.actions.new(name)
        act.use_fake_user = True
        ad.action = act
        for pb in arm.pose.bones:
            bkeys = dict(keys.get(pb.name, []))
            bkeys.setdefault(0, {})          # every clip starts and ends at rest
            bkeys.setdefault(length, {})
            for f in sorted(bkeys):
                _set_pose(pb, bkeys[f])
                for path in ("rotation_quaternion", "location", "scale"):
                    pb.keyframe_insert(path, frame=f, group=pb.name)
        ad.action = None
        strip = track.strips.new(name, cursor, act)
        strip.extrapolation = "NOTHING"
        starts[name] = (cursor, length)
        cursor += length + 2
    for pb in arm.pose.bones:
        _set_pose(pb, {})
    scene.frame_start, scene.frame_end = 0, cursor - 2
    scene.render.fps = 24
    print("POPO clips:", ", ".join(starts))
    return starts

# ---------------------------------------------------------------- stage
def setup_stage():
    world = bpy.data.worlds.new("PopoWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (*srgb_to_linear(PALETTE["sky"]), 1)
    bg.inputs["Strength"].default_value = 0.55
    # camera sees a brighter pastel backdrop than what lights the character
    nt = world.node_tree
    cam_bg = nt.nodes.new("ShaderNodeBackground")
    cam_bg.inputs["Color"].default_value = (*srgb_to_linear(PALETTE["sky"]), 1)
    cam_bg.inputs["Strength"].default_value = 1.0
    lp = nt.nodes.new("ShaderNodeLightPath")
    mix = nt.nodes.new("ShaderNodeMixShader")
    out = nt.nodes["World Output"]
    nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs[0])
    nt.links.new(bg.outputs[0], mix.inputs[1])
    nt.links.new(cam_bg.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])

    bpy.ops.mesh.primitive_circle_add(vertices=64, radius=40, fill_type="NGON", location=(0, 0, 0))
    ground = bpy.context.active_object
    ground.name = "Stage_ground"
    ground.data.materials.append(make_mat("Stage_ground", PALETTE["ground"], rough=0.9, spec=0.1))

    def area(name, loc, energy, size, color=(1, 1, 1)):
        bpy.ops.object.light_add(type="AREA", location=loc)
        L = bpy.context.active_object
        L.name = name
        L.data.energy = energy
        L.data.size = size
        L.data.color = color
        c = L.constraints.new("TRACK_TO")
        c.target = target
        return L

    bpy.ops.object.empty_add(location=(0, 0, 1.12))
    target = bpy.context.active_object
    target.name = "Stage_target"
    area("Key", (-4.0, -5.0, 5.5), 380, 4.0, (1.0, 0.97, 0.92))
    area("Fill", (5.0, -4.0, 2.5), 110, 5.0, (0.92, 0.96, 1.0))
    area("Rim", (2.0, 5.0, 4.5), 350, 3.0)

    bpy.ops.object.camera_add(location=(0, -8.0, 1.7))
    cam = bpy.context.active_object
    cam.name = "Stage_camera"
    cam.data.lens = 50
    c = cam.constraints.new("TRACK_TO")
    c.target = target
    scene.camera = cam
    return cam, target


def setup_render():
    for engine in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT", "CYCLES"):
        try:
            scene.render.engine = engine
            break
        except TypeError:
            continue
    print("POPO engine:", scene.render.engine)
    if scene.render.engine == "CYCLES":
        scene.cycles.samples = 64
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 1200
    scene.render.film_transparent = False
    try:
        scene.view_settings.view_transform = "Standard"
    except TypeError:
        pass


def render_views(cam, target):
    radius = 6.0
    views = {"front": 0, "three_quarter": 35, "side": 90, "back": 180}
    for name, deg in views.items():
        a = math.radians(deg)
        cam.location = (radius * math.sin(a), -radius * math.cos(a), 1.55)
        scene.render.filepath = os.path.join(RENDER_DIR, f"popo_{name}.png")
        bpy.ops.render.render(write_still=True)
        print("POPO rendered", scene.render.filepath)
    # transparent hero for app/marketing use
    cam.location = (radius * math.sin(math.radians(20)), -radius * math.cos(math.radians(20)), 1.7)
    bpy.data.objects["Stage_ground"].hide_render = True
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = os.path.join(RENDER_DIR, "popo_hero_transparent.png")
    bpy.ops.render.render(write_still=True)
    bpy.data.objects["Stage_ground"].hide_render = False
    scene.render.film_transparent = False


REVIEW_FRAMES = {
    "wave": [8, 20], "happy_jump": [6, 16, 24], "cheer": [4],
    "think": [16], "oops": [5], "blink": [3], "talk_loop": [6],
}


def _three_quarter(cam, deg=25, radius=7.2, z=1.6):
    a = math.radians(deg)
    cam.location = (radius * math.sin(a), -radius * math.cos(a), z)


def render_review(cam, starts):
    """Small stills of key poses, for checking the animation without a video player."""
    out = os.path.join(RENDER_DIR, "review")
    os.makedirs(out, exist_ok=True)
    scene.render.resolution_x = scene.render.resolution_y = 480
    _three_quarter(cam)
    for clip, frames in REVIEW_FRAMES.items():
        for f in frames:
            scene.frame_set(starts[clip][0] + f)
            scene.render.filepath = os.path.join(out, f"{clip}_{f:02d}.png")
            bpy.ops.render.render(write_still=True)
    print("POPO review stills done")


def render_showreel(cam):
    scene.render.resolution_x = scene.render.resolution_y = 720
    if scene.render.engine != "CYCLES":
        try:
            scene.eevee.taa_render_samples = 32
        except AttributeError:
            pass
    _three_quarter(cam)
    s = scene.render.image_settings
    if hasattr(s, "media_type"):
        s.media_type = "VIDEO"
    s.file_format = "FFMPEG"
    scene.render.ffmpeg.format = "MPEG4"
    scene.render.ffmpeg.codec = "H264"
    scene.render.ffmpeg.constant_rate_factor = "HIGH"
    scene.render.filepath = os.path.join(RENDER_DIR, "popo_showreel.mp4")
    bpy.ops.render.render(animation=True)
    print("POPO showreel done")


def export_glb(arm, mesh):
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    mesh.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(HERE, "popo.glb"),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_animation_mode="ACTIONS",
    )
    print("POPO exported GLB")


cam, target = setup_stage()
setup_render()
arm, mesh = build_rig()
starts = build_clips(arm)
scene.frame_set(0)
if "--no-render" not in ARGS:
    render_views(cam, target)
if "--no-video" not in ARGS:
    render_review(cam, starts)
    if "--no-showreel" not in ARGS:
        render_showreel(cam)
scene.frame_set(0)
if "--no-export" not in ARGS:
    export_glb(arm, mesh)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "popo.blend"))
print("POPO done")
