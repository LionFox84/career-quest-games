/* Signal Squad's link to the shared adaptive difficulty (shared/adapt.js).
   Each mission is one skill track ("code", "sprite", "robot") with 4 levels:
   Starter, Apprentice (the start), Skilled, Expert.
   - Two rounds in a row solved on the first try: move up a level.
   - A round where the answer had to be shown: move down a level.
   - Solved after a hint: stay on the same level.
   Number rounds use the shared askNumber. Build-it rounds (lights, pixels, robot code)
   report here, so the badge and the level-up message look the same in every game. */
(function () {
  const { h, t } = KIT;

  const A = (KIT.ssAdapt = {
    level: (id) => Math.max(0, Math.min(KIT.adapt.MAX, KIT.adapt.level(id))),
    /* Start a round: round dots plus the level badge for this mission's track */
    round(sh, id, i) { sh.setRound(i); sh.setTrack(id); sh.setFeedback(""); },
    /* result: "first" (right on the first try), "helped" (right after a hint), "shown" (answer shown).
       Updates the badge, adds the level message under the feedback, returns +1, -1, or 0. */
    report(sh, id, result) {
      const d = KIT.adapt.record(id, result === "first" ? 0 : result === "helped" ? 1 : 3);
      const slot = sh.root.querySelector(".lvl-slot");
      if (slot) slot.replaceChildren(KIT.adapt.badge(id, d));
      if (d) {
        const fb = sh.root.querySelector(".feedback");
        fb.append(" ", h("span", { class: "lvl-msg " + (d > 0 ? "up" : "down") }, t(d > 0 ? "lvl_up" : "lvl_down", { name: t("lvl_" + KIT.adapt.level(id)) })));
        KIT.announce(fb.textContent);
      }
      return d;
    },
    /* Number question that counts toward the level */
    ask: (sh, id, q) => sh.askNumber(Object.assign({ track: id }, q)),

    /* For tap-to-build rounds: a Check button with up to 2 hints, then the answer is shown.
       o.ready() can return a message when there is nothing to check yet (does not count as a try).
       o.check(wrongSoFar) returns true or a hint; o.reveal() fills in the answer and returns the message.
       o.done(star). Returns the button. */
    checker(sh, id, o) {
      let wrong = 0, over = false;
      const btn = h("button", { type: "button", class: "btn primary big", onclick: () => {
        if (over) return;
        const wait = o.ready && o.ready();
        if (wait) { KIT.sfx.bad(); sh.setFeedback(wait, "hint"); return; }
        const res = o.check(wrong);
        if (res === true) {
          over = true; KIT.sfx.good(); btn.disabled = true;
          sh.setFeedback(o.good || t("correct"), "good");
          A.report(sh, id, wrong ? "helped" : "first"); o.done(true);
        } else {
          wrong++; KIT.sfx.bad();
          if (wrong >= (o.tries || 3)) {
            over = true; btn.disabled = true;
            sh.setFeedback(o.reveal(), "reveal");
            A.report(sh, id, "shown"); o.done(false);
          } else sh.setFeedback(res, "hint");
        }
      } }, o.label || t("np_check"));
      return btn;
    }
  });
})();

/* Tap or drag to paint pixels on a KIT.art.pixelGrid. canEdit(r, c) says which cells can change.
   Returns { lock() } to stop painting when the round is over. */
KIT.ssPaint = function (sh, grid, canEdit, label) {
  let mode = null, locked = false;
  sh.svg.addEventListener("pointerdown", () => (mode = null));
  grid.each((r, c, el) => {
    if (!canEdit(r, c)) { el.classList.add("fixed"); return; }
    el.setAttribute("data-paint", "1");
    el._hit = () => {
      if (locked) return;
      const want = mode === null ? !grid.get(r, c) : mode;
      mode = want;
      if (grid.get(r, c) !== want) { grid.set(r, c, want); want ? KIT.sfx.pop() : KIT.sfx.tap(); }
    };
    KIT.keyActivate(el, label(r, c), () => { mode = null; el._hit(); });
  });
  KIT.dragPaint(sh.svg, (el) => el._hit && el._hit());
  return { lock() { locked = true; grid.each((r, c, el) => { el.removeAttribute("data-paint"); el.removeAttribute("tabindex"); }); } };
};

/* Random source for regular jobs. Daily Job and Endless Shift pass their own seeded one with the same shape. */
KIT.ssRand = { int: (a, b) => KIT.ri(a, b), pick: (arr) => arr[Math.floor(Math.random() * arr.length)], next: () => Math.random() };
