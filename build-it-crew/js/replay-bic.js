/* Build-It Crew jobs for Daily Job and Endless Shift. Same skills as the main jobs,
   with new numbers every time. R is a seeded random source; level is 0 (easy) to 2 (hard).
   The pictures are the same 3D clay scenes as the jobs (js/scenes-bic.js), or the flat ones with ?flat=1.
   Everything is placed by grid point, f.P(i, j), so it lands on either kind. */
(function () {
  const { s, h, t, art } = KIT;
  const ft = (n) => n + " " + t("u_ft");
  const BOX = { x: 120, y: 100, w: 560, h: 360 };

  const plot = (f) => art.gardenLite(f);
  /* A label beside grid point (i, j), moved dx and dy stage units away from it. Works on the flat grid and the 3D one. */
  function lbl(f, i, j, dx, dy, text, o) { const p = f.P(i, j); return art.label(p[0] + dx, p[1] + dy, text, o); }
  /* Side lengths: top and right, and when asked, bottom and left too. far moves the labels out past the 3D room's walls. */
  function sides(f, top, right, o) {
    o = o || {};
    const far = o.far && f.is3d, up = far ? 42 : 32, out = far ? 60 : 56;
    const g = s("g");
    g.append(lbl(f, f.W / 2, 0, 0, -up, top, o.topStyle));
    if (o.bottom) g.append(lbl(f, f.W / 2, f.H, 0, 34, top));
    g.append(lbl(f, f.W, f.H / 2, out, 0, right, o.rightStyle));
    if (o.left) g.append(lbl(f, 0, f.H / 2, -out, 0, right));
    return g;
  }
  /* A fact about the scene, pinned to the bottom corner of the stage like sh.sign in ../shared/ui.js, where no label or
     grid is. draw() only gets the SVG, so the sign goes on the stage around it. The stage takes it away with the picture. */
  function sign(svg, text) { svg.parentNode.append(h("div", { class: "stage-sign", style: "padding-left:18px" }, h("span", {}, text))); }
  /* One row and one column of tiles, like round 2 of the tile job */
  function edge(f) {
    const g = s("g");
    for (let i = 0; i < f.W; i++) g.append(art.tile(f, i, 0));
    for (let j = 1; j < f.H; j++) g.append(art.tile(f, 0, j));
    return g;
  }
  /* Tile the floor from column i0 and row j0 on (the tiles before those are already down) */
  function fillTiles(svg, f, i0, j0) {
    const g = s("g", { class: "tiles-in" });
    for (let i = i0 || 0; i < f.W; i++) for (let j = j0 || 0; j < f.H; j++) g.append(art.tile(f, i, j));
    svg.append(g);
  }
  const pick = (L, table) => table[Math.min(L, table.length - 1)];

  KIT.gens = [
    /* Perimeter of a garden */
    { id: "perim", min: 0, make(R, L) {
      const [w0, w1, h0, h1] = pick(L, [[3, 8, 2, 6], [6, 14, 3, 10], [12, 30, 6, 20]]);
      const w = R.int(w0, w1), hh = R.int(h0, Math.min(h1, w)), p = 2 * (w + hh);
      const v = { w, h: hh, p };
      let f;
      return { std: ["4MDA3"], secs: 45, unit: t("u_ft"), answer: p,
        prompt: t("f2_prompt", v), hints: [t(w === hh ? "f2_h1_sq" : "f2_h1", v), t("f2_h2", v)], reveal: t("f2_reveal", v), good: t("f2_good", v), example: () => KIT.bicEx.perim(),
        draw(svg) { f = art.fit(w, hh, BOX); svg.append(art.grass(), plot(f), sides(f, ft(w), ft(hh), { bottom: true, left: true })); },
        miss(n, svg) { KIT.bicLight(svg, f, w, hh); },
        after(svg) { KIT.bicLight(svg); svg.append(art.fenceAround(f)); } };
    } },

    /* Area of a floor */
    { id: "area", min: 0, make(R, L) {
      const [w0, w1, h0, h1] = pick(L, [[3, 6, 2, 5], [5, 10, 3, 9], [8, 12, 6, 12]]);
      const w = R.int(w0, w1), hh = R.int(h0, Math.min(h1, w)), a = w * hh;
      const v = { w, h: hh, a };
      let f;
      return { std: ["4MDA3"], secs: 45, unit: t("u_tiles"), answer: a,
        prompt: t("rb_area_prompt", v), hints: [t("t2_h1", v), t("t2_h2", v)], reveal: t("t2_reveal", v), good: t("t2_good", v), example: () => KIT.bicEx.area(),
        draw(svg) {
          f = art.fit(w, hh, BOX);
          svg.append(art.floorBg(), art.room(f));
          if (L === 0) svg.append(art.gridLines(f, "#B7AE9F", 2));
          if (L === 1) svg.append(edge(f));
          svg.append(sides(f, ft(w), ft(hh), { far: true }));
        },
        after(svg) { fillTiles(svg, f, L === 1 ? 1 : 0, L === 1 ? 1 : 0); } };
    } },

    /* Missing side from the fence length */
    { id: "missP", min: 1, make(R, L) {
      const [l0, l1] = pick(L, [[4, 8], [6, 12], [10, 25]]);
      const l = R.int(l0, l1), wd = R.int(2, l - 1), p = 2 * (l + wd);
      const v = { p, l, ll: 2 * l, rest: p - 2 * l, wd };
      let f, q;
      return { std: ["4MDA3"], secs: 60, unit: t("u_ft"), answer: wd,
        prompt: t("f3_prompt", v), hints: [t("f3_h1", v), t("f3_h2", v)], reveal: t("f3_reveal", v), good: t("f3_good", v), example: () => KIT.bicEx.side(),
        draw(svg) {
          f = art.fit(l, wd, { x: 120, y: 120, w: 560, h: 340 });
          q = lbl(f, l, wd / 2, 56, 0, "? " + t("u_ft"), { fill: "#FFF3C4" });
          svg.append(art.grass(), plot(f), lbl(f, l / 2, 0, 0, -32, ft(l)), lbl(f, l / 2, wd, 0, 34, ft(l)), q); sign(svg, t("fence_bought", { p }));
        },
        miss(n, svg) { KIT.bicLight(svg, f, l, n > 1 ? "?" : null); },
        after(svg) { KIT.bicLight(svg); q.replaceWith(lbl(f, l, wd / 2, 56, 0, ft(wd), { fill: "#C8F7C5" })); svg.append(art.fenceAround(f)); } };
    } },

    /* Missing length from the number of tiles */
    { id: "missA", min: 1, make(R, L) {
      const [w0, w1, l0, l1] = pick(L, [[2, 4, 3, 6], [3, 6, 4, 10], [4, 9, 6, 12]]);
      const w = R.int(w0, w1), l = R.int(l0, l1), a = w * l;
      const v = { a, w, w2: 2 * w, w3: 3 * w, l };
      /* The hidden part is drawn at a made-up length so the picture doesn't give the answer away */
      function show(svg, sh, revealed) {
        if (sh) sh.clearStage();
        const len = revealed ? l : 9;
        const f = art.fit(len, w, { x: 110, y: 130, w: 600, h: 330 });
        svg.append(art.floorBg(), art.room(f));
        if (revealed) svg.append(art.gridLines(f, "#C4BBAC", 1.5));
        for (let j = 0; j < w; j++) svg.append(art.tile(f, 0, j));
        if (!revealed) svg.append(art.hidden(f, 1));
        svg.append(
          revealed ? lbl(f, len / 2, 0, 0, -40, ft(l), { fill: "#C8F7C5" }) : lbl(f, len / 2, 0, 0, -40, "? " + t("u_ft"), { fill: "#FFF3C4" }),
          lbl(f, 0, w / 2, -58, 0, ft(w))); sign(svg, t("tiles_needed", { a }));
        return f;
      }
      return { std: ["4MDA3"], secs: 60, unit: t("u_ft"), answer: l,
        prompt: t("t3_prompt", v), hints: [t("t3_h1", v), t("t3_h2", v)], reveal: t("t3_reveal", v), good: t("t3_good", v), example: () => KIT.bicEx.len(),
        draw(svg) { show(svg, null, false); },
        after(svg, ok, sh) { fillTiles(svg, show(svg, sh, true), 1); } };
    } },

    /* Fence cost: perimeter, then multiply */
    { id: "costP", min: 1, make(R, L) {
      const [w0, w1, h0, h1, c0, c1] = pick(L, [[3, 6, 2, 5, 2, 4], [4, 10, 3, 8, 2, 6], [8, 15, 5, 12, 3, 9]]);
      const w = R.int(w0, w1), hh = R.int(h0, Math.min(h1, w)), c = R.int(c0, c1), p = 2 * (w + hh);
      const v = { w, h: hh, c, p, t: p * c };
      let f;
      return { std: ["4MDA3", "4MDA2", "4OAA3"], secs: 75, unit: t("u_dollars"), answer: p * c,
        prompt: t("rb_cost_prompt", v), hints: [t("rb_cost_h1", v), t("rb_cost_h2", v)], reveal: t("rb_cost_reveal", v), good: t("rb_cost_good", v), example: () => KIT.bicEx.fenceCost(),
        draw(svg) { f = art.fit(w, hh, BOX); svg.append(art.grass(), plot(f), sides(f, ft(w), ft(hh))); sign(svg, t("rb_per_ft", { c })); },
        after(svg) { svg.append(art.fenceAround(f)); } };
    } },

    /* Floor cost: area, then multiply */
    { id: "costA", min: 1, make(R, L) {
      const [w0, w1, h0, h1, c0, c1] = pick(L, [[3, 7, 2, 6, 2, 5], [3, 7, 2, 6, 2, 5], [5, 10, 4, 8, 3, 8]]);
      const w = R.int(w0, w1), hh = R.int(h0, Math.min(h1, w)), c = R.int(c0, c1), a = w * hh;
      const v = { w, h: hh, c, a, t: a * c };
      let f;
      return { std: ["4MDA3", "4MDA2", "4OAA3"], secs: 75, unit: t("u_dollars"), answer: a * c,
        prompt: t("rb_floor_prompt", v), hints: [t("rb_floor_h1", v), t("rb_floor_h2", v)], reveal: t("rb_floor_reveal", v), good: t("rb_floor_good", v), example: () => KIT.bicEx.floorCost(),
        draw(svg) { f = art.fit(w, hh, BOX); svg.append(art.floorBg(), art.room(f), sides(f, ft(w), ft(hh), { far: true })); sign(svg, t("rb_per_sqft", { c })); },
        after(svg) { fillTiles(svg, f); } };
    } }
  ];
})();
