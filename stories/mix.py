"""Soundtrack for a Popo story book: an original toy-box score, paper sound effects and the narration.
python mix.py <story>   reads events_<story>.json and voices/<story>/, writes out/<story>/mix.wav
The instruments and the mixing chain follow the "Away Game" film's mix.py."""
import json, os, sys
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(os.environ['LIB'], 'core', 'audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, add, whoosh, thump, creak, compress, limit
SID = sys.argv[1]
E = json.load(open(f'{HERE}/events_{SID}.json')); DUR = E['dur']; N = int(DUR * SR); rng = np.random.default_rng(7)
EV = E['ev']; os.makedirs(f'{HERE}/out/{SID}', exist_ok=True)
mus, fx, vo = (np.zeros((N, 2)) for _ in range(3))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---- instruments ----
def box(m, v=1.0, d=1.8):
    f, t = hz(m), t_(d); return v * sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t / tau) for k, a, tau in [(1, 1, .55), (2.0, .22, .4), (3.01, .3, .16), (5.43, .12, .07)] if f * k < 18000) * np.minimum(1, t / .0015)
def pizz(m, v=1.0, d=.7):
    f, n = hz(m), int(d * SR); P = int(SR / f); b = lp(rng.standard_normal(P * 4), 3200)[-P:]; b -= b.mean(); out = np.zeros(n)
    for i in range(0, n, P): k = min(P, n - i); out[i:i + k] = b[:k]; b = .5 * (b + np.roll(b, 1)) * .986
    return v * norm(out) * np.exp(-t_(d)[:n] / .22)
def bass(m, v=1.0, d=.9):
    t, f = t_(d), hz(m); return v * (np.sin(2 * np.pi * f * t) + .45 * np.sin(4 * np.pi * f * t) + .2 * np.sin(6 * np.pi * f * t)) * np.exp(-t / .3) * np.minimum(1, t / .006)
def reed(m, d, v=1.0):
    t, f = t_(d), hz(m); ph = 2 * np.pi * f * t + .012 * f / 100 * np.sin(2 * np.pi * 5 * t) * np.minimum(1, t / .4); x = sum(a * np.sin(k * ph) for k, a in [(1, 1), (3, .32), (5, .12), (2, .06)]); return v * x * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .12)
def brush(v=1.0): return v * norm(hp(noise(.09), 5000) * env_exp(.09, .022))

CH = {'C': [60, 64, 67], 'F': [60, 65, 69], 'G': [59, 62, 67], 'Am': [60, 64, 69], 'Dm': [62, 65, 69], 'Em': [59, 64, 67], 'E': [59, 64, 68]}
LO = {'C': 48, 'F': 53, 'G': 55, 'Am': 57, 'Dm': 50, 'Em': 52, 'E': 52}
MOOD = {   # chords (two beats each), beat length, melody contour (scale steps over C), feel
  'happy': (['C', 'F', 'G', 'C', 'Am', 'F', 'G', 'C'], .5, [79, 76, 79, 84, 81, 77, 76, 74], dict(boxv=.5, pz=.5)),
  'rain': (['Am', 'Dm', 'Am', 'E', 'Am', 'F', 'Dm', 'E'], .62, [76, 74, 72, 71, 72, 69, 71, 68], dict(boxv=.32, pz=.36, bs=.5)),
  'cozy': (['F', 'C', 'Dm', 'G', 'F', 'C', 'G', 'C'], .58, [77, 79, 76, 74, 77, 79, 83, 84], dict(boxv=.4, pz=.4)),
  'count': (['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'], .53, [72, 74, 76, 77, 79, 77, 76, 72], dict(boxv=.4, pz=.45)),
  'bright': (['C', 'F', 'G', 'C', 'F', 'G', 'C', 'C'], .5, [79, 81, 84, 86, 88, 86, 84, 91], dict(drive=1, boxv=.45, pz=.6, bs=.75)),
}
def section(t0, t1, mood):
    chords, beat, mel, o = MOOD[mood]; drive, boxv, pz, bs = o.get('drive', 0), o.get('boxv', .5), o.get('pz', .5), o.get('bs', .6)
    i = 0
    while t0 + (i + 1) * 2 * beat <= t1 + .05:
        c = chords[i % len(chords)]; b0 = t0 + i * 2 * beat; add(mus, bass(LO[c]), b0, bs)
        if drive: add(mus, bass(LO[c] + 7), b0 + beat, bs * .7)
        for k, n in enumerate([0, 2, 1, 2]): add(mus, box(CH[c][n] + 12), b0 + k * beat / 2, boxv * (.8 if k else 1), [-.35, .3, 0, .35][k])
        for k in ((1, 3) if not drive else (0, 1, 2, 3)): [add(mus, pizz(n), b0 + k * beat / 2 + j * .006, pz * .5, .25 - .25 * j) for j, n in enumerate(CH[c])]
        if drive: [add(mus, brush(), b0 + k * beat / 2, .16 if k % 2 else .08, .2) for k in range(4)]
        if i % 2 == 0: m = mel[(i // 2) % len(mel)]; add(mus, reed(m, beat * 1.8, .9), b0, .13, -.12); add(mus, box(m + 12), b0, .22, .1)
        i += 1

marks = [e for e in EV if e['type'] == 'mark']
for a, b in zip(marks, marks[1:] + [{'t': DUR, 'mood': 'x'}]):
    if a['mood'] == 'cover': [add(mus, box(n), .45 + i * .34, .5, -.3 + i * .2) for i, n in enumerate([72, 76, 79, 84])]
    elif a['mood'] == 'end':
        t = a['t'] + 1.6
        for n in (60, 64, 67, 72, 84): add(mus, box(n, d=3.4), t, .42); add(mus, pizz(n), t, .3)
        add(mus, bass(48, d=2.4), t, .7); [add(mus, box(n, d=2.6), t + 2 + i * .16, .32, .1 * i) for i, n in enumerate([84, 88, 91, 96])]
    else: section(a['t'], b['t'] - .3, a['mood'])

# ---- sound effects, each on its picture event ----
paper = lambda d, lo=900, hi=6000: bp(noise(d), lo, hi) * np.sin(np.pi * t_(d) / d) ** 1.5 * (.6 + .4 * np.repeat(rng.random(int(d * SR) // 300 + 1), 300)[:int(round(d * SR))])
def psnap(): d = .2; t = t_(d); return norm(.7 * np.sin(2 * np.pi * (180 * t + 900 * t * t)) * env_exp(d, .035) + .5 * norm(paper(d)) * env_exp(d, .05))
def cheer():
    d = 2.0; t = t_(d); x = sum(bp(noise(d), f, f * 1.35) * (.5 + .5 * np.sin(2 * np.pi * r * t + p)) for f, r, p in [(600, 3.1, 0), (950, 4.3, 1), (1400, 3.7, 2), (2000, 5.1, 3)]); return norm(x * np.minimum(1, t / .1) * np.exp(-t / .6))
def tweet(f0=2600):
    d = .11; t = t_(d); return norm(np.sin(2 * np.pi * (f0 * t + 9000 * t * t - 40000 * t ** 3)) * np.sin(np.pi * t / d) ** 2)
def rainbed(d):
    x = bp(noise(d), 1500, 9000) * .5 + lp(noise(d), 600) * .25; drops = np.zeros(int(round(d * SR)))
    for _ in range(int(d * 26)): i = rng.integers(0, len(drops) - 400); drops[i:i + 400] += np.sin(2 * np.pi * rng.uniform(1800, 4200) * t_(400 / SR)) * env_exp(400 / SR, .003) * rng.uniform(.3, 1)
    env = np.minimum(1, t_(d) / 1.2) * np.minimum(1, (d - t_(d)) / 1.5); return norm(x + drops * .6) * env
def flap(d):
    t = t_(d); return norm(bp(noise(d), 300, 2400) * (.3 + .7 * np.abs(np.sin(2 * np.pi * 8.5 * t)) ** 3)) * np.sin(np.pi * t / d) ** .5
for e in EV:
    t, k, v, p = e['t'], e['type'], e.get('v', 1), max(-.7, min(.7, e.get('p', 0))); i = e.get('i', 0)
    if k == 'creak': add(fx, creak(), t, .16); add(fx, norm(paper(1.2, 400, 3000)), t + .1, .14)
    elif k == 'thump': add(fx, thump(1, 78), t, .75 * v); add(fx, norm(paper(.16)), t, .2 * v)
    elif k == 'page': add(fx, norm(paper(.85)), t, .4, .1); add(fx, psnap(), t + .8, .2)
    elif k == 'pop': add(fx, psnap(), t, .34 * v, p)
    elif k == 'slide': add(fx, norm(paper(.9, 1200, 5000)), t, .26)
    elif k == 'step': add(fx, norm(bp(noise(.05), 900, 4000) * env_exp(.05, .009)), t, .12, -.2)
    elif k in ('whoosh', 'hop'): add(fx, whoosh(.38), t, .18); k == 'hop' and add(fx, norm(np.sin(2 * np.pi * (320 * t_(.22) + 1300 * t_(.22) ** 2)) * env_exp(.22, .08)), t, .13)
    elif k == 'flap': add(fx, flap(e.get('d', 1.2)), t, .22, -.3)
    elif k == 'rain': add(fx, rainbed(e['d']), t, .2); add(fx, np.roll(rainbed(e['d']), 2000), t, .14, .5)
    elif k == 'leaf': add(fx, norm(paper(.7, 600, 4000)), t, .3); add(fx, psnap(), t + .55, .25)
    elif k == 'drop': add(fx, thump(1, 140), t, .22); add(fx, box([72, 74, 76, 77, 79][i] + 12), t + .02, .22, -.3 + .15 * i)
    elif k == 'bell': add(fx, box([79, 81, 84][i] + 12), t, .22, .3)
    elif k == 'chirp':
        for j in range(e.get('n', 2)): add(fx, tweet(rng.uniform(2300, 3200)), t + j * .19 + rng.uniform(0, .05), .12, rng.uniform(-.2, .6))
    elif k == 'cheer': add(fx, cheer(), t, .22); add(fx, np.roll(cheer(), 900), t, .12, .5)
    elif k == 'shine': [add(fx, box(n), t + j * .055, .2, -.4 + .2 * j) for j, n in enumerate([84, 88, 91, 96, 100])]
add(fx, lp(noise(DUR), 420) * .004, 0, 1)                                                                          # quiet room

# ---- the storyteller, with the music dipping under it ----
talk = np.zeros(N)
for e in [e for e in EV if e['type'] == 'vo']:
    x, sr = sf.read(f'{HERE}/voices/{SID}/{e["id"]}.wav'); x = x if x.ndim == 1 else x.mean(1); x = soxr.resample(x, sr, SR); x = compress(hp(x, 85), .16, 3); x *= .115 / np.sqrt(np.mean(x[np.abs(x) > .01] ** 2)); add(vo, x, e['t'], 1.0)
    a, b = int(e['t'] * SR), int(e['t'] * SR) + len(x); talk[max(0, a - int(.12 * SR)):b + int(.1 * SR)] = 1
def room(x, d=.5, g=.12):
    from scipy.signal import fftconvolve
    return np.stack([x[:, c] + g * fftconvolve(x[:, c], (lambda r: r / np.sqrt((r ** 2).sum()))(lp(noise(d), 5000) * env_exp(d, .13)))[:N] for c in (0, 1)], 1)
k = int(.16 * SR); duck = 1 - .56 * np.convolve(talk, np.hanning(k) / np.hanning(k).sum(), 'same')
mus, fx = room(mus), room(fx, .35, .09); rms = lambda x: np.sqrt(np.mean(x ** 2)); mus *= .062 / rms(mus)
mix = mus * duck[:, None] + fx * .6 * (1 - .25 * (1 - duck) / .56)[:, None] + vo; mix[-int(.5 * SR):] *= np.linspace(1, 0, int(.5 * SR))[:, None]
mix = np.stack([limit(mix[:, c], .9) for c in (0, 1)], 1); sf.write(f'{HERE}/out/{SID}/mix.wav', mix, SR, subtype='PCM_24')
m = talk > 0; db = lambda x: 20 * np.log10(rms(x) + 1e-9); print(f'{SID}: under speech voice {db(vo[m]):.1f} dB, music {db((mus * duck[:, None])[m]):.1f} dB, effects {db(fx[m] * .6):.1f} dB')
