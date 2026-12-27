/* Flat pictures for Order Up!: the food on the order tickets, the cups and price tags students choose from, the sales board,
   and the whole kitchen for the flat version (?flat=1).
   Nico, the career people, and the title picture are pictures of the 3D ones (js/pics-ou.js, made by tools/kk-pics.js). */
(function () {
  const { s } = KIT, A = KIT.art, P = KIT.ouPics || {};
  const LINE = "#4A2F1B";
  const pic = (...kids) => s("svg", { viewBox: "0 0 64 64", class: "food-ico", "aria-hidden": "true" }, kids);
  const oval = (cx, cy, rx, ry, fill, stroke) => s("ellipse", { cx, cy, rx, ry, fill, stroke: stroke || "none", "stroke-width": 3 });
  const shape = (d, fill, more) => s("path", Object.assign({ d, fill, stroke: LINE, "stroke-width": 3, "stroke-linejoin": "round", "stroke-linecap": "round" }, more));

  A.food = {
    /* A folded shell with beans, lettuce, and tomato showing at the top */
    taco: () => pic(
      shape("M9 47 C6 22 22 9 35 11 C50 13 58 30 56 47 Z", "#E9A93B"),
      [[17, 25], [25, 17], [34, 14], [43, 17], [50, 26]].map(([x, y], i) => oval(x, y, 6.5, 5.5, ["#6FB24A", "#7A4A2E", "#E2503F", "#7A4A2E", "#6FB24A"][i], LINE)),
      shape("M7 51 C5 29 19 18 31 20 C45 22 54 36 53 51 C53 54 7 54 7 51 Z", "#FFCB5E"),
      shape("M20 36 L21 36 M32 31 L33 31 M41 42 L42 42 M27 45 L28 45", "none", { stroke: "#D98F28", "stroke-width": 4 })),
    /* A folded tortilla with grill marks and cheese at the edge */
    quesadilla: () => pic(
      shape("M5 44 C8 18 29 10 58 13 C60 34 46 54 22 56 C10 57 5 53 5 44 Z", "#FFC53A"),
      shape("M6 38 C10 16 30 8 58 11 C58 30 44 48 22 50 C11 50 6 47 6 38 Z", "#F3D08C"),
      shape("M19 26 L33 41 M30 19 L44 34 M41 15 L52 26", "none", { stroke: "#A8682F", "stroke-width": 4.5 })),
    /* A cup with a dome lid and a straw */
    smoothie: () => pic(
      shape("M36 18 L43 3 L50 5", "none", { stroke: "#2F8F92", "stroke-width": 5 }),
      shape("M15 24 L20 57 C20 61 44 61 44 57 L49 24 Z", "#F07F9C"),
      shape("M12 24 C13 12 51 12 52 24 Z", "#FFE3EA"),
      shape("M21 33 L24 53", "none", { stroke: "#FFC1CF", "stroke-width": 4 })),
    /* Bun, lettuce, tomato, patty, bun */
    burger: () => pic(
      shape("M9 47 H55 C55 56 50 58 45 58 H19 C14 58 9 56 9 47 Z", "#E2A04A"),
      shape("M7 41 H57 V44 C57 48 53 49 50 49 H14 C11 49 7 48 7 44 Z", "#7A4A2E"),
      shape("M9 34 H55 V40 H9 Z", "#E2503F"),
      shape("M6 32 C10 39 14 28 19 34 C24 40 28 28 33 34 C38 40 42 28 46 34 C51 40 54 28 58 32 L56 28 H8 Z", "#7CBF4E"),
      shape("M8 29 C8 14 20 7 32 7 C44 7 56 14 56 29 Z", "#EBAE55"),
      shape("M23 17 L24 17 M34 13 L35 13 M44 19 L45 19 M32 22 L33 22", "none", { stroke: "#FFF3D2", "stroke-width": 4 })),
    /* A slice of cheese pizza */
    pizza: () => pic(
      shape("M8 16 C22 6 42 6 56 16 L34 58 C33 60 31 60 30 58 Z", "#FFC947"),
      shape("M6 19 C5 9 20 5 32 5 C44 5 59 9 58 19 C58 23 54 23 52 21 C40 14 24 14 12 21 C10 23 6 23 6 19 Z", "#D9964A"),
      [[25, 27], [40, 26], [32, 40]].map(([x, y]) => oval(x, y, 4.5, 4, "#5FA052", LINE)))
  };

  /* ---------- What students choose from and build with ---------- */
  /* One of the same-size cups, 60 by 84. a/b full. how: "open" shows the fill and a line for every part, "shut" hides it with a lid. */
  A.ouCup = function (a, b, how, x, y, k) {
    const TOP = 16, H = 60, at = (f) => TOP + H * (1 - f), half = (yy) => 21 + 6 * (1 - (yy - TOP) / H), g = s("g", { transform: `translate(${x || 0} ${y || 0}) scale(${k || 1})` });
    const cup = `M${30 - half(TOP)} ${TOP} L${30 - half(TOP + H)} ${TOP + H} C${30 - half(TOP + H)} ${TOP + H + 4} ${30 + half(TOP + H)} ${TOP + H + 4} ${30 + half(TOP + H)} ${TOP + H} L${30 + half(TOP)} ${TOP} Z`;
    if (how === "shut") {
      /* A yellow paper cup with a slice of lemon on it, a white lid, and a straw */
      g.append(shape("M34 10 L38 -4 L46 -6", "none", { stroke: "#D9604F", "stroke-width": 5 }), shape(cup, "#FFCF33"), s("circle", { cx: 30, cy: 48, r: 14, fill: "#FFFDF4" }), s("circle", { cx: 30, cy: 48, r: 11, fill: "#FFE14D" }), s("path", { d: "M30 38 V58 M21.4 43 L38.6 53 M21.4 53 L38.6 43", stroke: "#FFFDF4", "stroke-width": 2 }), shape("M1 18 C1 11 5 10 10 10 L12 6 H48 L50 10 C55 10 59 11 59 18 Z", "#FFFDF4"));
      return g;
    }
    const f = Math.min(1, a / b), y0 = at(f);
    g.append(s("path", { d: cup, fill: "#EFF8FA" }), s("path", { d: `M${30 - half(y0)} ${y0} L${30 - half(TOP + H)} ${TOP + H} C${30 - half(TOP + H)} ${TOP + H + 4} ${30 + half(TOP + H)} ${TOP + H + 4} ${30 + half(TOP + H)} ${TOP + H} L${30 + half(y0)} ${y0} Z`, fill: "#FFD84A" }));
    if (b <= 12) for (let i = 1; i < b; i++) { const yy = at(i / b); g.append(s("line", { x1: 30 - half(yy), x2: 30 + half(yy), y1: yy, y2: yy, stroke: LINE, "stroke-width": 1.5, opacity: 0.6 })); }
    g.append(shape(cup, "none"));
    return g;
  };
  /* A round ✗ for a cup that was crossed off */
  A.ouCross = (x, y) => s("g", { "aria-hidden": "true" }, s("circle", { cx: x, cy: y, r: 19, fill: "#A33B2B", stroke: "#fff", "stroke-width": 4 }), s("path", { d: `M${x - 7} ${y - 7} L${x + 7} ${y + 7} M${x + 7} ${y - 7} L${x - 7} ${y + 7}`, stroke: "#fff", "stroke-width": 5, "stroke-linecap": "round" }));
  A.ouCupIcon = (a, b, how) => s("svg", { viewBox: "-3 -8 66 92", class: "cup-ico", "aria-hidden": "true" }, A.ouCup(a, b, how));
  /* Coins with their value in words that match the math: a dime is 1/10 of a dollar */
  A.ouCoin = (kind, x, y, r) => s("g", {}, s("circle", { cx: x, cy: y, r, fill: kind === "dime" ? "#D3DBE1" : "#C97842", stroke: LINE, "stroke-width": 2.5 }), s("circle", { cx: x, cy: y, r: r * 0.72, fill: "none", stroke: kind === "dime" ? "#97A5AF" : "#F0B583", "stroke-width": 2 }));
  A.ouCoinIcon = (kind) => s("svg", { viewBox: "0 0 40 40", class: "coin2-ico", "aria-hidden": "true" }, A.ouCoin(kind, 20, 20, kind === "dime" ? 14 : 17));

  /* ---------- The sales board: a chalkboard that hangs in the window for the close-up rounds ----------
     It is drawn over the 3D picture and over the flat one, so both show the same thing.
     bars: [{ name, n: boxes, text: what each box says, cls }], title: words at the top */
  A.ouBoard = function (o) {
    const x = o.x || 110, y = o.y || 66, w = o.w || 580, rowH = o.rowH || 78, hh = 62 + o.bars.length * rowH, left = 206, g = s("g", { class: "ou-board" });
    g.append(s("rect", { x: x - 9, y: y - 9, width: w + 18, height: hh + 18, rx: 16, fill: "#A9743E", stroke: "#6B4423", "stroke-width": 3 }), s("rect", { x, y, width: w, height: hh, rx: 9, fill: "#2B4A43" }),
      s("text", { x: x + w / 2, y: y + 36, "text-anchor": "middle", "font-size": 25, "font-weight": 900, fill: "#FFF6DC" }, o.title));
    const most = Math.max(...o.bars.map((q) => q.n)), bw = Math.min(150, (w - left - 24) / most);
    o.bars.forEach((q, i) => {
      const yy = y + 52 + i * rowH, icon = q.icon();
      icon.setAttribute("x", x + 14); icon.setAttribute("y", yy + 8); icon.setAttribute("width", 46); icon.setAttribute("height", 46);
      g.append(icon, s("text", { x: x + 68, y: yy + 39, "font-size": q.name.length > 10 ? 17.5 : 20, "font-weight": 800, fill: "#FFFDF5" }, q.name));
      for (let k = 0; k < q.n; k++) g.append(s("rect", { x: x + left + k * bw + 2, y: yy + 6, width: bw - 4, height: 50, rx: 8, fill: q.fill || "#FFC83D", stroke: "#1E332E", "stroke-width": 2 }),
        s("text", { x: x + left + (k + 0.5) * bw, y: yy + 39, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "#3A2413" }, q.text));
    });
    return g;
  };

  /* ---------- The flat kitchen: a counter, its stations, and the customers' pictures ----------
     js/rush.js puts the same tickets and buttons on top of it as on the 3D scene, and calls set() when something changes.
     AT: { shift, time, kinds: what each station is, stations: where, coach: x, cook: a picture to show there, paint } */
  A.ouKitchen = function (svg, AT) {
    const G = (o) => s("g", o || {}), folk = G(), food = G(), things = G(), paint = AT.paint || ["#2F8F92"];
    let spots = [];
    const box = (x, y, w, h, fill, rx) => s("rect", { x, y, width: w, height: h, rx: rx || 0, fill });
    const early = AT.time === "early", sky = { early: "#CBE6F2", late: "#F6DDB4", night: "#4B437A" }[AT.time] || { market: "#CBE6F2", ballpark: "#F6D9B8", fair: "#CFE3F4" }[AT.shift] || "#CBE6F2";
    svg.append(box(-400, -200, 1600, 960, sky), box(-400, 210, 1600, 300, "#9CC873"), box(-400, 268, 1600, 120, "#DCCFB6"));
    if (AT.shift === "ballpark") {
      /* Far-off stands full of fans (each color is one line of round dots), the scoreboard, the wall, and a small field */
      const dots = (pts, c, w) => s("path", { d: pts.map(([x, y]) => `M${x} ${y}h0.01`).join(""), stroke: c, "stroke-width": w, "stroke-linecap": "round", fill: "none" });
      const COL = ["#D9604F", "#3F78B5", "#FBF4E6", "#EDB84A", "#5FA052"], SKIN = ["#F1C27D", "#8D5524", "#C68642"], body = COL.map(() => []), head = SKIN.map(() => []);
      for (let k = 0; k < 5; k++) for (let i = 0; i < 100; i++) { const n = (i * 7 + k * 13 + i * i * 3 + k * k * 5) % 17; if (n > (early ? 2 : 14)) continue; const x = -398 + i * 16 + (k % 2) * 8, y = 70 + k * 17; body[n % 5].push([x, y]); head[n % 3].push([x, y - 8]); }
      const lamp = (x) => [box(x - 3, 10, 6, 60, "#7E8B96"), box(x - 32, -6, 64, 28, "#5D6A74", 5), dots([-22, -7, 8, 23].flatMap((d) => [[x + d - 1, 1], [x + d - 1, 14]]), "#FFF6C8", 9)];
      svg.append(...[110, 690].flatMap(lamp), box(-400, 56, 1600, 96, "#A9B5BE"), ...[1, 2, 3, 4].map((k) => box(-400, 58 + k * 17, 1600, 3, "#8794A0")));
      body.forEach((q, i) => svg.append(dots(q, COL[i], 12))); head.forEach((q, i) => svg.append(dots(q, SKIN[i], 8)));
      svg.append(box(330, 44, 140, 104, "#1F4D3A", 5), box(326, 40, 148, 7, "#EDB84A", 3), dots([0, 1, 2, 3, 4, 5].flatMap((k) => [[352 + k * 19, 74], [352 + k * 19, 98]]), "#FFE08A", 8), dots([[372, 124], [391, 124]], "#7BD16A", 8), dots([[410, 124], [429, 124]], "#3E6B55", 8),
        box(-400, 148, 1600, 26, "#2F6B4F"), box(-400, 145, 1600, 5, "#F4C531"), box(-400, 182, 1600, 34, "#9CC873"), box(-400, 174, 1600, 9, "#C98F5E"),
        shape("M400 262 L262 212 Q400 176 538 212 Z", "#C98F5E", { stroke: "none" }), shape("M400 251 L318 222 L400 197 L482 222 Z", "#86BC60", { stroke: "none" }), oval(400, 224, 17, 5, "#D6A172"), shape("M100 176 L400 262 L700 176", "none", { stroke: "#FFFFFF", "stroke-width": 2.5 }),
        dots([[400, 196], [317, 222], [483, 222], [400, 260]], "#FFFFFF", 7));
      if (!early) svg.append(dots([[400, 216], [300, 206], [350, 194], [450, 194], [505, 208], [190, 190], [400, 184], [610, 190]], "#D9604F", 10), dots([[400, 209], [300, 199], [350, 187], [450, 187], [505, 201], [190, 183], [400, 177], [610, 183]], "#C68642", 7));
    }
    else if (AT.shift === "fair") svg.append(/* The carousel */ box(446, 214, 148, 18, "#EDB84A", 5), box(510, 120, 20, 96, "#F9A9BD"), ...[0, 1, 2, 3].flatMap((i) => { const x = 463 + i * 38, y = 176 + (i % 2) * 10; return [box(x - 1.5, 122, 3, 92, "#C99A62"), s("path", { d: `M${x - 14} ${y + 20} V${y + 4} C${x - 14} ${y - 4} ${x} ${y - 2} ${x + 4} ${y - 2} L${x + 9} ${y - 14} L${x + 18} ${y - 8} L${x + 12} ${y - 4} L${x + 10} ${y + 20} H${x + 6} V${y + 10} H${x - 9} V${y + 20} Z`, fill: ["#FFFDF5", "#C98F5E", "#8E6FC0", "#6FA8DC"][i] })]; }), ...[0, 1, 2, 3, 4, 5].map((i) => s("path", { d: `M520 70 L${434 + i * 28.7} 122 H${434 + (i + 1) * 28.7} Z`, fill: i % 2 ? "#FBF4E6" : "#D9604F" })), box(434, 120, 172, 9, "#EDB84A", 4),
      /* Two tents with open doors, and the carnival game between them: a striped booth with a prize wheel */
      ...[[90, "#D9604F"], [720, "#2F8F92"]].flatMap(([x, c]) => [box(x - 62, 168, 124, 66, "#FBF4E6"), box(x - 54, 168, 22, 66, c), box(x + 32, 168, 22, 66, c), shape(`M${x - 22} 234 V178 H${x + 22} V234 Z`, "#46362B", { stroke: "none" }), shape(`M${x - 24} 178 H${x} Q${x - 12} 210 ${x - 24} 216 Z M${x + 24} 178 H${x} Q${x + 12} 210 ${x + 24} 216 Z`, c, { stroke: "none" }), s("path", { d: `M${x - 74} 172 L${x} 92 L${x + 74} 172 Z`, fill: c })]),
      box(196, 126, 148, 82, "#FBF4E6"), ...[0, 1, 2, 3].map((i) => box(196 + i * 37, 126, 18.5, 82, "#8E6FC0")), s("circle", { cx: 270, cy: 164, r: 32, fill: "#A9743E" }),
      ...["#D9604F", "#FFC83D", "#2F8F92", "#F9A9BD", "#4E8AC9", "#5FA052"].map((c, i) => { const p = (k) => `${270 + Math.cos(k * Math.PI / 3) * 28} ${164 + Math.sin(k * Math.PI / 3) * 28}`; return s("path", { d: `M270 164 L${p(i)} A28 28 0 0 1 ${p(i + 1)} Z`, fill: c }); }), s("circle", { cx: 270, cy: 164, r: 6, fill: "#FBF4E6" }),
      box(190, 202, 160, 10, "#C99A62", 4), ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [box(194 + i * 19, 212, 19, 26, i % 2 ? "#FBF4E6" : "#8E6FC0"), box(188 + i * 20.5, 100, 20.5, 30, i % 2 ? "#FBF4E6" : "#8E6FC0", 6)]));
    else [-60, 260, 580].forEach((x, i) => { const c = ["#D9604F", "#2F8F92", "#EDB84A"][i]; svg.append(box(x + 4, 122, 9, 118, "#A9743E"), box(x + 207, 122, 9, 118, "#A9743E"), box(x, 176, 220, 64, "#C99A62", 6), ...[0, 1, 2].flatMap((k) => [0, 1, 2, 3].map((n) => s("circle", { cx: x + 34 + k * 62 + n * 11, cy: 172 - (n % 2) * 4, r: 7, fill: ["#E2503F", "#77B84C", "#F28C28"][k] })))); for (let k = 0; k < 6; k++) svg.append(box(x - 8 + k * 40, 96, 40, 34, k % 2 ? "#FBF4E6" : c, 8)); });
    svg.append(folk, box(-400, 318, 1600, 26, "#E7EDF0"), box(-400, 344, 1600, 420, paint[0]), box(-400, 336, 1600, 12, "#B9C6CC"));
    const q = (AT.kinds || []).length > 3 ? 0.76 : 1;
    (AT.kinds || []).forEach((kind, i) => {
      const [x, y] = AT.stations[i], g = G({ transform: `translate(${x} ${y}) scale(${q}) translate(${-x} ${-y})` });
      g.append(...{
        grill: () => [box(x - 96, y - 26, 192, 60, "#5B6470", 12), box(x - 84, y - 18, 168, 34, "#2F343D", 8)],
        oven: () => [s("path", { d: `M${x - 92} ${y + 30} V${y - 14} C${x - 88} ${y - 92} ${x + 88} ${y - 92} ${x + 92} ${y - 14} V${y + 30} Z`, fill: "#C8694A", stroke: LINE, "stroke-width": 4 }), s("path", { d: `M${x - 72} ${y + 22} V${y - 10} C${x - 68} ${y - 66} ${x + 68} ${y - 66} ${x + 72} ${y - 10} V${y + 22} Z`, fill: "#5A3527" }), box(x - 90, y + 18, 180, 16, "#E8D9BE", 6)],
        pan: () => [oval(x, y + 6, 98, 34, "#5B6470"), oval(x, y, 86, 26, "#2A2F38"), box(x + 78, y - 6, 38, 14, "#2A2F38", 7)],
        blender: () => [box(x - 78, y + 8, 60, 30, "#5B6470", 8), s("path", { d: `M${x - 78} ${y - 66} L${x - 68} ${y + 10} H${x - 28} L${x - 18} ${y - 66} Z`, fill: "#DDF0F4", stroke: "#7D96A0", "stroke-width": 4 }), box(x - 84, y - 78, 72, 14, "#2A2F38", 6)]
      }[kind]());
      svg.append(g);
    });
    const face = AT.cook ? AT.cook() : null;
    if (AT.coach && (face || P.coach)) {
      svg.append(s("circle", { cx: AT.coach, cy: 420, r: 66, fill: "#FBE9B7", stroke: "#8A5A34", "stroke-width": 5 }));
      if (face) { [["x", AT.coach - 63], ["y", 357], ["width", 126], ["height", 126]].forEach(([k, v]) => face.setAttribute(k, v)); svg.append(face); }
      else svg.append(s("image", { href: P.coach, x: AT.coach - 63, y: 357, width: 126, height: 126, "clip-path": "circle(63px)" }));
    }
    svg.append(food, things);
    const place = (g, x, y, k) => { const q = G({ transform: `translate(${x - 32 * k} ${y - 32 * k}) scale(${k})` }); g.setAttribute("width", 64); g.setAttribute("height", 64); q.append(g); return q; };
    /* Things on a clear counter, the same list as the 3D scene's items() */
    const ITEM = {
      tortilla: (o) => { const g = G(); g.append(oval(o.x, o.y, 56 * (o.s || 1), 25 * (o.s || 1), "#F6E7C4", LINE)); for (let i = 0; i < o.n; i++) { const a = (i + 0.5) / o.of * Math.PI * 2, d = o.of === 1 ? 0 : 26 * (o.s || 1); g.append(oval(o.x + Math.cos(a) * d, o.y - Math.sin(a) * d * 0.42, 20 * (o.s || 1), 9 * (o.s || 1), "#FFC93C", "#C98A1E")); } return g; },
      cupfill: (o) => { const k = 1.25 * (o.s || 1); return A.ouCup((o.f || 0) * (o.marks || 1000), o.marks || 1000, o.shut ? "shut" : "open", o.x - 30 * k, o.y - 78 * k, k); },
      dime: (o) => A.ouCoin("dime", o.x, o.y, 17 * (o.s || 1)),
      penny: (o) => A.ouCoin("penny", o.x, o.y, 19 * (o.s || 1)),
      bag: (o) => { const c = { fruit: ["#F7B5C4", "#E8637F"], cheese: ["#FFE09A", "#F2A92B"], flour: ["#F4EAD6", "#A9743E"], napkins: ["#CFE6EC", "#2F8F92"] }[o.kind || "fruit"], k = o.s || 1, g = G({ transform: `translate(${o.x} ${o.y}) scale(${k})` }); g.append(shape(o.open ? "M-34 0 L-38 -62 L-20 -70 L0 -60 L20 -70 L38 -62 L34 0 Z" : "M-34 0 C-42 -40 -34 -70 -30 -80 H30 C34 -70 42 -40 34 0 Z", c[0]), box(-20, -46, 40, 30, "#FFFEF8", 4), s("circle", { cx: 0, cy: -31, r: 9, fill: c[1] })); if (!o.open) g.append(shape("M-32 -80 H32 V-88 H-32 Z", c[1])); return g; },
      taco: (o) => place(A.food.taco(), o.x, o.y - 14, 0.9 * (o.s || 1)), smoothie: (o) => place(A.food.smoothie(), o.x, o.y - 22, 0.9 * (o.s || 1)),
      burger: (o) => place(A.food.burger(), o.x, o.y - 14, 0.9 * (o.s || 1)), pizza: (o) => place(A.food.pizza(), o.x, o.y - 14, 0.9 * (o.s || 1)), quesadilla: (o) => place(A.food.quesadilla(), o.x, o.y - 14, 0.9 * (o.s || 1))
    };
    return {
      at(list) { spots = list; },
      items(list) { things.replaceChildren(...list.slice().sort((a, b) => a.y - b.y).map((o) => ITEM[o.k](o))); },
      set(o) {
        folk.replaceChildren(...o.people.map((p, i) => p.gone ? G() : s("image", { href: (KIT.peoplePics || {})["nb" + p.who], x: spots[i][0] - 82, y: spots[i][1] - 82, width: 164, height: 164, "clip-path": "inset(0 round 80px)" })));
        food.replaceChildren(...o.stations.flatMap((o, i) => !o ? [] : Array.from({ length: o.n }, (_, k) => {
          const [x, y] = AT.stations[i], drink = o.food === "smoothie", g = place(A.food[o.food](), x + (drink ? 6 + k * 36 : (k - (o.n - 1) / 2) * 44) * q, y - (o.held ? 62 : drink ? 14 : 12), 0.86 * q);
          if (o.lay) g.setAttribute("opacity", o.lay.n >= (k + 1) * o.lay.a ? 1 : 0.35);      // full once all of its scoops are in
          if (o.cooking) g.setAttribute("opacity", 0.55);
          return g;
        })));
      }
    };
  };

  A.nico = A.withPic(P, "coach", "#FBE9B7", () => A.person({ hatStyle: "none", shirt: "#D9604F", hair: "#2B1B12", skin: "#C68642", stripes: false }));
  const title = A.picTitle(P.title, () => { const v = s("svg", { viewBox: "0 0 1280 660", class: "title-scene", preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" }), g = s("g", { transform: "translate(240 60)" }); v.append(g); A.ouKitchen(g, { kinds: ["grill", "pan", "blender"], stations: [[130, 410], [400, 410], [670, 410]] }); return v; });
  /* A narrow window crops the right side only, where the title card is */
  A.titleScene = () => { const v = title(); v.setAttribute("preserveAspectRatio", "xMinYMid slice"); return v; };

  /* ---------- The career people, and small pictures for the job board and My Food Truck ---------- */
  const who = (key, bg, shirt) => A.withPic(P, key, bg, () => A.person({ hatStyle: "none", shirt, stripes: false }));
  A.ouCrew = { owner: who("owner", "#FBE9B7", "#2F8F92"), marketing: who("marketing", "#F7D6CF", "#E58FB0"), planner: who("planner", "#DCE9F5", "#4E8AC9"), bookkeeper: who("bookkeeper", "#E1EFD8", "#5FA052") };
  A.ouCrewIcon = () => A.teamIcon("#D9604F");
  /* A life in Endless Shift: an order ticket with a check mark */
  A.ouLife = () => s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" }, shape("M9 4 H31 V34 L27 31 L23.5 34 L20 31 L16.5 34 L13 31 L9 34 Z", "#FFFEF8", { "stroke-width": 2.5 }), s("rect", { x: 9, y: 4, width: 22, height: 7, fill: "#D9604F", stroke: LINE, "stroke-width": 2.5 }), shape("M14 20 L18.5 25 L27 16", "none", { stroke: "#2E7D32", "stroke-width": 4 }));
  /* The truck from the side, for My Food Truck's card and its paint. paint: [light, dark] */
  A.ouTruckIcon = (paint) => { const [a, b] = paint || ["#2F8F92", "#256F73"]; return s("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" }, shape("M4 14 C4 11 6 10 8 10 H42 V48 H4 Z", "#FBF4E6"), shape("M4 32 H42 V48 H4 Z", a), shape("M42 22 H52 C56 24 60 32 60 37 V48 H42 Z", a), shape("M46 26 H51 C54 28 55 31 56 35 H46 Z", "#8FC9D6", { "stroke-width": 2.5 }), s("rect", { x: 10, y: 19, width: 26, height: 13, fill: "#4A3B33", stroke: LINE, "stroke-width": 2.5 }),
    ...[0, 1, 2, 3, 4].map((i) => s("rect", { x: 8 + i * 6, y: 14, width: 6, height: 8, rx: 2.5, fill: i % 2 ? "#FBF4E6" : "#D9604F", stroke: b, "stroke-width": 1 })), ...[16, 48].map((x) => s("g", {}, s("circle", { cx: x, cy: 49, r: 7, fill: "#3A3F48", stroke: LINE, "stroke-width": 2 }), s("circle", { cx: x, cy: 49, r: 2.8, fill: "#C9D3D8" })))); };

  /* ---------- My Food Truck: what each career person brings, what the shop sells, and the closet ---------- */
  const ico = (...kids) => s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" }, ...kids), ln = { stroke: LINE, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" };
  const box = (x, y, width, height, rx, fill) => s("rect", Object.assign({ x, y, width, height, rx, fill }, ln)), bar = (d, stroke, w) => s("path", { d, fill: "none", stroke, "stroke-width": w || 3, "stroke-linecap": "round" });
  /* gold: the person's last step is done, so their part turns gold */
  const toolIcon = {
    menu: (gold) => ico(box(7, 4, 26, 30, 4, gold ? "#FFC83D" : "#2B4A43"), bar("M13 12 H27 M13 19 H24 M13 26 H27", gold ? LINE : "#FFF6DC")),
    sign: (gold) => ico(bar("M20 26 V37", "#A9743E", 4), box(4, 6, 32, 20, 5, gold ? "#FFC83D" : "#D9604F"), s("path", Object.assign({ d: "M12 21 C12 9 28 9 28 21 Z", fill: "#FFE9A8" }, ln))),
    party: (gold) => ico(bar("M14 20 L20 36 L27 19", "#8A5A34", 1.6), s("ellipse", Object.assign({ cx: 13, cy: 13, rx: 7, ry: 8.5, fill: gold ? "#FFC83D" : "#8E6FC0" }, ln)), s("ellipse", Object.assign({ cx: 27, cy: 12, rx: 7, ry: 8.5, fill: gold ? "#FFE08A" : "#D9604F" }, ln))),
    book: (gold) => ico(box(5, 6, 30, 28, 4, gold ? "#FFE08A" : "#FFFEF8"), box(10, 20, 5, 9, 1, "#5FA052"), box(18, 13, 5, 16, 1, "#4E8AC9"), box(26, 17, 5, 12, 1, "#D9604F"))
  };
  const itemIcon = {
    grill: () => ico(box(4, 12, 32, 8, 3, "#565D68"), box(4, 20, 32, 13, 4, "#C9D3D8"), s("circle", { cx: 13, cy: 27, r: 3, fill: "#D9604F" }), s("circle", { cx: 27, cy: 27, r: 3, fill: "#D9604F" }), bar("M13 8 c-3 -3 3 -3 0 -6 M27 8 c-3 -3 3 -3 0 -6", "#A9B4BD", 2)),
    burner: () => ico(s("path", Object.assign({ d: "M20 4 C28 13 31 18 31 25 C31 32 26 36 20 36 C14 36 9 32 9 25 C9 19 13 17 14 11 C17 13 18 15 18 18 C20 14 21 10 20 4 Z", fill: "#F28C28" }, ln)), s("path", { d: "M20 20 C24 25 25 27 25 29 C25 32 23 34 20 34 C17 34 15 32 15 29 C15 27 17 25 20 20 Z", fill: "#FFE08A" })),
    lights: () => ico(bar("M3 10 Q20 22 37 10", LINE, 2), ...[["#FFE08A", 8, 17], ["#F9A9BD", 20, 21], ["#A9E0DC", 32, 17]].map(([c, x, y]) => s("ellipse", Object.assign({ cx: x, cy: y + 3, rx: 4.2, ry: 5.6, fill: c }, ln))))
  };
  /* Paint for the truck: [light, dark] */
  const PAINT = { teal: ["#2F8F92", "#256F73"], red: ["#D9604F", "#A8443A"], purple: ["#8E6FC0", "#6B4F9C"], blue: ["#4E8AC9", "#356AA3"] };
  /* What each closet item is made of, as options for A.lookEntry (shared/art.js) */
  const wear = (w) => {
    w = w || {};
    const hat = w.hat || "cap", fit = w.outfit || "apron", extras = hat === "nohat" ? [] : [hat];
    if (fit === "apron") extras.push("apron");
    return { extras, cap: "#D9604F", clothes: (R, L) => fit === "goldcard" ? R.cardigan("#EDB84A", "#F4F1EA") : fit === "coral" ? R.coat("#D9604F", "#F4F1EA", 0.44) : fit === "violet" ? R.polo("#8E6FC0", "#EDE4FF") : fit === "greencard" ? R.cardigan("#5FA052", "#FFF3D2") : R.tee(L.shirt) };
  };
  /* "Try my job" drawings. label is read by screen readers. Party guests: groups of plates */
  const plates = (n, each, label) => {
    const g = s("svg", { viewBox: "0 0 300 150", class: "steps-svg", role: "img", "aria-label": label }), w = 280 / n;
    for (let i = 0; i < n; i++) { g.append(s("ellipse", { cx: 10 + (i + 0.5) * w, cy: 84, rx: Math.min(34, w * 0.45), ry: 34, fill: "#fff", stroke: LINE, "stroke-width": 2.5 })); for (let k = 0; k < each; k++) { const f = A.food.taco(), z = Math.min(34, w * 0.6); Object.entries({ x: 10 + (i + 0.5) * w - z / 2, y: 84 + (k - (each - 1) / 2) * 19 - z / 2, width: z, height: z }).forEach(([a, v]) => f.setAttribute(a, v)); g.append(f); } }
    return g;
  };
  A.ouYard = { toolIcon, itemIcon, PAINT, wear, plates };
})();
