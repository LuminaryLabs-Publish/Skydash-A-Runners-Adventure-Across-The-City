# Skydash 6.0

This archive contains the separate performance build. Start with [BUILD-6.0-Performance.md](BUILD-6.0-Performance.md) for current measurements, limits and verification. The original 6.0 profile and pass history are preserved below.

This sandbox build continues the 5.3 city. Open `game/index.html` in a WebGL 2 browser, choose Living City, select a start and press Start Run. A run continues from one 680 m ward into the next. Press W or move the stick forward. Jump the red barrier, lead your crew through the green arch and pick a route. Gold stairs can save a fall. The street ends the run. Residents and repairs persist.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Steer or reverse | WASD or arrows | Stick |
| Jump, kick away from a wall | Space | Jump or swipe up |
| Slide under purple | C or Shift | Slide or swipe down |
| Trick | Press slide in the air. Steer left for Reverse, straight for Air spin or right for Corkscrew. | Steer and tap Slide |
| Land | Press slide again as you descend within 1.9 m. The last five tick intervals earn Perfect. | Tap Slide before impact |
| Equip | Q or 1 through 5 | Open the top-left button |
| Use power | E | Skill |
| Water break | B in City, P or Escape | Pause |

Custom bindings take priority. City and Endless offer all five powers. Timed unlocks still depend on earned XP. A swap respects the current cooldown. A successful delivery banks one optional refill. Use it at a break once the active move has ended. A planned turn applies to the next exit once. Steer restores normal left, straight or right selection. Restored station and flight transfers have separate requirements.

The save format stays at v4. Earlier suspended layouts continue until the next ward. Saves belong to the browser and site origin. Opening an offline copy does not import the published site's storage. Keep the original profile and origin when evaluating an upgrade.

## Build from the source archive

Keep the sibling check directory. It contains nine model verification records. Run commands in the game directory with Node 22.12+ and npm. The reference build used Node 24.24.0. The embedded archive in index.html restores the 2,670 source GLBs on the first build. Keep the HTML until that step finishes.

```sh
npm ci
npm run build
```

For a hosted build run `python3 nfstage.py index.html dist`. Serve the entire dist directory at one origin. Nothing in this build process deploys the game.

## Ownership

| Input | Authoring responsibility | Runtime |
|---|---|---|
| Skydash.nexus | Composes the five producers through the pinned factory service | The build compiles one immutable runbook. |
| Motion.nexus | Movement rates, spin values, grace periods, landing grades, crew spacing | JavaScript resolves contact, movement, input and scoring at 60 Hz. |
| Rescue.nexus | Abilities, service priorities, recommendations, delivery timing, recovery | Existing city, follower and save handlers hold live state. |
| Lens.nexus | FOV bounds, response, bank, clipping margin and visibility feather | The chase camera and per-chord visibility use interpolated motion. |
| Performance.nexus | Pose, effect, HUD and sound cue data | The existing presentation, animation, audio and UI kits consume descriptors. |
| DistrictArt.nexus | Ten borough palettes, materials, silhouettes, route colors and sparks | The existing instanced renderer draws buildings, moving vehicles, effects and lighting. |

Edit authored values under kit. Rebuild to regenerate src/runbook.json and kit/runbook-receipt.json. Never hand-edit the generated atlas. The 53 layout identifier remains intentional. The client version, layout identifier, save version and pinned Nexus versions have independent meanings.

## Checks

Use Python 3 with NumPy, Pillow and Playwright, a Chromium binary with WebGL 2, and FFmpeg for preview export. Set CHROMIUM to the executable if it is not on PATH.

```sh
export PYTHONPATH=tests
python3 tests/60/parity.py
bash tests/60/check.sh
python3 tests/60/loader.py
python3 tests/60/interaction.py
bash tests/60/web.sh
```

The full city workflow writes a temporary one-ward game in its working copy. Run it on a disposable copy, then expand before packaging. The existing solver and inspector check the reference route, 32 branch combinations and all wards. A verified pilot is required to expand. To reproduce the preview after expansion, run the loader check and then `bash tests/60/footage.sh`.

```sh
npm run kit -- pilot
npm run kit -- expand
```

See proof/v60 for the evidence and the full pass ledger. The earlier build files document historical workflows. Older image and video review collections remain in the original archives. The source distribution includes the verification data, complete playable assets, current evidence and per-pass source changes. Browser captures use a controlled clock. The separate real-time software-renderer diagnostic is not a phone benchmark.

## Historical measurements for the original 6.0 build

Two paired tests used the first jump on Medium with the same controls and buffer size. Each run had 12 warmup frames, 48 measured frames per build and a synchronous pixel read after each render. The second trial reversed the browser startup order.

| Trial | Median 5.3 | Median 6.0 | Change |
|---|---:|---:|---:|
| Open 5.3 first | 230.60 ms | 277.25 ms | +20.2% |
| Open 6.0 first | 234.85 ms | 290.40 ms | +23.7% |

These are Chromium SwiftShader results in a shared sandbox. The slower frames remain an open performance issue. A real device check should repeat the same route on GPU-backed phones and desktop, with auto graphics and each fixed tier, and compare missed frames during cornering and ward changes. The exported preview advances by simulation ticks.

The original comparison takes two standalone builds. Replace the paths as needed and use a fresh report destination to preserve the recorded results.

```sh
PAIR_FILE=../trial.json python3 tests/60/paired.py ../original/game/index.html index.html
PAIR_FILE=../reversed-trial.json python3 tests/60/paired.py index.html ../original/game/index.html
```
