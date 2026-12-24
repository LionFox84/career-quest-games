/* A small picture of the math in each patient's problem, on a card in the corner of the room (Chris, 2026-12-24).
   It shows only what the question says: the two clock times, the doses and the days, the length of the track. It never
   shows the answer. KIT.crPicture(key, v) returns the card for a task's words and numbers (key and v from js/tasks.js),
   and KIT.crShowPicture puts it on a stage. The card is hidden from screen readers, because the question says it all. */
(function () {
  const { s, t } = KIT;
  const INK = "#3B2A20", WOOD = "#8A5A34", RED = "#C9503F", BLUE = "#2D6CDF", PINK = "#F08FA4", WATER = "#8CCBEA", GOLD = "#FFC83D", CREAM = "#FFFEF8";
  const W = 340, H = 200;

  /* Words, centered on x. They shrink to fit when a language needs more room. */
  function words(x, y, text, size, max, more) {
    const str = String(text), fit = Math.min(size || 20, (max || W - 12) / (str.length * 0.58));
    return s("text", Object.assign({ x, y, "text-anchor": "middle", "font-size": fit.toFixed(1), "font-weight": 900, fill: INK }, more), str);
  }
  const on = { fill: "#fff", stroke: INK, "stroke-width": 5, "paint-order": "stroke", "stroke-linejoin": "round" };   // words on top of a color
  const rect = (x, y, w, h, rx, fill, more) => s("rect", Object.assign({ x, y, width: w, height: h, rx, fill, stroke: INK, "stroke-width": 3 }, more));
  const path = (d, fill, more) => s("path", Object.assign({ d, fill: fill || "none", stroke: INK, "stroke-width": 3, "stroke-linejoin": "round", "stroke-linecap": "round" }, more));
  const list = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  /* n things side by side, centered on cx. f(center, i) draws one. */
  const row = (n, cx, step, f) => list(n, (i) => f(cx + (i - (n - 1) / 2) * step, i));

  /* ---------- The things in the pictures ---------- */
  function clock(cx, cy, time, label) {
    const [hr, min] = time.split(":").map(Number), at = (a, r) => [cx + Math.sin(a) * r, cy - Math.cos(a) * r];
    const line = (a, r0, r1, w, c) => { const p = at(a, r0), q = at(a, r1); return s("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: c || INK, "stroke-width": w, "stroke-linecap": "round" }); };
    return s("g", {}, s("circle", { cx, cy, r: 65, fill: "#fff", stroke: WOOD, "stroke-width": 8 }),
      ...list(60, (i) => line(i * Math.PI / 30, i % 5 ? 56 : 52, 59, i % 5 ? 1.2 : 3)),
      ...list(12, (i) => { const p = at((i + 1) * Math.PI / 6, 41); return words(p[0], p[1] + 6, i + 1, 17); }),
      line((hr % 12 + min / 60) * Math.PI / 6, 0, 25, 6), line(min * Math.PI / 30, 0, 45, 4, RED), s("circle", { cx, cy, r: 5, fill: INK }), words(cx, 184, label, 22, 164));
  }
  /* A clear cup with a dose in it. cx is its middle, w its width. */
  function cup(cx, y, w, amount, unit, fill) {
    const h = w * 1.15, x = cx - w / 2, in1 = w * 0.05, in2 = w * 0.11;
    return s("g", {}, path(`M${x} ${y}h${w}l${-in2} ${h}h${2 * in2 - w}Z`, "#F4FBFD"), path(`M${x + in1} ${y + h * 0.38}h${w - 2 * in1}l${in1 - in2} ${h * 0.62}h${2 * in2 - w}Z`, fill || PINK, { "stroke-width": 0 }), path(`M${x} ${y}h${w}l${-in2} ${h}h${2 * in2 - w}Z`),
      words(cx, y + h * 0.7, amount, w * 0.36, w * 0.8, on), words(cx, y + h * 0.94, unit, w * 0.24, w * 0.8));
  }
  /* A bottle with its amount on the label */
  const bottle = (cx, y, w, h, label, fill) => s("g", {}, rect(cx - w * 0.22, y, w * 0.44, h * 0.14, 4, "#6B7A8F"), path(`M${cx - w * 0.2} ${y + h * 0.14}h${w * 0.4}v${h * 0.06}q${w * 0.3} ${h * 0.05} ${w * 0.3} ${h * 0.2}v${h * 0.54}q0 ${h * 0.06} ${-w * 0.08} ${h * 0.06}h${-w * 0.84}q${-w * 0.08} 0 ${-w * 0.08} ${-h * 0.06}v${-h * 0.54}q0 ${-h * 0.15} ${w * 0.3} ${-h * 0.2}Z`, fill),
    s("rect", { x: cx - w * 0.44, y: y + h * 0.5, width: w * 0.88, height: h * 0.3, rx: 4, fill: "#fff" }), words(cx, y + h * 0.5 + h * 0.15 + 7, label, 20, w * 0.82));
  /* A row of calendar pages, one for each day, and how many there are */
  function days(cx, y, d, room) {
    const step = Math.min(40, room / d), w = step - 4;
    return [...row(d, cx, step, (x, i) => s("g", {}, rect(x - w / 2, y, w, 34, 5, "#fff", { "stroke-width": 2.5 }), s("rect", { x: x - w / 2 + 1, y: y + 1, width: w - 2, height: 8, fill: RED }), words(x, y + 28, i + 1, 17, w - 3))), words(cx, y + 56, t("pic_days", { d }), 20, room)];
  }
  const heart = (cx, cy, k, n) => s("g", {}, path(`M${cx} ${cy + 38 * k}C${cx - 58 * k} ${cy} ${cx - 44 * k} ${cy - 44 * k} ${cx - 20 * k} ${cy - 38 * k}Q${cx - 6 * k} ${cy - 35 * k} ${cx} ${cy - 20 * k}Q${cx + 6 * k} ${cy - 35 * k} ${cx + 20 * k} ${cy - 38 * k}C${cx + 44 * k} ${cy - 44 * k} ${cx + 58 * k} ${cy} ${cx} ${cy + 38 * k}Z`, "#E8604F"), words(cx, cy + 5 * k, n, 32 * k, 90, on));
  /* A stopwatch with sec of its 60 seconds colored in */
  function timer(cx, cy, r, sec) {
    const a = sec / 60 * 2 * Math.PI, x = cx + Math.sin(a) * r, y = cy - Math.cos(a) * r;
    return s("g", {}, rect(cx - 7, cy - r - 13, 14, 12, 3, "#8895A7"), s("circle", { cx, cy, r, fill: "#fff" }), path(`M${cx} ${cy}V${cy - r}A${r} ${r} 0 ${sec > 30 ? 1 : 0} 1 ${x} ${y}Z`, GOLD, { "stroke-width": 2 }), s("circle", { cx, cy, r, fill: "none", stroke: INK, "stroke-width": 5 }));
  }
  const flag = (x, y, c, dir) => path(`M${x} ${y + 44}V${y}l${dir * 24} 9l${dir * -24} 9`, c);
  /* The walking track, with its length over it */
  const track = (y, m) => [flag(30, y - 40, "#3E8E4F", 1), flag(310, y - 40, RED, -1), rect(16, y, 308, 34, 17, "#E79A63"), s("line", { x1: 36, y1: y + 17, x2: 304, y2: y + 17, stroke: "#fff", "stroke-width": 3, "stroke-dasharray": "12 9" }),
    path(`M80 ${y - 11}H260M90 ${y - 18}l-10 7l10 7M250 ${y - 18}l10 7l-10 7`), words(170, y - 20, m, 22, 200)];
  const laps = (y, n) => row(n, 170, 32, (x, i) => s("g", {}, s("circle", { cx: x, cy: y, r: 13, fill: GOLD, stroke: INK, "stroke-width": 2.5 }), words(x, y + 6, i + 1, 17)));
  const goal = (cx, y, text, w) => s("g", {}, rect(cx - w / 2, y, w, 34, 17, "#E4F3DE", { stroke: "#3E8E4F" }), words(cx, y + 24, text, 20, w - 18));
  /* A tube of skin cream in d equal parts. parts holds [how many, color] for what was used. */
  function tube(d, parts) {
    const x = 26, y = 26, w = 264, u = w / d, cells = parts.flatMap(([n, c]) => list(n, () => c));
    return [path(`M${x - 12} ${y - 6}h10v84h-10Z`, "#B9C6D3"), rect(x + w, y + 20, 28, 32, 5, "#6B7A8F"), ...list(d, (i) => s("rect", { x: x + i * u, y, width: u, height: 72, fill: cells[i] || "#fff", stroke: INK, "stroke-width": 2 })), rect(x, y, w, 72, 6, "none", { "stroke-width": 4 })];
  }
  const part = (cx, c, frac, label, max) => s("g", {}, rect(cx - 34, 116, 68, 38, 9, "#fff", { stroke: c, "stroke-width": 5 }), words(cx, 143, frac, 22, 58), label ? words(cx, 180, label, 19, max) : "");
  /* A breathing meter with a score on its screen */
  const meter = (cx, y, w, score, label) => s("g", {}, path(`M${cx - 9} ${y}h18v18h-18Z`, "#D7E0E8"), rect(cx - w / 2, y + 16, w, 74, 14, "#5BA9A0"), rect(cx - w / 2 + 8, y + 28, w - 16, 48, 7, "#EAFBF3", { "stroke-width": 2.5 }), words(cx, y + 62, score, 28, w - 24), words(cx, y + 116, label, 20, w + 8));
  const brush = (cx, y, k) => s("g", { transform: `translate(${cx} ${y}) scale(${k})` }, rect(-46, 12, 92, 11, 5, "#4E8FD0", { "stroke-width": 2.5 }), rect(16, -2, 28, 14, 3, "#fff", { "stroke-width": 2.5 }), path("M23 -1V11M30 -1V11M37 -1V11", null, { "stroke-width": 1.8, stroke: "#7FA9C9" }));
  const TOOTH = "M0 -13C-5 -18 -16 -17 -16 -6C-16 2 -12 4 -11 12C-10 20 -6 20 -4.500 13C-3.500 8 -2 6 0 6C2 6 3.500 8 4.500 13C6 20 10 20 11 12C12 4 16 2 16 -6C16 -17 5 -18 0 -13Z";
  const tooth = (x, y, k) => s("g", { transform: `translate(${x} ${y}) scale(${k})` }, path(TOOTH, "#fff", { "stroke-width": 2.5 }), path("M-6 -3l4.500 5l8 -9", null, { stroke: "#2E8B57", "stroke-width": 4.5 }));
  const face = (x, y) => s("g", {}, path(`M${x - 14} ${y + 30}q0 -16 14 -16t14 16Z`, "#5C9BD6", { "stroke-width": 2.5 }), s("circle", { cx: x, cy: y, r: 11, fill: "#D9A27A", stroke: INK, "stroke-width": 2.5 }));
  const tile = (cx, y, w, text, fill) => s("g", {}, rect(cx - w / 2, y, w, 62, 9, fill || "#fff"), words(cx, y + 40, text, 26, w - 10));
  const plus = (x, y) => words(x, y, "+", 32);

  /* ---------- One picture for each kind of question ---------- */
  const doses = (v, cx, room, y) => [...row(v.k || 1, cx, room / (v.k || 1), (x) => cup(x, y, Math.min(62, room / (v.k || 1) - 6), v.a, "mL")), words(cx, y + 92, v.k ? t("pic_times", { k: v.k }) : t("pic_each"), 20, room)];
  const PIC = {
    tm: (v) => [clock(84, 76, v.s, t("pic_starts", v)), clock(256, 76, v.e, t("pic_ends", v)), path("M158 76h22m-9 -9l9 9l-9 9", null, { stroke: WOOD, "stroke-width": 6 })],
    pu: (v) => [heart(92, 72, 1.35, v.b), timer(250, 78, 50, v.sec), words(92, 156, t("pic_beats"), 20, 160), words(250, 156, t("pic_sec", v), 20, 160), words(170, 188, t("pic_minute"), 19)],
    pu3: (v) => [heart(62, 62, 1.05, v.r), heart(190, 62, 1.05, v.e), timer(296, 70, 32, 15), words(62, 132, t("pic_rest"), 19, 116), words(184, 132, t("pic_after"), 19, 128), words(296, 132, t("pic_secs", { sec: 15 }), 19, 86), words(170, 178, t("pic_minute"), 19)],
    ph: (v) => (v.B ? [bottle(52, 12, 84, 150, v.B + " mL", "#E9A7B8"), words(52, 188, t("pic_bottle"), 19, 98), ...doses(v, 222, 224, 8), ...days(222, 124, v.d, 224)] : [...doses(v, 170, 300, 8), ...days(170, 124, v.d, 320)]),
    lb0: (v) => { const two = v.k > 5, top = two ? Math.ceil(v.k / 2) : v.k; return [...row(top, 170, 62, (x) => bottle(x, two ? 4 : 30, 46, two ? 78 : 104, "1 L", WATER)), ...(two ? row(v.k - top, 170, 62, (x) => bottle(x, 86, 46, 78, "1 L", WATER)) : []), words(170, 190, v.k + " L", 24)]; },
    lb1: (v) => { const top = v.k > 4 ? Math.ceil(v.k / 2) : v.k, low = v.k - top; return [...row(top, 106, 50, (x) => bottle(x, low ? 4 : 34, 42, low ? 76 : 100, "1 L", WATER)), ...row(low, 106, 50, (x) => bottle(x, 84, 42, 76, "1 L", WATER)), plus(222, 98), cup(284, 40, 90, v.m, "mL", WATER), words(106, 190, v.k + " L", 24), words(284, 190, v.m + " mL", 24, 104)]; },
    lb2: (v) => [rect(118, 10, 104, 80, 6, "#D3A568"), path("M118 36H222M160 10v26h20v-26", null, { "stroke-width": 2.5 }), rect(84, 92, 172, 12, 6, "#B9C6D3"), path("M92 106h156l22 78h-200Z", "#6B7A8F"), rect(94, 120, 152, 48, 8, "#EAFBF3"), words(170, 153, `${v.k} kg ${v.m} g`, 26, 138)],
    lb3: (v) => [bottle(84, 8, 104, 148, v.k + " L", WATER), path("M156 88h50m-14 -13l14 13l-14 13", null, { stroke: WOOD, "stroke-width": 7 }), cup(270, 40, 90, v.m, "mL", WATER), words(84, 188, t("pic_bottle"), 20, 150), words(270, 188, t("pic_used"), 20, 150)],
    rh0: (v) => [...track(60, t("pic_m", { n: v.m })), ...laps(128, v.n), words(170, 176, t("pic_walked", v), 20)],
    rh2: (v) => [...track(60, t("pic_m", { n: v.m })), words(170, 120, t("pic_lap"), 20), goal(170, 146, t("pic_goal", { n: t("pic_m", { n: v.G }) }), 250)],
    rh3: (v) => [...track(54, t("pic_m", { n: v.m })), ...laps(112, v.n), words(170, 148, t("pic_laps", v), 19), goal(170, 158, t("pic_goal", { n: t("pic_m", { n: v.G }) }), 250)],
    fr0: (v) => [...tube(v.d, [[v.a, "#F2A7C3"], [v.b, "#8CC4F0"]]), part(90, "#C2447A", v.a + "/" + v.d, t("pic_last_week"), 158), part(250, "#2F78B7", v.b + "/" + v.d, t("pic_this_week"), 158)],
    fr3: (v) => [...tube(v.d, [[v.a, "#F2A7C3"], [v.b, "#8CC4F0"], [v.c, "#F7CB6B"]]), part(66, "#C2447A", v.a + "/" + v.d), part(170, "#2F78B7", v.b + "/" + v.d), part(274, "#B77A00", v.c + "/" + v.d), words(170, 184, t("pic_used"), 20)],
    br0: (v) => [meter(88, 30, 130, v.y, t("pic_last_visit")), meter(252, 30, 130, v.x, t("pic_today"))],
    br2: (v) => [v.a, v.b, v.c].map((n, i) => meter(60 + i * 110, 30, 98, n, t("pic_try", { n: i + 1 }))),
    br3: (v) => [meter(92, 8, 118, v.a, t("pic_try", { n: 1 })), meter(248, 8, 118, v.b, t("pic_try", { n: 2 })), goal(170, 148, t("pic_goal", { n: t("pic_pts", { n: v.G }) }), 250)],
    pt: (v, key) => { const seq = v.seq.split(", ").concat(key === "pt3" ? [" ", "?"] : ["?"]), n = seq.length, step = 328 / n; return row(n, 170, step, (x, i) => tile(x, 66, step - 8, seq[i], seq[i] === "?" ? "#FFE9A8" : seq[i] === " " ? "#D5DCE6" : "")); },
    dn0: (v) => [brush(100, 24, 1.3), brush(240, 24, 1.3), words(170, 98, t("pic_times", { k: 2 }), 20), ...days(170, 124, v.d, 324)],
    dn1: (v) => [brush(100, 14, 1.2), brush(240, 14, 1.2), words(100, 72, t("pic_min", { n: 2 }), 21, 130), words(240, 72, t("pic_min", { n: 2 }), 21, 130), words(170, 104, t("pic_times", { k: 2 }), 19), ...days(170, 124, v.d, 324)],
    dn2: (v) => [...list(v.r, (r) => row(v.k, 170, 38, (x) => tooth(x, (v.r === 3 ? 26 : 38) + r * (v.r === 3 ? 42 : 54), v.r === 3 ? 0.95 : 1.1))).flat(), words(170, 154, t("pic_checked", v), 19), words(170, 186, t("pic_teeth"), 21)],
    dn3: (v) => [...row(v.p, 170, 38, (x) => face(x, 20)), words(170, 74, t("pic_patients", v), 20), rect(18, 92, 138, 48, 10, "#CFE5F7"), plus(170, 126), rect(184, 92, 138, 48, 10, "#DDF0D2"), words(87, 123, t("pic_min", { n: v.m }), 22, 124), words(253, 123, t("pic_min", { n: v.c }), 22, 124), words(87, 168, t("pic_visit"), 19, 150), words(253, 168, t("pic_clean"), 19, 150)]
  };
  /* Questions that look alike share a picture */
  const SAME = { ph0: "ph", ph1: "ph", ph2: "ph", fr2: "fr0", pt0: "pt", pt3: "pt" };
  /* The short pictures: where each starts, and how tall it is. The rest fill the card. */
  const SHORT = { pt: [56, 82], br0: [24, 128], br2: [24, 128], rh0: [12, 172] };
  const keyOf = (key) => (/^tm/.test(key) ? "tm" : SAME[key] || key);

  KIT.crPicture = function (key, v) {
    const make = PIC[keyOf(key)], [top, tall] = SHORT[keyOf(key)] || [0, H];
    return make ? s("svg", { viewBox: `-10 ${top - 8} ${W + 20} ${tall + 16}`, class: "cr-pic", "aria-hidden": "true" }, ...make(v, key)) : null;
  };
  /* Put the picture on a stage, in place of the last one. With no question, it only takes the last one away. */
  KIT.crShowPicture = function (stage, ask) {
    stage.querySelectorAll(".cr-pic").forEach((el) => el.remove());
    const pic = ask && KIT.crPicture(ask.key, ask.v);
    if (pic) stage.append(pic);
  };
})();
