# Skydash · Interface and materials review

This review describes [the earlier interface build](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/tree/beb702073c43875662a2c4661620bad28e0b91f8). See [mobile testing](MOBILE.md) for the current release. The earlier video receipt remains in `proof/showcase.json`.

The standalone build passed six automated five-minute shifts, 360 in-game HUD comparisons and 98 rules, browser, settings and interaction checks. The test driver used Chromium 140.0.7339.0 with software WebGL. The phone checks used emulated touch. Physical devices and human playtesting remain outside this review.

![The folded map lifts and opens a help label](proof/hover.jpg)

## What changed

The player selects a floating shoe to start or uses the four other roofs to view abilities, records, help and settings. Keyboard focus or pointer hover shows a nearby explanation. Touch previews a roof before opening it. Immediate actions in the HUD still use one tap. The menu and icons use orthographic cameras. The running camera retains perspective to make jumps easier to judge.

All 30 icons from the three child producers in [Hover.nexus](kit/Hover.nexus) reached an actual draw call. The app also drew all 200 existing course, character and equipment assets across the six shifts. The [interaction checks](proof/ui.json) cover focus, mouse, touch, the landing, reduced motion and graphics recovery.

## Full shifts on a single save

| Shift | Ability | Activations | Rescued | Score | Total XP |
| ---: | --- | ---: | ---: | ---: | ---: |
| 1 | [Air dash](proof/play-seed.json) | 30 | 229 | 81,525 | 1,360 |
| 2 | [Double jump](proof/play-1.json) | 47 | 218 | 78,295 | 2,665 |
| 3 | [Double jump](proof/play-extra.json) | 47 | 218 | 78,295 | 3,970 |
| 4 | [Slow motion](proof/play-2.json) | 30 | 172 | 61,205 | 5,016 |
| 5 | [Grapple](proof/play-3.json) | 37 | 210 | 76,225 | 6,294 |
| 6 | [Shockwave](proof/play-4.json) | 37 | 214 | 74,120 | 7,573 |

The driver sent movement and action inputs on a controlled clock. It checked the line size and rescue count every five simulation seconds. Each shift reached 18,000 active ticks. A second Double Jump shift earned XP toward the later unlocks. Reloading preserved all five abilities and the equipped Shockwave. The next shift began at 05:00 with zero rescues.

[Rules](proof/rules.json) cover collision, movement, wall poses, hazards, rewards, pausing and three frame cadences. [Browser checks](proof/browser.json) cover timer expiry, failure, restart, a lost graphics context, unavailable WebGL, a missing asset pack and denied storage. [Menu checks](proof/menus.json) cover entry, sound preview, bindings, settings persistence and five layouts from 320 × 568 to 1440 × 900.

## Material and outline evidence

![The same five objects at fixed camera distance and three impact strengths](proof/surfaces.jpg)

The [mesh inspection](proof/materials.json) verified UVs, normals, color and packed occlusion, roughness and metalness maps on 410 solid parts. Each part has a back-facing hull. A wall kick changed the live shader impulse from 0.004 to 0.594, falling to 0.084 after 218 ms. Reduced motion held all three measurements at zero.

The [controlled rendering probe](proof/surfaces.json) held each pose and camera fixed. All five samples covered more pixels at each higher impact strength. The runner covered 8.1% more pixels at wall-kick strength and 13.9% more at maximum. Building outlines react more subtly and fade at distance.

The [portable exporter](kit/export-surfaces.mjs) embeds the generated maps in separate glTF files. Blender 4.3.2 [reopened all 230](proof/portable.json) and checked their material nodes and UVs. The portable models retain their base poses. The game supplies animation, camera-relative outlines and impact timing.

## Performance and recording

The [real-time measurement](proof/perf.json) used 90 animation intervals per mode at 800 × 450 on Chromium SwiftShader. This CPU-only configuration was too slow for responsive live play. Use hardware acceleration and keep dynamic shadows off on slower devices. A physical GPU and phone still need performance testing.

| Shadow setting | Frames per second | Median frame | 95th percentile |
| --- | ---: | ---: | ---: |
| Off | 2.62 | 416.65 ms | 800.0 ms |
| On | 1.68 | 549.9 ms | 1549.8 ms |

The browser reported 9.25 MiB of JavaScript heap on the menu and 10.59 MiB after repeated restarts and garbage collection. These are two samples and exclude GPU allocations.

The [60-second recording](proof/showcase.json) shows menu selection, the rooftop entry, the first four seconds of play at normal speed, the remaining 296 seconds at 7.4×, victory and a fresh start. The capture uses 720 game and browser frames at 12 samples per second, encoded to 24 fps. The sound effects follow the same event timeline, with fewer cues in the accelerated section. The full video and stereo track decoded successfully.

## Reproducibility

A clean offline npm install and [rebuild](proof/rebuild.json) recovered all 230 GLBs from the shipped HTML and reproduced the exact bytes. Both Blender libraries reopened against the extracted GLBs. The ZIP was checked for corruption and the game inside it matches the tested HTML.

Standalone SHA-256

    ac0c11907ce1a1fb12e8b5cec1cb84bf685a9c7e5724a34d1be46d9d199d5f58

The [candidate receipt](proof/candidate.json) also identifies the runtime and both factory receipts. [Build and test instructions](README.md#build-and-test) describe how to reproduce each pass.
