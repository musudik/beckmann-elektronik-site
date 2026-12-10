/* Beckmann Elektronik – Bewegung & Effekte (Hero-Platine, Zähler, Einblenden).
   Rein dekorativ. Bei "Bewegung reduzieren" im Betriebssystem bleibt alles statisch. */
(() => {
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Hero: animierte Leiterbahnen mit Signalimpulsen ---------- */
function heroFx(canvas) {
  const hero = canvas.parentElement;
  const ctx = canvas.getContext('2d');
  const G = 26;                       // Rastermaß in px
  let W = 0, H = 0, dpr = 1, traces = [], pulses = [], flashes = [], base = null, raf = 0, last = 0, visible = true;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

  function build() {
    seed = 7; traces = [];
    const cols = Math.ceil(W / G), rows = Math.ceil(H / G);
    const n = Math.round(Math.min(46, Math.max(16, W * H / 26000)));
    for (let k = 0; k < n; k++) {
      // Bahnen bevorzugt in der rechten Hälfte, damit der Text ruhig bleibt
      let x = Math.floor((0.25 + 0.75 * Math.sqrt(rnd())) * cols), y = Math.floor(rnd() * rows);
      let d = [0, 2, 4, 6][Math.floor(rnd() * 4)];
      const pts = [[x * G, y * G]];
      const segs = 3 + Math.floor(rnd() * 4);
      for (let s = 0; s < segs; s++) {
        const len = 2 + Math.floor(rnd() * 6);
        x += DIRS[d][0] * len; y += DIRS[d][1] * len;
        pts.push([x * G, y * G]);
        d = (d + (rnd() < 0.5 ? 1 : 7)) % 8;      // 45°-Knick wie im Platinenlayout
      }
      let L = 0; const acc = [0];
      for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); acc.push(L); }
      traces.push({ pts, acc, L, w: rnd() < 0.25 ? 2.4 : 1.3 });
    }
    // statische Ebene: Raster + Bahnen + Lötaugen
    base = document.createElement('canvas'); base.width = canvas.width; base.height = canvas.height;
    const b = base.getContext('2d'); b.scale(dpr, dpr);
    b.fillStyle = 'rgba(127,169,203,.10)';
    for (let gx = 0; gx < W; gx += G) for (let gy = 0; gy < H; gy += G) b.fillRect(gx - .75, gy - .75, 1.5, 1.5);
    for (const t of traces) {
      const fade = 0.35 + 0.65 * (t.pts[0][0] / W);
      b.strokeStyle = `rgba(127,169,203,${0.20 * fade})`; b.lineWidth = t.w; b.lineJoin = 'round'; b.lineCap = 'round';
      b.beginPath(); t.pts.forEach(([px, py], i) => i ? b.lineTo(px, py) : b.moveTo(px, py)); b.stroke();
      for (const p of [t.pts[0], t.pts[t.pts.length - 1]]) {
        b.beginPath(); b.arc(p[0], p[1], 3.2, 0, 7); b.strokeStyle = `rgba(127,169,203,${0.34 * fade})`; b.lineWidth = 1.4; b.stroke();
      }
    }
  }

  function at(t, s) {
    let i = 1; while (i < t.acc.length - 1 && t.acc[i] < s) i++;
    const a = t.pts[i - 1], c = t.pts[i], seg = t.acc[i] - t.acc[i - 1] || 1, f = Math.min(1, Math.max(0, (s - t.acc[i - 1]) / seg));
    return [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f];
  }

  function spawn() {
    const t = traces[Math.floor(Math.random() * traces.length)];
    if (t) pulses.push({ t, s: 0, v: 140 + Math.random() * 160, rev: Math.random() < 0.5 });
  }

  function resize() {
    const r = hero.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
    if (!W || !H || !canvas.isConnected) return;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build(); pulses = []; flashes = [];
    draw(0);
  }

  function draw(dt) {
    if (!base || !base.width || !base.height) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(base, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduce) return;
    ctx.globalCompositeOperation = 'lighter';
    for (const p of pulses) {
      p.s += p.v * dt;
      const TR = 70, steps = 14;
      for (let k = 0; k < steps; k++) {
        const s = p.s - (k / steps) * TR; if (s < 0) break;
        const [x, y] = at(p.t, p.rev ? p.t.L - s : s);
        const a = (1 - k / steps);
        ctx.fillStyle = `rgba(79,200,245,${0.55 * a * a})`;
        ctx.beginPath(); ctx.arc(x, y, k ? 1.8 : 2.6, 0, 7); ctx.fill();
      }
      if (p.s <= p.t.L) {
        const [x, y] = at(p.t, p.rev ? p.t.L - p.s : p.s);
        const g = ctx.createRadialGradient(x, y, 0, x, y, 16);
        g.addColorStop(0, 'rgba(160,230,255,.85)'); g.addColorStop(1, 'rgba(4,130,176,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fill();
      }
    }
    for (const p of pulses) if (p.s > p.t.L && !p.done) { p.done = 1; const e = p.rev ? p.t.pts[0] : p.t.pts[p.t.pts.length - 1]; flashes.push({ x: e[0], y: e[1], age: 0 }); }
    pulses = pulses.filter(p => p.s < p.t.L + 70);
    for (const f of flashes) {
      f.age += dt; const k = f.age / 0.7;
      ctx.strokeStyle = `rgba(79,200,245,${0.6 * (1 - k)})`; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(f.x, f.y, 4 + k * 16, 0, 7); ctx.stroke();
    }
    flashes = flashes.filter(f => f.age < 0.7);
    ctx.globalCompositeOperation = 'source-over';
  }

  let acc = 0;
  function loop(ts) {
    if (!canvas.isConnected) return;                       // Seite gewechselt: Animation beenden
    const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0); last = ts;
    acc += dt; if (acc > 0.32 && pulses.length < 14) { acc = 0; spawn(); }
    draw(dt);
    raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
  }
  const start = () => { if (!raf && !reduce && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } };

  resize();
  new ResizeObserver(() => { cancelAnimationFrame(raf); raf = 0; resize(); start(); }).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(hero);
  document.addEventListener('visibilitychange', start);
  for (let i = 0; i < 5; i++) spawn(), pulses[i] && (pulses[i].s = Math.random() * pulses[i].t.L);
  start();

  // Lichtkegel folgt der Maus (nur mit Maus/Trackpad)
  if (!reduce && matchMedia('(pointer:fine)').matches) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', (e.clientX - r.left) + 'px'); hero.style.setProperty('--my', (e.clientY - r.top) + 'px');
      hero.classList.add('lit');
    });
    hero.addEventListener('pointerleave', () => hero.classList.remove('lit'));
  }
}


/* ---------- Zähler: 49.800+ zählt beim Erscheinen hoch ---------- */
function countUp(el) {
  const m = el.textContent.trim().match(/^(\d{1,3}(?:[.,]\d{3})+|\d+)(.*)$/);
  if (!m || reduce) return;
  const target = parseInt(m[1].replace(/[.,]/g, ''), 10), rest = m[2], sep = (m[1].match(/[.,]/) || [''])[0];
  const fmt = (v) => sep ? v.toLocaleString(sep === ',' ? 'en-US' : 'de-DE') : String(v);
  const t0 = performance.now(), D = 1600;
  el.textContent = fmt(0) + rest;
  const step = (now) => {
    const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(Math.round(target * e)) + rest;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- nach jedem Seitenaufbau ---------- */
window.beckmannMotion = function (root) {
  root.querySelectorAll('canvas.hero-fx').forEach(heroFx);
  if (window.beckmannStoryFx) root.querySelectorAll('[data-story]').forEach(window.beckmannStoryFx);
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((list) => list.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    if (e.target.matches('[data-count]')) countUp(e.target);
    else e.target.classList.add('in');
  }), { rootMargin: '0px 0px -8% 0px' });
  root.querySelectorAll('[data-count]').forEach(el => io.observe(el));
  if (!reduce) {
    root.querySelectorAll('.reveal').forEach(el => { el.classList.add('pre'); io.observe(el); });
  }
};
})();

/* ---------- Favicon: kurzer Stromimpuls über das Logo-Zeichen ----------
   Läuft beim Laden und wenn man in den Tab zurückkehrt. Funktioniert in Chrome, Edge und Firefox;
   Safari zeigt das Symbol ohne Bewegung. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const link = document.querySelector('link[rel=icon][type="image/svg+xml"]');
  if (!link) return;
  const still = link.href, N = 64;
  let full, mark, busy = false;
  const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  fetch(still).then(r => r.text()).then(async (svg) => {
    full = await loadImg('data:image/svg+xml,' + encodeURIComponent(svg));
    mark = await loadImg('data:image/svg+xml,' + encodeURIComponent(svg.replace(/<rect[^>]*\/>/, '')));
    play();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) play(); });
  }).catch(() => {});
  function play() {
    if (busy || !full) return; busy = true;
    const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
    const o = document.createElement('canvas'); o.width = o.height = N; const y = o.getContext('2d');
    const D = 1600, t0 = performance.now();
    const frame = (now) => {
      const k = Math.min(1, (now - t0) / D), pos = -0.4 + 1.8 * k;
      x.clearRect(0, 0, N, N); x.drawImage(full, 0, 0, N, N);
      y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, N, N); y.drawImage(mark, 0, 0, N, N);
      y.globalCompositeOperation = 'source-atop';
      const g = y.createLinearGradient(N * (pos - .3), N, N * (pos + .3), 0);
      g.addColorStop(0, 'rgba(94,193,236,0)'); g.addColorStop(.5, 'rgba(190,240,255,1)'); g.addColorStop(1, 'rgba(94,193,236,0)');
      y.fillStyle = g; y.fillRect(0, 0, N, N);
      x.drawImage(o, 0, 0);
      link.href = c.toDataURL('image/png');
      if (k < 1) setTimeout(() => requestAnimationFrame(frame), 50);
      else { link.href = still; busy = false; }
    };
    requestAnimationFrame(frame);
  }
})();
