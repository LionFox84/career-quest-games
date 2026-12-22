/* Bot Delivery in 3D: the little clay city behind the mini game (js/bot.js). It uses the same stage engine, light,
   and clay shapes as the other 3D scenes (../valley-grower/js/vg3d.js) and the shared KayKit people (../shared/kk/,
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

   Budget (docs/ENGINEERING.md section 4): the city squares are one mesh, the site around them two, and each moving
   thing is one. About 70 to 95 draw calls and at most 7 people with skeletons. */
(function () {
  const V = KIT.vg3d, T = window.THREE;
  if (!V || !T || !V.Builder) { KIT.botScene = () => null; return; }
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
  /* Small parts that several pieces share */
  const panes = (b, xs, ys, z, w, hgt, color) => { ys.forEach((y) => xs.forEach((x) => b.p("box", color || C.glass, w, hgt, 0.035, x, y, z))); return b; };
  const awning = (b, color, y, z, wide, deep) => { const n = 6, w = wide / n; for (let i = 0; i < n; i++) b.p("box", i % 2 ? C.white : color, w * 1.04, 0.035, deep, -wide / 2 + w * (i + 0.5), y, z, 0, 0.5); return b; };
  const wheels = (b, xs, zs, d, wide, color) => { xs.forEach((x) => zs.forEach((z) => b.p("cyl", color || C.dark, d, wide, d, x, d / 2, z, 0, HALF))); return b; };
  const parcel = (b, x, y, z, k, turn) => b.p("box", C.kraft, k, k, k, x, y, z, turn || 0).p("box", C.tape, k * 1.03, k * 0.16, k * 1.03, x, y, z, turn || 0).p("box", C.tape, k * 0.16, k * 1.03, k * 1.03, x, y, z, turn || 0);
  /* A building one square wide: clay walls, a darker roof edge, windows and a door on the front */
  const walls = (b, color, hgt) => b.p("box", color, 0.78, hgt, 0.74, 0, hgt / 2, -0.01).p("box", dk(color, 0.78), 0.83, 0.07, 0.79, 0, hgt + 0.015, -0.01);

  /* ---------- The pieces, each drawn for a square 1 wide with its middle on the ground at (0, 0, 0) ----------
     The front of a piece faces +z, toward the camera. The reference viewer shows every one (KIT.botRef). */
  const PIECE = {
    /* The four buildings a bot cannot drive through. They stay low so the square behind is never hidden. */
    office(b) {
      walls(b, WALLS[0], 0.6);
      panes(b, [-0.23, 0, 0.23], [0.43], 0.365, 0.15, 0.13); panes(b, [-0.23, 0.23], [0.2], 0.365, 0.15, 0.13);
      b.p("box", C.dark, 0.16, 0.24, 0.035, 0, 0.12, 0.365).p("box", C.steel, 0.24, 0.035, 0.1, 0, 0.27, 0.4);
      b.p("box", C.steel, 0.24, 0.11, 0.18, -0.17, 0.7, -0.08).p("cyl", C.steelD, 0.13, 0.03, 0.13, -0.17, 0.765, -0.08);
      return b.p("post", C.steelD, 0.035, 0.26, 0.035, 0.22, 0.77, -0.18).p("bit", C.red, 0.07, 0.07, 0.07, 0.22, 0.92, -0.18);
    },
    flats(b) {
      walls(b, WALLS[1], 0.52);
      panes(b, [-0.24, 0, 0.24], [0.37], 0.365, 0.14, 0.13); panes(b, [-0.24, 0.24], [0.17], 0.365, 0.14, 0.12);
      [-0.24, 0, 0.24].forEach((x) => b.p("box", C.cream, 0.2, 0.05, 0.09, x, 0.28, 0.4));
      b.p("box", C.woodD, 0.14, 0.22, 0.035, 0, 0.11, 0.365);
      return b.p("cyl", C.wood, 0.22, 0.18, 0.22, 0.17, 0.64, -0.12).p("cone", C.dark, 0.27, 0.1, 0.27, 0.17, 0.78, -0.12).p("box", C.cream, 0.16, 0.12, 0.16, -0.2, 0.61, -0.14);
    },
    cafe(b) {
      walls(b, WALLS[2], 0.44);
      b.p("box", C.glass, 0.34, 0.17, 0.035, -0.15, 0.19, 0.365).p("box", C.woodD, 0.15, 0.25, 0.035, 0.21, 0.125, 0.365);
      awning(b, C.teal, 0.36, 0.43, 0.74, 0.2);
      b.p("post", C.steelD, 0.03, 0.26, 0.03, -0.14, 0.59, -0.06).p("cone", C.red, 0.36, 0.12, 0.36, -0.14, 0.76, -0.06);
      [[-0.3, 0.06], [0.02, 0.06]].forEach(([x, z]) => b.p("cyl", C.cream, 0.08, 0.07, 0.08, x, 0.5, z));
      return b.p("box", C.terracotta, 0.12, 0.2, 0.12, 0.24, 0.56, -0.22).p("box", C.dark, 0.14, 0.04, 0.14, 0.24, 0.67, -0.22);
    },
    studio(b) {
      walls(b, WALLS[3], 0.56);
      panes(b, [-0.23, 0, 0.23], [0.4], 0.365, 0.15, 0.13); panes(b, [-0.23], [0.19], 0.365, 0.15, 0.12);
      b.p("box", C.dark, 0.3, 0.24, 0.035, 0.14, 0.12, 0.365).p("box", C.yellow, 0.3, 0.05, 0.04, 0.14, 0.27, 0.37);
      b.p("box", C.wood, 0.34, 0.08, 0.16, -0.16, 0.62, 0.14);
      [-0.27, -0.16, -0.05].forEach((x, i) => b.p("puff", i % 2 ? C.leafL : C.leaf, 0.14, 0.14, 0.14, x, 0.71, 0.14));
      /* A dish that listens for signals */
      return b.p("post", C.steelD, 0.035, 0.14, 0.035, 0.2, 0.65, -0.14).p("cyl", C.white, 0.26, 0.04, 0.26, 0.2, 0.76, -0.12, 0, 0.9).p("bit", C.red, 0.05, 0.05, 0.05, 0.2, 0.8, -0.06);
    },
    /* The shop the bot starts from. It stands at the back of its square, so the bot parks in front of it. */
    shop(b, kind) {
      const k = kind || 0, tint = [C.red, C.blue, C.orange, C.pink][k % 4];
      b.p("box", C.cream, 0.84, 0.48, 0.3, 0, 0.24, -0.31).p("box", C.terracotta, 0.88, 0.07, 0.34, 0, 0.495, -0.31);
      b.p("box", C.glass, 0.3, 0.18, 0.035, -0.2, 0.2, -0.155).p("box", C.woodD, 0.15, 0.26, 0.035, 0.16, 0.13, -0.155);
      awning(b, tint, 0.41, -0.09, 0.8, 0.16);
      /* The sign on the roof says what kind of shop it is, with a picture and no words */
      b.p("box", tint, 0.38, 0.24, 0.05, 0, 0.66, -0.36, 0, -0.25).p("post", C.steelD, 0.03, 0.12, 0.03, -0.13, 0.55, -0.38).p("post", C.steelD, 0.03, 0.12, 0.03, 0.13, 0.55, -0.38);
      if (k % 4 === 0) { b.p("cyl", C.yellow, 0.17, 0.025, 0.17, 0, 0.665, -0.325, 0, HALF - 0.25); [[-0.035, 0.03], [0.04, 0.01], [-0.005, -0.04]].forEach(([x, y]) => b.p("bit", C.red, 0.04, 0.04, 0.03, x, 0.665 + y, -0.31)); }
      else if (k % 4 === 1) b.p("box", C.white, 0.11, 0.15, 0.03, -0.062, 0.665, -0.325, 0.22, -0.25).p("box", C.white, 0.11, 0.15, 0.03, 0.062, 0.665, -0.325, -0.22, -0.25).p("box", C.gold, 0.02, 0.16, 0.035, 0, 0.665, -0.32, 0, -0.25);
      else if (k % 4 === 2) { b.p("box", C.white, 0.16, 0.05, 0.03, 0, 0.665, -0.325, 0, -0.25, 0.5); [[-0.08, -0.03], [-0.055, -0.065], [0.08, 0.03], [0.055, 0.065]].forEach(([x, y]) => b.p("bit", C.white, 0.06, 0.06, 0.035, x, 0.665 + y, -0.322)); }
      else [[-0.09, 0.0], [0.0, 0.03], [0.09, 0.0]].forEach(([x, y], i) => b.p("bit", [C.white, C.yellow, C.white][i], 0.085, 0.085, 0.04, x, 0.68 + y, -0.322).p("bit", [C.yellow, C.red, C.yellow][i], 0.04, 0.04, 0.05, x, 0.68 + y, -0.315).p("box", C.leafD, 0.02, 0.07, 0.02, x, 0.62 + y * 0.5, -0.33, 0, -0.25));
      parcel(b, 0.34, 0.06, -0.06, 0.12, 0.2); parcel(b, 0.36, 0.17, -0.07, 0.09, -0.3);
      return b.p("box", C.wood, 0.1, 0.2, 0.04, -0.36, 0.1, -0.08, 0.3, -0.2).p("box", C.night, 0.08, 0.13, 0.045, -0.36, 0.11, -0.075, 0.3, -0.2);
    },
    /* A house that gets a delivery: at the back of its square, with the yellow flag the order talks about */
    house(b) {
      /* The pointed end of the roof faces the front, so it reads as a house from above */
      b.p("box", C.cream, 0.6, 0.34, 0.32, -0.06, 0.17, -0.3).g(prism(), C.red, 0.4, 0.4, 0.82, -0.06, 0.44, -0.29, HALF).g(prism(), C.cream, 0.36, 0.3, 0.66, -0.06, 0.415, -0.275, HALF);
      b.p("box", dk(C.red, 0.82), 0.05, 0.03, 0.42, -0.06, 0.645, -0.29);
      b.p("box", C.woodD, 0.13, 0.22, 0.035, -0.06, 0.11, -0.138).p("bit", C.yellow, 0.025, 0.025, 0.025, -0.02, 0.11, -0.118).p("cyl", C.glass, 0.1, 0.03, 0.1, -0.06, 0.42, -0.112, 0, HALF);
      panes(b, [-0.25, 0.13], [0.19], -0.138, 0.1, 0.11);
      /* A house at the side of its square shows the camera a side wall. So the roof has a second, lower gable across
         it, and each side wall has a door and a round window of its own: it reads as a house from three sides. */
      b.g(prism(), C.red, 0.68, 0.34, 0.46, -0.06, 0.42, -0.3).g(prism(), C.cream, 0.72, 0.26, 0.36, -0.06, 0.4, -0.3);
      [[-0.362, -1], [0.242, 1]].forEach(([x, sd]) => b.p("box", C.woodD, 0.035, 0.2, 0.11, x, 0.1, -0.3).p("cyl", C.glass, 0.085, 0.03, 0.085, x + sd * 0.012, 0.39, -0.3, 0, 0, HALF).p("box", C.walk, 0.1, 0.02, 0.15, x + sd * 0.06, 0.01, -0.3));
      b.p("box", C.terracotta, 0.08, 0.2, 0.08, -0.26, 0.52, -0.36).p("box", C.walk, 0.18, 0.025, 0.14, -0.06, 0.013, -0.06);
      /* The flag */
      b.p("post", C.steel, 0.03, 0.74, 0.03, 0.37, 0.37, -0.22).p("bit", C.gold, 0.05, 0.05, 0.05, 0.37, 0.75, -0.22).p("box", C.yellow, 0.2, 0.12, 0.025, 0.27, 0.66, -0.22);
      return b.p("puff", C.leaf, 0.16, 0.14, 0.16, -0.42, 0.07, -0.2).p("puff", C.leafL, 0.13, 0.12, 0.13, 0.4, 0.06, -0.06);
    },
    /* A charging pad the bot drives over */
    pad(b) {
      b.p("cyl", C.dark, 0.66, 0.05, 0.66, 0, 0.025, 0).p("cyl", C.mint, 0.56, 0.06, 0.56, 0, 0.03, 0).p("cyl", C.night, 0.46, 0.07, 0.46, 0, 0.035, 0);
      b.p("box", C.yellow, 0.07, 0.03, 0.2, 0.035, 0.075, -0.075, -0.45).p("box", C.yellow, 0.2, 0.03, 0.07, 0, 0.075, 0).p("box", C.yellow, 0.07, 0.03, 0.2, -0.035, 0.075, 0.075, -0.45);
      return b.p("box", C.steel, 0.12, 0.34, 0.1, -0.37, 0.17, -0.36).p("box", C.yellow, 0.14, 0.09, 0.12, -0.37, 0.37, -0.36).p("bit", C.mint, 0.05, 0.05, 0.05, -0.37, 0.24, -0.305);
    },
    /* The delivery bot's body. look: one of six colors. face: eyes, heart, or visor. */
    botBody(b, look, face) {
      const col = LOOKS[look || 0] || LOOKS[0];
      wheels(b, [-0.19, 0.19], [-0.1, 0.1], 0.13, 0.07);
      b.p("box", col, 0.36, 0.25, 0.3, 0, 0.2, 0).p("box", dk(col, 0.74), 0.38, 0.05, 0.32, 0, 0.1, 0);
      b.p("box", C.night, 0.28, 0.14, 0.04, 0, 0.225, 0.14);
      if (face === "heart") [-0.065, 0.065].forEach((x) => b.p("bit", "#FF7AA2", 0.05, 0.05, 0.03, x - 0.02, 0.24, 0.162).p("bit", "#FF7AA2", 0.05, 0.05, 0.03, x + 0.02, 0.24, 0.162).p("box", "#FF7AA2", 0.052, 0.052, 0.025, x, 0.215, 0.16, 0, 0, Math.PI / 4));
      else if (face === "visor") b.p("box", C.mint, 0.23, 0.06, 0.03, 0, 0.23, 0.16).p("box", C.white, 0.07, 0.06, 0.032, -0.075, 0.23, 0.161);
      else b.p("bit", C.mint, 0.065, 0.065, 0.03, -0.065, 0.23, 0.162).p("bit", C.mint, 0.065, 0.065, 0.03, 0.065, 0.23, 0.162);
      /* A tray on the back for packages, a bumper, and two tail lights */
      b.p("box", C.steel, 0.34, 0.03, 0.16, 0, 0.17, -0.22).p("box", C.steelD, 0.34, 0.07, 0.03, 0, 0.2, -0.3);
      return b.p("box", C.dark, 0.3, 0.05, 0.05, 0, 0.08, 0.16).p("bit", C.red, 0.04, 0.04, 0.03, -0.14, 0.26, -0.15).p("bit", C.red, 0.04, 0.04, 0.03, 0.14, 0.26, -0.15);
    },
    /* What sits on the bot's head: antenna, prop (a propeller), or crown. Drawn with its foot at (0, 0, 0). */
    botTop(b, top) {
      if (top === "prop") return b.p("post", C.dark, 0.03, 0.1, 0.03, 0, 0.05, 0).p("box", "#E8EEFF", 0.3, 0.02, 0.07, 0, 0.11, 0).p("box", "#E8EEFF", 0.07, 0.02, 0.3, 0, 0.11, 0).p("bit", C.dark, 0.06, 0.05, 0.06, 0, 0.115, 0);
      if (top === "crown") { b.p("cyl", C.yellow, 0.24, 0.07, 0.24, 0, 0.035, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; b.p("cone", C.yellow, 0.08, 0.1, 0.08, Math.sin(a) * 0.085, 0.11, Math.cos(a) * 0.085); } return b.p("bit", C.red, 0.05, 0.05, 0.05, 0, 0.06, 0.12); }
      return b.p("post", C.dark, 0.03, 0.13, 0.03, 0, 0.065, 0).p("bit", C.yellow, 0.085, 0.085, 0.085, 0, 0.16, 0);
    },
    /* A package, 1 wide (the scene sizes it) */
    box(b) { return parcel(b, 0, 0.5, 0, 1, 0); },
    /* The arrow that bounces over the house waiting for its package. Its point is at (0, 0, 0). */
    arrow(b) { return b.p("cone", C.yellow, 0.2, 0.2, 0.2, 0, 0.1, 0, 0, Math.PI).p("box", C.yellow, 0.08, 0.14, 0.08, 0, 0.26, 0).p("cone", C.gold, 0.1, 0.06, 0.1, 0, 0.03, 0, 0, Math.PI); },
    /* ----- The street around the squares ----- */
    car(b, n) {
      const col = [C.red, C.blue, C.yellow, C.teal][(n || 0) % 4];
      wheels(b, [-0.16, 0.16], [-0.125, 0.125], 0.12, 0.05);
      b.p("box", col, 0.52, 0.15, 0.27, 0, 0.14, 0).p("box", C.glass, 0.26, 0.12, 0.23, -0.03, 0.26, 0).p("box", dk(col, 0.8), 0.25, 0.03, 0.22, -0.03, 0.325, 0);
      return b.p("bit", C.white, 0.04, 0.05, 0.06, 0.26, 0.15, -0.08).p("bit", C.white, 0.04, 0.05, 0.06, 0.26, 0.15, 0.08).p("bit", C.red, 0.03, 0.04, 0.05, -0.26, 0.15, -0.09).p("bit", C.red, 0.03, 0.04, 0.05, -0.26, 0.15, 0.09);
    },
    drone(b) {
      b.p("ball", C.white, 0.2, 0.1, 0.2, 0, 0, 0).p("bit", C.mint, 0.05, 0.05, 0.05, 0, 0.0, 0.1);
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, z]) => b.seg(C.dark, [0, 0.01, 0], [x * 0.17, 0.03, z * 0.17], 0.025, "post").p("cyl", C.steel, 0.17, 0.012, 0.17, x * 0.17, 0.06, z * 0.17));
      b.seg(C.dark, [0, -0.04, 0], [0, -0.11, 0], 0.015, "post");
      return parcel(b, 0, -0.17, 0, 0.12, 0.3);
    },
    bird(b) { return b.p("puff", C.white, 0.09, 0.07, 0.16, 0, 0, 0).p("bit", C.white, 0.06, 0.06, 0.06, 0, 0.02, 0.09).p("cone", C.orange, 0.025, 0.04, 0.025, 0, 0.02, 0.13, 0, HALF); },
    wing(b) { return b.p("box", C.steel, 0.16, 0.015, 0.09, 0.08, 0, 0); },
    /* The signal tower: Signal Squad sends messages, and this is where they go out */
    tower(b) {
      const legs = [[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]], top = 1.25;
      b.p("box", C.walk2, 0.62, 0.06, 0.62, 0, 0.03, 0);
      legs.forEach(([x, z], i) => { const n = legs[(i + 1) % 4]; b.seg(C.steel, [x, 0.05, z], [x * 0.2, top, z * 0.2], 0.035, "post");
        [0.3, 0.6, 0.9].forEach((u, k) => { const a = 1 - u * 0.8, c = 1 - (u + 0.3) * 0.8; b.seg(C.steelD, [x * a, 0.05 + u * (top - 0.05), z * a], [n[0] * a, 0.05 + u * (top - 0.05), n[1] * a], 0.022, "post"); if (k < 2) b.seg(C.steelD, [x * a, 0.05 + u * (top - 0.05), z * a], [n[0] * c, 0.05 + (u + 0.3) * (top - 0.05), n[1] * c], 0.018, "post"); }); });
      b.p("post", C.steelD, 0.04, 0.3, 0.04, 0, top + 0.13, 0).p("ball", C.yellow, 0.13, 0.13, 0.13, 0, top + 0.31, 0);
      return b.p("cyl", C.white, 0.2, 0.04, 0.2, 0.1, top - 0.2, 0.08, 0.6, 1.1).p("cyl", C.white, 0.16, 0.04, 0.16, -0.1, top - 0.42, 0.1, -0.7, 1.1);
    },
    tree(b) { return b.p("post", C.woodD, 0.1, 0.34, 0.1, 0, 0.17, 0).p("ball", C.leaf, 0.5, 0.46, 0.5, 0, 0.52, 0).p("puff", C.leafL, 0.3, 0.28, 0.3, 0.1, 0.72, 0.06).p("puff", C.leafD, 0.3, 0.26, 0.3, -0.14, 0.42, 0.1); },
    bush(b) { return b.p("puff", C.leaf, 0.3, 0.22, 0.28, 0, 0.1, 0).p("puff", C.leafL, 0.2, 0.18, 0.2, 0.13, 0.09, 0.05).p("puff", C.leafD, 0.2, 0.16, 0.2, -0.13, 0.08, 0.03); },
    lamp(b) { return b.p("post", C.dark, 0.035, 0.5, 0.035, 0, 0.25, 0).p("box", C.dark, 0.1, 0.03, 0.1, 0, 0.5, 0).p("ball", "#FFE9A8", 0.1, 0.1, 0.1, 0, 0.56, 0); },
    bench(b) { return b.p("box", C.wood, 0.34, 0.035, 0.12, 0, 0.11, 0).p("box", C.wood, 0.34, 0.1, 0.03, 0, 0.2, -0.055).p("box", C.dark, 0.03, 0.1, 0.11, -0.13, 0.05, 0).p("box", C.dark, 0.03, 0.1, 0.11, 0.13, 0.05, 0); },
    planter(b) { b.p("box", C.terracotta, 0.3, 0.12, 0.18, 0, 0.06, 0); [-0.09, 0, 0.09].forEach((x, i) => b.p("puff", i % 2 ? C.leafL : C.leaf, 0.12, 0.12, 0.12, x, 0.15, 0).p("bit", [C.pink, C.yellow, C.white][i], 0.05, 0.05, 0.05, x + 0.02, 0.21, 0.02)); return b; },
    mailbox(b) { return b.p("post", C.dark, 0.035, 0.16, 0.035, 0, 0.08, 0).p("box", C.blue, 0.13, 0.13, 0.1, 0, 0.21, 0).p("box", C.white, 0.08, 0.02, 0.02, 0, 0.23, 0.052); },
    /* A plain far-off building, for the skyline a tall window shows behind the city */
    block(b, n) { const col = WALLS[(n || 0) % 4], hgt = 1.1 + ((n || 0) % 3) * 0.5; b.p("box", col, 1, hgt, 0.9, 0, hgt / 2, 0).p("box", dk(col, 0.78), 1.05, 0.08, 0.95, 0, hgt, 0); panes(b, [-0.28, 0, 0.28], [hgt * 0.3, hgt * 0.62], 0.455, 0.16, hgt * 0.16); return b; }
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
    const CAM = { pos: [0, 22, 14.2], look: [0, 0, 0.5], fov: 22, sky: C.grass };
    const BOX = { x: 134, y: 122, w: 572, h: 360 };       // where the squares go on the 800 by 560 picture
    const calm = st.calm;
    const basic = (color, opacity) => st.keep(new T.MeshBasicMaterial({ color, transparent: opacity !== undefined, opacity: opacity === undefined ? 1 : opacity, depthWrite: opacity === undefined }));
    const meshOf = (fn, kind) => { const b = V.Builder(); fn(b); const m = new T.Mesh(st.keep(b.geo()), st.mats[kind || "hard"]); m.frustumCulled = false; return m; };
    const key = (x, y) => x + "," + y;
    let f = null, map = null, opt = {}, ground = null, cellMesh = null, ppl = null, live = null;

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
      rr(left, S.zt - S.lane, S.xr + S.lane, S.zt + S.lane, 0.24 * c, C.road);
      rr(S.xr - S.lane, S.zt - S.lane, S.xr + S.lane, far, 0.24 * c, C.road);
      g.strokeStyle = C.line; g.lineWidth = L(0.03 * c); g.setLineDash([L(0.16 * c), L(0.16 * c)]); g.globalAlpha = 0.8;
      g.beginPath(); g.moveTo(X(left), Z(S.zt)); g.lineTo(X(S.xr), Z(S.zt)); g.lineTo(X(S.xr), Z(far)); g.stroke();
      g.setLineDash([]); g.globalAlpha = 1;
      /* A crossing from the plaza */
      for (let i = 0; i < 4; i++) rr(S.xr - S.lane + (0.06 + i * 0.14) * c, S.plaza - 0.36 * c, S.xr - S.lane + (0.13 + i * 0.14) * c, S.plaza - 0.08 * c, 0.01 * c, "rgba(255,253,247,.85)");
      /* Paving lines on the plaza */
      g.strokeStyle = "rgba(138,90,52,.16)"; g.lineWidth = Math.max(1, L(0.012 * c));
      for (let x = f.x0; x <= f.x1 + 0.01; x += c / 2) { g.beginPath(); g.moveTo(X(x), Z(f.z1 + S.curb)); g.lineTo(X(x), Z(S.plaza)); g.stroke(); }
      /* The squares: the bot's road is one deep color, and every building stands on a pale slab */
      rr(f.x0 - 0.03 * c, f.z0 - 0.03 * c, f.x1 + 0.03 * c, f.z1 + 0.03 * c, 0.1 * c, C.block);
      const spots = [];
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
          spots.push([xa + c / 2, za + c / 2]);
        }
      }
      spots.forEach(([sx, sz]) => {
        rr(sx - 0.25 * c, sz - 0.25 * c, sx + 0.25 * c, sz + 0.25 * c, 0.08 * c, "rgba(255,210,63,.5)");
        g.strokeStyle = C.yellow; g.lineWidth = Math.max(2, L(0.035 * c)); g.setLineDash([L(0.1 * c), L(0.06 * c)]);
        g.beginPath(); g.roundRect ? g.roundRect(X(sx - 0.25 * c), Z(sz - 0.25 * c), L(0.5 * c), L(0.5 * c), L(0.08 * c)) : g.rect(X(sx - 0.25 * c), Z(sz - 0.25 * c), L(0.5 * c), L(0.5 * c)); g.stroke();
        g.setLineDash([]);
      });
      g.strokeStyle = "rgba(255,253,247,.42)"; g.lineWidth = Math.max(1.5, L(0.022 * c)); g.setLineDash([L(0.09 * c), L(0.07 * c)]);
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
      if (b.count()) { cellMesh = new T.Mesh(b.geo(), st.mats.hard); cellMesh.frustumCulled = false; st.add(cellMesh); }
      if (ground) { paint(ground.g, ground.canvas.width, ground.canvas.height, ground.ppu, ground.x0, ground.z0); ground.tex.needsUpdate = true; }
    }

    /* ---------- The site around the squares, and the world past it ---------- */
    function site() {
      const c = f.c, S = streets(), hard = V.Builder(), soft = V.Builder(), shade = [], out = st.outside();
      const far = Math.max(out.near, f.z1 + 3 * c), x0 = -13, x1 = 13, z0 = S.zt - S.lane - S.walk - 0.1 * c, ppu = 56;
      ground = st.patch(x0, z0, x1, far, ppu, (g, w, h, pp) => paint(g, w, h, pp, x0, z0));
      Object.assign(ground, { ppu, x0, z0 });
      const put = (kind, x, z, k, turn, sh) => { PIECE[kind](at(kind === "tree" || kind === "bush" ? soft : hard, x, z, k * c, turn || 0)); if (sh) shade.push([x + 0.03 * c, z + 0.04 * c, sh * k * c]); };
      const xo = S.xr + S.lane + S.walk;       // the outside edge of the side street's sidewalk
      /* The plaza in front: lamps, planters, benches, and a mailbox, all low and off the squares */
      put("lamp", f.x0 - 0.02 * c, f.z1 + 0.34 * c, 1, 0, 0.1); put("lamp", f.x1 + 0.02 * c, f.z1 + 0.34 * c, 1, 0, 0.1);
      /* They stand in a row against the block and face the plaza, so neighbors walk past in front and can sit down */
      live.seats = [];
      for (let i = 1; i < map.W; i += 2) { const x = f.x0 + i * c + c / 2, z = f.z1 + 0.4 * c; put(i % 4 === 1 ? "planter" : "bench", x, z, 1, 0, 0.16); if (i % 4 === 3) live.seats.push({ at: [x, z + 0.02 * c], face: 0 }); }
      put("mailbox", f.x0 + 0.42 * c, f.z1 + 0.4 * c, 1, 0, 0.08);
      live.parkSeat = { at: [S.helper[0] - 0.4 * c, S.helper[1] - 0.2 * c], face: HALF };
      /* The park on the left: the signal tower at the back, and a bench where the career helper waits */
      put("tower", S.tower[0], S.tower[1], 0.92, 0.3, 0.34);
      put("tree", S.tower[0] - 0.62 * c, S.tower[1] + 0.75 * c, 1.1, 0.4, 0.26); put("bush", S.tower[0] + 0.1 * c, S.tower[1] + 0.85 * c, 1.1, 1, 0.2);
      put("bench", S.helper[0] - 0.42 * c, S.helper[1] - 0.2 * c, 1, HALF, 0.16); put("tree", S.helper[0] - 0.7 * c, S.helper[1] - 0.95 * c, 1, 2.1, 0.26);
      put("bush", S.helper[0] - 1.05 * c, S.helper[1] + 0.65 * c, 1.2, 2, 0.2); put("tree", S.helper[0] - 1.5 * c, S.helper[1] + 0.2 * c, 1.2, 1, 0.26); put("tree", S.tower[0] - 1.6 * c, S.tower[1] + 0.2 * c, 1.15, 3, 0.26);
      /* Past the side street on the right */
      put("tree", xo + 0.45 * c, f.z1 - 0.75 * c, 1.1, 1.2, 0.26); put("bush", xo + 0.3 * c, f.z1 + 0.2 * c, 1.2, 0.5, 0.2); put("tree", xo + 0.5 * c, f.z0 + 0.9 * c, 1.2, 0.5, 0.26); put("bush", xo + 0.35 * c, f.z0 + 2.1 * c, 1.1, 0.5, 0.2);
      /* Behind the street at the back: a row of lamps, trees, and bushes */
      const back = S.zt - S.lane - S.walk;
      for (let i = -3; i <= map.W + 1; i++) { const x = f.x0 + (i + 0.5) * c; if ((i + 8) % 3 === 0) put("lamp", x, back + 0.1 * c, 1, 0, 0.1); else put((i + 8) % 3 === 1 ? "tree" : "bush", x, back - 0.34 * c, 1 + ((i + 8) % 2) * 0.15, i, 0.24); }
      /* In front of the plaza, where only a tall window looks: a lawn */
      const r = V.rnd(map.W * 7 + map.H);
      for (let z = S.plaza + 0.9 * c; z < far - 0.5; z += 1.25 * c) for (let x = f.x0 - c; x < f.x1 - 0.2 * c; x += 1.5 * c) { const kind = r() < 0.45 ? "tree" : r() < 0.6 ? "bush" : "planter"; put(kind, x + (r() - 0.5) * c, z + (r() - 0.5) * 0.5 * c, 0.95 + r() * 0.3, r() * 6, kind === "tree" ? 0.26 : 0.18); }
      st.mesh(hard, "hard"); st.mesh(soft, "soft");
      /* The surround, for tall and narrow stages: nothing here is ever inside the picture */
      let seed = 41;
      const sow = (kind, n, z, size, more, arg) => st.scatter(Object.assign({ piece: (b) => PIECE[kind](b, arg), kind: kind === "tree" || kind === "bush" ? "soft" : "hard", z, n, size, seed: seed++, shadeTo: shade }, more));
      st.air("#BFE3F2", 48, 250);
      st.hills({ seed: 41 });
      [0, 1, 2, 3].forEach((n) => sow("block", 16, [out.back - 2.5, out.back - 22], [1.5, 2.3], { gap: 1.0, tall: 2.2, shade: 0.8, still: true }, n));
      sow("tree", 110, [out.back - 1, out.back - 44], [1.7, 2.6], { gap: 0.5, tall: 1, shade: 0.3, grow: 0.02 });
      sow("bush", 40, [out.back - 0.5, out.back - 14], [1.6, 2.4], { gap: 0.4, tall: 0.3, shade: 0.2 });
      st.shadows(shade);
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
      [-0.085, 0.085].forEach((x, i) => { const m = new T.Mesh(geo, st.mats.hard); m.scale.setScalar(0.16 * c); m.position.set(x * 1.18 * c, 0.185 * 1.18 * c, -0.22 * 1.18 * c); m.rotation.y = i ? -0.15 : 0.2; m.visible = false; bot.g.add(m); bot.cargo.push(m); });
      const shade = new T.Mesh(st.keep(new T.CircleGeometry(0.3 * c, 16)), basic(0x1b2440, 0.28));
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
        st.add(arrow); st.add(box);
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
      live.birds = [0, 1].map((n) => { const g = new T.Group(), body = new T.Mesh(birdGeo, st.mats.hard), l = new T.Mesh(wingGeo, st.mats.hard), r = new T.Mesh(wingGeo, st.mats.hard); r.rotation.y = Math.PI; [body, l, r].forEach((m) => { m.frustumCulled = false; }); g.add(body, l, r); st.add(g); return { g, l, r, cx: tx - n * 0.2 * c, cz: tz + n * 0.3 * c, rad: (n ? 0.45 : 0.72) * c, y: (n ? 1.95 : 1.7) * c, sp: n ? -0.8 : 0.65, ph: n * 2 }; });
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
        if (!gl.got) { gl.arrow.position.y = (0.46 + Math.abs(Math.sin(now * 2.6 + gl.phase)) * 0.14) * c; gl.arrow.rotation.y = now * 1.4; if (gl.who) gl.who.wave = (now + gl.phase * 2) % 7 < 1.7; }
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
    function still() {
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
        map = m; opt = o || {}; ground = null; cellMesh = null; live = {};
        st.view(CAM);
        f = layout(m.W, m.H);
        st.grass(C.grass);
        ppl = MK.people3d && KIT.kkBuild ? MK.people3d(st, { size: 0.62, tipHats: false }) : null;
        site();
        buildCells();
        makeBot();
        extras();
        goalsPads();
        life();
        if (calm) { still(); if (ppl) ppl.tick(0); }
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
