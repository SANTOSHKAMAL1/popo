# popo

Popo is a learning app for young children (PreKG to 1st Std), with Popo the owlet and his friend Bunny.

| Folder | What's in it |
|---|---|
| [`app/`](app/) | The web app: plain HTML/CSS/JS, installable on a phone and working offline. Activities: ABC, Write ABC (letter tracing A–Z), Draw Lines, Join Dots, Find Animals, plus the "Meet Popo" film. See [app/README.md](app/README.md). |
| [`art/popo/`](art/popo/) | Popo built and animated in Blender (`build_popo.py`), and the scripts that render his clips and the app's 3D art. |
| [`art/bunny/`](art/bunny/) | Bunny's model and the scripts that render its clips on Popo's stage. |
| [`film/`](film/) | "Meet Popo", a 24-second intro film made in Blender: scene, voice, music, and `build.sh` to make it again. |
| [`RESEARCH.md`](RESEARCH.md) | Early research: audience, curriculum (NCF-FS 2022), privacy rules, tools. |

## Run the app on your computer

```
python -m http.server 8123 --directory app
```

Then open http://localhost:8123.

## Put it on a website

The app is static files only, with no server code. Upload the *contents* of `app/` to the web root (for example `public_html`). The `site` branch of this repo holds just those files, so a host's Git deploy can use it directly. Use https: the offline mode only works there.

## Privacy

No accounts, no ads, no tracking. Stars and progress are kept only on the device.
