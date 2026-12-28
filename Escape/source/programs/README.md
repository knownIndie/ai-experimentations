# Escape living programs · Blood 0.0.25

The stage calls the Blood implementation for program terrain, death rectangles, trigger timing, rearming, retry phase, and packing stable IDs into the solid pool. The adjoining `things/` module supplies the supplemental program metadata, geometry and body effects. This module does **not** replace Skia, React, the browser's input/audio devices, or the hand-drawn program decoration. Those remain the original public build's presentation layer.

### Reproduce

From the experiment root:

    node programs/parity.mjs /path/to/pinned-original-public-checkout --things

The test loads two Metro modules from the pinned **public release** as an independent reference. No private TypeScript source, mock level, network service, unlock, or test-mode completion is involved. It compares 17 base program types for both solid and lethal geometry, then exercises the full 51-type lifecycle. The synthetic stage experiment is not evidence that a human completed the levels; full-route replay results are separate.

Seeds and fixtures are in `parity.mjs`: negative pretrigger times, exact boundaries, 300 repeatable fractional times per configuration, multi-word UTF-16 input, a 100-word stress case, sorting held rows, red columns, springs, page retries, and more. Counts, booleans, flags, signals and integer IDs must match. Geometry tolerance is 1e-7 world units; the largest difference seen in the 17-type corpus is 1.14e-13.

### Runtime

The local build hook `patch_host.py` asserts unique integration points and routes local calls as well as ES module exports. JS comparison mode uses the unmodified original functions; Blood mode calls the real WASM adapter. A missing binary, unknown kind, or incompatible ABI fails visibly instead of switching to JS. A user-defined level may exceed the initial geometry buffer: the bridge grows and retries rather than silently dropping pieces.

The histogram counters on `EscapePrograms` report underlying geometry calls, danger calls, start checks and solid rows. They are diagnostic counts, not speedup claims.
