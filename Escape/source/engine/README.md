# Escape game logic in Blood

This package compiles to the import-free `movement.wasm` used by the browser. The name is historical: its current exports cover more than movement. The original game has not been changed. The independently compiled rule modules are in neighboring folders.

- **main.blood:** actual body stepping at 120 Hz; acceleration, buffered and coyote jumps, jump-release gravity, caps, one-way and moving platforms, wall/ceiling contacts, feet snapping, and touched rectangles.
- **stage.blood:** time, start/stop, input edges, death/checkpoint/win transitions, camera easing and restart timing.
- **course.blood:** original course sequencing (including early exits), cursor mood and takeover, grounding/landing memory, chase box, camera target and dialogue triggers.
- **story.blood:** deletable files, undo, the mouse's held gates and disappearance, predicted landings, red corruption timing and geometry. The same values control collision and the original artwork.

The browser owns DOM, touch/keyboard input, its normal audio callbacks and drawing (Skia). JS adapters connect the existing object graph, dispatch effects, and still perform some tasks such as constructing authored state and emitting colliders. This is not a Blood renderer or a claim that every line of the original game has been replaced.

## Reproducing the experiment

From `Escape/`, run `python tools/rebuild-blood.py --help` for the pinned compiler and linker inputs. The original public web export must match `experiment-build.json`'s revision. Never substitute unrelated game versions when measuring.

- `node tests/kernel-parity.mjs /path/to/pinned-public-release`: 48,000 compared body updates and 144,000 contact comparisons. Reports warmed Node p50/p95, bare-WASM vs complete adapter, and a collider-packing alternative. The raw-kernel loop includes five input slot writes; it is **not** end-to-end time. The difference to the complete boundary includes adapter bookkeeping as well as object packing.
- `ORIGINAL_PUBLIC=/path/to/pinned-public-release node tests/full-stage.mjs`: paired fixed-input 30-second exercises for every playable route. No browser, audio device or GPU; uses the actual published Metro game factories in the *same* V8 realm. Use the same candidate files and machine for both arms; comparison reports end-state deltas, workload size and alternating repeated samples.
- Optionally pass a locally authorized winning-input directory as the first argument and `LEGACY_INPUTS=/path/to/original-legacy-inputs.json` to augment the 21 route exercises with 21 full winning trajectories. No need to publish the private source tree or original test recordings. `BENCH_WEB` can point to a frozen export. This benchmark checks endpoints; the separately reported deep differential compares state every simulation tick.
- In the real browser use the performance HUD to compare JS and Blood for the same page, input and viewport. FPS includes Skia/browser work and device scheduling; Node kernel numbers are not FPS. Event-to-game-callback latency is not input-to-photon latency.

The direct-write persistent collider pool is retained for reproducible comparison, disabled by default. It lost to the simpler pooled JS world + bulk pack on the reference workload. Preserving game behavior takes priority over a flattering metric.
