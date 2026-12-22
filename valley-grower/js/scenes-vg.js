/* Valley Grower 3D scenes. Each maker below takes the place of a flat picture from art-vg.js
   while a 3D stage is on screen (see vg3d.js). It builds the 3D scene, then gives the mission
   the same kind of SVG pieces the flat picture gave it, so the mission code does not change. */
(function () {
  const { s } = KIT;
  const A = KIT.art, V = KIT.vg3d;
  if (!V || !window.THREE) return;
  const T = window.THREE, K = V.clay;
  const flat = {};
  const swap = (name, fn) => {
    flat[name] = A[name];
    A[name] = function () { return V.stage ? fn(V.stage, ...arguments) : flat[name].apply(A, arguments); };
  };
  const pts = (list) => list.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  const ease = (k) => { k = Math.max(0, Math.min(1, k)); const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
  const noise = (x, y) => K.noise(x, y);
  const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

  /* The usual camera: looking down on the farm from the front, like a tabletop model */
  const FARM = { pos: [0, 11.5, 13.5], look: [0, 0, -0.5], fov: 30, sky: "#7FA85F" };

  V.swap = swap; V.flat = flat; V.FARM = FARM; V.util = { pts, ease, smooth };

  /* The sky and ground used to be one flat picture. In 3D the scene maker that comes next builds them. */
  swap("farmBg", () => s("g", { "aria-hidden": "true" }));

  /* ---------- Crops: each kind is one small clay model, copied for every plant ----------
     Each maker fills a V.Clay() builder with a plant about 1 tall. bare leaves off the fruit and blossoms, for My Farm's
     plants that are still growing. */
  const ball = () => K.sphere(8, 5), small = () => K.sphere(6, 4);
  const trunk = (b, c, h, r) => b.put(K.turn([[r * 0.8, h], [r * 0.75, h * 0.5], [r, h * 0.15], [r * 1.5, 0]], 7), c);
  /* A round tree top: soft lobes, with leaves standing out of it so the edge is not smooth */
  const crown = (b, y, k, dark, lite, seed) => {
    const r = V.rnd(seed), l = [[0, 0, 0, 0.24 * k]];
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + r() * 0.5; l.push([Math.cos(a) * 0.19 * k, -0.03 + r() * 0.08, Math.sin(a) * 0.19 * k, (0.14 + r() * 0.04) * k]); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + r(); l.push([Math.cos(a) * 0.1 * k, 0.15 * k, Math.sin(a) * 0.1 * k, 0.14 * k]); }
    b.put(K.blob(l, dark, lite, 16, 10), null, 0, y, 0);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, e = 0.1 + (i % 4) * 0.28, c = Math.cos(e); b.put(K.leaf(2), K.blend(K.rgb(dark), K.rgb(lite), 0.45 + r() * 0.55), Math.cos(a) * c * 0.27 * k, y + Math.sin(e) * 0.24 * k - 0.03, -Math.sin(a) * c * 0.27 * k, a, 0, e * 0.8, 0.15 * k, 0.14, 0.12 * k); }
  };
  const CROP = {
    almonds(b, bare) {
      trunk(b, "#8A5A3C", 0.66, 0.055); crown(b, 0.76, 1.05, "#4F8A41", "#A3CF6A", 3);
      if (!bare) [[-0.22, 0.95, 0.2], [0.2, 1.0, 0.16], [0, 1.09, 0], [-0.3, 0.74, 0.24], [0.32, 0.78, 0.14], [0.04, 0.82, 0.36], [0.27, 0.93, -0.2], [-0.12, 1.04, -0.16], [0.17, 0.66, 0.32]].forEach(([x, y, z], i) => { const c = i % 3 ? "#FFE3EC" : "#FFC9D9"; for (let k = 0; k < 4; k++) { const a = k * 1.571 + i; b.put(small(), c, x + Math.cos(a) * 0.036, y, z + Math.sin(a) * 0.036, 0, 0, 0, 0.075, 0.05, 0.075); } b.put(small(), "#F2A23A", x, y + 0.02, z, 0, 0, 0, 0.045); });
    },
    oranges(b, bare) {
      trunk(b, "#7A5338", 0.66, 0.055); crown(b, 0.74, 1.1, "#256038", "#6BAA4C", 8);
      if (!bare) [[-0.24, 0.9, 0.22], [0.22, 0.95, 0.2], [-0.31, 0.62, 0.24], [0.33, 0.66, 0.16], [0.02, 0.7, 0.35], [0.03, 1.07, 0.06], [-0.05, 0.92, -0.26], [0.3, 0.86, -0.12]].forEach(([x, y, z], i) => b.put(ball(), i % 3 ? "#F68B1F" : "#FFA63A", x, y, z, 0, 0, 0, 0.155));
    },
    tomatoes(b, bare) {
      b.put(K.tube([[0.03, 0, -0.03], [0.03, 0.82, -0.03]], 0.022, 5), "#C79A63");
      K.sprig(b, [[0.1, 6, 0.34, 0.3, 0.15], [0.24, 6, 0.36, 0.3, 0.3], [0.4, 6, 0.32, 0.27, 0.42], [0.56, 5, 0.25, 0.22, 0.6], [0.68, 4, 0.17, 0.16, 0.95]], "#2F7A35", "#8CCB55", 4);
      if (!bare) [[-0.2, 0.32, 0.24], [0.24, 0.4, 0.17], [0.03, 0.2, 0.3], [0.18, 0.58, 0.14], [-0.17, 0.53, 0.14], [0.0, 0.42, 0.24], [-0.26, 0.2, 0.06]].forEach(([x, y, z], i) => b.put(ball(), i % 3 ? "#E5412F" : "#F2653F", x, y, z, 0, 0, 0, 0.15, 0.135, 0.15));
    },
    peppers(b, bare) {
      K.sprig(b, [[0.08, 6, 0.32, 0.26, 0.2], [0.22, 6, 0.33, 0.25, 0.38], [0.38, 6, 0.28, 0.22, 0.5], [0.52, 5, 0.2, 0.17, 0.8]], "#4A8A34", "#B2D85E", 6);
      if (!bare) [[-0.22, 0.28, 0.22, 0], [0.24, 0.32, 0.15, 1], [0.03, 0.2, 0.31, 0], [0.19, 0.5, 0.15, 0], [-0.17, 0.48, 0.13, 1], [-0.02, 0.4, 0.23, 1]].forEach(([x, y, z, c]) => b.put(K.turn([[0, 0.06], [0.05, 0.055], [0.062, 0], [0.045, -0.1], [0, -0.17]], 7), c ? "#FFC63B" : "#E23E2E", x, y, z, x * 3, 0.15).put(K.turn([[0.012, 0.1], [0.018, 0.05]], 5), "#4E8B3A", x, y, z));
    },
    squash(b, bare) {
      K.sprig(b, [[0.05, 5, 0.46, 0.42, 0.2], [0.12, 5, 0.4, 0.38, 0.5], [0.16, 3, 0.26, 0.26, 0.85]], "#3E7E36", "#8FC75A", 7);
      if (!bare) {
        [[-0.2, 0.1, 0.3, 0.5, 1], [0.24, 0.1, 0.22, -0.7, 0.92], [0.0, 0.1, -0.34, 1.5, 0.85]].forEach(([x, y, z, ry, k]) => b.put(K.turn([[0, 0.2], [0.05, 0.19], [0.06, 0.08], [0.095, -0.08], [0.07, -0.17], [0, -0.2]], 9), "#FFCB3D", x, y, z, ry, 1.5, 0, k).put(K.turn([[0.022, 0.25], [0.03, 0.18]], 5), "#6C9A3C", x, y, z, ry, 1.5, 0, k));
        for (let k = 0; k < 5; k++) b.put(K.leaf(2), "#FFB52E", 0.03, 0.36, 0.02, k * 1.257, 0, 0.5, 0.13, 0.13, 0.1);
      }
    },
    grapes(b, bare) {
      trunk(b, "#7E5238", 0.86, 0.036); b.box("#A9784C", 0.92, 0.05, 0.05, 0, 0.84, 0, 0, 0, 0, 0.012);
      b.put(K.blob([[0, 0, 0, 0.17], [0.24, 0, 0.02, 0.15], [-0.24, 0, -0.02, 0.15], [0.1, 0.05, 0.1, 0.12], [-0.12, 0.05, -0.08, 0.13]], "#3F7D3A", "#9ACB5C", 14, 7), null, 0, 0.88, 0);
      const r = V.rnd(5); for (let i = 0; i < 18; i++) b.put(K.leaf(2), K.blend(K.rgb("#4C8D3E"), K.rgb("#B0D968"), r()), (r() - 0.5) * 0.74, 0.8 + r() * 0.22, (i % 2 ? 1 : -1) * (0.05 + r() * 0.12), (i % 2 ? -1.571 : 1.571) + (r() - 0.5), 0, 0.3 - r() * 0.7, 0.24, 0.24, 0.24);
      if (!bare) [[-0.24, 0.66, 0.17], [0.05, 0.62, 0.2], [0.29, 0.67, 0.15], [0.02, 0.64, -0.18]].forEach(([x, y, z], i) => [[0, 0, 0], [0.06, 0.01, 0.01], [-0.06, 0, 0.01], [0.03, -0.07, 0.03], [-0.03, -0.07, 0.02], [0, -0.14, 0.02], [0.01, -0.03, 0.05]].forEach(([dx, dy, dz], j) => b.put(small(), (i + j) % 3 ? "#7B3FA0" : "#9A5AC0", x + dx, y + dy, z + dz, 0, 0, 0, 0.098)));
    },
    sprout(b) {
      b.put(K.tube([[0, 0, 0], [0.01, 0.16, 0], [0, 0.27, 0]], 0.018, 5), "#6FAE4C");
      [[0, 0.27, 0.3, 0.5], [3.14, 0.27, 0.28, 0.6], [1.6, 0.17, 0.2, 0.4], [4.6, 0.15, 0.18, 0.4]].forEach(([a, y, l, t], i) => b.put(K.leaf(), i % 2 ? "#86C552" : "#A6DA66", 0, y, 0, a, 0, t, l, l, l * 0.8));
    }
  };
  /* Plants per row. Row crops are packed closer than trees. */
  const PER = { almonds: 5, oranges: 5, grapes: 6, tomatoes: 7, peppers: 7, squash: 6, sprout: 7 };
  const cropGeo = (st, kind, bare) => { const b = V.Clay(); (CROP[kind] || CROP.sprout)(b, bare); return st.keep(b.geo()); };
  V.cropGeo = cropGeo;
  V.CROP = CROP;   // My Farm (js/farm-scene.js) grows the same plants

  /* A Sierra Nevada peak with a snow cap, for the row of peaks that a tall stage shows behind the hills */
  V.peak = (b, x, z, hgt, wide, turn) => {
    b.p("cone", "#8E9AA8", wide, hgt, wide, x, hgt / 2, z, turn).p("cone", "#FBF7EE", wide * 0.4, hgt * 0.38, wide * 0.4, x, hgt * 0.815, z, turn);
    b.p("cone", "#7F8C9B", wide * 0.7, hgt * 0.62, wide * 0.7, x + wide * 0.36, hgt * 0.31, z + wide * 0.2, turn + 1).p("cone", "#98A4B1", wide * 0.6, hgt * 0.5, wide * 0.6, x - wide * 0.38, hgt * 0.25, z + wide * 0.24, turn + 2);
  };
  /* ---------- Life on the farm: a windmill that turns, chimney smoke, hens, birds, and butterflies ----------
     Small and slow on purpose, and always outside the field, so the math stays the thing to look at.
     With reduce motion on, everything here stands still. */
  /* The windmill. b is the V.Clay() builder for the part that stands still. The sails are their own mesh, so they can turn. */
  V.windmill = function (st, b, size, x, z, ry) {
    b.at(x, 0, z, ry, size, K.mill);
    const turn = new T.Group(), sails = new T.Mesh(st.keep(K.sails(V.Clay()).geo()), K.mat(st, { side: T.DoubleSide, key: "sail" })), hub = K.mill.hub;
    turn.position.set(x, 0, z); turn.rotation.y = ry; turn.scale.setScalar(size); sails.position.set(hub[0], hub[1], hub[2]); sails.rotation.z = 0.35;
    turn.add(sails); st.add(turn);
    if (!st.calm) st.tick((dt) => { sails.rotation.z -= dt * 0.45; });
    return sails;
  };
  /* A few copies of one small clay piece that each move by themselves. One draw call. set(i, x, y, z, ry, rx, size, rz) places a copy.
     Tinted copies need a material of their own: this version of three.js cannot share one between tinted and plain copies. */
  function flock(st, piece, n, tints) {
    const im = new T.InstancedMesh(st.keep(piece(V.Builder()).geo()), tints ? st.skin ? K.mat(st, { key: "flock" }) : st.keep(new T.MeshLambertMaterial({ vertexColors: true })) : st.mats.hard, n), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), sc = new T.Vector3(), c = new T.Color();
    im.frustumCulled = false;
    if (tints) for (let i = 0; i < n; i++) im.setColorAt(i, c.set(tints[i % tints.length]));
    st.add(im);
    return { im, set(i, x, y, z, ry, rx, size, rz) { im.setMatrixAt(i, m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0, "YXZ")), sc.set(size, size, size))); }, done() { im.instanceMatrix.needsUpdate = true; } };
  }
  V.flock = flock;
  /* Soft puffs that rise from a point, grow, and fade to nothing (chimney smoke) */
  V.smoke = function (st, x, y, z, size) {
    const N = 5, f = flock(st, (b) => b.p("puff", "#F6F1E7", 1, 0.9, 1, 0, 0, 0), N);
    f.im.userData.noCast = true;
    const draw = (now) => {
      for (let i = 0; i < N; i++) {
        const k = (now * 0.16 + i / N) % 1;
        f.set(i, x + Math.sin(k * 3 + i * 2) * 0.12 * size + k * k * 0.5 * size, y + k * 1.7 * size, z, i * 1.7, 0, size * (0.2 + k * 0.62) * Math.min(1, (1 - k) * 2.6));
      }
      f.done();
    };
    draw(0.4);
    if (!st.calm) st.tick((dt, now) => draw(now));
  };
  /* The small animals. Each maker adds one animal to a builder, standing at the middle and facing +z. */
  const Y = V.yard = {
    /* A hen, about half a unit tall. In the scenes the copies are tinted, so the white parts take each hen's color.
       The reference viewer passes a color to see one hen by itself. */
    hen(b, c) {
      c = c || "#FFFFFF";
      b.p("puff", c, 0.3, 0.28, 0.4, 0, 0.26, -0.02).p("bit", c, 0.22, 0.22, 0.2, 0, 0.36, -0.2, 0, -0.5);     // body and tail
      b.p("bit", c, 0.19, 0.2, 0.19, 0, 0.45, 0.16).p("bit", "#F2EBDD", 0.08, 0.2, 0.26, 0.15, 0.27, -0.03).p("bit", "#F2EBDD", 0.08, 0.2, 0.26, -0.15, 0.27, -0.03);   // head and wings
      b.p("dot", "#D9463A", 0.07, 0.1, 0.13, 0, 0.56, 0.15).p("dot", "#D9463A", 0.06, 0.08, 0.06, 0, 0.36, 0.24);            // comb and wattle
      b.p("cone", "#EDA63A", 0.08, 0.12, 0.08, 0, 0.44, 0.28, 0, Math.PI / 2);                                              // beak
      b.p("dot", "#3A2A20", 0.04, 0.04, 0.04, 0.085, 0.48, 0.21).p("dot", "#3A2A20", 0.04, 0.04, 0.04, -0.085, 0.48, 0.21);
      b.p("post", "#EDA63A", 0.035, 0.14, 0.035, 0.07, 0.07, 0).p("post", "#EDA63A", 0.035, 0.14, 0.035, -0.07, 0.07, 0);
      return b;
    },
    /* A small songbird that sits on the fence */
    bird(b, c) {
      c = c || "#FFFFFF";
      b.p("bit", c, 0.2, 0.2, 0.28, 0, 0.13, 0).p("bit", c, 0.16, 0.16, 0.16, 0, 0.25, 0.09);
      b.p("dot", "#F6EAD2", 0.15, 0.13, 0.2, 0, 0.09, 0.04);                                                                  // pale belly
      b.p("box", "#D8D8D8", 0.09, 0.03, 0.2, 0, 0.14, -0.2, 0, 0.35);                                                         // tail
      b.p("cone", "#EDA63A", 0.05, 0.08, 0.05, 0, 0.25, 0.2, 0, Math.PI / 2);
      b.p("dot", "#2A2320", 0.035, 0.035, 0.035, 0.06, 0.28, 0.14).p("dot", "#2A2320", 0.035, 0.035, 0.035, -0.06, 0.28, 0.14);
      return b;
    },
    /* One butterfly wing, hinged along its inner edge. Two copies make a butterfly. */
    wing(b) { b.p("dot", "#FFFFFF", 0.16, 0.025, 0.2, 0.085, 0, 0.03).p("dot", "#FFFFFF", 0.12, 0.025, 0.13, 0.07, 0, -0.1); return b; },
    /* A whole butterfly with its wings half up, for the reference viewer */
    butterfly(b, c) {
      [1, -1].forEach((sd) => b.p("dot", c, 0.16, 0.025, 0.2, sd * 0.075, 0.04, 0.03, 0, 0, sd * 0.55).p("dot", c, 0.12, 0.025, 0.13, sd * 0.06, 0.035, -0.1, 0, 0, sd * 0.55));
      return b;
    },
    HENS: ["#FBF6EA", "#C98B55", "#F3E2C4"], BIRDS: ["#4F86C6", "#D9604F"], WINGS: ["#F2A03C", "#F6D365", "#FBF4E6"]
  };
  /* Hens peck and wander inside a small circle, birds sit on fence posts and hop to the next one, butterflies drift over the flowers. */
  function life(st, o) {
    const r = V.rnd(o.seed * 7 + 3), calm = st.calm;
    if (o.hens) {
      const [cx, cz, rad] = o.hens, N = rad < 0.8 ? 2 : 3, f = flock(st, Y.hen, N, Y.HENS);
      const hens = Array.from({ length: N }, (_, i) => { const a = i * (N > 2 ? 2.1 : 3.1) + r(); return { x: cx + Math.cos(a) * rad * 0.62, z: cz + Math.sin(a) * rad * 0.62, ry: r() * 6.3, mode: i === 1 ? "peck" : "stand", t: 1 + r() * 3, tx: 99, tz: 99, age: r() * 5 }; });
      const draw = (dt) => {
        hens.forEach((q, i) => {
          q.t -= dt; q.age += dt;
          let dip = 0, hop = 0;
          if (q.mode === "walk") {
            const dx = q.tx - q.x, dz = q.tz - q.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
            let da = want - q.ry; da = Math.atan2(Math.sin(da), Math.cos(da));
            q.ry += da * Math.min(1, dt * 6);
            if (d < 0.06) { q.mode = "peck"; q.t = 1.6 + r() * 2.4; } else { const sp = Math.min(d, dt * 0.55); q.x += dx / d * sp; q.z += dz / d * sp; hop = Math.abs(Math.sin(q.age * 11)) * 0.03; dip = Math.sin(q.age * 11) * 0.06; }
          } else if (q.mode === "peck") {
            dip = Math.max(0, Math.sin(q.age * 7)) * 0.75;
            if (q.t <= 0) { q.mode = "stand"; q.t = 0.8 + r() * 2.2; }
          } else if (q.t <= 0) {
            const a = r() * 6.3, d = Math.sqrt(r()) * rad, tx = cx + Math.cos(a) * d, tz = cz + Math.sin(a) * d;
            if (hens.some((w) => w !== q && (Math.hypot(w.x - tx, w.z - tz) < 0.75 || Math.hypot(w.tx - tx, w.tz - tz) < 0.75))) q.t = 0.4;
            else { q.tx = tx; q.tz = tz; q.mode = "walk"; }
          }
          f.set(i, q.x, hop, q.z, q.ry, dip, 1.3 + (i % 2) * 0.15);
        });
        f.done();
      };
      draw(0);
      if (!calm) st.tick(draw);
          }
    if (o.posts && o.posts.length > 2) {
      const N = 2, f = flock(st, Y.bird, N, Y.BIRDS), posts = o.posts, TOP = 0.61;
      const birds = [Math.floor(posts.length * 0.36), Math.floor(posts.length * 0.62)].map((at, i) => ({ at, from: at, k: 1, t: 3 + i * 4 + r() * 3, ry: i ? -0.5 : 0.4, age: r() * 4 }));
      const draw = (dt) => {
        birds.forEach((q, i) => {
          q.t -= dt; q.age += dt;
          if (q.k < 1) q.k = Math.min(1, q.k + dt * 1.6);
          else if (q.t <= 0) {
            const lo = Math.floor(posts.length * 0.25), hi = Math.ceil(posts.length * 0.75), step = r() < 0.5 ? -1 : 1, to = Math.max(lo, Math.min(hi, q.at + step));
            const taken = birds.some((o2) => o2 !== q && o2.at === to);
            q.t = 4 + r() * 7;
            if (to !== q.at && !taken) { q.from = q.at; q.at = to; q.k = 0; } else q.ry = (r() - 0.5) * 1.6;
          }
          const a = posts[q.from], c = posts[q.at], k = smooth(q.k), fly = q.k < 1;
          const look = fly ? (c[0] > a[0] ? Math.PI / 2 : -Math.PI / 2) : q.ry + Math.sin(q.age * 0.9) * 0.25;
          f.set(i, a[0] + (c[0] - a[0]) * k, TOP + Math.sin(k * Math.PI) * 0.45, a[1] + (c[1] - a[1]) * k, look, fly ? -0.3 : Math.max(0, Math.sin(q.age * 2.3) - 0.9) * 3, 1.5);
        });
        f.done();
      };
      draw(0);
      if (!calm) st.tick(draw);
    }
    if (o.flowers && o.flowers.length) {
      const N = Math.min(3, o.flowers.length), f = flock(st, Y.wing, N * 2, [Y.WINGS[0], Y.WINGS[0], Y.WINGS[1], Y.WINGS[1], Y.WINGS[2], Y.WINGS[2]]);
      const spots = o.flowers.slice(0, N).map(([x, z], i) => ({ x, z, ph: r() * 6.3, sp: 0.5 + r() * 0.3, flap: 13 + i * 2 }));
      const draw = (now) => {
        spots.forEach((q, i) => {
          const t = now * q.sp + q.ph, x = q.x + Math.sin(t) * 0.7 + Math.sin(t * 2.3) * 0.2, z = q.z + Math.sin(t * 0.8 + 1) * 0.45, y = 0.55 + Math.sin(t * 1.7) * 0.16 + Math.sin(t * 3.1) * 0.05;
          const ry = Math.atan2(Math.cos(t) * 0.7, Math.cos(t * 0.8 + 1) * 0.36), up = 0.35 + (Math.sin(now * q.flap + i) * 0.5 + 0.5) * 0.95;
          f.set(i * 2, x, y, z, ry, 0, 1.6, up); f.set(i * 2 + 1, x, y, z, ry, 0, 1.6, Math.PI - up);
        });
        f.done();
      };
      draw(1.3);
      if (!calm) st.tick((dt, now) => draw(now));
    }
  }

  /* ---------- The farm truck: a flatbed with slatted wood sides (the harvest truck, and the truck on My Farm) ----------
     o: { len, deep, bed, cab } are the length and depth of the bed, the height of its floor, and the length of the cab.
     The middle of the bed is at x = 0 and the truck faces +x. The near side of the bed stays open so the crates show.
     Returns how far the nose reaches past the middle. */
  V.truck = function (b, o) {
    const len = o.len, deep = o.deep, BED = o.bed, cab = o.cab, k = BED / 0.78, RED = o.color || "#D9604F", DEEP = "#B94A3C";
    const WOOD = "#B98A5C", RAIL = "#C99A6A", PLANK = "#A87B50", DARK = "#4A3F3A", CREAM = "#F3E6D0", GLASS = "#BFE0EA", STEEL = "#9AA3A8";
    const R = 0.37 * k, c0 = len / 2 + 0.05, c1 = c0 + cab, hood = 0.62 * k, nose = c1 + hood, hz = deep / 2;
    /* Frame, bed floor with plank lines, and a skirt under each side */
    b.p("box", DARK, len + cab + hood * 0.6, 0.14 * k, deep * 0.46, (cab + hood * 0.6) / 2, BED - 0.3 * k, 0);
    b.p("box", WOOD, len + 0.1, 0.16 * k, deep, 0, BED - 0.08 * k, 0);
    for (let i = 1; i < 5; i++) b.p("box", PLANK, len, 0.02, 0.03, 0, BED - 0.006, -hz + i * deep / 5);
    [-1, 1].forEach((sd) => b.p("box", "#8A6A4A", len * 0.98, 0.13 * k, 0.07, 0, BED - 0.2 * k, sd * (hz - 0.05)));
    /* Slatted rails: the far side, the tailgate, and a taller headboard behind the cab */
    const slats = (x0, z0, x1, z1, high, n) => {
      const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx);
      for (let i = 0; i <= n; i++) b.p("box", WOOD, 0.09, high, 0.09, x0 + dx * i / n, BED + high / 2 - 0.02, z0 + dz * i / n, ry);
      [0.3, 0.72].forEach((h) => b.p("box", RAIL, L + 0.06, high * 0.24, 0.06, (x0 + x1) / 2, BED + high * h, (z0 + z1) / 2, ry));
    };
    slats(-len / 2, -hz, len / 2, -hz, 0.56 * k, 6);
    slats(-len / 2, -hz, -len / 2, hz, 0.5 * k, 3);
    slats(len / 2 - 0.02, -hz, len / 2 - 0.02, hz, 0.78 * k, 3);
    [-1, 1].forEach((sd) => b.p("dot", "#C0392B", 0.1 * k, 0.12 * k, 0.12 * k, -len / 2 - 0.05, BED - 0.2 * k, sd * hz * 0.82));
    /* Cab: a lower body, a smaller cabin with windows on top, a cream roof, and a door on each side */
    const cx = (c0 + c1) / 2, cw = deep * 0.94;
    b.p("box", RED, cab, 0.8 * k, cw, cx, 0.72 * k, 0);
    b.p("box", RED, cab * 0.9, 0.62 * k, cw * 0.9, cx - cab * 0.03, 1.4 * k, 0);
    b.p("box", CREAM, cab * 0.98, 0.1 * k, cw * 0.96, cx - cab * 0.03, 1.74 * k, 0);
    b.p("box", GLASS, 0.07, 0.42 * k, cw * 0.74, cx + cab * 0.42, 1.42 * k, 0, 0, 0, 0.12);
    b.p("box", GLASS, 0.05, 0.3 * k, cw * 0.5, cx - cab * 0.48, 1.44 * k, 0);
    [-1, 1].forEach((sd) => {
      b.p("box", GLASS, cab * 0.56, 0.4 * k, 0.05, cx - cab * 0.02, 1.43 * k, sd * cw * 0.45);
      b.p("box", DEEP, cab * 0.66, 0.62 * k, 0.03, cx - cab * 0.02, 0.76 * k, sd * (cw / 2 + 0.004));          // door panel
      b.p("box", CREAM, 0.12 * k, 0.04 * k, 0.03, cx - cab * 0.22, 0.98 * k, sd * (cw / 2 + 0.02));           // handle
      b.p("box", DARK, 0.05, 0.16 * k, 0.12 * k, cx + cab * 0.4, 1.3 * k, sd * (cw / 2 + 0.07 * k));          // mirror
      b.p("box", CREAM, cab + hood * 0.9, 0.05 * k, 0.03, cx + hood * 0.45, 1.1 * k, sd * (cw / 2 + 0.002));  // stripe
    });
    /* Hood, grille, headlights, bumper, and the exhaust stack */
    b.p("box", RED, hood, 0.66 * k, cw * 0.88, c1 + hood / 2 - 0.05, 0.69 * k, 0);
    b.p("box", DEEP, hood * 0.7, 0.05 * k, cw * 0.5, c1 + hood / 2 - 0.06, 1.03 * k, 0);
    b.p("box", DARK, 0.06, 0.36 * k, cw * 0.44, nose - 0.04, 0.72 * k, 0);
    [0.62, 0.72, 0.82].forEach((y) => b.p("box", STEEL, 0.07, 0.03 * k, cw * 0.4, nose - 0.03, y * k, 0));
    [-1, 1].forEach((sd) => { b.p("cyl", CREAM, 0.22 * k, 0.08, 0.22 * k, nose - 0.04, 0.76 * k, sd * cw * 0.33, 0, 0, Math.PI / 2); b.p("bit", "#F6D365", 0.16 * k, 0.16 * k, 0.16 * k, nose, 0.76 * k, sd * cw * 0.33); });
    b.p("box", CREAM, 0.13 * k, 0.17 * k, cw * 0.98, nose + 0.05 * k, 0.42 * k, 0);
    b.p("cyl", STEEL, 0.1 * k, 1.0 * k, 0.1 * k, c0 - 0.02, 1.45 * k, -cw * 0.42).p("cyl", DARK, 0.13 * k, 0.12 * k, 0.13 * k, c0 - 0.02, 1.96 * k, -cw * 0.42);
    /* Wheels with hubs, and a guard over each */
    [-len / 2 + 0.75 * k, len / 2 - 0.6 * k, c1 + 0.1 * k].forEach((x, i) => [-1, 1].forEach((sd) => {
      const z = sd * deep * 0.46;
      b.p("cyl", DARK, R * 2, 0.3 * k, R * 2, x, R, z, 0, Math.PI / 2).p("cyl", "#CFC2B0", R * 0.95, 0.33 * k, R * 0.95, x, R, z, 0, Math.PI / 2).p("dot", RED, R * 0.4, R * 0.4, 0.1 * k, x, R, z + sd * 0.15 * k);
      if (i === 2) b.p("box", RED, R * 2 + 0.26 * k, 0.1 * k, 0.34 * k, x, R * 2 + 0.07 * k, z).p("box", RED, 0.1 * k, 0.3 * k, 0.34 * k, x - R - 0.1 * k, R * 2 - 0.06 * k, z, 0, 0, -0.35);
    }));
    return nose + 0.12 * k;
  };

  /* ---------- A career person standing in a scene, from the shared character kit ----------
     o: { size, turn, y, hat, lean }. The game's people are about 2.3 units tall before size. Returns null when the kit is not
     loaded. show(clip, dt) plays idle, walk, wave, or cheer, and does nothing when reduce motion is on. */
  V.hatBack = function (k) {
    /* The camera looks down on the farm, so the wide sun hat worn level hides the whole face. On the farm, the sun
       hat is pushed back: it tips up at the front, hinged at the back of the head (Chris, 2026-12-13). Caps and
       hard hats are small enough to show the face, so they sit level on the head (Chris, 2026-12-16). */
    const BRIM = 1.88, tip = -0.62, py = BRIM, pz = -0.34;
    k.children.forEach((holder) => {
      const inner = holder.children && holder.children[0], dome = inner && inner.children && inner.children[0];
      if ((holder.name || "").indexOf("sunhat") !== 0) return;
      if (!dome || !dome.geometry || dome.geometry.type !== "SphereGeometry" || Math.abs(dome.position.y - BRIM) > 0.08 || dome.scale.x < 1.1) return;
      inner.rotation.x = tip;
      inner.position.set(0, py - (py * Math.cos(tip) - pz * Math.sin(tip)), pz - (py * Math.sin(tip) + pz * Math.cos(tip)));
    });
  };
  V.person = function (st, id, x, z, o) {
    o = o || {};
    const entry = (window.CAST || []).find((c) => c.id === id);
    if (!entry || !KIT.kkBuild) return null;
    let k;
    try { k = KIT.kkBuild(T, entry, st.mats.hard, "idle", { fast: true }); } catch (e) { return null; }
    if (o.hat !== false) V.hatBack(k);
    K.tone(st, k);
    k.scale.setScalar(o.size || 0.62);
    k.traverse((q) => { q.frustumCulled = false; if (q.geometry) st.keep(q.geometry); if (q.material && q.material !== st.mats.hard) st.keep(q.material); });
    const body = new T.Group(), size = o.size || 0.62;
    body.add(k);
    if (o.lean) k.rotation.x = -o.lean;   // lean back a little, so the face shows to a camera that looks down
    if (o.shade !== false && !st.skin) {
      const shade = new T.Mesh(st.keep(new T.CircleGeometry(0.68 * size, 14)), st.keep(new T.MeshBasicMaterial({ color: 0x4a3214, transparent: true, opacity: 0.2, depthWrite: false })));
      shade.rotation.x = -Math.PI / 2; shade.position.y = 0.03; body.add(shade);
    }
    body.position.set(x, o.y || 0, z); body.rotation.y = o.turn || 0; st.add(body);
    k.play("idle", 0);
    const SPEED = { idle: 8, walk: 21, wave: 14, cheer: 14 }, p = { k, body, clip: "idle", t: 0, shown: -1 };
    p.show = (want, dt) => {
      if (st.calm) return;
      if (want !== p.clip) { p.clip = want; p.t = 0; p.shown = -1; }
      p.t += dt;
      const n = KIT.kkClip(p.clip).n, by = p.clip === "idle" ? 1 : 0.5, f = Math.floor(((p.t * SPEED[p.clip]) % n) / by) * by;
      if (f !== p.shown) { p.shown = f; k.play(p.clip, f); }
    };
    return p;
  };

  /* A split-rail fence along x at depth z: a post every 1.3, and two rails. Returns where the posts are. b is a V.Clay(). */
  V.fence = function (b, z, x0, x1) {
    const at = [], r = V.rnd(17), WOOD = ["#C1915F", "#B5834F", "#CB9E6B"];
    for (let x = x0; x <= x1 + 0.01; x += 1.3) {
      b.put(K.turn([[0, 0.63], [0.05, 0.62], [0.068, 0.58], [0.07, 0.3], [0.078, -0.03]], 8), WOOD[at.length % 3], x, 0, z, r() * 6, (r() - 0.5) * 0.06, (r() - 0.5) * 0.06);
      if (x + 1.3 <= x1 + 0.01) [0.44, 0.24].forEach((y, i) => b.box(WOOD[(at.length + i + 1) % 3], 1.42, 0.075, 0.055, x + 0.65, y + (r() - 0.5) * 0.02, z + (at.length % 2 ? 0.035 : -0.035), 0, 0, (r() - 0.5) * 0.035, 0.024));
      at.push(x);
    }
    return at;
  };

  /* ---------- The farmyard around a field: the land, fence, trees, windmill, farmhouse, and tools ----------
     box is the part of the ground to keep clear: { x0, x1, z0, z1 }.
     o: { seed, fence, life, around, dirt(x, z) for bare ground, rub for more soft dark places, back: how far behind the
     box the buildings stand }. Nothing is set down where its leaves would touch something else. */
  const PINE = 0.35, OAK = 0.41, BUSH_R = 0.42;   // how far the leaves reach, at size 1
  const { crate, bale } = K;
  function farmyard(st, box, o) {
    o = o || {};
    const solid = V.Clay(), hard = V.Builder(), r = V.rnd(o.seed || 5), rub = (o.rub || []).slice(), taken = [], out = st.outside();
    const free = (x, z, rad) => !(x > box.x0 - rad && x < box.x1 + rad && z > box.z0 - rad && z < box.z1 + rad) && !taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < t[2] + rad);
    const claim = (x, z, rad, dark) => { taken.push([x, z, rad]); if (dark) rub.push([x, z, rad * 1.35, dark]); };
    const zb = box.z0, posts = [];
    /* A split-rail fence behind the field */
    if (o.fence !== false) {
      const fz = zb - 1.0;
      V.fence(solid, fz, -14.3, 14.3).forEach((x) => { rub.push([x, fz, 0.26, 0.5]); if (Math.abs(x) < 9) posts.push([x, fz]); });
      for (let x = -14.3; x < 14.4; x += 0.65) taken.push([x, fz, 0.12]);
    }
    /* Buildings, with a path from the farmhouse door to the fence */
    const wm = [-6.6, zb - 4.4], hm = [6.4, zb - 4.3], RY = -0.42, HK = 1.5, cs = Math.cos(RY), sn = Math.sin(RY), yard = (x, z) => [hm[0] + (x * cs + z * sn) * HK, hm[1] + (-x * sn + z * cs) * HK];
    V.windmill(st, solid, 1.22, wm[0], wm[1], 0.5); claim(wm[0], wm[1], 1.5, 0.8);
    solid.at(hm[0], 0, hm[1], RY, HK, K.house); claim(hm[0], hm[1], 1.95, 0.85);
    const door = yard(0.24, 1.15), gate = [door[0] - 1.1, zb - 1.0], path = K.path([door, [door[0] - 0.7, (door[1] + gate[1]) / 2], gate], 0.42), lane = K.path([[wm[0] + 0.55, wm[1] + 1.1], [wm[0] + 1.3, wm[1] + 2.0], [-3, zb - 1.9], [1.5, zb - 1.75], gate], 0.3);
    [door, [door[0] - 0.6, (door[1] + gate[1]) / 2], gate].forEach(([x, z]) => claim(x, z, 0.5));
    /* Tools and harvest by the farmhouse */
    { const p = yard(1.25, 0.5); if (free(p[0], p[1], 0.2)) { solid.at(p[0], 0, p[1], 0, 1.5, K.barrel); claim(p[0], p[1], 0.32, 0.6); } }
    [[2.7, zb - 2.7, 0.4, 0], [3.35, zb - 2.45, -0.3, 0], [3.05, zb - 2.6, 0.1, 1]].forEach(([x, z, ry, up]) => solid.at(x, up * 0.44, z, ry, 1.35, bale)); claim(3.0, zb - 2.6, 0.75, 0.7);
    [[9.3, zb - 1.75, 0.3], [9.85, zb - 1.9, -0.2]].forEach(([x, z, ry]) => { solid.at(x, 0, z, ry, 1.5, crate); claim(x, z, 0.34, 0.6); }); solid.at(9.55, 0.3, zb - 1.82, 0.1, 1.5, crate);
    [["wheelbarrow", 0.55, -3.6, zb - 2.5, 0.9], ["sack", 0.32, 8.3, zb - 1.75, 0.4], ["well", 1.35, 0.1, zb - 3.4, 0.3], ["watertower", 3.4, -10.4, zb - 2.8, 0.2]].forEach(([n, hgt, x, z, ry]) => { hard.m(n, hgt, x, 0, z, ry); claim(x, z, n === "well" ? 0.8 : n === "watertower" ? 1.0 : 0.42, 0.6); });
    /* The hens get a clear patch of ground: beside the field when there is room, or else by the farmhouse door */
    const side = box.x1 < 5.6, hens = o.life === false ? null : side ? [Math.min(8.2, box.x1 + 2.6), zb + (box.z1 - zb) * 0.3, 1.1] : [hm[0] - 2.6, zb - 2.0, 0.62];
    if (hens) { if (!side) hens[0] = 4.9; claim(hens[0], hens[1], hens[2] + 0.2); }
    /* Trees, bushes, rocks, flowers, and grass, sprinkled where there is room */
    const pines = [[], []], oaks = [[], []], bushes = [[], []], rocks = [], posies = K.POSIES.map(() => []), tufts = [], blooms = [], span = [-14.5, 14.5];
    const sow = (n, z0, z1, wide, size, fn) => { for (let i = 0; i < n; i++) { const x = span[0] + r() * 29, z = z0 + r() * (z1 - z0), k = size(r()), room = wide * k; if (!free(x, z, room)) continue; if (fn(x, z, k, i) !== false) taken.push([x, z, room]); } };
    const far = zb - 9.5, wideBox = Math.max(-box.x0, box.x1);
    sow(26, zb - 8.5, zb - 2.6, OAK, (q) => 2.1 + q * 0.7, (x, z, k, i) => { oaks[i % 2].push([x, -0.04, z, k, r() * 6, r()]); rub.push([x, z, k * 0.5, 0.65]); });
    sow(90, far, zb - 2.3, PINE, (q) => 2.3 + q * 1.2, (x, z, k, i) => { pines[i % 2].push([x, -0.05, z, k, r() * 6, r(), 0.94 + r() * 0.2]); rub.push([x, z, k * 0.42, 0.65]); });
    sow(40, zb - 1.6, box.z1 - 2, OAK, (q) => 1.7 + q * 0.6, (x, z, k, i) => { if (Math.abs(x) < wideBox + 1.7) return false; oaks[i % 2].push([x, -0.04, z, k, r() * 6, r()]); rub.push([x, z, k * 0.5, 0.65]); });
    sow(70, zb - 7, box.z1, BUSH_R, (q) => 0.62 + q * 0.55, (x, z, k, i) => { if (i > 34 && z > zb - 1.5) return false; bushes[i % 2].push([x, -0.02, z, k, r() * 6, r()]); rub.push([x, z, k * 0.55, 0.5]); });
    sow(34, zb - 6, box.z1 + 1.5, 1.15, (q) => 0.09 + q * q * 0.17, (x, z, k) => { rocks.push([x, k * 0.3, z, k, r() * 6, r(), 0.75]); rub.push([x, z, k * 1.7, 0.5]); });
    const bare = (x, z) => Math.max(path(x, z), lane(x, z), o.dirt ? o.dirt(x, z) : 0);
    sow(620, zb - 6, out.front + 0.4, 0.15, () => 1, (x, z) => {
      if (bare(x, z) > 0.25) return false;
      if (noise(x * 0.55 + 9, z * 0.55) > 0.56) { posies[Math.floor(noise(x * 0.5, z * 0.5 + 30) * 3.99)].push([x, 0, z, 0.75 + r() * 0.45, r() * 6]); if (Math.abs(x) < 8.5 && z > zb - 2 && z < box.z1 + 1.5) blooms.push([x, z]); } else tufts.push([x, 0, z, 0.75 + r() * 0.7, r() * 6]);
    });
    K.land(st, { rub, dirt: bare });
    plantAll(st, { pines, oaks, bushes, rocks, posies, tufts });
    st.mesh(solid, "hard"); st.mesh(hard, "hard");
    st.taken = taken;   // the surround keeps clear of these
    if (o.life !== false) {
      const c = K.house.chimney, p = yard(c[0], c[2]);
      V.smoke(st, p[0], c[1] * HK, p[1], 0.8);
      /* Butterflies visit flowers that are well apart, on both sides of the picture */
      const apart = [];
      blooms.forEach((q) => { if (apart.length < 3 && !apart.some((w) => Math.hypot(w[0] - q[0], w[1] - q[1]) < 5)) apart.push(q); });
      life(st, { seed: o.seed || 5, hens, posts, flowers: apart });
    }
    if (o.around !== false) around(st, { seed: 70 + (o.seed || 5) });
  }
  V.farmyard = farmyard;
  /* Every tree, bush, rock, flower, and clump of grass in a scene, one draw call for each kind.
     Each list holds [x, y, z, size, turn, tint, tall]. */
  function plantAll(st, q) {
    const leaf = K.mat(st, { sway: 0.022, rim: "0.7", wrap: "0.3", key: "leaft" }), set = (geo, mat, list, tints) => list && list.length ? K.many(st, geo(), mat, list, tints) : null;
    if (q.pines) { set(() => K.pine().geo(), leaf, q.pines[0], ["#C9DFC4", "#FFFFE4"]); set(() => K.pine({ dark: "#1C5145", lite: "#4F9A62", tip: "#7DBB72" }).geo(), leaf, q.pines[1], ["#CFE3D2", "#FFFFFF"]); }
    if (q.oaks) { set(() => K.oak(3).geo(), leaf, q.oaks[0], ["#E6EBCB", "#FFFFF0"]); set(() => K.oak(8, "#3E6F34", "#A9C95A").geo(), leaf, q.oaks[1], ["#EDE8C4", "#FFFFFF"]); }
    if (q.bushes) { set(() => K.bush(4).geo(), leaf, q.bushes[0], ["#DCE8C8", "#FFFFFF"]); set(() => K.bush(9, "#5B8A3E", "#B6CF66").geo(), leaf, q.bushes[1], ["#E6E0B8", "#FFFFFF"]); }
    if (q.rocks) set(() => K.rock(3), K.mat(st, { key: "stonet" }), q.rocks, ["#DCD6DA", "#FFFFFF"]);
    if (q.posies) q.posies.forEach((list, i) => { const m = set(() => K.posy(...K.POSIES[i]), st.mats.soft, list); if (m) m.userData.noCast = true; });
    if (q.tufts && q.tufts.length) set(K.tuft, K.mat(st, { sway: 0.12, side: T.DoubleSide, key: "tuft", rim: "0.2" }), q.tufts).userData.noCast = true;
  }
  V.plantAll = plantAll;

  /* ---------- The surround: what a tall, narrow stage shows in front of the farm and far behind it ----------
     On a wide screen none of this is in view. The engine (vg3d.js) keeps every piece out of the 800 by 560 picture.
     In front: bushes, flowers, rocks, and a little of the harvest, with pines at the edges.
     Behind: pine woods, low hills, and the snowy Sierra Nevada under a blue sky.
     o.sea leaves the front to the water, and o.y lifts the land behind (the port's dock is higher than the sea). */
  const BUSH = () => K.bush(4), farPine = (o) => () => K.pine(Object.assign({ tiers: 3, seg: 8 }, o)), COOL = { dark: "#1C5145", lite: "#4F9A62", tip: "#7DBB72" };
  const one = (fill) => () => { const b = V.Clay(); fill(b); return b; };
  const POSY = () => { const b = V.Clay(); [[0, 0, 0], [0.5, 0.25, 1], [-0.35, 0.45, 2], [0.2, -0.5, 3], [-0.55, -0.25, 0], [0.75, -0.3, 2]].forEach(([x, z, c]) => b.put(K.posy(...K.POSIES[c]), null, x, 0, z)); return b; };
  function around(st, o) {
    o = o || {};
    let seed = o.seed || 7;
    const out = st.outside(), shade = [], y = o.y || 0;
    const front = [out.front + 0.5, out.near], wood = [out.back - 0.8, out.back - 15], forest = [out.back - 13, out.back - 46];
    const sow = (piece, kind, z, n, size, more) => st.scatter(Object.assign({ piece, kind, z, n, size, seed: seed++, shadeTo: shade, y: z === front ? 0 : y }, more));
    st.air(o.sky || "#BFE3F2", o.haze || 40, 250);
    st.hills({ seed, y, colors: o.hills, peaks: (b, x, z, hgt) => V.peak(b, x, z, hgt, hgt * 1.5, x) }).userData.noCast = true;
    if (!o.sea) {
      sow(farPine(), "soft", front, 30, [1.7, 2.4], { gap: PINE, tall: 1, edge: 0.6 });
      sow(BUSH, "soft", front, 30, [0.7, 1.3], { gap: BUSH_R, tall: 0.5 });
      sow(one((b) => b.put(K.rock(3), null)), "hard", front, 10, [0.16, 0.3], { gap: 1.2 });
      sow(one(K.pumpkin), "hard", front, 5, [0.26, 0.38], { gap: 1.2, tall: 1.6, edge: 0.2 });
      sow(one(crate), "hard", front, 4, [1.4, 1.7], { gap: 0.3, tall: 0.4, edge: 0.3 });
      sow(POSY, "soft", front, 40, [0.85, 1.2], { gap: 0.8, noCast: true });
    }
    sow(farPine(COOL), "soft", wood, 70, [2.2, 3.4], { gap: PINE, tall: 1 });
    sow(farPine(), "soft", wood, 50, [2.2, 3.2], { gap: PINE, tall: 1 });
    sow(BUSH, "soft", wood, 30, [0.7, 1.3], { gap: BUSH_R, tall: 0.5 });
    sow(farPine(COOL), "soft", forest, 260, [2.8, 4.2], { gap: PINE, tall: 1, grow: 0.02, noCast: true });
    sow(farPine(), "soft", forest, 120, [2.8, 4.0], { gap: PINE, tall: 1, grow: 0.02, noCast: true });
  }
  V.around = around;

  /* ---------- Spring: a field of d rows that run away from the camera ---------- */
  swap("field", (st, f, d) => {
    st.view(FARM);
    const a = st.ground(f.X(0), f.Y(f.H)), b = st.ground(f.X(d), f.Y(f.H)), far = st.ground(400, f.Y(0));
    const xl = a.x, zf = a.z, zb = far.z, w = (b.x - xl) / d;
    K.scene(st);
    const beds = K.beds(st, [{ x0: xl, z0: zb, x1: b.x, z1: zf, cols: d }]);
    farmyard(st, { x0: xl - 0.8, x1: b.x + 0.8, z0: zb - 0.5, z1: zf + 0.6 }, { seed: 5 + d, dirt: K.patch(xl - 0.45, zb - 0.45, b.x + 0.45, zf + 0.45, 0.5) });
    f.vg = { xl, zf, zb, w };

    /* One batch of copies for each crop kind in use */
    const batches = {}, M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), P = new T.Vector3(), S = new T.Vector3();
    const batch = (kind) => {
      if (!batches[kind]) {
        const im = new T.InstancedMesh(cropGeo(st, kind), st.mats.crop, d * (PER[kind] || 7));
        im.frustumCulled = false; im.count = 0;
        st.add(im); batches[kind] = im;
      }
      return batches[kind];
    };
    const g = s("g", { class: "field" });
    const rows = [];
    let busy = true;
    for (let i = 0; i < d; i++) {
      const x0 = xl + i * w, x1 = x0 + w;
      const rg = s("g", { class: "row" });
      rg.append(s("polygon", { class: "row-soil", points: pts([st.project(x0, 0, zf), st.project(x1, 0, zf), st.project(x1, 0, zb), st.project(x0, 0, zb)]) }));
      const plants = s("g", { class: "plants" });
      rg.append(plants);
      g.append(rg);
      rows.push({ g: rg, plants, crop: null, born: 0 });
    }
    const jit = V.rnd(d * 31);
    const wob = Array.from({ length: d * 8 }, () => jit());
    function layout(now) {
      const used = {};
      busy = false;
      rows.forEach((row, i) => {
        if (!row.crop) return;
        const kind = CROP[row.crop] ? row.crop : "sprout", n = PER[kind], im = batch(kind);
        const age = st.calm ? 1 : (now - row.born) / 0.4;
        if (age < 1) busy = true;
        for (let j = 0; j < n; j++) {
          const k = wob[(i * 7 + j) % wob.length], grow = ease(age - j * 0.05);
          const sc = w * (0.94 + k * 0.14) * Math.max(0.001, grow);
          M.compose(P.set(xl + (i + 0.5) * w + (k - 0.5) * 0.06 * w, beds.top - 0.03, zb + (j + 0.5) / n * (zf - zb)), Q.setFromAxisAngle(UP, kind === "grapes" ? 0 : k * 6.3), S.set(sc, sc, sc));
          im.setMatrixAt(used[kind] = (used[kind] || 0), M); used[kind]++;
        }
      });
      Object.keys(batches).forEach((k) => { batches[k].count = used[k] || 0; batches[k].instanceMatrix.needsUpdate = true; });
    }
    st.tick((dt, now) => { if (busy) layout(now); });
    const plant = (i, kind) => {
      const row = rows[i];
      row.crop = kind; row.born = st.time; busy = true;
    };
    return { g, rows, plant };
  });

  /* Thick lines that split d rows into m equal parts, laid along the ground */
  swap("partLines", (st, f, d, m) => {
    const q = f.vg, g = s("g", { "aria-hidden": "true", class: "part-lines" });
    if (!q) return flat.partLines(f, d, m);
    const per = d / m;
    for (let k = 1; k < m; k++) {
      const x = q.xl + k * per * q.w, p0 = st.project(x, 0.02, q.zf + 0.35), p1 = st.project(x, 0.02, q.zb - 0.35);
      g.append(s("line", { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: "rgba(60,36,16,.35)", "stroke-width": 11, "stroke-linecap": "round" }),
        s("line", { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: "#FFF8E1", "stroke-width": 7, "stroke-linecap": "round" }));
    }
    return g;
  });
})();
