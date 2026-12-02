(() => {
  'use strict';

  // ---------- Model ----------
  const RAD = Math.PI / 180;
  const FONT = 'system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif';
  const ALL = [...HEADSETS, REFERENCE];
  const find = (id) => ALL.find((h) => h.id === id);

  // Average pixels per degree: the pixels of one eye spread over the FOV of one eye. The quoted FOV is
  // for both eyes, so one eye sees (FOV + overlap) / 2. Overlap is 85° where not measured (Quest 3 80°,
  // Quest 3S 90°, Index 86°); it can't be more than the FOV.
  const OVERLAP = 85;
  const estimated = (h) => h.overlap === undefined;
  const avgPpd = (h) => h.w / ((h.fov + Math.min(h.overlap ?? OVERLAP, h.fov)) / 2);
  // What the scene is drawn at: the center of the lens, where the text is, if the maker publishes it.
  const ppd = (h) => h.ppd || h.center || avgPpd(h);
  // Snellen acuity: 20/20 resolves 1 arcmin (60 PPD); one pixel = 1/PPD degrees.
  const acuity = (h) => '20/' + Math.round(1200 / ppd(h));

  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem('vvc.' + k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem('vvc.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
  };

  function detectDisplay() {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(screen.width * dpr);
    const h = Math.round(screen.height * dpr);
    const guesses = DISPLAYS.filter((d) => d.detect !== false);
    const exact = guesses.find((d) => d.w === w && d.h === h);
    if (exact) return exact.id;
    // macOS scaling: the screen reports its "looks like" size, not the panel's.
    const scaled = guesses.find((d) => (d.scaled || []).some(([sw, sh]) => sw === screen.width && sh === screen.height));
    if (scaled) return scaled.id;
    // Otherwise the closest aspect ratio among screens of the same density class.
    const ar = screen.width / screen.height;
    const retina = dpr >= 2;
    const diff = (d) => Math.abs(d.w / d.h - ar);
    const close = guesses
      .filter((d) => diff(d) < 0.01 && (d.w / d.diag > 150) === retina)
      .sort((x, y) => diff(x) - diff(y))[0];
    return close ? close.id : 'mbp16';
  }

  const MODES = ['sharpness', 'motion', 'fast', 'fov'];
  const saved = (k, ok, fallback) => { const v = store.get(k); return ok(v) ? v : fallback; };
  const state = {
    a: saved('a', find, 'vision-pro'),
    b: saved('b', find, 'index'),
    mode: saved('mode', (v) => MODES.includes(v), 'sharpness'),
    display: saved('display', (v) => DISPLAYS.some((d) => d.id === v), null) || detectDisplay(),
    distance: saved('distance', (v) => v >= 30 && v <= 100, 50),
    split: 0.5,
  };
  // Never compare a headset with itself (e.g. from older saved settings).
  if (state.a === state.b) state.b = ALL.find((h) => h.id !== state.a).id;

  let displayHz = 60;
  let geo;

  // ---------- Motion helpers ----------
  const EASE = 'cubic-bezier(0.3, 0.7, 0.2, 1)';
  const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const easeOut = (t) => 1 - Math.pow(1 - t, 4);

  // Tween numbers with rAF; returns a cancel function.
  function tween(from, to, duration, onFrame) {
    if (reduceMotion()) { onFrame(to); return () => {}; }
    const t0 = performance.now();
    let id = 0;
    onFrame(from); // draw the first frame now, never an empty state
    const step = (now) => {
      const t = Math.min(1, (now - t0) / duration);
      onFrame(from + (to - from) * easeOut(t));
      if (t < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }

  const isOpen = (el) => !el.hidden && !el.dataset.closing;
  function show(el) {
    delete el.dataset.closing;
    el.getAnimations().forEach((a) => a.cancel());
    el.hidden = false;
  }
  function hide(el, instant = false) {
    if (el.hidden) return;
    if (instant || reduceMotion()) {
      el.getAnimations().forEach((a) => a.cancel());
      delete el.dataset.closing;
      el.hidden = true;
      return;
    }
    if (el.dataset.closing) return;
    el.dataset.closing = '1';
    const anim = el.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(0.97)' }], { duration: 140, easing: 'ease-in' });
    anim.onfinish = () => {
      if (el.dataset.closing) { el.hidden = true; delete el.dataset.closing; }
    };
  }

  // Converts the chosen display + viewing distance into angular units.
  function geometry() {
    const d = DISPLAYS.find((x) => x.id === state.display);
    const ppi = Math.hypot(d.w, d.h) / d.diag;
    const physW = d.w / ppi; // inches
    const distIn = state.distance / 2.54;
    const inPerDeg = 2 * distIn * Math.tan(0.5 * RAD);
    // screen.width is in CSS px, so it already reflects macOS scaling. Guard against
    // environments that report a fake screen (headless, some VMs): assume default scaling.
    const cssW = screen.width >= window.innerWidth ? screen.width : d.w / (d.w / d.diag > 150 ? 2 : 1);
    return {
      cssPerDeg: (cssW / physW) * inPerDeg,
      screenPPD: ppi * inPerDeg,
      screenFov: 2 * Math.atan(physW / 2 / distIn) / RAD,
    };
  }

  // ---------- Scene (all sizes in degrees) ----------
  const ridge = (x) => Math.max(0.08,
    0.7 + 0.45 * Math.sin(x * 0.19 + 1.3) + 0.3 * Math.sin(x * 0.53 + 0.4) +
    0.14 * Math.sin(x * 1.7 + 2.1) + 0.06 * Math.sin(x * 4.3) + 0.03 * Math.sin(x * 11.1 + 0.7));

  const TEXT_SCALE = 100; // px per degree used to lay out scene text
  const SNELLEN = [200, 100, 70, 50, 40, 30, 25, 20];
  const SLOAN = 'CDHKNORSVZ';
  const PARA = 'Small text shows the biggest difference between headsets. More pixels per degree give sharper letters and less eye strain.';
  const CAPTION = 'Captions and labels are often this small.';

  function drawScene(ctx, cw, ch, p, opts = {}) {
    const horizon = opts.horizon ?? 4;
    const cx = cw / 2, cy = ch / 2;
    const X = (d) => cx + d * p, Y = (d) => cy + d * p, S = (d) => d * p;
    const halfW = cw / 2 / p, halfH = ch / 2 / p;
    const hy = Y(horizon);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cw, ch);

    let g = ctx.createLinearGradient(0, Y(-halfH), 0, hy);
    g.addColorStop(0, '#4f8fd0');
    g.addColorStop(1, '#d9e8f4');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, hy);

    ctx.fillStyle = '#93a8bc';
    ctx.beginPath();
    ctx.moveTo(0, hy);
    const step = Math.max(0.02, 1 / p);
    for (let x = -halfW; x <= halfW + step; x += step) ctx.lineTo(X(x), Y(horizon - ridge(x)));
    ctx.lineTo(cw, hy);
    ctx.closePath();
    ctx.fill();

    g = ctx.createLinearGradient(0, hy, 0, Math.max(ch, hy + 1));
    g.addColorStop(0, '#c4cfc4');
    g.addColorStop(1, '#eef1ea');
    ctx.fillStyle = g;
    ctx.fillRect(0, hy, cw, ch - hy);

    // Floor grid: 1 m tiles seen from 1.6 m eye height.
    const K = 1 / RAD, eye = 1.6, far = 150, side = 60;
    // Fade lines into the haze near the horizon (about 8 m and beyond).
    const fade = ctx.createLinearGradient(0, hy, 0, Y(horizon + (K * eye) / 8));
    fade.addColorStop(0, 'rgba(30, 45, 60, 0)');
    fade.addColorStop(1, 'rgba(30, 45, 60, 0.35)');
    ctx.strokeStyle = fade;
    ctx.lineWidth = S(0.04);
    ctx.beginPath();
    for (let z = 1; z <= far; z++) {
      const y = Y(horizon + (K * eye) / z);
      if (y > ch + 2) continue;
      ctx.moveTo(X((-K * side) / z), y);
      ctx.lineTo(X((K * side) / z), y);
    }
    for (let x = -side; x <= side; x++) {
      ctx.moveTo(X(K * x), Y(horizon + K * eye));
      ctx.lineTo(X((K * x) / far), Y(horizon + (K * eye) / far));
    }
    ctx.stroke();

    if (opts.panels === false) return;

    // Text is laid out at a fixed scale and scaled down, so letter positions are identical
    // at every headset resolution (at tiny pixel sizes the browser rounds glyph widths).
    const text = (str, x, y, weight, size) => {
      ctx.save();
      ctx.setTransform(p / TEXT_SCALE, 0, 0, p / TEXT_SCALE, X(x), Y(y));
      ctx.font = `${weight} ${size * TEXT_SCALE}px ${FONT}`;
      ctx.fillText(str, 0, 0);
      ctx.restore();
    };
    const panel = (x, y, w, h) => {
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
      ctx.shadowBlur = S(0.5);
      ctx.shadowOffsetY = S(0.12);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.roundRect(X(x), Y(y), S(w), S(h), S(0.6));
      ctx.fill();
      ctx.restore();
    };
    // Layout (degrees): star | reading (center, split by the divider) | eye chart.
    const top = -5.5, height = 8;
    const STAR = { x: -15, w: 8 }, READ = { x: -6, w: 12 }, CHART = { x: 7, w: 8 };

    // Siemens star (ISO 12233 resolution target), 36 spokes.
    panel(STAR.x, top, STAR.w, height);
    {
      const sx = X(STAR.x + STAR.w / 2), sy = Y(top + height / 2), r = S(3.2), n = 36;
      ctx.fillStyle = '#1d1d1f';
      for (let i = 0; i < n; i += 2) {
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.arc(sx, sy, r, (i * 2 * Math.PI) / n, ((i + 1) * 2 * Math.PI) / n);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Reading panel, centered so each line is split between the two headsets.
    panel(READ.x, top, READ.w, height);
    {
      const pad = 0.8, maxW = READ.w - 2 * pad, left = READ.x + pad;
      const para = wrap(PARA, 400, 0.55, maxW);
      const caption = wrap(CAPTION, 400, 0.4, maxW);
      const total = 0.9 * 0.85 + 0.35 + para.length * 0.55 * 1.32 + 0.4 + caption.length * 0.4 * 1.35;
      let y = top + (height - total) / 2;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#1d1d1f';
      y += 0.9 * 0.85;
      text('Reading in VR', left, y, 700, 0.9);
      y += 0.35;
      for (const line of para) { y += 0.55 * 1.32; text(line, left, y, 400, 0.55); }
      y += 0.4;
      ctx.fillStyle = '#6e6e73';
      for (const line of caption) { y += 0.4 * 1.35; text(line, left, y, 400, 0.4); }
    }

    // Snellen chart: a 20/20 letter is 5 arcmin tall → 20/x letter = x/240 degrees.
    // Letters and 20/x labels form one group, centered in the panel.
    panel(CHART.x, top, CHART.w, height);
    {
      const cx = CHART.x + CHART.w / 2, lettersX = cx - 1.05, labelsX = cx + 0.65;
      const rows = SNELLEN.map((v) => ({ v, h: v / 240 }));
      const gap = (h) => Math.max(h * 0.9, 0.24);
      const total = rows.reduce((sum, r, i) => sum + r.h + (i ? gap(rows[i - 1].h) : 0), 0);
      let y = top + (height - total) / 2;
      ctx.textBaseline = 'alphabetic';
      rows.forEach((r, i) => {
        if (i) y += gap(rows[i - 1].h);
        y += r.h;
        const n = i + 1;
        ctx.fillStyle = '#1d1d1f';
        ctx.textAlign = 'center';
        const x0 = lettersX - ((2 * n - 1) * r.h) / 2;
        for (let k = 0; k < n; k++) {
          text(SLOAN[(i * 3 + k * 7) % 10], x0 + 2 * k * r.h + r.h / 2, y, 600, r.h / 0.72);
        }
        ctx.fillStyle = '#86868b';
        ctx.textAlign = 'left';
        text('20/' + r.v, labelsX, y, 500, 0.34);
      });
    }
  }

  // Line breaks are measured at a fixed scale, so every headset wraps text the same way
  // (measuring at each headset's tiny pixel size gives slightly different widths).
  const wrapCtx = document.createElement('canvas').getContext('2d');
  function wrap(text, weight, sizeDeg, maxWDeg) {
    const k = TEXT_SCALE;
    wrapCtx.font = `${weight} ${sizeDeg * k}px ${FONT}`;
    const lines = [];
    let line = '';
    for (const word of text.split(' ')) {
      const test = line ? line + ' ' + word : word;
      if (line && wrapCtx.measureText(test).width > maxWDeg * k) { lines.push(line); line = word; } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }


  // ---------- Sharpness ----------
  const $ = (s) => document.querySelector(s);
  const views = { sharpness: $('#view-sharpness'), motion: $('#view-motion'), fast: $('#view-fast'), fov: $('#view-fov') };
  const canvases = { a: $('#canvas-a'), b: $('#canvas-b') };
  const divider = $('#divider');

  function sizeCanvas(canvas, w, h, p) {
    const cw = Math.max(1, Math.round((w / geo.cssPerDeg) * p));
    const ch = Math.max(1, Math.round((h / geo.cssPerDeg) * p));
    canvas.width = cw;
    canvas.height = ch;
    return [cw, ch];
  }

  function renderSharpness() {
    // Layout size, not getBoundingClientRect: that includes the view's fade-in zoom and would draw the scene too small.
    const width = views.sharpness.clientWidth, height = views.sharpness.clientHeight;
    for (const side of ['a', 'b']) {
      const p = ppd(find(state[side]));
      const [cw, ch] = sizeCanvas(canvases[side], width, height, p);
      drawScene(canvases[side].getContext('2d'), cw, ch, p);
    }
    applySplit();
  }

  function applySplit() {
    const pct = (state.split * 100).toFixed(2) + '%';
    canvases.b.style.clipPath = `inset(0 0 0 ${pct})`;
    divider.style.left = pct;
    divider.setAttribute('aria-valuenow', Math.round(state.split * 100));
  }

  function setSplitFromX(clientX) {
    const r = views.sharpness.getBoundingClientRect();
    state.split = Math.min(0.98, Math.max(0.02, (clientX - r.left) / r.width));
    applySplit();
  }

  // Only the divider (line + knob, with a wider invisible grab area) is draggable.
  let grabOffset = 0;
  divider.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    divider.setPointerCapture(e.pointerId);
    views.sharpness.classList.add('dragging');
    grabOffset = e.clientX - divider.getBoundingClientRect().left; // no jump when grabbing off-center
  });
  divider.addEventListener('pointermove', (e) => {
    if (divider.hasPointerCapture(e.pointerId)) setSplitFromX(e.clientX - grabOffset);
  });
  const endDividerDrag = () => views.sharpness.classList.remove('dragging');
  divider.addEventListener('pointerup', endDividerDrag);
  divider.addEventListener('pointercancel', endDividerDrag);
  divider.addEventListener('lostpointercapture', endDividerDrag);
  divider.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 0.1 : 0.02;
    if (e.key === 'ArrowLeft') state.split = Math.max(0.02, state.split - step);
    else if (e.key === 'ArrowRight') state.split = Math.min(0.98, state.split + step);
    else return;
    e.preventDefault();
    applySplit();
  });

  // ---------- Motion ----------
  const SPEED = 16; // degrees per second — a slow head turn
  const lanes = {
    a: { canvas: $('#lane-a'), tag: $('#lane-tag-a'), bg: document.createElement('canvas') },
    b: { canvas: $('#lane-b'), tag: $('#lane-tag-b'), bg: document.createElement('canvas') },
  };
  let raf = 0;

  // Lane label: the name, then any detail in gray.
  function setTag(tag, name, detail) {
    tag.textContent = name;
    if (detail) tag.insertAdjacentHTML('beforeend', `<span class="muted">${detail}</span>`);
  }

  // Sizes a lane canvas for a headset and draws the scene behind the moving panel into L.bg.
  function setupLane(L, h) {
    const width = L.canvas.parentElement.clientWidth, height = L.canvas.parentElement.clientHeight;
    L.p = ppd(h);
    [L.cw, L.ch] = sizeCanvas(L.canvas, width, height, L.p);
    L.bg.width = L.cw;
    L.bg.height = L.ch;
    drawScene(L.bg.getContext('2d'), L.cw, L.ch, L.p, { panels: false, horizon: 2.4 });
  }

  function setupMotion() {
    for (const side of ['a', 'b']) {
      const L = lanes[side];
      const h = find(state[side]);
      setupLane(L, h);
      L.hz = h.hz ? Math.min(h.hz, displayHz) : 0;
      L.ctx = L.canvas.getContext('2d');
      // A headset faster than this screen can only be shown at the screen's rate; say so.
      setTag(L.tag, h.name, h.hz > displayHz ? `Shown at ${displayHz} Hz` : '');
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }

  function stopMotion() { cancelAnimationFrame(raf); raf = 0; }

  function tick(now) {
    const t = now / 1000;
    for (const side of ['a', 'b']) drawLane(lanes[side], t);
    raf = requestAnimationFrame(tick);
  }

  function drawLane(L, t) {
    const { ctx, cw, ch, p } = L;
    // Hold each frame for 1/Hz seconds, like the headset does.
    const tq = L.hz ? Math.floor(t * L.hz) / L.hz : t;
    const W = cw / p;
    const x = -W / 2 - MOVER.w + ((tq * SPEED) % (W + MOVER.w));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(L.bg, 0, 0);
    drawMover(ctx, cw, ch, p, x);
  }

  // The moving "Hello" panel, its left edge x degrees from the center.
  const MOVER = { w: 4.4, h: 2.6 };
  function drawMover(ctx, cw, ch, p, x) {
    const ow = MOVER.w, oh = MOVER.h;
    const X = (d) => cw / 2 + d * p, Y = (d) => ch / 2 + d * p, S = (d) => d * p;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.beginPath();
    ctx.roundRect(X(x), Y(-oh / 2), S(ow), S(oh), S(0.45));
    ctx.fill();
    ctx.fillStyle = '#1d1d1f';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `700 ${S(0.95)}px ${FONT}`;
    ctx.fillText('Hello', X(x + 0.5), Y(-oh / 2 + 1.25));
    ctx.fillStyle = '#6e6e73';
    ctx.font = `400 ${S(0.5)}px ${FONT}`;
    ctx.fillText('Moving text', X(x + 0.5), Y(-oh / 2 + 2.05));
  }

  function measureHz() {
    return new Promise((resolve) => {
      const ts = [];
      const f = (t) => {
        ts.push(t);
        if (ts.length < 45) return requestAnimationFrame(f);
        const d = ts.slice(1).map((v, i) => v - ts[i]).sort((x, y) => x - y);
        const hz = 1000 / d[d.length >> 1];
        const common = [30, 48, 50, 60, 72, 75, 90, 100, 120, 144, 165, 240];
        resolve(common.reduce((b, c) => (Math.abs(c - hz) < Math.abs(b - hz) ? c : b)));
      };
      requestAnimationFrame(f);
    });
  }

  // ---------- Fast motion ----------
  // Something moves past fast while the eyes stay still. A headset lights each frame only briefly,
  // so the eye sees separate copies, speed / Hz apart, instead of one smooth blur. The eye blends
  // what it saw over the last few tens of milliseconds, the newest most strongly.
  // Drawn as a still picture of that blend, so it looks the same on any screen.
  const FAST = 150; // degrees per second: a quick head turn or a hand swiping past
  const GLOW = 0.012; // seconds over which an older flash fades from view
  const fastLanes = {
    a: { canvas: $('#fast-a'), tag: $('#fast-tag-a'), bg: document.createElement('canvas') },
    b: { canvas: $('#fast-b'), tag: $('#fast-tag-b'), bg: document.createElement('canvas') },
  };
  const fastFrame = document.createElement('canvas');

  function renderFast() {
    for (const side of ['a', 'b']) {
      const L = fastLanes[side];
      const h = find(state[side]);
      setupLane(L, h);
      const { cw, ch, p } = L;
      fastFrame.width = cw;
      fastFrame.height = ch;
      const f = fastFrame.getContext('2d', { willReadFrequently: true });
      const ctx = L.canvas.getContext('2d');
      // Real world (20/20 Vision): light all the time, so about one sample per pixel of travel gives a smooth blur.
      const span = 3 * GLOW;
      let dt = h.hz ? 1 / h.hz : 1 / (FAST * p);
      let n = Math.ceil(span / dt);
      if (n > 240) { n = 240; dt = span / n; } // keeps the real-world blur quick to draw
      // Newest copy just right of center, so the trail behind it stays in view.
      const x0 = -MOVER.w / 2 + FAST * GLOW;
      // Only the area the copies cover changes; average it in floats (canvas alpha is 8-bit and bands).
      const bx = Math.max(0, Math.floor(cw / 2 + (x0 - FAST * (n - 1) * dt) * p) - 2);
      const by = Math.max(0, Math.floor(ch / 2 - (MOVER.h / 2) * p) - 2);
      const bw = Math.min(cw, Math.ceil(cw / 2 + (x0 + MOVER.w) * p) + 2) - bx;
      const bh = Math.min(ch, Math.ceil(ch / 2 + (MOVER.h / 2) * p) + 2) - by;
      ctx.drawImage(L.bg, 0, 0);
      if (bw > 0 && bh > 0) {
        const acc = new Float32Array(bw * bh * 4);
        let sum = 0;
        for (let k = 0; k < n; k++) {
          const w = Math.exp((-k * dt) / GLOW);
          sum += w;
          f.setTransform(1, 0, 0, 1, 0, 0);
          f.drawImage(L.bg, 0, 0);
          drawMover(f, cw, ch, p, x0 - FAST * k * dt);
          const px = f.getImageData(bx, by, bw, bh).data;
          for (let i = 0; i < px.length; i++) acc[i] += w * px[i];
        }
        const out = ctx.createImageData(bw, bh);
        for (let i = 0; i < acc.length; i++) out.data[i] = acc[i] / sum;
        ctx.putImageData(out, bx, by);
      }
      setTag(L.tag, h.name, h.hz ? `${h.hz} Hz, copies ${(FAST / h.hz).toFixed(1)}° apart` : 'Real world, smooth blur');
    }
  }

  // ---------- Field of view ----------
  // Drawn values tween toward the target, so wedges sweep and numbers count.
  const fovNow = { a: 0, b: 0, s: 0 };
  let stopFov = () => {};

  function renderFov(fromZero) {
    const target = { a: find(state.a).fov, b: find(state.b).fov, s: geo.screenFov };
    if (fromZero) Object.assign(fovNow, { a: 0, b: 0, s: target.s });
    const from = { ...fovNow };
    stopFov();
    stopFov = tween(0, 1, 650, (t) => {
      for (const k of ['a', 'b', 's']) fovNow[k] = from[k] + (target[k] - from[k]) * t;
      drawFov();
    });
    const a = find(state.a), b = find(state.b);
    $('#fov').setAttribute('aria-label', `${a.name} ${a.fov} degrees, ${b.name} ${b.fov} degrees`);
  }

  function drawFov() {
    const R = 100;
    const pt = (a, r = R) => [r * Math.sin(a * RAD), -r * Math.cos(a * RAD)].map((n) => n.toFixed(2));
    const wedge = (deg, cls) => {
      const [x1, y1] = pt(-deg / 2), [x2, y2] = pt(deg / 2);
      return `<path class="${cls}" d="M0 0L${x1} ${y1}A${R} ${R} 0 ${deg > 180 ? 1 : 0} 1 ${x2} ${y2}Z"/>`;
    };
    const label = (deg, dir, text, cls) => {
      const [x, y] = pt((dir * deg) / 2, R + 9);
      const anchor = Math.abs(deg / 2) < 8 ? 'middle' : dir < 0 ? 'end' : 'start';
      return `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="middle">${text}</text>`;
    };
    const sector = (a0, a1, cls) => {
      const [x1, y1] = pt(a0), [x2, y2] = pt(a1);
      return `<path class="${cls}" d="M0 0L${x1} ${y1}A${R} ${R} 0 0 1 ${x2} ${y2}Z"/>`;
    };
    const { a, b, s: sf } = fovNow;
    // No overlap: the area both headsets see is gray; only the extra strips of the wider one are blue.
    const lo = Math.min(a, b), hi = Math.max(a, b);
    const extra = hi - lo > 0.05;
    $('#fov').innerHTML =
      wedge(200, 'w-human') +
      wedge(sf, 'w-screen') +
      wedge(lo, 'w-shared') +
      (extra ? sector(-hi / 2, -lo / 2, 'w-extra') + sector(lo / 2, hi / 2, 'w-extra') : '') +
      `<circle class="head" r="5"/>` +
      label(200, -1, 'Human 200°', 't-muted') +
      label(sf, 1, `Screen ${Math.round(sf)}°`, 't-muted') +
      (hi >= 1 ? label(hi, -1, `${Math.round(hi)}°`, extra ? 't-extra' : 't-shared') : '') +
      (extra && lo >= 1 ? label(lo, 1, `${Math.round(lo)}°`, 't-shared') : '');
  }

  // ---------- Cards ----------
  const EMPHASIS = { sharpness: ['center', 'avg', 'acuity'], motion: ['hz'], fast: ['hz'], fov: ['fov'] };
  const STATS = [['center', 'Center'], ['avg', 'Average'], ['acuity', 'Eyesight'], ['fov', 'Field of View'], ['hz', 'Refresh Rate']];
  // Built once and updated in place, so dimming and color changes can transition.
  for (const side of ['a', 'b']) {
    $(`#stats-${side}`).innerHTML = STATS.map(([k, dt]) => `<div data-k="${k}"><dt>${dt}</dt><dd></dd></div>`).join('');
  }
  const shownIds = { a: null, b: null };

  function animateCardContent(side) {
    if (reduceMotion()) return;
    [$(`#name-${side}`), $(`#sub-${side}`), $(`#stats-${side}`)].forEach((el, i) =>
      el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
        { duration: 340, delay: i * 40, easing: EASE, fill: 'backwards' }));
  }

  function updateCards() {
    const swapped = shownIds.a === state.b && shownIds.b === state.a;
    for (const side of ['a', 'b']) {
      const h = find(state[side]);
      const other = find(state[side === 'a' ? 'b' : 'a']);
      $(`#name-${side}`).textContent = h.name;
      $(`#sub-${side}`).textContent = h.w ? `${h.w} × ${h.h} per eye` : 'Human eye reference';
      // Sharpness: the maker's center figure and the average; ~ marks an estimate, — not published.
      const PPD = '<small> PPD</small>';
      const values = {
        center: h.center || h.ppd ? Math.round(h.center || h.ppd) + PPD : '—',
        avg: h.w ? (estimated(h) ? '~' : '') + Math.round(avgPpd(h)) + PPD : '—',
        acuity: acuity(h),
        fov: `${h.fov}°`,
        hz: h.hz ? `${h.hz}<small> Hz</small>` : '—',
      };
      for (const div of $(`#stats-${side}`).children) {
        const k = div.dataset.k;
        div.querySelector('dd').innerHTML = values[k];
        if (k === 'center') div.title = h.w && !h.center ? 'The maker doesn’t publish a figure for the center of the lens' : '';
        div.classList.toggle('dim', !EMPHASIS[state.mode].includes(k));
        // In Field of View, the FOV value matches its part of the diagram: blue if this headset sees more.
        const fov = state.mode === 'fov' && k === 'fov';
        div.classList.toggle('fov-extra', fov && h.fov > other.fov);
        div.classList.toggle('fov-shared', fov && h.fov <= other.fov);
      }
      $(`#warn-${side}`).hidden = !(state.mode === 'sharpness' && ppd(h) > geo.screenPPD);
      $(`#tag-${side}`).textContent = h.name;
      // A swap has its own animation (cards trade places).
      if (shownIds[side] && shownIds[side] !== state[side] && !swapped) animateCardContent(side);
    }
    shownIds.a = state.a;
    shownIds.b = state.b;
  }

  // ---------- Render ----------
  let shownMode = null;

  // Cross-fade between views: the new one fades in with a slight zoom and blur.
  function switchView(from, to) {
    for (const [mode, el] of Object.entries(views)) {
      el.getAnimations().forEach((a) => a.cancel());
      el.hidden = mode !== to && mode !== from;
    }
    if (!from || reduceMotion()) { if (from) views[from].hidden = true; return; }
    const timing = { duration: 380, easing: EASE };
    views[to].animate([{ opacity: 0, transform: 'scale(1.015)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'none' }], timing);
    views[from].animate([{ opacity: 1 }, { opacity: 0 }], { ...timing, fill: 'forwards' }).onfinish = () => {
      if (shownMode !== from) views[from].hidden = true;
      views[from].getAnimations().forEach((a) => a.cancel());
    };
  }

  function render() {
    geo = geometry();
    const entering = shownMode !== state.mode;
    if (entering) { switchView(shownMode, state.mode); shownMode = state.mode; }
    // Glass adapts to what is behind it: the 3D scene is always bright.
    document.documentElement.classList.toggle('light', state.mode !== 'fov');
    updateCards();
    $('#name-display').textContent = DISPLAYS.find((d) => d.id === state.display).name;
    if (state.mode === 'motion') setupMotion(); else stopMotion();
    if (state.mode === 'sharpness') renderSharpness();
    if (state.mode === 'fast') renderFast();
    if (state.mode === 'fov') renderFov(entering);
  }

  // ---------- Controls ----------
  // Pop-up menus: custom so the full list always shows (native menus scroll near the screen edge).
  let openKey = null;
  const pickers = {};

  function setPicker(key, open, instant = false) {
    const { btn, menu, value } = pickers[key];
    if (open) show(menu); else hide(menu, instant);
    btn.setAttribute('aria-expanded', String(open));
    if (open) {
      if (openKey && openKey !== key) setPicker(openKey, false);
      openKey = key;
      for (const el of menu.querySelectorAll('.menu-item')) {
        el.setAttribute('aria-selected', String(el.dataset.id === value()));
      }
      menu.querySelector('[aria-selected="true"]')?.focus();
    } else if (openKey === key) {
      openKey = null;
    }
  }

  function choosePicker(key, id) {
    const { btn, value, onChoose } = pickers[key];
    // Picking an item closes the menu at once (like macOS); a fade would travel with a swapping card.
    setPicker(key, false, true);
    btn.focus();
    if (value() !== id) onChoose(id);
  }

  // groups: [[label, [{id, name}, ...]], ...]
  function createPicker(key, groups, value, onChoose) {
    const btn = $(`#pick-${key}`);
    const menu = $(`#menu-${key}`);
    pickers[key] = { btn, menu, value, onChoose };
    menu.innerHTML = groups
      .map(([label, list]) =>
        `<div class="menu-label" role="presentation">${label}</div>` +
        list.map((o) => `<div class="menu-item" role="option" tabindex="-1" data-id="${o.id}">${o.name}</div>`).join(''))
      .join('');
    btn.addEventListener('click', () => setPicker(key, !isOpen(menu)));
    menu.addEventListener('click', (e) => {
      const item = e.target.closest('.menu-item');
      if (item) choosePicker(key, item.dataset.id);
    });
    menu.addEventListener('pointermove', (e) => {
      const item = e.target.closest('.menu-item');
      if (item && document.activeElement !== item) item.focus();
    });
    menu.addEventListener('keydown', (e) => {
      const list = [...menu.querySelectorAll('.menu-item')];
      const i = list.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') list[Math.min(list.length - 1, i + 1)].focus();
      else if (e.key === 'ArrowUp') list[Math.max(0, i - 1)].focus();
      else if (e.key === 'Home') list[0].focus();
      else if (e.key === 'End') list[list.length - 1].focus();
      else if ((e.key === 'Enter' || e.key === ' ') && i >= 0) choosePicker(key, list[i].dataset.id);
      else if (e.key === 'Escape') { e.stopPropagation(); setPicker(key, false); btn.focus(); }
      else if (e.key === 'Tab') setPicker(key, false);
      else return;
      e.preventDefault();
    });
  }

  // Cards trade places on screen (FLIP), so a swap is easy to follow.
  function animateSwap() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const a = $('.card[data-side="a"]'), b = $('.card[data-side="b"]');
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    const dx = rb.left - ra.left, dy = rb.top - ra.top;
    const timing = { duration: 450, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)' };
    a.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], timing);
    b.animate([{ transform: `translate(${-dx}px, ${-dy}px)` }, { transform: 'none' }], timing);
  }

  const OTHER = { a: 'b', b: 'a' };
  for (const side of ['a', 'b']) {
    const other = OTHER[side];
    createPicker(side, [['Headsets', HEADSETS], ['Reference', [REFERENCE]]], () => state[side], (id) => {
      const swap = id === state[other];
      if (swap) {
        state[other] = state[side];
        store.set(other, state[other]);
      }
      state[side] = id;
      store.set(side, id);
      render();
      if (swap) animateSwap();
    });
  }
  const isOther = (d) => /Monitor|Laptop/.test(d.name);
  createPicker('display', [['Apple', DISPLAYS.filter((d) => !isOther(d))], ['Other', DISPLAYS.filter(isOther)]], () => state.display, (id) => {
    state.display = id;
    store.set('display', id);
    render();
  });
  document.addEventListener('pointerdown', (e) => {
    if (openKey && !e.target.closest('.picker')) setPicker(openKey, false);
  });

  const seg = $('.segmented');
  const thumb = seg.querySelector('.thumb');
  const moveThumb = () => {
    const label = seg.querySelector('input:checked').parentElement;
    thumb.style.left = label.offsetLeft + 'px';
    thumb.style.width = label.offsetWidth + 'px';
  };
  seg.querySelector(`input[value="${state.mode}"]`).checked = true;

  // Bold text is wider: each label reserves its bold width (see CSS), so nothing shifts on select.
  for (const span of seg.querySelectorAll('label span')) span.dataset.text = span.textContent;

  // While held or moving, the thumb lifts into clear glass, then settles (iOS 26 Liquid Glass).
  let liftTimer = 0;
  const lift = () => {
    if (reduceMotion()) return;
    seg.classList.add('moving');
    clearTimeout(liftTimer);
    liftTimer = setTimeout(() => seg.classList.remove('moving'), 320);
  };

  // Drag the selected segment, like iOS: it stays centered under the pointer and snaps to the nearest tab.
  const segLabels = [...seg.querySelectorAll('label')];
  const labelNear = (center) => segLabels.reduce((best, l) =>
    Math.abs(l.offsetLeft + l.offsetWidth / 2 - center) < Math.abs(best.offsetLeft + best.offsetWidth / 2 - center) ? l : best);
  let segDrag = null;
  let suppressClick = false;
  seg.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const r = thumb.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right) return;
    const center = thumb.offsetLeft + thumb.offsetWidth / 2;
    segDrag = { x: e.clientX, start: center, center, moved: false };
    seg.setPointerCapture(e.pointerId);
    seg.classList.add('pressed');
  });
  seg.addEventListener('pointermove', (e) => {
    if (!segDrag) return;
    const dx = e.clientX - segDrag.x;
    if (!segDrag.moved && Math.abs(dx) < 3) return;
    segDrag.moved = true;
    seg.classList.add('dragging');
    const width = labelNear(segDrag.start + dx).offsetWidth;
    const center = Math.min(seg.clientWidth - 3 - width / 2, Math.max(3 + width / 2, segDrag.start + dx));
    segDrag.center = center;
    thumb.style.width = width + 'px';
    thumb.style.left = center - width / 2 + 'px';
  });
  const endSegDrag = () => {
    if (!segDrag) return;
    const { moved, center } = segDrag;
    segDrag = null;
    seg.classList.remove('pressed', 'dragging');
    if (!moved) return;
    suppressClick = true;
    setTimeout(() => { suppressClick = false; });
    const input = labelNear(center).querySelector('input');
    if (input.checked) { lift(); moveThumb(); }
    else { input.checked = true; input.dispatchEvent(new Event('change', { bubbles: true })); }
  };
  seg.addEventListener('pointerup', endSegDrag);
  seg.addEventListener('pointercancel', endSegDrag);
  seg.addEventListener('lostpointercapture', endSegDrag);
  seg.addEventListener('click', (e) => { if (suppressClick) { e.preventDefault(); e.stopPropagation(); } }, true);

  seg.addEventListener('change', (e) => {
    state.mode = e.target.value;
    store.set('mode', state.mode);
    lift();
    moveThumb();
    render();
  });

  const dist = $('#distance');
  const distOut = $('#distance-out');
  const syncDistance = () => {
    dist.value = state.distance;
    distOut.textContent = `${state.distance} cm`;
    dist.style.setProperty('--p', ((state.distance - dist.min) / (dist.max - dist.min)) * 100 + '%');
  };
  dist.addEventListener('input', () => {
    state.distance = Number(dist.value);
    store.set('distance', state.distance);
    syncDistance();
    scheduleRender();
  });

  const btn = $('#settings-btn');
  const pop = $('#settings');
  const setPopover = (open) => {
    if (open) show(pop); else { if (openKey === 'display') setPicker('display', false); hide(pop); }
    btn.setAttribute('aria-expanded', String(open));
  };
  btn.addEventListener('click', () => setPopover(!isOpen(pop)));
  document.addEventListener('pointerdown', (e) => { if (isOpen(pop) && !pop.contains(e.target) && !btn.contains(e.target)) setPopover(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen(pop)) { setPopover(false); btn.focus(); } });

  let pending = 0;
  function scheduleRender() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(render);
  }
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { moveThumb(); render(); }, 80);
  });

  // ---------- Start ----------
  const hashMode = location.hash.slice(1);
  if (MODES.includes(hashMode)) {
    state.mode = hashMode;
    seg.querySelector(`input[value="${hashMode}"]`).checked = true;
  }
  syncDistance();
  render();
  document.fonts?.ready.then(() => { moveThumb(); requestAnimationFrame(() => seg.classList.add('ready')); });
  // Allow transitions only after the first frames are painted in their final state.
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('preload')));
  moveThumb();
  measureHz().then((hz) => { displayHz = hz; if (state.mode === 'motion') setupMotion(); });
})();
