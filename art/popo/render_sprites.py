"""Render Popo's animation clips as transparent PNG frames for the app (12 fps).

  "D:\\New folder\\blender.exe" --background popo.blend --python render_sprites.py
Then post_sprites.py crops them and writes animated WebP files to app/assets/.
"""
import bpy
import math
import os
import sys

HERE = os.path.dirname(bpy.data.filepath)
OUT = os.path.join(HERE, "renders", "sprites")
STEP = 2            # the clips are 24 fps: every 2nd frame gives 12 fps
SIZE = 520

# clip -> its length in frames (from build_popo.py CLIPS)
CLIPS = {"idle_loop": 48, "wave": 40, "cheer": 36, "happy_jump": 32, "think": 48, "oops": 32, "talk_loop": 24}
only = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []

scene = bpy.context.scene
arm = bpy.data.objects["Popo"]
starts = {s.name: int(s.frame_start) for s in arm.animation_data.nla_tracks["showreel"].strips}

s = scene.render.image_settings
if hasattr(s, "media_type"):
    s.media_type = "IMAGE"
s.file_format = "PNG"
s.color_mode = "RGBA"
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = SIZE
bpy.data.objects["Stage_ground"].hide_render = True

cam = bpy.data.objects["Stage_camera"]
a = math.radians(15)
cam.location = (7.2 * math.sin(a), -7.2 * math.cos(a), 1.6)

for clip, length in CLIPS.items():
    if only and clip not in only:
        continue
    d = os.path.join(OUT, clip)
    os.makedirs(d, exist_ok=True)
    # loops end where they start, so the last frame is left out
    for i, f in enumerate(range(0, length, STEP)):
        scene.frame_set(starts[clip] + f)
        scene.render.filepath = os.path.join(d, f"{i:03d}.png")
        bpy.ops.render.render(write_still=True)
    print("POPO sprite", clip, flush=True)
