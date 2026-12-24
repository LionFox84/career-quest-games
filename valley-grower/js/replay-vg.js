/* Valley Grower jobs for Daily Job and Endless Shift. Same skills as the seasons,
   with new numbers every time. R is a seeded random source; level is 0 (easy) to 2 (hard). */
(function () {
  const { s, t, art } = KIT;
  const pick = (L, table) => table[Math.min(L, table.length - 1)];
  const frac = (d) => t("u_frac", { d });

  function fieldScene(svg, d) {
    const f = art.fit(d, 4, { x: 80, y: 150, w: 640, h: 290 });
    svg.append(art.farmBg({ horizon: 120 }));
    const fl = art.field(f, d);
    svg.append(fl.g);
    return { f, fl };
  }
  function sign(text, colors) {
    colors = colors || ["#FFF8E1", "#7A4A21"];
    const w = Math.max(240, text.length * 13 + 60);
    return s("g", { class: "top-sign", transform: "translate(400 64)" },
      s("rect", { x: -w / 2, y: -26, width: w, height: 50, rx: 12, fill: colors[0], stroke: colors[1], "stroke-width": 3 }),
      s("text", { x: 0, y: 8, "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: "#1F2A44" }, text));
  }

  KIT.gens = [
    /* What fraction is left for grapes? */
    { id: "rest", min: 0, make(R, L) {
      const d = R.int(...pick(L, [[4, 6], [6, 10], [8, 12]]));
      const a = R.int(1, d - 2), b = R.int(1, d - a - 1), g = d - a - b;
      const v = { a, b, d, g };
      let sc;
      return { std: ["4NFB3"], secs: 45, unit: frac(d), answer: g,
        prompt: t("rv_rest_prompt", v), hints: [t("rv_rest_h1", v), t("sp1_h2", v)], reveal: t("sp1_reveal", v), good: t("sp1_good", v), example: () => KIT.vgEx.rest(),
        draw(svg) {
          sc = fieldScene(svg, d);
          for (let i = 0; i < a; i++) sc.fl.plant(i, "almonds");
          for (let i = a; i < a + b; i++) sc.fl.plant(i, "tomatoes");
          svg.append(art.cropTags(sc.f, [{ i0: 0, i1: a, crop: "almonds", text: a + "/" + d }, { i0: a, i1: a + b, crop: "tomatoes", text: b + "/" + d }]));
        },
        after() { for (let i = a + b; i < d; i++) sc.fl.plant(i, "grapes"); } };
    } },

    /* Add fractions with the same bottom number */
    { id: "add", min: 0, make(R, L) {
      const d = R.int(...pick(L, [[4, 6], [6, 10], [8, 12]]));
      const p = R.int(1, d - 2), q = R.int(1, d - p - 1);
      const v = { p, q, d, s: p + q };
      return { std: ["4NFB3"], secs: 45, unit: frac(d), answer: p + q,
        prompt: t("sp2_prompt", v), hints: [t("sp2_h1", v), t("sp2_h2", v)], reveal: t("sp2_reveal", v), good: t("sp2_good", v), example: () => KIT.vgEx.add(),
        draw(svg) {
          const sc = fieldScene(svg, d);
          for (let i = 0; i < p; i++) sc.fl.plant(i, "tomatoes");
          for (let i = p; i < p + q; i++) sc.fl.plant(i, "peppers");
        } };
    } },

    /* Subtract fractions: how much is left to harvest? */
    { id: "sub", min: 1, make(R, L) {
      const d = R.int(...pick(L, [[5, 8], [6, 10], [8, 12]]));
      const nn = R.int(3, d), k = R.int(1, nn - 1);
      const v = { n: nn, k, d, r: nn - k };
      let sc, marks;
      return { std: ["4NFB3"], secs: 50, unit: frac(d), answer: nn - k,
        prompt: t("rv_sub_prompt", v), hints: [t("rv_sub_h1", v), t("rv_sub_h2", v)], reveal: t("rv_sub_reveal", v), good: t("rv_sub_good", v), example: () => KIT.vgEx.sub(),
        draw(svg) {
          sc = fieldScene(svg, d);
          for (let i = 0; i < nn; i++) sc.fl.plant(i, "tomatoes");
          marks = s("g");
          for (let i = 0; i < k; i++) marks.append(s("rect", { x: sc.f.X(i) + 2, y: sc.f.Y(0) + 2, width: sc.f.u - 4, height: sc.f.H * sc.f.u - 4, rx: 6, fill: "rgba(255,248,225,.72)", stroke: "#F9A825", "stroke-width": 3 }));
          svg.append(marks, art.fracBracket(sc.f, 0, k, t("rv_picked") + " " + k + "/" + d, "#F9A825"));
        },
        /* The picked rows are bare soil now, and the rows with tomatoes left are the answer */
        after() {
          for (let i = 0; i < k; i++) sc.fl.plant(i, null);
          marks.querySelectorAll("rect").forEach((r) => r.setAttribute("fill", "none"));
        } };
    } },

    /* Equivalent fractions */
    { id: "equiv", min: 1, make(R, L) {
      const m = R.int(2, L >= 2 ? 4 : 3), per = R.int(2, m === 4 ? 3 : L >= 2 ? 4 : 3), d = m * per, nn = R.int(1, m - 1);
      const v = { n: nn, m, d, per, k: nn * per };
      return { std: ["4NFA1"], secs: 50, unit: frac(d), answer: nn * per,
        prompt: t("rv_equiv_prompt", v), hints: [t("sp3_h1", v), t("sp3_h2", v)], reveal: t("sp3_reveal", v), good: t("sp3_good", v), example: () => KIT.vgEx.equiv(),
        draw(svg) {
          const sc = fieldScene(svg, d);
          for (let i = 0; i < nn * per; i++) sc.fl.plant(i, "oranges");
          svg.append(art.partLines(sc.f, d, m));
        } };
    } },

    /* Share water equally between rows */
    { id: "water", min: 0, make(R, L) {
      const e = R.int(...pick(L, [[2, 5], [3, 9], [4, 9]])), r = R.int(...pick(L, [[6, 12], [8, 15], [12, 40]])), tt = e * r;
      const v = { t: tt, e, r, ...KIT.vgTry(e, r) };
      let wr;
      return { std: ["4NBT6"], secs: 60, unit: t("u_rows"), answer: r,
        prompt: t("su3_prompt", v), hints: [t("su3_h1", v), t("su3_h2", v)], reveal: t("su3_reveal", v), good: t("su3_good", v), example: () => KIT.vgEx.share(),
        draw(svg) {
          svg.append(art.farmBg({ horizon: 60, ground: "#B8D98A" }));
          wr = art.waterRows(14);
          svg.append(wr.g, sign(t("water_today", { t: tt }), ["#E1F5FE", "#0277BD"]));
        },
        after() { wr.rows.slice(0, Math.min(r, 14)).forEach((row) => row.classList.add("wet")); } };
    } },

    /* Multiply: crates times price */
    { id: "crates", min: 0, make(R, L) {
      const nn = R.int(...pick(L, [[3, 9], [6, 15], [12, 30]])), c = R.int(...pick(L, [[2, 9], [6, 15], [12, 25]]));
      const v = { n: nn, c, m: nn * c };
      return { std: ["4NBT5", "4MDA2"], secs: 50, unit: t("u_dollars"), answer: nn * c,
        prompt: t("fa1_ask", v), hints: [t("fa1_h1", v), t("fa1_h2", v)], reveal: t("fa1_reveal", v), good: t("fa1_good", v), example: () => KIT.vgEx.crates(),
        draw(svg) {
          svg.append(art.farmBg({ horizon: 200, ground: "#D7C9A0" }), art.truck());
          const W = 52, show = Math.min(nn, 10);
          for (let j = 0; j < show; j++) svg.append(s("g", { transform: `translate(${430 + (j % 5) * (W + 2)} ${292 - Math.floor(j / 5) * (W * 0.7 + 10)})` }, art.crate(0, 0, W)));
          if (nn > show) svg.append(art.label(560, 205, "+" + (nn - show), { size: 24 }));
          svg.append(sign(t("fa1_count", { k: nn })), art.label(160, 300, "$" + c + " " + t("each"), { size: 24, fill: "#FFF3C4" }));
        } };
    } },

    /* Farmers market change: two steps */
    { id: "change", min: 1, make(R, L) {
      const kinds = ["almonds", "peaches", "grapes", "raisins"];
      const price = {}; kinds.forEach((k) => (price[k] = R.int(2, L >= 2 ? 12 : 8)));
      const sh = R.shuffle(kinds), k1 = sh[0], k2 = sh[1];
      const q1 = R.int(1, L >= 2 ? 4 : 3), q2 = R.int(1, L >= 2 ? 4 : 3);
      const tot = q1 * price[k1] + q2 * price[k2];
      const pay = tot < 20 ? 20 : tot < 50 ? 50 : 100;
      const v = { q1, q2, item1: t("item_" + k1 + (q1 === 1 ? "_one" : "")), item2: t("item_" + k2 + (q2 === 1 ? "_one" : "")), p1: price[k1], p2: price[k2], a1: q1 * price[k1], a2: q2 * price[k2], tot, pay, ch: pay - tot };
      return { std: ["4OAA3", "4MDA2"], secs: 75, unit: t("u_dollars"), answer: pay - tot,
        prompt: t("fa2_prompt", v), hints: [t("fa2_h1", v), t("fa2_h2", v)], reveal: t("fa2_reveal", v), good: t("fa2_good", v), example: () => KIT.vgEx.change(),
        draw(svg) {
          svg.append(art.farmBg({ horizon: 420, ground: "#CFC3A3" }), art.stall());
          kinds.forEach((k, i) => {
            const cx = 175 + i * 150, bought = k === k1 || k === k2;
            svg.append(s("g", { class: bought ? "bought" : "" }, art.produce(k, cx, 330),
              art.label(cx, 420, "$" + price[k] + " " + t("each"), { size: 18, fill: bought ? "#FFF3C4" : "#fff" }),
              s("text", { x: cx, y: 470, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "#3E2723" }, t("item_" + k + "1"))));
          });
        } };
    } },

    /* Season profit: add costs, then subtract */
    { id: "profit", min: 1, make(R, L) {
      const big = L >= 2;
      const sd = R.int(big ? 20 : 12, big ? 60 : 29) * 10, w = R.int(big ? 10 : 6, big ? 40 : 19) * 10, p = R.int(big ? 40 : 22, big ? 180 : 80) * 5;
      const e = sd + w + p, c = sd + w;
      let port;
      return { std: ["4OAA3", "4MDA2", "HSS446"], secs: 75, unit: t("u_dollars"), answer: p,
        prompt: t("fa3_prompt", { s: sd, w, e }), hints: [t("fa3_h1"), t("fa3_h2", { s: sd, w, c, e })], reveal: t("fa3_reveal", { s: sd, w, c, e, p }), good: t("fa3_good", { p }), example: () => KIT.vgEx.profit(),
        draw(svg) { port = art.port(); svg.append(port.g, art.label(620, 500, t("pacific"), { size: 20, fill: "#E3F2FD" })); },
        after() { port.ship.classList.add("sail"); } };
    } }
  ];
})();
