# Escape / Blood development build: what was actually tested

The game is playable. The experiment did **not** demonstrate a 10× improvement. The published JavaScript/Skia renderer and menus were deliberately kept the same for comparison. This is a gameplay port, not a renderer rewrite.

## Fixed release

- Original: `7b22e45f9759cf92964440bc78b1307ebd280ac7`.
- Candidate Pages manifest SHA-256: `fb5074c5318a759b25da9c4f75ae55e64bdcfed80bb9e074218601d412ff4d18`.
- Areas running in Blood: movement, stage, course, story/corruption, things, programs, traps, ambush, legacy, shots, world, overseer. Other rules and platform glue retain the original implementation; the HUD names what is active.
- Public static payload: 195 files, 23,903,166 bytes; not all are loaded on a level visit.

## Does it still play like Escape?

- 94/94 differential scenarios agreed exactly across 393,525 fixed ticks. Checks included player bodies, grounded/contact state, jump timing, camera, stage clocks, deliberate deaths, checkpoints, gameplay memory, cues and outcomes. The optional without-saves setting was tested on all levels.
- All 21 levels were also launched in a browser against the frozen release and reached the ordinary win/results state from their normal start using only left/right/jump inputs; no teleport, invulnerability or forced checkpoint. QA ran extra fixed ticks per rendered frame to finish test replays quickly. This was **not** used to measure FPS. These were controlled replays, not a human or a phone playtest.

## Performance

- **Full gameplay simulation**, 98,811 input-driven ticks and all 21 wins per sweep, five alternating paired sweeps after warmup: JavaScript **8.27 µs/tick**, integrated Blood **11.99 µs/tick** (medians, no rendering). The integrated port used 1.45× the CPU time here. This does not measure standalone Blood language performance.
- **End-to-end browser**, level one: 960 × 540, 1× DPR, software-rendered headless Chromium, six fresh contexts, identical 240-tick warmup + 1,200-tick measured route. Online services blocked; no production telemetry was sent. No phone/GPU result can be inferred.

| Median across three runs | Original JS | Blood |
|---|---:|---:|
| FPS | 21.01 | 25.81 |
| Frame p95 (ms) | 84.3 | 70.6 |
| Simulation p50 per frame (ms) | 0.20 | 0.20 |
| CPU draw submission p50 (ms) | 2.00 | 1.90 |
| First gameplay frame, localhost (ms) | 1,687 | 1,452 |
| Local uncompressed load, bytes | 15,132,417 | 15,338,462 |

Blood/JS FPS ratios for the three matched pairs: 0.83×, 1.24×, 1.35×. With this spread, do not advertise an FPS advantage. The slightly faster median cold launch is a localhost measurement and not a loading-speed claim.

## Browser wins

| Route | First win at tick | Breaks |
|---|---:|---:|
| one | 2,569 | 0 |
| two | 3,953 | 0 |
| three | 5,544 | 5 |
| four | 9,104 | 5 |
| five | 9,339 | 5 |
| six | 5,288 | 3 |
| seven | 5,671 | 3 |
| eight | 10,265 | 5 |
| nine | 5,355 | 3 |
| ten | 10,316 | 5 |
| eleven | 2,018 | 0 |
| twenty | 3,155 | 0 |
| hop | 2,624 | 0 |
| up | 2,663 | 0 |
| run | 5,883 | 0 |
| stuck | 1,905 | 0 |
| down | 2,784 | 0 |
| copies | 3,669 | 8 |
| ago | 3,080 | 0 |
| both | 2,270 | 0 |
| his | 1,356 | 0 |

**Recommended next test:** pick a representative Android phone, lock the same viewport/settings, run the same replay alternately in both modes, and collect frame p95, input responsiveness and battery cost. Profile JS↔WASM boundary traffic and precise rendering costs before considering a larger rewrite.
