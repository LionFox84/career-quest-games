/* Crew Boss in 3D: the clay building lot and street behind the mini game (js/crew.js). It uses the same stage
   engine, grid, light, and clay pieces as the three jobs (../valley-grower/js/vg3d.js, scenes-bic.js), and the
   shared KayKit people (../shared/kk/, ../shared/mini-more.js).

   KIT.crewScene(stageEl) returns null when 3D is not available, and js/crew.js then draws everything flat.
   Otherwise it returns:
     begin(job, street)   clear the scene and build the site, the street of finished jobs, and (with a job) its lot.
                          Returns the job's grid (the same kind of grid the main jobs use), or null with no job
     place(spot)          put one piece on the lot
     people(o)            the player, the customer, and a career helper: { player, customer, helper, gift }
     build(spots, done)   the player walks to the spots and builds them; the pieces appear then
     walk(spot), cheer()  the player walks to a spot; everyone cheers
     spots()              where the helper and the customer are on the picture
     portrait(entry, small), stats(), destroy()

   Budget (docs/ENGINEERING.md section 4): about 35 draw calls. Every kind of piece is one instanced batch, the
   street is one mesh, and at most 3 people have skeletons. */
(function () {
  const V = KIT.vg3d, T = window.THREE, A = KIT.art;
  const B = V && V.bic, C = B && B.C;      // Build-It Crew's clay makers and colors (scenes-bic.js)
  /* ---------- The pieces a job is built from, each one grid square long ---------- */
  const PIECE = {
    wood_edge: (b) => B.piece(b),
    steel_edge: (b) => { [-0.5, 0.5].forEach((x) => b.p("post", C.steel2, 0.13, 0.7, 0.13, x, 0.35, 0).p("bit", "#5E6A72", 0.18, 0.12, 0.18, x, 0.72, 0)); b.p("box", C.steel, 1.0, 0.07, 0.07, 0, 0.62, 0).p("box", C.steel, 1.0, 0.06, 0.06, 0, 0.3, 0); [-0.25, 0, 0.25].forEach((x) => b.p("post", C.steel, 0.05, 0.34, 0.05, x, 0.46, 0)); return b; },
    wall_edge: (b) => b.p("box", C.cream, 1.02, 0.78, 0.26, 0, 0.39, 0).p("box", C.woodM, 1.02, 0.1, 0.29, 0, 0.8, 0),
    tile_cell: (b) => B.tile(b, false),
    tile2_cell: (b) => B.tile(b, true),
    wood_cell: (b) => b.p("box", C.woodL, 0.96, 0.1, 0.46, 0, 0.05, -0.24).p("box", C.woodM, 0.96, 0.1, 0.46, 0, 0.05, 0.24),
    brace: (b) => B.brace(b)
  };
  /* ---------- The street: every finished job, as a small model, in a row at the back ---------- */
  function model(b, kind, x, z, k) {
    const at = (dx, dz, ry, kk) => B.at(b, x + dx * k, z + dz * k, ry || 0, k * (kk || 1));
    const W = 4, H = 3, ring = (fn, open) => {
      for (let i = 0; i < W; i++) { fn(at(i + 0.5 - W / 2, -H / 2, 0)); if (!open) fn(at(i + 0.5 - W / 2, H / 2, 0)); }
      for (let j = 0; j < H; j++) { fn(at(-W / 2, j + 0.5 - H / 2, Math.PI / 2)); fn(at(W / 2, j + 0.5 - H / 2, Math.PI / 2)); }
    };
    b.p("box", "#7FA85F", (W + 1.4) * k, 0.06, (H + 1.4) * k, x, 0.0, z);
    if (kind === "fence") { b.p("box", C.soil, (W - 0.5) * k, 0.1, (H - 0.5) * k, x, 0.04, z); [[-1, -0.6], [0.2, 0.3], [1.1, -0.4], [-0.5, 0.7]].forEach(([dx, dz], n) => B.plant(at(dx, dz, 0, 1.3), n % 3)); ring((q) => PIECE.wood_edge(q)); }
    else if (kind === "rail") { b.p("box", C.woodM, W * k, 0.24, H * k, x, 0.1, z); ring((q) => PIECE.steel_edge(q), true); }
    else if (kind === "shed") { B.house(at(0, 0, 0), W - 1, H - 1, 1); B.roof(at(0, 0, 0), W - 1, H - 1, 1); }
    else for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) {
      if (kind === "lpatio" && i >= W - 2 && j === 0) continue;
      (kind === "deck" ? PIECE.wood_cell : (i + j) % 2 ? PIECE.tile2_cell : PIECE.tile_cell)(at(i + 0.5 - W / 2, j + 0.5 - H / 2, 0));
    }
  }
  /* The reference viewer builds its Crew Boss props from these */
  KIT.crewRef = { PIECE, model };

  KIT.crewScene = function (stageEl) {
    if (!V || !T || !V.makeStage || !V.bic || /[?&]flat=1/.test(location.search)) return null;
    let st = null;
    try { st = V.makeStage({ stage: stageEl }); } catch (e) { return null; }
    st.job = "crew";
    V.stage = st;                       // the grid maker in scenes-bic.js lays its grid on this stage
    const CAM = { pos: [0, 19.6, 17.1], look: [0, 0, 0.1], fov: 22, sky: "#8DB56B" };
    const BOX = { x: 170, y: 176, w: 460, h: 300 };
    const M4 = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), P3 = new T.Vector3(), S3 = new T.Vector3();
    const PL = { player: [-5.4, 3.0], customer: [5.3, 1.5], helper: [4.9, 4.3] };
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

    function street(list) {
      if (!list.length) return [];
      const b = V.Builder(), shade = [], z = st.ground(400, 86).z, x0 = st.ground(96, 86).x, x1 = st.ground(704, 86).x, n = 7, k = 0.36;
      list.slice(-n).forEach((kind, i) => { const x = x0 + (x1 - x0) * (i + 0.5) / n; model(b, kind, x, z, k); shade.push([x, z + 0.1, 1.05, 0.8]); });
      st.mesh(b, "hard");
      return shade;
    }

    /* ---------- The building site around the lot, and the world past it ---------- */
    function site(keep, shade) {
      const hard = V.Builder(), soft = V.Builder();
      const free = (x, z, r) => !(x > keep.x0 - r && x < keep.x1 + r && z > keep.z0 - r && z < keep.z1 + r);
      [["lumber", -6.7, -2.4, 1.35, 1, 1.1], ["sawhorse", -6.5, 0.5, 1.5, 1, 0.8], ["bags", 6.4, -0.3, 0.3, 1, 0.55], ["toolbox", -6.0, 4.9, 0.5, 1, 0.45],
        ["cone", -4.3, 5.1, 0, 1, 0.3], ["cone", 3.5, 5.2, 0, 1, 0.3], ["bucket", -7.4, 2.4, 0, 1, 0.3, { color: C.teal2, fill: "#CFE7EE" }],
        ["tree", -9.6, -3.4, 0.4, 1.2, 1.0], ["tree", 9.8, -4.2, 2, 1.25, 1.0, { dark: true }], ["bush", -8.9, 4.6, 1, 1.1, 0.55], ["bush", 9.3, 4.9, 2, 1.0, 0.55],
        ["lumber", 3.6, 8.6, 0.35, 1, 1.1], ["cone", -4.2, 8.2, 0, 1, 0.3], ["bags", -3.6, 10.4, 0.5, 1, 0.55], ["toolbox", 3.4, 11.2, 0.3, 1, 0.45]
      ].forEach(([kind, x, z, ry, k, r, o]) => { if (!free(x, z, r)) return; B.put(kind === "tree" || kind === "bush" ? soft : hard, kind, x, z, ry, k, o); shade.push([x, z + 0.06, r * 0.9]); });
      st.mesh(hard, "hard"); st.mesh(soft, "soft");
      /* The surround, for tall and narrow stages: nothing here is ever inside the picture */
      const o = st.outside(), front = [o.front + 0.5, o.near], wood = [o.back - 0.8, o.back - 15], forest = [o.back - 13, o.back - 46];
      let seed = 71;
      const piece = (kind, opt) => (b) => B.prop(b, kind, opt);
      const sow = (kind, opt, z, n, size, more) => st.scatter(Object.assign({ piece: piece(kind, opt), kind: kind === "tree" || kind === "bush" ? "soft" : "hard", z, n, size, seed: seed++, shadeTo: shade }, more));
      st.air("#BFE3F2", 48, 250);
      st.hills({ seed: 71 });
      sow("bush", {}, front, 30, [0.8, 1.35], { gap: 0.7, tall: 0.8, shade: 0.55 });
      sow("stone", {}, front, 12, [0.7, 1.4], { gap: 0.4 });
      sow("tree", {}, wood, 60, [1.0, 1.5], { gap: 0.95, tall: 2.7, shade: 0.9 });
      sow("tree", { dark: true }, wood, 50, [1.0, 1.4], { gap: 0.95, tall: 2.7, shade: 0.9 });
      sow("tree", {}, forest, 150, [1.25, 1.7], { gap: 0.8, tall: 2.7, shade: 0.9, grow: 0.022 });
      sow("tree", { dark: true }, forest, 150, [1.2, 1.6], { gap: 0.8, tall: 2.7, shade: 0.9, grow: 0.022 });
      sow("bush", {}, wood, 40, [0.8, 1.4], { gap: 0.7, tall: 0.8, shade: 0.55 });
    }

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
        st.view(CAM);
        st.grass("#8DB56B");
        const shade = street(list || []);
        let keep = { x0: -4.2, x1: 4.2, z0: -2.2, z1: 3.4 };
        if (job) {
          f = A.fit(job.W, job.H, BOX);
          A.lot(f);
          keep = { x0: f.wx0 - 0.8, x1: f.wx0 + f.W * f.c + 0.8, z0: f.wz0 - 0.8, z1: f.wz0 + f.H * f.c + 0.8 };
          wallTop = 0.82 * f.c;
          /* A corner cut out of an L-shaped job is plain grass */
          if (job.cw) {
            const b = V.Builder(), w = job.cw * f.c, d = job.ch * f.c;
            b.p("box", "#8DB56B", w + 0.1, 0.05, d + 0.1, f.wx0 + (job.W - job.cw / 2) * f.c + 0.06, 0.02, f.wz0 + job.ch / 2 * f.c - 0.06);
            st.mesh(b, "hard");
          }
        }
        site(keep, shade);
        st.shadows(shade);
        st.tick((dt) => ppl.tick(dt));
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
          if (who[key]) who[key].entry = e;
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
        return { helper: pt("helper", 1.0), helperTop: pt("helper", 1.75), customer: pt("customer", 1.0), customerTop: pt("customer", 1.75) };
      },
      portrait: (entry, small) => (ppl ? ppl.portrait(entry, small, "#FFF3D6") : null),
      stats: () => st.stats(),
      destroy() { if (V.stage === st) V.stage = null; st.destroy(); }
    };
    return api;
  };
})();
