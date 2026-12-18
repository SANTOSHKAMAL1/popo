"""Meet Popo: score, sound effects and voice, mixed into mix.wav (48 kHz stereo, 24.5 s).

  <lemo-opuscar>/.venv/Scripts/python.exe mix.py
Instruments: marimba, xylophone, glockenspiel, shaker, claps (VCSL, CC0) via the Lemo-Opuscar sampler.
The times here match build_film.py (120 bpm: one beat = 0.5 s, one bar = 2 s).
"""
import json
import os
import sys

import numpy as np
import soundfile as sf

LIB = os.environ.get("LEMO_LIB", os.path.expanduser("~/lemo-opuscar"))
sys.path.insert(0, LIB)
from core.audio import sampler as S          # noqa: E402
from core.audio import sfx as X              # noqa: E402
from core.audio.sfx import SR, add, limit    # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
DUR = 24.5
B = 0.5                                       # one beat
VOICE = {"l1": 5.0, "l2": 8.45, "l3": 10.0, "l4": 11.5, "l5": 13.0, "l6": 14.5, "l7": 19.5}

# ---------------------------------------------------------------- score
CH = {"C": ("C3", ["C4", "E4", "G4"]), "G": ("G2", ["B3", "D4", "G4"]), "F": ("F2", ["A3", "C4", "F4"])}
BARS = ["C", "G", "C", "G", "C", "F", "C", "G", "C", "F", "C"]     # bars 0-10; bar 11 is the last chord
ev = []

# bars 0-1: a twinkly glockenspiel arpeggio over soft marimba chords
for i, p in enumerate(["C6", "E6", "G6", "C7", "G6", "E6", "C6", "E6", "G6", "C7", "E7", "D7", "B6", "G6", "D7", "G7"]):
    ev.append((i * 0.25, "glockenspiel", p, 0.6, 0.5 + 0.03 * (i % 4), 0.25 if i % 2 else -0.25))
for bar in (0, 1):
    root, chord = CH[BARS[bar]]
    for beat in (0, 2):
        t = bar * 2 + beat * B
        ev += [(t, "marimba", n, 0.9, 0.48, 0.1) for n in chord]
    ev.append((bar * 2, "marimba", root, 1.8, 0.45, -0.1))

# bars 2-10: oom-pah marimba, shaker eighths, light claps on 2 and 4
for bar in range(2, 11):
    root, chord = CH[BARS[bar]]
    for beat in range(4):
        t = bar * 2 + beat * B
        if beat % 2 == 0:
            ev.append((t, "marimba", root, 0.45, 0.6, -0.15))
        else:
            ev += [(t, "marimba", n, 0.3, 0.42, 0.15) for n in chord]
            ev.append((t, "claps", "group", None, 0.22 if bar < 8 else 0.55, 0.0))
    for k in range(8):
        ev.append((bar * 2 + k * B / 2, "shaker", "down" if k % 2 == 0 else "up", None, 0.22 if k % 2 == 0 else 0.15, 0.35))
for k in range(4, 8):            # the shaker comes in during bar 1
    ev.append((2 + k * B / 2, "shaker", "down" if k % 2 == 0 else "up", None, 0.15, 0.35))

# Popo's theme on xylophone (bars 2-3) and again at the end (bar 10)
THEME = [(0, "G5"), (1, "E5"), (1.5, "G5"), (2, "A5"), (3, "G5"), (4, "E5"), (5, "D5"), (5.5, "E5"), (6, "G5"), (7, "C6")]
for beat, p in THEME:
    ev.append((4.0 + beat * B, "xylophone", p, 0.4, 0.55, -0.2))
END_THEME = [(0, "G5"), (1, "E5"), (1.5, "G5"), (2, "A5"), (3, "G5"), (3.5, "E5")]
for beat, p in END_THEME:
    ev.append((20.0 + beat * B, "xylophone", p, 0.4, 0.6, -0.2))

# the toys: one rising xylophone note each
for t, p in zip([8.5, 10.0, 11.5, 13.0, 14.5], ["C6", "D6", "E6", "G6", "A6"]):
    ev.append((t + 0.04, "xylophone", p, 0.5, 0.75, 0.25))
    ev.append((t + 0.04, "glockenspiel", p.replace("6", "7"), 0.5, 0.3, 0.3))

# the cheer: a glockenspiel run up; the title letters land on C E G C
for i, p in enumerate(["C6", "D6", "E6", "G6", "A6", "C7", "D7", "E7", "G7"]):
    ev.append((16.55 + i * 0.05, "glockenspiel", p, 0.5, 0.65, -0.3 + i * 0.07))
for i, p in enumerate(["C6", "E6", "G6", "C7"]):
    ev.append((17.0 + 0.5 * i + 7 / 24, "xylophone", p, 0.6, 0.8, -0.3 + 0.2 * i))

# the "Learn & Play" pill and the last chord
ev += [(21.2, "glockenspiel", p, 1.5, 0.45, 0.2) for p in ["C7", "E7", "G7"]]
ev += [(22.0, "marimba", p, 2.4, 0.6, 0.0) for p in ["C3", "C4", "E4", "G4", "C5"]]
ev += [(22.0, "xylophone", "C6", 2.0, 0.6, -0.2), (22.0, "glockenspiel", "C7", 2.4, 0.5, 0.25),
       (22.0, "claps", "group", None, 0.45, 0.0)]

music = S.render(ev, dur=DUR)
music = S.room(music, size=0.35, mix=0.14)

# ---------------------------------------------------------------- voice and ducking
voice = np.zeros((int(DUR * SR), 2), np.float32)
for vid, t in VOICE.items():
    x, sr = sf.read(os.path.join(HERE, "voice", vid + ".wav"), dtype="float32")
    add(voice, x, t, 0.62, 0.0)
env = np.abs(voice[:, 0])
from scipy.ndimage import maximum_filter1d, uniform_filter1d   # noqa: E402
env = uniform_filter1d(maximum_filter1d(env, int(0.25 * SR)), int(0.15 * SR))
duck = 1.0 - 0.5 * np.clip(env / 0.15, 0, 1)
music *= duck[:, None]


# ---------------------------------------------------------------- effects
def boing(d=0.32, f0=260, f1=820, v=1.0):
    t = X.t_(d)
    f = f0 + (f1 - f0) * (t / d) ** 0.7 + 18 * np.sin(2 * np.pi * 14 * t)
    return X.norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 0.6) * v


fx = np.zeros_like(music)
add(fx, boing(), 4.0, 0.28, 0.0)                 # Popo pops up
add(fx, X.thump(0.8, f=90), 4.5, 0.35, 0.0)      # and lands
add(fx, X.whoosh(0.6, 0.5), 7.3, 0.18, -0.3)     # the camera pulls back
for t, pan in zip([8.5, 10.0, 11.5, 13.0, 14.5], [-0.6, -0.35, 0.0, 0.35, 0.6]):
    add(fx, X.pop(0.8), t, 0.3, pan)
for i in range(5):                               # the toys burst into stars
    add(fx, X.pop(0.6), 16.25 + 0.125 * i + 0.25, 0.18, -0.6 + 0.3 * i)
add(fx, X.whoosh(0.5, 0.6), 16.6, 0.2, 0.0)
for i in range(4):                               # title letters land
    add(fx, X.thump(0.6, f=110), 17.0 + 0.5 * i + 7 / 24, 0.25, -0.3 + 0.2 * i)
add(fx, X.pop(0.8), 21.0, 0.3, 0.0)              # the pill
add(fx, boing(0.3, 300, 900), 21.25, 0.2, 0.1)   # happy jump

mix = (music * 0.9 + fx + voice) * 1.8
for c in range(2):
    mix[:, c] = limit(mix[:, c], 0.92)
fade = int(0.6 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
sf.write(os.path.join(HERE, "mix.wav"), mix.astype(np.float32), SR)
print("MIX peak", float(np.abs(mix).max()), "len", len(mix) / SR)
with open(os.path.join(HERE, "CREDITS.txt"), "w", encoding="utf-8") as f:
    f.write("Meet Popo\n\nPopo, the toys, the land and the animation: made for this project in Blender (build_film.py, ../art/popo/)\n")
    f.write("Voice: Kokoro TTS v1.0 (Apache-2.0, hexgrad/Kokoro-82M), voice af_heart, raised 3 semitones\n")
    f.write("Title and pill lettering: Arial Rounded MT Bold, a Windows system font (Microsoft / Monotype); check its licence before commercial use\n")
    f.write("Sound effects: procedural (Lemo-Opuscar core/audio/sfx.py)\n")
    f.write("\n".join(S.credits(["marimba", "xylophone", "glockenspiel", "shaker", "claps"])) + "\n")
