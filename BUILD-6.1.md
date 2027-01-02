# Skydash 6.1 · sandbox

## Play

Open index.html in a WebGL 2 browser. Pick Living City for permanent settlements or Endless for a single continuous attempt. New runs use a 10 km circuit by default. Turn off **Settings → Access → 10 km circuit** before starting for the original routes. Timed, Daily and Sky Escape keep their existing courses. The HUD shows the remaining distance to the next section, with a preview in the final 34 m. The 680 m City exit and service gates still use their original addresses.

- Move with WASD or the stick. Jump with Space. Tap C to slide, spin in the air, then tap again just before landing. Press Q or 1–5 for a power and E to use it.
- Green arches bank followers. Press B in Living City for an optional water break, route planning, refill and save. Normal play requires no stop.
- Use the bright edge stripes to judge gaps. Board moving decks near their low point, then jump again. A gold branch offers extra recruits or points. Red means jump, violet means slide. The dark section keeps its deck outline even when its running lights switch off.
- City and Endless carry momentum through all 20 sections. Each full lap increases the pace and tightens the crossings up to four times. A suspended classic trip authored before 6.1 retains its geometry through the current ward when continuing into the new circuit. A trip explicitly started in classic mode stays classic.
- Save data belongs to the browser origin. An offline copy cannot read an existing Pages save directly.

## Living City goal

The objective is one occupied shelter in each of the 60 wards. A visit unlocks a starting point. A person following the player or still walking inside is pending. The first permanent admission lights the matching window in the planner. Further deliveries can restore services and increase the resident count. Water breaks, bonus goals, a 10 km lap and full city completion all leave the route open. A fall clears the live attempt. It leaves settlements intact.

- The existing `skydash.city.v4` save holds resident identities, shelter occupancy and services. `src/city-progress.mjs` counts occupied wards from those records. It caches the count until admissions change the population and uses the real three-way exit graph for directions. The original turn controls have priority.
- `kit/Rescue.nexus` sets the four bonus targets and the duration of each message. The current settlement handler uses the existing landmark and persistence kits. Only the announcement timestamp and originating ward travel in a suspended run. Old saves need no new keys.
- The start screen, water break, results and records read the same count. At the start of a new city, a short sequence teaches recruiting, clearing the bar and delivering. Completion stays visible in the planner and records after the announcement clears.
- The game counts visited wards separately for travel unlocks. The short discovery and service bonuses are offered only while enough targets remain. A suspended run keeps its original bonus.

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

## Evidence for the city update

Use `node tests/61/verify.mjs` after assembly and dependency installation to verify the current candidate and receipts. The city test uses the original 6.1 keyboard controller at 60 Hz. It records real pending and completed admissions, follows every straight fork, crosses into the next ward after completion, falls and restarts. The continuity test resumes a group between admissions, checks repeated deliveries and reads a completed city without announcement fields. The browser test uses the recorded approach to ward 60 only after testing a fresh first delivery. Keep CAPTURE set to the same temporary directory for these steps.

The current results are under `proof/goal`. The original circuit release comparisons, galleries and timings remain under `proof/v61`. They describe that earlier candidate. Run regenerating tests in a disposable copy. A software browser test cannot establish performance on a physical device or whether a new player understands the game without coaching.
