/** Tibetan-inspired visual palette; heuristics are artistic controls, not dance assessment. */
const TIBETAN_CONFIG = {
  name: 'Tibetan dance',
  palette: { gold: '#d4a843', vermilion: '#c43838', azurite: '#2a5a6e', malachite: '#3a6e3a', lampblack: '#10100e', ivory: '#e8d5a8' },
  speedToColor(speed) {
    const t = Math.max(0, Math.min(speed / 0.8, 1));
    if (t < 0.3) return this.palette.gold;
    if (t < 0.7) return this._lerpColor(this.palette.gold, this.palette.vermilion, (t - 0.3) / 0.4);
    return this.palette.vermilion;
  },
  speedToWidth(speed) { return 1.4 + Math.max(0, Math.min(speed / 0.8, 1)) * 3.6; },
  speedToAlpha(speed) { return 0.45 + Math.max(0, Math.min(speed / 0.8, 1)) * 0.45; },
  tracking: { minVisibility: 0.5, gapMs: 250, maxJump: 0.25 },
  tremor: { freqMin: 4, freqMax: 12, amplitudeMin: 0.003, windowMs: 1000, minWindowMs: 700, minSamples: 16 },
  tremorVisual: { amplitude: 2, frequency: 8 },
  mandala: { enabled: true, symmetry: 6, centerBias: 0.5 },
  trail: { maxPoints: 220, fadeRate: 0.991, minAlpha: 0.035 },
  _lerpColor(c1, c2, t) {
    const a = this._hexToRgb(c1), b = this._hexToRgb(c2);
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
  },
  _hexToRgb(hex) { return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); },
};
