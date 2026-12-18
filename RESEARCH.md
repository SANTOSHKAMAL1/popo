# Popo: research notes

A learning app for children from **PreKG to 1st Std** (ages about 3 to 7).
Researched 18 Dec 2026.

---

## 1. Who we are building for

| Level | Age | What they can do | What that means for the app |
|---|---|---|---|
| PreKG / Nursery | 3–4 | Can't read yet; taps more reliably than drags; short attention (3–5 min) | Voice-led, big tap targets, no text instructions |
| LKG | 4–5 | Knows some letters and sounds; counts to 10–20 | Tracing, matching, sound games |
| UKG | 5–6 | Blends simple words (CVC: cat, pen); counts to 50–100; simple shapes and patterns | Phonics blending, early addition, simple stories |
| 1st Std | 6–7 | Reads short sentences; adds and subtracts to 20; uses money and time words | Reading practice, word problems, longer sessions |

**Design rules that follow from this:**
- The child can't read, so every instruction is **spoken**. Popo the mascot talks.
- Tap targets should be large (about 2 cm or more). Use drag only from LKG up.
- No failure screens. A wrong answer gets a gentle retry with a hint.
- Keep sessions short (5–10 min). Give parents a screen-time control.
- A **parent gate** (for example a simple adult math question) protects settings, purchases and links.

## 2. Curriculum to align with (India)

- **NCF-FS 2022** (the National Curriculum Framework for the Foundational Stage, ages 3–8, under NEP 2020) covers Balvatika 1–3 (PreKG to UKG) plus Grades 1–2. It sets out **13 curricular goals, about 69 competencies and 120+ learning outcomes** across developmental domains. It puts **play** at the centre of learning, which suits an app.
- The domains are physical, socio-emotional and ethical, cognitive, language and literacy, aesthetic and cultural, and positive learning habits.
- Many CBSE and ICSE schools use **Jolly Phonics**-style synthetic phonics in the early classes, so Popo's phonics order should match it (s-a-t-i-p-n first).
- Use the official NCERT *Learning Outcomes for the Foundational Stage* PDF as the content checklist.

**Suggested content pillars for v1:**
1. **Letters & Sounds:** phonics, tracing, blending CVC words
2. **Numbers:** counting, number sense, more or less, add and subtract to 20
3. **Shapes, Colours & Patterns**
4. **My World:** body, animals, fruits, family, festivals (Indian context)
5. **Feelings & Habits:** emotions, sharing, washing hands (the socio-emotional domain)

## 3. Other apps already doing this

| App | Strength | Gap Popo could fill |
|---|---|---|
| **Kutuki** (India) | LKG/UKG focus; phonics, tracing; 7 Indian languages; ad-free | Mostly video and song content, so not much hands-on play |
| **Shoonya Kids** | Tracing, phonics, rhymes for ages 3–5 | Stops before 1st Std |
| **Kids Academy** | Strong tracing and math | US curriculum; expensive (memberships up to about $130) |
| **Bimi Boo** | Polished counting and pattern games | Not tied to any Indian curriculum |
| **Khan Academy Kids** | Free, broad, high quality | US-centric content and accent; English only |

**Popo's possible edge:** free or cheap, **mapped to NCF-FS**, Indian context and languages, **3D animated mascot** made in Blender, and it **works offline**.

## 4. Can we use Blender? Yes ✅

**Your install:** Blender **5.3.1** at `D:\New folder\blender.exe`. I've checked that it runs headless and that I can drive it with Python scripts, glTF exporter included.

**What Blender can and can't do here:**
- Blender **makes the art**: characters (Popo), objects, scenes, animations.
- Blender **can't build the app itself**. It no longer has a built-in game engine (removed in 2.8). We pair it with an app engine.

**How we'd use it:**
1. Model and animate **Popo** plus props (fruits, animals, numbers, letters) in Blender.
2. Export as **glTF/GLB** (the open standard) for real-time 3D in the app, **or** render as images or sprite sheets for a lighter 2D look.
3. Because Blender runs from scripts, I can **write Python scripts that generate and export assets** in batches, for example all 26 letter blocks or the 1–20 number characters.

## 5. Which engine to pair with Blender

| Option | Good | Not so good | Fit |
|---|---|---|---|
| **Godot 4** | Free and open source; **glTF is its native format** and it can open `.blend` files directly; small app size; Android, iOS, Windows and web | Smaller ecosystem than Unity | ⭐ **Recommended** |
| Unity | Huge ecosystem, many kids' apps use it | Licensing and fee history; heavier builds; prefers FBX for rigs | OK |
| Flutter + 2D sprites | Great for menus and forms; light | Weak at 3D and game-like interaction | Only if we go fully 2D |
| Web (Three.js / PixiJS) | No install; easy to share | Weaker offline and app-store experience | Good for a quick prototype |

**Recommendation: Blender → glTF → Godot 4**, aimed at **Android first** (most Indian families use Android tablets and phones), then iOS. Optionally a web build for demos.

## 6. Rules we must follow (child privacy)

**Google Play Families policy** (it applies because children are the target audience):
- No personalised ads; only certified ad SDKs, if we show ads at all
- Don't send the Android advertising ID or device IDs; no location permission
- Disclose all data collection; treat microphone and camera data as sensitive
- Adult controls before any social feature

**India DPDP Act 2023 + Rules 2025:**
- Under DPDP, a **child is anyone under 18**, and **verifiable parental consent** is required before processing their data
- No tracking, behavioural monitoring or targeted ads for children
- The child-data provisions (Section 9, Rules 10–12) **take effect 13 May 2027**
- The education exemption is for **educational institutions**, not automatically for apps (check with legal)

Apple's App Store has a similar Kids Category rule set.

**Simplest compliant design for v1:** **no accounts, no ads, no analytics SDKs, everything on the device and offline.** Progress lives on the device. If we add cloud sync or a parent dashboard later, we add verifiable parental consent then.

## 7. Proposed v1 (MVP) scope

- 1 mascot (Popo) with about 6 animations: idle, wave, happy jump, think, cheer, sleep
- 3 worlds: **Letters, Numbers, Shapes & Colours**, each with 3–4 mini-game types
  - Tap-to-hear, trace-the-letter, match pairs, count-and-tap, drag-to-sort
- Levels by class: PreKG / LKG / UKG / 1st Std
- Voice in **English** first. Indian languages (for example Kannada, Hindi) come next.
- Sticker or star rewards; a parent corner with a parent gate, a time limit and progress
- Fully offline, Android tablets and phones

## 8. Questions for you

1. **Platform:** Android first, or Android and iOS together? Is a web demo needed?
2. **Languages:** English only for v1, or English plus which Indian languages?
3. **Look:** full **3D** (Popo moves in 3D scenes) or **2.5D** (3D models rendered to 2D, lighter on cheap phones)?
4. **What is Popo?** An animal, a robot, a little creature? Any colours or personality you have in mind?
5. **Audience:** sold to parents, or used in **schools** (for example Jain-affiliated schools)? This changes features (teacher view) and privacy rules.
6. **Voice-over:** record real voices, or use text-to-speech at first?

---

### Sources
- [NCERT – Learning Outcomes for the Foundational Stage (PDF)](https://ncert.nic.in/pdf/publication/otherpublications/Learning_Outcome_for_the_Foundational_Stage.pdf)
- [PIB – Launch of NCF for Foundational Stage](https://pib.gov.in/PressReleasePage.aspx?PRID=1869612)
- [NCF-FS document (NCERT)](https://ncf.ncert.gov.in/webadmin/assets/92ab73f8-5ee9-478d-a3e9-78978f4f685d)
- [DIKSHA – Vidya Pravesh handbook](https://diksha.gov.in/assets/docs/vidyapravesh.pdf)
- [Kutuki – App Store](https://apps.apple.com/IN/app/id1447090784?mt=8)
- [Shoonya Kids – App Store](https://apps.apple.com/us/app/id866047646)
- [Kids Academy – App Store](https://apps.apple.com/bh/app/kids-academy-pre-k-3-learning/id543851593)
- [Educational App Store – Best preschool apps 2026](https://www.educationalappstore.com/app-lists/best-preschool-apps)
- [Phonics apps India 2026 guide (unverified source)](https://learnphonics-3et.pages.dev/best-phonics-apps-india)
- [Google Play – Families policy](https://support.google.com/googleplay/android-developer/answer/9893335)
- [Android Developers – Apps for children and families](https://developer.android.com/families)
- [Godot docs – Available 3D formats](https://docs.godotengine.org/en/4.6/tutorials/assets_pipeline/importing_3d_scenes/available_formats.html)
- [Blender manual – glTF 2.0](https://docs.blender.org/manual/en/5.1/addons/import_export/scene_gltf2.html)
- [Godot vs Unity comparison (2026)](https://blog.neural4d.com/game/godot-vs-unity/)
- [LiveLaw – DPDP child-data rules and ed-tech](https://www.livelaw.in/articles/dpdp-child-data-rules-demand-edtech-platforms-555317)
- [KS&K – Children's data under DPDP Rules](https://ksandk.com/data-protection-and-data-privacy/childrens-data-protection-under-indias-dpdp-rules/)
- [ORF – DPDP Rules and child data safety](https://www.orfonline.org/expert-speak/dpdp-rules-and-the-future-of-child-data-safety)
