# Skydash 3.1 · The playable city

[Play on Pages](https://luminarylabs-publish.github.io/Skydash-A-Runners-Adventure-Across-The-City/) · [Controls](README.md) · [Spine](spine.json) · [Release digest](proof/candidate.json) · [3.0 baseline](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/tree/7af89547fd1132d3f12bfdc5771220fef481bbb6)

Choose **Endless**. Walk left across the opening bridge for a car or right for a helicopter. Turn forward, pick up the runner, then jump from the edge. Let go of movement when you land. The car will carry you. On the aircraft, aim for the **H** beside the cabin and avoid the rotors. Jump off as the deck approaches the far roof. Return across a bridge to deliver the crew through a green gate.

![Car roof](proof/v31/rides-car-carry.jpg)
![Helicopter takeoff](proof/v31/rides-heli-jump.jpg)

## What changed

1. **Engine.** [One Engine scheduler](src/sim.mjs) advances the 60 Hz simulation. The existing [Nexus Engine pin](https://github.com/LuminaryLabs-Dev/NexusEngine/tree/a671e5427b605448f72f4fadd4411ea7d4c13abf) supplies presentation, UI, animation, audio, camera and particle APIs. The public camera constraint joins the existing descriptor bundle in [compile.mjs](kit/compile.mjs). The Engine ground query checks authored plates and samples moving decks during production. Game code owns the course and contact rules. The browser keeps the existing Three.js renderer. No separate Monarch distribution was verified.
2. **Camera.** [The chase camera](src/camera.mjs) looks down the curve. Its focus eases outward as the runner leaves the middle path. Landing height, speed and roll settle independently. The eye checks clearance above the sampled surface beneath it. FOV starts at 52°, widens to 58° for a run, then to 65° after 36 fast ticks. Rewards can bring it to 70°. Recovery waits one second. Reduced motion fixes it at 54° and turns off banking. The same straight input reached the same camera pose at 30, 60 and 120 Hz.
3. **Three lanes.** [Cubic Bézier paths](src/bezier.mjs) share position and tangent at 68 m intervals. Side routes vary in separation. Steer between them at any lateral position on a bridge, roof or platform. The camera follows the crossing without selecting a lane for the player.
4. **Buildings.** [The layout](src/lanes.mjs) gives the side roofs, upper towers, balconies, sills, steps, equipment, streets and connecting bridges contact surfaces. [The renderer](src/city-view.mjs) places and scales the meshes from those records. An [outer climb](proof/v31/rides-tower-high.jpg) connects to a [second tower](proof/v31/rides-tower-across.jpg). These are the playable structures along the streamed course. Distant scenery and building interiors are outside the course.
5. **Moving surfaces.** Cars, trucks, buses, service vehicles, trains, lifts, helicopters and cargo aircraft follow repeatable paths. [Contact](src/platforms.mjs) tests a downward crossing relative to the platform, carries the runner once per tick and transfers velocity once at launch. The aircraft has a boarding deck, a spinning rotor pivot and a separate rotor danger zone.
6. **Parkour.** Side routes support jumps, timed edge catches, climbing, exterior wall runs and kicks. The grapple uses the destination surface height. The center still supports all 50 prior routes and five powers. [Keyboard replay](proof/v31/rides.json) and [touch replay](proof/v31/touch-city.json) tested both opening vehicles, including departure. [Upper routes](proof/v31/parkour.json) cover the original 250 route and ability pairs.
7. **Followers.** [Recorded motion](src/history.mjs) includes the deck and local coordinates. Once aboard, followers keep a local position during the ride. Up to four can follow on a single deck. A late arrival can miss the ride and wait near the approach for rescue. The automated boarding runs took one follower on each vehicle. Capacity and missed rides have separate simulation tests.
8. **Visual clarity.** Ordinary first impacts keep the center clear. A cooldown limits overlapping hits. The final signal collapse remains a deliberate end cue. Reduced motion bypasses the effect. The [WebGL comparison](proof/v31/clarity.json) sampled the first impact at 768 × 432. Of the 104,060 pixels inside the middle 56% of both dimensions, 80,716 changed in 3.0 and zero changed in 3.1. Differences of one channel level or less were ignored. The edge treatment still changed 132,482 pixels outside that area.
9. **Factory production.** [Playable.nexus](kit/Playable.nexus) composes five producer groups and ten model families. [Blender source](kit/Skydash-Playable.blend) and [the catalog](proof/playable-catalog.json) cover the 300 additions. The original 470 remain available. [Staged browser views](proof/v31/playable-gallery.json) observed all additions in draw calls across generated sites. These views are automated coverage checks.
10. **District progression.** A district spans twenty 34 m segments. At 680 m the next district changes the challenge and audio. Earlier lanes remain accessible within the streaming window. [One keyboard replay](proof/v31/browser-city.json) reached 684 m with 60 rescued. [64 center-route runs](proof/v31/soak.json) reached 328,191 m combined with at most three districts resident. The timed shift, Sky Escape and daily modes retain their established routes.
11. **Release validation.** [The release checker](tests/release.py) compares the HTML hash, Engine and asset receipts, simulation results and browser evidence. [The workflow](.github/workflows/deploy.yml) verifies the game before publishing the standalone HTML and comparing public bytes. All browser tests are automated. Physical phone performance and human impressions require separate measurements.

### First impact before and after

![3.0 impact](proof/v31/glitch-baseline.jpg)
![3.1 impact](proof/v31/glitch-candidate.jpg)

### Model families

| Producer | Family sizes | Example |
| --- | --- | --- |
| [Traffic](kit/Traffic.nexus) | 35 road vehicles and 20 railcars | [Motors](renders/motors.jpg) |
| [Aviation](kit/Aviation.nexus) | 15 aircraft and 20 lifts | [Aircraft](renders/aircraft.jpg) |
| [Building](kit/Building.nexus) | 70 blocks and 35 landings | [Blocks](renders/blocks.jpg) |
| [Lanes](kit/Lanes.nexus) | 40 roadbeds and 20 links | [Roads](renders/roadbeds.jpg) |
| [Traversal](kit/Traversal.nexus) | 25 fixtures and 20 beacons | [Fixtures](renders/fixtures.jpg) |

![Staged transport gallery](proof/v31/playable-2.jpg)

### Reproduce the city checks

Use Node 24 and the repository dependencies. For the Python browser tests, set `CHROMIUM` to a Chromium executable with WebGL 2. Use Python with Playwright and Pillow. The [factory procedure](README.md#asset-production) covers Blender and the Engine checkout. A normal source build unpacks the verified GLBs from the committed standalone.

```sh
npm ci
npm run build
npm test
npm run test:calendar
node tests/endless.mjs --soak
python3 tests/district.py city
python3 tests/city.py
python3 tests/boarding.py
python3 tests/touch-city.py
python3 tests/city-gallery.py
python3 tests/playable-gallery.py
git show 7af89547fd1132d3f12bfdc5771220fef481bbb6:index.html > ../baseline31.html
python3 tests/clarity.py ../baseline31.html
python3 tests/paired.py ../baseline31.html --v31
python3 tests/paired.py ../baseline31.html --v31 --city
python3 tests/profile.py final31
python3 tests/check-mobile.py
python3 tests/release.py
```

The final two checks also require the full committed browser, materials, mobile, audio, timed run and clean rebuild evidence. To refresh the long tests, run `python3 tests/record.py verify --compact`, `python3 tests/touch-shift.py`, `python3 tests/realtime.py` and `python3 tests/trace.py`. Use `python3 tests/rebuild.py` with the source staged in Git and `NEXUS_ROOT` pointing at the pinned checkout. The clean rebuild uses the offline npm cache.

## Validation results

The accepted standalone is 11,286,518 bytes with SHA-256 `ae77bec21ddf2d2527625990a17188a6199fd1daa2f884e63636501be7ead896`. Browser checks use this HTML. The [clean build](proof/rebuild.json) recovered 770 models from the embedded archive, rebuilt the pinned runtime and 200 effect presets, then matched 14 outputs byte for byte. The [portable check](proof/portable.json) reopened the 770 shaded GLBs in Blender 4.3.2 and found all 971 mapped mesh parts.

[Matched Endless measurements](proof/v31/city/paired.json) and [timed measurements](proof/v31/paired.json) alternate each input between 3.0 and 3.1. Each orientation samples 32 world submissions at DPR 1 with sound disabled. Times include a synchronous WebGL readback. These short runs use Chromium on the sandbox CPU with SwiftShader. They do not measure an Android or iPhone GPU.

| Mode | Viewport | FPS 3.0 → 3.1 | Triangles 3.0 → 3.1 | Draw calls 3.0 → 3.1 |
| --- | --- | --- | --- | --- |
| Endless | 390 × 844 | 11.31 → 11.82 | 58,107 → 48,585 | 93.5 → 98.9 |
| Endless | 844 × 390 | 12.21 → 14.67 | 74,640 → 63,701 | 115.6 → 125.0 |
| Shift | 390 × 844 | 11.92 → 11.92 | 53,326 → 51,112 | 88.7 → 90.2 |
| Shift | 844 × 390 | 10.26 → 11.51 | 71,022 → 71,417 | 106.0 → 105.4 |

Compare the [original camera](proof/v31/city/a-landscape-wall.png) and [updated camera](proof/v31/city/b-landscape-wall.png). Framing and city geometry changed. The [simulation-only median](proof/v31/logic.json) increased from 46.15 to 51.29 microseconds per tick on the five-minute route. The [unstepped five-minute test](proof/v31/realtime.json) ran alongside other validation jobs. It finished with 193 rescued and 3.01 software-rendered world frames per second. The sandbox load and measurement methods differ between tests.

- All [366 daily courses](proof/v21/calendar.json) passed. Six full keyboard shifts covered all abilities and reload. The [touch shift](proof/mobile/touch-shift.json) checked 60 checkpoints, victory, persistence and restart.
- [City contacts](proof/v31/playable.json) cover 1,800 curve joins, 31,200 static surfaces and 3,600 moving platforms. The [Engine ground checks](kit/terrain-receipt.json) include 784 central probes and 3,800 probes of individual city surfaces. The long routes follow the central path. They do not exhaust all possible jumps and shortcuts.
- The test suite also covers [40 menu focus layouts](proof/v31/wedge.json), [the impact shader and restart](proof/v31/signal.json), [mobile controls](proof/mobile/checks.json), [fallback rendering](proof/v21/fallback.json), [sound](proof/audio.json) and [blocked playback](proof/v31/browser-city.json).
- The first model batch contained duplicate pairs. The accepted catalog passed the uniqueness check. The first portable export failed to decode a texture. The exporter now writes the correct PNG signature and standard WebGL buffer targets. The entire library was then regenerated and reopened.

## Publication

The [source commit](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/commit/7539b6b52617d8b18b500134e1011c0ca52c7920) passed [Deploy Skydash](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/actions/runs/52142799061). The [Pages commit](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/commit/24a3ba314cbb486435566372e7cd7744dbf35dd1) serves the tested HTML. The [HTTPS check](proof/mobile/live.json) confirmed a byte match and exercised the [title](proof/v31/live-menu.jpg), [touch play](proof/v31/live-play.jpg), recruiting, pause, resume and the 60-second mode in Chromium.
