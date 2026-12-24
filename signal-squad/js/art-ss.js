/* Signal Squad art, drawn in code as SVG (no image files). */
(function () {
  const { s } = KIT;
  const A = KIT.art;
  const INK = "#1F2A44";

  /* ---------- Backdrops ---------- */
  A.techBg = function (o) {
    o = o || {};
    const g = s("g", { "aria-hidden": "true" });
    g.append(s("rect", { x: -600, y: -400, width: 2000, height: 1360, fill: o.fill || "#1B2440" }));
    for (let x = -600; x < 1400; x += 40) g.append(s("line", { x1: x, y1: -400, x2: x, y2: 960, stroke: "rgba(255,255,255,.05)", "stroke-width": 1 }));
    for (let y = -400; y < 960; y += 40) g.append(s("line", { x1: -600, y1: y, x2: 1400, y2: y, stroke: "rgba(255,255,255,.05)", "stroke-width": 1 }));
    return g;
  };
  /* Light text straight on the dark stage */
  A.stageText = (x, y, text, o) => s("text", Object.assign({ x, y, "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: "#E8EEFF" }, o || {}), text);

  /* ---------- Pixel pictures ----------
     rows of letters become one shape per color. pal names each letter's color. The middle is at 0, 0, and size is the width. */
  KIT.ssSprite = function (rows, pal, size) {
    const n = rows[0].length, u = size / n, x0 = -size / 2, y0 = -rows.length * u / 2, d = {};
    rows.forEach((row, r) => { for (let c = 0; c < n;) { const k = row[c]; let e = c + 1; while (e < n && row[e] === k) e++; if (pal[k]) d[k] = (d[k] || "") + `M${(x0 + c * u).toFixed(2)} ${(y0 + r * u).toFixed(2)}h${((e - c) * u + 0.3).toFixed(2)}v${(u + 0.3).toFixed(2)}h${(-(e - c) * u - 0.3).toFixed(2)}Z`; c = e; } });
    return s("g", { "shape-rendering": "crispEdges" }, Object.keys(d).map((k) => s("path", { d: d[k], fill: pal[k] })));
  };

  /* ---------- Signal lights ---------- */
  const BULB = ["....kkkkkk....", "..kkggggggkk..", ".kggggggggggk.", ".kgwwgggggggk.", "kgwwggggggggdk", "kgwgggggggggdk", "kggggfggfgggdk", "kgggfgffgfggdk", "kgggfgggggfgdk", ".kggfggggfgdk.", ".kgggfggfgddk.", "..kgggffgddk..", "...kkgffgkk...", "....kssssk....", "....kbbbbk....", "....kssssk....", ".....kbbk....."];
  /* One light with its value under it. Returns { g, set(on) }. A light that is on is bright and has rays, so color is not the only sign. */
  A.bulb = function (cx, cy, r, value) {
    const at = (el) => { el.setAttribute("transform", `translate(${cx} ${cy + r * 0.2})`); return el; }, size = r * 2;
    const off = at(KIT.ssSprite(BULB, { k: "#141A38", g: "#4B578A", w: "#8C98C6", d: "#3A4470", f: "#6C78A8", s: "#A3ACC9", b: "#7C86A6" }, size));
    const lit = at(KIT.ssSprite(BULB, { k: "#7A4A08", g: "#FFD84A", w: "#FFFFFF", d: "#F6AE2D", f: "#FFFBE0", s: "#C9D0E6", b: "#98A2C2" }, size));
    const glow = s("circle", { cx, cy, r: r * 1.24, fill: "#FFB84A", opacity: 0, class: "bulb-glow" }), rays = s("g", { fill: "#FFE58A", "shape-rendering": "crispEdges" }), q = r / 7;
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42, x = cx + Math.sin(a) * r * 1.17, y = cy - r * 0.06 - Math.cos(a) * r * 1.22; [0, 1].forEach((k) => rays.append(s("rect", { x: x + Math.sin(a) * q * k - q / 2, y: y - Math.cos(a) * q * k - q / 2, width: q * 1.15, height: q * 1.15 }))); }
    const fs = Math.min(r * 0.86, r * 2.3 / String(value).length), tw = r * 1.5, ty = cy + r * 1.62;
    const tag = s("g", {}, s("rect", { x: cx - tw / 2, y: ty, width: tw, height: r * 1.0, rx: 4, fill: "#FFFDF4", stroke: INK, "stroke-width": 3 }),
      s("text", { x: cx, y: ty + r * 0.5 + fs * 0.35, "text-anchor": "middle", "font-size": fs, "font-weight": 900, fill: INK }, value));
    const g = s("g", { class: "bulb" }, glow, off, lit, rays, tag);
    const api = { g, set(on) { g.classList.toggle("on", !!on); off.style.display = on ? "none" : ""; lit.style.display = rays.style.display = on ? "" : "none"; glow.setAttribute("opacity", on ? 0.34 : 0); } };
    api.set(false);
    return api;
  };
  /* A row of lights, biggest value on the left: 8 4 2 1. Each light has its own dark bay. box is the space it takes. */
  A.lightRow = function (bits, o) {
    o = o || {};
    const r = [0, 0, 0, 68, 60, 53, 46][bits] || 46, gap = r * 2 + r * 0.92, cy = o.cy || 250;
    const g = s("g", {}), x0 = 400 - ((bits - 1) * gap) / 2, bw = gap - 14, y = cy - r * 1.62, bh = r * 4.5, bulbs = [];
    for (let i = 0; i < bits; i++) {
      const b = A.bulb(x0 + i * gap, cy, r, 1 << (bits - 1 - i));
      b.value = 1 << (bits - 1 - i);
      b.g.prepend(s("rect", { x: x0 + i * gap - bw / 2, y, width: bw, height: bh, rx: 6, fill: "#262F5E", stroke: "#141A38", "stroke-width": 5, class: "bulb-bay" }));
      bulbs.push(b); g.append(b.g);
    }
    return { g, bulbs, box: { x: x0 - gap / 2, y, w: bits * gap, h: bh }, set(n) { bulbs.forEach((b) => b.set(n & b.value)); } };
  };

  /* ---------- Pixel grid (used for pictures and sprites) ----------
     W x H cells fit inside box. Returns { g, f, get(r,c), set(r,c,on), cell(r,c), each(fn) } */
  A.pixelGrid = function (W, H, box, o) {
    o = o || {};
    const f = A.fit(W, H, box);
    const g = s("g", { class: "pix" });
    g.append(s("rect", { x: f.X(0) - 7, y: f.Y(0) - 7, width: W * f.u + 14, height: H * f.u + 14, rx: 4, fill: "#0F1430", stroke: "#8794DA", "stroke-width": 4 }));
    const on = [], els = [], shine = [];
    for (let r = 0; r < H; r++) {
      on.push([]); els.push([]); shine.push([]);
      for (let c = 0; c < W; c++) {
        const x = f.X(c) + 1.5, y = f.Y(r) + 1.5, w = f.u - 3, b = Math.max(3, f.u * 0.1);
        const el = s("rect", { x, y, width: w, height: w, class: "px" });
        /* a lit pixel has a bright top edge and a dark bottom one */
        const hi = s("g", { class: "px-edge" }, s("path", { d: `M${x} ${y}h${w}l${-b} ${b}H${x + b}V${y + w - b}L${x} ${y + w}Z`, fill: "#fff", opacity: 0.34 }), s("path", { d: `M${x + w} ${y}v${w}H${x}l${b} ${-b}H${x + w - b}V${y + b}Z`, fill: "#141030", opacity: 0.2 }));
        on[r].push(false); els[r].push(el); shine[r].push(hi); g.append(el, hi);
      }
    }
    const color = o.color || "#43C59E";
    const api = {
      g, f, W, H,
      get: (r, c) => on[r][c],
      cell: (r, c) => els[r][c],
      set(r, c, v) { on[r][c] = !!v; els[r][c].classList.toggle("on", !!v); els[r][c].style.fill = v ? color : ""; shine[r][c].classList.toggle("on", !!v); },
      each(fn) { for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) fn(r, c, els[r][c]); },
      load(rows) { api.each((r, c) => api.set(r, c, rows[r][c] === "1" || rows[r][c] === 1 || rows[r][c] === true)); }
    };
    return api;
  };

  /* ---------- Robot (drawn around 0,0, about 1 unit wide) ---------- */
  A.bot = function (u) {
    const k = u / 100;
    return s("g", { class: "bot" }, s("g", { transform: `scale(${k})` },
      s("rect", { x: -30, y: 18, width: 14, height: 20, rx: 6, fill: "#455A64" }), s("rect", { x: 16, y: 18, width: 14, height: 20, rx: 6, fill: "#455A64" }),
      s("rect", { x: -32, y: -22, width: 64, height: 50, rx: 14, fill: "#43C59E", stroke: INK, "stroke-width": 4 }),
      s("rect", { x: -22, y: -12, width: 44, height: 22, rx: 8, fill: "#0F1730" }),
      s("circle", { cx: -10, cy: -1, r: 5, fill: "#7CF3D0" }), s("circle", { cx: 10, cy: -1, r: 5, fill: "#7CF3D0" }),
      s("path", { d: "M0 -22 V-36", stroke: INK, "stroke-width": 4 }), s("circle", { cx: 0, cy: -39, r: 6, fill: "#FFD23F", stroke: INK, "stroke-width": 3 })));
  };
  /* The same robot in pixels, for Robot Run's floor */
  const PIXBOT = ["......yy......", "......yy......", "......kk......", "..kkkkkkkkkk..", ".kllllllllllk.", "klccccccccccck", "kcnnnnnnnnnnck", "kcnmmnnnnmmnck", "kcnmmnnnnmmnck", "kcnnnnnnnnnnck", "kcccccccccccck", "kccccyyyycccck", "kddddddddddddk", ".kkkkkkkkkkkk.", "..kttk..kttk..", "..kttk..kttk..", "..kkkk..kkkk.."];
  KIT.ssPixBot = (u) => s("g", { class: "bot" }, KIT.ssSprite(PIXBOT, { k: "#141A38", c: "#4FD6AC", l: "#A9F2DA", d: "#2FA583", y: "#FFD23F", n: "#141A38", m: "#A8FFE9", t: "#8A96B8" }, u * 0.84));
  A.chip = function (u) {
    const rows = ["...y..y..y...", "...y..y..y...", "..kkkkkkkkk..", "yykGGGwGGgkyy", "..kGggwgggk..", "..kwwwwwwwk..", "yykGwwwwwdkyy", "..kGgwwwgdk..", "..kGwwgwwdk..", "yykgwdddwdkyy", "..kkkkkkkkk..", "...y..y..y...", "...y..y..y..."];
    return s("g", { class: "goal-chip" }, KIT.ssSprite(rows, { k: "#7A4A08", y: "#FFE58A", G: "#FFE27A", g: "#FFC42E", d: "#E89A1C", w: "#FFFFFF" }, u * 0.86));
  };

  /* A little pixel creature for film strips and the title */
  const CRITTER = ["0100010", "0011100", "0111110", "1101011", "1111111", "0100010", "1000001"];
  /* step: the other pose, with its feet and feelers the other way, for every second frame of a film strip */
  const CRITTER2 = ["1000001", "0111110", "0111110", "1101011", "1111111", "0010100", "0110110"];
  A.critter = function (x, y, size, color, step) {
    const u = size / 7, g = s("g", { transform: `translate(${x - size / 2} ${y - size / 2})` });
    (step ? CRITTER2 : CRITTER).forEach((row, r) => [...row].forEach((ch, c) => { if (ch === "1") g.append(s("rect", { x: c * u, y: r * u, width: u + 0.4, height: u + 0.4, fill: color || "#43C59E" })); }));
    return g;
  };

  /* ---------- Icons ---------- */
  A.icon = A.icon || {};
  const tile = (fill, ...kids) => s("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" }, s("rect", { x: 0, y: 0, width: 64, height: 64, rx: 14, fill }), ...kids);
  A.icon.code = () => tile("#26325A",
    ...[0, 1, 2, 3].map((i) => s("circle", { cx: 12 + i * 13.5, cy: 30, r: 5.5, fill: [1, 0, 1, 1][i] ? "#FFD23F" : "#3A4668", stroke: [1, 0, 1, 1][i] ? "#FFF3B0" : "#8E9BC4", "stroke-width": 1.5 })),
    s("text", { x: 32, y: 53, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#C5CEFF", "font-family": "monospace" }, "1011"),
    s("path", { d: "M10 14 H54", stroke: "#5C6BC0", "stroke-width": 3, "stroke-linecap": "round" }));
  A.icon.sprite = () => tile("#EDE7F6", A.critter(32, 32, 42, "#7E57C2"),
    s("path", { d: "M32 6 V58", stroke: "#F28C28", "stroke-width": 2.5, "stroke-dasharray": "4 3" }));
  A.icon.robot = () => tile("#E0F7F1", s("g", { transform: "translate(32 36)" }, A.bot(62)));
  /* Bot Delivery, the career mini game: the bot with a package */
  A.icon.delivery = () => tile("#26325A", s("g", { transform: "translate(27 37)" }, A.bot(50)),
    s("rect", { x: 40, y: 34, width: 17, height: 17, rx: 3, fill: "#C99A5B", stroke: INK, "stroke-width": 2.5 }), s("path", { d: "M48.5 34 v17 M40 42.5 h17", stroke: "#8A5A2B", "stroke-width": 2 }));
  A.icon.ss = () => tile("#5C6BC0",
    s("circle", { cx: 32, cy: 40, r: 5, fill: "#FFD23F" }),
    s("path", { d: "M21 31 a15 15 0 0 1 22 0 M13 23 a26 26 0 0 1 38 0", stroke: "#fff", "stroke-width": 5, fill: "none", "stroke-linecap": "round" }));
  A.icon.squad = () => tile("#E8EAF6",
    s("path", { d: "M14 36 a18 18 0 0 1 36 0", stroke: "#5C6BC0", "stroke-width": 5, fill: "none" }),
    s("rect", { x: 9, y: 34, width: 11, height: 16, rx: 5, fill: "#5C6BC0" }), s("rect", { x: 44, y: 34, width: 11, height: 16, rx: 5, fill: "#5C6BC0" }),
    s("path", { d: "M49 50 q0 8 -12 8", stroke: "#5C6BC0", "stroke-width": 3, fill: "none" }), s("circle", { cx: 35, cy: 58, r: 3.5, fill: "#FFD23F" }));

  /* ---------- People ---------- */
  const headset = () => s("g", {},
    s("path", { d: "M32 44 C32 22 68 22 68 44", stroke: "#37474F", "stroke-width": 4, fill: "none" }),
    s("rect", { x: 28, y: 40, width: 8, height: 13, rx: 4, fill: "#37474F" }), s("rect", { x: 64, y: 40, width: 8, height: 13, rx: 4, fill: "#37474F" }),
    s("path", { d: "M32 52 q2 9 13 8", stroke: "#37474F", "stroke-width": 2.5, fill: "none" }), s("circle", { cx: 46, cy: 60, r: 2.5, fill: "#FFD23F" }));
  A.ssCoach = () => A.person({ skin: "#A0674B", hair: "#1B1B1B", hatStyle: "none", shirt: "#5C6BC0", stripes: false, bg: "#E8EAF6", prop: headset() });
  A.squad = {
    coder: () => A.person({ skin: "#C68642", hair: "#1B1B1B", hatStyle: "none", shirt: "#26325A", stripes: false, bg: "#E8EAF6",
      prop: s("g", { transform: "translate(58 68)" }, s("rect", { x: 0, y: 0, width: 30, height: 20, rx: 3, fill: "#0F1730", stroke: "#90A4AE", "stroke-width": 2 }),
        s("path", { d: "M9 6 L5 10 L9 14 M21 6 L25 10 L21 14 M17 5 L13 15", stroke: "#7CF3D0", "stroke-width": 2, fill: "none", "stroke-linecap": "round" })) }),
    gameart: () => A.person({ skin: "#F1C27D", hair: "#6D4C41", hatStyle: "cap", hat: "#7E57C2", shirt: "#F28C28", stripes: false, bg: "#EDE7F6",
      prop: s("g", { transform: "translate(60 66)" }, ...[[0, 0, "#E5484D"], [9, 0, "#FFD23F"], [18, 0, "#43C59E"], [0, 9, "#2D6CDF"], [9, 9, "#fff"], [18, 9, "#7E57C2"], [0, 18, "#43C59E"], [9, 18, "#E5484D"], [18, 18, "#FFD23F"]]
        .map(([x, y, c]) => s("rect", { x, y, width: 8, height: 8, fill: c, stroke: INK, "stroke-width": 0.8 }))) }),
    ux: () => A.person({ skin: "#8D5524", hair: "#2B1B12", hatStyle: "none", shirt: "#00897B", stripes: false, bg: "#E0F2F1",
      prop: s("g", { transform: "translate(62 62) rotate(8)" }, s("rect", { x: 0, y: 0, width: 20, height: 32, rx: 4, fill: "#fff", stroke: INK, "stroke-width": 2 }),
        s("rect", { x: 3, y: 4, width: 14, height: 6, rx: 2, fill: "#5C6BC0" }), s("rect", { x: 3, y: 13, width: 6, height: 6, rx: 1.5, fill: "#FFD23F" }), s("rect", { x: 11, y: 13, width: 6, height: 6, rx: 1.5, fill: "#43C59E" }),
        s("rect", { x: 3, y: 22, width: 14, height: 5, rx: 2.5, fill: "#F28C28" })) }),
    robotics: () => A.person({ skin: "#E0AC69", hair: "#3E2723", hatStyle: "none", shirt: "#455A64", stripes: false, bg: "#E0F7F1",
      prop: s("g", { transform: "translate(74 82)" }, A.bot(34)) })
  };

  /* ---------- Title scene ---------- */
  /* The title picture: a flat night sky with the signal tower. Since 2026-12-17 the squad stands on it as pictures of
     their 3D characters (titleL and titleR in pics-ss.js): the coach and the Coder by the tower, the other three on the
     right, clear of the title card. Without those pictures the bot stands on the right, as before.
     tight: for the game chooser, whose frame shows only the middle of the picture. Everything is drawn in the middle
     420 units, with the squad standing together in front of the tower. */
  A.ssTitle = function (tight) {
    const P = KIT.ssPics || {}, squad = P.titleL && P.titleR; tight = tight && squad;
    const stars = [];
    for (let i = 0; i < 46; i++) stars.push(s("rect", { x: (i * 173) % 800, y: (i * 97) % 300, width: 4, height: 4, fill: i % 5 ? "rgba(255,255,255,.35)" : "#FFD23F" }));
    const tower = s("g", { transform: tight ? "translate(292 132)" : "translate(120 150)" },
      s("path", { d: "M0 0 L-40 250 M0 0 L40 250 M-13 80 H13 M-26 160 H26 M-34 80 L26 160 M34 80 L-26 160", stroke: "#8E9BC4", "stroke-width": 6, fill: "none", "stroke-linecap": "round" }),
      s("circle", { cx: 0, cy: 0, r: 12, fill: "#FFD23F" }),
      s("path", { d: "M-26 -20 a36 36 0 0 1 52 0 M-44 -38 a62 62 0 0 1 88 0 M-62 -56 a88 88 0 0 1 124 0", stroke: "#FFD23F", "stroke-width": 6, fill: "none", "stroke-linecap": "round", class: "waves" }));
    return s("svg", { viewBox: tight ? "190 20 420 370" : "0 0 800 420", class: "title-scene", preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" },
      s("defs", {}, s("linearGradient", { id: "sssky", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#1B2440" }), s("stop", { offset: "1", "stop-color": "#4A3F8F" }))),
      s("rect", { x: 0, y: 0, width: 800, height: 420, fill: "url(#sssky)" }),
      ...stars,
      s("path", { d: "M0 360 C200 335 520 350 800 340 L800 420 L0 420 Z", fill: "#26325A" }),
      tower,
      ...(tight ? [A.critter(520, 92, 80, "#43C59E"), A.critter(432, 196, 44, "#F28C28"), A.critter(566, 206, 44, "#7CC4FF")]
        : [A.critter(650, 120, 84, "#43C59E"), A.critter(560, 210, 48, "#F28C28"), A.critter(730, 235, 48, "#7CC4FF")]),
      ...(tight ? [
        ...[247, 334, 436, 494, 552].map((x) => s("ellipse", { cx: x, cy: 365, rx: 23, ry: 5.5, fill: "rgba(8,12,32,.45)" })),
        s("g", { transform: "translate(292 346)" }, A.bot(46)),
        s("image", { href: P.titleL, x: 204, y: 264, width: 173, height: 110 }), s("image", { href: P.titleR, x: 395, y: 264, width: 197, height: 110 })
      ] : squad ? [
        ...[63, 177, 591, 667, 743].map((x) => s("ellipse", { cx: x, cy: 366, rx: 30, ry: 7, fill: "rgba(8,12,32,.45)" })),
        s("g", { transform: "translate(120 342)" }, A.bot(62)),
        s("image", { href: P.titleL, x: 6, y: 234, width: 227, height: 144 }), s("image", { href: P.titleR, x: 538, y: 234, width: 258, height: 144 })
      ] : [s("g", { transform: "translate(660 345)" }, A.bot(110))]));
  };

  /* The coach and squad as pictures of their 3D characters (pics-ss.js), when that file is loaded. Gameplay stays 2D. */
  A.ssCoach = A.withPic(KIT.ssPics, "coach", "#E8EAF6", A.ssCoach);
  [["coder", "#E8EAF6"], ["gameart", "#EDE7F6"], ["ux", "#E0F2F1"], ["robotics", "#E0F7F1"]].forEach(([k, bg]) => { A.squad[k] = A.withPic(KIT.ssPics, k, bg, A.squad[k]); });
})();

/* ---------- Bot Delivery (the career mini game, bot.html): its flat pictures ---------- */
(function () {
  const s = KIT.s, A = KIT.art, INK = "#1F2A44";
  const ico = (...kids) => s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" }, ...kids);
  const LOOKS = ["#43C59E", "#FFD23F", "#FF8A65", "#64B5F6", "#BA68C8", "#F48FB1"];
  /* The delivery bot. look: its color. wear: { top, face } from the bot bench. */
  function botArt(u, look, wear) {
    const k = u / 100, w = wear || {}, top = w.top || "antenna", face = w.face || "eyes", g = s("g", { transform: `scale(${k})` });
    g.append(s("rect", { x: -30, y: 18, width: 14, height: 20, rx: 6, fill: "#455A64" }), s("rect", { x: 16, y: 18, width: 14, height: 20, rx: 6, fill: "#455A64" }),
      s("rect", { x: -32, y: -22, width: 64, height: 50, rx: 14, fill: LOOKS[look || 0] || LOOKS[0], stroke: INK, "stroke-width": 4 }),
      s("rect", { x: -22, y: -12, width: 44, height: 22, rx: 8, fill: "#0F1730" }));
    if (face === "heart") [-10, 10].forEach((cx) => g.append(s("path", { d: `M${cx} 5 C${cx - 9} -2 ${cx - 5} -9 ${cx} -4 C${cx + 5} -9 ${cx + 9} -2 ${cx} 5 Z`, fill: "#FF7AA2" })));
    else if (face === "visor") g.append(s("rect", { x: -18, y: -6, width: 36, height: 10, rx: 5, fill: "#7CF3D0" }), s("rect", { x: -18, y: -6, width: 12, height: 10, rx: 5, fill: "#fff", opacity: 0.6 }));
    else g.append(s("circle", { cx: -10, cy: -1, r: 5, fill: "#7CF3D0" }), s("circle", { cx: 10, cy: -1, r: 5, fill: "#7CF3D0" }));
    if (top === "prop") g.append(s("path", { d: "M0 -22 V-34", stroke: INK, "stroke-width": 4 }), s("ellipse", { cx: -11, cy: -36, rx: 11, ry: 4, fill: "#E8EEFF", stroke: INK, "stroke-width": 2.5 }), s("ellipse", { cx: 11, cy: -36, rx: 11, ry: 4, fill: "#E8EEFF", stroke: INK, "stroke-width": 2.5 }), s("circle", { cx: 0, cy: -36, r: 3.5, fill: INK }));
    else if (top === "crown") g.append(s("path", { d: "M-18 -22 L-20 -40 L-9 -31 L0 -43 L9 -31 L20 -40 L18 -22 Z", fill: "#FFD23F", stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }));
    else g.append(s("path", { d: "M0 -22 V-36", stroke: INK, "stroke-width": 4 }), s("circle", { cx: 0, cy: -39, r: 6, fill: "#FFD23F", stroke: INK, "stroke-width": 3 }));
    return s("g", { class: "bot" }, g);
  }
  const box = (x, y, w) => s("g", {}, s("rect", { x: x - w / 2, y: y - w / 2, width: w, height: w, rx: w * 0.14, fill: "#C99A5B", stroke: INK, "stroke-width": 2 }), s("path", { d: `M${x} ${y - w / 2} v${w} M${x - w / 2} ${y} h${w}`, stroke: "#8A5A2B", "stroke-width": 2 }));
  const bolt = (x, y, r) => s("g", {}, s("circle", { cx: x, cy: y, r, fill: "#FFD23F", stroke: "#B7791F", "stroke-width": 3 }), s("path", { d: `M${x + r * 0.15} ${y - r * 0.65} L${x - r * 0.4} ${y + r * 0.1} H${x} L${x - r * 0.15} ${y + r * 0.65} L${x + r * 0.4} ${y - r * 0.1} H${x} Z`, fill: INK }));
  const WALLS = ["#8E9BC4", "#F29C8C", "#F2C46B", "#7FC8A9"];
  function cellArt(kind, x, y, u, n) {
    const g = s("g", {}), p = 3, w = u - 6;
    g.append(s("rect", { x: x + p, y: y + p, width: w, height: w, rx: 10, fill: kind === "wall" ? WALLS[n % 4] : "#2A376B" }));
    if (kind === "wall") {
      g.append(s("rect", { x: x + p, y: y + p, width: w, height: w * 0.2, rx: 6, fill: "rgba(31,42,68,.28)" }));
      [[0.2, 0.36], [0.56, 0.36], [0.2, 0.66], [0.56, 0.66]].forEach(([a, b]) => g.append(s("rect", { x: x + p + w * a, y: y + p + w * b, width: w * 0.22, height: w * 0.18, rx: 2, fill: "#FFF3C4", opacity: 0.9 })));
    } else if (kind === "shop") {
      const sw = w / 6;
      g.append(s("rect", { x: x + p + w * 0.1, y: y + p + w * 0.3, width: w * 0.8, height: w * 0.6, rx: 4, fill: "#FFF3C4", stroke: INK, "stroke-width": 2 }));
      for (let i = 0; i < 6; i++) g.append(s("rect", { x: x + p + i * sw, y: y + p + w * 0.08, width: sw, height: w * 0.26, fill: i % 2 ? "#fff" : "#E5484D" }));
      g.append(s("rect", { x: x + p, y: y + p + w * 0.08, width: w, height: w * 0.26, rx: 3, fill: "none", stroke: INK, "stroke-width": 2 }));
    } else if (kind === "house") {
      const cx = x + u / 2, top = y + p + w * 0.22, a = w * 0.13;
      g.append(s("rect", { x: cx - w * 0.3, y: top + w * 0.3, width: w * 0.6, height: w * 0.46, fill: "#FFE0B2", stroke: INK, "stroke-width": 2 }),
        s("path", { d: `M${cx - w * 0.4} ${top + w * 0.32} L${cx} ${top} L${cx + w * 0.4} ${top + w * 0.32} Z`, fill: "#E5484D", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }),
        s("rect", { x: cx - w * 0.08, y: top + w * 0.5, width: w * 0.16, height: w * 0.26, fill: "#8A5A2B" }),
        /* The arrow the order talks about. It goes away when the package is delivered. */
        s("path", { class: "goal-arrow", d: `M${cx - a * 0.4} ${top - w * 0.2} h${a * 0.8} v${w * 0.09} h${a * 0.6} L${cx} ${top + w * 0.05} L${cx - a} ${top - w * 0.11} h${a * 0.6} Z`, fill: "#FFD23F", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }));
    } else if (kind === "pad") g.append(bolt(x + u / 2, y + u / 2, u * 0.26));
    return g;
  }
  /* The tools the career people hand over, for the job board card and the lessons */
  const toolIcon = {
    repeat: (gold) => ico(s("rect", { x: 4, y: 9, width: 32, height: 22, rx: 7, fill: gold ? "#FFD23F" : "#E8EAF6", stroke: INK, "stroke-width": 2.5 }), s("text", { x: 20, y: 26, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: INK }, "→×4")),
    builder: (gold) => ico(s("rect", { x: 5, y: 5, width: 30, height: 30, rx: 5, fill: "#2A376B", stroke: INK, "stroke-width": 2.5 }), s("rect", { x: 9, y: 9, width: 10, height: 10, rx: 2, fill: gold ? "#FFD23F" : "#8E9BC4" }), s("rect", { x: 21, y: 21, width: 10, height: 10, rx: 2, fill: gold ? "#FFD23F" : "#7FC8A9" }), s("rect", { x: 21, y: 9, width: 10, height: 10, rx: 2, fill: "#3B4A86" }), s("rect", { x: 9, y: 21, width: 10, height: 10, rx: 2, fill: "#3B4A86" })),
    screen: (gold) => ico(s("rect", { x: 10, y: 3, width: 20, height: 34, rx: 5, fill: gold ? "#FFD23F" : "#fff", stroke: INK, "stroke-width": 2.5 }), s("rect", { x: 14, y: 9, width: 12, height: 5, rx: 2, fill: "#5C6BC0" }), s("rect", { x: 14, y: 17, width: 12, height: 9, rx: 3, fill: "#43C59E" }), s("circle", { cx: 20, cy: 31, r: 2, fill: INK })),
    sensor: (gold) => ico(s("rect", { x: 5, y: 14, width: 16, height: 14, rx: 4, fill: gold ? "#FFD23F" : "#43C59E", stroke: INK, "stroke-width": 2.5 }), s("path", { d: "M25 15 q5 6 0 12 M30 11 q8 10 0 20", fill: "none", stroke: gold ? "#B7791F" : "#5C6BC0", "stroke-width": 3, "stroke-linecap": "round" }), s("rect", { x: 36, y: 6, width: 3, height: 28, fill: INK }))
  };
  const shopIcon = () => ico(s("path", { d: "M12 6 a8 8 0 1 0 8 8 l12 12 a4 4 0 0 0 5 -5 l-12 -12", fill: "none", stroke: INK, "stroke-width": 5, "stroke-linecap": "round" }), s("circle", { cx: 12, cy: 14, r: 4, fill: "#FFD23F" }));
  /* The pictures of what the shop sells */
  const itemIcon = {
    battery: () => ico(s("rect", { x: 16, y: 3, width: 8, height: 5, rx: 1.5, fill: "#455A64" }), s("rect", { x: 9, y: 7, width: 22, height: 30, rx: 4, fill: "#fff", stroke: "#455A64", "stroke-width": 2.5 }), s("rect", { x: 12.5, y: 11, width: 15, height: 22.5, rx: 2, fill: "#43C59E" })),
    wheels: () => ico(s("circle", { cx: 13, cy: 24, r: 9, fill: "#455A64", stroke: INK, "stroke-width": 2.5 }), s("circle", { cx: 13, cy: 24, r: 3, fill: "#fff" }), s("path", { d: "M26 14 h10 M24 22 h12 M26 30 h10", stroke: "#5C6BC0", "stroke-width": 3.5, "stroke-linecap": "round" })),
    rack: () => ico(box(13, 22, 15), box(28, 22, 15), s("path", { d: "M4 32 H37", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" })),
    pad: () => ico(bolt(20, 20, 14))
  };
  A.botDel = { itemIcon, LOOKS, botArt, box, bolt, WALLS, cellArt, toolIcon, shopIcon };
})();
