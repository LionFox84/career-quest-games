/* Farmers Market Lunch (Math 4.NF.B.4: a fraction times a whole number). Three rounds, one star each:
   1. Prep: put cheese on a tray of quesadillas a fraction scoop at a time, then find the scoops for a second tray
   2. The rush: work out the scoops for each order, cook it, and hand it over (js/rush.js, js/ask.js)
   3. Close up: make smoothies for the last customers, and work out how many 1-cup bags of fruit to open */
(function () {
  const { h, t, ri, sfx } = KIT, ASK = KIT.ouAsk, pick = ASK.pick;
  KIT.jobs = KIT.jobs || {};

  /* ---------- A clear counter for a prep or close-up round, shared by the three shifts ----------
     items(list): what is on it (see items in js/scene-truck.js). label(x, y, words): a sign over the picture.
     spots([[x, y, w, h, name, fn, sign]]): places on the picture that can be chosen. sign: draw a button there with this on it.
     top: a group for boards behind the signs. time: the time of day outside, "early", "day", "late", or "night". */
  KIT.ouTable = function (sh, shift, time) {
    sh.root.classList.add("ou-job", "ou-table");
    const { view, flat } = KIT.ouTruck(sh, { shift, time, stations: [] }), s = KIT.s, top = s("g"), signs = s("g"), spots = s("g");
    sh.svg.append(top, signs, spots);
    const scene = view || flat;
    return {
      top, scene,
      items: (list) => scene.items(list),
      cheer: () => { if (view) view.cheer(); },
      signs(list) { signs.replaceChildren(...list.map(([x, y, words, o]) => KIT.art.label(x, y, words, Object.assign({ size: 22, fill: "#FFFEF8", stroke: "#8A5A34", color: "#4A2F1B" }, o)))); },
      spots(list) {
        spots.replaceChildren(...list.map(([x, y, w, hh, name, fn, sign]) => { const box = { x: x - w / 2, y: y - hh / 2, width: w, height: hh, rx: sign ? 13 : 22 }, g = sign ? s("g", { class: "ou-pm" }, s("rect", box), s("text", { x, y: y + 11, "text-anchor": "middle" }, sign)) : s("rect", Object.assign({ class: "ou-spot" }, box)); g.addEventListener("click", fn); KIT.keyActivate(g, name, fn); return g; }));
        return [...spots.children];
      }
    };
  };
  /* Take the round's truck away before the next one is built */
  const fresh = (sh, i, codes, track) => { sh.stage.querySelectorAll(".ou-layer").forEach((x) => x.remove()); sh.root.classList.remove("ou-table"); sh.clearStage(); const st = KIT.vg3d && KIT.vg3d.stage; if (st) st.reset(); sh.setRound(i); sh.setTrack(track); sh.setStandards(codes); sh.setFeedback(""); };
  KIT.ouRound = fresh;

  KIT.jobs.market = function (mount) {
    const sh = KIT.JobShell({ id: "market", title: t("job_market"), rounds: 3, standards: ["4NFB4"], allStandards: ["4NFB4"] });
    mount(sh.root);
    const stars = [0, 0, 0];
    let alive = true;
    KIT.onLeave(() => { alive = false; });
    KIT.ouOpening(sh, "market", () => { [prep, rush, closeUp][KIT.demoRound || 0](); KIT.demoRound = 0; });   // demo mode can start on any round

    /* Round 1: n quesadillas with a/b cup of cheese on each. The student puts the scoops on by hand, then counts them all.
       The second tray has other numbers and is worked out first, and then the cheese goes on. */
    function prep() {
      fresh(sh, 0, ["4NFB4"], "scoops");
      const T = KIT.ouTable(sh, "market"), q = first(), on = Array(q.n).fill(0), unit = ASK.cup(1, q.b), f = ASK.cup(q.a, q.b);
      const at = (n, i) => { const wide = n > 3 ? 158 : 196; return [Math.min(330, 58 + wide * n / 2) + (i - (n - 1) / 2) * wide, 424]; };
      const draw = (n, a, b, ks) => T.items(ks.map((k, i) => ({ k: "tortilla", x: at(n, i)[0], y: 424, s: n > 3 ? 1.15 : 1.4, n: k, of: a, b })));
      let done = false, missed = 0, last = "";
      const words = (n, ks, b, plain) => T.signs(ks.map((k, i) => [at(n, i)[0], 512, plain ? k + "/" + b : k ? ASK.cup(k, b) : t("mk_none"), { size: 20 }]));
      const count = h("div", { class: "crate-count ou-tally" });
      const check = KIT.ouCheck("", t("mk_done"), test);
      /* Under each tortilla: − takes a scoop off, and + puts one on (Chris, 2026-12-26). The tortilla itself adds one too, for a finger or a mouse. */
      const step = (i, by) => () => {
        const v = on[i] + by;
        if (done) return;
        if (v < 0 || v > q.a + 2) { sfx.tap(); return; }
        on[i] = v; (by < 0 ? sfx.tap : sfx.pop)(); sh.setFeedback(""); show();
      };
      const x = (i) => at(q.n, i)[0], n = q.n, all = T.spots(on.map((_, i) => [x(i), 420, 132, 96, t("mk_spot", { i: i + 1 }), step(i, 1)])
        .concat(...on.map((_, i) => [[x(i) - 51, 512, 52, 52, t("mk_take_from", { i: i + 1 }), step(i, -1), "−"], [x(i) + 51, 512, 52, 52, t("mk_add_to", { i: i + 1 }), step(i, 1), "+"]])));
      all.slice(0, n).forEach((g) => { g.removeAttribute("tabindex"); g.setAttribute("aria-hidden", "true"); });
      const show = () => {
        draw(n, q.a, q.b, on); words(n, on, q.b, true); count.textContent = t("mk_count", { n: on.reduce((x, y) => x + y, 0) });
        on.forEach((k, i) => { all[n + i * 2].classList.toggle("off", !k); all[n + i * 2 + 1].classList.toggle("off", k >= q.a + 2); });
        check.off(!on.some(Boolean) || on.join() === last);
      };
      show();
      sh.setPrompt(t("mk_prep", { n: q.n, f, s: unit }));
      sh.setWork(count, check.el);

      function test() {
        if (done) return;
        const bad = on.find((k) => k !== q.a);
        if (bad !== undefined) {
          missed++; sfx.bad(); last = on.join(); check.off(true); check.rest();
          if (missed < 3) { sh.setFeedback(missed === 1 ? t("mk_prep_h1", { f: q.a + "/" + q.b }) : t("mk_prep_h2", { f, s: unit, a: q.a, b: q.b }), "hint"); return; }
          on.fill(q.a); show();
          sh.setFeedback(t("mk_prep_shown", { f, a: q.a }), "reveal");
        } else { sfx.good(); sh.setFeedback(""); }
        done = true; T.spots([]); words(n, on, q.b);
        const v = { n: q.n, a: q.a, b: q.b, f: q.a + "/" + q.b, t: q.ans, s: unit }, clean = missed < 3;
        const ask = () => {
          sh.setPrompt(t("mk_ask", v));
          sh.askNumber({ track: "scoops", unit: t("u_scoops"), answer: q.ans, hints: [t("mk_ask_h1", v), t("mk_ask_h2", v)], reveal: t("mk_why", v), good: t("mk_good", v), example: () => KIT.ouEx.scoops(),
            done: (star) => sh.nextButton(t("mk_next_tray"), () => second(clean && star)) });
        };
        if (clean) ask(); else setTimeout(() => { if (alive) sh.nextButton(t("next"), () => { sh.setFeedback(""); ask(); }); }, 900);
      }

      function second(ok) {
        let p; for (let i = 0; i < 40; i++) { p = ASK.scoopProblem(KIT.adapt.level("scoops"), [q]); if (p.ans !== q.ans) break; }
        const v = { n: p.n, a: p.a, b: p.b, f: ASK.cup(p.a, p.b), t: p.ans, s: ASK.cup(1, p.b) }, vv = Object.assign({}, v, { f: p.a + "/" + p.b });
        sh.setFeedback(""); T.spots([]);
        draw(p.n, p.a, p.b, Array(p.n).fill(0)); words(p.n, Array(p.n).fill(0), p.b);
        sh.setPrompt(t("mk_prep2", v));
        sh.askNumber({ track: "scoops", unit: t("u_scoops"), answer: p.ans, hints: [t("mk_ask_h1", v), t("mk_ask_h2", v)], reveal: t("mk_why", vv), good: t("mk_good", vv), example: () => KIT.ouEx.scoops(),
          done: (star) => {
            stars[0] = sh.star(0, ok && star);
            draw(p.n, p.a, p.b, Array(p.n).fill(p.a)); words(p.n, Array(p.n).fill(p.a), p.b); T.cheer();
            sh.nextButton(t("ou_open"), rush);
          } });
      }
    }
    /* The first tray always needs more than one scoop on each, so there is something to build */
    function first() { const L = KIT.adapt.level("scoops"), [a, b] = pick([[[2, 3], [2, 4]], [[2, 3], [3, 4]], [[3, 4], [5, 8], [3, 8]], [[4, 3], [3, 2], [5, 4]]][L]), n = L ? ri(3, 4) : 3; return { n, a, b, ans: n * a }; }

    /* Round 2: three groups of customers */
    function rush() {
      fresh(sh, 1, ["4NFB4"], "scoops");
      KIT.rush(sh, { shift: "market", best: "market", menu: KIT.kitchen.MENUS.market, waves: [1, 3, 4], words: [1, 2, 3].map((i) => t("ou_wave" + i)), ask: ASK.scoops, teach: true, combo: true, helper: true,
        done: (r) => { stars[1] = sh.star(1, r.clean); closeUp(); } });
    }

    /* Round 3: how many whole bags? n smoothies with a/b cup of fruit each, and a bag holds 1 cup */
    function closeUp() {
      fresh(sh, 2, ["4NFB4"], "scoops");
      const T = KIT.ouTable(sh, "market", "late"), L = KIT.adapt.level("scoops");
      let q; do { const [a, b] = pick([[[1, 2], [2, 3], [1, 4]], [[3, 4], [2, 3]], [[3, 4], [5, 8], [3, 8]], [[5, 4], [4, 3], [5, 6]]][L]), n = ri(L ? 4 : 3, L ? 6 : 5); q = { n, a, b, ans: n * a, bags: Math.ceil(n * a / b), full: Math.floor(n * a / b), rest: (n * a) % b }; } while (q.ans < q.b + 1 || q.bags > 6 || q.ans > 24);
      const v = { n: q.n, a: q.a, b: q.b, f: ASK.cup(q.a, q.b), t: q.ans, s: ASK.cup(1, q.b), w: q.full, r: q.rest, k: q.bags };
      /* Cups in front, bags behind. The bags open once the answer is found. */
      const cupX = (i) => 90 + i * 84, bagX = (i) => 100 + i * 88;
      const draw = (filled, opened) => T.items(Array.from({ length: q.n }, (_, i) => ({ k: "cupfill", x: cupX(i), y: 462, s: 1.1, f: filled ? Math.min(1, q.a / q.b * 0.8) : 0 }))
        .concat(Array.from({ length: 6 }, (_, i) => ({ k: "bag", kind: "fruit", x: bagX(i), y: 380, s: 1.05, open: opened && i < q.bags, left: opened && i === q.bags - 1 && q.rest ? 0.7 : 0 }))));
      draw(false, false);
      T.signs([[320, 268, t("mk_bag_sign"), { size: 20 }]]);
      sh.setPrompt(t("mk_close", v));
      sh.askNumber({ track: "scoops", unit: t("u_scoops"), answer: q.ans, hints: [t("mk_close_h1", v), t("mk_ask_h2", v)], reveal: t("mk_why", Object.assign({}, v, { f: q.a + "/" + q.b })), good: t("mk_good", Object.assign({}, v, { f: q.a + "/" + q.b })), example: () => KIT.ouEx.scoops(),
        done: (star) => sh.nextButton(t("next"), () => bags(star)) });
      function bags(ok) {
        sh.setFeedback("");
        sh.setPrompt(t("mk_bags", v));
        sh.askNumber({ track: "scoops", unit: t("u_bags"), answer: q.bags, hints: [t("mk_bags_h1", v), t("mk_bags_h2", v)], reveal: t(q.rest ? "mk_bags_why" : "mk_bags_why_even", v), good: t("correct") + " " + t(q.rest ? "mk_bags_why" : "mk_bags_why_even", v), example: () => KIT.ouEx.wholes(),
          done: (star) => {
            stars[2] = sh.star(2, ok && star);
            draw(true, true); T.cheer();
            sh.nextButton(t("continue"), () => sh.finish({ stars, unlocks: ["owner"], msg: t("mk_done_msg") }));
          } });
      }
    }
  };
})();
