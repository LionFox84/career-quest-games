/* Valley Grower art, drawn as SVG in code. */
(function () {
  const { s, t } = KIT;
  const A = KIT.art;

  /* Sky, Sierra Nevada, and farmland behind every scene */
  A.farmBg = function (opts) {
    opts = opts || {};
    const g = s("g", { "aria-hidden": "true" });
    g.append(
      s("rect", { x: -600, y: -400, width: 2000, height: 1360, fill: "#BFE6FF" }),
      s("path", { d: "M-600 150 L-200 150 L-80 70 L20 120 L120 50 L240 115 L340 60 L460 120 L560 45 L680 110 L780 65 L900 125 L1400 125 L1400 200 L-600 200 Z", fill: "#9FB7CF" }),
      s("path", { d: "M100 58 L120 50 L140 62 L128 66 Z M545 52 L560 45 L578 56 L560 60 Z M330 66 L340 60 L352 68 Z M770 70 L780 65 L792 72 Z", fill: "#fff" }),
      s("rect", { x: -600, y: opts.horizon || 140, width: 2000, height: 1300, fill: opts.ground || "#B8D98A" }));
    return g;
  };

  /* One crop plant centered at (cx, cy) with size r */
  A.crop = function (kind, cx, cy, r) {
    const g = s("g", { class: "crop", "aria-hidden": "true" });
    if (kind === "almonds") {
      g.append(s("rect", { x: cx - r * 0.12, y: cy, width: r * 0.24, height: r * 0.9, fill: "#7A4A21" }),
        s("circle", { cx, cy: cy - r * 0.1, r: r * 0.75, fill: "#6FB24A" }),
        ...[[-.35, -.35], [.3, -.4], [0, .1], [-.4, .15], [.38, .1]].map(([dx, dy]) => s("circle", { cx: cx + dx * r, cy: cy - r * 0.1 + dy * r, r: r * 0.13, fill: "#FCE4EC" })));
    } else if (kind === "oranges") {
      g.append(s("rect", { x: cx - r * 0.12, y: cy, width: r * 0.24, height: r * 0.9, fill: "#6D4C41" }),
        s("circle", { cx, cy: cy - r * 0.1, r: r * 0.78, fill: "#2E7D32" }),
        ...[[-.35, -.3], [.32, -.38], [.05, .15], [-.38, .2], [.4, .15]].map(([dx, dy]) => s("circle", { cx: cx + dx * r, cy: cy - r * 0.1 + dy * r, r: r * 0.16, fill: "#FB8C00" })));
    } else if (kind === "tomatoes") {
      g.append(s("circle", { cx: cx - r * 0.3, cy, r: r * 0.5, fill: "#43A047" }), s("circle", { cx: cx + r * 0.3, cy, r: r * 0.5, fill: "#388E3C" }), s("circle", { cx, cy: cy - r * 0.35, r: r * 0.5, fill: "#4CAF50" }),
        s("circle", { cx: cx - r * 0.25, cy: cy + r * 0.05, r: r * 0.2, fill: "#E53935" }), s("circle", { cx: cx + r * 0.3, cy: cy - r * 0.2, r: r * 0.2, fill: "#E53935" }), s("circle", { cx: cx + r * 0.05, cy: cy + r * 0.3, r: r * 0.18, fill: "#EF5350" }));
    } else if (kind === "picked") {
      g.append(s("circle", { cx: cx - r * 0.3, cy, r: r * 0.5, fill: "#9DBF83" }), s("circle", { cx: cx + r * 0.3, cy, r: r * 0.5, fill: "#8DB373" }), s("circle", { cx, cy: cy - r * 0.35, r: r * 0.5, fill: "#B3CF95" }));
    } else if (kind === "peppers") {
      g.append(s("circle", { cx: cx - r * 0.3, cy, r: r * 0.48, fill: "#558B2F" }), s("circle", { cx: cx + r * 0.3, cy, r: r * 0.48, fill: "#689F38" }), s("circle", { cx, cy: cy - r * 0.35, r: r * 0.45, fill: "#7CB342" }),
        ...[[-0.28, 0.12], [0.28, 0.05], [0.02, 0.3]].map(([dx, dy]) => s("ellipse", { cx: cx + dx * r, cy: cy + dy * r, rx: r * 0.17, ry: r * 0.3, fill: "#FFD21F", stroke: "#8A6A00", "stroke-width": 1 })));
    } else if (kind === "squash") {
      g.append(s("ellipse", { cx: cx - r * 0.35, cy: cy - r * 0.3, rx: r * 0.5, ry: r * 0.32, fill: "#558B2F" }), s("ellipse", { cx: cx + r * 0.35, cy: cy - r * 0.3, rx: r * 0.5, ry: r * 0.32, fill: "#7CB342" }),
        ...[[-0.25, 0.28, -25], [0.3, 0.12, 20]].map(([dx, dy, a]) => s("ellipse", { cx: cx + dx * r, cy: cy + dy * r, rx: r * 0.42, ry: r * 0.2, fill: "#F28A1E", stroke: "#A8500A", "stroke-width": 1, transform: `rotate(${a} ${cx + dx * r} ${cy + dy * r})` })));
    } else if (kind === "grapes") {
      g.append(s("line", { x1: cx, y1: cy - r * 0.8, x2: cx, y2: cy + r * 0.9, stroke: "#6D4C41", "stroke-width": r * 0.12 }),
        s("ellipse", { cx: cx - r * 0.35, cy: cy - r * 0.45, rx: r * 0.4, ry: r * 0.28, fill: "#7CB342" }),
        ...[[0, 0], [.22, 0], [-.22, 0], [.11, .2], [-.11, .2], [0, .4]].map(([dx, dy]) => s("circle", { cx: cx + dx * r + r * 0.2, cy: cy + dy * r, r: r * 0.13, fill: "#7B1FA2" })));
    } else {
      g.append(s("path", { d: `M${cx} ${cy + r * 0.5} L${cx} ${cy - r * 0.2}`, stroke: "#558B2F", "stroke-width": 3 }), s("ellipse", { cx: cx - r * 0.25, cy: cy - r * 0.2, rx: r * 0.3, ry: r * 0.14, fill: "#8BC34A" }), s("ellipse", { cx: cx + r * 0.25, cy: cy - r * 0.35, rx: r * 0.3, ry: r * 0.14, fill: "#8BC34A" }));
    }
    return g;
  };

  A.cropIcon = function (kind) {
    return s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true", class: "crop-ico" }, A.crop(kind, 20, 20, 15));
  };

  /* A field of d vertical rows; returns the svg group and a function to plant row i */
  A.field = function (f, d) {
    const g = s("g", { class: "field" });
    g.append(s("rect", { x: f.X(0) - 8, y: f.Y(0) - 8, width: d * f.u + 16, height: f.H * f.u + 16, rx: 10, fill: "#6D4C41" }));
    const rows = [];
    for (let i = 0; i < d; i++) {
      const rg = s("g", { class: "row" });
      rg.append(s("rect", { x: f.X(i), y: f.Y(0), width: f.u, height: f.H * f.u, fill: i % 2 ? "#8D5A33" : "#94603A", class: "row-soil" }));
      for (let j = 0; j < f.H; j++) rg.append(s("path", { d: `M${f.X(i) + f.u * 0.25} ${f.Y(j + 0.5)} h${f.u * 0.5}`, stroke: "#7A4A26", "stroke-width": 2, "stroke-linecap": "round" }));
      const plants = s("g", { class: "plants" });
      rg.append(plants);
      g.append(rg);
      rows.push({ g: rg, plants, crop: null });
    }
    for (let i = 1; i < d; i++) g.append(s("line", { x1: f.X(i), y1: f.Y(0), x2: f.X(i), y2: f.Y(f.H), stroke: "#5D4037", "stroke-width": 2 }));
    const plant = (i, kind) => {
      const row = rows[i];
      row.plants.replaceChildren();
      row.crop = kind;
      if (!kind) return;
      const r = Math.min(f.u * 0.42, 30);
      for (let j = 0; j < f.H; j++) row.plants.append(A.crop(kind, f.X(i + 0.5), f.Y(j + 0.5), r));
      row.plants.classList.remove("grow"); void row.plants.getBBox; row.plants.classList.add("grow");
    };
    return { g, rows, plant };
  };

  /* Thick lines that split d rows into m equal parts */
  A.partLines = function (f, d, m) {
    const g = s("g", { "aria-hidden": "true" });
    const per = d / m;
    for (let k = 1; k < m; k++) g.append(s("line", { x1: f.X(k * per), y1: f.Y(0) - 14, x2: f.X(k * per), y2: f.Y(f.H) + 14, stroke: "#FFF8E1", "stroke-width": 7, "stroke-linecap": "round" }));
    return g;
  };

  /* Bracket with a fraction label under a run of rows */
  A.fracBracket = function (f, i0, i1, text, color) {
    const y = f.Y(f.H) + 22, x0 = f.X(i0) + 4, x1 = f.X(i1) - 4;
    return s("g", { class: "bracket" },
      s("path", { d: `M${x0} ${y - 8} V${y} H${x1} V${y - 8}`, stroke: color || "#1F2A44", "stroke-width": 3, fill: "none" }),
      A.label((x0 + x1) / 2, y + 26, text, { size: 20, fill: "#fff" }));
  };

  /* Big tags under groups of rows: each names its crop and its fraction, in a color that goes with the crop. list holds
     { i0, i1, crop, text }, from left to right, or { i0, i1, name, color, text } for a group that is not a crop. The line has
     a white edge so that it stands out from the dirt (Chris, 2026-12-24). When two groups are narrow their tags slide apart, and stay on the picture. */
  const TAG = { tomatoes: "#C62828", peppers: "#A07800", squash: "#C25A08", almonds: "#7A5236", grapes: "#7B1FA2" };
  A.cropTags = function (f, list) {
    const y = f.Y(f.H) + 22, g = s("g", { class: "bracket" });
    const tags = list.map((o) => { const name = o.name || t("crop_" + o.crop), w = Math.max(name.length * 11 + 22, o.text.length * 17 + 24), x0 = f.X(o.i0) + 4, x1 = f.X(o.i1) - 4; return { o, name, w, x0, x1, mid: (x0 + x1) / 2, x: (x0 + x1) / 2 }; });
    for (let n = 0; n < 40; n++) {
      for (let i = 1; i < tags.length; i++) { const a = tags[i - 1], b = tags[i], over = a.x + a.w / 2 + 8 - (b.x - b.w / 2); if (over > 0) { a.x -= over / 2; b.x += over / 2; } }
      tags.forEach((q) => { q.x = Math.max(q.w / 2 + 6, Math.min(794 - q.w / 2, q.x)); });
    }
    tags.forEach((q) => {
      const c = q.o.color || TAG[q.o.crop] || "#1F2A44";
      const line = (color, width) => s("path", { d: `M${q.x0} ${y - 10} V${y} H${q.x1} V${y - 10} M${q.mid} ${y} L${q.x} ${y + 12}`, stroke: color, "stroke-width": width, fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" });
      g.append(line("#fff", 12), line(c, 6),
        s("rect", { x: q.x - q.w / 2, y: y + 9, width: q.w, height: 60, rx: 13, fill: "#fff", stroke: c, "stroke-width": 4 }),
        s("text", { x: q.x, y: y + 30, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "#1F2A44" }, q.name),
        s("text", { x: q.x, y: y + 58, "text-anchor": "middle", "font-size": 28, "font-weight": 900, fill: "#1F2A44" }, q.o.text));
    });
    return g;
  };

  /* Plant diagram for the plant-parts round */
  A.plantDiagram = function () {
    const g = s("g", { class: "plant-diagram" });
    g.append(
      s("rect", { x: -600, y: 380, width: 2000, height: 600, fill: "#8D5A33" }),
      s("rect", { x: -600, y: 372, width: 2000, height: 12, fill: "#6D4C41" }),
      s("circle", { cx: 690, cy: 80, r: 40, fill: "#FFD54F" }));
    const part = (name, ...kids) => s("g", { class: "part", "data-part": name }, ...kids);
    const roots = part("roots",
      s("path", { d: "M400 380 C398 420 380 450 350 480 M400 380 C402 430 410 470 405 520 M400 380 C410 415 440 445 470 470 M380 440 C360 445 340 440 320 450 M420 455 C440 465 455 480 460 500", stroke: "#F5DEB3", "stroke-width": 7, fill: "none", "stroke-linecap": "round" }),
      s("rect", { x: 300, y: 384, width: 200, height: 150, fill: "transparent" }));
    const stem = part("stem",
      s("path", { d: "M400 380 C396 320 404 260 398 150", stroke: "#558B2F", "stroke-width": 16, fill: "none", "stroke-linecap": "round" }),
      s("path", { d: "M399 250 C430 230 460 220 490 200 M398 200 C370 180 345 170 320 150", stroke: "#558B2F", "stroke-width": 9, fill: "none", "stroke-linecap": "round" }));
    const leaf = (x, y, rot) => s("path", { d: "M0 0 C20 -24 60 -24 80 0 C60 24 20 24 0 0 Z", fill: "#66BB6A", stroke: "#2E7D32", "stroke-width": 2.5, transform: `translate(${x} ${y}) rotate(${rot})` });
    const leaves = part("leaves", leaf(402, 320, -20), leaf(396, 300, 200), leaf(402, 270, -35), leaf(396, 230, 215));
    const flower = part("flower",
      ...[0, 72, 144, 216, 288].map((a) => s("ellipse", { cx: 320 + 18 * Math.cos(a * Math.PI / 180), cy: 145 + 18 * Math.sin(a * Math.PI / 180), rx: 15, ry: 10, fill: "#FFEB3B", stroke: "#F9A825", "stroke-width": 2, transform: `rotate(${a} ${320 + 18 * Math.cos(a * Math.PI / 180)} ${145 + 18 * Math.sin(a * Math.PI / 180)})` })),
      s("circle", { cx: 320, cy: 145, r: 10, fill: "#F57F17" }));
    const fruit = part("fruit",
      s("circle", { cx: 500, cy: 225, r: 34, fill: "#E53935", stroke: "#B71C1C", "stroke-width": 3 }),
      s("path", { d: "M488 195 L500 205 L512 195 M500 205 L500 190", stroke: "#2E7D32", "stroke-width": 4, fill: "none", "stroke-linecap": "round" }),
      s("ellipse", { cx: 488, cy: 214, rx: 8, ry: 5, fill: "rgba(255,255,255,.5)" }));
    /* The stem goes over the leaves, which start at its middle. Under them, choosing the stem picked a leaf. */
    g.append(roots, leaves, stem, flower, fruit);
    return { g, parts: { roots, stem, leaves, flower, fruit } };
  };
  /* A part's name, with a line that ends on the part itself. Both plants (flat and 3D) have their parts in the same places. */
  const NAME_AT = { roots: [590, 470], stem: [215, 330], leaves: [610, 330], flower: [190, 100], fruit: [640, 200] };
  const PART_AT = { roots: [418, 440], stem: [401, 335], leaves: [432, 268], flower: [318, 140], fruit: [500, 228] };
  A.partName = function (name) {
    const [x, y] = NAME_AT[name], [px, py] = PART_AT[name], line = (stroke, w) => s("line", { x1: x, y1: y, x2: px, y2: py, stroke, "stroke-width": w, "stroke-linecap": "round" });
    return s("g", { class: "part-name" }, line("#fff", 9), line("#1F2A44", 4), s("circle", { cx: px, cy: py, r: 8, fill: "#FFC83D", stroke: "#1F2A44", "stroke-width": 3.5 }), A.label(x, y, t("p_" + name), { size: 24, fill: "#C8F7C5" }));
  };

  /* Water map: Sierra snow → river → dam/reservoir → canal → farm */
  A.waterMap = function () {
    const g = s("g", { class: "water-map" });
    g.append(
      s("rect", { x: -600, y: -400, width: 2000, height: 1360, fill: "#D9E8B5" }),
      s("path", { d: "M480 220 L560 90 L620 160 L690 40 L760 150 L820 80 L1400 80 L1400 260 L480 260 Z", fill: "#8D9DB0" }),
      s("path", { d: "M670 72 L690 40 L712 74 L695 82 Z M545 115 L560 90 L578 112 Z M805 104 L820 80 L838 106 Z", fill: "#fff", class: "snow" }),
      // dry river bed, reservoir basin, canal, field
      s("path", { d: "M690 120 C650 180 640 220 600 250 C560 280 560 300 520 310", stroke: "#CDB793", "stroke-width": 16, fill: "none", "stroke-linecap": "round" }),
      s("ellipse", { cx: 440, cy: 320, rx: 90, ry: 42, fill: "#CDB793" }),
      s("path", { d: "M350 330 L350 345 L360 345", fill: "none" }),
      s("rect", { x: 348, y: 300, width: 12, height: 50, fill: "#9E9E9E", rx: 3 }),
      s("path", { d: "M348 335 C300 360 260 380 200 410", stroke: "#CDB793", "stroke-width": 12, fill: "none", "stroke-linecap": "round" }),
      s("rect", { x: 40, y: 400, width: 200, height: 120, rx: 8, fill: "#B08B5B" }));
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) g.append(A.crop("tomatoes", 70 + i * 36, 425 + j * 36, 12));
    const water = [
      s("path", { d: "M690 50 L690 120", stroke: "#4FC3F7", "stroke-width": 8, "stroke-linecap": "round", "stroke-dasharray": "4 10", class: "w melt" }),
      s("path", { d: "M690 120 C650 180 640 220 600 250 C560 280 560 300 520 310", stroke: "#29B6F6", "stroke-width": 12, fill: "none", "stroke-linecap": "round", class: "w flow", pathLength: 100 }),
      s("ellipse", { cx: 440, cy: 320, rx: 84, ry: 37, fill: "#29B6F6", class: "w fill" }),
      s("path", { d: "M348 335 C300 360 260 380 200 410", stroke: "#29B6F6", "stroke-width": 8, fill: "none", "stroke-linecap": "round", class: "w flow", pathLength: 100 }),
      s("g", { class: "w spray" }, ...[70, 140, 210].map((x) => s("path", { d: `M${x} 410 q-14 -20 -24 -6 M${x} 410 q14 -20 24 -6 M${x} 410 v-22`, stroke: "#4FC3F7", "stroke-width": 3, fill: "none", "stroke-linecap": "round" })))
    ];
    const spots = [[690, 70], [610, 240], [440, 320], [270, 380], [140, 470]];
    g.append(...water);
    return { g, water, spots };
  };

  /* Rows of tomatoes seen from above, for the division round */
  A.waterRows = function (n) {
    const g = s("g", { class: "water-rows" });
    const rows = [];
    const x0 = 80, y0 = 120, w = 640, rh = 26;
    g.append(s("rect", { x: x0 - 12, y: y0 - 12, width: w + 24, height: n * rh + 24, rx: 10, fill: "#6D4C41" }));
    for (let i = 0; i < n; i++) {
      const rg = s("g", { class: "wrow" });
      rg.append(s("rect", { x: x0, y: y0 + i * rh, width: w, height: rh - 4, rx: 4, fill: "#A1785A", class: "wrow-soil" }));
      for (let k = 0; k < 18; k++) rg.append(s("circle", { cx: x0 + 18 + k * 35.5, cy: y0 + i * rh + 11, r: 8, fill: "#9CCC65", class: "leaf" }));
      g.append(rg); rows.push(rg);
    }
    return { g, rows };
  };

  /* Truck and crates */
  A.crate = function (x, y, w) {
    return s("g", { class: "crate" },
      s("rect", { x, y, width: w, height: w * 0.7, rx: 4, fill: "#C98B4E", stroke: "#7A4A21", "stroke-width": 3 }),
      s("line", { x1: x, y1: y + w * 0.35, x2: x + w, y2: y + w * 0.35, stroke: "#7A4A21", "stroke-width": 2 }),
      ...[0.25, 0.5, 0.75].map((k) => s("circle", { cx: x + w * k, cy: y - 4, r: w * 0.12, fill: "#7B1FA2" })));
  };
  A.truck = function () {
    return s("g", { class: "truck" },
      s("rect", { x: 420, y: 330, width: 280, height: 26, fill: "#455A64" }),
      s("rect", { x: 700, y: 250, width: 80, height: 106, rx: 10, fill: "#2D6CDF" }),
      s("rect", { x: 712, y: 262, width: 50, height: 36, rx: 6, fill: "#BBDEFB" }),
      ...[470, 650, 740].map((x) => s("g", {}, s("circle", { cx: x, cy: 365, r: 24, fill: "#263238" }), s("circle", { cx: x, cy: 365, r: 10, fill: "#B0BEC5" }))));
  };

  /* Farmers market stall */
  A.stall = function (items) {
    const g = s("g", { class: "stall" });
    g.append(s("rect", { x: 100, y: 120, width: 600, height: 18, fill: "#8D6E63" }));
    for (let i = 0; i < 10; i++) g.append(s("path", { d: `M${100 + i * 60} 138 h60 v40 q-30 22 -60 0 Z`, fill: i % 2 ? "#fff" : "#E5484D" }));
    g.append(s("rect", { x: 110, y: 120, width: 12, height: 300, fill: "#8D6E63" }), s("rect", { x: 678, y: 120, width: 12, height: 300, fill: "#8D6E63" }),
      s("rect", { x: 90, y: 360, width: 620, height: 30, rx: 6, fill: "#A1673A" }), s("rect", { x: 100, y: 390, width: 600, height: 110, fill: "#C98B4E" }));
    return g;
  };
  A.produce = function (kind, cx, cy) {
    const g = s("g", { class: "produce" });
    g.append(s("path", { d: `M${cx - 55} ${cy} h110 l-10 40 h-90 Z`, fill: "#D7A86E", stroke: "#8D6E63", "stroke-width": 3 }));
    const color = { almonds: "#A1673A", peaches: "#FFAB91", grapes: "#7B1FA2", raisins: "#4E342E" }[kind];
    for (let i = 0; i < 7; i++) {
      const x = cx - 36 + (i % 4) * 24 + (i > 3 ? 12 : 0), y = cy - 4 - (i > 3 ? 18 : 0);
      g.append(kind === "almonds" ? s("ellipse", { cx: x, cy: y, rx: 11, ry: 7, fill: color, stroke: "#6D4C41", "stroke-width": 1.5 }) : s("circle", { cx: x, cy: y, r: kind === "peaches" ? 13 : 9, fill: color }));
    }
    return g;
  };

  /* Port and ship for the season wrap-up */
  A.port = function () {
    const g = s("g", { class: "port" });
    g.append(
      s("rect", { x: -600, y: -400, width: 2000, height: 1360, fill: "#BFE6FF" }),
      s("rect", { x: -600, y: 330, width: 2000, height: 700, fill: "#1E88E5" }),
      ...[0, 1, 2, 3].map((i) => s("path", { d: `M${-40 + i * 240} 380 q30 -12 60 0 t60 0`, stroke: "#90CAF9", "stroke-width": 4, fill: "none" })),
      s("rect", { x: -600, y: 300, width: 780, height: 40, fill: "#8D6E63" }),
      s("rect", { x: 40, y: 140, width: 14, height: 160, fill: "#F2A900" }), s("rect", { x: 20, y: 140, width: 160, height: 12, fill: "#F2A900" }));
    const ship = s("g", { class: "ship" },
      s("path", { d: "M200 300 h360 l-40 60 h-290 Z", fill: "#C62828" }),
      s("rect", { x: 230, y: 250, width: 70, height: 50, fill: "#FFC83D" }), s("rect", { x: 305, y: 250, width: 70, height: 50, fill: "#2D6CDF" }), s("rect", { x: 380, y: 250, width: 70, height: 50, fill: "#2E9E5B" }),
      s("rect", { x: 268, y: 205, width: 70, height: 45, fill: "#7B1FA2" }), s("rect", { x: 343, y: 205, width: 70, height: 45, fill: "#F28C28" }),
      s("rect", { x: 470, y: 220, width: 60, height: 80, fill: "#ECEFF1" }), s("rect", { x: 480, y: 232, width: 40, height: 14, fill: "#90CAF9" }));
    g.append(ship);
    return { g, ship };
  };

  /* Icons */
  A.icon = A.icon || {};
  A.icon.spring = () => s("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" },
    s("rect", { x: 0, y: 0, width: 64, height: 64, rx: 14, fill: "#E8F5E9" }),
    s("rect", { x: 8, y: 40, width: 48, height: 14, rx: 4, fill: "#8D5A33" }),
    s("path", { d: "M32 42 V24", stroke: "#558B2F", "stroke-width": 4, "stroke-linecap": "round" }),
    s("path", { d: "M32 30 C24 30 18 24 18 18 C26 18 32 22 32 30 Z M32 26 C38 26 46 20 46 14 C38 14 32 18 32 26 Z", fill: "#7CB342" }));
  A.icon.summer = () => s("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" },
    s("rect", { x: 0, y: 0, width: 64, height: 64, rx: 14, fill: "#E1F5FE" }),
    s("circle", { cx: 46, cy: 18, r: 9, fill: "#FFD54F" }),
    s("path", { d: "M28 12 C28 12 14 30 14 38 a14 14 0 0 0 28 0 C42 30 28 12 28 12 Z", fill: "#29B6F6" }),
    s("ellipse", { cx: 22, cy: 38, rx: 3, ry: 6, fill: "rgba(255,255,255,.6)" }));
  A.icon.fall = () => s("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" },
    s("rect", { x: 0, y: 0, width: 64, height: 64, rx: 14, fill: "#FFF3E0" }),
    s("rect", { x: 10, y: 30, width: 44, height: 24, rx: 3, fill: "#C98B4E", stroke: "#7A4A21", "stroke-width": 2 }),
    ...[[20, 26, "#7B1FA2"], [30, 24, "#FB8C00"], [41, 26, "#E53935"], [25, 18, "#7B1FA2"], [36, 17, "#FB8C00"]].map(([x, y, c]) => s("circle", { cx: x, cy: y, r: 6, fill: c })));
  A.icon.growers = () => s("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" },
    s("rect", { x: 0, y: 0, width: 64, height: 64, rx: 14, fill: "#FFF8E1" }),
    s("ellipse", { cx: 32, cy: 38, rx: 26, ry: 7, fill: "#E8C170" }), s("path", { d: "M18 38 C18 20 46 20 46 38 Z", fill: "#E8C170" }), s("rect", { x: 18, y: 31, width: 28, height: 5, fill: "#C0392B" }));
  A.icon.vg = () => s("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" },
    s("rect", { x: 0, y: 0, width: 64, height: 64, rx: 14, fill: "#E8F5E9" }),
    s("path", { d: "M32 48 V24", stroke: "#558B2F", "stroke-width": 5, "stroke-linecap": "round" }),
    s("path", { d: "M32 32 C22 32 14 24 14 16 C24 16 32 22 32 32 Z M32 28 C40 28 50 20 50 12 C40 12 32 18 32 28 Z", fill: "#7CB342" }),
    s("rect", { x: 10, y: 46, width: 44, height: 8, rx: 4, fill: "#8D5A33" }));

  A.farmer = () => A.person({ skin: "#8D5524", hair: "#2B1B12", hatStyle: "sun", hat: "#E8C170", shirt: "#4E8FD8", stripes: false, bg: "#E8F5E9" });
  A.growers = {
    farmer: () => A.person({ skin: "#C68642", hair: "#1B1B1B", hatStyle: "sun", hat: "#E8C170", shirt: "#43A047", stripes: false, bg: "#E8F5E9",
      prop: s("g", { transform: "translate(64 70)" }, s("path", { d: "M8 26 V8", stroke: "#558B2F", "stroke-width": 3 }), s("path", { d: "M8 14 C2 14 -2 9 -2 4 C4 4 8 8 8 14 Z M8 11 C13 11 18 6 18 1 C12 1 8 5 8 11 Z", fill: "#7CB342" })) }),
    envsci: () => A.person({ skin: "#F1C27D", hair: "#5D4037", hatStyle: "cap", hat: "#00897B", shirt: "#ECEFF1", stripes: false, bg: "#E0F2F1",
      prop: s("g", { transform: "translate(66 68) rotate(15)" }, s("rect", { x: 0, y: 0, width: 10, height: 26, rx: 5, fill: "#fff", stroke: "#607D8B", "stroke-width": 2 }), s("rect", { x: 1.5, y: 12, width: 7, height: 12, rx: 3, fill: "#4FC3F7" })) }),
    agmech: () => A.person({ skin: "#A0674B", hair: "#212121", hatStyle: "cap", hat: "#E5484D", shirt: "#37474F", stripes: false, bg: "#ECEFF1",
      prop: s("g", { transform: "translate(64 72) rotate(-30)" }, s("rect", { x: 0, y: 4, width: 26, height: 6, rx: 3, fill: "#90A4AE" }), s("circle", { cx: 28, cy: 7, r: 7, fill: "none", stroke: "#90A4AE", "stroke-width": 5 })) }),
    agbiz: () => A.person({ skin: "#E0AC69", hair: "#3E2723", hatStyle: "none", shirt: "#7E57C2", stripes: false, bg: "#EDE7F6",
      prop: s("g", { transform: "translate(62 74)" }, s("rect", { x: 0, y: 0, width: 24, height: 18, rx: 3, fill: "#C98B4E", stroke: "#7A4A21", "stroke-width": 2 }), s("circle", { cx: 7, cy: -2, r: 4, fill: "#FB8C00" }), s("circle", { cx: 16, cy: -2, r: 4, fill: "#E53935" })) })
  };

  /* Title scene: Central Valley with the Sierra Nevada */
  A.vgTitle = function () {
    const rows = [];
    for (let i = 0; i < 9; i++) for (let k = 0; k < 7; k++) {
      const y = 280 + k * 20, x = 30 + i * 46 + k * 6;
      rows.push(s("circle", { cx: x, cy: y, r: 9 + k * 0.8, fill: k % 2 ? "#5E9E3A" : "#6FB24A" }));
    }
    return s("svg", { viewBox: "0 0 800 420", class: "title-scene", preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" },
      s("defs", {}, s("linearGradient", { id: "vgsky", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#8FD0FF" }), s("stop", { offset: "1", "stop-color": "#FFF1C9" }))),
      s("rect", { x: 0, y: 0, width: 800, height: 420, fill: "url(#vgsky)" }),
      s("circle", { cx: 120, cy: 90, r: 46, fill: "#FFE082" }), s("circle", { cx: 120, cy: 90, r: 34, fill: "#FFD54F" }),
      s("path", { d: "M380 220 L470 120 L520 170 L600 80 L680 160 L740 110 L820 170 L820 240 L380 240 Z", fill: "#8D9DB0" }),
      s("path", { d: "M580 102 L600 80 L622 104 L604 112 Z M455 137 L470 120 L486 138 Z M728 122 L740 110 L754 124 Z", fill: "#fff" }),
      s("path", { d: "M0 240 C200 225 420 235 800 230 L800 420 L0 420 Z", fill: "#C5E1A5" }),
      ...rows,
      s("path", { d: "M440 420 C470 360 520 300 600 250", stroke: "#4FC3F7", "stroke-width": 12, fill: "none" }),
      s("g", {}, s("rect", { x: 620, y: 260, width: 110, height: 80, fill: "#C62828" }), s("path", { d: "M610 262 L675 215 L740 262 Z", fill: "#8E1B1B" }),
        s("rect", { x: 660, y: 290, width: 30, height: 50, fill: "#fff" }), s("path", { d: "M660 290 L690 340 M690 290 L660 340", stroke: "#C62828", "stroke-width": 4 })),
      s("g", { transform: "translate(470 330)" }, s("rect", { x: 0, y: 0, width: 70, height: 32, rx: 6, fill: "#2E9E5B" }), s("rect", { x: 40, y: -26, width: 30, height: 28, rx: 4, fill: "#2E9E5B" }),
        s("rect", { x: 45, y: -21, width: 20, height: 14, fill: "#BBDEFB" }), s("circle", { cx: 16, cy: 36, r: 16, fill: "#263238" }), s("circle", { cx: 60, cy: 40, r: 11, fill: "#263238" }), s("rect", { x: 10, y: -14, width: 5, height: 14, fill: "#455A64" })));
  };

  /* ---------- Pictures of the 3D characters and farm (pics-vg.js), when they are loaded ----------
     Each person is the pre-drawn 3D character in a soft circle. The character already holds the job's tool.
     If pics-vg.js is not loaded, the drawn pictures above are used instead. */
  const PICS = KIT.vgPics || {};
  let pid = 0;
  const BG = { coach: "#F6E3B4", farmer: "#D2E4C2", envsci: "#C8E4E1", agmech: "#E8DFD0", agbiz: "#DED1EC" };
  const withPic = (key, drawn) => () => {
    const old = drawn();
    if (!PICS[key]) return old;
    const id = "vgp" + ++pid;
    return s("svg", { viewBox: "0 0 100 100", class: "person", "aria-hidden": "true" },
      s("defs", {}, s("clipPath", { id }, s("circle", { cx: 50, cy: 50, r: 48 }))),
      s("g", { "clip-path": `url(#${id})` }, s("circle", { cx: 50, cy: 50, r: 48, fill: BG[key] }), s("image", { href: PICS[key], x: 2, y: 6, width: 96, height: 96 })));
  };
  A.farmer = withPic("coach", A.farmer);
  Object.keys(A.growers).forEach((k) => { A.growers[k] = withPic(k, A.growers[k]); });
  A.vgTitle = A.picTitle(PICS.title, A.vgTitle);
  /* The season icons, the growers' hat, and the top-bar sprout as pictures of 3D clay pieces */
  [["spring", "icoSpring", "#E8F5E9"], ["summer", "icoSummer", "#E1F5FE"], ["fall", "icoFall", "#FFF3E0"], ["growers", "icoGrowers", "#FFF8E1"], ["vg", "icoSpring", "#E8F5E9"]].forEach(([k, pic, bg]) => { A.icon[k] = A.picIcon(PICS[pic], bg, A.icon[k]); });
  /* My Farm's card: a clay barn with a crate and a coin. Without the picture, the growers' hat stands in. */
  A.icon.farm = A.picIcon(PICS.icoFarm, "#FFF3D6", A.icon.growers);
  /* Endless Shift "lives": seed packets */
  A.life = A.picLife(PICS.life, () => s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" },
    s("rect", { x: 9, y: 5, width: 22, height: 30, rx: 3, fill: "#FFF3C4", stroke: "#8D6E63", "stroke-width": 2 }),
    s("path", { d: "M9 11 h22", stroke: "#8D6E63", "stroke-width": 2, "stroke-dasharray": "2 2" }),
    s("path", { d: "M20 30 V20", stroke: "#558B2F", "stroke-width": 2.5 }),
    s("ellipse", { cx: 16, cy: 20, rx: 4.5, ry: 2.5, fill: "#7CB342" }), s("ellipse", { cx: 24, cy: 18, rx: 4.5, ry: 2.5, fill: "#7CB342" })));
})();
