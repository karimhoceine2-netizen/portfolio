// Karim Hoceine. Plain JS, no libraries.
(() => {
  const calm = document.documentElement.classList.contains("calm");
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const inout = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* ---------- Contact address: one source, see <body data-email> ---------- */
  const email = document.body.dataset.email;
  $$("[data-mail]").forEach((a) => { a.href = "mailto:" + email; if ("mailText" in a.dataset) a.textContent = email; });
  const toast = $("#toast");
  let toastTimer;
  $("#copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(email); toast.textContent = "Email copied"; } catch { toast.textContent = email; }
    toast.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("on"), 2200);
  });

  /* ---------- Crash test ---------- */
  const out = { c: $("#c-crash"), p: $("#c-paid"), t: $("#c-twice") };
  const sim = CrashSim($("#sim"), (c, p, t) => {
    out.c.textContent = c; out.p.textContent = p.toLocaleString("en-US"); out.t.textContent = t;
    out.t.parentElement.classList.toggle("bad", t > 0);
  });
  const pauseBtn = $("#pause");
  const setPause = (v) => { sim.pause(v); pauseBtn.textContent = v ? "Play" : "Pause"; };
  pauseBtn.addEventListener("click", () => setPause(!sim.paused));
  $("#crash").addEventListener("click", () => sim.crash());
  $$("[data-mode]").forEach((b) => b.addEventListener("click", () => {
    $$("[data-mode]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    sim.mode(b.dataset.mode);
  }));

  /* ---------- Hero: the tile follows the mouse, then grows to full screen ---------- */
  const hero = $("#hero"), stage = $("#stage"), ui = $("#stage-ui"), reel = $("#reel");
  const l1 = $(".hl-1"), l2 = $(".hl-2"), side = $(".hero-side"), topbar = $(".top"), foot = $(".hero-foot"), title = $(".hero-title");
  let vw = 0, vh = 0, tile = {}, prog = -1, mx = 0, mxT = 0, my = 0, myT = 0, heroOn = true, heroRaf = 0;

  function measure() {
    vw = document.documentElement.clientWidth; vh = $(".pin").clientHeight;
    if (calm) return;
    const small = vw <= 760, top = small ? 78 : 92;
    const roof = (small ? side : title).getBoundingClientRect().top - $(".pin").getBoundingClientRect().top;
    const room = roof - top - (small ? 18 : 22);
    const h = Math.max(120, Math.min(room, small ? vw * 0.72 : vw * 0.3)), w = Math.min(h * 1.6, vw * (small ? 1 : 0.6) - (small ? 36 : 0));
    tile = { w, h, y: top + (room - h) / 2, x: small ? (vw - w) / 2 : clamp(vw * 0.5, 0, vw - w - 60), swing: small ? 0 : Math.max(0, Math.min((vw - w) / 2 - 40, vw * 0.13)) };
    reel.style.width = w + "px"; reel.style.height = h + "px";
    prog = -1;
  }
  function heroFrame() {
    heroRaf = 0;
    const target = clamp(-hero.getBoundingClientRect().top / (vh * 1.05));
    const next = prog < 0 ? target : Math.abs(target - prog) < 0.0006 ? target : lerp(prog, target, 0.2);
    mx = lerp(mx, mxT, 0.075); my = lerp(my, myT, 0.075);
    const p = next, e = inout(p), free = 1 - e;
    const x = lerp(tile.x + mx * tile.swing, 0, e), y = lerp(tile.y + my * 10, 0, e);
    const w = lerp(tile.w, vw, e), h = lerp(tile.h, vh, e);
    stage.style.clipPath = `inset(${y.toFixed(1)}px ${(vw - x - w).toFixed(1)}px ${(vh - y - h).toFixed(1)}px ${x.toFixed(1)}px round ${(18 * free).toFixed(1)}px)`;
    const s = Math.max(w / tile.w, h / tile.h);
    reel.style.transform = `translate(${(x + (w - tile.w * s) / 2).toFixed(1)}px, ${(y + (h - tile.h * s) / 2).toFixed(1)}px) scale(${s.toFixed(4)})`;
    reel.style.opacity = 1 - clamp((p - 0.42) / 0.3);
    reel.style.visibility = p > 0.73 ? "hidden" : "";
    l1.style.transform = `translateX(${(-e * 70).toFixed(2)}vw)`; l2.style.transform = `translateX(${(e * 70).toFixed(2)}vw)`;
    side.style.opacity = foot.style.opacity = 1 - clamp(p / 0.3); topbar.style.opacity = 1 - clamp((p - 0.12) / 0.2);
    const u = clamp((p - 0.72) / 0.24);
    ui.style.opacity = u; ui.style.transform = `translateY(${((1 - u) * 26).toFixed(1)}px)`;
    ui.classList.toggle("live", u > 0.05);
    sim.show(heroOn && p > 0.4);
    prog = next;
    if (heroOn) heroRaf = requestAnimationFrame(heroFrame);
  }

  if (calm) {
    ui.classList.add("live"); ui.style.opacity = 1;
    measure(); sim.relayout(); sim.skip(12); setPause(true); sim.show(true);
  } else {
    const shots = $$("img", reel), name = $("#reel-name");
    let at = 0, turns = 0;
    addEventListener("load", () => shots.forEach((i) => { if (i.dataset.src) i.src = i.dataset.src; }));
    setInterval(() => {
      if (!heroOn || prog > 0.4 || document.hidden || turns > shots.length * 3) return;
      const n = (at + 1) % shots.length;
      if (!shots[n].complete || !shots[n].naturalWidth) return;
      shots.forEach((i) => i.classList.remove("was", "on"));
      shots[at].classList.add("was"); void shots[n].offsetWidth; shots[n].classList.add("on");
      setTimeout(() => { name.textContent = shots[n].dataset.name; }, 330); at = n; turns++;
    }, 1500);
    if (fine) addEventListener("pointermove", (e) => { mxT = (e.clientX / vw - 0.5) * 2; myT = (e.clientY / vh - 0.5) * 2; }, { passive: true });
    measure(); heroFrame();
    document.fonts?.ready.then(measure);
    new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn && !heroRaf) heroFrame(); if (!heroOn) sim.show(false); }).observe(hero);
  }

  /* ---------- Work: scrolling down moves the track sideways ---------- */
  const work = $("#work"), track = $("#track"), bar = $("#work-bar"), panels = $$(".panel");
  const sideways = matchMedia("(min-width: 1000px) and (min-height: 600px)");
  let shift = 0, centers = [];
  function measureWork() {
    const on = sideways.matches && !calm;
    if (!on) { work.style.height = ""; track.style.transform = ""; panels.forEach((p) => (p.style.transform = "")); shift = 0; return; }
    shift = track.scrollWidth - vw; work.style.height = innerHeight + shift + "px";
    centers = panels.map((p) => p.offsetLeft + p.offsetWidth / 2);
  }
  function moveWork() {
    if (!shift) return;
    const p = clamp(-work.getBoundingClientRect().top / shift), x = p * shift;
    track.style.transform = `translate3d(${-x.toFixed(1)}px,0,0)`;
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
    panels.forEach((el, i) => {
      const d = clamp((centers[i] - x - vw / 2) / vw, -1, 1);
      el.style.transformOrigin = d > 0 ? "0 50%" : "100% 50%"; // hinge on the inner edge, so neighbours never overlap
      el.style.transform = `perspective(1700px) translateY(${((i % 2 ? 1 : -1) * Math.abs(d) * 24).toFixed(1)}px) rotateY(${(d * 24).toFixed(2)}deg)`;
    });
  }
  // Keyboard users: bring the focused panel into view
  track.addEventListener("focusin", (e) => {
    if (!shift || !e.target.matches(":focus-visible")) return;
    const i = panels.findIndex((p) => p.contains(e.target));
    $(".work-pin").scrollLeft = 0;
    scrollTo({ top: work.offsetTop + clamp(centers[i] - vw / 2, 0, shift), behavior: "instant" });
  });

  /* ---------- 112 test questions as dots ---------- */
  const dots = (el, total, wrong) => { for (let i = 0; i < total; i++) { const d = document.createElement("i"); d.style.setProperty("--n", i); if (wrong.includes(i)) d.className = "no"; el.append(d); } };
  dots($("#dots-a"), 74, [73]); dots($("#dots-b"), 38, [35, 36, 37]);

  /* ---------- Second Guess: one real fix, guess if it is right ---------- */
  $$("[data-guess]").forEach((b) => b.addEventListener("click", () => {
    const head = document.createElement("b");
    head.textContent = b.dataset.guess === "wrong" ? "Good catch. It is wrong." : "Green test, wrong fix.";
    $("#guess-say").replaceChildren(head, "[-3, -4] should give -7, but this gives -4. It fails 690 of 1,011 hidden tests.");
    $("#guess-btns").hidden = true; $("#guess-more").hidden = false; $("#guess-more").focus({ preventScroll: true });
  }));

  /* ---------- SEO agent: the visitor plays the owner ---------- */
  const week = $$("#week li"), msg = $("#week-msg"), end = $("#week-end");
  $$("[data-week]").forEach((b) => b.addEventListener("click", () => {
    const yes = b.dataset.week === "yes";
    week[3].className = "done"; week[4].className = yes ? "now" : "";
    msg.textContent = yes ? "Published, because you said so." : "Rejected. The website stays as it was.";
    end.textContent = yes ? "Now it checks the live site and undoes the change on errors." : "Nothing to check. It tries something else next week.";
  }));

  /* ---------- al-Qira'a: tap a word, read what it means ---------- */
  const wordButtons = $$(".ayn button"), gloss = $("#gloss");
  wordButtons.forEach((b) => b.addEventListener("click", () => {
    wordButtons.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
    $$("[data-g]", gloss).forEach((el) => { el.textContent = b.dataset[el.dataset.g]; });
    if (!calm) gloss.animate([{ opacity: 0.2, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
  }));

  /* ---------- About: words light up while you scroll ---------- */
  const scrub = $("#scrub");
  scrub.innerHTML = scrub.textContent.trim().split(/\s+/).map((w) => `<span>${w}</span>`).join(" ");
  const words = $$("span", scrub);
  function lightWords() {
    if (calm) return;
    const r = scrub.getBoundingClientRect(), n = Math.round(clamp((vh * 0.82 - r.top) / (r.height + vh * 0.22)) * words.length);
    words.forEach((w, i) => w.classList.toggle("lit", i < n));
  }

  /* ---------- Dock: there when the hero is gone, away at the contact section ---------- */
  const dock = $("#dock"), contact = $("#contact");
  const moveDock = () => dock.classList.toggle("on", hero.getBoundingClientRect().bottom < vh * 0.5 && contact.getBoundingClientRect().top > vh * 0.75);

  let ticking = false;
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; moveWork(); lightWords(); moveDock(); }); } };
  addEventListener("scroll", onScroll, { passive: true });
  const remeasure = () => { measure(); measureWork(); onScroll(); };
  addEventListener("resize", remeasure); addEventListener("load", remeasure);
  document.fonts?.ready.then(remeasure);
  remeasure();

  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); } }), { threshold: 0.25 });
  // Observe the section, not the clipped heading itself: a clipped element never counts as visible
  $$("[data-rise]").forEach((h) => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { h.classList.add("in"); io.disconnect(); } }, { rootMargin: "0px 0px -18% 0px" }); io.observe(h.parentElement); });
  $$(".dots").forEach((d) => seen.observe(d));

  /* ---------- Rows fill from the side the mouse came in ---------- */
  if (fine) $$(".hand-list a").forEach((a) => ["pointerenter", "pointerleave"].forEach((t) => a.addEventListener(t, (e) => {
    const r = a.getBoundingClientRect(); a.style.setProperty("--from", e.clientY < r.top + r.height / 2 ? "0%" : "100%");
  })));

  /* ---------- Screens tilt toward the mouse (spring, so it settles instead of snapping) ---------- */
  if (fine && !calm) $$("[data-tilt]").forEach((el) => {
    const area = el.closest(".frame, .panel-vis"), rest = el.closest(".vis-shot") ? { x: 7, y: -13 } : { x: 0, y: 0 };
    const s = { x: rest.x, y: rest.y, vx: 0, vy: 0, tx: rest.x, ty: rest.y }; let run = 0;
    const paint = () => { el.style.transform = `rotateX(${s.x.toFixed(2)}deg) rotateY(${s.y.toFixed(2)}deg)`; };
    const go = () => {
      s.vx = (s.vx + (s.tx - s.x) * 0.09) * 0.76; s.vy = (s.vy + (s.ty - s.y) * 0.09) * 0.76; s.x += s.vx; s.y += s.vy; paint();
      run = Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) > 0.02 ? requestAnimationFrame(go) : 0;
    };
    paint();
    area.addEventListener("pointermove", (e) => { const r = area.getBoundingClientRect(); s.ty = rest.y * 0.4 + ((e.clientX - r.left) / r.width - 0.5) * 16; s.tx = rest.x * 0.4 - ((e.clientY - r.top) / r.height - 0.5) * 13; if (!run) go(); });
    area.addEventListener("pointerleave", () => { s.tx = rest.x; s.ty = rest.y; if (!run) go(); });
  });

  /* ---------- "Let's talk." made of particles: break it, it comes back ---------- */
  if (!calm) document.fonts.ready.then(() => {
    const box = $("#say"), h = $("h2", box), cv = $("#say-canvas"), c = cv.getContext("2d", { willReadFrequently: false });
    let P = [], w = 0, ht = 0, size = 3, on = false, run = 0, arrived = false, width = 0; const m = { x: -999, y: -999, vx: 0, vy: 0 };
    function build() {
      const r = cv.getBoundingClientRect(), t = h.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      if (Math.abs(r.width - width) < 1) return; // phones fire resize when the address bar moves
      width = w = r.width; ht = r.height; cv.width = w * d; cv.height = ht * d; c.setTransform(d, 0, 0, d, 0, 0);
      const o = document.createElement("canvas"); o.width = Math.ceil(w); o.height = Math.ceil(ht);
      const g = o.getContext("2d"), st = getComputedStyle(h);
      const pad = t.left - r.left, set = (px) => { g.font = `${st.fontWeight} ${px}px Archivo`; g.fontStretch = "semi-expanded"; g.letterSpacing = -px * 0.05 + "px"; };
      set(200); set(Math.min(ht * 0.98, (200 * (w - pad * 2)) / g.measureText(h.textContent).width)); // fill the width exactly
      g.textBaseline = "alphabetic"; g.fillStyle = "#fff"; const mt = g.measureText(h.textContent);
      g.fillText(h.textContent, pad + mt.actualBoundingBoxLeft, (ht + mt.actualBoundingBoxAscent - mt.actualBoundingBoxDescent) / 2);
      const px = g.getImageData(0, 0, o.width, o.height).data, gap = Math.max(3, Math.round(w / 260)); size = gap * 0.74;
      P = [];
      for (let y = 0; y < ht; y += gap) for (let x = 0; x < w; x += gap) if (px[((y | 0) * o.width + (x | 0)) * 4 + 3] > 130) {
        P.push(arrived ? { hx: x, hy: y, x, y, vx: 0, vy: 0 } : { hx: x, hy: y, x: Math.random() * w, y: ht + Math.random() * ht, vx: 0, vy: 0 });
      }
      box.classList.toggle("live", P.length > 50);
      wake();
    }
    function frame() {
      run = 0; c.clearRect(0, 0, w, ht);
      let moving = false; const R = Math.max(54, w * 0.075), force = Math.min(3.2, 0.7 + Math.hypot(m.vx, m.vy) * 0.06);
      const calmP = [], hot = [];
      for (const p of P) {
        const dx = p.x - m.x, dy = p.y - m.y, q = dx * dx + dy * dy;
        if (q < R * R) { const dist = Math.sqrt(q) || 1, f = (1 - dist / R) * 5 * force; p.vx += (dx / dist) * f + m.vx * 0.02; p.vy += (dy / dist) * f + m.vy * 0.02; }
        p.vx = (p.vx + (p.hx - p.x) * 0.022) * 0.87; p.vy = (p.vy + (p.hy - p.y) * 0.022) * 0.87; p.x += p.vx; p.y += p.vy;
        const sp = Math.abs(p.vx) + Math.abs(p.vy); if (sp > 0.03) moving = true;
        (Math.abs(p.x - p.hx) + Math.abs(p.y - p.hy) > 9 ? hot : calmP).push(p);
      }
      c.fillStyle = "#fff"; for (const p of calmP) c.fillRect(p.x, p.y, size, size);
      c.fillStyle = "#ff4b26"; for (const p of hot) c.fillRect(p.x, p.y, size, size);
      m.vx *= 0.85; m.vy *= 0.85;
      if (moving && on) run = requestAnimationFrame(frame);
    }
    function wake() { if (!run && on) run = requestAnimationFrame(frame); }
    const to = (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (m.x > -900) { m.vx = x - m.x; m.vy = y - m.y; } m.x = x; m.y = y; wake(); };
    const away = () => { m.x = m.y = -999; };
    cv.addEventListener("pointermove", to); cv.addEventListener("pointerleave", away);
    cv.addEventListener("pointerdown", (e) => {
      to(e); for (const p of P) { const dx = p.x - m.x, dy = p.y - m.y, dist = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - dist / (w * 0.32)) * 34 * (0.5 + Math.random()); p.vx += (dx / dist) * f; p.vy += (dy / dist) * f; }
      if (e.pointerType !== "mouse") setTimeout(away, 120); wake();
    });
    build(); addEventListener("resize", build);
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) { arrived = true; wake(); } }, { threshold: 0.3 }).observe(box);
  });
})();
