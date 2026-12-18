"""Render Popo pose stills (transparent PNG) for the app from popo.blend.

  "D:\\New folder\\blender.exe" --background popo.blend --python render_poses.py
Then post_poses.py crops them and writes app/assets/.
"""
import bpy
import math
import os

HERE = os.path.dirname(bpy.data.filepath)
OUT = os.path.join(HERE, "renders", "poses")
os.makedirs(OUT, exist_ok=True)

# pose name -> (clip, frame inside clip)
POSES = {
    "idle": ("idle_loop", 0),
    "wave": ("wave", 8),
    "happy": ("cheer", 10),
    "cheer": ("cheer", 4),
    "think": ("think", 16),
    "oops": ("oops", 5),
    "talk": ("talk_loop", 6),
}

scene = bpy.context.scene
arm = bpy.data.objects["Popo"]
starts = {s.name: int(s.frame_start) for s in arm.animation_data.nla_tracks["showreel"].strips}

s = scene.render.image_settings
if hasattr(s, "media_type"):
    s.media_type = "IMAGE"
s.file_format = "PNG"
s.color_mode = "RGBA"
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = 720
bpy.data.objects["Stage_ground"].hide_render = True

cam = bpy.data.objects["Stage_camera"]
a = math.radians(15)
cam.location = (7.2 * math.sin(a), -7.2 * math.cos(a), 1.6)

for name, (clip, f) in POSES.items():
    scene.frame_set(starts[clip] + f)
    scene.render.filepath = os.path.join(OUT, f"popo_{name}.png")
    bpy.ops.render.render(write_still=True)
    print("POPO pose", name)
