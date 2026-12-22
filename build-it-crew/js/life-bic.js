/* Build-It Crew: the life in the three job scenes (3D only, since 2026-12-16).

   js/scenes-bic.js builds each place and then calls V.bic.life(st, kind, f, keep). This file adds what moves:
   - Backyard ("yard"): rabbits that hop and nibble near the garden and sit up outside the fence once it is closed,
     butterflies over the flowers, a bird that lands on a fence post, Mr. Lee by his shed in round 1 of the fence
     job, and the Carpenter by the sawhorse.
   - Room ("room"): dust drifting in the sunlight from the window, and the Architectural Designer.
   - Building lot ("lot"): the mixer's drum turns, survey flags flutter at the corners of the lot, sparks fly at the
     steel beams now and then, the Engineer and the Welder stand by, and in the shake test the cones wobble, dust
     puffs up around the house, and two birds fly off.

   Rules (the same as Valley Grower's farm life):
   - Nothing here is tapped or scored, and nothing goes on the grid or over a label. Every spot is claimed in
     scenes-bic.js (dress), which leaves out anything that would touch the work area.
   - Small and slow, so the math stays the thing to look at.
   - With reduce motion on, everything stands still. Things that change with the work (the rabbits sitting up, the
     bird on the post) change at once, without moving there.
   - People are the shared cast, shown with k.play like everywhere else. A person waves once after a right answer.

   The animal and flag makers are on V.bic.yard, so the reference viewer builds its pages from this same code.
   Cost: one draw call for each kind of animal or effect, and about 12 for each person (at most two people in a scene). */
(function () {
  const V = KIT.vg3d, T = window.THREE;
  if (!V || !V.bic || !T) return;
  const C = V.bic.C, K = V.clay;
  const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

  /* A few copies of one small clay piece that each move by themselves. One draw call.
     set(i, x, y, z, ry, rx, size, rz) places a copy, and size 0 hides it. Tinted copies get a material of their own. */
  function flock(st, piece, n, tints) {
    const im = new T.InstancedMesh(st.keep(piece(V.Builder()).geo()), tints ? st.skin ? K.mat(st, { key: "flock" }) : st.keep(new T.MeshLambertMaterial({ vertexColors: true })) : st.mats.hard, n);
    const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), sc = new T.Vector3(), c = new T.Color();
    im.frustumCulled = false;
    if (tints) for (let i = 0; i < n; i++) im.setColorAt(i, c.set(tints[i % tints.length]));
    st.add(im);
    const f = { im, set(i, x, y, z, ry, rx, size, rz) { im.setMatrixAt(i, m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0, "YXZ")), sc.set(size, size, size))); }, done() { im.instanceMatrix.needsUpdate = true; } };
    for (let i = 0; i < n; i++) f.set(i, 0, -5, 0, 0, 0, 0);
    return f;
  }

  /* ---------- The makers. Each adds one piece to a builder, standing at the middle and facing +z. ---------- */
  const Y = V.bic.yard = {
    /* A rabbit, about a third of a unit tall at the back. The copies in the scene are tinted, so the white parts take each rabbit's color. */
    rabbit(b, c) {
      c = c || "#FFFFFF";
      const ball = K.sphere(16, 10), small = K.sphere(9, 6);
      /* one smooth body, round at the back, then the head and cheeks */
      b.g(K.blob([[0, 0, -0.05, 0.165], [0, -0.01, -0.15, 0.15], [0, 0.03, 0.09, 0.12]], "#FFFFFF", "#FFFFFF", 18, 12, -0.15), c, 1, 1, 1, 0, 0.17, 0, 0, 0, 0);
      b.g(ball, c, 0.235, 0.215, 0.25, 0, 0.335, 0.17, 0, 0, 0);
      [1, -1].forEach((sd) => {
        b.g(small, c, 0.085, 0.31, 0.06, sd * 0.062, 0.535, 0.1, 0, -0.3, sd * -0.14).g(small, "#F2B6C0", 0.045, 0.22, 0.03, sd * 0.062, 0.53, 0.13, 0, -0.3, sd * -0.14);
        b.g(small, "#2A2320", 0.045, 0.055, 0.04, sd * 0.094, 0.362, 0.235, 0, 0, 0).g(small, c, 0.09, 0.075, 0.16, sd * 0.085, 0.037, 0.12, 0, 0, 0).g(small, c, 0.12, 0.13, 0.22, sd * 0.115, 0.075, -0.12, 0, 0, 0);
        b.g(small, "#FFFFFF", 0.09, 0.08, 0.08, sd * 0.035, 0.295, 0.27, 0, 0, 0);
      });
      return b.g(small, "#FFFFFF", 0.15, 0.15, 0.14, 0, 0.21, -0.29, 0, 0, 0).g(small, "#E58FA0", 0.05, 0.035, 0.035, 0, 0.33, 0.3, 0, 0, 0);
    },
    /* A small songbird */
    bird(b, c) {
      c = c || "#FFFFFF";
      b.p("bit", c, 0.2, 0.2, 0.28, 0, 0.13, 0).p("bit", c, 0.16, 0.16, 0.16, 0, 0.25, 0.09).p("dot", "#F6EAD2", 0.15, 0.13, 0.2, 0, 0.09, 0.04);
      b.p("box", "#D8D8D8", 0.09, 0.03, 0.2, 0, 0.14, -0.2, 0, 0.35).p("cone", "#EDA63A", 0.05, 0.08, 0.05, 0, 0.25, 0.2, 0, Math.PI / 2);
      b.p("dot", "#2A2320", 0.035, 0.035, 0.035, 0.06, 0.28, 0.14).p("dot", "#2A2320", 0.035, 0.035, 0.035, -0.06, 0.28, 0.14);
      b.p("dot", "#D8D8D8", 0.05, 0.12, 0.2, 0.1, 0.14, -0.02).p("dot", "#D8D8D8", 0.05, 0.12, 0.2, -0.1, 0.14, -0.02);
      return b;
    },
    /* One butterfly wing, hinged along its inner edge. Two copies make a butterfly. */
    wing(b) { b.p("dot", "#FFFFFF", 0.16, 0.025, 0.2, 0.085, 0, 0.03).p("dot", "#FFFFFF", 0.12, 0.025, 0.13, 0.07, 0, -0.1); return b; },
    /* A whole butterfly with its wings half up, for the reference viewer */
    butterfly(b, c) {
      [1, -1].forEach((sd) => b.p("dot", c, 0.16, 0.025, 0.2, sd * 0.075, 0.04, 0.03, 0, 0, sd * 0.55).p("dot", c, 0.12, 0.025, 0.13, sd * 0.06, 0.035, -0.1, 0, 0, sd * 0.55));
      return b;
    },
    /* A survey flag: a thin stake with a small pennant that swings around it in the wind */
    flag(b, c) {
      b.p("post", "#E8D9BC", 0.045, 0.74, 0.045, 0, 0.37, 0).p("box", c || C.orange, 0.3, 0.17, 0.02, 0.16, 0.64, 0).p("box", c || C.orange, 0.12, 0.11, 0.02, 0.36, 0.64, 0);
      return b;
    },
    cone(b) { return V.bic.prop(b, "cone"); },
    RABBITS: ["#B9A083", "#F1EADC", "#9B8A7C"], BIRDS: ["#4F86C6", "#D9604F"], WINGS: ["#F2A03C", "#F6D365", "#FBF4E6"], FLAGS: ["#F28C28", "#E9638B"]
  };

  /* ---------- A person from the shared cast, standing in the scene ----------
     Leaned back a little so the face shows to a camera that looks down. show(clip, dt) plays idle, wave, or cheer. */
  function person(st, id, x, z, turn) {
    const entry = (window.CAST || []).find((c) => c.id === id);
    if (!entry || !KIT.kkBuild) return null;
    let k;
    try { k = KIT.kkBuild(T, entry, st.mats.hard, "idle", { fast: true }); } catch (e) { return null; }
    const SIZE = 0.74, LEAN = 0.45, body = new T.Group();
    k.scale.setScalar(SIZE);
    k.traverse((q) => { q.frustumCulled = false; if (q.geometry) st.keep(q.geometry); if (q.material && q.material !== st.mats.hard) st.keep(q.material); });
    k.rotation.x = -LEAN;
    body.add(k);
    const shade = new T.Mesh(st.keep(new T.CircleGeometry(0.68 * SIZE, 14)), st.keep(new T.MeshBasicMaterial({ color: 0x4a3214, transparent: true, opacity: st.skin ? 0.13 : 0.2, depthWrite: false })));
    shade.rotation.x = -Math.PI / 2; shade.position.y = 0.03; body.add(shade);
    body.position.set(x, 0, z); body.rotation.y = turn || 0; st.add(body);
    k.play("idle", 0);
    const SPEED = { idle: 8, wave: 14, cheer: 14 }, p = { k, body, clip: "idle", t: 0, shown: -1 };
    p.show = (want, dt) => {
      if (st.calm) return;
      if (want !== p.clip) { p.clip = want; p.t = 0; p.shown = -1; }
      p.t += dt;
      const n = KIT.kkClip(p.clip).n, by = p.clip === "idle" ? 1 : 0.5, fr = Math.floor(((p.t * SPEED[p.clip]) % n) / by) * by;
      if (fr !== p.shown) { p.shown = fr; k.play(p.clip, fr); }
    };
    return p;
  }

  /* The round the job is on (0, 1, or 2), read from the dots beside the round counter */
  function roundOf(st) {
    const dots = st.sh.root ? st.sh.root.querySelectorAll(".dots i") : [];
    for (let i = 0; i < dots.length; i++) if (dots[i].classList.contains("now")) return i;
    return 0;
  }

  /* What this scene's life needs to remember. Cleared with the stage, like the scene itself. */
  function start(st) {
    if (!st.bicLifeHooked) {
      st.bicLifeHooked = true;
      const reset = st.reset;
      st.reset = () => { if (st.bicLife && st.bicLife.mo) st.bicLife.mo.disconnect(); st.bicLife = null; reset(); };
    }
    const L = st.bicLife = { wave: -99, people: [], mo: null };
    /* The coach's cheer is added to the stage after a right answer. The people in the scene wave when it shows. */
    L.mo = new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) if (n.classList && n.classList.contains("cheer")) L.wave = st.time; });
    L.mo.observe(st.sh.stage, { childList: true });
    st.tick((dt, now) => {
      if (st.bicLife !== L) return;
      const hide = !!st.bicCheer;   // the tiny house's celebration brings its own crew to the front of the house
      L.people.forEach((p) => { if (p.body.visible === hide) p.body.visible = !hide; p.show(now - L.wave < 1.75 || (p.until && now < p.until) ? "wave" : "idle", dt); });
    });
    return L;
  }
  function stand(st, L, id, at, side) {
    if (!at) return null;
    const p = person(st, id, at[0], at[1], side === undefined ? (at[0] < 0 ? 0.42 : -0.42) : side);
    if (p) L.people.push(p);
    return p;
  }

  /* Butterflies drift over the flowers at up to three spots */
  function butterflies(st, spots, seed) {
    spots = spots.filter(Boolean);
    if (!spots.length) return;
    const r = V.rnd(seed), N = spots.length, f = flock(st, Y.wing, N * 2, [Y.WINGS[0], Y.WINGS[0], Y.WINGS[1], Y.WINGS[1], Y.WINGS[2], Y.WINGS[2]]);
    const list = spots.map(([x, z], i) => ({ x, z, ph: r() * 6.3, sp: 0.5 + r() * 0.3, flap: 13 + i * 2 }));
    const draw = (now) => {
      list.forEach((q, i) => {
        const t = now * q.sp + q.ph, x = q.x + Math.sin(t) * 0.6 + Math.sin(t * 2.3) * 0.18, z = q.z + Math.sin(t * 0.8 + 1) * 0.4, y = 0.55 + Math.sin(t * 1.7) * 0.16 + Math.sin(t * 3.1) * 0.05;
        const ry = Math.atan2(Math.cos(t) * 0.6, Math.cos(t * 0.8 + 1) * 0.32), up = 0.35 + (Math.sin(now * q.flap + i) * 0.5 + 0.5) * 0.95;
        f.set(i * 2, x, y, z, ry, 0, 1.6, up); f.set(i * 2 + 1, x, y, z, ry, 0, 1.6, Math.PI - up);
      });
      f.done();
    };
    draw(1.3);
    if (!st.calm) st.tick((dt, now) => draw(now));
  }

  /* ---------- The backyard ---------- */
  function yard(st, L, f) {
    const S = st.bicSpots || {}, B = st.bic || {}, r = V.rnd(f.W * 13 + f.H * 5 + 3);
    const gx = f.wx0 + f.W * f.c / 2, gz = f.wz0 + f.H * f.c / 2;
    /* Mr. Lee stands by his shed in the round that is about his garden. The Carpenter is by the sawhorse in every round. */
    const owner = st.job === "fence" && roundOf(st) === 0 ? stand(st, L, "MINI-LEE", S.owner) : null;
    stand(st, L, "BIC-CARPENTER", S.carpenter);
    butterflies(st, [S.flyA, S.flyB, S.flyC], 5);

    /* Rabbits: two in the first patch and one in the second. Each hops a few short hops to a new spot in its patch,
       nibbles, and looks around. When the fence closes they turn to the garden and sit up. */
    const patches = [S.rabbitsA, S.rabbitsA, S.rabbitsB].filter(Boolean);
    if (patches.length) {
      const N = patches.length, RAD = 0.62, fl = flock(st, Y.rabbit, N, Y.RABBITS);
      const rabbits = patches.map(([cx, cz], i) => { const a = i * 2.4 + r() * 2; return { cx, cz, x: cx + Math.cos(a) * RAD * 0.6, z: cz + Math.sin(a) * RAD * 0.6, ry: r() * 6.3, mode: i === 1 ? "nibble" : "sit", t: 0.6 + r() * 3, tx: 0, tz: 0, k: 0, fx: 0, fz: 0, hx: 0, hz: 0, left: 0, age: r() * 5, up: 0 }; });
      const face = (q, want, dt) => { let da = want - q.ry; da = Math.atan2(Math.sin(da), Math.cos(da)); q.ry += da * Math.min(1, dt * 9); };
      const draw = (dt, now) => {
        const done = B.fenced && now >= B.fenced.at;
        rabbits.forEach((q, i) => {
          q.t -= dt; q.age += dt;
          let y = 0, rx = 0;
          if (done) {
            /* Shut out: look at the garden, sitting up on the back legs */
            if (st.calm) { q.ry = Math.atan2(gx - q.x, gz - q.z); q.up = 1; } else { face(q, Math.atan2(gx - q.x, gz - q.z), dt); q.up = Math.min(1, q.up + dt * 1.6); }
            rx = -0.62 * smooth(q.up) + Math.max(0, Math.sin(q.age * 1.9 + i) - 0.9) * 0.5;
            y = 0.06 * smooth(q.up);
          } else if (q.mode === "hop") {
            q.k = Math.min(1, q.k + dt / 0.3);
            q.x = q.fx + (q.hx - q.fx) * q.k; q.z = q.fz + (q.hz - q.fz) * q.k;
            y = Math.sin(q.k * Math.PI) * 0.16; rx = (0.5 - q.k) * -0.5;
            face(q, Math.atan2(q.hx - q.fx, q.hz - q.fz), dt);
            if (q.k >= 1) { q.left--; if (q.left > 0) hop(q); else { q.mode = r() < 0.6 ? "nibble" : "sit"; q.t = 1.5 + r() * 3; } }
          } else if (q.mode === "nibble") {
            rx = 0.28 + Math.sin(q.age * 13) * 0.05;
            if (q.t <= 0) { q.mode = "sit"; q.t = 0.8 + r() * 2.5; }
          } else if (q.t <= 0 && !st.calm) {
            const a = r() * 6.3, d = Math.sqrt(r()) * RAD, tx = q.cx + Math.cos(a) * d, tz = q.cz + Math.sin(a) * d;
            if (rabbits.some((w) => w !== q && (Math.hypot(w.x - tx, w.z - tz) < 0.55 || Math.hypot(w.tx - tx, w.tz - tz) < 0.55))) q.t = 0.5;
            else { q.tx = tx; q.tz = tz; q.left = Math.max(1, Math.round(Math.hypot(tx - q.x, tz - q.z) / 0.3)); q.mode = "hop"; hop(q); }
          } else rx = Math.max(0, Math.sin(q.age * 0.7 + i * 2) - 0.8) * -1.2;   // now and then, a look around
          fl.set(i, q.x, y, q.z, q.ry, rx, 1.45 + (i % 2) * 0.15);
        });
        fl.done();
      };
      const hop = (q) => { q.k = 0; q.fx = q.x; q.fz = q.z; const dx = q.tx - q.x, dz = q.tz - q.z, n = q.left; q.hx = q.x + dx / n; q.hz = q.z + dz / n; };
      draw(0, 0);
      st.tick(draw);
    }

    /* A bird flies down to the back corner post once the fence is closed, and Mr. Lee waves */
    const bird = flock(st, Y.bird, 1, [Y.BIRDS[0]]), px = f.wx0, pz = f.wz0;
    let land = -1, thanked = false;
    st.tick((dt, now) => {
      if (!B.fenced || now < B.fenced.at) return;
      if (land < 0) land = st.calm ? now - 9 : now + 0.5;
      if (owner && !thanked && !st.calm) { thanked = true; owner.until = now + 1.75; }
      const k = smooth((now - land) / 1.7), top = B.fenced.top + 0.02, age = now - land;
      if (age < 0) return;
      const x = px - (1 - k) * 5.5, yy = top + (1 - k) * 3.6 + Math.sin(k * Math.PI) * 0.5, z = pz - (1 - k) * 2.6;
      bird.set(0, x, yy, z, k < 1 ? 1.1 : 0.5 + Math.sin(age * 0.9) * 0.5, k < 1 ? -0.3 + Math.sin(age * 22) * 0.2 : Math.max(0, Math.sin(age * 2.3) - 0.9) * 3, 1.5);
      bird.done();
    });
  }

  /* ---------- The room ---------- */
  function room(st, L) {
    const S = st.bicSpots || {};
    stand(st, L, "BIC-DESIGNER", S.designer);
    if (!S.light) return;
    /* Dust drifting in the sunlight that comes through the window frame on the left */
    const N = 12, fl = flock(st, (b) => b.p("dot", "#FFF8DE", 1, 1, 1, 0, 0, 0), N), r = V.rnd(31);
    fl.im.userData.plain = true;
    const motes = Array.from({ length: N }, () => ({ u: r(), v: r() - 0.5, sp: 0.012 + r() * 0.014, ph: r() * 6.3 }));
    const draw = (now) => {
      motes.forEach((q, i) => {
        const u = (q.u + now * q.sp) % 1, a = now * 0.5 + q.ph;
        fl.set(i, -9.4 + u * 2.6 + Math.sin(a) * 0.06, 0.12 + (1 - u) * 1.15 + Math.sin(a * 1.3) * 0.07, -3.2 + u * 0.8 + q.v * 1.1 + Math.cos(a * 0.8) * 0.06, 0, 0, 0.05 * Math.min(1, u * 8, (1 - u) * 8));
      });
      fl.done();
    };
    draw(2);
    if (!st.calm) st.tick((dt, now) => draw(now));
  }

  /* ---------- The building lot ---------- */
  function lot(st, L, f) {
    const S = st.bicSpots || {}, r = V.rnd(77);
    const at = (spot, lx, lz) => { const co = Math.cos(spot[2]), si = Math.sin(spot[2]); return [spot[0] + lx * co + lz * si, spot[1] - lx * si + lz * co]; };
    stand(st, L, "BIC-ENGINEER", S.engineer);
    const welder = stand(st, L, "BIC-WELDER", S.welder, S.welder && S.beams ? 0.35 : undefined);

    /* The mixer's drum turns on its tilted axle */
    if (S.mixer) {
      const base = new T.Group(), tilt = new T.Group(), drum = new T.Mesh(st.keep(V.bic.drum(V.Builder()).geo()), st.mats.hard);
      base.position.set(S.mixer[0], 0, S.mixer[1]); base.rotation.y = S.mixer[2];
      tilt.position.set(0.2, 1.12, 0); tilt.rotation.z = 0.6;
      tilt.add(drum); base.add(tilt); st.add(base);
      if (!st.calm) st.tick((dt) => { drum.rotation.y += dt * 0.85; });
    }

    /* Survey flags at the four corners of the lot */
    const x0 = f.wx0 - 0.27, x1 = f.wx0 + f.W * f.c + 0.27, z0 = f.wz0 - 0.27, z1 = f.wz0 + f.H * f.c + 0.27;
    const corners = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]], flags = flock(st, (b) => Y.flag(b, "#FFFFFF"), 4, [Y.FLAGS[0], Y.FLAGS[1], Y.FLAGS[1], Y.FLAGS[0]]);
    const wave = (now) => { corners.forEach(([x, z], i) => flags.set(i, x, 0, z, 0.5 + Math.sin(now * 1.1 + i * 1.7) * 0.32 + Math.sin(now * 5.3 + i * 2.1) * 0.13, 0, 1)); flags.done(); };
    wave(0);
    if (!st.calm) st.tick((dt, now) => wave(now));

    /* The cones, as their own batch so they can wobble */
    const cones = Object.keys(S).filter((k) => /^cone\d/.test(k)).map((k) => S[k]);
    const cf = cones.length ? flock(st, Y.cone, cones.length) : null;
    if (cf) { cones.forEach(([x, z], i) => cf.set(i, x, 0, z, 0, 0, 1)); cf.done(); if (!st.skin) st.shadows(cones.map(([x, z]) => [x, z + 0.06, 0.27])); }

    /* Sparks at the end of the steel beams, in short bursts, while the Welder stands beside them */
    const N = 7, sparks = welder && S.beams && !st.calm ? flock(st, (b) => b.p("dot", "#FFFFFF", 1, 1, 1, 0, 0, 0), N + 1, ["#FFE27A", "#FFC83D", "#FFF3C4"]) : null;
    if (sparks) sparks.im.userData.plain = true;
    const end = S.beams ? at(S.beams, -0.98, 0.1) : null;

    /* Two birds sit on the boards and on the pickup's rack. They fly off in the shake test and come back afterwards. */
    const perches = [];
    if (S.perch) perches.push([S.perch[0] + 0.3, 0.44, S.perch[1]]);
    if (S.pickup) { const p = at(S.pickup, -0.9, 0.2); perches.push([p[0], 1.77, p[1]]); }
    const birds = perches.length ? flock(st, Y.bird, perches.length, Y.BIRDS) : null;
    const away = perches.map(() => 0);   // 0 on the perch, 1 gone
    /* Dust that puffs up around the foot of the house while it shakes */
    const DN = 10, dust = st.calm ? null : flock(st, (b) => b.p("puff", "#EFE6D2", 1, 0.8, 1, 0, 0, 0), DN);
    if (dust) dust.im.userData.noCast = true;
    let quakeAt = -99, calmAt = -99, was = false;

    const draw = (dt, now) => {
      const H = st.bic && st.bic.house, shaking = !!(H && H.quake) && !st.calm;
      if (shaking && !was) quakeAt = now;
      if (!shaking && was) calmAt = now;
      was = shaking;
      if (cf && (shaking || now - calmAt < 0.5)) {
        const amp = shaking ? 1 : Math.max(0, 1 - (now - calmAt) / 0.4);
        cones.forEach(([x, z], i) => cf.set(i, x, 0, z, 0, Math.sin(now * 31 + i * 2) * 0.13 * amp, 1, Math.sin(now * 27 + i) * 0.16 * amp));
        cf.done();
      }
      if (dust && H && (shaking || now - calmAt < 1.3)) {
        const cx = H.G.position.x, cz = H.G.position.z, w = H.w / 2 + 0.2, d = H.d / 2 + 0.2, fade = shaking ? 1 : Math.max(0, 1 - (now - calmAt) / 1.2);
        for (let i = 0; i < DN; i++) {
          const k = ((now - quakeAt) * 0.8 + i * 0.37) % 1, side = i % 4, u = ((i * 0.61) % 1) * 2 - 1;
          const x = side === 0 ? cx - w : side === 1 ? cx + w : cx + u * w, z = side === 2 ? cz + d : side === 3 ? cz - d : cz + u * d;
          dust.set(i, x + (side === 0 ? -k : side === 1 ? k : 0) * 0.5, 0.1 + k * 0.7, z + (side === 2 ? k : side === 3 ? -k : 0) * 0.5, i, 0, (0.22 + k * 0.5) * Math.min(1, k * 6) * (1 - k) * 1.8 * fade);
        }
        dust.done();
      } else if (dust && now - calmAt < 1.5) { for (let i = 0; i < DN; i++) dust.set(i, 0, -5, 0, 0, 0, 0); dust.done(); }
      if (birds) {
        perches.forEach(([x, y, z], i) => {
          const want = shaking || now - calmAt < 4 + i ? 1 : 0, sp = want ? 0.55 : 0.4;
          away[i] = st.calm ? 0 : Math.max(0, Math.min(1, away[i] + (want ? dt : -dt) * sp));
          const k = smooth(away[i]), dir = i ? 1 : -1, fly = away[i] > 0 && away[i] < 1;
          birds.set(i, x + dir * k * 7, y + k * 5.5 + (fly ? Math.sin(now * 20) * 0.05 : 0), z - k * 3, fly ? dir * (want ? 1.4 : -1.7) : (i ? -0.6 : 0.5) + Math.sin(now * 0.8 + i * 2) * 0.4, fly ? -0.35 : Math.max(0, Math.sin(now * 2.1 + i * 3) - 0.9) * 3, away[i] >= 1 ? 0 : 1.5);
        });
        birds.done();
      }
      if (sparks) {
        const t = (now + 1.5) % 6.5, on = t < 1.5 && !st.bicCheer;
        for (let i = 0; i < N; i++) {
          const k = (t * 2.6 + i / N) % 1, a = i * 2.4 + Math.floor(t * 2.6 + i / N) * 1.3;
          sparks.set(i, end[0] + Math.cos(a) * k * 0.45, 0.34 + k * 0.55 - k * k * 0.75, end[1] + Math.sin(a) * k * 0.3 + k * 0.15, 0, 0, on ? 0.075 * (1 - k * 0.7) : 0);
        }
        sparks.set(N, end[0], 0.34, end[1], 0, 0, on ? 0.13 + Math.sin(now * 43) * 0.05 : 0);
        sparks.done();
      }
    };
    draw(0, 0);
    st.tick(draw);
  }

  V.bic.life = function (st, kind, f) {
    const L = start(st);
    try { (kind === "lot" ? lot : kind === "room" ? room : yard)(st, L, f); } catch (e) { if (window.console) console.warn("CQ life", e); }   // the scene still plays without its life
  };
})();
