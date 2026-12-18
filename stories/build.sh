#!/bin/sh
# Build one Popo story film: picture, sound, final mux, and the small web copy for the app.
#   sh build.sh rain      (or: apples)
# Needs the Lemo-Opuscar library (LIB) with its core and voice packages; ffmpeg comes from $LIB/.bin.
set -e
S=${1:?story id: rain or apples}
LIB=${LIB:-$HOME/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
PY=$LIB/.venv/Scripts/python.exe; [ -x "$PY" ] || PY=$LIB/.venv/bin/python
export PATH="$LIB/.bin:$PATH" LIB
O=$HERE/out/$S; mkdir -p "$O"
# 1. the storyteller (skip if the voices are already there)
[ -f "$HERE/voices/$S/dur.json" ] || "$PY" "$LIB/core/tts/tts.py" "$HERE/lines_$S.json" "$HERE/voices/$S"
# 2. picture and sound events
( cd "$LIB" && node core/render/events.mjs "$HERE" --q "s=$S" --out "$HERE/events_$S.json" )
( cd "$LIB" && node core/render/video.mjs "$HERE" --fps 24 --workers 3 --q "s=$S" --out "$O/picture.mp4" )
# 3. score, effects and narration
"$PY" "$HERE/mix.py" "$S"
# 4. master (1080p) and web copy (540p) for the app, both at -14 LUFS
ffmpeg -y -v error -i "$O/picture.mp4" -i "$O/mix.wav" -map 0:v -map 1:a -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$O/story_$S.mp4"
ffmpeg -y -v error -i "$O/story_$S.mp4" -vf scale=960:540:flags=lanczos -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -c:a aac -b:a 112k -movflags +faststart "$O/story_${S}_web.mp4"
echo "done: $O/story_$S.mp4 and $O/story_${S}_web.mp4"
