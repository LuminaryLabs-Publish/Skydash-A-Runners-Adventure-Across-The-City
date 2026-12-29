# Skydash 5.3 | Living City

Open index.html locally in a browser with WebGL 2. Pick Living City → Downtown → Start Run. Use W to build speed, A and D to steer, Space to jump or kick from a wall, C to slide and E for your equipped ability. Clear the first red rail, pick a side at the green shelter and follow the roof, wall or gold stairs. Bring your crew through shelter gates. The street is fatal. Choose the left, middle or right exit to enter a neighboring ward.

For an existing installation, retain the browser profile and origin. Local storage is scoped by browser and site. A downloaded HTML opened at a new file path may start with empty storage. The game keeps the original v4 slot. Previously suspended layouts continue to the next ward before 5.3 takes over.

## Verify the supplied candidate

Keep models.js beside index.html. Use Node 24.24 and npm at the repository root. Leave index.html in place to recover the embedded 2,670 GLBs on the first build. Keep a pristine copy if preserving the supplied proof files.

    node assemble.mjs
    npm ci --no-audit --no-fund
    npm run kit -- foundation
    npm run build
    npm run test:53
    node tests/migration53.mjs
    bash tests/check53.sh

Python tests use Python 3.11+, Pillow, NumPy and Playwright with Chromium. Set CHROMIUM to the installed executable if necessary. Capture grids use DejaVu Sans. Regenerating media additionally requires FFmpeg, ffprobe and the original studio bulb pointed to by BULB. Media capture is independent from building or playing.

## Generate a different city

Read .agent/skydash-kit/SKILL.md, its shared spine and references/contract.md. Each pilot rebuild replaces the working atlas with the single ward, so make changes in a working copy. Changing a design input requires a fresh pilot. Re-run the first two commands below after a generator change.

    npm run kit -- pilot
    npm run kit -- expand
    bash tests/film53.sh
    PYTHONPATH=tests python3 tests/grids53.py
    bash tests/stage53.sh

A failing check stops that stage. The expand command verifies the recorded Central gate, solves batches, uses bounded deterministic repairs and tests the actual packed map. See .agent/skydash-kit/reports/totals.json and audit-1.json through audit-6.json. The captures use controlled input and draw real WebGL frames. The alternate 5.2 comparison is optional and requires its previous recording in ../frames/original. The standalone and five-file host ZIP go to ../../deliver. The ZIP uses the same executable text and media with a synchronous external script to keep index.html below four MiB. Keep all five members together. The Nimble Fox package is separate from the Pages build.

## Original checks and remaining review

The runtime and factory commits are in references/contract.md. Program behavior and service inputs are pinned. No separate Monarch distribution could be authenticated. Contact and camera probes cover all 60 wards. Chromium recordings sample two wards. The scripted one-hour simulation does not measure wall-clock FPS or thermals. Human difficulty, physical-device performance and actual storefront acceptance still require review.
