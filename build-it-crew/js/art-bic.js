/* Build-It Crew art: garden, fence, tiles, house, crew, icons, title scene.
   These are the flat pictures. While a job, Daily Job, or Endless Shift is on screen in 3D, js/scenes-bic.js takes the place
   of the scene makers here. The title picture, icons, and people are pictures of the 3D pieces when js/pics-bic.js is loaded. */
(function () {
  const { s } = KIT;
  const A = KIT.art;
  A.garden = function (f, grid) {
    const g = s("g");
    g.append(s("rect", { x: f.x0, y: f.y0, width: f.W * f.u, height: f.H * f.u, fill: "#8D5A33", rx: 4 }));
    const r = Math.max(4, f.u * 0.16);
    for (let i = 0; i < f.W; i++) for (let j = 0; j < f.H; j++) {
      const cx = f.X(i + 0.5), cy = f.Y(j + 0.5);
      const kind = (i + j) % 3;
      if (kind === 0) {
        g.append(s("circle", { cx, cy, r: r * 1.3, fill: "#43A047" }), s("circle", { cx, cy, r: r * 0.6, fill: "#66BB6A" }));
      } else if (kind === 1) {
        g.append(s("circle", { cx: cx - r * 0.6, cy, r, fill: "#2E7D32" }), s("circle", { cx: cx + r * 0.6, cy, r, fill: "#388E3C" }), s("circle", { cx, cy: cy - r * 0.4, r: r * 0.55, fill: "#E53935" }));
      } else {
        g.append(s("path", { d: `M${cx} ${cy + r} L${cx} ${cy - r}`, stroke: "#558B2F", "stroke-width": 3 }), s("ellipse", { cx: cx - r * 0.5, cy: cy - r * 0.3, rx: r * 0.7, ry: r * 0.35, fill: "#7CB342" }), s("ellipse", { cx: cx + r * 0.5, cy: cy - r * 0.6, rx: r * 0.7, ry: r * 0.35, fill: "#7CB342" }));
      }
    }
    if (grid) g.append(A.gridLines(f, "rgba(255,255,255,0.35)"));
    return g;
  };

  /* Garden bed for any size: big gardens get fewer, larger plants so old laptops stay fast */
  A.gardenLite = function (f) {
    if (f.W * f.H <= 96) return A.garden(f, false);
    const k = Math.ceil(Math.sqrt((f.W * f.H) / 96));
    const W = Math.floor(f.W / k), H = Math.floor(f.H / k);
    const fv = { u: f.u * k, W, H, x0: f.x0 + (f.W * f.u - W * f.u * k) / 2, y0: f.y0 + (f.H * f.u - H * f.u * k) / 2 };
    fv.X = (i) => fv.x0 + i * fv.u; fv.Y = (j) => fv.y0 + j * fv.u;
    const g = s("g");
    g.append(s("rect", { x: f.x0, y: f.y0, width: f.W * f.u, height: f.H * f.u, fill: "#8D5A33", rx: 4 }), A.garden(fv, false));
    return g;
  };

  /* The four corners of a block of grid squares, as SVG polygon points. Works on the flat grid and the 3D one. */
  A.quad = function (f, i, j, w, hh) {
    return [f.P(i, j), f.P(i + w, j), f.P(i + w, j + hh), f.P(i, j + hh)].map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  };

  /* One fence piece along a grid line, from corner (a, b) to corner (c, d) */
  A.fencePiece = function (f, a, b, c, d) {
    const [x1, y1] = f.P(a, b), [x2, y2] = f.P(c, d);
    const w = Math.max(7, f.u * 0.15);
    return s("g", { class: "fence-piece" },
      s("line", { x1, y1, x2, y2, stroke: "#7A4A21", "stroke-width": w + 4, "stroke-linecap": "round" }),
      s("line", { x1, y1, x2, y2, stroke: "#C98B4E", "stroke-width": w, "stroke-linecap": "round" }),
      s("circle", { cx: x1, cy: y1, r: w * 0.75, fill: "#5D3A1A" }),
      s("circle", { cx: x2, cy: y2, r: w * 0.75, fill: "#5D3A1A" })
    );
  };

  /* A whole fence that draws itself around a rectangle */
  A.fenceAround = function (f) {
    const w = Math.max(7, f.u * 0.15);
    const x = f.X(0), y = f.Y(0), W = f.W * f.u, H = f.H * f.u;
    const len = 2 * (W + H);
    const g = s("g", { class: "fence-grow" });
    const back = s("rect", { x, y, width: W, height: H, fill: "none", stroke: "#7A4A21", "stroke-width": w + 4, "stroke-linejoin": "round" });
    const front = s("rect", { x, y, width: W, height: H, fill: "none", stroke: "#C98B4E", "stroke-width": w, "stroke-linejoin": "round" });
    [back, front].forEach((r) => { r.style.strokeDasharray = len; r.style.strokeDashoffset = len; });
    g.append(back, front);
    const posts = s("g", { class: "posts" });
    for (let i = 0; i <= f.W; i++) { posts.append(s("circle", { cx: f.X(i), cy: f.Y(0), r: w * 0.75, fill: "#5D3A1A" }), s("circle", { cx: f.X(i), cy: f.Y(f.H), r: w * 0.75, fill: "#5D3A1A" })); }
    for (let j = 1; j < f.H; j++) { posts.append(s("circle", { cx: f.X(0), cy: f.Y(j), r: w * 0.75, fill: "#5D3A1A" }), s("circle", { cx: f.X(f.W), cy: f.Y(j), r: w * 0.75, fill: "#5D3A1A" })); }
    g.append(posts);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      [back, front].forEach((r) => { r.style.transition = "stroke-dashoffset 1.4s ease-in-out"; r.style.strokeDashoffset = 0; });
      posts.classList.add("show");
    }));
    return g;
  };

  /* One floor tile on grid square (i, j) */
  A.tile = function (f, i, j) {
    const x = f.X(i), y = f.Y(j), u = f.u;
    const inset = Math.max(1.5, u * 0.04);
    const alt = (i + j) % 2 === 0;
    return s("g", { class: "tile" },
      s("rect", { x: x + inset, y: y + inset, width: u - inset * 2, height: u - inset * 2, rx: Math.max(2, u * 0.08), fill: alt ? "#4FA3E0" : "#7CC0F0" }),
      s("rect", { x: x + inset * 2.5, y: y + inset * 2.5, width: (u - inset * 5) * 0.5, height: Math.max(2, u * 0.08), rx: 2, fill: "rgba(255,255,255,0.45)" })
    );
  };

  /* The room for the tile job: a bare floor with a wall around it */
  A.room = function (f) {
    const pad = Math.max(10, f.u * 0.2);
    return s("g", {},
      s("rect", { x: f.X(0) - pad, y: f.Y(0) - pad, width: f.W * f.u + pad * 2, height: f.H * f.u + pad * 2, rx: 6, fill: "#6D4C41" }),
      s("rect", { x: f.X(0), y: f.Y(0), width: f.W * f.u, height: f.H * f.u, fill: "#D9D2C5" }));
  };

  /* The covered part of a floor whose length is the question: everything from column i0 on */
  A.hidden = function (f, i0) {
    const [cx, cy] = f.P((f.W + i0) / 2, f.H / 2);
    return s("g", {},
      s("defs", {}, s("pattern", { id: "hatch", width: 16, height: 16, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" },
        s("rect", { width: 16, height: 16, fill: "#EFE7D8" }), s("rect", { width: 7, height: 16, fill: "#E2D8C4" }))),
      s("rect", { x: f.X(i0), y: f.Y(0), width: (f.W - i0) * f.u, height: f.H * f.u, fill: "url(#hatch)" }),
      s("text", { x: cx, y: cy + 22, "text-anchor": "middle", "font-size": 64, "font-weight": 900, fill: "rgba(31,42,68,.35)" }, "?"));
  };

  /* Tiny House: the empty lot, the house (floor and walls), and a steel brace */
  A.lot = function (f) {
    return s("g", {},
      s("rect", { x: f.X(0), y: f.Y(0), width: f.W * f.u, height: f.H * f.u, fill: "#B9DD84", stroke: "#7CB342", "stroke-width": 3, rx: 6 }),
      A.gridLines(f, "rgba(255,255,255,.55)", 1.2));
  };
  /* o is { hx, hy, L, W } in grid squares. houseG is the SVG group the job shakes and marks as passed. */
  A.house = function (f, o) {
    const x = f.X(o.hx), y = f.Y(o.hy), w = o.L * f.u, hh = o.W * f.u;
    const wallW = Math.max(8, f.u * 0.22);
    return s("g", {},
      s("rect", { x, y, width: w, height: hh, fill: "#E6C08F" }),
      ...Array.from({ length: o.W * 2 }, (_, k) => s("line", { x1: x, y1: y + (k + 1) * f.u / 2, x2: x + w, y2: y + (k + 1) * f.u / 2, stroke: "#D4A86E", "stroke-width": 1.5 })),
      s("rect", { x, y, width: w, height: hh, fill: "none", stroke: "#5D4037", "stroke-width": wallW, "stroke-linejoin": "miter", class: "walls" }));
  };
  /* A brace at grid point (gx, gy) on a wall. The piece it returns may carry _off(), which the job calls before removing it. */
  /* An empty spot for a brace: a dark circle with a plus, so it is easy to see where to choose */
  A.braceSpot = (cx, cy, r) => s("g", { class: "slot-dot" }, s("circle", { cx, cy, r }), s("path", { d: `M${cx - r * 0.5} ${cy}h${r}M${cx} ${cy - r * 0.5}v${r}` }));
  A.brace = function (f, gx, gy, r) {
    const [cx, cy] = f.P(gx, gy, true);
    return s("g", { class: "brace" },
      s("rect", { x: cx - r, y: cy - r, width: r * 2, height: r * 2, rx: 4, fill: "#90A4AE", stroke: "#37474F", "stroke-width": 2.5 }),
      s("path", { d: `M${cx - r * 0.65} ${cy - r * 0.65} L${cx + r * 0.65} ${cy + r * 0.65} M${cx + r * 0.65} ${cy - r * 0.65} L${cx - r * 0.65} ${cy + r * 0.65}`, stroke: "#F28C28", "stroke-width": 4, "stroke-linecap": "round" }));
  };

  /* People for the coach and crew cards */
  A.crew = {
    carpenter: () => A.person({ skin: "#E0AC69", hair: "#6D4C41", shirt: "#43A047", stripes: false, bg: "#E8F5E9",
      prop: s("g", { transform: "translate(66 70) rotate(25)" }, s("rect", { x: -2, y: 0, width: 5, height: 24, rx: 2, fill: "#8D6E63" }), s("rect", { x: -9, y: -4, width: 19, height: 7, rx: 2, fill: "#607D8B" })) }),
    designer: () => A.person({ skin: "#8D5524", hair: "#1B1B1B", hat: "#FFFFFF", shirt: "#5C6BC0", stripes: false, bg: "#EDE7F6",
      prop: s("g", { transform: "translate(58 74) rotate(-20)" }, s("rect", { x: 0, y: 0, width: 26, height: 9, rx: 4.5, fill: "#90CAF9", stroke: "#1E5AA8", "stroke-width": 1.5 }), s("circle", { cx: 26, cy: 4.5, r: 4.5, fill: "#64B5F6" })) }),
    engineer: () => A.person({ skin: "#C68642", hair: "#3E2723", hat: "#2D6CDF", shirt: "#ECEFF1", stripes: false, bg: "#E3F2FD",
      prop: s("g", { transform: "translate(60 72)" }, s("rect", { x: 0, y: 0, width: 20, height: 26, rx: 2, fill: "#A1887F" }), s("rect", { x: 3, y: 4, width: 14, height: 19, fill: "#fff" }), s("path", { d: "M5 9h10M5 13h10M5 17h7", stroke: "#90A4AE", "stroke-width": 1.5 })) }),
    welder: () => A.person({ skin: "#F1C27D", hair: "#BF360C", shirt: "#37474F", stripes: false, mask: true, bg: "#FFF3E0",
      prop: s("g", { transform: "translate(70 80)" }, s("circle", { cx: 0, cy: 0, r: 7, fill: "#FFEB3B" }), s("circle", { cx: 0, cy: 0, r: 3.5, fill: "#FFF" }), s("path", { d: "M-11 0h-5M11 0h5M0 -11v-5M-8 -8l-4 -4M8 -8l4 -4", stroke: "#FFB300", "stroke-width": 2 })) })
  };

  /* Small icons for job cards */
  A.icon = {
    fence: () => s("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" },
      s("rect", { x: 0, y: 0, width: 64, height: 64, rx: 14, fill: "#E8F5E9" }),
      s("rect", { x: 6, y: 30, width: 52, height: 6, fill: "#A1673A" }), s("rect", { x: 6, y: 42, width: 52, height: 6, fill: "#A1673A" }),
      ...[10, 24, 38, 52].map((x) => s("path", { d: `M${x - 4} 54 V20 L${x} 14 L${x + 4} 20 V54 Z`, fill: "#C98B4E", stroke: "#7A4A21", "stroke-width": 1.5 }))),
    tile: () => s("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" },
      s("rect", { x: 0, y: 0, width: 64, height: 64, rx: 14, fill: "#E3F2FD" }),
      ...[0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => s("rect", { x: 10 + i * 15, y: 10 + j * 15, width: 13, height: 13, rx: 2, fill: (i + j) % 2 ? "#7CC0F0" : "#4FA3E0" })))),
    house: () => s("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" },
      s("rect", { x: 0, y: 0, width: 64, height: 64, rx: 14, fill: "#FFF3E0" }),
      s("path", { d: "M10 30 L32 12 L54 30 Z", fill: "#E5484D" }), s("rect", { x: 15, y: 30, width: 34, height: 22, fill: "#FFC83D" }),
      s("rect", { x: 28, y: 38, width: 9, height: 14, fill: "#8D5A33" }), s("path", { d: "M17 32 L26 50 M26 32 L17 50", stroke: "#F28C28", "stroke-width": 3 })),
    crew: () => s("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" },
      s("rect", { x: 0, y: 0, width: 64, height: 64, rx: 14, fill: "#FFF8E1" }),
      s("path", { d: "M14 34 C14 18 50 18 50 34 Z", fill: "#FFC83D" }), s("rect", { x: 9, y: 32, width: 46, height: 7, rx: 3.5, fill: "#FFC83D" }), s("rect", { x: 29, y: 18, width: 6, height: 16, rx: 2, fill: "rgba(0,0,0,.12)" }),
      s("path", { d: "M22 48 h20", stroke: "#1F2A44", "stroke-width": 3, "stroke-linecap": "round" }))
  };

  /* Title screen scene */
  A.titleScene = function () {
    return s("svg", { viewBox: "0 0 800 420", class: "title-scene", preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" },
      s("defs", {}, s("linearGradient", { id: "sky", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#8FD0FF" }), s("stop", { offset: "1", "stop-color": "#DDF1FF" }))),
      s("rect", { x: 0, y: 0, width: 800, height: 420, fill: "url(#sky)" }),
      s("circle", { cx: 690, cy: 80, r: 44, fill: "#FFE082" }), s("circle", { cx: 690, cy: 80, r: 32, fill: "#FFD54F" }),
      s("path", { d: "M0 320 C120 270 220 300 330 285 C460 268 560 230 800 280 L800 420 L0 420 Z", fill: "#C5E1A5" }),
      s("path", { d: "M0 350 C160 330 300 345 420 335 C560 322 680 330 800 340 L800 420 L0 420 Z", fill: "#9CCC65" }),
      /* crane */
      s("g", { class: "crane" },
        s("rect", { x: 110, y: 90, width: 14, height: 260, fill: "#F2A900" }),
        ...Array.from({ length: 12 }, (_, i) => s("path", { d: `M110 ${100 + i * 21} L124 ${110 + i * 21}`, stroke: "#C78A00", "stroke-width": 2 })),
        s("rect", { x: 70, y: 82, width: 280, height: 12, fill: "#F2A900" }),
        s("rect", { x: 60, y: 76, width: 30, height: 24, fill: "#5D6D7E" }),
        s("line", { x1: 300, y1: 94, x2: 300, y2: 170, stroke: "#37474F", "stroke-width": 2 }),
        s("rect", { x: 270, y: 170, width: 60, height: 12, fill: "#C98B4E", class: "beam" })),
      /* house frame */
      s("g", {},
        s("rect", { x: 380, y: 330, width: 260, height: 14, fill: "#8D6E63" }),
        ...[390, 430, 470, 510, 550, 590, 626].map((x) => s("rect", { x, y: 220, width: 10, height: 110, fill: "#D7A86E" })),
        s("rect", { x: 384, y: 214, width: 252, height: 10, fill: "#C98B4E" }),
        s("path", { d: "M378 216 L510 130 L642 216", stroke: "#C98B4E", "stroke-width": 12, fill: "none", "stroke-linejoin": "round" }),
        s("path", { d: "M440 216 L510 170 L580 216", stroke: "#D7A86E", "stroke-width": 7, fill: "none" }),
        s("path", { d: "M395 230 L465 325 M555 230 L625 325", stroke: "#F28C28", "stroke-width": 6 })),
      /* fence */
      ...Array.from({ length: 9 }, (_, i) => s("path", { d: `M${660 + i * 16} 372 V340 L${666 + i * 16} 333 L${672 + i * 16} 340 V372 Z`, fill: "#C98B4E", stroke: "#7A4A21", "stroke-width": 1.5 })),
      s("rect", { x: 656, y: 348, width: 148, height: 5, fill: "#A1673A" }),
      /* cones */
      ...[200, 236].map((x) => s("g", {}, s("path", { d: `M${x} 372 L${x + 12} 336 L${x + 24} 372 Z`, fill: "#F57C00" }), s("rect", { x: x + 5, y: 352, width: 14, height: 5, fill: "#fff" })))
    );
  };

  /* The title picture, the job icons, and the hard hat as pictures of the 3D clay pieces (pics-bic.js), when that file is loaded */
  const BP = KIT.bicPics || {};
  A.titleScene = A.picTitle(BP.title, A.titleScene);
  [["fence", "icoFence", "#E8F5E9"], ["tile", "icoTile", "#E3F2FD"], ["house", "icoHouse", "#FFF3E0"], ["crew", "icoCrew", "#FFF8E1"]].forEach(([k, pic, bg]) => { A.icon[k] = A.picIcon(BP[pic], bg, A.icon[k]); });
  /* Crew Boss, the career mini game: its card on the job board. A flat drawing for now (no clay picture yet). */
  A.icon.boss = () => s("svg", { viewBox: "0 -5 64 64", "aria-hidden": "true" },
    s("rect", { x: 0, y: -5, width: 64, height: 64, rx: 14, fill: "#FFF3D6" }),
    s("rect", { x: 8, y: 34, width: 34, height: 20, rx: 3, fill: "#F28C28", stroke: "#4A2F1B", "stroke-width": 2.5 }),
    s("path", { d: "M42 40 h9 l7 8 v6 h-16 Z", fill: "#FFC83D", stroke: "#4A2F1B", "stroke-width": 2.5, "stroke-linejoin": "round" }),
    s("circle", { cx: 19, cy: 55, r: 5, fill: "#4A2F1B" }), s("circle", { cx: 48, cy: 55, r: 5, fill: "#4A2F1B" }),
    s("path", { d: "M12 34 V22 h26 v12", fill: "none", stroke: "#9A6B43", "stroke-width": 4 }), s("path", { d: "M10 28 h30", stroke: "#DDB07A", "stroke-width": 5, "stroke-linecap": "round" }),
    s("path", { d: "M14 21 h22", stroke: "#C99357", "stroke-width": 4, "stroke-linecap": "round" }));
  /* Endless Shift "lives": hard hats */
  A.life = A.picLife(BP.icoCrew, () => s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" },
    s("path", { d: "M7 27 C7 11 33 11 33 27 Z", fill: "#FFC83D", stroke: "#B7791F", "stroke-width": 2 }),
    s("rect", { x: 3, y: 26, width: 34, height: 6, rx: 3, fill: "#FFC83D", stroke: "#B7791F", "stroke-width": 2 }),
    s("rect", { x: 17.5, y: 12, width: 5, height: 14, rx: 2, fill: "rgba(0,0,0,.15)" })));

  /* The coach and crew as pictures of their 3D characters (pics-bic.js), when that file is loaded */
  A.jo = A.withPic(KIT.bicPics, "coach", "#E3F2FD", A.jo);
  [["carpenter", "#E8F5E9"], ["designer", "#EDE7F6"], ["engineer", "#E3F2FD"], ["welder", "#FFF3E0"]].forEach(([k, bg]) => { A.crew[k] = A.withPic(KIT.bicPics, k, bg, A.crew[k]); });
})();

/* ---------- Crew Boss (the career mini game, crew.html): its small flat pictures ---------- */
(function () {
  const s = KIT.s, A = KIT.art, INK = "#4A2F1B";
  const ico = (...kids) => s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" }, ...kids);
  const kindIcon = (k) => {
    if (k === "fence") return ico(s("path", { d: "M4 16 H36 M4 27 H36", stroke: "#A1673A", "stroke-width": 4 }), ...[8, 20, 32].map((x) => s("path", { d: `M${x - 4} 34 V12 L${x} 6 L${x + 4} 12 V34 Z`, fill: "#C98B4E", stroke: INK, "stroke-width": 1.5 })));
    if (k === "rail") return ico(s("path", { d: "M4 10 H36 M4 24 H36", stroke: "#7F8C95", "stroke-width": 3.5 }), ...[6, 16, 26, 36].map((x) => s("path", { d: `M${x - 2} 34 V8 h4 V34 Z`, fill: "#9AA7AE", stroke: INK, "stroke-width": 1.2 })));
    if (k === "shed") return ico(s("path", { d: "M3 19 L20 5 L37 19 Z", fill: "#C8694A", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }), s("rect", { x: 7, y: 19, width: 26, height: 16, fill: "#F4E6CC", stroke: INK, "stroke-width": 2 }), s("rect", { x: 16, y: 24, width: 8, height: 11, fill: "#9A6B43", stroke: INK, "stroke-width": 1.5 }));
    const wood = k === "deck", cells = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if (k === "lpatio" && i === 2 && j === 0) continue; cells.push(s("rect", { x: 4 + i * 11, y: 4 + j * 11, width: 10, height: 10, rx: 2, fill: wood ? ((i + j) % 2 ? "#DDB07A" : "#C99A6A") : (i + j) % 2 ? "#86C3E6" : "#4F9FD0", stroke: INK, "stroke-width": 1 })); }
    return ico(...cells);
  };
  const matIcon = (m) => m === "wood" ? ico(s("rect", { x: 4, y: 14, width: 32, height: 12, rx: 3, fill: "#DDB07A", stroke: INK, "stroke-width": 2 }), s("path", { d: "M10 18 h12 M16 22 h14", stroke: "#B98A5C", "stroke-width": 1.5 }))
    : m === "tile" ? ico(s("rect", { x: 8, y: 8, width: 24, height: 24, rx: 4, fill: "#4F9FD0", stroke: INK, "stroke-width": 2 }), s("rect", { x: 12, y: 12, width: 9, height: 3, rx: 1.5, fill: "#C3E3F5" }))
    : m === "steel" ? ico(s("rect", { x: 4, y: 16, width: 32, height: 8, rx: 2, fill: "#9AA7AE", stroke: INK, "stroke-width": 2 }), s("path", { d: "M8 18.5 h24", stroke: "#DDE3E8", "stroke-width": 1.5 }))
    : ico(s("rect", { x: 8, y: 8, width: 24, height: 24, rx: 4, fill: "#9AA7AE", stroke: INK, "stroke-width": 2 }), s("path", { d: "M12 12 L28 28 M28 12 L12 28", stroke: "#F28C28", "stroke-width": 4, "stroke-linecap": "round" }));
  const tapeIcon = (gold) => ico(s("rect", { x: 5, y: 9, width: 24, height: 22, rx: 6, fill: gold ? "#FFC83D" : "#F28C28", stroke: INK, "stroke-width": 2.5 }), s("circle", { cx: 17, cy: 20, r: 6, fill: "#FFF6DC", stroke: INK, "stroke-width": 2 }), s("path", { d: "M29 27 H37 V31 H29", fill: "#FFF3C4", stroke: INK, "stroke-width": 2 }));
  const toolIcon = { tape: tapeIcon,
    blueprint: (gold) => ico(s("rect", { x: 4, y: 7, width: 32, height: 26, rx: 4, fill: gold ? "#FFC83D" : "#3F78BE", stroke: INK, "stroke-width": 2.5 }), s("path", { d: "M10 27 V13 H22 V20 H30 V27 Z", fill: "none", stroke: "#fff", "stroke-width": 2 })),
    shake: (gold) => ico(s("rect", { x: 6, y: 20, width: 28, height: 12, rx: 3, fill: gold ? "#FFC83D" : "#9AA7AE", stroke: INK, "stroke-width": 2.5 }), s("path", { d: "M8 14 l4 -5 l4 5 l4 -5 l4 5 l4 -5 l4 5", fill: "none", stroke: "#D93A3F", "stroke-width": 2.5, "stroke-linejoin": "round" })),
    torch: (gold) => ico(s("path", { d: "M8 32 L22 18", stroke: gold ? "#E0A800" : "#5E6A72", "stroke-width": 7, "stroke-linecap": "round" }), s("path", { d: "M24 16 C24 9 31 9 33 4 C37 12 33 19 27 19 Z", fill: "#F28C28", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" })) };
  const shopIcon = () => ico(s("path", { d: "M5 17 L20 6 L35 17 Z", fill: "#D9604F", stroke: INK, "stroke-width": 2.5, "stroke-linejoin": "round" }), s("rect", { x: 8, y: 17, width: 24, height: 17, fill: "#F3E6D0", stroke: INK, "stroke-width": 2.5 }), s("rect", { x: 16, y: 23, width: 8, height: 11, fill: "#A9794F", stroke: INK, "stroke-width": 2 }));
  /* A hard hat from the side: the dome, the ridge over the top, two ribs, and the brim with its bill at the front */
  const hatIcon = () => ico(
    s("path", { d: "M8 27 C8 9 32 9 32 27 Z", fill: "#FFC83D", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }),
    s("path", { d: "M12 26 C12 18 15 14 17 12.5 M28 26 C28 18 25 14 23 12.5", fill: "none", stroke: "#C98A12", "stroke-width": 1.8, "stroke-linecap": "round" }),
    s("path", { d: "M17 27 V11.5 C17 7.5 23 7.5 23 11.5 V27 Z", fill: "#FFE08A", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }),
    s("path", { d: "M5 26 H33 C37 26 39 28 39 30 C39 31.5 38 32 36.5 32 H5 C3.5 32 2.5 30.5 2.5 29 C2.5 27.5 3.5 26 5 26 Z", fill: "#FFC83D", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }));
  /* The pictures of what the shop sells */
  const itemIcon = {
    saw: () => ico(s("circle", { cx: 20, cy: 20, r: 14, fill: "#DDE3E8", stroke: INK, "stroke-width": 2.5 }), s("circle", { cx: 20, cy: 20, r: 3, fill: INK }), s("path", { d: "M20 6 l3 4 h-6 Z M34 20 l-4 3 v-6 Z M20 34 l-3 -4 h6 Z M6 20 l4 -3 v6 Z", fill: INK })),
    rack: () => ico(s("path", { d: "M6 34 V8 M34 34 V8 M6 14 H34 M6 24 H34", stroke: "#9A6B43", "stroke-width": 4, "stroke-linecap": "round" }), s("rect", { x: 9, y: 17, width: 22, height: 5, fill: "#DDB07A", stroke: INK, "stroke-width": 1.2 })),
    truck: () => ico(s("rect", { x: 3, y: 14, width: 22, height: 14, rx: 2, fill: "#F28C28", stroke: INK, "stroke-width": 2 }), s("path", { d: "M25 18 h7 l5 6 v4 h-12 Z", fill: "#FFC83D", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }), s("circle", { cx: 10, cy: 30, r: 4, fill: INK }), s("circle", { cx: 30, cy: 30, r: 4, fill: INK }))
  };
  /* The closet: what each hat and outfit is made of, as options for A.lookEntry (shared/art.js) */
  const HATS = { hardhat: "#FFC83D", whitehat: "#FBF4E6", bluehat: "#2D6CDF" };
  function wear(w) {
    w = w || {};
    const hat = w.hat || "hardhat", fit = w.outfit || "tee", extras = [];
    if (HATS[hat]) extras.push("hardhat"); else if (hat === "weldmask") extras.push("weldmask");
    if (fit === "toolbelt") extras.push("toolbelt"); if (fit === "leathers") extras.push("apron"); if (fit === "vest") extras.push("hivis");
    return { extras, hat: HATS[hat], band: "#E3E7EA", more: { boots: true },
      clothes: (R, L) => fit === "toolbelt" ? R.polo("#43A047", "#2E7D32", "#7A5A3C") : fit === "blazer" ? R.coat("#5C6BC0", "#F4F1EA", 0.44) : fit === "vest" ? R.vest("#C6DC3A", "#ECEFF1", "#E3E7EA") : fit === "leathers" ? R.jacket("#37474F", "#8D6E63") : R.tee(L.shirt) };
  }
  /* "Try my job" drawings. label is read by screen readers. Carpenter: a board marked every foot, with a longer mark at each cut. */
  function board(len, cut, label, ft) {
    const g = s("svg", { viewBox: "0 0 300 110", class: "steps-svg", role: "img", "aria-label": label }, s("rect", { x: 10, y: 34, width: 280, height: 34, rx: 6, fill: "#DDB07A", stroke: INK, "stroke-width": 3 }));
    for (let i = 0; i <= len; i++) { const x = 10 + 280 * i / len; g.append(s("path", { d: `M${x} 68 v${i % cut ? 8 : 16}`, stroke: INK, "stroke-width": 2 })); if (i % cut === 0) g.append(s("text", { x, y: 100, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: INK }, i)); }
    g.append(s("text", { x: 150, y: 24, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: INK }, len + " " + ft));
    return g;
  }
  /* Architectural Designer: a blueprint of a room on a grid, 1 square for 1 foot */
  function plan(w, d, label) {
    const g = s("svg", { viewBox: "0 0 300 200", class: "steps-svg", role: "img", "aria-label": label }, s("rect", { x: 0, y: 0, width: 300, height: 200, rx: 12, fill: "#3F78BE" })), u = Math.min(240 / w, 150 / d), x0 = 150 - w * u / 2, y0 = 100 - d * u / 2;
    for (let i = 0; i <= w; i++) g.append(s("path", { d: `M${x0 + i * u} ${y0} v${d * u}`, stroke: "#fff", "stroke-width": i % w ? 1 : 3 }));
    for (let j = 0; j <= d; j++) g.append(s("path", { d: `M${x0} ${y0 + j * u} h${w * u}`, stroke: "#fff", "stroke-width": j % d ? 1 : 3 }));
    return g;
  }
  A.crewBoss = { HATS, wear, board, plan, itemIcon, kindIcon, matIcon, toolIcon, shopIcon, hatIcon };
})();
