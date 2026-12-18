# Popo – Learn & Play (PreKG web app)

A very simple offline learning app with five activities, guided by Popo the owl's voice:

| Activity | What the child does |
|---|---|
| **ABC** | Tap a letter → big letter card, picture and "A for Apple" spoken aloud; ✏️ jumps to writing that letter |
| **Write ABC** | Trace capital letters A–Z one stroke at a time, in school stroke order; a green dot with an arrow shows where each stroke starts; finished letters get a ⭐ |
| **Draw Lines** | Trace 9 pre-writing paths: standing, sleeping, slanting, rainbow, waves, zig zag, circle, triangle, square |
| **Join Dots** | Tap or drag dots 1→10 in order (numbers are spoken) to reveal a shape |
| **Find Animals** | "Find the cow!": pick it from 3–4 animals, 5 rounds per game |

No accounts, ads or tracking. Stars and finished letters are kept only on the device.

## Look and motion

- **Art made in Blender**, in Popo's soft toy style: Popo's animated clips (idle, wave, cheer, think, oops, talk),
  the five 3D activity icons, the hills and the clouds.
- **Motion borrowed from Campus 360**: the opening (a line draws itself, Popo pops up, the name rolls in, then both fly
  to their places), capitals that roll up letter by letter, cards that lift in one after another, and colour that
  floods out from the card you tap. All motion turns off when the device asks for reduced motion.
- **Bunny, Popo's friend**: a lavender bunny (your model, `D:\popo\art\bunny\bunny_mascot.glb`) rendered in Blender
  on Popo's own stage, so the light and colours match. Bunny stands at Popo's left on the home screen, waves hello,
  dances when tapped ("Hi! I'm Bunny, Popo's friend.") and dances beside Popo on every "well done" screen.
- **The "Meet Popo" film** (24 s, made in Blender, source in `D:\popo\film`): on the first visit it waits behind
  a big ▶ (browsers only play sound after a tap), with ✕ to skip; after it the opening plays as usual.
  The 🎬 button next to the stars plays it again. It is streamed, not saved for offline use.

## Run it on this PC

```powershell
python -m http.server 8123 --directory D:\popo\app
```

Then open http://localhost:8123.

## Files

- `index.html`, `style.css`, `app.js`: the whole app (plain HTML/CSS/JS, no build step)
- `assets/popo_*.webp`: Popo's animated clips (12 fps), rendered from the Blender rig
- `assets/art_*.webp`: icons, hills and cloud, made in Blender
- `assets/bunny_*.webp`: Bunny's clips (idle, wave, cheer, dance; 12 fps). Remake them in `D:\popo\art\bunny`:
  `blender --background ..\popo\popo.blend --python render_bunny.py`, then `python post_bunny.py`
- `assets/meet_popo.mp4`, `assets/film_poster.webp`: the film (960×540) and its poster; remake with
  `encode_film.py -- web` in `D:\popo\film`
- `manifest.json`, `sw.js`: let the app be installed on a phone and work offline when served over https

To remake the art (in `D:\popo\art\popo`):

```powershell
& "D:\New folder\blender.exe" --background popo.blend --python render_sprites.py
```

```powershell
& "D:\New folder\blender.exe" --background --factory-startup --python build_art.py
```

```powershell
python post_art.py
```

## Changing content

The word lists sit at the top of each section in `app.js`: `LETTERS`, `LETTER_STROKES`, `TRACE_LEVELS`, `DOT_LEVELS`, `ANIMALS`.
Voice uses the device's built-in text-to-speech (Indian English voice preferred when installed).
After changing files, bump `VERSION` in `sw.js` so installed copies update.
