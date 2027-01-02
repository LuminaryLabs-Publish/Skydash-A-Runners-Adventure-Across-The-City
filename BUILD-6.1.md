# Skydash 6.1 · sandbox

## Play

Open the assembled index.html in a WebGL 2 browser. Select Play or Continue on the center roof. The city uses one route from Level 1 through Level 60. The 20 circuit challenges still change every 500 m. Endless, the timed shift and rush routes retain separate rules. Turn off Circuit in Settings → Access to begin a new attempt on classic geometry.

- Move with WASD or the stick. Jump with Space. Tap C to slide, spin in the air, then tap again just before landing. Press Q or 1–5 for a power and E to use it.
- Green arches bank followers. Press B for a water break, power refill, checkpoint retry or save. Normal play requires no stop.
- Use the bright edge stripes to judge gaps. Board moving decks near their low point, then jump again. A gold branch offers extra recruits or points. Red means jump, violet means slide. The dark section keeps its deck outline even when its running lights switch off.
- City and Endless carry momentum through all 20 sections. Each full lap increases the pace and tightens the crossings up to four times. A suspended classic trip authored before 6.1 retains its geometry through the current ward when continuing into the new circuit. A trip explicitly started in classic mode stays classic.
- Save data belongs to the browser origin. An offline copy cannot read an existing Pages save directly.

## Lane closures

With Circuit enabled, each 680 m section has two or three diversions. A red X closes a lane. The cyan opening is 4.5 m wide. A cue appears 29 m ahead and changes on the wide landing. A blocked runner can sidestep without restarting. Active saves from the previous release retain the current level until the next entrance. Classic layouts and timed modes use their original rules.

The Circuit producer owns spacing, window selection, opening dimensions and warning distance. The existing roof generator selects eligible landings from the route seed and section index. The seed travels with the v4 checkpoint and suspension. Rendering, contact, the HUD and follower spacing all read the same closure. The two outer roofs get a walkable return at the barrier.

After assembling the game, run these checks in a disposable copy. The upgrade test takes a second assembled checkout at commit 80050df.

```sh
node tests/lanes/clearance.mjs
node tests/lanes/upgrade.mjs ../linear
node tests/lanes/fixtures.mjs
PYTHONPATH=tests python3 tests/lanes/browser.py
REPLAY_LANES=1 node tests/61/replay.mjs
```

The current campaign and closure evidence lives under `proof/lanes`. The earlier linear campaign records stay in `proof/linear`. The public launch picks a fresh seed for a new route, while the automated driver accepts `LANE_SEED` for repeatable runs.

## Linear campaign

The existing through route visits all six stops in a borough before crossing to the next one. A public city run sets the linear flag. The atlas tools can still generate individual legacy layouts for comparison. Side paths within each level remain playable. The last crossing records a completed city run and moves into Level 1 without stopping.

The v4 save retains its settlement data and full suspension. Its optional checkpoint holds the last safe pad, ward, kit, distance, crossings and completed loops. After a fall the suspension is retired while the checkpoint stays. Retries spawn on a fixed landing using the same platform support as the simulation. An old suspension keeps its distance and layout. Without a suspension or valid checkpoint, the last newly visited ward supplies the start. Older saves without history start at Level 1.

Opening one shelter in each ward is a separate goal. Only residents who reach the shelter count. Services and bonuses use the existing Rescue profile. No route selector or transfer menu is required.

## Startup

The wordless runner uses Blaze’s authored rig before the archive arrives. A local animation worker draws the scene while another worker decodes the packs. The importer builds geometry in small batches and yields between them. After both WebGL surfaces have drawn the first frame the runner fades out. Reduced motion uses a still frame. Browsers blocking workers use the same canvas and a cooperative decoder. Fonts, packs and worker code are embedded.

## Sandbox checks

From an assembled checkout, install dependencies with `npm ci`. Use `node tests/61/verify.mjs` for receipt verification. To capture new evidence in a disposable checkout, install Python Playwright and Pillow, point CHROMIUM to a WebGL 2 Chromium binary and run the following commands.

```sh
export PYTHONPATH=tests PYTHONDONTWRITEBYTECODE=1
export CAPTURE="$(mktemp -d)"
npm run build
node tests/linear/campaign.mjs
node tests/goal/city.mjs
node tests/goal/continuity.mjs
node tests/goal/bonuses.mjs
python3 tests/linear/loading.py
python3 tests/goal/ui.py
python3 tests/61/interaction.py index.html linear
```

For the migration test run `node tests/linear/migrate.mjs ../published` with the original standalone 6.1 city release and its source and dependencies in the sibling published directory. It compares every ward in both layouts using saves created by that release.

The campaign trace drives the unmodified simulation with normal inputs. It checks all entries and shelter pads in both layouts, then tests a real failure, recovery and v4 conversion. The browser tests use the assembled HTML. The boot test pauses the local HTTP response before the asset payload to isolate the first frames. Other tests use a controlled clock for reproducible keyboard and touch input. Keep historical results in proof/v61 and proof/goal separate from the current proof/linear directory.

## Edit

The existing Skydash producer composes Circuit.nexus through the pinned Engine factory service. Its ordered steps reference 20 independent section producers under kit/circuit. Each includes a palette, instructions, 15 challenge choices sampled by distance, tuning and the exit into the next section. The last challenge and the next section's first challenge must match. The factory compiles everything into the same immutable runbook as Motion, Rescue, Lens, Performance and DistrictArt. Edit the producers, then rebuild. Preserve the generated receipts.

The route distance is the sum of completed trip distance and the current position. It remains separate from the high score. At an exact 500 m boundary, the HUD and progression change without destroying the current platform. Devote the last and first 34 m to a shared palette blend. Assign a challenge to each 34 m roof by its centre, so a seam never changes support under a runner. The entry and reception pads share the original height, curve and tangent. Side paths, residents, repairs, three-way exits, save keys, ride boarding, crew replay, collision and instanced rendering use the shipped kits. The original grade map, asset library, runtime, factory pins and deployment workflow are unchanged.

## Rebuild and inspect

Use Node 24, Python 3 with Pillow, NumPy and Playwright, plus a Chromium executable with WebGL 2. Run from the game folder. A split checkout needs node assemble.mjs before the first build. The standalone HTML download already includes the model payload. The development archive keeps models.js beside index.html.

```sh
node assemble.mjs
npm ci
npm run build
node tests/61/verify.mjs
node tests/61/replay.mjs
export PYTHONPATH=tests
export CAPTURE="$(mktemp -d)"
node tests/goal/city.mjs
node tests/goal/continuity.mjs
node tests/goal/bonuses.mjs
python3 tests/goal/ui.py
node tests/61/drive.mjs
node tests/61/contracts.mjs
node tests/61/skills.mjs
node tests/61/geometry.mjs
python3 tests/61/render.py
node tests/61/gallery.mjs
python3 tests/61/gallery.py
python3 tests/61/interaction.py index.html skydash61
env -u CAPTURE TO=20060 node tests/61/drive.mjs
```

Set CHROMIUM to the desired executable. The full input test produces checkpoints outside the shipped game. Movement uses normal controls only. The built client opens each section save through Continue. A separate preview built from the same source loads checkpoints in one browser session to inspect 12 consecutive frames at each boundary. Static contact fixtures are separate from the full run. For the historical regression suites and the base atlas inspector, use a disposable copy as they regenerate reports. Read the original 6.0 build notes for the model provenance and controls.

## Compare with 6.0

Use a second copy of the 6.0 release at ca92cab7850563015ffda0e59fd31f5db4364886. Run node assemble.mjs and npm ci in that copy first. Replace ../six in these commands with its path. The paired test compares the first jump with matching camera buffer dimensions, position, crew size and simulation time. Its software rendering times include a synchronous pixel read.

```sh
node tests/61/compat.mjs ../six
PAIR_FILE=proof/v61/paired.json python3 tests/60/paired.py ../six/index.html index.html
PAIR_FILE=proof/v61/reverse.json python3 tests/60/paired.py index.html ../six/index.html
```

The original layout tests use the classic course explicitly. In a disposable build, run bash tests/60/check.sh for the 19 regression checks. In a second disposable build, run npm run kit -- pilot followed by npm run kit -- expand for the original atlas and route verifier. The pilot temporarily replaces that copy's atlas with one ward. The expansion regenerates all 60 and runs the verifier. Keep the production source separate.

The input tapes in proof/v61 drive 10,060 m without a restart. Replay alternates seven render intervals and checks each section crossing, final position, residents, points and movement statistics. The longer 20,060 m traces cover the shared ward and section boundary at 17 km. The classic compatibility fixtures compare all 60 old save slots and use a separate constructed end-of-ward position to check migration. Physical device performance needs a hardware run.

## Archived evidence for the previous city update

Run `node tests/61/verify.mjs` to verify the current campaign and its archived predecessor. The city test uses the original 6.1 keyboard controller at 60 Hz. It records real pending and completed admissions, follows every straight fork, crosses into the next ward after completion, falls and restarts. The continuity test resumes a group between admissions, checks repeated deliveries and reads a completed city without announcement fields. The browser test uses the recorded approach to ward 60 only after testing a fresh first delivery. Keep CAPTURE set to the same temporary directory for these steps.

The current results are under `proof/goal`. The original circuit release comparisons, galleries and timings remain under `proof/v61`. They describe that earlier candidate. Run regenerating tests in a disposable copy. A software browser test cannot establish performance on a physical device or whether a new player understands the game without coaching.
