# Motion Loom

**Weave movement into light.**

A browser-based art experiment that turns body movement into Thangka-inspired light paintings. Hand and head trajectories become brushstrokes, unfolding into sixfold mandala patterns in gold and vermilion.

[Explore the live demo](https://harpergo.github.io/motion-loom/) · [Source code](https://github.com/HarperGo/motion-loom)

[![Check](https://github.com/HarperGo/motion-loom/actions/workflows/check.yml/badge.svg)](https://github.com/HarperGo/motion-loom/actions/workflows/check.yml)

![Motion Loom homepage with a procedurally generated motion preview](docs/home.jpg)

<details>
<summary>Inside the studio</summary>

![The light painting studio, showing generated demo trajectories](docs/studio.jpg)

</details>

## Try it

Choose **Explore the demo** to see the artwork without a camera, or **Create with camera** to paint with your own gestures. The demo uses mathematical trajectories; it is not a recording of a dancer or a benchmark of pose estimation.

- **Movement becomes a brushstroke.** Gentle motion draws fine gold lines; faster gestures bring thicker vermilion strokes.
- **Patterns emerge as you move.** Your hands and head create six rotated copies around a shared center.
- **Keep a moment.** Pause the canvas, start fresh, or download the current composition as a PNG.

## Run locally

No build step or dependency installation is required. With Python 3 installed, run:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000) in a recent Chrome or Edge browser. The layout adapts to mobile screens; camera support depends on the browser and device.

The demo works offline, including on a first visit to a locally served copy. Camera mode requires localhost or HTTPS and an internet connection for the initial model download. Opening the HTML file directly is not the recommended setup.

## Studio controls

| Control | Action |
| --- | --- |
| Create with camera | Request video access and load the pose model. Keep both hands in view; knees must be visible for rhythm feedback. |
| Explore the demo | Enter the studio with generated motion. No camera or model download is needed. |
| Pause / Resume | Freeze or continue the composition. |
| Clear canvas | Remove the artwork and reset tracking history. |
| Save artwork | Download an opaque PNG of the artwork, without the camera image or interface. |
| End session | Stop camera capture and inference, release resources, and return home. |

**Keyboard:** Escape ends the session. When focus is outside buttons or form controls, Space toggles pause and S saves the artwork.

## How it works

```text
Camera input (on-device)          Camera-free demo
          |                             |
MediaPipe Pose: 33 landmarks      Parametric trajectories
          +--------------+--------------+
                 Visibility and continuity checks
                         |
       Hand / head trails --> speed --> color and width
       Knee Y-coordinates --> rhythm heuristic --> visual feedback
                         |
                 Canvas 2D / sixfold symmetry
                         |
                      PNG export
```

The project uses vanilla JavaScript, HTML, CSS, Canvas 2D, and the pretrained MediaPipe Pose model. There is no backend.

| Component | Implementation |
| --- | --- |
| Visual palette | Thangka-inspired gold, vermilion, and a dark background; speed controls color, width, and opacity. |
| Symmetry | Six rotational copies of the hand and head trails. |
| Tracking continuity | Per-landmark visibility checks; invalid coordinates, long gaps, and implausible jumps start a new stroke. |
| Bounded rendering | Up to 220 points per trail, time-based fading, and a device pixel ratio capped at 2. |
| Camera lifecycle | A single video stream, cancellable initialization, timeouts, disconnection handling, and stale-session isolation. In-flight inference settles before the model is closed. |
| Artwork export | Canvas to Blob to PNG; video frames are never composited into the export. |

Adjust the palette, symmetry, trail length, visibility threshold, and rhythm parameters in `tibetan-config.js`.

## Scope and limitations

Motion Loom is a **dance-inspired interactive artwork**. It uses a pretrained pose model; it does not train a new model, classify dance styles, score technique, or measure physical center of mass.

Knee rhythm is an artistic control signal derived from a time window of knee Y-coordinates, hysteretic zero-crossing counts, and sample-rate checks. Camera movement, occlusion, and unrelated motion can affect it. The 4–12 Hz range is an experimental parameter setting, not a validated description of Tibetan dance. No accuracy claim is made against a real-dancer dataset.

The project currently has one Tibetan-inspired visual mode. It does not include Dunhuang dance, audio mapping, or video recording.

## Privacy and dependencies

Drawing and pose inference run on your device. The app has no accounts, analytics, backend, or upload endpoint. Camera mode requests video only, with no microphone access.

Only after you choose **Create with camera** does the app fetch the pinned `@mediapipe/pose@0.5.1675469404` script, model assets, and WASM from jsDelivr. These downloads connect to the CDN; the app does not send video frames or landmarks to a server. The camera-free demo has no external runtime dependencies.

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for upstream attribution and licensing.

## Development and checks

Tests require Node.js 20 or later. No `npm install` is needed:

```bash
npm run check
npm test
```

The 21 regression tests cover pose-time speed, occlusion recovery, bounded trails, synthetic rhythm signals, frame-rate-independent fading, and camera cancellation, denial, timeout, disconnection, and cleanup during inference. Camera lifecycle tests use simulated streams and a simulated SDK; they do not measure real-world tracking accuracy.

GitHub Actions runs syntax checks and the test suite. Browser validation and its limits are recorded in [docs/VALIDATION.md](docs/VALIDATION.md).

## Deployment

Motion Loom is a static site with relative asset paths, so it can be hosted under a project subpath. For GitHub Pages, select **Settings → Pages → Deploy from a branch**, then choose `main` and `/ (root)`.

The published site is [harpergo.github.io/motion-loom](https://harpergo.github.io/motion-loom/). See [docs/PUBLISH.md](docs/PUBLISH.md) for instructions on publishing your own copy.

## Project layout

```text
index.html                  Homepage and studio markup
style.css                   Desktop and mobile layouts
main.js                     UI, model loading, camera sessions, and demo scheduling
visualizer.js               Input filtering, feature mapping, drawing, and PNG export
tibetan-config.js           Visual and tracking parameters
demo.js                     Procedural demo input
favicon.svg                 Original vector icon
tests/                      Dependency-free regression tests
docs/                       Screenshots, validation notes, and publishing guide
.github/workflows/check.yml Continuous checks
```

## License

Original code is available under the [MIT License](LICENSE). MediaPipe retains its upstream license and attribution.
