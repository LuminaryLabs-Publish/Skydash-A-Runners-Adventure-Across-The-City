# Skydash 2.0

[Play the game](https://luminarylabs-publish.github.io/Skydash-A-Runners-Adventure-Across-The-City/) · [Controls](README.md#first-run) · [Build receipt](proof/candidate.json) · [Development log](spine.json)

![A runner on the right wall above Breakwater](proof/mobile/final-landscape-wall.jpg)

Deliver 60 people across five minutes. A follower reaches a moving obstacle after you do, so a clear path for the leader can still cost someone at the back. Wait for a full opening, use an ability to clear a path, or go back and rescue a stranded teammate. Jump across your own line when turning around. Rescue an entire group at a green arch.

## What changed

1. **Engine.** Verified the public [0.0.7 branch](https://github.com/LuminaryLabs-Dev/NexusEngine/tree/0.0.7) and pinned [a671e54](https://github.com/LuminaryLabs-Dev/NexusEngine/tree/a671e5427b605448f72f4fadd4411ea7d4c13abf). The 0.0.6 ref pointed at the same commit when checked. The manifest reads 0.0.5. The [five upstream checks](proof/v2/upstream.txt) exercise the actual particle API. The named refs do not establish a distinct release.
2. **Individual rescues.** Each of up to 36 followers uses a distance cursor on the leader's history. A small impact delays that runner. Survivors close gaps. An incapacitated runner waits at the impact point or a nearby stable spot. Their original pickup stays claimed. Recovery only earns the bonus once per runner per shift.
3. **Hazards.** The collision and rendering code use the same position, activation cycle and destruction time. All 19 encounter types have kit-by-kit fixtures in [the contact tests](tests/hazards.mjs).
4. **Particles.** [Particles.nexus](kit/Particles.nexus) combines nested definitions and delayed child emitters. The engine simulates 200 recipes in ten families. The compiler checked 168,761 samples before quantization and recorded 1,798 children. See the [recipe receipt](kit/effect-receipt.json) and [sample grid](proof/v2/effects.jpg). The variations share a material and a draw call.
5. **Art.** Six diffuse light bands, cool shadow tones and bright edges sit over the normal and surface maps. Six moving cloud sheets form three scalloped fog banks on each side. The play surface stays clear. Narrower distant outlines, single-pass fog rendering and packed surface samples limit GPU work. [Five samples](proof/surfaces.jpg) compare resting, kick and maximum impact thickness.
6. **Abilities.** Air dash breaks glass, double jump recovers height and slow motion slows the hazard clock while shift time continues. Grapple spans gaps. Shockwave can remove obstacles and detonate paired barrels from cover. One equipped ability uses the existing save and cooldown rules.
7. **Districts.** Twenty course patterns per district vary lane, timing, position and obstacle over the existing rooftop generator. A roof keeps the district it had when entered. [Expansion.nexus](kit/Expansion.nexus) builds [30 obstacles](renders/hazards.jpg) and [50 skyline pieces](renders/landmarks.jpg) in Blender. The complete game has 310 GLBs, including 30 interface icons. The [Blender round trip](proof/portable.json) covers 496 mapped mesh parts and 15 shared texture images.
8. **Rewards.** A perfect dodge earns 50 points, a wall chain 100, a comeback 75, destruction 100, a shortcut 200, a full train of at least three 300, paired explosions 500 and a clean district with a delivery 1,000. The original save key, threshold costs, run timer and final-minute delivery multiplier remain intact.
9. **Mobile.** Auto adapts world detail independently of the interface. Low, Medium and High cap the particle pool at 500, 1,500 and 3,000 respectively. The particle layer uses one instanced quad draw and at most one trail draw. This count excludes geometry, shadows, hazard indicators, the shockwave ring, UI and fog. Reduced motion turns off the particle stream and camera impulse.
10. **Ownership.** One Nexus scheduler runs gameplay. The pinned Engine simulation, spatial, data, particle and render APIs produce checked trajectories and ribbon geometry at build time. Three.js draws those tracks against simulation time. The separately pinned factory service in `kit/Engine` runs the Blender and course providers. The game owns contact rules, rewards, camera and renderer. The release is a self-contained WebGL 2 document.
11. **Validation.** Inspect [the deterministic runs](proof/runs.json), [contact cases](proof/v2/contact.json), [browser suite](proof/browser.json), [menu suite](proof/menus.json), [UI suite](proof/ui.json), [mobile suite](proof/mobile/checks.json) and [touch run](proof/mobile/touch-shift.json). The [review sheets](proof/v2/gallery.json) use a staged production renderer. Full shifts use the shipped HTML and controlled presentation clocks. These are automated runs and visual inspections. No human playtest or physical device performance certification was conducted.

## Read the next roof

Gold warns of a timed burst. Red marks danger. Mint indicates a quiet window. Follow the movement of the object as well as its ring.

| Obstacle | Route through | Consequence |
| --- | --- | --- |
| Red hurdle | Jump or use the wall | A low pass ends the line or strands the affected person |
| Purple beam | Slide or pass high | An upright crossing catches the runner |
| Blue crate | Keep your sprint | A slow approach blocks a vault or causes a stumble |
| Sweeper | Cross as it moves away | A late runner can be swept out |
| Cracking deck | Leave before the panel sinks | Stragglers lose footing |
| Gap | Take off from the painted edge | Missed landings scatter the train or leave someone at a stable landing |
| Shuttle | Aim for its future position | The platform can move out from under the tail |
| Bridge | Align before landing | An off-center landing misses the deck |
| Your own train | Turn wide or jump over it | A same-height reversal scatters the line |
| Electrical plates | Let the charge expire or jump | A live hit slows the leader and can strand a follower |
| Industrial fan | Steer into the crosswind or take the other lane | The leader drifts and others stumble |
| Steam | Cross after venting or clear the plume | The leader is launched and trailing runners can stumble or separate |
| Cargo | Duck or cross behind the swing | An impact shoves the leader sideways |
| Glass | Sprint through or dash | A slow crossing rebounds and leaves the panel intact |
| Drone | Change lanes after the target locks | A beam hit briefly suppresses speed |
| Rain slick | Brake early and turn gently | Reduced grip delays steering and braking |
| Rotor | Cross during the opening or jump | Contact brakes the leader and can break formation |
| Debris | Exit the marked footprint | A falling load can catch late arrivals |
| Barrels | Detonate from cover or leave the danger zone | Contact can trigger a delayed second blast |

## Automated route results

These runs deliberately reversed once to test a collision and recovery. Rescues count delivered people. A separation counts an individual leaving the line, including a crash. The player can return for that person.

| Ability | Rescued | Separations | Recovered | Score | XP |
| --- | ---: | ---: | ---: | ---: | ---: |
| Air dash | 198 | 25 | 2 | 78,145 | 1,627 |
| Double jump | 182 | 31 | 2 | 70,080 | 1,494 |
| Slow motion | 149 | 21 | 2 | 55,250 | 1,215 |
| Grapple | 176 | 34 | 3 | 69,480 | 1,408 |
| Shockwave | 188 | 26 | 2 | 73,880 | 1,550 |

The touch-only run used 347 input commands, all 60 checkpoints and a clean restart. It evacuated 198 runners. JavaScript heap after collection increased from 11.62 to 15.50 MiB across the shift. This is one short run and does not establish long-session memory stability or thermal behavior.


The six-shift browser test used a single initially empty profile. It recorded six wins and 1,075 deliveries, reached 8,788 XP, retained Shockwave after reload and started over with zero delivered. It observed all 280 in-game GLBs. A separate interface test observed all 30 icons. A [clean source rebuild](proof/rebuild.json) regenerated the atlas, runtime, course list, receipts and standalone HTML byte for byte. Run `python3 tests/release.py` to compare the saved reports with the active game.

## Rendering evidence

Each link opens a sheet of 20 authored patterns under that district's lighting.

[Breakwater](proof/v2/district-0.jpg) · [Jade Heights](proof/v2/district-1.jpg) · [Ochre Works](proof/v2/district-2.jpg) · [Violet Exchange](proof/v2/district-3.jpg) · [Night Market](proof/v2/district-4.jpg)

| Chromium SwiftShader, DPR 1 | Original FPS | First pass FPS | Corrected FPS | Original → corrected mean world draws |
| --- | ---: | ---: | ---: | ---: |
| Portrait 390 × 844 | 3.35 | 6.55 | 6.15 | 147.8 → 148.2 |
| Landscape 844 × 390 | 5.54 | 4.81 | 5.95 | 185.4 → 179.7 |

The [baseline](proof/mobile/original.json), [first pass](proof/mobile/pass1.json) and [corrected capture](proof/mobile/final.json) use the same input timeline and 32 samples per orientation. The timing includes a synchronous framebuffer read. A second art pass produced incorrect terrace shading and was rejected. The new profile gate rejects browser console errors. Software rendering is noisy. These samples cannot establish a sustained 30 or 60 FPS on a phone. Validate with a real GPU, repeated runs and a thermal soak before making a mobile FPS claim.

After capture, [a separate unstepped test](proof/perf.json) measured the world draws actually presented over 90 animation-frame intervals per setting in an 800 × 450 viewport. Adaptive graphics stepped down to a 528 × 297 world buffer. SwiftShader presented 8.04 world FPS without dynamic shadows and 4.37 with them. The corresponding browser animation callback rates were 9.28 and 4.57 Hz. This test measured a different view and workload from the orientation comparison above.

## Reproduction

Follow [the build commands](README.md#build-and-test). Run `npm run courses` after revising the encounter file. For a fresh particle bake, check out the exact Engine commit and provide its path through `NEXUS_ROOT`. Run `npm run effects`, then `npm run build` and `npm test`. Use `python3 tests/gallery.py` for the controlled contact sheets and the browser scripts for interactive behavior. The SHA-256 of this game is `175d367c016b747d5cc4982f80eeb138c39e1f185794fd68d677f2321805f1cd`. Only compare proof files bearing the same game digest. Earlier measurements and legacy contact sheets are historical.

## Published game and recordings

[Game commit](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/commit/fa29dd0089f428deb83989c109b06599ea314109) · [Release workflow](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/actions/runs/52005494276) · [Pages deployment](https://github.com/LuminaryLabs-Publish/Skydash-A-Runners-Adventure-Across-The-City/actions/runs/52005589513) · [HTTPS verification](proof/mobile/live.json)

GitHub verified the standalone game and published that exact document. The sandbox also fetched it over HTTPS and matched the entire SHA-256 digest before driving the returned bytes at the public origin in Chromium. The touch test covered the title, preview, animated entrance, recruitment, pause and resume.

![Twelve frames from the menu-to-restart showcase](proof/v2/showcase-frames.jpg)

The [60-second showcase](proof/showcase.json) goes from the menu to a restart with a sped-up middle. The [five-minute run](proof/uncut.json) contains a complete scripted Air Dash shift. The recording tools use a controlled game clock and 12 source frames per second, encoded at 24 FPS. These files do not measure device FPS. The stereo track uses the game's own synthesis functions at the replay event times. Run `python3 tests/release.py --media --live` after producing the recordings, timing report and live verification.

![Twelve decoded samples of the full shift](proof/uncut-frames.jpg)
