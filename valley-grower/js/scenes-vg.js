/* Valley Grower 3D scenes. Each maker below takes the place of a flat picture from art-vg.js
   while a 3D stage is on screen (see vg3d.js). It builds the 3D scene, then gives the mission
   the same kind of SVG pieces the flat picture gave it, so the mission code does not change. */
(function () {
  const { s } = KIT;
  const A = KIT.art, V = KIT.vg3d;
  if (!V || !window.THREE) return;
  const T = window.THREE;
  const flat = {};
  const swap = (name, fn) => {
    flat[name] = A[name];
    A[name] = function () { return V.stage ? fn(V.stage, ...arguments) : flat[name].apply(A, arguments); };
  };
  const pts = (list) => list.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  const ease = (k) => { k = Math.max(0, Math.min(1, k)); const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
  const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

  /* The usual camera: looking down on the farm from the front, like a tabletop model */
  const FARM = { pos: [0, 11.5, 13.5], look: [0, 0, -0.5], fov: 30, sky: "#7FA85F" };

  V.swap = swap; V.flat = flat; V.FARM = FARM; V.util = { pts, ease, smooth };

  /* The sky and ground used to be one flat picture. In 3D the scene maker that comes next builds them. */
  swap("farmBg", () => s("g", { "aria-hidden": "true" }));

  /* ---------- Crops: each kind is one small clay model, copied for every plant ---------- */
  const LEAF = ["#6FA850", "#7DB65C", "#5E9A48"], DARK = ["#4C8A45", "#3F7C3E", "#5A9650"];
  const CROP = {
    almonds(b) {
      b.p("post", "#8A5A36", 0.13, 0.5, 0.13, 0, 0.25, 0);
      b.p("puff", LEAF[0], 0.66, 0.6, 0.66, 0, 0.78, 0).p("puff", LEAF[1], 0.46, 0.42, 0.46, -0.2, 0.64, 0.12).p("puff", LEAF[2], 0.44, 0.4, 0.44, 0.2, 0.68, -0.1);
      [[-0.22, 0.95, 0.18], [0.2, 0.98, 0.14], [0, 1.06, -0.05], [-0.28, 0.72, 0.26], [0.3, 0.76, 0.12], [0.02, 0.8, 0.33], [0.26, 0.9, -0.2]].forEach(([x, y, z]) => b.p("dot", "#FBE3EA", 0.13, 0.11, 0.13, x, y, z));
    },
    oranges(b) {
      b.p("post", "#7A5338", 0.13, 0.45, 0.13, 0, 0.22, 0);
      b.p("puff", DARK[0], 0.7, 0.64, 0.7, 0, 0.76, 0).p("puff", DARK[1], 0.46, 0.42, 0.46, -0.2, 0.6, 0.12).p("puff", DARK[2], 0.46, 0.42, 0.46, 0.2, 0.62, -0.08);
      [[-0.24, 0.9, 0.2], [0.22, 0.96, 0.16], [-0.3, 0.62, 0.28], [0.32, 0.66, 0.14], [0.02, 0.7, 0.36], [0.03, 1.07, 0.02]].forEach(([x, y, z]) => b.p("dot", "#F08A24", 0.17, 0.17, 0.17, x, y, z));
    },
    tomatoes(b) {
      b.p("post", "#C9A26B", 0.05, 0.8, 0.05, 0, 0.4, -0.05);
      b.p("puff", "#58A04A", 0.56, 0.5, 0.7, 0, 0.3, 0).p("puff", "#4C9443", 0.42, 0.44, 0.5, -0.1, 0.52, 0.1).p("puff", "#66AC52", 0.36, 0.34, 0.44, 0.12, 0.6, -0.12);
      [[-0.22, 0.34, 0.24], [0.24, 0.42, 0.1], [0.02, 0.24, 0.33], [0.16, 0.66, 0.06], [-0.2, 0.56, -0.1]].forEach(([x, y, z]) => b.p("dot", "#DE4B3C", 0.17, 0.16, 0.17, x, y, z));
    },
    peppers(b) {
      b.p("puff", "#6FA63E", 0.54, 0.5, 0.66, 0, 0.3, 0).p("puff", "#7FB548", 0.4, 0.4, 0.46, 0.1, 0.52, 0.08).p("puff", "#5F9638", 0.34, 0.32, 0.4, -0.14, 0.5, -0.12);
      [[-0.22, 0.3, 0.24, "#D64535"], [0.24, 0.34, 0.12, "#EDB84A"], [0.02, 0.22, 0.32, "#D64535"], [0.2, 0.56, 0.16, "#D64535"], [-0.24, 0.5, 0.06, "#EDB84A"]].forEach(([x, y, z, c]) => b.p("dot", c, 0.11, 0.24, 0.11, x, y, z, 0, 0.25));
    },
    squash(b) {
      b.p("puff", "#5F9A44", 0.52, 0.16, 0.5, -0.12, 0.14, 0.1, 0.3).p("puff", "#6DA94E", 0.5, 0.16, 0.46, 0.16, 0.18, -0.12, 1.1).p("puff", "#588F40", 0.42, 0.14, 0.44, 0.06, 0.24, 0.18, 2);
      b.p("bit", "#F0C544", 0.17, 0.17, 0.4, -0.2, 0.14, 0.3, 0.5).p("bit", "#E8B93A", 0.16, 0.16, 0.36, 0.26, 0.14, 0.16, -0.6);
      b.p("bit", "#F6D365", 0.16, 0.08, 0.16, 0.02, 0.34, -0.06);
    },
    grapes(b) {
      b.p("post", "#8A5A36", 0.08, 0.85, 0.08, 0, 0.42, 0).p("box", "#9A6B43", 0.62, 0.07, 0.07, 0, 0.8, 0);
      b.p("puff", "#7DB65C", 0.7, 0.26, 0.6, 0, 0.84, 0.02).p("puff", "#6FA850", 0.4, 0.3, 0.5, -0.2, 0.66, 0.1).p("puff", "#89C064", 0.36, 0.28, 0.46, 0.22, 0.7, -0.08);
      [[-0.2, 0.5, 0.2], [0.2, 0.54, 0.16], [0.02, 0.5, -0.2]].forEach(([x, y, z]) => {
        b.p("dot", "#7A3F98", 0.2, 0.18, 0.2, x, y, z).p("dot", "#8A4CA8", 0.16, 0.16, 0.16, x + 0.03, y - 0.12, z + 0.02).p("dot", "#6C378A", 0.11, 0.12, 0.11, x, y - 0.23, z);
      });
    },
    sprout(b) {
      b.p("post", "#5F9A44", 0.05, 0.3, 0.05, 0, 0.15, 0);
      b.p("puff", "#8BC464", 0.3, 0.1, 0.18, -0.14, 0.3, 0, 0, 0, 0.5).p("puff", "#7DB65C", 0.3, 0.1, 0.18, 0.14, 0.34, 0, 0, 0, -0.5);
    }
  };
  /* Plants per row. Row crops are packed closer than trees. */
  const PER = { almonds: 5, oranges: 5, grapes: 6, tomatoes: 7, peppers: 7, squash: 6, sprout: 7 };
  const cropGeo = (st, kind) => { const b = V.Builder(); (CROP[kind] || CROP.sprout)(b); return st.keep(b.geo()); };
  V.cropGeo = cropGeo;
  V.CROP = CROP;   // My Farm (js/farm-scene.js) grows the same plants

  /* A Sierra Nevada peak with a snow cap, and a model tree with its dirt base tucked under the ground */
  V.peak = (b, x, z, hgt, wide, turn) => {
    b.p("cone", "#8E9AA8", wide, hgt, wide, x, hgt / 2, z, turn).p("cone", "#FBF7EE", wide * 0.4, hgt * 0.38, wide * 0.4, x, hgt * 0.815, z, turn);
    b.p("cone", "#7F8C9B", wide * 0.7, hgt * 0.62, wide * 0.7, x + wide * 0.36, hgt * 0.31, z + wide * 0.2, turn + 1).p("cone", "#98A4B1", wide * 0.6, hgt * 0.5, wide * 0.6, x - wide * 0.38, hgt * 0.25, z + wide * 0.24, turn + 2);
  };
  V.flower = (b, c, x, z, k) => { for (let a = 0; a < 4; a++) b.p("dot", c, 0.15 * k, 0.08 * k, 0.15 * k, x + Math.cos(a * 1.571) * 0.1 * k, 0.06 * k, z + Math.sin(a * 1.571) * 0.1 * k); b.p("dot", "#EDB84A", 0.11 * k, 0.1 * k, 0.11 * k, x, 0.09 * k, z); };
  V.tree = (b, hgt, x, z, k) => b.m(k < 0.5 ? "tree_a" : "tree_b", hgt * 1.09, x, -hgt * 0.09, z, k * 12, 1.25);

  /* ---------- Life on the farm: a windmill that turns, chimney smoke, hens, birds, and butterflies ----------
     Small and slow on purpose, and always outside the field, so the math stays the thing to look at.
     With reduce motion on, everything here stands still. */
  /* The windmill, with its blades as their own mesh so they can turn. b is the builder for the part that stands still. */
  V.windmill = function (st, b, hgt, x, z, ry) {
    const ok = V.modelSplit("windmill", "windmill_blades", "windmill_tower", (min) => min[2] >= 0.325 && min[1] >= 0.4);
    if (!ok) { b.m("windmill", hgt, x, 0, z, ry); return null; }
    const k = hgt / 1.458, hub = 0.955 * k, geo = V.Builder().m("windmill_blades", hgt, 0, 0, 0, 0).geo();
    b.m("windmill_tower", hgt, x, 0, z, ry);
    geo.translate(0, -hub, 0);
    const turn = new T.Group(), blades = new T.Mesh(st.keep(geo), st.mats.hard);
    turn.position.set(x, 0, z); turn.rotation.y = ry; blades.position.y = hub; blades.rotation.z = 0.3;
    turn.add(blades); st.add(turn);
    if (!st.calm) st.tick((dt) => { blades.rotation.z -= dt * 0.45; });
    return blades;
  };
  /* A few copies of one small clay piece that each move by themselves. One draw call. set(i, x, y, z, ry, rx, size, rz) places a copy.
     Tinted copies need a material of their own: this version of three.js cannot share one between tinted and plain copies. */
  function flock(st, piece, n, tints) {
    const im = new T.InstancedMesh(st.keep(piece(V.Builder()).geo()), tints ? st.keep(new T.MeshLambertMaterial({ vertexColors: true })) : st.mats.hard, n), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), sc = new T.Vector3(), c = new T.Color();
    im.frustumCulled = false;
    if (tints) for (let i = 0; i < n; i++) im.setColorAt(i, c.set(tints[i % tints.length]));
    st.add(im);
    return { im, set(i, x, y, z, ry, rx, size, rz) { im.setMatrixAt(i, m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0, "YXZ")), sc.set(size, size, size))); }, done() { im.instanceMatrix.needsUpdate = true; } };
  }
  V.flock = flock;
  /* Soft puffs that rise from a point, grow, and fade to nothing (chimney smoke) */
  V.smoke = function (st, x, y, z, size) {
    const N = 5, f = flock(st, (b) => b.p("puff", "#F6F1E7", 1, 0.9, 1, 0, 0, 0), N);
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
      const [cx, cz, rad] = o.hens, N = 3, f = flock(st, Y.hen, N, Y.HENS);
      const hens = Array.from({ length: N }, (_, i) => { const a = i * 2.1 + r(); return { x: cx + Math.cos(a) * rad * 0.55, z: cz + Math.sin(a) * rad * 0.55, ry: r() * 6.3, mode: i === 1 ? "peck" : "stand", t: 1 + r() * 3, tx: 99, tz: 99, age: r() * 5 }; });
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
            if (hens.some((w) => w !== q && (Math.hypot(w.x - tx, w.z - tz) < 0.6 || Math.hypot(w.tx - tx, w.tz - tz) < 0.6))) q.t = 0.4;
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
    k.scale.setScalar(o.size || 0.62);
    k.traverse((q) => { q.frustumCulled = false; if (q.geometry) st.keep(q.geometry); if (q.material && q.material !== st.mats.hard) st.keep(q.material); });
    const body = new T.Group(), size = o.size || 0.62;
    body.add(k);
    if (o.lean) k.rotation.x = -o.lean;   // lean back a little, so the face shows to a camera that looks down
    if (o.shade !== false) {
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

  /* A split-rail fence along x at depth z: a post every 1.3, and two rails. Returns where the posts are. */
  V.fence = function (b, z, x0, x1) {
    const at = [];
    for (let x = x0; x <= x1 + 0.01; x += 1.3) { b.p("post", "#B98A5C", 0.14, 0.62, 0.14, x, 0.31, z); at.push(x); }
    b.p("box", "#C99A6A", x1 - x0 + 0.4, 0.09, 0.07, (x0 + x1) / 2, 0.44, z).p("box", "#C99A6A", x1 - x0 + 0.4, 0.09, 0.07, (x0 + x1) / 2, 0.24, z);
    return at;
  };

  /* ---------- The farmyard around a field: fence, trees, windmill, farmhouse, and tools ----------
     box is the part of the ground to keep clear: { x0, x1, z0, z1 }. */
  function farmyard(st, box, o) {
    o = o || {};
    const hard = V.Builder(), soft = V.Builder(), shade = [], r = V.rnd(o.seed || 5);
    const taken = [];
    const free = (x, z, rad) => !(x > box.x0 - rad && x < box.x1 + rad && z > box.z0 - rad && z < box.z1 + rad) && !taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < t[2] + rad);
    const claim = (x, z, rad) => taken.push([x, z, rad]);
    const zb = box.z0, posts = [];
    /* A split-rail fence behind the field */
    if (o.fence !== false) {
      const fz = zb - 1.0;
      V.fence(hard, fz, -13, 13).forEach((x) => { shade.push([x, fz + 0.05, 0.14]); if (Math.abs(x) < 9) posts.push([x, fz]); });
    }
    /* Buildings */
    const wm = [-6.6, zb - 4.6], hm = [6.4, zb - 4.2], wt = [-10.2, zb - 2.6];
    V.windmill(st, hard, 4.6, wm[0], wm[1], 0.5); claim(wm[0], wm[1], 2.4); shade.push([wm[0], wm[1] + 0.3, 1.6]);
    hard.m("home", 3.3, hm[0], 0, hm[1], -0.45); claim(hm[0], hm[1], 2.4); shade.push([hm[0], hm[1] + 0.3, 1.7]);
    hard.m("watertower", 3.4, wt[0], 0, wt[1], 0.2); claim(wt[0], wt[1], 1.2); shade.push([wt[0], wt[1], 0.9]);
    hard.m("well", 1.3, 3.2, 0, zb - 3.2, 0.3); claim(3.2, zb - 3.2, 0.9); shade.push([3.2, zb - 3.1, 0.6]);
    /* Tools and harvest by the farmhouse */
    [["sack", 0.3, 8.4, zb - 2.2, 0.4], ["sack", 0.3, 8.9, zb - 2.0, 1.4], ["barrel", 0.62, 4.6, zb - 2.3, 0], ["wheelbarrow", 0.55, -3.4, zb - 2.4, 0.9], ["barrel", 0.62, -8.4, zb - 1.9, 1],
      ["crate_tom", 0.42, 9.6, zb - 1.8, 0.3], ["crate_let", 0.42, 10.6, zb - 2.2, -0.2], ["pallet", 0.14, -4.6, zb - 2.0, 0.2], ["bucket", 0.3, 2.3, zb - 2.6, 0]].forEach(([n, hgt, x, z, ry]) => {
      hard.m(n, hgt, x, 0, z, ry); claim(x, z, 0.5); shade.push([x, z + 0.05, 0.36]);
    });
    /* The hens get a clear patch of grass: beside the field when there is room, or else by the farmhouse door */
    const side = box.x1 < 5.6, hens = o.life === false ? null : side ? [Math.min(8.2, box.x1 + 2.6), zb + (box.z1 - zb) * 0.3, 1.1] : [hm[0] - 0.9, zb - 2.3, 0.95];
    if (hens) claim(hens[0], hens[1], hens[2] + 0.25);
    const blooms = [];
    /* Trees, bushes, rocks, and flowers, sprinkled where there is room */
    const FLOWER = ["#FBF4E6", "#F4B8C6", "#F6D365", "#E9A6D8"];
    for (let i = 0; i < 150; i++) {
      const x = -14 + r() * 28, z = -13 + r() * 21, k = r();
      const front = z > box.z1 - 0.5;
      if (k < 0.3 && !front && z < zb - 1.8 || (k < 0.12 && Math.abs(x) > Math.max(-box.x0, box.x1) + 1.6 && z < box.z1 - 2)) {
        if (!free(x, z, 1.1)) continue;
        const hgt = 2.2 + r() * 1.2;
        V.tree(soft, hgt, x, z, r()); claim(x, z, 0.9); shade.push([x, z + 0.1, hgt * 0.26]);
      } else if (k < 0.5 && !front) {
        if (!free(x, z, 0.6)) continue;
        const hgt = 0.55 + r() * 0.4;
        soft.p("puff", "#5E9A48", hgt * 1.3, hgt, hgt * 1.2, x, hgt * 0.42, z, r() * 6).p("bit", "#6FA850", hgt * 0.9, hgt * 0.75, hgt * 0.9, x + hgt * 0.55, hgt * 0.32, z + hgt * 0.2).p("bit", "#7DB65C", hgt * 0.7, hgt * 0.6, hgt * 0.7, x - hgt * 0.3, hgt * 0.66, z + hgt * 0.1);
        claim(x, z, 0.5); shade.push([x + 0.1, z + 0.08, hgt * 0.8]);
      } else if (k < 0.58 && !front) {
        if (!free(x, z, 0.4)) continue;
        hard.m(r() < 0.5 ? "rock_a" : "rock_b", 0.16 + r() * 0.14, x, 0, z, r() * 6); claim(x, z, 0.3);
      } else {
        if (!free(x, z, 0.3)) continue;
        const c = FLOWER[Math.floor(r() * FLOWER.length)];
        V.flower(soft, c, x, z, 1);
        if (Math.abs(x) < 8.5 && z > zb - 2 && z < box.z1 + 1.5) blooms.push([x, z]);
      }
    }
    /* A thick row of trees at the very back */
    for (let x = -12; x <= 13; x += 6.2) { const tx = x + r(), tz = zb - 8.5 - r() * 1.5; soft.m("trees_a", 2.6, tx, 0, tz, r() * 6); claim(tx, tz, 2.4); }
    st.mesh(hard, "hard"); st.mesh(soft, "soft"); st.shadows(shade);
    st.taken = taken;   // the surround keeps clear of these
    if (o.life !== false) {
      /* Smoke from the farmhouse chimney, which is at the back of the model */
      const k = 3.3 / 0.93;
      V.smoke(st, hm[0] - 0.36 * k * Math.sin(-0.45), 3.3, hm[1] - 0.36 * k * Math.cos(-0.45), 1);
      /* Butterflies visit flowers that are well apart, on both sides of the picture */
      const far = [];
      blooms.forEach((q) => { if (far.length < 3 && !far.some((w) => Math.hypot(w[0] - q[0], w[1] - q[1]) < 5)) far.push(q); });
      life(st, { seed: o.seed || 5, hens, posts, flowers: far });
    }
    if (o.around !== false) around(st, { seed: 70 + (o.seed || 5) });
  }
  V.farmyard = farmyard;

  /* ---------- The surround: what a tall, narrow stage shows in front of the farm and far behind it ----------
     On a wide screen none of this is in view. The engine (vg3d.js) keeps every piece out of the 800 by 560 picture.
     In front: bushes, flowers, rocks, and a little of the harvest, with pines at the edges.
     Behind: pine woods, low hills, and the snowy Sierra Nevada under a blue sky.
     o.sea leaves the front to the water, and o.y lifts the land behind (the port's dock is higher than the sea). */
  const BUSH = (b) => b.p("puff", "#5E9A48", 0.9, 0.7, 0.84, 0, 0.3, 0).p("bit", "#6FA850", 0.63, 0.52, 0.63, 0.38, 0.22, 0.14).p("bit", "#7DB65C", 0.5, 0.42, 0.5, -0.2, 0.46, 0.07);
  const POSY = (b) => { [[0, 0, 0], [0.5, 0.25, 1], [-0.35, 0.45, 2], [0.2, -0.5, 3], [-0.55, -0.25, 0], [0.75, -0.3, 2]].forEach(([x, z, c]) => V.flower(b, ["#FBF4E6", "#F4B8C6", "#F6D365", "#E9A6D8"][c], x, z, 1.15)); return b; };
  function around(st, o) {
    o = o || {};
    let seed = o.seed || 7;
    const out = st.outside(), shade = [], y = o.y || 0;
    const front = [out.front + 0.5, out.near], wood = [out.back - 0.8, out.back - 15], forest = [out.back - 13, out.back - 46];
    const sow = (piece, kind, z, n, size, more) => st.scatter(Object.assign({ piece, kind, z, n, size, seed: seed++, shadeTo: shade, y: z === front ? 0 : y }, more));
    const pine = (k) => (b) => V.tree(b, 1, 0, 0, k), model = (name) => (b) => b.m(name, 1, 0, 0, 0, 0);
    st.air(o.sky || "#BFE3F2", o.haze || 40, 250);
    st.hills({ seed, y, colors: o.hills, peaks: (b, x, z, hgt) => V.peak(b, x, z, hgt, hgt * 1.5, x) });
    if (!o.sea) {
      sow(pine(0.8), "soft", front, 30, [1.7, 2.4], { gap: 0.36, tall: 1, shade: 0.26, edge: 0.6 });
      sow(BUSH, "soft", front, 30, [0.7, 1.3], { gap: 0.7, tall: 0.8, shade: 0.55 });
      sow(model("rock_b"), "hard", front, 10, [0.22, 0.4], { gap: 1 });
      sow(model("pumpkin"), "hard", front, 5, [0.4, 0.55], { gap: 1.2, tall: 1, shade: 0.7, edge: 0.2 });
      sow(model("barrel"), "hard", front, 3, [0.6, 0.66], { gap: 0.8, tall: 1, shade: 0.55, edge: 0.3 });
      sow(model("crate_big"), "hard", front, 3, [0.5, 0.6], { gap: 1, tall: 1, shade: 0.7, edge: 0.3 });
      sow(POSY, "soft", front, 40, [0.85, 1.3], { gap: 0.55 });
    }
    sow(pine(0.2), "soft", wood, 70, [2.2, 3.4], { gap: 0.3, tall: 1, shade: 0.26 });
    sow(pine(0.8), "soft", wood, 50, [2.2, 3.2], { gap: 0.3, tall: 1, shade: 0.26 });
    sow(BUSH, "soft", wood, 30, [0.7, 1.3], { gap: 0.7, tall: 0.8, shade: 0.55 });
    sow(POSY, "soft", wood, 40, [0.9, 1.4], { gap: 0.55 });
    sow(pine(0.2), "soft", forest, 260, [2.8, 4.2], { gap: 0.27, tall: 1, shade: 0.26, grow: 0.02 });
    sow(pine(0.8), "soft", forest, 120, [2.8, 4.0], { gap: 0.27, tall: 1, shade: 0.26, grow: 0.02 });
    if (!y) st.shadows(shade);
  }
  V.around = around; V.bush = BUSH;

  /* Paint a soil bed. cols and rows say how many strips to mark. Returns the patch. */
  function soilBed(st, x0, z0, x1, z1, o) {
    const pad = 0.34, ppu = 44;
    return st.patch(x0 - pad - 0.4, z0 - pad - 0.4, x1 + pad + 0.4, z1 + pad + 0.4, ppu, (g, w, hh) => {
      const m = 0.4 * ppu, p = pad * ppu, r = V.rnd(3);
      const rr = (x, y, ww, h2, rad) => { g.beginPath(); g.moveTo(x + rad, y); g.arcTo(x + ww, y, x + ww, y + h2, rad); g.arcTo(x + ww, y + h2, x, y + h2, rad); g.arcTo(x, y + h2, x, y, rad); g.arcTo(x, y, x + ww, y, rad); g.closePath(); };
      g.shadowColor = "rgba(70,40,10,.5)"; g.shadowBlur = 14; g.shadowOffsetY = 5;
      g.fillStyle = "#7C5539"; rr(m, m, w - 2 * m, hh - 2 * m, 14); g.fill();
      g.shadowColor = "transparent";
      const fx = m + p, fy = m + p, fw = w - 2 * (m + p), fh = hh - 2 * (m + p);
      g.save(); rr(fx, fy, fw, fh, 6); g.clip();
      const n = o.cols || o.rows, across = !!o.rows;
      for (let i = 0; i < n; i++) {
        g.fillStyle = i % 2 ? "#A9754A" : "#9F6B42";
        if (across) g.fillRect(fx, fy + i * fh / n, fw, fh / n + 1); else g.fillRect(fx + i * fw / n, fy, fw / n + 1, fh);
      }
      for (let i = 0; i < fw * fh / 260; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,225,180,.14)" : "rgba(70,40,15,.14)"; g.beginPath(); g.arc(fx + r() * fw, fy + r() * fh, 1 + r() * 2.4, 0, 7); g.fill(); }
      /* A raised ridge down the middle of each strip, and a darker furrow between strips */
      for (let i = 0; i < n; i++) {
        const c = (i + 0.5) / n;
        g.strokeStyle = "rgba(255,220,170,.16)"; g.lineWidth = (across ? fh : fw) / n * 0.5; g.beginPath();
        if (across) { g.moveTo(fx, fy + c * fh); g.lineTo(fx + fw, fy + c * fh); } else { g.moveTo(fx + c * fw, fy); g.lineTo(fx + c * fw, fy + fh); }
        g.stroke();
      }
      g.strokeStyle = "rgba(74,44,20,.55)"; g.lineWidth = 3;
      for (let i = 1; i < n; i++) {
        g.beginPath();
        if (across) { g.moveTo(fx, fy + i * fh / n); g.lineTo(fx + fw, fy + i * fh / n); } else { g.moveTo(fx + i * fw / n, fy); g.lineTo(fx + i * fw / n, fy + fh); }
        g.stroke();
      }
      g.restore();
    });
  }
  V.soilBed = soilBed;

  /* ---------- Spring: a field of d rows that run away from the camera ---------- */
  swap("field", (st, f, d) => {
    st.view(FARM);
    const a = st.ground(f.X(0), f.Y(f.H)), b = st.ground(f.X(d), f.Y(f.H)), far = st.ground(400, f.Y(0));
    const xl = a.x, zf = a.z, zb = far.z, w = (b.x - xl) / d;
    st.grass();
    soilBed(st, xl, zb, b.x, zf, { cols: d });
    farmyard(st, { x0: xl - 0.8, x1: b.x + 0.8, z0: zb - 0.5, z1: zf + 0.6 }, { seed: 5 + d });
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
          M.compose(P.set(xl + (i + 0.5) * w + (k - 0.5) * 0.06 * w, 0.02, zb + (j + 0.5) / n * (zf - zb)), Q.setFromAxisAngle(UP, kind === "grapes" ? 0 : k * 6.3), S.set(sc, sc, sc));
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
