/* What is in Clinic Rush's rooms, made with the shared clay kit. The two shifts (world.js), Daily Job and Endless Shift
   (replay-cr.js), and Waiting Room (wait-scene.js) all furnish their rooms from here, so a Lab is the same Lab everywhere.
   It loads right after clay-cr.js.

   What is here:
   - C.THING: small things that stand on furniture. Each stands on y = 0.
   - C.DRAW: the furniture. A piece faces +z with its back to the wall, and is as wide as its squares in gen.js.
   - C.furnish(b, kind, type, o): draws a piece the way one kind of room has it. A Pharmacy's shelf holds medicine and an
     Office's holds books, but both are "shelf" in gen.js. o.low is set for a piece on the wall nearest the camera. A
     tall piece would show only its back there, so it is made low with its things on top.
   - C.extras(b, room, o): the small pieces and floor mats a room gets besides its furniture.
   - C.poster(type, g, w, h): the picture that stands on the room's wall. No words, so there is nothing to translate. */
(function () {
  const C = KIT.crClay, V = KIT.vg3d, K = V && V.clay;
  if (!C) return;
  const TAU = Math.PI * 2, HALF = Math.PI / 2, { rgb, turn, tube } = K, { cyl, round } = C;
  const WHITE = "#F6F8F6", CREAM = "#FFFDF5", STEEL = "#C3CED1", GRAY = "#8FA3A8", DARK = "#3C4C55", SLATE = "#5F7884", TEAL = "#6FBFB6", WOOD = "#D3A06B", WOOD2 = "#BC8752", CARD = "#D9B07C";
  const RED = "#E5535A", YEL = "#F6B93B", GRN = "#45B36B", BLU = "#3E8FD8", PUR = "#9A68CF", ORG = "#F28C4A", SKY = "#A9DFEC", AMBER = "#EE8F3C";
  const FIVE = [RED, YEL, GRN, BLU, PUR], ODD = (i) => FIVE[((i % 5) + 5) % 5];

  /* ---------- Small things ---------- */
  const glassy = (rows, n, full, liquid) => turn(rows, n, (u, v) => (rows[Math.round(v * (rows.length - 1))][1] <= full ? rgb(liquid) : rgb("#DDF1F6")));
  const cross = (b, c, s, x, y, z, flat) => (flat ? b.box(c, s, 0.03, s * 0.34, x, y, z, 0, 0, 0, 0.005).box(c, s * 0.34, 0.03, s, x, y, z, 0, 0, 0, 0.005) : b.box(c, s, s * 0.34, 0.03, x, y, z, 0, 0, 0, 0.005).box(c, s * 0.34, s, 0.03, x, y, z, 0, 0, 0, 0.005));
  const books = (b, x, y, z, list) => list.reduce((at, [c, w, h]) => { b.box(c, w, h, 0.26, at + w / 2, y + h / 2, z, 0, 0, 0, 0.015); return at + w + 0.012; }, x);
  const THING = C.THING = {
    microscope(b) {
      b.box("#F4F1E8", 0.36, 0.08, 0.46, 0, 0.04, 0, 0, 0, 0, 0.035);
      b.put(tube([[0, 0.06, -0.15], [0, 0.22, -0.2], [0, 0.4, -0.18], [0, 0.52, -0.08]], 0.055, 8), "#F4F1E8");
      b.box(DARK, 0.3, 0.035, 0.27, 0, 0.25, 0.02, 0, 0, 0, 0.012).box("#BFE9F5", 0.17, 0.02, 0.07, 0, 0.278, 0.03, 0, 0, 0, 0.005).put(K.bit(), RED, 0, 0.287, 0.03, 0, 0, 0, 0.022, 0.012, 0.022);
      b.put(cyl(0.05, 0.05), "#FFE28A", 0, 0.08, 0.03);
      b.at(0, 0.36, 0.0, 0, 1, () => { b.put(cyl(0.035, 0.12), "#B9C6CA", 0, -0.06, 0.03).put(cyl(0.075, 0.07), DARK, 0, 0.05, 0.03); });
      b.put(cyl(0.062, 0.36), "#F4F1E8", 0, 0.44, 0.0, 0, 0.5, 0).put(cyl(0.05, 0.09), DARK, 0, 0.74, 0.165, 0, 0.5, 0);
      [-1, 1].forEach((x) => b.put(cyl(0.06, 0.05), TEAL, x > 0 ? 0.05 : -0.1, 0.3, -0.19, 0, 0, -HALF));
    },
    tubes(b) {
      b.box(WOOD, 0.74, 0.045, 0.22, 0, 0.03, 0, 0, 0, 0, 0.012).box(WOOD, 0.74, 0.04, 0.22, 0, 0.24, 0, 0, 0, 0, 0.012);
      [-0.35, 0.35].forEach((x) => b.box(WOOD2, 0.045, 0.27, 0.22, x, 0.14, 0, 0, 0, 0, 0.012));
      FIVE.forEach((c, i) => b.put(glassy([[0.034, 0.4], [0.042, 0.39], [0.036, 0.37], [0.036, 0.29], [0.036, 0.285], [0.036, 0.09], [0.02, 0.05], [0, 0.045]], 8, 0.286, c), null, (i - 2) * 0.13, 0.02, 0));
    },
    flask(b, c) { b.put(glassy([[0.05, 0.36], [0.06, 0.35], [0.045, 0.32], [0.045, 0.24], [0.1, 0.15], [0.105, 0.14], [0.15, 0.04], [0.14, 0.0], [0, 0]], 14, 0.145, c), null); },
    beaker(b, c) { b.put(glassy([[0, 0.17], [0.1, 0.17], [0.105, 0.24], [0.125, 0.25], [0.115, 0.18], [0.115, 0.17], [0.115, 0.02], [0.1, 0], [0, 0]], 14, 0.172, c), null); },
    bottle(b, c, cap) { b.put(turn([[0.05, 0.28], [0.05, 0.245], [0.09, 0.2], [0.095, 0.02], [0.08, 0]], 9), c).put(turn([[0, 0.33], [0.045, 0.33], [0.056, 0.31], [0.056, 0.27]], 8), cap || DARK).put(turn([[0.098, 0.15], [0.098, 0.06]], 9), CREAM); },
    /* A medicine bottle: see-through orange with a white cap and a label */
    pills(b, c, cap) { b.put(turn([[0.085, 0.2], [0.09, 0.02], [0.075, 0]], 9), c || AMBER).put(turn([[0, 0.28], [0.09, 0.275], [0.1, 0.255], [0.1, 0.2]], 9), cap || WHITE).put(turn([[0.094, 0.16], [0.094, 0.05]], 9), CREAM); },
    /* A model of a molecule: colored balls on sticks */
    molecule(b) {
      const at = [[0, 0.32, 0, 0.12, RED], [0.24, 0.2, 0.06, 0.085, "#F7F4EC"], [-0.22, 0.22, 0.08, 0.09, BLU], [0.05, 0.54, -0.05, 0.08, "#F7F4EC"], [-0.42, 0.12, 0, 0.075, YEL]];
      [[0, 1], [0, 2], [0, 3], [2, 4]].forEach(([i, j]) => b.put(tube([at[i].slice(0, 3), at[j].slice(0, 3)], 0.026, 6), "#AEB9BC"));
      b.put(cyl(0.16, 0.05), DARK, 0, 0, 0).put(cyl(0.02, 0.26, 6), "#AEB9BC", 0, 0.03, 0);
      at.forEach(([x, y, z, r, c]) => b.put(r > 0.1 ? round() : K.bit(), c, x, y, z, 0, 0, 0, r, r, r));
    },
    /* A machine that spins test tubes */
    spinner(b) { b.put(turn([[0, 0.24], [0.16, 0.24], [0.19, 0.21], [0.25, 0.2], [0.29, 0.15], [0.29, 0.03], [0.26, 0], [0, 0]], 18), WHITE).put(turn([[0, 0.26], [0.12, 0.255], [0.165, 0.225]], 16), "#8CCBD8"); b.box(YEL, 0.09, 0.05, 0.03, 0.08, 0.09, 0.285, 0, 0, 0, 0.01).box(GRN, 0.06, 0.05, 0.03, -0.06, 0.09, 0.285, 0, 0, 0, 0.01); },
    stool(b, c) { b.put(cyl(0.24, 0.1, 18), c || "#8262B5", 0, 0.5, 0).put(cyl(0.045, 0.44, 8), "#AEB9BC", 0, 0.06, 0).put(turn([[0.05, 0.1], [0.2, 0.05], [0.26, 0.03], [0.26, 0], [0, 0]], 16), "#8C9AA0"); },
    /* A computer screen on a foot, with a few lines on it */
    monitor(b, c) {
      b.box(DARK, 0.56, 0.38, 0.05, 0, 0.36, 0, 0, -0.12, 0, 0.02).box(c || "#8FD0E2", 0.5, 0.32, 0.02, 0, 0.363, 0.03, 0, -0.12, 0, 0.005).put(cyl(0.035, 0.16, 8), GRAY, 0, 0.02, -0.03).put(cyl(0.14, 0.03, 14), GRAY);
      [[0.3, 0.44, CREAM], [0.22, 0.36, CREAM], [0.32, 0.28, "#FFE28A"]].forEach(([w, y, k]) => b.box(k, w, 0.035, 0.012, -0.21 + w / 2, y, 0.045 - (y - 0.36) * 0.12, 0, -0.12, 0, 0.002));
    },
    keys(b) { b.box("#E3E9EA", 0.44, 0.03, 0.16, 0, 0.015, 0, 0, 0, 0, 0.01).box(GRAY, 0.38, 0.012, 0.1, 0, 0.034, 0, 0, 0, 0, 0.003); },
    clipboard(b) { b.box(WOOD2, 0.26, 0.022, 0.36, 0, 0.012, 0, 0, 0, 0, 0.006).box(CREAM, 0.21, 0.012, 0.29, 0, 0.028, 0.015, 0, 0, 0, 0.002).box(GRAY, 0.11, 0.035, 0.045, 0, 0.032, -0.15, 0, 0, 0, 0.01); [-0.05, 0.01, 0.07].forEach((z) => b.box("#7FA9C9", 0.14, 0.006, 0.02, 0, 0.037, z)); },
    cup(b, c) { b.put(turn([[0.05, 0.03], [0.062, 0.16], [0.072, 0.155], [0.062, 0], [0, 0]], 10), c || TEAL); [[RED, -0.02, 0.2], [BLU, 0.025, -0.15], [YEL, 0, 0.05]].forEach(([k, x, a], i) => b.put(cyl(0.013, 0.24, 5), k, x, 0.03, (i - 1) * 0.02, 0, 0, a)); },
    bell(b) { b.put(cyl(0.09, 0.025, 14), DARK).put(turn([[0, 0.105], [0.05, 0.09], [0.08, 0.05], [0.083, 0.025]], 14), "#F3C74E").put(K.bit(), DARK, 0, 0.115, 0, 0, 0, 0, 0.018); },
    phone(b) { b.box(DARK, 0.22, 0.05, 0.24, 0, 0.03, 0, 0, 0.12, 0, 0.018).box(SLATE, 0.07, 0.05, 0.26, -0.06, 0.08, 0, 0, 0.12, 0, 0.022).box("#A9DFEC", 0.09, 0.012, 0.06, 0.045, 0.068, -0.05, 0, 0.12, 0, 0.002); },
    papers(b, c) { b.box(CREAM, 0.24, 0.05, 0.32, 0, 0.025, 0, 0, 0, 0, 0.004).box("#EFEBDD", 0.24, 0.014, 0.32, 0.015, 0.056, 0.01, 0.16, 0, 0, 0.002).box(c || BLU, 0.1, 0.01, 0.05, 0.01, 0.066, -0.06, 0.16, 0, 0, 0.002); },
    mug(b, c) { b.put(turn([[0, 0.1], [0.05, 0.1], [0.055, 0.13], [0.066, 0.125], [0.062, 0], [0, 0]], 10), c || RED).put(tube([[0.055, 0.1, 0], [0.105, 0.09, 0], [0.105, 0.045, 0], [0.055, 0.03, 0]], 0.012, 5), c || RED); },
    lamp(b) { b.put(cyl(0.11, 0.03, 14), DARK).put(tube([[0, 0.02, 0], [-0.08, 0.2, 0], [0.02, 0.38, 0.02]], 0.018, 6), GRAY).put(turn([[0.04, 0.1], [0.06, 0.08], [0.14, -0.04], [0.125, -0.04]], 14), YEL, 0.05, 0.36, 0.03, 0, 0, -0.5); },
    /* Leaves in a pot, about 0.4 tall */
    sprout(b, pot) { b.put(turn([[0, 0.13], [0.08, 0.13], [0.09, 0.15], [0.105, 0.145], [0.075, 0], [0, 0]], 10), pot || "#D9744F"); leafy(b, 0.12, [[0.0, 7, 0.24, 0.1, 0.5], [0.05, 5, 0.2, 0.09, 0.95]], 6); },
    box(b, c, w, h, d) { b.box(c || CARD, w || 0.4, h || 0.28, d || 0.34, 0, (h || 0.28) / 2, 0, 0, 0, 0, 0.018).box("#EFD9AE", 0.07, 0.012, (d || 0.34) + 0.004, 0, h || 0.28, 0, 0, 0, 0, 0.002).box(CREAM, 0.13, 0.09, 0.012, (w || 0.4) * 0.22, (h || 0.28) * 0.5, (d || 0.34) / 2 + 0.004, 0, 0, 0, 0.002); },
    basket(b, c) { b.put(turn([[0.15, 0.05], [0.2, 0.22], [0.225, 0.215], [0.17, 0], [0, 0]], 14), c || "#E4B878").put(turn([[0, 0.07], [0.16, 0.06]], 12), "#A9793F"); },
    towels(b, list) { (list || [TEAL, CREAM, "#9CC7E8"]).forEach((c, i) => b.box(c, 0.36, 0.085, 0.28, (i % 2) * 0.012, 0.045 + i * 0.088, 0, 0, 0, 0, 0.035)); },
    globe(b) { b.put(cyl(0.11, 0.035, 14), WOOD2).put(tube([[0, 0.03, 0], [-0.03, 0.09, 0]], 0.02, 6), WOOD2).put(K.surf(14, 9, (u, v) => { const a = u * TAU, p = v * Math.PI; return [Math.cos(a) * Math.sin(p) * 0.15, 0.24 + Math.cos(p) * 0.15, -Math.sin(a) * Math.sin(p) * 0.15]; }, true, (u, v) => (K.noise(u * 7 + 2, v * 5 + 4) > 0.55 ? rgb("#6DBB62") : rgb("#5BB0E4"))), null, 0, 0, 0, 0, 0, 0.3); },
    /* A stone bowl for grinding medicine */
    mortar(b) { b.put(turn([[0, 0.06], [0.09, 0.09], [0.125, 0.17], [0.15, 0.165], [0.12, 0.07], [0.075, 0.03], [0.1, 0], [0, 0]], 14), "#E9EDEE").put(tube([[0.01, 0.08, 0], [0.12, 0.27, 0.03]], (v) => 0.032 - v * 0.012, 7), "#D5DCDE"); },
    /* A paper bag with a green cross */
    bag(b) { b.box("#F2E3C4", 0.24, 0.3, 0.14, 0, 0.15, 0, 0, 0, 0, 0.02).box("#E3CFA6", 0.25, 0.05, 0.15, 0, 0.3, 0, 0, 0, 0, 0.012); cross(b, GRN, 0.12, 0, 0.15, 0.072); },
    /* A tray for counting pills */
    tray(b) { b.box(BLU, 0.44, 0.03, 0.3, 0, 0.015, 0, 0, 0, 0, 0.01).box("#8CC3EE", 0.38, 0.012, 0.24, 0, 0.032, 0, 0, 0, 0, 0.002); for (let i = 0; i < 8; i++) b.box(i % 2 ? WHITE : "#FFD7DC", 0.045, 0.024, 0.035, -0.12 + (i % 4) * 0.08, 0.05, i < 4 ? -0.045 : 0.04, i); },
    dumbbell(b, c) { b.put(cyl(0.022, 0.26, 6), GRAY, -0.13, 0, 0, 0, 0, -HALF); [-0.13, 0.07].forEach((x) => b.put(turn([[0, 0.07], [0.06, 0.07], [0.075, 0.055], [0.075, 0.015], [0.06, 0], [0, 0]], 7), c, x, 0, 0, 0, 0, -HALF)); }
  };
  /* Leaves that bend up and out from a middle. rows: [[height, how many, length, width, how upright], ...] */
  function leafy(b, y, rows, seed, dark, lite) {
    const r = V.rnd(seed || 5), a = rgb(dark || "#3C8A4A"), c = rgb(lite || "#8CCB62");
    rows.forEach(([dy, n, len, wide, up], j) => {
      for (let i = 0; i < n; i++) {
        const t = (i + (j % 2) * 0.5 + r() * 0.3) / n * TAU, L = len * (0.88 + r() * 0.24), tilt = up + (r() - 0.5) * 0.2, k = K.blend(a, c, Math.min(1, j / Math.max(1, rows.length) + r() * 0.5));
        b.put(blade(), k, 0, y + dy, 0, t, 0, tilt, L, L, wide / 0.42);
      }
    });
  }
  /* One leaf, thick enough to show from both sides, reaching out along +x */
  let bladeG; const blade = () => bladeG || (bladeG = K.surf(4, 4, (u, v) => { const a = u * TAU, w = Math.sin(Math.pow(v, 0.7) * Math.PI) * 0.21 + (v < 0.12 ? 0.02 : 0); return [v, Math.sin(v * 2.4) * 0.2 - v * v * 0.14 + Math.sin(a) * 0.03 * (1 - v) + Math.abs(Math.cos(a)) * w * 0.25, -Math.cos(a) * w]; }, true));
  C.leafy = leafy;

  /* A row of low cabinets with doors and a worktop. wide is its length. */
  const counter = (b, wide, doors, top, door, pull) => {
    b.box(GRAY, wide - 0.12, 0.12, 0.62, 0, 0.06, -0.24, 0, 0, 0, 0.02).box(WHITE, wide - 0.04, 0.68, 0.74, 0, 0.45, -0.23, 0, 0, 0, 0.03);
    const w = (wide - 0.1) / doors;
    for (let i = 0; i < doors; i++) { const x = (i - (doors - 1) / 2) * w; b.box(door || "#DDEAE8", w - 0.06, 0.54, 0.05, x, 0.44, 0.145, 0, 0, 0, 0.02).box(pull || TEAL, 0.05, 0.16, 0.05, x + (i % 2 ? -1 : 1) * (w / 2 - 0.09), 0.56, 0.18, 0, 0, 0, 0.02); }
    b.box(top || SLATE, wide, 0.09, 0.86, 0, 0.83, -0.2, 0, 0, 0, 0.03);
  };
  /* A case of shelves 1.9 wide. boards: the heights of its shelves, the last one being the top. */
  const rack = (b, boards, frame, side, back) => {
    const top = boards[boards.length - 1];
    [-0.93, 0.93].forEach((x) => b.box(side, 0.07, top, 0.5, x, top / 2, -0.36, 0, 0, 0, 0.025));
    if (back) b.box(back, 1.84, top - 0.06, 0.05, 0, top / 2, -0.59, 0, 0, 0, 0.015);
    boards.forEach((y) => b.box(frame, 1.92, 0.06, 0.52, 0, y, -0.35, 0, 0, 0, 0.02));
  };
  /* n things in a row, centered */
  const row = (b, n, gap, x, y, z, size, fn) => { for (let i = 0; i < n; i++) b.at(x + (i - (n - 1) / 2) * gap, y, z, 0, size, () => fn(i)); };
  const wheels = (b, x, z, r) => [-x, x].forEach((a) => [-z, z].forEach((c) => b.put(cyl(r || 0.055, 0.06, 8), DARK, a - 0.03, r || 0.055, c, 0, 0, -HALF)));
  const padded = (b, c, w, h, d, x, y, z, rz) => b.box(c, w, h, d, x, y, z, 0, 0, rz || 0, Math.min(w, h, d) * 0.42);

  const legs = (b, x) => b.box(GRAY, 0.06, 0.28, 0.08, x, 0.14, -0.12, 0, 0, 0, 0.015).box(GRAY, 0.08, 0.05, 0.56, x, 0.03, -0.12, 0, 0, 0, 0.015);
  const seat = (b, c, x) => {
    padded(b, c, 0.72, 0.15, 0.64, x, 0.4, -0.1); b.box(c, 0.72, 0.56, 0.14, x, 0.76, -0.44, 0, -0.14, 0, 0.055);
    [-0.39, 0.39].forEach((a) => b.box(WOOD, 0.07, 0.06, 0.46, x + a, 0.62, -0.14, 0, 0, 0, 0.02).box(GRAY, 0.045, 0.24, 0.05, x + a, 0.48, 0.02, 0, 0, 0, 0.012));
  };

  /* ---------- Furniture ---------- */
  const DRAW = C.DRAW = {
    /* --- Lab --- */
    bench(b) {
      counter(b, 2.92, 6);
      /* a shelf over the back of the worktop */
      [-1.36, 0, 1.36].forEach((x) => b.box(STEEL, 0.05, 0.56, 0.05, x, 1.13, -0.55, 0, 0, 0, 0.015));
      b.box(WHITE, 2.86, 0.05, 0.24, 0, 1.42, -0.51, 0, 0, 0, 0.02);
      [[-1.2, RED], [-0.97, YEL], [-0.74, BLU], [0.55, GRN], [0.78, PUR]].forEach(([x, c]) => b.at(x, 1.44, -0.51, 0, 0.92, () => THING.bottle(b, c)));
      b.box("#9FD3E0", 0.62, 0.2, 0.18, -0.1, 1.54, -0.51, 0, 0, 0, 0.03).box(CREAM, 0.34, 0.11, 0.02, -0.1, 1.54, -0.415, 0, 0, 0, 0.006);
      b.box("#F2C36B", 0.32, 0.16, 0.18, 1.14, 1.52, -0.51, 0, 0, 0, 0.03);
      b.at(-1.02, 0.875, -0.12, 0.35, 1.28, () => THING.microscope(b));
      b.at(-0.28, 0.875, -0.22, 0, 1.12, () => THING.tubes(b));
      b.at(0.36, 0.875, -0.2, 0, 1.15, () => THING.flask(b, "#3FBF9B")).at(0.72, 0.875, -0.06, 0, 1.1, () => THING.beaker(b, "#4AA3E0")).at(1.1, 0.875, -0.22, 0, 1.0, () => THING.spinner(b));
      b.box(CREAM, 0.3, 0.025, 0.22, -0.44, 0.888, 0.1, 0.12, 0, 0, 0.005).box(YEL, 0.2, 0.025, 0.025, -0.2, 0.892, 0.13, 0.5, 0, 0, 0.005);
    },
    /* The same bench without the shelf over it, 2 wide. Waiting Room's Lab is small. */
    minibench(b) { counter(b, 2.0, 4); b.at(-0.66, 0.875, -0.16, 0.3, 1.3, () => THING.microscope(b)).at(0.05, 0.875, -0.3, 0, 1.0, () => THING.tubes(b)).at(0.62, 0.875, -0.22, 0, 1.2, () => THING.flask(b, "#3FBF9B")); },
    fridge(b) {
      b.box("#E9EFEE", 0.88, 1.56, 0.74, 0, 0.8, -0.24, 0, 0, 0, 0.07).box(GRAY, 0.76, 0.08, 0.6, 0, 0.04, -0.24, 0, 0, 0, 0.02);
      b.box(DARK, 0.7, 1.1, 0.04, 0, 0.86, 0.125, 0, 0, 0, 0.03).box(SKY, 0.62, 1.02, 0.04, 0, 0.86, 0.14, 0, 0, 0, 0.03);
      [0.48, 0.82, 1.16].forEach((y, j) => { b.box("#F4FBFD", 0.6, 0.03, 0.04, 0, y - 0.02, 0.155, 0, 0, 0, 0.008); [-0.21, -0.07, 0.07, 0.21].forEach((x, i) => b.box(ODD(i + j * 2), 0.09, 0.15, 0.03, x, y + 0.07, 0.157, 0, 0, 0, 0.012)); });
      b.box(STEEL, 0.05, 0.5, 0.06, 0.37, 0.86, 0.18, 0, 0, 0, 0.02);
      b.box(BLU, 0.3, 0.03, 0.3, 0, 1.59, -0.2, 0, 0, 0, 0.01);
      [0, 1, 2].forEach((i) => b.box("#FFFFFF", 0.2, 0.02, 0.035, 0, 1.61, -0.2, i * Math.PI / 3, 0, 0, 0.004));
    },
    /* --- Shelves, one kind for each room that has them --- */
    shelf(b, o) {
      if (o && o.low) { rack(b, [0.1, 0.52, 0.92], WOOD, WOOD2, "#E3BE8E"); b.at(-0.55, 0.95, -0.3, 0.3, 1, () => THING.molecule(b)).at(0.1, 0.95, -0.3, 0, 1.1, () => THING.tubes(b)).at(0.68, 0.95, -0.32, 0, 1.2, () => THING.flask(b, "#4AA3E0")); return; }
      rack(b, [0.1, 0.56, 1.0, 1.42], WOOD, WOOD2, "#E3BE8E");
      [[TEAL, -0.62], ["#F2C36B", -0.02], ["#9A7CC6", 0.58]].forEach(([c, x]) => b.box(c, 0.5, 0.32, 0.4, x, 0.3, -0.34, 0, 0, 0, 0.05).box(CREAM, 0.24, 0.12, 0.02, x, 0.31, -0.13, 0, 0, 0, 0.006));
      row(b, 7, 0.25, 0, 0.59, -0.3, 1.05, (i) => THING.bottle(b, ODD(i), i % 2 ? WHITE : DARK));
      books(b, -0.82, 1.03, -0.34, [[RED, 0.09, 0.3], [BLU, 0.11, 0.26], [GRN, 0.08, 0.3], [YEL, 0.1, 0.26], ["#8262B5", 0.09, 0.3]]);
      b.at(-0.02, 1.03, -0.32, 0, 0.85, () => THING.flask(b, "#F28C5A")).at(0.34, 1.03, -0.32, 0, 0.9, () => THING.beaker(b, PUR)).at(0.68, 1.03, -0.32, 0, 0.8, () => THING.flask(b, "#4AA3E0"));
      b.at(-0.42, 1.45, -0.33, 0.3, 1.0, () => THING.molecule(b));
      b.box("#CFE6EA", 0.62, 0.26, 0.36, 0.5, 1.58, -0.35, 0, 0, 0, 0.04).box(TEAL, 0.66, 0.06, 0.4, 0.5, 1.72, -0.35, 0, 0, 0, 0.02);
    },
    /* The Pharmacy's: rows of medicine bottles and boxes. o.n turns the colors, so shelves side by side differ. */
    medicine(b, o) {
      const n = (o && o.n) || 0, box = (i, w, h) => { b.box(ODD(i + n), w, h, 0.26, 0, h / 2, 0, 0, 0, 0, 0.012).box(CREAM, w, h * 0.34, 0.012, 0, h * 0.5, 0.131); };
      if (o && o.low) {
        rack(b, [0.1, 0.5, 0.88], WHITE, "#8CC48E", "#DDEFDD");
        row(b, 8, 0.225, 0, 0.91, -0.44, 1.1, (i) => THING.pills(b, i % 3 === n % 3 ? "#EAF2F4" : AMBER, i % 3 === n % 3 ? ODD(i + n) : WHITE));
        row(b, 4, 0.44, 0, 0.91, -0.2, 1, (i) => box(i + 1, 0.3, 0.13));
        return;
      }
      rack(b, [0.1, 0.5, 0.88, 1.24], WHITE, "#8CC48E", "#DDEFDD");
      row(b, 5, 0.35, 0, 0.13, -0.32, 1, (i) => box(i, 0.29, 0.25));
      row(b, 7, 0.245, 0, 0.53, -0.28, 1.05, () => THING.pills(b));
      row(b, 3, 0.2, -0.65, 0.91, -0.3, 1, (i) => box(i + 2, 0.16, 0.24));
      row(b, 5, 0.23, 0.28, 0.91, -0.28, 0.98, (i) => THING.pills(b, "#EAF2F4", ODD(i + n + 1)));
      if (n % 2) { b.at(-0.6, 1.27, -0.34, 0, 1.1, () => THING.basket(b)).at(-0.66, 1.36, -0.34, 0.4, 0.9, () => THING.pills(b)).at(-0.53, 1.36, -0.3, 0, 0.9, () => THING.pills(b, "#EAF2F4", BLU)); row(b, 4, 0.24, 0.42, 1.27, -0.34, 1.15, (i) => THING.bottle(b, ODD(i + 3))); }
      else { row(b, 3, 0.22, -0.6, 1.27, -0.34, 1.2, (i) => THING.bottle(b, ODD(i + 1), WHITE)); b.at(0.12, 1.27, -0.36, 0, 1, () => box(3, 0.4, 0.2)).at(0.66, 1.27, -0.34, 0, 1.3, () => THING.mortar(b)); }
    },
    /* The Supplies room's: a steel rack of boxes, towels, and bottles */
    supplies(b, o) {
      const n = (o && o.n) || 0;
      if (o && o.low) { rack(b, [0.12, 0.5, 0.88], STEEL, GRAY); b.at(-0.62, 0.91, -0.34, 0, 1.15, () => THING.box(b)).at(-0.08, 0.91, -0.34, 0, 1.15, () => THING.towels(b)).at(0.5, 0.91, -0.34, 0.1, 1.2, () => THING.box(b, "#9FD3E0")); return; }
      rack(b, [0.12, 0.55, 0.98, 1.38], STEEL, GRAY);
      row(b, 3, 0.58, 0, 0.15, -0.35, 1.15, (i) => THING.box(b, [CARD, "#C99B63", "#E0BB8A"][(i + n) % 3]));
      row(b, 4, 0.44, 0, 0.58, -0.35, 1.05, (i) => THING.towels(b, i % 2 ? [CREAM, "#9CC7E8", CREAM] : [TEAL, "#CFE8E4", TEAL]));
      row(b, 4, 0.2, -0.55, 1.01, -0.32, 1, (i) => THING.bottle(b, i % 2 ? "#6FD0A8" : "#8CC3EE", WHITE));
      row(b, 2, 0.4, 0.45, 1.01, -0.34, 0.85, (i) => THING.box(b, i ? "#F2C36B" : "#9FD3E0"));
      b.at(-0.5, 1.41, -0.35, 0.08, 1.2, () => THING.box(b, CARD, 0.5, 0.22)).at(0.45, 1.41, -0.34, 0, 1.2, () => THING.basket(b, TEAL)).at(0.45, 1.47, -0.34, 0.3, 0.75, () => THING.towels(b));
    },
    /* The Office's: books, a globe, and a plant */
    bookcase(b, o) {
      const some = (x, y, n, off) => books(b, x, y, -0.36, Array.from({ length: n }, (_, i) => [[RED, BLU, "#F2C36B", GRN, "#8262B5", ORG, TEAL][(i * 3 + off) % 7], 0.075 + ((i * 5 + off) % 3) * 0.018, 0.25 + ((i * 7 + off) % 3) * 0.03]));
      if (o && o.low) { rack(b, [0.1, 0.5, 0.9], WOOD, WOOD2, "#E3BE8E"); b.at(-0.62, 0.93, -0.32, 0, 1.3, () => THING.globe(b)).at(0.62, 0.93, -0.34, 0, 1.3, () => THING.sprout(b, BLU)); some(-0.32, 0.93, 6, 1); return; }
      rack(b, [0.1, 0.53, 0.96, 1.38], WOOD, WOOD2, "#E3BE8E");
      some(-0.86, 0.13, 9, 0); b.at(0.42, 0.13, -0.33, 0, 1, () => THING.box(b, "#9FD3E0", 0.56, 0.3));
      some(-0.86, 0.56, 6, 4); some(0.12, 0.56, 7, 2);
      b.at(-0.62, 0.99, -0.32, 0, 1, () => THING.globe(b)); some(-0.3, 0.99, 10, 5);
      b.at(-0.56, 1.41, -0.34, 0, 1.5, () => THING.sprout(b, BLU)).at(0.52, 1.41, -0.34, 0.1, 1.15, () => THING.box(b, "#F2C36B", 0.46, 0.2));
    },
    sink(b) {
      counter(b, 0.96, 2, "#E9EFEE");
      b.box("#AEBDC1", 0.6, 0.03, 0.46, 0, 0.872, -0.14, 0, 0, 0, 0.012).box("#6E858D", 0.5, 0.02, 0.36, 0, 0.885, -0.14, 0, 0, 0, 0.008).box("#8FD0E2", 0.42, 0.014, 0.28, 0, 0.894, -0.13, 0, 0, 0, 0.006);
      b.put(tube([[0, 0.87, -0.46], [0, 1.12, -0.47], [0, 1.22, -0.4], [0, 1.22, -0.27], [0, 1.13, -0.22]], 0.035, 8), "#DCE5E7");
      [-0.13, 0.13].forEach((x, i) => b.put(cyl(0.04, 0.06), i ? BLU : RED, x, 0.87, -0.46));
      b.at(0.36, 0.87, -0.36, 0, 0.85, () => THING.bottle(b, "#6FD0A8", WHITE)).put(cyl(0.1, 0.24, 14), CREAM, -0.36, 0.87, -0.4);
    },
    /* --- Front Desk and Office --- */
    desk(b) {
      b.box(GRAY, 2.78, 0.1, 0.6, 0, 0.05, -0.18, 0, 0, 0, 0.02).box("#E3BE8E", 2.86, 0.72, 0.66, 0, 0.44, -0.18, 0, 0, 0, 0.05);
      [-0.94, 0, 0.94].forEach((x) => b.box("#F3D9B4", 0.8, 0.46, 0.04, x, 0.44, 0.16, 0, 0, 0, 0.012));
      b.box(TEAL, 2.88, 0.07, 0.69, 0, 0.74, -0.18, 0, 0, 0, 0.02).box(CREAM, 2.96, 0.08, 0.82, 0, 0.83, -0.16, 0, 0, 0, 0.03);
      cross(b, RED, 0.26, 0, 0.45, 0.185);
      b.at(0.42, 0.87, -0.32, 0, 1.12, () => THING.monitor(b)).at(0.42, 0.87, 0.02, 0, 0.95, () => THING.keys(b)).at(1.02, 0.87, -0.26, -0.2, 1.15, () => THING.phone(b));
      b.at(-0.36, 0.87, -0.06, 0.15, 1.05, () => THING.clipboard(b)).at(-0.06, 0.87, 0.04, 0, 1.1, () => THING.bell(b)).at(-0.72, 0.87, -0.34, 0, 1.1, () => THING.cup(b, BLU)).at(-1.16, 0.87, -0.3, 0, 1.45, () => THING.sprout(b));
      /* leaflets in a stand */
      b.box(WHITE, 0.4, 0.1, 0.16, -0.32, 0.92, -0.4, 0, 0, 0, 0.012); [RED, GRN, YEL].forEach((c, i) => b.box(c, 0.1, 0.2, 0.03, -0.44 + i * 0.12, 1.0, -0.4, 0, -0.2, 0, 0.004));
    },
    /* A plain desk to sit at. o.play adds colored blocks in place of the papers. */
    workdesk(b, o) {
      [-1.02, 1.02].forEach((x) => b.box(WOOD2, 0.62, 0.74, 0.62, x, 0.38, -0.22, 0, 0, 0, 0.03)); [-1.02, 1.02].forEach((x) => [0.2, 0.45, 0.68].forEach((y) => b.box("#E3BE8E", 0.52, 0.2, 0.04, x, y - 0.02, 0.1, 0, 0, 0, 0.012).box(STEEL, 0.16, 0.035, 0.03, x, y, 0.13, 0, 0, 0, 0.006)));
      b.box(WOOD, 2.86, 0.09, 0.8, 0, 0.8, -0.2, 0, 0, 0, 0.03);
      b.at(-0.12, 0.845, -0.34, 0, 1.1, () => THING.monitor(b, o && o.play ? "#C9B6E8" : null)).at(-0.12, 0.845, -0.02, 0, 0.95, () => THING.keys(b)).at(-1.14, 0.845, -0.32, 0, 1.25, () => THING.lamp(b)).at(0.36, 0.845, -0.06, 0, 1.1, () => THING.mug(b, o && o.play ? PUR : RED));
      if (o && o.play) [[0.8, 0, 0.0, RED], [1.0, 0, -0.08, YEL], [0.9, 0.16, -0.04, BLU], [1.2, 0, -0.32, GRN], [0.68, 0, -0.3, PUR]].forEach(([x, y, z, c], i) => b.box(c, 0.16, 0.16, 0.16, x, 0.925 + y, z, i * 0.5, 0, 0, 0.02));
      else b.at(0.82, 0.845, -0.16, 0.1, 1.1, () => THING.papers(b)).at(1.14, 0.845, -0.3, 0, 1.15, () => THING.cup(b, GRN)).at(-0.72, 0.845, -0.05, -0.2, 1, () => THING.clipboard(b));
    },
    /* Two padded chairs on one frame. Backs go against the wall. */
    chairs(b, o) {
      const c = (o && o.c) || "#4FA9A6";
      b.box(GRAY, 1.72, 0.06, 0.08, 0, 0.28, -0.12, 0, 0, 0, 0.015); [-0.8, 0.8].forEach((x) => legs(b, x)); [-0.45, 0.45].forEach((x) => seat(b, c, x));
    },
    /* One chair by itself, for Waiting Room */
    chair(b, o) { b.box(GRAY, 0.7, 0.06, 0.08, 0, 0.28, -0.12, 0, 0, 0, 0.015); [-0.33, 0.33].forEach((x) => legs(b, x)); seat(b, (o && o.c) || "#4FA9A6", 0); },
    plant(b, o) {
      const n = (o && o.n) || 0;
      b.put(turn([[0, 0.34], [0.23, 0.34], [0.25, 0.4], [0.3, 0.39], [0.3, 0.33], [0.2, 0.0], [0, 0]], 16), ["#F0EDE4", "#E58A5B", TEAL][n % 3]).put(turn([[0, 0.36], [0.24, 0.35]], 12), "#7A5236");
      if (n % 2) { b.put(tube([[0, 0.3, 0], [0.02, 0.66, 0.01]], 0.035, 6), "#8A5F40"); leafy(b, 0.36, [[0, 8, 0.42, 0.17, 0.55], [0.2, 7, 0.44, 0.18, 0.65], [0.4, 6, 0.4, 0.16, 0.95]], n + 3); }
      else leafy(b, 0.34, [[0, 9, 0.5, 0.13, 0.75], [0.04, 7, 0.64, 0.13, 1.1], [0.08, 4, 0.72, 0.12, 1.35]], n + 3, "#2F7D55", "#9BD27A");
    },
    /* --- Rooms with a patient bed --- */
    bed(b, o) {
      const c = (o && o.c) || "#6FA6DC", W = 1.84;
      b.box(GRAY, W - 0.3, 0.1, 0.46, 0, 0.05, -0.14, 0, 0, 0, 0.02).box(WHITE, W - 0.14, 0.4, 0.62, 0, 0.29, -0.14, 0, 0, 0, 0.04);
      [-0.42, 0.42].forEach((x) => b.box("#DDEAE8", 0.72, 0.26, 0.04, x, 0.3, 0.18, 0, 0, 0, 0.012).box(STEEL, 0.24, 0.04, 0.04, x, 0.36, 0.21, 0, 0, 0, 0.012));
      padded(b, c, W, 0.17, 0.8, 0, 0.57, -0.14); b.box(c, 0.56, 0.15, 0.78, -0.62, 0.71, -0.14, 0, 0, -0.32, 0.06);
      /* a paper sheet down the middle, a pillow, and a folded blanket */
      b.box("#FFFFFF", 1.26, 0.02, 0.5, 0.24, 0.664, -0.14, 0, 0, 0, 0.004).box("#FFFFFF", 0.02, 0.24, 0.5, W / 2 + 0.005, 0.56, -0.14, 0, 0, 0, 0.004);
      padded(b, "#FFFFFF", 0.32, 0.13, 0.54, -0.64, 0.83, -0.14, -0.32);
      b.box("#FFE9B8", 0.34, 0.09, 0.56, 0.6, 0.715, -0.14, 0, 0, 0, 0.035).box("#F2C36B", 0.35, 0.03, 0.2, 0.6, 0.766, -0.14, 0, 0, 0, 0.008);
      if (o && o.step) b.box(GRAY, 0.44, 0.17, 0.24, 0.34, 0.09, 0.33, 0, 0, 0, 0.03).box(DARK, 0.38, 0.02, 0.18, 0.34, 0.18, 0.33, 0, 0, 0, 0.005);
      if (o && o.curtain) C.curtain(b, o.curtain * 0.96);
      if (o && o.xray) {   // the arm of the X-ray camera, over the bed
        b.box("#DCE4E6", 0.26, 1.42, 0.2, 0.18, 0.71, -0.58, 0, 0, 0, 0.05).box("#B9C6CA", 0.18, 0.13, 0.62, 0.18, 1.32, -0.34, 0, 0, 0, 0.04);
        b.box("#F4F7F7", 0.46, 0.24, 0.42, 0.18, 1.26, -0.04, 0, 0, 0, 0.07).put(cyl(0.12, 0.09, 14), DARK, 0.18, 1.06, -0.04).box(YEL, 0.16, 0.012, 0.2, 0.18, 1.385, -0.04, 0, 0, 0, 0.003);
        b.box("#4A5F69", 0.5, 0.03, 0.42, 0.18, 0.685, -0.14, 0, 0, 0, 0.008).box("#BFE9F5", 0.38, 0.012, 0.3, 0.18, 0.705, -0.14, 0, 0, 0, 0.002);
      }
    },
    cabinet(b, o) {
      const c = (o && o.c) || TEAL;
      b.box(GRAY, 0.74, 0.1, 0.5, 0, 0.05, -0.2, 0, 0, 0, 0.02).box(WHITE, 0.86, 1.16, 0.62, 0, 0.67, -0.2, 0, 0, 0, 0.05).box(c, 0.9, 0.07, 0.66, 0, 1.24, -0.2, 0, 0, 0, 0.025);
      [-0.205, 0.205].forEach((x) => { b.box("#E3EEEC", 0.37, 0.56, 0.04, x, 0.86, 0.115, 0, 0, 0, 0.012).box(c, 0.04, 0.16, 0.04, x * 0.3, 0.84, 0.15, 0, 0, 0, 0.012); });
      [0.2, 0.42].forEach((y) => b.box("#E3EEEC", 0.78, 0.19, 0.04, 0, y, 0.115, 0, 0, 0, 0.012).box(c, 0.22, 0.04, 0.04, 0, y + 0.02, 0.15, 0, 0, 0, 0.012));
      cross(b, RED, 0.2, 0.205, 0.98, 0.142);
    },
    /* A scale to stand on, in front of a chart that shows how tall you are */
    scale(b) {
      b.box("#FFE28A", 0.42, 1.5, 0.06, 0, 0.77, -0.56, 0, 0, 0, 0.02).box(CREAM, 0.3, 1.36, 0.02, 0, 0.76, -0.525, 0, 0, 0, 0.004);
      for (let i = 0; i < 12; i++) b.box(ODD(Math.floor(i / 3)), i % 3 ? 0.12 : 0.22, 0.03, 0.014, i % 3 ? -0.09 : -0.04, 0.2 + i * 0.105, -0.51);
      b.box(RED, 0.4, 0.05, 0.3, 0, 1.33, -0.42, 0, 0, 0, 0.015);
      b.box(SLATE, 0.62, 0.1, 0.58, 0, 0.05, -0.02, 0, 0, 0, 0.04).box("#AFC3CA", 0.5, 0.02, 0.44, 0, 0.105, 0.0, 0, 0, 0, 0.006);
      b.box(STEEL, 0.06, 0.95, 0.06, 0.29, 0.52, -0.26, 0, 0, 0, 0.02).box(WHITE, 0.28, 0.2, 0.09, 0.26, 1.05, -0.24, 0, -0.5, 0, 0.035).box("#9BE0B0", 0.19, 0.11, 0.02, 0.26, 1.065, -0.19, 0, -0.5, 0, 0.004);
    },
    /* A cart with a screen, a keyboard, and a drawer. o.c is its color. */
    machine(b, o) {
      const c = (o && o.c) || TEAL;
      wheels(b, 0.26, 0.2); b.box(GRAY, 0.66, 0.07, 0.52, 0, 0.14, -0.14, 0, 0, 0, 0.025).box(WHITE, 0.56, 0.5, 0.46, 0, 0.44, -0.16, 0, 0, 0, 0.05).box(c, 0.46, 0.14, 0.04, 0, 0.54, 0.08, 0, 0, 0, 0.015).box("#DDEAE8", 0.46, 0.18, 0.04, 0, 0.34, 0.08, 0, 0, 0, 0.015);
      b.box(c, 0.66, 0.06, 0.56, 0, 0.72, -0.12, 0, 0, 0, 0.025).at(0, 0.75, 0.04, 0, 0.95, () => THING.keys(b));
      b.box(STEEL, 0.07, 0.4, 0.07, 0, 0.92, -0.32, 0, 0, 0, 0.02).box(WHITE, 0.68, 0.48, 0.12, 0, 1.24, -0.28, 0, -0.42, 0, 0.05).box("#17414C", 0.58, 0.38, 0.03, 0, 1.262, -0.222, 0, -0.42, 0, 0.01);
      /* a line of dots and bars on the screen */
      b.at(0, 1.262, -0.18, 0, 1, () => { [[-0.2, 0.08], [-0.12, 0.16], [-0.04, 0.1], [0.04, 0.22], [0.12, 0.14], [0.2, 0.2]].forEach(([x, h], i) => b.box(i % 2 ? "#FFE28A" : "#7BE3B4", 0.045, h, 0.012, x, h / 2 * 0.91 - 0.13, (0.13 - h / 2) * 0.42 - 0.012, 0, -0.42, 0, 0.002)); });
      b.put(tube([[0.28, 0.66, 0.02], [0.4, 0.5, 0.1], [0.38, 0.24, 0.06], [0.3, 0.3, 0.12]], 0.02, 6), c);
    },
    /* A light box with a picture of a hand's bones */
    lightbox(b) {
      wheels(b, 0.28, 0.2); b.box(GRAY, 0.7, 0.08, 0.5, 0, 0.14, -0.2, 0, 0, 0, 0.03).box(STEEL, 0.1, 0.8, 0.1, 0, 0.55, -0.32, 0, 0, 0, 0.03);
      b.at(0, 1.12, -0.26, 0, 1, () => {
        b.box(WHITE, 0.86, 0.74, 0.12, 0, 0, 0, 0, -0.4, 0, 0.05).box("#1E4456", 0.76, 0.64, 0.03, 0, 0.02, 0.055, 0, -0.4, 0, 0.01);
        const bone = (x, y, l, a, w) => b.box("#DDF5FF", w || 0.05, l, 0.014, x, y * 0.92 + 0.02, 0.075 - y * 0.39, 0, -0.4, a || 0, 0.003);
        [-0.13, -0.045, 0.04, 0.125].forEach((x, i) => { const up = [0, 0.03, 0.02, -0.02][i], a = [0.14, 0.04, -0.05, -0.15][i]; bone(x, -0.04 + up, 0.12, a); bone(x * 1.18, 0.08 + up, 0.09, a); bone(x * 1.34, 0.18 + up, 0.07, a); });
        bone(-0.21, -0.07, 0.1, 0.8); bone(-0.28, 0.0, 0.08, 0.6); bone(-0.03, -0.17, 0.16, HALF, 0.09); bone(-0.03, -0.26, 0.08, 0, 0.12);
      });
    },
    /* A bed on wheels, 3 squares long */
    stretcher(b, o) {
      const c = (o && o.c) || "#6FA6DC";
      [-0.78, 0.78].forEach((x) => [-0.4, 0.12].forEach((z) => b.put(cyl(0.09, 0.06, 10), DARK, x - 0.03, 0.09, z, 0, 0, -HALF).box(STEEL, 0.05, 0.4, 0.05, x, 0.33, z, 0, 0, 0, 0.012)));
      b.box(STEEL, 1.9, 0.06, 0.62, 0, 0.5, -0.14, 0, 0, 0, 0.02); padded(b, c, 2.0, 0.15, 0.66, 0, 0.6, -0.14); padded(b, "#FFFFFF", 0.36, 0.13, 0.5, -0.76, 0.73, -0.14); b.box("#FFFFFF", 1.1, 0.03, 0.68, 0.38, 0.682, -0.14, 0, 0, 0, 0.01).box("#BFDDF2", 1.12, 0.035, 0.2, 0.0, 0.69, -0.14, HALF, 0, 0, 0.01);
      [-0.5, 0.22].forEach((z) => { b.put(tube([[-0.5, 0.56, z], [-0.5, 0.86, z], [-0.42, 0.9, z], [0.42, 0.9, z], [0.5, 0.86, z], [0.5, 0.56, z]], 0.022, 6), "#DCE5E7"); });
      b.at(1.24, 0, -0.3, 0, 1, () => PIECE.drip(b));
    },
    /* A trolley with drawers and a tray of things on top */
    trolley(b, o) {
      wheels(b, 0.28, 0.18); b.box((o && o.c) || "#E58A7C", 0.72, 0.66, 0.5, 0, 0.48, -0.16, 0, 0, 0, 0.04).box(WHITE, 0.78, 0.05, 0.56, 0, 0.84, -0.16, 0, 0, 0, 0.018);
      [0.28, 0.48, 0.68].forEach((y) => b.box(CREAM, 0.6, 0.15, 0.03, 0, y, 0.1, 0, 0, 0, 0.01).box(GRAY, 0.2, 0.03, 0.03, 0, y + 0.02, 0.125, 0, 0, 0, 0.006));
      b.at(-0.18, 0.865, -0.2, 0, 0.85, () => THING.towels(b)).at(0.12, 0.865, -0.24, 0, 0.85, () => THING.bottle(b, "#8CC3EE", WHITE)).at(0.28, 0.865, -0.14, 0, 0.85, () => THING.bottle(b, "#6FD0A8", WHITE));
    },
    /* --- Pharmacy counter --- */
    counter(b) {
      b.box(GRAY, 1.8, 0.1, 0.56, 0, 0.05, -0.18, 0, 0, 0, 0.02).box("#8CC48E", 1.88, 0.72, 0.64, 0, 0.45, -0.18, 0, 0, 0, 0.04);
      [-0.46, 0.46].forEach((x) => b.box("#E5F3E4", 0.8, 0.5, 0.04, x, 0.45, 0.15, 0, 0, 0, 0.012)); cross(b, GRN, 0.24, -0.46, 0.46, 0.18); cross(b, GRN, 0.24, 0.46, 0.46, 0.18);
      b.box(WOOD, 1.94, 0.08, 0.78, 0, 0.83, -0.17, 0, 0, 0, 0.03);
      b.at(-0.64, 0.87, -0.2, 0, 1, () => { b.box("#E9EFEE", 0.42, 0.16, 0.4, 0, 0.08, 0, 0, 0, 0, 0.035).box(DARK, 0.36, 0.2, 0.05, 0, 0.27, -0.12, 0, -0.35, 0, 0.02).box("#9BE0B0", 0.28, 0.12, 0.02, 0, 0.28, -0.09, 0, -0.35, 0, 0.004); for (let i = 0; i < 6; i++) b.box(i % 3 === 2 ? GRN : "#AEBDC1", 0.07, 0.03, 0.06, (i % 3 - 1) * 0.1, 0.17, 0.04 + Math.floor(i / 3) * 0.09, 0, 0, 0, 0.008); });
      b.at(-0.1, 0.87, 0.0, 0.1, 1.05, () => THING.tray(b)).at(0.3, 0.87, -0.36, 0, 1.25, () => THING.mortar(b)).at(0.72, 0.87, -0.2, -0.15, 1.15, () => THING.bag(b)).at(-0.16, 0.87, -0.38, 0, 1, () => THING.pills(b)).at(0.03, 0.87, -0.42, 0, 1, () => THING.pills(b));
    },
    /* --- Rehab Gym --- */
    bars(b) {
      b.box("#4F8FD0", 2.92, 0.05, 0.94, 0, 0.022, -0.02, 0, 0, 0, 0.012).box("#7FB2E5", 2.7, 0.052, 0.3, 0, 0.026, -0.02, 0, 0, 0, 0.01);
      [-1.18, 1.18].forEach((x) => [-0.34, 0.3].forEach((z) => b.box(SLATE, 0.26, 0.06, 0.16, x, 0.07, z, 0, 0, 0, 0.02).put(cyl(0.045, 0.82, 10), STEEL, x, 0.07, z)));
      [-0.34, 0.3].forEach((z) => b.put(tube([[-1.36, 0.9, z], [-1.3, 0.92, z], [0, 0.92, z], [1.3, 0.92, z], [1.36, 0.9, z]], 0.052, 8), "#E8A552").put(K.bit(), "#C9803A", -1.36, 0.9, z, 0, 0, 0, 0.056).put(K.bit(), "#C9803A", 1.36, 0.9, z, 0, 0, 0, 0.056));
    },
    weights(b) {
      [-0.38, 0.38].forEach((x) => b.box(SLATE, 0.07, 0.8, 0.12, x, 0.4, -0.3, 0, 0, 0, 0.025).box(SLATE, 0.08, 0.06, 0.6, x, 0.04, -0.14, 0, 0, 0, 0.02));
      [[0.3, 0.02], [0.58, -0.14], [0.84, -0.28]].forEach(([y, z], j) => { b.box("#7E949D", 0.84, 0.05, 0.2, 0, y, z, 0, 0.3, 0, 0.018); [-0.2, 0.2].forEach((x, i) => b.at(x, y + 0.1, z, 0, 1 - j * 0.1, () => THING.dumbbell(b, ODD(j * 2 + i)))); });
    },
    ball(b, o) {
      const n = (o && o.n) || 0, c = rgb([BLU, "#8E6FC0", ORG, GRN, RED][n % 5]), lite = K.blend(c, [1, 1, 1], 0.45);
      b.put(turn([[0.2, 0.09], [0.27, 0.07], [0.3, 0.03], [0.27, 0]], 16), SLATE).put(K.surf(22, 14, (u, v) => { const a = u * TAU, p = v * Math.PI; return [Math.cos(a) * Math.sin(p) * 0.4, Math.cos(p) * 0.4, -Math.sin(a) * Math.sin(p) * 0.4]; }, true, (u, v) => (Math.abs(v - 0.36) < 0.05 || Math.abs(v - 0.64) < 0.05 ? lite : c)), null, 0, 0.44, 0, 0, 0.25, 0.3);
    },
    bike(b) {
      b.box(SLATE, 0.5, 0.07, 0.14, 0, 0.05, -0.36, 0, 0, 0, 0.03).box(SLATE, 0.5, 0.07, 0.14, 0, 0.05, 0.36, 0, 0, 0, 0.03).box(SLATE, 0.11, 0.09, 0.8, 0, 0.11, 0, 0, 0, 0, 0.03);
      b.put(cyl(0.27, 0.12, 20), "#F2B43C", -0.06, 0.38, 0.2, 0, 0, -HALF).put(cyl(0.12, 0.15, 14), WHITE, -0.075, 0.38, 0.2, 0, 0, -HALF);
      b.put(tube([[0, 0.14, -0.18], [0, 0.62, -0.24]], 0.045, 8), STEEL).put(tube([[0, 0.3, 0.24], [0, 0.94, 0.34]], 0.045, 8), STEEL);
      padded(b, DARK, 0.28, 0.12, 0.32, 0, 0.7, -0.24); b.put(tube([[-0.25, 0.98, 0.16], [-0.24, 1.0, 0.28], [0, 0.97, 0.35], [0.24, 1.0, 0.28], [0.25, 0.98, 0.16]], 0.032, 7), DARK);
      b.box(WHITE, 0.24, 0.17, 0.05, 0, 1.08, 0.36, 0, 0.5, 0, 0.018).box("#9BE0B0", 0.17, 0.1, 0.02, 0, 1.087, 0.33, 0, 0.5, 0, 0.004);
      [-1, 1].forEach((k) => b.box(DARK, 0.13, 0.04, 0.1, k * 0.17, 0.38 - k * 0.13, 0.12, 0, 0, 0, 0.012));
    },
    /* --- Supplies and Waiting Area --- */
    boxes(b, o) {
      const n = (o && o.n) || 0;
      b.at(0, 0, -0.06, 0.06, 1, () => THING.box(b, CARD, 0.74, 0.48, 0.64)).at(0.04, 0.48, -0.08, n % 2 ? -0.3 : 0.25, 1, () => THING.box(b, "#E6C391", 0.52, 0.36, 0.44)); if (n % 2) b.at(0, 0.84, -0.08, 0.2, 1, () => THING.towels(b));
    },
    sofa(b) {
      b.box(WOOD2, 1.7, 0.1, 0.6, 0, 0.07, -0.16, 0, 0, 0, 0.02); b.box("#F0A04B", 1.84, 0.26, 0.76, 0, 0.25, -0.16, 0, 0, 0, 0.08).box("#F0A04B", 1.84, 0.66, 0.24, 0, 0.5, -0.46, 0, -0.1, 0, 0.1);
      [-0.84, 0.84].forEach((x) => b.box("#E8943D", 0.22, 0.52, 0.78, x, 0.36, -0.15, 0, 0, 0, 0.09)); [-0.37, 0.37].forEach((x) => padded(b, "#F7B567", 0.72, 0.18, 0.58, x, 0.44, -0.08));
      [[-0.5, "#5BB0C4", 0.5], [0.52, CREAM, -0.4]].forEach(([x, c, a]) => b.box(c, 0.36, 0.36, 0.13, x, 0.66, -0.26, a, -0.35, 0, 0.055));
    },
    cooler(b) {
      b.box(WHITE, 0.48, 0.84, 0.46, 0, 0.44, -0.16, 0, 0, 0, 0.05).box("#DDEAE8", 0.36, 0.3, 0.04, 0, 0.62, 0.075, 0, 0, 0, 0.012).box(BLU, 0.07, 0.06, 0.08, -0.09, 0.64, 0.11, 0, 0, 0, 0.015).box(RED, 0.07, 0.06, 0.08, 0.09, 0.64, 0.11, 0, 0, 0, 0.015).box(GRAY, 0.34, 0.03, 0.12, 0, 0.44, 0.12, 0, 0, 0, 0.01);
      b.put(turn([[0, 0.5], [0.13, 0.49], [0.185, 0.43], [0.185, 0.27], [0.165, 0.24], [0.185, 0.21], [0.185, 0.08], [0.08, 0]], 16, (u, v) => (v < 0.18 ? rgb("#D8F0F8") : rgb("#8CCFEA"))), null, 0, 0.86, -0.16).put(cyl(0.05, 0.3, 8), CREAM, 0.3, 0.5, -0.12);
    },
    /* A fish tank on a stand, open at the top so the fish (world.js moves them) show from above */
    fishtank(b) {
      b.box(WOOD2, 1.74, 0.56, 0.62, 0, 0.29, -0.1, 0, 0, 0, 0.04); [-0.42, 0.42].forEach((x) => b.box(WOOD, 0.78, 0.42, 0.04, x, 0.3, 0.215, 0, 0, 0, 0.014).box(CREAM, 0.05, 0.12, 0.04, x * 0.2, 0.34, 0.24, 0, 0, 0, 0.012));
      b.box("#BFE4EE", 1.7, 0.62, 0.58, 0, 0.88, -0.1, 0, 0, 0, 0.03).box("#5DB9DA", 1.56, 0.06, 0.44, 0, 1.18, -0.1, 0, 0, 0, 0.01);
      [[0, 0.195, 1.74, 0.06], [0, -0.395, 1.74, 0.06]].forEach(([x, z, w, d]) => b.box(DARK, w, 0.05, d, x, 1.2, z, 0, 0, 0, 0.015)); [-0.84, 0.84].forEach((x) => b.box(DARK, 0.06, 0.05, 0.62, x, 1.2, -0.1, 0, 0, 0, 0.015));
      [[-0.62, 0.6], [-0.3, 0.68], [0.14, 0.62], [0.42, 0.7], [0.66, 0.6]].forEach(([x, h], i) => b.box(i % 2 ? "#6CC08B" : "#4FA978", 0.05, h - 0.3, 0.015, x, 0.78, 0.195, 0, 0, 0.12 * (i % 2 ? 1 : -1), 0.004)); b.box("#F0D9A4", 1.68, 0.1, 0.012, 0, 0.64, 0.195, 0, 0, 0, 0.002).box(ORG, 0.13, 0.075, 0.015, -0.12, 0.92, 0.195, 0, 0, 0, 0.004).box("#FFD45E", 0.12, 0.07, 0.015, 0.3, 0.82, 0.195, 0, 0, 0, 0.004);
      [[-0.6, -0.26], [0.58, -0.02], [0.2, -0.27]].forEach(([x, z], i) => b.put(cyl(i === 2 ? 0.07 : 0.1, 0.012, 10), i === 2 ? "#F79DB4" : "#5FB56B", x, 1.212, z));
    }
  };
  /* A curtain on a rail beside the bed, x from its middle, running out from the wall */
  C.curtain = (b, x) => {
    [-0.6, 0.42].forEach((z) => b.put(cyl(0.028, 1.6, 8), STEEL, x, 0, z).put(cyl(0.09, 0.04, 10), GRAY, x, 0, z)); b.put(tube([[x, 1.6, -0.6], [x, 1.6, 0.42]], 0.028, 7), STEEL);
    b.put(K.surf(24, 1, (u, v) => { const z = -0.58 + u * 0.72; return [x + Math.sin(u * 31) * 0.045, 1.57 - v * 1.35, z]; }), "#8FC3E8").put(K.surf(24, 1, (u, v) => { const z = -0.58 + (1 - u) * 0.72; return [x + Math.sin((1 - u) * 31) * 0.045, 1.57 - v * 1.35, z]; }), "#8FC3E8");
  };

  /* ---------- Which piece each kind of room has ----------
     gen.js deals out the same few kinds to every room, because their sizes set the floor plan. This says what each one is.
     A department's things stay the same as its neighbors', so a student still works out the door from its word root. */
  const TINT = { exam: "#6FA6DC", xray: "#8AA6B8", cardio: "#E08A80", derm: "#EBA868", pulmo: "#5DB3B0", neuro: "#A88BD3", dent: "#83BE80" };
  const IS = {
    pharmacy: { shelf: "medicine" }, supply: { shelf: "supplies" }, office: { shelf: "bookcase", desk: "workdesk" }, neuro: { desk: "workdesk" }, xray: { machine: "lightbox" }
  };
  const SWAP = { bars: "stretcher", weights: "trolley" };   // the big room at the end of a side hallway gets these too, whatever kind of room it is
  C.kindIn = (kind, type) => (IS[type] && IS[type][kind]) || (kind === "shelf" && type !== "lab" ? (type === "waiting" || type === "checkin" ? "bookcase" : type === "rehab" ? "supplies" : "supplies") : type !== "rehab" && SWAP[kind]) || kind;
  /* o: { low, n (a number that turns the colors), out (1 or -1: which end of a bed is away from the camera) } */
  C.furnish = function (b, kind, type, o) {
    o = Object.assign({ n: 0, c: TINT[type] }, o);
    if (kind === "chairs") o.c = type === "checkin" ? "#4FA9A6" : TINT[type];
    if (kind === "bed") { o.curtain = type === "exam" ? o.out || -1 : 0; o.step = type === "exam"; o.xray = type === "xray"; }
    if (type === "neuro") o.play = true;
    const f = DRAW[C.kindIn(kind, type)]; if (f) f(b, o);
  };

  /* ---------- What a room gets besides its furniture ----------
     Each piece stands on one free square beside a wall. dir faces it into the room. */
  const PIECE = C.PIECE = {
    cart(b) {
      [-0.32, 0.32].forEach((a) => [-0.2, 0.2].forEach((c) => { b.box(STEEL, 0.04, 0.72, 0.04, a, 0.42, c, 0, 0, 0, 0.012).put(cyl(0.05, 0.06, 8), DARK, a, 0, c); }));
      [0.2, 0.74].forEach((y, i) => b.box(i ? "#9FD3CC" : "#E3ECEC", 0.76, 0.05, 0.52, 0, y, 0, 0, 0, 0, 0.02));
      b.at(-0.14, 0.77, 0.0, 0.1, 0.8, () => THING.tubes(b)).at(0.24, 0.77, 0.02, 0, 0.9, () => THING.beaker(b, "#F28C5A")).box("#F2C36B", 0.4, 0.22, 0.3, -0.08, 0.34, 0, 0, 0, 0, 0.04);
    },
    bin(b, c) { b.at(0, 0, -0.12, 0, 1, () => { b.put(turn([[0, 0.66], [0.2, 0.65], [0.26, 0.6], [0.26, 0.55], [0.22, 0.03], [0.2, 0], [0, 0]], 16), c || YEL).put(turn([[0, 0.7], [0.12, 0.695], [0.265, 0.63], [0.275, 0.57]], 16), DARK); }); },
    stool(b, c) { THING.stool(b, c || "#4F8FD0"); },
    /* A pole that holds a bag of clear liquid */
    drip(b) { b.put(cyl(0.22, 0.04, 14), GRAY).put(cyl(0.024, 1.5, 7), STEEL).put(tube([[-0.16, 1.44, 0], [-0.14, 1.5, 0], [0.14, 1.5, 0], [0.16, 1.44, 0]], 0.018, 6), STEEL).box("#CFEFF8", 0.17, 0.26, 0.07, 0.15, 1.28, 0, 0, 0, 0, 0.03).box(BLU, 0.11, 0.07, 0.076, 0.15, 1.26, 0, 0, 0, 0, 0.004).put(tube([[0.15, 1.16, 0], [0.17, 0.9, 0.03], [0.06, 0.74, 0.04]], 0.012, 5), "#9ADCF0").box(WHITE, 0.16, 0.22, 0.12, 0, 0.84, 0.04, 0, 0, 0, 0.03); },
    trolley(b) { DRAW.trolley(b); },
    plant(b) { DRAW.plant(b, { n: 1 }); },
    tallplant(b) { DRAW.plant(b, { n: 2 }); },
    /* A low table with blocks, for small children */
    toys(b) { b.put(cyl(0.42, 0.06, 20), "#F7B567", 0, 0.36, 0); [[-0.25, -0.2], [0.25, -0.2], [0, 0.27]].forEach(([x, z]) => b.put(cyl(0.04, 0.37, 8), WOOD2, x, 0, z)); [[-0.18, 0, -0.04, RED], [0.02, 0, -0.12, BLU], [-0.09, 0.13, -0.08, YEL], [0.2, 0, 0.1, GRN], [-0.06, 0, 0.2, PUR]].forEach(([x, y, z, c], i) => b.box(c, 0.13, 0.13, 0.13, x, 0.485 + y, z, i * 0.7, 0, 0, 0.018)); },
    magazines(b) { b.box(WOOD2, 0.66, 0.1, 0.34, 0, 0.05, -0.24, 0, 0, 0, 0.02); [0.24, 0.52, 0.8].forEach((y, j) => { b.box(WOOD, 0.68, 0.2, 0.04, 0, y, -0.14 - j * 0.09, 0, -0.3, 0, 0.012); [-0.2, 0.02, 0.22].forEach((x, i) => b.box(ODD(i + j * 2), 0.17, 0.23, 0.025, x, y + 0.08, -0.16 - j * 0.09, 0, -0.3, 0, 0.004)); }); b.box(WOOD2, 0.68, 0.95, 0.04, 0, 0.5, -0.46, 0, 0, 0, 0.012); },
    /* Steps and cones for walking practice */
    steps(b) { [[0.62, 0.16, 0.0, BLU], [0.46, 0.3, -0.12, "#7FB2E5"]].forEach(([d, h, z, c], i) => b.box(c, 0.8, h, d, 0, h / 2, z - i * 0.02, 0, 0, 0, 0.04)); b.box(YEL, 0.7, 0.012, 0.05, 0, 0.166, 0.25, 0, 0, 0, 0.002).box(YEL, 0.7, 0.012, 0.05, 0, 0.306, 0.04, 0, 0, 0, 0.002); },
    cones(b) { [[-0.2, -0.16, RED], [0.18, -0.2, YEL], [0.0, 0.16, BLU]].forEach(([x, z, c]) => b.box(c, 0.26, 0.04, 0.26, x, 0.02, z, 0, 0, 0, 0.015).put(turn([[0, 0.38], [0.035, 0.37], [0.1, 0.04]], 12, (u, v) => (v > 0.4 && v < 0.6 ? rgb(CREAM) : rgb(c))), null, x, 0, z)); },
    /* Rolled-up exercise mats in a tub */
    rolls(b) { b.put(turn([[0, 0.12], [0.26, 0.12], [0.29, 0.34], [0.32, 0.33], [0.28, 0], [0, 0]], 16), SLATE); [[-0.12, -0.08, GRN, 0.08], [0.12, -0.06, PUR, -0.1], [0.0, 0.12, ORG, 0.02]].forEach(([x, z, c, a]) => b.put(turn([[0, 0.7], [0.04, 0.68], [0.05, 0.72], [0.1, 0.72], [0.1, 0]], 12), c, x, 0.1, z, 0, 0, a)); },
    crates(b) { b.at(-0.02, 0, -0.1, 0.1, 1, () => THING.box(b, "#C99B63", 0.62, 0.4, 0.5)).at(0.06, 0.4, -0.12, -0.2, 1, () => THING.box(b, "#9FD3E0", 0.42, 0.26, 0.34)); },
    mop(b) { b.put(turn([[0, 0.24], [0.2, 0.24], [0.23, 0.32], [0.255, 0.31], [0.19, 0], [0, 0]], 14, (u, v) => (v < 0.2 ? rgb("#9ADCF0") : rgb(YEL))), null).put(tube([[0.02, 0.2, 0], [0.2, 1.3, -0.3]], 0.024, 6), WOOD).put(K.bit(), CREAM, 0.02, 0.27, 0, 0, 0, 0, 0.12, 0.09, 0.12); },
    /* A coat rack with a doctor's coat */
    coats(b) { b.put(cyl(0.22, 0.05, 14), WOOD2, 0, 0, -0.1).put(cyl(0.035, 1.45, 8), WOOD, 0, 0, -0.1); [0, 1, 2, 3].forEach((i) => b.put(tube([[0, 1.32, -0.1], [Math.cos(i * HALF) * 0.17, 1.42, -0.1 + Math.sin(i * HALF) * 0.17]], 0.022, 5), WOOD)); b.put(turn([[0.05, 1.36], [0.15, 1.25], [0.17, 0.9], [0.22, 0.55]], 10), "#FBFDFD", 0.12, 0, 0.0, 0, 0, 0, 1, 1, 0.55); },
    /* A soft chair with a cushion */
    armchair(b, c) { b.box(WOOD2, 0.6, 0.1, 0.56, 0, 0.06, -0.06, 0, 0, 0, 0.02).box(c || "#5BB0C4", 0.76, 0.24, 0.7, 0, 0.23, -0.06, 0, 0, 0, 0.08).box(c || "#5BB0C4", 0.76, 0.6, 0.2, 0, 0.48, -0.34, 0, -0.1, 0, 0.085); [-0.34, 0.34].forEach((x) => b.box(c || "#4B9FB3", 0.17, 0.44, 0.7, x, 0.32, -0.05, 0, 0, 0, 0.075)); padded(b, CREAM, 0.46, 0.14, 0.46, 0, 0.4, 0.0); },
    basket(b) { b.at(0, 0, -0.06, 0, 1.7, () => THING.basket(b)).at(0.02, 0.12, -0.06, 0.3, 0.95, () => THING.towels(b)); }
  };
  const DEPT_SET = ["stool", "bin", "trolley", "tallplant", "drip", "coats"];
  const SET = {
    checkin: ["toys", "magazines", "tallplant", "armchair"], exam: ["stool", "bin", "trolley", "coats", "tallplant"], pharmacy: ["crates", "basket", "bin", "tallplant"], lab: ["cart", "bin", "tallplant", "coats"], rehab: ["steps", "rolls", "cones", "basket", "tallplant", "stool"],
    supply: ["mop", "crates", "basket", "trolley", "rolls", "crates"], waiting: ["toys", "magazines", "armchair", "tallplant"], xray: ["stool", "bin", "coats", "drip", "tallplant"], office: ["coats", "armchair", "bin", "tallplant"],
    /* The same in every department, so nothing but the word root and the sign tells them apart */
    cardio: DEPT_SET, derm: DEPT_SET, pulmo: DEPT_SET, neuro: DEPT_SET, dent: DEPT_SET
  };
  /* Mats and rugs, flat on the floor so people walk over them: [squares wide, squares deep, edge, middle, how many, round] */
  const RUG = {
    checkin: [2, 2, "#E0A02F", "#F5CC70", 1, true], exam: [2, 1, "#6C9FD2", "#A6C8EA", 1], pharmacy: [3, 1, "#6BAA6E", "#ABD3A4", 1], rehab: [2, 1, "#5B9BD9", "#8FC0EC", 3],
    waiting: [3, 2, "#5C9FAE", "#A9D3D6", 1], supply: [3, 2, "#C9A24A", "#E6CF9A", 1], xray: [3, 2, "#7C97A5", "#B6C9D2", 1], office: [3, 2, "#B97A54", "#DDB08A", 1], cardio: [2, 1, "#CC7F73", "#E9AFA5", 1], derm: [2, 1, "#D6935C", "#EDBB8E", 1], pulmo: [2, 1, "#5FA8A5", "#9DD0CC", 1], neuro: [2, 1, "#9E84C8", "#C6B3E2", 1], dent: [2, 1, "#74AE72", "#AFD6A8", 1]
  };
  const MAT3 = [["#5B9BD9", "#8FC0EC"], ["#58AE7C", "#97D3AC"], ["#9A7CC6", "#C5B0E2"]];
  /* o.solid(x, y) says if a square is taken. o.take(x, y) claims one, and says no if a patient or a door could no longer be reached. */
  C.extras = function (b, r, o) {
    const inY = r.doorSide === "S" ? r.y1 : r.y0, back = r.doorSide === "S" ? r.y0 : r.y1, free = (x, y) => !o.solid(x, y), nearDoor = (x, y) => x >= r.door.x0 - 1 && x <= r.door.x1 + 1 && Math.abs(y - inY) < 3;   // the way in stays clear: a tap on the room walks to a square just inside its door
    /* A stool tucked at the Lab's bench, inside the bench's own squares so it blocks nothing */
    const bench = r.furniture.find((f) => f.kind === "bench");
    if (bench) { const x = (bench.x0 + bench.x1 + 1) / 2, z = bench.y0 + 0.5, f = bench.wall === "N" ? 1 : bench.wall === "S" ? -1 : 0; if (f) b.at(x + 0.62, 0, z + f * 0.52, 0, 0.92, () => THING.stool(b)); }
    /* Pieces on the floor. The corners by the door come last. */
    const spots = [];
    for (let y = r.y0; y <= r.y1; y++) for (const x of [r.x0, r.x1]) if (free(x, y) && !nearDoor(x, y)) spots.push([x, y, x === r.x0 ? HALF : -HALF]);
    for (let x = r.x0 + 1; x < r.x1; x++) if (free(x, back)) spots.push([x, back, back === r.y0 ? 0 : Math.PI]);
    const list = SET[r.type] || [], room = (r.x1 - r.x0 + 1) * (r.y1 - r.y0 + 1), most = Math.min(list.length, room > 48 ? 6 : room > 34 ? 5 : room > 24 ? 4 : 3), used = [];
    /* Spread them out: each goes to the free square farthest from the ones before it */
    for (let k = 0; k < most; k++) {
      const far = ([x, y]) => used.reduce((d, q) => Math.min(d, Math.hypot(q[0] - x, q[1] - y)), 9) + (y === back ? 1.2 : 0);
      spots.sort((p, q) => far(q) - far(p));
      const i = spots.findIndex(([x, y]) => free(x, y) && o.take(x, y)); if (i < 0) break;
      const [x, y, dir] = spots.splice(i, 1)[0]; used.push([x, y]);
      b.at(x + 0.5, 0, y + 0.5, dir, 1, () => PIECE[list[k]](b));
    }
    /* Mats go on open floor, away from the door */
    const g = RUG[r.type], laid = [];
    if (bench && bench.wall === "N") rug(b, (bench.x0 + bench.x1 + 1) / 2, bench.y0 + 1.36, 3.0, 0.62, "#A98FCF", "#C9B7E4");
    if (!g) return used;
    for (let k = 0; k < g[4]; k++) {
      let best = null;
      for (let y = r.y0; y + g[1] - 1 <= r.y1; y++) for (let x = r.x0; x + g[0] - 1 <= r.x1; x++) {
        let ok = true;
        for (let j = y; j < y + g[1] && ok; j++) for (let i = x; i < x + g[0]; i++) if ((!free(i, j) && !(r.spot && r.spot.x === i && r.spot.y === j)) || Math.abs(j - inY) < 1 || laid.some((q) => i >= q[0] && i < q[0] + g[0] && j >= q[1] - 0 && j < q[1] + g[1])) { ok = false; break; }
        if (!ok) continue;
        const cx = x + g[0] / 2, cz = y + g[1] / 2, d = Math.hypot(cx - (r.x0 + r.x1 + 1) / 2, cz - (r.y0 + r.y1 + 1) / 2) - (g[4] > 1 ? laid.reduce((m, q) => Math.min(m, Math.hypot(q[0] - x, q[1] - y)), 0) : 0);
        if (!best || d < best[0]) best = [d, x, y, cx, cz];
      }
      if (!best) break;
      laid.push([best[1], best[2]]);
      const c = g[4] > 1 ? MAT3[k % 3] : [g[2], g[3]];
      rug(b, best[3], best[4], g[0] - 0.24, g[1] - 0.24, c[0], c[1], g[5]);
    }
    return used;   // the squares the pieces stand on
  };
  /* Thin enough that a person's soft shadow, at 0.035, lies on top of it */
  const rug = C.rug = (b, x, z, w, d, edge, mid, disc) => (disc ? b.put(turn([[0, 0.016], [w / 2 - 0.03, 0.016], [w / 2, 0]], 40), edge, x, 0, z).put(turn([[0, 0.02], [w / 2 - 0.13, 0.02], [w / 2 - 0.13, 0]], 40), mid, x, 0, z).put(turn([[0, 0.024], [w / 2 - 0.42, 0.024], [w / 2 - 0.42, 0]], 32), edge, x, 0, z).put(turn([[0, 0.028], [w / 2 - 0.5, 0.028], [w / 2 - 0.5, 0]], 32), mid, x, 0, z)
    : b.box(edge, w, 0.02, d, x, 0.008, z, 0, 0, 0, 0.004).box(mid, w - 0.16, 0.02, d - 0.16, x, 0.013, z, 0, 0, 0, 0.004));

  /* ---------- Posters ---------- */
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  /* Each picture is drawn on 384 by 256 */
  const ART = {
    /* a plant cell, the kind students see in science class */
    lab(g) {
      g.fillStyle = "#BFE3A3"; g.strokeStyle = "#5C9E4C"; g.lineWidth = 9; rr(g, 30, 28, 324, 200, 34); g.fill(); g.stroke();
      g.fillStyle = "#A9DDF0"; rr(g, 173, 48, 138, 158, 26); g.fill(); g.fillStyle = PUR; dot(g, 107, 115, 41); g.fillStyle = "#6B3FA5"; dot(g, 107, 115, 17);
      g.fillStyle = "#4FA24A"; [[77, 189, 0.3], [138, 195, -0.4], [334, 92, 1.3], [334, 174, 1.6]].forEach(([x, y, a]) => oval(g, x, y, 17, 9, a));
    },
    /* medicine in the morning and at night */
    pharmacy(g) {
      g.fillStyle = "#CDEBFB"; g.fillRect(16, 16, 176, 224); g.fillStyle = "#35507F"; g.fillRect(192, 16, 176, 224);
      g.strokeStyle = g.fillStyle = "#FFC93C"; g.lineWidth = 9; g.lineCap = "round"; dot(g, 104, 82, 28); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.beginPath(); g.moveTo(104 + Math.cos(a) * 40, 82 + Math.sin(a) * 40); g.lineTo(104 + Math.cos(a) * 50, 82 + Math.sin(a) * 50); g.stroke(); }
      g.fillStyle = "#FFF3C4"; dot(g, 280, 82, 32); g.fillStyle = "#35507F"; dot(g, 296, 72, 28); g.fillStyle = "#FFF3C4"; [[232, 52, 5], [330, 116, 5], [240, 122, 4]].forEach((q) => dot(g, ...q));
      [104, 280].forEach((x) => { g.fillStyle = AMBER; rr(g, x - 27, 156, 54, 66, 9); g.fill(); g.fillStyle = "#FFFFFF"; rr(g, x - 32, 138, 64, 22, 7); g.fill(); g.fillRect(x - 27, 178, 54, 26); });
    },
    /* three stretches */
    rehab(g) {
      const man = (x, c, arms, legs) => { g.strokeStyle = g.fillStyle = c; g.lineWidth = 15; g.lineCap = g.lineJoin = "round"; dot(g, x, 70, 19); [[[x, 98], [x, 150]]].concat(arms, legs).forEach((l) => { g.beginPath(); l.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); }); };
      g.fillStyle = "#FFF1DD"; g.fillRect(16, 16, 352, 224); g.fillStyle = "#F6C592"; g.fillRect(16, 208, 352, 32);
      man(82, BLU, [[[82, 108], [48, 72]], [[82, 108], [116, 72]]], [[[82, 150], [64, 204]], [[82, 150], [100, 204]]]);
      man(192, GRN, [[[192, 108], [150, 108]], [[192, 108], [234, 108]]], [[[192, 150], [160, 204]], [[192, 150], [224, 204]]]);
      man(304, "#E5733F", [[[304, 108], [338, 130]], [[304, 108], [276, 134]]], [[[304, 150], [304, 204]], [[304, 150], [334, 160], [322, 190]]]);
    },
    /* hills and a rainbow */
    waiting(g) {
      g.fillStyle = "#CDEBFB"; g.fillRect(16, 16, 352, 224); [RED, "#F7A23C", "#FFD45E", GRN, BLU, PUR].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 13; g.beginPath(); g.arc(192, 206, 150 - i * 13, Math.PI, 0); g.stroke(); });
      g.fillStyle = "#8CC96A"; oval(g, 100, 246, 130, 60, 0); g.fillStyle = "#6FB658"; oval(g, 290, 250, 140, 62, 0); g.fillStyle = "#FFFFFF"; [[60, 62], [84, 54], [106, 64], [286, 50], [310, 44], [330, 54]].forEach(([x, y]) => dot(g, x, y, 18));
      g.fillStyle = CREAM; g.fillRect(0, 240, 384, 16);
    },
    /* a page of the calendar */
    office(g) { g.fillStyle = RED; g.fillRect(16, 16, 352, 50); g.fillStyle = "#FFFFFF"; [110, 274].forEach((x) => dot(g, x, 41, 9)); for (let i = 0; i < 21; i++) { g.fillStyle = i === 9 ? YEL : i % 7 > 4 ? "#DCEAF3" : "#F3ECDC"; rr(g, 30 + (i % 7) * 47, 82 + Math.floor(i / 7) * 52, 39, 42, 7); g.fill(); } },
    /* a list with check marks */
    supply(g) { [[RED, 52], [BLU, 112], [GRN, 172]].forEach(([c, y], i) => { g.fillStyle = "#EAF3EC"; rr(g, 34, y, 316, 46, 12); g.fill(); g.fillStyle = c; rr(g, 46, y + 8, 30, 30, 7); g.fill(); g.fillStyle = "#C9D3D6"; rr(g, 92, y + 15, 150 - i * 22, 16, 8); g.fill(); g.strokeStyle = "#2E9E5B"; g.lineWidth = 9; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(292, y + 23); g.lineTo(304, y + 34); g.lineTo(326, y + 10); g.stroke(); }); },
    /* bones */
    xray(g) { g.fillStyle = "#1E4456"; g.fillRect(16, 16, 352, 224); g.strokeStyle = "#DDF5FF"; g.lineCap = "round"; g.lineWidth = 13; g.beginPath(); g.moveTo(192, 40); g.lineTo(192, 216); g.stroke(); g.lineWidth = 10; [70, 100, 130, 160].forEach((y, i) => [-1, 1].forEach((k) => { g.beginPath(); g.moveTo(192, y - 8); g.quadraticCurveTo(192 + k * (96 - i * 4), y - 22, 192 + k * (82 - i * 6), y + 26); g.stroke(); })); },
    /* Any department, until its patient is there: food, water, and rest are good for every part of you */
    healthy(g) {
      g.fillStyle = "#FFF6DF"; g.fillRect(16, 16, 352, 224); g.fillStyle = RED; dot(g, 82, 138, 38); dot(g, 112, 138, 38); g.strokeStyle = "#8A5F40"; g.lineWidth = 8; g.lineCap = "round"; g.beginPath(); g.moveTo(97, 108); g.quadraticCurveTo(97, 86, 108, 78); g.stroke(); g.fillStyle = GRN; oval(g, 128, 84, 19, 9, -0.4);
      g.fillStyle = "#BFE6F5"; g.beginPath(); g.moveTo(166, 78); g.lineTo(226, 78); g.lineTo(218, 178); g.lineTo(174, 178); g.closePath(); g.fill(); g.fillStyle = "#56B4E0"; g.beginPath(); g.moveTo(169, 110); g.lineTo(223, 110); g.lineTo(218, 178); g.lineTo(174, 178); g.closePath(); g.fill();
      g.fillStyle = "#4A64A8"; dot(g, 300, 130, 48); g.fillStyle = "#FFE38A"; dot(g, 298, 132, 27); g.fillStyle = "#4A64A8"; dot(g, 311, 123, 23); g.fillStyle = "#FFFFFF"; dot(g, 326, 104, 4); dot(g, 276, 104, 4);
    },
    /* The part of the body each department cares for. Shown once the right door is found. */
    cardio(g) { g.fillStyle = "#FDE4E0"; g.fillRect(16, 16, 352, 224); g.fillStyle = "#D9483F"; g.beginPath(); g.moveTo(192, 214); g.bezierCurveTo(60, 126, 100, 36, 156, 44); g.bezierCurveTo(178, 47, 190, 64, 192, 78); g.bezierCurveTo(194, 64, 206, 47, 228, 44); g.bezierCurveTo(284, 36, 324, 126, 192, 214); g.fill(); g.strokeStyle = "#FFFFFF"; g.lineWidth = 9; g.lineJoin = g.lineCap = "round"; g.beginPath(); [[116, 122], [160, 122], [174, 92], [194, 158], [212, 112], [222, 122], [268, 122]].forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); },
    derm(g) { g.fillStyle = "#DDF1FB"; g.fillRect(16, 16, 352, 224); g.fillStyle = "#FFC93C"; dot(g, 316, 62, 28); [["#C98F63", 118], ["#E9B08A", 142], ["#F6CDB2", 184], ["#FBE3A0", 214]].forEach(([c, y]) => { g.fillStyle = c; g.beginPath(); g.moveTo(16, y); for (let x = 16; x <= 368; x += 8) g.lineTo(x, y + Math.sin(x * 0.07) * 6); g.lineTo(368, 240); g.lineTo(16, 240); g.fill(); }); g.strokeStyle = "#5B3A24"; g.lineWidth = 7; g.lineCap = "round"; [90, 180, 262].forEach((x) => { g.beginPath(); g.moveTo(x, 196); g.quadraticCurveTo(x + 4, 120, x + 22, 64); g.stroke(); g.fillStyle = "#5B3A24"; dot(g, x, 198, 9); }); },
    pulmo(g) { g.fillStyle = "#DFF1F1"; g.fillRect(16, 16, 352, 224); g.strokeStyle = "#5AA7B5"; g.lineWidth = 17; g.lineCap = "round"; g.beginPath(); g.moveTo(192, 34); g.lineTo(192, 96); g.stroke(); [-1, 1].forEach((k) => { g.fillStyle = "#F08C94"; g.beginPath(); g.moveTo(192 + k * 22, 92); g.bezierCurveTo(192 + k * 44, 40, 192 + k * 118, 86, 192 + k * 122, 190); g.bezierCurveTo(192 + k * 122, 226, 192 + k * 60, 206, 192 + k * 26, 194); g.closePath(); g.fill(); g.strokeStyle = "#FBD5D8"; g.lineWidth = 9; [[[192, 96], [192 + k * 66, 130]], [[192 + k * 46, 120], [192 + k * 60, 176]], [[192 + k * 66, 130], [192 + k * 94, 168]]].forEach(([a, c]) => { g.beginPath(); g.moveTo(...a); g.lineTo(...c); g.stroke(); }); }); },
    neuro(g) { g.fillStyle = "#EFE6FA"; g.fillRect(16, 16, 352, 224); g.fillStyle = "#F2A0B4"; [[130, 110, 46], [176, 82, 46], [226, 88, 46], [262, 124, 40], [150, 146, 40], [206, 136, 54], [246, 156, 34]].forEach((q) => dot(g, ...q)); g.fillStyle = "#DB7F98"; rr(g, 196, 176, 34, 46, 12); g.fill(); g.strokeStyle = "#DB7F98"; g.lineWidth = 8; g.lineCap = "round"; [[120, 104, 26, 0.4, 2.8], [176, 96, 26, 3.4, 5.8], [214, 128, 26, 0.2, 2.6], [250, 104, 24, 3.6, 6], [160, 150, 22, 0.3, 2.6], [252, 150, 18, 0.2, 2.8]].forEach(([x, y, r, a, c]) => { g.beginPath(); g.arc(x, y, r, a, c); g.stroke(); }); },
    dent(g) { g.fillStyle = "#DDF3E6"; g.fillRect(16, 16, 352, 224); g.fillStyle = "#FFFFFF"; g.strokeStyle = "#A9CFC0"; g.lineWidth = 8; g.beginPath(); g.moveTo(98, 96); g.bezierCurveTo(98, 34, 150, 44, 164, 56); g.bezierCurveTo(178, 44, 232, 34, 230, 96); g.bezierCurveTo(230, 140, 214, 214, 196, 214); g.bezierCurveTo(178, 214, 184, 156, 164, 156); g.bezierCurveTo(144, 156, 150, 214, 132, 214); g.bezierCurveTo(114, 214, 98, 140, 98, 96); g.fill(); g.stroke(); g.save(); g.translate(292, 128); g.rotate(0.3); g.fillStyle = BLU; rr(g, -12, -76, 24, 160, 12); g.fill(); g.fillStyle = "#FFFFFF"; rr(g, -40, -74, 30, 58, 6); g.fill(); g.fillStyle = "#9FD8F2"; g.fillRect(-40, -56, 30, 8); g.fillRect(-40, -38, 30, 8); g.restore(); }
  };
  const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, oval = (g, x, y, a, c, t) => { g.save(); g.translate(x, y); g.rotate(t); g.beginPath(); g.ellipse(0, 0, a, c, 0, 0, 7); g.fill(); g.restore(); };
  const DEPT = { cardio: 1, derm: 1, pulmo: 1, neuro: 1, dent: 1 };
  /* told: the student already knows which department this is, so the poster may show the part of the body */
  C.poster = function (type, g, w, h, told) {
    const art = ART[DEPT[type] && !told ? "healthy" : type], tag = KIT.crRoomStyle ? KIT.crRoomStyle(type).tag : "#8262B5"; if (!art) return false;
    g.save(); g.scale(w / 384, h / 256); g.fillStyle = tag; rr(g, 0, 0, 384, 256, 26); g.fill(); g.fillStyle = CREAM; rr(g, 9, 9, 366, 238, 18); g.fill(); g.save(); rr(g, 16, 16, 352, 224, 14); g.clip(); art(g); g.restore(); g.restore();
    return true;
  };
  C.hasPoster = (type) => !!(ART[type] || DEPT[type]);
})();
