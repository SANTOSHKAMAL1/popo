"""Popo's voice: Kokoro lines raised 3 semitones (played faster, like a little bird) at 48 kHz."""
import json, os, sys
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__))
RAW, OUT = os.path.join(HERE, "voice_raw"), os.path.join(HERE, "voice")
os.makedirs(OUT, exist_ok=True)
SHIFT = 2 ** (3 / 12)
dur = {}
for line in json.load(open(os.path.join(HERE, "lines.json"))):
    x, sr = sf.read(os.path.join(RAW, line["id"] + ".wav"), dtype="float32")
    # pretend it was recorded at sr*SHIFT, then resample to 48k: higher and quicker
    y = soxr.resample(x, sr * SHIFT, 48000)
    y = y / max(1e-6, np.abs(y).max()) * 0.9
    sf.write(os.path.join(OUT, line["id"] + ".wav"), y, 48000)
    dur[line["id"]] = round(len(y) / 48000, 3)
json.dump(dur, open(os.path.join(OUT, "dur.json"), "w"), indent=1)
print(dur)
