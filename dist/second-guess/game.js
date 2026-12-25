// The guessing game: 20 recorded fixes, all with a green test. No server, no libraries.
(() => {
  const $ = (id) => document.getElementById(id), rounds = window.ROUNDS || [];
  if (!rounds.length) return;
  const USUAL = 0.8; // Share of green fixes that were right while the meter learned. Below it, the meter is warning.
  let at = 0, you = 0, meter = 0, played = 0;
  const say = (id, text) => { $(id).textContent = text; };
  const score = () => say("g-score", played ? `You ${you} of ${played}, meter ${meter} of ${played}` : `${rounds.length} real attempts`);

  function show() {
    const r = rounds[at];
    $("game").classList.remove("is-wrong", "is-right");
    say("game-title", "The test is green. Is the fix right?");
    say("g-goal", r.goal.replace(/\n(?=[a-z]+[ ,.])/g, " ")); say("g-test", r.test);
    $("g-fix").replaceChildren(...r.code.split("\n").map((line, i) => {
      const s = document.createElement("span");
      s.textContent = line; if (r.changed.includes(i)) s.className = "new";
      return s;
    }));
    $("g-ask").hidden = false; $("g-out").hidden = true; score();
  }
  function guess(right) {
    const r = rounds[at], good = right === r.right, trusts = r.chance >= USUAL;
    played++; you += good; meter += trusts === r.right;
    $("game").classList.add(r.right ? "is-right" : "is-wrong");
    say("game-title", r.right ? (good ? "Yes. It really is right." : "It was right after all.") : (good ? "Good catch. It is wrong." : "Green test, wrong fix."));
    $("g-broken").hidden = r.right;
    if (!r.right) { say("g-input", r.input); say("g-expected", r.expected); }
    say("g-tests", r.right ? `It passes all ${r.hidden.toLocaleString("en")} hidden tests.` : `It fails ${r.failed.toLocaleString("en")} of ${r.hidden.toLocaleString("en")} hidden tests.`);
    say("g-chance", `${Math.round(r.chance * 100)}%`);
    say("g-verdict", trusts ? "sure it is right, says the doubt meter. It trusts this fix." : "sure it is right, says the doubt meter. That is below its usual 80%, so it has doubts.");
    $("g-ask").hidden = true; $("g-out").hidden = false;
    say("g-next", at + 1 < rounds.length ? "Next fix" : "Play again");
    score(); $("g-next").focus({ preventScroll: true });
  }
  $("g-yes").addEventListener("click", () => guess(true));
  $("g-no").addEventListener("click", () => guess(false));
  $("g-next").addEventListener("click", () => {
    if (++at === rounds.length) at = you = meter = played = 0;
    show(); $("g-yes").focus({ preventScroll: true });
    if ($("game").getBoundingClientRect().top < 0) $("game").scrollIntoView({ block: "start" });
  });
  show();
})();
