# Blood toolchain and port audit

This experiment is a **hybrid port**. The pinned original public web renderer and page definitions are retained; nine independently compiled Blood modules run deterministic rules in the Blood mode. The JS control path runs the original game logic and the same renderer. Do not describe this as a complete source-language rewrite, or a 10× faster game, without additional coverage and measured end-to-end evidence.

## Rebuild without touching the website

- Compiler: Blood **0.0.25**, store vintage **#e480e909**. Target: **wasm32-unknown-unknown**, emission: **cdylib**. Reference compiler/linker: Clang **18.0.2**, LLD **18.0.2** on Linux x86-64.
- This is the upstream pre-alpha Blood release. Read [the pinned skill](https://github.com/anomalyco/blood/blob/v0.0.25/skills/blood/SKILL.md), [FFI guide](https://github.com/anomalyco/blood/blob/v0.0.25/docs/guide/ffi.md) and [target guide](https://github.com/anomalyco/blood/blob/v0.0.25/docs/targets.md). Use the [pinned release assets](https://github.com/anomalyco/blood/releases/tag/v0.0.25), not a floating installation.
- Download the appropriate official release archive. Verify its SHA-256 against **tools/blood-toolchain-lock.json** before installing it in your chosen isolated directory. The benchmark compiler was installed from the checksum-verified Linux package. For the M1 Air there is a separate macOS ARM64 archive with its own pinned hash. Provide a compatible Clang and wasm-ld. Different LLVM revisions are not presumed byte-reproducible.
- Run this from Escape/ with absolute tool paths or tools discoverable on PATH:

```sh
python3 tools/rebuild-blood.py \
  --blood /path/to/blood \
  --cc /path/to/clang \
  --wasm-ld /path/to/wasm-ld \
  --out /tmp/escape-blood-rebuilt --compare-web
```

The script checks every Blood source, lints the package, compiles twice into distinct temporary output filenames, compares SHA-256, verifies the FFI symbol list and zero-import WASM ABI using Node, writes the artifacts in the selected separate output, and checks equality with the files in `web/`. It never modifies `web/` or the original project. If testing a compatible non-reference LLVM on Mac, `--allow-other-llvm` permits compilation while retaining exact Blood version checking; do not imply same bytes unless `--compare-web` succeeds. `tests/blood-rebuild-results.json` records the verified reference environment and source hashes.

To rebuild the browser bridge, use the clean user's **public export** checkout at commit **7b22e45f9759cf92964440bc78b1307ebd280ac7**. The host-builder script rejects pinned-source drift and the original repo is never written; it only generates experiment output. See `tools/build-browser-host.py --help`. The reference build is not an Expo native build.

## Coverage: what moved, and what did not

| Area | Real compiled Blood responsibility | Remaining JavaScript or mixed responsibility |
|---|---|---|
| Movement and core | Body stepping, acceleration, gravity, coyote and queued jumps, wall/ceiling/floor contacts, moving-platform support, touch predicates; timing/state flags, camera interpolation, save/break/win event acceptance. `engine/main.blood`, `stage.blood` | Body/state creation and object marshalling, presentation event dispatch, per-page callbacks. |
| Course | Phase ordering and stop/continue rules, hole decision, red region/mood, box logic, camera target, jump observation/progress-related numeric helpers. `engine/course.blood` | High-level authored course layout, callback orchestration, mutations of JS records and event queues. Some course callbacks remain original or mixed JS gameplay logic (below). |
| Living programs | All 17 base program kinds' solid/danger geometry, activation and retry timing, packing solid rectangles. `programs/main.blood` | Authored text and program data, passing callback results to original solid list; rendering, audio and sound dispatch. |
| Extra things | All 34 supplemental designer kinds' available platform and danger geometry, bottom/start/lifetime meta, spring/belt/fan/portal body interactions. `things/main.blood` | Object data/sets, output visitation and sound dispatch. Appearance-specific original drawing helpers stay JS. These designer variants need not appear in the original authored level sequence. |
| Traps and hazards | Trap evaluations, collapse and solid geometry, hazards, room hazards/checkpoints, key/save/mouse tricks, scripted moving parts. `traps/*.blood` | Object construction, sound/story lines and effect dispatch; some original hazard/renderer helper methods may remain JS. |
| Adaptive ambushes / overseer | Adaptive ambush rules, timing, geometry and event evaluation; lesson selection and adaptive trap changes in `ambush/main.blood` and `overseer/main.blood`. | Host retention and mutation of JS level/runtime records, presentation. |
| Story, classic room pages, shared shots and course world | Story/corruption numeric-rule component in core; six bespoke older room pages receive Blood-backed ordered ticks/custom mechanic rules, camera and progress via the separate legacy module. Thrown crosses/projectiles and leaper logic in `shots`; course ground geometry, spawn/key/ambush positioning and life rule helpers in `world`. | Remaining original custom page callbacks and unique mechanics, object marshalling/retention, event dispatch and mixed high-level gameplay orchestration remain JS. Calling a JS callback from a Blood phase dispatcher does **not** make its implementation Blood. |
| Browser shell | No game graphics SDK needed in WASM modules; no external imports. | Original Expo/React web routes, Skia/CanvasKit rendering, assets/audio, keyboard/touch/DOM, local storage, gameplay HUD, browser timing/RAF. |

Exact entry-point hooks are the checked source substitutions under `tools/build-browser-host.py`, `engine/patch_course_host.py`, and each additional module's `patch_host.py`. Original baseline JavaScript is retained for the JS switch; its code presence is not a fallback in Blood mode. This table is an implementation audit, **not** a claim that every possible path or input is validated.

## Independent proofs

- `things/parity.mjs PINNED_PUBLIC_RELEASE` compares compiled WASM results with the actual deployed original module, not an independently reimplemented JS clone. **50,400** comparisons across all **34** supplemental kinds, **393,618** fields; maximum delta **1.1369e−13**. It covers geometry, red flags, timing, metadata, spring/belt/fan/portal state and sound events. See `things/parity-results.json`.
- The core, living-program, trap, ambush, legacy, shot, world and overseer workers provide their own parity suites. Their results complement the above; they are not device-level or full-sequence playtests.
- `tests/wasm-export-proof.cjs` uses Playwright and Chromium on a local Pages-path URL and wraps *the real WebAssembly export functions* to count successful calls. It observes real keyboard movement in level 1, stage, course, program, trap and ambush exports. Both engines load the same original renderer; the JS control must instantiate no Escape modules. Separate synthetic fixture body checks all four extra Things exports inside the actual browser. This distinguishes compiled execution from mere module downloads or HUD counters. It does not claim those particular supplemental things were present in level 1. Recorded results: `tests/wasm-export-results.json` (the earlier five-module integration snapshot; reproducibility JSON reflects the subsequent nine-module follow-on candidate).
- Running tests optionally needs `PLAYWRIGHT_CORE` (path to playwright-core), `CHROMIUM_BIN` (path to a Chromium binary), and `RESULT_FILE` (optional separate JSON output). No telemetry, tracking, original save files or internet required.

## Benchmark limits

Stable source-backed binary equality does not imply speed. A WASM port still pays marshaling and callback overhead; the original JS engine is already JIT-optimized and the Skia renderer is unchanged. Compare matching replay inputs, device, resolution, graphics and audio settings, warm/cold starts, p50 and p95 CPU time, dropped frames, input-to-callback proxy, transferred bytes and memory. A 120Hz game tick is fixed simulation frequency, not measured 120 fps. Node microbenchmarks and headless browser timing are not a mobile performance guarantee. Browser callbacks measure submission, not actual screen photon latency. Do not claim a 10× improvement absent measured evidence.
