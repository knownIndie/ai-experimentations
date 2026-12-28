# Attribution and license scope

- **Escape game**: original game, visual design, level data, and supplied existing media belong to their respective rights holders. This experiment is produced for the game's owner, using the owner's authorized public release knownIndie/escape-game, pinned to [7b22e45f9759cf92964440bc78b1307ebd280ac7](https://github.com/knownIndie/escape-game/tree/7b22e45f9759cf92964440bc78b1307ebd280ac7). The pinned release does not contain an explicit project-wide license file. This attribution is not an assertion of an open-source license or a grant of rights to the game/audio/artwork or any third-party contents. The experiment includes only the already-public shipped browser artifacts, the unchanged existing asset files listed against their authorized repository identities, and its own created Blood and bridge sources; it does not publish any private original TypeScript.
- **Blood**: compiler and standard/runtime components from [Anomaly / Blood v0.0.25](https://github.com/anomalyco/blood/tree/v0.0.25), MIT. The compiler itself is not redistributed in the browser package. Upstream license notice follows.
- **Original browser presentation dependencies**: the shipped renderer remains the original CanvasKit/Skia (project: [google/skia](https://github.com/google/skia)), React, Expo/Expo Router and React Native Web release. Their original distributed bundle contents and any embedded notices are retained. This experiment does not change or relicense the original graphics libraries. Software dependencies retain their respective upstream licenses.
- New experiment-specific Blood, JS bridge and test sources are provided for the user's evaluation and reproducibility. No independent blanket license for the original game or assets is established here.

## Blood compiler notice

MIT License

Copyright (c) 2026 Anomaly

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
