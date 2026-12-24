/* Crew Boss in 3D: the clay building lot, backyards, and street behind the mini game (js/crew.js). It uses the same stage
   engine, grid, light, and clay pieces as the three jobs (../shared/vg3d.js, scenes-bic.js), and the
   shared KayKit people (../shared/kk/, ../shared/mini-more.js).

   KIT.crewScene(stageEl) returns null when 3D is not available, and js/crew.js then draws everything flat.
   Otherwise it returns:
     begin(job, street)   clear the scene and build the site, the backyards with the finished jobs, and (with a job) its lot.
                          Returns the job's grid (the same kind of grid the main jobs use), or null with no job
     place(spot)          put one piece on the lot
     people(o)            the player, the customer, and a career helper: { player, customer, helper, gift }
     build(spots, done)   the player walks to the spots and builds them; the pieces appear then
     walk(spot), cheer()  the player walks to a spot; everyone cheers
     spots()              where the helper and the customer are on the picture
     portrait(entry, small), stats(), destroy()

   The neighbors' houses behind the lot face the next street over, so their backyards meet the back fence. The road runs
   in front of the lot. A finished job goes in the next backyard. Between jobs, the company's truck and work yard stand in
   the middle. A job's lot takes their place.

   Budget (docs/ENGINEERING.md section 4): about 45 draw calls. Every kind of piece is one instanced batch, the
   street is one mesh, and at most 3 people have skeletons. */
(function () {
  const V = KIT.vg3d, T = window.THREE, A = KIT.art, K = V && V.clay;
  const B = V && V.bic, C = B && B.C;      // Build-It Crew's clay makers and colors (scenes-bic.js)
  /* ---------- The pieces a job is built from, each one grid square long ---------- */
  const PIECE = {
    wood_edge: (b) => B.piece(b),
    steel_edge: (b) => { [-0.5, 0.5].forEach((x) => b.p("cyl", C.steel2, 0.13, 0.7, 0.13, x, 0.35, 0).p("ball", "#5E6A72", 0.18, 0.16, 0.18, x, 0.74, 0)); b.p("box", C.steel, 1.0, 0.07, 0.07, 0, 0.62, 0).p("box", C.steel, 1.0, 0.06, 0.06, 0, 0.3, 0); [-0.25, 0, 0.25].forEach((x) => b.p("post", C.steel, 0.05, 0.34, 0.05, x, 0.46, 0)); return b; },
    wall_edge: (b) => b.p("box", C.cream, 1.02, 0.78, 0.26, 0, 0.39, 0).p("box", C.woodM, 1.02, 0.1, 0.29, 0, 0.8, 0),
    tile_cell: (b) => B.tile(b, false),
    tile2_cell: (b) => B.tile(b, true),
    wood_cell: (b) => b.p("box", C.woodL, 0.96, 0.1, 0.46, 0, 0.05, -0.24).p("box", C.woodM, 0.96, 0.1, 0.46, 0, 0.05, 0.24),
    brace: (b) => B.brace(b)
  };
  /* ---------- Every finished job, as a small model for a neighbor's backyard ---------- */
  function model(b, kind, x, z, k) {
    const at = (dx, dz, ry, kk) => B.at(b, x + dx * k, z + dz * k, ry || 0, k * (kk || 1));
    const W = 4, H = 3, ring = (fn, open) => {
      for (let i = 0; i < W; i++) { fn(at(i + 0.5 - W / 2, -H / 2, 0)); if (!open) fn(at(i + 0.5 - W / 2, H / 2, 0)); }
      for (let j = 0; j < H; j++) { fn(at(-W / 2, j + 0.5 - H / 2, Math.PI / 2)); fn(at(W / 2, j + 0.5 - H / 2, Math.PI / 2)); }
    };
    b.p("box", "#9CCB6C", (W + 1.4) * k, 0.06, (H + 1.4) * k, x, 0.0, z);
    if (kind === "fence") { b.p("box", C.soil, (W - 0.5) * k, 0.1, (H - 0.5) * k, x, 0.04, z); [[-1, -0.6], [0.2, 0.3], [1.1, -0.4], [-0.5, 0.7]].forEach(([dx, dz], n) => B.plant(at(dx, dz, 0, 1.3), n % 3)); ring((q) => PIECE.wood_edge(q)); }
    else if (kind === "rail") { b.p("box", C.woodM, W * k, 0.24, H * k, x, 0.1, z); ring((q) => PIECE.steel_edge(q), true); }
    else if (kind === "shed") { B.house(at(0, 0, 0), W - 1, H - 1, 1); B.roof(at(0, 0, 0), W - 1, H - 1, 1); }
    else for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) {
      if (kind === "lpatio" && i >= W - 2 && j === 0) continue;
      (kind === "deck" ? PIECE.wood_cell : (i + j) % 2 ? PIECE.tile2_cell : PIECE.tile_cell)(at(i + 0.5 - W / 2, j + 0.5 - H / 2, 0));
    }
  }
  /* A neighbor's house, about 3.4 wide and 2.8 tall. We see its back, because it faces the next street
     over. It is the same scale as the people, the pickup, and the workshop (Chris, 2026-12-22). n picks its colors and which side the door is on. */
  const WALLS = ["#FBE8C6", "#BFE0E6", "#F8CFBB", "#DDE8B6", "#FBDD94", "#E6D3EC", "#FFF3E0"];
  const ROOFS = [["#CB5B45", "#B94C39", "#D96F56"], ["#5E8FA8", "#527F97", "#6D9FB8"], ["#A66B43", "#955D38", "#B87B50"], ["#5B9A8B", "#4F897B", "#6BAA9B"]];
  function cottage(b, n) {
    const W = 3.3, D = 2.1, H = 1.75, rise = 0.95, TRIM = "#FFFDF5", wall = WALLS[n % 7], lite = K.blend(K.rgb(wall), [1, 1, 1], 0.35), roof = ROOFS[(n * 3 + 1) % 4], glass = "#6FA6BE", shine = "#B6E1EC";
    const a = Math.atan2(rise, D / 2), len = Math.hypot(rise, D / 2) + 0.3, ry = H + rise + 0.12, zf = D / 2, dx = n % 2 ? 0.75 : -0.75, wx = -dx;
    /* stone base, board walls, gables, and corner boards */
    b.box("#BDB1A2", W + 0.14, 0.2, D + 0.14, 0, 0.1, 0, 0, 0, 0, 0.05);
    for (let i = 0; i < 8; i++) b.box(i % 2 ? wall : lite, W, H / 8 * 1.06, D, 0, 0.16 + (i + 0.5) * (H - 0.1) / 8, 0, 0, 0, 0, 0.03);
    for (let i = 0; i < 5; i++) b.box(i % 2 ? wall : lite, W - 0.04, rise / 5 * 1.08, D * (1 - (i + 0.55) / 5), 0, H + 0.05 + (i + 0.5) * rise / 5, 0, 0, 0, 0, 0.03);
    [-1, 1].forEach((x) => [-1, 1].forEach((z) => b.box(TRIM, 0.13, H, 0.13, x * W / 2, H / 2 + 0.1, z * D / 2, 0, 0, 0, 0.03)));
    /* roof and chimney */
    [1, -1].forEach((sd) => b.at(0, ry, 0, sd > 0 ? 0 : Math.PI, 1, () => {
      b.box(roof[1], W + 0.4, 0.08, len, 0, -Math.sin(a) * len / 2 - 0.03, Math.cos(a) * len / 2, 0, a, 0, 0.03);
      if (sd > 0) { K.shingles(b, W + 0.46, len, a, 6, 11, roof, n + 3, 0, 0.02, 0); [-1, 1].forEach((x) => b.box(TRIM, 0.09, 0.14, len, x * (W / 2 + 0.23), -Math.sin(a) * len / 2, Math.cos(a) * len / 2, 0, a, 0, 0.03)); }
    }));
    b.box(roof[1], W + 0.5, 0.14, 0.2, 0, ry + 0.05, 0, 0, 0, 0, 0.05).box("#C99A80", 0.42, 0.8, 0.42, wx * 1.2, ry + 0.05, -0.3, 0, 0, 0, 0.05).box("#7A5B4A", 0.52, 0.12, 0.52, wx * 1.2, ry + 0.46, -0.3, 0, 0, 0, 0.04);
    /* glass doors as tall as a person needs, onto a small deck with a step */
    const gx = dx * 0.8, kx = wx * 1.1, BOARD = ["#BD834D", "#C98F58"], POSY = ["#F2647A", "#FBE6A2", "#FFF6E8", "#F58FA6"];
    b.box(TRIM, 1.32, 1.42, 0.08, gx, 0.92, zf, 0, 0, 0, 0.03);
    [-1, 1].forEach((k) => b.box(glass, 0.54, 1.22, 0.09, gx + k * 0.3, 0.9, zf + 0.02, 0, 0, 0, 0.02).box(shine, 0.16, 0.5, 0.09, gx + k * 0.3 - 0.12, 1.16, zf + 0.028, 0, 0, 0, 0.01).box("#F6C94A", 0.05, 0.2, 0.05, gx + k * 0.08, 0.85, zf + 0.08, 0, 0, 0, 0.02));
    for (let i = 0; i < 6; i++) b.box(BOARD[i % 2], 1.7, 0.2, 0.15, gx, 0.1, zf + 0.12 + i * 0.155, 0, 0, 0, 0.03);
    b.box("#B0784A", 0.9, 0.1, 0.24, gx, 0.05, zf + 1.1, 0, 0, 0, 0.03);
    /* a plain kitchen window, with pots of flowers on the ground under it */
    b.box(TRIM, 0.8, 0.62, 0.08, kx, 1.24, zf, 0, 0, 0, 0.03).box(glass, 0.66, 0.48, 0.09, kx, 1.24, zf + 0.01, 0, 0, 0, 0.02).box(shine, 0.22, 0.16, 0.09, kx - 0.14, 1.34, zf + 0.018, 0, 0, 0, 0.01).box(TRIM, 0.05, 0.5, 0.05, kx, 1.24, zf + 0.06, 0, 0, 0, 0.01);
    [-0.3, 0.05, 0.4].forEach((x, i) => b.box("#C9744C", 0.22, 0.24, 0.22, kx + x, 0.12, zf + 0.3, 0, 0, 0, 0.05).put(K.bit(), i % 2 ? "#5D9C48" : "#79B853", kx + x, 0.33, zf + 0.3, 0, 0, 0, 0.17, 0.15, 0.17)
      .put(K.bit(), POSY[(i + n) % 4], kx + x + 0.05, 0.44, zf + 0.38, 0, 0, 0, 0.075).put(K.bit(), POSY[(i + n) % 4], kx + x - 0.07, 0.4, zf + 0.42, 0, 0, 0, 0.06));
    return b;
  }
  /* The reference viewer builds its Crew Boss props from these */
  KIT.crewRef = { PIECE, model, cottage };

  KIT.crewScene = function (stageEl) {
    if (!V || !T || !V.makeStage || !V.bic || /[?&]flat=1/.test(location.search)) return null;
    let st = null;
    try { st = V.makeStage({ stage: stageEl }); } catch (e) { return null; }
    st.job = "crew";
    V.stage = st;                       // the grid maker in scenes-bic.js lays its grid on this stage
    const CAM = { pos: [0, 19.6, 17.1], look: [0, 0, 0.1], fov: 22, sky: "#8DB56B" };
    const M4 = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), P3 = new T.Vector3(), S3 = new T.Vector3();
    /* While a job is open the camera moves in, so its lot fills more of the picture, and the people stand closer (Chris, 2026-12-24) */
    const NEAR = Object.assign({}, CAM, { look: [0, 0, 0.35], fov: 17.2 }), NEAR_BOX = { x: 140, y: 120, w: 520, h: 360 };
    const SPOT = { wide: { player: [-5.4, 3.0], customer: [5.3, 1.5], helper: [4.9, 4.3] }, near: { player: [-4.5, 4.3], customer: [4.75, 0.35], helper: [4.45, 4.55] } };
    let PL = SPOT.wide;
    let f = null, pools = {}, ppl = null, who = {}, wallTop = 0;

    function pool(name, cap) {
      if (!pools[name]) {
        const im = new T.InstancedMesh(st.keep(PIECE[name](V.Builder()).geo()), st.mats.hard, Math.max(1, cap));
        im.count = 0; im.frustumCulled = false;
        st.add(im);
        pools[name] = im;
      }
      return pools[name];
    }
    const put = (im, x, y, z, ry, k) => { if (im.count >= im.instanceMatrix.count) return; im.setMatrixAt(im.count++, M4.compose(P3.set(x, y, z), Q.setFromAxisAngle(UP, ry || 0), S3.set(k, k, k))); im.instanceMatrix.needsUpdate = true; };

    /* ---------- Behind the lot: the backs of the neighbors' houses, and their backyards with the finished jobs. In front: the sidewalk and road. ----------
       Homes behind a lot face the next street over, so we see decks and backyards past a back fence (Chris, 2026-12-22).
       Everything is the same scale as the lot, the pickup, and the people. There is a spot for each of the last seven
       jobs. The newest four come first, because the buttons cover the right end of the row. */
    const Z = { house: -6.75, yard: -4.1, walk: 4.98, road: 7.05, gate: [-5.9, -3.5], fence: -2.5 }, LOW = -2.05, STEP = 2.36, FIRST = -5.75;
    const PINKS = ["#FBF4E6", "#F4B8C6", "#F6D365", "#E9A6D8"];
    /* A fence of rounded boards on two rails, from one point to another */
    const FENCE = ["#D9A870", "#CC9A62", "#B98650"], TALL = 0.66;
    function fence(b, x0, z0, x1, z1) {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 0.2), ry = -Math.atan2(z1 - z0, x1 - x0), side = Math.abs(ry) > 0.1;
      for (let i = 0; i <= n; i++) b.box(FENCE[i % 2], 0.17, TALL + (i % 2 ? 0 : 0.03), 0.06, x0 + (x1 - x0) * i / n, TALL / 2, z0 + (z1 - z0) * i / n, ry, 0, 0, 0.03);
      [0.28, 0.75].forEach((h) => b.box(FENCE[2], len, 0.08, 0.05, (x0 + x1) / 2 - (side ? 0.05 : 0), TALL * h, (z0 + z1) / 2 - (side ? 0 : 0.05), ry, 0, 0, 0.02));
    }
    /* What is in a backyard spot until a finished job goes there: a clothesline, a picnic table, a tree, or a sandbox */
    function backyard(b, green, x, c, shade) {
      const z = Z.yard + 0.35, WOOD = "#C98F58";
      if (c % 4 === 0) {
        [-0.85, 0.85].forEach((q) => b.box("#F3EBDD", 0.08, 1.15, 0.08, x + q, 0.57, z, 0, 0, 0, 0.03).box("#F3EBDD", 0.08, 0.08, 0.4, x + q, 1.1, z, 0, 0, 0, 0.03));
        b.box("#FFFFFF", 1.7, 0.025, 0.025, x, 1.12, z, 0, 0, 0, 0.01);
        ["#F2A0AE", "#8CC7D6", "#FBE6A2", "#FFFDF5"].forEach((q, i) => b.box(q, 0.32, 0.5 - (i % 2) * 0.1, 0.03, x - 0.57 + i * 0.38, 0.87 + (i % 2) * 0.05, z, 0.06, 0, 0, 0.012));
      } else if (c % 4 === 1) {
        b.box(WOOD, 1.2, 0.08, 0.55, x, 0.55, z, 0.1, 0, 0, 0.03).box("#E9574A", 0.3, 0.12, 0.3, x + 0.15, 0.64, z, 0.3, 0, 0, 0.05).box("#FFFDF5", 0.22, 0.05, 0.22, x - 0.3, 0.61, z + 0.05, 0.2, 0, 0, 0.02);
        [-0.5, 0.5].forEach((q) => b.box("#B87B48", 1.2, 0.07, 0.22, x + q * 0.1, 0.32, z + q, 0.1, 0, 0, 0.03)); [-0.4, 0.4].forEach((q) => b.box("#A06A3E", 0.1, 0.3, 1.1, x + q, 0.17, z - q * 0.1, 0.1, 0, 0, 0.03).box("#A06A3E", 0.1, 0.5, 0.3, x + q, 0.27, z - q * 0.1, 0.1, 0, 0, 0.03));
        shade.push([x, z, 0.9]);
      } else if (c % 4 === 2) {
        B.put(green, "tree", x, z - 0.3, c, 0.62, { kind: 2 }); B.put(green, "flower", x + 0.6, z + 0.3, c, 0.9, { color: PINKS[c % 4] }); shade.push([x, z - 0.25, 0.8]);
      } else {
        b.box(WOOD, 1.3, 0.2, 1.0, x, 0.1, z, 0.08, 0, 0, 0.05).box("#F2DDA6", 1.1, 0.06, 0.8, x, 0.19, z, 0.08, 0, 0, 0.03).box("#3E9AA8", 0.2, 0.2, 0.2, x - 0.2, 0.3, z, 0.3, 0, 0, 0.05).put(K.bit(), "#E9574A", x + 0.9, 0.17, z + 0.4, 0, 0, 0, 0.18);
        shade.push([x, z, 0.9]);
      }
      B.put(green, "grass", x - 0.7, z + 0.5, c, 1); B.put(green, "bush", x + (c % 2 ? 0.95 : -0.95), Z.yard - 0.95, c, 0.5, { kind: 4 + c % 3 });
    }
    function street(list) {
      const b = V.Builder(), far = V.Clay(), green = V.Builder(), shade = [], k = 0.5, W = 36, jobs = list.slice(-7), yards = jobs.slice(-4).concat(jobs.slice(0, -4));
      for (let i = -2; i < 8; i++) {
        const x = FIRST + STEP * i, c = i + 8;
        if (yards[i] === "shed") { /* tall enough to walk into, like the workshop */
          b.p("box", "#9CCB6C", 5.4 * k, 0.06, 4.4 * k, x, 0.0, Z.yard); B.put(b, "shed", x, Z.yard + 0.05, 0, 0.8); shade.push([x, Z.yard + 0.2, 1.5]); continue;
        }
        if (yards[i]) { model(b, yards[i], x, Z.yard, k); shade.push([x, Z.yard + 0.1, 1.4]); continue; }
        backyard(far, green, x, c, shade);
      }
      /* One house for every two spots, with a tree and a side fence between houses, and a fence along the back of the lot */
      fence(far, -11, Z.fence, 11, Z.fence);
      for (let i = -1; i < 5; i++) {
        const x = FIRST + STEP * (i * 2 + 0.5), c = i + 2;
        far.at(x, 0, Z.house, 0, 1, () => cottage(far, c)); shade.push([x - 0.8, Z.house + 0.5, 1.9], [x + 0.8, Z.house + 0.5, 1.9]);
        B.put(green, "tree", x + STEP, Z.house - 0.5, c, 0.95, { kind: 1 + c % 3, dark: c % 2 }); shade.push([x + STEP, Z.house - 0.4, 1]);
        fence(far, x + STEP, Z.house + 0.55, x + STEP, Z.fence - 0.08); far.box(FENCE[2], 0.16, TALL + 0.14, 0.16, x + STEP, TALL / 2 + 0.07, Z.fence, 0, 0, 0, 0.04);
      }
      /* The sidewalk in front of the lot, with a gap where the driveway crosses it, and the road with its curbs and dashed line */
      const walk = (z, curb, gap) => { for (let x = -W / 2 + 0.1; x < W / 2; x += 1.2) {
        if (gap && x > Z.gate[0] - 0.1 && x < Z.gate[1] - 0.1) continue;
        b.p("box", Math.round((x - Z.gate[0]) / 1.2) % 2 ? "#E5DCCB" : "#DCD2C0", 1.17, 0.1, 0.72, x + 0.6, 0.0, z).p("box", "#F6EDD8", 1.19, 0.14, 0.16, x + 0.6, 0.01, curb);
      } };
      walk(Z.walk, Z.road - 1.62, true); walk(Z.road + 2.07, Z.road + 1.62);
      for (let x = -W / 2; x < W / 2; x += 2) b.p("box", "#8B8A92", 2.02, 0.05, 3.2, x + 1, 0.0, Z.road).p("box", "#FBE6A2", 1.1, 0.02, 0.12, x + 1, 0.024, Z.road);
      st.mesh(b, "hard"); st.mesh(green, "soft"); K.add(st, far.geo(), st.mats.hard);
      return shade;
    }

    /* ---------- The building site around the lot, and the world past it ---------- */
    function site(keep, shade, job) {
      const hard = V.Builder(), soft = V.Builder(), low = LOW;
      const free = (x, z, r) => !(x > keep.x0 - r && x < keep.x1 + r && z > keep.z0 - r && z < keep.z1 + r);
      const PAIL = { color: C.teal2, fill: "#CFE7EE" };
      (job ? [["pickup", -6.0, -0.3, 1.66, 1.05, 1.0], ["bags", 6.4, -0.3, 0.3, 1, 0.55], ["lumber", 7.4, 1.0, 1.5, 0.9, 0.9], ["bucket", -7.2, 2.6, 0, 1, 0.3, PAIL]]
        /* Between jobs: the company's work yard, with the truck in front of the workshop */
        : [["shed", 2.5, low + 0.8, -0.12, 1.05, 0], ["pickup", -1.3, 0.75, 0.3, 1.15, 0], ["lumber", -3.7, low + 0.65, 0.1, 1, 0], ["mixer", -0.75, low + 0.3, 0.35, 0.9, 0], ["plans", 2.3, 2.1, -0.15, 1, 0], ["barrow", -2.9, 3.0, 0.5, 0.95, 0], ["bags", 4.4, 0.4, 0.2, 0.95, 0], ["tiles", 0.6, 3.4, 0.3, 1, 0, { n: 5 }], ["tiles", 1.25, 3.5, 0.9, 1, 0, { n: 3 }], ["bucket", 3.6, 3.0, 0, 1, 0, PAIL], ["sawhorse", -5.6, -0.6, 1.35, 1, 0, { plank: true }], ["beams", 6.6, -0.6, 1.4, 0.9, 0]]
      ).concat([["toolbox", -2.4, 4.15, 0.3, 0.9, 0.4], ["cone", -3.25, 4.3, 0, 1, 0.3], ["cone", 3.5, 4.3, 0, 1, 0.3],
        ["tree", -9.6, -0.4, 0.4, 1.0, 1.0], ["tree", 9.8, -0.6, 2, 1.05, 1.0, { dark: true }], ["bush", -8.9, 4.2, 1, 1.0, 0.55], ["bush", 9.3, 4.2, 2, 1.0, 0.55]
      ]).forEach(([kind, x, z, ry, k, r, o]) => { if (r && !free(x, z, r)) return; B.put(kind === "tree" || kind === "bush" ? soft : hard, kind, x, z, ry, k, o); shade.push([x, z + 0.06, (r || 0.8) * 0.9]); });
      /* A few flowers and tufts of grass at the edges of the dirt */
      const r = V.rnd(19), dirt = yardDirt(keep);
      for (let i = 0; i < 70; i++) {
        const x = -9 + r() * 18, z = low + r() * (4.4 - low), pick = r();
        if (dirt(x, z) > 0.12 || [PL.player, PL.customer, PL.helper].some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.9)) continue;
        B.put(soft, pick < 0.55 ? "grass" : "flower", x, z, r() * 6, 0.75 + r() * 0.35, { color: PINKS[i % 4] });
      }
      st.mesh(hard, "hard"); st.mesh(soft, "soft");
      /* The surround, for tall and narrow stages: nothing here is ever inside the picture */
      const o = st.outside(), front = [Z.road + 2.9, o.near], wood = [o.back - 2.2, o.back - 15], forest = [o.back - 13, o.back - 46], FAR = { far: true }, FARD = { far: true, dark: true };
      let seed = 71;
      const piece = (kind, opt) => (b) => B.prop(b, kind, opt);
      const sow = (kind, opt, z, n, size, more) => st.scatter(Object.assign({ piece: piece(kind, opt), kind: kind === "tree" || kind === "bush" ? "soft" : "hard", z, n, size, seed: seed++, shadeTo: shade }, more));
      st.air("#BFE3F2", 48, 250);
      B.noCast(st.hills({ seed: 71 }));
      sow("bush", {}, front, 30, [0.8, 1.35], { gap: 0.7, tall: 0.8, shade: 0.55 });
      sow("stone", {}, front, 12, [0.7, 1.4], { gap: 0.4 });
      sow("tree", FAR, wood, 60, [1.0, 1.5], { gap: 0.95, tall: 2.7, shade: 0.9 });
      sow("tree", FARD, wood, 50, [1.0, 1.4], { gap: 0.95, tall: 2.7, shade: 0.9 });
      sow("tree", FAR, forest, 150, [1.25, 1.7], { gap: 0.8, tall: 2.7, shade: 0.9, grow: 0.022, noCast: true });
      sow("tree", FARD, forest, 150, [1.2, 1.6], { gap: 0.8, tall: 2.7, shade: 0.9, grow: 0.022, noCast: true });
      sow("bush", {}, wood, 40, [0.8, 1.4], { gap: 0.7, tall: 0.8, shade: 0.55 });
      B.land(st, shade, dirt);
    }
    /* Packed dirt under the work, and a driveway down to the road */
    function yardDirt(k) {
      const lot = K.patch(k.x0 - 0.3, k.z0 - 0.1, k.x1 + 0.3, k.z1 + 0.3, 0.8), drive = K.path([[-5.9, -0.9], [-5.6, 2], [-4.8, 4], [-4.7, Z.road - 1]], 1.9);
      return (x, z) => Math.max(lot(x, z), drive(x, z) * 0.9);
    }

    /* The camera looks down, so a hat would hide the face. Everyone is tipped back from the camera at the feet, whichever way
       they face or walk. The people in js/life-bic.js do the same. */
    const LEAN = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -0.48), qa = new T.Quaternion();
    function stand(p) { p.tip = new T.Group(); p.body.add(p.tip); p.tip.add(p.k); lean(p); }
    function lean(p) { qa.setFromAxisAngle(UP, p.body.rotation.y); p.tip.quaternion.copy(qa).invert().multiply(LEAN).multiply(qa); }

    /* Pieces waiting for the player to walk over and build them */
    const line = [];
    let busy = false;
    const finish = (job) => { job.list.forEach((sp) => api.place(sp)); if (job.done) job.done(); };
    function flush() { while (line.length) finish(line.shift()); busy = false; }
    function nextJob() {
      const p = who.player;
      if (!p || !f) return flush();
      if (!line.length) { busy = false; p.speed = 4.2; return; }
      busy = true;
      const job = line.shift(), rush = line.length > 0;
      p.speed = 4.2 * (1 + line.length);
      api.walk(job.list[0]);
      p.onArrive = () => {
        if (rush) { finish(job); return nextJob(); }
        p.work = 0.5; p.onWork = () => { finish(job); nextJob(); };
      };
    }
    const api = {
      is3d: true,
      begin(job, list) {
        line.length = 0; busy = false;
        st.reset();
        pools = {}; who = {}; f = null;
        ppl = KIT.mini.people3d(st, { size: 0.62 });
        st.view(job ? NEAR : CAM);
        PL = job ? SPOT.near : SPOT.wide;
        B.look(st, "lot");
        const shade = street(list || []);
        let keep = { x0: -4.6, x1: 4.9, z0: LOW + 0.15, z1: 3.5 };
        if (job) {
          f = A.fit(job.W, job.H, NEAR_BOX);
          if (job.cw) f.cut = [job.cw, job.ch];      // the corner missing from an L-shaped job
          A.lot(f);
          keep = { x0: f.wx0 - 0.8, x1: f.wx0 + f.W * f.c + 0.8, z0: f.wz0 - 0.8, z1: f.wz0 + f.H * f.c + 0.8 };
          wallTop = 0.82 * f.c;
        }
        site(keep, shade, job);
        st.tick((dt) => { ppl.tick(dt); ["player", "customer", "helper"].forEach((key) => { if (who[key]) lean(who[key]); }); });
        return f;
      },
      place(sp) {
        if (!f) return;
        const c = f.c;
        if (sp.type === "edge") put(pool(sp.piece + "_edge", sp.cap), f.wx0 + (sp.a + sp.c) / 2 * c, 0, f.wz0 + (sp.b + sp.d) / 2 * c, sp.b === sp.d ? 0 : Math.PI / 2, c);
        else if (sp.type === "cell") put(pool((sp.piece === "tile" && (sp.i + sp.j) % 2 ? "tile2" : sp.piece) + "_cell", sp.cap), f.wx0 + (sp.i + 0.5) * c, 0.015, f.wz0 + (sp.j + 0.5) * c, 0, c);
        else put(pool("brace", sp.cap), f.wx0 + sp.x * c, wallTop, f.wz0 + sp.y * c, 0, c * 0.8);
      },
      people(o) {
        ["player", "customer", "helper"].forEach((key) => {
          const old = who[key], e = o[key];
          if (old && old.entry === e) return;
          const at = old ? [old.body.position.x, old.body.position.z] : PL[key], turn = old ? old.body.rotation.y : key === "player" ? 0.5 : -0.5;
          if (old && key === "player") flush();
          if (old) ppl.drop(old);
          who[key] = e ? ppl.make(e, at, turn) : null;
          if (who[key]) { who[key].entry = e; stand(who[key]); }
        });
        if (who.helper) who.helper.wave = !!o.gift;
      },
      /* The player walks to each tapped spot and builds it, and the piece appears when the work is done (Chris,
         2026-12-13). Taps wait in line. When the line is long, the player hurries and skips the pause. */
      build(list, done) {
        line.push({ list, done });
        if (!busy) nextJob();
      },
      walk(sp) {
        const p = who.player;
        if (!p || !f) return;
        const c = f.c, x = sp.type === "edge" ? (sp.a + sp.c) / 2 : sp.type === "cell" ? sp.i + 0.5 : sp.x, y = sp.type === "edge" ? (sp.b + sp.d) / 2 : sp.type === "cell" ? sp.j + 0.5 : sp.y;
        /* Stand just outside the lot, on the side nearest the piece, so the player never covers the work */
        const left = x < f.W / 2;
        p.to = [f.wx0 + (left ? -0.75 : f.W * c + 0.75), f.wz0 + Math.min(f.H, y + 0.4) * c]; p.face = left ? 1.2 : -1.2;
      },
      cheer() { ["player", "customer", "helper"].forEach((k) => { if (who[k]) who[k].cheer = 2.4; }); },
      spots() {
        const pt = (key, y) => st.project(PL[key][0], y, PL[key][1]);
        return { helper: pt("helper", 1.0), helperTop: pt("helper", 2.1), customer: pt("customer", 1.0), customerTop: pt("customer", 2.1) };
      },
      portrait: (entry, small) => (ppl ? ppl.portrait(entry, small, "#FFF3D6") : null),
      stats: () => st.stats(),
      destroy() { if (V.stage === st) V.stage = null; st.destroy(); }
    };
    return api;
  };
})();
