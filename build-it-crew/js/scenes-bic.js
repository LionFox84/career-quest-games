/* Build-It Crew 3D scenes: the clay-style backyard, tile room, and building lot.

   How it fits together (the same idea as Valley Grower):
   - The 3D engine is ../shared/vg3d.js. It puts one canvas behind a job's SVG stage for the
     jobs named in GAME.jobs3d (js/game.js).
   - The jobs (job-fence.js, job-tile.js, job-house.js) ask KIT.art for a grid, a garden, a fence piece,
     a tile, a house, and so on. While a 3D stage is on screen, the makers below take the place of the
     flat ones in art-bic.js. Each builds the 3D thing and hands back an empty SVG piece.
   - KIT.art.fit gives the jobs a grid that lies on the 3D ground. Its P(i, j) is the stage point of a
     grid corner, so the jobs' tap targets, dashed guides, and labels land exactly on the 3D things, and
     touch, keyboard, and screen readers work the same as before.
   - Without 3D (or with ?flat=1 in the address), nothing here runs and the game shows the flat pictures.
   - The animals, people, and moving pieces in the scenes are in js/life-bic.js. Each scene ends by calling V.bic.life.

   - The light, the real soft shadow, and the fuller shapes come from the clay kit (since 2026-12-22). look() turns
     them on for one scene. The grid lines, the tiles' edges, and the labels never take a shadow, so the math reads first.

   Everything is made in code from soft clay shapes. No model packs are used. */
(function () {
  const { s } = KIT;
  const A = KIT.art, V = KIT.vg3d;
  if (!V || !window.THREE || !A) return;
  const T = window.THREE, K = V.clay;       // K is the shared clay kit (../shared/clay-kit.js and clay-farm.js)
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

  /* ---------- The light ----------
     A warm sun with one real shadow, from the front left and high up, so shadows are short and fall away from the
     labels. kind is the place: "yard", "lot", or "room" (softer, with a tan haze in place of the sky). */
  function look(st, kind) {
    if (st.skin) return;
    const room = kind === "room";
    K.scene(st, { from: room ? [-3.5, 13, 6.5] : [-6, 13, 6], at: [0, 0, -0.6], box: [-13, 13, -10.5, 10.5], air: room ? "#D9BE96" : "#BFE3F2", near: room ? 34 : 48, far: room ? 118 : 250,
      sun: room ? 1.0 : 1.2, fill: room ? 0.66 : 0.6, sky: room ? "#F3E9DC" : "#C3DDFF", ground: "#CDAE82", sunColor: room ? "#FFE9C6" : "#FFE6BE", soft: 2.2 });
  }
  const plain = (m) => { m.userData.plain = true; return m; };       // makes no shadow and shows none
  const noCast = (m) => { m.userData.noCast = true; return m; };     // shows shadows but makes none

  /* ---------- Shapes the kit does not have ---------- */
  /* Round the corners of an outline. pts: [[x, y, its own radius], ...] */
  function outline(pts, r) {
    const out = [], n = pts.length;
    pts.forEach((p, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], q = p[2] === undefined ? r : p[2];
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      if (!q) { out.push([p[0], p[1]]); return; }
      const u = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], v = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb];
      const half = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2, d = Math.min(q / Math.tan(Math.max(0.05, half)), la * 0.46, lb * 0.46);
      for (let k = 0; k <= 3; k++) { const t = k / 3, x = (1 - t) * (1 - t), y = 2 * t * (1 - t), z = t * t; out.push([(p[0] + u[0] * d) * x + p[0] * y + (p[0] + v[0] * d) * z, (p[1] + u[1] * d) * x + p[1] * y + (p[1] + v[1] * d) * z]); }
    });
    return out;
  }
  /* A flat outline made thick, with a soft edge all the way round. It lies in x and y, and is deep along z. */
  function slab(pts, r, deep, edge) {
    let O = outline(pts, r), area = 0;
    const n = O.length, e = Math.min(edge === undefined ? 0.03 : edge, deep / 2.02), P = [], N = [], I = [], h = deep / 2;
    O.forEach((p, i) => { const q = O[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; });
    if (area < 0) O = O.reverse();
    const nor = O.map((p, i) => { const a = O[(i + n - 1) % n], b = O[(i + 1) % n], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
    [[-e, h, 1], [-e * 0.3, h - e * 0.3, 0.7], [0, h - e, 0], [0, e - h, 0], [-e * 0.3, e * 0.3 - h, -0.7], [-e, -h, -1]].forEach(([off, z, nz]) => O.forEach((p, i) => { const s = Math.sqrt(1 - nz * nz); P.push(p[0] + nor[i][0] * off, p[1] + nor[i][1] * off, z); N.push(nor[i][0] * s, nor[i][1] * s, nz); }));
    for (let k = 0; k < 5; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n, c = a + n, d = b + n; I.push(a, c, b, b, c, d); }
    T.ShapeUtils.triangulateShape(O.map((p) => new T.Vector2(p[0], p[1])), []).forEach(([a, b, c]) => I.push(a, b, c, a + 5 * n, c + 5 * n, b + 5 * n));
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setIndex(I);
    return g;
  }
  /* Models built with the kit are made once and kept. fill(b) adds shapes to a V.Clay() builder. */
  const MADE = {};
  const made = (name, fill) => MADE[name] || (MADE[name] = (() => { const b = V.Clay(); fill(b); return b.geo(); })());
  const shape = (name, fn) => MADE[name] || (MADE[name] = fn());
  /* A round post, bar, or disc: radius, height, sides. Its bottom is at 0. */
  const rod = (r, h, n) => shape("rod" + [r, h, n].join(), () => { const e = Math.min(r * 0.35, h * 0.4, 0.03); return K.turn([[0, h], [r - e, h], [r - e * 0.3, h - e * 0.3], [r, h - e], [r, e], [r - e * 0.3, e * 0.3], [r - e, 0], [0, 0]], n || 12); });
  const ball = () => K.sphere(10, 7), dot = () => K.sphere(7, 5);
  /* A wheel standing up, with its axle along z */
  const wheel = (b, r, wide, x, y, z, hub) => {
    b.put(shape("tire" + r + wide, () => K.turn([[r * 0.5, wide * 0.36], [r * 0.82, wide * 0.5], [r * 0.95, wide * 0.42], [r, wide * 0.24], [r, -wide * 0.24], [r * 0.95, -wide * 0.42], [r * 0.82, -wide * 0.5], [r * 0.5, -wide * 0.36]], 18)), "#43464E", x, y, z, 0, Math.PI / 2);
    b.put(shape("hub" + r + wide, () => K.turn([[0, wide * 0.5], [r * 0.2, wide * 0.5], [r * 0.24, wide * 0.42], [r * 0.5, wide * 0.38], [r * 0.56, wide * 0.3], [r * 0.56, -wide * 0.3], [r * 0.5, -wide * 0.38], [r * 0.24, -wide * 0.42], [r * 0.2, -wide * 0.5], [0, -wide * 0.5]], 14)), hub || "#EADFCB", x, y, z, 0, Math.PI / 2);
  };
  const WOODS = ["#DDB07A", "#D2A06A", "#E5BC88", "#C9955F"];

  /* ---------- Small helpers ---------- */
  /* Place shapes around a spot: q(shape, color, sx, sy, sz, x, y, z, ry, rx, rz) with x, y, z measured from the spot */
  const spot = (b, x, z, ry, k) => {
    const co = Math.cos(ry || 0), si = Math.sin(ry || 0); k = k || 1;
    const q = (shape, color, sx, sy, sz, lx, ly, lz, r2, rx, rz) => b.p(shape, color, sx * k, sy * k, sz * k, x + (lx * co + lz * si) * k, ly * k, z + (-lx * si + lz * co) * k, (r2 || 0) + (ry || 0), rx, rz);
    /* q.g adds a ready-made shape. With no color it keeps its own colors. */
    q.g = (geo, color, sx, sy, sz, lx, ly, lz, r2, rx, rz) => b.g(geo, color, (sx || 1) * k, (sy || sx || 1) * k, (sz || sx || 1) * k, x + ((lx || 0) * co + (lz || 0) * si) * k, (ly || 0) * k, z + (-(lx || 0) * si + (lz || 0) * co) * k, (r2 || 0) + (ry || 0), rx || 0, rz || 0);
    return q;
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
  const FLOWERS = ["#FBF4E6", "#F4B8C6", "#F6D365", "#E9A6D8"];
  const PROP = {
    /* A round oak about 3 tall. o.far is a lighter shape for the woods. */
    tree(q, o) {
      const dark = o.dark ? ["#2A6236", "#78B255"] : ["#35743A", "#97CB5E"];
      if (o.far) { q.g(shape("faroak" + !!o.dark, () => K.blob([[0, 0, 0, 0.3], [0.24, -0.04, 0.05, 0.19], [-0.23, 0, 0.08, 0.2], [0.02, 0.02, -0.24, 0.18], [0.05, 0.2, 0.04, 0.17]], dark[0], dark[1], 12, 8)), null, 3, 3, 3, 0, 1.75, 0); q("post", C.woodD, 0.3, 1.1, 0.3, 0, 0.5, 0); return; }
      const n = o.dark ? 3 : o.kind || 1;
      q.g(shape("oak" + n + !!o.dark, () => K.oak(n, dark[0], dark[1]).geo()), null, 3, 3, 3, 0, 0, 0);
    },
    bush(q, o) { const n = o && o.kind || 4; q.g(shape("bush" + n, () => K.bush(n).geo()), null, 1.5, 1.45, 1.5, 0, 0, 0); },
    flower(q, o) { const f = K.POSIES[Math.max(0, FLOWERS.indexOf(o.color))]; q.g(shape("posy" + f[0], () => K.posy(f[0], f[1])), null, 1.5, 1.5, 1.5, 0, 0, 0); },
    grass(q) { q.g(shape("tuft", () => K.tuft()), null, 1.7, 1.6, 1.7, 0, 0, 0); },
    stone(q) { q.g(shape("rock", () => K.rock(3)), null, 0.3, 0.2, 0.24, 0, 0.08, 0); },
    /* A flat stepping stone */
    step(q) { q.g(shape("flag", () => slab([[-0.4, -0.12], [-0.22, 0.28], [0.16, 0.33], [0.42, 0.1], [0.34, -0.26], [-0.08, -0.34]], 0.12, 0.1, 0.035)), "#C9BFB0", 1, 1, 1, 0, 0.03, 0, 0, -Math.PI / 2); },
    /* The garden shed: painted boards on a stone base, a shingled roof, a braced door, a paned window with a flower box, a
       lantern, a stack of clay pots, and a rake and a shovel leaning on the side. It is about 2.6 wide and 2.5 tall. */
    shed(q) {
      q.g(made("shed", (b) => {
        const W = 2.3, D = 1.84, H = 1.55, rise = 0.74, TRIM = "#FFFDF5", WALL = ["#F6E7CB", "#EEDCBB", "#FAEED6"], RED = ["#CB6A4C", "#C05C40", "#D67A5C", "#B8563B"], r = V.rnd(6);
        for (let i = 0; i < 30; i++) { const t = i / 30 * (W + D) * 2, sd = t < W ? 0 : t < W + D ? 1 : t < 2 * W + D ? 2 : 3, v = [t - W / 2, t - W - D / 2, t - W - D - W / 2, t - 2 * W - D - D / 2][sd]; b.put(K.rbox(0.29, 0.2, 0.16, 0.06), K.times(K.rgb(["#B9AD9F", "#A89D93", "#C9BDAC"][i % 3]), 0.94 + r() * 0.12), [v, W / 2, -v, -W / 2][sd], 0.08, [D / 2, -v, -D / 2, v][sd], [0, Math.PI / 2, 0, Math.PI / 2][sd]); }
        b.box("#D9C6A2", W - 0.1, H - 0.1, D - 0.1, 0, H / 2 + 0.05, 0);
        const n = 8, m = 6;
        for (let i = 0; i < n; i++) [1, -1].forEach((sd) => b.box(WALL[(i + (sd > 0 ? 0 : 1)) % 3], W / n * 0.97, H - 0.08, 0.09, -W / 2 + (i + 0.5) * W / n, H / 2 + 0.1, sd * (D / 2 - 0.01), 0, 0, 0, 0.025));
        for (let i = 0; i < m; i++) [1, -1].forEach((sd) => { const z = -D / 2 + (i + 0.5) * D / m, up = rise * (1 - Math.abs(z) / (D / 2)); b.box(WALL[(i * 2) % 3], 0.09, H + up - 0.1, D / m * 0.97, sd * (W / 2 - 0.01), (H + up) / 2 + 0.08, z, 0, 0, 0, 0.025); });
        [-1, 1].forEach((x) => [-1, 1].forEach((z) => b.box(TRIM, 0.13, H, 0.13, x * (W / 2 + 0.01), H / 2 + 0.08, z * (D / 2 + 0.01), 0, 0, 0, 0.03)));
        /* roof */
        const over = 0.28, a = Math.atan2(rise, D / 2), len = Math.hypot(rise, D / 2) + over, rw = W + 0.44, ry = H + rise + 0.12;
        [1, -1].forEach((sd) => b.at(0, ry, 0, sd > 0 ? 0 : Math.PI, 1, () => {
          b.box("#8E4632", rw - 0.05, 0.06, len, 0, -Math.sin(a) * len / 2 - 0.02, Math.cos(a) * len / 2, 0, a, 0, 0.02);
          K.shingles(b, rw, len, a, 6, 9, RED, sd + 4, 0, 0.02, 0);
          [-1, 1].forEach((x) => b.box(TRIM, 0.09, 0.15, len + 0.02, x * rw / 2, -Math.sin(a) * len / 2, Math.cos(a) * len / 2, 0, a, 0, 0.03));
        }));
        for (let i = 0; i < 9; i++) b.put(K.rbox(rw / 9 * 1.12, 0.12, 0.2, 0.05), RED[i % 4], (i - 4) * rw / 9, ry + 0.05, 0);
        /* door */
        const zf = D / 2 + 0.04, dx = -0.46;
        b.box(TRIM, 0.86, 1.3, 0.06, dx, 0.74, zf, 0, 0, 0, 0.03);
        for (let i = 0; i < 4; i++) b.box(["#2F8F89", "#2A827D"][i % 2], 0.172, 1.18, 0.08, dx + (i - 1.5) * 0.176, 0.71, zf + 0.02, 0, 0, 0, 0.02);
        [0.32, 1.1].forEach((y) => b.box("#4FA9A1", 0.7, 0.11, 0.05, dx, y, zf + 0.075, 0, 0, 0, 0.02)); b.box("#4FA9A1", 0.1, 0.94, 0.045, dx, 0.71, zf + 0.07, 0, 0, 0.66, 0.02);
        b.put(ball(), "#F6C94A", dx + 0.27, 0.72, zf + 0.12, 0, 0, 0, 0.11); b.box("#C7BBAD", 1.0, 0.12, 0.36, dx, 0.06, zf + 0.2, 0, 0, 0, 0.04);
        /* window and flower box */
        const wx = 0.56, wy = 1.04;
        b.box(TRIM, 0.8, 0.7, 0.06, wx, wy, zf, 0, 0, 0, 0.03).box("#5B8DA6", 0.64, 0.54, 0.05, wx, wy, zf + 0.02, 0, 0, 0, 0.01).box("#B6E1EC", 0.24, 0.18, 0.05, wx - 0.17, wy + 0.13, zf + 0.026, 0, 0, 0, 0.01);
        b.box(TRIM, 0.05, 0.56, 0.05, wx, wy, zf + 0.045, 0, 0, 0, 0.012).box(TRIM, 0.66, 0.05, 0.05, wx, wy, zf + 0.045, 0, 0, 0, 0.012);
        b.box("#9A6540", 0.9, 0.2, 0.24, wx, 0.6, zf + 0.13, 0, 0, 0, 0.04);
        for (let i = 0; i < 6; i++) b.put(K.bit(), i % 2 ? "#5D9C48" : "#79B853", wx - 0.36 + i * 0.145, 0.71, zf + 0.12 + (i % 2) * 0.05, 0, 0, 0, 0.1, 0.08, 0.09);
        ["#F2647A", "#FBE6A2", "#F58FA6", "#FFF6E8", "#F2647A"].forEach((c, i) => b.put(K.bit(), c, wx - 0.33 + i * 0.165, 0.79 + (i % 2) * 0.03, zf + 0.17, 0, 0, 0, 0.065));
        /* lantern over the door */
        b.box("#4A4F57", 0.06, 0.06, 0.18, dx, 1.52, zf + 0.06, 0, 0, 0, 0.02).put(K.turn([[0, 0.09], [0.07, 0.08], [0.11, 0], [0.08, -0.02], [0.07, -0.13], [0, -0.14]], 10), "#4A4F57", dx, 1.5, zf + 0.17).put(ball(), "#FFE08A", dx, 1.41, zf + 0.17, 0, 0, 0, 0.13);
        /* rake and shovel on the right side, and clay pots by the corner */
        const pole = (x0, y0, z0, x1, y1, z1, c) => b.put(K.tube([[x0, y0, z0], [x1, y1, z1]], 0.03, 7), c);
        pole(W / 2 + 0.34, 0.1, 0.5, W / 2 + 0.1, 1.5, 0.42, "#C08A5A"); b.put(slab([[-0.13, 0.17], [-0.13, -0.06], [0, -0.2], [0.13, -0.06], [0.13, 0.17]], 0.05, 0.05, 0.015), "#9AA7AE", W / 2 + 0.35, 0.18, 0.5, Math.PI / 2, 0, 0.1);
        pole(W / 2 + 0.36, 0.05, 0.05, W / 2 + 0.1, 1.55, 0.1, "#CF9B66"); b.box("#D9604F", 0.05, 0.05, 0.46, W / 2 + 0.37, 0.08, 0.05, 0, 0, 0, 0.02); for (let i = 0; i < 6; i++) b.box("#D9604F", 0.03, 0.12, 0.03, W / 2 + 0.39, 0.04, -0.15 + i * 0.08, 0, 0, 0, 0.01);
      }), null, 1, 1, 1, 0, 0, 0);
    },
    /* A rain barrel with steel hoops, a tap, and water to the brim */
    barrel(q) {
      q.g(made("rain", (b) => { b.at(0, 0, 0, 0, 2.3, () => K.barrel(b)); b.put(rod(0.29, 0.03, 16), "#7EC3DE", 0, 0.9, 0).put(K.tube([[0, 0.24, 0.36], [0, 0.24, 0.5], [0, 0.17, 0.53]], 0.035, 7), C.steel2).box("#D9604F", 0.16, 0.04, 0.04, 0, 0.31, 0.45, 0, 0, 0, 0.015); }), null, 1, 1, 1, 0, 0, 0);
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
      q.g(made("cone", (b) => {
        b.box(C.orange, 0.5, 0.07, 0.5, 0, 0.035, 0, 0, 0, 0, 0.03);
        const at = (v) => { const y = 0.62 * (1 - v) + 0.06; return [0.045 + 0.13 * v, y]; };
        b.put(K.turn([[0, 0.69], [0.03, 0.69], ...[0.02, 0.2, 0.36, 0.38, 0.6, 0.62, 0.8, 0.98].map(at), [0.2, 0.06]], 16, (u, v) => { const k = Math.round(v * 10); return K.rgb(k === 4 || k === 5 || (k > 6 && k < 7) ? "#FFF6E8" : "#F4872E"); }), null);
      }), null, 1, 1, 1, 0, 0, 0);
    },
    /* A wheelbarrow full of soil: a tub that is wider at the top, one wheel with a hub, two legs, and grips on the handles */
    barrow(q) {
      q.g(made("barrow", (b) => {
        /* The tub is a box pulled wider toward the top, sloping most at the front */
        const wall = K.surf(28, 5, (u, v) => { const a = u * 6.2832, c = Math.cos(a), sn = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(sn), 5), -0.2), j = Math.round(v * 5), up = [1, 1.02, 1, 0.5, 0, 0][j], y = [0.74, 0.76, 0.72, 0.52, 0.34, 0.34][j], out = [0.93, 0.98, 1.02, 0.85, 0.66, 0][j]; return [c * k * (0.54 * out) + 0.12 * up * (c > 0 ? c : 0), y, -sn * k * 0.36 * out]; }, true);
        b.put(wall, C.teal);
        b.put(K.blob([[0, 0, 0, 0.3], [0.25, -0.05, 0.03, 0.22], [-0.24, -0.06, 0, 0.22]], "#6B4329", "#9C6B45", 16, 9, -0.05), null, 0.06, 0.72, 0, 0, 0, 0, 1.02, 0.62, 0.92);
        wheel(b, 0.22, 0.13, 0.78, 0.22, 0, "#E9DCC6");
        [0.24, -0.24].forEach((z) => {
          b.put(K.tube([[-1.06, 0.6, z * 1.15], [-0.4, 0.42, z], [0.3, 0.32, z * 0.7], [0.8, 0.23, z * 0.42]], 0.034, 7), "#B98048").put(K.tube([[-1.12, 0.615, z * 1.16], [-0.9, 0.56, z * 1.12]], 0.048, 8), "#3F444B");
          b.put(K.tube([[-0.3, 0.42, z], [-0.38, 0.03, z * 1.05], [-0.22, 0.02, z * 1.05]], 0.03, 7), C.steel2);
        });
      }), null, 1, 1, 1, 0, 0, 0);
    },
    /* A toolbox with a lid, latches, and a curved handle */
    toolbox(q) {
      q("box", C.terra, 0.74, 0.28, 0.38, 0, 0.14, 0); q("box", "#D9735A", 0.78, 0.13, 0.42, 0, 0.33, 0); q("box", C.terra2, 0.76, 0.03, 0.4, 0, 0.265, 0);
      [-0.22, 0.22].forEach((x) => q("box", "#F0BE4B", 0.09, 0.12, 0.04, x, 0.27, 0.205));
      q.g(shape("boxgrip", () => K.tube([[-0.2, 0.38, 0], [-0.19, 0.47, 0], [-0.1, 0.51, 0], [0.1, 0.51, 0], [0.19, 0.47, 0], [0.2, 0.38, 0]], 0.03, 7)), "#4A4F57", 1, 1, 1, 0, 0, 0);
    },
    bucket(q, o) {
      q.g(shape("pail", () => K.turn([[0.13, 0.33], [0.16, 0.345], [0.185, 0.37], [0.2, 0.355], [0.19, 0.335], [0.15, 0.03], [0.135, 0.005], [0, 0]], 16)), o.color || C.steel, 1, 1, 1, 0, 0, 0);
      q.g(rod(0.17, 0.03, 16), o.fill || "#DAD4C8", 1, 1, 1, 0, 0.31, 0);
      q.g(shape("bail", () => K.tube(Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [0.19 * Math.cos(a), 0.33 - Math.sin(a) * 0.13, 0.06 + Math.sin(a) * 0.13]; }), 0.012, 5)), C.steel2, 1, 1, 1, 0, 0, 0);
    },
    bags(q) {
      const sack = shape("sack", () => K.surf(20, 9, (u, v) => { const a = u * 6.2832, p = v * Math.PI, c = Math.cos(a), sn = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), 6) + Math.pow(Math.abs(sn), 6), -1 / 6), out = Math.pow(Math.sin(p), 0.55), pinch = 1 - 0.1 * Math.pow(Math.abs(c * k), 4); return [c * k * out * 0.37, Math.cos(p) * 0.115 * (1 - 0.35 * Math.pow(Math.abs(c * k * out), 3)), -sn * k * out * 0.24 * pinch]; }, true, (u, v, p) => K.blend(K.rgb("#C6BBA5"), K.rgb(Math.abs(p[0]) < 0.14 ? "#6DB3AC" : "#EFE6D3"), Math.abs(p[0]) < 0.14 ? 1 : 0.5 + p[1] * 4)));
      [[0, 0.115, 0, 0.03], [0.05, 0.32, 0.03, 0.22], [0.8, 0.115, 0.1, -0.5]].forEach(([x, y, z, a]) => q.g(sack, null, 1, 1, 1, x, y, z, a));
    },
    can(q) {
      q.g(made("can", (b) => {
        b.put(K.turn([[0, 0.36], [0.16, 0.36], [0.19, 0.42], [0.215, 0.42], [0.21, 0.38], [0.22, 0.12], [0.215, 0.02], [0.19, 0], [0, 0]], 18), C.teal).put(rod(0.17, 0.02, 14), "#8FD0E6", 0, 0.36, 0);
        b.put(K.tube([[0.16, 0.1, 0], [0.34, 0.2, 0], [0.46, 0.36, 0], [0.58, 0.5, 0]], (v) => 0.055 - v * 0.022, 8), C.teal2).put(K.turn([[0, 0.05], [0.1, 0.045], [0.09, 0], [0.03, -0.05]], 12), "#EDB84A", 0.6, 0.52, 0, 0, 0, -0.75);
        b.put(K.tube([[-0.19, 0.36, 0], [-0.36, 0.38, 0], [-0.4, 0.24, 0], [-0.3, 0.1, 0], [-0.2, 0.08, 0]], 0.028, 7), C.teal2).put(K.tube([[-0.16, 0.42, 0], [-0.06, 0.6, 0], [0.08, 0.6, 0], [0.17, 0.42, 0]], 0.026, 7), C.teal2);
      }), null, 1, 1, 1, 0, 0, 0);
    },
    tiles(q, o) { for (let i = 0; i < (o.n || 5); i++) q("box", i % 2 ? C.tileB : C.tileA, 0.52, 0.07, 0.52, (i % 3) * 0.015, 0.035 + i * 0.07, 0, i * 0.07); },
    /* A cardboard box of tiles with its flaps open and a tile standing in it */
    carton(q) {
      q("box", C.woodM, 0.7, 0.42, 0.56, 0, 0.21, 0); q("box", C.tileA, 0.3, 0.2, 0.02, 0, 0.24, 0.285); q("box", "#EBCB9A", 0.7, 0.05, 0.1, 0, 0.2, 0.286);
      q("box", C.woodL, 0.68, 0.03, 0.26, 0, 0.47, 0.38, 0, 0.7); q("box", C.woodL, 0.68, 0.03, 0.26, 0, 0.47, -0.38, 0, -0.7);
      q("box", C.tileB, 0.46, 0.4, 0.05, -0.05, 0.42, 0.05, 0.15, 0.12); q("box", C.tileA, 0.46, 0.4, 0.05, 0.04, 0.4, -0.08, 0.1, 0.1);
    },
    level(q) { q("box", "#EDB84A", 1.3, 0.09, 0.14, 0, 0.05, 0); [-0.42, 0, 0.42].forEach((x) => q("dot", "#CDEBD0", 0.14, 0.08, 0.1, x, 0.1, 0)); [-0.64, 0.64].forEach((x) => q("box", "#3F444B", 0.05, 0.1, 0.15, x, 0.05, 0)); },
    /* A leafy plant in a clay pot */
    pot(q) {
      q.g(made("pot", (b) => {
        b.put(K.turn([[0.18, 0.38], [0.25, 0.43], [0.3, 0.43], [0.31, 0.4], [0.3, 0.33], [0.26, 0.31], [0.19, 0.04], [0.17, 0.01], [0, 0]], 18), C.terra).put(rod(0.24, 0.03, 14), "#6B4329", 0, 0.37, 0).put(rod(0.3, 0.05, 18), C.terra2, 0, 0, 0);
        K.sprig(b, [[0.42, 9, 0.62, 0.34, 0.15], [0.5, 8, 0.6, 0.34, 0.55], [0.58, 7, 0.52, 0.3, 0.95], [0.66, 5, 0.42, 0.24, 1.25]], "#3A7A3C", "#8DC258", 7);
      }), null, 1.05, 1.05, 1.05, 0, 0, 0);
    },
    /* Steel I-beams on wood blocks, held with orange straps */
    beams(q) {
      [-0.6, 0.6].forEach((x) => q("box", C.woodDD, 0.14, 0.08, 0.78, x, 0.04, 0));
      const beam = (z, y, c) => { q("box", c, 1.9, 0.04, 0.2, 0, y + 0.02, z); q("box", c, 1.9, 0.13, 0.05, 0, y + 0.09, z); q("box", c, 1.9, 0.04, 0.2, 0, y + 0.16, z); };
      [-0.23, 0, 0.23].forEach((z) => beam(z, 0.08, C.steel)); [-0.115, 0.115].forEach((z) => beam(z, 0.26, C.steel2));
      [-0.6, 0.6].forEach((x) => { q("box", C.orange, 0.09, 0.4, 0.7, x, 0.26, 0); q("box", "#3F444B", 0.11, 0.07, 0.1, x, 0.47, 0.1); });
    },
    stakes(q) { [-0.5, 0.5].forEach((x) => { q.g(rod(0.045, 0.52, 9), C.woodL, 1, 1, 1, x, 0, 0); q("box", C.orange, 0.14, 0.13, 0.03, x + 0.08, 0.43, 0.02); }); q.g(shape("tape", () => K.tube([[-0.5, 0.42, 0], [0, 0.39, 0], [0.5, 0.42, 0]], 0.014, 5)), C.orange, 1, 1, 1, 0, 0, 0); },
    rug(q) { q("cyl", C.teal2, 1.5, 0.05, 1.0, 0, 0.022, 0); q("cyl", C.cream, 1.24, 0.055, 0.78, 0, 0.024, 0); q("cyl", C.teal2, 1.02, 0.06, 0.6, 0, 0.026, 0); },

    /* ----- Pieces added on 2026-12-16 ----- */
    /* A garden hose coiled on the grass, with a brass nozzle */
    hose(q) {
      q.g(made("hose", (b) => {
        const pts = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283 * 3.2, r = 0.42 - i * 0.0016; pts.push([Math.cos(a) * r, 0.05 + Math.floor(i / 19.5) * 0.075 + (i % 19.5) / 19.5 * 0.05, Math.sin(a) * r]); }
        b.put(K.tube(pts, 0.05, 7), "#4F9C55").put(K.tube([[0.41, 0.05, 0.02], [0.5, 0.05, -0.2], [0.72, 0.05, -0.28], [0.9, 0.05, -0.1], [1.05, 0.05, 0.1]], 0.05, 7), "#4F9C55").put(K.tube([[1.04, 0.05, 0.09], [1.14, 0.07, 0.24], [1.18, 0.07, 0.3]], (v) => 0.07 - v * 0.025, 9), "#F0BE4B");
      }), null, 1, 1, 1, -0.2, 0, 0);
    },
    /* A friendly scarecrow: a burlap head with a straw hat, a patched shirt on a cross pole, and straw at the cuffs */
    scarecrow(q) {
      q.g(made("crow", (b) => {
        b.put(rod(0.055, 1.4, 9), C.woodD).put(K.tube([[-0.66, 1.1, 0], [0.66, 1.1, 0]], 0.04, 7), C.woodD);
        b.put(K.turn([[0, 1.3], [0.12, 1.29], [0.22, 1.2], [0.25, 1.0], [0.27, 0.72], [0.24, 0.66], [0, 0.64]], 14), "#DE5F4E", 0, 0, 0, 0, 0, 0, 1, 1, 0.72);
        [-1, 1].forEach((k) => {
          b.put(K.tube([[k * 0.12, 1.17, 0], [k * 0.4, 1.12, 0], [k * 0.64, 1.08, 0]], (v) => 0.12 - v * 0.015, 9), "#DE5F4E");
          for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.put(K.tube([[k * 0.6, 1.08 + Math.cos(a) * 0.04, Math.sin(a) * 0.04], [k * 0.8, 1.06 + Math.cos(a) * 0.1, Math.sin(a) * 0.1]], (v) => 0.022 - v * 0.01, 5), i % 2 ? "#EDC867" : "#E0B34C"); }
        });
        b.box("#F6D365", 0.17, 0.17, 0.03, 0.12, 0.92, 0.18, 0, 0, 0.1, 0.01).put(K.turn([[0.262, 0.04], [0.29, 0.02], [0.262, -0.03]], 14), C.teal2, 0, 0.78, 0, 0, 0, 0, 1, 1, 0.74);
        for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; b.put(K.tube([[Math.cos(a) * 0.18, 0.7, Math.sin(a) * 0.13], [Math.cos(a) * 0.25, 0.54, Math.sin(a) * 0.18]], (v) => 0.03 - v * 0.012, 5), i % 2 ? "#EDC867" : "#E0B34C"); }
        b.put(K.sphere(16, 10), "#EBD5A8", 0, 1.5, 0, 0, 0, 0, 0.46, 0.44, 0.43);
        [-0.1, 0.1].forEach((x) => b.put(ball(), "#3A2A20", x, 1.53, 0.195, 0, 0, 0, 0.065, 0.075, 0.04)); b.put(K.turn([[0, 0.16], [0.02, 0.13], [0.045, 0]], 9), "#F08A34", 0, 1.48, 0.19, 0, Math.PI / 2 + 0.1);
        b.put(K.tube([[-0.09, 1.41, 0.19], [-0.045, 1.385, 0.2], [0.045, 1.385, 0.2], [0.09, 1.41, 0.19]], 0.011, 5), "#8A5E3C");
        b.put(K.turn([[0, 0.3], [0.14, 0.28], [0.2, 0.18], [0.225, 0.05], [0.34, 0.02], [0.47, -0.02], [0.46, -0.045], [0.2, -0.01], [0, 0]], 22, (u, v) => K.times(K.rgb("#EDC35A"), 0.92 + 0.14 * K.noise(u * 26, v * 5))), null, 0, 1.63, -0.01, 0, -0.1).put(K.turn([[0.2, 0.1], [0.235, 0.09], [0.24, 0.04], [0.21, 0.03]], 20), C.terra, 0, 1.63, -0.01, 0, -0.1);
      }), null, 1, 1, 1, 0, 0, 0);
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
  const SOFT = { tree: 1, bush: 1, flower: 1, grass: 1, pot: 1 };

  /* The ground, with a soft dark place under each thing that stands on it. Indoors the floor is made by planks(). */
  function land(st, shade, dirt) {
    if (dirt === false) { st.shadows(shade); return; }
    K.land(st, { rub: shade.map(([x, z, r]) => [x, z, r * 1.35, 0.55]), dirt, y: -0.02 });
  }

  /* Put scenery around the work area. keep is the ground to leave clear: { x0, x1, z0, z1 }.
     list rows are [kind, x, z, turn, size, radius, options]. Anything that would touch the work area is left out. */
  function dress(st, keep, list, sprinkle, claims, dirt) {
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
    land(st, shade, dirt);
    st.taken = taken;   // the surround below keeps clear of these
  }
  const keepOf = (f, side, back, front) => ({ x0: f.wx0 - side, x1: f.wx0 + f.W * f.c + side, z0: f.wz0 - back, z1: f.wz0 + f.H * f.c + front });
  const meadow = (seed, bushes) => (free, hard, soft, shade, taken) => {
    const r = V.rnd(seed);
    for (let i = 0; i < 130; i++) {
      const x = -11 + r() * 22, z = -9 + r() * 15, k = r();
      if (k < bushes) { if (!free(x, z, 0.75)) continue; const sz = 0.7 + r() * 0.5; PROP.bush(spot(soft, x, z, r() * 6, sz), { kind: 4 + (i % 3) }); taken.push([x, z, 0.6]); shade.push([x + 0.1, z + 0.08, sz * 0.55]); }
      else if (k < bushes + 0.1) { if (!free(x, z, 0.4)) continue; PROP.stone(spot(hard, x, z, r() * 6, 0.6 + r() * 0.6)); }
      else if (k > 0.72) { if (free(x, z, 0.2)) PROP.grass(spot(soft, x, z, r() * 6, 0.8 + r() * 0.5)); }
      else { if (!free(x, z, 0.25)) continue; PROP.flower(spot(soft, x, z, 0, 0.8 + r() * 0.35), { color: FLOWERS[Math.floor(r() * 4)] }); }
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
    noCast(st.hills({ seed }));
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
    st.scatter({ piece: posy, kind: "soft", z: front, n: low ? 54 : 40, size: [0.75, 1.1], gap: 0.55, seed: seed++ });
    st.scatter({ piece: posy, kind: "soft", z: wood, n: 50, size: [0.9, 1.4], gap: 0.55, seed: seed++ });
    st.shadows(shade);
  }
  /* Indoors: more of the workshop floor, with plants, cartons, and tile stacks, fading out in the distance */
  function indoors(st, seed) {
    const o = st.outside(), shade = [], front = [o.front + 0.6, o.near], behind = [o.back - 0.8, o.back - 30];
    const sow = (kind, opt, z, n, size, more) => st.scatter(Object.assign({ piece: piece(kind, opt), kind: SOFT[kind] ? "soft" : "hard", z, n, size, seed: seed++, shadeTo: shade }, more));
    st.air("#D9BE96", 34, 118);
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
    const c = document.createElement("canvas"), S = 512, B = S / 4;
    c.width = c.height = S;
    const g = c.getContext("2d"), r = V.rnd(17), TONE = ["#E3C9A4", "#DDC19A", "#E7CFAC", "#E0C59F", "#DABD94", "#E5CCA8"];
    for (let i = 0; i < 4; i++) {
      const cut = (i * 97 + 30) * 2 % S;
      [[cut - S, cut], [cut, cut + S]].forEach(([a, b], k) => {
        g.save(); g.beginPath(); g.rect(a, i * B, b - a, B); g.clip();
        g.fillStyle = TONE[(i * 2 + k * 0) % 6]; g.fillRect(a, i * B, b - a, B);
        /* the grain: long soft lines that wander a little */
        const q = V.rnd(31 + i);
        for (let n = 0; n < 16; n++) { const y = i * B + q() * B; g.strokeStyle = n % 3 ? "rgba(140,98,52," + (0.05 + q() * 0.08) + ")" : "rgba(255,232,190,.14)"; g.lineWidth = 1 + q() * 3; g.beginPath(); for (let x = a; x <= b; x += 32) g.lineTo(x, y + Math.sin((x - a) / S * 6.283 * (1 + n % 2) + n) * 5); g.stroke(); }
        g.restore();
      });
      g.fillStyle = "rgba(110,74,38,.5)"; g.fillRect(0, i * B, S, 3.5); g.fillRect(cut, i * B, 3.5, B);
      g.fillStyle = "rgba(255,236,200,.28)"; g.fillRect(0, i * B + 3.5, S, 2.5);
      g.fillStyle = "rgba(86,52,22,.5)"; [-12, 14].forEach((d) => [B * 0.25, B * 0.75].forEach((y) => { g.beginPath(); g.arc((cut + d + S) % S, i * B + y, 2.6, 0, 7); g.fill(); }));
    }
    const tex = st.keep(new T.CanvasTexture(c));
    tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(360 / 3.2, 360 / 3.2); tex.anisotropy = 8;
    if ("colorSpace" in tex) tex.colorSpace = T.SRGBColorSpace || tex.colorSpace;
    if (st.skin) tex.encoding = T.sRGBEncoding;
    const m = new T.Mesh(st.keep(new T.PlaneGeometry(360, 360)), st.skin ? K.mat(st, { plain: true, map: tex, key: "planks" }) : st.keep(new T.MeshLambertMaterial({ map: tex })));
    m.rotation.x = -Math.PI / 2; m.position.y = -0.02; m.renderOrder = -2;
    noCast(m);
    st.add(m);
  }

  /* The building site: packed dirt around the lot and under the machines, so the bright green lot stands out */
  function lotDirt(k) {
    const yard = K.patch(k.x0 - 0.9, k.z0 - 0.8, k.x1 + 0.9, k.z1 + 0.75, 0.9), left = K.path([[k.x0, -2.4], [-8.4, -1.4], [-11, -1.8]], 1.7), right = K.path([[k.x1, -1.6], [8, -1.9], [12.5, -4.4]], 1.9);
    return (x, z) => Math.max(yard(x, z), left(x, z) * 0.9, right(x, z) * 0.9);
  }
  /* The backyard has worn dirt around the bed's edge and from the shed to the garden */
  function yardDirt(f) {
    const w = f.W * f.c, d = f.H * f.c, bed = K.patch(f.wx0 - 0.42, f.wz0 - 0.42, f.wx0 + w + 0.42, f.wz0 + d + 0.42, 0.3), way = K.path([[-8.7, -1.9], [-8.1, -0.6], [-7.3, 0.7], [f.wx0, Math.min(1.6, f.wz0 + d * 0.7)]], 0.5);
    return (x, z) => Math.max(bed(x, z) * 0.62, way(x, z) * 0.5);
  }

  /* The backyard behind the fence job, and the building lot behind the house job */
  swap("grass", (st) => {
    const f = st.bicF;
    bic(st);
    if (!f) return none();
    look(st, st.job === "house" ? "lot" : "yard");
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
      [["engineer", [[-near, 0.5], [-6.7, 0.5], [-7.2, 0.9], [-7.9, 1.2]], 0.55], ["welder", [[near, 0.95], [6.4, 0.95], [6.9, 1.2], [7.6, 1.5]], 0.55]].concat(life ? cones.map(([x, z], i) => ["cone" + i, [[x, z]], 0.3]) : []), lotDirt(keep));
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
      ], yardDirt(f));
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
    look(st, "room");
    if (!st.skin) st.scene.background.set("#D8BC92");
    planks(st);
    const keep = keepOf(f, 1.9, 0.7, 0.9), life = V.bic && V.bic.life;
    dress(st, keep, [
      ["cabinets", -8.1, 0.5, 0.45, 1, 1.1], ["tiles", -7.3, -4.7, 0.2, 1, 0.45, { n: 6 }], ["tiles", -6.6, -5.1, 0.9, 1, 0.45, { n: 3 }], ["carton", -7.2, 2.7, 0.4, 1, 0.55],
      ["toolbox", -6.3, 4.1, 0.6, 1, 0.45], ["pot", -8.8, -5.0, 0, 1.2, 0.5],
      ["tilesaw", 7.8, -2.7, -0.5, 1, 0.85], ["mortar", 7.3, -0.4, 0.3, 1, 0.75], ["ladder", 8.7, -4.8, -0.4, 1, 0.6], ["carton", 7.7, 1.6, -0.3, 1, 0.55],
      ["level", 6.5, 2.7, 1.2, 1, 0.6], ["bucket", 8.8, 0.5, 0, 1, 0.3, { color: C.teal2 }], ["pot", 7.2, 4.6, 0, 1.0, 0.45],
      /* The next room, past the wall frame at the back */
      ["sawhorse", -5.6, -7.4, 0.2, 1, 0.8, { plank: true }], ["lumber", 5.5, -7.5, -0.1, 1, 1.1], ["tiles", 1.0, -7.3, 0.5, 1, 0.45, { n: 4 }], ["rug", -2.1, -7.6, 0.1, 1, 0.8], ["carton", 8.4, -7.4, 0.5, 1, 0.55]
    ], (free, hard, soft, shade, taken) => {
      /* The house around the room is being fixed up: wall frames at the back and both sides, with a doorway, a window, and some wallboard */
      PROP.studwall(spot(hard, 0, -6.1, 0, 1), { len: 19.4, door: [12.2, 13.5], sheet: [0.6, 5.6] });
      PROP.studwall(spot(hard, -9.7, -1.85, Math.PI / 2, 1), { len: 8.5, win: [4.7, 6.2], sheet: [0.4, 3.2] });
      PROP.studwall(spot(hard, 9.7, -1.85, -Math.PI / 2, 1), { len: 8.5, door: [5.0, 6.3], sheet: [0.4, 3.4] });
      for (let x = -9.5; x <= 9.5; x += 1) taken.push([x, -6.1, 0.5]);
      for (let z = -6; z <= 2.4; z += 1) taken.push([-9.7, z, 0.5], [9.7, z, 0.5]);
    }, [["light", [[-8.2, -2.6]], 1.25], ["designer", [[-Math.max(6.15, keep.x1 + 0.6), -1.0], [-6.9, -1.0], [-7.4, -0.9], [-6.9, 2.2]], 0.55]], false);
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
    /* a head of lettuce */
    (q) => q.g(made("lettuce", (b) => {
      /* One round leaf, cupped up at the edge, with a pale rib */
      const cup = K.surf(4, 4, (u, v) => { const t = u * 2 - 1, w = Math.pow(Math.sin(Math.min(1, v * 0.86 + 0.06) * Math.PI), 0.7) * 0.5, wave = Math.sin(u * 19) * 0.02 * v; return [v, 0.42 * v * v + 0.16 * t * t * v + wave, -t * w]; }, false, (u, v) => K.blend(K.blend(K.rgb("#69A848"), K.rgb("#A9D66B"), v), K.rgb("#DDF0AE"), Math.abs(u - 0.5) < 0.1 ? 0.5 : 0));
      const r = V.rnd(3);
      [[7, 0.44, 0.5, -0.12, 0.02], [6, 0.37, 0.46, 0.16, 0.04], [6, 0.28, 0.4, 0.42, 0.06]].forEach(([n, len, wide, tilt, y], j) => { for (let i = 0; i < n; i++) b.put(cup, null, 0, y, 0, (i + j * 0.5 + r() * 0.2) / n * 6.283, 0, tilt, len, len, wide); });
      b.put(ball(), "#C9E88C", 0, 0.17, 0, 0, 0, 0, 0.35, 0.3, 0.35);
    }), null, 1, 1, 1, 0, 0, 0),
    /* a tomato bush with ripe tomatoes */
    (q) => q.g(made("tomato", (b) => {
      b.put(K.blob([[0, 0, 0, 0.2], [0.17, -0.03, 0.05, 0.15], [-0.16, -0.02, 0.07, 0.16], [0.02, -0.02, -0.17, 0.15], [0.03, 0.13, 0.02, 0.14]], "#2F6B3A", "#74B552", 14, 9), null, 0, 0.24, 0);
      K.sprig(b, [[0.24, 7, 0.4, 0.22, 0.3], [0.38, 5, 0.3, 0.18, 0.8]], "#3F8340", "#86C25A", 6);
      [[0.08, 0.46, 0.13, 0.11], [-0.2, 0.32, 0.2, 0.1], [0.25, 0.28, 0.17, 0.1], [-0.08, 0.36, -0.24, 0.1], [0.27, 0.36, -0.12, 0.085]].forEach(([x, y, z, r]) => b.put(K.sphere(8, 6), "#E4483A", x, y, z, 0, 0, 0, r * 2, r * 1.85, r * 2));
    }), null, 1, 1, 1, 0, 0, 0),
    /* a young sunflower */
    (q) => q.g(made("sunny", (b) => {
      b.put(K.tube([[0, 0, 0], [0.02, 0.3, 0], [0, 0.52, 0.03]], 0.035, 7), "#5F9A44"); K.sprig(b, [[0.06, 5, 0.42, 0.32, 0.25], [0.24, 4, 0.36, 0.28, 0.45]], "#4F9242", "#9ACD5F", 9);
      b.at(0, 0.56, 0.05, 0, 1, () => { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; b.put(dot(), i % 2 ? "#FFC93C" : "#F8B62D", Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15, -a, 0, 0.12, 0.17, 0.05, 0.1); } b.put(ball(), "#8A5630", 0, 0.02, 0, 0, 0, 0, 0.19, 0.1, 0.19); });
    }), null, 1, 1, 1, 0, 0, 0)
  ];
  /* The garden bed: one sheet of crumbly soil with soft edges. With a grid, each square is a low mound. */
  const SOIL = 0.045;
  const soilMat = (st) => K.mat(st, { key: "bicsoil", rim: "0.1", wrap: "0.15", vertPars: "varying float vH;\n", vert: "vH = transformed.y;\n", fragPars: "varying float vH;\n",
    frag: "vec3 a = texture2D( ckNoise, vCk.xz * .5 ).rgb, b2 = texture2D( ckNoise, vCk.xz * 1.3 + .2 ).rgb; float up = smoothstep( .02, .13, vH ); diffuseColor.rgb = mix( vec3( .47, .31, .20 ), vec3( .66, .46, .30 ), up ) * ( .84 + .2 * a.g + .14 * b2.r );" });
  function soil(st, f, grid) {
    const c = f.c, w = f.W * c, d = f.H * c, pad = Math.min(0.2, c * 0.26), nu = Math.min(150, Math.round((w + pad * 2) / 0.11)), nv = Math.min(150, Math.round((d + pad * 2) / 0.11));
    const g = K.surf(nu, nv, (u, v) => {
      const x = -pad + u * (w + pad * 2), z = -pad + v * (d + pad * 2), edge = K.step(0, pad, Math.min(x + pad, w + pad - x, z + pad, d + pad - z));
      const inside = x > 0 && x < w && z > 0 && z < d, fx = (x / c) % 1, fz = (z / c) % 1, off = Math.min(fx, 1 - fx, fz, 1 - fz);
      const up = grid ? (inside ? K.step(0.05, 0.34, off) * Math.min(0.09, c * 0.09) : 0) : 0.03 * K.noise(x * 2.2, z * 2.2);
      return [f.wx0 + x, -0.03 + (SOIL + 0.03 + up + (K.noise(x * 5, z * 5) - 0.5) * (grid && off < 0.07 ? 0.006 : 0.03)) * edge, f.wz0 + z];
    });
    const m = noCast(K.add(st, g, soilMat(st), false, true)); m.renderOrder = 1.2;
    return m;
  }
  function bed(st, f, grid, lite) {
    if (!f.is3d) return (lite ? flat.gardenLite : flat.garden).call(A, f, grid);
    const c = f.c;
    soil(st, f, grid);
    /* The grid lines lie in the furrows between the mounds. No shadow falls on them. */
    if (grid) plain(gridPatch(st, f, 0.05, SOIL + 0.012, 1.5, (g, ppu, mp, w, d) => { lines(g, f, ppu, mp, "rgba(255,248,225,.8)", Math.max(2, ppu * c * 0.035)); }).mesh);
    /* Big gardens get fewer, larger plants, the same way the flat picture does */
    const k = lite && f.W * f.H > 96 ? Math.ceil(Math.sqrt((f.W * f.H) / 96)) : 1;
    const nw = Math.floor(f.W / k), nh = Math.floor(f.H / k), cs = c * k;
    const ox = f.wx0 + (f.W * c - nw * cs) / 2, oz = f.wz0 + (f.H * c - nh * cs) / 2;
    const b = V.Builder(), r = V.rnd(f.W * 7 + f.H);
    for (let i = 0; i < nw; i++) for (let j = 0; j < nh; j++) PLANT[(i + j) % 3](spot(b, ox + (i + 0.5) * cs, oz + (j + 0.5) * cs, r() * 6.3, Math.min(cs, 2.2) * (0.86 + r() * 0.14)));
    st.mesh(b, "soft").position.y = SOIL - 0.005;
    return none();
  }
  swap("garden", (st, f, grid) => bed(st, f, grid, false));
  swap("gardenLite", (st, f) => bed(st, f, false, true));

  /* One fence piece, one grid square long: a post at each end, two rails, and three pickets */
  const picket = () => shape("picket", () => slab([[-0.077, 0.05], [-0.077, 0.5], [0, 0.6], [0.077, 0.5], [0.077, 0.05]], 0.022, 0.055, 0.016));
  const post = () => shape("fencepost", () => K.turn([[0, 0.76], [0.05, 0.75], [0.085, 0.71], [0.09, 0.67], [0.072, 0.645], [0.085, 0.62], [0.088, 0.05], [0.095, 0], [0, 0]], 12));
  function pieceParts(b) {
    [-0.5, 0.5].forEach((x) => b.g(post(), C.woodD, 1, 1, 1, x, 0, 0, 0, 0, 0));
    b.p("box", C.woodL, 1.0, 0.085, 0.07, 0, 0.44, 0).p("box", C.woodL, 1.0, 0.085, 0.07, 0, 0.2, 0);
    [-0.26, 0, 0.26].forEach((x, i) => b.g(picket(), WOODS[i], 1, 1, 1, x, 0, 0.055, 0, 0, 0));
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
        bld.g(post(), C.woodD, k, k, k, px, 0, pz, 0, 0, 0);
        bld.p("box", C.woodL, len, 0.085 * k, 0.07 * k, (px + qx) / 2, 0.46 * k, (pz + qz) / 2, -turn).p("box", C.woodL, len, 0.085 * k, 0.07 * k, (px + qx) / 2, 0.22 * k, (pz + qz) / 2, -turn);
        if (step === 1 && c >= 0.8) [0.24, 0.5, 0.76].forEach((t, n2) => bld.g(picket(), WOODS[(i + n2) % 4], k, k, k, px + (qx - px) * t, 0, pz + (qz - pz) * t, -turn, 0, 0));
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
    plain(gridPatch(st, f, 0.06, 0.012, -1, (g, ppu, mp, pw, pd) => {
      g.fillStyle = "#C9C0B0"; g.fillRect(0, 0, pw + mp * 2, pd + mp * 2);
      g.fillStyle = "#E3DCCE"; g.fillRect(mp, mp, pw, pd);
      speckle(g, mp, mp, pw, pd, Math.min(500, Math.round(pw * pd / 160)), 9, "rgba(255,255,255,.22)", "rgba(90,80,60,.07)");
    }).mesh);
    /* Walls at the back and sides, open at the front so the whole floor shows */
    const b = V.Builder();
    /* Smooth plaster, with a wood cap and a baseboard on both sides */
    const wall = (ax, az, bx, bz) => {
      const len = Math.hypot(bx - ax, bz - az), side = az !== bz, mx = (ax + bx) / 2, mz = (az + bz) / 2, bar = (c1, l, h, th, y) => b.p("box", c1, side ? th : l, h, side ? l : th, mx, y, mz);
      bar("#F5EAD3", len, hW, t, hW / 2); bar("#FFFDF5", len, 0.17, t * 1.26, 0.085); bar("#D98A5C", len + 0.02, 0.1, t * 1.24, hW + 0.05); bar("#FFFDF5", len, 0.07, t * 1.12, hW - 0.04);
    };
    wall(x0 - t, z0 - t / 2, x0 + w + t, z0 - t / 2);
    /* A deep room has a doorway at the back of its right wall, with the door standing open */
    const door = d > 3.7 ? 1.12 : 0;
    wall(x0 - t / 2, z0, x0 - t / 2, z0 + d); wall(x0 + w + t / 2, z0 + door, x0 + w + t / 2, z0 + d);
    if (door) PROP.doorway(spot(b, x0 + w + t / 2, z0 + 0.5, 0, 1), {});
    /* A window and a wood sill on the back wall when there is room */
    if (w > 3.4) {
      const mx = x0 + w / 2, WHITE = "#FFFDF5", y = hW * 0.56;
      b.p("box", WHITE, 1.86, 0.82, 0.12, mx, y, z0 - 0.02).p("box", "#8CCBE4", 1.68, 0.64, 0.12, mx, y, z0 - 0.005).p("box", "#C9ECF5", 0.5, 0.3, 0.12, mx - 0.5, y + 0.12, z0);
      [-0.28, 0.28].forEach((q) => b.p("box", WHITE, 0.05, 0.66, 0.06, mx + q, y, z0 + 0.06)); b.p("box", WHITE, 1.7, 0.05, 0.06, mx, y, z0 + 0.06).p("box", C.woodL, 2.04, 0.08, 0.24, mx, y - 0.42, z0 + 0.07);
    }
    [[x0 - t / 2, z0 + d], [x0 + w + t / 2, z0 + d]].forEach(([x, z]) => b.p("box", "#FFFDF5", t * 1.35, hW * 1.06, t * 1.35, x, hW * 0.53, z).p("box", "#D98A5C", t * 1.6, 0.13, t * 1.6, x, hW * 1.09, z));
    st.mesh(b, "hard");
    st.shadows([[x0 - t / 2, z0 + d + 0.1, 0.34], [x0 + w + t / 2, z0 + d + 0.1, 0.34]]);
    return none();
  });

  /* Grid lines painted on the floor */
  swap("gridLines", (st, f, color, wpx) => {
    if (!f.is3d) return flat.gridLines.call(A, f, color, wpx);
    plain(gridPatch(st, f, 0, 0.02, -0.6, (g, ppu, mp) => lines(g, f, ppu, mp, color, Math.max(1.5, ppu * f.c * 0.02 * (wpx || 1.5)))).mesh);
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
    const c = f.c, x0 = f.wx0 + i0 * c, w = (f.W - i0) * c, d = f.H * c, zc = f.wz0 + d / 2, B = bic(st);
    /* One soft sheet with folds that wander, so nothing on it can be counted. Its hem lies on the floor. */
    const over = Math.min(0.1, c * 0.12), nu = Math.min(90, Math.max(24, Math.round(w / 0.1))), nv = Math.min(60, Math.max(20, Math.round(d / 0.1)));
    const g = K.surf(nu, nv, (u, v) => {
      const e = Math.min(u, 1 - u) * w, h = Math.min(v, 1 - v) * d, hem = K.step(0, 0.2, Math.min(e, h));
      const x = u * (w + over) - over * 0.5, z = (v - 0.5) * (d + over * 0.6), wx = K.noise(x * 0.8 + 3, z * 0.8) * 3, fold = Math.pow(1 - Math.abs(K.noise(x * 0.9 + wx, z * 1.3 + wx * 0.7) * 2 - 1), 3);
      return [x0 + x + (K.noise(z * 2.3, 7) - 0.5) * 0.08 * (1 - hem), 0.03 + hem * (0.08 + fold * 0.24 + K.noise(x * 2.4, z * 2.4) * 0.05), zc + z];
    }, false, (u, v, p) => K.blend(K.rgb("#C9BEAC"), K.rgb("#F4EEE2"), K.clamp((p[1] - 0.07) * 4.5, 0, 1)));
    /* The cloth stirs a little, as if in a draft (the engine's wind moves the top of it, not the edge on the floor) */
    K.add(st, g, B.cloth || (B.cloth = K.mat(st, { sway: 0.03, key: "cloth", wrap: "0.35", side: T.DoubleSide })));
    const [cx, cy] = st.project(x0 + w / 2, 0.25, zc);
    return s("g", {}, s("text", { x: cx, y: cy + 22, "text-anchor": "middle", "font-size": 64, "font-weight": 900, fill: "rgba(31,42,68,.4)" }, "?"));
  });

  /* ---------- Tiny House ---------- */
  swap("lot", (st, f) => {
    if (!f.is3d) return flat.lot.call(A, f);
    plain(gridPatch(st, f, 0.12, 0.012, 1.5, (g, ppu, mp, w, d) => {
      /* f.cut is [columns, rows] missing from the back right corner, for Crew Boss's L-shaped jobs. Nothing is painted there. */
      if (f.cut) { const x = mp + w - f.cut[0] * f.c * ppu, y = mp + f.cut[1] * f.c * ppu; g.beginPath(); g.moveTo(0, 0); g.lineTo(x + mp, 0); g.lineTo(x + mp, y - mp); g.lineTo(w + mp * 2, y - mp); g.lineTo(w + mp * 2, d + mp * 2); g.lineTo(0, d + mp * 2); g.closePath(); g.clip(); }
      rrect(g, 0, 0, w + mp * 2, d + mp * 2, mp * 1.6); g.fillStyle = "#6FA04E"; g.fill();
      rrect(g, mp * 0.5, mp * 0.5, w + mp, d + mp, mp); g.fillStyle = "#A9D07C"; g.fill();
      speckle(g, mp, mp, w, d, Math.min(500, Math.round(w * d / 220)), 13, "rgba(255,255,255,.12)", "rgba(60,110,40,.1)");
      lines(g, f, ppu, mp, "rgba(255,255,255,.78)", Math.max(1.5, ppu * f.c * 0.03));
    }).mesh);
    return none();
  });

  const braceParts = (b) => b.p("box", C.steel, 0.6, 0.2, 0.6, 0, 0.1, 0).p("box", C.orange, 0.66, 0.09, 0.13, 0, 0.2, 0, Math.PI / 4).p("box", C.orange, 0.66, 0.09, 0.13, 0, 0.2, 0, -Math.PI / 4);
  /* The house's floor, walls, and corner posts, centered on the middle of the house. L and W are in feet, c is the size of one foot. */
  const BLOCK = ["#E8D3A8", "#FBF1DD"], CAP = ["#C99A6A", "#DDB07A"];   // the blocks take turns, so each foot of wall can be counted
  function houseParts(b, L, W, c) {
    const w = L * c, d = W * c, hW = 0.78 * c, t = 0.26 * c, x0 = -w / 2, z0 = -d / 2;
    for (let j = 0; j < W * 2; j++) for (let i = 0; i < L; i++) b.p("box", (i + j) % 2 ? "#E4BE8C" : "#D9AE78", c * 1.0, 0.07, c * 0.49, x0 + (i + 0.5) * c, 0.03, z0 + (j + 0.5) * c / 2);
    for (let i = 0; i < L; i++) [z0, z0 + d].forEach((z) => b.p("box", BLOCK[i % 2], c * 0.99, hW, t, x0 + (i + 0.5) * c, hW / 2, z).p("box", CAP[i % 2], c * 1.02, 0.1 * c, t * 1.12, x0 + (i + 0.5) * c, hW + 0.02 * c, z));
    for (let j = 0; j < W; j++) [x0, x0 + w].forEach((x) => b.p("box", BLOCK[(j + 1) % 2], t, hW, c * 0.99, x, hW / 2, z0 + (j + 0.5) * c).p("box", CAP[j % 2], t * 1.12, 0.1 * c, c * 1.02, x, hW + 0.02 * c, z0 + (j + 0.5) * c));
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
    /* For Crew Boss (crew-scene.js): the light, the ground, and marks for things that make no shadow */
    look, land, noCast, plain,
    prop: (b, kind, o) => { PROP[kind](spot(b, 0, 0, 0, 1), o || {}); return b; },
    plant: (b, n, x) => { PLANT[n](spot(b, x || 0, 0, 0, 1)); return b; },
    drum: drumParts, chimney: chimneyAt, piece: pieceParts, tile: (b, alt) => tileParts(alt)(b), brace: braceParts, house: houseParts,
    roof: (b, L, W, c) => roofParts(b, L * c, W * c, 0.78 * c, c, 0.26 * c),
    /* For the title picture and icons (tools/kk-pics.html): the colors, and a builder that places whatever a maker adds at
       (x, z), turned ry and sized k. Example: V.bic.house(V.bic.at(b, 4, -2, 0, 3), 4, 3, 1). */
    C, PROP, PLANT,
    at: (b, x, z, ry, k) => { const q = spot(b, x, z, ry, k), g = function () { q.g.apply(null, arguments); return w; }, w = { p() { q.apply(null, arguments); return w; }, g }; w.p.g = g; return w; },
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
