# Skydash: A Runner's Adventure Across The City

![Skydash opening screen](proof/title.jpg)

Lead a line of runners across the city. Everyone behind you repeats your turns, jumps and wall kicks. Take a corner too sharply and you can run into your own train. Reach a green gate to get your followers to safety, then decide whether to take the short route or go back for more people.

## Play

Download the repository ZIP, extract it and open **index.html** in a current browser with WebGL 2 and gzip DecompressionStream support. The HTML contains the entire game, 200 original modular models, both fonts and the audio effects. You can also download just [index.html](index.html) with GitHub’s Download raw file control.

For consistent local saves, serve the folder with `python3 -m http.server 8000 --bind 127.0.0.1` and visit http://127.0.0.1:8000/. Each browser and origin has its own records. If local storage is blocked the game keeps the current session in memory.

### First run

1. Choose **Start run**. Watch the rooftop landing or skip it. You have five full minutes once the camera settles.
2. Touch people marked with a gold cross. Keep turns wide or jump over your own line. Cross the green arch to rescue them. A crash scatters the current line. Earlier deliveries stay safe.
3. Deliver **60 people** before time runs out. Keep moving for a high score. Delivery points double in the last minute.
4. Finish the shift to bank XP. Open **Abilities**, equip a single power and try another route. **Records** tracks completed shifts, victories, total rescues, best line, XP and high score.

| Action | Default control |
| --- | --- |
| Move | WASD or arrow keys |
| Jump a gap or red hurdle | Space |
| Wall run and wall kick | Jump beside a teal wall, then jump again |
| Vault | Reach a blue crate at speed |
| Slide under violet bars | C or Shift |
| Use the equipped ability | E |
| Pause or resume | P or Escape |
| Skip the entrance | Space, Enter or Skip entrance |

Touch players use the stick and the three action buttons. Under **Settings → Controls**, change the keyboard bindings, show or hide touch controls, or switch hands. Reassigning an occupied key swaps the two actions. The arrow keys and pause controls remain available.

![Wall running above the first rooftop](proof/wall.jpg)

### Progression

| Ability | XP | What it does |
| --- | ---: | --- |
| Air Dash | 0 | Burst ahead or sideways in the air |
| Double Jump | 500 | Take a second leap while airborne |
| Slow Motion | 1,500 | Slow movement for three seconds while the shift clock continues |
| Grapple | 3,000 | Swing forward from an overhead hook |
| Shockwave | 5,000 | Clear nearby barriers |

Glowing shoes and gloves indicate readiness. Earn XP by delivering people, chaining moves and clearing hazards closely. Quitting or restarting during a run forfeits the current shift's progress. The game pauses on focus loss. It allows two minutes of cumulative pause time per shift, including the pause settings screen. Play resumes when that time expires.

### Settings

- **Video** adjusts the render resolution, camera distance, trails, particles and dynamic shadows. Fullscreen appears in supporting browsers. Dynamic shadows start off to help slower devices.
- **Audio** includes an effects switch, volume, stereo panning, menu sounds and a preview control.
- **Controls** includes remapping, touch visibility and a left-handed layout.
- **Access** provides reduced motion, a higher contrast interface, HUD scale and an entrance toggle. Reduced motion skips the arrival and limits camera movement.
- **Restore defaults** resets preferences and bindings while keeping game progress.

## Build and test

Use Node 24 and npm from the repository root. No build is needed to play the checked-in game.

```sh
npm ci
npm run build
npm test
```

The build recovers the individual GLB files into `kit/models` from the compressed archive in the shipped index when starting from a clean checkout. Keep that index for the first build, or generate the models with Blender. The builder verifies the pinned engine, model fingerprints, file hashes and family receipts before embedding the assets. The same layout is used for the desktop and touch versions.

- `src/main.mjs` owns the menu, settings, entry sequence, inputs, HUD and save lifecycle. `src/options.mjs` contains the settings controls.
- `src/sim.mjs` registers one simulate system with Nexus Engine. `src/rules.mjs` implements the course, trajectory history, collisions, 60 Hz simulation, rewards and save validation.
- `src/mesh.mjs` loads the kit’s vertex-color GLBs. `src/scene.mjs` owns the procedural runner poses, camera arc, effects, shadows and district lighting. `src/sound.mjs` contains original Web Audio effects.
- `kit/Rooftop.nexus` runs six nested producer documents in `kit/factories`. `kit/model.py` constructs geometry and `kit/catalog.py` builds a grouped Blender library. Stable producer IDs identify versions of the model recipes.
- `proof/candidate.json` records the exact standalone build digest. `proof/rules.json`, `proof/browser.json` and `proof/menus.json` list completed checks. `spine.json` records the development and validation sequence.

### Asset production

Blender 4.3.2, Python 3, Pillow, DejaVu Sans Bold and a POSIX shell were used for the model batch. The six families contain 30 runners and wearables, 50 buildings, 40 rooftop modules, 30 course obstacles, 35 decorations and 15 moving pieces. The editable scene groups each family into a collection with a named root per asset. The game animates runner pivots in code.

```sh
cd kit
SHEETS=1 node build.mjs
blender -b --factory-startup -t 4 --python-exit-code 1 -P catalog.py
blender -b Skydash-Kit.blend -t 4 --python-exit-code 1 -P catalog.py -- --check
cd ..
npm run build
npm test
```

To regenerate a single family for inspection use `SHEETS=1 node build.mjs crew` in the kit directory. Run the full master before packaging to refresh the single authoritative receipt. Edit recipes and construction code to propagate art changes to the game. Make a copy of any hand-edited Blender scene before regenerating it.

### Browser checks

The browser scripts require Python 3, Playwright, Pillow, NumPy and a local Chromium executable specified by the CHROMIUM environment variable. They launch an isolated headless software renderer. Use the local game only. The recording tools additionally use FFmpeg and ffprobe with H.264, AAC and drawtext.

```sh
python3 -m pip install playwright pillow numpy
mkdir -p media
npm run test:browser
python3 tests/record.py full
python3 tests/record.py kits
python3 tests/audio.py
python3 tests/atlas.py
npm run test:perf
python3 tests/movies.py reel full
```

The route and recording tests drive keyboard events against a controlled clock. The menu test includes the unskipped entrance. The graphics sampler uses a separate depth-tested model ID pass to locate visible pixels in the original gameplay images. Performance sampling uses real animation frames. The two recordings use stereo effects mixed from the same input timeline and Web Audio source. These are automated checks. Physical devices and human playtesting require separate evaluation.

## Components and notices

The runtime uses [Nexus Engine at 447816e](https://github.com/LuminaryLabs-Dev/NexusEngine/tree/447816ea39e89fa7095b7a1ffdf46d8fba7f68cd). The [build-time factory service at 2b3e3f8](https://github.com/LuminaryLabs-Dev/NexusEngine/tree/2b3e3f85bf61306cba5ce73358c48ad7564c842c) is pinned separately. Both carry the MIT license. Three.js 0.180.0 is distributed under MIT. Barlow Condensed and DM Sans use the Open Font License. The component notices are included in the source folders and the standalone game.
