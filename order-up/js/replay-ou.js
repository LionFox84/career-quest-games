/* Order Up! jobs for Daily Job and Endless Shift: the same skills as the three shifts, with new numbers every time.
   R is a seeded random source, and level is 0 (easy) to 2 (hard). Every answer is a whole number for the number pad, so a
   comparison is asked as its working step: rename the fraction, or find the first cup that is past half. */
(function () {
  const { t } = KIT, ASK = KIT.ouAsk, EX = KIT.ouEx, cup = ASK.cup, money = ASK.money, F = ASK.F;
  const LV = [0, 1, 3];                       // replay level 0 to 2, mapped onto the shifts' four levels
  /* The same clear counter as the prep rounds, with the place outside the window */
  const bench = (svg, shift) => KIT.ouTable({ svg, clearStage() {}, root: svg.closest(".job") || svg }, shift);
  const row = (n, w, mid) => (i) => (mid || 320) + (i - (n - 1) / 2) * Math.min(w, 560 / n);
  const yellow = { size: 28, fill: "#FFE9A8" }, green = { size: 28, fill: "#CDEBC2" };

  KIT.gens = [
    /* Scoops for an order: n × a/b */
    { id: "scoops", min: 0, make(R, L) {
      const food = R.pick(["quesadilla", "taco", "smoothie"]), q = ASK.scoopProblem(LV[L], null, R), x = row(q.n, 150);
      const v = { n: q.n, a: q.a, b: q.b, t: q.ans, f: cup(q.a, q.b), s: cup(1, q.b), food: KIT.ouFood(food, q.n), part: t("rv_part_" + KIT.kitchen.FOODS[food].part) }, w = Object.assign({}, v, { f: q.a + "/" + q.b });
      let T;
      return { std: ["4NFB4"], secs: 60, unit: t("u_scoops"), answer: q.ans, prompt: t("rv_scoops", v), hints: [t("rv_scoops_h1", v), t("mk_ask_h2", v)], reveal: t("mk_why", w), good: t("mk_good", w), example: EX.scoops,
        draw(svg) { T = bench(svg, "market"); T.items(Array.from({ length: q.n }, (_, i) => ({ k: food, x: x(i), y: 440, s: 1.5 }))); T.signs(Array.from({ length: q.n }, (_, i) => [x(i), 512, v.f, { size: 22 }])); },
        after() { T.signs([[320, 512, `${q.n} × ${q.a}/${q.b} = ${q.ans}/${q.b}`, green]]); T.cheer(); } };
    } },

    /* Whole bags to open for t/b cups */
    { id: "bags", min: 1, make(R, L) {
      const b = R.pick(L > 1 ? [4, 5, 6, 8] : [3, 4]), k = R.int(2, L > 1 ? 6 : 5), n = (k - 1) * b + R.int(1, b), rest = n % b, full = Math.floor(n / b), v = { t: n, b, w: full, r: rest, k }, why = t(rest ? "mk_bags_why" : "mk_bags_why_even", v);
      let T;
      const show = (open) => T.items(Array.from({ length: 6 }, (_, i) => ({ k: "bag", kind: "fruit", x: 90 + i * 92, y: 440, s: 1.2, open: open && i < k, left: open && i === k - 1 && rest ? 0.7 : 0 })));
      return { std: ["4NFB4"], secs: 60, unit: t("u_bags"), answer: k, prompt: t("rv_bags", v), hints: [t("mk_bags_h1", v), t("mk_bags_h2", v)], reveal: why, good: t("correct") + " " + why, example: EX.wholes,
        draw(svg) { T = bench(svg, "market"); show(false); T.signs([[320, 268, t("mk_bag_sign"), { size: 20 }]]); }, after() { show(true); T.cheer(); } };
    } },

    /* Compare two cups by giving them the same bottom number */
    { id: "rename", min: 0, make(R, L) {
      const [b, k] = R.pick([[[2, 2], [2, 3], [2, 4], [3, 2]], [[3, 2], [4, 2], [3, 4], [4, 3], [5, 2], [2, 5]], [[4, 3], [6, 2], [3, 4], [10, 10], [5, 2]]][L]), n = R.int(1, b - 1), D = b * k, r = n * k;
      let y; do { y = D === 100 ? R.int(1, 19) * 5 : R.int(1, D - 1); } while (y === r);
      const v = { a: n + "/" + b, x: y + "/" + D, n, b, k, D, r, y, w: r > y ? n + "/" + b : y + "/" + D }, why = t("rv_rename_why", v);
      let T;
      const show = (open, sign) => { T.items([[n / b, 220], [y / D, 420]].map(([f, x]) => ({ k: "cupfill", x, y: 452, s: 1.8, shut: !open, f: open ? f : 0, color: "#FFE14D" }))); T.signs([[220, 512, v.a, { size: 30 }], [420, 512, v.x, { size: 30 }]].concat(sign ? [[320, 420, r > y ? ">" : "<", { size: 34, fill: "#FFE9A8" }]] : [])); };
      return { std: ["4NFA2"], secs: 60, unit: t("u_over", { d: D }), answer: r, prompt: t("rv_rename", v), hints: [t("rv_rename_h1", v), t("rv_rename_h2", v)], reveal: why, good: t("correct") + " " + why,
        example: () => { const e = ASK.pick([[2, 3, 4], [3, 4, 2], [1, 2, 5], [3, 5, 2], [1, 3, 4]].filter(([p, q, m]) => q !== b || m !== k)), ans = e[0] * e[2]; return { answer: ans, q: t("rv_rename_ex", { a: e[0] + "/" + e[1], D: e[1] * e[2] }), steps: (x) => t("rv_rename_ex_steps", { a: e[0] + "/" + e[1], n: e[0], b: e[1], k: e[2], D: e[1] * e[2], ans: x }) }; },
        draw(svg) { T = bench(svg, "ballpark"); show(L === 0); }, after() { show(true, true); T.cheer(); } };
    } },

    /* The first mark past half a cup */
    { id: "half", min: 0, make(R, L) {
      const b = R.pick([[4, 6, 8], [8, 10, 12], [10, 12, 100]][L]), h = b / 2, r = h + 1, v = { b, h, r }, why = t("rv_half_why", v);
      let T;
      const show = (n) => { T.items([{ k: "cupfill", x: 320, y: 452, s: 2.1, f: n / b, marks: b <= 12 ? b : 0, color: "#FFE14D" }]); T.signs([[320, 510, n + "/" + b, n === r ? green : yellow]]); };
      return { std: ["4NFA2"], secs: 45, unit: t("u_parts"), answer: r, prompt: t("rv_half", v), hints: [t("rv_half_h1", v), t("rv_half_h2", v)], reveal: why, good: t("correct") + " " + why,
        example: () => { const d = ASK.pick([4, 6, 8, 10, 12].filter((x) => x !== b)); return { answer: d / 2 + 1, q: t("rv_half_ex", { b: d }), steps: (x) => t("rv_half_ex_steps", { b: d, h: d / 2, ans: x }) }; },
        draw(svg) { T = bench(svg, "ballpark"); show(0); }, after() { show(r); T.cheer(); } };
    } },

    /* Times as many */
    { id: "times", min: 0, make: (R, L) => sales(R, L, false) },
    { id: "share", min: 1, make: (R, L) => sales(R, L, true) },

    /* A price tag: d/10 + p/100 */
    { id: "cents", min: 0, make(R, L) {
      const [d, p] = KIT.ouTagNumbers(LV[L], R), c = d * 10 + p, v = { d, p, e: d * 10, c, m: money(c) }, why = t("fr_name_why", v);
      let T;
      const show = (done) => { T.items(KIT.ouCoins(d, p)); T.top.replaceChildren(KIT.art.label(330, 262, done ? v.m : t("fr_tag", v), { size: 28, fill: done ? "#CDEBC2" : "#FFE9A8", stroke: "#8A5A34" })); };
      return { std: ["4NFC5", "4NFC6"], secs: 60, unit: t("u_hundredths"), answer: c, prompt: t("fr_name2", v), hints: [t("fr_name_h1", v), t("fr_name_h2", v)], reveal: why, good: t("correct") + " " + why, example: EX.cents,
        draw(svg) { T = bench(svg, "fair"); show(false); }, after() { show(true); T.cheer(); } };
    } },

    /* A price in dimes only */
    { id: "dimes", min: 0, make(R) {
      const d = R.int(2, 9), c = d * 10, v = { d, c, m: money(c) }, why = t("rv_dimes_why", v);
      let T;
      return { std: ["4NFC6", "4NFC5"], secs: 45, unit: t("u_dimes"), answer: d, prompt: t("rv_dimes", v), hints: [t("rv_dimes_h1", v), t("rv_dimes_h2", v)], reveal: why, good: t("correct") + " " + why,
        example: () => { const e = ASK.pick([2, 3, 4, 5, 6, 7, 8].filter((x) => x !== d)); return { answer: e, q: t("rv_dimes_ex", { m: money(e * 10) }), steps: (x) => t("rv_dimes_ex_steps", { m: money(e * 10), c: e * 10, ans: x }) }; },
        draw(svg) { T = bench(svg, "fair"); T.items([]); T.signs([[320, 450, v.m, { size: 40, fill: "#FFE9A8" }]]); },
        after() { T.items(KIT.ouCoins(d, 0)); T.signs([[470, 420, v.m, green]]); T.cheer(); } };
    } },

    /* Tenths of a dollar as hundredths */
    { id: "tenths", min: 0, make(R) {
      const d = R.int(2, 9), kind = R.pick(["cheese", "flour", "napkins", "fruit"]), v = { d, c: d * 10, m: money(d * 10), bag: t("bag_" + kind) }, why = t("fr_ten_why", v);
      let T;
      return { std: ["4NFC5"], secs: 45, unit: t("u_hundredths"), answer: v.c, prompt: t("rv_ten", v), hints: [t("fr_ten_h1"), t("fr_ten_h2", v)], reveal: why, good: t("correct") + " " + why, example: EX.tenths,
        draw(svg) { T = bench(svg, "fair"); T.items([{ k: "bag", kind, x: 320, y: 455, s: 1.8 }]); T.signs([[320, 510, t("pr_of", { f: d + "/10" }), { size: 25 }]]); },
        after() { T.signs([[320, 510, v.m, green]]); T.cheer(); } };
    } }
  ];

  /* The sales board. share: the bigger number is known, and the smaller one is the answer. */
  function sales(R, L, share) {
    const { k, s } = KIT.ouTimes(LV[L], R), foods = R.shuffle(["burger", "taco", "smoothie"]), o = { k, s, few: foods[0], many: foods[1] };
    const v = { k, s, m: k * s, few: KIT.ouFood(o.few), many: KIT.ouFood(o.many) }, key = share ? "bp_share" : "bp_times", why = t(key + "_why", v);
    let T;
    return { std: ["4OAA2"], secs: 60, unit: share ? v.few : v.many, answer: share ? s : v.m, prompt: t(share ? "rv_share" : "rv_times", v), hints: [t(key + "_h1", v), t(key + "_h2", v)], reveal: why, good: t("correct") + " " + why, example: share ? EX.share : EX.times,
      draw(svg) { T = bench(svg, "ballpark"); T.items([[o.few, 220], [o.many, 420]].map(([k, x]) => ({ k, x, y: 446, s: 1.6 }))); KIT.ouSales(T.top, share ? Object.assign({}, o, { s: null }) : o); },
      after() { KIT.ouSales(T.top, o); T.cheer(); } };
  }
})();
