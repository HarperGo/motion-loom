# Validation — Motion Loom 1.1 — 2026-12-02

## Automated

- All four JavaScript files pass `node --check`.
- 21 Node tests pass. No external test dependencies.
- Coverage includes pose-time speed, stationary input, invalid points, per-point occlusion, gaps/jumps, trail caps, synthetic knee signals, low sample rates, pause/resume, repeated start, time-based fading, and mocked camera lifecycle.
- Camera lifecycle cases include one-stream startup, late permission resolution after cancellation, denied permission and retry, duplicate starts, demo switching during initialization, stop during inference, stale callback suppression, script failure, timeout and device disconnection.

## Browser checks

- Desktop: homepage and procedural art preview render; entering demo, pause, clear, end and re-entry work.
- Mobile: tested at 390 × 844 CSS pixels; homepage has no horizontal overflow; demo controls are visible and pause/clear work.
- Actual PNG downloaded from the demo; interface and camera image are excluded.
- No console errors observed during the demo checks.

## English release

- The README and all website labels, status messages, errors, accessibility text, and metadata are in English.
- Homepage and studio branding, package metadata, artwork download prefix, and project links use Motion Loom / `motion-loom`.
- Desktop and 390 × 844 mobile layouts were rechecked after translation; no horizontal overflow was observed.

## Published deployment

- Repository: https://github.com/HarperGo/motion-loom
- Live site: https://harpergo.github.io/motion-loom/
- GitHub Actions Check succeeded: https://github.com/HarperGo/motion-loom/actions/runs/46827019069
- Initial Pages build and deployment succeeded: https://github.com/HarperGo/motion-loom/actions/runs/46827429493
- Opened the deployed HTTPS site and verified the homepage, demo entry and pause behavior; no console errors observed.

## Not yet verified

- Real camera inference on a person, model download under varied networks and real-world accuracy of knee rhythm heuristics.
- Browser/platform compatibility beyond this local browser session.

The preview screenshot is a procedural input demo. Automated camera tests use a simulated stream and SDK, not actual webcam frames. No measured FPS, inference latency, accuracy, users, GitHub stars or production usage claims are made.
