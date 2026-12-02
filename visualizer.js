/** Bounded trails, pose-time velocities and frame-rate-independent drawing. */
class Visualizer {
  constructor(canvas, config) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.config = config;
    this.running = false;
    this.paused = false;
    this.frame = null;
    this.bounds = null;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.reset();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.reset();
    this.render(0);
  }

  setBounds(bounds) { this.bounds = bounds; this.reset(); }
  getBounds() { return this.bounds || { x: 0, y: 0, width: this.width, height: this.height }; }

  reset() {
    this.trails = { leftHand: [], rightHand: [], head: [] };
    this.previous = {};
    this.kneeHistory = [];
    this.tremorInfo = { freq: 0, amp: 0, intensity: 0 };
    this.tremorLevel = 0;
    this.speed = 0;
    this.lastPoseTime = null;
    this.lastFrameTime = null;
  }

  clear() { this.reset(); this.render(performance.now()); }
  start() {
    if (this.running) return;
    this.running = true;
    this.paused = false;
    this.lastFrameTime = null;
    const tick = now => {
      if (!this.running) return;
      if (!this.paused) this.render(now);
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
  stop() { this.running = false; cancelAnimationFrame(this.frame); this.frame = null; }
  setPaused(value) {
    this.paused = value;
    this.previous = {};
    this.kneeHistory = [];
    this.lastPoseTime = null;
    this.lastFrameTime = null;
  }

  valid(point) {
    return point && Number.isFinite(point.x) && Number.isFinite(point.y) &&
      point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1 &&
      Number.isFinite(point.visibility) && point.visibility >= this.config.tracking.minVisibility;
  }

  onPose(landmarks, now = performance.now()) {
    if (this.paused) return 0;
    const points = Array.isArray(landmarks) ? landmarks : [];
    const bounds = this.getBounds();
    const size = Math.min(bounds.width, bounds.height);
    const cx = bounds.x + bounds.width / 2, cy = bounds.y + bounds.height / 2;
    let count = 0, speed = 0;
    for (const [key, index] of [['leftHand', 15], ['rightHand', 16], ['head', 0]]) {
      const point = points[index], previous = this.previous[key];
      if (!this.valid(point)) { delete this.previous[key]; continue; }
      const distance = previous ? Math.hypot(point.x - previous.x, point.y - previous.y) : 0;
      const elapsed = previous ? now - previous.t : 0;
      const continuous = previous && elapsed > 0 && elapsed <= this.config.tracking.gapMs && distance <= this.config.tracking.maxJump;
      const velocity = continuous ? distance / (elapsed / 1000) : 0;
      const bias = 1 - this.config.mandala.centerBias * 0.15;
      // Contain the square coordinate plane: rotating trails cannot stretch on wide screens.
      this.trails[key].push({ x: cx + (0.5 - point.x) * size * bias, y: cy + (point.y - 0.5) * size * bias, speed: velocity, alpha: 1, break: !continuous });
      if (this.trails[key].length > this.config.trail.maxPoints) this.trails[key].shift();
      this.previous[key] = { x: point.x, y: point.y, t: now };
      speed = Math.max(speed, key === 'head' ? 0 : velocity);
      count++;
    }
    this.speed = speed;
    this.detectTremor(points[25], points[26], now);
    this.lastPoseTime = count ? now : this.lastPoseTime;
    return count;
  }

  detectTremor(left, right, now) {
    this.tremorInfo = { freq: 0, amp: 0, intensity: 0 };
    if (!this.valid(left) || !this.valid(right)) { this.kneeHistory = []; return; }
    const cfg = this.config.tremor;
    const last = this.kneeHistory[this.kneeHistory.length - 1];
    if (last && now - last.t > this.config.tracking.gapMs) this.kneeHistory = [];
    this.kneeHistory.push({ y: (left.y + right.y) / 2, t: now });
    this.kneeHistory = this.kneeHistory.filter(p => now - p.t <= cfg.windowMs).slice(-180);
    const samples = this.kneeHistory;
    if (samples.length < cfg.minSamples) return;
    const duration = (now - samples[0].t) / 1000;
    if (duration < cfg.minWindowMs / 1000) return;
    const ys = samples.map(p => p.y), mean = ys.reduce((a, b) => a + b, 0) / ys.length;
    const amp = Math.max(...ys) - Math.min(...ys);
    // Hysteresis rejects sub-threshold jitter around the mean.
    let sign = 0, crossings = 0;
    for (const y of ys) {
      const next = y > mean + cfg.amplitudeMin / 4 ? 1 : y < mean - cfg.amplitudeMin / 4 ? -1 : 0;
      if (next && sign && next !== sign) crossings++;
      if (next) sign = next;
    }
    const freq = crossings / 2 / duration;
    const gaps = samples.slice(1).map((p, i) => p.t - samples[i].t);
    const nyquist = 1000 / Math.max(...gaps) / 2;
    const detected = amp >= cfg.amplitudeMin && freq >= cfg.freqMin && freq <= cfg.freqMax && freq < nyquist;
    const intensity = detected ? Math.min(amp / (cfg.amplitudeMin * 5), 1) : 0;
    this.tremorInfo = { freq, amp, intensity };
    this.tremorLevel = Math.max(this.tremorLevel, intensity);
  }

  render(now) {
    const step = this.lastFrameTime === null ? 1 : Math.min((now - this.lastFrameTime) / (1000 / 60), 6);
    this.lastFrameTime = now;
    const ctx = this.ctx, bounds = this.getBounds();
    const cx = bounds.x + bounds.width / 2, cy = bounds.y + bounds.height / 2;
    ctx.fillStyle = this.config.palette.lampblack;
    ctx.fillRect(0, 0, this.width, this.height);
    const radius = Math.min(bounds.width, bounds.height) * 0.52;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(radius, 1));
    glow.addColorStop(0, 'rgba(119, 67, 24, 0.11)');
    glow.addColorStop(1, 'rgba(16, 16, 14, 0)');
    ctx.fillStyle = glow; ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
    ctx.save();
    ctx.beginPath(); ctx.rect(bounds.x, bounds.y, bounds.width, bounds.height); ctx.clip();
    ctx.translate(cx, cy);
    if (!this.reducedMotion && this.tremorLevel > 0.1) {
      const amp = this.config.tremorVisual.amplitude * this.tremorLevel;
      ctx.translate(Math.sin(now / 1000 * Math.PI * 2 * this.config.tremorVisual.frequency) * amp, 0);
    }
    if (this.tremorLevel > 0.1) {
      ctx.strokeStyle = `rgba(212,168,67,${this.tremorLevel * 0.12})`; ctx.lineWidth = 0.7;
      for (const ratio of [0.38, 0.65, 0.92]) { ctx.beginPath(); ctx.arc(0, 0, radius * ratio, 0, Math.PI * 2); ctx.stroke(); }
    }
    ctx.translate(-cx, -cy);
    for (const [key, trail] of Object.entries(this.trails)) {
      for (const p of trail) p.alpha *= this.config.trail.fadeRate ** step;
      while (trail.length && trail[0].alpha < this.config.trail.minAlpha) trail.shift();
      this.drawTrail(trail, cx, cy, key === 'head' ? 0.4 : 1);
    }
    ctx.restore();
    this.tremorLevel *= 0.95 ** step;
  }

  drawTrail(trail, cx, cy, intensity) {
    const ctx = this.ctx, cfg = this.config;
    const copies = cfg.mandala.enabled ? cfg.mandala.symmetry : 1;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let s = 0; s < copies; s++) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(s * Math.PI * 2 / copies); ctx.translate(-cx, -cy);
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1], b = trail[i];
        if (b.break) continue;
        ctx.globalAlpha = b.alpha * cfg.speedToAlpha(b.speed) * intensity;
        ctx.strokeStyle = cfg.speedToColor(b.speed); ctx.lineWidth = cfg.speedToWidth(b.speed) * intensity;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      ctx.restore();
    }
  }

  async save() {
    // Export an opaque artwork only: camera imagery is never composited.
    const blob = await new Promise(resolve => this.canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Could not generate the image. Please try again.');
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = `motion-loom-${new Date().toISOString().replace(/[:.]/g, '-')}.png`;
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
}
