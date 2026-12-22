/* The 3D stage: the small engine behind the clay-style scenes. It began in Valley Grower, and every 3D game shares it.

   How it fits together:
   - The missions (job-spring.js, job-summer.js, job-fall.js) are not changed. They still ask
     KIT.art for a field, a truck, a plant, and so on, and still get SVG pieces back.
   - When 3D is on, scenes-vg.js swaps those art makers. Each one builds a 3D scene behind the
     SVG and hands back see-through SVG shapes that sit exactly on top of the 3D things, so
     taps, drags, the keyboard, and screen readers work the same way as before.
   - If a device cannot show 3D (or the address has ?flat=1), nothing is swapped and the game
     shows the flat pictures from art-vg.js.

   Build-It Crew uses this same engine for its job scenes (build-it-crew/js/scenes-bic.js), and
   Clinic Rush uses it for the room in Daily Job and Endless Shift (clinic-rush/js/replay-cr.js).
   A game lists the screens that get a 3D stage in GAME.jobs3d.

   Built for school laptops, like Clinic Rush: no image files, a few draw calls, and the picture gets a
   little less sharp by itself if the device is slow. Every Valley Grower scene turns
   on one real shadow through the clay kit (clay-kit.js and clay-farm.js). The other games do not load
   the kit, and use dark circles in place of shadows. */
(function () {
  const { h } = KIT;
  const T = window.THREE;
  const V = KIT.vg3d = { stage: null };
  const FLAT = /[?&]flat=1/.test(location.search);
  /* The missions that get a 3D stage. A game lists its own in GAME.jobs3d (Build-It Crew does). */
  const JOBS = {};
  ((window.GAME && window.GAME.jobs3d) || ["spring", "summer", "fall"]).forEach((id) => { JOBS[id] = 1; });
  const SW = 800, SH = 560;   // the SVG stage is always 800 by 560 units

  /* Every mission screen is made by KIT.JobShell. Give the three season missions a 3D stage. */
  const Shell = KIT.JobShell;
  KIT.JobShell = function (o) {
    const sh = Shell(o);
    V.stage = null;
    if (T && !FLAT && JOBS[o.id]) {
      let st = null;
      try { st = makeStage(sh); } catch (e) { st = null; }
      if (st) {
        st.job = o.id;
        V.stage = st;
        const clear = sh.clearStage;
        sh.clearStage = () => { clear(); st.reset(); };
        KIT.onLeave(() => { st.destroy(); if (V.stage === st) V.stage = null; });
      }
    }
    return sh;
  };

  /* ---------- Shapes and models (shared by every stage, built once) ---------- */
  let GEO = null, MODELS = {};
  function shapes() {
    if (GEO) return GEO;
    /* Clay shapes: every box and cylinder has soft, rounded edges */
    const softBox = () => {
      const R = 0.14, IN = 0.5 - R, geo = new T.BoxGeometry(1, 1, 1, 3, 3, 3), P = geo.attributes.position, N = geo.attributes.normal, v = new T.Vector3(), c = new T.Vector3();
      const snap = (a) => Math.abs(Math.abs(a) - 1 / 6) < 0.01 ? Math.sign(a) * IN : a;
      const cl = (a) => Math.max(-IN, Math.min(IN, a));
      for (let i = 0; i < P.count; i++) {
        v.set(snap(P.getX(i)), snap(P.getY(i)), snap(P.getZ(i)));
        c.set(cl(v.x), cl(v.y), cl(v.z));
        v.sub(c).normalize();
        N.setXYZ(i, v.x, v.y, v.z);
        P.setXYZ(i, c.x + v.x * R, c.y + v.y * R, c.z + v.z * R);
      }
      return geo;
    };
    const softCyl = () => {
      const pts = [new T.Vector2(0, -0.5)], R = 0.12;
      for (let a = 0; a <= 3; a++) { const t = (a / 3) * Math.PI / 2; pts.push(new T.Vector2(0.5 - R + Math.sin(t) * R, -0.5 + R - Math.cos(t) * R)); }
      for (let a = 0; a <= 3; a++) { const t = (a / 3) * Math.PI / 2; pts.push(new T.Vector2(0.5 - R + Math.cos(t) * R, 0.5 - R + Math.sin(t) * R)); }
      pts.push(new T.Vector2(0, 0.5));
      return new T.LatheGeometry(pts, 10);
    };
    const disc = new T.CircleGeometry(0.5, 14);
    disc.rotateX(-Math.PI / 2);
    /* ball is the smoothest round shape, then puff, bit, and dot. Small things use the simpler ones to stay fast. */
    GEO = { box: softBox(), cyl: softCyl(), ball: new T.SphereGeometry(0.5, 10, 7), puff: new T.SphereGeometry(0.5, 8, 6), bit: new T.SphereGeometry(0.5, 7, 5), dot: new T.SphereGeometry(0.5, 5, 3), post: new T.CylinderGeometry(0.46, 0.5, 1, 6, 1), cone: new T.ConeGeometry(0.5, 1, 9), disc, tube: new T.CylinderGeometry(0.5, 0.5, 1, 7, 1, true) };
    return GEO;
  }
  const unpack = (b64, Type) => { const str = atob(b64), u = new Uint8Array(str.length); for (let i = 0; i < str.length; i++) u[i] = str.charCodeAt(i); return new Type(u.buffer); };
  function model(name) {
    const D = V.modelData || KIT.vgModelData || {};   // Clinic Rush points V.modelData at its own furniture models
    if (!MODELS[name] && D[name]) MODELS[name] = { d: D[name], p: unpack(D[name].p, Uint16Array), n: unpack(D[name].n, Int8Array), c: unpack(D[name].c, Uint8Array), i: unpack(D[name].i, Uint16Array) };
    return MODELS[name] || null;
  }

  /* Cut a baked model in two, so that one part can move by itself (the windmill's blades turn).
     pick(min, max) is asked about each separate piece of the model, given its lowest and highest corner in model
     units, and answers true for the pieces that go in the cut-off part. Afterwards m(part, ...) and m(rest, ...)
     put the two halves exactly where m(name, ...) puts the whole model. */
  V.modelSplit = function (name, part, rest, pick) {
    const md = model(name);
    if (!md) return false;
    if (MODELS[part] && MODELS[part].d === md.d) return true;
    const n = md.p.length / 3, d = md.d, k = d.span / 65535, first = new Map(), par = new Int32Array(n), box = new Map();
    const find = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    for (let i = 0; i < n; i++) { const key = md.p[i * 3] + "," + md.p[i * 3 + 1] + "," + md.p[i * 3 + 2]; if (!first.has(key)) first.set(key, i); par[i] = first.get(key); }
    for (let i = 0; i < md.i.length; i += 3) { const a = find(md.i[i]); par[find(md.i[i + 1])] = a; par[find(md.i[i + 2])] = a; }
    for (let i = 0; i < n; i++) {
      const r = find(i);
      let q = box.get(r);
      if (!q) box.set(r, q = { min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] });
      for (let a = 0; a < 3; a++) { const v = md.p[i * 3 + a] * k + d.min[a]; if (v < q.min[a]) q.min[a] = v; if (v > q.max[a]) q.max[a] = v; }
    }
    box.forEach((q) => { q.cut = !!pick(q.min, q.max); });
    const take = (cut) => {
      const map = new Int32Array(n).fill(-1), p = [], nn = [], c = [], idx = [];
      for (let j = 0; j < md.i.length; j++) {
        const v = md.i[j];
        if (box.get(find(v)).cut !== cut) continue;
        if (map[v] < 0) { map[v] = p.length / 3; for (let a = 0; a < 3; a++) { p.push(md.p[v * 3 + a]); nn.push(md.n[v * 3 + a]); c.push(md.c[v * 3 + a]); } }
        idx.push(map[v]);
      }
      return { d, p: Uint16Array.from(p), n: Int8Array.from(nn), c: Uint8Array.from(c), i: Uint16Array.from(idx) };
    };
    MODELS[part] = take(true); MODELS[rest] = take(false);
    return true;
  };

  /* A richer look can stand in for the plain one while a scene is on screen (Valley Grower's clay-farm.js does this).
     It sets V.fine, which hands back a rounder shape and its size, and st.skin, which makes the material for a painted
     picture. Both are empty for every other game. */
  V.fine = null;

  /* A Builder collects clay shapes and models, then joins them into one mesh (one draw call).
     p(shape, color, sx, sy, sz, x, y, z, ry, rx, rz) adds a shape.
     m(name, height, x, y, z, ry, wide) adds a model scaled to that height (wide stretches x and z).
     g(geo, color, ...) adds a shape made for one thing, placed like p(). */
  V.Builder = function () {
    shapes();
    const parts = [];
    const e = new T.Euler(), q = new T.Quaternion();
    const mat = (sx, sy, sz, x, y, z, ry, rx, rz) => new T.Matrix4().compose(new T.Vector3(x, y, z), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0, "YXZ")).clone(), new T.Vector3(sx, sy, sz));
    const B = {
      count: () => parts.length,
      p(shape, color, sx, sy, sz, x, y, z, ry, rx, rz) { const f = V.fine && V.fine(shape, sx, sy, sz); if (f) { parts.push({ g: f[0], color, m: mat(f[1], f[2], f[3], x, y, z, ry, rx, rz) }); return B; } parts.push({ g: GEO[shape], color, m: mat(sx, sy, sz, x, y, z, ry, rx, rz) }); return B; },
      /* A shape made for one thing (the ship's hull), placed the same way. geo needs position, normal, and index.
         With no color, the shape's own colors are used. */
      g(geo, color, sx, sy, sz, x, y, z, ry, rx, rz) { parts.push({ g: geo, color, own: !color, m: mat(sx, sy, sz, x, y, z, ry, rx, rz) }); return B; },
      m(name, height, x, y, z, ry, wide) {
        const md = model(name);
        if (!md) return B;
        const k = height / md.d.size[1], w = k * (wide || 1);
        parts.push({ md, m: mat(w, k, w, x, y - md.d.min[1] * k, z, ry) });
        return B;
      },
      /* The same two, placed by a ready-made matrix (Clinic Rush furniture is laid out this way) */
      pAt(shape, color, m4) { parts.push({ g: GEO[shape], color, m: m4 }); return B; },
      mAt(name, m4) { const md = model(name); if (md) parts.push({ md, m: m4 }); return B; },
      /* A round stick from point a to point b (for stems, roots, pipes) */
      seg(color, a, b, thick, shape) {
        const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
        const qq = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
        parts.push({ g: GEO[shape || "cyl"], color, m: new T.Matrix4().compose(new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), qq, new T.Vector3(thick, len + thick * 0.5, thick)) });
        return B;
      },
      geo() {
        let nv = 0, ni = 0;
        parts.forEach((q) => { if (q.md) { nv += q.md.p.length / 3; ni += q.md.i.length; } else { nv += q.g.attributes.position.count; ni += q.g.index.count; } });
        const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni);
        const v = new T.Vector3(), nm = new T.Matrix3(), c = new T.Color();
        let vo = 0, io = 0;
        parts.forEach((q) => {
          nm.getNormalMatrix(q.m);
          if (q.md) {
            const g = q.md, d = g.d, k = d.span / 65535, cnt = g.p.length / 3;
            for (let j = 0; j < cnt; j++) {
              const o = (vo + j) * 3;
              v.set(g.p[j * 3] * k + d.min[0], g.p[j * 3 + 1] * k + d.min[1], g.p[j * 3 + 2] * k + d.min[2]).applyMatrix4(q.m);
              P[o] = v.x; P[o + 1] = v.y; P[o + 2] = v.z;
              v.set(g.n[j * 3], g.n[j * 3 + 1], g.n[j * 3 + 2]).applyMatrix3(nm).normalize();
              N[o] = v.x; N[o + 1] = v.y; N[o + 2] = v.z;
              C[o] = g.c[j * 3] / 255; C[o + 1] = g.c[j * 3 + 1] / 255; C[o + 2] = g.c[j * 3 + 2] / 255;
            }
            for (let j = 0; j < g.i.length; j++) I[io++] = g.i[j] + vo;
            vo += cnt;
          } else {
            const gp = q.g.attributes.position, gn = q.g.attributes.normal, gi = q.g.index, gc = q.own ? q.g.attributes.color : null;
            if (!gc) c.set(q.color);
            for (let j = 0; j < gp.count; j++) {
              const o = (vo + j) * 3;
              v.fromBufferAttribute(gp, j).applyMatrix4(q.m); P[o] = v.x; P[o + 1] = v.y; P[o + 2] = v.z;
              v.fromBufferAttribute(gn, j).applyMatrix3(nm).normalize(); N[o] = v.x; N[o + 1] = v.y; N[o + 2] = v.z;
              if (gc) { C[o] = gc.getX(j); C[o + 1] = gc.getY(j); C[o + 2] = gc.getZ(j); } else { C[o] = c.r; C[o + 1] = c.g; C[o + 2] = c.b; }
            }
            for (let j = 0; j < gi.count; j++) I[io++] = gi.getX(j) + vo;
            vo += gp.count;
          }
        });
        const geo = new T.BufferGeometry();
        geo.setAttribute("position", new T.BufferAttribute(P, 3)); geo.setAttribute("normal", new T.BufferAttribute(N, 3)); geo.setAttribute("color", new T.BufferAttribute(C, 3));
        geo.setIndex(new T.BufferAttribute(nv > 65535 ? I : new Uint16Array(I), 1));
        return geo;
      }
    };
    return B;
  };

  /* A random-number maker that gives the same numbers every time, so a scene always looks the same */
  V.rnd = function (seed) { let rs = seed >>> 0 || 7; return () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; }; };

  /* ---------- The stage: one canvas behind the mission's SVG ---------- */
  V.makeStage = makeStage;
  function makeStage(sh) {
    shapes();
    const canvas = h("canvas", { class: "vg-canvas", "aria-hidden": "true" });
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
    let ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(ratio);
    const scene = new T.Scene();
    scene.background = new T.Color("#8DB56B");
    scene.add(new T.HemisphereLight(0xfff1dc, 0xb98f6a, 0.64));
    const sun = new T.DirectionalLight(0xffe6c4, 0.42);
    sun.position.set(-7, 12, 6);
    scene.add(sun);
    /* ref is the camera for an 800 by 560 picture. It ties SVG points to 3D points.
       camera is the one that draws: it sees the same middle, plus extra at the sides or top. */
    const ref = new T.PerspectiveCamera(30, SW / SH, 0.5, 200);
    const camera = new T.PerspectiveCamera(30, SW / SH, 0.5, 200);
    let content = new T.Group();
    scene.add(content);
    let trash = [], ticks = [], watchers = [], dead = false, raf = 0, last = 0, clock = 0, slow = 0, frames = 0, width = 0, height = 0;
    const calm = KIT.reducedMotion();
    const wind = { value: 0 }, amps = [];

    /* Leaves and branches sway in a gentle wind. The higher off the ground, the more they move. */
    function swayMat(amp, extra) {
      if (st && st.skin) return V.clay.mat(st, { sway: amp, key: "sway", rim: "0.6", wrap: "0.3" });
      const m = new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, extra || {}));
      const uAmp = { value: calm ? 0 : amp };
      m.onBeforeCompile = (sd) => {
        sd.uniforms.vgTime = wind; sd.uniforms.vgAmp = uAmp;
        sd.vertexShader = "uniform float vgTime;\nuniform float vgAmp;\n" + sd.vertexShader.replace("#include <project_vertex>",
          "vec4 mvPosition = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\n\tmvPosition = instanceMatrix * mvPosition;\n#endif\n" +
          "vec4 vgW = modelMatrix * mvPosition;\nfloat vgH = max( vgW.y, 0.0 ) * vgAmp;\n" +
          "vgW.x += sin( vgTime * 1.7 + vgW.x * 0.9 + vgW.z * 0.7 ) * vgH + sin( vgTime * 0.6 + vgW.z * 0.3 ) * vgH * 0.6;\n" +
          "vgW.z += cos( vgTime * 1.3 + vgW.x * 0.6 ) * vgH * 0.5;\n" +
          "mvPosition = viewMatrix * vgW;\ngl_Position = projectionMatrix * mvPosition;");
      };
      amps.push(uAmp);
      return m;
    }
    let st = null;
    const mats = { hard: new T.MeshLambertMaterial({ vertexColors: true }), soft: swayMat(0.028), crop: swayMat(0.07) };

    const keep = (x) => { trash.push(x); return x; };
    const v3 = new T.Vector3(), ray = new T.Ray();
    st = {
      T, scene, mats, sh, calm, keep, swayMat, renderer, sun, camera, wind,
      get root() { return content; },
      get time() { return clock; },
      /* Point the camera. Scenes call this first, then use ground() and project(). */
      view(o) {
        ref.fov = o.fov || 30;
        ref.position.set(o.pos[0], o.pos[1], o.pos[2]);
        ref.lookAt(o.look[0], o.look[1], o.look[2]);
        ref.updateProjectionMatrix(); ref.updateMatrixWorld(true);
        if (!scene.fog) scene.background.set(o.sky || "#8DB56B");   // a scene with air() keeps its own sky
        fit();
      },
      /* The 3D point under an SVG point, on flat ground (or on a flat level at height y) */
      ground(x, y, level) {
        v3.set(x / (SW / 2) - 1, 1 - y / (SH / 2), 0.5).unproject(ref);
        ray.origin.copy(ref.position); ray.direction.copy(v3.sub(ref.position).normalize());
        const k = ((level || 0) - ray.origin.y) / ray.direction.y;
        return new T.Vector3(ray.origin.x + ray.direction.x * k, level || 0, ray.origin.z + ray.direction.z * k);
      },
      /* The SVG point where a 3D point shows up */
      project(x, y, z) { v3.set(x, y, z).project(ref); return [(v3.x + 1) * SW / 2, (1 - v3.y) * SH / 2]; },
      /* How many SVG units one 3D unit covers at a 3D point */
      scaleAt(x, y, z) { const a = st.project(x - 0.5, y, z), b = st.project(x + 0.5, y, z); return b[0] - a[0]; },
      add(obj) { content.add(obj); return obj; },
      mesh(builder, kind) { const m = new T.Mesh(keep(builder.geo()), mats[kind || "hard"] || kind); content.add(m); return m; },
      /* A flat painted patch on the ground. draw(g, w, h) paints it; ppu is dots per 3D unit. */
      patch(x0, z0, x1, z1, ppu, draw, y) {
        const c = document.createElement("canvas");
        c.width = Math.round((x1 - x0) * ppu); c.height = Math.round((z1 - z0) * ppu);
        const g = c.getContext("2d");
        draw(g, c.width, c.height, ppu);
        const tex = keep(new T.CanvasTexture(c));
        if ("colorSpace" in tex) tex.colorSpace = T.SRGBColorSpace || tex.colorSpace;
        const m = new T.Mesh(keep(new T.PlaneGeometry(x1 - x0, z1 - z0)), st.skin ? st.skin(tex) : keep(new T.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false })));
        m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y || 0.01, (z0 + z1) / 2);
        m.renderOrder = -1;
        content.add(m);
        return { mesh: m, tex, g, canvas: c };
      },
      /* A big field of grass with soft speckles, under everything. It reaches far enough that a tall stage never shows its edge. */
      grass(color, size) {
        const c = document.createElement("canvas");
        c.width = c.height = 256;
        const g = c.getContext("2d"), r = V.rnd(11);
        g.fillStyle = color || "#8DB56B"; g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 420; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,220,.13)" : "rgba(60,90,30,.10)"; g.beginPath(); g.arc(r() * 256, r() * 256, 1 + r() * 3.2, 0, 7); g.fill(); }
        const tex = keep(new T.CanvasTexture(c));
        tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set((size || 360) / 6, (size || 360) / 6);
        if ("colorSpace" in tex) tex.colorSpace = T.SRGBColorSpace || tex.colorSpace;
        const m = new T.Mesh(keep(new T.PlaneGeometry(size || 360, size || 360)), keep(new T.MeshLambertMaterial({ map: tex })));
        m.rotation.x = -Math.PI / 2; m.position.y = -0.02; m.renderOrder = -2;
        content.add(m);
        return m;
      },
      /* Soft round shadows under things, all drawn together */
      shadows(list) {
        if (!list.length || st.skin) return;   // a scene with a real shadow needs no dark circles
        const im = new T.InstancedMesh(GEO.disc, keep(new T.MeshBasicMaterial({ color: 0x4a3214, transparent: true, opacity: 0.2, depthWrite: false })), list.length);
        const m = new T.Matrix4(), q = new T.Quaternion();
        list.forEach(([x, z, r, r2], i) => im.setMatrixAt(i, m.compose(new T.Vector3(x, 0.03, z), q, new T.Vector3(r * 2, 1, (r2 || r) * 2))));
        im.renderOrder = 0;
        content.add(im);
      },
      /* ---------- The surround: what a tall, narrow stage shows above and below the 800 by 560 picture ----------
         A wide stage shows only the picture. A tall one also shows the ground in front of it and far behind it.
         The three makers below fill that ground. They never put anything inside the picture, so a scene looks the
         same as before on a wide screen. */
      /* Where that ground is: front and back are the z of the picture's bottom and top edges, near is the closest
         ground a tall stage can show, and half(z) is how far left and right of the middle it shows at that z. */
      outside() {
        const f = ref.getWorldDirection(new T.Vector3()), p = ref.position, tanH = Math.tan(ref.fov * Math.PI / 360) * SW / SH;
        return { front: st.ground(SW / 2, SH).z, back: st.ground(SW / 2, 0).z, near: p.z - 1.2, half: (z) => tanH * Math.max(1, -p.y * f.y + (z - p.z) * f.z) };
      },
      /* Sky above the horizon and a soft haze over far-off things, so the ground has no hard edge */
      air(sky, near, far) {
        if (st.skin) { scene.fog.near = near; scene.fog.far = far; return; }   // the look sets its own sky
        scene.background.set(sky);
        scene.fog = new T.Fog(sky, near, far);
      },
      /* Copies of one clay piece, sprinkled on the ground outside the picture. One draw call.
         o.piece(builder) makes the piece. o.z = [from, to] is the strip of ground to fill and o.n how many to try.
         o.size = [smallest, biggest], o.gap = room each needs (times its size), o.tall = its height (so its top stays
         out of the picture too), o.edge = keep this share of the middle clear, o.grow = extra size per unit of
         distance (far-off trees are bigger, so fewer are needed), o.y = height of the ground there,
         o.shade = shadow size (times its size, added to the list o.shadeTo when there is one), o.kind = "soft" for
         leaves that sway. */
      scatter(o) {
        const out = st.outside(), r = V.rnd(o.seed || 3), list = [], shade = [];
        const taken = st.taken || (st.taken = []);
        const z0 = Math.min(o.z[0], o.z[1]), z1 = Math.min(Math.max(o.z[0], o.z[1]), out.near), size = o.size || [1, 1], pad = 6;
        const inPic = (x, y, z) => { const q = st.project(x, y, z)[1]; return q > -pad && q < SH + pad; };
        for (let i = 0; i < o.n; i++) {
          const z = z0 + r() * (z1 - z0), hw = out.half(z) * (o.wide || 1.12), x = (r() * 2 - 1) * hw, k0 = r(), turn = r() * 6.283;
          const k = (size[0] + k0 * (size[1] - size[0])) * (1 + (o.grow || 0) * Math.max(0, out.back - z)), rad = (o.gap === undefined ? 0.5 : o.gap) * k;
          if (o.edge && Math.abs(x) < o.edge * hw) continue;
          if (inPic(x, o.y || 0, z) || inPic(x, (o.y || 0) + (o.tall || 0) * k, z)) continue;
          if (rad && taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < t[2] + rad)) continue;
          if (rad) taken.push([x, z, rad]);
          list.push([x, z, k, turn]);
          if (o.shade) (o.shadeTo || shade).push([x + 0.08 * k, z + 0.08 * k, o.shade * k]);
        }
        if (!list.length) return 0;
        const im = new T.InstancedMesh(keep(o.piece(V.Builder()).geo()), mats[o.kind || "hard"] || o.kind, list.length);
        const m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), at = new T.Vector3(), sc = new T.Vector3();
        list.forEach(([x, z, k, turn], i) => im.setMatrixAt(i, m.compose(at.set(x, o.y || 0, z), q.setFromAxisAngle(up, o.still ? 0 : turn), sc.set(k, k, k))));
        im.frustumCulled = false; im.userData.noCast = !!o.noCast;
        content.add(im);
        if (shade.length && !o.y) st.shadows(shade);
        return list.length;
      },
      /* A line of low, round hills far behind the picture. They hide the place where the ground ends. */
      hills(o) {
        const out = st.outside(), r = V.rnd(o.seed || 5), b = V.Builder(), colors = o.colors || ["#86B266", "#7CA85E", "#93BC6E"];
        (o.rows || [[-46, 5], [-58, 7.5], [-72, 10]]).forEach(([dz, hgt], row) => {
          const z = out.back + dz, hw = out.half(z) * 1.25, step = hgt * 2.1;
          for (let x = -hw - r() * step; x < hw + step; x += step * (0.75 + r() * 0.4)) b.p("ball", colors[Math.floor(r() * colors.length)], hgt * (2.6 + r()), hgt * (1.5 + r() * 0.9), hgt * 1.6, x, (o.y || 0) - hgt * 0.1, z - r() * 4, r() * 0.6 - 0.3);
          if (o.peaks && row === 2) for (let x = -hw; x < hw + 10; x += 13 + r() * 7) o.peaks(b, x, z - 16 - r() * 8, 16 + r() * 12);
        });
        return st.mesh(b, "hard");
      },
      /* Draw now and hand back the picture (used by tools/vg-pics.html to make the title picture) */
      snap(type, q) { fit(); renderer.render(scene, camera); return canvas.toDataURL(type, q); },
      /* A picture of one thing by itself, lit like the scenes (My Farm's closet shows the player this way).
         It is drawn with this stage's own renderer and copied to a plain canvas, so no second 3D canvas is made.
         o: { w, h, pos, look, fov, bg } */
      picture(obj, o) {
        const sc = new T.Scene(), cam = new T.PerspectiveCamera(o.fov || 24, o.w / o.h, 0.1, 60), l = new T.DirectionalLight(0xffe6c4, 0.42);
        const fill = new T.HemisphereLight(0xfff1dc, 0xb98f6a, 0.64);
        sc.background = new T.Color(o.bg || "#E8F5E9");
        if (st.skin) { const hemi = scene.children.find((c) => c.isHemisphereLight); fill.copy(hemi); l.color.copy(sun.color); l.intensity = sun.intensity; }
        sc.add(fill);
        l.position.set(-7, 12, 6); sc.add(l); sc.add(obj);
        cam.position.set(o.pos[0], o.pos[1], o.pos[2]); cam.lookAt(o.look[0], o.look[1], o.look[2]);
        renderer.setSize(o.w, o.h, false);
        renderer.render(sc, cam);
        const out = h("canvas", { width: canvas.width, height: canvas.height });
        out.getContext("2d").drawImage(canvas, 0, 0);
        sc.remove(obj);
        width = height = 0; fit(); renderer.render(scene, camera);   // put the scene back before the browser shows a frame
        return out;
      },
      /* Draw calls and triangles in the last frame (for testing) */
      stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ratio }),
      /* Run fn(dt, time) every frame until the scene changes */
      tick(fn) { ticks.push(fn); },
      /* Call fn when an SVG piece gets or loses a class (missions flip classes to show changes) */
      watch(el, fn) { const mo = new MutationObserver(() => fn(el)); mo.observe(el, { attributes: true, attributeFilter: ["class"] }); watchers.push(mo); },
      reset() {
        scene.remove(content);
        /* After a clay scene, wait a moment before clearing up, so the next round can use the same shaders again and starts sooner */
        const old = trash, clear = () => old.forEach((x) => x.dispose && x.dispose());
        if (st.skin && !dead) setTimeout(clear, 1500); else clear();
        content.traverse((o) => { if (o.isInstancedMesh && o.dispose) o.dispose(); });
        watchers.forEach((w) => w.disconnect());
        trash = []; ticks = []; watchers = [];
        if (st.undo) { st.undo(); st.undo = null; }
        scene.fog = null; st.taken = null;
        content = new T.Group();
        scene.add(content);
      },
      destroy() {
        dead = true;
        cancelAnimationFrame(raf);
        st.reset();
        ro.disconnect();
        Object.keys(mats).forEach((k) => mats[k].dispose());
        renderer.dispose();
        const lose = renderer.getContext().getExtension("WEBGL_lose_context");
        if (lose) lose.loseContext();
        canvas.remove();
      }
    };

    /* The drawing camera shows the same 800 by 560 middle as ref, however the stage is shaped */
    function fit() {
      const w = sh.stage.clientWidth || SW, hh = sh.stage.clientHeight || SH;
      if (w !== width || hh !== height) { width = w; height = hh; renderer.setSize(w, hh, false); }
      const asp = w / hh, t0 = Math.tan(ref.fov * Math.PI / 360);
      camera.fov = (asp >= SW / SH ? ref.fov : Math.atan(t0 * (SW / SH) / asp) * 360 / Math.PI);
      camera.aspect = asp;
      camera.position.copy(ref.position); camera.quaternion.copy(ref.quaternion);
      camera.updateProjectionMatrix();
    }
    /* A new size empties the canvas, so draw again right away or it would blink */
    const ro = new ResizeObserver(() => { const w = width, hh = height; fit(); if (last && (w !== width || hh !== height)) renderer.render(scene, camera); });
    ro.observe(sh.stage);

    function frame(now) {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      if (document.hidden) return;
      clock += dt; wind.value = clock;
      for (let i = 0; i < ticks.length; i++) ticks[i](dt, clock);
      renderer.render(scene, camera);
      /* Slow device? Draw fewer dots. */
      frames++;
      if (dt > 0.04) slow++;
      if (frames >= 90) { if (slow > 50 && ratio > 0.75) { ratio = Math.max(0.75, ratio - 0.25); renderer.setPixelRatio(ratio); renderer.setSize(width, height, false); renderer.render(scene, camera); } frames = slow = 0; }
    }

    sh.stage.classList.add("vg3d");
    sh.stage.prepend(canvas);
    st.view({ pos: [0, 11.5, 13.5], look: [0, 0, -0.5] });
    raf = requestAnimationFrame(frame);
    return st;
  }
})();
