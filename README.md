# 2D Vector Cartoon Engine

Procedural cartoon story production in the browser, built for short vertical
(9:16) reel-style storytelling.

- **Renderer:** HTML Canvas 2D
- **Output:** WebM video export via `MediaRecorder`
- **Style:** Vanilla HTML / CSS / JavaScript (no build step, no dependencies)

## Features

- Live 720x1280 story preview with play / pause / reset and a scrubbable timeline
- Docked animation-editor workspace with a multi-track timeline
  (scenes, backgrounds, characters, props, dialogue) and timeline zoom
- Code-driven camera: eased push-in / pull-out, start punch, focus on the
  action, pan left/right and shake (auto-selected per scene)
- Visual polish: stickman-style characters with big expressive heads, suits,
  ties, hats/hair, walk bounce and expressions, pop-in speech bubbles, prop
  glow, confetti and vignette
- Scene-based timeline editor (add, delete, reorder, edit scenes)
- Per-scene settings: title, duration, dialogue, caption, voice over,
  background, story prop, character visibility, horizontal positions,
  camera zoom and camera motion
- Character cast: assign characters saved in the Character Builder to
  Character A / Character B (colors, hairstyle and expression carry over)
- Kinetic word-by-word captions with current-word highlight
- Reel UI safe-zone guides for the preview
- Hard cuts between scenes with animated camera work per scene
- Procedural audio: synthesized ambient pad plus per-scene sound effects
  (toggle with the SOUND button; no audio files needed)
- Voice over through the Web Speech API: pick a system voice and speed,
  auto-spoken on scene start or with the SPEAK button
- Pastel Dream and Twilight environment presets with drifting bokeh,
  twinkling stars, fireflies and soft gradients
- Environment presets (countryside, village, city, forest, park, room,
  pastel) with configurable sky and ground colors
- Scene and environment settings persist in `localStorage`
- Video export: MP4 when the browser supports it, otherwise WebM
- Separate **Character Builder** page for designing reusable cartoon characters
- Combined technique system: 2D character animation, 2.5D depth,
  motion graphics, cutout rigging, image-to-video and kinetic typography
- Working menu bar (File / Edit / View / Insert / Modify / Control / Help)
  with real commands, including panel navigation
- Categorized settings dock (Story, Cast, Scene, Style, Library) instead
  of one long stacked panel
- Editable video-style timeline: scrub the ruler, drag clips to reorder,
  drag clip edges to change duration, split / duplicate / delete scenes
- Paper storybook environment with layered cut-paper hills, fold creases
  and lifted shadows
- Camera focus, angle presets (wide, medium, close-up, low/high angle,
  Dutch tilt, inside the 2D world) and an "enter the scene" dolly that
  pushes through the depth layers
- Keyboard shortcuts: Space play/pause, S split, Delete remove scene,
  +/- timeline zoom

## Technique system

Each scene can mix six animation techniques from the **TECHNIQUES** section
of the Scene Editor:

| Technique | What it adds | Scene controls |
| --- | --- | --- |
| 2D character animation | Expressive faces (neutral, happy, sad, angry, surprised, thinking, excited) plus mouth flaps synced to narration | Character A/B expression, *2D character animation* |
| 2.5D animation | Depth-based parallax: background, actors, props and foreground move at different rates under the camera | *2.5D depth* slider (0 = flat, 1 = full parallax) |
| Motion graphics | Animated camera work, scene transitions and accent shapes | Camera motion, *Scene transition*, *Motion graphic accent* |
| Cutout animation | Articulated paper-layer rig with independent limb, torso and head pivots and secondary motion | *Cutout layer rig* |
| AI image-to-video | Import an illustration; the engine animates it with Ken Burns, parallax bands, drift or pulse, plus generated dust and light rays | Image file, *Image motion*, *Clear image* |
| Kinetic typography | Word-by-word captions timed against the narrated text with several visual styles | *Kinetic typography* (reveal, pop, typewriter, highlight, bounce, wave) |

The default cast's Character A is a cartoon engineer (hard hat, goggles,
tool belt and wrench), and the Character Builder exposes a **Role** selector
so you can save engineer characters for reuse.

Use the **TECHNIQUE DEMO** button in the Scene Editor to load and play an
eight-scene showcase (one scene per technique, including a built-in
illustration for image-to-video). **RESET STORY** returns to the default
story afterwards.

An imported image is resized to a maximum of 720px and stored with the scene
in `localStorage`. If browser storage is full, the image still works for the
current session but is not persisted.

## Project structure

```
2D_VECTOR_ENGINE/
├── index.html              # Main animation / story engine
├── main.js                 # Rendering, playback, scene editor, export
├── style.css               # Main app styles
├── character-builder.html  # Character designer
├── character-builder.js    # Character state, SVG rendering, storage
├── character-builder.css   # Character designer styles
├── assets/                 # Static assets
├── config/                 # Project configuration files
├── scenes/                 # Scene / story data
├── exports/                # Generated media output
└── PATCH&BKUP/             # Local backups
```

## Running locally

ES modules are loaded from `main.js`, so the app must be served over HTTP
(opening `index.html` directly with `file://` will not work in most browsers).

Any static server works, for example:

```powershell
# Python
python -m http.server 8080

# or Node
npx serve .
```

Then open `http://localhost:8080/`.

The Character Builder is available at `http://localhost:8080/character-builder.html`.

## Data storage

The app stores its state in the browser's `localStorage`:

| Key | Contents |
| --- | --- |
| `VECTOR_ENGINE_ENVIRONMENT_V1` | Environment preset and colors |
| `VECTOR_ENGINE_SCENES_V2` | Scene timeline data |
| `VECTOR_ENGINE_CHARACTERS_V1` | Saved characters from the Character Builder |
| `VECTOR_ENGINE_CAST_V1` | Character A / Character B cast assignment |
| `VECTOR_ENGINE_VOICE_V1` | Voice over voice, speed and auto-speak setting |

Clearing browser site data resets the project to its defaults.
