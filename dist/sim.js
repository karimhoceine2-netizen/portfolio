// The crash test: 1,000 refunds, 8 computers, and you hold the off switch. Canvas 2D, no libraries.
// It shows the real difference between the two systems:
// - with Rewind every payment is written down, so another computer continues and never pays again
// - a normal agent forgets what the crashed computer did, starts over, and sometimes pays twice
window.CrashSim = function CrashSim(canvas, onCount) {
  const ctx = canvas.getContext("2d");
  const N = 1000, WORKERS = 8, SPAWN = 42; // refunds per second
  const TRAVEL = 0.75, WORK = 0.8, PAY_AT = 0.45, FLY = 0.55, DOWN = 1.7;
  const BLUE = "#5f7dff", CRASH = "#ff4b26";
  let W = 0, H = 0, L = {}, mode = "rewind";
  let cells, hit, orders, pays, sparks, rings, workers, queue, clock, spawnAcc, nextAuto, doneAt, crashes, paid, twice, handled;
  let raf = 0, last = 0, visible = false, paused = false, pointer = null, hover = -1;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  function reset() {
    cells = new Uint8Array(N); hit = new Float32Array(N).fill(-9);
    orders = []; pays = []; sparks = []; rings = [];
    workers = Array.from({ length: WORKERS }, (_, i) => ({ i, alive: true, back: 0, x: 0, y: 0, s: 1, heat: 0 }));
    queue = 0; clock = 0; spawnAcc = 0; nextAuto = 2.4; doneAt = 0; crashes = paid = twice = handled = 0;
    onCount(crashes, paid, twice);
  }

  function layout() {
    const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; canvas.width = W * d; canvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    const pad = Math.min(52, Math.max(18, W * 0.032));
    if (W > 760) {
      const cols = 25, rows = 40, gw = W * 0.37, gh = H - 40 - Math.max(170, H * 0.2), step = Math.min(gw / cols, gh / rows * 1.0);
      const c2 = step * cols < gw * 0.6 ? 40 : cols, r2 = N / c2, st = Math.min(gw / c2, gh / r2);
      L = { cols: c2, step: st, gx: W - pad - c2 * st, gy: Math.max(40, H * 0.07), cx: W * 0.33, cy: H * 0.655, rx: Math.min(W * 0.2, 330), ry: Math.min(H * 0.105, 110), size: 1 };
    } else {
      const copy = canvas.parentElement.querySelector(".stage-copy"), free = H - 176 - copy.offsetTop - copy.offsetHeight;
      const cols = free - ((W - pad * 2) / 40) * 25 < 96 ? 50 : 40, st = (W - pad * 2) / cols, gh = st * (N / cols); // short phones get a flatter grid
      L = { cols, step: st, gx: pad, gy: H - 176 - gh, cx: W * 0.5, cy: H - 176 - gh - Math.max(62, H * 0.085), rx: W * 0.34, ry: 34, size: 0.72 };
    }
    fit();
  }

  // Keep the ring in the free space between the text and what is below it
  function fit() {
    const copy = canvas.parentElement.querySelector(".stage-copy"), count = canvas.parentElement.querySelector(".stage-count");
    const top = copy.offsetTop + copy.offsetHeight, low = W > 760 ? count.offsetTop : L.gy, room = low - top;
    if (room < 40) return;
    L.ry = Math.max(16, Math.min(W > 760 ? 110 : 40, room / 2 - (W > 760 ? 46 : 34))); L.cy = top + room / 2;
  }

  const cell = (i) => ({ x: L.gx + (i % L.cols + 0.5) * L.step, y: L.gy + (Math.floor(i / L.cols) + 0.5) * L.step });
  const liveWorker = () => { const a = workers.filter((w) => w.alive); return a[Math.floor(Math.random() * a.length)]; };

  function send(o, fromX, fromY) {
    const w = liveWorker();
    o.state = "in"; o.t = 0; o.w = w ? w.i : -1; o.sx = fromX; o.sy = fromY; o.a = rnd(0, 6.28); o.bend = rnd(-60, 60) * L.size;
  }

  function crash(i, auto) {
    if (i == null) { const w = liveWorker(); if (!w) return; i = w.i; }
    const w = workers[i];
    if (!w || !w.alive || workers.filter((v) => v.alive).length < 2) return;
    w.alive = false; w.back = clock + DOWN; crashes++;
    if (!auto) nextAuto = clock + 4;
    rings.push({ x: w.x, y: w.y, t: 0 });
    for (let k = 0; k < 34; k++) { const a = rnd(0, 6.28), v = rnd(40, 330) * L.size; sparks.push({ x: w.x, y: w.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, l: rnd(0.35, 0.95) }); }
    for (const o of orders) {
      if (o.w !== i) continue;
      if (o.state === "work" && mode === "normal") o.paid = false; // nobody wrote it down
      o.moved = 1; send(o, o.x, o.y);
    }
    onCount(crashes, paid, twice);
  }

  function step(dt) {
    clock += dt;
    for (const w of workers) {
      const a = (w.i / WORKERS) * 6.2832 + clock * 0.16, z = Math.sin(a);
      w.x = L.cx + Math.cos(a) * L.rx; w.y = L.cy + z * L.ry; w.s = (0.84 + z * 0.2) * L.size; w.z = z;
      w.heat *= 1 - dt * 3;
      if (!w.alive && clock > w.back) { w.alive = true; w.heat = 1; }
    }
    spawnAcc += dt * SPAWN;
    while (spawnAcc > 1) {
      spawnAcc--;
      if (queue < N) { const o = { i: queue++, paid: false, moved: 0, x: -20, y: L.cy }; send(o, -20, L.cy + rnd(-1, 1) * L.ry * 1.6); orders.push(o); }
    }
    for (const o of orders) {
      o.t += dt;
      if (o.w < 0 || (o.state === "in" && !workers[o.w].alive)) { send(o, o.x, o.y); }
      const w = workers[o.w]; if (!w) continue;
      if (o.state === "in") {
        const p = Math.min(1, o.t / TRAVEL), e = ease(p);
        o.x = o.sx + (w.x - o.sx) * e; o.y = o.sy + (w.y - o.sy) * e + Math.sin(p * 3.1416) * o.bend;
        if (p >= 1) { o.state = "work"; o.t = 0; }
      } else {
        const a = o.a + o.t * 7, r = 27 * w.s;
        o.x = w.x + Math.cos(a) * r; o.y = w.y + Math.sin(a) * r * 0.72;
        if (!o.paid && o.t > PAY_AT) { o.paid = true; w.heat = 1; pays.push({ i: o.i, x: o.x, y: o.y, t: 0, b: rnd(-70, 70) * L.size }); }
        if (o.t > WORK) { o.dead = true; handled++; }
      }
    }
    orders = orders.filter((o) => !o.dead);
    let changed = false;
    for (const p of pays) {
      p.t += dt;
      if (p.t >= FLY && !p.dead) {
        p.dead = true; hit[p.i] = clock; changed = true;
        if (cells[p.i] === 0) { cells[p.i] = 1; paid++; } else if (cells[p.i] === 1) { cells[p.i] = 2; twice++; }
      }
    }
    pays = pays.filter((p) => !p.dead);
    if (changed) onCount(crashes, paid, twice);
    for (const s of sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 1 - dt * 2.6; s.vy *= 1 - dt * 2.6; }
    sparks = sparks.filter((s) => s.t < s.l);
    for (const r of rings) r.t += dt;
    rings = rings.filter((r) => r.t < 0.8);
    if (clock > nextAuto && handled < N) { crash(null, true); nextAuto = clock + rnd(1.3, 2.3); }
    if (handled >= N && !pays.length) { if (!doneAt) doneAt = clock; else if (clock - doneAt > 7) reset(); }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createRadialGradient(L.cx, L.cy, 0, L.cx, L.cy, L.rx * 2);
    g.addColorStop(0, "rgba(35,64,255,.30)"); g.addColorStop(1, "rgba(35,64,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // The 1,000 customers
    const q = L.step * 0.66;
    for (let i = 0; i < N; i++) {
      const c = cell(i), age = clock - hit[i], pop = age < 0.5 ? 1 - age / 0.5 : 0, st = cells[i];
      const s = q * (st === 2 ? 1.22 : 1) * (1 + pop * 0.42);
      ctx.fillStyle = st === 0 ? "rgba(255,255,255,.13)" : st === 2 ? CRASH : pop > 0.62 ? "#fff" : BLUE;
      ctx.fillRect(c.x - s / 2, c.y - s / 2, s, s);
    }
    // Ring the computers sit on
    ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(L.cx, L.cy, L.rx, L.ry, 0, 0, 6.2832); ctx.stroke();

    // Money on its way to a customer
    ctx.lineCap = "round";
    for (const p of pays) {
      const c = cell(p.i), at = (t) => { const e = ease(Math.max(0, Math.min(1, t))); return [p.x + (c.x - p.x) * e, p.y + (c.y - p.y) * e + Math.sin(e * 3.1416) * p.b]; };
      const k = p.t / FLY, a = at(k), b = at(k - 0.13), again = cells[p.i] === 1;
      ctx.strokeStyle = again ? CRASH : "rgba(190,204,255,.95)"; ctx.lineWidth = again ? 3 : 1.8;
      ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(a[0], a[1]); ctx.stroke();
    }
    // Computers, back to front
    for (const w of [...workers].sort((a, b) => a.z - b.z)) {
      const r = 15 * w.s, over = hover === w.i;
      if (w.alive) {
        ctx.fillStyle = `rgba(95,125,255,${0.2 + w.heat * 0.3})`; ctx.beginPath(); ctx.arc(w.x, w.y, r * (1.75 + w.heat * 0.35), 0, 6.2832); ctx.fill();
        ctx.fillStyle = over ? CRASH : "#fff"; ctx.beginPath(); ctx.arc(w.x, w.y, r * (over ? 1.2 : 1), 0, 6.2832); ctx.fill();
        ctx.strokeStyle = "#0b0c11"; ctx.lineWidth = 2.2 * w.s; // power sign
        ctx.beginPath(); ctx.arc(w.x, w.y + r * 0.06, r * 0.46, -0.9, 4.04); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(w.x, w.y - r * 0.6); ctx.lineTo(w.x, w.y - r * 0.05); ctx.stroke();
      } else {
        const p = 1 - (w.back - clock) / DOWN;
        ctx.strokeStyle = "rgba(255,75,38,.4)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(w.x, w.y, r, 0, 6.2832); ctx.stroke();
        ctx.strokeStyle = "#fff"; ctx.beginPath(); ctx.arc(w.x, w.y, r, -1.57, -1.57 + p * 6.2832); ctx.stroke();
      }
    }
    // Refund requests
    for (const o of orders) {
      ctx.fillStyle = o.moved ? "#ffb59f" : "#cfd7ff";
      ctx.beginPath(); ctx.arc(o.x, o.y, (o.moved ? 3.6 : 2.6) * Math.max(0.8, L.size), 0, 6.2832); ctx.fill();
    }
    for (const s of sparks) { ctx.globalAlpha = 1 - s.t / s.l; ctx.fillStyle = CRASH; ctx.fillRect(s.x - 1.8, s.y - 1.8, 3.6, 3.6); }
    ctx.globalAlpha = 1;
    for (const r of rings) { const k = r.t / 0.8, e = 1 - Math.pow(1 - k, 3); ctx.strokeStyle = `rgba(255,75,38,${1 - k})`; ctx.lineWidth = 3 * (1 - k) + 0.5; ctx.beginPath(); ctx.arc(r.x, r.y, 14 + e * 110 * L.size, 0, 6.2832); ctx.stroke(); }
  }

  function nearest(x, y) {
    let best = -1, bd = 40;
    for (const w of workers) { if (!w.alive) continue; const d = Math.hypot(w.x - x, w.y - y); if (d < bd) { bd = d; best = w.i; } }
    return best;
  }
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.04, (now - last) / 1000 || 0.016); last = now;
    step(dt);
    hover = pointer ? nearest(pointer.x, pointer.y) : -1;
    canvas.style.cursor = hover >= 0 ? "pointer" : "";
    draw(); tick();
  }
  function tick() { if (!raf && visible && !paused && !document.hidden) raf = requestAnimationFrame(frame); }

  canvas.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { const r = canvas.getBoundingClientRect(); pointer = { x: e.clientX - r.left, y: e.clientY - r.top }; } });
  canvas.addEventListener("pointerleave", () => { pointer = null; });
  canvas.addEventListener("click", (e) => { const r = canvas.getBoundingClientRect(), i = nearest(e.clientX - r.left, e.clientY - r.top); if (i >= 0) { crash(i); if (paused) draw(); } });
  document.addEventListener("visibilitychange", () => { last = performance.now(); tick(); });
  addEventListener("resize", () => { layout(); if (!raf) draw(); });

  layout(); reset(); step(0.016); draw();
  return {
    show(v) { if (v === visible) return; visible = v; last = performance.now(); tick(); },
    pause(v) { paused = v; last = performance.now(); tick(); },
    get paused() { return paused; },
    crash() { crash(null); if (paused) draw(); },
    mode(m) { mode = m; reset(); step(0.016); draw(); },
    skip(s) { for (let t = 0; t < s; t += 0.03) step(0.03); draw(); }, // used for the still picture when motion is reduced
    relayout() { layout(); draw(); },
  };
};
