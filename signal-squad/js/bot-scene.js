/* Bot Delivery in 3D: the little clay city behind the mini game (js/bot.js). It uses the same stage engine as the
   other 3D scenes (../shared/vg3d.js), the clay kit's light and shapes (../shared/clay-kit.js and clay-farm.js, both
   loaded before this file), and the shared KayKit people (../shared/kk/,
   ../shared/mini-more.js). Every piece is made here in code, so the page loads no model file.

   Only the mini game is 3D (Chris, 2026-12-15). Signal Squad's three jobs stay flat.

   KIT.botScene(stageEl) returns null when 3D is not available, and js/bot.js then draws everything flat.
   Otherwise it returns:
     begin(m, o)        clear the scene and build the city for one map. o: { look, wear, shop, edit, customers,
                        helper, gift }. Returns the grid: P(i, j) is the picture point of a grid corner.
     cells(m)           build only the city squares again (the city builder changes one square at a time)
     place(p, now)      drive the bot to a square     bonk(v)    bump into a wall
     carry(n)           packages on the bot           drop(i)    hand a package to house i
     line(p)            add to the trail              charge(p)  fill up on a charging pad
     reset()            back to the shop              win()      the bot's happy hop
     spots()            where the career helper stands on the picture
     botPicture(look, wear), stats(), destroy()

   What moves, and why it is where it is: the squares are the task, so nothing wanders across them. The life is
   around them: cars on the street, neighbors on the sidewalk, another delivery bot, a drone, birds, and the signal
   tower. The bot, the customers at the houses, the charging pads, and the goal arrows move on the squares because
   they are the task. All of it stands still when the device asks for reduced motion.

   Light: one sun with real shadows. Nothing that stands here moves, so the shadows are worked out once and painted onto
   the ground (bake), and moving things carry a soft dark spot. The grid lines and delivery spots are a sheet of their
   own above the shadows (marks), so a shadow never covers them.

   Budget (docs/ENGINEERING.md section 4): the city squares are one mesh, the site around them one, each kind of tree
   and bush one, and each moving thing one. Measured 2026-12-22: 64 to 98 draw calls and 116,000 to 208,000 triangles,
   with at most 7 people. What only a tall window shows is hidden on a wide one. */
(function () {
  const V = KIT.vg3d, T = window.THREE;
  if (!V || !T || !V.Builder || !V.clay || !V.clay.scene) { KIT.botScene = () => null; return; }
  const WALLS = (KIT.art.botDel && KIT.art.botDel.WALLS) || ["#8E9BC4", "#F29C8C", "#F2C46B", "#7FC8A9"];
  const LOOKS = (KIT.art.botDel && KIT.art.botDel.LOOKS) || ["#43C59E", "#FFD23F", "#FF8A65", "#64B5F6", "#BA68C8", "#F48FB1"];
  /* The city's colors. Reuse them when adding pieces. */
  const C = {
    road: "#737A9C", block: "#5D668F", line: "#F3EEDD", walk: "#E9DFCC", walk2: "#DDD0B8", grass: "#8DB56B",
    cream: "#FBF3E2", white: "#FFFDF7", terracotta: "#C8694A", red: "#E5484D", wood: "#B98A5C", woodD: "#8A5A34",
    glass: "#BFE3F2", glassD: "#86B9D6", dark: "#3F4652", night: "#0F1730", steel: "#B8C2C8", steelD: "#7E8A93",
    mint: "#7CF3D0", yellow: "#FFD23F", gold: "#E0A800", leaf: "#6FA85A", leafD: "#5A9150", leafL: "#8CC06C",
    kraft: "#C99A5B", tape: "#8A5A2B", teal: "#2F8F92", pink: "#E06C9F", blue: "#3F78BE", orange: "#F28C28"
  };
  const dk = (hex, k) => "#" + new T.Color(hex).multiplyScalar(k).getHexString();
  const HALF = Math.PI / 2;
  /* A roof shape: a bar with a triangle end, ridge along x, 1 long, 0.866 deep, and 0.75 tall */
  let PRISM = null;
  const prism = () => { if (!PRISM) { PRISM = new T.CylinderGeometry(0.5, 0.5, 1, 3, 1); PRISM.rotateY(HALF); PRISM.rotateZ(HALF); } return PRISM; };

  /* Put a piece somewhere: every size and place the maker gives is scaled by k, turned, and moved to (x, y, z) */
  function at(b, x, z, k, turn, y) {
    const cs = Math.cos(turn || 0), sn = Math.sin(turn || 0), y0 = y || 0;
    const mv = (px, py, pz) => [x + (px * cs + pz * sn) * k, y0 + py * k, z + (-px * sn + pz * cs) * k];
    const q = {
      p(shape, color, sx, sy, sz, px, py, pz, ry, rx, rz) { const m = mv(px || 0, py || 0, pz || 0); b.p(shape, color, sx * k, sy * k, sz * k, m[0], m[1], m[2], (ry || 0) + (turn || 0), rx, rz); return q; },
      g(geo, color, sx, sy, sz, px, py, pz, ry, rx, rz) { const m = mv(px || 0, py || 0, pz || 0); b.g(geo, color, sx * k, sy * k, sz * k, m[0], m[1], m[2], (ry || 0) + (turn || 0), rx, rz); return q; },
      seg(color, a, c, thick, shape) { b.seg(color, mv(a[0], a[1], a[2]), mv(c[0], c[1], c[2]), thick * k, shape); return q; }
    };
    return q;
  }
  /* ---------- Clay parts that several pieces share ----------
     A piece made of many parts is built once with the clay kit's own builder (V.Clay), kept, and then added like any
     other shape. put(b, name, fill) does both. Sizes are for a square 1 wide. */
  const K = V.clay, made = {};
  const put = (b, name, fill) => b.g(made[name] || (made[name] = (() => { const q = V.Clay(); fill(q); return q.geo(); })()), null, 1, 1, 1, 0, 0, 0);
  /* The four buildings' wall colors: the flat city's colors (WALLS), a little deeper, because sunlight makes them paler */
  const TOWN = ["#7384C6", "#E9705C", "#EBA93A", "#4FB08A"];
  const TRIM = "#FFF6E6", STONE = "#CFC3B2", PANE = "#6FA3BF", SHINE = "#CDEBF5", DECK = "#D8CDBC";
  const lite = (c, k) => K.blend(K.rgb(c), [1, 0.98, 0.94], k), deep = (c, k) => K.times(K.rgb(c), k);
  /* A window: frame, glass with a shine in one corner, one bar, and a sill */
  const win = (q, x, y, z, ry, w, hgt, frame) => q.at(x, y, z, ry, 1, () => {
    q.box(frame || TRIM, w + 0.045, hgt + 0.045, 0.02, 0, 0, 0).box(PANE, w, hgt, 0.02, 0, 0, 0.006).box(SHINE, w * 0.34, hgt * 0.42, 0.02, -w * 0.25, hgt * 0.2, 0.0085);
    q.box(frame || TRIM, 0.014, hgt, 0.02, 0.01, 0, 0.012).box(frame || TRIM, w + 0.075, 0.024, 0.05, 0, -hgt / 2 - 0.026, 0.014);
  });
  const door = (q, x, z, w, hgt, color) => q.box(TRIM, w + 0.05, hgt + 0.03, 0.02, x, hgt / 2 + 0.02, z).box(color, w, hgt, 0.025, x, hgt / 2 + 0.01, z + 0.006).box(SHINE, w * 0.55, hgt * 0.36, 0.02, x, hgt * 0.68, z + 0.014).put(K.bit(), C.gold, x + w * 0.3, hgt * 0.42, z + 0.026, 0, 0, 0, 0.011).box(STONE, w + 0.09, 0.03, 0.07, x, 0.015, z + 0.035);
  /* Walls on a stone base, with pale corners and a flat roof inside a low wall */
  const block = (q, color, hgt, w, d, z) => {
    w = w || 0.76; d = d || 0.72; z = z === undefined ? -0.01 : z;
    q.box(STONE, w + 0.035, 0.07, d + 0.035, 0, 0.035, z, 0, 0, 0, 0.018).box(color, w, hgt, d, 0, hgt / 2, z, 0, 0, 0, 0.03);
    [-1, 1].forEach((s) => q.box(lite(color, 0.55), 0.05, hgt - 0.07, 0.05, s * (w / 2 - 0.018), hgt / 2 + 0.03, z + d / 2 - 0.018).box(lite(color, 0.55), 0.05, hgt - 0.07, 0.05, s * (w / 2 - 0.018), hgt / 2 + 0.03, z - d / 2 + 0.018));
    q.box(K.blend(K.rgb(DECK), K.rgb(color), 0.28), w - 0.05, 0.02, d - 0.05, 0, hgt + 0.006, z);
    const rim = deep(color, 0.86), cap = lite(color, 0.4), y = hgt + 0.02;
    [-1, 1].forEach((s) => { q.box(rim, w + 0.03, 0.085, 0.05, 0, y, z + s * (d / 2 - 0.01)).box(rim, 0.05, 0.085, d - 0.05, s * (w / 2 - 0.01), y, z).box(cap, w + 0.055, 0.022, 0.07, 0, y + 0.052, z + s * (d / 2 - 0.01)).box(cap, 0.07, 0.022, d - 0.06, s * (w / 2 - 0.01), y + 0.052, z); });
    return q;
  };
  /* A striped awning with a scalloped edge. It hangs from (y, z) and slopes down toward the front. */
  const canopy = (q, color, y, z, wide, deepBy) => { const n = 8, w = wide / n; for (let i = 0; i < n; i++) { const c = i % 2 ? TRIM : color, x = -wide / 2 + w * (i + 0.5); q.box(c, w, 0.022, deepBy, x, y, z, 0, 0.45).put(K.bit(), c, x, y - deepBy * 0.235, z + deepBy * 0.44, 0, 0, 0, w * 0.5, 0.034, 0.012); } return q; };
  /* A potted plant or a round shrub, a small box on a roof with a fan in it, and flowers in a row */
  const leafy = () => made.leafy || (made.leafy = K.bush(4, "#3E7F41", "#9ED067").geo());
  const shrub = (q, x, y, z, k, turn) => q.put(leafy(), null, x, y, z, turn || 0, 0, 0, k);
  const fan = (q, x, y, z, w) => q.box("#C9D2D8", w, 0.1, w * 0.8, x, y + 0.05, z, 0, 0, 0, 0.018).put(K.turn([[0, 0.012], [0.4, 0.012], [0.42, 0], [0.42, -0.02]], 14), "#5C6A75", x, y + 0.102, z, 0, 0, 0, w * 0.8).box("#C9D2D8", w * 0.6, 0.014, 0.018, x, y + 0.116, z, 0.6).box("#C9D2D8", w * 0.6, 0.014, 0.018, x, y + 0.116, z, 0.6 + HALF);
  const blooms = (q, x, y, z, wide, n, cols) => { for (let i = 0; i < n; i++) { const a = x + (i - (n - 1) / 2) * wide / n; q.put(K.bit(), i % 2 ? "#6FA94D" : "#5B9645", a, y, z, 0, 0, 0, wide / n * 0.62, 0.035, 0.035).put(K.bit(), cols[i % cols.length], a + 0.01, y + 0.03, z + 0.012, 0, 0, 0, 0.022); } return q; };
  /* The kit's shingles are as thick as a farmhouse needs. These roofs are smaller, so they are built big and shrunk. */
  const SMALL = 0.22;
  /* A pointed roof with rows of rounded shingles, ridge along the way it is turned. w is the ridge's length, run is half its width. */
  const gable = (q, x, y, z, ry, w, run, rise, rows, per, cols) => { [0, Math.PI].forEach((turn) => q.at(x, y, z, ry + turn, SMALL, () => {
    const slope = Math.atan2(rise, run), len = (Math.hypot(rise, run) + 0.045) / SMALL, W = w / SMALL;
    q.box(deep(cols[0], 0.72), W - 0.06, 0.1, len, 0, -Math.sin(slope) * len / 2 - 0.035, Math.cos(slope) * len / 2, 0, slope);
    K.shingles(q, W, len, slope, rows, per, cols, 5 + turn, 0, 0.01, 0);
  })); return q; };
  const ROOFRED = ["#D2503F", "#C4453A", "#DD6048", "#B93E38"];
  /* The pictures on the shop signs: pizza, book, bone, flowers. Each stands in a circle about 0.2 across. */
  const SIGN = [
    (q) => { q.put(K.turn([[0, 0.012], [0.085, 0.012], [0.1, 0.018], [0.105, 0], [0.09, -0.012]], 18), "#D99A4A", 0, 0, 0, 0, HALF).put(K.turn([[0, 0.02], [0.084, 0.018], [0.086, 0]], 18), "#FFD257", 0, 0, 0, 0, HALF); [[-0.035, 0.035], [0.042, 0.02], [-0.015, -0.042], [0.03, -0.045]].forEach(([x, y]) => q.put(K.bit(), "#D8432F", x, y, 0.02, 0, 0, 0, 0.02, 0.02, 0.008)); },
    (q) => { [-1, 1].forEach((s) => { q.box("#2B4F8F", 0.105, 0.16, 0.014, s * 0.052, 0, 0, s * -0.25).box("#FFFDF3", 0.095, 0.145, 0.02, s * 0.05, 0.002, 0.01, s * -0.25); [0.04, 0.01, -0.02].forEach((y) => q.box("#9BB0CC", 0.06, 0.01, 0.01, s * 0.05, y, 0.022, s * -0.25)); }); },
    (q) => { q.box("#FFFDF3", 0.14, 0.05, 0.03, 0, 0, 0.005, 0, 0, 0.5); [[-0.08, -0.018], [-0.05, -0.066], [0.08, 0.018], [0.05, 0.066]].forEach(([x, y]) => q.put(K.bit(), "#FFFDF3", x, y, 0.005, 0, 0, 0, 0.034, 0.034, 0.02)); },
    (q) => { [[-0.062, -0.01, "#FFFDF3"], [0.004, 0.034, "#FFD84D"], [0.066, -0.01, "#FFFDF3"]].forEach(([x, y, c]) => { q.box("#3F7F43", 0.014, 0.1, 0.012, x * 0.7, y - 0.06, -0.004, 0, 0, -x * 3); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; q.put(K.bit(), c, x + Math.cos(a) * 0.026, y + Math.sin(a) * 0.026, 0.006, 0, 0, 0, 0.017, 0.017, 0.008); } q.put(K.bit(), "#E5484D", x, y, 0.012, 0, 0, 0, 0.015, 0.015, 0.01); }); }
  ];

  /* ---------- The pieces, each drawn for a square 1 wide with its middle on the ground at (0, 0, 0) ----------
     The front of a piece faces +z, toward the camera. The reference viewer shows every one (KIT.botRef). */
  const PIECE = {
    /* The four buildings a bot cannot drive through. They stay low so the square behind is never hidden. Each has a
       different color, front, and roof, so a student can tell them apart from above. */
    office: (b) => put(b, "office", (q) => {
      block(q, TOWN[0], 0.58);
      [0.43, 0.2].forEach((y, r) => [-0.24, 0, 0.24].forEach((x) => { if (r && !x) return; win(q, x, y, 0.352, 0, 0.13, 0.12); }));
      [-1, 1].forEach((s) => [0.43, 0.2].forEach((y) => [-0.17, 0.13].forEach((z) => win(q, s * 0.382, y, z, s * HALF, 0.15, 0.12))));
      q.box(lite(TOWN[0], 0.5), 0.77, 0.026, 0.035, 0, 0.315, 0.352);
      door(q, 0, 0.352, 0.15, 0.2, "#3E5578"); q.box("#3E5578", 0.26, 0.026, 0.12, 0, 0.268, 0.4, 0, 0.12);
      fan(q, -0.17, 0.6, -0.12, 0.2); q.box("#C9D2D8", 0.05, 0.05, 0.26, -0.17, 0.63, 0.12);
      /* A skylight and a mast */
      q.box("#B9C3D6", 0.22, 0.05, 0.18, 0.15, 0.62, 0.12, 0, 0, 0, 0.01).box("#BDE4F2", 0.19, 0.02, 0.15, 0.15, 0.645, 0.12, 0, 0.12);
      q.put(K.tube([[0.22, 0.6, -0.2], [0.22, 0.88, -0.2]], 0.012, 6), "#7E8A93").box("#7E8A93", 0.12, 0.012, 0.012, 0.22, 0.8, -0.2).box("#7E8A93", 0.08, 0.012, 0.012, 0.22, 0.74, -0.2).put(K.bit(), C.red, 0.22, 0.9, -0.2, 0, 0, 0, 0.03);
    }),
    flats: (b) => put(b, "flats", (q) => {
      block(q, TOWN[1], 0.54);
      [-0.24, 0, 0.24].forEach((x, i) => {
        win(q, x, 0.4, 0.352, 0, 0.13, 0.13);
        /* A balcony with a rail and flowers */
        q.box(TRIM, 0.2, 0.025, 0.09, x, 0.285, 0.39).box("#7C5A48", 0.2, 0.012, 0.012, x, 0.345, 0.43); [-0.09, -0.045, 0, 0.045, 0.09].forEach((d) => q.box("#7C5A48", 0.01, 0.055, 0.01, x + d, 0.32, 0.43));
        blooms(q, x, 0.315, 0.405, 0.15, 4, i % 2 ? [C.yellow, TRIM] : ["#E0567A", TRIM]);
        if (i !== 1) win(q, x, 0.15, 0.352, 0, 0.13, 0.12);
      });
      door(q, 0, 0.352, 0.14, 0.19, "#7A4A32");
      [-1, 1].forEach((s) => [0.4, 0.17].forEach((y) => [-0.17, 0.13].forEach((z) => win(q, s * 0.382, y, z, s * HALF, 0.14, 0.12))));
      /* A water tank on legs, and a roof garden */
      [[-0.07, -0.07], [0.07, -0.07], [0.07, 0.07], [-0.07, 0.07]].forEach(([x, z]) => q.box("#6B4A36", 0.022, 0.1, 0.022, 0.19 + x, 0.6, -0.16 + z));
      q.put(K.turn([[0, 0.17], [0.105, 0.17], [0.112, 0.15], [0.112, 0.02], [0.1, 0], [0, 0]], 14, (u) => K.times(K.rgb("#B9834F"), Math.floor(u * 14) % 2 ? 1 : 0.86)), null, 0.19, 0.64, -0.16);
      q.at(0.19, 0.805, -0.16, 0, SMALL, () => K.cone(q, 0.6, 0.4, 3, 9, "#6B4F40", "#A07D63", 0, 0, 0));
      q.box("#A56B45", 0.32, 0.055, 0.16, -0.16, 0.575, 0.16, 0, 0, 0, 0.018); [-0.26, -0.16, -0.06].forEach((x, i) => shrub(q, x, 0.6, 0.16, 0.13, i + 1));
      q.box("#8FB36B", 0.2, 0.014, 0.24, -0.2, 0.565, -0.15).box("#E9D7B0", 0.13, 0.03, 0.05, -0.2, 0.585, -0.16);
    }),
    cafe: (b) => put(b, "cafe", (q) => {
      block(q, TOWN[2], 0.44);
      win(q, -0.14, 0.18, 0.352, 0, 0.34, 0.17, "#8A5A34"); door(q, 0.23, 0.352, 0.14, 0.23, "#8A5A34");
      canopy(q, "#2F8F92", 0.355, 0.415, 0.74, 0.17);
      [-1, 1].forEach((s) => [-0.17, 0.13].forEach((z) => win(q, s * 0.382, 0.22, z, s * HALF, 0.15, 0.15)));
      /* The roof terrace: wood boards, a sun umbrella, two tables with stools, and a chimney */
      for (let i = 0; i < 6; i++) q.box(i % 2 ? "#C79763" : "#BC8A56", 0.6, 0.016, 0.092, -0.02, 0.462, -0.24 + i * 0.096);
      q.put(K.tube([[-0.16, 0.46, 0], [-0.16, 0.76, 0]], 0.011, 6), "#F2E7D2");
      q.put(K.surf(16, 3, (u, v) => { const a = u * Math.PI * 2, r = [0, 0.1, 0.19, 0.2][Math.round(v * 3)] * (1 - 0.05 * Math.pow(Math.abs(Math.sin(a * 4)), 2)); return [Math.cos(a) * r, [0.1, 0.075, 0.015, 0][Math.round(v * 3)], -Math.sin(a) * r]; }, true, (u) => (Math.floor(u * 8 + 0.01) % 2 ? K.rgb("#FFF6E6") : K.rgb("#E0533F"))), null, -0.16, 0.7, 0);
      [[-0.16, 0], [0.13, 0.13]].forEach(([x, z], i) => { q.put(K.turn([[0, 0.012], [0.07, 0.012], [0.072, 0], [0.012, -0.006], [0.012, -0.075]], 12), "#FFF6E6", x, 0.55, z); [-1, 1].forEach((s) => q.put(K.turn([[0, 0.045], [0.032, 0.045], [0.034, 0.03], [0.026, 0]], 9), i ? "#E8A33C" : "#2F8F92", x + s * 0.11, 0.465, z + 0.03)); });
      q.box("#B9603F", 0.11, 0.17, 0.11, 0.24, 0.53, -0.21, 0, 0, 0, 0.018).box("#8A4630", 0.135, 0.03, 0.135, 0.24, 0.62, -0.21).box("#4A3A34", 0.07, 0.02, 0.07, 0.24, 0.63, -0.21);
    }),
    studio: (b) => put(b, "studio", (q) => {
      block(q, TOWN[3], 0.54);
      [-0.24, 0, 0.24].forEach((x) => win(q, x, 0.41, 0.352, 0, 0.14, 0.12));
      /* A shop front with screens in it: this is where games are made */
      q.box("#33406A", 0.42, 0.21, 0.03, 0.12, 0.135, 0.355).box("#8FE3D0", 0.17, 0.12, 0.02, 0.02, 0.14, 0.366).box("#F7C948", 0.17, 0.12, 0.02, 0.22, 0.14, 0.366); [[-0.02, 0.14], [0.02, 0.165], [0.06, 0.14]].forEach(([x, y]) => q.box("#33406A", 0.025, 0.025, 0.012, x, y, 0.372)); q.box("#33406A", 0.07, 0.025, 0.012, 0.22, 0.14, 0.372).box("#33406A", 0.025, 0.07, 0.012, 0.22, 0.14, 0.372);
      q.box("#F7C948", 0.46, 0.028, 0.05, 0.12, 0.265, 0.365); door(q, -0.24, 0.352, 0.13, 0.2, "#356B5B");
      [-1, 1].forEach((s) => [0.41, 0.18].forEach((y) => [-0.17, 0.13].forEach((z) => win(q, s * 0.382, y, z, s * HALF, 0.14, 0.12))));
      /* Two sun panels and a dish that listens for signals */
      [-0.2, 0.0].forEach((x) => q.at(x, 0.6, 0.13, 0, 1, () => { q.box("#E6EBF0", 0.18, 0.018, 0.23, 0, 0.035, 0, 0, 0.42).box("#2F4C8C", 0.16, 0.02, 0.21, 0, 0.041, 0.002, 0, 0.42).box("#7F9FD6", 0.008, 0.021, 0.21, 0, 0.0425, 0.002, 0, 0.42).box("#7F9FD6", 0.16, 0.021, 0.008, 0, 0.0425, 0.002, 0, 0.42).box("#9AA6B0", 0.02, 0.09, 0.02, 0, 0, -0.07); }));
      q.put(K.tube([[0.2, 0.54, -0.14], [0.2, 0.69, -0.14]], 0.018, 7), "#8795A0").put(K.turn([[0.15, 0.06], [0.11, 0.02], [0.05, 0], [0, -0.004], [0.05, -0.014], [0.12, 0.008], [0.156, 0.052]], 18), "#FFFDF7", 0.2, 0.71, -0.12, -0.35, 0.75).put(K.tube([[0.2, 0.71, -0.12], [0.165, 0.79, -0.03]], 0.008, 5), "#8795A0").put(K.bit(), C.red, 0.165, 0.795, -0.028, 0, 0, 0, 0.022);
      fan(q, -0.2, 0.555, -0.18, 0.17);
    }),
    /* The shop the bot starts from. It stands at the back of its square, so the bot parks in front of it. */
    shop(b, kind) {
      const n = (kind || 0) % 4, tint = [C.red, C.blue, C.orange, C.pink][n];
      return put(b, "shop" + n, (q) => {
        block(q, "#F6E6C8", 0.46, 0.84, 0.28, -0.32);
        q.box(tint, 0.85, 0.07, 0.03, 0, 0.43, -0.178);
        win(q, -0.19, 0.185, -0.178, 0, 0.32, 0.17, tint); door(q, 0.18, -0.178, 0.15, 0.24, n === 1 ? "#8A5A34" : "#3E5578");
        [-1, 1].forEach((s) => win(q, s * 0.422, 0.25, -0.32, s * HALF, 0.12, 0.14));
        canopy(q, tint, 0.36, -0.105, 0.82, 0.16);
        /* The sign on the roof says what kind of shop it is, with a picture and no words */
        [-0.13, 0.13].forEach((x) => q.box("#7E8A93", 0.02, 0.14, 0.02, x, 0.53, -0.37));
        q.at(0, 0.68, -0.33, 0, 1, () => q.under(new T.Matrix4().makeRotationX(-0.3), () => { q.box(TRIM, 0.42, 0.27, 0.035, 0, 0, 0, 0, 0, 0, 0.016).box(tint, 0.37, 0.225, 0.03, 0, 0, 0.014, 0, 0, 0, 0.01); q.at(0, 0, 0.034, 0, 1.02, () => SIGN[n](q)); }));
        /* Packages waiting by the door, and a small board on the walk */
        [[0.35, 0.055, -0.09, 0.11, 0.2], [0.36, 0.15, -0.1, 0.08, -0.3]].forEach(([x, y, z, k, r]) => q.box("#CFA063", k, k, k, x, y, z, r, 0, 0, 0.012).box("#8A5A2B", k * 1.02, k * 0.18, k * 1.02, x, y, z, r).box("#8A5A2B", k * 0.18, k * 1.02, k * 1.02, x, y, z, r));
        q.at(-0.36, 0.1, -0.08, 0.3, 1, () => q.box("#A87545", 0.12, 0.19, 0.02, 0, 0, 0, 0, -0.18).box("#2F3A4A", 0.09, 0.13, 0.02, 0, 0.01, 0.006, 0, -0.18).box("#FFFDF3", 0.05, 0.012, 0.02, 0, 0.035, 0.0065, 0, -0.18).box("#FFD84D", 0.035, 0.012, 0.02, 0, 0.005, 0.0065, 0, -0.18));
      });
    },
    /* A house that gets a delivery: at the back of its square, with the yellow flag the order talks about. It has a
       pointed roof, a door, and a round window on three sides, so it reads as a house whichever way it is turned. */
    house: (b) => put(b, "house", (q) => {
      const x0 = -0.06, z0 = -0.29, W = 0.6, D = 0.34, H = 0.3;
      q.box(STONE, W + 0.03, 0.06, D + 0.03, x0, 0.03, z0, 0, 0, 0, 0.016); for (let i = 0; i < 5; i++) q.box(i % 2 ? "#FBEBCF" : "#FFF3DC", W, 0.056, D, x0, 0.075 + i * 0.05, z0, 0, 0, 0, 0.018);
      /* The gables: one faces the front, and a lower one runs across it */
      const tri = (w, hgt, d, x, y, z, ry) => q.put(prism(), "#FFF3DC", x, y, z, ry, 0, 0, d, hgt / 0.75, w / 0.866);
      tri(0.38, 0.27, D + 0.05, x0, H + 0.09, z0 + 0.02, HALF); tri(0.34, 0.2, W + 0.02, x0, H + 0.067, z0, 0);
      gable(q, x0, H + 0.255, z0, 0, W + 0.1, 0.19, 0.2, 4, 9, ROOFRED);
      gable(q, x0, H + 0.33, z0 + 0.03, HALF, D + 0.13, 0.21, 0.28, 4, 6, ROOFRED);
      q.box("#F6D9A8", 0.02, 0.02, D + 0.13, x0, H + 0.355, z0 + 0.03);
      const round = (x, y, z, ry) => q.at(x, y, z, ry, 1, () => q.put(K.turn([[0, 0.012], [0.055, 0.012], [0.058, 0], [0.058, -0.01]], 14), TRIM, 0, 0, 0, 0, HALF).put(K.turn([[0, 0.02], [0.038, 0.02], [0.04, 0]], 12), PANE, 0, 0, 0, 0, HALF));
      door(q, x0, z0 + D / 2 + 0.004, 0.11, 0.19, "#2E8C8A"); round(x0, H + 0.13, z0 + D / 2 + 0.05, 0);
      [-0.2, 0.2].forEach((x) => { win(q, x0 + x, 0.19, z0 + D / 2 + 0.002, 0, 0.09, 0.1); [-1, 1].forEach((s) => q.box("#2E8C8A", 0.024, 0.115, 0.014, x0 + x + s * 0.075, 0.19, z0 + D / 2 + 0.006)); });
      [-1, 1].forEach((s) => { const x = x0 + s * W / 2; q.at(x + s * 0.002, 0, z0, s * HALF, 1, () => { q.box(TRIM, 0.13, 0.19, 0.02, 0, 0.115, 0).box("#2E8C8A", 0.1, 0.17, 0.022, 0, 0.105, 0.005).put(K.bit(), C.gold, 0.03, 0.1, 0.018, 0, 0, 0, 0.009); }); round(x + s * 0.012, H + 0.1, z0, s * HALF); q.box(STONE, 0.1, 0.022, 0.14, x + s * 0.06, 0.011, z0); });
      q.box("#B9603F", 0.075, 0.22, 0.075, -0.27, 0.52, -0.37, 0, 0, 0, 0.018).box("#8A4630", 0.1, 0.026, 0.1, -0.27, 0.63, -0.37);
      q.box(STONE, 0.16, 0.022, 0.13, x0, 0.011, -0.055);
      /* The flag: a tall pole and a yellow flag that ripples. It flies out over the front corner of the yard, clear of the
         roof, so it shows from the front and from the side, whichever way the house is turned. */
      const flagAt = (u, v, back) => { const out = u * 0.31, r = back + Math.sin(u * 6.5) * 0.018, c = Math.SQRT1_2; return [0.375 + (out - r) * c, 0.825 - v * 0.2 - Math.sin(u * 5) * 0.008, -0.215 + (out + r) * c]; };
      q.put(K.tube([[0.37, 0, -0.22], [0.37, 0.85, -0.22]], 0.014, 7), "#EEF2F4").put(K.bit(), C.gold, 0.37, 0.865, -0.22, 0, 0, 0, 0.026).put(K.surf(8, 2, (u, v) => flagAt(u, v, 0)), C.yellow).put(K.surf(8, 2, (u, v) => flagAt(1 - u, v, -0.002)), C.gold);
      shrub(q, -0.42, 0, -0.2, 0.2, 1); shrub(q, 0.41, 0, -0.07, 0.15, 3); blooms(q, 0.15, 0.03, -0.09, 0.16, 4, ["#F58BA4", TRIM]);
    }),
    /* A charging pad the bot drives over */
    pad: (b) => put(b, "pad", (q) => {
      q.put(K.turn([[0, 0.05], [0.24, 0.05], [0.25, 0.056], [0.29, 0.056], [0.3, 0.046], [0.335, 0.03], [0.35, 0]], 30, (u, v) => { const j = Math.round(v * 6); return K.rgb(j < 2 ? "#1B2A4E" : j < 5 ? "#6FF0CC" : "#4A5570"); }), null);
      const bolt = new T.Shape(); [[0.035, 0.17], [-0.105, -0.025], [-0.01, -0.025], [-0.04, -0.17], [0.105, 0.03], [0.012, 0.03], [0.075, 0.17]].forEach(([x, y], i) => (i ? bolt.lineTo(x, y) : bolt.moveTo(x, y)));
      q.put(new T.ShapeGeometry(bolt), C.yellow, 0, 0.058, 0, 0, -HALF);
      /* The charger beside it, with a cable */
      q.box("#5C6A75", 0.17, 0.03, 0.15, -0.37, 0.015, -0.36, 0, 0, 0, 0.012).box("#E9EEF1", 0.12, 0.33, 0.1, -0.37, 0.19, -0.36, 0, 0, 0, 0.03).box(C.yellow, 0.135, 0.07, 0.115, -0.37, 0.36, -0.36, 0, 0, 0, 0.025).box("#1B2A4E", 0.075, 0.08, 0.02, -0.37, 0.26, -0.312).box("#6FF0CC", 0.05, 0.022, 0.012, -0.37, 0.265, -0.302);
      q.put(K.tube([[-0.31, 0.2, -0.36], [-0.25, 0.12, -0.33], [-0.27, 0.03, -0.27], [-0.22, 0.03, -0.21]], 0.012, 6), "#33406A");
    }),
    /* The delivery bot's body. look: one of six colors. face: eyes, heart, or visor. */
    botBody(b, look, face) {
      const col = LOOKS[look || 0] || LOOKS[0], kind = face === "heart" || face === "visor" ? face : "eyes";
      return put(b, "bot" + LOOKS.indexOf(col) + kind, (q) => {
        const wheel = K.turn([[0, 0.032], [0.028, 0.032], [0.032, 0.022], [0.052, 0.03], [0.066, 0.02], [0.066, -0.02], [0.05, -0.03], [0, -0.03]], 14, (u, v) => K.rgb(v < 0.3 ? "#C9D2D8" : "#39424F"));
        [-1, 1].forEach((s) => [-0.105, 0.105].forEach((z) => q.put(wheel, null, s * 0.185, 0.066, z, 0, 0, -s * HALF)));
        q.box(col, 0.36, 0.25, 0.31, 0, 0.21, 0, 0, 0, 0, 0.075).box(deep(col, 0.74), 0.33, 0.06, 0.29, 0, 0.09, 0, 0, 0, 0, 0.028);
        /* The lid's seam, two side vents, and the face screen */
        q.box(deep(col, 0.84), 0.364, 0.014, 0.314, 0, 0.275, 0); [-1, 1].forEach((s) => [0.2, 0.235].forEach((y) => q.box(deep(col, 0.6), 0.012, 0.012, 0.12, s * 0.177, y, -0.02)));
        q.box("#EAF0F5", 0.3, 0.165, 0.04, 0, 0.222, 0.145, 0, 0, 0, 0.019).box(C.night, 0.265, 0.13, 0.04, 0, 0.222, 0.152, 0, 0, 0, 0.019);
        const pix = (c, w, hgt, x, y) => q.box(c, w, hgt, 0.012, x, y, 0.174);
        if (kind === "heart") [-0.065, 0.065].forEach((x) => { [-0.016, 0.016].forEach((a) => q.put(K.bit(), "#FF7AA2", x + a, 0.24, 0.172, 0, 0, 0, 0.021, 0.021, 0.008)); q.box("#FF7AA2", 0.044, 0.044, 0.014, x, 0.222, 0.172, 0, 0, Math.PI / 4); });
        else if (kind === "visor") { pix(C.mint, 0.21, 0.05, 0, 0.228); pix("#FFFFFF", 0.06, 0.05, -0.06, 0.228); q.box("#FFFFFF", 0.014, 0.05, 0.013, 0.0, 0.228, 0.174); }
        else { [-0.06, 0.06].forEach((x) => q.put(K.bit(), C.mint, x, 0.236, 0.17, 0, 0, 0, 0.029, 0.032, 0.01).put(K.bit(), "#FFFFFF", x - 0.008, 0.247, 0.178, 0, 0, 0, 0.009)); q.put(K.tube([[-0.03, 0.193, 0.173], [0, 0.184, 0.174], [0.03, 0.193, 0.173]], 0.006, 5), C.mint); }
        /* A tray on the back for packages, a bumper, and two tail lights */
        q.box("#C9D2D8", 0.34, 0.025, 0.17, 0, 0.17, -0.225).box("#8A97A3", 0.34, 0.065, 0.02, 0, 0.195, -0.305); [-1, 1].forEach((s) => q.box("#8A97A3", 0.02, 0.065, 0.16, s * 0.165, 0.195, -0.225).put(K.bit(), C.red, s * 0.14, 0.27, -0.155, 0, 0, 0, 0.018, 0.018, 0.01));
        q.box("#39424F", 0.31, 0.05, 0.05, 0, 0.085, 0.162, 0, 0, 0, 0.02); [-1, 1].forEach((s) => q.put(K.bit(), "#FFF1B8", s * 0.125, 0.135, 0.152, 0, 0, 0, 0.018, 0.018, 0.01));
      });
    },
    /* What sits on the bot's head: antenna, prop (a propeller), or crown. Drawn with its foot at (0, 0, 0). */
    botTop: (b, top) => put(b, "top" + (top === "prop" || top === "crown" ? top : ""), (q) => {
      if (top === "prop") { q.put(K.turn([[0, 0.02], [0.05, 0.012], [0.055, 0]], 12), "#39424F").put(K.tube([[0, 0, 0], [0, 0.1, 0]], 0.014, 7), "#39424F"); for (let i = 0; i < 4; i++) q.at(0, 0.108, 0, i * HALF, 1, () => q.put(K.bit(), i % 2 ? "#FFD23F" : "#EEF3FF", 0.085, 0, 0, 0, 0.25, 0, 0.075, 0.009, 0.034)); q.put(K.bit(), C.red, 0, 0.115, 0, 0, 0, 0, 0.026, 0.022, 0.026); }
      else if (top === "crown") { q.put(K.turn([[0.09, 0.05], [0.115, 0.055], [0.12, 0.03], [0.122, 0.004], [0.1, 0]], 20), C.yellow); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, x = Math.sin(a) * 0.105, z = Math.cos(a) * 0.105; q.put(K.turn([[0.004, 0.09], [0.02, 0.045], [0.036, 0]], 8), C.yellow, x, 0.045, z).put(K.bit(), "#FFF1B8", x, 0.138, z, 0, 0, 0, 0.014).put(K.bit(), i % 2 ? "#4FA3E0" : C.red, x * 1.14, 0.03, z * 1.14, 0, 0, 0, 0.014); } }
      else q.put(K.turn([[0, 0.022], [0.04, 0.016], [0.045, 0]], 12), "#39424F").put(K.tube([[0, 0, 0], [0, 0.14, 0]], 0.012, 7), "#39424F").put(K.sphere(14, 9), C.yellow, 0, 0.165, 0, 0, 0, 0, 0.09).put(K.bit(), "#FFF6D0", -0.018, 0.187, 0.024, 0, 0, 0, 0.012);
    }),
    /* A package, 1 wide (the scene sizes it) */
    box: (b) => put(b, "parcel", (q) => q.box("#D3A568", 1, 1, 1, 0, 0.5, 0, 0, 0, 0, 0.07).box("#8A5A2B", 1.015, 1.015, 0.16, 0, 0.5, 0, 0, 0, 0, 0.07).box("#FFFDF3", 0.36, 0.02, 0.26, 0.26, 1.0, 0.28).box("#8A97A3", 0.24, 0.024, 0.04, 0.26, 1.002, 0.25)),
    /* The arrow that bounces over the house waiting for its package. Its point is at (0, 0, 0). It is flat and leans back
       to face the camera, because a round one looks like a bell from above. */
    arrow: (b) => put(b, "arrow", (q) => q.under(new T.Matrix4().makeRotationX(-0.95), () => [["#8A5608", 0.06, 0.035, -0.02], [C.yellow, 0.075, 0, 0]].forEach(([col, thick, e, z]) => {
      const hgt = 0.17 + e * 1.6, wide = 0.27 + e * 1.8;
      q.put(prism(), col, 0, hgt * 2 / 3 - e, z, HALF, Math.PI, 0, thick, hgt / 0.75, wide / 0.866).box(col, 0.1 + e, 0.16 + e, thick, 0, 0.23, z, 0, 0, 0, 0.018);
    }))),
    /* ----- The street around the squares ----- */
    car(b, n) {
      const i = (n || 0) % 4, col = ["#DB5A54", "#4F83BF", "#EFC04A", "#3F9A98"][i];
      return put(b, "car" + i, (q) => {
        const tire = K.turn([[0, 0.02], [0.022, 0.02], [0.026, 0.012], [0.05, 0.02], [0.06, 0.01], [0.06, -0.02]], 12, (u, v) => K.rgb(v < 0.3 ? "#D5DCE1" : "#39424F"));
        [-1, 1].forEach((s) => [-0.16, 0.16].forEach((x) => q.put(tire, null, x, 0.06, s * 0.125, 0, s * HALF)));
        q.box(col, 0.54, 0.13, 0.28, 0, 0.13, 0, 0, 0, 0, 0.05).box(col, 0.28, 0.12, 0.25, -0.03, 0.23, 0, 0, 0, 0, 0.05);
        q.box("#A9DCEB", 0.285, 0.062, 0.2, -0.03, 0.235, 0).box("#A9DCEB", 0.2, 0.062, 0.256, -0.03, 0.235, 0).box(col, 0.022, 0.07, 0.258, -0.03, 0.235, 0);
        q.box("#E9EEF1", 0.03, 0.035, 0.24, 0.262, 0.09, 0, 0, 0, 0, 0.01).box("#E9EEF1", 0.03, 0.035, 0.24, -0.262, 0.09, 0, 0, 0, 0, 0.01);
        [-1, 1].forEach((s) => q.put(K.bit(), "#FFF4C8", 0.262, 0.14, s * 0.09, 0, 0, 0, 0.014, 0.024, 0.028).put(K.bit(), C.red, -0.262, 0.14, s * 0.095, 0, 0, 0, 0.012, 0.02, 0.024));
      });
    },
    drone: (b) => put(b, "drone", (q) => {
      q.put(K.sphere(16, 10), "#FBFDFF", 0, 0, 0, 0, 0, 0, 0.21, 0.11, 0.21).put(K.bit(), "#1B2A4E", 0, 0.004, 0.085, 0, 0, 0, 0.04, 0.025, 0.02).put(K.bit(), C.mint, 0, 0.006, 0.1, 0, 0, 0, 0.016);
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, z]) => q.put(K.tube([[x * 0.05, 0.01, z * 0.05], [x * 0.17, 0.035, z * 0.17]], 0.012, 6), "#39424F").put(K.turn([[0.088, 0.008], [0.092, 0], [0.088, -0.008], [0.082, 0]], 16), "#39424F", x * 0.17, 0.055, z * 0.17).put(K.bit(), "#C9D8E4", x * 0.17, 0.055, z * 0.17, 0.5, 0, 0, 0.08, 0.005, 0.014));
      q.put(K.tube([[0, -0.04, 0], [0, -0.11, 0]], 0.007, 5), "#39424F").box("#D3A568", 0.12, 0.11, 0.12, 0, -0.17, 0, 0.3, 0, 0, 0.014).box("#8A5A2B", 0.122, 0.112, 0.022, 0, -0.17, 0, 0.3);
    }),
    bird: (b) => put(b, "bird", (q) => q.put(K.sphere(10, 7), "#FFFFFF", 0, 0, 0, 0, 0, 0, 0.08, 0.065, 0.17).put(K.sphere(8, 6), "#FFFFFF", 0, 0.022, 0.085, 0, 0, 0, 0.06).put(K.turn([[0, 0.02], [0.012, -0.02]], 6), C.orange, 0, 0.02, 0.125, 0, HALF)),
    wing: (b) => put(b, "wing", (q) => q.put(K.bit(), "#D8E0E6", 0.085, 0, 0, 0, 0, 0, 0.085, 0.008, 0.04)),
    /* The signal tower: Signal Squad sends messages, and this is where they go out */
    tower: (b) => put(b, "tower", (q) => {
      const legs = [[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]], top = 1.25, bar = (a, c, r, col) => q.put(K.tube([a, c], r, 6), col), y = (u) => 0.05 + u * (top - 0.05), RW = ["#E4574F", "#FFF6E6"];
      q.box(STONE, 0.6, 0.06, 0.6, 0, 0.03, 0, 0, 0, 0, 0.02);
      legs.forEach(([x, z], i) => {
        const m = legs[(i + 1) % 4], at = (u) => 1 - u * 0.8;
        q.box("#A79B90", 0.09, 0.07, 0.09, x, 0.08, z, 0, 0, 0, 0.018);
        for (let s = 0; s < 5; s++) bar([x * at(s / 5), y(s / 5), z * at(s / 5)], [x * at((s + 1) / 5), y((s + 1) / 5), z * at((s + 1) / 5)], 0.02, RW[s % 2]);
        [0.2, 0.4, 0.6, 0.8].forEach((u) => { bar([x * at(u), y(u), z * at(u)], [m[0] * at(u), y(u), m[1] * at(u)], 0.011, "#C9D2D8"); bar([x * at(u - 0.2), y(u - 0.2), z * at(u - 0.2)], [m[0] * at(u), y(u), m[1] * at(u)], 0.009, "#AEB9C1"); });
      });
      q.box("#C9D2D8", 0.16, 0.03, 0.16, 0, top, 0).put(K.tube([[0, top, 0], [0, top + 0.27, 0]], 0.018, 7), "#8A97A3").put(K.sphere(14, 9), C.yellow, 0, top + 0.31, 0, 0, 0, 0, 0.13);
      [[0.11, top - 0.2, 0.08, 0.6, 0.12], [-0.11, top - 0.44, 0.1, -0.7, 0.1]].forEach(([x, yy, z, ry, k]) => q.put(K.turn([[1, 0.3], [0.7, 0.12], [0, 0], [0.75, 0.06], [1.04, 0.26]], 14), "#FFFDF7", x, yy, z, ry, 1.1, 0, k));
    }),
    /* n picks the kind: 0 is a round green oak, 1 a lighter one, 2 a crape myrtle in bloom */
    tree: (b, n) => put(b, "tree" + (n || 0), (q) => { const i = n || 0; q.put(K.oak([7, 12, 3][i], ["#2F6B3A", "#40793A", "#B4567A"][i], ["#84BC56", "#A3CC62", "#EDA6BC"][i]).geo(), null, 0, 0, 0, i, 0, 0, [0.86, 0.78, 0.7][i]); }),
    bush: (b, n) => put(b, "bush" + (n || 0), (q) => { q.put(K.bush(4 + (n || 0), "#3E7F41", "#9ED067").geo(), null, 0, 0, 0, 0, 0, 0, 0.62); if (n) [[0.1, 0.17, 0.12], [-0.1, 0.19, 0.08], [0.02, 0.22, -0.02], [-0.16, 0.12, 0.12], [0.17, 0.13, 0.02]].forEach(([x, y, z], i) => q.put(K.bit(), ["#FFF1F4", "#F58BA4"][i % 2], x, y, z, 0, 0, 0, 0.026)); }),
    lamp: (b) => put(b, "lamp", (q) => q.put(K.turn([[0, 0.5], [0.014, 0.5], [0.014, 0.12], [0.03, 0.06], [0.038, 0]], 9), "#43505E").box("#43505E", 0.085, 0.018, 0.085, 0, 0.505, 0).put(K.turn([[0, 0.1], [0.03, 0.1], [0.045, 0.02], [0.036, 0]], 10), "#FFEDB0", 0, 0.51, 0).put(K.turn([[0, 0.045], [0.02, 0.03], [0.062, 0]], 10), "#43505E", 0, 0.605, 0)),
    bench: (b) => put(b, "bench", (q) => { [-0.035, 0.005, 0.045].forEach((z, i) => q.box(i % 2 ? "#C08A5A" : "#B57F50", 0.36, 0.022, 0.034, 0, 0.115, z)); [0.17, 0.215].forEach((y) => q.box("#C08A5A", 0.36, 0.034, 0.02, 0, y, -0.06, 0, -0.15)); [-0.14, 0.14].forEach((x) => q.box("#43505E", 0.024, 0.11, 0.12, x, 0.055, 0).box("#43505E", 0.024, 0.15, 0.02, x, 0.17, -0.072, 0, -0.15)); }),
    planter: (b) => put(b, "planter", (q) => { q.box("#C8734F", 0.32, 0.11, 0.18, 0, 0.06, 0, 0, 0, 0, 0.022).box("#D98A64", 0.345, 0.032, 0.205, 0, 0.115, 0, 0, 0, 0, 0.014).box("#6B4A36", 0.28, 0.02, 0.14, 0, 0.125, 0); [-0.1, 0, 0.1].forEach((x, i) => { shrub(q, x, 0.12, 0, 0.13, i + 1); [[0.02, 0.05], [-0.03, 0.02], [0.03, -0.02]].forEach(([a, c], j) => q.put(K.bit(), ["#F58BA4", "#FFD84D", "#FFFDF3"][(i + j) % 3], x + a, 0.19 + (j % 2) * 0.012, c, 0, 0, 0, 0.022)); }); }),
    mailbox: (b) => put(b, "mailbox", (q) => { [-0.045, 0.045].forEach((x) => [-0.03, 0.03].forEach((z) => q.box("#2F4C77", 0.022, 0.07, 0.022, x, 0.035, z))); q.box("#3F78BE", 0.14, 0.15, 0.115, 0, 0.13, 0, 0, 0, 0, 0.014).put(K.turn([[0, 0.07], [0.05, 0.07], [0.0575, 0.06], [0.0575, -0.06], [0.05, -0.07], [0, -0.07]], 16), "#3F78BE", 0, 0.205, 0, 0, 0, HALF).box("#2F4C77", 0.09, 0.02, 0.02, 0, 0.2, 0.052).box("#FFFDF3", 0.075, 0.05, 0.01, 0, 0.12, 0.056); }),
    /* A town house across the street, behind the squares: softer colors than the city block, so the block stands out */
    row(b, n) {
      const i = (n || 0) % 4, col = ["#C9B7A6", "#B9C4B2", "#D3BFA0", "#B4BBCB"][i], hgt = [0.62, 0.5, 0.68, 0.56][i];
      return put(b, "row" + i, (q) => {
        if (i % 2) { q.box(STONE, 0.92, 0.07, 0.52, 0, 0.035, 0, 0, 0, 0, 0.018).box(col, 0.88, hgt - 0.04, 0.48, 0, hgt / 2, 0, 0, 0, 0, 0.03); q.put(prism(), col, 0, hgt + 0.045, 0, 0, 0, 0, 0.86, 0.267, 0.577); gable(q, 0, hgt + 0.205, 0, 0, 0.98, 0.3, 0.24, 4, 9, i === 1 ? ["#8C7B73", "#99877E", "#80706A"] : ["#7D8797", "#8A94A4", "#737D8D"]); }
        else block(q, col, hgt, 0.88, 0.5, 0);
        const z = i % 2 ? 0.242 : 0.252;
        [-0.28, 0, 0.28].forEach((x) => win(q, x, hgt - 0.16, z, 0, 0.13, 0.14)); [-0.28, 0.28].forEach((x) => win(q, x, 0.2, z, 0, 0.17, 0.15));
        door(q, 0, z, 0.14, 0.22, ["#7A5B4B", "#5F7F6E", "#8A6A54", "#5D6B8A"][i]);
        if (!(i % 2)) { canopy(q, i ? "#A8B79B" : "#B78A78", 0.33, z + 0.06, 0.84, 0.13); fan(q, 0.2, hgt + 0.02, -0.04, 0.18); }
      });
    },
    /* A plain far-off building, for the skyline a tall window shows behind the city */
    block(b, n) { const i = (n || 0) % 4, col = TOWN[i], hgt = 1.1 + (i % 3) * 0.5; return put(b, "far" + i, (q) => { q.box(lite(col, 0.55), 1, hgt, 0.9, 0, hgt / 2, 0, 0, 0, 0, 0.03).box(lite(col, 0.35), 1.05, 0.08, 0.95, 0, hgt, 0).box(DECK, 0.9, 0.02, 0.8, 0, hgt + 0.04, 0).box("#C9D2D8", 0.3, 0.14, 0.24, -0.2, hgt + 0.1, -0.1, 0, 0, 0, 0.018); [-0.28, 0, 0.28].forEach((x) => [0.3, 0.62].forEach((k) => q.box(TRIM, 0.2, hgt * 0.2, 0.02, x, hgt * k, 0.45).box(PANE, 0.16, hgt * 0.16, 0.02, x, hgt * k, 0.457))); }); }
  };
  /* For the reference viewer: the pieces, the colors, and how a building is picked for a square */
  const TOWERS = ["office", "flats", "cafe", "studio"];
  /* at: draw a piece moved, sized, and turned. TOP: how high the bot's top piece sits on its body. */
  const TOP = 0.325;
  KIT.botRef = { PIECE, C, WALLS, LOOKS, TOWERS, at, TOP };

  KIT.botScene = function (stageEl) {
    if (!V.makeStage || /[?&]flat=1/.test(location.search)) return null;
    let st = null;
    try { st = V.makeStage({ stage: stageEl }); } catch (e) { return null; }
    st.job = "bot";
    const MK = KIT.mini;
    const K = V.clay;
    const CAM = { pos: [0, 22, 14.2], look: [0, 0, 0.5], fov: 22, sky: C.grass };
    const BOX = { x: 134, y: 122, w: 572, h: 360 };       // where the squares go on the 800 by 560 picture
    const calm = st.calm;
    /* A plain color that no light changes, for glows, the trail, and soft shadows under moving things */
    const basic = (color, opacity) => st.keep(new T.MeshBasicMaterial({ color: new T.Color(color).convertSRGBToLinear(), transparent: opacity !== undefined, opacity: opacity === undefined ? 1 : opacity, depthWrite: opacity === undefined }));
    const meshOf = (fn, kind) => { const b = V.Builder(); fn(b); const m = new T.Mesh(st.keep(b.geo()), st.mats[kind || "hard"]); m.frustumCulled = false; return noCast(m); };
    /* A thing that moves is lit but makes no shadow of its own: the real shadows are worked out once (see bake), so it
       carries a soft dark spot with it. */
    const noCast = (o) => { o.traverse((m) => { m.userData.noCast = true; }); return o; };
    const key = (x, y) => x + "," + y;
    let f = null, map = null, opt = {}, sheets = [], cellMesh = null, ppl = null, live = null, beyond = [], baked = 0, shadeBox = null, shadePic = null;

    /* ---------- Where the squares are ---------- */
    function layout(W, H) {
      let c = 1.6, zc = 0;
      for (let i = 0; i < 10; i++) {
        const a = st.project(-W * c / 2, 0, zc - H * c / 2), d = st.project(-W * c / 2, 0, zc + H * c / 2), e = st.project(W * c / 2, 0, zc + H * c / 2);
        c = Math.min(2.3, c * Math.min(BOX.w / (e[0] - d[0]), BOX.h / (d[1] - a[1])));
        const top = st.project(0, 0, zc - H * c / 2)[1], bot = st.project(0, 0, zc + H * c / 2)[1], one = st.project(0, 0, zc + 1)[1] - st.project(0, 0, zc)[1];
        zc += (BOX.y + BOX.h / 2 - (top + bot) / 2) / one;
      }
      const x0 = -W * c / 2, z0 = zc - H * c / 2;
      return { W, H, c, x0, z0, x1: x0 + W * c, z1: z0 + H * c,
        P: (i, j) => st.project(x0 + i * c, 0, z0 + j * c),
        at: (p) => [x0 + (p[0] + 0.5) * c, z0 + (p[1] + 0.5) * c],
        center: (p) => st.project(x0 + (p[0] + 0.5) * c, 0, z0 + (p[1] + 0.5) * c) };
    }
    const kindAt = (m, x, y) => (m.walls[key(x, y)] ? "wall" : m.start[0] === x && m.start[1] === y ? "shop" : m.goals.some((p) => p[0] === x && p[1] === y) ? "house" : m.pads.some((p) => p[0] === x && p[1] === y) ? "pad" : "road");

    /* Which side of its square a house stands on. It backs onto a building or the edge of the block when it can, so
       the bot never has to drive through the house to reach the door: 0 is the back, HALF the left, -HALF the right.
       It never stands at the front, where it would hide the square from the camera. */
    const open = (m, x, y) => x >= 0 && y >= 0 && x < m.W && y < m.H && !m.walls[key(x, y)];
    const houseTurn = (m, x, y) => (!open(m, x, y - 1) ? 0 : !open(m, x - 1, y) ? HALF : !open(m, x + 1, y) ? -HALF : 0);
    /* Where the neighbor waits: a corner of the square, across from the house, beside the delivery spot and out of
       the bot's way. A front corner, unless a building on the square in front would hide them. */
    const doorstep = (m, x, y) => { const ht = houseTurn(m, x, y); return ht ? [ht > 0 ? 0.36 : -0.36, y + 1 >= m.H || open(m, x, y + 1) ? 0.3 : -0.3] : [-0.36, 0.3]; };

    /* ---------- The painted ground: the street, the sidewalks, and the squares ---------- */
    function streets() {
      const c = f.c, lane = 0.3 * c, curb = 0.14 * c;
      return { lane, curb, walk: 0.24 * c, xr: f.x1 + curb + lane, zt: f.z0 - curb - lane, plaza: f.z1 + 0.78 * c,
        tower: [f.x0 - 0.5 * c, f.z0 + 0.55 * c], helper: [f.x0 - 0.5 * c, f.z1 - 0.3 * c] };
    }
    function paint(g, w, h, ppu, x0, z0) {
      const S = streets(), c = f.c, X = (x) => (x - x0) * ppu, Z = (z) => (z - z0) * ppu, L = (n) => n * ppu;
      const rr = (xa, za, xb, zb, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect ? g.roundRect(X(xa), Z(za), L(xb - xa), L(zb - za), L(r)) : g.rect(X(xa), Z(za), L(xb - xa), L(zb - za)); g.fill(); };
      const dot = (x, z, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(X(x), Z(z), L(r), 0, 7); g.fill(); };
      const far = z0 + h / ppu + 1, left = x0 - 1;
      g.clearRect(0, 0, w, h);
      /* Sidewalks: one slab under the block and the plaza in front, a strip along the back street, and one down
         the outside of the side street */
      rr(left, S.zt - S.lane - S.walk, S.xr + S.lane + S.walk, S.zt + S.lane + S.curb, 0.1 * c, C.walk);
      rr(f.x0 - S.curb, S.zt, S.xr + S.lane + S.walk, S.plaza, 0.3 * c, C.walk);
      rr(S.xr - S.lane - S.curb, S.zt, S.xr + S.lane + S.walk, far, 0.1 * c, C.walk);
      /* The park on the left: a paved spot for the signal tower and one for the career helper, joined by a path */
      rr(S.helper[0] - 0.1 * c, S.tower[1], S.helper[0] + 0.1 * c, S.helper[1], 0.05 * c, C.walk2);
      dot(S.tower[0], S.tower[1], 0.4 * c, C.walk); dot(S.helper[0], S.helper[1], 0.36 * c, C.walk);
      rr(S.helper[0], S.helper[1] - 0.12 * c, f.x0, S.helper[1] + 0.12 * c, 0.05 * c, C.walk);
      /* The street: along the back, then down the right side */
      [[0.045, "#FBF4E6"], [0.012, "#5A6080"], [0, C.road]].forEach(([e, fill]) => { rr(left, S.zt - S.lane - e * c, S.xr + S.lane + e * c, S.zt + S.lane + e * c, 0.24 * c, fill); rr(S.xr - S.lane - e * c, S.zt - S.lane - e * c, S.xr + S.lane + e * c, far, 0.24 * c, fill); });
      g.strokeStyle = C.line; g.lineWidth = L(0.03 * c); g.setLineDash([L(0.16 * c), L(0.16 * c)]); g.globalAlpha = 0.8;
      g.beginPath(); g.moveTo(X(left), Z(S.zt)); g.lineTo(X(S.xr), Z(S.zt)); g.lineTo(X(S.xr), Z(far)); g.stroke();
      g.setLineDash([]); g.globalAlpha = 1;
      /* A crossing from the plaza */
      for (let i = 0; i < 4; i++) rr(S.xr - S.lane + (0.06 + i * 0.14) * c, S.plaza - 0.36 * c, S.xr - S.lane + (0.13 + i * 0.14) * c, S.plaza - 0.08 * c, 0.01 * c, "rgba(255,253,247,.85)");
      /* Paving lines on the plaza */
      g.strokeStyle = "rgba(138,90,52,.16)"; g.lineWidth = Math.max(1, L(0.012 * c));
      for (let x = f.x0; x <= f.x1 + 0.01; x += c / 2) { g.beginPath(); g.moveTo(X(x), Z(f.z1 + S.curb)); g.lineTo(X(x), Z(S.plaza)); g.stroke(); }
      /* The squares: the bot's road is one deep color, and every building stands on a pale slab */
      [[0.075, "#FBF4E6"], [0.04, "#4B5378"], [0.028, C.block]].forEach(([e, fill]) => rr(f.x0 - e * c, f.z0 - e * c, f.x1 + e * c, f.z1 + e * c, 0.1 * c, fill));
      for (let y = 0; y < map.H; y++) for (let x = 0; x < map.W; x++) {
        const k = kindAt(map, x, y), xa = f.x0 + x * c, za = f.z0 + y * c;
        if (k === "wall") rr(xa + 0.05 * c, za + 0.05 * c, xa + 0.95 * c, za + 0.95 * c, 0.12 * c, C.walk2);
        else if (k === "shop") rr(xa + 0.04 * c, za + 0.03 * c, xa + 0.96 * c, za + 0.42 * c, 0.08 * c, C.walk2);
        else if (k === "house") {
          /* The lawn is under the house only. The rest of the square stays road, with a yellow delivery spot in the
             middle that shows the bot drives right up to the door. */
          const ht = houseTurn(map, x, y);
          if (ht > 0) rr(xa + 0.03 * c, za + 0.04 * c, xa + 0.4 * c, za + 0.96 * c, 0.08 * c, "#A9CC83");
          else if (ht < 0) rr(xa + 0.6 * c, za + 0.04 * c, xa + 0.97 * c, za + 0.96 * c, 0.08 * c, "#A9CC83");
          else rr(xa + 0.04 * c, za + 0.03 * c, xa + 0.96 * c, za + 0.4 * c, 0.08 * c, "#A9CC83");
        }
      }
    }
    /* The marks a student reads the squares by: the grid lines and the yellow delivery spots. They are a sheet of their
       own just above the ground, so no shadow ever falls on them. */
    function marks(g, w, h, ppu, x0, z0) {
      const c = f.c, X = (x) => (x - x0) * ppu, Z = (z) => (z - z0) * ppu, L = (n) => n * ppu;
      const rr = (xa, za, xb, zb, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect ? g.roundRect(X(xa), Z(za), L(xb - xa), L(zb - za), L(r)) : g.rect(X(xa), Z(za), L(xb - xa), L(zb - za)); g.fill(); };
      g.clearRect(0, 0, w, h);
      map.goals.forEach((p) => {
        const [sx, sz] = f.at(p);
        rr(sx - 0.25 * c, sz - 0.25 * c, sx + 0.25 * c, sz + 0.25 * c, 0.08 * c, "rgba(255,210,63,.5)");
        g.strokeStyle = C.yellow; g.lineWidth = Math.max(2, L(0.035 * c)); g.setLineDash([L(0.1 * c), L(0.06 * c)]);
        g.beginPath(); g.roundRect ? g.roundRect(X(sx - 0.25 * c), Z(sz - 0.25 * c), L(0.5 * c), L(0.5 * c), L(0.08 * c)) : g.rect(X(sx - 0.25 * c), Z(sz - 0.25 * c), L(0.5 * c), L(0.5 * c)); g.stroke();
        g.setLineDash([]);
      });
      g.strokeStyle = "rgba(255,253,247,.5)"; g.lineWidth = Math.max(1.5, L(0.022 * c)); g.setLineDash([L(0.09 * c), L(0.07 * c)]);
      for (let x = 1; x < map.W; x++) { g.beginPath(); g.moveTo(X(f.x0 + x * c), Z(f.z0)); g.lineTo(X(f.x0 + x * c), Z(f.z1)); g.stroke(); }
      for (let y = 1; y < map.H; y++) { g.beginPath(); g.moveTo(X(f.x0), Z(f.z0 + y * c)); g.lineTo(X(f.x1), Z(f.z0 + y * c)); g.stroke(); }
      g.setLineDash([]);
    }

    /* ---------- The city squares: one mesh ---------- */
    /* Which of the four buildings stands on a square: mixed up, but always the same for the same square */
    const pick = (x, y) => { let n = (Math.imul(x + 3, 374761393) + Math.imul(y + 7, 668265263)) >>> 0; n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0; return (n >>> 9) % 4; };
    function buildCells() {
      if (cellMesh) { st.root.remove(cellMesh); cellMesh.geometry.dispose(); cellMesh = null; }
      const b = V.Builder(), c = f.c;
      for (let y = 0; y < map.H; y++) for (let x = 0; x < map.W; x++) {
        const k = kindAt(map, x, y), w = f.at([x, y]), q = at(b, w[0], w[1], c, 0);
        if (k === "wall") PIECE[TOWERS[pick(x, y)]](q);
        else if (k === "shop") PIECE.shop(q, opt.shop || 0);
        else if (k === "house") PIECE.house(at(at(b, w[0], w[1], c, houseTurn(map, x, y)), 0, -0.07, 0.86, 0));
        else if (k === "pad") PIECE.pad(q);
      }
      if (b.count()) { cellMesh = new T.Mesh(b.geo(), st.mats.hard); cellMesh.frustumCulled = false; cellMesh.castShadow = cellMesh.receiveShadow = true; st.add(cellMesh); }
      sheets.forEach((s) => s.draw());
      baked = 0;
    }

    /* ---------- The site around the squares, and the world past it ---------- */
    function site() {
      const c = f.c, S = streets(), hard = V.Builder(), out = st.outside();
      const far = Math.max(out.near, f.z1 + 3 * c), x0 = -13, x1 = 13, z0 = S.zt - S.lane - S.walk - 0.1 * c;
      sheet(x0, z0, x1, far, 72, paint, 0.01, (tex) => { const m = K.ground(st, { map: tex, key: "city", frag: "diffuseColor.rgb *= .955 + .09 * texture2D( ckNoise, vCk.xz * .42 ).g;\n" }); m.transparent = true; m.depthWrite = false; return m; }, -1);
      sheet(f.x0 - 0.1 * c, f.z0 - 0.1 * c, f.x1 + 0.1 * c, f.z1 + 0.1 * c, 72, marks, 0.02, (tex) => { tex.encoding = T.sRGBEncoding; return st.keep(new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); }, 0);
      const trees = [[], [], []], bushes = [[], []], turf = [], posies = [[], []];
      const put = (kind, x, z, k, turn, n) => PIECE[kind](at(hard, x, z, k * c, turn || 0), n);
      const tree = (n, x, z, k, turn) => trees[n].push([x, 0, z, k * c, turn]), bush = (n, x, z, k, turn) => bushes[n].push([x, 0, z, k * c, turn]);
      const xo = S.xr + S.lane + S.walk;       // the outside edge of the side street's sidewalk
      /* The plaza in front: lamps, planters, benches, and a mailbox, all low and off the squares */
      put("lamp", f.x0 - 0.02 * c, f.z1 + 0.34 * c, 1); put("lamp", f.x1 + 0.02 * c, f.z1 + 0.34 * c, 1);
      /* They stand in a row against the block and face the plaza, so neighbors walk past in front and can sit down */
      live.seats = [];
      for (let i = 1; i < map.W; i += 2) { const x = f.x0 + i * c + c / 2, z = f.z1 + 0.4 * c; put(i % 4 === 1 ? "planter" : "bench", x, z, 1); if (i % 4 === 3) live.seats.push({ at: [x, z + 0.02 * c], face: 0 }); }
      put("mailbox", f.x0 + 0.42 * c, f.z1 + 0.4 * c, 1);
      live.parkSeat = { at: [S.helper[0] - 0.4 * c, S.helper[1] - 0.2 * c], face: HALF };
      /* The park on the left: the signal tower at the back, and a bench where the career helper waits */
      put("tower", S.tower[0], S.tower[1], 0.92, 0.3); put("bench", S.helper[0] - 0.42 * c, S.helper[1] - 0.2 * c, 1, HALF);
      tree(0, S.tower[0] - 0.62 * c, S.tower[1] + 0.75 * c, 1, 0.4); bush(1, S.tower[0] + 0.1 * c, S.tower[1] + 0.85 * c, 0.9, 1);
      tree(2, S.helper[0] - 0.75 * c, S.helper[1] - 0.95 * c, 1, 2.1); bush(0, S.helper[0] - 1.05 * c, S.helper[1] + 0.65 * c, 1, 2);
      tree(1, S.helper[0] - 1.5 * c, S.helper[1] + 0.2 * c, 1.15, 1); tree(1, S.tower[0] - 1.45 * c, S.tower[1] + 0.2 * c, 1.1, 3);
      /* Past the side street on the right */
      tree(0, xo + 0.45 * c, f.z1 - 0.75 * c, 1.05, 1.2); bush(1, xo + 0.3 * c, f.z1 + 0.2 * c, 1, 0.5); tree(1, xo + 0.5 * c, f.z0 + 0.9 * c, 1.1, 0.5); bush(0, xo + 0.35 * c, f.z0 + 2.1 * c, 1, 0.5); tree(2, xo + 0.55 * c, f.z0 + 0.05 * c, 0.95, 4);
      /* Across the street at the back: a row of town houses with trees and lamps between them */
      const back = S.zt - S.lane - S.walk;
      for (let i = -3; i <= map.W + 1; i++) {
        const x = f.x0 + (i + 0.5) * c;
        if ((i + 9) % 3 === 0) { tree((i + 9) % 2, x, back - 0.38 * c, 0.95, i); bush(1, x + 0.36 * c, back - 0.2 * c, 0.7, i); }
        else put("row", x, back - 0.44 * c, 1, 0, i + 4);
        if (i % 2) put("lamp", x + 0.5 * c, back + 0.1 * c, 1);
      }
      /* Grass clumps and flowers in the park, off the paths */
      const r = V.rnd(map.W * 7 + map.H), paved = (x, z) => Math.hypot(x - S.tower[0], z - S.tower[1]) < 0.48 * c || Math.hypot(x - S.helper[0], z - S.helper[1]) < 0.44 * c || (Math.abs(x - S.helper[0]) < 0.18 * c && z > S.tower[1] && z < S.helper[1]) || (Math.abs(z - S.helper[1]) < 0.2 * c && x > S.helper[0]);
      for (let i = 0; i < 90; i++) {
        const left = r() < 0.72, x = left ? f.x0 - S.curb - 0.08 * c - r() * 3 * c : xo + 0.08 * c + r() * 1.2 * c, z = f.z0 - 0.3 * c + r() * (f.z1 - f.z0 + 1.2 * c);
        if (paved(x, z)) continue;
        if (i % 6 === 0) posies[(i / 6) % 2].push([x, 0, z, 0.3 * c, r() * 6]); else turf.push([x, 0, z, (0.4 + r() * 0.25) * c, r() * 6, r()]);
      }
      /* Draw them */
      st.mesh(hard, "hard");
      const shape = (kind, n) => { const b = V.Builder(); PIECE[kind](b, n); return b.geo(); };
      trees.forEach((l, n) => { if (l.length) K.many(st, shape("tree", n), st.mats.soft, l); }); bushes.forEach((l, n) => { if (l.length) K.many(st, shape("bush", n), st.mats.soft, l); });
      K.many(st, K.tuft(), st.mats.soft, turf, ["#E4F0C8", "#FFFFFF"], false).userData.noCast = true;
      posies.forEach((l, n) => { if (l.length) K.many(st, K.posy(...K.POSIES[n]), st.mats.soft, l, null, false).userData.noCast = true; });

      /* The surround, for tall and narrow stages: nothing here is ever inside the picture, so it is only drawn when
         the stage is that shape (see bake) */
      const before = st.root.children.length, near = V.Builder();
      for (let z = S.plaza + 0.9 * c; z < far - 0.5; z += 1.25 * c) for (let x = f.x0 - c; x < f.x1 - 0.2 * c; x += 1.5 * c) { const q = at(near, x + (r() - 0.5) * c, z + (r() - 0.5) * 0.5 * c, (0.95 + r() * 0.2) * c, r() * 6), kind = r(); if (kind < 0.45) PIECE.tree(q, kind < 0.2 ? 1 : 0); else PIECE.bush(q, kind < 0.7 ? 1 : 0); }
      if (near.count()) st.mesh(near, "hard");
      let seed = 41;
      const sow = (kind, n, z, size, more, arg) => st.scatter(Object.assign({ piece: (b) => { PIECE[kind](b, arg); return b; }, kind: kind === "block" ? "hard" : "soft", z, n, size, seed: seed++, noCast: true }, more));
      st.air("#BFE3F2", 48, 250);
      st.hills({ seed: 41 });
      [0, 1, 2, 3].forEach((n) => sow("block", 16, [out.back - 2.5, out.back - 22], [1.5, 2.3], { gap: 1.0, tall: 2.2, still: true }, n));
      sow("tree", 90, [out.back - 1, out.back - 44], [1.7, 2.6], { gap: 0.5, tall: 1, grow: 0.02 }, 0);
      sow("bush", 30, [out.back - 0.5, out.back - 14], [1.6, 2.4], { gap: 0.4, tall: 0.3 }, 0);
      beyond = st.root.children.slice(before);
      beyond.forEach((m) => { m.userData.noCast = m !== beyond[0] || !near.count(); });
    }

    /* ---------- Light and shadow ---------- */
    /* The clay light, with the sun high at the front left, so a building's shadow stays close to its own square */
    function light() {
      const out = st.outside(), z0 = out.back - 1, z1 = Math.min(out.near, out.front + 5), mid = (z0 + z1) / 2;
      K.scene(st, { from: [-5.6, 12.5, 4.8], at: [0, 0, mid], box: [-12, 12, -(z1 - z0) / 2 - 1, (z1 - z0) / 2 + 1], sun: 1.12, fill: 0.5, near: 48, far: 250, air: "#BFE3F2" });
      shadeBox = [-12, 12, z0, z1];
      const m = new T.Mesh(st.keep(new T.PlaneGeometry(360, 360)), K.ground(st, { key: "citygrass", frag: `
        vec3 a = texture2D( ckNoise, vCk.xz * .21 ).rgb, b = texture2D( ckNoise, vCk.xz * .063 + .3 ).rgb;
        diffuseColor.rgb = mix( vec3( .43, .61, .33 ), vec3( .54, .70, .39 ), smoothstep( .25, .75, b.r + ( a.g - .5 ) * .3 ) ) * ( .96 + .08 * a.b );
      ` }));
      m.rotation.x = -HALF; m.position.y = -0.02; m.renderOrder = -2; st.add(m);
    }
    /* A painted sheet on the ground. draw() paints it again. */
    function sheet(x0, z0, x1, z1, ppu, fn, y, mat, order) {
      const cv = document.createElement("canvas"); cv.width = Math.round((x1 - x0) * ppu); cv.height = Math.round((z1 - z0) * ppu);
      const g = cv.getContext("2d"), tex = st.keep(new T.CanvasTexture(cv)), m = new T.Mesh(st.keep(new T.PlaneGeometry(x1 - x0, z1 - z0)), mat(tex));
      tex.anisotropy = 4; m.rotation.x = -HALF; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.renderOrder = order; m.userData.plain = true; st.add(m);
      sheets.push({ draw() { fn(g, cv.width, cv.height, ppu, x0, z0); tex.needsUpdate = true; } });
    }
    /* Nothing that stands here moves, so the sun's shadows are worked out once: the first frame draws the shadow
       picture, the next one paints it onto the ground, and then it is left alone until the squares change. */
    function bake() {
      const tall = st.camera.aspect < 800 / 560 - 0.005;
      beyond.forEach((m) => { m.visible = tall; });
      if (baked > 1) return;
      if (baked === 0) { st.shadeNow = () => {}; st.renderer.shadowMap.needsUpdate = true; }
      else {
        const keep = st.keep, old = shadePic;
        st.keep = (x) => (shadePic = x); K.shade(st, shadeBox); st.keep = keep;
        if (old) old.dispose(); else keep({ dispose() { if (shadePic) shadePic.dispose(); } });
      }
      baked++;
    }

    /* ---------- The bot ---------- */
    const bot = { g: null, body: null, top: null, kind: "antenna", cargo: [], x: 0, z: 0, fx: 0, fz: 0, tx: 0, tz: 0, t: 1, turn: 0, want: 0, bonk: 0, bx: 0, bz: 0, hop: 0, spin: 0 };
    function botGroup(look, wear, k) {
      const w = wear || {}, g = new T.Group();
      const body = meshOf((b) => PIECE.botBody(at(b, 0, 0, k, 0), look, w.face || "eyes"));
      const top = meshOf((b) => PIECE.botTop(at(b, 0, 0, k, 0), w.top || "antenna"));
      top.position.y = TOP * k;
      g.add(body, top);
      return { g, body, top, kind: w.top || "antenna" };
    }
    function makeBot() {
      const c = f.c, made = botGroup(opt.look || 0, opt.wear, 1.18 * c);
      Object.assign(bot, made, { cargo: [], t: 1, bonk: 0, hop: 0, spin: 0, turn: 0, want: 0 });
      const geo = st.keep((() => { const b = V.Builder(); PIECE.box(b); return b.geo(); })());
      live.boxGeo = geo;
      [-0.085, 0.085].forEach((x, i) => { const m = new T.Mesh(geo, st.mats.hard); m.scale.setScalar(0.16 * c); m.position.set(x * 1.18 * c, 0.185 * 1.18 * c, -0.22 * 1.18 * c); m.rotation.y = i ? -0.15 : 0.2; m.visible = false; bot.g.add(noCast(m)); bot.cargo.push(m); });
      const shade = new T.Mesh(st.keep(new T.CircleGeometry(0.3 * c, 20)), basic(0x1b2440, 0.34));
      shade.rotation.x = -HALF; shade.position.y = 0.035; shade.renderOrder = 1;
      bot.shade = shade;
      st.add(shade); st.add(bot.g);
      const w = f.at(map.start);
      bot.x = bot.tx = bot.fx = w[0]; bot.z = bot.tz = bot.fz = w[1];
      bot.g.position.set(bot.x, 0, bot.z); shade.position.x = bot.x; shade.position.z = bot.z;
    }

    /* ---------- Things on the squares that move: goal arrows, packages at the door, pad rings, the trail, sparks ---------- */
    /* A person at the city's small size, with a shadow to match */
    function person(entry, where, turn, k, more) {
      const p = ppl && entry ? ppl.make(entry, where, turn, Object.assign({ size: k / 0.62 }, more)) : null;
      if (p) noCast(p.body);
      if (p && p.body.children[1]) p.body.children[1].scale.setScalar(k / 0.62);
      return p;
    }
    /* Houses and pads can move in the city builder, so these are made again whenever the squares change */
    function goalsPads() {
      const c = f.c;
      (live.goals || []).forEach((gl) => { st.root.remove(gl.arrow); st.root.remove(gl.box); if (gl.who) ppl.drop(gl.who); });
      (live.pads || []).forEach((p) => st.root.remove(p.m));
      live.goals = map.goals.map((p, i) => {
        const w = f.at(p), arrow = new T.Mesh(live.arrowGeo, st.mats.hard), box = new T.Mesh(live.boxGeo, st.mats.hard);
        arrow.frustumCulled = box.frustumCulled = false;
        arrow.position.set(w[0], 0.5 * c, w[1]);
        box.scale.setScalar(0.15 * c); box.visible = false;
        st.add(noCast(arrow)); st.add(noCast(box));
        const d = doorstep(map, p[0], p[1]);
        const who = opt.edit ? null : person((opt.customers || [])[i], [w[0] + d[0] * c, w[1] + d[1] * c], Math.atan2(-d[0], -d[1] + 0.6), 0.27 * c);
        return { w, arrow, box, got: false, t: 1, from: new T.Vector3(), to: new T.Vector3(w[0] + d[0] * 0.45 * c, 0.02 * c, w[1] + d[1] * 0.6 * c), phase: i * 1.7, who };
      });
      live.pads = map.pads.map((p, i) => {
        const w = f.at(p), m = new T.Mesh(live.ringGeo, live.ringMats[i % 2]);
        m.rotation.x = -HALF; m.position.set(w[0], 0.1 * c, w[1]); m.renderOrder = 2; m.frustumCulled = false;
        st.add(m);
        return { w, m, phase: i * 0.5, flash: 0 };
      });
      if (calm) live.goals.forEach((gl) => { if (gl.who) gl.who.tick(0); });
    }
    function extras() {
      const c = f.c;
      live.arrowGeo = st.keep((() => { const b = V.Builder(); PIECE.arrow(at(b, 0, 0, c, 0)); return b.geo(); })());
      live.ringGeo = st.keep(new T.RingGeometry(0.3 * c, 0.36 * c, 28));
      live.ringMats = [basic(0x7cf3d0, 0.7), basic(0x7cf3d0, 0.7)];
      /* The trail: up to 96 flat strips, one draw call */
      const strip = st.keep(new T.BoxGeometry(1, 0.02, 1));
      live.trail = new T.InstancedMesh(strip, basic(0x7cf3d0, 0.62), 96);
      live.trail.count = 0; live.trail.frustumCulled = false; live.trail.renderOrder = 1;
      st.add(live.trail);
      live.last = f.at(map.start);
      /* Sparks for a charge: eight small bits that pop up and fall */
      const bit = st.keep(new T.SphereGeometry(0.5, 6, 4)), gold = basic(0xffd23f);
      live.sparks = []; live.sparkT = 9;
      for (let i = 0; i < 8; i++) { const m = new T.Mesh(bit, gold); m.visible = false; m.frustumCulled = false; m.scale.setScalar(0.07 * c); st.add(m); live.sparks.push({ m, vx: 0, vy: 0, vz: 0 }); }
    }
    const M4 = new T.Matrix4(), Q0 = new T.Quaternion(), P3 = new T.Vector3(), S3 = new T.Vector3();

    /* ---------- Life around the squares ---------- */
    function life() {
      const c = f.c, S = streets(), out = st.outside(), far = Math.max(out.near, f.z1 + 3 * c) + 1.5;
      const disc = st.keep(new T.CircleGeometry(0.5, 14)), dim = basic(0x4a3214, 0.2);
      const shadowed = (m, r, r2) => { const s = new T.Mesh(disc, dim); s.rotation.x = -HALF; s.scale.set(r * 2, (r2 || r) * 2, 1); s.position.y = 0.03; m.add(s); return m; };
      /* The street is two-way, and everything keeps to the right of the dashed line (Chris, 2026-12-17). One car and
         another delivery bot come along the back street from the left, turn, and drive down the right side in the
         inside lane. The other car comes up the right side in the outside lane, turns, and leaves along the back.
         They come round again off screen. */
      const start = -14, half = S.lane / 2, lens = [S.xr - half - start, far - S.zt - half], total = lens[0] + lens[1] + 5 * c;
      live.path = [start, S.xr, S.zt, half, far]; live.lens = lens; live.total = total;
      live.cars = [0, 1, 2].map((n) => {
        const other = n === 2 ? botGroup((opt.look || 0) + 3, { top: "antenna", face: "visor" }, 0.72 * c) : null;
        const m = shadowed(other ? other.g : meshOf((b) => PIECE.car(at(b, 0, 0, 0.74 * c, 0), n + (map.W % 2))), other ? 0.17 * c : 0.26 * c, other ? 0.17 * c : 0.16 * c);
        st.add(m);
        return { m, top: other && other.top, off: n * total / 3 + n * 0.9 * c, turn: 0, set: false, face: other ? HALF : 0, back: n === 1 };
      });
      /* A drone carries a package round the outside of the block, high enough to clear the roofs */
      const drone = meshOf((b) => PIECE.drone(at(b, 0, 0, 0.95 * c, 0))), dsh = new T.Mesh(disc, dim);
      dsh.rotation.x = -HALF; dsh.scale.setScalar(0.26 * c); dsh.position.y = 0.04;
      st.add(drone); st.add(dsh);
      live.drone = { m: drone, sh: dsh, rx: (map.W / 2 + 1.25) * c, rz: (map.H / 2 + 1.2) * c, cz: (f.z0 + f.z1) / 2, y: 1.55 * c };
      /* Two birds circle the signal tower, and rings go out from its top */
      const tx = S.tower[0], tz = S.tower[1];
      const birdGeo = st.keep((() => { const b = V.Builder(); PIECE.bird(at(b, 0, 0, c, 0)); return b.geo(); })()), wingGeo = st.keep((() => { const b = V.Builder(); PIECE.wing(at(b, 0, 0, c, 0)); return b.geo(); })());
      live.birds = [0, 1].map((n) => { const g = new T.Group(), body = new T.Mesh(birdGeo, st.mats.hard), l = new T.Mesh(wingGeo, st.mats.hard), r = new T.Mesh(wingGeo, st.mats.hard); r.rotation.y = Math.PI; [body, l, r].forEach((m) => { m.frustumCulled = false; }); g.add(body, l, r); st.add(noCast(g)); return { g, l, r, cx: tx - n * 0.2 * c, cz: tz + n * 0.3 * c, rad: (n ? 0.45 : 0.72) * c, y: (n ? 1.95 : 1.7) * c, sp: n ? -0.8 : 0.65, ph: n * 2 }; });
      const torus = st.keep(new T.TorusGeometry(0.5, 0.035, 5, 28));
      live.rings = [0, 1, 2].map((n) => { const m = new T.Mesh(torus, basic(0xffd23f, 0.6)); m.rotation.x = HALF; m.position.set(tx, 0.92 * c * (1.25 + 0.31), tz); st.add(m); return { m, ph: n / 3 }; });
      /* People: neighbors walking the plaza and the park, and the career helper by the bench. The customers at the
         houses are made with the houses (goalsPads). */
      live.walkers = []; live.helper = null;
      if (!ppl) return;
      /* Each walker has a list of stops and goes along it and back. The first sits a while on the plaza bench, when
         the block is wide enough to have one. The second walks into the park and sits on the bench by the career
         person. A stop with no wait is only a corner to walk round. */
      const zw = f.z1 + 0.6 * c, seat = live.seats[0], hx = S.helper[0], hz = S.helper[1];
      const routes = [
        [{ at: [f.x0 + 0.15 * c, zw], wait: 3 }].concat(seat ? [{ at: [seat.at[0], zw], wait: 0 }, { at: seat.at, face: seat.face, sit: true, wait: 9 }, { at: [seat.at[0] + 0.2 * c, zw], wait: 0 }] : [], [{ at: [f.x1 - 0.2 * c, zw], wait: 3 }]),
        [{ at: [f.x1 - 0.6 * c, zw + 0.13 * c], wait: 4 }, { at: [f.x0 + 0.1 * c, zw + 0.13 * c], wait: 0 }, { at: [hx - 0.24 * c, hz + 0.5 * c], wait: 0 }, { at: [hx - 0.24 * c, hz - 0.2 * c], wait: 0 }, { at: live.parkSeat.at, face: live.parkSeat.face, sit: true, wait: 11 }]
      ];
      (opt.walkers || []).slice(0, 2).forEach((e, i) => {
        /* The second one starts out sitting in the park, so a bench is in use from the first look */
        const stops = routes[i], n = i ? stops.length - 1 : 0, p = person(e, stops[n].at, stops[n].face || 0, 0.27 * c, { speed: (0.42 - i * 0.07) * c });
        if (!p) return;
        if (stops[n].sit) seated(p, true);
        live.walkers.push({ p, stops, i: n, dir: i ? -1 : 1, rest: 1 + i * 7 });
      });
      if (opt.helper) { live.helperAt = S.helper; live.helper = person(opt.helper, S.helper, 0.45, 0.3 * c); if (live.helper) live.helper.wave = !!opt.gift; }
    }

    /* A point on a car's way round, d units from its start, in its own lane. back: the car going the other way.
       Fills P3 and gives the way the car points. */
    function along(d, back) {
      const p = live.path, l = live.lens, h = p[3];
      if (back) { const up = p[4] - p[2] + h; if (d < up) { P3.set(p[1] + h, 0, p[4] - d); return HALF; } P3.set(p[1] + h - (d - up), 0, p[2] - h); return Math.PI; }
      if (d < l[0]) { P3.set(p[0] + d, 0, p[2] + h); return 0; }
      P3.set(p[1] - h, 0, p[2] + h + Math.min(d - l[0], l[1] + 6)); return -HALF;
    }
    const ease = (u) => u * u * (3 - 2 * u);
    const nearer = (from, to, k) => { let d = (to - from) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return from + d * Math.min(1, k); };

    function tick(dt, now) {
      if (!live) return;
      const c = f.c;
      if (ppl) ppl.tick(dt);
      /* The bot: roll to the next square, lean into it, and turn the way it goes */
      if (bot.t < 1) { bot.t = Math.min(1, bot.t + dt / 0.27); const u = ease(bot.t); bot.x = bot.fx + (bot.tx - bot.fx) * u; bot.z = bot.fz + (bot.tz - bot.fz) * u; }
      let ox = 0, oz = 0, oy = 0;
      if (bot.bonk > 0) { bot.bonk = Math.max(0, bot.bonk - dt / 0.45); const k = Math.sin((1 - bot.bonk) * Math.PI) * (bot.bonk > 0.5 ? 1 : 0.5) * 0.2 * c; ox = bot.bx * k; oz = bot.bz * k; }
      if (bot.hop > 0) { bot.hop = Math.max(0, bot.hop - dt / 0.9); oy = Math.abs(Math.sin((1 - bot.hop) * Math.PI * 2)) * 0.16 * c; bot.spin = (1 - bot.hop) * Math.PI * 2; } else bot.spin = 0;
      bot.turn = nearer(bot.turn, bot.want, dt * 14);
      bot.g.position.set(bot.x + ox, oy + (bot.t < 1 ? 0 : Math.sin(now * 3.1) * 0.006 * c), bot.z + oz);
      bot.g.rotation.y = bot.turn + bot.spin;
      bot.body.rotation.x = bot.t < 1 ? Math.sin(bot.t * Math.PI) * 0.1 : 0;
      bot.shade.position.x = bot.x + ox; bot.shade.position.z = bot.z + oz;
      if (bot.kind === "prop") bot.top.rotation.y += dt * (bot.t < 1 ? 26 : 9); else if (bot.kind === "antenna") { bot.top.rotation.z = Math.sin(now * 4.2) * (bot.t < 1 ? 0.3 : 0.1); bot.top.rotation.x = bot.t < 1 ? -0.25 : 0; }
      /* Goal arrows bounce until the package lands at the door */
      for (let i = 0; i < live.goals.length; i++) {
        const gl = live.goals[i];
        if (!gl.got) { gl.arrow.position.y = (0.46 + Math.abs(Math.sin(now * 2.6 + gl.phase)) * 0.14) * c; gl.arrow.rotation.y = Math.sin(now * 1.7 + gl.phase) * 0.2; if (gl.who) gl.who.wave = (now + gl.phase * 2) % 7 < 1.7; }
        else if (gl.t < 1) { gl.t = Math.min(1, gl.t + dt / 0.42); const u = ease(gl.t); gl.box.position.lerpVectors(gl.from, gl.to, u); gl.box.position.y += Math.sin(u * Math.PI) * 0.4 * c; gl.box.rotation.y = u * 4; }
      }
      /* Charging pads breathe, and flash when the bot fills up */
      for (let i = 0; i < live.pads.length; i++) { const p = live.pads[i], k = 0.5 + 0.5 * Math.sin(now * 2.2 + p.phase); p.flash = Math.max(0, p.flash - dt * 1.6); p.m.scale.setScalar(1 + k * 0.1 + p.flash * 0.5); p.m.material.opacity = 0.35 + k * 0.35 + p.flash * 0.3; }
      if (live.sparkT < 1) { live.sparkT += dt / 0.7; for (let i = 0; i < live.sparks.length; i++) { const s = live.sparks[i]; s.vy -= dt * 7 * c; s.m.position.x += s.vx * dt; s.m.position.y = Math.max(0.03, s.m.position.y + s.vy * dt); s.m.position.z += s.vz * dt; s.m.visible = live.sparkT < 1; } }
      /* Cars */
      for (let i = 0; i < live.cars.length; i++) {
        const car = live.cars[i], want = along((now * 0.95 * c + car.off) % live.total, car.back);
        car.turn = car.set ? nearer(car.turn, want, dt * 5) : want; car.set = true;
        car.m.position.set(P3.x, Math.abs(Math.sin(now * 9 + i)) * 0.006 * c, P3.z); car.m.rotation.y = car.turn + car.face;
        if (car.top) car.top.rotation.z = Math.sin(now * 5) * 0.14;
      }
      /* The drone */
      const d = live.drone, a = now * 0.16;
      d.m.position.set(Math.sin(a) * d.rx, d.y + Math.sin(now * 1.7) * 0.05 * c, d.cz + Math.cos(a) * d.rz); d.m.rotation.y = a + HALF; d.m.rotation.z = Math.sin(now * 1.1) * 0.06;
      d.sh.position.x = d.m.position.x; d.sh.position.z = d.m.position.z;
      /* Birds and the tower's rings */
      for (let i = 0; i < live.birds.length; i++) { const b = live.birds[i], q = now * b.sp + b.ph, flap = Math.sin(now * 11 + i) * 0.7; b.g.position.set(b.cx + Math.sin(q) * b.rad, b.y + Math.sin(now * 0.9 + i) * 0.08 * c, b.cz + Math.cos(q) * b.rad); b.g.rotation.y = q + (b.sp > 0 ? HALF : -HALF); b.l.rotation.z = flap; b.r.rotation.z = flap; }
      for (let i = 0; i < live.rings.length; i++) { const r = live.rings[i], q = (now * 0.42 + r.ph) % 1; r.m.scale.setScalar((0.2 + q * 1.0) * c); r.m.material.opacity = 0.75 * (1 - q); }
      /* Neighbors walk from stop to stop along their path, rest at each end, and sit a while on a bench */
      for (let i = 0; i < live.walkers.length; i++) {
        const w = live.walkers[i];
        if (w.p.to) continue;
        w.rest -= dt;
        if (w.rest > 0) continue;
        if (w.i + w.dir < 0 || w.i + w.dir >= w.stops.length) w.dir = -w.dir;
        w.i += w.dir;
        const stop = w.stops[w.i];
        seated(w.p, false);
        w.p.to = stop.at; w.p.face = stop.face === undefined ? 0 : stop.face;
        w.rest = 1e9;
        w.p.onArrive = () => { w.rest = stop.wait + (stop.wait ? now % 2 : 0); if (stop.sit) seated(w.p, true); };
      }
    }

    /* Sit a neighbor down on a bench, or stand them up again. The bench is low, so they are lifted only a little. */
    function seated(p, yes) { p.base = yes ? "sit" : "idle"; p.body.position.y = yes ? 0.035 * f.c : 0; }

    /* With reduced motion nothing runs. Put each moving thing where it looks right and leave it there. */
    function rest() {
      const c = f.c;
      live.cars.forEach((car, i) => { car.m.rotation.y = along([live.lens[0] - 3.2 * c, live.lens[1] * 0.55, live.lens[0] - 5.5 * c][i], car.back) + car.face; car.m.position.set(P3.x, 0, P3.z); });
      const d = live.drone; d.m.position.set(-d.rx, d.y, d.cz - d.rz * 0.4); d.sh.position.set(-d.rx, 0.04, d.cz - d.rz * 0.4);
      live.birds.forEach((b) => { b.g.position.set(b.cx + b.rad, b.y, b.cz); });
      live.rings.forEach((r, i) => { r.m.scale.setScalar((0.35 + i * 0.3) * c); r.m.material.opacity = 0.6 - i * 0.18; });
      live.goals.forEach((gl) => { gl.arrow.position.y = 0.5 * c; });
      /* Both neighbors sit, where there is a bench for them */
      live.walkers.forEach((w) => { const stop = w.stops.find((q) => q.sit); if (!stop) return; w.p.body.position.x = stop.at[0]; w.p.body.position.z = stop.at[1]; w.p.body.rotation.y = stop.face; seated(w.p, true); });
    }

    const api = {
      is3d: true,
      begin(m, o) {
        if (cellMesh) cellMesh.geometry.dispose();
        st.reset();
        map = m; opt = o || {}; sheets = []; cellMesh = null; live = {}; baked = 0; shadePic = null;
        st.view(CAM);
        f = layout(m.W, m.H);
        light();
        ppl = MK.people3d && KIT.kkBuild ? MK.people3d(st, { size: 0.62, tipHats: false }) : null;
        site();
        buildCells();
        makeBot();
        extras();
        goalsPads();
        life();
        st.tick(bake);
        if (calm) { rest(); if (ppl) ppl.tick(0); }
        else st.tick(tick);
        return f;
      },
      cells(m) { map = m; buildCells(); goalsPads(); live.last = f.at(m.start); api.place(m.start, true); },
      same: (m) => !!f && !!live && f.W === m.W && f.H === m.H,
      grid: () => f,
      place(p, instant) {
        const w = f.at(p), dx = w[0] - bot.tx, dz = w[1] - bot.tz;
        if (instant || calm) { bot.x = bot.fx = bot.tx = w[0]; bot.z = bot.fz = bot.tz = w[1]; bot.t = 1; if (instant) bot.turn = bot.want = 0; }
        else { bot.fx = bot.x; bot.fz = bot.z; bot.tx = w[0]; bot.tz = w[1]; bot.t = 0; if (dx || dz) bot.want = Math.atan2(dx, dz); }
        if (calm || instant) { bot.g.position.set(bot.x, 0, bot.z); bot.g.rotation.y = bot.turn; bot.shade.position.x = bot.x; bot.shade.position.z = bot.z; }
      },
      bonk(v) { bot.bx = v[0]; bot.bz = v[1]; bot.want = Math.atan2(v[0], v[1]); if (!calm) bot.bonk = 1; },
      carry(n) { bot.cargo.forEach((m, i) => { m.visible = i < n; }); },
      drop(i) {
        const gl = live.goals[i];
        if (!gl || gl.got) return;
        gl.got = true; gl.arrow.visible = false; gl.box.visible = true;
        gl.from.set(bot.tx, 0.2 * f.c, bot.tz); gl.t = calm ? 1 : 0;
        if (calm) gl.box.position.copy(gl.to);
        if (gl.who) { gl.who.wave = false; gl.who.cheer = 2.6; }
      },
      line(p) {
        const w = f.at(p), a = live.last, im = live.trail, c = f.c;
        if (im.count >= 96) return;
        const lx = Math.abs(w[0] - a[0]), lz = Math.abs(w[1] - a[1]);
        im.setMatrixAt(im.count++, M4.compose(P3.set((w[0] + a[0]) / 2, 0.045, (w[1] + a[1]) / 2), Q0, S3.set(lx + 0.09 * c, 1, lz + 0.09 * c)));
        im.instanceMatrix.needsUpdate = true;
        live.last = w;
      },
      charge(p) {
        const pad = live.pads.find((q) => { const w = f.at(p); return Math.abs(q.w[0] - w[0]) < 0.01 && Math.abs(q.w[1] - w[1]) < 0.01; });
        if (!pad || calm) return;
        pad.flash = 1; live.sparkT = 0;
        live.sparks.forEach((s, i) => { const a = i / 8 * Math.PI * 2; s.vx = Math.sin(a) * 0.9 * f.c; s.vz = Math.cos(a) * 0.9 * f.c; s.vy = (2.1 + (i % 3) * 0.5) * f.c; s.m.position.set(pad.w[0], 0.15 * f.c, pad.w[1]); s.m.visible = true; });
      },
      win() { if (!calm) bot.hop = 1; bot.want = 0; },
      reset() {
        live.trail.count = 0; live.trail.instanceMatrix.needsUpdate = true; live.last = f.at(map.start);
        live.goals.forEach((gl) => { gl.got = false; gl.t = 1; gl.arrow.visible = true; gl.box.visible = false; if (gl.who) gl.who.cheer = 0; });
        api.place(map.start, true); api.carry(map.goals.length);
      },
      helper(gift) { if (live && live.helper) live.helper.wave = !!gift; },
      spots() {
        if (!live || !live.helperAt) return null;
        const a = live.helperAt, k = 0.3 * f.c;
        return { helper: st.project(a[0], k * 1.0, a[1]), helperTop: st.project(a[0], k * 2.1, a[1]), size: st.scaleAt(a[0], 0, a[1]) * k };
      },
      /* A picture of a bot for the bot bench, taken with this scene's own renderer */
      botPicture(look, wear) {
        const made = botGroup(look, wear, 1);
        made.g.rotation.y = 0.5;
        const out = st.picture(made.g, { w: 220, h: 220, pos: [0, 0.78, 2.35], look: [0, 0.24, 0], fov: 22, bg: "#DDE6F5" });
        made.body.geometry.dispose(); made.top.geometry.dispose();
        return out;
      },
      stats: () => st.stats(),
      people: () => (live ? (live.goals.filter((g) => g.who).length + live.walkers.length + (live.helper ? 1 : 0)) : 0),
      destroy() { live = null; if (V.stage === st) V.stage = null; if (cellMesh) cellMesh.geometry.dispose(); st.destroy(); }
    };
    return api;
  };
})();
