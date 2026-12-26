# Skydash 2.1 · Sky Escape

[Play in the browser](https://luminarylabs-publish.github.io/Skydash-A-Runners-Adventure-Across-The-City/) · [Project spine](spine.json) · [Build manifest](proof/candidate.json)

On the title screen, choose **60s Escape / Daily**. The short course starts with a collapsing tower, crosses a moving rail line and ends with a dash for the lift. Rescue 12 people and cross the fourth full-width green arch on roof 12. A later full-width arch can also secure the lift. Delivery points double over the final 12 seconds. The clock keeps ticking during slow motion and near misses.

| Choose a runner | Ride the train |
| --- | --- |
| ![Rush routes](proof/v21/dispatch.jpg) | ![Crew following a train wall run](proof/v21/rail.jpg) |

## Seven changes

1. **Rendering.** Instance the marker meshes, ground rings and shadows. Batch distant facades on wide screens with WebGL multi-draw support. Narrow screens and browsers without the extension retain the existing skyline path. Both paths keep the six-band lighting, textured surfaces and animated silhouette on the leader.
2. **Movement.** Jump while steering toward the opposite wall to transfer. The runner has a short input window after steering away. Press Slide above the roof to spin and again just before landing to gain speed. The combo pays once per move on each roof.
3. **Followers.** Each person follows a separate point on the recorded path. A stumble delays one runner. A rescued person arcs back into place over 24 simulation ticks. The visual arc leaves the collision check on the underlying path, so reversing into your line can still break it.
4. **City.** Five districts change at 12-second intervals in the short modes and one-minute intervals in the shift. Trains, low streets, helicopters and wind or weather share one instanced draw. A falling edge overtakes a stationary group in the tower. Each rail wall uses the same lateral motion for drawing and contact.
5. **Action cues.** A close pass or wall transfer briefly slows the action. The clock stays independent. Inverted hulls, particles, trails and directional sound respond to the event. The reduced motion setting removes camera pulses and moving weather.
6. **Repeat runs.** Pick one of 20 existing runner models. Daily rotation covers 366 unique sets of hazard timing, side and visual variants on a common route. A winning objective pays 1,000 points and 100 XP the first time. Each mode saves its best score, highest medal and best-score replay locally. A new UTC date starts a fresh daily record. The ghost records ten positions a second and has no collision body.
7. **Presentation.** The route picker, runner selector and ghost controls share the orthographic icon layer. The entrance finishes before the clock starts. A small stage label gives way to alerts, and results show medals, challenge progress and unlocked powers. The original five-minute start, ability thresholds and existing profile data remain available.

A win earns bronze. Silver requires at least 1.5 times the rescue quota. Gold requires twice the quota, a completed objective and zero leader crashes. A crash only breaks the unbanked line. Quitting early abandons the current run.

## Performance evidence

The [paired measurements](proof/v21/performance.json) used Chromium 143 with software SwiftShader in the sandbox. Each trial followed 32 identical input frames at DPR 1, with a synchronous pixel read per rendered frame. The [baseline](proof/mobile/currentBefore.json) came from main at `4412a6e`. The [candidate](proof/mobile/currentAfter.json) matched the HUD sequence and buffer sizes. These short measurements include readback cost and are sensitive to host load. Landscape draw calls fell 37.6%, but the slowest frames cost more. The 95th percentile rose from 772.0 to 910.4 ms, and average landscape FPS fell 8.5%.

| View | Before FPS | After FPS | Draw calls before → after | Triangles before → after |
| --- | ---: | ---: | ---: | ---: |
| 390 × 844 | 2.57 | 2.73 | 148.2 → 129.0 | 72,591 → 72,406 |
| 844 × 390 | 2.34 | 2.14 | 179.7 → 112.1 | 92,812 → 88,564 |

| Before | After |
| --- | --- |
| ![Original](proof/mobile/currentBefore-landscape-wall.jpg) | ![Current](proof/mobile/currentAfter-landscape-wall.jpg) |

An earlier run of the same baseline measured 12.96 and 9.44 FPS, respectively. During development the [initial paired profile](proof/v21/initial-performance.json) measured 3.08 → 3.68 FPS in portrait and 2.34 → 3.17 FPS in landscape. The table uses a new sequential comparison on the corrected release. Timing varies substantially with host load. Phone frame rate, thermal throttling and sustained 60 FPS remain unverified. A physical-device pass should repeat the same input course on actual iOS and Android hardware, then measure frame times and memory through consecutive five-minute shifts.

### Unstepped browser check

In a [separate real-time check](proof/perf.json) with the 800 × 450 viewport, Auto rendered the world at 2.99 FPS with default lighting and 2.00 FPS with dynamic shadows. These measurements use actual animation frames with adaptive world resolution and a native-resolution HUD. The touch-only run recorded a JavaScript heap of 12.07 MiB at launch and 16.26 MiB after five minutes, measured after forced collection. This excludes graphics memory and native browser allocations.

## Verified playthroughs

The [short-mode browser log](proof/v21/browser.json) covers two wins, missed extraction, restart, reload, ghost display and four phone layouts. The fixed route delivered 50 runners, rode two train walls, executed an air spin and a precision landing, and won Gold with 25,265 points. The [recording manifest](proof/v21/video.json) identifies the exact capture. A second capture after fixing the title shortcut produced the same MP4 digest.

| Run | Delivered | Result |
| --- | ---: | --- |
| [Air dash](proof/play-seed.json) | 193 | win |
| [Double jump](proof/play-1.json) | 181 | win |
| [Double jump](proof/play-extra.json) | 181 | win |
| [Slow motion](proof/play-2.json) | 139 | win |
| [Grapple](proof/play-3.json) | 176 | win |
| [Shockwave](proof/play-4.json) | 186 | win |

The six automated shifts covered 360 HUD checkpoints, 1,056 deliveries and 8,762 XP. Each deliberately reversed into the train once. A second Double Jump run earned the XP needed for the later abilities. The [separate touch-only run](proof/mobile/touch-shift.json) sent 342 commands and matched all 60 checkpoints. One swipe check missed during concurrent runs, then passed on an unchanged rerun. A screenshot timeout prompted a compact 384 × 216 replay with periodic pixel reads to drain queued graphics work.

[The gallery](proof/v2/gallery.json) exercised 100 staged layouts, 30 hazard variants and 200 effect presets. No particles were refused in those layouts. The [clean rebuild](proof/rebuild.json) recovered the 310 model files and reproduced 12 outputs byte for byte, including the runtime and standalone game.

| Personal ghost | Evacuation |
| --- | --- |
| ![Personal best running ahead](proof/v21/ghost.jpg) | ![Gold result](proof/v21/escape-win.jpg) |

## Build and simulation evidence

- The runtime and particle authoring code use the [0.0.7 branch commit](https://github.com/LuminaryLabs-Dev/NexusEngine/tree/a671e5427b605448f72f4fadd4411ea7d4c13abf). The branch name identifies this code. Its package manifest still reads 0.0.5. The existing [build-time factory service](kit/Engine/pinned-source.json) is pinned separately. The game still registers its simulation with one Nexus scheduler.
- [Three nested producers](kit/Express.nexus) produce [18 roofs, 366 daily routes, 20 runner choices and 650 city entries](kit/express-receipt.json). City entries include vehicles and atmospheric particles. The existing editable library has 310 GLBs. [Blender reopened all 310](proof/portable.json) and checked 496 mapped parts.
- [Short-mode tests](proof/v21/tests.json) run all five abilities at three tick intervals per mode. [Calendar replay](proof/v21/calendar.json) completed every daily seed with Air Dash, 46–50 deliveries and no leader crashes. These are automated runs.
- [24 browser checks](proof/browser.json), [30 menu checks](proof/menus.json), [29 interface checks](proof/ui.json) and [26 mobile checks](proof/mobile/checks.json) cover controls, accessibility, settings, resize, lifecycle and recovery. Tests include deliberately missing assets, storage denial and loss of the graphics context. [Fallback checks](proof/v21/fallback.json) withhold the optional multi-draw extension. A touch player can scroll the compact menu, toggle the ghost, start the escape and recruit with the virtual stick.

## Published build

The [game commit](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/commit/dd8236ae35ee2e9e206baf933aa8eeaab5fb677e) passed [GitHub verification and publishing](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/actions/runs/52019451672) and [Pages deployment](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/actions/runs/52019523781). The [public response](proof/mobile/live.json) returned HTTP 200 and matched the local standalone SHA-256 `10990d3d702d647dec4d4d969b1a8a2ef994ba93678ec251e6ea92e1deb3072d`. The HTTPS client handed the verified response to Chromium at the public origin for touch emulation. The smoke test checked preview, entry, steering, recruitment, pause, resume and launching Sky Escape.

## Reproduce the checks

Use Node 24 and the [browser and model dependencies](README.md#browser-checks). Set `CHROMIUM` to the Chromium executable. The clean build check uses a Git checkout of the pinned Engine, an npm cache populated by the first install, and Blender 4.3.2. It reads the staged Git tree.

```sh
npm ci
npm run express
npm run build
npm test
npm run test:calendar
npm run test:browser
npm run test:escape
python3 tests/compat.py
python3 tests/record.py verify --compact
python3 tests/touch-shift.py
python3 tests/gallery.py
npm run test:perf
node kit/export-surfaces.mjs
blender -b --factory-startup -t 3 --python-exit-code 1 -P kit/check-surfaces.py
NEXUS_ROOT=/path/to/pinned-engine python3 tests/rebuild.py
```

For a fresh matched measurement, export the baseline HTML from the release history. Run these trials sequentially in an idle environment.

```sh
git show 4412a6e:index.html > media/v21/original.html
python3 tests/profile.py currentBefore media/v21/original.html
python3 tests/profile.py currentAfter
python3 tests/compare21.py
```

For the continuous short-mode recording, install FFmpeg and ffprobe with H.264 and AAC support.

```sh
python3 tests/audio.py --escape
python3 tests/escape.py --film
python3 tests/escape-video.py
python3 tests/release.py --escape
```

The recording uses browser key events and a controlled presentation clock. It samples 12 frames per second of gameplay and encodes each sample twice for 24 FPS playback. The stereo mix uses game sound effects at simulation timestamps. Frame sampling and playback rate describe the recording only. No human playtest or device measurement is implied.
