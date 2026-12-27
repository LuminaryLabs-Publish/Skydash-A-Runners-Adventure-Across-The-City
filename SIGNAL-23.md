# Skydash 2.3 · Endless and CRT effects

[Play Skydash](https://luminarylabs-publish.github.io/Skydash-A-Runners-Adventure-Across-The-City/) · [Spine](spine.json) · [Factory receipt](kit/signal-receipt.json) · [Mobile measurements from 2.2](MOBILE-22.md)

The center shoe starts Endless. Choose any of the five powers on the upper right. The top left starts a five-minute shift. The bottom button opens Sky Escape and Daily. Timed XP, unlocks and personal records stay compatible with existing saves. The pictured XP and best-score badge has left the title screen. XP appears in the HUD and detailed records are available separately.

![Endless at the center of the rooftop menu](proof/v23/title.jpg)

## How the run changes

- Double Jump accepts a second Jump press, upward swipe or Skill in the air. Both inputs use the same charge. Landing on supported ground restores it. Wall kicks take precedence. Holding a key cannot spend the charge repeatedly.
- The run seed picks obstacles, landing types, placement, encounter phases and timings from 1,920 generated roof choices. Every 20 roofs span 680 m. Progress is furthest distance reached, so backtracking cannot trigger another district. A new skyline, faster threats and more frequent moving surfaces build difficulty while speed stays controllable. The first roof has a consistent red rail.
- The renderer and collisions share roof definitions. A three-district cache and a rolling follower history keep memory bounded. Endless skips the timed replay tape. One crash ends the run. A completed Endless run writes a personal distance record, with no XP, upgrades or ghost carried into the next run.
- The existing Nexus Engine simulation system still owns updates. [Signal.nexus](kit/Signal.nexus) and its three producers bake UI frames, noise and course choices. [The build](build.mjs) checks the input and output hashes. The same factory host and runtime pins are used as in 2.2.

## Visual changes

| Interaction | Render |
| --- | --- |
| Point at a roof or focus the action with the keyboard | ![Endless hover](proof/v23/hover.jpg) |
| The outgoing layer drops through a color-split sweep | ![Transition in progress](proof/v23/sweep.jpg) |
| The incoming menu settles on a sharp single-pixel frame | ![Settings](proof/v23/settings.jpg) |
| The standard six-band toon scene during a run | ![Playing](proof/v23/play.jpg) |
| Collision adds a scrolling edge vignette and outlined pixels | ![Impact](proof/v23/impact.jpg) |
| The results show distance and reason for the crash | ![Results](proof/v23/loss.jpg) |

The 32 × 48 pixel unit is the animated panel texture. Labels and buttons keep their responsive size. A shared eight-frame strip, one delegated pointer handler and quantized input drive the style. The outgoing copy is inert, clipped, isolated from live controls and removed when finished. Reduced motion suppresses the exit effect, postprocess and particle bursts.

The framebuffer copy and extra shader draw run only on impacts and transitions between districts. A wrapped four-octave noise texture scrolls across the frame. The shader samples split color channels on a coarser grid near the edge and leaves the center legible. Square impact fragments use the existing instanced effect pool with shaded rims.

[Phone title](proof/v23/phone-title.jpg) · [Phone settings](proof/v23/phone-settings.jpg) · [Phone gameplay](proof/v23/phone-play.jpg)

## Renderer cost and touch results

[Alternating paired frames](proof/v23/cost.json) used the same 390 × 844 timed route, high detail, inputs and one-pixel WebGL readback. Chromium used software rendering on a shared CPU. The short samples and changing processor load make the FPS differences inconclusive. Draw counts and copy counts can be matched frame by frame.

| Moment | Samples per build | 2.2 FPS | 2.3 FPS | Extra draws | Extra copies |
| --- | ---: | ---: | ---: | ---: | ---: |
| Running | 12 | 2.07 | 2.50 | 0 | 0 |
| Crash | 9 | 2.08 | 2.29 | 1 | 1 |
| Recovery | 4 | 4.07 | 3.75 | 0 | 0 |

[The touch shift](proof/mobile/touch-shift.json) passed all 60 checkpoints, delivered 193 people, saved the victory and restarted with an empty line. Post-collection JavaScript heap samples rose from 13.49 MiB to 20.35 MiB over the single stepped run. These samples cannot establish long-term memory use. [Both short routes](proof/v21/browser.json) delivered 50 each. The release passed [30 menu checks](proof/menus.json), [29 icon checks](proof/ui.json), [26 mobile checks](proof/mobile/checks.json) and [the 100-layout gallery](proof/v2/gallery.json).

## Reproduction and limits

Use the browser dependencies in the [README](README.md#browser-checks). Run in order from the repository root.

```sh
npm ci --no-audit --no-fund
npm run build
npm run signal
npm run mobile
npm run build
git diff --exit-code -- kit/mobile.pack kit/mobile-receipt.json kit/signal-receipt.json src/signal.json proof/candidate.json index.html
npm test
npm run test:calendar
npm run test:signal
npm run test:browser
npm run test:escape
python3 tests/compat.py
python3 tests/touch-shift.py
npm run test:device
python3 tests/audio.py
python3 tests/gallery.py
mkdir -p media/v23
git show dd8ba294b891dd3987b75ebb5d4492dcbc97af54:index.html > media/v23/before.html
python3 tests/signal-cost.py media/v23/before.html
python3 tests/check-mobile.py
```

The [endurance test](proof/v23/endless.json) uses only movement, jump and slide inputs on six seeded runs, each lasting 28,000 simulation ticks. The [browser check](proof/v23/signal.json) uses stepped Chromium with keyboard and touch emulation. It checks the transition, impact shader, reduced motion, restart and save boundaries. [The device benchmark](proof/v23/trace.json) advances the game in large steps to check exported reports and save isolation.

These automated checks do not measure sustained phone FPS, thermal behavior or human playability. The [2.2 paired runs](proof/v22/paired.json) and [real-time software run](proof/v22/realtime.json) are tied to the earlier revision. The current device benchmark remains accessible at [profile=shift](https://luminarylabs-publish.github.io/Skydash-A-Runners-Adventure-Across-The-City/?profile=shift).

## Published build

[Release 0320c0c](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/commit/0320c0c5405b3a2c8f248d1ed170f091b46b1172) passed [verification and publication](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/actions/runs/52047954308). The [Pages branch](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/commit/cc14c1c898d441ff86b1ef294344527d21daa477) serves the release HTML. The [HTTPS response](proof/mobile/live.json) matched SHA-256 `eaf1ac45ab56a869bb610052196da1e40f323853f0324c8f2e1842a7eb0dd861`. In touch emulation, the verified response opened the [menu](proof/v23/live-menu.jpg), started [Endless](proof/v23/live-play.jpg), recruited a runner, paused and resumed, and launched Sky Escape.
