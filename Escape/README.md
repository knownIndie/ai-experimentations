# Escape · Blood experiment

An experimental alternative runtime for the original **Escape**, made by knownIndie. The game, artwork, level data and original release are kept intact. This is a development build, not the production game.

**Play:** [Blood experiment](https://knownindie.github.io/ai-experimentations/Escape/?engine=blood) · [JavaScript control](https://knownindie.github.io/ai-experimentations/Escape/?engine=js) · [Original release](https://knownindie.github.io/escape-game/)

Press **F2**, or tap the corner **DEV** badge, to inspect real timing measurements, Blood WASM linear memory and execution counters. Switch engine there. The comparison uses the same original Skia renderer and game data. The experiment and original have separate progress and settings. Named progress-sharing, the optional feedback-share button, and reporting to the original developer form are disabled in both experiment modes. Local statistics and records remain available; the HUD sends nothing to external services. A browser with WebGL support is required for the original Skia renderer.

## What runs in Blood

- Movement, jumps, collisions, contact predicates, stage lifecycle, camera interpolation, save and win decisions.
- Course sequencing and mood, living program geometry, activation, life cycle, and solid assembly, including supplemental program kinds.
- Trap triggers and hazards, checkpoint/key rules, adaptive opponents, story/corruption rules, bespoke room behavior, projectile/enemy-throw logic, and the static/dynamic course collision-world assembly, and adaptive lesson/trap decisions.

These rules are compiled to WebAssembly by **Blood 0.0.25**, not a JS simulation pretending to be Blood. Input, drawing/audio, React/Expo UI and navigation, the authored original data, record allocation, persistence, visual decoration and some high-level host callbacks remain the original JavaScript/Skia implementation. This is a **hybrid port**, not a complete language rewrite. The HUD does not count Skia's internal WASM memory as Blood memory and never silently reverts to JS mode if a Blood module fails.

## Reproduce it

Editable Blood packages and the authored bridges are in [source/](source/). Published minified browser files are derived from the original public release at commit 7b22e45f9759cf92964440bc78b1307ebd280ac7. See [build instructions](source/browser-host.md), [pinned compiler and audit](source/tools/BLOOD-REPRODUCIBILITY.md), and [source and asset attribution](source/THIRD-PARTY-NOTICES.md).

Use an independent work directory. On a machine with Python 3, Node, a verified official Blood 0.0.25 installation and compatible Clang/LLD:

1. Copy the contents of Escape/source into the work directory. Obtain a clean checkout of the pinned original browser release linked above; do not use a private editable-game repository.
2. Run the reproducible compiler check from that work directory:

    python3 tools/rebuild-blood.py --out /tmp/escape-blood-rebuilt --blood /path/to/blood --cc /path/to/clang --wasm-ld /path/to/wasm-ld
    cp /tmp/escape-blood-rebuilt/*.wasm web/
    python3 tools/build-browser-host.py /path/to/pinned-original-release --modules things,programs,traps,ambush,legacy,shots,world,overseer

3. Run the checks in [source/browser-host.md](source/browser-host.md). They serve the exact GitHub Pages subpath locally, verify real browser input/menus, missing-WASM failure, and exercise deterministic replay against the published JavaScript release. Existing music/effects/voice assets have checked blob identities in source/tools/original-media.json.
4. Generate a publication inventory with python3 tools/pages-manifest.py --report pages-manifest.json. Publish the contents of web/ under Escape/, including .nojekyll at repository root.

Timed replay/benchmark evidence distinguishes scripted parity from human playtesting. Frame rate and CPU measurements depend on the browser/device/rendering path. A performance target is not itself evidence of a speedup.

The original production repository is not changed.
