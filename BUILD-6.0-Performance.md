# Skydash 6.0 performance build

Download the standalone HTML to play offline in a WebGL 2 browser. For a local web host, extract the separate HTML5 archive and serve all five files together. The save format is unchanged. Browser storage follows the origin. The original 6.0 and 5.3 deliveries are separate rollback copies.

## What changed

The main cost was drawing city architecture. The earlier release used a simpler vertex-lit surface on the structural boxes. Version 6.0 brought the full per-pixel surface, reflective windows, trim, haze and glowing street channels into that draw. The original experiment with simpler glass still used the expensive base surface. Removing the street sparks did not recover the lost time.

The performance build keeps the 6.0 shader. It reuses indexed cube geometry for repeated buildings, runner bodies, faces and outlines. Four RGBA float texels store each affine transform and its exact RGB tint. Each pass reads the same original vertices, normals, UVs, hull normals and face order. The crew shadow path keeps its original instancing. The renderer still draws the original geometry at the selected resolution. Every authored Nexus profile, model, route, animation, post effect, input and save path remains in place. No runtime browser detection or benchmark mode is required.

The shared geometry uses about 3.3 MiB of typed arrays. The transform tables grow on demand up to about 0.61 MiB in total. These are CPU buffer sizes. They exclude GPU copies and driver overhead. A more aggressive experiment that dropped back-facing triangles changed 11 individual pixels across 36 High captures. The shipped version preserves those triangles.

## Rebuild and verify

Use the game folder with its check sibling. Node 24 and Python 3 were used here. Keep the embedded HTML in place for model restoration. The first command installs the versions in the lockfile. The optional history script builds the previous 6.0 and runs its original 100-pass verifier in an isolated directory.

```sh
npm ci
npm run build
python3 tests/perf/verify.py
python3 tests/perf/history.py
```

The current release manifest is in proof/perf/validation.json. The previous pass ledger, screenshots and archived checks in proof/v60 describe the original 6.0. The script tests/60/verify.py belongs to that historical build. The current package includes reports for both.

## Repeat the browser checks

Install Python Playwright, NumPy and Pillow, then supply an available Chromium executable. Use unmodified standalone HTML builds and a disposable copy of this source directory. For real timing, leave competing workloads idle. The two older releases remain in Skydash's delivery folder. Keep the order shown in each command. Each replay overwrites its own report in the working copy.

```sh
export PYTHONPATH=tests
export CHROMIUM=/path/to/chromium
v53=/path/to/Skydash-5.3-Offline.html
v60=/path/to/Skydash-6.0.html
python3 tests/perf/bench.py "$v53" "$v60" index.html
SKYDASH_HIGH=1 python3 tests/perf/bench.py "$v53" "$v60" index.html
PAIR_FILE=proof/perf/reverse.json python3 tests/60/paired.py index.html "$v53"
python3 tests/perf/isolate.py "$v60" index.html
python3 tests/perf/high-static.py "$v53" index.html
python3 tests/perf/realtime.py "$v53" index.html
python3 tests/perf/live-pairs.py index.html "$v53"
python3 tests/perf/compare.py "$v60" index.html high medium low portrait shadow
```

The comparison uses the real menu, keyed route, simulation and rendering code with identical inputs. The clock advances through the recorded key changes before drawing each sampled frame. Every reported pixel comparison uses the unscaled WebGL layer with lossless RGBA capture. HUD and keyboard/touch checks run separately. The image archive stores one PNG per selected matching pair. The timing harness measures every tick in each timed section. It makes a synchronous pixel read to include GPU work. Do not convert those figures into device FPS.

## Performance evidence

Read the accompanying results in proof/perf/results.txt. The three-build test preserves matched inputs, positions and buffer sizes. The original and updated 6.0 samples additionally match FOV, pose, calls and triangle counts. The paired live test uses the real pause button and alternates render order between builds. The single sequential test includes cold-session scheduling effects. All timing evidence is specific to Chromium with SwiftShader. Mobile and desktop hardware testing is still outstanding. No publishing, GitHub or workflow changes are part of this build.
