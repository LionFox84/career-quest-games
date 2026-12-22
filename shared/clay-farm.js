/* The clay farm: what every Valley Grower scene shares to get the look of the water map (scene-water.js).
   It uses the clay kit (clay-kit.js) and loads right after it. The scenes are in scenes-vg.js, scenes-summer-vg.js,
   scenes-fall-vg.js, and farm-scene.js.

   What is here:
   - V.clay.scene(st, o) turns on the light, then gives the stage clay materials, so everything the scene builds
     (crops, trucks, people, painted ground) shows the light and one real shadow. st.reset() puts it all back.
   - V.clay.land(st, o) is the grass, with dirt yards, paths, and soft dark places where things stand.
   - V.clay.beds(st, list) is mounded soil with real ridges, one for each row, that can turn wet row by row.
   - V.clay.canal(...) is one strip of moving water.
   - Small shapes and models: leaf, sprig, tuft, posy, cloud, bale, crate. */
(function () {
  const V = KIT.vg3d, T = window.THREE, K = V && V.clay;
  if (!K) return;
  const TAU = Math.PI * 2, { clamp, mix, step, rgb, blend, times, noise, fbm } = K;

  /* ---------- Rounder shapes ----------
     While a clay scene is on screen, V.Builder uses these in place of its plain ones. A box keeps the same small
     rounded edge however long it is, and round things have more sides. */
  const round = {}, BALL = { ball: [16, 10], puff: [12, 8], bit: [10, 6], dot: [8, 5] };
  const sphere = (n, m) => round[n + "," + m] || (round[n + "," + m] = K.surf(n, m, (u, v) => { const a = u * TAU, p = v * Math.PI, r = Math.sin(p) / 2; return [Math.cos(a) * r, Math.cos(p) / 2, -Math.sin(a) * r]; }, true));
  const drum = (w, h) => {
    const key = "d" + w.toFixed(3) + "," + h.toFixed(3);
    if (round[key]) return round[key];
    const r = w / 2, y = h / 2, b = Math.min(0.05, r * 0.3, y * 0.6), e = b * 0.25, small = r < 0.09;
    const rows = small ? [[0, y], [r - b, y], [r, y - b], [r, b - y], [r - b, -y], [0, -y]] : [[0, y], [r - b - e, y], [r - b, y], [r - b * 0.3, y - b * 0.3], [r, y - b], [r, y - b - e], [r, b + e - y], [r, b - y], [r - b * 0.3, b * 0.3 - y], [r - b, -y], [0, -y]];
    return (round[key] = K.turn(rows, small ? 8 : r > 0.4 ? 20 : 14));
  };
  const fine = K.fine = (shape, sx, sy, sz) => {
    if (BALL[shape]) return [sphere(...BALL[shape]), sx, sy, sz];
    if (shape === "box") return [K.rbox(sx, sy, sz, clamp(Math.min(sx, sy, sz) * 0.24, 0.008, 0.07)), 1, 1, 1];
    if (shape === "cyl") return [drum(sx, sy), 1, 1, sz / sx];
    return null;
  };

  /* ---------- Turn on the look for one scene ---------- */
  K.scene = function (st, o) {
    o = o || {};
    K.light(st, o);
    const mats = st.mats, was = Object.assign({}, mats), undo = st.undo, sky = rgb(o.air || "#B4DDF2");
    mats.hard = K.mat(st);
    mats.soft = K.mat(st, { sway: 0.022, rim: "0.7", wrap: "0.3", key: "leaf" });
    mats.crop = K.mat(st, { sway: 0.05, rim: "0.6", wrap: "0.3", key: "crop", side: T.DoubleSide });
    st.skin = (tex) => { const m = K.mat(st, { plain: true, map: tex, key: "map" }); m.transparent = true; m.depthWrite = false; return m; };
    V.fine = fine;
    const bg = new T.Color().setRGB(sky[0], sky[1], sky[2]);
    st.scene.background.copy(bg);   // the empty sky is drawn as it is, and the haze is worked out like the light
    st.scene.fog = new T.Fog(bg.clone().convertSRGBToLinear(), o.near || 30, o.far || 120);
    st.undo = () => { Object.assign(mats, was); st.skin = null; V.fine = null; undo(); };
    /* The shadow picture is drawn again on every third frame. Anything solid makes a shadow and shows one.
       A thing marked userData.noCast makes none, and userData.plain neither makes nor shows one. */
    let n = 0;
    const mark = (m) => {
      if (!m.isMesh || !m.material) return;
      const own = m.userData, solid = !m.material.transparent && !m.material.isMeshBasicMaterial;
      m.castShadow = solid && !own.noCast && !own.plain; m.receiveShadow = !own.plain;
    };
    st.tick(() => { if (n % (st.calm ? 12 : 3) === 0) { st.root.traverse(mark); st.shadeNow(); } n++; });
  };
  /* The people's hats and tools have a plain color each. Work it out the same way as the clay. */
  K.tone = function (st, group) {
    if (!st.skin) return group;
    group.traverse((m) => { const q = m.material; if (q && q.color && !q.vertexColors && !q.userData.toned) { q.color.convertSRGBToLinear(); q.userData.toned = true; } });
    return group;
  };

  /* ---------- The land ----------
     o.rub: soft dark places where things meet the ground, [[x, z, radius, how dark], ...]
     o.dirt(x, z): how much of the ground there is bare dirt, 0 to 1. o.y: height. o.grass: [dark, light] greens.
     o.z: [far edge, near edge]. o.fine: the part of that to give small squares. */
  const lane = (a, b, fineBy, out0, out1) => { const l = []; let v = a, g = fineBy; while (v > out0) { g *= 1.25; v -= g; l.unshift(v); } for (v = a; v <= b + 1e-6; v += fineBy) l.push(v); g = fineBy; v = l[l.length - 1]; while (v < out1) { g *= 1.25; v += g; l.push(v); } return l; };
  K.land = function (st, o) {
    o = o || {};
    const out = o.fine ? { back: o.fine[0] } : st.outside(), zs = o.z || [out.back - 90, out.near + 3], fz = o.fine || [Math.max(zs[0], out.back - 1), Math.min(zs[1], out.front + 0.6)], X = lane(-9.6, 9.6, 0.2, -95, 95), Z = lane(fz[0], fz[1], 0.2, zs[0], zs[1]), nx = X.length, nz = Z.length, N = nx * nz;
    const P = new Float32Array(N * 3), Q = new Float32Array(N * 3), tone = new Float32Array(N * 3), I = new Uint32Array((nx - 1) * (nz - 1) * 6), rub = o.rub || [], y = o.y || 0;
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
      const x = X[i], z = Math.min(Z[j], zs[1]), near = Math.abs(x) < 16 && z > out.back - 6;
      let dark = 0;
      if (near) for (const [rx, rz, r, d] of rub) { const q = ((x - rx) * (x - rx) + (z - rz) * (z - rz)) / (r * r); if (q < 1) dark = Math.max(dark, d * (1 - q) * (1 - q) * 0.6); }
      P.set([x, y, z], k * 3); Q.set([0, 1, 0], k * 3); tone.set([near && o.dirt ? o.dirt(x, z) : 0, 1 - dark, step(0.35, 0.75, fbm(x * 0.3 + 20, z * 0.3))], k * 3);
    }
    for (let j = 0, q = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; I[q++] = a; I[q++] = c; I[q++] = b; I[q++] = b; I[q++] = c; I[q++] = d; }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("normal", new T.BufferAttribute(Q, 3)); g.setAttribute("tone", new T.BufferAttribute(tone, 3)); g.setIndex(new T.BufferAttribute(I, 1));
    const m = K.add(st, g, K.mat(st, { plain: true, key: "farmland", wrap: "0.1", rim: "0.0",
      vertPars: "attribute vec3 tone;\nvarying vec3 vTone;\n", vert: "vTone = tone;\n", fragPars: "varying vec3 vTone;\n",
      frag: `
        vec3 a = texture2D( ckNoise, vCk.xz * .23 ).rgb, b = texture2D( ckNoise, vCk.xz * .071 + .3 ).rgb;
        float n = a.g - .5;
        vec3 c = mix( vec3( .45, .65, .31 ), vec3( .58, .75, .37 ), smoothstep( .25, .75, b.r + n * .25 ) );
        c = mix( c, vec3( .80, .77, .43 ), vTone.z * ( .34 + .34 * smoothstep( .25, .75, a.r ) ) );
        c *= .97 + .07 * smoothstep( .35, .75, a.b );
        c *= .965 + .07 * smoothstep( .3, .7, texture2D( ckNoise, vCk.xz * .37 ).r );
        vec3 dirt = mix( vec3( .76, .61, .42 ), vec3( .88, .75, .55 ), a.r ) * ( .93 + .12 * a.b );
        float pebble = smoothstep( .68, .75, texture2D( ckNoise, vCk.xz * .55 + .17 ).g ); dirt = mix( dirt, vec3( .70, .62, .53 ), pebble * .45 );
        float k = smoothstep( .38, .56, vTone.x + n * .6 );
        c *= 1. - .16 * smoothstep( .2, .4, vTone.x + n * .6 ) * ( 1. - k );
        diffuseColor.rgb = mix( c, dirt, k ) * vTone.y;
      ` }));
    m.frustumCulled = false; m.renderOrder = 1; m.userData.noCast = true;
    return m;
  };
  /* A rounded rectangle of dirt, for K.land's dirt(x, z) */
  K.patch = (x0, z0, x1, z1, r) => (x, z) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, dx = Math.max(0, Math.abs(x - cx) - (x1 - x0) / 2 + r), dz = Math.max(0, Math.abs(z - cz) - (z1 - z0) / 2 + r); return 1 - step(-0.35, 0.35, Math.hypot(dx, dz) - r); };
  /* A path through a list of [x, z] points */
  K.path = (pts, w) => (x, z) => { let d = 99; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], ux = bx - ax, uz = bz - az, k = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz), 0, 1); d = Math.min(d, Math.hypot(x - ax - ux * k, z - az - uz * k)); } return 1 - step(w * 0.55, w * 1.35, d); };

  /* ---------- Soil beds ----------
     list: [{ x0, z0, x1, z1, cols or rows, wet }, ...]. cols run away from the camera and rows run across.
     Every strip is a real ridge with a furrow beside it. wet(i) names the number, 0 to 23, that says how wet strip i is.
     Returns { wet: the 24 numbers, top: the height of a ridge }. */
  const RIDGE = 0.13;
  K.beds = function (st, list) {
    const soak = { value: Array.from({ length: 24 }, () => 0) }, b = [], pad = 0.17, r = V.rnd(4), clods = [];
    list.forEach((q) => {
      const n = q.cols || q.rows, across = !!q.rows, L = across ? q.x1 - q.x0 : q.z1 - q.z0, W = across ? q.z1 - q.z0 : q.x1 - q.x0, w = W / n;
      const nu = Math.round(n * clamp(w / 0.1, 5, 9)) + 4, nv = Math.max(6, Math.round(L / 0.17)), strip = [], along = [];
      const at = (u, v) => {
        const c = mix(-pad, W + pad, u), l = mix(-pad, L + pad, v), i = clamp(Math.floor(c / w), 0, n - 1), f = clamp(c / w - i, 0, 1), inn = c > 0 && c < W, x = across ? q.x0 + l : q.x0 + c, z = across ? q.z0 + c : q.z0 + l;
        const edge = step(0, pad, Math.min(c + pad, W + pad - c, l + pad, L + pad - l));
        const hill = inn ? RIDGE * Math.pow(Math.sin(f * Math.PI), 0.8) : 0;
        strip.push(i + (i % 2 ? 0.25 : 0)); along.push(clamp(l / L, 0, 1));
        return [x, mix(-0.04, 0.03 + hill + (noise(x * 5, z * 5) - 0.5) * 0.045, edge), z];
      };
      const g = across ? K.surf(nv, nu, (u, v) => at(v, u)) : K.surf(nu, nv, at);
      g.setAttribute("bed", new T.Float32BufferAttribute(strip.reduce((s, v, i) => { s.push(q.wet ? q.wet(Math.floor(v)) : 0, along[i], v % 1 ? 1 : 0); return s; }, []), 3));
      b.push(g);
      for (let i = 0; i < W * L * 1.6; i++) { const c = r() * W, l = r() * L, f = (c / w) % 1; clods.push([across ? q.x0 + l : q.x0 + c, 0.04 + RIDGE * Math.sin(f * Math.PI), across ? q.z0 + c : q.z0 + l, 0.022 + r() * 0.03, r() * 6, r()]); }
    });
    const m = K.mat(st, { plain: true, key: "farmsoil", uniforms: { ckSoak: soak }, rim: "0.15",
      vertPars: "attribute vec3 bed;\nuniform float ckSoak[ 24 ];\nvarying float vH;\nvarying vec3 vBed;\n", vert: "vH = transformed.y; vBed = vec3( ckSoak[ int( bed.x + .5 ) ], bed.y, bed.z );\n",
      fragPars: "varying float vH;\nvarying vec3 vBed;\n",
      frag: `
        vec3 a = texture2D( ckNoise, vCk.xz * .45 ).rgb; float ridge = smoothstep( .03, .15, vH );
        vec3 dry = mix( vec3( .47, .31, .19 ), mix( vec3( .70, .50, .32 ), vec3( .77, .56, .37 ), vBed.z ), ridge ) * ( .88 + .24 * a.g );
        vec3 damp = mix( vec3( .27, .17, .12 ), vec3( .42, .27, .18 ), ridge ) * ( .9 + .2 * a.g );
        float reach = smoothstep( 0., .12, vBed.x * 1.25 - vBed.y - ( a.r - .5 ) * .1 );
        diffuseColor.rgb = mix( dry, damp, reach );
      ` });
    const mesh = K.add(st, joined(b, ["bed"]), m); mesh.renderOrder = 0;
    K.many(st, K.rock(6, "#7A5236", "#A97C54", 6, 4), K.mat(st, { key: "stone" }), clods, ["#D8C4B0", "#FFFFFF"], false).userData.noCast = true;
    return { wet: soak.value, top: 0.03 + RIDGE };
  };
  /* Join plain shapes that carry the same extra numbers */
  function joined(list, extra) {
    if (list.length === 1) return list[0];
    const g = new T.BufferGeometry(), I = []; let n = 0;
    list.forEach((q) => { for (let i = 0; i < q.index.count; i++) I.push(q.index.getX(i) + n); n += q.attributes.position.count; });
    ["position", "normal"].concat(extra).forEach((name) => { const size = list[0].attributes[name].itemSize, a = new Float32Array(n * size); let o = 0; list.forEach((q) => { a.set(q.attributes[name].array, o); o += q.attributes[name].array.length; }); g.setAttribute(name, new T.BufferAttribute(a, size)); });
    g.setIndex(I);
    return g;
  }

  /* One strip of moving water from [x0, z] to [x1, z], w wide. Set u.grow from 0 to 1 to let it run in. */
  K.canal = function (st, x0, x1, z, w, y) {
    const flow = [], deep = [], steep = [], L = Math.abs(x1 - x0), n = Math.max(8, Math.round(L / 0.3));
    const g = K.surf(4, n, (u, v) => { flow.push(v * L, (u * 2 - 1) * 0.9); deep.push(0.22); steep.push(0.05); return [mix(x0, x1, v), y, z + (u - 0.5) * w]; });
    g.setAttribute("flow", new T.Float32BufferAttribute(flow, 2)); g.setAttribute("deep", new T.Float32BufferAttribute(deep, 1)); g.setAttribute("steep", new T.Float32BufferAttribute(steep, 1));
    const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0);
    const m = K.water(st, "stream", L); m.emissive.set("#0C4A66"); const mesh = K.add(st, g, m, false, true);
    mesh.visible = false; mesh.userData.noCast = true;
    return { mesh, u: m.u };
  };

  /* ---------- Far away ---------- */
  /* The Sierra Nevada as one long sheet: ridges and gullies, with snow that lies on the tops and slides down the gullies.
     It stands at depth z, wide across, with peaks up to high. */
  K.sierraShape = function (z, wide, high, y, seed) {
    const s = seed || 3, tall = (x) => 0.42 + 0.58 * Math.pow(Math.abs(Math.sin(x * 0.13 + s)) * 0.55 + noise(x * 0.16 + s * 3, 2) * 0.6, 1.3);
    return K.surf(150, 20, (u, v) => {
      const x = (u - 0.5) * wide, k = v, rise = Math.pow(1 - k, 1.25), rib = Math.abs(noise(x * 0.42 + s, k * 2.2) - 0.5) * 2, crag = noise(x * 1.1, k * 6 + s) - 0.5;
      return [x + (noise(x * 0.3, k * 3) - 0.5) * 2, y + high * tall(x) * rise * (0.8 + 0.42 * (1 - rib)) + crag * high * 0.06 * rise, z + k * high * 0.9 + (0.5 - rib) * high * 0.16];
    }, false, (u, v, p) => {
      const h = (p[1] - y) / high, n = noise(p[0] * 0.8, p[1] * 1.3), snow = step(0.36, 0.5, h + (n - 0.5) * 0.34), wood = 1 - step(0.06, 0.2, h + (n - 0.5) * 0.1);
      return blend(blend(blend(rgb("#7F7C93"), rgb("#B3A9AE"), n), rgb("#F9FBFF"), snow), rgb("#6E9A68"), wood);
    });
  };
  K.sierra = function (st, z, wide, high, y, seed) {
    const m = K.add(st, K.sierraShape(z, wide, high, y, seed), K.mat(st, { key: "sierra", wrap: "0.1", rim: "0.0", side: T.DoubleSide }), false, false);
    m.userData.plain = true; m.frustumCulled = false;
    return m;
  };
  /* A puffy cloud about 2 wide */
  let cloudG;
  K.cloud = function () {
    if (!cloudG) cloudG = K.blob([[0, 0, 0, 0.5], [0.5, -0.06, 0.05, 0.38], [-0.52, -0.08, 0, 0.36], [0.24, 0.2, -0.05, 0.36], [-0.22, 0.14, 0.05, 0.34], [0.86, -0.16, 0, 0.22], [-0.86, -0.17, 0, 0.2]], "#DCEBF7", "#FFFFFF", 30, 18, -0.42);
    return cloudG.clone();
  };
  K.cloudMat = (st) => { const m = K.mat(st, { key: "cloud", wrap: "0.7", rim: "0.2" }); m.emissive.setRGB(0.2, 0.22, 0.25); m.fog = false; return m; };

  /* ---------- Small shapes ---------- */
  /* A leaf that starts at the middle and reaches out along +x, folded a little down its spine */
  const leaves = {};
  K.leaf = (n) => leaves[n || 3] || (leaves[n || 3] = K.surf(2, n || 3, (u, v) => { const w = Math.sin(Math.pow(v, 0.75) * Math.PI) * 0.5, s = u * 2 - 1; return [v, Math.sin(v * Math.PI) * 0.16 - v * v * 0.18 + Math.abs(s) * w * 0.28, -s * w]; }));
  /* Leaves all the way round a plant. rows: [[height, how many, length, width, tilt], ...] */
  K.sprig = function (b, rows, dark, lite, seed) {
    const r = V.rnd(seed || 5); dark = rgb(dark); lite = rgb(lite);
    rows.forEach(([y, n, len, wide, tilt], j) => { for (let i = 0; i < n; i++) { const a = (i + (j % 2) * 0.5 + r() * 0.3) / n * TAU, k = 0.85 + r() * 0.3; b.put(K.leaf(), blend(dark, lite, clamp(j / Math.max(1, rows.length - 1) * 0.7 + r() * 0.35, 0, 1)), 0, y + r() * 0.03, 0, a, 0, tilt + r() * 0.2, len * k, len * 0.9, wide * k); } });
    return b;
  };
  /* Farm things: a round hay bale, a crate of tomatoes, and an empty crate */
  K.bale = (b) => { b.put(K.turn([[0, 0.17], [0.15, 0.17], [0.19, 0.13], [0.19, -0.13], [0.15, -0.17], [0, -0.17]], 16, (u, v) => times(rgb("#E9C766"), 0.88 + 0.2 * noise(u * 30, v * 7))), null, 0, 0.19, 0, 0, 0, Math.PI / 2); [-0.07, 0.07].forEach((x) => b.put(K.turn([[0.185, 0.012], [0.2, 0], [0.185, -0.012]], 16), "#A9743E", x, 0.19, 0, 0, 0, Math.PI / 2)); };
  K.crate = (b) => { [0.05, 0.13].forEach((y) => { [-1, 1].forEach((sd) => b.box("#C99A62", 0.34, 0.06, 0.025, 0, y, sd * 0.12, 0, 0, 0, 0.01).box("#B98A54", 0.025, 0.06, 0.24, sd * 0.16, y, 0, 0, 0, 0, 0.01)); }); b.box("#8A5F3A", 0.32, 0.08, 0.22, 0, 0.05, 0); for (let i = 0; i < 8; i++) b.put(K.bit(), i % 3 ? "#E2503F" : "#EE6A4C", -0.11 + (i % 4) * 0.073, 0.15 + (i % 2) * 0.012, i < 4 ? -0.055 : 0.055, 0, 0, 0, 0.044); };
  /* A wood crate, tall high, open at the top. Its bottom is at 0. */
  K.woodCrate = function (b, tall, wide, deep) {
    const W = wide || tall * 1.75, D = deep || tall * 1.45, WOOD = ["#D9A66C", "#CC965A", "#E2B27A"], t = tall * 0.075;
    b.box("#8F6238", W - t * 2, t, D - t * 2, 0, t, 0, 0, 0, 0, 0.008);
    for (let i = 0; i < 3; i++) { const y = tall * (0.17 + i * 0.29), h = tall * 0.235; [-1, 1].forEach((k) => { b.box(WOOD[(i + (k > 0 ? 1 : 0)) % 3], W, h, t, 0, y, k * (D / 2 - t / 2), 0, 0, 0, 0.014); b.box(WOOD[(i + 2) % 3], t, h, D - t * 2, k * (W / 2 - t / 2), y, 0, 0, 0, 0, 0.014); }); }
    [-1, 1].forEach((x) => [-1, 1].forEach((z) => b.box("#B98048", t * 1.7, tall * 0.96, t * 1.7, x * (W / 2 - t * 1.5), tall * 0.48, z * (D / 2 - t * 1.4), 0, 0, 0, 0.012)));
    return b;
  };
  /* A pumpkin about 2 wide and 1.4 tall */
  K.pumpkin = function (b) {
    b.put(K.surf(32, 12, (u, v) => { const a = u * 6.2832, p = v * Math.PI, rib = 1 - 0.13 * Math.pow(Math.abs(Math.cos(a * 4)), 6), k = Math.sin(p) * rib; return [Math.cos(a) * k, 0.72 + Math.cos(p) * 0.72 * (1 - 0.2 * Math.exp(-p * p * 6)) * (0.9 + 0.1 * rib), -Math.sin(a) * k]; }, true, (u, v) => K.blend(K.rgb("#F9A03A"), K.rgb("#DC6A1E"), 0.65 * Math.pow(Math.abs(Math.cos(u * 25.133)), 6) + 0.3 * v)), null);
    b.put(K.tube([[0, 1.18, 0], [0.02, 1.42, 0], [0.14, 1.6, 0.03]], (v) => 0.13 - v * 0.05, 7), "#6E8B3C").put(K.leaf(), "#6FAF48", 0.05, 1.28, 0.05, 0.6, 0, 0.1, 0.7, 0.6, 0.55);
    return b;
  };
  let tuftG, posyG = {};
  /* A clump of grass blades */
  K.tuft = function () {
    if (tuftG) return tuftG.clone();
    const b = V.Clay();
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, d = 0.03 + (i % 2) * 0.02; b.put(K.surf(2, 2, (u, v) => { const w = (u - 0.5) * 0.05 * v, k = 1 - v; return [Math.cos(a) * (d + k * k * 0.08) - Math.sin(a) * w, k * (0.17 + (i % 3) * 0.035), Math.sin(a) * (d + k * k * 0.08) + Math.cos(a) * w]; }, false, (u, v) => blend(rgb("#B9D873"), rgb("#6FA148"), v)), null); }
    tuftG = b.geo();
    return tuftG.clone();
  };
  /* Three small flowers on stems */
  K.posy = function (c, mid) {
    if (posyG[c]) return posyG[c].clone();
    const b = V.Clay(), dot = sphere(6, 3);
    [[0, 0, 0.19], [0.19, 0.1, 0.14], [-0.13, 0.17, 0.16]].forEach(([x, z, y]) => {
      b.put(K.tube([[x, -0.02, z], [x, y, z]], 0.014, 3), "#5D9C48");
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.put(dot, c, x + Math.cos(a) * 0.056, y + 0.005, z + Math.sin(a) * 0.056, -a, 0, 0.2, 0.108, 0.044, 0.084); }
      b.put(dot, mid, x, y + 0.022, z, 0, 0, 0, 0.066, 0.052, 0.066);
    });
    posyG[c] = b.geo();
    return posyG[c].clone();
  };
  K.POSIES = [["#FFF7EA", "#F6C445"], ["#F58BA4", "#FFE9A0"], ["#FFB43C", "#E97A28"], ["#D79BE8", "#FFF0B8"]];
  K.sphere = sphere;
})();
