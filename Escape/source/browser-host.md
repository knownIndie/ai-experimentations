# Escape: browser host and performance monitor

The separate lab keeps Escape's shipped artwork, renderer, menus, keyboard and touch controls, accessibility settings, original game audio, level selection and 120 Hz simulation pacing. It boots a real Blood-compiled WASM module before it loads the game. Routes are not simulated by an iframe pointing to another game. Experiment saves use an isolated local-storage prefix, so testing on the same GitHub Pages origin won't change existing player progress in the original.

## Playing both sides

- Default: `/ai-experimentations/Escape/`. The small **DEV / BLOOD · HUD** badge identifies the build.
- Tap the badge or press **F2**. The panel lists exactly which game modules run in Blood. Select **Load JS control** to rerun the same released scene, with the same renderer and instrumentation, using its original JavaScript rules. The engine selection persists within this tab.
- A direct bookmarked level accepts `?engine=blood` or `?engine=js`, e.g. `/ai-experimentations/Escape/play/one/?engine=blood`. If required WASM fails, Blood mode reports the loading error. It does **not** boot JS gameplay as a substitute. No server, accounts, CDN assets, or analytics are required once the static files are present. In both modes the original developer-form URL is empty, so its optional named sharing workflow and collector are disabled. The original manual feedback-share button is omitted too. A same-origin connection policy and form-action prohibition provide additional protection. Stats and HUD samples remain on the device.

## What the HUD measures

| Field | Meaning |
|---|---|
| Frame rate + p50 / p95 | Interval between the game's own drawing callbacks; recent 360 visible frames. Not a generic independent browser timer. |
| Simulation CPU p50 | CPU time spent in simulation for this frame; includes JS→WASM calls and original orchestration. The game may run multiple 1/120 s ticks in a frame. |
| Draw CPU p50 | Skia drawing command submission, interpolation and original audio mix update. **Not GPU time.** |
| Input → callback | Time between a real keyboard/pointer event and the end of the next game draw callback. A proxy, **not** hardware-to-display latency. |
| First screen / first game frame | Time from navigation to the first mounted interactive DOM or canvas, and to the first actual gameplay callback. A per-page load measure, not a claim about a whole navigation session. |
| JS heap | Browser-provided estimate where supported. May be rounded heavily; not total device/GPU memory. |
| WASM memory / counters | Total linear memory reserved in the loaded Blood modules and actual call counts for implemented WASM modules. JS control should show none; a zero in a Blood module can mean its gameplay feature has not yet appeared. |

The displayed confidence depends on device, browser, refresh rate and input. Use a controlled matched-input benchmark for comparative claims. Reloading or using Reset clears rolling samples; a reset does not reset the game's actual execution counters. CPU and input values are not interchangeable with frame rate. Graphics, certain UI/page rules, and audio remain original JS/Skia; the lab is not a claim that every line of the game is written in Blood.

## Build, local verification, deployment

The reproducible input is the user's public `knownIndie/escape-game` browser release at `7b22e45f9759cf92964440bc78b1307ebd280ac7`. The build script will reject another or a dirty source revision. It uses only the eight active Metro bundles and asserts named integration points to detect upstream drift. Original music/voice/effect files were verified by blob identity against the user's authorized connected release library (see `tools/original-media.json`); they remain byte-for-byte unchanged. The private editable-game repository is **not** part of this distribution.

1. Build the Blood modules with the project's pinned upstream toolchain. Keep their generated WASM and adapters under `web/`.
2. Run `python3 Escape/tools/build-browser-host.py /path/to/pinned-original-public-release` from the parent checkout. It only prepares the separate `Escape/web/`. Before shipping, explicitly require the modules you expect with `--modules things,programs,traps,ambush` once available; check `web/experiment-build.json` rather than trusting a label.
3. `node Escape/tests/browser-host.cjs` uses a local server mapping the **actual Pages URL path**, a browser with WebGL support, and Playwright Core. You can pass the module location in `PLAYWRIGHT_CORE` and Chromium binary path in `CHROMIUM_BIN`. For evidence, set `SCREEN_DIR` and `RESULT_FILE`. Tests include actual keyboard movement/jump, touch events in portrait and landscape, opening the HUD, JS-control isolation, and fail-closed handling on missing WASM.
4. `python3 Escape/tools/pages-manifest.py --report pages-manifest.json` yields every distribution path, byte count, SHA-256 and git blob fingerprint. Copy the **contents** of `Escape/web/` to the GitHub Pages source's `Escape/` directory using that manifest; don't serve an extra `web/` URL segment. Include an empty `.nojekyll` at the publication root so Pages serves `_expo/`.
5. Verify the deployed URL and WASM content type in an ordinary browser. Local tests do not stand in for that live check or real-phone playtesting.
