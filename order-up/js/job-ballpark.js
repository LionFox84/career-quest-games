/* Ballpark Evening (Math 4.NF.A.2: compare fractions, and 4.OA.A.2: times as many). Three rounds, one star each:
   1. Prep: line up same-size cups of lemonade from the least full to the most full, then write how two of them compare
   2. The rush: every fan wants a certain cup with their order: the fullest one, or one that is more than half full
   3. Close up: the sales board. One food sold a number of times as many as another */
(function () {
  const { h, t, ri, sfx } = KIT, ASK = KIT.ouAsk, F = ASK.F, val = (q) => q[0] / q[1], pick = ASK.pick;
  KIT.jobs = KIT.jobs || {};

  /* A sales board: the many sold n for every 1 of the few. The size of one box is what the student works out or uses. */
  KIT.ouSales = function (top, o) {
    top.replaceChildren(KIT.art.ouBoard({ title: t("bp_board"), bars: [
      { name: KIT.ouFood(o.few), icon: KIT.art.food[o.few], n: 1, text: o.s === null ? "?" : o.s, fill: "#8FD3D1" },
      { name: KIT.ouFood(o.many), icon: KIT.art.food[o.many], n: o.k, text: o.s === null ? "?" : o.s, fill: "#FFC83D" }] }));
  };
  /* k times as many, and s sold of the few */
  KIT.ouTimes = (level, R) => { const int = R ? R.int : ri, [k0, k1, s0, s1] = [[2, 4, 3, 6], [3, 5, 4, 9], [4, 8, 6, 12], [6, 9, 11, 25]][level]; return { k: int(k0, k1), s: int(s0, s1) }; };

  KIT.jobs.ballpark = function (mount) {
    const sh = KIT.JobShell({ id: "ballpark", title: t("job_ballpark"), rounds: 3, standards: ["4NFA2"], allStandards: ["4NFA2", "4OAA2"] });
    mount(sh.root);
    const stars = [0, 0, 0], LEMON = "#FFE14D";
    let alive = true;
    KIT.onLeave(() => { alive = false; });
    KIT.ouOpening(sh, "ballpark", () => { [prep, rush, closeUp][KIT.demoRound || 0](); KIT.demoRound = 0; });

    /* Round 1: choose the least full cup, then the next. Each cup slides into line, and its lid comes off.
       A wrong cup is crossed off for that place. The second miss in the whole lineup shows the answer, the same rule as every
       other question with a few choices (Chris, 2026-12-26). */
    function prep() {
      KIT.ouRound(sh, 0, ["4NFA2"], "compare");
      const T = KIT.ouTable(sh, "ballpark", "early"), L = KIT.adapt.level("compare");
      const p = cupsFor(L), N = p.cards.length;
      while (p.cards.every((q, i) => !i || val(p.cards[i - 1]) < val(q))) p.cards = ASK.shuffle(p.cards);     // never in order already
      const order = p.cards.map((_, i) => i).sort((a, b) => val(p.cards[a]) - val(p.cards[b]));
      const line = [], X = (i) => 320 + (i - (N - 1) / 2) * 150;
      let missed = 0, out = [], done = false, spots = [];      // out: cups crossed off for the place that is being filled
      const place = (i) => { const k = line.indexOf(i); return k < 0 ? [X(i), 364] : [X(k), 478]; };
      const draw = () => {
        T.items(p.cards.map((q, i) => { const [x, y] = place(i), open = line.includes(i) || L === 0; return { k: "cupfill", x, y, s: 1.2, shut: !open, f: open ? val(q) : 0, color: LEMON }; }));
        T.signs(p.cards.map((q, i) => { const [x, y] = place(i); return [x, y + 27, F(q), { size: 23 }]; }).concat([[X(0), 542, t("bp_least"), { size: 17, fill: "#FFE9A8" }], [X(N - 1), 542, t("bp_most"), { size: 17, fill: "#FFE9A8" }]]));
        T.top.replaceChildren(...out.map((i) => { const [x, y] = place(i); return KIT.art.ouCross(x + 30, y - 66); }));
        spots = T.spots(p.cards.map((q, i) => { const [x, y] = place(i); return [x, y - 22, 124, 134, t("bp_cup", { f: F(q) }), () => choose(i)]; }));
        spots.forEach((g, i) => { if (done || line.includes(i) || out.includes(i)) { g.style.pointerEvents = "none"; g.removeAttribute("tabindex"); } });
      };
      draw();
      sh.setPrompt(t("bp_prep", { n: N }));
      const tip = h("div", { class: "crate-count ou-tally" }, t("bp_next1"));
      sh.setWork(tip);

      function choose(i) {
        if (done || line.includes(i) || out.includes(i)) return;
        if (i === order[line.length]) {
          line.push(i); sfx.pop(); sh.setFeedback(""); out = [];
          tip.textContent = t(line.length < N ? "bp_next2" : "bp_lined");
          if (line.length === N - 1) line.push(order[N - 1]);     // the last cup has only one place left
          draw();
          if (line.length === N) finish(); else focusNext();
          return;
        }
        missed++; sfx.bad();
        const help = ASK.cupsHelp(Object.assign({}, p, { mode: "small", right: order[line.length] }), p.cards[i], line.length ? p.cards.filter((_, k) => !line.includes(k)) : null);
        if (missed < 2) { out.push(i); draw(); focusNext(); return sh.setFeedback(help.hints[0], "hint"); }
        out = [];
        while (line.length < N) line.push(order[line.length]);
        draw();
        done = true; finish(true);
      }
      function focusNext() { const next = spots.find((_, k) => !line.includes(k) && !out.includes(k)); if (next) next.focus({ preventScroll: true }); }
      function finish(shown) {
        done = true; draw();
        const said = t("bp_line_why", { list: order.map((i) => F(p.cards[i])).join(" &lt; ") }), change = KIT.adapt.record("compare", shown ? 3 : missed);
        sh.setTrack("compare");
        sh.setFeedback((shown ? "" : t("correct") + " ") + said + (change ? ` <span class="lvl-msg ${change > 0 ? "up" : "down"}">${t(change > 0 ? "lvl_up" : "lvl_down", { name: t("lvl_" + KIT.adapt.level("compare")) })}</span>` : ""), shown ? "reveal" : "good");
        if (!shown) sfx.good();
        /* After the answer was shown, Next waits a moment, so a quick click never goes past it */
        setTimeout(() => { if (alive) sh.nextButton(t("next"), () => sign(!shown)); }, shown ? 1000 : 0);
      }

      /* Write the comparison with <, =, or > */
      function sign(ok) {
        sh.setFeedback(""); T.spots([]); T.top.replaceChildren();
        const [a, b] = pair(KIT.adapt.level("compare")), d = val(a) - val(b), right = d < -0.001 ? 0 : d > 0.001 ? 2 : 1, D = a[1] * b[1] / gcd(a[1], b[1]);
        const show = (open) => { T.items([[a, 220], [b, 420]].map(([q, x]) => ({ k: "cupfill", x, y: 452, s: 1.8, shut: !open, f: open ? val(q) : 0, color: LEMON }))); T.signs([[220, 512, F(a), { size: 30 }], [420, 512, F(b), { size: 30 }], [320, 420, open ? "<=>"[right] : "?", { size: 34, fill: "#FFE9A8" }]]); };
        show(false);
        const v = { a: F(a), b: F(b), s: ["&lt;", "=", "&gt;"][right], x: a[0] * D / a[1] + "/" + D, y: b[0] * D / b[1] + "/" + D, D };
        KIT.ouPick(sh, { track: "compare", right, prompt: t("bp_sign", v),
          cards: () => ["<", "=", ">"].map((x, i) => ({ el: () => [h("b", { class: "ou-sign" }, x)], say: t(["bp_lt", "bp_eq", "bp_gt"][i]) })),
          help: () => ({ hints: [t(a[1] === b[1] ? "bp_sign_h_same" : "bp_sign_h", v)], why: t(a[1] === D && b[1] === D ? "bp_sign_why_same" : a[1] === D ? "bp_sign_why_a" : b[1] === D ? "bp_sign_why_b" : "bp_sign_why", v) }),
          done: (star) => { stars[0] = sh.star(0, ok && star); show(true); T.cheer(); setTimeout(() => sh.nextButton(t("ou_open"), rush), 700); } });
      }
    }
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    /* The cups to line up. Apprentice starts with 1/2, 2/3, and 3/4, the brief's own example, or a set like it. */
    function cupsFor(L) {
      if (L === 1) { const cards = ASK.shuffle(pick([[[1, 2], [2, 3], [3, 4]], [[1, 3], [1, 2], [3, 4]], [[1, 4], [1, 2], [2, 3]], [[1, 2], [3, 4], [5, 6]]])); return { cards, how: "mix", all: 12, right: 0, mode: "small" }; }
      for (let n = 0; n < 60; n++) {
        const p = ASK.cupsProblem(L, "small");
        if (L < 2) return p;
        const more = ASK.cupsProblem(L, "small").cards.find((q) => p.cards.every((x) => Math.abs(val(x) - val(q)) > 0.01) && [12, 100, 8].some((m) => [q].concat(p.cards).every((x) => m % x[1] === 0)));
        if (more) return Object.assign(p, { cards: ASK.shuffle(p.cards.concat([more])), all: [8, 12, 100].find((m) => [more].concat(p.cards).every((x) => m % x[1] === 0)) });
      }
      return ASK.cupsProblem(1, "small");
    }
    /* Two cups to compare. Sometimes they are the same amount, written two ways. */
    function pair(L) {
      if (L > 0 && ri(1, 4) === 1) return pick([[[1, 2], [3, 6]], [[2, 4], [1, 2]], [[2, 3], [4, 6]], [[6, 8], [3, 4]], [[4, 10], [2, 5]]]);
      const p = ASK.cupsProblem(L, "big").cards; return [p[0], p[1]];
    }

    /* Round 2: two groups of fans */
    function rush() {
      KIT.ouRound(sh, 1, ["4NFA2"], "compare");
      KIT.rush(sh, { shift: "ballpark", best: "ballpark", menu: KIT.kitchen.MENUS.ballpark, waves: [3, 4], words: [t("bp_wave1"), t("bp_wave2")], ask: ASK.cups, combo: true, helper: true,
        done: (r) => { stars[1] = sh.star(1, r.clean); closeUp(); } });
    }

    /* Round 3: times as many. First find the bigger number, then find the smaller one. */
    function closeUp() {
      KIT.ouRound(sh, 2, ["4OAA2"], "times");
      const T = KIT.ouTable(sh, "ballpark", "night"), foods = ASK.shuffle(["burger", "taco", "smoothie"]), names = (o) => ({ few: KIT.ouFood(o.few), many: KIT.ouFood(o.many) });
      /* One plate of each food, so the counter never seems to show the numbers (Chris, 2026-12-26) */
      const plates = (o) => T.items([[o.few, 220], [o.many, 420]].map(([k, x]) => ({ k, x, y: 446, s: 1.6 })));
      const one = Object.assign(KIT.ouTimes(KIT.adapt.level("times")), { few: foods[0], many: foods[1] }), v = Object.assign({ k: one.k, s: one.s, m: one.k * one.s }, names(one));
      KIT.ouSales(T.top, one); plates(one);
      sh.setPrompt(t("bp_times", v));
      sh.askNumber({ track: "times", unit: v.many, answer: v.m, hints: [t("bp_times_h1", v), t("bp_times_h2", v)], reveal: t("bp_times_why", v), good: t("correct") + " " + t("bp_times_why", v), example: () => KIT.ouEx.times(),
        done: (star) => sh.nextButton(t("next"), () => two(star)) });
      function two(ok) {
        let q; for (let i = 0; i < 40; i++) { q = KIT.ouTimes(KIT.adapt.level("times")); if (q.s !== one.s && q.k !== one.k) break; }
        Object.assign(q, { few: foods[2], many: foods[ri(0, 1)] });
        const w = Object.assign({ k: q.k, s: q.s, m: q.k * q.s }, names(q));
        sh.setFeedback("");
        KIT.ouSales(T.top, Object.assign({}, q, { s: null })); plates(q);
        sh.setPrompt(t("bp_share", w));
        sh.askNumber({ track: "times", unit: w.few, answer: q.s, hints: [t("bp_share_h1", w), t("bp_share_h2", w)], reveal: t("bp_share_why", w), good: t("correct") + " " + t("bp_share_why", w), example: () => KIT.ouEx.share(),
          done: (star) => {
            stars[2] = sh.star(2, ok && star);
            KIT.ouSales(T.top, q); T.cheer();
            sh.nextButton(t("continue"), () => sh.finish({ stars, unlocks: ["marketing", "planner"], msg: t("bp_done_msg") }));
          } });
      }
    }
  };
})();
