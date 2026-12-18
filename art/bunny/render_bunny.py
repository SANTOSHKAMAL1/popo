"""Render the bunny's clips on Popo's stage (same camera, lights and colours) as transparent PNGs, 12 fps.

  "D:\\New folder\\blender.exe" --background ..\\popo\\popo.blend --python render_bunny.py [-- clip ...]
Then post_bunny.py writes animated WebP files to app/assets/bunny_*.webp.
"""
import bpy
import math
import os
import sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "renders")
CLIPS = {"Idle": 73, "Wave": 49, "Cheer": 49, "Dance": 49}   # Jump leaves the frame
HEIGHT = 2.75          # ears included; Popo is 2.37 tall
STEP, SIZE = 2, 520
only = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
test = "test" in only

scene = bpy.context.scene
for name in ("Popo", "Popo_mesh", "Stage_ground"):
    bpy.data.objects[name].hide_render = True
bpy.data.objects["Popo"].animation_data.action = None

before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, "bunny_mascot.glb"))
bunny = [o for o in bpy.data.objects if o not in before]
root = bpy.data.objects["Mascot"]
for o in bunny:
    ad = o.animation_data
    if ad:
        ad.action = None
        for t in ad.nla_tracks:
            t.mute = True
rest = {o.name: (o.location.copy(), o.rotation_mode, o.rotation_quaternion.copy(), o.rotation_euler.copy(), o.scale.copy())
        for o in bunny}

# size and stand it on the floor where Popo stands
bpy.context.view_layer.update()
pts = []
for o in bunny:
    if o.type == "MESH":
        pts += [o.matrix_world @ Vector(c) for c in o.bound_box]
z0, z1 = min(p.z for p in pts), max(p.z for p in pts)
k = HEIGHT / (z1 - z0)
root.scale = (k, k, k)
root.location.z = -z0 * k
rest["Mascot"] = (root.location.copy(), root.rotation_mode, root.rotation_quaternion.copy(),
                  root.rotation_euler.copy(), root.scale.copy())
print("BUNNY height", round(z1 - z0, 2), "scale", round(k, 3))


def use_clip(clip):
    act = bpy.data.actions[clip]
    for o in bunny:
        loc, mode, q, e, s = rest[o.name]
        o.location, o.rotation_mode, o.rotation_quaternion, o.rotation_euler, o.scale = loc, mode, q, e, s
        ad = o.animation_data
        if not ad:
            continue
        slot = next((sl for sl in act.slots if sl.name_display == o.name), None)
        ad.action = act if slot else None
        if slot:
            ad.action_slot = slot


s = scene.render.image_settings
if hasattr(s, "media_type"):
    s.media_type = "IMAGE"
s.file_format, s.color_mode = "PNG", "RGBA"
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = SIZE
cam = bpy.data.objects["Stage_camera"]
a = math.radians(-15)          # Popo is seen from his left; the bunny from its right, so they face each other
cam.location = (7.2 * math.sin(a), -7.2 * math.cos(a), 1.6)

for clip, length in CLIPS.items():
    if only and not test and clip not in only:
        continue
    use_clip(clip)
    d = os.path.join(OUT, clip.lower())
    os.makedirs(d, exist_ok=True)
    frames = [1, length // 2] if test else range(1, length, STEP)
    for i, f in enumerate(frames):
        scene.frame_set(f)
        scene.render.filepath = os.path.join(d, ("t" if test else "") + f"{i:03d}.png")
        bpy.ops.render.render(write_still=True)
    print("BUNNY clip", clip, flush=True)
