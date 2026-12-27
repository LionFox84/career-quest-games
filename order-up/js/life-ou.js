/* Order Up!: the life at the market and the fair (3D only; Chris, 2026-12-26). It is behind the customers while we cook, behind
   the truck in My Food Truck, and in the opening shot of a shift.

   js/scene-truck.js (PLACE) and js/truck-yard.js (PLACES) build each place and call V.life(st, o). o.skip: a look (0 to 5) that is
   the player's own. o.busy: people are already waiting behind the line (Endless Rush), so only one person walks by. It returns:
     cloth(list)       flags and pennants that wave: [{ x, y, z, w, h, c: color, ry, tri: true for a pennant that hangs from its top edge }]
     rope(b, a, z, dip, n, colors, size)  a string of n pennants from point a to point z, [x, y, z] each
     carousel(b, x, z, size, riders)      turns slowly, and its horses go up and down
     booth(b, x, z, size)                 the carnival game: its prize wheel spins, slows down, and stops
     tower(b, x, z, size)                 the bell tower: the puck goes up when someone plays
     pinwheels(b, list)                   [[x, z, size], ...]
     birds(list)       pigeons that peck, and hop away from people: [[x, z], ...]
     keeper(x, z, o)   someone who stands at a stall or the game and waves now and then
     walkers(o)        { lanes: [z, ...], edge, size, stops: [[lane, x, act]], carry: [...] } people who stroll by, one for each lane.
                       act: "look" at a stall, "wheel", or "tower"
     done()            call it last

   Rules (the same as the life in the other games):
   - Nothing here is tapped, scored, or part of the math, and nobody walks in front of a customer.
   - Small and slow, so the orders stay the thing to look at.
   - With reduce motion on, everything stands still: the people are just there, looking at a stall.
   - The people are the plain looks (MINI-LOOK), so nobody out there is also a customer at the window. Look 1 is left out,
     because from far off its orange shirt looks like skin.
   Cost: about 12 draw calls for each person in sight, and 2 to 4 for each other thing. */
(function () {
  const V = KIT.vg3d, T = window.THREE, K = V && V.clay;
  if (!V || !T || !K || !V.food) return;
  const PI = Math.PI, TAU = PI * 2, CREAM = "#FBF4E6", WOOD = "#C99A62", WOOD2 = "#A9743E", RED = "#D9604F", TEAL = "#2F8F92", GOLD = "#EDB84A", PURPLE = "#8E6FC0";
  const rgb = (c) => { const q = new T.Color(c); return [q.r, q.g, q.b]; };

  /* ---------- Cloth ----------
     Every flag and pennant of a place is one mesh. A flag is held along its left edge, and a pennant along its top. */
  const NU = 7, NV = 3;
  function clothShape(list) {
    const per = NU * NV, n = list.length * per, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), I = [], g = new T.BufferGeometry();
    list.forEach((q, k) => {
      const c = rgb(q.c);
      for (let i = 0; i < per; i++) C.set(c, (k * per + i) * 3);
      for (let j = 0; j < NV - 1; j++) for (let i = 0; i < NU - 1; i++) { const a = k * per + j * NU + i, b = a + 1, d = a + NU, e = d + 1; I.push(a, d, b, b, d, e); }
    });
    [["position", P], ["normal", N], ["color", C]].forEach(([k, a]) => g.setAttribute(k, new T.BufferAttribute(a, 3)));
    g.setIndex(I);
    /* Where the cloth is at time t. The wind comes and goes. */
    g.wave = (t) => {
      const wind = 0.72 + 0.28 * Math.sin(t * 0.55);
      list.forEach((q, k) => {
        const cos = Math.cos(q.ry || 0), sin = Math.sin(q.ry || 0), ph = k * 0.9 + q.x * 0.7;
        for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
          const u = i / (NU - 1), v = j / (NV - 1), o = (k * per + j * NU + i) * 3;
          let x, y, z, sx = 0, sy = 0;
          if (q.tri) { const s = 0.12 + wind * (0.34 * Math.sin(t * 2.3 + ph) + 0.1 * Math.sin(t * 5.1 + ph * 2)); x = (u - 0.5) * q.w * (1 - v * 0.96) + v * q.h * 0.12 * Math.sin(t * 1.7 + ph); y = -v * q.h * Math.cos(s); z = v * q.h * Math.sin(s); sy = Math.sin(s); }
          else { const a = t * 4.6 - u * 5.2 - v * 0.7 + ph; x = u * q.w * (0.98 - 0.05 * wind); y = -v * q.h - u * u * q.w * (0.24 - 0.16 * wind) + u * 0.05 * q.w * Math.sin(a * 0.5); z = u * q.w * 0.17 * wind * Math.sin(a); sx = -u * 0.9 * wind * Math.cos(a); }
          P[o] = q.x + x * cos + z * sin; P[o + 1] = q.y + y; P[o + 2] = q.z - x * sin + z * cos;
          const l = Math.hypot(sx, sy, 1), nx = -sx / l, nz = 1 / l;
          N[o] = nx * cos + nz * sin; N[o + 1] = sy / l; N[o + 2] = -nx * sin + nz * cos;
        }
      });
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
      return g;
    };
    return g.wave(1.3);
  }

  /* ---------- The pieces. Each stands with its bottom at 0 and faces +z. ---------- */
  const dot = () => K.sphere(8, 6), ball = () => K.sphere(12, 8);
  const PIECE = {
    /* A flag on a pole, 2.6 tall. In the scenes the flag itself is part of the waving cloth. bare: only the pole */
    flag(b, c, bare) {
      b.put(K.turn([[0, 2.6], [0.035, 2.6], [0.05, 0]], 8), WOOD2).put(dot(), GOLD, 0, 2.63, 0, 0, 0, 0, 0.13);
      if (!bare) b.put(clothShape([{ x: 0.03, y: 2.54, z: 0, w: 0.95, h: 0.58, c: c || RED }]), null);
      return b;
    },
    /* The carnival game: a striped booth with prizes on its shelves. 3.2 wide, 2 deep, 2.9 tall. The prize wheel goes on its back wall. */
    booth(b, c) {
      c = c || PURPLE;
      b.box(WOOD, 3.2, 0.12, 2.0, 0, 0.06, 0, 0, 0, 0, 0.04);
      for (let i = 0; i < 8; i++) b.box(i % 2 ? CREAM : c, 0.39, 2.5, 0.1, -1.365 + i * 0.39, 1.3, -0.92, 0, 0, 0, 0.02);
      [-1.52, 1.52].forEach((x) => { b.box(WOOD2, 0.12, 2.55, 0.12, x, 1.3, 0.88, 0, 0, 0, 0.03).box(c, 0.08, 1.0, 1.8, x, 0.56, 0, 0, 0, 0, 0.03); });
      /* The counter, with stripes under it and a row of ducks to win on top */
      for (let i = 0; i < 8; i++) b.box(i % 2 ? c : CREAM, 0.39, 0.72, 0.1, -1.365 + i * 0.39, 0.44, 0.88, 0, 0, 0, 0.02);
      b.box(WOOD, 3.3, 0.1, 0.5, 0, 0.84, 0.86, 0, 0, 0, 0.04);
      [-1.1, -0.72, 0.72, 1.1].forEach((x, i) => b.at(x, 0.89, 0.86, 0.5 - i * 0.3, 1, () => b.put(ball(), "#FFC83D", 0, 0.09, 0, 0, 0, 0, 0.26, 0.18, 0.2).put(ball(), "#FFC83D", 0.08, 0.22, 0, 0, 0, 0, 0.15).put(dot(), "#F28C28", 0.17, 0.21, 0, 0, 0, 0, 0.09, 0.04, 0.07)));
      /* Teddy bears on two shelves, one on each side of the wheel */
      [-1.14, 1.14].forEach((x, k) => [1.12, 1.78].forEach((y, j) => { b.box(WOOD, 0.62, 0.06, 0.34, x, y, -0.72, 0, 0, 0, 0.02); b.at(x, y + 0.03, -0.7, 0, 1, () => PIECE.teddy(b, [["#C98F5E", "#F9A9BD"], ["#6FA8DC", "#FFFDF5"]][k][j])); }));
      /* The striped awning, with a round edge like the market's stalls */
      for (let i = 0; i < 8; i++) { const x = -1.4 + i * 0.4, q = i % 2 ? CREAM : c; b.box(q, 0.402, 0.08, 1.25, x, 2.76, 0.55, 0, 0.34, 0, 0.02).box(q, 0.402, 0.08, 0.95, x, 2.76, -0.5, 0, -0.34, 0, 0.02).put(K.sphere(10, 6), q, x, 2.52, 1.13, 0, 0, 0, 0.4, 0.32, 0.09); }
      return b;
    },
    /* A small teddy bear that sits, 0.5 tall */
    teddy(b, c) {
      b.put(ball(), c, 0, 0.17, 0, 0, 0, 0, 0.3, 0.32, 0.26).put(ball(), c, 0, 0.4, 0.02, 0, 0, 0, 0.27, 0.25, 0.24).put(dot(), "#FFF3DC", 0, 0.37, 0.12, 0, 0, 0, 0.13, 0.1, 0.09).put(dot(), "#3A2A20", 0, 0.39, 0.165, 0, 0, 0, 0.045);
      [-1, 1].forEach((sd) => b.put(dot(), c, sd * 0.1, 0.51, 0, 0, 0, 0, 0.11).put(dot(), c, sd * 0.11, 0.06, 0.15, 0, 0, 0, 0.13, 0.12, 0.2).put(dot(), c, sd * 0.16, 0.22, 0.08, 0, 0, 0, 0.1, 0.18, 0.1).put(dot(), "#3A2A20", sd * 0.055, 0.44, 0.125, 0, 0, 0, 0.035));
      return b;
    },
    /* The prize wheel, 1.5 across, with its middle at 0. It has colors and no numbers. */
    prizewheel(b) {
      const COL = ["#D9604F", "#FFC83D", "#2F8F92", "#F9A9BD", "#4E8AC9", "#FFC83D", "#5FA052", "#F28C28"].map(rgb);
      b.put(K.turn([[0, 0.05], [0.66, 0.05]], 32, (u) => COL[Math.floor(u * 8) % 8]), null, 0, 0, 0, 0, PI / 2).put(K.turn([[0.64, 0.08], [0.74, 0.08], [0.76, 0], [0.7, -0.05], [0, -0.05]], 28), WOOD2, 0, 0, 0, 0, PI / 2).put(dot(), CREAM, 0, 0, 0.07, 0, 0, 0, 0.24, 0.24, 0.12);
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; b.put(dot(), "#FFF3B8", Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.09, 0, 0, 0, 0.075); }
      return b;
    },
    /* The bell tower: hit the pad, and the puck goes up to the bell. 2.9 tall, so the bell shows from the kitchen. No numbers. */
    belltower(b, bare) {
      b.box(WOOD2, 0.95, 0.14, 0.95, 0, 0.07, 0, 0, 0, 0, 0.04).box("#3F78B5", 0.5, 2.5, 0.12, 0, 1.3, -0.12, 0, 0, 0, 0.04).box(CREAM, 0.3, 2.3, 0.05, 0, 1.3, -0.04, 0, 0, 0, 0.02);
      [RED, "#F28C28", "#FFC83D", "#5FA052", TEAL].forEach((c, i) => [-1, 1].forEach((sd) => b.box(c, 0.08, 0.36, 0.04, sd * 0.1, 2.16 - i * 0.44, 0, 0, 0, 0, 0.02)));
      b.put(K.turn([[0, 0.22], [0.07, 0.21], [0.13, 0.14], [0.16, 0.03], [0.2, 0], [0, 0]], 16), "#FFC83D", 0, 2.6, -0.06).put(K.turn([[0, 0.12], [0.2, 0.12], [0.22, 0.06], [0.2, 0]], 16), RED, 0, 0.14, 0.3);
      if (!bare) PIECE.puck(b, 0.3);
      return b;
    },
    puck(b, y) { return b.box(RED, 0.26, 0.13, 0.12, 0, y || 0, 0.02, 0, 0, 0, 0.04); },
    /* A pinwheel's sails, 0.7 across, with its middle at 0 */
    pinwheel(b) {
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.put(K.sphere(8, 5), [RED, "#FFC83D", TEAL][i % 3], Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0, 0, 0.35, a, 0.36, 0.17, 0.05); }
      return b.put(dot(), CREAM, 0, 0, 0.03, 0, 0, 0, 0.11, 0.11, 0.08);
    },
    /* A pigeon, 0.35 long */
    pigeon(b) {
      b.put(ball(), "#8E9AA6", 0, 0.17, 0, 0, -0.2, 0, 0.18, 0.17, 0.3).put(ball(), "#6E8C8A", 0, 0.27, 0.1, 0, 0, 0, 0.12, 0.14, 0.12).put(dot(), "#7B8794", 0, 0.34, 0.13, 0, 0, 0, 0.11).put(dot(), "#E8B04A", 0, 0.33, 0.2, 0, 0, 0, 0.04, 0.03, 0.07).box("#66727E", 0.1, 0.03, 0.16, 0, 0.18, -0.18, 0, -0.1, 0, 0.012);
      [-1, 1].forEach((sd) => b.put(dot(), "#A9B4BE", sd * 0.08, 0.19, -0.02, 0, 0, 0, 0.05, 0.12, 0.24).put(dot(), "#2A2320", sd * 0.045, 0.36, 0.16, 0, 0, 0, 0.025).box("#D98C5A", 0.02, 0.1, 0.02, sd * 0.045, 0.05, 0.01, 0, 0, 0, 0.005));
      return b;
    },
    /* A dog on a walk, 0.85 long and 0.8 tall. part: "body", or 0 or 1 for a pair of legs that swing together. Nothing: the whole dog */
    dog(b, part) {
      const FUR = "#D9A35F", WHITE = "#FFF6E4", all = part === undefined;
      if (all || part === "body") {
        b.put(ball(), FUR, 0, 0.42, -0.02, 0, 0, 0, 0.32, 0.3, 0.68).put(ball(), WHITE, 0, 0.38, 0.2, 0, 0, 0, 0.25, 0.26, 0.26).put(ball(), FUR, 0, 0.66, 0.36, 0, 0, 0, 0.32, 0.29, 0.3).put(ball(), WHITE, 0, 0.61, 0.5, 0, 0, 0, 0.17, 0.14, 0.2).put(dot(), "#2A2320", 0, 0.65, 0.6, 0, 0, 0, 0.065, 0.055, 0.05);
        [-1, 1].forEach((sd) => b.put(dot(), "#A8703A", sd * 0.155, 0.66, 0.32, 0, 0, sd * 0.25, 0.08, 0.26, 0.15).put(dot(), "#2A2320", sd * 0.085, 0.71, 0.485, 0, 0, 0, 0.045, 0.055, 0.04));
        b.put(K.tube([[0, 0.5, -0.32], [0, 0.66, -0.44], [0.02, 0.8, -0.42]], 0.045, 7), FUR).put(K.turn([[0.15, 0.03], [0.16, 0], [0.15, -0.03]], 14), RED, 0, 0.53, 0.26, 0, 0.5);
      }
      [0, 1].forEach((k) => { if (all || part === k) [[-0.1, 0.2], [0.1, -0.24]].forEach(([x, z]) => b.box(k ? FUR : "#CF9852", 0.1, 0.3, 0.11, k ? -x : x, 0.16, z, 0, 0, 0, 0.035)); });
      return b;
    },
    /* A round balloon on a string, 1.5 tall. It is held at the bottom of the string. */
    balloon(b, c) { return b.put(K.sphere(14, 10), c || RED, 0, 1.3, 0, 0, 0, 0, 0.5, 0.58, 0.5).put(dot(), c || RED, 0, 0.99, 0, 0, 0, 0, 0.09, 0.07, 0.09).put(K.tube([[0, 0.98, 0], [0.04, 0.6, 0], [-0.02, 0.3, 0], [0, 0, 0]], 0.012, 4), CREAM); },
    /* A market bag with bread and greens in it */
    marketbag(b) {
      b.box("#E4C68F", 0.42, 0.36, 0.22, 0, 0.18, 0, 0, 0, 0, 0.05).put(K.tube([[-0.13, 0.32, 0.1], [-0.1, 0.56, 0.1], [0.1, 0.56, 0.1], [0.13, 0.32, 0.1]], 0.022, 5), WOOD2);
      b.box("#D9964A", 0.11, 0.44, 0.1, 0.1, 0.46, -0.02, 0, 0, -0.22, 0.045);
      [[-0.12, 0.42, 0], [-0.04, 0.46, -0.04], [-0.15, 0.38, 0.05]].forEach(([x, y, z], i) => b.put(dot(), ["#6FAF48", "#8CC55A", "#5FA052"][i], x, y, z, 0, 0, 0, 0.17, 0.2, 0.15));
      return b;
    }
  };
  Object.assign(V.food, PIECE);

  /* ---------- What moves ---------- */
  const LOOKS = [4, 3, 5, 2, 6], WALK = 12, IDLE = 8;
  V.life = function (st, o) {
    o = o || {};
    const calm = st.calm, r = V.rnd(o.seed || 5), rand = (a, b) => a + Math.random() * (b - a), hard = () => st.mats.hard, cloths = [], jobs = [], skip = o.skip;
    const looks = LOOKS.filter((n) => n - 1 !== skip).map((n) => "MINI-LOOK-" + n);
    const mesh = (make, x, y, z, k) => { const m = st.mesh(make(V.Clay()), "hard"); m.position.set(x, y, z); m.scale.setScalar(k || 1); return m; };
    /* Small copies that each move by themselves, in one draw call */
    const flock = (make, n) => {
      const im = new T.InstancedMesh(st.keep(make(V.Clay()).geo()), hard(), n), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3();
      im.frustumCulled = false; st.add(im);
      return { set(i, x, y, z, ry, rx, rz, k) { im.setMatrixAt(i, m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0, "YXZ")), s.setScalar(k || 1))); im.instanceMatrix.needsUpdate = true; } };
    };
    let wheel = null, tower = null, folks = [];

    /* One person: moved by hand, and drawn again only when the pose changes */
    function person(id, x, z, size, face) {
      const q = V.foodPerson(st, id, x, z, { size, turn: face });
      if (!q) return null;
      return Object.assign(q, { clip: "idle", t: rand(0, 3), shown: -1 });
    }
    function pose(p, clip, dt, speed) {
      if (clip !== p.clip) { p.clip = clip; p.t = 0; p.shown = -1; }
      p.t += dt;
      const f = Math.floor((p.t * (speed || IDLE)) % KIT.kkClip(clip).n * (clip === "idle" ? 1 : 2)) / (clip === "idle" ? 1 : 2);
      if (f !== p.shown) { p.shown = f; p.k.play(clip, f); }
    }
    const turnTo = (p, to, dt) => { const d = to - p.body.rotation.y; p.body.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 6); };

    const L = {
      cloth(list) { cloths.push(...list); },
      rope(b, a, z, dip, n, colors, size) {
        const at = (q) => [a[0] + (z[0] - a[0]) * q, a[1] + (z[1] - a[1]) * q - Math.sin(q * PI) * dip, a[2] + (z[2] - a[2]) * q], k = size || 1, ry = -Math.atan2(z[2] - a[2], z[0] - a[0]);
        b.put(K.tube(Array.from({ length: 11 }, (_, i) => at(i / 10)), 0.02 * k, 5), CREAM);
        for (let i = 0; i < n; i++) { const [x, y, q] = at((i + 0.5) / n); cloths.push({ x, y, z: q + 0.02, w: 0.4 * k, h: 0.42 * k, c: colors[i % colors.length], ry, tri: true }); }
      },
      carousel(b, x, z, k, riders) {
        const M = V.food.carousel; b.at(x, 0, z, 0, k, () => M(b, "still"));
        const g = new T.Group(), roof = new T.Mesh(st.keep(M(V.Clay(), "turn").geo()), hard()), h = [0, 1].map((n) => new T.Mesh(st.keep(M(V.Clay(), n, riders).geo()), hard()));
        g.add(roof, ...h); g.position.set(x, 0, z); g.scale.setScalar(k); st.add(g);
        const go = (t) => { g.rotation.y = -t * 0.45; h.forEach((m, i) => { m.position.y = Math.sin(t * 2.1 + i * PI) * 0.15; }); };
        go(0.4); if (!calm) jobs.push((dt, t) => go(t));
      },
      booth(b, x, z, k) {
        b.at(x, 0, z, 0, k, () => PIECE.booth(b));
        const m = mesh(PIECE.prizewheel, x, 1.62 * k, z - 0.8 * k, k); mesh((c) => c.box(RED, 0.12, 0.2, 0.1, 0, 0, 0, 0, 0, 0, 0.03), x, 2.4 * k, z - 0.7 * k, k); m.rotation.z = 0.3;
        wheel = { v: 0, wait: 2, spin() { if (wheel.v < 0.5) wheel.v = rand(7, 10); wheel.wait = rand(7, 11); } };
        if (!calm) jobs.push((dt) => { if ((wheel.wait -= dt) < 0) wheel.spin(); if (wheel.v > 0) { wheel.v = Math.max(0, wheel.v - dt * (0.5 + wheel.v * 0.42)); m.rotation.z -= wheel.v * dt; } });
      },
      tower(b, x, z, k) {
        b.at(x, 0, z, 0, k, () => PIECE.belltower(b, true));
        const m = mesh(PIECE.puck, x, 0.3 * k, z, k); tower = { a: 1, high: 2.2, hit() { tower.a = 0; tower.high = rand(0, 1) < 0.5 ? 2.2 : rand(1.2, 1.9); } };
        if (!calm) jobs.push((dt) => { if (tower.a < 1) { tower.a = Math.min(1, tower.a + dt * 0.75); const q = tower.a * 2 - 1; m.position.y = (0.3 + tower.high * (1 - q * q)) * k; } });
      },
      pinwheels(b, list) {
        const f = flock(PIECE.pinwheel, list.length), put = (t) => list.forEach(([x, z, k], i) => f.set(i, x, 1.15 * k, z + 0.07, 0, 0, -t * (1.7 + i * 0.35) - Math.sin(t * 0.7 + i) * 1.1, k));
        list.forEach(([x, z, k]) => b.box(WOOD, 0.05 * k, 1.15 * k, 0.05 * k, x, 0.575 * k, z)); put(0.5);
        if (!calm) jobs.push((dt, t) => put(t));
      },
      birds(list) {
        const f = flock(PIECE.pigeon, list.length), all = list.map(([x, z], i) => ({ x, z, hx: x, hz: z, ry: r() * 6, a: 1, from: null, t: r() * 5, i }));
        const put = (q, y, rx) => f.set(q.i, q.x, y || 0, q.z, q.ry, rx || 0, 0, 1);
        all.forEach((q) => put(q, 0, q.i % 2 ? 0.8 : 0));
        if (calm) return;
        const hop = (q, x, z) => { q.from = [q.x, q.z]; q.to = [x, z]; q.a = 0; q.ry = Math.atan2(x - q.x, z - q.z); q.far = Math.hypot(x - q.x, z - q.z); };
        jobs.push((dt) => all.forEach((q) => {
          q.t += dt;
          if (q.a < 1) { q.a = Math.min(1, q.a + dt / (0.25 + q.far * 0.3)); q.x = q.from[0] + (q.to[0] - q.from[0]) * q.a; q.z = q.from[1] + (q.to[1] - q.from[1]) * q.a; put(q, Math.sin(q.a * PI) * Math.min(0.7, 0.12 + q.far * 0.22)); return; }
          const near = folks.find((p) => p.on && Math.hypot(p.body.position.x - q.x, p.body.position.z - q.z) < 1.15);
          if (near) { const sd = near.dir || 1; return hop(q, q.x + sd * rand(1.6, 2.4), q.hz + rand(-0.4, 0.3)); }
          if (Math.abs(q.x - q.hx) > 0.8 && q.t > 5 || q.t > 9) { q.t = rand(0, 4); return hop(q, q.hx + rand(-0.5, 0.5), q.hz + rand(-0.25, 0.25)); }
          const w = (q.t * 0.55 + q.i * 0.37) % 1; put(q, 0, w < 0.4 ? Math.abs(Math.sin(w / 0.4 * PI * 3)) * 0.85 : 0);
        }));
      },
      keeper(x, z, q) {
        const p = person(looks[2], x, z, q.size, q.turn || 0); if (!p) return;
        let next = rand(3, 7), wave = 0;
        if (!calm) jobs.push((dt) => { wave -= dt; if ((next -= dt) < 0) { wave = 2.1; next = rand(8, 14); } pose(p, wave > 0 ? "wave" : "idle", dt, wave > 0 ? 12 : IDLE); });
      },
      walkers(q) {
        const size = q.size || 1, edge = q.edge || 10, speed = 1.55 * size;
        q.lanes.forEach((z, i) => {
          if (o.busy && i === 0) return;
          const kid = i === 1, k = size * (kid ? 0.82 : 1), stops = q.stops.filter((s) => s[0] === i), first = stops[0] || [i, 0];
          const p = person(looks[i], calm ? first[1] : 0, z, k, calm ? PI * 0.88 : 0); if (!p) return;
          folks.push(p);
          const g = new T.Group(); p.body.add(g);
          const carry = (q.carry || [])[i];
          const thing = (make, x, y, zz, s) => { const m = new T.Mesh(st.keep(make(V.Clay()).geo()), hard()); m.position.set(x, y, zz); m.scale.setScalar(s || 1); g.add(m); return m; };
          let float = null, dog = null, lead = null;
          /* The leash goes from the hand to the dog's collar, wherever the hand is */
          const leash = () => { const a = p.k.jpos("handslot.r").multiplyScalar(k), z = new T.Vector3(-0.46, 0.6, 1.2).multiplyScalar(k), d = z.clone().sub(a); lead.position.copy(a); lead.scale.z = d.length(); lead.rotation.set(-Math.atan2(d.y, Math.hypot(d.x, d.z)), Math.atan2(d.x, d.z), 0, "YXZ"); };
          /* What they carry is in their hand, so it moves with the arm */
          if (carry === "balloon") float = V.inHand(st, p.k, "l", (b) => PIECE.balloon(b, i ? "#D9604F" : "#4E8AC9"), 0, 1).children[0];
          if (carry === "bag") V.inHand(st, p.k, "l", PIECE.marketbag, 0.55, 1.15);
          if (carry === "dog") { dog = [thing((b) => PIECE.dog(b, "body"), -0.45 * k, 0, 1.0 * k, k)]; [0, 1].forEach((n) => dog.push(thing((b) => PIECE.dog(b, n), -0.45 * k, 0, 1.0 * k, k))); lead = thing((b) => b.put(K.tube([[0, 0, 0], [0, -0.09, 0.3], [0, -0.13, 0.6], [0, -0.09, 0.85], [0, 0, 1]], 0.018, 4), RED), 0, 0, 0, k); leash(); }
          if (calm) { p.on = true; return; }
          /* Already on the way when the scene opens, so the place never looks empty */
          p.dir = i % 2 ? -1 : 1; p.body.position.x = p.dir * -(edge * (0.25 + 0.3 * i)); p.on = true; p.wait = 0; p.pause = 0; p.stop = stops.find((s) => (s[1] - p.body.position.x) * p.dir > 1) || null;
          jobs.push((dt, t) => {
            if (!p.on) { if ((p.wait -= dt) > 0) return; p.on = true; p.body.visible = true; p.dir = Math.random() < 0.5 ? 1 : -1; p.body.position.x = -p.dir * edge; p.body.rotation.y = p.dir * PI / 2; p.stop = stops.length && Math.random() < 0.75 ? stops[Math.floor(Math.random() * stops.length)] : null; }
            const b = p.body, at = b.position; let step = 0;
            if (p.pause > 0) {
              const was = p.pause; p.pause -= dt; turnTo(p, PI * 0.96, dt);
              if (was > 3 && p.pause <= 3) { if (p.stop[2] === "wheel" && wheel) wheel.spin(); if (p.stop[2] === "tower" && tower) tower.hit(); }
              const joy = p.stop[2] !== "look" && p.pause < 1.5 && p.pause > 0;
              pose(p, joy ? "cheer" : "idle", dt, joy ? 14 : IDLE); if (p.pause <= 0) p.stop = null;
            } else {
              step = speed * dt; at.x += p.dir * step; turnTo(p, p.dir * PI / 2, dt); pose(p, "walk", dt, WALK * (kid ? 1.15 : 1));
              if (p.stop && (at.x - p.stop[1]) * p.dir >= 0) p.pause = rand(3.6, 5);
              if (at.x * p.dir > edge) { p.on = false; b.visible = false; p.wait = rand(1, 5); }
            }
            if (float) { float.rotation.z = Math.sin(t * 1.3 + i) * 0.1; float.rotation.x = Math.cos(t * 1.1) * 0.06 - (step ? 0.14 : 0); }
            if (dog) { leash(); const s = step ? Math.sin(t * 11) : 0; dog[0].position.y = step ? Math.abs(s) * 0.03 : 0; [1, 2].forEach((n) => { const a = s * (n === 1 ? 0.4 : -0.4), hip = 0.32 * k; dog[n].rotation.x = a; dog[n].position.y = hip * (1 - Math.cos(a)); dog[n].position.z = 1.0 * k - hip * Math.sin(a); }); dog[0].rotation.z = step ? 0 : Math.sin(t * 9) * 0.03; }
          });
        });
      },
      done() {
        if (cloths.length) {
          const g = st.keep(clothShape(cloths)), m = new T.Mesh(g, K.mat(st, { side: T.DoubleSide, key: "cloth" })); m.frustumCulled = false; st.add(m);
          if (!calm) jobs.push((dt, t) => g.wave(t));
        }
        if (jobs.length) st.tick((dt, t) => jobs.forEach((f) => f(dt, t)));
      }
    };
    return L;
  };
})();
