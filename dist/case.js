// Case pages: nav roll text, scrolled nav, Amsterdam clock and reveal on view. Plain JS, no libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  $$(".roll").forEach((el) => { el.innerHTML = `<span class="roll-i">${el.textContent}</span>`; });
  const nav = $("#nav");
  const onNav = () => nav.classList.toggle("scrolled", scrollY > 40);
  addEventListener("scroll", onNav, { passive: true }); onNav();

  const clock = $("#clock");
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" });
  const tick = () => { clock.textContent = fmt.format(new Date()); };
  tick(); setInterval(tick, 15000);

  // Split headings into words for the rise animation (read as one sentence by screen readers).
  $$("[data-split]").forEach((el) => {
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    let i = 0;
    el.innerHTML = el.textContent.trim().split(/\s+/)
      .map((word) => `<span class="w" aria-hidden="true"><span class="wi" style="--d:${i++}">${word}</span></span>`).join(" ");
  });

  $$("[data-reveal]").forEach((el) => {
    const sibs = $$(":scope > [data-reveal]", el.parentElement);
    el.style.setProperty("--d", Math.min(sibs.indexOf(el), 6));
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
  $$("[data-reveal], [data-split]").forEach((el) => io.observe(el));
})();
