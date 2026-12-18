"""Render Meet Popo.

  blender --background meet_popo.blend --python render_film.py -- still 0 120 300 [--pct 50]
      test stills into stills/
  blender --background meet_popo.blend --python render_film.py -- all
      every frame into frames/ (frames already there are kept, so a stopped render resumes)
"""
import bpy
import os
import sys

HERE = os.path.dirname(bpy.data.filepath)
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["all"]
scene = bpy.context.scene
s = scene.render.image_settings
if hasattr(s, "media_type"):
    s.media_type = "IMAGE"
s.file_format = "PNG"
s.color_mode = "RGB"
pct = 100
if "--pct" in args:
    pct = int(args[args.index("--pct") + 1])
scene.render.resolution_percentage = pct

if args[0] == "still":
    out = os.path.join(HERE, "stills")
    os.makedirs(out, exist_ok=True)
    for f in [int(a) for a in args[1:] if a.isdigit() and args[args.index(a) - 1] != "--pct"]:
        scene.frame_set(f)
        scene.render.filepath = os.path.join(out, f"f{f:04d}.png")
        bpy.ops.render.render(write_still=True)
        print("FILM still", f, flush=True)
else:
    scene.render.filepath = os.path.join(HERE, "frames", "")
    scene.render.use_overwrite = False
    scene.render.use_placeholder = True
    bpy.ops.render.render(animation=True)
    print("FILM frames done", flush=True)
