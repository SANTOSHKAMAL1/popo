#!/bin/sh
# Meet Popo, from scratch: voice -> mix -> Blender scene -> frames -> MP4.  Run from Git Bash: sh build.sh
set -e
LIB="${LEMO_LIB:-$HOME/lemo-opuscar}"
BLENDER="/d/New folder/blender.exe"
PY="$LIB/.venv/Scripts/python.exe"
cd "$(dirname "$0")"
(cd "$LIB" && "$PY" core/tts/tts.py "$(cygpath -m "$PWD")/lines.json" "$(cygpath -m "$PWD")/voice_raw")
"$PY" voice.py
(cd "$LIB" && PYTHONIOENCODING=utf-8 "$PY" core/tts/asr_check.py "$(cygpath -m "$PWD")/lines.json" "$(cygpath -m "$PWD")/voice" --lang en)
LEMO_LIB="$LIB" PYTHONIOENCODING=utf-8 "$PY" mix.py
"$BLENDER" --background ../art/popo/popo.blend --python build_film.py
rm -rf frames
"$BLENDER" --background meet_popo.blend --python render_film.py -- all
"$BLENDER" --background --factory-startup --python encode_film.py
"$BLENDER" --background --factory-startup --python encode_film.py -- web
"$PY" -c "from PIL import Image; Image.open('frames/0575.png').convert('RGB').save('poster.jpg', quality=92)"
