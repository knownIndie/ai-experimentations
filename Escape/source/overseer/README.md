# Adaptive Overseer · Blood 0.0.25
This module decides which location is legal for adaptation, checks that two prior attempts establish a consistent movement habit, applies the progress/safety margin and lesson lifetime, emits the selected trap and packs the trap descriptor. The per-tick track recording is implemented separately in the Blood movement/course module.

The stage's original JS objects and arrays remain the public API. The adapter serializes coordinates, prior observations and layout constraints into numeric buffers, then copies the Blood-produced outcome back into the Watch. Object constructors and platform-specific audio/render sinks remain host conveniences. No automatic JS rule fallback.

Run the deterministic differential test against the original public release (separate of the original private source):

    node overseer/parity.mjs /path/to/pinned-public-Escape

The test exercises multiple floor elevations/gaps, corrupted ranges, takeover boundaries, chase hazards, save clearances, paste extensions, and thrown/leap regions plus lesson-state cycles over 300 procedural layouts. Candidate metadata, ordering, state updates and new trap descriptors must exactly match. The 8,400 tested learner transitions are not equivalent to human gameplay traces; the main replay suite separately evaluates completion of the existing authored pages.

The build hook only changes module 1864's three relevant exports, leaving the course movement hook and explicit JS comparison mode unchanged.
