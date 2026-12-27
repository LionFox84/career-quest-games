/* Job 1: Fence the Garden (perimeter, Math 4.MD.A.3) */
(function () {
  const { s, t, ri, sfx, art } = KIT;
  KIT.jobs = KIT.jobs || {};

  /* Problems like the ones in this game, with small numbers. The coach shows one as a worked example after a wrong
     answer, and does one together with the student after a second (see askNumber in shared/ui.js).
     They reuse the words of the real problems, so they are in English and Spanish already. */
  const EX = KIT.bicEx = {
    perim(key) { const w = ri(3, 6), h = ri(2, w - 1); return KIT.example(t("f2_prompt", { w, h }), key || "f2_reveal", { w, h }, "p", 2 * (w + h), { unit: t("u_ft") }); },
    side() { const l = ri(4, 7), wd = ri(2, l - 1), p = 2 * (l + wd); return KIT.example(t("f3_prompt", { p, l }), "f3_reveal", { p, ll: 2 * l, rest: p - 2 * l }, "wd", wd, { unit: t("u_ft") }); },
    area(key, unit) { const w = ri(3, 6), h = ri(2, 4); return KIT.example(t("rb_area_prompt", { w, h }), key || "t2_reveal", { w, h, l: h }, "a", w * h, { unit: t(unit || "u_tiles") }); },
    len() { const w = ri(2, 4), l = ri(3, 6); return KIT.example(t("t3_prompt", { a: w * l, w }), "t3_reveal", { a: w * l, w }, "l", l, { unit: t("u_ft") }); },
    fenceCost() { const w = ri(3, 5), h = ri(2, 3), c = ri(2, 3), p = 2 * (w + h); return KIT.example(t("rb_cost_prompt", { w, h, c }), "rb_cost_reveal", { p, c }, "t", p * c, { unit: t("u_dollars") }); },
    floorCost() { const w = ri(3, 5), h = ri(2, 3), c = ri(2, 3); return KIT.example(t("rb_floor_prompt", { w, h, c }), "rb_floor_reveal", { w, h, a: w * h, c }, "t", w * h * c, { unit: t("u_dollars") }); }
  };

  /* When a hint names a pair of sides, the pair lights up in the scene in the same color as its words (.side-a and .side-b in
     the hints). a and b are the lengths to show: a for the top and bottom, b for the left and right. A pair without a length
     stays plain. Every call takes the last lights away first, and KIT.bicLight(svg) with no sides only does that. */
  KIT.bicLight = function (svg, f, a, b) {
    const old = svg.querySelector(".side-lights");
    if (old) old.remove();
    if (!f) return;
    const g = s("g", { class: "side-lights", "aria-hidden": "true" }), { W, H } = f, A = { fill: "#F28C28", color: "#1F1300", size: 26 }, Z = a === b ? A : { fill: "#2D6CDF", color: "#FFFFFF", size: 26 };   // a square has one color
    const bar = (i, j, k, l, c) => { const [x1, y1] = f.P(i, j), [x2, y2] = f.P(k, l); [["#FFFFFF", 20], [c, 13]].forEach(([stroke, w]) => g.append(s("line", { x1, y1, x2, y2, stroke, "stroke-width": w, "stroke-linecap": "round" }))); };
    const tag = (i, j, dx, dy, n, o) => { const p = f.P(i, j); g.append(art.label(p[0] + dx, p[1] + dy, n + " " + t("u_ft"), o)); };
    if (b) { bar(0, 0, 0, H, Z.fill); bar(W, 0, W, H, Z.fill); }
    if (a) { bar(0, 0, W, 0, A.fill); bar(0, H, W, H, A.fill); }
    if (a) { tag(W / 2, 0, 0, -35, a, A); tag(W / 2, H, 0, 37, a, A); }
    if (b) { tag(0, H / 2, -58, 0, b, Z); tag(W, H / 2, 58, 0, b, Z); }
    svg.append(g);
  };

  KIT.jobs.fence = function (mount) {
    const sh = KIT.JobShell({ id: "fence", title: t("job_fence"), rounds: 3, standards: ["4MDA3"], allStandards: ["4MDA3"] });
    mount(sh.root);
    const stars = [0, 0, 0];
    [round1, round2, round3][KIT.demoRound || 0](); KIT.demoRound = 0; // demo mode can start on any round

    /* Round 1: build the fence piece by piece, then count it */
    function round1() {
      sh.setRound(0); sh.clearStage(); sh.setFeedback(""); sh.setTrack("perim");
      const [w0, w1, h0, h1] = KIT.adapt.pick("perim", [[3, 4, 2, 3], [4, 6, 2, 4], [5, 7, 3, 5], [6, 8, 4, 5]]);
      const W = ri(w0, w1), H = ri(h0, h1), P = 2 * (W + H);
      const f = art.fit(W, H, { x: 90, y: 80, w: 620, h: 400 });
      sh.svg.append(art.grass(), art.garden(f, true));
      const pieces = s("g");
      const spots = s("g", { class: "spots" });
      sh.svg.append(spots, pieces);
      let placed = 0;
      const segs = [];
      for (let i = 0; i < W; i++) { segs.push([i, 0, i + 1, 0]); segs.push([i, H, i + 1, H]); }
      for (let j = 0; j < H; j++) { segs.push([0, j, 0, j + 1]); segs.push([W, j, W, j + 1]); }
      segs.forEach(([a, b, c, d]) => {
        const [x1, y1] = f.P(a, b), [x2, y2] = f.P(c, d);
        const g = s("g", { class: "spot", "data-paint": "1" },
          s("line", { x1, y1, x2, y2, class: "spot-guide" }),
          s("line", { x1, y1, x2, y2, class: "spot-hit" }));
        const place = () => {
          if (g.dataset.done) return;
          g.dataset.done = "1"; g.classList.add("used"); g.removeAttribute("tabindex");
          pieces.append(art.fencePiece(f, a, b, c, d));
          sfx.hammer(); placed++;
          if (placed === P) setTimeout(ask, 350);
        };
        g._place = place;
        KIT.keyActivate(g, t("f_spot"), place);
        spots.append(g);
      });
      KIT.dragPaint(sh.svg, (el) => el._place && el._place());
      sh.setPrompt(t("f1_prompt"));
      sh.setWork();

      function ask() {
        sh.setPrompt(t("f1_ask"));
        sh.askNumber({
          unit: t("u_ft"), answer: P, track: "perim",
          hints: [t("f1_h1"), t("f1_h2", { w: W, h: H })],
          reveal: t("f1_reveal", { w: W, h: H, p: P }), example: () => EX.perim("f1_reveal"),
          good: t("f1_good", { p: P }),
          done: (star) => {
            stars[0] = sh.star(0, star);
            sh.svg.append(lbl(f, W / 2, 0, 0, -34, W + " " + t("u_ft")), lbl(f, W, H / 2, 52, 0, H + " " + t("u_ft")));
            setTimeout(() => sh.nextButton(t("next"), round2), 700);
          }
        });
      }
    }

    /* Round 2: use side lengths, no grid to count */
    function round2() {
      sh.setRound(1); sh.clearStage(); sh.setFeedback(""); sh.setTrack("perim");
      const [w0, w1, h0, h1] = KIT.adapt.pick("perim", [[4, 7, 2, 5], [7, 12, 3, 8], [12, 25, 6, 15], [25, 60, 12, 40]]);
      const W = ri(w0, w1), H = ri(h0, Math.min(h1, W - 1)), P = 2 * (W + H);
      const f = art.fit(W, H, { x: 110, y: 90, w: 580, h: 380 });
      sh.svg.append(art.grass(), art.gardenLite(f));
      sh.svg.append(
        lbl(f, W / 2, 0, 0, -34, W + " " + t("u_ft")),
        lbl(f, W / 2, H, 0, 34, W + " " + t("u_ft")),
        lbl(f, 0, H / 2, -52, 0, H + " " + t("u_ft")),
        lbl(f, W, H / 2, 52, 0, H + " " + t("u_ft")));
      sh.setPrompt(t("f2_prompt", { w: W, h: H }));
      sh.askNumber({
        unit: t("u_ft"), answer: P, track: "perim",
        hints: [t("f2_h1", { w: W, h: H }), t("f2_h2", { w: W, h: H })],
        reveal: t("f2_reveal", { w: W, h: H, p: P }), example: () => EX.perim(),
        good: t("f2_good", { p: P }),
        onWrong: () => { KIT.bicLight(sh.svg, f, W, H); },
        done: (star) => {
          KIT.bicLight(sh.svg);
          stars[1] = sh.star(1, star);
          sh.svg.append(art.fenceAround(f)); sfx.hammer();
          setTimeout(() => sh.nextButton(t("next"), round3), 1500);
        }
      });
    }

    /* Round 3: missing side from a known perimeter */
    function round3() {
      sh.setRound(2); sh.clearStage(); sh.setFeedback(""); sh.setTrack("perim");
      const [l0, l1] = KIT.adapt.pick("perim", [[4, 7], [6, 10], [10, 20], [15, 40]]);
      const L = ri(l0, l1), Wd = ri(2, L - 2), P = 2 * (L + Wd);
      const f = art.fit(L, Wd, { x: 110, y: 120, w: 580, h: 350 });
      sh.svg.append(art.grass(), art.gardenLite(f));
      const qLabel = lbl(f, L, Wd / 2, 56, 0, "? " + t("u_ft"), { fill: "#FFF3C4" });
      sh.svg.append(
        lbl(f, L / 2, 0, 0, -32, L + " " + t("u_ft")),
        lbl(f, L / 2, Wd, 0, 34, L + " " + t("u_ft")),
        qLabel);
      sh.sign(t("fence_bought", { p: P }), rollIcon());
      sh.setPrompt(t("f3_prompt", { p: P, l: L }));
      sh.askNumber({
        unit: t("u_ft"), answer: Wd, track: "perim",
        hints: [t("f3_h1", { l: L, ll: 2 * L }), t("f3_h2", { p: P, ll: 2 * L, rest: P - 2 * L })],
        reveal: t("f3_reveal", { p: P, ll: 2 * L, rest: P - 2 * L, wd: Wd }), example: () => EX.side(),
        good: t("f3_good", { wd: Wd, p: P }),
        onWrong: (n) => { KIT.bicLight(sh.svg, f, L, n > 1 ? "?" : null); },   // first the two long sides, then the two short ones
        done: (star) => {
          KIT.bicLight(sh.svg);
          stars[2] = sh.star(2, star);
          qLabel.replaceWith(lbl(f, L, Wd / 2, 56, 0, Wd + " " + t("u_ft"), { fill: "#C8F7C5" }));
          sh.svg.append(art.fenceAround(f)); sfx.hammer();
          setTimeout(() => sh.nextButton(t("continue"), () => sh.finish({ stars, unlocks: ["carpenter"], msg: t("f_done_msg") })), 1500);
        }
      });
    }

    /* A label beside grid point (i, j), moved dx and dy stage units away from it */
    function lbl(f, i, j, dx, dy, text, o) { const p = f.P(i, j); return art.label(p[0] + dx, p[1] + dy, text, o); }

    /* A roll of fence, for the sign that says how much was bought */
    function rollIcon() {
      return s("svg", { viewBox: "0 0 32 32", "aria-hidden": "true" },
        s("circle", { cx: 16, cy: 16, r: 14, fill: "#C98B4E", stroke: "#7A4A21", "stroke-width": 3 }), s("circle", { cx: 16, cy: 16, r: 5, fill: "#7A4A21" }));
    }
  };
})();
