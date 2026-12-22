/* Build-It Crew: the celebration when the tiny house passes the shake test (3D only).
   The low walls the student braced grow into full-height walls with a door and windows, and the roof lands on top.
   (The walls stay low while building so the floor grid and the brace spots are easy to see and tap from above.)
   Then the camera glides from the tabletop view down to the front of the house, and Jo, the engineer,
   and the welder (the two careers this job unlocks) pop in beside it and cheer. They are the same KayKit characters as
   the pictures, built by ../shared/kk/ from the cast list.

   This file only adds to js/scenes-bic.js and changes nothing in it. It wraps KIT.art.house to watch for the "passed"
   class the job puts on the house, the same signal the roof uses. It also hides the braces once the roof covers them,
   because they sit on top of the walls, where the roof lands, and would poke through it. With reduce motion on, the view and the people change at once and hold still.
   Since 2026-12-17 a "Sold" sign pops in on the grass and smoke rises from the chimney.
   Cost: 3 people with skeletons (the budget is 60) and about 36 draw calls, only while the celebration shows. */
(function () {
  const A = KIT.art, V = KIT.vg3d, T = window.THREE;
  if (!V || !V.bic || !T) return;
  /* The finished walls and the sign, shared with the reference viewer so its pages are built by this same code */
  V.bic.finished = (b, L, W, c, total) => tallParts(b, { c, o: { L, W }, w: L * c, d: W * c, t: 0.26 * c, hW: 0.78 * c }, (total || 2.15) - 0.78 * c);
  V.bic.sold = (b) => soldParts(b);
  if (!A || !KIT.kkBuild) return;
  /* The tabletop view the jobs use. Keep it the same as CAM in js/scenes-bic.js. */
  const CAM = { pos: [0, 19.6, 17.1], look: [0, 0, 0.1], fov: 22, sky: "#8DB56B" };
  const GROW = 0.65;                      // seconds for the walls to grow to full height
  const HIDE = 0.32;                      // seconds after passing when the falling roof covers the braces
  const CREW = ["BIC-COACH", "BIC-ENGINEER", "BIC-WELDER"];
  const WAIT = 0.95, GLIDE = 2.0;          // seconds: let the roof land, then move the camera
  const TILT = 17 * Math.PI / 180;        // how far above the ground the front view sits. Steep enough to keep the horizon out of the picture.
  const SIZE = 0.8;                       // KayKit people are about 2.3 units tall
  const smooth = (k) => k * k * (3 - 2 * k);
  const pop = (k) => { k = Math.max(0, Math.min(1, k)); const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  /* A tall, narrow stage sees past the far edge of the grass in the front view, so the green backdrop turns to a soft sky as the camera comes down */
  const SKY = "#CFE8EF", skyA = new T.Color(CAM.sky), skyB = new T.Color(SKY), skyC = new T.Color();
  const sky = (k) => "#" + skyC.copy(skyA).lerp(skyB, k).getHexString();
  const cast = (id) => (window.CAST || []).find((c) => c.id === id);

  const house = A.house;
  A.house = function (f, o, houseG) {
    const st = V.stage, out = house.apply(A, arguments);
    if (!st || !f || !f.is3d || !houseG) return out;
    if (st.bicCheer) end(st);              // the house is being drawn again: back to the tabletop view
    if (!houseG._bicCheer) { houseG._bicCheer = true; st.watch(houseG, () => { if (houseG.classList.contains("passed") && !st.bicCheer) start(st); }); }
    if (!st.bicCheerHooked) { st.bicCheerHooked = true; const reset = st.reset; st.reset = () => { if (st.bicCheer) end(st); reset(); }; }
    return out;
  };

  /* The finished house (new look since 2026-12-17): smooth plaster walls on a course of stones and stone corners. The front has a framed door
     with an awning, a porch, a light, and a house number. Windows have shutters, curtains, and a flower box, and a long
     wall gets two. Built around the middle of the house. It covers the low clay walls the student built on. */
  function tallParts(b, H, rise) {
    const PL = "#FFF6E6", PL2 = "#FBEFDB", ROCK = ["#B9B2A6", "#A8A195", "#C7C0B3"], BLOOM = ["#F58CA8", "#FFD34D", "#FFFFFF"];
    const C = V.bic.C, c = H.c, L = H.o.L, W = H.o.W, w = H.w, d = H.d, t = H.t, x0 = -w / 2, z0 = -d / 2;
    const total = H.hW + rise, base = 0.34, tk = t * 1.22, ph = total - base + 0.1, py = base - 0.05 + ph / 2;
    /* n things spaced evenly along a wall */
    const run = (len, n, each) => { for (let i = 0; i < n; i++) each(n < 2 ? 0 : -len / 2 + (i + 0.5) * len / n, len / n); };
    const band = total - 0.2;              // windows stay below this line. The eave hides the wall above it in the front view.
    [[0, z0, 0, w, L], [0, z0 + d, 0, w, L], [x0, 0, 1, d, W], [x0 + w, 0, 1, d, W]].forEach(([x, z, side, len, feet], k) => {
      const out = (k === 1 || k === 3 ? 1 : -1), put = (shape, col, along, y, sw, sh, th, off, rz) => side ? b.p(shape, col, th, sh, sw, x + (off || 0) * out, y, z + along, 0, rz || 0) : b.p(shape, col, sw, sh, th, x + along, y, z + (off || 0) * out, 0, 0, rz || 0);
      /* Wide blocks whose ends stay inside the wall and overlap each other, so the wall reads as one smooth face */
      const lap = (each) => { const n = Math.max(2, feet - 1), sw = 2 * len / (n + 1); for (let i = 0; i < n; i++) each(-len / 2 + sw / 2 + i * (len - sw) / (n - 1), sw); };
      lap((u, sw) => put("box", side ? PL2 : PL, u, py, sw, ph, tk));
      run(len, Math.max(2, Math.round(len / 0.62)), (u, step) => put("box", ROCK[Math.abs(Math.round(u / step * 2 + k)) % 3], u, base / 2, step * 1.06, base, t * 1.5));
    });
    /* Stone corners, stacked */
    [[x0, z0], [x0 + w, z0], [x0, z0 + d], [x0 + w, z0 + d]].forEach(([x, z]) => { for (let k = 0; k < 5; k++) b.p("box", ROCK[(k + 1) % 3], t * (k % 2 ? 1.72 : 1.92), (total + 0.06) / 5 * 1.06, t * (k % 2 ? 1.92 : 1.72), x, (k + 0.5) * (total + 0.06) / 5, z); });
    const zf = z0 + d + tk / 2;
    /* Door: in the middle of a long house with a window on each side, or to one side of a short one */
    const wide = L >= 6, dx = wide ? 0 : -w / 4, dw = Math.min(0.95 * c, w * 0.3, 0.95), dh = Math.min(total - 0.72, 1.9);
    b.p("box", "#FFF8EA", dw + 0.24, dh + 0.12, 0.1, dx, (dh + 0.12) / 2, zf + 0.02).p("box", C.woodM, dw, dh, 0.14, dx, dh / 2, zf + 0.04);
    b.p("box", C.woodL, dw * 0.62, dh * 0.3, 0.16, dx, dh * 0.72, zf + 0.05).p("box", C.woodL, dw * 0.62, dh * 0.3, 0.16, dx, dh * 0.3, zf + 0.05);
    b.p("dot", "#FFC83D", 0.13, 0.13, 0.13, dx + dw * 0.36, dh * 0.5, zf + 0.14);
    /* Porch, step, and mat */
    b.p("box", C.stone, dw + 0.95, 0.16, 0.8, dx, 0.08, zf + 0.42).p("box", "#A8A195", dw + 0.5, 0.09, 0.36, dx, 0.045, zf + 0.95).p("box", C.teal, dw * 0.8, 0.04, 0.34, dx, 0.17, zf + 0.42);
    /* Awning on two wood brackets */
    b.p("box", C.terra, dw + 0.62, 0.09, 0.62, dx, dh + 0.3, zf + 0.27, 0, 0.36).p("box", C.terra2, dw + 0.66, 0.1, 0.1, dx, dh + 0.2, zf + 0.56);
    [-1, 1].forEach((sd) => b.seg(C.woodD, [dx + sd * (dw / 2 + 0.2), dh + 0.02, zf + 0.04], [dx + sd * (dw / 2 + 0.2), dh + 0.24, zf + 0.44], 0.07, "post"));
    /* Porch light, and the house number under it: 12 */
    const lx = dx + dw / 2 + 0.3, ly = Math.min(dh * 0.86, dh - 0.12);
    b.p("box", C.woodDD, 0.1, 0.1, 0.16, lx, ly + 0.14, zf + 0.06).p("ball", "#FFE08A", 0.17, 0.2, 0.17, lx, ly, zf + 0.15).p("box", C.woodDD, 0.2, 0.05, 0.2, lx, ly + 0.11, zf + 0.15);
    const ny = ly - 0.36, bar = (ax, ay, sw, sh2) => b.p("box", "#FFF8EA", sw, sh2, 0.03, lx + ax, ny + ay, zf + 0.06);
    b.p("box", "#4A3A2E", 0.3, 0.2, 0.06, lx, ny, zf + 0.02);
    bar(-0.07, 0, 0.028, 0.13); bar(0.05, 0.052, 0.085, 0.026); bar(0.05, 0, 0.085, 0.026); bar(0.05, -0.052, 0.085, 0.026); bar(0.08, 0.026, 0.026, 0.06); bar(0.02, -0.026, 0.026, 0.06);
    /* A window: teal frame, glass, curtains, shutters, and a flower box. side is 0 on the front, or -1 or 1 on an end wall. */
    const ww = Math.min(0.9 * c, w * 0.26, 0.95), wh = Math.min(0.8, band - 0.2 - base - 0.34), wy = band - 0.2 - wh / 2 - 0.06;
    const win = (x, z, side, shut) => {
      const box = (shape, col, sw, sh2, th, out, along, dy) => side ? b.p(shape, col, th, sh2, sw, x + out * side, wy + (dy || 0), z + (along || 0)) : b.p(shape, col, sw, sh2, th, x + (along || 0), wy + (dy || 0), z + out);
      box("box", C.teal, ww + 0.16, wh + 0.16, 0.1, 0.02); box("box", "#BFE1EE", ww, wh, 0.12, 0.03);
      [-1, 1].forEach((sd) => { box("box", "#F9DCCB", ww * 0.3, wh * 0.62, 0.12, 0.045, sd * ww * 0.35, wh * 0.19); box("box", "#F9DCCB", ww * 0.16, wh * 0.4, 0.12, 0.045, sd * ww * 0.42, -wh * 0.3); });
      box("box", "#FFF8EA", 0.06, wh, 0.14, 0.05); box("box", "#FFF8EA", ww, 0.06, 0.14, 0.05);
      if (shut) [-1, 1].forEach((sd) => { box("box", C.terra2, ww * 0.34, wh + 0.14, 0.08, 0.03, sd * (ww * 0.67 + 0.1)); box("box", C.terra, ww * 0.2, wh * 0.34, 0.1, 0.03, sd * (ww * 0.67 + 0.1), wh * 0.22); box("box", C.terra, ww * 0.2, wh * 0.34, 0.1, 0.03, sd * (ww * 0.67 + 0.1), -wh * 0.22); });
      /* Flower box */
      const fy = -wh / 2 - 0.15;
      box("box", C.woodM, ww + 0.22, 0.17, 0.22, 0.14, 0, fy); box("box", C.soil, ww + 0.1, 0.06, 0.14, 0.14, 0, fy + 0.07);
      for (let i = 0; i < 5; i++) { const u = (i - 2) * ww * 0.21; box("bit", C.leaf[i % 3], 0.2, 0.17, 0.2, 0.14, u, fy + 0.14); if (i % 2 === 0 || ww > 0.7) box("dot", BLOOM[i % 3], 0.1, 0.1, 0.1, 0.17, u + 0.03, fy + 0.22); }
    };
    const room = ww * 1.68 + 0.24;            // the width a window with shutters needs
    if (wide) { const fits = w * 0.3 - (lx + 0.2) > room / 2 && w * 0.2 - t * 1.1 > room / 2; win(-w * 0.3, zf, 0, fits); win(w * 0.3, zf, 0, fits); }
    else { const lo = lx + 0.2, hi = w / 2 - t * 1.1; win((lo + hi) / 2, zf, 0, hi - lo > room); }
    /* The end walls: two windows when the wall is long, with shutters when they fit */
    [[x0 - tk / 2, -1], [x0 + w + tk / 2, 1]].forEach(([x, side]) => { if (W >= 6) { win(x, -d / 4, side, d / 4 - t > room / 2); win(x, d / 4, side, d / 4 - t > room / 2); } else win(x, 0, side, true); });
    return b;
  }

  /* The "Sold" sign on the grass: a wood post with an arm, and a red board with the word on both sides */
  function soldParts(b) {
    const C = V.bic.C;
    b.p("post", C.woodD, 0.13, 1.5, 0.13, -0.5, 0.75, 0).p("box", C.woodD, 1.2, 0.1, 0.1, 0, 1.42, 0).p("bit", C.woodDD, 0.18, 0.14, 0.18, -0.5, 1.53, 0);
    b.p("box", "#FFF8EA", 0.98, 0.56, 0.06, 0.12, 1.02, 0).p("box", "#D8453A", 0.9, 0.48, 0.07, 0.12, 1.02, 0);
    [-0.2, 0.44].forEach((x) => b.p("box", C.steel2, 0.03, 0.14, 0.03, x, 1.33, 0));
    b.p("bit", C.leaf[0], 0.34, 0.2, 0.3, -0.5, 0.06, 0.06).p("dot", "#FFD34D", 0.1, 0.1, 0.1, -0.4, 0.14, 0.14);
    return b;
  }
  function soldSign(st) {
    const G = new T.Group();
    G.add(new T.Mesh(st.keep(soldParts(V.Builder()).geo()), st.mats.hard));
    /* The word, painted once. It shrinks to fit, so a longer word in another language still fits the board. */
    const cv = document.createElement("canvas");
    cv.width = 256; cv.height = 128;
    const g = cv.getContext("2d"), word = KIT.t("h_sold").toUpperCase();
    let px = 84;
    g.font = "900 " + px + "px " + (getComputedStyle(document.body).fontFamily || "sans-serif");
    const fit = 226 / Math.max(1, g.measureText(word).width);
    if (fit < 1) { px = Math.floor(px * fit); g.font = "900 " + px + "px " + (getComputedStyle(document.body).fontFamily || "sans-serif"); }
    g.fillStyle = "#FFFFFF"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(word, 128, 68);
    const tex = st.keep(new T.CanvasTexture(cv));
    if ("colorSpace" in tex) tex.colorSpace = T.SRGBColorSpace || tex.colorSpace;
    if (st.skin) tex.encoding = T.sRGBEncoding;   // the clay light works the colors out in another way (../shared/clay-kit.js)
    const face = new T.Mesh(st.keep(new T.PlaneGeometry(0.86, 0.43)), st.keep(new T.MeshBasicMaterial({ map: tex, transparent: true })));
    face.position.set(0.12, 1.02, 0.04);
    G.add(face);
    return G;
  }

  function end(st) {
    st.bicCheer = null;
    st.sh.stage.classList.remove("bic-cheer");
    st.view(CAM);
  }

  function start(st) {
    const H = st.bic && st.bic.house;
    if (!H) return;
    const cx = H.G.position.x, cz = H.G.position.z, front = cz + H.d / 2;
    /* Far enough back to see the whole house with the crew on both sides */
    const half = H.w / 2 + 4.7, dist = Math.max(15, half / (Math.tan(CAM.fov * Math.PI / 360) * (800 / 560)));
    /* Full height is a little taller than the crew, so the door fits a person */
    const total = Math.max(2.15, Math.min(2.7, 2.05 * H.c)), rise = total - H.hW;
    const look = [cx, total * 0.5, cz + H.d * 0.2];
    const to = { pos: [cx, look[1] + Math.sin(TILT) * dist, look[2] + Math.cos(TILT) * dist], look };
    const state = st.bicCheer = { t: 0, people: [] };
    const braces = H.G.children.find((x) => x.isInstancedMesh);   // the batch of braces on the walls
    if (braces && st.calm) braces.visible = false;
    const tall = new T.Mesh(st.keep(tallParts(V.Builder(), H, rise).geo()), st.mats.hard);
    tall.scale.y = st.calm ? 1 : 0.001;
    H.G.add(tall);
    /* The roof (js/scenes-bic.js) drops to the top of the low walls. Each frame, after it has been placed, lift it to the top of the growing walls. */
    const lift = (k) => { const R = H.roof && H.roof.R; if (!R) return; if (H.roof.t < 1) R.position.y += rise * k; else R.position.y = rise * k; };
    st.sh.stage.classList.add("bic-cheer");

    /* Jo at the front left corner, the engineer and the welder at the front right */
    const spots = [[cx - H.w / 2 - 1.15, front + 0.5, 0.25], [cx + H.w / 2 + 1.05, front + 0.3, -0.2], [cx + H.w / 2 + 2.3, front + 1.2, -0.38]];
    const shade = [];
    CREW.forEach((id, i) => {
      const entry = cast(id);
      if (!entry) return;
      let k;
      try { k = KIT.kkBuild(T, entry, st.mats.hard, "cheer", { fast: true }); } catch (e) { return; }
      k.traverse((x) => { x.frustumCulled = false; if (x.geometry) st.keep(x.geometry); if (x.material && x.material !== st.mats.hard) st.keep(x.material); });
      const body = new T.Group();
      body.add(k);
      body.position.set(spots[i][0], 0, spots[i][1]);
      body.rotation.y = spots[i][2];
      body.scale.setScalar(st.calm ? SIZE : 0.001);
      st.add(body);
      k.play("cheer", 9);
      state.people.push({ k, body, at: WAIT + 0.5 + i * 0.22, t: i * 0.37, shown: -1 });
      shade.push([spots[i][0], spots[i][1], 0.55]);
    });
    /* The "Sold" sign pops in on the grass, left of Jo, just before the crew */
    const sign = soldSign(st), sx = cx - H.w / 2 - 2.75, sz = front + 1.25;
    sign.position.set(sx, 0, sz); sign.rotation.y = 0.3; sign.scale.setScalar(st.calm ? 1 : 0.001);
    st.add(sign);
    shade.push([sx - 0.4, sz, 0.3]);
    /* Smoke from the chimney: five soft puffs that ride on the roof. They rise and fade by shrinking. */
    const puffs = [], ch = V.bic.chimney(H.w, H.d, H.hW, H.c), puffGeo = st.keep(V.Builder().p("puff", "#E6E2DA", 1, 1, 1, 0, 0, 0).geo());
    const smoke = (now) => puffs.forEach((m, i) => {
      const p = st.calm ? 0.12 + i * 0.17 : (now * 0.22 + i / puffs.length) % 1, k = (0.3 + p * 0.5) * Math.min(1, p * 8, (1 - p) * 3) * H.c;
      m.position.set(ch[0] + p * 0.45 + Math.sin(p * 5 + i * 2) * 0.07, ch[1] + 0.08 + p * 1.05, ch[2]);
      m.scale.setScalar(Math.max(0.001, k));
    });
    const puff = () => { const R = H.roof && H.roof.R; if (!R || puffs.length) return; for (let i = 0; i < 5; i++) { const m = new T.Mesh(puffGeo, st.mats.hard); m.userData.noCast = true; R.add(m); puffs.push(m); } };
    if (!st.skin) st.shadows(shade);

    if (st.calm) { st.view({ pos: to.pos, look: to.look, fov: CAM.fov, sky: SKY }); st.tick(() => { if (st.bicCheer === state) { lift(1); puff(); smoke(0); } }); return; }
    const n = KIT.kkClip("cheer").n;
    st.tick((dt) => {
      if (st.bicCheer !== state) return;
      state.t += dt;
      if (braces && braces.visible && state.t > HIDE) braces.visible = false;
      const g = smooth(Math.min(1, state.t / GROW));
      if (!state.grown) { tall.scale.y = Math.max(0.001, g); if (g >= 1) state.grown = true; }
      lift(g);
      if (state.t > WAIT) { puff(); smoke(state.t); }
      const sa = state.t - WAIT - 0.25;
      if (sa >= 0 && !state.signed) { sign.scale.setScalar(Math.max(0.05, pop(sa / 0.35))); if (sa >= 0.4) { state.signed = true; sign.scale.setScalar(1); } }
      const k = Math.max(0, Math.min(1, (state.t - WAIT) / GLIDE));
      if (k > 0 && !state.done) {
        const e = smooth(k);
        st.view({ pos: mix(CAM.pos, to.pos, e), look: mix(CAM.look, to.look, e), fov: CAM.fov, sky: sky(e) });
        if (k >= 1) state.done = true;
      }
      state.people.forEach((p) => {
        const age = state.t - p.at;
        if (age < 0) return;
        if (age < 0.4) p.body.scale.setScalar(SIZE * Math.max(0.05, pop(age / 0.35)));
        else if (!p.full) { p.full = true; p.body.scale.setScalar(SIZE); }
        /* About 16 poses a second is plenty for a cheer, and keeps the processor's share small */
        p.t += dt;
        const fr = Math.floor((p.t * 16) % n);
        if (fr !== p.shown) { p.shown = fr; p.k.play("cheer", fr); }
      });
    });
  }
})();
