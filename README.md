# Skydash: A Runner's Adventure Across The City

![The 20 sections of the Skydash 6.1 circuit](proof/v61/gallery.jpg)

Lead a line of runners across the rooftops. The people behind you follow your turns, jumps and wall kicks. Take a corner too tightly and you can run into your own line. Run through a gold + and lead a follower under a green arch to open a shelter.

## Skydash 6.1 · Linear campaign

Choose **Play** or **Continue** on the center roof. The city unfolds as 60 connected levels, six in each district. Each level is 680 m long. Cross the finish at 40.8 km and the route loops for another run with your residents and services intact.

A level entrance and each green arch set an automatic checkpoint. After a fall, choose **Continue** to restart on safe ground. Press B for a water break or **Save & exit** to return to the exact point later. A suspended run waits for your first movement. You can open a shelter in every level without stopping at a map.

In **Campaign and Endless**, two or three landings per 680 m stretch narrow to one open lane. Watch for the lane name, then follow the cyan chevrons when the roof widens. Red X panels block jumps and powers. If you hit one, steer sideways to continue. Checkpoints keep the same openings. [See a right turn](proof/lanes/right-approach.jpg).

The 10 km circuit changes the challenge every 500 m in the campaign and Endless. The classic routes remain available in Settings → Access for new attempts. See the [build and controls](BUILD-6.1.md).

## Play

This sandbox build is available in the local files. The public link below points to the published release.

[Open Skydash on GitHub Pages](https://luminarylabs-publish.github.io/Skydash-A-Runners-Adventure-Across-The-City/) · [3.1 playable city](SKYDASH-31.md) · [3.0 routes, factory batches and tests](SKYDASH-30.md) · [2.3 changes and validation](SIGNAL-23.md) · [2.2 mobile results](MOBILE-22.md) · [Sky Escape and 2.1 test results](SKY-ESCAPE.md) · [Previous mobile tests](MOBILE.md) · [Deployment history](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/actions/workflows/deploy.yml)

For offline play, download the repository ZIP, extract it and open **index.html** in a current browser with WebGL 2 and gzip DecompressionStream support. Keep models.js beside index.html. The game includes 2,670 models including 30 interface icons, both fonts, ten original music loops and the sound effects. Run `node assemble.mjs` in the repository root to produce the verified single-file Pages edition.

Start with **Settings → Video → Graphics → Auto**. If your device gets warm, select Low and turn off dynamic shadows. High fixes the resolution and keeps the original runner geometry. Use a hardware-accelerated browser.

For consistent local saves, serve the folder with `python3 -m http.server 8000 --bind 127.0.0.1` and visit http://127.0.0.1:8000/. Each browser and origin has its own records. If local storage is blocked the game keeps the current session in memory.

### Campaign controls

Steer with WASD or the stick. Press Space or tap Jump to take off. Press C or tap Slide in the air to trick, then again just before landing. Change powers during play with Q or the power button. Water breaks let you refill, retry the current checkpoint, change settings or save and exit.

Keep the same browser profile and site to resume older saves. Existing trip geometry stays intact up to the next level boundary. If an older save has no suspended trip, it starts at the last newly visited ward.

The [6.0 reference](BUILD.md) covers inputs and saves. The [renderer report](proof/perf/results.txt) compares three routes on Medium and High against 5.3 and the initial 6.0 candidate. These are software WebGL measurements. The [build guide](BUILD-6.0-Performance.md) describes how to repeat them. For a Git checkout, use the setup below before running the archive checks.

### Historical controls in 4.4 (archived)

Choose **Living City** on the center roof. On a touchscreen, tap once to focus the shoe and again to open the city map. Pick a starting district, a project, an objective and a power. Select **Start run**. Follow the marked route and bring people through the first green shelter to restore a service.

The city has 60 connected wards in ten districts. At each 680 m exit, steer left, straight or right. People who reach a shelter stay there across runs. Pause and choose **Save & exit** to suspend your current trip. Use **Continue** in the same browser to return. Settings and previous timed records use the original profile. Living City saves separately.

### Endless

Choose **Endless** at the bottom of the title screen. Tap **Power** at the top right to cycle through all five abilities. They are immediately available in Endless. The **Abilities** locker handles unlocks for timed routes.

One crash ends an Endless run. Keep the line together and turn in recruits at green gates. Every 680 m the skyline changes and the next district gets harder. Your distance is the furthest point reached. Only your best distance carries over from Endless. Settings, outfits and timed records remain available. Use **Records** to see your best distance.

The three curves are guides. You can steer freely across them. Cross the opening bridge to the left for a car or right for a helicopter. Recruit the runner on the side roof. Jump at the lip, land on the car roof or the **H** deck and release movement to ride. The rotors can hit you. Jump forward onto the next roof or climb outward using a balcony. Return across a painted bridge to deliver the line.

![On the helicopter with a rescued runner](proof/v31/rides-heli-carry.jpg)

For the upper route, aim at the outside wall before a divided roof, jump and hold forward. Cross to the brightly edged ledge while you are running on the wall. A close miss can trigger a grab. The central roof stays open if you would rather stay low.

With Double Jump equipped, press **Jump** in the air a second time or use **Skill**. You get one extra jump per landing. On a wall the jump button kicks off first.

### Mobile frame benchmark

[Run a five-minute benchmark](https://luminarylabs-publish.github.io/Skydash-A-Runners-Adventure-Across-The-City/?profile=shift) and tap **Start 5 min benchmark**. The route plays automatically through all five districts and leaves the existing save untouched. Use **Save JSON** to export timings locally. [Measure your own run](https://luminarylabs-publish.github.io/Skydash-A-Runners-Adventure-Across-The-City/?profile=1) to play with your own settings and progression. Auto targets 60 FPS including on 90 Hz and 120 Hz screens. Low keeps a 30 FPS limit. The [report](MOBILE-22.md) separates software WebGL observations from unverified hardware performance.

### Sky Escape and Daily Run

Select **60s Escape / Daily** at the bottom of the menu. Use the arrows to change your runner. Select **Sky Escape** for a fixed course or **Daily Run** for a new UTC challenge. Use **5 min shift** at the top left for the long timed course.

In 60 seconds, save at least 12 runners at green arches and pass the lift on roof 12 or a later green arch. Stay ahead of the collapsing tower. Ride the sides of the trains on roofs 5–8. Once the HUD says **Lift secured**, keep collecting people for your medal until the clock runs out.

![Riding a moving train in Sky Escape](proof/v21/rail.jpg)

- Jump beside a wall. Hold toward the opposite wall and jump again to cross.
- Tap Slide on the way up to spin. Tap again just before touchdown to earn a precision boost.
- Win with the displayed objective for a one-time 100 XP bonus on that course. Daily challenges refresh at midnight UTC. A translucent runner replays your best winning line. Switch **Ghost** off in the route picker to hide it.

### Rooftop menu

Each roof is a button. Point at an icon or its caption to enlarge it and move neighbouring icons aside. The label stays beneath its model. Click once to choose it. With a keyboard, use the arrow keys to select a roof and Enter to open it. Tab moves through controls and Escape goes back.

On a touchscreen, tap once for a preview and again to choose a roof or equip an ability. Settings, pause and in-run controls respond on the first tap. A locked ability explains how much XP it needs.

![Previewing the new Endless route](proof/v30/hover.jpg)

The skyline menu and floating icons use orthographic cameras. The course uses a perspective chase camera to show depth across gaps. There is one game clock. Icons, entrances and the course draw from the same animation loop.

### Rooftop rescue update

A person at the back can miss a moving platform that you cleared moments earlier. Turn back for the gold marker, jump over the oncoming train and approach the stranded runner to bring them back. In Endless each follower can jump, dodge or hang from a ledge. A runner who misses the last handhold falls out of the line. The timed routes keep their recovery points. Keep the line intact for a full-train bonus.

Watch the rings on the roof. Gold signals a build-up, red marks the active zone and mint marks a safe window. Sprint through glass, duck the cargo, move away from a drone lock and countersteer against fans. Shockwave can set off paired barrels from cover. Read the [upgrade and validation notes](UPGRADE.md).

### Five-minute shift

1. Choose **5 min shift** at the top left. Watch the rooftop landing or skip it. You have five full minutes once the camera settles.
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

Steer with the stick and press Jump, Slide or Skill with your other thumb. You can also swipe up on the course to jump or kick, or swipe down to slide. Under **Settings → Controls**, change the keyboard bindings, show or hide touch controls, or switch hands. Reassigning an occupied key swaps the two actions. The arrow keys and pause controls remain available.

![Wall running above the first rooftop](proof/v22/b-landscape-wall.png)

### Timed progression

| Ability | XP | What it does |
| --- | ---: | --- |
| Air Dash | 0 | Burst ahead or sideways in the air |
| Double Jump | 500 | Press Jump again in the air or use Skill. Land to recharge |
| Slow Motion | 1,500 | Slow movement for three seconds while the shift clock continues |
| Grapple | 3,000 | Swing forward from an overhead hook |
| Shockwave | 5,000 | Clear nearby barriers |

Glowing shoes and gloves indicate readiness. Earn XP by delivering people, chaining moves and clearing hazards closely. Quitting or restarting during a run forfeits the current shift's progress. The game pauses on focus loss. It allows two minutes of cumulative pause time per shift, including the pause settings screen. Play resumes when that time expires.

### Settings

- **Video** cycles through Auto, Low, Medium and High and adjusts the render resolution, camera distance, trails, particles and dynamic shadows. Fullscreen appears in supporting browsers. Dynamic shadows start off to help slower devices.
- **Audio** has separate controls for music, ambience and effects, plus stereo panning, menu sounds and preview.
- **Controls** includes remapping, touch visibility and a left-handed layout.
- **Access** provides reduced motion, a higher contrast interface, HUD scale and an entrance toggle. Reduced motion skips the arrival, CRT overlays and impact shader, stops icon motion and outline pulses, and limits camera movement. High contrast thickens the outlines.
- **Restore defaults** resets preferences and bindings while keeping game progress.

### Surfaces and impacts

The model loader projects UVs onto each solid part. Five shared surfaces give fabric a woven pattern, add seams to concrete, put grain in brushed metal and distinguish painted enamel from rubber tread. Each surface has a base-color texture, a normal map derived from height and a packed occlusion, roughness and metalness mask. Vertex colors carry the original palette.

An inverted hull draws a dark silhouette behind each model. Hard landings use vertical speed, and wall kicks, dashes, collisions and other events supply their own impulse. The outline swells, then fades back. The runner reacts most strongly. Building outlines fade with distance to keep the next jump readable.

![Production materials rendered at three controlled impact strengths](proof/surfaces.jpg)

See [mobile performance and testing](MOBILE.md) for the previous mobile baseline and the [earlier art review](UI-Review.md) for the initial interface release.

## Build and test

Use Node 24 and npm from the repository root. No build is needed to play the checked-in game.

```sh
node assemble.mjs
npm ci
npm run build
node tests/61/verify.mjs
node tests/61/replay.mjs
npm test
npm run test:44
```

Use a disposable checkout for tests that refresh reports. Run the steps in order. Assembly joins the checked-in index and model bundle, and the test suite generates the media fixtures used for historical checks. The standalone HTML download already includes all models. See [the 6.1 checks](BUILD-6.1.md) to regenerate the circuit reports or [the 6.0 performance archive](BUILD-6.0-Performance.md) to verify the prior checkout against its own manifest.

The build recovers the individual GLB files into `kit/models` from the compressed archive in the shipped index when starting from a clean checkout. Keep that index for the first build, or generate the models with Blender. The builder verifies the pinned engine, model fingerprints, file hashes and family receipts before embedding the assets. The same layout is used for the desktop and touch versions.

- `kit/Signal.nexus` generates the animated 32 × 48 pixel panel frames, seamless noise and streamed roof choices. Run `npm run signal` after editing its recipes. `src/signal-ui.mjs` drives menu transitions, `src/interference.mjs` handles impact rendering and `src/endless.mjs` streams seeded districts.
- `src/main.mjs` owns the menu, settings, entry sequence, inputs, HUD and save lifecycle. `src/options.mjs` contains the settings controls.
- `src/sim.mjs` registers one simulate system with Nexus Engine. `src/rules.mjs` implements the course, trajectory history, collisions, 60 Hz simulation, rewards and save validation.
- `src/district.mjs` lays out the rooftop menu, and `src/floating.mjs` aligns the orthographic icons with their accessible controls. `src/finish.mjs` builds the material tiles, welded outline normals and impact shader.
- `src/quality.mjs` chooses the world resolution and frame pacing. `src/batches.mjs` draws distant runners and repeated parts together. `src/surfaces.mjs` simplifies lighting away from the camera.
- `src/mesh.mjs` loads the kit’s vertex-color GLBs. `src/scene.mjs` owns the procedural runner poses, camera arc, effects, shadows and district lighting. `src/sound.mjs` contains original Web Audio effects.
- [City.nexus](kit/City.nexus) batches 160 models in five families. Open the [city library](kit/Skydash-City.blend) or the [expansion library](kit/Skydash-Expansion.blend) to inspect the modular parts.
- `kit/Rooftop.nexus` runs six nested producer documents in `kit/factories`. `kit/model.py` constructs geometry and `kit/catalog.py` builds a grouped Blender library. Stable producer IDs identify versions of the model recipes.
- `kit/Hover.nexus` runs three 10-model producers with `kit/icons.py`. The separate `kit/icons-receipt.json` keeps the existing world model fingerprints intact.
- `proof/candidate.json` records the exact standalone build digest. `proof/rules.json`, `proof/browser.json` and `proof/menus.json` cover movement and navigation. `proof/ui.json` and `proof/materials.json` list completed checks. `spine.json` records the development and validation sequence.

The [Express factory](kit/Express.nexus) runs the rooftop, city and daily route producers. To change their data, edit the recipes under `kit/factories`, run `npm run express`, then rebuild. Run `npm run test:calendar` for all 366 daily seeds. See the [release checks](SKY-ESCAPE.md#reproduce-the-checks) for the recording and browser tests.

[Mobile.nexus](kit/Mobile.nexus) generates conservative face sets, outline index sharing and the runtime visibility pack across the 2,670 models. Run `npm run mobile` after changing a model or the mobile recipes. The checked-in pack is verified on every build.

### Asset production

The Living City models come from [LivingCity.nexus](kit/LivingCity.nexus), [Boroughs.nexus](kit/Boroughs.nexus), [Outposts.nexus](kit/Outposts.nexus) and [Precincts.nexus](kit/Precincts.nexus). [WallRuns.nexus](kit/WallRuns.nexus) supplies 40 painted wall layouts. These commands check the latest factories after the standard build.

```sh
VERIFY_ONLY=1 node kit/boroughs.mjs
VERIFY_ONLY=1 node kit/outposts.mjs
VERIFY_ONLY=1 node kit/precincts.mjs
VERIFY_ONLY=1 node kit/walls.mjs
```

The earlier Blender libraries below cover the original sets. The shipped HTML contains every exported model used by 4.4.

Run `blender -b --factory-startup -t 3 --python-exit-code 1 -P kit/mobile.py` after changing the runner factory. This regenerates `src/runner-parts.json` from the same `crew.nexus` recipes and Blender model provider. Commit the regenerated file with the source and rebuilt HTML.

Blender 4.3.2, Python 3, Pillow, DejaVu Sans Bold and a POSIX shell were used for the model batch. The original six families contain 30 runners and wearables, 50 buildings, 40 rooftop modules, 30 course obstacles, 35 decorations and 15 moving pieces. The editable scene groups each family into a collection with a named root per asset. The game animates runner pivots in code.

The three interface families are [navigation](renders/navigation.jpg), [powers](renders/powers.jpg) and [preferences](renders/preferences.jpg). Edit the [icon library](kit/Skydash-Icons.blend) or [world library](kit/Skydash-Kit.blend) in Blender. The editable files contain geometry, pivots and base colors. The game creates the normal maps, surface masks and hulls at load time.

Set `NEXUS_ROOT` to an absolute checkout of the [pinned Engine](https://github.com/LuminaryLabs-Dev/NexusEngine/tree/a671e5427b605448f72f4fadd4411ea7d4c13abf) before rebuilding terrain.

```sh
cd kit
SHEETS=1 node build.mjs
SHEETS=1 node build.mjs ui
SHEETS=1 node build.mjs expansion
python3 districts.py
SHEETS=1 node build.mjs city3
python3 author-city.py
SHEETS=1 node build.mjs playable
node terrain.mjs
node courses.mjs
blender -b --factory-startup -t 4 --python-exit-code 1 -P catalog.py -- --playable
blender -b Skydash-Playable.blend -t 4 --python-exit-code 1 -P catalog.py -- --playable --check
blender -b --factory-startup -t 4 --python-exit-code 1 -P catalog.py -- --city3
blender -b Skydash-City.blend -t 4 --python-exit-code 1 -P catalog.py -- --city3 --check
blender -b --factory-startup -t 4 --python-exit-code 1 -P catalog.py -- --expansion
blender -b Skydash-Expansion.blend -t 4 --python-exit-code 1 -P catalog.py -- --expansion --check
blender -b --factory-startup -t 4 --python-exit-code 1 -P catalog.py
blender -b Skydash-Kit.blend -t 4 --python-exit-code 1 -P catalog.py -- --check
blender -b --factory-startup -t 4 --python-exit-code 1 -P catalog.py -- --icons
blender -b Skydash-Icons.blend -t 4 --python-exit-code 1 -P catalog.py -- --icons --check
cd ..
blender -b --factory-startup -t 3 --python-exit-code 1 -P kit/mobile.py
npm run signal
npm run mobile
npm run build
npm test
```

To regenerate a single family for inspection use `SHEETS=1 node build.mjs crew` in the kit directory. For a single icon family, use `SHEETS=1 node build.mjs ui navigation`. Run the corresponding master before packaging to refresh its receipt. Edit recipes and construction code to propagate art changes to the game. Make a copy of any hand-edited Blender scene before regenerating it.

The expansion adds [30 hazard variants](renders/hazards.jpg) and [50 skyline props](renders/landmarks.jpg) in `kit/Skydash-Expansion.blend`. Run `npm run courses` to compile the course document. For a fresh particle bake, check out the linked Engine commit in a separate directory and run `NEXUS_ROOT=/absolute/path/to/NexusEngine npm run effects`. Normal builds use the checked-in particle atlas, runtime and receipt.

### Portable shaded GLBs

Build the game first. The following commands export all 2,670 models from the verified game with their projected UVs, vertex colors and three embedded PBR textures. They also write the 15 standalone surface PNGs. Blender reopens every model and checks that the images and normal-map nodes are present. The final step creates a portable ZIP with the game and the models.

```sh
node kit/export-surfaces.mjs
blender -b --factory-startup -t 3 --python-exit-code 1 -P kit/check-surfaces.py
python3 kit/package-surfaces.py
```

Keep the exports under `media/portable`. The app imports the original factory outputs under `kit/models`. Live outline widths and animation depend on the camera, the current pose and gameplay events. Use Blender’s Material Preview to inspect the portable surfaces.

### Browser checks

The browser scripts require Python 3, Playwright, Pillow, NumPy and a local Chromium executable specified by the CHROMIUM environment variable. Run `npm test` first to generate the routes used by the browser checks. The commands below use the local build in headless Chromium.

```sh
python3 -m pip install playwright pillow numpy
mkdir -p media
npm run test:device
npm run test:browser
npm run test:signal
npm run test:escape
python3 tests/plates.py
python3 tests/gallery.py
python3 tests/city-gallery.py
python3 tests/playable-gallery.py
python3 tests/boarding.py
python3 tests/touch-city.py
python3 tests/city.py
python3 tests/record.py verify
python3 tests/touch-shift.py
npm run test:perf
```

`verify` plays six complete shifts on one save through keyboard input on a touch-capable landscape viewport. `touch-shift.py` steers with the stick and buttons through a full portrait run and restart using Chromium touch events. The additional Double Jump shift earns enough XP to reach every unlock without editing the save.

To check the published game separately, run `python3 tests/live.py`. It compares the HTTPS response with the local build before testing the touch controls.

### Optional recordings

Install FFmpeg and ffprobe with H.264, AAC and drawtext support. Run `python3 tests/showcase.py` for the short showcase. The script exports a 60-second video of the interface, one complete shift and a restart. The first four seconds on the course run at normal speed. The remaining 296 seconds play at 7.4×, with a selection of the gameplay sound effects timed to the action.

To generate the longer recordings and the course contact sheets, use the following optional commands.

```sh
python3 tests/record.py full
python3 tests/record.py kits
python3 tests/audio.py
python3 tests/atlas.py
python3 tests/movies.py reel full
```

The landscape route and recording tests drive keyboard events against a controlled clock. The menu test includes the unskipped entrance. The graphics sampler uses a separate depth-tested model ID pass to locate visible pixels in the original gameplay images. Performance sampling uses real animation frames. The two recordings use stereo effects mixed from the same input timeline and Web Audio source. These are automated checks. Physical devices and human playtesting require separate evaluation.

## Publishing

Every push to `main` runs [Deploy Skydash](.github/workflows/deploy.yml). It assembles the standalone game, checks its SHA-256 against `proof/candidate.json`, updates `gh-pages` only when the game changes and compares the live HTML with the assembled file. If the site still differs after 40 seconds, it checks for a Pages run on that exact `gh-pages` commit. It requests a build only if none exists. Run regression tests locally before pushing. The only workflow trigger is a push to `main`.

For a fork, initialize `gh-pages` with just `index.html` and an empty `.nojekyll` file. In Settings → Pages, select **Deploy from a branch → gh-pages → / (root)** and set the verification URL in the workflow to the fork's Pages site.

## Components and notices

[Soundtrack provenance](soundtrack/README.md) lists the source of the ten original loops.

The runtime uses [Nexus Engine branch 0.0.7 at a671e54](https://github.com/LuminaryLabs-Dev/NexusEngine/tree/a671e5427b605448f72f4fadd4411ea7d4c13abf). The [build-time factory service at 2b3e3f8](https://github.com/LuminaryLabs-Dev/NexusEngine/tree/2b3e3f85bf61306cba5ce73358c48ad7564c842c) is pinned separately. Both carry the MIT license. Three.js 0.180.0 is distributed under MIT. Barlow Condensed and DM Sans use the Open Font License. The component notices are included in the source folders and the standalone game.
