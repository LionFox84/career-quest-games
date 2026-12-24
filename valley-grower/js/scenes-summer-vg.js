/* Valley Grower 3D scenes for Summer: the plant and its parts, the water's trip from the
   Sierra Nevada to the farm, and the rows that need watering. See scenes-vg.js for how these work. */
(function () {
  const { s } = KIT;
  const V = KIT.vg3d;
  if (!V || !V.swap) return;
  const T = window.THREE, K = V.clay, { swap, FARM } = V, { pts, ease, smooth } = V.util;

  /* ---------- Round 1: one big plant seen from the side, with the soil cut away to show the roots ----------
     The camera sits low, level with the plant. 80 SVG units = 1 unit in 3D, and the ground is at SVG y = 380. */
  const X = (x) => (x - 400) / 80, Y = (y) => (380 - y) / 80, Z = 0.6;
  /* A smooth stem or root through a list of SVG points, thinner toward its end */
  const vine = (b, color, list, t0, t1, n) => { const c = new T.CatmullRomCurve3(list.map(([x, y, z]) => new T.Vector3(X(x), Y(y), Z + (z || 0)))), N = n || 16; b.put(K.tube(c.getPoints(N).map((q) => [q.x, q.y, q.z]), (v) => K.mix(t0, t1, v) / 2, 9), color); };
  const tip = (b, color, x, y, w, z) => b.put(K.bit(), color, X(x), Y(y), Z + (z || 0), 0, 0, 0, w / 2);
  /* A leaf with a toothed edge and pale veins. It lies in the picture, curls back at the edges, and starts at the middle. */
  const blade = K.surf(12, 20, (u, v) => { const s = u * 2 - 1, saw = 1 + 0.1 * Math.abs(Math.sin(v * 15.7)) * Math.abs(s), w = 0.27 * Math.pow(Math.sin(Math.pow(v, 0.72) * Math.PI), 0.8) * saw; return [v * 1.06, s * w + Math.sin(v * 3) * 0.02, 0.1 * Math.sin(v * Math.PI) - 0.5 * s * s * w * 0.5 - 0.02 * Math.abs(Math.sin(v * 22 - Math.abs(s) * 7)) * Math.abs(s)]; }, false,
    (u, v) => { const s = Math.abs(u * 2 - 1), vein = Math.max(1 - K.step(0.0, 0.16, s), 0.5 * K.step(0.86, 1, Math.sin(v * 22 - s * 7))); return K.blend(K.blend(K.rgb("#4F9A3C"), K.rgb("#8FD05E"), v * 0.6 + s * 0.35), K.rgb("#D5F0A0"), vein * 0.75); });
  V.plantParts = {
    roots: (b) => {
      const C = "#FFEFCB", D = "#F3DDB0";
      vine(b, C, [[400, 372], [397, 420], [382, 450], [350, 480]], 0.15, 0.045);
      vine(b, C, [[400, 372], [404, 430], [409, 475], [405, 520]], 0.17, 0.045);
      vine(b, C, [[400, 372], [412, 415], [440, 445], [470, 470]], 0.15, 0.045);
      vine(b, D, [[389, 438], [362, 447], [340, 441], [318, 452]], 0.075, 0.03, 10); vine(b, D, [[428, 432], [441, 462], [455, 480], [461, 502]], 0.075, 0.03, 10); vine(b, D, [[407, 465, -0.02], [388, 490], [378, 512]], 0.065, 0.03, 10);
      vine(b, D, [[398, 410, -0.02], [376, 418], [352, 412]], 0.055, 0.025, 8); vine(b, D, [[408, 408, -0.02], [432, 414], [452, 407]], 0.055, 0.025, 8); vine(b, D, [[438, 443], [456, 444], [474, 450]], 0.05, 0.025, 8); vine(b, D, [[408, 486, -0.02], [422, 500], [424, 518]], 0.05, 0.025, 8); vine(b, D, [[368, 464], [350, 462], [334, 470]], 0.05, 0.025, 8);
    },
    stem: (b) => {
      const C = "#6FAE4C";
      vine(b, C, [[400, 388], [397, 330], [402, 270], [401, 210], [398, 146]], 0.25, 0.14, 24); tip(b, C, 398, 146, 0.15);
      vine(b, "#7DBB57", [[400, 252], [430, 232], [462, 214], [488, 196], [500, 190]], 0.14, 0.085); vine(b, "#7DBB57", [[399, 202], [370, 181], [345, 167], [322, 150]], 0.14, 0.085);
      [[401, 320], [398, 300], [402, 270], [401, 230], [400, 250], [399, 202]].forEach(([x, y]) => tip(b, "#79B853", x, y, 0.225, 0));   // knobs where things branch off
    },
    leaves: (b) => {
      [[402, 320, 20, 1], [396, 300, 20, -1], [402, 270, 35, 1], [396, 230, 35, -1]].forEach(([x, y, deg, side], i) => {
        const a = deg * Math.PI / 180;
        b.put(blade, null, X(x), Y(y), Z + 0.05, side > 0 ? 0 : Math.PI, 0, a, i === 2 ? 0.86 : 1, 1.05, side > 0 ? 1 : -1);
      });
    },
    flower: (b) => {
      const cx = X(320), cy = Y(145), petal = K.surf(6, 6, (u, v) => { const s = u * 2 - 1; return [v * 0.45, s * 0.16 * Math.pow(Math.sin(Math.pow(v, 0.6) * Math.PI), 0.7), 0.09 * Math.sin(v * 2.6) - s * s * 0.05]; }, false, (u, v) => K.blend(K.rgb("#F8B62D"), K.rgb("#FFE75E"), K.step(0.1, 0.6, v)));
      for (let a = 0; a < 5; a++) { const t = a * 1.2566 + 0.3; b.put(petal, null, cx + Math.cos(t) * 0.06, cy + Math.sin(t) * 0.06, Z + 0.06, 0, 0, t); b.put(K.leaf(), "#5FA045", cx, cy, Z + 0.02, 0, Math.PI / 2, 0, 0.3, 0.2, 0.12); }
      b.put(K.bit(), "#F08A24", cx, cy, Z + 0.13, 0, 0, 0, 0.13, 0.13, 0.1);
      for (let a = 0; a < 7; a++) b.put(K.bit(), "#FFC94D", cx + Math.cos(a * 0.9) * 0.07, cy + Math.sin(a * 0.9) * 0.07, Z + 0.22, 0, 0, 0, 0.032);
    },
    fruit: (b) => {
      const cx = X(500), cy = Y(225), red = K.rgb("#D8301F"), lite = K.rgb("#FF6A48");
      b.put(K.surf(30, 16, (u, v) => { const a = u * 6.28318, p = v * Math.PI, rib = 1 + 0.035 * Math.cos(a * 5) * Math.sin(p) - 0.13 * Math.exp(-p * p * 9), q = Math.sin(p) * 0.46 * rib; return [Math.cos(a) * q, Math.cos(p) * 0.4 * rib, -Math.sin(a) * q]; }, true, (u, v) => K.blend(lite, red, K.step(0.05, 0.8, v))), null, cx, cy, Z);
      b.put(K.bit(), "#FFC9B8", cx - 0.19, cy + 0.17, Z + 0.355, 0, -0.5, 0.6, 0.085, 0.045, 0.03);
      for (let a = 0; a < 5; a++) b.put(K.leaf(), a % 2 ? "#4C9443" : "#66B04C", cx, cy + 0.325, Z, a * 1.2566 + 0.35, 0, -0.12, 0.34, 0.3, 0.17);
      b.put(K.tube([[cx, cy + 0.31, Z], [cx + 0.01, cy + 0.4, Z], [cx, cy + 0.47, Z]], 0.04, 8), "#6FAE4C");
    }
  };
  swap("plantDiagram", (st) => {
    st.view({ pos: [0, 1.25, 13], look: [0, 1.25, 0], fov: 30, sky: "#BFE3F2" });
    K.scene(st, { from: [-6.5, 9, 8], at: [0, 0.5, -3], box: [-13, 13, -9, 9], near: 26, far: 150, fill: 0.62 });
    const FACE = 0.3, r = V.rnd(21);
    /* The cut wall of soil: dark topsoil, then lighter clay, then stones. A tall, narrow stage sees far down it. */
    const wall = K.surf(110, 60, (u, v) => { const x = (u - 0.5) * 32, y = -13 * v * v, lip = Math.max(0, 1 - v * 9); return [x, y, FACE + (K.noise(x * 1.6, y * 1.6) - 0.5) * 0.2 * (1 - lip) - lip * lip * 0.2]; });
    K.add(st, wall, K.mat(st, { plain: true, key: "cutsoil", rim: "0.0", frag: `
      vec3 a = texture2D( ckNoise, vCk.xy * .3 ).rgb, b = texture2D( ckNoise, vCk.xy * .11 + .4 ).rgb; float y = -vCk.y + ( b.r - .5 ) * .5 + ( a.r - .5 ) * .12;
      vec3 top = mix( vec3( .36, .22, .14 ), vec3( .47, .30, .19 ), a.g ), mid = mix( vec3( .54, .35, .22 ), vec3( .68, .46, .30 ), a.r ), low = mix( vec3( .48, .30, .20 ), vec3( .60, .41, .28 ), a.r ), rock = mix( vec3( .44, .32, .26 ), vec3( .58, .46, .38 ), a.g );
      vec3 c = mix( top, mid, smoothstep( .42, .62, y ) ); c = mix( c, low, smoothstep( 1.7, 2.1, y ) ); c = mix( c, rock, smoothstep( 4.4, 5.4, y ) );
      c *= .92 + .16 * a.b; c *= 1. - .10 * smoothstep( .10, .0, abs( fract( y * 1.6 + a.r * .5 ) - .5 ) );
      diffuseColor.rgb = c;` }), false).userData.noCast = true;
    /* Stones and bits of clay held in the wall, kept away from the roots */
    const stones = [], onRoot = (x, y) => Math.abs(x) < 1.35 && y > -2.05;
    for (let i = 0; i < 190; i++) { const x = (r() - 0.5) * 27, deep = r(), y = -0.35 - deep * deep * 11, k = 0.05 + r() * 0.1 + deep * 0.12; if (onRoot(x, y) || stones.some((q) => Math.hypot(q[0] - x, q[1] - y) < q[3] + k)) continue; stones.push([x, y, FACE - k * 0.35, k, r() * 6, r(), 0.75]); }
    K.many(st, K.rock(3, "#958A80", "#D5C8B8"), K.mat(st, { key: "stonet" }), stones, ["#CDBFB2", "#FFFFFF"]);

    /* The field on top, with grass hanging over the edge */
    const pines = [[], []], oaks = [[], []], bushes = [[], []], posies = K.POSIES.map(() => []), tufts = [], taken = [[-7.6, -9.5, 1.9], [8.2, -8.6, 2.3]], rub = [[0, 0.1, 0.8, 0.5]];
    const spot = (n, x1, z0, z1, wide, size, fn) => { for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 2 * x1, z = z0 + r() * (z1 - z0), k = size(r()), room = wide * k; if (taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < t[2] + room)) continue; if (fn(x, z, k, i) !== false) taken.push([x, z, room]); } };
    spot(16, 15, -17, -4.5, 0.41, (q) => 2 + q * 0.9, (x, z, k, i) => { if (Math.abs(x) < 4.6 - z * 0.1) return false; oaks[i % 2].push([x, -0.04, z, k, r() * 6, r()]); rub.push([x, z, k * 0.5, 0.6]); });
    spot(150, 26, -30, -7, 0.35, (q) => 2.2 + q * 1.3, (x, z, k, i) => { if (Math.abs(x) < 3.4 - z * 0.12) return false; pines[i % 2].push([x, -0.05, z, k, r() * 6, r(), 0.94 + r() * 0.2]); });
    spot(26, 9, -8, -1.2, 0.42, (q) => 0.5 + q * 0.4, (x, z, k, i) => { if (Math.abs(x) < 3) return false; bushes[i % 2].push([x, -0.02, z, k, r() * 6, r()]); rub.push([x, z, k * 0.55, 0.5]); });
    spot(260, 9.5, -7, -0.1, 0.17, () => 1, (x, z) => { if (Math.abs(x) < 0.7 && z > -1.5) return false; if (K.noise(x * 0.8 + 5, z * 0.8) > 0.5) posies[Math.floor(K.noise(x * 0.6, z * 0.6 + 30) * 3.99)].push([x, 0, z, 0.8 + r() * 0.5, r() * 6]); else tufts.push([x, 0, z, 0.8 + r() * 0.7, r() * 6]); });
    for (let x = -14; x < 14; x += 0.085) tufts.push([x + r() * 0.05, -0.03, FACE - 0.16 - r() * 0.12, 0.55 + r() * 0.5, r() * 6]);
    K.land(st, { z: [-150, FACE - 0.19], fine: [-13, FACE - 0.19], rub });
    V.plantAll(st, { pines, oaks, bushes, posies, tufts });

    /* Far away: the Sierra Nevada, low hills, the farm, clouds, and the sun */
    K.sierra(st, -74, 130, 15, -0.5, 2);
    const far = V.Builder();
    for (let x = -46; x <= 46; x += 7) far.p("ball", ["#86B266", "#7CA85E", "#93BC6E"][Math.floor(r() * 3)], 13 + r() * 5, 4 + r() * 2.4, 7, x + r() * 3, 0, -38 - r() * 8);
    st.mesh(far, "hard").userData.plain = true;
    const farm = V.Clay();
    V.windmill(st, farm, 1.35, -7.6, -9.5, 0.45); farm.at(8.2, 0, -8.6, -0.4, 1.7, K.house);
    st.mesh(farm, "hard");
    { const c = K.house.chimney, cs = Math.cos(-0.4), sn = Math.sin(-0.4); V.smoke(st, 8.2 + (c[0] * cs + c[2] * sn) * 1.7, c[1] * 1.7, -8.6 + (-c[0] * sn + c[2] * cs) * 1.7, 0.8); }
    /* Clouds, with more of them higher up for a tall, narrow stage */
    const puffs = K.many(st, K.cloud(), K.cloudMat(st), [[-15, 11.4, -46, 3.4], [6.5, 14.2, -50, 2.7], [-3.4, 8.8, -48, 1.8], [18, 9.4, -52, 2.4], [9, 23, -48, 3.2], [-12, 29, -46, 2.6], [-3, 37, -50, 3.6], [13, 45, -48, 2.8], [-9, 52, -46, 2.4]].map((q, i) => q.concat([(i % 3 - 1) * 0.3])), null, false);
    puffs.userData.plain = true;
    const glow = K.mat(st, { key: "sun", frag: "diffuseColor.rgb = vec3( 1., .86, .42 );\n" }); glow.emissive.set("#FFC23D"); glow.emissiveIntensity = 0.75; glow.fog = false;
    const sunBall = K.add(st, V.Clay().put(K.sphere(24, 14), "#FFD766", 15.2, 13.2, -52, 0, 0, 0, 3.6).geo(), glow, false, false); sunBall.userData.plain = true;
    st.tick((dt, now) => { puffs.position.x = st.calm ? 0 : Math.sin(now * 0.05) * 1.5; });

    /* The plant. Each part is its own piece so it can light up or wiggle by itself. */
    const mesh = {};
    Object.keys(V.plantParts).forEach((name) => { const b = V.Clay(); V.plantParts[name](b); mesh[name] = K.add(st, b.geo(), K.mat(st, { sway: 0.012, side: name === "roots" || name === "stem" ? T.FrontSide : T.DoubleSide, key: "plant", rim: "0.5", wrap: "0.3" })); });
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
    g.append(parts.roots, parts.leaves, parts.stem, parts.flower, parts.fruit);
    const state = {};
    Object.keys(parts).forEach((name) => {
      const el = parts[name], m = mesh[name], q = state[name] = { hot: false, nope: -9 };
      const paint = () => { m.material.emissive.setScalar(el.classList.contains("found") ? 0.03 : q.hot ? 0.13 : 0); };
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

  /* Round 2, the water's trip, is in scene-water.js. */

  /* ---------- Round 3: rows of tomato plants seen from the front. Watered rows fill with water. ---------- */
  /* The supply pipe down the left side, with a small valve for each row */
  V.rowPipe = function (b, px, zb, zf, n) {
    const rh = (zf - zb) / n;
    b.put(K.tube([[px, 0.15, zb - 0.15], [px, 0.15, zf + 0.15]], 0.085, 12), "#4F8FBF");
    [zb - 0.17, zf + 0.17].forEach((z) => b.put(K.turn([[0, 0.05], [0.1, 0.05], [0.115, 0.03], [0.115, -0.03], [0.1, -0.05], [0, -0.05]], 12), "#3D759F", px, 0.15, z, 0, Math.PI / 2));
    for (let i = 0; i < n; i++) {
      const z = zb + (i + 0.97) * rh;
      b.put(K.tube([[px, 0.15, z], [px + 0.2, 0.17, z], [px + 0.3, 0.12, z]], 0.034, 7), "#6FA9D2").put(K.turn([[0.03, 0.36], [0.03, 0.2]], 6), "#8E9AA3", px, 0, z);
      b.put(K.turn([[0, 0.03], [0.085, 0.025], [0.1, 0], [0.085, -0.025], [0, -0.03]], 10), "#F0B93A", px, 0.37, z);
    }
    return b;
  };
  V.rowPlant = function (b) {
    K.sprig(b, [[0.06, 5, 0.42, 0.36, 0.2], [0.24, 5, 0.42, 0.34, 0.42], [0.42, 4, 0.32, 0.27, 0.62], [0.56, 3, 0.2, 0.19, 1]], "#35803A", "#9AD45E", 4);
    [[-0.2, 0.3, 0.26], [0.22, 0.38, 0.22], [0.04, 0.2, 0.34], [0.1, 0.52, 0.16]].forEach(([x, y, z]) => b.put(K.sphere(6, 4), "#EA4A35", x, y, z, 0, 0, 0, 0.17));
    return b;
  };
  swap("waterRows", (st, n) => {
    st.view(FARM);
    K.scene(st);
    const a = st.ground(96, 512), b = st.ground(704, 512), far = st.ground(400, 132);
    const x0 = a.x, x1 = b.x, zf = a.z, zb = far.z, rh = (zf - zb) / n, PER_ROW = 13;
    const beds = K.beds(st, [{ x0, z0: zb, x1, z1: zf, rows: n, wet: (i) => i }]);
    V.farmyard(st, { x0: x0 - 0.8, x1: x1 + 0.8, z0: zb - 0.4, z1: zf + 0.6 }, { seed: 9, dirt: K.patch(x0 - 0.6, zb - 0.4, x1 + 0.4, zf + 0.42, 0.5) });
    const pipe = V.Clay(), plant = V.Clay();
    V.rowPipe(pipe, x0 - 0.3, zb, zf, n); V.rowPlant(plant);
    st.mesh(pipe, "hard");
    const im = new T.InstancedMesh(st.keep(plant.geo()), st.mats.crop, n * PER_ROW), M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), jit = V.rnd(77);
    const base = [];
    for (let i = 0; i < n; i++) for (let k = 0; k < PER_ROW; k++) base.push([x0 + (k + 0.5) / PER_ROW * (x1 - x0), zb + (i + 0.5) * rh, 0.5 + jit() * 0.1, jit() * 6.3]);
    im.frustumCulled = false; st.add(im);
    const g = s("g", { class: "water-rows" }), rows = [], wet = [];
    for (let i = 0; i < n; i++) {
      const z0 = zb + i * rh, rg = s("g", { class: "wrow" });
      rg.append(s("polygon", { class: "wrow-soil", points: pts([st.project(x0, 0, z0 + rh), st.project(x1, 0, z0 + rh), st.project(x1, 0, z0), st.project(x0, 0, z0)]) }));
      g.append(rg); rows.push(rg);
      /* The water runs along the low place in front of the row, and soaks the soil as it goes */
      wet.push({ k: 0, w: K.canal(st, x0 - 0.02, x1 + 0.02, z0 + rh * 0.97, rh * 0.5, 0.1) });
    }
    let dirty = true;
    st.tick((dt) => {
      rows.forEach((rg, i) => {
        const q = wet[i], on = rg.classList.contains("wet") ? 1 : 0;
        if (q.k === on) return;
        q.k = st.calm ? on : Math.max(0, Math.min(1, q.k + (on ? dt : -dt) * 2.2)); dirty = true;
        q.w.mesh.visible = q.k > 0; q.w.u.grow.value = smooth(q.k); beds.wet[i] = smooth(q.k);
      });
      if (!dirty) return;
      dirty = false;
      base.forEach(([x, z, sc, ry], k) => { const up = 1 + 0.22 * ease(wet[Math.floor(k / PER_ROW)].k); im.setMatrixAt(k, M.compose(new T.Vector3(x, beds.top - 0.03, z), Q.setFromAxisAngle(UP, ry), new T.Vector3(sc * up, sc * up, sc * up))); });
      im.instanceMatrix.needsUpdate = true;
    });
    return { g, rows };
  });
})();
