/* My Farm in 3D: the clay farm behind the mini game (js/farm.js). Uses the same stage engine, crops, farmyard,
   and light as the seasons (vg3d.js, scenes-vg.js), and the shared KayKit people (../shared/kk/).

   KIT.farmScene(stageEl) returns null when 3D is not available, and js/farm.js then draws the flat farm.
   Otherwise it returns:
     build(nPlots)        lay out the soil beds, the farmyard, and the truck. Returns where each plot is on the
                          800 by 560 picture, so farm.js can lay see-through buttons over them
     sync(farm, crops)    show the crops, wet soil, and crates as they are now
     player(entry)        build the player's character (a cast entry made by farm.js)
     portrait(entry, small)  a picture of a character for the closet (a canvas)
     walk(i)              the player walks to plot i
     helper(entry, gift)  a career person stands by the truck, and waves while they have a gift to give
     spots()              where the helper is on the picture
     stats(), destroy()

   Budget (docs/ENGINEERING.md section 4): the whole farm is about 30 draw calls. Each crop kind is one instanced
   batch, the beds are one painted patch, and at most 2 people have skeletons. */
(function () {
  const V = KIT.vg3d, T = window.THREE;
  KIT.farmScene = function (stageEl) {
    if (!V || !T || !V.makeStage || /[?&]flat=1/.test(location.search)) return null;
    let st = null;
    try { st = V.makeStage({ stage: stageEl }); } catch (e) { return null; }
    const COLS = 3, BW = 1.95, BD = 1.45, GAP = 0.34, GZ = 0.8, X0 = -5.55, Z0 = -3.6;
    /* Plots 1 to 3 are the middle row, 4 to 6 the front row, and 7 to 9 (bought later) the back row */
    const ROW = [1, 1, 1, 2, 2, 2, 0, 0, 0];
    const bed = (i) => { const c = i % COLS, r = ROW[i], x0 = X0 + c * (BW + GAP), z0 = Z0 + r * (BD + GZ); return { x0, z0, x1: x0 + BW, z1: z0 + BD, cx: x0 + BW / 2, cz: z0 + BD / 2 }; };
    const TRUCK = { x: 4.35, z: -0.9 }, HELPER = [3.2, 2.0], HOME = [-0.6, 3.5];
    const SIZE = 0.62;                       // KayKit people are about 2.3 units tall
    const M4 = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), P3 = new T.Vector3(), S3 = new T.Vector3();
    let nPlots = 0, batches = {}, wet = null, crates = null, people = { player: null, helper: null };
    let lastFarm = null, lastCrops = null;

    /* Leaves only: the same plant with its fruit and blossoms left off, for a crop that is still growing */
    const leavesOnly = (b) => { const g = { p(shape) { if (shape !== "dot") b.p.apply(b, arguments); return g; }, m() { return g; } }; return g; };
    const PUMPKIN = (b) => {
      b.p("puff", "#5F9A44", 0.56, 0.16, 0.52, -0.14, 0.14, 0.1, 0.3).p("puff", "#6DA94E", 0.52, 0.16, 0.48, 0.18, 0.18, -0.14, 1.1).p("puff", "#588F40", 0.42, 0.14, 0.44, 0.04, 0.24, 0.2, 2);
      b.m("pumpkin", 0.36, -0.12, 0, 0.14, 0.5).m("pumpkin", 0.26, 0.2, 0, -0.1, 2);
    };
    const maker = (kind) => kind === "pumpkins" ? PUMPKIN : (V.CROP[kind] || V.CROP.sprout);
    function batch(kind, ripe) {
      const key = kind + (ripe ? "+" : "-");
      if (!batches[key]) {
        const b = V.Builder();
        maker(kind)(ripe ? b : leavesOnly(b));
        const im = new T.InstancedMesh(st.keep(b.geo()), st.mats.crop, 9 * 4);
        im.frustumCulled = false; im.count = 0;
        st.add(im);
        batches[key] = im;
      }
      return batches[key];
    }
    const put = (im, x, z, k, turn) => { im.setMatrixAt(im.count++, M4.compose(P3.set(x, 0.02, z), Q.setFromAxisAngle(UP, turn || 0), S3.set(k, k, k))); };

    function truck() {
      const b = V.Builder(), len = 2.5, deep = 1.5, BED = 0.6, cab = 0.85;
      V.truck(b, { len, deep, bed: BED, cab });
      const m = new T.Mesh(st.keep(b.geo()), st.mats.hard);
      m.position.set(TRUCK.x, 0, TRUCK.z);
      st.add(m);
      /* Crates on the truck bed: up to 12 show, in rows of 3, stacked 2 high */
      const cb = V.Builder();
      cb.m("crate_big", 0.34, 0, 0, 0, 0, 2.0);
      crates = new T.InstancedMesh(st.keep(cb.geo()), st.mats.hard, 12);
      for (let i = 0; i < 12; i++) {
        const layer = Math.floor(i / 6), j = i % 6, cx = TRUCK.x - len / 2 + 0.42 + (j % 3) * 0.72, cz = TRUCK.z - 0.34 + Math.floor(j / 3) * 0.68;
        crates.setMatrixAt(i, M4.compose(P3.set(cx, BED + layer * 0.36, cz), Q.setFromAxisAngle(UP, (i % 2) * 0.12 - 0.06), S3.set(1, 1, 1)));
      }
      crates.count = 0; crates.frustumCulled = false;
      st.add(crates);
      return [TRUCK.x + cab / 2, TRUCK.z + 0.1, 1.9, 0.95];
    }

    const hatBack = V.hatBack;   // the sun hat is pushed back on the farm so faces show (scenes-vg.js)
    /* A person: the body to place, and a tick that plays walk, wave, or idle */
    function person(entry, at, turn) {
      let k;
      try { k = KIT.kkBuild(T, entry, st.mats.hard, "idle", { fast: true }); } catch (e) { return null; }
      hatBack(k);
      k.scale.setScalar(SIZE);
      k.traverse((x) => { x.frustumCulled = false; if (x.geometry) st.keep(x.geometry); if (x.material && x.material !== st.mats.hard) st.keep(x.material); });
      const body = new T.Group();
      body.add(k);
      body.position.set(at[0], 0, at[1]); body.rotation.y = turn || 0;
      const shade = new T.Mesh(st.keep(new T.CircleGeometry(0.42, 14)), st.keep(new T.MeshBasicMaterial({ color: 0x4a3214, transparent: true, opacity: 0.2, depthWrite: false })));
      shade.rotation.x = -Math.PI / 2; shade.position.y = 0.03;
      body.add(shade);
      st.add(body);
      const p = { k, body, clip: "idle", t: Math.random() * 3, shown: -1, to: null, wave: false };
      const SPEED = { idle: 8, walk: 21, wave: 14 };
      p.tick = (dt) => {
        let want = p.wave ? "wave" : "idle";
        if (p.to) {
          const dx = p.to[0] - body.position.x, dz = p.to[1] - body.position.z, d = Math.hypot(dx, dz);
          if (st.calm || d < 0.06) { body.position.x = p.to[0]; body.position.z = p.to[1]; if (p.face !== undefined) body.rotation.y = p.face; p.to = null; }
          else { const step = Math.min(d, dt * 4.2); body.position.x += dx / d * step; body.position.z += dz / d * step; body.rotation.y = Math.atan2(dx, dz); want = "walk"; }
        }
        if (st.calm) { if (p.shown < 0) { p.shown = 0; k.play("idle", 0); } return; }
        if (want !== p.clip) { p.clip = want; p.t = 0; p.shown = -1; }
        p.t += dt;
        const n = KIT.kkClip(p.clip).n, stepBy = p.clip === "idle" ? 1 : 0.5, f = Math.floor(((p.t * SPEED[p.clip]) % n) / stepBy) * stepBy;
        if (f !== p.shown) { p.shown = f; k.play(p.clip, f); }
      };
      return p;
    }
    function drop(key) { const p = people[key]; if (p) { st.root.remove(p.body); people[key] = null; } }

    const api = {
      is3d: true,
      build(n) {
        st.reset();
        batches = {}; people = { player: null, helper: null };
        nPlots = n;
        st.view(V.FARM);
        st.grass();
        /* All the soil beds are painted on one patch of ground */
        const pad = 0.5, ax0 = X0 - pad, az0 = Z0 - pad, ax1 = X0 + COLS * (BW + GAP) - GAP + pad, az1 = Z0 + 3 * (BD + GZ) - GZ + pad, ppu = 40;
        st.patch(ax0, az0, ax1, az1, ppu, (g) => {
          const r = V.rnd(3);
          const rr = (x, y, w, hh, rad) => { g.beginPath(); g.moveTo(x + rad, y); g.arcTo(x + w, y, x + w, y + hh, rad); g.arcTo(x + w, y + hh, x, y + hh, rad); g.arcTo(x, y + hh, x, y, rad); g.arcTo(x, y, x + w, y, rad); g.closePath(); };
          for (let i = 0; i < n; i++) {
            const b = bed(i), x = (b.x0 - ax0) * ppu, y = (b.z0 - az0) * ppu, w = BW * ppu, hh = BD * ppu, e = 7;
            g.shadowColor = "rgba(70,40,10,.45)"; g.shadowBlur = 10; g.shadowOffsetY = 4;
            g.fillStyle = "#7C5539"; rr(x - e, y - e, w + 2 * e, hh + 2 * e, 12); g.fill();
            g.shadowColor = "transparent";
            g.save(); rr(x, y, w, hh, 6); g.clip();
            for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? "#A9754A" : "#9F6B42"; g.fillRect(x + k * w / 4, y, w / 4 + 1, hh); }
            for (let k = 0; k < 26; k++) { g.fillStyle = r() < 0.5 ? "rgba(255,225,180,.14)" : "rgba(70,40,15,.14)"; g.beginPath(); g.arc(x + r() * w, y + r() * hh, 1 + r() * 2.2, 0, 7); g.fill(); }
            g.strokeStyle = "rgba(74,44,20,.45)"; g.lineWidth = 2.5;
            for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + k * w / 4, y); g.lineTo(x + k * w / 4, y + hh); g.stroke(); }
            g.restore();
          }
        });
        /* Dark, wet soil over a watered bed */
        wet = new T.InstancedMesh(st.keep(new T.PlaneGeometry(BW, BD).rotateX(-Math.PI / 2)), st.keep(new T.MeshBasicMaterial({ color: 0x3b2a22, transparent: true, opacity: 0.38, depthWrite: false })), 9);
        wet.count = 0; wet.frustumCulled = false; wet.renderOrder = 0;
        st.add(wet);
        const shade = [truck()];
        V.farmyard(st, { x0: X0 - 1.0, x1: 7.4, z0: Z0 - 2.3, z1: 3.9 }, { seed: 31 });
        st.shadows(shade);
        lastFarm = null;
        return Array.from({ length: n }, (_, i) => {
          const b = bed(i), c = (x, z) => st.project(x, 0, z);
          return { pts: [c(b.x0, b.z0), c(b.x1, b.z0), c(b.x1, b.z1), c(b.x0, b.z1)], mid: c(b.cx, b.cz), top: st.project(b.cx, 1.25, b.cz) };
        });
      },
      sync(farm, CROPS) {
        lastFarm = farm; lastCrops = CROPS;
        Object.keys(batches).forEach((k) => { batches[k].count = 0; });
        let w = 0, total = 0;
        for (let i = 0; i < nPlots; i++) {
          const p = farm.plots[i], b = bed(i);
          if (!p) continue;
          if (p.wet && p.crop) wet.setMatrixAt(w++, M4.compose(P3.set(b.cx, 0.018, b.cz), Q.identity(), S3.set(1, 1, 1)));
          if (!p.crop) continue;
          const c = CROPS[p.crop], ripe = !p.young && !p.rest && p.stage >= c.days;
          if (c.tree) {
            /* One tree to a plot. It is small while it is young, and shows its fruit when it is ready to pick. */
            const k = p.young ? 0.75 + 0.3 * (c.tree - p.young) / c.tree : 1.5;
            put(batch(p.crop, ripe), b.cx, b.cz, k, i);
          } else {
            const first = p.stage === 0, im = first ? batch("sprout", true) : batch(p.crop, ripe);
            const k = first ? 0.8 : ripe ? 0.8 : 0.42 + 0.34 * (p.stage / c.days);
            [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], j) => put(im, b.cx + sx * BW * 0.25, b.cz + sz * BD * 0.24, k, p.crop === "grapes" ? 0 : i * 1.7 + j * 2.1));
          }
        }
        wet.count = w; wet.instanceMatrix.needsUpdate = true;
        Object.keys(batches).forEach((k) => { batches[k].instanceMatrix.needsUpdate = true; });
        Object.keys(farm.bin || {}).forEach((k) => { total += farm.bin[k]; });
        if (crates) crates.count = Math.min(12, total);
      },
      player(entry) {
        const old = people.player, at = old ? [old.body.position.x, old.body.position.z] : HOME, turn = old ? old.body.rotation.y : 0;
        drop("player");
        people.player = person(entry, at, turn);
      },
      walk(i) {
        const p = people.player;
        if (!p) return;
        const b = bed(i);
        p.to = [b.cx + 0.2, b.z1 + 0.42]; p.face = 0;
      },
      helper(entry, gift) {
        if (!entry) { drop("helper"); return; }
        if (!people.helper) people.helper = person(entry, HELPER, -0.35);
        if (people.helper) people.helper.wave = !!gift;
      },
      /* A picture of a character for the closet: the whole body, or the head and shoulders when small */
      portrait(entry, small) {
        let k;
        try { k = KIT.kkBuild(T, entry, st.mats.hard, "idle", { fast: true }); } catch (e) { return null; }
        k.play("idle", 0);                 // seen from the front, so the hat sits level here
        k.traverse((x) => { x.frustumCulled = false; });
        const out = st.picture(k, small ? { w: 124, h: 124, pos: [0.5, 1.75, 4.6], look: [0, 1.62, 0], fov: 22 } : { w: 300, h: 390, pos: [0.9, 1.5, 8.6], look: [0, 1.14, 0], fov: 22 });
        k.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material && x.material !== st.mats.hard) x.material.dispose(); });
        return out;
      },
      spots() { return { helper: st.project(HELPER[0], 1.0, HELPER[1]), helperTop: st.project(HELPER[0], 1.75, HELPER[1]) }; },
      stats: () => st.stats(),
      destroy() { st.destroy(); }
    };
    st.tick((dt) => { if (people.player) people.player.tick(dt); if (people.helper) people.helper.tick(dt); });
    /* st.reset() clears the tick list, so build() puts the people's tick back */
    const build = api.build;
    api.build = function (n) { const out = build(n); st.tick((dt) => { if (people.player) people.player.tick(dt); if (people.helper) people.helper.tick(dt); }); return out; };
    return api;
  };
})();
