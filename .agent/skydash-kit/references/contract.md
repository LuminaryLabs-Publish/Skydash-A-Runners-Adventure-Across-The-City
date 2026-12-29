# Native contracts

The source release is identified in reports/foundation.json. The 0.0.7 branch label and the 0.0.5 package declaration describe the same pinned runtime. This kit uses the supplied files directly. No separate Monarch package was established. The game uses one Engine scheduler in src/sim.mjs. Generation uses the vendored factory service. No inspector or test module is imported into src/.

- Runtime source [a671e542](https://github.com/LuminaryLabs-Dev/NexusEngine/tree/a671e5427b605448f72f4fadd4411ea7d4c13abf). Runtime byte hash in kit/effect-receipt.json.
- Factory service [2b3e3f85](https://github.com/LuminaryLabs-Dev/NexusEngine/tree/2b3e3f85bf61306cba5ce73358c48ad7564c842c). Verify vendored Git blob IDs with foundation. Downtown.nexus and Flightline.nexus create the lane curves and platform records. WallRuns.nexus provides the palette. Towers.nexus continues to supply the existing profiles.
- Terrain uses the separate native ground query on the runtime checkout. If changing src/lanes.mjs or src/bezier.mjs, run NEXUS_ROOT=/absolute/clean/checkout npm run terrain at the runtime commit. Do not rewrite a stale hash manually.

## Generator

Ward IDs 0–59 retain their v4 map and shelter keys. A ward comprises twenty 34 m blocks, three cubic curves per block and six shelter addresses. All joins share positions and first derivatives. The terminal tangent is zero. The solver and renderer read one set of chords.

Options schema 1 accepts an unsigned 32-bit seed, integral tower density 5–11, elevation multiplier 0.8–1.12, normalized difficulty 0–1, palette rotation 0–4 and lateral bend 0.55–1.15. A wardOverrides map keyed by decimal ID replaces these defaults. Set blocks by local index and assign left or right to stair, roof, skip or rise. Example per-ward replacement follows.

    {"wardOverrides":{"17":{"density":7,"blocks":{"11":{"right":"stair"}}}}}

Use that field within the supplied options. Save whole previous inputs for a rollback. Editing the options invalidates the pilot gate. src/wards.json schema 53 packs each sky.set into shared tuples of kind, side, start, end, x, slope, width, y, grade and tag. src/ward-map.mjs expands a row on demand. All wards have separate geometry signatures. Existing suspended layouts retain skyline 52 or earlier until the next arrival. Small compiled records are resident. Visible models still stream locally.

## Solver

Play runs through makeRun.frame at 60 Hz. The normal steering policy reads roof geometry and emits keys. A recording stores a node, route, tick, key code and pressed state. A successful trace must visit all twenty blocks, build a train, jump, deliver people and enter the correct neighbor. The pilot also covers all 32 left/right fork choices and a turn with a wall kick. Contact fixtures probe individual landings, every stair tread, tower transfer, wall kick, release, follower recovery and fatal street collision. Those probes set initial coordinates. They are separate from full keyboard runs.

On failure, retry only the implicated blocks with deterministic roof and stair pairs up to three times. Re-solve the entire affected ward each time. Stop at a remaining failure. The accepted atlas is rebuilt and rechecked in a clean Node process. Compiler caches require matching source, configuration and accepted geometry hashes. To discard caches, move reports/compile-*.json outside reports. A pilot deliberately moves stairs off-course and inserts duplicate geometry in memory to verify failure detection. No damaged geometry ships.

## Inspector and limits

Replay with npm run kit -- capture route53 ward-0-corner 960 120 640. Last numbers give final tick, interval and width. Start at zero. Keep a writable ../frames. The visual inspector uses tests/preview.py, the game's actual menu, DOM keys and the Three.js observer. The editorial SPARSE=1 option skips GPU draws only for intermediate key changes between saved frames. Simulation still processes every input. No gameplay changes enter the artifact.

Check the pilot grid and selected video frames directly. Geometry checks flag duplicate transforms, coplanar playable tops, cutaway defects and sampled occlusion risks. Projection samples use four camera presets every six simulation ticks. A clean report cannot exclude all temporal flicker, occlusion by every decorative asset, or every possible player action. Review flagged blocks in src/skyline-view.mjs and src/flightline-view.mjs before changing collisions. Browser costs are draw calls and triangle counts from the observed renderer. Automated software rendering cannot establish physical GPU performance or human playability.
