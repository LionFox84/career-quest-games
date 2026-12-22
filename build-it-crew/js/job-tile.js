/* Job 2: Tile the Floor (area, Math 4.MD.A.3) */
(function () {
  const { s, t, ri, sfx, art } = KIT;
  KIT.jobs = KIT.jobs || {};

  KIT.jobs.tile = function (mount) {
    const sh = KIT.JobShell({ id: "tile", title: t("job_tile"), rounds: 3, standards: ["4MDA3"], allStandards: ["4MDA3"] });
    mount(sh.root);
    const stars = [0, 0, 0];
    [round1, round2, round3][KIT.demoRound || 0](); KIT.demoRound = 0; // demo mode can start on any round

    function room(f) { return art.room(f); }
    /* A label beside grid point (i, j), moved dx and dy stage units away from it */
    function lbl(f, i, j, dx, dy, text, o) { const p = f.P(i, j); return art.label(p[0] + dx, p[1] + dy, text, o); }

    /* Round 1: cover the floor by tapping or dragging, then find the area */
    function round1() {
      sh.setRound(0); sh.clearStage(); sh.setFeedback(""); sh.setTrack("area");
      const [w0, w1, h0, h1] = KIT.adapt.pick("area", [[3, 5, 2, 4], [4, 7, 3, 5], [5, 8, 4, 6], [6, 9, 5, 7]]);
      const W = ri(w0, w1), H = ri(h0, h1), A = W * H;
      const f = art.fit(W, H, { x: 110, y: 80, w: 580, h: 400 });
      sh.svg.append(art.floorBg(), room(f), art.gridLines(f, "#B7AE9F", 2));
      const tiles = s("g");
      const cells = s("g");
      sh.svg.append(cells, tiles);
      let placed = 0;
      for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) {
        const cell = s("polygon", { points: art.quad(f, i, j, 1, 1), class: "cell", "data-paint": "1" });
        const place = () => {
          if (cell.dataset.done) return;
          cell.dataset.done = "1"; cell.removeAttribute("tabindex");
          tiles.append(art.tile(f, i, j));
          sfx.pop(); placed++;
          if (placed === A) setTimeout(ask, 350);
        };
        cell._place = place;
        KIT.keyActivate(cell, t("t_spot"), place);
        cells.append(cell);
      }
      KIT.dragPaint(sh.svg, (el) => el._place && el._place());
      sh.setPrompt(t("t1_prompt"));
      sh.setWork();

      function ask() {
        sh.setPrompt(t("t1_ask"));
        sh.askNumber({
          unit: t("u_sqft"), answer: A, track: "area",
          hints: [t("t1_h1"), t("t1_h2", { w: W })],
          reveal: t("t1_reveal", { w: W, h: H, a: A }), example: () => KIT.bicEx.area("t1_reveal", "u_sqft"),
          good: t("t1_good", { a: A }),
          done: (star) => {
            stars[0] = star ? 1 : 0;
            sh.svg.append(lbl(f, W / 2, 0, 0, -40, W + " " + t("u_ft")), lbl(f, 0, H / 2, -58, 0, H + " " + t("u_ft")));
            setTimeout(() => sh.nextButton(t("next"), round2), 700);
          }
        });
      }
    }

    /* Round 2: area model, one row and one column shown */
    function round2() {
      sh.setRound(1); sh.clearStage(); sh.setFeedback(""); sh.setTrack("area");
      const [w0, w1, h0, h1] = KIT.adapt.pick("area", [[4, 7, 3, 5], [6, 10, 4, 7], [9, 12, 6, 12], [12, 25, 10, 20]]);
      const W = ri(w0, w1), H = ri(h0, Math.min(h1, W)), A = W * H;
      sh.setStandards(W >= 10 && H >= 10 ? ["4MDA3", "4NBT5"] : ["4MDA3"]);
      const f = art.fit(W, H, { x: 120, y: 90, w: 580, h: 390 });
      sh.svg.append(art.floorBg(), room(f), art.gridLines(f, "#C4BBAC", 1.5));
      const tiles = s("g");
      sh.svg.append(tiles);
      for (let i = 0; i < W; i++) tiles.append(art.tile(f, i, 0));
      for (let j = 1; j < H; j++) tiles.append(art.tile(f, 0, j));
      sh.svg.append(lbl(f, W / 2, 0, 0, -42, W + " " + t("u_ft")), lbl(f, 0, H / 2, -60, 0, H + " " + t("u_ft")));
      sh.setPrompt(t("t2_prompt", { w: W, h: H }));
      sh.askNumber({
        unit: t("u_tiles"), answer: A, track: "area",
        hints: [t("t2_h1", { w: W, h: H }), t("t2_h2", { w: W, h: H })],
        reveal: t("t2_reveal", { w: W, h: H, a: A }), example: () => KIT.bicEx.area(),
        good: t("t2_good", { w: W, h: H, a: A }),
        done: (star) => {
          stars[1] = star ? 1 : 0;
          sweep(tiles, f, 1, 1, W, H);
          setTimeout(() => sh.nextButton(t("next"), round3), 1300);
        }
      });
    }

    /* Round 3: missing side from a known area.
       The hidden part is drawn at a fixed length so it can't be measured by eye. */
    function round3() {
      sh.setRound(2); sh.setFeedback(""); sh.setTrack("area"); sh.setStandards(["4MDA3"]);
      const [ww0, ww1, l0, l1] = KIT.adapt.pick("area", [[2, 4, 3, 6], [3, 6, 6, 10], [4, 9, 8, 12], [6, 9, 12, 30]]);
      const w = ri(ww0, ww1), L = ri(l0, l1), A = w * L;
      draw(false);
      sh.setPrompt(t("t3_prompt", { a: A, w }));
      sh.askNumber({
        unit: t("u_ft"), answer: L, track: "area",
        hints: [t("t3_h1", { w, a: A }), t("t3_h2", { w, a: A, w2: w * 2, w3: w * 3 })],
        reveal: t("t3_reveal", { w, a: A, l: L }), example: () => KIT.bicEx.len(),
        good: t("t3_good", { w, a: A, l: L }),
        done: (star) => {
          stars[2] = star ? 1 : 0;
          const r = draw(true);
          sweep(r.tiles, r.f, 1, 0, L, w);
          setTimeout(() => sh.nextButton(t("continue"), () => sh.finish({ stars, unlocks: ["designer"], msg: t("t_done_msg") })), 1400);
        }
      });

      function draw(revealed) {
        sh.clearStage();
        const len = revealed ? L : 9;
        const f = art.fit(len, w, { x: 110, y: 130, w: 600, h: 330 });
        sh.svg.append(art.floorBg(), room(f));
        if (revealed) sh.svg.append(art.gridLines(f, "#C4BBAC", 1.5));
        const tiles = s("g");
        sh.svg.append(tiles);
        for (let j = 0; j < w; j++) tiles.append(art.tile(f, 0, j));
        if (!revealed) sh.svg.append(art.hidden(f, 1));
        sh.svg.append(
          revealed ? lbl(f, len / 2, 0, 0, -40, L + " " + t("u_ft"), { fill: "#C8F7C5" }) : lbl(f, len / 2, 0, 0, -40, "? " + t("u_ft"), { fill: "#FFF3C4" }),
          lbl(f, 0, w / 2, -58, 0, w + " " + t("u_ft")),
          sign(t("tiles_needed", { a: A })));
        return { f, tiles };
      }
    }

    /* Fill the rest of the floor, one diagonal at a time */
    function sweep(layer, f, i0, j0, W, H) {
      const fast = KIT.reducedMotion() || W * H > 150; // big floors fill at once to keep old laptops smooth
      for (let i = i0; i < W; i++) for (let j = j0; j < H; j++) {
        const d = fast ? 0 : (i + j) * 45;
        setTimeout(() => { layer.append(art.tile(f, i, j)); if ((i + j) % 3 === 0) sfx.pop(); }, d);
      }
    }

    function sign(text) {
      const g = s("g", { class: "top-sign", transform: "translate(400 50)" });
      g.append(
        s("rect", { x: -140, y: -24, width: 280, height: 48, rx: 12, fill: "#E3F2FD", stroke: "#1E5AA8", "stroke-width": 3 }),
        s("rect", { x: -124, y: -12, width: 24, height: 24, rx: 4, fill: "#4FA3E0" }),
        s("text", { x: 14, y: 8, "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: "#1F2A44" }, text));
      return g;
    }
  };
})();
