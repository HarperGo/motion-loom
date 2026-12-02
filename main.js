(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const video = $('video'), canvas = $('canvas'), home = $('start-screen'), studio = $('studio');
  const viz = new Visualizer(canvas, TIBETAN_CONFIG);
  const POSE_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5.1675469404/';
  let session = null, loader = null, previewFrame = null, previewTime = 0, inStudio = false;
  let toastTimer = null;

  function status(message) { $('status-msg').textContent = message; $('status-msg').hidden = !message; }
  function toast(message) { clearTimeout(toastTimer); $('toast').textContent = message; toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 3500); }
  function timeout(promise, ms, message) {
    let timer;
    return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); })]).finally(() => clearTimeout(timer));
  }

  function layoutPreview() {
    if (inStudio) return;
    const rect = document.querySelector('.art-window').getBoundingClientRect();
    viz.setBounds({ x: rect.left, y: rect.top, width: rect.width, height: rect.height });
    for (let i = 0; i < 170; i++) viz.onPose(createDemoPose(i / 30), i * 1000 / 30);
    viz.render(performance.now());
  }

  function startPreview() {
    cancelAnimationFrame(previewFrame);
    viz.stop(); viz.setPaused(false); layoutPreview();
    // layoutPreview prefills the composition, including in background tabs.
    previewTime = 170 / 30;
    viz.render(performance.now());
    let previous = null, lastSample = 0;
    const frame = now => {
      if (inStudio) return;
      const dt = previous === null ? 0 : Math.min((now - previous) / 1000, 0.1);
      previous = now;
      if (!viz.reducedMotion && !document.hidden) {
        previewTime += dt;
        if (now - lastSample >= 1000 / 30) { viz.onPose(createDemoPose(previewTime), now); lastSample = now; }
        viz.render(now);
      }
      previewFrame = requestAnimationFrame(frame);
    };
    previewFrame = requestAnimationFrame(frame);
  }

  function dispose(current) {
    if (!current || current.cancelled) return;
    current.cancelled = true;
    cancelAnimationFrame(current.frame);
    if (current.stream) current.stream.getTracks().forEach(track => track.stop());
    if (video.srcObject === current.stream) { video.pause(); video.srcObject = null; }
    // Never close the WASM model while initialize/send is still using it.
    if (current.model) Promise.resolve(current.pending).catch(() => {}).then(() => current.model.close()).catch(() => {});
  }

  function leave(message = '', focus = true) {
    const current = session; session = null; dispose(current);
    viz.stop(); inStudio = false;
    home.hidden = false; studio.hidden = true; document.body.classList.remove('in-studio');
    $('start-btn').disabled = false; $('start-btn').textContent = 'Create with camera ↗'; $('cancel-btn').hidden = true;
    status(message); startPreview();
    if (focus) $('demo-btn').focus({ preventScroll: true });
  }

  function enter(mode) {
    cancelAnimationFrame(previewFrame); viz.stop(); viz.setBounds(null); viz.setPaused(false);
    inStudio = true; home.hidden = true; studio.hidden = false; document.body.classList.add('in-studio');
    status(''); $('cancel-btn').hidden = true; $('start-btn').disabled = false;
    $('mode-label').textContent = mode === 'demo' ? 'Demo · Generated motion' : 'Live · Camera input';
    $('studio-hint').textContent = mode === 'demo' ? 'These trails are generated. Pause to save a moment of motion.' : 'Keep both hands in view. Good lighting and a clear view help tracking.';
    $('pause-btn').textContent = 'Pause'; $('pause-btn').setAttribute('aria-pressed', 'false');
    $('info-speed').textContent = '—'; $('info-tremor').textContent = '—'; $('toast').textContent = '';
    $('tracking-status').textContent = mode === 'demo' ? 'Demo in motion' : 'Looking for body landmarks…';
    viz.start(); $('pause-btn').focus({ preventScroll: true });
  }

  function loadPose() {
    if (window.Pose) return Promise.resolve();
    if (!loader) {
      loader = new Promise((resolve, reject) => {
        const script = document.createElement('script'); script.src = POSE_BASE + 'pose.js'; script.crossOrigin = 'anonymous';
        script.onload = () => typeof window.Pose === 'function' ? resolve() : reject(new Error('The pose script could not initialize.'));
        script.onerror = () => { script.remove(); reject(new Error('Model script download failed. Check your connection or explore the demo.')); };
        document.head.append(script);
      }).catch(error => { loader = null; throw error; });
    }
    return loader;
  }

  function updateInfo(count) {
    $('tracking-status').textContent = count ? `Tracking ${count} drawing landmarks` : 'No reliable movement detected. Adjust your position or lighting.';
    $('info-speed').textContent = count ? (viz.speed < 0.1 ? 'Gentle' : viz.speed < 0.5 ? 'Flowing' : 'Energetic') : '—';
    $('info-tremor').textContent = viz.tremorInfo.intensity > 0 ? `${viz.tremorInfo.freq.toFixed(1)} Hz` : '—';
  }

  function describeError(error) {
    const messages = {
      NotAllowedError: 'Camera permission is off. Allow access in your browser, or explore the demo.',
      NotFoundError: 'No camera was found. You can still explore the demo.',
      NotReadableError: 'Your camera may be in use by another app. Close it there and try again.',
      SecurityError: 'Open this page on localhost or HTTPS to use the camera.',
    };
    return messages[error.name] || error.message || 'Could not start. Please try again or explore the demo.';
  }

  async function startCamera() {
    if (session) return;
    const current = { mode: 'camera', cancelled: false, frame: null, model: null, stream: null, pending: null };
    session = current;
    $('start-btn').disabled = true; $('start-btn').textContent = 'Getting ready…'; $('cancel-btn').hidden = false;
    status('Please allow camera access. You can cancel anytime and explore the demo.');
    const active = () => session === current && !current.cancelled;
    try {
      if (!window.isSecureContext) throw Object.assign(new Error(), { name: 'SecurityError' });
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser does not support camera access. Try Chrome or Edge, or explore the demo.');
      await timeout((async () => {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }, audio: false });
        if (!active()) { stream.getTracks().forEach(track => track.stop()); return; }
        current.stream = stream; video.srcObject = stream;
        stream.getVideoTracks().forEach(track => track.addEventListener('ended', () => { if (active()) leave('The camera disconnected. Reconnect it or explore the demo.'); }));
        await video.play();
        if (!active()) return;
        status('Downloading and initializing the pose model. The first load may take a moment…');
        await loadPose();
        if (!active()) return;
        const model = new window.Pose({ locateFile: file => POSE_BASE + file });
        current.model = model;
        model.setOptions({ modelComplexity: 1, smoothLandmarks: true, enableSegmentation: false, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
        model.onResults(results => { if (active() && !viz.paused) updateInfo(viz.onPose(results.poseLandmarks || [])); });
        current.pending = model.initialize(); await current.pending;
        if (!active()) return;
        enter('camera');
        const frame = async () => {
          if (!active()) return;
          try {
            if (!viz.paused && !document.hidden && video.readyState >= 2) {
              current.pending = model.send({ image: video }); await current.pending;
            }
          } catch (error) { if (active()) leave(`Motion tracking stopped: ${describeError(error)}`); return; }
          if (active()) current.frame = requestAnimationFrame(frame);
        };
        current.frame = requestAnimationFrame(frame);
      })(), 45000, 'Camera or model loading timed out. Check your permissions and connection, or explore the demo.');
    } catch (error) { if (active()) leave(describeError(error)); }
  }

  function startDemo() {
    const old = session; session = null; dispose(old);
    const current = { mode: 'demo', cancelled: false, frame: null }; session = current;
    enter('demo'); let elapsed = 0, previous = null, lastSample = 0;
    for (let i = 0; i < 100; i++) viz.onPose(createDemoPose(i / 30), i * 1000 / 30);
    elapsed = 100 / 30;
    const frame = now => {
      if (session !== current || current.cancelled) return;
      const dt = previous === null ? 0 : Math.min((now - previous) / 1000, 0.1); previous = now;
      if (!viz.paused && !document.hidden) {
        elapsed += dt;
        if (now - lastSample >= 1000 / 30) { updateInfo(viz.onPose(createDemoPose(elapsed), now)); lastSample = now; }
      }
      current.frame = requestAnimationFrame(frame);
    };
    current.frame = requestAnimationFrame(frame);
  }

  function pause() {
    viz.setPaused(!viz.paused);
    $('pause-btn').textContent = viz.paused ? 'Resume' : 'Pause';
    $('pause-btn').setAttribute('aria-pressed', String(viz.paused));
    $('tracking-status').textContent = viz.paused ? 'Canvas paused' : session?.mode === 'demo' ? 'Demo in motion' : 'Looking for body landmarks…';
  }
  async function save() {
    $('save-btn').disabled = true;
    try { await viz.save(); toast('Artwork generated. Check your browser downloads.'); }
    catch (error) { toast(error.message); }
    finally { $('save-btn').disabled = false; }
  }
  $('start-btn').addEventListener('click', startCamera);
  $('demo-btn').addEventListener('click', startDemo);
  $('cancel-btn').addEventListener('click', () => leave('Cancelled. You can try again anytime or explore the demo.'));
  $('stop-btn').addEventListener('click', () => leave());
  $('pause-btn').addEventListener('click', pause);
  $('clear-btn').addEventListener('click', () => { viz.clear(); $('info-speed').textContent = '—'; $('info-tremor').textContent = '—'; toast('Canvas cleared'); });
  $('save-btn').addEventListener('click', save);
  document.addEventListener('keydown', event => {
    if (!inStudio || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Escape') { leave(); return; }
    if (/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(event.target.tagName)) return;
    if (event.code === 'Space') { event.preventDefault(); pause(); }
    if (event.key.toLowerCase() === 's') { event.preventDefault(); save(); }
  });
  window.addEventListener('resize', layoutPreview);
  window.addEventListener('scroll', layoutPreview, { passive: true });
  window.addEventListener('pagehide', () => { dispose(session); session = null; cancelAnimationFrame(previewFrame); viz.stop(); });
  window.addEventListener('pageshow', event => { if (event.persisted) leave('', false); });
  startPreview();
})();
