# Skydash 3.0

[Play on Pages](https://luminarylabs-publish.github.io/Skydash-A-Runners-Adventure-Across-The-City/) · [Controls](README.md) · [Project spine](spine.json) · [Build receipt](proof/candidate.json)

Choose **Endless** on the middle roof. Hold forward. Jump beside the right wall before the first red rail to ride up to the marked ledge. Let go of the side control to stay on the wall, or steer across and jump to kick away. A late grab can pull you over the lip. Look back along the line before turning around to recover a stranded runner.

![First outside wall](proof/v30/city-climb.jpg)

## What changed

1. **Runtime.** The [verified Nexus 0.0.7 source](https://github.com/LuminaryLabs-Dev/NexusEngine/tree/a671e5427b605448f72f4fadd4411ea7d4c13abf) supplies the public APIs bundled in [compile.mjs](kit/compile.mjs). One scheduler advances the 60 Hz rules. Presentation, UI, animation and audio use Engine descriptors. Three.js, browser controls and Web Audio remain the host adapters. A separate Monarch package could not be verified.
2. **Momentum.** The camera waits for 36 fast ticks before sprint widening. A pickup or combo can add up to five degrees, and a boost can reach 75°. Recovery waits 60 ticks. Reduced motion fixes the field of view at 54°. Wall kicks take priority over Double Jump.
3. **Districts.** Twenty 34 m roofs form one district. Each divides into a main route and an optional eight-metre outer ledge, then rejoins. Shared boundaries bend the course, align the camera and keep collisions in the same frame. There are 50 modular designs across eight families, with varied deck height, width, timing, machinery and exits. These are short local choices on one continuous course. Only three districts remain resident. Five palettes cycle while encounter timing and combinations continue to change. Endless saves best distance. Timed progression stays separate.
4. **Crew.** In Endless, individuals can dodge, duck, jump, catch a ledge, rejoin or become stranded. A missed recovery can be fatal. The simulation settles that result before the renderer applies gravity, spin and nine limited hinges. The pool displays up to four falls, two on Low. This is a visual ragdoll with no secondary building collisions. Timed routes retain their original recovery rules.
5. **Factory batches.** The 310 existing assets were refreshed. [City.nexus](kit/City.nexus) runs [terrain](kit/Terrain.nexus), [transport and rigs](kit/Vehicles.nexus), [architecture](kit/Architecture.nexus) and [equipment](kit/Characters.nexus). New production comprises [50 decks](renders/traversal.jpg), [25 vehicles](renders/fleet.jpg), [25 rigs](renders/rigging.jpg), [40 details](renders/facades.jpg) and [20 wearables](renders/gear.jpg). Four editable catalogs cover the [original kit](kit/Skydash-Kit.blend), [expansion](kit/Skydash-Expansion.blend), [icons](kit/Skydash-Icons.blend) and [new city](kit/Skydash-City.blend).
6. **Menu.** The selected rooftop grows while its neighbours shift aside. Labels stay attached. Mouse, keyboard and touch retain their existing actions. The 32 × 48 pixel tile drives border animation on full-size controls. XP appears during play. [Focus view](proof/v30/hover.jpg) · [Touch settings](proof/v30/phone-settings.jpg)
7. **Rendering.** Six lighting bands, outline hulls, projected normal maps and banded fog remain visible between impacts. Collisions and defeat can activate a framebuffer copy, quantized displacement and RGB separation. The outgoing UI uses a separate downward transition. [Impact](proof/v30/impact.jpg) · [Menu wipe](proof/v30/sweep.jpg)
8. **Sound.** Ten original OpenAI Sound loops substitute for the requested library selection. Ten authorized existing tracks could not be verified. The audio adapter decodes one district pair at a time, mixes by momentum and fades at boundaries. Music, effects and ambience have separate sliders. A blocked decoder leaves play available. [Source notes](soundtrack/README.md) · [Track manifest](soundtrack/score.json)
9. **Performance.** Repeated parts use batches and distance cuts. The phone target of 60 FPS is open. See the measurements below.
10. **Validation.** The sole standalone candidate is [index.html](index.html), 9,639,390 bytes, SHA-256 `8bd3f1c061a93fc87602f41a9c24cd9cc93b0b1999ab0c0a46c6a5283ced50f7`. The [clean Git archive rebuild](proof/rebuild.json) matched 14 files byte for byte.

[Release commit](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/commit/3ca5b570c4bcbc6a3f57e3ba5c694b6930603262) · [Successful Actions run](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/actions/runs/52124718552) · [Published branch](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/commit/15b1c2597ca4b8554afe86cd8b4496dddd454d4b) · [Seven live HTTPS and touch checks](proof/mobile/live.json) · [Live title](proof/v30/live-menu.jpg) · [Live recruitment](proof/v30/live-play.jpg)

## Evidence

| Check | Result |
| --- | --- |
| [First district](proof/v30/browser-city.json) | Nine keyboard checkpoints through 684 m, 60 rescues and district 2. All five music pairs decoded. Mixer save and blocked codec tested. |
| [Movement and branches](proof/v30/parkour.json) | 250 centre crossings and 250 wall entries across all designs and kits. Five powers activated in each family. 3,200 seam checks. |
| [Long routes](proof/v30/soak.json) | 64 additional seeds completed 328,191 m in total, with at most three districts resident and no ability required. Sampling does not prove every possible seed. |
| [Physical support](kit/terrain-receipt.json) | 784 Engine ground queries at the centre, outer edges, void, rejoin and moving platform extrema. |
| [Model coverage](proof/portable.json) | Blender 4.3.2 reopened 470 GLBs with 656 mapped parts. [Visibility checks](proof/v30/geometry.json) rejected zero front faces. |
| [Staged WebGL gallery](proof/v30/city-gallery.json) | The production renderer drew all 160 new models across 50 staged layouts. Five layouts exercise four simultaneous falls. |
| [Existing encounters](proof/v2/gallery.json) | 100 layouts with 30 distinct hazard models. All 200 effect presets sampled. |
| [Menu](proof/v30/wedge.json) | 40 focus cases on eight portrait and landscape sizes. Label clipping, intersection and click centres checked. [Signal and Double Jump](proof/v30/signal.json) include reduced motion, loss and restart. |
| [Timed sessions](proof/play-4.json) | Six controlled-clock keyboard shifts across five abilities earned 8,762 XP and 1,056 rescues on one save. The [touch shift](proof/mobile/touch-shift.json) passed all 60 checkpoints and restart. [Daily](proof/v21/calendar.json) passed 366 seeds. |
| [Resilience](proof/browser.json) | Storage fallback, corrupt saves, broken assets and graphics context loss exercised. |

[Layouts 1–10](proof/v30/lines-0.jpg) · [11–20](proof/v30/lines-1.jpg) · [21–30](proof/v30/lines-2.jpg) · [31–40](proof/v30/lines-3.jpg) · [41–50](proof/v30/lines-4.jpg)

## Timing on the sandbox CPU

The [alternating comparison](proof/v30/paired.json) uses Chromium with SwiftShader, DPR 1, sound disabled and an identical timed-shift input sequence. The two builds alternate first draw on each of 32 frames. Readback forces rendering to complete. Results are throughput estimates for that method. They vary with CPU contention. Changes to the camera and art make the pixel differences intentional.

| View | FPS 2.3 → 3.0 | Draws per frame | Triangles per frame | 95th percentile frame time |
| --- | --- | --- | --- | --- |
| Portrait 390 × 844 | 7.29 → 7.07 | 110.6 → 88.7 | 48,613 → 53,326 | 273.7 → 232.5 ms |
| Landscape 844 × 390 | 10.52 → 10.07 | 101.9 → 106.0 | 65,499 → 71,022 | 184.3 → 301.2 ms |

| 2.3 | 3.0 |
| --- | --- |
| ![2.3 wall](proof/v30/a-landscape-wall.png) | ![3.0 wall](proof/v30/b-landscape-wall.png) |

The [simulation comparison](proof/v30/logic.json) measured 19.83 → 21.21 microseconds per tick on the CPU. The wider view and refreshed geometry submitted more triangles in both orientations. [Independent 800 × 450 runs](proof/perf.json) produced 10.31 FPS with lightweight shadows and 6.14 with dynamic shadows under automatic scaling.

The [real-time browser benchmark](proof/v30/realtime.json) ran alongside other validation work on the same CPU. It reached 18,000 active ticks, won with 193 rescues and averaged 4.54 FPS over 299.82 seconds of frame timestamps. The 95th percentile interval was 600 ms. Heap readings were coarse. The data cannot establish a memory or thermal limit on a phone.

These are automated tests. Hardware timing and hands-on playtesting are still open. For acceptance, run the [five-minute benchmark](https://luminarylabs-publish.github.io/Skydash-A-Runners-Adventure-Across-The-City/?profile=shift) on Android and iPhone. Export the JSON, record the device, refresh rate and temperature, and compare frame distributions, missed frames and memory minute by minute against 16.67 ms. Follow with touch play through the first two Endless districts.

## Reproduction

Use Node 24, the lockfile, Blender 4.3.2, Python with Playwright, Pillow and NumPy, a local Chromium executable and the pinned Engine checkout. Set `CHROMIUM` and `NEXUS_ROOT` to absolute paths. Follow the [factory instructions](README.md#asset-production) to edit or regenerate the model catalogs. A clean checkout can restore the model archive from the committed standalone HTML.

```sh
npm ci --no-audit --no-fund
npm run build
npm run signal
npm run mobile
npm test
npm run test:calendar
node tests/endless.mjs --soak
npm run test:browser
npm run test:escape
npm run test:signal
npm run test:device
python3 tests/compat.py
python3 tests/wedge.py
python3 tests/city.py
python3 tests/district.py city
python3 tests/gallery.py
python3 tests/city-gallery.py
python3 tests/record.py verify --compact
python3 tests/touch-shift.py
python3 tests/audio.py
python3 tests/audio.py --escape
node kit/export-surfaces.mjs
blender -b --factory-startup -t 3 --python-exit-code 1 -P kit/check-surfaces.py
python3 tests/realtime.py
python3 tests/profile.py final30
npm run test:perf
```

For a fresh baseline, extract the 2.3 revision into a separate directory. Keep the candidate and the baseline on the same host.

```sh
base=$(mktemp -d)
git archive a3fcc33fdcfbd1c6a70fd909b880c87759a358aa | tar -xf - -C "$base"
node --expose-gc tests/logic-cost.mjs "$base" --v30
python3 tests/paired.py "$base/index.html" --v30
python3 tests/rebuild.py
python3 tests/check-mobile.py
python3 tests/release.py
```

The rebuild reads the Git index and uses an offline npm cache populated by the initial install. If a receipt differs, regenerate the affected family and rebuild before rechecking its evidence. Any change to the standalone HTML invalidates the browser and performance reports. After publication, run `python3 tests/live.py` and `python3 tests/release.py --live` to compare the public HTTPS body and exercise touch controls.
