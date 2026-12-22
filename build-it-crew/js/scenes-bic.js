/* Build-It Crew 3D scenes: the clay-style backyard, tile room, and building lot.

   How it fits together (the same idea as Valley Grower):
   - The 3D engine is ../valley-grower/js/vg3d.js. It puts one canvas behind a job's SVG stage for the
     jobs named in GAME.jobs3d (js/game.js).
   - The jobs (job-fence.js, job-tile.js, job-house.js) ask KIT.art for a grid, a garden, a fence piece,
     a tile, a house, and so on. While a 3D stage is on screen, the makers below take the place of the
     flat ones in art-bic.js. Each builds the 3D thing and hands back an empty SVG piece.
   - KIT.art.fit gives the jobs a grid that lies on the 3D ground. Its P(i, j) is the stage point of a
     grid corner, so the jobs' tap targets, dashed guides, and labels land exactly on the 3D things, and
     touch, keyboard, and screen readers work the same as before.
   - Without 3D (or with ?flat=1 in the address), nothing here runs and the game shows the flat pictures.
   - The animals, people, and moving pieces in the scenes are in js/life-bic.js. Each scene ends by calling V.bic.life.

   Everything is made in code from soft clay shapes. No model packs are used. */
(function () {
  const { s } = KIT;
  const A = KIT.art, V = KIT.vg3d;
  if (!V || !window.THREE || !A) return;
  const T = window.THREE;
  const flat = {};
  const live = () => (V.stage && window.GAME && window.GAME.id === "build-it-crew" ? V.stage : null);
  const swap = (name, fn) => {
    flat[name] = A[name];
    A[name] = function () { const st = live(); return st ? fn(st, ...arguments) : flat[name].apply(A, arguments); };
  };
  const none = () => s("g", { "aria-hidden": "true" });
  const ease = (k) => { k = Math.max(0, Math.min(1, k)); const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };

  /* Looking down on the work from the front, like a tabletop model. Steep enough that grid squares are easy to count. */
  const CAM = { pos: [0, 19.6, 17.1], look: [0, 0, 0.1], fov: 22, sky: "#8DB56B" };

  /* Clay colors (docs/ART_DIRECTION.md section 4) */
  const C = {
    cream: "#F4E6CC", cream2: "#EADBBE", terra: "#C8694A", terra2: "#B0563A",
    woodL: "#DDB07A", woodM: "#C99A6A", woodD: "#9A6B43", woodDD: "#7A5338",
    soil: "#8A5E3C", leaf: ["#6FA850", "#7DB65C", "#5E9A48"], dark: ["#4C8A45", "#3F7C3E", "#5A9650"],
    teal: "#4E9C97", teal2: "#6DB3AC", steel: "#9AA7AE", steel2: "#7F8C95", orange: "#F28C28", stone: "#B9B2A6",
    tileA: "#4F9FD0", tileB: "#86C3E6"
  };

  /* What this scene has built so far. Cleared whenever the stage is cleared. */
  function bic(st) {
    if (!st.bicHooked) { st.bicHooked = true; const reset = st.reset; st.reset = () => { reset(); st.bic = null; }; }
    return st.bic || (st.bic = {});
  }

  /* ---------- The grid: W by H squares laid on the ground inside the part of the stage the job asked for ---------- */
  swap("fit", (st, W, H, box) => {
    box = box || { x: 70, y: 70, w: 660, h: 420 };
    bic(st);
    st.view(CAM);
    /* Leave room at the back for things that stand up, and at the sides for labels */
    const xa = box.x + 26, xb = box.x + box.w - 26, ya = box.y + 44, yb = box.y + box.h - 4;
    const nl = st.ground(xa, yb), nr = st.ground(xb, yb), far = st.ground(400, ya);
    const c = Math.min((nr.x - nl.x) / W, (nl.z - far.z) / H, 1.55);
    const cx = (nl.x + nr.x) / 2, cz = (nl.z + far.z) / 2;
    const wx0 = cx - W * c / 2, wz0 = cz - H * c / 2;
    const f = {
      W, H, c, wx0, wz0, is3d: true,
      u: st.scaleAt(cx, 0, cz) * c,
      /* up = true gives the point on top of the house walls instead of on the ground */
      P: (i, j, up) => st.project(wx0 + i * c, up ? st.bicUp || 0 : 0, wz0 + j * c)
    };
    f.X = (i) => f.P(i, H / 2)[0]; f.Y = (j) => f.P(W / 2, j)[1];
    f.x0 = f.X(0); f.y0 = f.Y(0);
    st.bicF = f; st.bicUp = 0;
    return f;
  });

  /* ---------- Small helpers ---------- */
  /* Place shapes around a spot: q(shape, color, sx, sy, sz, x, y, z, ry, rx, rz) with x, y, z measured from the spot */
  const spot = (b, x, z, ry, k) => {
    const co = Math.cos(ry || 0), si = Math.sin(ry || 0); k = k || 1;
    return (shape, color, sx, sy, sz, lx, ly, lz, r2, rx, rz) => b.p(shape, color, sx * k, sy * k, sz * k, x + (lx * co + lz * si) * k, ly * k, z + (-lx * si + lz * co) * k, (r2 || 0) + (ry || 0), rx, rz);
  };
  function rrect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  /* A painted patch covering the grid plus a margin. draw(g, ppu, m) paints with the grid's corner at (m, m) dots. */
  function gridPatch(st, f, margin, y, order, draw) {
    const w = f.W * f.c, d = f.H * f.c, ppu = Math.max(8, Math.min(56, 900 / (Math.max(w, d) + margin * 2)));
    const p = st.patch(f.wx0 - margin, f.wz0 - margin, f.wx0 + w + margin, f.wz0 + d + margin, ppu, (g) => draw(g, ppu, margin * ppu, w * ppu, d * ppu), y);
    p.mesh.renderOrder = order;
    return p;
  }
  function lines(g, f, ppu, m, color, lw) {
    const cp = f.c * ppu;
    g.strokeStyle = color; g.lineWidth = lw; g.beginPath();
    for (let i = 1; i < f.W; i++) { g.moveTo(m + i * cp, m); g.lineTo(m + i * cp, m + f.H * cp); }
    for (let j = 1; j < f.H; j++) { g.moveTo(m, m + j * cp); g.lineTo(m + f.W * cp, m + j * cp); }
    g.stroke();
  }
  function speckle(g, x, y, w, h, n, seed, a, b) {
    const r = V.rnd(seed);
    for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? a : b; g.beginPath(); g.arc(x + r() * w, y + r() * h, 1 + r() * 2.6, 0, 7); g.fill(); }
  }

  /* A batch of copies of one clay piece that pop in one at a time (fence pieces, tiles, braces). One draw call. */
  function pool(st, geo, cap, parent) {
    const im = new T.InstancedMesh(geo, st.mats.hard, Math.max(1, cap));
    im.count = 0; im.frustumCulled = false;
    (parent || st.root).add(im);
    const items = [];
    let busy = false;
    const M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), P = new T.Vector3(), S = new T.Vector3();
    const write = (k, now) => {
      const it = items[k];
      if (it.press) {
        /* A tile is lowered onto the floor, then pressed: it flattens a little and springs back */
        const a = st.calm ? 1 : Math.max(0, (now - it.born) / 0.42);
        if (a >= 1) it.done = true; else busy = true;
        const fall = a < 0.55 ? 1 - ease(a / 0.55) : 0, sq = a >= 0.55 && a < 1 ? Math.sin((a - 0.55) / 0.45 * Math.PI) * 0.32 : 0;
        M.compose(P.set(it.x, (it.y || 0) + fall * 0.55 * it.s, it.z), Q.setFromAxisAngle(UP, it.ry || 0), S.set(it.s * (1 + sq * 0.1), it.s * (1 - sq), it.s * (1 + sq * 0.1)));
        im.setMatrixAt(k, M);
        return;
      }
      const age = st.calm ? 1 : (now - it.born) / 0.26;
      const g = age >= 1 ? 1 : Math.max(0.05, ease(age));
      if (age >= 1) it.done = true; else busy = true;
      M.compose(P.set(it.x, it.y || 0, it.z), Q.setFromAxisAngle(UP, it.ry || 0), S.set(it.s * g, it.s * g, it.s * g));
      im.setMatrixAt(k, M);
    };
    st.tick((dt, now) => {
      if (!busy) return;
      busy = false;
      for (let k = 0; k < items.length; k++) if (!items[k].done) write(k, now);
      im.instanceMatrix.needsUpdate = true;
    });
    return {
      add(it) {
        if (items.length >= cap) return;
        it.born = st.time; it.done = false;
        items.push(it); im.count = items.length;
        write(items.length - 1, st.time);
        im.instanceMatrix.needsUpdate = true;
      },
      remove(it) {
        const k = items.indexOf(it);
        if (k < 0) return;
        items.splice(k, 1); im.count = items.length;
        for (let n = 0; n < items.length; n++) write(n, st.time);
        im.instanceMatrix.needsUpdate = true;
      }
    };
  }

  /* ---------- Scenery, all made from clay shapes ----------
     Each maker adds one piece around a spot, facing +z (toward the camera). The pieces were given more detail on
     2026-12-16 so they read as real things, not blocks. Trees far off in the surround use the plain shape (o.far). */
  const PROP = {
    tree(q, o) {
      const g = o.dark ? C.dark : C.leaf;
      q("post", C.woodD, 0.26, 1.1, 0.26, 0, 0.55, 0);
      q("puff", g[0], 1.7, 1.45, 1.7, 0, 1.6, 0); q("puff", g[1], 1.1, 1.0, 1.1, -0.55, 1.25, 0.3); q("puff", g[2], 1.05, 0.95, 1.05, 0.55, 1.35, -0.2); q("bit", g[1], 0.8, 0.7, 0.8, 0.1, 2.25, 0.1);
      if (o.far) return;
      const hi = o.dark ? "#63A257" : "#8CC56A";
      q("post", C.woodDD, 0.4, 0.2, 0.4, 0, 0.09, 0); q("post", C.woodD, 0.11, 0.55, 0.11, 0.24, 0.92, 0.1, 0, 0, -0.85);
      q("puff", g[2], 0.95, 0.85, 0.95, 0.05, 1.3, 0.62); q("bit", hi, 0.6, 0.42, 0.6, -0.3, 2.2, 0.36); q("bit", hi, 0.5, 0.34, 0.5, 0.52, 1.84, 0.42); q("bit", hi, 0.44, 0.3, 0.44, -0.62, 1.62, 0.5);
    },
    bush(q) { q("puff", C.leaf[2], 0.95, 0.7, 0.9, 0, 0.3, 0); q("bit", C.leaf[0], 0.65, 0.55, 0.65, 0.4, 0.24, 0.15); q("bit", C.leaf[1], 0.5, 0.45, 0.5, -0.25, 0.48, 0.08); },
    flower(q, o) { for (let a = 0; a < 4; a++) q("dot", o.color || "#FBF4E6", 0.15, 0.08, 0.15, Math.cos(a * 1.571) * 0.1, 0.06, Math.sin(a * 1.571) * 0.1); q("dot", "#EDB84A", 0.11, 0.1, 0.11, 0, 0.09, 0); },
    stone(q) { q("bit", C.stone, 0.5, 0.2, 0.4, 0, 0.06, 0); },
    step(q) { q("cyl", C.stone, 0.7, 0.08, 0.6, 0, 0.03, 0); },
    /* The garden shed: plank walls on a stone slab, a shingled roof, a braced door, a paned window with a flower box,
       and a shovel leaning on the side */
    shed(q) {
      q("box", C.stone, 2.62, 0.12, 2.2, 0, 0.06, 0);
      q("box", C.cream2, 2.26, 1.5, 1.82, 0, 0.85, 0);
      for (let i = 0; i < 6; i++) { const x = -0.96 + i * 0.384; q("box", i % 2 ? C.cream : "#F0DFC2", 0.37, 1.5, 0.08, x, 0.85, 0.92); q("box", i % 2 ? "#F0DFC2" : C.cream, 0.37, 1.5, 0.08, x, 0.85, -0.92); }
      for (let j = 0; j < 5; j++) [-1.14, 1.14].forEach((x) => q("box", j % 2 ? C.cream : "#F0DFC2", 0.08, 1.5, 0.36, x, 0.85, -0.73 + j * 0.365));
      for (let k = 0; k < 3; k++) [-1.13, 1.13].forEach((x) => q("box", C.cream, 0.1, 0.26, 1.8 * (1 - (k + 0.6) / 3.3), x, 1.71 + k * 0.23, 0));
      for (let r = 0; r < 3; r++) [1, -1].forEach((sd) => { const t = (r + 0.5) / 3; q("box", r % 2 ? "#D0745A" : C.terra, 2.78, 0.13 + r * 0.012, 0.56, 0, 2.27 - 0.9 * t, sd * 1.27 * t, 0, sd * 0.62); });
      q("box", C.terra2, 2.84, 0.15, 0.26, 0, 2.31, 0);
      q("box", C.woodDD, 0.76, 1.22, 0.06, -0.45, 0.73, 0.96); q("box", C.woodM, 0.62, 1.1, 0.08, -0.45, 0.69, 0.985);
      q("box", C.woodL, 0.54, 0.07, 0.05, -0.45, 1.05, 1.03); q("box", C.woodL, 0.54, 0.07, 0.05, -0.45, 0.36, 1.03); q("box", C.woodL, 0.07, 0.8, 0.05, -0.45, 0.7, 1.03, 0, 0, 0.62);
      q("dot", "#EDB84A", 0.1, 0.1, 0.1, -0.21, 0.68, 1.05); q("box", C.stone, 0.8, 0.08, 0.3, -0.45, 0.14, 1.12);
      q("box", C.teal, 0.74, 0.64, 0.06, 0.56, 1.04, 0.96); q("box", "#CFE7EE", 0.6, 0.5, 0.08, 0.56, 1.04, 0.975); q("box", C.cream, 0.05, 0.5, 0.05, 0.56, 1.04, 1.01); q("box", C.cream, 0.6, 0.05, 0.05, 0.56, 1.04, 1.01);
      q("box", C.woodM, 0.84, 0.16, 0.2, 0.56, 0.62, 1.06); q("bit", C.leaf[0], 0.74, 0.2, 0.16, 0.56, 0.73, 1.06);
      [["#F4B8C6", 0.3], ["#F6D365", 0.47], ["#FBF4E6", 0.64], ["#F4B8C6", 0.8]].forEach(([c, x]) => q("dot", c, 0.13, 0.12, 0.13, x, 0.82, 1.08));
      q("box", C.woodD, 0.055, 1.35, 0.055, 1.3, 0.72, 0.42, 0, 0, 0.16); q("bit", C.steel, 0.26, 0.32, 0.07, 1.41, 0.16, 0.42, 0, 0, 0.16); q("box", C.woodD, 0.2, 0.06, 0.06, 1.19, 1.4, 0.42, 0, 0, 0.16);
    },
    /* A rain barrel with steel hoops, a tap, and water to the brim */
    barrel(q) {
      q("cyl", C.woodM, 0.74, 0.9, 0.74, 0, 0.45, 0); q("cyl", C.woodL, 0.8, 0.5, 0.8, 0, 0.45, 0);
      [0.2, 0.7].forEach((y) => q("cyl", C.steel2, 0.79, 0.07, 0.79, 0, y, 0));
      q("cyl", "#8FC7DC", 0.62, 0.04, 0.62, 0, 0.9, 0); q("box", C.steel, 0.07, 0.07, 0.2, 0, 0.3, 0.43); q("dot", "#D9604F", 0.1, 0.1, 0.1, 0, 0.36, 0.5);
    },
    /* Boards stacked on two bearers, with paler ends where they were cut */
    lumber(q) {
      [-0.7, 0.7].forEach((x) => q("box", C.woodDD, 0.14, 0.09, 0.86, x, 0.045, 0));
      const row = (y, zs, dx, turn) => zs.forEach((z, i) => { q("box", i % 2 ? C.woodL : C.woodM, 2.2, 0.11, 0.24, dx, y, z, turn); q("box", "#EBCB9A", 0.03, 0.09, 0.2, dx + 1.1 * Math.cos(turn || 0), y, z - 1.1 * Math.sin(turn || 0), turn); });
      row(0.15, [-0.26, 0, 0.26], 0); row(0.26, [-0.13, 0.13], 0.08); row(0.37, [0.02], -0.06, 0.06);
    },
    /* A sawhorse with splayed legs and braces. o.plank adds a board across it with a handsaw resting on top. */
    sawhorse(q, o) {
      q("box", C.woodL, 1.5, 0.12, 0.18, 0, 0.66, 0);
      [-0.55, 0.55].forEach((x) => {
        q("box", C.woodM, 0.09, 0.72, 0.09, x, 0.33, 0.19, 0, -0.32); q("box", C.woodM, 0.09, 0.72, 0.09, x, 0.33, -0.19, 0, 0.32);
        q("box", C.woodD, 0.06, 0.07, 0.36, x, 0.3, 0); q("box", C.woodD, 0.16, 0.2, 0.2, x, 0.56, 0);
      });
      q("box", C.woodD, 1.1, 0.06, 0.05, 0, 0.22, 0.24);
      if (o.plank) { q("box", "#E8C794", 2.0, 0.07, 0.3, 0.15, 0.755, 0, 0.5); q("box", C.steel, 0.5, 0.02, 0.13, 0.1, 0.8, 0.02, 0.2); q("box", C.terra, 0.17, 0.05, 0.15, -0.2, 0.81, 0.08, 0.2); }
    },
    cone(q) {
      q("box", C.orange, 0.48, 0.06, 0.48, 0, 0.03, 0); q("cone", C.orange, 0.34, 0.6, 0.34, 0, 0.34, 0);
      q("cyl", "#FBF4E6", 0.22, 0.08, 0.22, 0, 0.27, 0); q("cyl", "#FBF4E6", 0.13, 0.06, 0.13, 0, 0.44, 0); q("dot", C.orange, 0.07, 0.07, 0.07, 0, 0.63, 0);
    },
    /* A wheelbarrow full of soil: a tub that is wider at the top, one wheel with a hub, two legs, and grips on the handles */
    barrow(q) {
      q("box", C.teal, 0.82, 0.18, 0.5, 0.02, 0.42, 0); q("box", C.teal, 0.98, 0.2, 0.64, 0, 0.56, 0); q("box", C.teal2, 1.04, 0.05, 0.7, 0, 0.67, 0);
      q("puff", C.soil, 0.84, 0.3, 0.54, 0, 0.68, 0); q("bit", "#74492B", 0.4, 0.2, 0.3, 0.15, 0.76, 0.05);
      q("cyl", "#4A4F57", 0.4, 0.11, 0.4, 0.66, 0.2, 0, 0, Math.PI / 2); q("cyl", "#CFC2B0", 0.18, 0.13, 0.18, 0.66, 0.2, 0, 0, Math.PI / 2);
      [0.25, -0.25].forEach((z) => {
        q("box", C.woodD, 1.5, 0.06, 0.06, -0.2, 0.4, z, 0, 0, 0.13); q("box", "#3F444B", 0.2, 0.08, 0.08, -0.93, 0.5, z, 0, 0, 0.13);
        q("box", C.steel2, 0.06, 0.36, 0.06, -0.34, 0.19, z, 0, 0, -0.15); q("box", C.steel2, 0.3, 0.05, 0.05, 0.56, 0.28, z * 0.5, 0, 0, -0.4);
      });
      q("box", C.steel2, 0.05, 0.05, 0.5, -0.36, 0.05, 0);
    },
    /* A toolbox with a lid, latches, a handle, and a hammer on top of the tray */
    toolbox(q) {
      q("box", C.terra, 0.72, 0.28, 0.36, 0, 0.14, 0); q("box", C.terra2, 0.76, 0.1, 0.4, 0, 0.32, 0);
      [-0.22, 0.22].forEach((x) => { q("box", "#EDB84A", 0.08, 0.1, 0.03, x, 0.26, 0.2); q("box", C.steel2, 0.04, 0.14, 0.04, x * 0.7, 0.42, 0); });
      q("box", C.steel2, 0.36, 0.05, 0.06, 0, 0.5, 0);
    },
    bucket(q, o) {
      q("post", o.color || C.steel, 0.36, 0.36, 0.36, 0, 0.18, 0, 0, Math.PI); q("cyl", o.fill || "#DAD4C8", 0.3, 0.05, 0.3, 0, 0.35, 0);
      q("box", C.steel2, 0.03, 0.03, 0.42, 0.21, 0.2, 0); [-0.2, 0.2].forEach((z) => q("box", C.steel2, 0.03, 0.16, 0.03, 0.2, 0.27, z, 0, 0, -0.1));
    },
    bags(q) {
      q("box", "#D8D2C4", 0.72, 0.2, 0.46, 0, 0.1, 0); q("box", "#CFC8B8", 0.72, 0.2, 0.46, 0.06, 0.29, 0.03, 0.2); q("box", C.teal2, 0.3, 0.205, 0.47, 0, 0.1, 0);
      q("box", C.teal2, 0.3, 0.205, 0.47, 0.06, 0.29, 0.03, 0.2); q("box", "#BDB5A4", 0.04, 0.16, 0.4, -0.35, 0.1, 0); q("box", "#BDB5A4", 0.04, 0.16, 0.4, 0.36, 0.1, 0);
      q("box", "#D8D2C4", 0.7, 0.2, 0.44, 0.78, 0.1, 0.1, -0.5); q("box", C.teal2, 0.28, 0.205, 0.45, 0.78, 0.1, 0.1, -0.5);
    },
    can(q) {
      q("cyl", C.teal, 0.4, 0.42, 0.4, 0, 0.21, 0); q("cyl", C.teal2, 0.42, 0.05, 0.42, 0, 0.42, 0); q("cyl", "#8FC7DC", 0.3, 0.03, 0.3, 0, 0.43, 0);
      q("box", C.teal2, 0.52, 0.07, 0.07, 0.38, 0.33, 0, 0, 0, 0.6); q("cyl", C.teal2, 0.17, 0.08, 0.17, 0.61, 0.49, 0, 0, 0, -0.95);
      q("box", C.teal2, 0.06, 0.3, 0.06, -0.3, 0.27, 0); q("box", C.teal2, 0.2, 0.06, 0.06, -0.22, 0.42, 0); q("box", C.teal2, 0.2, 0.06, 0.06, -0.22, 0.13, 0);
    },
    tiles(q, o) { for (let i = 0; i < (o.n || 5); i++) q("box", i % 2 ? C.tileB : C.tileA, 0.52, 0.07, 0.52, (i % 3) * 0.015, 0.035 + i * 0.07, 0, i * 0.07); },
    /* A cardboard box of tiles with its flaps open and a tile standing in it */
    carton(q) {
      q("box", C.woodM, 0.7, 0.42, 0.56, 0, 0.21, 0); q("box", C.tileA, 0.3, 0.2, 0.02, 0, 0.24, 0.285); q("box", "#EBCB9A", 0.7, 0.05, 0.1, 0, 0.2, 0.286);
      q("box", C.woodL, 0.68, 0.03, 0.26, 0, 0.47, 0.38, 0, 0.7); q("box", C.woodL, 0.68, 0.03, 0.26, 0, 0.47, -0.38, 0, -0.7);
      q("box", C.tileB, 0.46, 0.4, 0.05, -0.05, 0.42, 0.05, 0.15, 0.12); q("box", C.tileA, 0.46, 0.4, 0.05, 0.04, 0.4, -0.08, 0.1, 0.1);
    },
    level(q) { q("box", "#EDB84A", 1.3, 0.09, 0.14, 0, 0.05, 0); [-0.42, 0, 0.42].forEach((x) => q("dot", "#CDEBD0", 0.14, 0.08, 0.1, x, 0.1, 0)); [-0.64, 0.64].forEach((x) => q("box", "#3F444B", 0.05, 0.1, 0.15, x, 0.05, 0)); },
    pot(q) { q("cyl", C.terra2, 0.56, 0.06, 0.56, 0, 0.03, 0); q("post", C.terra, 0.5, 0.42, 0.5, 0, 0.23, 0, 0, Math.PI); q("cyl", C.terra2, 0.56, 0.08, 0.56, 0, 0.42, 0); q("puff", C.leaf[0], 0.7, 0.6, 0.7, 0, 0.74, 0); q("bit", C.leaf[1], 0.45, 0.45, 0.45, 0.22, 1.0, 0.05); q("bit", C.leaf[2], 0.42, 0.4, 0.42, -0.22, 0.92, -0.05); },
    /* Steel I-beams on wood blocks, held with orange straps */
    beams(q) {
      [-0.6, 0.6].forEach((x) => q("box", C.woodDD, 0.14, 0.08, 0.78, x, 0.04, 0));
      const beam = (z, y, c) => { q("box", c, 1.9, 0.04, 0.2, 0, y + 0.02, z); q("box", c, 1.9, 0.13, 0.05, 0, y + 0.09, z); q("box", c, 1.9, 0.04, 0.2, 0, y + 0.16, z); };
      [-0.23, 0, 0.23].forEach((z) => beam(z, 0.08, C.steel)); [-0.115, 0.115].forEach((z) => beam(z, 0.26, C.steel2));
      [-0.6, 0.6].forEach((x) => { q("box", C.orange, 0.09, 0.4, 0.7, x, 0.26, 0); q("box", "#3F444B", 0.11, 0.07, 0.1, x, 0.47, 0.1); });
    },
    stakes(q) { q("post", C.woodL, 0.08, 0.5, 0.08, -0.5, 0.25, 0); q("post", C.woodL, 0.08, 0.5, 0.08, 0.5, 0.25, 0); q("box", C.orange, 1.0, 0.03, 0.03, 0, 0.42, 0); [-0.5, 0.5].forEach((x) => q("box", C.orange, 0.1, 0.12, 0.02, x + 0.06, 0.42, 0.02)); },
    rug(q) { q("cyl", C.teal2, 1.5, 0.04, 1.0, 0, 0.02, 0); q("cyl", C.cream, 1.1, 0.045, 0.68, 0, 0.022, 0); },

    /* ----- Pieces added on 2026-12-16 ----- */
    /* A garden hose coiled on the grass, with a brass nozzle */
    hose(q) {
      for (let a = 0; a < 16; a++) { const t = a / 16 * 6.283; q("dot", "#5FA65A", 0.17, 0.12, 0.17, Math.cos(t) * 0.34, 0.06, Math.sin(t) * 0.34); }
      for (let a = 0; a < 12; a++) { const t = a / 12 * 6.283 + 0.3; q("dot", "#6DB368", 0.16, 0.12, 0.16, Math.cos(t) * 0.25, 0.15, Math.sin(t) * 0.25); }
      for (let i = 0; i < 5; i++) q("dot", "#5FA65A", 0.16, 0.12, 0.16, 0.36 + i * 0.11, 0.05, 0.1 + i * i * 0.02);
      q("post", "#EDB84A", 0.1, 0.22, 0.1, 0.94, 0.06, 0.46, 0, 0, -Math.PI / 2);
    },
    /* A friendly scarecrow: a burlap head with a straw hat, a patched shirt on a cross pole, and straw at the cuffs */
    scarecrow(q) {
      q("post", C.woodD, 0.1, 1.5, 0.1, 0, 0.75, 0); q("box", C.woodD, 1.3, 0.08, 0.08, 0, 1.12, 0);
      q("box", "#D9604F", 0.56, 0.6, 0.3, 0, 0.98, 0); q("box", "#D9604F", 0.44, 0.2, 0.22, -0.44, 1.12, 0); q("box", "#D9604F", 0.44, 0.2, 0.22, 0.44, 1.12, 0);
      q("box", "#F6D365", 0.16, 0.16, 0.02, 0.12, 0.9, 0.155); q("box", C.teal2, 0.5, 0.08, 0.31, 0, 0.72, 0);
      [-0.7, 0.7].forEach((x) => { q("bit", "#EDC867", 0.2, 0.16, 0.16, x, 1.12, 0); q("dot", "#E3B94F", 0.12, 0.1, 0.1, x * 1.1, 1.07, 0.03); });
      q("bit", "#EDC867", 0.5, 0.16, 0.3, 0, 0.66, 0);
      q("puff", "#E6CFA0", 0.44, 0.44, 0.42, 0, 1.52, 0); q("dot", "#3A2A20", 0.06, 0.06, 0.05, -0.09, 1.56, 0.2); q("dot", "#3A2A20", 0.06, 0.06, 0.05, 0.09, 1.56, 0.2);
      q("cone", "#E0873A", 0.08, 0.14, 0.08, 0, 1.49, 0.24, 0, Math.PI / 2); q("box", "#8A5E3C", 0.16, 0.025, 0.03, 0, 1.4, 0.2);
      q("cyl", "#E3B94F", 0.9, 0.05, 0.9, 0, 1.7, 0, 0, -0.12); q("puff", "#EDC867", 0.46, 0.34, 0.46, 0, 1.8, -0.02); q("cyl", C.terra, 0.48, 0.06, 0.48, 0, 1.73, -0.01, 0, -0.12);
    },
    /* A wet tile saw on a folding stand, with a tile on the table ready to cut */
    tilesaw(q) {
      [[-0.42, 0.24], [0.42, 0.24], [-0.42, -0.24], [0.42, -0.24]].forEach(([x, z]) => q("box", C.steel2, 0.06, 0.66, 0.06, x * 1.12, 0.32, z * 1.15, 0, z > 0 ? -0.14 : 0.14, x > 0 ? -0.16 : 0.16));
      q("box", C.steel2, 0.9, 0.04, 0.04, 0, 0.3, 0.3); q("box", C.steel2, 0.9, 0.04, 0.04, 0, 0.3, -0.3);
      q("box", C.teal, 1.15, 0.16, 0.74, 0, 0.7, 0); q("box", "#8FC7DC", 1.0, 0.03, 0.6, 0, 0.775, 0); q("box", C.steel, 1.02, 0.04, 0.5, 0, 0.8, 0.02);
      q("box", C.tileB, 0.42, 0.04, 0.42, -0.18, 0.84, 0.03, 0.1);
      q("box", "#3F444B", 0.1, 0.5, 0.1, 0.46, 1.02, -0.3); q("box", "#3F444B", 0.62, 0.1, 0.1, 0.2, 1.24, -0.3); q("box", "#EDB84A", 0.3, 0.24, 0.24, 0.02, 1.16, -0.16);
      q("cyl", C.steel, 0.4, 0.03, 0.4, 0.02, 1.0, 0.0, 0, Math.PI / 2); q("box", "#EDB84A", 0.44, 0.14, 0.07, 0.02, 1.16, 0.0); q("dot", "#D9604F", 0.09, 0.09, 0.09, 0.02, 1.0, 0.03);
    },
    /* Tile mortar: a mixing board with a trowel, a notched spreader, and a bucket of mix */
    mortar(q) {
      q("box", C.woodL, 0.8, 0.05, 0.62, 0, 0.03, 0); q("puff", "#BFB8AA", 0.5, 0.16, 0.4, -0.06, 0.09, -0.02); q("bit", "#CFC8BA", 0.26, 0.12, 0.22, 0.02, 0.15, 0.0);
      q("box", C.steel, 0.28, 0.02, 0.17, 0.18, 0.13, 0.14, 0.5, 0, 0.12); q("box", C.woodD, 0.2, 0.05, 0.05, 0.38, 0.17, 0.26, 0.5);
      q("box", C.steel2, 0.3, 0.015, 0.14, -0.2, 0.065, 0.36, -0.3); q("box", C.terra, 0.12, 0.05, 0.06, -0.22, 0.09, 0.44, -0.3);
      q("post", C.teal2, 0.38, 0.38, 0.38, 0.72, 0.19, -0.1, 0, Math.PI); q("cyl", "#BFB8AA", 0.32, 0.05, 0.32, 0.72, 0.37, -0.1); q("box", C.woodD, 0.05, 0.4, 0.05, 0.78, 0.5, -0.12, 0, 0.2, -0.25);
    },
    /* New kitchen cabinets, still wrapped in pairs, waiting to go in */
    cabinets(q) {
      const one = (x, y, z, w) => {
        q("box", C.cream, w, 0.78, 0.62, x, y + 0.43, z); q("box", C.woodDD, w * 0.94, 0.08, 0.54, x, y + 0.04, z - 0.02); q("box", C.woodL, w * 1.04, 0.07, 0.68, x, y + 0.85, z);
        [-1, 1].forEach((sd) => { q("box", "#FBF2DF", w * 0.44, 0.6, 0.03, x + sd * w * 0.235, y + 0.44, z + 0.315); q("dot", C.teal, 0.07, 0.07, 0.06, x + sd * 0.07, y + 0.5, z + 0.34); });
      };
      one(-0.52, 0, 0, 1.0); one(0.52, 0, 0, 1.0);
      q("box", C.cream, 1.0, 0.6, 0.4, -0.2, 1.19, -0.08, 0.12); q("box", "#FBF2DF", 0.44, 0.48, 0.03, -0.44, 1.19, 0.1, 0.12); q("box", "#FBF2DF", 0.44, 0.48, 0.03, 0.02, 1.19, 0.16, 0.12);
      q("box", C.teal2, 0.07, 0.62, 0.42, 0.1, 1.19, -0.04, 0.12);
    },
    /* A step ladder standing open */
    ladder(q) {
      const Y = "#EDB84A";
      [-0.3, 0.3].forEach((x) => { q("box", Y, 0.07, 1.75, 0.08, x, 0.84, 0.3, 0, -0.26); q("box", C.steel2, 0.05, 1.7, 0.05, x, 0.82, -0.3, 0, 0.28); });
      for (let i = 0; i < 4; i++) q("box", Y, 0.62, 0.05, 0.2, 0, 0.3 + i * 0.36, 0.44 - i * 0.097);
      q("box", "#D9604F", 0.7, 0.07, 0.32, 0, 1.66, 0.05); q("box", C.steel2, 0.6, 0.04, 0.04, 0, 0.5, -0.4); q("box", C.steel2, 0.04, 0.04, 0.5, 0.3, 0.9, 0.0);
    },
    /* A wall that is only its wood frame so far. o: { len, high, door: [from, to], win: [from, to], sheet: [from, to] }
       measured along the wall from its left end. A door gap gets a header, a window gap a header and a sill, and
       a sheet is wallboard already screwed on. */
    studwall(q, o) {
      const L = o.len || 4, H = o.high || 1.7, x0 = -L / 2, gaps = [o.door, o.win].filter(Boolean);
      const inGap = (x) => gaps.some(([a, b]) => x > a + 0.05 && x < b - 0.05);
      q("box", C.woodM, L, 0.1, 0.16, 0, H - 0.05, 0); q("box", C.woodL, L, 0.06, 0.17, 0, H - 0.13, 0);
      const plate = (a, b) => { if (b - a > 0.05) q("box", C.woodM, b - a, 0.09, 0.16, x0 + (a + b) / 2, 0.045, 0); };
      if (o.door) { plate(0, o.door[0]); plate(o.door[1], L); } else plate(0, L);
      const n = Math.max(2, Math.round(L / 0.58));
      for (let i = 0; i <= n; i++) { const x = i * L / n; if (!inGap(x)) q("box", i % 2 ? C.woodL : "#D5A671", 0.09, H - 0.2, 0.14, x0 + x, H / 2, 0); }
      gaps.forEach(([a, b]) => [a, b].forEach((x) => q("box", C.woodM, 0.1, H - 0.2, 0.15, x0 + x, H / 2, 0)));
      if (o.door) q("box", C.woodM, o.door[1] - o.door[0] + 0.1, 0.16, 0.15, x0 + (o.door[0] + o.door[1]) / 2, H - 0.26, 0);
      if (o.win) { const m = x0 + (o.win[0] + o.win[1]) / 2, w = o.win[1] - o.win[0] + 0.1; q("box", C.woodM, w, 0.14, 0.15, m, H - 0.25, 0); q("box", C.woodM, w, 0.1, 0.15, m, H * 0.36, 0); q("box", "#D5A671", 0.09, H * 0.36 - 0.1, 0.14, m, H * 0.18, 0); }
      if (o.sheet) { const [a, b] = o.sheet; q("box", "#F1EADB", b - a, H - 0.12, 0.05, x0 + (a + b) / 2, H / 2 - 0.02, -0.1); for (let x = a + 0.3; x < b; x += 0.6) [0.35, 0.85, 1.3].forEach((y) => { if (y < H - 0.2) q("dot", "#CFC7B6", 0.035, 0.035, 0.02, x0 + x, y, -0.07); }); }
    },
    /* A small cement mixer. The drum is its own piece so it can turn (V.bic.drum). o.drum = false leaves it off. */
    mixer(q, o) {
      const Y = "#EDB84A";
      q("box", "#3F444B", 1.3, 0.08, 0.1, 0, 0.36, 0.34); q("box", "#3F444B", 1.3, 0.08, 0.1, 0, 0.36, -0.34); q("box", "#3F444B", 0.1, 0.08, 0.7, -0.6, 0.36, 0);
      [0.4, -0.4].forEach((z) => { q("cyl", "#4A4F57", 0.44, 0.12, 0.44, 0.45, 0.22, z, 0, Math.PI / 2); q("cyl", "#CFC2B0", 0.2, 0.14, 0.2, 0.45, 0.22, z, 0, Math.PI / 2); });
      q("box", "#3F444B", 0.08, 0.36, 0.08, -0.6, 0.18, 0.3); q("box", "#3F444B", 0.08, 0.36, 0.08, -0.6, 0.18, -0.3);
      q("box", Y, 0.42, 0.46, 0.5, -0.42, 0.63, 0); q("box", "#D9A52F", 0.44, 0.08, 0.52, -0.42, 0.88, 0); q("dot", "#D9604F", 0.1, 0.1, 0.08, -0.42, 0.7, 0.27);
      [0.3, -0.3].forEach((z) => q("box", Y, 0.1, 0.72, 0.08, 0.18, 0.74, z, 0, 0, -0.1));
      q("box", "#3F444B", 0.7, 0.06, 0.06, -0.95, 0.72, 0.2, 0, 0, -0.5); q("box", "#3F444B", 0.7, 0.06, 0.06, -0.95, 0.72, -0.2, 0, 0, -0.5); q("box", "#3F444B", 0.06, 0.06, 0.5, -1.24, 0.9, 0);
      if (o.drum !== false) { const b2 = { p() { const a = arguments; q(a[0], a[1], a[2], a[3], a[4], 0.2 + a[5] * Math.cos(0.6) - a[6] * Math.sin(0.6), 1.12 + a[5] * Math.sin(0.6) + a[6] * Math.cos(0.6), a[7], a[8], a[9], (a[10] || 0) + 0.6); return b2; } }; drumParts(b2); }
    },
    /* The crew's pickup: a teal body with a cream roof, boards in the bed, and a rack with a ladder. It faces +x. */
    pickup(q) {
      const BODY = C.teal, DEEP = "#3F857F", DARK = "#3F444B", GLASS = "#CFE7EE", R = 0.3;
      q("box", DARK, 3.3, 0.14, 1.1, 0, 0.36, 0);
      q("box", BODY, 1.7, 0.5, 1.42, -0.85, 0.7, 0); q("box", DEEP, 1.52, 0.06, 1.22, -0.85, 0.72, 0);
      q("box", BODY, 1.1, 0.56, 1.42, 0.52, 0.72, 0); q("box", BODY, 0.95, 0.5, 1.3, 0.45, 1.22, 0); q("box", C.cream, 1.02, 0.09, 1.36, 0.45, 1.5, 0);
      q("box", BODY, 0.72, 0.44, 1.36, 1.38, 0.66, 0); q("box", DEEP, 0.6, 0.04, 1.0, 1.36, 0.9, 0);
      q("box", GLASS, 0.06, 0.36, 1.08, 0.93, 1.23, 0, 0, 0, 0.22); q("box", GLASS, 0.05, 0.3, 0.9, -0.03, 1.24, 0);
      [0.66, -0.66].forEach((z) => {
        q("box", GLASS, 0.62, 0.32, 0.04, 0.46, 1.24, z); q("box", DEEP, 0.7, 0.44, 0.03, 0.5, 0.74, z * 1.085); q("box", C.cream, 0.13, 0.04, 0.03, 0.26, 0.86, z * 1.1);
        q("box", C.cream, 3.3, 0.05, 0.03, 0.05, 0.56, z * 1.082); q("box", DARK, 0.05, 0.12, 0.1, 0.9, 1.1, z * 1.17);
        [-1.05, 1.2].forEach((x) => { q("cyl", DARK, R * 2, 0.26, R * 2, x, R, z * 0.98, 0, Math.PI / 2); q("cyl", "#CFC2B0", R * 0.9, 0.28, R * 0.9, x, R, z * 0.98, 0, Math.PI / 2); q("box", BODY, R * 2 + 0.24, 0.08, 0.3, x, R * 2 + 0.05, z * 0.98); });
        q("bit", "#F6D365", 0.16, 0.16, 0.14, 1.74, 0.72, z * 0.72); q("dot", "#D9463A", 0.1, 0.14, 0.14, -1.71, 0.74, z * 0.8);
      });
      q("box", DARK, 0.05, 0.26, 0.7, 1.75, 0.66, 0); [0.58, 0.66, 0.74].forEach((y) => q("box", C.steel, 0.06, 0.03, 0.62, 1.76, y, 0));
      q("box", C.cream, 0.14, 0.16, 1.46, 1.78, 0.42, 0); q("box", C.cream, 0.12, 0.14, 1.44, -1.74, 0.42, 0);
      [-0.36, -0.12, 0.12, 0.36].forEach((z, i) => q("box", i % 2 ? C.woodL : C.woodM, 1.9, 0.1, 0.2, -0.95, 0.82 + (i % 2) * 0.1, z, i % 2 ? 0.03 : -0.02)); q("box", "#EBCB9A", 1.9, 0.1, 0.2, -1.0, 1.02, 0.05, 0.05);
      [-1.55, -0.15].forEach((x) => { [0.64, -0.64].forEach((z) => q("box", DARK, 0.06, 0.78, 0.06, x, 1.3, z)); q("box", DARK, 0.06, 0.06, 1.36, x, 1.68, 0); });
      [0.2, -0.12].forEach((z) => q("box", "#EDB84A", 2.1, 0.05, 0.06, -0.8, 1.74, z)); for (let i = 0; i < 6; i++) q("box", "#EDB84A", 0.05, 0.04, 0.32, -1.7 + i * 0.36, 1.74, 0.04);
    },
    /* The plan table: a board on two trestles with the house plans, a rolled plan, a pencil, and a spare hard hat */
    plans(q) {
      [-0.6, 0.6].forEach((x) => { q("box", C.woodM, 0.08, 0.74, 0.08, x, 0.36, 0.26, 0, -0.26); q("box", C.woodM, 0.08, 0.74, 0.08, x, 0.36, -0.26, 0, 0.26); q("box", C.woodD, 0.07, 0.06, 0.4, x, 0.34, 0); });
      q("box", C.woodL, 1.7, 0.08, 0.86, 0, 0.75, 0);
      q("box", "#5B8FCB", 1.05, 0.02, 0.68, -0.18, 0.8, 0, 0.06);
      q("box", "#EAF2FB", 0.6, 0.012, 0.36, -0.22, 0.815, -0.04, 0.06); q("box", "#5B8FCB", 0.54, 0.014, 0.3, -0.22, 0.817, -0.04, 0.06); q("box", "#EAF2FB", 0.02, 0.016, 0.3, -0.1, 0.818, -0.05, 0.06); q("box", "#EAF2FB", 0.3, 0.016, 0.02, -0.36, 0.818, 0.0, 0.06);
      q("cyl", "#EAF2FB", 0.1, 0.6, 0.1, 0.55, 0.84, -0.22, 0.3, 0, Math.PI / 2); q("cyl", "#5B8FCB", 0.11, 0.1, 0.11, 0.55, 0.84, -0.22, 0.3, 0, Math.PI / 2);
      q("box", "#EDB84A", 0.3, 0.03, 0.03, 0.2, 0.81, 0.3, -0.5);
      q("puff", "#FFC83D", 0.36, 0.26, 0.4, 0.58, 0.9, 0.2); q("cyl", "#FFC83D", 0.44, 0.04, 0.48, 0.58, 0.82, 0.22); q("box", "#E0A800", 0.06, 0.2, 0.36, 0.58, 0.95, 0.2);
    },
    /* A doorway for the room being tiled: a wood frame and a door standing open. It stands where a side wall meets the back wall. */
    doorway(q) {
      q("box", C.woodM, 0.14, 1.95, 0.3, 0, 0.98, -0.5); q("box", C.woodM, 0.14, 1.95, 0.3, 0, 0.98, 0.5); q("box", C.woodM, 0.16, 0.16, 1.2, 0, 2.0, 0); q("box", C.woodD, 0.2, 0.05, 0.9, 0, 0.03, 0);
      q("box", C.teal2, 0.86, 1.78, 0.07, 0.42, 0.93, -0.44, 0.12); q("box", C.teal, 0.6, 0.6, 0.08, 0.42, 1.36, -0.435, 0.12); q("box", C.teal, 0.6, 0.6, 0.08, 0.42, 0.56, -0.435, 0.12); q("dot", "#EDB84A", 0.1, 0.1, 0.12, 0.74, 0.95, -0.4);
    }
  };
  /* The mixer's drum, built around its own axle (y is the axle, the mouth is at the top) so that it can turn */
  function drumParts(b) {
    b.p("cyl", C.orange, 0.86, 0.6, 0.86, 0, -0.08, 0).p("cyl", "#D97A1E", 0.9, 0.12, 0.9, 0, -0.08, 0).p("post", C.orange, 0.74, 0.34, 0.74, 0, 0.36, 0).p("cyl", "#D97A1E", 0.7, 0.07, 0.7, 0, 0.52, 0).p("cyl", "#5B5F66", 0.56, 0.04, 0.56, 0, 0.545, 0).p("post", C.orange, 0.8, 0.2, 0.8, 0, -0.46, 0, 0, Math.PI);
    /* Four cream stripes, so the turning shows. They are placed without a turn of their own, so the tilt of the drum stays exact. */
    [[0.435, 0, 0.05, 0.12], [-0.435, 0, 0.05, 0.12], [0, 0.435, 0.12, 0.05], [0, -0.435, 0.12, 0.05]].forEach(([x, z, sx, sz]) => b.p("box", "#FBF4E6", sx, 0.44, sz, x, -0.06, z));
    return b;
  }
  const SOFT = { tree: 1, bush: 1, flower: 1, pot: 1 };

  /* Put scenery around the work area. keep is the ground to leave clear: { x0, x1, z0, z1 }.
     list rows are [kind, x, z, turn, size, radius, options]. Anything that would touch the work area is left out. */
  function dress(st, keep, list, sprinkle, claims) {
    const hard = V.Builder(), soft = V.Builder(), shade = [], taken = [], spots = {};
    const free = (x, z, rad) => !(x > keep.x0 - rad && x < keep.x1 + rad && z > keep.z0 - rad && z < keep.z1 + rad) && !taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < t[2] + rad);
    /* claims are spots kept clear for the people and animals (js/life-bic.js): [name, [[x, z], ...], radius]. Each takes
       the first of its places that is free. A list row may end with a name, so the life file can find that piece. */
    (claims || []).forEach(([name, places, rad]) => { const at = places.find(([x, z]) => free(x, z, rad)); if (at) { spots[name] = at; taken.push([at[0], at[1], rad]); } });
    st.bicSpots = spots; st.bicFree = free;
    list.forEach(([kind, x, z, ry, k, rad, o, name]) => {
      if (!free(x, z, rad)) return;
      if (name) spots[name] = [x, z, ry || 0, k || 1];
      PROP[kind](spot(SOFT[kind] ? soft : hard, x, z, ry, k), o || {});
      taken.push([x, z, rad]);
      if (kind !== "rug" && kind !== "step") shade.push([x, z + 0.06, rad * 0.9]);
    });
    if (sprinkle) sprinkle(free, hard, soft, shade, taken);
    if (hard.count()) st.mesh(hard, "hard");
    if (soft.count()) st.mesh(soft, "soft");
    st.shadows(shade);
    st.taken = taken;   // the surround below keeps clear of these
  }
  const keepOf = (f, side, back, front) => ({ x0: f.wx0 - side, x1: f.wx0 + f.W * f.c + side, z0: f.wz0 - back, z1: f.wz0 + f.H * f.c + front });
  const FLOWERS = ["#FBF4E6", "#F4B8C6", "#F6D365", "#E9A6D8"];
  const meadow = (seed, bushes) => (free, hard, soft, shade, taken) => {
    const r = V.rnd(seed);
    for (let i = 0; i < 130; i++) {
      const x = -11 + r() * 22, z = -9 + r() * 15, k = r();
      if (k < bushes) { if (!free(x, z, 0.75)) continue; const sz = 0.7 + r() * 0.5; PROP.bush(spot(soft, x, z, r() * 6, sz)); taken.push([x, z, 0.6]); shade.push([x + 0.1, z + 0.08, sz * 0.55]); }
      else if (k < bushes + 0.1) { if (!free(x, z, 0.4)) continue; PROP.stone(spot(hard, x, z, r() * 6, 0.6 + r() * 0.6)); }
      else { if (!free(x, z, 0.25)) continue; PROP.flower(spot(soft, x, z, 0, 0.9 + r() * 0.5), { color: FLOWERS[Math.floor(r() * 4)] }); }
    }
  };

  /* ---------- The surround: what a tall, narrow stage shows in front of the work and far behind it ----------
     On a wide screen none of this is in view. The engine (vg3d.js) keeps every piece out of the 800 by 560 picture. */
  const piece = (kind, o) => (b) => { PROP[kind](spot(b, 0, 0, 0, 1), o || {}); return b; };
  const posy = (b) => { [[0, 0, 0], [0.5, 0.25, 1], [-0.35, 0.45, 2], [0.2, -0.5, 3], [-0.55, -0.25, 0], [0.75, -0.3, 2]].forEach(([x, z, c]) => PROP.flower(spot(b, x, z, 0, 1.15), { color: FLOWERS[c] })); return b; };
  /* Outdoors: bushes, flowers, and stones in front, trees at the edges, then woods and hills behind */
  const FAR = { far: true }, FARD = { far: true, dark: true };
  function outdoors(st, seed, low) {
    const o = st.outside(), shade = [], front = [o.front + 0.5, o.near], wood = [o.back - 0.8, o.back - 15], forest = [o.back - 13, o.back - 46];
    const sow = (kind, opt, z, n, size, more) => st.scatter(Object.assign({ piece: piece(kind, opt), kind: SOFT[kind] ? "soft" : "hard", z, n, size, seed: seed++, shadeTo: shade }, more));
    st.air("#BFE3F2", 48, 250);
    st.hills({ seed });
    /* low: nothing tall in front. The tiny house's celebration looks at the house from down in front of the lot (cheer-bic.js). */
    if (!low) {
      sow("tree", FAR, front, 26, [1.05, 1.45], { gap: 0.95, tall: 2.7, shade: 0.9, edge: 0.5 });
      sow("tree", FARD, front, 16, [1.0, 1.3], { gap: 0.95, tall: 2.7, shade: 0.9, edge: 0.62 });
      sow("bush", {}, front, 34, [0.8, 1.35], { gap: 0.7, tall: 0.8, shade: 0.55 });
    }
    sow("tree", FAR, wood, 60, [1.0, 1.5], { gap: 0.95, tall: 2.7, shade: 0.9 });
    sow("tree", FARD, wood, 50, [1.0, 1.4], { gap: 0.95, tall: 2.7, shade: 0.9 });
    sow("tree", FAR, forest, 150, [1.25, 1.7], { gap: 0.8, tall: 2.7, shade: 0.9, grow: 0.022 });
    sow("tree", FARD, forest, 150, [1.2, 1.6], { gap: 0.8, tall: 2.7, shade: 0.9, grow: 0.022 });
    sow("bush", {}, wood, 40, [0.8, 1.4], { gap: 0.7, tall: 0.8, shade: 0.55 });
    sow("stone", {}, front, 12, [0.7, 1.4], { gap: 0.4 });
    st.scatter({ piece: posy, kind: "soft", z: front, n: low ? 80 : 46, size: [0.85, 1.3], gap: 0.55, seed: seed++ });
    st.scatter({ piece: posy, kind: "soft", z: wood, n: 50, size: [0.9, 1.4], gap: 0.55, seed: seed++ });
    st.shadows(shade);
  }
  /* Indoors: more of the workshop floor, with plants, cartons, and tile stacks, fading out in the distance */
  function indoors(st, seed) {
    const o = st.outside(), shade = [], front = [o.front + 0.6, o.near], behind = [o.back - 0.8, o.back - 30];
    const sow = (kind, opt, z, n, size, more) => st.scatter(Object.assign({ piece: piece(kind, opt), kind: SOFT[kind] ? "soft" : "hard", z, n, size, seed: seed++, shadeTo: shade }, more));
    st.air("#D8BC92", 34, 118);
    sow("rug", {}, front, 2, [1.2, 1.5], { gap: 1.2 });
    sow("rug", {}, behind, 3, [1.4, 2.0], { gap: 1.2 });
    sow("pot", {}, front, 9, [1.1, 1.6], { gap: 0.9, tall: 1.25, shade: 0.42, edge: 0.45 });
    sow("pot", {}, behind, 14, [1.2, 2.2], { gap: 1.1, tall: 1.25, shade: 0.42, edge: 0.25 });
    sow("carton", {}, front, 7, [0.9, 1.2], { gap: 0.6, tall: 0.5, shade: 0.5 });
    sow("carton", {}, behind, 14, [0.9, 1.5], { gap: 0.6, tall: 0.5, shade: 0.5 });
    sow("tiles", { n: 5 }, front, 7, [0.9, 1.2], { gap: 0.6, tall: 0.4, shade: 0.42 });
    sow("tiles", { n: 4 }, behind, 12, [0.9, 1.4], { gap: 0.6, tall: 0.4, shade: 0.42 });
    sow("lumber", {}, front, 3, [0.9, 1.1], { gap: 1.2, tall: 0.35, shade: 0.9 });
    sow("lumber", {}, behind, 7, [1, 1.4], { gap: 1.2, tall: 0.35, shade: 0.9 });
    sow("sawhorse", {}, behind, 6, [1, 1.4], { gap: 0.9, tall: 0.75, shade: 0.6 });
    sow("bucket", { color: C.teal2 }, front, 5, [0.9, 1.2], { gap: 0.6, tall: 0.4, shade: 0.3 });
    sow("bucket", {}, behind, 8, [1, 1.5], { gap: 0.6, tall: 0.4, shade: 0.3 });
    st.shadows(shade);
  }

  /* A bare wood floor of long boards, for the house the tile job is in. One painted picture, repeated. */
  function planks(st) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d"), r = V.rnd(17);
    g.fillStyle = "#D8BC92"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = ["rgba(255,240,205,.12)", "rgba(120,80,30,.07)", "rgba(255,240,205,.04)", "rgba(120,80,30,.11)"][i]; g.fillRect(0, i * 64, 256, 64);
      g.fillStyle = "rgba(110,75,35,.07)";
      for (let k = 0; k < 9; k++) g.fillRect(r() * 256, i * 64 + 6 + r() * 52, 30 + r() * 70, 1.5);
      g.fillStyle = "rgba(100,66,30,.3)"; g.fillRect(0, i * 64, 256, 2.5); g.fillRect((i * 97 + 30) % 256, i * 64, 2.5, 64);
    }
    const tex = st.keep(new T.CanvasTexture(c));
    tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(360 / 3.2, 360 / 3.2);
    if ("colorSpace" in tex) tex.colorSpace = T.SRGBColorSpace || tex.colorSpace;
    const m = new T.Mesh(st.keep(new T.PlaneGeometry(360, 360)), st.keep(new T.MeshLambertMaterial({ map: tex })));
    m.rotation.x = -Math.PI / 2; m.position.y = -0.02; m.renderOrder = -2;
    st.add(m);
  }

  /* The backyard behind the fence job, and the building lot behind the house job */
  swap("grass", (st) => {
    const f = st.bicF;
    bic(st);
    if (!f) return none();
    st.grass("#8DB56B");
    const life = V.bic && V.bic.life;
    if (st.job === "house") {
      const keep = keepOf(f, 0.35, 0.35, 0.35);
      /* The cones are their own small batch when the life file is loaded, so they can wobble in the shake test */
      const near = Math.max(6.15, keep.x1 + 0.6);   // people stand as close to the work as its labels allow, so a narrow window still shows them
      const cones = [[-5.9, 4.3], [5.9, 4.2], [6.7, 2.9], [-6.1, -5.7], [-6.6, 2.2]];
      dress(st, keep, [
        ["tree", -8.2, -6.9, 0.4, 1.2, 1.0], ["tree", 8.3, -7.0, 2, 1.3, 1.0, { dark: true }], ["tree", -3.1, -7.3, 1, 1.0, 0.9, { dark: true }], ["tree", 3.5, -7.4, 3, 1.05, 0.9],
        ["tree", -10.6, 0.6, 2, 1.15, 1.0, { dark: true }], ["tree", 10.7, 1.2, 4, 1.2, 1.0],
        ["mixer", -8.0, -2.5, -0.5, 1, 0.95, { drum: !life }, "mixer"], ["plans", -8.2, -0.1, 0.3, 1, 0.95], ["lumber", -6.9, -4.6, 0.12, 1, 1.0, null, "perch"],
        ["toolbox", -6.5, 3.4, 0.5, 1, 0.45], ["bucket", -7.6, 1.6, 0, 1, 0.3, { color: C.teal2, fill: "#CFE7EE" }],
        ["pickup", 8.4, -2.7, -2.45, 1, 1.75, null, "pickup"], ["beams", 7.8, 0.15, 0.12, 1, 0.8, null, "beams"], ["bags", 7.3, 2.2, 0.3, 1, 0.75],
        ["barrow", 6.6, -4.9, 2.6, 1, 0.7], ["stakes", 0.4, -6.6, 0, 1, 0.55],
        /* In front of the picture, for tall stages: a little more of the building site. Low pieces only, off to the sides (see outdoors). */
        ["lumber", 3.6, 8.6, 0.35, 1, 1.1], ["cone", -4.2, 8.2, 0, 1, 0.3], ["bags", -3.6, 10.4, 0.5, 1, 0.55], ["toolbox", 3.4, 11.2, 0.3, 1, 0.45]
      ].concat(life ? [] : cones.map(([x, z]) => ["cone", x, z, 0, 1, 0.3])), meadow(23, 0.1),
      [["engineer", [[-near, 0.5], [-6.7, 0.5], [-7.2, 0.9], [-7.9, 1.2]], 0.55], ["welder", [[near, 0.95], [6.4, 0.95], [6.9, 1.2], [7.6, 1.5]], 0.55]].concat(life ? cones.map(([x, z], i) => ["cone" + i, [[x, z]], 0.3]) : []));
      outdoors(st, 41, true);
      if (life) life(st, "lot", f, keep);
    } else {
      const keep = keepOf(f, 1.5, 0.9, 0.9), zf = keep.z1 + 0.85, front = zf < 5.35;
      /* A scarecrow at the back corner of the garden, outside the fence line and clear of the side labels */
      const crow = [f.wx0 + f.W * f.c + 0.78, f.wz0 - 0.3], near = Math.max(6.15, keep.x1 + 0.6);
      dress(st, keep, [
        ["shed", -8.3, -3.0, 0.45, 1.3, 1.5], ["barrel", -6.72, -3.7, 0.4, 1, 0.42], ["tree", 7.0, -6.6, 1, 1.3, 1.0], ["tree", -10.9, 0.2, 2, 1.15, 1.0, { dark: true }], ["tree", 10.6, -0.4, 4, 1.2, 1.0], ["tree", 1.8, -7.3, 3, 1.0, 0.9, { dark: true }],
        ["tree", -4.6, -7.2, 5, 1.1, 0.9],
        ["sawhorse", 8.1, -3.0, 0.35, 1, 0.7, { plank: true }], ["lumber", 9.0, -4.7, 0.15, 1, 1.0], ["toolbox", 7.2, -0.6, 1.2, 1, 0.45],
        ["can", 7.7, 1.0, 2.4, 1, 0.4], ["hose", 7.0, 2.6, 0.5, 1, 0.6], ["barrow", -8.4, 2.3, 0.5, 1, 0.8], ["bucket", -6.7, 3.3, 0, 1, 0.3],
        ["step", -8.2, -0.85, 0.3, 1, 0.4], ["step", -7.9, -0.05, 0.9, 1, 0.4], ["step", -7.4, 0.65, 0.2, 1, 0.4],
        ["bush", 9.3, 2.6, 1, 1.1, 0.55], ["bush", -10.0, -2.2, 2, 1.2, 0.6],
        /* In front of the picture, for tall stages: a stepping-stone path and garden tools */
        ["step", -0.9, 7.6, 0.3, 1, 0.4], ["step", -0.2, 8.6, 0.9, 1, 0.4], ["step", 0.3, 9.7, 0.2, 1, 0.4], ["step", 0.1, 10.8, 0.7, 1, 0.4], ["step", -0.5, 11.9, 0.4, 1, 0.4], ["step", -0.8, 13.0, 0.1, 1, 0.4],
        ["barrow", -3.2, 9.4, 0.7, 1, 0.8], ["can", 3.4, 8.7, 2.2, 1, 0.4], ["bucket", 2.4, 11.6, 0, 1, 0.3], ["lumber", 3.0, 13.2, 0.2, 1, 1.0]
      ], (free, hard, soft, shade, taken) => {
        PROP.scarecrow(spot(hard, crow[0], crow[1], -0.25, 0.95), {}); taken.push([crow[0], crow[1], 0.5]); shade.push([crow[0], crow[1] + 0.05, 0.3]);
        meadow(11, 0.2)(free, hard, soft, shade, taken);
      }, [
        ["owner", [[-near, -1.2], [-6.7, -1.2], [-7.3, -0.9]], 0.55], ["carpenter", [[near, -2.2], [6.9, -2.2], [7.4, -1.9]], 0.55],
        /* Patches of grass for the rabbits: in front of the garden when there is room, or else at its sides */
        ["rabbitsA", (front ? [[-2.3, zf]] : []).concat([[keep.x0 - 0.95, 2.7], [keep.x0 - 0.95, 0.4]]), 0.85],
        ["rabbitsB", (front ? [[2.5, zf]] : []).concat([[keep.x1 + 0.95, 3.4], [keep.x1 + 0.95, -3.6]]), 0.85],
        ["flyA", [[-6.4, 4.4], [-7.9, 3.6]], 0.2], ["flyB", [[6.3, 4.6], [8.6, 0.2]], 0.2], ["flyC", [[8.9, -1.6], [-9.4, 0.4]], 0.2]
      ]);
      outdoors(st, 61);
      if (life) life(st, "yard", f, keep);
    }
    return none();
  });

  /* The room the tile job is in: a bare wood floor with tools and boxes of tile around the edges */
  swap("floorBg", (st) => {
    const f = st.bicF;
    bic(st);
    if (!f) return none();
    st.scene.background.set("#D8BC92");
    planks(st);
    const keep = keepOf(f, 1.9, 0.7, 0.9), life = V.bic && V.bic.life;
    dress(st, keep, [
      ["cabinets", -8.1, 0.5, 0.45, 1, 1.1], ["tiles", -7.3, -4.7, 0.2, 1, 0.45, { n: 6 }], ["tiles", -6.6, -5.1, 0.9, 1, 0.45, { n: 3 }], ["carton", -7.2, 2.7, 0.4, 1, 0.55],
      ["toolbox", -6.3, 4.1, 0.6, 1, 0.45], ["pot", -8.8, -5.0, 0, 1.2, 0.5],
      ["tilesaw", 7.8, -2.7, -0.5, 1, 0.85], ["mortar", 7.3, -0.4, 0.3, 1, 0.75], ["ladder", 8.7, -4.8, -0.4, 1, 0.6], ["carton", 7.7, 1.6, -0.3, 1, 0.55],
      ["level", 7.0, 3.1, 1.2, 1, 0.6], ["bucket", 8.8, 0.5, 0, 1, 0.3, { color: C.teal2 }], ["pot", 6.5, 4.5, 0, 1.1, 0.45],
      /* The next room, past the wall frame at the back */
      ["sawhorse", -5.6, -7.4, 0.2, 1, 0.8, { plank: true }], ["lumber", 5.5, -7.5, -0.1, 1, 1.1], ["tiles", 1.0, -7.3, 0.5, 1, 0.45, { n: 4 }], ["rug", -2.1, -7.6, 0.1, 1, 0.8], ["carton", 8.4, -7.4, 0.5, 1, 0.55]
    ], (free, hard, soft, shade, taken) => {
      /* The house around the room is being fixed up: wall frames at the back and both sides, with a doorway, a window, and some wallboard */
      PROP.studwall(spot(hard, 0, -6.1, 0, 1), { len: 19.4, door: [12.2, 13.5], sheet: [0.6, 5.6] });
      PROP.studwall(spot(hard, -9.7, -1.85, Math.PI / 2, 1), { len: 8.5, win: [4.7, 6.2], sheet: [0.4, 3.2] });
      PROP.studwall(spot(hard, 9.7, -1.85, -Math.PI / 2, 1), { len: 8.5, door: [5.0, 6.3], sheet: [0.4, 3.4] });
      for (let x = -9.5; x <= 9.5; x += 1) taken.push([x, -6.1, 0.5]);
      for (let z = -6; z <= 2.4; z += 1) taken.push([-9.7, z, 0.5], [9.7, z, 0.5]);
    }, [["light", [[-8.2, -2.6]], 1.25], ["designer", [[-Math.max(6.15, keep.x1 + 0.6), -1.0], [-6.9, -1.0], [-7.4, -0.9], [-6.9, 2.2]], 0.55]]);
    /* Sunlight from the window in the left wall frame lies on the floor (the dust in it is in js/life-bic.js) */
    if (st.bicSpots.light) {
      const p = st.patch(-9.6, -4.1, -6.5, -1.2, 40, (g, w, h) => {
        g.filter = "blur(5px)"; g.fillStyle = "rgba(255,246,214,.5)";
        g.beginPath(); g.moveTo(w * 0.04, h * 0.16); g.lineTo(w * 0.86, h * 0.44); g.lineTo(w * 0.9, h * 0.9); g.lineTo(w * 0.04, h * 0.66); g.closePath(); g.fill();
      }, 0.011);
      p.mesh.renderOrder = -1.5;
    }
    if (life) life(st, "room", f, keep);
    indoors(st, 81);
    return none();
  });

  /* ---------- Fence job ---------- */
  /* Three kinds of garden plant, each about one grid square wide */
  const PLANT = [
    (q) => { q("puff", "#6FA850", 0.66, 0.4, 0.66, 0, 0.18, 0); q("bit", "#8BC464", 0.4, 0.3, 0.4, 0, 0.32, 0); },
    (q) => { q("puff", "#4C8A45", 0.5, 0.46, 0.5, -0.14, 0.24, 0); q("puff", "#5A9650", 0.5, 0.46, 0.5, 0.14, 0.26, 0.04); q("dot", "#DE4B3C", 0.2, 0.19, 0.2, 0, 0.48, 0.02); q("dot", "#DE4B3C", 0.16, 0.15, 0.16, -0.24, 0.3, 0.2); q("dot", "#DE4B3C", 0.16, 0.15, 0.16, 0.26, 0.26, 0.18); },
    (q) => { q("post", "#5F9A44", 0.07, 0.56, 0.07, 0, 0.28, 0); q("puff", "#8BC464", 0.42, 0.12, 0.22, -0.2, 0.34, 0, 0, 0, 0.5); q("puff", "#7DB65C", 0.42, 0.12, 0.22, 0.2, 0.46, 0, 0, 0, -0.5); q("bit", "#F6D365", 0.16, 0.2, 0.16, 0, 0.6, 0); }
  ];
  function bed(st, f, grid, lite) {
    if (!f.is3d) return (lite ? flat.gardenLite : flat.garden).call(A, f, grid);
    const c = f.c, m = Math.min(0.14, c * 0.2);
    gridPatch(st, f, m, 0.012, -1, (g, ppu, mp, w, d) => {
      rrect(g, 0, 0, w + mp * 2, d + mp * 2, mp * 1.4); g.fillStyle = "#74492B"; g.fill();
      rrect(g, mp * 0.45, mp * 0.45, w + mp * 1.1, d + mp * 1.1, mp); g.fillStyle = C.soil; g.fill();
      speckle(g, mp, mp, w, d, Math.min(900, Math.round(w * d / 90)), 5, "rgba(255,236,200,.13)", "rgba(40,20,5,.16)");
      if (grid) lines(g, f, ppu, mp, "rgba(255,248,225,.55)", Math.max(2, ppu * c * 0.035));
    });
    /* Big gardens get fewer, larger plants, the same way the flat picture does */
    const k = lite && f.W * f.H > 96 ? Math.ceil(Math.sqrt((f.W * f.H) / 96)) : 1;
    const nw = Math.floor(f.W / k), nh = Math.floor(f.H / k), cs = c * k;
    const ox = f.wx0 + (f.W * c - nw * cs) / 2, oz = f.wz0 + (f.H * c - nh * cs) / 2;
    const b = V.Builder(), r = V.rnd(f.W * 7 + f.H);
    for (let i = 0; i < nw; i++) for (let j = 0; j < nh; j++) PLANT[(i + j) % 3](spot(b, ox + (i + 0.5) * cs, oz + (j + 0.5) * cs, r() * 6.3, Math.min(cs, 2.2) * (0.9 + r() * 0.16)));
    st.mesh(b, "soft");
    return none();
  }
  swap("garden", (st, f, grid) => bed(st, f, grid, false));
  swap("gardenLite", (st, f) => bed(st, f, false, true));

  /* One fence piece, one grid square long: a post at each end, two rails, and three pickets */
  function pieceParts(b) {
    [-0.5, 0.5].forEach((x) => { b.p("post", C.woodD, 0.17, 0.66, 0.17, x, 0.33, 0); b.p("bit", C.woodDD, 0.21, 0.15, 0.21, x, 0.68, 0); });
    b.p("box", C.woodL, 1.0, 0.085, 0.07, 0, 0.46, 0).p("box", C.woodL, 1.0, 0.085, 0.07, 0, 0.22, 0);
    [-0.25, 0, 0.25].forEach((x) => b.p("box", C.woodM, 0.15, 0.52, 0.05, x, 0.32, 0.04));
    return b;
  }
  const geoOf = (st, fn) => st.keep(fn(V.Builder()).geo());
  swap("fencePiece", (st, f, a, b, c, d) => {
    if (!f.is3d) return flat.fencePiece.call(A, f, a, b, c, d);
    const B = bic(st);
    if (!B.fence) B.fence = pool(st, geoOf(st, pieceParts), 2 * (f.W + f.H));
    B.fence.add({ x: f.wx0 + (a + c) / 2 * f.c, z: f.wz0 + (b + d) / 2 * f.c, ry: b === d ? 0 : Math.PI / 2, s: f.c });
    /* The last piece closes the fence. The animals in js/life-bic.js watch for this. */
    B.pieces = (B.pieces || 0) + 1;
    if (B.pieces >= 2 * (f.W + f.H)) B.fenced = { at: st.time, top: 0.76 * f.c };
    return none();
  });

  /* A whole fence that rises around the garden. Big gardens get fewer, sturdier posts so the fence still shows. */
  swap("fenceAround", (st, f) => {
    if (!f.is3d) return flat.fenceAround.call(A, f);
    const c = f.c, step = c >= 0.55 ? 1 : Math.ceil(0.55 / c), k = Math.max(c, 0.62), bld = V.Builder();
    const x0 = f.wx0, z0 = f.wz0, x1 = x0 + f.W * c, z1 = z0 + f.H * c;
    const run = (ax, az, bx, bz, cells) => {
      const n = Math.ceil(cells / step), turn = az === bz ? 0 : Math.PI / 2;
      for (let i = 0; i < n; i++) {
        const t0 = Math.min(1, i * step / cells), t1 = Math.min(1, (i + 1) * step / cells);
        const px = ax + (bx - ax) * t0, pz = az + (bz - az) * t0, qx = ax + (bx - ax) * t1, qz = az + (bz - az) * t1, len = Math.hypot(qx - px, qz - pz);
        bld.p("post", C.woodD, 0.17 * k, 0.66 * k, 0.17 * k, px, 0.33 * k, pz).p("bit", C.woodDD, 0.21 * k, 0.15 * k, 0.21 * k, px, 0.68 * k, pz);
        bld.p("box", C.woodL, len, 0.085 * k, 0.07 * k, (px + qx) / 2, 0.46 * k, (pz + qz) / 2, -turn).p("box", C.woodL, len, 0.085 * k, 0.07 * k, (px + qx) / 2, 0.22 * k, (pz + qz) / 2, -turn);
        if (step === 1 && c >= 0.8) [0.25, 0.5, 0.75].forEach((t) => bld.p("box", C.woodM, 0.15 * k, 0.52 * k, 0.05 * k, px + (qx - px) * t, 0.32 * k, pz + (qz - pz) * t, -turn));
      }
    };
    run(x0, z0, x1, z0, f.W); run(x1, z0, x1, z1, f.H); run(x1, z1, x0, z1, f.W); run(x0, z1, x0, z0, f.H);
    const mesh = st.mesh(bld, "hard"), born = st.time;
    bic(st).fenced = { at: st.time + 0.9, top: 0.76 * k };
    if (!st.calm) {
      mesh.scale.y = 0.02;
      st.tick((dt, now) => { const a = (now - born) / 0.9; if (a <= 1.05) mesh.scale.y = Math.max(0.02, ease(a)); });
    }
    return none();
  });

  /* ---------- Tile job ---------- */
  swap("room", (st, f) => {
    if (!f.is3d) return flat.room.call(A, f);
    const c = f.c, w = f.W * c, d = f.H * c, x0 = f.wx0, z0 = f.wz0, t = 0.3, hW = 1.25;
    gridPatch(st, f, 0.06, 0.012, -1, (g, ppu, mp, pw, pd) => {
      g.fillStyle = "#CFC7B8"; g.fillRect(0, 0, pw + mp * 2, pd + mp * 2);
      g.fillStyle = "#DDD6C9"; g.fillRect(mp, mp, pw, pd);
      speckle(g, mp, mp, pw, pd, Math.min(700, Math.round(pw * pd / 120)), 9, "rgba(255,255,255,.2)", "rgba(90,80,60,.1)");
    });
    /* Walls at the back and sides, open at the front so the whole floor shows */
    const b = V.Builder();
    const wall = (ax, az, bx, bz) => {
      const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 1.15)), turn = az === bz ? 0 : Math.PI / 2;
      for (let i = 0; i < n; i++) {
        const px = ax + (bx - ax) * (i + 0.5) / n, pz = az + (bz - az) * (i + 0.5) / n;
        b.p("box", i % 2 ? C.cream : C.cream2, len / n * 1.04, hW, t, px, hW / 2, pz, turn).p("box", C.terra, len / n * 1.04, 0.12, t * 1.08, px, hW + 0.04, pz, turn);
      }
    };
    wall(x0 - t, z0 - t / 2, x0 + w + t, z0 - t / 2);
    /* A deep room has a doorway at the back of its right wall, with the door standing open */
    const door = d > 3.7 ? 1.12 : 0;
    wall(x0 - t / 2, z0, x0 - t / 2, z0 + d); wall(x0 + w + t / 2, z0 + door, x0 + w + t / 2, z0 + d);
    if (door) PROP.doorway(spot(b, x0 + w + t / 2, z0 + 0.5, 0, 1), {});
    /* A window and a wood sill on the back wall when there is room */
    if (w > 3.4) {
      const mx = x0 + w / 2;
      b.p("box", C.teal, 1.66, 0.64, 0.1, mx, hW * 0.58, z0 - 0.04).p("box", "#CFE7EE", 1.5, 0.5, 0.1, mx, hW * 0.58, z0 - 0.015).p("box", C.woodM, 1.8, 0.09, 0.22, mx, hW * 0.27, z0 + 0.03);
      b.p("box", C.cream, 0.07, 0.5, 0.12, mx, hW * 0.58, z0 - 0.01).p("box", C.cream, 1.5, 0.06, 0.12, mx, hW * 0.58, z0 - 0.01);
    }
    [[x0 - t / 2, z0 + d], [x0 + w + t / 2, z0 + d]].forEach(([x, z]) => b.p("cyl", C.cream, t * 1.35, hW * 1.06, t * 1.35, x, hW * 0.53, z).p("bit", C.terra, t * 1.5, 0.2, t * 1.5, x, hW * 1.08, z));
    st.mesh(b, "hard");
    st.shadows([[x0 - t / 2, z0 + d + 0.1, 0.34], [x0 + w + t / 2, z0 + d + 0.1, 0.34]]);
    return none();
  });

  /* Grid lines painted on the floor */
  swap("gridLines", (st, f, color, wpx) => {
    if (!f.is3d) return flat.gridLines.call(A, f, color, wpx);
    gridPatch(st, f, 0, 0.02, -0.6, (g, ppu, mp) => lines(g, f, ppu, mp, color, Math.max(1.5, ppu * f.c * 0.02 * (wpx || 1.5))));
    return none();
  });

  /* A ceramic floor tile on its bed of gray mortar (since 2026-12-17). The beds of tiles side by side join, so gray grout lines
     show between the tiles. The raised lighter face makes the tile look glazed. */
  const tileParts = (alt) => (b) => b.p("box", "#B5AEA2", 1.1, 0.05, 1.1, 0, 0.022, 0)
    .p("box", alt ? "#74B6DE" : "#4391C4", 0.89, 0.1, 0.89, 0, 0.075, 0)
    .p("box", alt ? C.tileB : C.tileA, 0.74, 0.05, 0.74, 0, 0.108, 0);
  swap("tile", (st, f, i, j) => {
    if (!f.is3d) return flat.tile.call(A, f, i, j);
    const B = bic(st);
    if (!B.tiles) B.tiles = [pool(st, geoOf(st, tileParts(false)), f.W * f.H), pool(st, geoOf(st, tileParts(true)), f.W * f.H)];
    B.tiles[(i + j) % 2 === 0 ? 0 : 1].add({ x: f.wx0 + (i + 0.5) * f.c, z: f.wz0 + (j + 0.5) * f.c, y: 0.015, s: f.c, press: true });
    return none();
  });

  /* A drop cloth over the part of the floor whose length is the question. It has no marks to count. */
  swap("hidden", (st, f, i0) => {
    if (!f.is3d) return flat.hidden.call(A, f, i0);
    const c = f.c, x0 = f.wx0 + i0 * c, w = (f.W - i0) * c, d = f.H * c, zc = f.wz0 + d / 2, b = V.Builder();
    b.p("box", "#EFE7D8", w * 0.62, 0.2, d * 1.02, x0 + w * 0.31, 0.09, zc).p("box", "#E9E0CF", w * 0.62, 0.22, d * 1.02, x0 + w * 0.69, 0.09, zc).p("box", "#F3ECDF", w * 0.5, 0.25, d * 0.9, x0 + w * 0.5, 0.1, zc);
    /* The cloth stirs a little, as if in a draft (the engine's wind moves the top of it, not the edge on the floor) */
    const B = bic(st);
    st.mesh(b, B.cloth || (B.cloth = st.keep(st.swayMat(0.3))));
    const [cx, cy] = st.project(x0 + w / 2, 0.25, zc);
    return s("g", {}, s("text", { x: cx, y: cy + 22, "text-anchor": "middle", "font-size": 64, "font-weight": 900, fill: "rgba(31,42,68,.4)" }, "?"));
  });

  /* ---------- Tiny House ---------- */
  swap("lot", (st, f) => {
    if (!f.is3d) return flat.lot.call(A, f);
    gridPatch(st, f, 0.12, 0.012, -1, (g, ppu, mp, w, d) => {
      rrect(g, 0, 0, w + mp * 2, d + mp * 2, mp * 1.6); g.fillStyle = "#7FA85F"; g.fill();
      rrect(g, mp * 0.5, mp * 0.5, w + mp, d + mp, mp); g.fillStyle = "#B4D488"; g.fill();
      lines(g, f, ppu, mp, "rgba(255,255,255,.6)", Math.max(1.5, ppu * f.c * 0.025));
    });
    return none();
  });

  const braceParts = (b) => b.p("box", C.steel, 0.6, 0.2, 0.6, 0, 0.1, 0).p("box", C.orange, 0.66, 0.09, 0.13, 0, 0.2, 0, Math.PI / 4).p("box", C.orange, 0.66, 0.09, 0.13, 0, 0.2, 0, -Math.PI / 4);
  /* The house's floor, walls, and corner posts, centered on the middle of the house. L and W are in feet, c is the size of one foot. */
  function houseParts(b, L, W, c) {
    const w = L * c, d = W * c, hW = 0.78 * c, t = 0.26 * c, x0 = -w / 2, z0 = -d / 2;
    for (let j = 0; j < W * 2; j++) for (let i = 0; i < L; i++) b.p("box", (i + j) % 2 ? "#E4BE8C" : "#D9AE78", c * 1.0, 0.07, c * 0.49, x0 + (i + 0.5) * c, 0.03, z0 + (j + 0.5) * c / 2);
    for (let i = 0; i < L; i++) [z0, z0 + d].forEach((z) => b.p("box", i % 2 ? C.cream : C.cream2, c * 1.02, hW, t, x0 + (i + 0.5) * c, hW / 2, z).p("box", C.woodM, c * 1.02, 0.1 * c, t * 1.12, x0 + (i + 0.5) * c, hW + 0.02 * c, z));
    for (let j = 0; j < W; j++) [x0, x0 + w].forEach((x) => b.p("box", j % 2 ? C.cream2 : C.cream, t, hW, c * 1.02, x, hW / 2, z0 + (j + 0.5) * c).p("box", C.woodM, t * 1.12, 0.1 * c, c * 1.02, x, hW + 0.02 * c, z0 + (j + 0.5) * c));
    [[x0, z0], [x0 + w, z0], [x0, z0 + d], [x0 + w, z0 + d]].forEach(([x, z]) => b.p("cyl", C.cream, t * 1.45, hW * 1.1, t * 1.45, x, hW * 0.55, z).p("bit", C.woodD, t * 1.6, 0.16 * c, t * 1.6, x, hW * 1.12, z));
    return b;
  }
  const drop = (g) => { g.traverse((o) => { if (o.geometry && !o.isInstancedMesh) o.geometry.dispose(); if (o.isInstancedMesh && o.dispose) o.dispose(); }); if (g.parent) g.parent.remove(g); };

  /* The house: a plank floor, clay walls one block per foot, and a place on top of the walls for braces.
     It is rebuilt whenever the size changes. houseG is the SVG group the job shakes and marks as passed. */
  swap("house", (st, f, o, houseG) => {
    if (!f.is3d) return flat.house.call(A, f, o);
    const B = bic(st), c = f.c, w = o.L * c, d = o.W * c;
    const hW = 0.78 * c, t = 0.26 * c, top = hW + 0.08 * c;
    if (B.house) drop(B.house.G);
    const G = new T.Group();
    G.position.set(f.wx0 + o.hx * c + w / 2, 0, f.wz0 + o.hy * c + d / 2);
    st.add(G);
    st.bicUp = top;
    G.add(new T.Mesh(st.keep(houseParts(V.Builder(), o.L, o.W, c).geo()), st.mats.hard));
    B.house = { G, o, c, w, d, hW, t, top, braces: pool(st, geoOf(st, braceParts), 2 * (o.L + o.W), G), roof: null, quake: false };
    /* The job flips classes on houseG. Follow them: shake during the test, and put the roof on when the house passes. */
    const follow = () => {
      const H = bic(st).house;
      if (!H) return;
      H.quake = houseG.classList.contains("quake");
      if (houseG.classList.contains("passed") && !H.roof) roof(st, H);
    };
    if (!houseG._bic3d) { houseG._bic3d = true; st.watch(houseG, follow); }
    if (!B.shake) {
      B.shake = true;
      st.tick((dt, now) => {
        const H = bic(st).house;
        if (!H) return;
        const on = H.quake && !st.calm;
        H.G.rotation.z = on ? Math.sin(now * 41) * 0.018 : 0;
        H.G.rotation.x = on ? Math.sin(now * 29) * 0.012 : 0;
        H.G.position.y = on ? Math.abs(Math.sin(now * 35)) * 0.05 : 0;
        if (H.roof && H.roof.t < 1) { H.roof.t = st.calm ? 1 : Math.min(1, H.roof.t + dt / 0.7); const k = H.roof.t, bounce = 1 - Math.pow(1 - k, 3); H.roof.R.position.y = (1 - bounce) * 5 + (k > 0.8 ? Math.sin((k - 0.8) * 15.7) * 0.06 : 0); }
      });
    }
    return none();
  });

  /* A terracotta roof that drops on when the house passes the shake test. Since 2026-12-17 it is rows of curved clay
     tiles that overlap down each slope, with a ridge cap along the top. */
  const ROOF = { a: 0.42, tone: ["#D0745A", C.terra, "#C56145"], back: ["#B45C40", "#A95238", "#AE573B"] };
  const chimneyAt = (w, d, hW, c) => [w * 0.27, hW + 0.1 * c + (d / 2) * Math.tan(ROOF.a) * 0.55 + 0.88 * c, d * 0.2];
  function roofParts(b, w, d, hW, c, t) {
    const a = ROOF.a, rise = (d / 2) * Math.tan(a), sl = (d / 2 + 0.4 * c) / Math.cos(a);
    const y0 = hW + 0.1 * c;
    /* The gable ends: thin steps whose top corners stop just under the roof boards, so no wall shows through a wide roof */
    const N = 6;
    for (let k = 0; k < N - 1; k++) [-(w / 2 - t * 0.4), w / 2 - t * 0.4].forEach((x) => b.p("box", C.cream, t * 1.1, rise / N * 1.05, d * (1 - (k + 1) / N), x, y0 + (k + 0.475) * rise / N, 0));
    const W2 = w + 0.7 * c, ym = y0 + rise / 2 + 0.05 * c, zm = d / 4 + 0.12 * c;
    const n = Math.max(3, Math.round(W2 / (0.5 * c))), seg = W2 / n, rows = Math.max(2, Math.round(sl / (0.62 * c))), len = sl / rows;
    [1, -1].forEach((s) => {
      /* Under the tiles: a dark board for each slope and a wood beam along each long wall, so no gap shows between the tiles */
      b.p("box", "#9A4A32", W2 - 0.08 * c, 0.14 * c, sl - 0.06 * c, 0, ym - 0.01 * c, s * zm, 0, s * a).p("box", C.woodM, w + t, 0.2 * c, t * 1.15, 0, y0 - 0.02 * c, s * d / 2);
      const tone = s > 0 ? ROOF.tone : ROOF.back;
      for (let r = 0; r < rows; r++) {
        /* How far down the slope this row sits, measured from the middle of the slope */
        const u = (r + 0.5) * len - sl / 2, y = ym - Math.sin(a) * u + Math.cos(a) * 0.07 * c, z = s * (zm + Math.cos(a) * u + Math.sin(a) * 0.07 * c);
        for (let i = 0; i < n; i++) b.p("post", tone[(i + r * 2) % 3], seg * 0.97, len * 1.22, 0.24 * c, -W2 / 2 + (i + 0.5) * seg, y, z, 0, s * (a - 0.09 - Math.PI / 2));
      }
    });
    for (let i = 0; i < n; i++) b.p("post", i % 2 ? C.terra2 : "#A64F35", 0.36 * c, seg * 1.14, 0.36 * c, -W2 / 2 + (i + 0.5) * seg, y0 + rise + 0.13 * c, 0, 0, 0, Math.PI / 2);
    const ch = chimneyAt(w, d, hW, c);
    b.p("box", C.cream, 0.5 * c, 0.95 * c, 0.5 * c, ch[0], ch[1] - 0.52 * c, ch[2]).p("box", C.terra2, 0.64 * c, 0.14 * c, 0.64 * c, ch[0], ch[1] - 0.07 * c, ch[2]).p("box", "#5B4636", 0.34 * c, 0.06 * c, 0.34 * c, ch[0], ch[1], ch[2]);
    return b;
  }
  function roof(st, H) {
    const R = new T.Group();
    R.add(new T.Mesh(st.keep(roofParts(V.Builder(), H.w, H.d, H.hW, H.c, H.t).geo()), st.mats.hard));
    R.position.y = st.calm ? 0 : 5;
    H.G.add(R);
    H.roof = { R, t: st.calm ? 1 : 0 };
  }

  /* The makers, shared with the reference viewer so its prop pages are built by this same code */
  V.bic = {
    prop: (b, kind, o) => { PROP[kind](spot(b, 0, 0, 0, 1), o || {}); return b; },
    plant: (b, n, x) => { PLANT[n](spot(b, x || 0, 0, 0, 1)); return b; },
    drum: drumParts, chimney: chimneyAt, piece: pieceParts, tile: (b, alt) => tileParts(alt)(b), brace: braceParts, house: houseParts,
    roof: (b, L, W, c) => roofParts(b, L * c, W * c, 0.78 * c, c, 0.26 * c),
    /* For the title picture and icons (tools/kk-pics.html): the colors, and a builder that places whatever a maker adds at
       (x, z), turned ry and sized k. Example: V.bic.house(V.bic.at(b, 4, -2, 0, 3), 4, 3, 1). */
    C, PROP, PLANT,
    at: (b, x, z, ry, k) => { const q = spot(b, x, z, ry, k), w = { p() { q.apply(null, arguments); return w; } }; return w; },
    put: (b, kind, x, z, ry, k, o) => { PROP[kind](spot(b, x, z, ry, k), o || {}); return b; }
  };

  /* A steel brace: a clay block with an orange X, sitting on top of the wall */
  swap("brace", (st, f, gx, gy, r) => {
    const H = bic(st).house;
    if (!f.is3d || !H) return flat.brace.call(A, f, gx, gy, r);
    const it = { x: (gx - H.o.hx) * H.c - H.w / 2, y: H.top - 0.02 * H.c, z: (gy - H.o.hy) * H.c - H.d / 2, s: H.c };
    H.braces.add(it);
    const g = none();
    g._off = () => { const now = bic(st).house; if (now === H) H.braces.remove(it); };
    return g;
  });
})();
