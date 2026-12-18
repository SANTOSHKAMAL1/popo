# Popo – Learn & Play (PreKG web app)

A very simple offline learning app with six activities, guided by Popo the owl's voice:

| Activity | What the child does |
|---|---|
| **ABC** | Tap a letter → big letter card, picture and "A for Apple" spoken aloud; ✏️ jumps to writing that letter |
| **Write ABC** | Trace capital letters A–Z one stroke at a time, in school stroke order; a green dot with an arrow shows where each stroke starts; finished letters get a ⭐ |
| **Draw Lines** | Trace 9 pre-writing paths: standing, sleeping, slanting, rainbow, waves, zig zag, circle, triangle, square |
| **Join Dots** | Tap or drag dots 1→10 in order (numbers are spoken) to reveal a shape |
| **Find Animals** | "Find the cow!": pick it from 3–4 animals, 5 rounds per game |
| **Words** | A picture and a word with one letter missing ("_at" 🐱): pick the right letter from three |

No accounts, ads or tracking. Stars, stickers, finished letters and the chosen class are kept only on the device.

## Which class?

On the first visit, after the opening, Popo asks "Which class are you in?" and the child or a parent taps one of
four cards. The 🎒 button at the top of the home screen changes it at any time. The class sets which games show
and in what order, and how hard they are:

| Class | Games (in order) | Levels |
|---|---|---|
| **Pre-KG** (age 3) | Draw Lines, Join Dots, Find Animals, ABC | 5 line paths, 4 dot shapes, 3 animals to pick from |
| **LKG** (age 4) | ABC, Draw Lines, Write ABC, Join Dots, Find Animals | all 9 paths, 6 dot shapes, 3–4 animals |
| **UKG** (age 5) | Write ABC, Words, ABC, Join Dots, Find Animals, Draw Lines | Words: missing first letter |
| **1st Std** (age 6) | Words, Write ABC, Join Dots, Find Animals, ABC, Draw Lines | Words: missing middle vowel |

The classes and their games are in `GRADES` at the top of the class section of `app.js`.

## The home hub

Laid out like the big kids' video-and-games sites, in Popo's own style and art:

- **▶ Play** and **📺 Watch**: two giant round buttons. Play opens the five games; Watch opens the video shelf.
- **Surprise gift** between them: tap it, it bursts open, Popo and Bunny cheer and pick a game for you
  (never the same one twice in a row).
- **Video shelf**: two story films, "The Rainy Picnic" and "Five Red Apples" (📖 Story), then "Meet Popo" and
  "Bunny says hi". Each has a NEW badge until it has been watched.
  A video ends back on the shelf; nothing plays on by itself.
- **Sticker book** (📒 at the top): one sticker for every three stars, 18 to collect, always in the same order
  (apple, ladybug, star, flower…). The "well done" screen shows each new one. Tap a sticker to hear its name.
- **Balloons** float up behind the buttons and pop with a sparkle when tapped. A rainbow sits behind the hills.

Kept healthy for 3–6 year olds on purpose: no autoplay chains, no random prize boxes, no streaks or timers to keep
up. After 20 minutes the "well done" screen suggests a little break.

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
  It is on the Watch shelf afterwards. Videos are streamed, not saved for offline use.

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
- `assets/hub_*.webp`, `balloon_*.webp`, `rainbow.webp`, `st_*.webp`: the hub buttons, balloons, rainbow and the
  18 stickers, made in Blender. Remake them in `D:\popo\art\popo`:
  `blender --background --factory-startup --python build_hub.py`, then `python post_hub.py`
- `assets/bunny_hello.mp4`, `assets/bunny_poster.webp`: your Bunny video and its poster, for the Watch shelf
- `assets/story_rain.mp4`, `story_apples.mp4` and their `.webp` posters: the two pop-up book stories (960×540).
  Their sources are in `D:\popo\stories` (see `TREATMENT.md` there); remake one with `sh build.sh rain` or `sh build.sh apples`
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

The word lists sit at the top of each section in `app.js`: `LETTERS`, `LETTER_STROKES`, `TRACE_LEVELS`, `DOT_LEVELS`, `ANIMALS`, `WORDS`, `GRADES`, `VIDEOS`.
Voice uses the device's built-in text-to-speech (Indian English voice preferred when installed).
After changing files, bump `VERSION` in `sw.js` so installed copies update.
