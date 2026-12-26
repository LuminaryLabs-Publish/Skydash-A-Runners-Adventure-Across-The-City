# Skydash mobile baseline

For the current hazard expansion, see [the new performance comparison and touch run](UPGRADE.md#rendering-evidence). This older report covers the earlier mobile release.

[Play Skydash](https://luminarylabs-publish.github.io/Skydash-A-Runners-Adventure-Across-The-City/) · [Controls and build instructions](README.md) · [Workflow runs](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/actions/workflows/deploy.yml)

The tested web build starts with SHA-256 `8b335e1c4a4d`. The [historical receipt](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/blob/ab14768230aff733bf4b68985b37382f31e59a94/proof/candidate.json) has the full digest. The comparison build comes from [beb7020](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/tree/beb702073c43875662a2c4661620bad28e0b91f8).

## 1. Rendering cost

The original Blender recipes now supply a second representation for 20 jointed runners. The renderer can draw 1,174 colored pieces in shared batches when their bevels become small on screen. It retains the lead runner and equipment, pools followers and recruits, batches supports and particles, checks the camera bounds and limits dust to 96 pieces. Gameplay keeps the same 60 Hz simulation and existing Nexus scheduler.

These are software WebGL measurements on Chromium 140 using SwiftShader. The phone sizes are emulated. The table gives the median across three 32-frame trials per build and orientation. Each trial replays the same route at full buffer size and includes synchronous pixel readback.

| View | Original FPS | Mobile FPS | Draw calls per frame | Triangles per frame |
| --- | ---: | ---: | ---: | ---: |
| Portrait 390 × 844 | 3.97 | 8.94 | 342.7 → 147.8 | 115,549 → 67,190 |
| Landscape 844 × 390 | 3.29 | 5.98 | 359.3 → 185.4 | 127,289 → 90,596 |

The first landscape trial regressed from 4.17 to 3.60 FPS. Repetitions varied widely on this shared CPU. The lower draw and geometry counts repeated in every trial. [All six profiles and measured color differences](proof/mobile/comparison.json) include the timing spread. Each trial matched the original clock and follower count at every sample.

## 2. Visual comparison and pacing

| Same wall run | Original | Mobile |
| --- | --- | --- |
| Portrait | ![Original portrait](proof/mobile/before-portrait-wall.jpg) | ![Updated portrait](proof/mobile/after-portrait-wall.jpg) |
| Landscape | ![Original landscape](proof/mobile/before-landscape-wall.jpg) | ![Updated landscape](proof/mobile/after-landscape-wall.jpg) |

The original PBR textures, normal maps, packed occlusion, roughness and metalness maps remain available. The middle distance uses compact shading. Far geometry uses vertex lighting. The inverted hull shader supports jointed pieces and impact pulses. The HUD has its own buffer up to 2× pixel density. In the two full-size images, mean absolute RGB differences were 3.76 and 4.07 on a 255-point scale. Controls moved, lighting differs and the images are JPEG captures. This is a frame comparison, not a perceptual equivalence score.

| Graphics setting | World target | Behavior |
| --- | ---: | --- |
| Auto | 60 or 30 FPS | Responds to measured frame intervals. Steps down after two slow windows and recovers after six healthy windows. |
| Low | 30 FPS | Starts at up to 83% render scale, with fewer particles. |
| Medium | 60 FPS | Keeps medium geometry detail and can adapt the world buffer. |
| High | 60 FPS | Fixed at the chosen scale. Original character geometry and materials. Enables shadows, which can be toggled independently. |

In Auto the 3D buffer can drop to 66% of the starting 1× dimensions under sustained load, or lower if the user sets a lower ceiling. This can soften the world. The timer and touch controls remain sharp. Choose **High** for fixed resolution. These rates are pacing goals. The sandbox stayed below them.

A separate 90-interval test held forward with the browser's real animation clock at 800 × 450. The original game drew every interval. The new counter separates world draws from animation callbacks.

| Shadows | Original FPS | New world FPS | New callback FPS | Final world buffer |
| --- | ---: | ---: | ---: | --- |
| Off | 3.55 | 9.26 | 10.82 | 528 × 297 |
| On | 2.50 | 5.43 | 5.96 | 528 × 297 |

[Original live test](proof/mobile/before-live.json) · [Mobile live test](proof/mobile/after-live.json) · [Adaptive frame](proof/mobile/adaptive.jpg) · [Outline coverage](proof/surfaces.json)

## 3. Input and mobile layout

The stick can steer throughout a jump, slide or skill activation. On the open course, swipe up to jump or kick, or swipe down to slide. Touching a menu roof once previews it. Touch again to open it. The pause control, stick and buttons respect simulated cutouts. Pointer cancellation, orientation changes and page exits release steering.

[26 mobile checks](proof/mobile/checks.json) covered two-finger input, rotation, screen cutouts, page hiding, changing presets, reset, reload, a high-density display and five layouts from 320 × 568 to 1024 × 768. Each gameplay touch target was at least 44 CSS pixels across. [Two-thumb jump](proof/mobile/controls.jpg)

## 4. End-to-end verification

| Run | Rescues | Cumulative XP |
| --- | ---: | ---: |
| [Air Dash](proof/play-seed.json) | 229 | 1,360 |
| [Double Jump](proof/play-1.json) | 218 | 2,665 |
| [Double Jump repeat](proof/play-extra.json) | 218 | 3,970 |
| [Slow Motion](proof/play-2.json) | 172 | 5,016 |
| [Grapple](proof/play-3.json) | 210 | 6,294 |
| [Shockwave](proof/play-4.json) | 214 | 7,573 |

The six landscape runs used keyboard events at 640 × 360 with touch enabled. They checked 360 timer positions on one save, 200 course asset IDs, all five powers, a reload and a clean restart. A separate [portrait run](proof/mobile/touch-shift.json) used 303 touch commands at 360 × 640 from the menu to victory and restart. It matched all 60 rescue and follower checkpoints, saved 1,360 XP and unlocked Double Jump. Its JavaScript heap after forced collection was 10.06 MiB at the start, 14.12 MiB at two minutes and 14.65 MiB at the end. This excludes graphics memory. All seven runs used a controlled clock.

| Minute two | Minute three | Victory |
| --- | --- | --- |
| ![Ochre Works](proof/mobile/touch-120.jpg) | ![Violet Exchange](proof/mobile/touch-180.jpg) | ![Results](proof/mobile/touch-300.jpg) |

- [15 rules](proof/rules.json), [24 browser checks](proof/browser.json), [30 menu checks](proof/menus.json) and [29 interaction checks](proof/ui.json) cover movement, all icons, loss, restart, saves, reduced motion and graphics or storage failures.
- [Blender](proof/portable.json) reopened 230 models with 410 mapped parts. [Material checks](proof/materials.json) verified the embedded models. [Audio probes](proof/audio.json) checked stereo effects, including 771 cue onsets on the complete Air Dash route.
- [An offline rebuild](proof/rebuild.json) recovered all 230 GLBs, reproduced the Blender runner data, and matched the HTML and build receipt byte for byte.

These are automated tests and screenshot inspections. Physical iOS and Android frame rates, sustained heat, battery drain, full-device memory, speaker output and human playtesting remain unverified.

### Reproduce

Run the setup in [README](README.md) and set CHROMIUM to a WebGL-capable Chromium executable. The original HTML can be supplied from the baseline commit. Run the performance measurements one at a time with other browsers closed.

```sh
mkdir -p media proof/mobile
git show beb702073c43875662a2c4661620bad28e0b91f8:index.html > media/original.html
python3 tests/profile.py before media/original.html
python3 tests/profile.py after
python3 tests/profile.py after2
python3 tests/profile.py before2 media/original.html
python3 tests/profile.py before3 media/original.html
python3 tests/profile.py after3
python3 tests/compare.py
npm run test:perf
npm run test:browser
python3 tests/record.py verify
python3 tests/touch-shift.py
python3 tests/audio.py
```

The publish job copies the checked-in HTML after a byte-for-byte rebuild and updates the dedicated `gh-pages` source. The GitHub Pages environment accepts that branch. The workflow requests a native build and checks the public URL against the verified bytes. See [Actions](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/actions/workflows/deploy.yml) for the live service status.

### Live deployment check

[GitHub Pages published the game](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/actions/runs/51962611252) from the dedicated branch after the initial direct deployment from main encountered the Pages source policy. The public HTTPS response was 4,290,389 bytes and matched the tested SHA-256. The sandbox browser did not trust the proxy certificate, so the [live check](tests/live.py) used the system HTTPS trust store and passed the verified response to Chromium at the live origin. Touch preview, start, arrival, recruitment, pause and resume passed. [Live response and smoke test](proof/mobile/live.json).
