/* Valley Grower 3D scenes for Fall: loading crates on the truck, the farmers market stand,
   and the port where the harvest ships out. See scenes-vg.js for how these work.
   The port (rebuilt 2026-12-15) has three dock workers from the shared character kit
   (../shared/kk/), which index.html loads for it. Its pieces are makers on V.port, and the reference viewer builds
   its Port pages from the same makers. */
(function () {
  const { s } = KIT;
  const V = KIT.vg3d;
  if (!V || !V.swap) return;
  const T = window.THREE, K = V.clay, { swap, FARM, flat } = V, { ease, smooth } = V.util;
  const A = KIT.art;

  /* ---------- Round 1: a flatbed truck, and crates that hop between the pile and the truck ---------- */
  let load = null;   // the truck scene on screen, so crate() can add crates to it
  swap("truck", (st) => {
    st.view(FARM);
    K.scene(st);
    const BED = 0.78, CR = 0.4;   // height of the truck bed, and of a crate
    /* The mission puts crates on the truck in 2 rows of 5. Find where those spots land on the bed. */
    const rowA = st.ground(565, 310, BED + CR / 2), rowB = st.ground(565, 264, BED + CR / 2);
    const left = st.ground(424, 310, BED).x, right = st.ground(706, 310, BED).x, zc = (rowA.z + rowB.z) / 2, deep = Math.abs(rowA.z - rowB.z) + 1.0;
    const cabW = 0.95, len = right - left;
    V.farmyard(st, { x0: -9, x1: 9.5, z0: zc - 3.2, z1: zc + 3.6 }, { seed: 14, dirt: K.patch(st.ground(20, 300).x - 0.3, zc - 3.5, right + cabW + 1.8, zc + 3.7, 1.2) });
    const b = V.Builder(), cx = (left + right) / 2;
    const nose = V.truck(b, { len, deep, bed: BED, cab: cabW });
    const truck3 = new T.Mesh(st.keep(b.geo()), st.mats.hard);
    truck3.position.set(cx, 0, zc);
    st.add(truck3);
    /* The Ag Mechanic keeps the truck running. They stand by the cab, and wave when it drives off. */
    const mechAt = st.ground(768, 512), mech = V.person(st, "VG-AGMECH", mechAt.x, mechAt.z, { turn: -0.5, size: 0.78, lean: 0.2 });

    /* Crates: one model, copied. Each copy follows its see-through SVG button. */
    const cb = V.Clay(); V.grapeCrate(cb, CR);
    const crates = new T.InstancedMesh(st.keep(cb.geo()), st.mats.hard, 16);
    crates.frustumCulled = false; crates.count = 0; st.add(crates);
    const list = [], M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), S = new T.Vector3(1, 1, 1), P = new T.Vector3();
    const el = s("g", { class: "truck" });
    let drive = -1;
    const here = { st, list, add(g, w) { list.push({ g, w, pos: null, hop: 1, ry: (list.length * 2.4) % 0.5 - 0.25 }); crates.count = list.length; } };
    load = here;
    st.tick((dt, now) => {
      if (load !== here) return;
      if (drive < 0 && el.parentNode && el.parentNode.classList.contains("drive")) drive = now;
      const go = drive < 0 ? 0 : st.calm ? 40 : Math.pow(Math.max(0, now - drive), 2.2) * 7;
      truck3.position.x = cx + go;
      if (mech) mech.show(drive >= 0 && now - drive < 4.5 ? "wave" : "idle", dt);
      truck3.position.y = drive >= 0 || st.calm ? Math.abs(Math.sin(now * 18)) * 0.015 * Math.min(1, go) : 0;
      list.forEach((c, i) => {
        const btn = c.g.parentNode, tf = btn && btn.getAttribute && /translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(btn.getAttribute("transform") || "");
        if (!tf) return;
        const sx = +tf[1] + c.w / 2, sy = +tf[2] + c.w * 0.35, on = sx > 420;
        const goal = on ? st.ground(sx, sy, BED + CR / 2) : st.ground(sx, sy + c.w * 0.2, 0);
        goal.y = on ? BED : 0.01;
        if (!c.pos) c.pos = goal.clone();
        if (c.goal && c.goal.distanceTo(goal) > 0.05) { c.from = c.pos.clone(); c.hop = 0; }
        c.goal = goal;
        if (c.hop < 1) { c.hop = st.calm ? 1 : Math.min(1, c.hop + dt * 3.2); const k = smooth(c.hop); c.pos.lerpVectors(c.from, goal, k); c.pos.y += Math.sin(k * Math.PI) * 1.3; }
        else c.pos.copy(goal);
        const riding = drive >= 0 && btn.parentNode && btn.parentNode.classList.contains("drive");
        crates.setMatrixAt(i, M.compose(P.copy(c.pos).setX(c.pos.x + (riding ? go : 0)), Q.setFromAxisAngle(UP, on ? 0 : c.ry), S));
      });
      crates.instanceMatrix.needsUpdate = true;
    });
    return el;
  });
  V.market = {};   // the market's pieces: the stand, baskets of produce, crates, and pumpkins
  /* A wood crate piled with bunches of purple grapes. Its bottom is at 0. */
  V.grapeCrate = function (b, tall) {
    K.woodCrate(b, tall * 0.8);
    const r = V.rnd(12), g = K.sphere(7, 4), C = ["#6F3796", "#8747AE", "#9C5CC2"];
    for (let i = 0; i < 34; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.5) / 34), x = Math.cos(a) * d * tall * 0.52, z = Math.sin(a) * d * tall * 0.4, up = 1 - Math.hypot(x / tall, z / tall * 1.2); b.put(g, C[i % 3], x, tall * (0.7 + up * 0.26), z, 0, 0, 0, tall * 0.27); }
    b.put(K.tube([[0.02, tall * 0.9, 0], [0.05, tall * 1.12, 0.01], [0.11, tall * 1.16, 0.03]], 0.014, 5), "#7A5A36");
    [0.5, 2.4].forEach((a) => b.put(K.leaf(), "#77B84C", 0.03, tall * 1.02, 0, a, 0, 0.12, tall * 0.36, tall * 0.4, tall * 0.3));
    return b;
  };
  swap("crate", (st, x, y, w) => {
    if (!load || load.st !== st) return flat.crate(x, y, w);
    const g = s("g", { class: "crate" }, s("rect", { x: x - 2, y: y - 8, width: w + 4, height: w * 0.7 + 10, rx: 6, fill: "transparent" }));
    load.add(g, w);
    return g;
  });

  /* ---------- Round 2: the farmers market stand ---------- */
  let stand = null;
  swap("stall", (st) => {
    st.view(FARM);
    K.scene(st, { box: [-13, 13, -9, 10] });
    const TOP = 1.5;   // height of the counter
    const fl = st.ground(96, 505), fr = st.ground(704, 505), back = st.ground(400, 300, TOP);
    const x0 = fl.x, x1 = fr.x, zf = fl.z, zb = Math.min(back.z, zf - 2.2), wide = x1 - x0, deep = zf - zb, cx = (x0 + x1) / 2, cz = (zf + zb) / 2;
    V.farmyard(st, { x0: x0 - 2.6, x1: x1 + 2.6, z0: zb - 0.8, z1: zf + 2 }, { seed: 23, dirt: K.patch(x0 - 2.5, zb - 2.4, x1 + 2.5, zf + 1.6, 1.2) });
    const b = V.Builder(), c = V.Clay();
    V.market.stand(b, x0, x1, zb, zf, TOP);
    /* Extra harvest beside the stand */
    [[x0 - 1.2, zf - 0.6, 0.3, 0], [x1 + 1.2, zf - 0.8, -0.2, 1], [x1 + 1.5, zf + 0.5, 0.5, 2]].forEach(([x, z, ry, k]) => c.at(x, 0, z, ry, 1, (q) => V.market.crate(q, k)));
    c.at(x0 - 1.3, 0, zf + 0.55, 0, 1.9, K.barrel);
    [[x0 - 2.15, zf - 0.1, 0.36, 0.6], [x0 - 1.95, zf + 1.1, 0.27, 2], [x1 + 2.4, zf - 0.2, 0.3, 1]].forEach(([x, z, k, ry]) => c.at(x, 0, z, ry, k, K.pumpkin));
    st.mesh(b, "hard"); st.mesh(c, "hard");
    stand = { st, TOP, items: V.Clay(), mesh: null, n: 0 };
    /* The Agribusiness Entrepreneur runs the stand. They stand behind the counter, wave hello once, then wait. */
    const boss = V.person(st, "VG-AGBIZ", cx, zb - 0.5, { size: 1.0, y: 0.5, lean: 0.1, shade: false });
    if (boss) st.tick((dt, now) => boss.show(now > 0.8 && now < 3.4 ? "wave" : "idle", dt));
    return s("g", { class: "stall" });
  });
  /* Baskets of produce. Each maker fills a V.Clay() with one full basket about 1.25 wide, with its bottom at 0. */
  const PILE = [[-0.3, 0, 0.1], [0, 0, 0.16], [0.3, 0, 0.1], [-0.16, 0, -0.12], [0.16, 0, -0.12], [-0.14, 0.17, 0.06], [0.15, 0.17, 0.04], [0, 0.2, -0.06], [0, 0.32, 0.02]];
  const nutG = (() => { let g; return () => g || (g = K.surf(9, 6, (u, v) => { const a = u * 6.2832, p = v * Math.PI, q = Math.sin(p) * (0.5 - 0.16 * Math.cos(p)); return [Math.cos(p) * 0.85, Math.cos(a) * q * 0.62, Math.sin(a) * q]; }, true)); })();
  V.market.basket = function (b) {
    const n = 40;
    b.put(K.surf(n, 7, (u, v) => { const a = u * 6.2832, k = Math.round(v * 7), wave = ((Math.floor(u * n) + k) % 2 ? 1 : -1) * 0.012, q = [0.5, 0.63, 0.625, 0.61, 0.59, 0.565, 0.54, 0.5][k] + (k && k < 7 ? wave : 0), y = [0.27, 0.3, 0.25, 0.2, 0.15, 0.1, 0.05, 0][k]; return [Math.cos(a) * q, y, -Math.sin(a) * q * 0.82]; }, true, (u, v) => K.times(K.rgb("#D8AE72"), (Math.floor(u * n) + Math.round(v * 7)) % 2 ? 1.05 : 0.84)), null);
    b.put(K.tube(Array.from({ length: 25 }, (_, i) => [Math.cos(i / 24 * 6.2832) * 0.615, 0.31, Math.sin(i / 24 * 6.2832) * 0.505]), 0.042, 7), "#B98048");
    b.put(K.turn([[0, 0.24], [0.56, 0.23]], 20), "#7D5630", 0, 0, 0, 0, 0, 0, 1, 1, 0.82);
    return b;
  };
  V.market.produce = function (b, kind) {
    V.market.basket(b);
    const r = V.rnd(9), ball = K.sphere(12, 8), bead = K.sphere(8, 5);
    if (kind === "almonds" || (kind !== "peaches" && kind !== "grapes")) {
      const nut = kind === "almonds", C = nut ? ["#C98F55", "#B87B42", "#D9A468"] : ["#5A3B31", "#4A2E27", "#6B4A3B"];
      for (let i = 0; i < 62; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.5) / 62), y = 0.3 + (1 - d * d) * 0.34 + r() * 0.03; b.put(nut ? nutG() : K.blob([[0, 0, 0, 0.5], [0.34, 0.02, 0.1, 0.3], [-0.3, 0, -0.12, 0.34]], C[1], C[2], 8, 6), nut ? C[i % 3] : null, Math.cos(a) * d * 0.53, y, Math.sin(a) * d * 0.44, r() * 6, r() * 0.6 - 0.3, r() * 0.8 - 0.4, nut ? 0.125 : 0.13, nut ? 0.125 : 0.075, nut ? 0.125 : 0.1); }
      return b;
    }
    PILE.forEach(([dx, dy, dz], i) => {
      const x = dx * 1.2, y = 0.42 + dy, z = dz * 1.4;
      if (kind === "peaches") {
        b.put(K.surf(14, 9, (u, v) => { const a = u * 6.2832, p = v * Math.PI, k = 0.5 * (1 - 0.13 * Math.exp(-Math.pow(Math.atan2(Math.sin(a), Math.cos(a)) * 3, 2)) * Math.sin(p) - 0.12 * Math.exp(-p * p * 7)), q = Math.sin(p) * k; return [Math.cos(a) * q, Math.cos(p) * k, -Math.sin(a) * q]; }, true, (u, v) => K.blend(K.rgb("#FFC06A"), K.rgb("#F0705A"), K.step(0.25, 0.75, K.noise(Math.cos(u * 6.2832) * 1.4 + i, v * 2.4)))), null, x, y, z, i * 1.9 + 4, 0.2, 0, 0.35);
        if (i > 3) b.put(K.leaf(), "#6FB24A", x, y + 0.14, z, i * 1.7, 0, 0.3, 0.2, 0.2, 0.16);
      } else {
        for (let k = 0; k < 11; k++) { const a = k * 2.4, d = 0.13 * Math.sqrt(k / 11); b.put(bead, ["#6F3796", "#8747AE", "#A062C6"][(k + i) % 3], x + Math.cos(a) * d, y + 0.02 - d * 0.6 + (k % 3) * 0.02, z + Math.sin(a) * d, 0, 0, 0, 0.13); }
        if (i > 5) b.put(K.tube([[x, y + 0.05, z], [x + 0.02, y + 0.16, z]], 0.014, 5), "#7A5A36").put(K.leaf(), "#77B84C", x, y + 0.1, z, i * 2, 0, 0.25, 0.2, 0.2, 0.17);
      }
    });
    return b;
  };
  /* A crate of carrots (0), lettuce (1), or potatoes (2) */
  V.market.crate = function (b, kind) {
    K.woodCrate(b, 0.42, 0.86, 0.66);
    const r = V.rnd(kind + 4);
    if (kind === 0) for (let i = 0; i < 13; i++) { const x = -0.31 + (i % 7) * 0.103, z = i < 7 ? 0.1 : -0.06, y = i < 7 ? 0.41 : 0.47; b.put(K.turn([[0, 0.22], [0.035, 0.21], [0.05, 0.16], [0.03, -0.08], [0, -0.22]], 8), i % 2 ? "#F58A2C" : "#EE7420", x + r() * 0.02, y, z, 0, 1.45, 0).put(K.leaf(), "#5FA045", x, y, z + 0.2, -1.571, 0, 0.5, 0.2, 0.2, 0.12).put(K.leaf(), "#7DBB57", x, y, z + 0.2, -1.2, 0, 0.8, 0.17, 0.2, 0.1); }
    else if (kind === 1) for (let i = 0; i < 6; i++) { const x = -0.26 + (i % 3) * 0.26, z = i < 3 ? 0.14 : -0.14; b.put(K.blob([[0, 0, 0, 0.11], [0.05, 0.02, 0.03, 0.08], [-0.05, 0.02, -0.03, 0.08]], "#7DB84C", "#D9F09A", 12, 7), null, x, 0.44, z); for (let k = 0; k < 7; k++) b.put(K.leaf(), k % 2 ? "#93CC58" : "#74B446", x, 0.4, z, k * 0.9, 0, 0.75, 0.2, 0.22, 0.24); }
    else for (let i = 0; i < 16; i++) b.put(K.bit(), i % 2 ? "#D2A871" : "#C2955C", (r() - 0.5) * 0.62, 0.38 + r() * 0.1, (r() - 0.5) * 0.42, r() * 6, 0, 0, 0.1, 0.075, 0.08);
    return b;
  };
  swap("produce", (st, kind, cx, cy) => {
    if (!stand || stand.st !== st) return flat.produce(kind, cx, cy);
    const p = st.ground(cx, cy + 34, stand.TOP + 0.1);
    stand.items.at(p.x, stand.TOP + 0.13, p.z, 0, 1, (b) => V.market.produce(b, kind));
    /* Rebuild the one mesh that holds every basket */
    if (stand.mesh) st.root.remove(stand.mesh);
    stand.mesh = st.mesh(stand.items, "hard");
    return s("g", { class: "produce" });
  });

  /* ---------- Round 3: the port, with a cargo ship ready to cross the Pacific ----------
     The ship lies along the quay under a gantry crane that loads its last containers. Trucks drive the dock road,
     a forklift moves farm crates on the wooden pier, and three dock workers walk, check, and wave.
     Each piece below is a maker that adds its shapes to a builder, so the scene and the reference viewer build the
     same thing (V.port). Sizes are in scene units: a container is 1.4 long. */
  const PC = { hull: "#C9503F", keel: "#4A3F3A", cream: "#F3E6D0", white: "#FBF4E6", deck: "#C7B08A", glass: "#9DD3D0", funnel: "#D9604F", yellow: "#EDB84A", orange: "#CF7C3C", dark: "#4A3F3A", steel: "#9AA3A8", tire: "#3A3430", boat: "#E59550", wood: "#8A6A4A", red: "#D9604F" };
  const BOX = ["#EDB84A", "#4F86C6", "#5FA052", "#8E6FC0", "#E59550", "#D9604F", "#2F8F92"];
  const CL = 1.4, CH = 0.56, CW = 0.6;                 // a shipping container: long, high, wide
  const DY = 0.4;                                      // the dock's top, above the sea at -0.3
  const SEA = -0.3;
  const shadeOf = (hex, k) => "#" + new T.Color(hex).multiplyScalar(k).getHexString();
  const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const P = V.port = { CL, CH, CW, BOX };

  /* The farmers market stand: a plank counter on legs, a striped awning held high at the back so it never hides the
     produce, a scale at one end, and a cash box at the other. The counter runs from x0 to x1 and from zb back to zf. */
  V.market.stand = function (b, x0, x1, zb, zf, TOP) {
    const wide = x1 - x0, deep = zf - zb, cx = (x0 + x1) / 2, cz = (zf + zb) / 2, WOOD = "#B98A5C", TRIM = "#C99A6A", FACE = "#E9CFA2", LINE = "#D8BB8B";
    b.p("box", FACE, wide, TOP - 0.16, deep, cx, (TOP - 0.16) / 2 + 0.16, cz);                 // counter, up on legs
    b.p("box", "#8A6A4A", wide - 0.5, 0.16, deep - 0.4, cx, 0.08, cz);                         // the dark gap under it
    b.p("box", WOOD, wide + 0.3, 0.14, deep + 0.3, cx, TOP + 0.03, cz);                        // counter top
    b.p("box", TRIM, wide + 0.34, 0.05, deep + 0.34, cx, TOP + 0.115, cz);
    b.p("box", TRIM, wide + 0.06, 0.14, 0.08, cx, TOP - 0.14, zf + 0.02).p("box", TRIM, wide + 0.06, 0.14, 0.08, cx, 0.3, zf + 0.02);
    [x0 + 0.1, x1 - 0.1].forEach((x) => [zb + 0.1, zf - 0.02].forEach((z) => b.p("box", WOOD, 0.24, TOP, 0.24, x, TOP / 2, z)));   // corner legs
    for (let i = 1; i < 12; i++) b.p("box", LINE, 0.035, TOP - 0.62, 0.03, x0 + i * wide / 12, TOP / 2 + 0.08, zf + 0.004);        // plank lines
    /* Posts, braces, and a striped awning */
    const AW = 4.3, az = zb - 0.5, N = 10;
    [x0 + 0.1, x1 - 0.1].forEach((x, i) => {
      b.p("cyl", WOOD, 0.18, AW, 0.18, x, AW / 2, az);
      b.seg(WOOD, [x, AW - 0.9, az], [x + (i ? -0.8 : 0.8), AW - 0.06, az], 0.1).seg(WOOD, [x, AW - 0.85, az], [x, AW - 0.3, az + 0.9], 0.1);
    });
    b.p("box", WOOD, wide + 0.3, 0.16, 0.16, cx, AW, az).p("box", WOOD, wide + 0.1, 0.1, 0.1, cx, AW - 0.42, az + 1.3);
    for (let i = 0; i < N; i++) {
      const c = i % 2 ? "#FBF4E6" : "#D9604F", x = x0 + (i + 0.5) * wide / N;
      b.p("box", c, wide / N + 0.02, 0.12, 1.5, x, AW - 0.2, az + 0.66, 0, 0.32);
      b.p("ball", c, wide / N, 0.4, 0.14, x, AW - 0.5, az + 1.36);
    }
    /* A produce scale: red base, a round dial with a needle, and a steel pan */
    const sx = x0 + wide * 0.725, y = TOP + 0.14, bz = cz - deep * 0.2;
    b.p("box", "#D9604F", 0.62, 0.16, 0.5, sx, y + 0.08, bz).p("box", "#D9604F", 0.2, 0.5, 0.16, sx, y + 0.36, bz - 0.1);
    b.p("cyl", "#FBF4E6", 0.5, 0.1, 0.5, sx, y + 0.42, bz + 0.02, 0, 1.1).p("cyl", "#B94A3C", 0.56, 0.07, 0.56, sx, y + 0.41, bz, 0, 1.1);
    b.p("box", "#4A3F3A", 0.03, 0.2, 0.03, sx + 0.04, y + 0.5, bz + 0.07, 0, 1.1 - Math.PI / 2, -0.5).p("dot", "#4A3F3A", 0.07, 0.07, 0.07, sx, y + 0.44, bz + 0.07);
    b.p("cyl", "#9AA3A8", 0.74, 0.07, 0.6, sx, y + 0.68, bz - 0.1).p("cyl", "#C2CACE", 0.6, 0.05, 0.48, sx, y + 0.7, bz - 0.1);
    /* A cash box with its lid up: bills on one side, coins on the other */
    const kx = x0 + wide * 0.275, GREEN = "#5E8F7B";
    b.p("box", GREEN, 0.7, 0.2, 0.5, kx, y + 0.1, bz).p("box", "#3F5F52", 0.6, 0.04, 0.4, kx, y + 0.2, bz);
    b.p("box", GREEN, 0.7, 0.07, 0.5, kx, y + 0.36, bz - 0.36, 0, -1.15);
    b.p("box", "#8FC27A", 0.2, 0.05, 0.32, kx - 0.16, y + 0.22, bz, 0.1).p("box", "#A5D08F", 0.2, 0.05, 0.32, kx - 0.14, y + 0.25, bz + 0.02, -0.15);
    [[0.1, -0.08], [0.2, 0.06], [0.13, 0.12], [0.24, -0.1]].forEach(([dx, dz], i) => b.p("cyl", i % 2 ? "#EDB84A" : "#C2CACE", 0.11, 0.03, 0.11, kx + dx, y + 0.225 + i * 0.004, bz + dz));
    return b;
  };

  /* One container with its bottom at y. It lies along x unless turned. */
  const steelBox = {};
  P.container = function (b, col, x, y, z, ry) {
    if (!steelBox[col]) {
      const c = V.Clay(), d = shadeOf(col, 0.82), w = K.rgb(col), n = 11, wave = (k) => (k % 4 < 2 ? 0 : 0.022);
      /* Wavy steel sides and roof, then the frame, the corner blocks, and the door with its bars */
      const sheet = (len, tall) => K.surf(n * 4, 1, (u, v) => { const k = Math.round(u * n * 4); return [(u - 0.5) * len, (0.5 - v) * tall, wave(k)]; }, false, (u) => K.times(w, Math.round(u * n * 4) % 4 < 2 ? 0.9 : 1.04));
      const sidePiece = sheet(CL - 0.08, CH - 0.06), roof = sheet(CL - 0.08, CW - 0.06);
      c.put(sidePiece, null, 0, CH / 2, CW / 2 - 0.03).put(sidePiece, null, 0, CH / 2, 0.03 - CW / 2, Math.PI).put(roof, null, 0, CH - 0.03, 0, 0, -Math.PI / 2);
      [-1, 1].forEach((k) => { [0.03, CH - 0.03].forEach((h) => c.box(d, CL, 0.06, 0.05, 0, h, k * (CW / 2 - 0.022), 0, 0, 0, 0.012).box(d, 0.05, 0.06, CW, k * (CL / 2 - 0.022), h, 0, 0, 0, 0, 0.012)); [-1, 1].forEach((q) => c.box(d, 0.07, CH, 0.07, q * (CL / 2 - 0.03), CH / 2, k * (CW / 2 - 0.03), 0, 0, 0, 0.018)); });
      [-1, 1].forEach((k) => c.box(w, 0.04, CH - 0.08, CW - 0.1, k * (CL / 2 - 0.035), CH / 2, 0, 0, 0, 0, 0.01));
      [-0.16, -0.06, 0.06, 0.16].forEach((k) => c.box("#D9DEE0", 0.022, CH - 0.12, 0.02, CL / 2 - 0.008, CH / 2, k)); c.box(d, 0.012, CH - 0.1, 0.012, CL / 2 - 0.014, CH / 2, 0);
      steelBox[col] = c.geo();
    }
    return b.g(steelBox[col], null, 1, 1, 1, x, y, z, ry);
  };

  /* The ship's hull: one smooth shape from the square stern to the pointed bow, so the nose is part of the hull.
     The deck rises toward the bow, the sides lean out there, and the paint has three bands: dark below the
     waterline, red sides, and a cream stripe under the deck. The waterline is y = 0. */
  P.hull = function (L, B, D, o) {
    o = o || {};   // a small boat passes its own colors and smaller numbers
    const N = o.N || 34, K = o.K || -0.6, WL = o.WL || 0.14, RISE = o.rise === undefined ? 0.36 : o.rise, BAND = o.band || 0.17, RAKE = o.rake || 1, BOW = o.bow || 0.66, COL = o.colors || [PC.keel, PC.hull, PC.cream, PC.deck], pos = [], col = [], idx = [], cc = new T.Color();
    const deckY = (t) => D + RISE * Math.pow(ss(0.62, 1, t), 1.3) + RISE * 0.2 * ss(0.14, 0, t);
    const half = (t) => t < 0.1 ? B / 2 * (0.8 + 0.2 * Math.sin(Math.PI / 2 * t / 0.1)) : t < BOW ? B / 2 : Math.max(0.045 * RAKE, B / 2 * Math.pow(1 - Math.pow((t - BOW) / (1 - BOW), 2.2), 0.8));
    const levels = (t) => { const d = deckY(t); return [[0, K], [0.5, K], [0.84, K + (WL - K) * 0.14], [0.96, K + (WL - K) * 0.43], [1, WL], [1, (WL + d - BAND) / 2], [1, d - BAND], [1, d]]; };
    const pt = (t, j, side) => {
      const lv = levels(t)[j], d = deckY(t), hgt = (lv[1] - K) / (d - K);
      const lean = 1 - 0.45 * ss(0.58, 1, t) * (1 - hgt) - 0.14 * ss(0.2, 0, t) * (1 - hgt);
      return [-L / 2 + t * L - 0.5 * RAKE * (1 - hgt) * ss(0.74, 1, t) + 0.34 * RAKE * (1 - hgt) * ss(0.13, 0, t), lv[1], side * lv[0] * half(t) * lean];
    };
    const put = (p, color) => { cc.set(color); pos.push(p[0], p[1], p[2]); col.push(cc.r, cc.g, cc.b); return pos.length / 3 - 1; };
    const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
    const BANDS = [[0, 4, COL[0]], [4, 6, COL[1]], [6, 7, COL[2]]];
    BANDS.forEach(([j0, j1, color]) => {
      [1, -1].forEach((side) => {
        const at = [];
        for (let i = 0; i <= N; i++) { at.push([]); for (let j = j0; j <= j1; j++) at[i].push(put(pt(i / N, j, side), color)); }
        for (let i = 0; i < N; i++) for (let j = 0; j < j1 - j0; j++) { const a = at[i][j], bb = at[i + 1][j], c = at[i + 1][j + 1], d = at[i][j + 1]; if (side > 0) quad(a, bb, c, d); else quad(a, d, c, bb); }
      });
      /* The flat stern, and the thin flat front of the bow */
      [0, 1].forEach((t) => {
        for (let j = j0; j < j1; j++) { const a = put(pt(t, j, -1), color), bb = put(pt(t, j, 1), color), c = put(pt(t, j + 1, 1), color), d = put(pt(t, j + 1, -1), color); if (t) quad(a, d, c, bb); else quad(a, bb, c, d); }
      });
    });
    /* The deck */
    const dk = [];
    for (let i = 0; i <= N; i++) dk.push([put(pt(i / N, 7, -1), COL[3]), put(pt(i / N, 7, 1), COL[3])]);
    for (let i = 0; i < N; i++) quad(dk[i][0], dk[i][1], dk[i + 1][1], dk[i + 1][0]);
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    return { geo, N, deckY: (x) => deckY((x + L / 2) / L), edge: (t, side) => pt(t, 7, side) };
  };

  /* The cargo ship, bow to the right, about 7.6 long. It hands back the four empty spots the crane fills. */
  P.SHIP = { L: 7.6, B: 2.0, D: 0.95 };
  P.ship = function (b, o) {
    o = o || {};
    const { L, B, D } = P.SHIP, H = P.hull(L, B, D);
    b.g(H.geo, null, 1, 1, 1, 0, 0, 0);
    /* A round cream rail along the edge of the deck */
    [1, -1].forEach((side) => { for (let i = 0; i < H.N; i++) { const a = H.edge(i / H.N, side), c = H.edge((i + 1) / H.N, side); b.seg(PC.cream, [a[0], a[1] + 0.03, a[2]], [c[0], c[1] + 0.03, c[2]], 0.12, "post"); } });
    b.p("box", PC.cream, 0.12, 0.14, B * 0.82, -L / 2 + 0.03, D + 0.1, 0);
    /* The house at the stern: two decks of cabins, the bridge with wings, a funnel, a mast, and a lifeboat */
    const hx = -2.72;
    b.p("box", PC.white, 1.34, 0.64, 1.72, hx, D + 0.3, 0).p("box", PC.cream, 1.44, 0.08, 1.82, hx, D + 0.63, 0);
    b.p("box", PC.white, 1.16, 0.56, 1.5, hx, D + 0.93, 0).p("box", PC.cream, 1.26, 0.08, 1.6, hx, D + 1.22, 0);
    b.p("box", PC.white, 0.84, 0.48, 1.94, hx + 0.16, D + 1.48, 0).p("box", PC.cream, 0.98, 0.1, 2.04, hx + 0.16, D + 1.75, 0);
    b.p("box", PC.glass, 0.06, 0.22, 1.76, hx + 0.585, D + 1.52, 0).p("box", PC.glass, 0.6, 0.22, 0.06, hx + 0.16, D + 1.52, 0.975);
    for (let i = 0; i < 4; i++) b.p("box", PC.glass, 0.17, 0.2, 0.06, hx - 0.48 + i * 0.32, D + 0.36, 0.865).p("box", PC.glass, 0.06, 0.2, 0.2, hx + 0.675, D + 0.36, -0.6 + i * 0.4);
    for (let i = 0; i < 3; i++) b.p("box", PC.glass, 0.17, 0.2, 0.06, hx - 0.32 + i * 0.32, D + 0.96, 0.755).p("box", PC.glass, 0.06, 0.2, 0.2, hx + 0.585, D + 0.96, -0.4 + i * 0.4);
    b.p("cyl", PC.funnel, 0.46, 0.62, 0.46, hx - 0.4, D + 1.52, 0).p("cyl", PC.cream, 0.5, 0.14, 0.5, hx - 0.4, D + 1.62, 0).p("cyl", PC.dark, 0.36, 0.1, 0.36, hx - 0.4, D + 1.86, 0);
    b.p("post", PC.dark, 0.07, 0.5, 0.07, hx + 0.2, D + 2.02, 0).p("box", PC.dark, 0.07, 0.06, 0.56, hx + 0.2, D + 2.1, 0).p("dot", PC.yellow, 0.12, 0.12, 0.12, hx + 0.2, D + 2.3, 0);
    b.p("box", PC.boat, 0.62, 0.2, 0.26, hx - 0.1, D + 0.8, 0.74).p("box", PC.cream, 0.5, 0.06, 0.2, hx - 0.1, D + 0.92, 0.74);
    [-0.28, 0.28].forEach((k) => b.p("post", PC.dark, 0.05, 0.3, 0.05, hx - 0.1 + k, D + 0.8, 0.9));
    b.p("post", PC.dark, 0.05, 0.6, 0.05, -L / 2 + 0.16, D + 0.44, 0).p("box", PC.red, 0.3, 0.2, 0.04, -L / 2 + 0.33, D + 0.62, 0);
    /* Three hatches with stacked containers, three across. The middle one is left for the crane to fill. */
    const bays = [-1.3, 0.2, 1.7], rows = [-0.64, 0, 0.64], HIGH = [[3, 2, 2], [1, 1, 1], [3, 2]], base = D + 0.1, slots = [];
    bays.forEach((bx, i) => {
      /* The hull narrows toward the bow, so the front hatch holds two rows, not three */
      const across = i === 2 ? [-0.32, 0.32] : rows;
      b.p("box", PC.dark, CL + 0.1, 0.12, i === 2 ? 1.36 : B - 0.08, bx, D + 0.04, 0);
      across.forEach((rz, k) => { for (let j = 0; j < HIGH[i][k]; j++) P.container(b, BOX[(i * 2 + k * 3 + j * 5) % 7], bx, base + j * CH, rz); });
    });
    [[0.64, 1, 3], [0, 1, 0], [-0.64, 1, 6], [0, 2, 2]].forEach(([z, lv, c]) => slots.push({ x: bays[1], y: base + lv * CH, z, color: BOX[c] }));
    if (o.full) slots.forEach((q) => P.container(b, q.color, q.x, q.y, q.z));
    /* The bow: a low wall that keeps spray off the cargo, a winch, posts for the ropes, and a mast with a light */
    const fy = H.deckY(3.0);
    b.p("box", PC.cream, 0.1, 0.34, 1.3, 2.6, H.deckY(2.6) + 0.14, 0);
    b.p("cyl", PC.dark, 0.3, 0.2, 0.3, 3.05, fy + 0.1, 0, 0, Math.PI / 2).p("box", PC.steel, 0.14, 0.2, 0.5, 3.05, fy + 0.08, 0);
    b.p("post", PC.dark, 0.07, 0.8, 0.07, 3.38, H.deckY(3.38) + 0.4, 0).p("dot", PC.yellow, 0.13, 0.13, 0.13, 3.38, H.deckY(3.38) + 0.84, 0);
    [[2.85, 0.34], [2.85, -0.34], [-3.42, 0.6], [-3.42, -0.6]].forEach(([x, z]) => b.p("cyl", PC.dark, 0.12, 0.16, 0.12, x, H.deckY(x) + 0.07, z));
    /* The anchor's pocket on each side of the bow */
    [1, -1].forEach((side) => b.p("dot", PC.keel, 0.2, 0.2, 0.08, 3.08, D - 0.12, side * 0.39, side * -0.5));
    return { slots, funnel: [hx - 0.4, D + 1.95, 0] };
  };

  /* The gantry crane's frame. It stands on rails along the quay (x) and its boom reaches out over the water (+z).
     G is the gap between the two rails and S the gap between its legs along the rail. */
  P.CRANE = { G: 2.4, S: 2.3, boom: 3.35, back: -2.6, tip: 4.5, high: 2.72 };
  P.crane = function (b) {
    const { G, S, boom, back, tip } = P.CRANE, Y = PC.yellow, D = PC.dark;
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => {
      const x = sx * S / 2, z = sz * G / 2;
      b.p("box", D, 0.84, 0.2, 0.3, x, 0.24, z);
      [-0.26, 0.26].forEach((k) => b.p("cyl", PC.tire, 0.26, 0.34, 0.26, x + k, 0.13, z, 0, Math.PI / 2));
      b.p("box", Y, 0.27, 3.5, 0.27, x, 2.05, z).p("box", D, 0.31, 0.34, 0.31, x, 0.62, z);
      b.seg(Y, [x, 2.3, z], [x, 3.25, z - sz * 0.75], 0.13, "post");
    }));
    [-1, 1].forEach((sd) => {
      b.p("box", Y, S + 0.27, 0.24, 0.24, 0, 0.95, sd * G / 2);                       // low beams along the rails
      b.p("box", Y, 0.24, 0.26, G + 0.27, sd * S / 2, boom, 0);                       // side beams at boom height
      b.p("box", Y, S + 0.27, 0.24, 0.24, 0, boom + 0.26, sd * G / 2);                // top beams, above the boom
      b.seg(Y, [sd * S / 2, 1.1, -G / 2], [sd * S / 2, 2.2, G / 2], 0.12, "post").seg(Y, [sd * S / 2, 1.1, G / 2], [sd * S / 2, 2.2, -G / 2], 0.12, "post");
      b.p("box", Y, 0.2, 0.26, tip - back, sd * 0.38, boom, (tip + back) / 2);        // the boom's two rails
      b.p("box", PC.red, 0.24, 0.3, 0.34, sd * 0.38, boom, tip - 0.17);
    });
    for (let z = back + 0.2; z < tip; z += 0.62) b.p("box", Y, 0.9, 0.09, 0.11, 0, boom + 0.1, z);
    b.p("box", PC.red, 0.98, 0.2, 0.14, 0, boom, tip);
    /* The tall frame above the water-side legs, with stays that hold up the boom */
    const top = [0, 4.75, G / 2 - 0.15];
    [-1, 1].forEach((sd) => {
      b.seg(Y, [sd * 0.5, boom + 0.3, G / 2], top, 0.17, "post").seg(Y, [sd * 0.5, boom + 0.3, -G / 2], top, 0.12, "post");
      b.seg(D, top, [sd * 0.38, boom + 0.1, tip - 0.6], 0.05, "post").seg(D, top, [sd * 0.38, boom + 0.1, back + 0.2], 0.05, "post");
    });
    b.p("box", Y, 0.4, 0.22, 0.3, top[0], top[1], top[2]).p("dot", PC.red, 0.16, 0.16, 0.16, top[0], top[1] + 0.18, top[2]);
    /* The machine house on the back of the boom, and a ladder with two landings up one leg */
    b.p("box", PC.orange, 1.3, 0.7, 1.2, 0, boom + 0.48, back + 0.72).p("box", PC.cream, 1.42, 0.1, 1.32, 0, boom + 0.86, back + 0.72);
    b.p("box", PC.glass, 0.5, 0.26, 0.06, 0, boom + 0.5, back + 1.33).p("box", PC.glass, 0.06, 0.26, 0.5, 0.66, boom + 0.5, back + 0.72);
    const lx = S / 2 + 0.2, lz = -G / 2;
    b.p("box", D, 0.05, 2.7, 0.05, lx, 2.0, lz - 0.12).p("box", D, 0.05, 2.7, 0.05, lx, 2.0, lz + 0.12);
    for (let y = 0.8; y < 3.3; y += 0.28) b.p("box", D, 0.05, 0.04, 0.28, lx, y, lz);
    b.p("box", PC.steel, 0.42, 0.06, 0.5, lx + 0.06, 2.0, lz).p("box", PC.steel, 0.42, 0.06, 0.5, lx + 0.06, boom + 0.14, lz);
    return b;
  };
  /* The trolley that rolls along the boom, with the driver's cab hanging from it. Built around the boom's height. */
  P.trolley = function (b, z) {
    const y = P.CRANE.boom; z = z || 0;
    b.p("box", PC.dark, 1.0, 0.14, 0.72, 0, y - 0.2, z);
    [[-0.38, -0.26], [0.38, -0.26], [-0.38, 0.26], [0.38, 0.26]].forEach(([x, dz]) => b.p("cyl", PC.tire, 0.16, 0.12, 0.16, x, y - 0.1, z + dz, 0, 0, Math.PI / 2));
    b.p("box", PC.white, 0.44, 0.48, 0.5, 0.74, y - 0.52, z).p("box", PC.cream, 0.5, 0.07, 0.56, 0.74, y - 0.26, z);
    b.p("box", PC.glass, 0.34, 0.24, 0.06, 0.74, y - 0.5, z + 0.25).p("box", PC.glass, 0.06, 0.24, 0.4, 0.955, y - 0.5, z);
    return b;
  };
  /* The spreader: the frame that locks onto the top of a container. Its bottom is at y. */
  P.spreader = function (b, y, z) {
    y = y || 0; z = z || 0;
    b.p("box", PC.yellow, CL + 0.08, 0.1, CW + 0.08, 0, y + 0.05, z).p("box", PC.dark, 0.56, 0.14, 0.4, 0, y + 0.15, z);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => b.p("box", PC.dark, 0.1, 0.14, 0.1, sx * CL / 2, y + 0.03, z + sz * CW / 2));
    return b;
  };
  /* Four ropes, from y0 up to y1 */
  P.ropes = function (b, y0, y1, z) {
    [[-0.22, -0.14], [0.22, -0.14], [-0.22, 0.14], [0.22, 0.14]].forEach(([x, dz]) => b.p("post", PC.dark, 0.035, y1 - y0, 0.035, x, (y0 + y1) / 2, (z || 0) + dz));
    return b;
  };

  /* A container truck, nose to +x. cont is the color of its container, or nothing for an empty trailer. */
  P.truck = function (b, cab, cont) {
    b.p("box", PC.dark, 2.5, 0.1, 0.46, -0.1, 0.3, 0);
    [[0.86, 1], [0.86, -1], [-0.72, 1], [-0.72, -1], [-1.08, 1], [-1.08, -1], [0.3, 1], [0.3, -1]].forEach(([x, sd]) => b.p("cyl", PC.tire, 0.3, 0.14, 0.3, x, 0.15, sd * 0.25, 0, Math.PI / 2));
    b.p("box", cab, 0.6, 0.62, 0.62, 0.92, 0.64, 0).p("box", shadeOf(cab, 0.82), 0.3, 0.3, 0.6, 1.24, 0.48, 0).p("box", PC.cream, 0.5, 0.1, 0.56, 0.86, 0.98, 0);
    b.p("box", PC.glass, 0.06, 0.26, 0.5, 1.215, 0.76, 0).p("box", PC.glass, 0.3, 0.24, 0.64, 0.98, 0.76, 0);
    b.p("box", PC.steel, 0.07, 0.12, 0.6, 1.4, 0.34, 0).p("dot", PC.yellow, 0.1, 0.1, 0.1, 1.4, 0.48, 0.2).p("dot", PC.yellow, 0.1, 0.1, 0.1, 1.4, 0.48, -0.2);
    b.p("post", PC.steel, 0.07, 0.5, 0.07, 0.56, 0.98, 0.24);
    if (cont) P.container(b, cont, -0.42, 0.35, 0);
    return b;
  };
  /* A forklift, nose to +x, carrying a pallet of farm crates */
  P.forklift = function (b) {
    const Y = PC.yellow, D = PC.dark;
    b.p("box", Y, 0.8, 0.34, 0.52, -0.1, 0.36, 0).p("box", D, 0.3, 0.3, 0.54, -0.5, 0.42, 0);
    [[0.2, 1], [0.2, -1], [-0.4, 1], [-0.4, -1]].forEach(([x, sd]) => b.p("cyl", PC.tire, 0.3, 0.14, 0.3, x, 0.15, sd * 0.26, 0, Math.PI / 2));
    [[-0.38, 0.22], [-0.38, -0.22], [0.14, 0.22], [0.14, -0.22]].forEach(([x, z]) => b.p("post", D, 0.05, 0.62, 0.05, x, 0.82, z));
    b.p("box", Y, 0.66, 0.06, 0.56, -0.12, 1.14, 0).p("box", D, 0.26, 0.1, 0.36, -0.16, 0.58, 0).p("box", D, 0.08, 0.3, 0.36, -0.3, 0.7, 0);
    [0.2, -0.2].forEach((z) => b.p("box", D, 0.07, 1.3, 0.07, 0.36, 0.75, z).p("box", PC.steel, 0.62, 0.04, 0.09, 0.7, 0.16, z));
    b.p("box", D, 0.06, 0.07, 0.46, 0.36, 1.36, 0).p("box", D, 0.05, 0.3, 0.46, 0.41, 0.3, 0);
    b.m("pallet", 0.1, 0.74, 0.18, 0, 0).m("crate_tom", 0.36, 0.74, 0.27, -0.01, 0).m("crate_car", 0.3, 0.74, 0.62, 0, 0.2);
    return b;
  };
  /* Small things on the dock and on the water */
  P.bollard = (b, x, y, z) => b.p("cyl", PC.dark, 0.2, 0.26, 0.2, x, y + 0.12, z).p("cyl", PC.dark, 0.3, 0.1, 0.3, x, y + 0.26, z);
  P.lamp = (b, x, y, z, ry) => b.p("post", PC.steel, 0.1, 2.6, 0.1, x, y + 1.3, z).p("box", PC.steel, 0.7, 0.07, 0.12, x, y + 2.6, z, ry).p("box", PC.cream, 0.22, 0.08, 0.2, x + Math.cos(ry || 0) * 0.3, y + 2.54, z - Math.sin(ry || 0) * 0.3, ry).p("box", PC.cream, 0.22, 0.08, 0.2, x - Math.cos(ry || 0) * 0.3, y + 2.54, z + Math.sin(ry || 0) * 0.3, ry);
  P.warehouse = (b, x, y, z, w, d, roof) => {
    b.p("box", PC.cream, w, 1.2, d, x, y + 0.6, z).p("box", roof, w + 0.24, 0.22, d + 0.24, x, y + 1.28, z).p("box", roof, w * 0.7, 0.2, d + 0.2, x, y + 1.46, z);
    for (let k = -1; k <= 1; k++) b.p("box", "#B98A5C", w * 0.2, 0.84, 0.08, x + k * w * 0.3, y + 0.44, z + d / 2);
    return b;
  };
  P.pallets = (b, x, y, z) => b.m("pallet", 0.1, x, y, z, 0).m("crate_tom", 0.36, x - 0.02, y + 0.09, z, 0.1).m("pallet", 0.1, x + 0.85, y, z, 0).m("crate_car", 0.36, x + 0.85, y + 0.09, z, -0.1).m("crate_let", 0.34, x + 0.85, y + 0.44, z, 0.2)
    .m("pallet", 0.1, x, y, z + 0.85, 0).m("sack", 0.3, x - 0.14, y + 0.09, z + 0.85, 0.3).m("sack", 0.3, x + 0.16, y + 0.09, z + 0.9, -0.4).m("barrel", 0.44, x + 0.85, y, z + 0.85, 0);
  /* Small boats use the ship's hull shape at a small size, so the bow is part of the hull */
  const boatHull = (b, L, B, D, colors) => { const H = P.hull(L, B, D, { N: 12, K: -0.16, WL: 0.05, rise: 0.12, band: 0.1, rake: 0.3, bow: 0.42, colors }); b.g(H.geo, null, 1, 1, 1, 0, 0, 0); return H; };
  P.sailboat = (b) => { const H = boatHull(b, 2.5, 0.84, 0.44, ["#4E9C97", "#F3E6D0", "#4E9C97", "#C7B08A"]); return b.p("box", "#F3E6D0", 0.6, 0.2, 0.46, -0.45, 0.52, 0).p("post", "#8A6A4A", 0.08, 2, 0.08, 0.1, 1.42, 0).p("cone", "#FBF4E6", 1.1, 1.6, 0.06, -0.32, 1.52, 0).p("cone", "#F4B8C6", 0.7, 1.2, 0.06, 0.5, 1.32, 0); };
  P.motorboat = (b) => { boatHull(b, 2.7, 0.94, 0.5, ["#3f6b9e", "#4F86C6", "#F3E6D0", "#F3E6D0"]); return b.p("box", "#FBF4E6", 0.7, 0.5, 0.66, -0.45, 0.74, 0).p("box", "#9DD3D0", 0.06, 0.24, 0.56, -0.09, 0.8, 0).p("box", "#D9604F", 0.84, 0.1, 0.8, -0.45, 1.04, 0); };
  P.buoy = (b) => b.p("cyl", "#D9604F", 0.5, 0.5, 0.5, 0, 0.12, 0).p("cyl", "#FBF4E6", 0.36, 0.3, 0.36, 0, 0.48, 0).p("dot", "#EDB84A", 0.2, 0.2, 0.2, 0, 0.72, 0);
  /* A gull in a glide: long white wings with gray backs and dark tips */
  P.gull = (b) => {
    b.p("puff", PC.white, 0.4, 0.13, 0.14, 0, 0, 0).p("bit", PC.white, 0.14, 0.13, 0.12, 0.2, 0.035, 0).p("cone", PC.yellow, 0.045, 0.09, 0.04, 0.29, 0.025, 0, 0, 0, -Math.PI / 2).p("box", PC.white, 0.16, 0.02, 0.12, -0.22, 0.01, 0);
    [1, -1].forEach((k) => { b.p("dot", PC.dark, 0.022, 0.022, 0.022, 0.235, 0.055, k * 0.05).p("puff", PC.white, 0.17, 0.035, 0.36, 0.03, 0.07, k * 0.2, 0, -k * 0.35).p("puff", "#DCE2E6", 0.14, 0.03, 0.44, 0.0, 0.115, k * 0.4, k * 0.22, -k * 0.1).p("bit", PC.dark, 0.07, 0.026, 0.13, -0.035, 0.135, k * 0.57, k * 0.3, -k * 0.1); });
    return b;
  };
  /* The three dock workers (cast IDs), built by the shared character kit when the page has it */
  P.WORKERS = ["VG-DOCK-WALKER", "VG-DOCK-CHECKER", "VG-DOCK-SIGNAL"];

  swap("port", (st) => {
    st.view(FARM);
    K.scene(st, { box: [-15, 15, -9, 10], at: [0.4, 0, -1.2] });
    const calm = st.calm, r = V.rnd(31);
    const dockZ = st.ground(400, 338).z, lx = st.ground(120, 350).x - 0.25;
    const mesh = (b, kind) => st.mesh(b, kind || "hard");

    /* ---- The sea: a sheet that rolls in slow, low waves, with foam along the dock, the pier, and the ship ---- */
    const swell = { value: 0 }, hull = { value: new T.Vector4(0, 0, 1, 1) };
    const sea = new T.Mesh(st.keep(new T.PlaneGeometry(90, 90, 110, 110).rotateX(-Math.PI / 2)), K.mat(st, { plain: true, key: "sea", rim: "0.0", wrap: "0.4", uniforms: { vgSea: swell, vgHull: hull, vgDock: { value: new T.Vector2(lx, dockZ) } },
      vertPars: "uniform float vgSea;\nvarying float vWave;\n",
      vert: "vWave = sin( ckW.x * .8 + vgSea * 1.1 ) * .07 + sin( ckW.z * -1.15 + ckW.x * .35 - vgSea * .8 ) * .05 + sin( ( ckW.x + ckW.z ) * 2.1 + vgSea * 1.7 ) * .018;\nckW.y += vWave;\n",
      fragPars: "uniform float vgSea;\nuniform vec4 vgHull;\nuniform vec2 vgDock;\nvarying float vWave;\n",
      frag: `
        float t = vgSea; vec2 q = vCk.xz;
        float n1 = texture2D( ckNoise, q * .13 + vec2( t * .012, t * .007 ) ).g, n2 = texture2D( ckNoise, q * .19 - vec2( t * .014, -t * .006 ) ).g, n3 = texture2D( ckNoise, q * .045 ).r;
        vec3 c = mix( vec3( .06, .43, .68 ), vec3( .17, .62, .80 ), smoothstep( .3, .7, n1 * .45 + n2 * .35 + vWave * 1.6 + n3 * .2 ) );
        c = mix( c, vec3( .34, .77, .84 ), .5 * smoothstep( .03, .12, vWave + ( n1 - .5 ) * .1 ) );
        float glint = smoothstep( .03, .0, abs( n1 - n2 ) ) * smoothstep( .46, .62, n3 + vWave );
        vec2 e = abs( q - vgHull.xy ) - vgHull.zw; float edge = min( length( max( e, 0. ) ) + min( max( e.x, e.y ), 0. ) + .3 * smoothstep( .3, 1., abs( q.x - vgHull.x ) / vgHull.z ), min( q.y - vgDock.y, q.x - vgDock.x ) );
        float foam = smoothstep( .24, .04, edge + ( n2 - .5 ) * .5 ) + .55 * smoothstep( .05, .0, abs( edge - .42 - .1 * sin( t * .9 ) + ( n1 - .5 ) * .5 ) );
        diffuseColor.rgb = mix( c, vec3( .95, .99, 1. ), clamp( foam * .85 + glint * .38, 0., 1. ) );
      ` }));
    sea.position.y = SEA; sea.userData.noCast = true; st.add(sea);

    /* ---- The land: a concrete dock along the back and a wooden pier down the left side ---- */
    const hard = V.Builder();
    hard.p("box", "#D8C7A4", 60, 0.9, 18, 0, DY - 0.45, dockZ - 9).p("box", "#B9AC96", 60, 0.2, 0.4, 0, DY - 0.04, dockZ - 0.2);
    hard.p("box", "#C9A070", 12, 0.9, 30, lx - 6, DY - 0.45, dockZ + 12).p("box", "#A87C4F", 0.4, 0.2, 30, lx - 0.2, DY - 0.04, dockZ + 12);
    for (let i = 0; i < 12; i++) hard.p("post", PC.wood, 0.26, 1.1, 0.26, lx + 0.12, 0.1, dockZ + 0.8 + i * 1.3);
    for (let i = 0; i < 16; i++) { const x = lx + 1.4 + i * 1.5; hard.p("post", PC.wood, 0.26, 1.1, 0.26, x, 0.1, dockZ + 0.12).p("cyl", PC.tire, 0.46, 0.16, 0.46, x + 0.75, 0.02, dockZ + 0.1, 0, Math.PI / 2); }
    for (let i = 0; i < 9; i++) P.bollard(hard, lx + 2.1 + i * 2.4, DY + 0.06, dockZ - 0.2);
    for (let i = 0; i < 5; i++) P.bollard(hard, lx - 0.2, DY + 0.06, dockZ + 1.4 + i * 2.6);

    /* Where things stand on the back dock, from the water back: the crane's two rails, the road, the container yard */
    const CN = P.CRANE, craneX = 0.5, craneZ = dockZ - 0.55 - CN.G / 2, roadZ = dockZ - 4.75, yardZ = dockZ - 6.5;
    const shipX = 0.3, shipZ = dockZ + 0.34 + P.SHIP.B / 2;
    /* Painted ground: concrete slabs, the road, the rails, a yellow line at the edge, and a box for every stack */
    const COLS = [], STEP = CL + 0.16;
    for (let i = -7; i <= 7; i++) if (i % 4 !== 0) COLS.push(i * STEP);
    const ROWS = [yardZ, yardZ - (CW + 0.12), yardZ - 2.1, yardZ - 2.1 - (CW + 0.12)];
    const x0 = -19, z0 = dockZ - 13, ppu = 22;
    st.patch(x0, z0, 19, dockZ - 0.4, ppu, (g, w, hh) => {
      const X = (x) => (x - x0) * ppu, Z = (z) => (z - z0) * ppu, rr = V.rnd(8);
      g.fillStyle = "#D9CFBB"; g.fillRect(0, 0, w, hh);
      for (let i = 0; i < w * hh / 420; i++) { g.fillStyle = rr() < 0.5 ? "rgba(255,250,235,.28)" : "rgba(120,100,70,.1)"; g.beginPath(); g.arc(rr() * w, rr() * hh, 1 + rr() * 2.4, 0, 7); g.fill(); }
      g.strokeStyle = "rgba(120,100,70,.2)"; g.lineWidth = 1.5;
      for (let x = x0; x < 19; x += 2) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), hh); g.stroke(); }
      for (let z = z0; z < dockZ; z += 2) { g.beginPath(); g.moveTo(0, Z(z)); g.lineTo(w, Z(z)); g.stroke(); }
      /* the road */
      g.fillStyle = "#A9A195"; g.fillRect(0, Z(roadZ - 0.85), w, 1.7 * ppu);
      for (let i = 0; i < w * 1.7 * ppu / 300; i++) { g.fillStyle = rr() < 0.5 ? "rgba(255,250,235,.16)" : "rgba(60,50,40,.12)"; g.beginPath(); g.arc(rr() * w, Z(roadZ - 0.85) + rr() * 1.7 * ppu, 1 + rr() * 2, 0, 7); g.fill(); }
      g.fillStyle = "#FBF4E6"; g.fillRect(0, Z(roadZ - 0.85), w, 3); g.fillRect(0, Z(roadZ + 0.85) - 3, w, 3);
      g.fillStyle = "#F6D365"; for (let x = x0; x < 19; x += 1.3) g.fillRect(X(x), Z(roadZ) - 1.5, 0.7 * ppu, 3);
      /* a crossing from the yard to the crane */
      g.fillStyle = "#FBF4E6"; for (let k = 0; k < 6; k++) g.fillRect(X(craneX + 2.6), Z(roadZ - 0.72) + k * 0.25 * ppu, 0.9 * ppu, 0.13 * ppu);
      /* the crane's rails, and the yellow safety line at the edge of the dock */
      g.fillStyle = "#6B625A"; [craneZ - CN.G / 2, craneZ + CN.G / 2].forEach((z) => { g.fillRect(0, Z(z) - 3.5, w, 2.5); g.fillRect(0, Z(z) + 1, w, 2.5); });
      g.fillStyle = "#EDB84A"; g.fillRect(0, Z(dockZ - 0.62) , w, 3.5);
      /* the spot under the crane where containers wait */
      g.strokeStyle = "#EDB84A"; g.lineWidth = 3; g.strokeRect(X(craneX - CL / 2 - 0.16), Z(craneZ - 0.95), (CL + 0.32) * ppu, 1.9 * ppu);
      g.save(); g.beginPath(); g.rect(X(craneX - CL / 2 - 0.16), Z(craneZ - 0.95), (CL + 0.32) * ppu, 1.9 * ppu); g.clip();
      g.lineWidth = 2; g.strokeStyle = "rgba(237,184,74,.55)"; for (let k = -6; k < 12; k++) { g.beginPath(); g.moveTo(X(craneX - 1) + k * 9, Z(craneZ + 1)); g.lineTo(X(craneX - 1) + k * 9 + 44, Z(craneZ - 1)); g.stroke(); }
      g.restore();
      /* a painted box for every stack in the yard */
      g.strokeStyle = "rgba(255,252,240,.8)"; g.lineWidth = 2;
      COLS.forEach((x) => ROWS.forEach((z) => g.strokeRect(X(x - CL / 2 - 0.05), Z(z - CW / 2 - 0.04), (CL + 0.1) * ppu, (CW + 0.08) * ppu)));
    }, DY + 0.012);
    st.patch(lx - 12, dockZ - 0.2, lx - 0.38, dockZ + 26, ppu, (g, w, hh) => {
      const rr = V.rnd(9);
      g.fillStyle = "#C9A070"; g.fillRect(0, 0, w, hh);
      for (let y = 0; y < hh; y += 0.42 * ppu) {
        g.fillStyle = ["rgba(255,236,200,.16)", "rgba(110,70,30,.1)", "rgba(0,0,0,0)"][Math.floor(rr() * 3)]; g.fillRect(0, y, w, 0.42 * ppu);
        g.fillStyle = "rgba(96,62,30,.42)"; g.fillRect(0, y, w, 1.6);
        for (let k = 0; k < 4; k++) g.fillRect(rr() * w, y, 1.6, 0.42 * ppu);
      }
    }, DY + 0.012);

    /* The container yard: stacks one to three high in two blocks, with lamps between them */
    COLS.forEach((x, i) => ROWS.forEach((z, k) => {
      const up = 1 + Math.floor(r() * 3 - (k < 2 ? 0.4 : 0));
      for (let j = 0; j < Math.max(1, up); j++) P.container(hard, BOX[(i * 3 + k * 2 + j * 5) % 7], x, DY + j * (CH + 0.01), z);
    }));
    [-4, 4].forEach((i) => { P.lamp(hard, i * STEP, DY, yardZ + 0.9, Math.PI / 2); });
    P.warehouse(hard, 7.2, DY, dockZ - 11.3, 5.2, 1.8, "#C9604A"); P.warehouse(hard, -4.6, DY, dockZ - 11.3, 6.4, 1.8, "#4E9C97");
    hard.m("watertower", 2.8, 12.8, DY, dockZ - 11, 0);
    st.taken = [[7.2, dockZ - 11.3, 3.2], [-4.6, dockZ - 11.3, 3.8], [12.8, dockZ - 11, 1.2]];
    const pines = [[], []]; for (let i = 0; i < 16; i++) { const x = -19 + i * 2.5 + r(), z = dockZ - 14.2 - r() * 2; pines[i % 2].push([x, DY - 0.05, z, 2.2 + r() * 1.1, r() * 6, r()]); st.taken.push([x, z, 1.1]); }
    V.plantAll(st, { pines });
    /* On the pier: the valley's harvest on pallets, a few containers, and a shed */
    P.pallets(hard, lx - 2.5, DY, dockZ + 1.0); P.pallets(hard, lx - 2.5, DY, dockZ + 6.4);
    for (let i = 0; i < 5; i++) P.container(hard, BOX[(i * 2 + 1) % 7], lx - 5.2 - (i > 2 ? 0.75 : 0), DY + (i === 4 ? CH + 0.01 : 0), dockZ + 2.2 + (i % 3) * 2.3, Math.PI / 2);
    P.warehouse(hard, lx - 6, DY, dockZ + 11, 3, 4, "#C9604A");

    /* The crane's frame */
    const crane = V.Builder(); P.crane(crane);
    const craneM = mesh(crane); craneM.position.set(craneX, DY, craneZ);
    mesh(hard);

    /* For a tall, narrow stage: green land, woods, and mountains behind the port, and small boats and buoys out on the water */
    K.land(st, { y: DY - 0.02, z: [dockZ - 150, dockZ - 13.1], fine: [dockZ - 18, dockZ - 13.1] });
    V.around(st, { seed: 95, sea: true, y: DY });
    const front = [st.outside().front + 0.8, st.outside().near];
    for (let z = dockZ; z < dockZ + 30; z += 2.5) st.taken.push([lx - 4.4, z, 4.6]);   // no boats under the pier
    st.scatter({ seed: 96, z: front, n: 30, size: [0.7, 0.95], gap: 1.5, tall: 2.4, y: SEA, edge: 0.15, piece: P.sailboat });
    st.scatter({ seed: 97, z: front, n: 30, size: [0.7, 0.95], gap: 1.5, tall: 1.4, y: SEA, edge: 0.15, piece: P.motorboat });
    st.scatter({ seed: 98, z: front, n: 40, size: [0.7, 1], gap: 1.1, tall: 1, y: SEA, piece: P.buoy });

    /* ---- The ship ---- */
    const shipG = new T.Group(), sb = V.Builder(), info = P.ship(sb);
    shipG.add(new T.Mesh(st.keep(sb.geo()), st.mats.hard));
    shipG.position.set(shipX, SEA, shipZ); st.add(shipG);
    /* Puffs from the funnel once the ship is under way */
    const PUFFS = 5, puffs = new T.InstancedMesh(st.keep(new T.SphereGeometry(0.5, 7, 5)), K.mat(st, { key: "puff", wrap: "0.6", frag: "diffuseColor.rgb = vec3( .97, .95, .91 );\n" }), PUFFS);
    puffs.frustumCulled = false; puffs.visible = false; shipG.add(puffs);

    /* ---- The crane's moving parts: the trolley, its ropes, the spreader, and four containers to load ---- */
    const craneG = new T.Group(); craneG.position.set(craneX, DY, craneZ); st.add(craneG);
    const trolleyG = new T.Group(), spreadG = new T.Group(); craneG.add(trolleyG); trolleyG.add(spreadG);
    trolleyG.add(new T.Mesh(st.keep(P.trolley(V.Builder()).geo()), st.mats.hard));
    spreadG.add(new T.Mesh(st.keep(P.spreader(V.Builder()).geo()), st.mats.hard));
    const ropes = new T.Mesh(st.keep(P.ropes(V.Builder(), 0, 1).geo()), st.mats.hard); trolleyG.add(ropes);
    const ropeTop = CN.boom - 0.27;
    const PILE = [[-0.45, 1], [0.35, 1], [-0.45, 0], [0.35, 0]].map(([z, lv]) => ({ z, y: lv * (CH + 0.01) }));
    const loads = info.slots.map((q, i) => {
      const m = new T.Mesh(st.keep(P.container(V.Builder(), q.color, 0, 0, 0).geo()), st.mats.hard);
      if (calm) return m;   // already on the ship
      m.position.set(craneX, DY + PILE[i].y, craneZ + PILE[i].z); st.add(m);
      return m;
    });
    const toHook = (m) => { spreadG.add(m); m.position.set(0, -CH, 0); };
    const toShip = (m, q) => { shipG.add(m); m.position.set(q.x - 0, q.y, q.z); };
    const TIME = [1.5, 0.35, 1.5, 2.1, 1.3, 0.35, 1.3, 2.1];
    const job = { i: 0, ph: 0, t: 0 };
    let tz = PILE[0].z, hy = CN.high;
    const place = () => { trolleyG.position.z = tz; spreadG.position.y = hy; ropes.position.y = hy + 0.2; ropes.scale.y = Math.max(0.02, ropeTop - hy - 0.2); };
    place();

    /* ---- Trucks on the road, and the forklift on the pier ---- */
    const mover = (b) => { const g = new T.Group(); g.add(new T.Mesh(st.keep(b.geo()), st.mats.hard)); st.add(g); return g; };
    const SPAN = 17;
    const trucks = [["#D9604F", BOX[1], 1, 1.5, 0], ["#4F86C6", null, -1, 1.25, 9], ["#5FA052", BOX[4], 1, 1.5, 17], ["#EDB84A", BOX[6], -1, 1.25, 26]].map(([cab, cont, dir, speed, lead]) => {
      const g = mover(P.truck(V.Builder(), cab, cont));
      g.rotation.y = dir > 0 ? 0 : Math.PI; g.position.set(0, DY, roadZ + dir * 0.4);
      return { g, dir, speed, lead };
    });
    const drive = (now) => trucks.forEach((q) => { const u = ((now * q.speed + q.lead) % (SPAN * 2)) - SPAN; q.g.position.x = q.dir * u; q.g.position.y = DY + (calm ? 0 : Math.abs(Math.sin(now * 9 + q.lead)) * 0.012); });
    drive(0);
    const fork = mover(P.forklift(V.Builder())), forkX = lx - 1.15, forkA = dockZ + 3.3, forkB = dockZ + 5.6;
    fork.position.set(forkX, DY, forkA); fork.rotation.y = -Math.PI / 2;

    /* ---- Dock workers: one walks the quay, one checks the harvest with a clipboard, one signals the crane ---- */
    const SIZE = 0.34, people = [];
    const worker = (id, x, z, turn) => {
      const entry = (window.CAST || []).find((c) => c.id === id);
      if (!entry || !KIT.kkBuild) return null;
      let k;
      try { k = KIT.kkBuild(T, entry, st.mats.hard, "idle", { fast: true }); } catch (e) { return null; }
      k.scale.setScalar(SIZE);
      k.traverse((o) => { o.frustumCulled = false; if (o.geometry) st.keep(o.geometry); if (o.material && o.material !== st.mats.hard) st.keep(o.material); });
      const body = new T.Group(); K.tone(st, k); body.add(k);
      body.position.set(x, DY, z); body.rotation.y = turn || 0; st.add(body);
      k.play("idle", 0);
      const p = { k, body, clip: "idle", t: r() * 3, shown: -1 };
      const SPEED = { idle: 8, walk: 21, wave: 14, cheer: 14 };
      p.show = (want, dt) => {
        if (calm) return;
        if (want !== p.clip) { p.clip = want; p.t = 0; p.shown = -1; }
        p.t += dt;
        const n = KIT.kkClip(p.clip).n, by = p.clip === "idle" ? 1 : 0.5, f = Math.floor(((p.t * SPEED[p.clip]) % n) / by) * by;
        if (f !== p.shown) { p.shown = f; k.play(p.clip, f); }
      };
      people.push(p);
      return p;
    };
    const walkZ = craneZ - CN.G / 2 - 0.5;
    const walker = worker(P.WORKERS[0], -5.2, walkZ, Math.PI / 2), checker = worker(P.WORKERS[1], lx - 1.4, dockZ + 1.7, -1.0), signal = worker(P.WORKERS[2], shipX + P.SHIP.L / 2 + 0.9, dockZ - 1.0, -Math.PI / 2 + 0.6);
    const beat = { dir: 1, rest: 0 };

    /* ---- Gulls circle over the water ---- */
    const GULLS = 4, gulls = new T.InstancedMesh(st.keep(P.gull(V.Builder()).geo()), st.mats.hard, GULLS), gm = new T.Matrix4(), gq = new T.Quaternion(), ge = new T.Euler(), gp = new T.Vector3(), gs = new T.Vector3(1, 1, 1);
    gulls.frustumCulled = false; st.add(gulls);
    const fly = (now) => {
      for (let i = 0; i < GULLS; i++) {
        const rad = 2.2 + i * 0.9, a = now * (0.42 - i * 0.05) * (i % 2 ? -1 : 1) + i * 1.9, way = i % 2 ? -1 : 1;
        gp.set(2.2 + Math.cos(a) * rad * 1.5, 2.5 + i * 0.3 + Math.sin(now * 0.7 + i) * 0.2, dockZ + 5.2 + Math.sin(a) * rad * 0.5);
        gq.setFromEuler(ge.set(way * 0.3, -a - way * Math.PI / 2, 0, "YXZ"));
        gulls.setMatrixAt(i, gm.compose(gp, gq, gs.set(0.8, 0.8, 0.8)));
      }
      gulls.instanceMatrix.needsUpdate = true;
    };
    fly(calm ? 3.1 : 0);
    /* One buoy and one sailboat inside the picture, rocking on the swell */
    const floats = [[P.buoy, 236, 532, 0.62, 0], [P.sailboat, 726, 462, 0.56, 0.5]].map(([piece, sx, sy, size, turn], i) => {
      const at = st.ground(sx, sy), m = new T.Mesh(st.keep(piece(V.Builder()).geo()), st.mats.hard);
      m.scale.setScalar(size); m.rotation.y = turn; m.position.set(at.x, SEA, at.z); st.add(m);
      return { m, i };
    });

    const g = s("g", { class: "port" }), ship = s("g", { class: "ship" });
    g.append(ship);
    let sail = -1;
    const mix = (a, b, k) => a + (b - a) * k;
    st.tick((dt, now) => {
      if (sail < 0 && ship.classList.contains("sail")) sail = now;
      const away = sail >= 0;
      const go = !away ? 0 : calm ? 40 : Math.pow(Math.max(0, now - sail - 0.5), 2) * 3.2;
      shipG.position.x = shipX + go; hull.value.set(shipX + go, shipZ, P.SHIP.L / 2 - 0.2, P.SHIP.B / 2 - 0.02);
      if (calm) return;
      /* The ship rides the swell: up and down, a slow roll, and a little nod of the bow */
      shipG.position.y = SEA + Math.sin(now * 1.25) * 0.06;
      shipG.rotation.x = Math.sin(now * 0.95) * 0.03; shipG.rotation.z = Math.sin(now * 1.25 + 1.2) * 0.012;
      swell.value = now;
      floats.forEach(({ m, i }) => { m.position.y = SEA + Math.sin(now * 1.5 + i * 2) * 0.07; m.rotation.z = Math.sin(now * 1.1 + i) * 0.07; m.rotation.x = Math.sin(now * 0.9 + i * 3) * 0.05; });
      drive(now); fly(now);
      /* The forklift carries crates up the pier, turns, and comes back */
      { const u = (now * 0.11) % 1, k = u < 0.42 ? smooth(u / 0.42) : u < 0.5 ? 1 : u < 0.92 ? 1 - smooth((u - 0.5) / 0.42) : 0;
        fork.position.z = mix(forkA, forkB, k);
        fork.rotation.y = u < 0.42 ? -Math.PI / 2 : u < 0.5 ? -Math.PI / 2 + Math.PI * smooth((u - 0.42) / 0.08) : u < 0.92 ? Math.PI / 2 : Math.PI / 2 + Math.PI * smooth((u - 0.92) / 0.08); }
      /* The crane lifts each waiting container onto the ship. When the ship leaves, it pulls back and holds still. */
      if (away || job.i >= loads.length) {
        tz += ((away ? PILE[0].z : PILE[1].z) - tz) * Math.min(1, dt * 2.6); hy += (CN.high - hy) * Math.min(1, dt * 3.2);
      } else {
        const q = info.slots[job.i], from = PILE[job.i], pick = from.y + CH, over = shipZ + q.z - craneZ, drop = shipG.position.y + q.y + CH - DY;
        job.t += dt;
        const k = smooth(Math.min(1, job.t / TIME[job.ph]));
        if (job.ph === 0) { tz = from.z; hy = mix(CN.high, pick, k); }
        else if (job.ph === 1) hy = pick;
        else if (job.ph === 2) hy = mix(pick, CN.high, k);
        else if (job.ph === 3) { tz = mix(from.z, over, k); hy = CN.high; }
        else if (job.ph === 4) hy = mix(CN.high, drop, k);
        else if (job.ph === 5) hy = drop;
        else if (job.ph === 6) hy = mix(drop, CN.high, k);
        else tz = mix(over, (PILE[job.i + 1] || PILE[1]).z, k);
        if (job.t >= TIME[job.ph]) {
          if (job.ph === 1) toHook(loads[job.i]);
          if (job.ph === 5) toShip(loads[job.i], q);
          job.t = 0; job.ph++;
          if (job.ph > 7) { job.ph = 0; job.i++; }
        }
      }
      place();
      /* Smoke */
      if (away) {
        puffs.visible = true;
        for (let i = 0; i < PUFFS; i++) { const age = ((now - sail) * 0.55 + i / PUFFS) % 1, sc = 0.16 + age * 0.34; gp.set(info.funnel[0] - age * 0.9, info.funnel[1] + age * 1.1, info.funnel[2] + Math.sin(i * 2.4) * 0.1); puffs.setMatrixAt(i, gm.compose(gp, gq.identity(), gs.set(sc, sc, sc))); }
        gs.set(1, 1, 1); puffs.instanceMatrix.needsUpdate = true;
      }
      /* People */
      if (walker) {
        if (beat.rest > 0) { beat.rest -= dt; walker.show("idle", dt); if (beat.rest <= 0) { beat.dir = -beat.dir; walker.body.rotation.y = beat.dir * Math.PI / 2; } }
        else { walker.body.position.x += beat.dir * dt * 0.62; walker.show("walk", dt); if ((beat.dir > 0 && walker.body.position.x > 6.6) || (beat.dir < 0 && walker.body.position.x < -6.2)) beat.rest = 2.2; }
      }
      if (checker) checker.show("idle", dt);
      if (signal) signal.show(away && now - sail < 6 ? "wave" : !away && job.i < loads.length && (job.ph === 0 || job.ph === 4) ? "wave" : "idle", dt);
    });
    if (calm) info.slots.forEach((q, i) => toShip(loads[i], q));
    return { g, ship };
  });
})();
