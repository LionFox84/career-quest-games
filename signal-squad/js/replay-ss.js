/* Signal Squad jobs for Daily Job and Endless Shift. Same skills as the three main jobs,
   with new numbers every time. R is a seeded random source; level is 0 (easy) to 2 (hard). */
(function () {
  const { s, t, art } = KIT;
  const LV = [0, 1, 3];                       // replay level 0-2 mapped onto the jobs' four levels
  const lvOf = (L) => LV[Math.max(0, Math.min(2, L))];

  KIT.gens = [
    /* Read a light code */
    { id: "read", min: 0, make(R, L) {
      const bits = [3, 4, 5][Math.min(L, 2)];
      let n; do { n = R.int(3, (1 << bits) - 1); } while ((n & (n - 1)) === 0);
      const vals = KIT.ssCode.onValues(n, bits), v = { list: vals.join(", "), sum: vals.join(" + "), n };
      return { std: ["PS4_3"], secs: 40, answer: n,
        prompt: t("cd1_prompt"), hints: [t("cd1_h1"), t("cd1_h2", v)], reveal: t("cd1_reveal", v), good: t("cd1_good", v), example: KIT.ssCode.example,
        draw(svg) { const row = art.lightRow(bits); row.set(n); svg.append(art.techBg(), art.stageText(400, 70, t("cd_incoming"), { "font-size": 28 }), row.g); } };
    } },

    /* Next number in an animation pattern */
    { id: "pattern", min: 0, make(R, L) {
      const p = KIT.ssPattern.make(R, lvOf(L)), v = KIT.ssPattern.vars(p), skip = p.ask === 6;
      let strip;
      return { std: ["4OAC5"], secs: skip ? 60 : 45, answer: p.answer,
        prompt: t(skip ? "sp3_prompt_skip" : "sp3_prompt", v), hints: [t("sp3_h1", v), t(skip ? "sp3_h2_skip" : "sp3_h2", v)],
        reveal: t(skip ? "sp3_reveal_skip" : "sp3_reveal", v), good: t("sp3_good", v), example: KIT.ssPattern.example,
        draw(svg) { strip = KIT.ssPattern.draw(svg, p); }, after() { strip.fill(); } };
    } },

    /* Count lines of symmetry */
    { id: "sym", min: 0, make(R, L) {
      const rows = R.pick(KIT.ssSym.SHAPES[lvOf(L)]), n = KIT.ssSym.count(rows);
      let grid, tools;
      return { std: ["4GA3"], secs: 40, unit: t("u_lines"), answer: n,
        prompt: t("sp2_prompt"), hints: [t("sp2_h1"), t("sp2_h2")], reveal: t(n ? "sp2_reveal" : "sp2_reveal0", { n }), good: t(n ? "sp2_good" : "sp2_good0", { n }),
        example: KIT.ssSym.example,
        draw(svg) { svg.append(art.techBg()); grid = KIT.ssSym.drawShape(svg, rows); tools = KIT.ssSym.foldTools(svg, grid); },
        after(svg) { tools.clear(); KIT.ssSym.drawLines(svg, grid, rows); } };
    } },

    /* Half a symmetric sprite: how many pixels will the whole sprite have? */
    { id: "mirror", min: 0, make(R, L) {
      const [W, H] = [[4, 4], [6, 5], [8, 6]][Math.min(L, 2)];
      const half = [];
      let k = 0;
      for (let r = 0; r < H; r++) { half.push([]); for (let c = 0; c < W / 2; c++) { const on = R.next() < 0.5; half[r].push(on); if (on) k++; } }
      if (k < 2) { half[0][W / 2 - 1] = true; half[H - 1][0] = true; k = half.flat().filter(Boolean).length; }
      const v = { k, n: k * 2 };
      let grid;
      return { std: ["4GA3"], secs: 50, unit: t("u_pixels"), answer: k * 2,
        prompt: t("rv_mirror_prompt"), hints: [t("rv_mirror_h1"), t("rv_mirror_h2", v)], reveal: t("rv_mirror_reveal", v), good: t("rv_mirror_good", v),
        example: () => { const k2 = KIT.ri(3, 9); return KIT.example(t("ex_mirror_q", { k: k2 }), "rv_mirror_reveal", { k: k2 }, "n", k2 * 2, { unit: t("u_pixels") }); },
        draw(svg) {
          grid = art.pixelGrid(W, H, { x: 150, y: 80, w: 500, h: 400 });
          half.forEach((row, r) => row.forEach((on, c) => grid.set(r, c, on)));
          const f = grid.f;
          svg.append(art.techBg(), grid.g, s("line", { x1: f.X(W / 2), y1: f.Y(0) - 30, x2: f.X(W / 2), y2: f.Y(H) + 30, class: "sym-line" }),
            art.stageText(400, 44, t("sp_mirror_line"), { "font-size": 20, fill: "#FFB347" }));
        },
        after() { half.forEach((row, r) => row.forEach((on, c) => grid.set(r, W - 1 - c, on))); } };
    } },

    /* Robot battery: a multi-step problem */
    { id: "battery", min: 0, make(R, L) {
      const p = KIT.ssBot.makeBattery(R, lvOf(L)), v = KIT.ssBot.batteryVars(p);
      let view;
      return { std: ["4OAA3"], secs: 75, unit: t("u_power"), answer: p.answer,
        prompt: t(p.round ? "rb3_prompt_round" : p.tell ? "rb3_prompt" : "rb3_prompt_count", v),
        hints: [t(p.round ? "rb3_h1_round" : "rb3_h1", v), t("rb3_h2", v)], reveal: t("rb3_reveal", v), good: t("rb3_good", v), example: KIT.ssBot.batteryExample,
        draw(svg) { view = KIT.ssBot.drawBattery(svg, p); }, after(svg, ok) { if (ok) view.win(); } };
    } }
  ];
})();
