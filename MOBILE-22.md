# Skydash 2.2 mobile rendering

These measurements belong to [the 2.2 release](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/tree/dd8ba294b891dd3987b75ebb5d4492dcbc97af54). Use that revision for the paired reproduction below. The public game link follows the latest deployment. See [2.3](SIGNAL-23.md) for current gameplay checks.

[Play](https://luminarylabs-publish.github.io/Skydash-A-Runners-Adventure-Across-The-City/) · [Five-minute device benchmark](https://luminarylabs-publish.github.io/Skydash-A-Runners-Adventure-Across-The-City/?profile=shift) · [Measure a manual run](https://luminarylabs-publish.github.io/Skydash-A-Runners-Adventure-Across-The-City/?profile=1)

The frame target is 16.67 ms. Auto, Medium and High aim for 60 world draws per second. Selecting Low keeps the 30 FPS battery-saving cap. These are targets. Physical Android and iPhone frame rates and temperatures remain unmeasured.

## What changed

1. **Measurement.** [Paired results](proof/v22/paired.json) compare the same route, input times and buffer sizes. [Pass census](proof/v22/before-census.json) separates scene submission, readback and experimental pass omissions. The production renderer retains every effect. Timings in the census are noisy and include driver stalls.
2. **Geometry.** [Three Nexus producers](kit/Mobile.nexus) processed all 310 GLBs, covering 496 mesh parts. The [receipt](kit/mobile-receipt.json) ties the compressed data to all input models, the recipes and the pinned factory host. The original vertex and texture data stay in place. The renderer uses conservative camera-facing index sets for opaque surfaces and retains full indices for shadow draws. A bounded cache falls back to the original geometry. Repeated buildings, service equipment and followers continue to use shared draw batches where supported. The hero retains the articulated Blender model.
3. **Rendering.** Coincident outline vertices share the same position and hull normal. Ink entirely beyond its existing fade distance is skipped. One mask lookup supplies occlusion, roughness and metalness on the full material. A cached palette gives the rolling fog the same discrete colors. The six lighting bands, normal maps, articulated characters and near-detail shading remain. The city instance stream drops off-frustum objects. The particle system reuses 196 burst descriptors and retains its existing 500, 1,500 and 3,000 particle budgets.
4. **Gameplay.** A rolling 850-entry history feeds follower animation, independent collision and the trail. Collision workspaces, supports and rooftop props are reused. The HUD skips redundant full-canvas painting. Pacing carries the fractional interval on 90, 120 and 144 Hz displays. The simulation still uses a single Nexus Engine 0.0.7 scheduler at 60 simulation ticks per second.
5. **Quality.** Eight view directions check every original triangle against the geometric normal, including a mirrored transform. The test checks all reused ink inputs and verifies shadow bypass. [Geometry verification](proof/v22/geometry.json) and the paired captures below cover complementary failure modes.
6. **Verification.** The automated benchmark replays the same 342 input changes using the regular game loop. The expected result is 193 rescues, one crash and a win. Progress in this mode stays in memory. A normal manual game still saves progress.

## Paired performance and renders

| View | Software FPS | Median frame time | p95 time | Calls per frame | Triangles per frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| 390 × 844 | 0.46 → 0.51 | 1,806 → 2,000 ms | 4,821 → 3,577 ms | 129.0 → 110.6 | 72,406 → 48,613 |
| 844 × 390 | 0.92 → 1.08 | 824 → 859 ms | 2,477 → 1,954 ms | 112.1 → 101.9 | 88,564 → 65,499 |

The median frame became slower in both cases. Average throughput and the 95th percentile improved. CPU load varied across the run, including other validation during some frames. The repeatable reductions in geometry and calls are stronger evidence than a single FPS comparison. [Isolated logic test](proof/v22/logic.json) measured 36.80 → 33.28 μs of CPU per simulation tick across six paired shifts after a warmup.

Each pair uses two touch-capable Chromium pages with the same presentation clock. The old and new builds alternate which page draws first. Each measured frame includes a synchronous one-pixel WebGL readback. Sound is off for both. A frame is counted only when the world draw counter increments. The results describe a shared CPU running SwiftShader at DPR 1. They do not estimate phone performance. The initial unpaired trials varied sharply with sandbox load.

| Captured pose | Before | After |
| --- | --- | --- |
| Portrait wall run | ![Before portrait](proof/v22/a-portrait-wall.png) | ![After portrait](proof/v22/b-portrait-wall.png) |
| Landscape wall run | ![Before landscape](proof/v22/a-landscape-wall.png) | ![After landscape](proof/v22/b-landscape-wall.png) |

Lossless PNG comparisons found pixel-identical opening frames and portrait wall run. The title differed by at most one level per 8-bit color channel. The landscape wall run differed at three pixels on one diagonal edge. The comparison did not identify missing silhouettes. The test covered five paired views, with a separate 2,325,280-triangle inspection of camera-facing surfaces.

## Physical validation

Open the benchmark link on the target device. Tap **Start 5 min benchmark** once and leave the page visible through the result. Tap **Save JSON** at the bottom. Repeat in each orientation on Android Chrome and iPhone Safari at normal operating temperature. Record the model, OS, browser, display refresh rate and power mode separately. A second consecutive run helps detect declining throughput. Use Android system tracing or Xcode Instruments for independent thermal measurements. The web profile does not infer temperature.

The report measures intervals between game submissions using animation-frame timestamps. It includes draw calls, triangles, world resolution, detail tiers, CPU work, optional asynchronous WebGL timer samples and the JS heap when exposed. Null values indicate unavailable measurements. Browser timestamps do not prove display scan-out. Compare the p95 and p99 intervals as well as the average. A 90 Hz screen may show alternating 11 and 22 ms intervals. Tests that advance the game clock in large steps verify functionality only.

```sh
python3 tests/device-report.py android.json iphone.json
```

The analysis command flags averages below 59.5 FPS or any minute below 59 FPS. It checks the route outcome and duration. The underlying files and hardware observation are required to assess a device. No performance telemetry is uploaded by the game.

## Reproduction

Use Node 24, the committed lockfile and the browser prerequisites in [README](README.md#browser-checks). The build restores the model archive on a new checkout. After editing a model, regenerate its normal factory receipt and the mobile pack before rebuilding.

```sh
npm ci --no-audit --no-fund
npm run build
npm run mobile
npm run build
npm test
npm run test:calendar
mkdir -p media/v22
git show 778850cca0f88d8365a2c0329138b6bef6494972:index.html > media/v22/before.html
mkdir -p media/v22/reference
git archive 778850cca0f88d8365a2c0329138b6bef6494972 src proof/candidate.json | tar -x -C media/v22/reference
node --expose-gc tests/logic-cost.mjs media/v22/reference
python3 tests/census.py before media/v22/before.html
python3 tests/paired.py media/v22/before.html
npm run test:device
python3 tests/realtime.py
python3 tests/census.py final
npm run test:browser
python3 tests/touch-shift.py
python3 tests/compat.py
npm run test:escape
python3 tests/audio.py
python3 tests/gallery.py
python3 tests/check-mobile.py
```

## Release checks

[Five real minutes in the sandbox](proof/v22/realtime.json) finished with 193 rescues, 76,000 points and one crash. The 691 measured intervals covered 299.59 seconds, averaging 2.31 FPS with a 1,549.9 ms p95 on the CPU browser. This run uses browser animation frames without forced readbacks. [Result](proof/v22/result.jpg) · [First minute](proof/v22/shift-1.jpg) · [Last minute](proof/v22/shift-5.jpg) · [Final pass census](proof/v22/final-census.json). Neither the GPU timer returned by SwiftShader nor the browser heap estimate measures phone hardware or thermals.

The clean build matched the standalone file. Automated tests covered five loadouts, 366 daily seeds, both timer-query paths, save isolation, touch victory and restart, fault recovery, menus, controls, materials, audio and the asset gallery. Hardware testing and human playtesting remain open.
