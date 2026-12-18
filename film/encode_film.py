"""Join frames/0000.png... and mix.wav into meet_popo.mp4 (H.264 + AAC), with Blender's own FFmpeg.

  "D:\\New folder\\blender.exe" --background --factory-startup --python encode_film.py [-- web]
With "web": a 960x540 copy for the app, ../app/assets/meet_popo.mp4.
"""
import bpy
import os
import sys

WEB = "web" in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else False

HERE = os.path.dirname(os.path.abspath(__file__))
frames = sorted(f for f in os.listdir(os.path.join(HERE, "frames")) if f.endswith(".png"))
scene = bpy.context.scene
scene.render.fps = 24
scene.render.resolution_x, scene.render.resolution_y = 1920, 1080
scene.render.resolution_percentage = 50 if WEB else 100
se = scene.sequence_editor_create()
coll = se.strips if hasattr(se, "strips") else se.sequences
img = coll.new_image("film", os.path.join(HERE, "frames", frames[0]), 1, 1)
for f in frames[1:]:
    img.elements.append(f)
coll.new_sound("mix", os.path.join(HERE, "mix.wav"), 2, 1)
scene.frame_start, scene.frame_end = 1, len(frames)

r = scene.render
s = r.image_settings
if hasattr(s, "media_type"):
    s.media_type = "VIDEO"
s.file_format = "FFMPEG"
r.ffmpeg.format = "MPEG4"
r.ffmpeg.codec = "H264"
r.ffmpeg.constant_rate_factor = "MEDIUM" if WEB else "HIGH"
r.ffmpeg.ffmpeg_preset = "GOOD"
r.ffmpeg.gopsize = 24
r.ffmpeg.audio_codec = "AAC"
r.ffmpeg.audio_bitrate = 128 if WEB else 192
r.ffmpeg.audio_channels = "STEREO"
r.ffmpeg.audio_mixrate = 48000
r.use_file_extension = False
r.filepath = os.path.join(HERE, "..", "app", "assets", "meet_popo.mp4") if WEB else os.path.join(HERE, "meet_popo.mp4")
bpy.ops.render.render(animation=True)
print("FILM encoded", len(frames), "frames", flush=True)
