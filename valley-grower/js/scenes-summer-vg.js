/* Valley Grower 3D scenes for Summer: the plant and its parts, the water's trip from the
   Sierra Nevada to the farm, and the rows that need watering. See scenes-vg.js for how these work. */
(function () {
  const { s } = KIT;
  const V = KIT.vg3d;
  if (!V || !V.swap) return;
  const T = window.THREE, { swap, FARM } = V, { pts, ease, smooth } = V.util;

  /* ---------- Round 1: one big plant seen from the side, with the soil cut away to show the roots ---------- */
  swap("plantDiagram", (st) => {
    /* The camera sits low, level with the plant. 80 SVG units = 1 unit in 3D, and the ground is at SVG y = 380. */
    st.view({ pos: [0, 1.25, 13], look: [0, 1.25, 0], fov: 30, sky: "#BFE3F2" });
    const X = (x) => (x - 400) / 80, Y = (y) => (380 - y) / 80;
    const grass = st.grass("#93BC6E", 120);
    grass.position.set(0, 0, -59.6);
    /* The cut soil wall, painted with layers and pebbles */
    const wall = st.patch(-12, -4.5, 12, 0, 40, (g, w, hh) => {
      const r = V.rnd(8);
      g.fillStyle = "#8A5A36"; g.fillRect(0, 0, w, hh);
      g.fillStyle = "#7A4E2E"; g.fillRect(0, hh * 0.55, w, hh);
      g.fillStyle = "#5E7F3A"; g.fillRect(0, 0, w, 7);
      g.fillStyle = "#6D4426"; g.fillRect(0, 7, w, 6);
      for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,225,180,.12)" : "rgba(50,28,10,.16)"; g.beginPath(); g.arc(r() * w, 12 + r() * hh, 1 + r() * 3.4, 0, 7); g.fill(); }
      for (let i = 0; i < 46; i++) { g.fillStyle = ["#B9A58C", "#A39585", "#C9B79C"][i % 3]; g.beginPath(); g.ellipse(r() * w, 30 + r() * hh, 4 + r() * 7, 3 + r() * 4, r() * 3, 0, 7); g.fill(); }
    });
    wall.mesh.rotation.x = 0; wall.mesh.position.set(0, -2.25, 0.3); wall.mesh.material.transparent = false; wall.mesh.material.depthWrite = true;
    /* A tall, narrow stage sees further down. Deeper soil and rock carry on under the picture. */
    const deep = st.patch(-14, -11, 14, 0, 24, (g, w, hh) => {
      const r = V.rnd(18);
      g.fillStyle = "#7A4E2E"; g.fillRect(0, 0, w, hh);
      g.fillStyle = "#6B4429"; g.fillRect(0, hh * 0.3, w, hh);
      g.fillStyle = "#5C3B25"; g.fillRect(0, hh * 0.66, w, hh);
      for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,225,180,.1)" : "rgba(50,28,10,.16)"; g.beginPath(); g.arc(r() * w, r() * hh, 1 + r() * 3, 0, 7); g.fill(); }
      for (let i = 0; i < 90; i++) { const k = r(); g.fillStyle = ["#B9A58C", "#A39585", "#C9B79C", "#8F8377"][i % 4]; g.beginPath(); g.ellipse(r() * w, k * k * hh * 0.4 + r() * hh * 0.6, 4 + r() * 9 + k * 6, 3 + r() * 5 + k * 3, r() * 3, 0, 7); g.fill(); }
    });
    deep.mesh.rotation.x = 0; deep.mesh.position.set(0, -10, 0.3); deep.mesh.material.transparent = false; deep.mesh.material.depthWrite = true;
    /* Far away: the Sierra Nevada, low hills, trees, clouds, and the sun */
    const far = V.Builder(), soft = V.Builder(), r = V.rnd(21);
    [[-33, 9], [-22, 12], [-11, 8.5], [1, 13], [13, 10], [24, 12], [35, 8.5]].forEach(([x, hgt], i) => V.peak(far, x, -48 - (i % 2) * 5, hgt, hgt * 1.5, i * 1.3));
    for (let x = -34; x <= 34; x += 6) far.p("ball", x % 4 ? "#86B266" : "#7CA85E", 9 + r() * 4, 3.2 + r() * 2, 5, x + r() * 3, 0, -30 - r() * 6);
    for (let i = 0; i < 26; i++) { const x = -22 + r() * 44, z = -6 - r() * 20; if (Math.abs(x) < 6.5) continue; V.tree(soft, 2 + r() * 1.4, x, z, r()); }
    for (let i = 0; i < 40; i++) { const x = -9 + r() * 18, z = -0.6 - r() * 5, c = ["#FBF4E6", "#F4B8C6", "#F6D365"][i % 3]; if (Math.abs(x) < 0.5) continue; V.flower(soft, c, x, z, 1.1); }
    V.windmill(st, far, 5, -11, -15, 0.6); far.m("home", 3.4, 12, 0, -13, -0.5);
    st.mesh(far, "hard"); st.mesh(soft, "soft");
    const sky = V.Builder();
    sky.m("cloud", 3.4, -16, 12, -40, 0.2).m("cloud", 2.6, 2, 15, -44, 1).m("cloud", 2.2, -4, 6.3, -20, 0.4, 0.8);
    sky.p("ball", "#FFD766", 3.2, 3.2, 3.2, 16.2, 13.6, -40);
    /* More clouds higher up, for a tall, narrow stage */
    sky.m("cloud", 3.2, 9, 24, -44, 0.6).m("cloud", 2.4, -12, 30, -42, 1.4).m("cloud", 3.6, -3, 38, -46, 0.3).m("cloud", 2.6, 13, 45, -44, 1.1).m("cloud", 2.2, -9, 51, -42, 0.8);
    const skyMesh = st.mesh(sky, st.keep(new T.MeshBasicMaterial({ vertexColors: true })));
    st.tick((dt, now) => { skyMesh.position.x = Math.sin(now * 0.05) * 1.5; });

    /* The plant. Each part is its own piece so it can light up or wiggle by itself. */
    const Z = 0.6;
    const make = (fill) => {
      const b = V.Builder(); fill(b);
      const mat = st.keep(st.swayMat(0.012));
      const m = new T.Mesh(st.keep(b.geo()), mat);
      st.add(m);
      return m;
    };
    const chain = (b, color, list, t0, t1) => list.forEach((p, i) => { if (i) b.seg(color, [X(list[i - 1][0]), Y(list[i - 1][1]), Z], [X(p[0]), Y(p[1]), Z], t0 + (t1 - t0) * i / (list.length - 1)); });
    const mesh = {
      roots: make((b) => {
        const C = "#FFF0CC";
        chain(b, C, [[400, 378], [397, 420], [382, 450], [350, 480]], 0.13, 0.05);
        chain(b, C, [[400, 378], [404, 430], [409, 475], [405, 520]], 0.14, 0.05);
        chain(b, C, [[400, 378], [412, 415], [440, 445], [470, 470]], 0.13, 0.05);
        chain(b, C, [[380, 440], [360, 446], [340, 441], [318, 452]], 0.07, 0.04);
        chain(b, C, [[420, 455], [440, 465], [455, 480], [461, 502]], 0.07, 0.04);
        chain(b, C, [[406, 470], [388, 490], [378, 512]], 0.06, 0.035);
      }),
      stem: make((b) => {
        const C = "#79B657";
        chain(b, C, [[400, 384], [397, 330], [402, 270], [401, 210], [398, 150]], 0.24, 0.15);
        chain(b, C, [[399, 250], [430, 232], [462, 220], [492, 202]], 0.13, 0.1);
        chain(b, C, [[398, 200], [370, 181], [345, 169], [322, 152]], 0.13, 0.1);
      }),
      leaves: make((b) => {
        [[402, 320, 20, 1], [396, 300, 20, -1], [402, 270, 35, 1], [396, 230, 35, -1]].forEach(([x, y, deg, side], i) => {
          const a = deg * Math.PI / 180, cx = X(x) + side * Math.cos(a) * 0.52, cy = Y(y) + Math.sin(a) * 0.52;
          b.p("ball", i % 2 ? "#8ACB66" : "#7DC05C", 1.04, 0.46, 0.14, cx, cy, Z, 0, 0, side * a);
          b.p("box", "#5FA349", 0.92, 0.05, 0.05, cx, cy, Z + 0.07, 0, 0, side * a);
        });
      }),
      flower: make((b) => {
        const cx = X(320), cy = Y(145);
        for (let a = 0; a < 5; a++) { const t = a * 1.2566 + 0.3; b.p("ball", "#FBDD4A", 0.42, 0.3, 0.14, cx + Math.cos(t) * 0.24, cy + Math.sin(t) * 0.24, Z + 0.04, 0, 0, t); }
        b.p("ball", "#F08A24", 0.28, 0.28, 0.2, cx, cy, Z + 0.1);
      }),
      fruit: make((b) => {
        const cx = X(500), cy = Y(225);
        b.p("ball", "#DE4B3C", 0.9, 0.82, 0.86, cx, cy, Z).p("bit", "#F3A79B", 0.2, 0.12, 0.1, cx - 0.2, cy + 0.2, Z + 0.36, 0, 0, 0.6);
        for (let a = 0; a < 5; a++) b.p("ball", "#4C9443", 0.34, 0.07, 0.12, cx + Math.cos(a * 1.2566) * 0.13, cy + 0.4, Z + Math.sin(a * 1.2566) * 0.13, -a * 1.2566);
        b.p("cyl", "#4C9443", 0.07, 0.2, 0.07, cx, cy + 0.48, Z);
      })
    };
    /* See-through SVG shapes over each part take the taps and the keyboard */
    const g = s("g", { class: "plant-diagram" });
    const clear = { fill: "transparent" }, line = (d, w) => s("path", { d, stroke: "transparent", "stroke-width": w, fill: "none", "stroke-linecap": "round" });
    const part = (name, ...kids) => s("g", { class: "part", "data-part": name }, ...kids);
    const parts = {
      roots: part("roots", s("rect", Object.assign({ x: 300, y: 386, width: 200, height: 150 }, clear))),
      stem: part("stem", line("M400 380 C396 320 404 260 398 150", 34), line("M399 250 C430 230 460 220 490 200 M398 200 C370 180 345 170 320 150", 24)),
      leaves: part("leaves", ...[[402, 320, -20], [396, 300, 200], [402, 270, -35], [396, 230, 215]].map(([x, y, rot]) => s("ellipse", Object.assign({ cx: 40, cy: 0, rx: 46, ry: 22, transform: `translate(${x} ${y}) rotate(${rot})` }, clear)))),
      flower: part("flower", s("circle", Object.assign({ cx: 320, cy: 145, r: 40 }, clear))),
      fruit: part("fruit", s("circle", Object.assign({ cx: 500, cy: 225, r: 42 }, clear)))
    };
    g.append(parts.roots, parts.stem, parts.leaves, parts.flower, parts.fruit);
    const state = {};
    Object.keys(parts).forEach((name) => {
      const el = parts[name], m = mesh[name], q = state[name] = { hot: false, nope: -9 };
      const paint = () => { m.material.emissive.set(el.classList.contains("found") ? "#1E1E1E" : q.hot ? "#3A3A3A" : "#000000"); };
      const hot = (on) => () => { q.hot = on; paint(); };
      el.addEventListener("pointerenter", hot(true)); el.addEventListener("pointerleave", hot(false));
      el.addEventListener("focus", hot(true)); el.addEventListener("blur", hot(false));
      st.watch(el, () => { paint(); if (el.classList.contains("nope") && st.time - q.nope > 0.45) q.nope = st.time; });
      st.tick((dt, now) => {
        const k = (now - q.nope) / 0.4;
        m.rotation.z = k < 1 && !st.calm ? Math.sin(k * Math.PI * 4) * 0.06 * (1 - k) : 0;
        const pop = el.classList.contains("found") ? 1.04 : 1;
        m.scale.x += (pop - m.scale.x) * 0.2;
      });
    });
    const labelAt = { roots: [540, 470], stem: [300, 300], leaves: [560, 310], flower: [220, 110], fruit: [610, 225] };
    return { g, parts, labelAt };
  });

  /* ---------- The dam: a curved concrete wall that bows toward the lake, with a spillway in the middle ----------
     The wall runs along z, from z - half to z + half, with the lake on the +x side. Water leaves through the opening
     under the walkway and runs down a chute on the -x side. V.damWater adds that water to its own builder. */
  const DAM = { bow: 0.34, N: 10, high: 1.0, spill: 0.66, run: 1.25 };
  const damLine = (x, z, half) => Array.from({ length: DAM.N + 1 }, (_, i) => { const t = i / DAM.N * 2 - 1; return [x + DAM.bow * (1 - t * t), z + t * half]; });
  V.dam = function (b, x, z, half) {
    const pts = damLine(x, z, half), N = DAM.N, mid = N / 2, WALL = "#D5CCBC", BASE = "#A99E8D", CAP = "#EAE3D5", RIB = "#C4BAA8", RAIL = "#8F8377";
    for (let i = 0; i < N; i++) {
      const a = pts[i], c = pts[i + 1], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx), mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
      const nx = -dz / L, nz = dx / L, open = i === mid - 1 || i === mid, hgt = open ? DAM.spill : DAM.high;   // (nx, nz) points downstream
      b.p("box", BASE, L + 0.1, 0.42, 0.8, mx + nx * 0.12, 0.21, mz + nz * 0.12, ry);
      b.p("box", WALL, L + 0.08, hgt, 0.46, mx, hgt / 2, mz, ry);
      b.p("box", CAP, L + 0.08, 0.1, 0.6, mx, DAM.high + 0.04, mz, ry);
      [-0.27, 0.27].forEach((k) => b.p("box", RAIL, L + 0.04, 0.035, 0.035, mx + nx * k, DAM.high + 0.2, mz + nz * k, ry));
      /* A post at each joint, piers beside the spillway, and sloped ribs down the back of the wall */
      [-0.27, 0.27].forEach((k) => b.p("box", RAIL, 0.045, 0.18, 0.045, a[0] + nx * k, DAM.high + 0.14, a[1] + nz * k, ry));
      if (i >= mid - 1 && i <= mid + 1) b.p("box", RIB, 0.2, DAM.high + 0.02, 0.74, a[0] + nx * 0.06, DAM.high / 2, a[1] + nz * 0.06, ry);
      else if (i > 0) b.p("box", RIB, 0.16, 0.9, 0.3, a[0] + nx * 0.36, 0.4, a[1] + nz * 0.36, ry, 0.42);
    }
    /* The chute that carries spilled water down to the canal, with a low wall on each side */
    const w = pts[mid + 1][1] - pts[mid - 1][1], cx = pts[mid][0] - 0.2, slope = Math.atan2(DAM.spill - 0.06, DAM.run), len = Math.hypot(DAM.spill - 0.06, DAM.run);
    b.p("box", RIB, len, 0.1, w - 0.16, cx - DAM.run / 2, DAM.spill / 2 - 0.03, z, 0, 0, slope);
    [-1, 1].forEach((sd) => b.p("box", WALL, len + 0.1, 0.24, 0.1, cx - DAM.run / 2, DAM.spill / 2 + 0.03, z + sd * (w / 2 - 0.06), 0, 0, slope));
    /* A small gatehouse at the far end of the walkway */
    const e = pts[1];
    b.p("box", "#EFE6D2", 0.44, 0.42, 0.44, e[0], DAM.high + 0.29, e[1]).p("cone", "#C9503F", 0.7, 0.3, 0.7, e[0], DAM.high + 0.64, e[1], 0.4).p("box", "#6F8FA0", 0.14, 0.16, 0.03, e[0], DAM.high + 0.32, e[1] + 0.225);
    return b;
  };
  V.damWater = function (b, x, z, half) {
    const pts = damLine(x, z, half), mid = DAM.N / 2, w = pts[mid + 1][1] - pts[mid - 1][1] - 0.34, cx = pts[mid][0] - 0.2, slope = Math.atan2(DAM.spill - 0.06, DAM.run), len = Math.hypot(DAM.spill - 0.06, DAM.run);
    b.p("box", "#3FA7DC", 0.6, 0.08, w, pts[mid][0], DAM.spill + 0.02, z);
    b.p("box", "#4FB3E4", len, 0.06, w, cx - DAM.run / 2, DAM.spill / 2 + 0.05, z, 0, 0, slope);
    [-0.3, 0, 0.3].forEach((k, i) => b.p("bit", "#EAF6FB", 0.3, 0.2, 0.3, cx - DAM.run - 0.05 - (i % 2) * 0.1, 0.1, z + k * w));
    return b;
  };

  /* ---------- Round 2: the water's trip. Snow, river, dam and lake, canal, farm. ---------- */
  swap("waterMap", (st) => {
    st.view({ pos: [0, 13.5, 12.5], look: [0, 0, -0.8], fov: 30, sky: "#A9C77E" });
    st.grass("#A9C77E");
    const G = (x, y) => { const p = st.ground(x, y); return [p.x, p.z]; };
    /* A smooth path through SVG points, as 3D ground points */
    const curve = (list, n) => {
      const c = new T.CatmullRomCurve3(list.map(([x, y]) => { const p = G(x, y); return new T.Vector3(p[0], 0, p[1]); }));
      return c.getPoints(n || 40);
    };
    const river = curve([[690, 150], [668, 185], [640, 222], [600, 250], [562, 284], [520, 310], [488, 318]]);
    const lake = G(440, 320), lakeR = [G(530, 320)[0] - lake[0], G(440, 362)[1] - lake[1]];
    /* The dam sits on the downhill side of the lake. The canal starts at the foot of its spillway. */
    const damX = lake[0] - lakeR[0] - 0.12, damHalf = lakeR[1] * 1.22, foot = st.project(damX + DAM.bow - 0.3 - DAM.run, 0, lake[1]);
    const canal = curve([foot, [foot[0] - 26, foot[1] + 16], [256, 382], [200, 410], [150, 432]], 30);
    const f0 = G(40, 520), f1 = G(240, 520), fb = G(140, 400);
    const field = { x0: f0[0], x1: f1[0], z0: fb[1], z1: f0[1] };
    /* Dry river bed, lake bed, and canal are painted on the ground */
    const area = { x0: -14, x1: 14, z0: -12, z1: 8 }, ppu = 26;
    st.patch(area.x0, area.z0, area.x1, area.z1, ppu, (g) => {
      const px = (p) => [(p.x - area.x0) * ppu, (p.z - area.z0) * ppu];
      const path = (list, width, color) => { g.strokeStyle = color; g.lineWidth = width * ppu; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); list.forEach((p, i) => { const q = px(p); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.stroke(); };
      g.shadowColor = "rgba(70,40,10,.35)"; g.shadowBlur = 8;
      path(river, 0.95, "#CDB793"); path(canal, 0.7, "#CDB793");
      g.fillStyle = "#CDB793"; g.beginPath(); g.ellipse((lake[0] - area.x0) * ppu, (lake[1] - area.z0) * ppu, (lakeR[0] + 0.2) * ppu, (lakeR[1] + 0.2) * ppu, 0, 0, 7); g.fill();
      g.shadowColor = "transparent";
      path(river, 0.6, "#BCA47E"); path(canal, 0.4, "#BCA47E");
    });
    V.soilBed(st, field.x0, field.z0, field.x1, field.z1, { cols: 5 });
    /* The land: mountains with snow, foothills, trees, the dam, and the farm */
    const hard = V.Builder(), soft = V.Builder(), shade = [], r = V.rnd(4);
    const M = G(700, 120);
    [[1.6, -3.4, 3.6, 4], [-2.6, -2.8, 3, 3.4], [5.6, -2.6, 3.2, 3.6], [0.2, -1, 3.3, 3.6], [-4.6, -1.2, 2.4, 3], [3.8, -0.6, 2.6, 3.2], [7.6, -0.4, 2.3, 3]]
      .forEach(([dx, dz, hgt, wide], i) => { V.peak(hard, M[0] + dx, M[1] + dz, hgt, wide, i * 1.1); shade.push([M[0] + dx, M[1] + dz + 0.4, wide * 0.5]); });
    [[-6.4, 0.6], [9.4, 1.6], [-7.6, -1.8]].forEach(([dx, dz], i) => hard.p("ball", i % 2 ? "#98BC72" : "#8DB268", 2.8, 1.1 + (i % 2) * 0.4, 2.2, M[0] + dx, 0, M[1] + dz, i));
    /* Dam: a curved wall on the downhill side of the lake */
    V.dam(hard, damX, lake[1], damHalf);
    shade.push([damX - 0.25, lake[1] + 0.2, 0.75, damHalf * 1.05]);
    hard.m("home", 2.2, field.x1 + 3, 0, field.z1 - 0.5, -0.6); shade.push([field.x1 + 3, field.z1 - 0.3, 1.1]);
    V.windmill(st, hard, 3.4, field.x0 + 0.6, field.z0 - 2.2, 0.5); shade.push([field.x0 + 0.6, field.z0 - 2, 1.2]);
    const near = (x, z, list, d) => list.some((p) => Math.hypot(p.x - x, p.z - z) < d);
    for (let i = 0; i < 130; i++) {
      const x = -13 + r() * 26, z = -11 + r() * 18;
      if (near(x, z, river, 1.2) || near(x, z, canal, 1.1) || Math.hypot((x - lake[0]) / (lakeR[0] + 1.3), (z - lake[1]) / (lakeR[1] + 1.3)) < 1) continue;
      if (x > field.x0 - 1.2 && x < field.x1 + 4.4 && z > field.z0 - 3.4 && z < field.z1 + 1) continue;
      if (Math.hypot((x - M[0] - 1.5) / 8.5, (z - M[1] + 1.6) / 4.2) < 1) continue;
      if (r() < 0.45) { const hgt = 1.3 + r() * 0.9; V.tree(soft, hgt, x, z, r()); shade.push([x, z + 0.08, hgt * 0.26]); }
      else if (r() < 0.4) { const hgt = 0.4 + r() * 0.3; soft.p("puff", "#5E9A48", hgt * 1.3, hgt, hgt * 1.2, x, hgt * 0.42, z).p("bit", "#7DB65C", hgt * 0.8, hgt * 0.7, hgt * 0.8, x + hgt * 0.5, hgt * 0.3, z + hgt * 0.2); }
      else V.flower(soft, ["#FBF4E6", "#F4B8C6", "#F6D365"][i % 3], x, z, 0.9);
    }
    st.mesh(hard, "hard"); st.mesh(soft, "soft"); st.shadows(shade);
    V.around(st, { seed: 90, hills: ["#98BC72", "#8DB268", "#A3C47C"] });
    /* Tomato plants on the farm */
    const crops = new T.InstancedMesh(V.cropGeo(st, "tomatoes"), st.mats.crop, 20), cm = new T.Matrix4(), cq = new T.Quaternion();
    const fw = (field.x1 - field.x0) / 5, spots = [];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const x = field.x0 + (i + 0.5) * fw, z = field.z0 + (j + 0.5) / 4 * (field.z1 - field.z0); crops.setMatrixAt(i * 4 + j, cm.compose(new T.Vector3(x, 0.02, z), cq, new T.Vector3(fw * 0.95, fw * 0.95, fw * 0.95))); spots.push([x, z]); }
    crops.frustumCulled = false; st.add(crops);

    /* Water. Each piece starts hidden and flows in when the mission shows that step. */
    const waterMat = () => st.keep(new T.MeshLambertMaterial({ color: "#3FA7DC", emissive: "#0A3A5C", transparent: true, opacity: 0.92 }));
    function ribbon(points, width, y) {
      const n = points.length, P = new Float32Array(n * 6), N = new Float32Array(n * 6), I = [];
      for (let i = 0; i < n; i++) {
        const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1;
        const ox = -dz / len * width / 2, oz = dx / len * width / 2;
        const py = y + points[i].y;
        P.set([points[i].x + ox, py, points[i].z + oz, points[i].x - ox, py, points[i].z - oz], i * 6);
        N.set([0, 1, 0, 0, 1, 0], i * 6);
        if (i) { const k = i * 2; I.push(k - 2, k, k - 1, k - 1, k, k + 1, k - 2, k - 1, k, k - 1, k + 1, k); }
      }
      const geo = st.keep(new T.BufferGeometry());
      geo.setAttribute("position", new T.BufferAttribute(P, 3)); geo.setAttribute("normal", new T.BufferAttribute(N, 3)); geo.setIndex(I);
      const m = new T.Mesh(geo, waterMat());
      geo.setDrawRange(0, 0); st.add(m);
      return { m, total: I.length, k: 0 };
    }
    /* Melting snow runs down the face of the tallest peak to the start of the river */
    const pk = { x: M[0] + 0.2, z: M[1] - 1, h: 3.3, w: 3.6 }, meltPts = [];
    for (let i = 0; i <= 8; i++) { const k = 0.66 * (1 - i / 8); meltPts.push(new T.Vector3(pk.x + Math.sin(i * 0.9) * 0.12, pk.h * k, pk.z + pk.w / 2 * (1 - k) + 0.04)); }
    meltPts.push(new T.Vector3((pk.x + river[0].x) / 2, 0, (pk.z + pk.w / 2 + river[0].z) / 2), river[0].clone());
    const snow = [pk.x, pk.z + pk.w * 0.3], melt = ribbon(meltPts, 0.34, 0.06);
    const flowRiver = ribbon(river, 0.62, 0.05), flowCanal = ribbon(canal, 0.42, 0.05);
    const lakeMesh = new T.Mesh(st.keep(new T.CircleGeometry(1, 28)), waterMat());
    lakeMesh.rotation.x = -Math.PI / 2; lakeMesh.position.set(lake[0], 0.05, lake[1]); lakeMesh.scale.set(0.001, 0.001, 1); st.add(lakeMesh);
    const drops = new T.InstancedMesh(V.Builder().p("dot", "#6CC4F0", 0.13, 0.17, 0.13, 0, 0, 0).geo(), st.mats.hard, spots.length * 3);
    st.keep(drops.geometry); drops.frustumCulled = false; drops.count = 0; st.add(drops);
    /* Water over the spillway, and small glints of light that ride the river and the canal and drift on the lake */
    const spill = st.mesh(V.damWater(V.Builder(), damX, lake[1], damHalf), st.keep(new T.MeshLambertMaterial({ vertexColors: true, emissive: "#0A3A5C" })));
    spill.visible = false;
    const GL = { river: 9, canal: 6, lake: 5 }, glintN = GL.river + GL.canal + GL.lake;
    const glints = new T.InstancedMesh(st.keep(V.Builder().p("disc", "#FFFFFF", 1, 1, 1, 0, 0, 0).geo()), st.keep(new T.MeshBasicMaterial({ color: "#C9ECFB", transparent: true, opacity: 0.8, depthWrite: false })), glintN);
    glints.frustumCulled = false; glints.renderOrder = 2; st.add(glints);
    const gm = new T.Matrix4(), gq = new T.Quaternion(), gp = new T.Vector3(), gs = new T.Vector3(), UPY = new T.Vector3(0, 1, 0);
    const ride = (at, list, n, speed, wide, reach, now) => {
      for (let i = 0; i < n; i++) {
        const u = (now * speed + i / n + (i % 3) * 0.031) % 1, f = u * (list.length - 1), j = Math.min(list.length - 2, Math.floor(f)), a = list[j], c = list[j + 1], k = f - j;
        const dx = c.x - a.x, dz = c.z - a.z, L = Math.hypot(dx, dz) || 1, off = ((i * 7) % 5 - 2) / 2 * wide, size = u < reach - 0.03 ? Math.sin(u * Math.PI) : 0;
        gp.set(a.x + dx * k - dz / L * off, 0.075, a.z + dz * k + dx / L * off);
        glints.setMatrixAt(at + i, gm.compose(gp, gq.setFromAxisAngle(UPY, Math.atan2(-dz, dx)), gs.set(Math.max(0.0001, 0.42 * size), 1, Math.max(0.0001, 0.09 * size))));
      }
    };
    const shimmer = (now) => {
      ride(0, river, GL.river, 0.11, 0.17, smooth(shown[1]), now);
      ride(GL.river, canal, GL.canal, 0.13, 0.11, smooth(shown[3]), now);
      for (let i = 0; i < GL.lake; i++) {
        const a = i * 2.4 + now * 0.12, rad = 0.3 + (i % 3) * 0.2, size = shown[2] > 0.9 ? 0.6 + 0.4 * Math.sin(now * 1.1 + i * 1.9) : 0;
        gp.set(lake[0] + Math.cos(a) * lakeR[0] * rad, 0.075, lake[1] + Math.sin(a) * lakeR[1] * rad);
        glints.setMatrixAt(GL.river + GL.canal + i, gm.compose(gp, gq.setFromAxisAngle(UPY, 0.15), gs.set(Math.max(0.0001, 0.5 * size), 1, Math.max(0.0001, 0.09 * size))));
      }
      glints.instanceMatrix.needsUpdate = true;
    };
    const water = [0, 1, 2, 3, 4].map(() => s("g", { class: "w" }));
    const shown = [0, 0, 0, 0, 0];
    const dm = new T.Matrix4(), dq = new T.Quaternion();
    st.tick((dt, now) => {
      water.forEach((el, i) => { const on = el.classList.contains("show") ? 1 : 0; shown[i] += (on - shown[i]) * Math.min(1, dt * (st.calm ? 60 : 1.6)); if (on && shown[i] > 0.985) shown[i] = 1; });
      [[melt, 0], [flowRiver, 1], [flowCanal, 3]].forEach(([rb, i]) => rb.m.geometry.setDrawRange(0, Math.floor(rb.total * smooth(shown[i]) / 6) * 6));
      const lk = Math.max(0.001, smooth(shown[2]));
      lakeMesh.scale.set(lakeR[0] * lk, lakeR[1] * lk, 1);
      lakeMesh.position.y = 0.05 + (st.calm ? 0 : Math.sin(now * 1.4) * 0.008);
      spill.visible = shown[3] > 0.04;
      shimmer(st.calm ? 2 : now);
      drops.count = shown[4] > 0.05 ? spots.length * 3 : 0;
      if (drops.count) {
        spots.forEach(([x, z], k) => { for (let j = 0; j < 3; j++) { const ph = ((st.calm ? 0.4 : now * 0.9) + k * 0.37 + j / 3) % 1, a = k * 2.4 + j * 2.1; dm.compose(new T.Vector3(x + Math.cos(a) * ph * 0.34, 0.75 + Math.sin(ph * Math.PI) * 0.5 - ph * 0.3, z + Math.sin(a) * ph * 0.34), dq, new T.Vector3(1, 1, 1).multiplyScalar(shown[4] * (1 - ph * 0.5))); drops.setMatrixAt(k * 3 + j, dm); } });
        drops.instanceMatrix.needsUpdate = true;
      }
    });
    const g = s("g", { class: "water-map" });
    g.append(...water);
    const at = (x, y, z) => st.project(x, y, z);
    const mid = (list, k) => { const p = list[Math.floor(list.length * k)]; return at(p.x, 0.1, p.z); };
    return { g, water, spots: [at(snow[0], pk.h * 0.42, snow[1]), mid(river, 0.5), at(lake[0], 0.1, lake[1]), mid(canal, 0.45), at((field.x0 + field.x1) / 2, 0.5, (field.z0 + field.z1) / 2)] };
  });

  /* ---------- Round 3: rows of tomato plants seen from the front. Watered rows fill with water. ---------- */
  swap("waterRows", (st, n) => {
    st.view(FARM);
    st.grass();
    const a = st.ground(96, 512), b = st.ground(704, 512), far = st.ground(400, 132);
    const x0 = a.x, x1 = b.x, zf = a.z, zb = far.z, rh = (zf - zb) / n, PER_ROW = 13;
    V.soilBed(st, x0, zb, x1, zf, { rows: n });
    V.farmyard(st, { x0: x0 - 0.8, x1: x1 + 0.8, z0: zb - 0.4, z1: zf + 0.6 }, { seed: 9 });
    /* A supply pipe down the left side, with a small valve for each row */
    const pipe = V.Builder();
    pipe.p("cyl", "#5B8FB8", 0.2, zf - zb + 0.3, 0.2, x0 - 0.22, 0.14, (zf + zb) / 2, 0, Math.PI / 2);
    for (let i = 0; i < n; i++) pipe.p("post", "#EDB84A", 0.16, 0.2, 0.16, x0 - 0.22, 0.26, zb + (i + 0.5) * rh);
    st.mesh(pipe, "hard");
    const plant = V.Builder();
    plant.p("bit", "#6FAE52", 0.5, 0.42, 0.5, 0, 0.2, 0).p("dot", "#82BE60", 0.36, 0.34, 0.36, 0.14, 0.38, 0.04).p("dot", "#5E9E48", 0.32, 0.3, 0.32, -0.15, 0.34, -0.05);
    const im = new T.InstancedMesh(st.keep(plant.geo()), st.mats.crop, n * PER_ROW), M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), jit = V.rnd(77);
    const base = [];
    for (let i = 0; i < n; i++) for (let k = 0; k < PER_ROW; k++) base.push([x0 + (k + 0.5) / PER_ROW * (x1 - x0), zb + (i + 0.42) * rh, 0.5 + jit() * 0.12, jit() * 6.3]);
    im.frustumCulled = false; st.add(im);
    const g = s("g", { class: "water-rows" }), rows = [], wet = [];
    const waterMat = st.keep(new T.MeshLambertMaterial({ color: "#4FA9E0", emissive: "#0A3A5C" })), strip = st.keep(new T.PlaneGeometry(1, 1));
    for (let i = 0; i < n; i++) {
      const z0 = zb + i * rh, rg = s("g", { class: "wrow" });
      rg.append(s("polygon", { class: "wrow-soil", points: pts([st.project(x0, 0, z0 + rh), st.project(x1, 0, z0 + rh), st.project(x1, 0, z0), st.project(x0, 0, z0)]) }));
      g.append(rg); rows.push(rg);
      const w = new T.Mesh(strip, waterMat);
      w.rotation.x = -Math.PI / 2; w.position.set(x0, 0.025, z0 + rh * 0.8); w.scale.set(0.001, rh * 0.3, 1); w.visible = false;
      st.add(w); wet.push({ k: 0, w });
    }
    let dirty = true;
    st.tick((dt) => {
      rows.forEach((rg, i) => {
        const q = wet[i], on = rg.classList.contains("wet") ? 1 : 0;
        if (q.k === on) return;
        q.k = st.calm ? on : Math.max(0, Math.min(1, q.k + (on ? dt : -dt) * 2.2)); dirty = true;
        const len = (x1 - x0) * smooth(q.k);
        q.w.visible = q.k > 0; q.w.scale.x = Math.max(0.001, len); q.w.position.x = x0 + len / 2;
      });
      if (!dirty) return;
      dirty = false;
      base.forEach(([x, z, sc, ry], k) => { const up = 1 + 0.22 * ease(wet[Math.floor(k / PER_ROW)].k); im.setMatrixAt(k, M.compose(new T.Vector3(x, 0.02, z), Q.setFromAxisAngle(UP, ry), new T.Vector3(sc * up, sc * up, sc * up))); });
      im.instanceMatrix.needsUpdate = true;
    });
    return { g, rows };
  });
})();
