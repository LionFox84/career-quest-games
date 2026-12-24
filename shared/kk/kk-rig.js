/* Builds one person from KayKit parts (lib/kaykit.js) and poses it with the baked clips.
   Every piece is named (the torso, each pack part, and what each added piece hangs from), so tools/model-check.js
   can say which piece is not touching the rest.
   A look picks a head, body, arms, and legs (they all share one skeleton, so parts from different
   characters fit together), then recolors skin, hair, and clothes by role.
   The role table below says what each color cell of each part is. */
(function () {
  const cache = {};
  const unpack = (b64, Type) => { const str = atob(b64), u = new Uint8Array(str.length); for (let i = 0; i < str.length; i++) u[i] = str.charCodeAt(i); return new Type(u.buffer); };
  const part = (name) => {
    if (!cache[name]) {
      const d = KIT.kkData.parts[name], k = d.span / 65535, p = unpack(d.p, Uint16Array), n = unpack(d.n, Int8Array), cnt = p.length / 3;
      const P = new Float32Array(cnt * 3), N = new Float32Array(cnt * 3);
      for (let a = 0; a < cnt * 3; a++) { P[a] = p[a] * k + d.min[a % 3]; N[a] = n[a] / 127; }
      cache[name] = { d, P, N, cnt, c: unpack(d.c, Uint8Array), s: unpack(d.s, Uint8Array), sh: unpack(d.sh, Uint8Array), j: unpack(d.j, Uint8Array), w: unpack(d.w, Uint8Array), i: unpack(d.i, Uint16Array), f: d.f ? unpack(d.f, Uint8Array) : null };
    }
    return cache[name];
  };
  /* A rounder copy of a part, for the clay look in pictures and close-ups: every triangle becomes four, and the new points
     are pushed out to follow the curve. */
  const rounder = (name) => {
    const id = "round/" + name; if (cache[id]) return cache[id];
    const q = part(name), key = (v) => [0, 1, 2].map((a) => Math.round(q.P[v * 3 + a] * 2000)).join(), sum = {}, wn = new Float32Array(q.cnt * 3);
    for (let v = 0; v < q.cnt; v++) { const s = sum[key(v)] || (sum[key(v)] = [0, 0, 0]); for (let a = 0; a < 3; a++) s[a] += q.N[v * 3 + a]; }
    for (let v = 0; v < q.cnt; v++) { const s = sum[key(v)], l = Math.hypot(s[0], s[1], s[2]) || 1; for (let a = 0; a < 3; a++) wn[v * 3 + a] = s[a] / l; }
    const L = { P: Array.from(q.P), N: Array.from(q.N), c: Array.from(q.c), s: Array.from(q.s), sh: Array.from(q.sh), j: Array.from(q.j), w: Array.from(q.w), f: q.f ? Array.from(q.f) : null }, I = [], mids = {};
    let cnt = q.cnt;
    const mid = (a, b) => {
      const k = a < b ? a + "," + b : b + "," + a; if (mids[k] !== undefined) return mids[k];
      const m = [0, 1, 2].map((i) => (q.P[a * 3 + i] + q.P[b * 3 + i]) / 2), out = [0, 0, 0], n = [0, 0, 0];
      [a, b].forEach((v) => { let d = 0; for (let i = 0; i < 3; i++) d += (m[i] - q.P[v * 3 + i]) * wn[v * 3 + i]; for (let i = 0; i < 3; i++) out[i] -= d * wn[v * 3 + i] / 2; });
      for (let i = 0; i < 3; i++) { L.P.push(m[i] + out[i] * 0.8); n[i] = q.N[a * 3 + i] + q.N[b * 3 + i]; }
      const l = Math.hypot(n[0], n[1], n[2]) || 1; n.forEach((x) => L.N.push(x / l));
      for (let i = 0; i < 3; i++) L.c.push((q.c[a * 3 + i] + q.c[b * 3 + i]) / 2);
      L.s.push(q.s[a]); L.sh.push((q.sh[a] + q.sh[b]) / 2); if (L.f) L.f.push(q.f[a] === q.f[b] ? q.f[a] : 0);
      const by = {}; [a, b].forEach((v) => { for (let i = 0; i < 4; i++) if (q.w[v * 4 + i]) by[q.j[v * 4 + i]] = (by[q.j[v * 4 + i]] || 0) + q.w[v * 4 + i] / 2; });
      const top = Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 4), tot = top.reduce((x, y) => x + y[1], 0);
      for (let i = 0; i < 4; i++) { L.j.push(top[i] ? +top[i][0] : 0); L.w.push(top[i] ? top[i][1] * 255 / tot : 0); }
      return (mids[k] = cnt++);
    };
    for (let i = 0; i < q.i.length; i += 3) { const a = q.i[i], b = q.i[i + 1], c = q.i[i + 2], x = mid(a, b), y = mid(b, c), z = mid(c, a); I.push(a, x, z, x, b, y, z, y, c, x, y, z); }
    return (cache[id] = { d: q.d, cnt, P: new Float32Array(L.P), N: new Float32Array(L.N), c: L.c, s: L.s, sh: L.sh, j: L.j, w: L.w, f: L.f, i: new Uint16Array(I) });
  };
  const clip = (name) => { const id = "clip/" + name; if (!cache[id]) { const c = KIT.kkData.clips[name]; cache[id] = { n: c.n, fps: c.fps, loop: c.loop, m: unpack(c.m, Float32Array) }; } return cache[id]; };
  KIT.kkClips = () => Object.keys(KIT.kkData.clips);
  KIT.kkClip = clip;

  /* What each color cell is, per part family. Cells not listed keep the pack's own color. */
  const R = KIT.kkRoles = {
    head: { 0: "skin", 1: "hair" },
    Barbarian_Head: { 0: "skin", 1: "hair" },
    RogueHooded_Head: { 0: "skin", 1: "hair", 9: "top2" },
    Mage_Body: { 8: "top", 15: "topdark", 5: "belt", 18: "accent", 3: "trim", 4: "hem", 16: "trim" }, Mage_Arm: { 8: "top", 4: "cuff", 23: "skin" },
    Ranger_Body: { 5: "top", 6: "top", 8: "top2", 7: "belt", 3: "metal", 15: "belt" }, Ranger_Arm: { 6: "top", 0: "skin", 23: "cuff", 7: "cuff", 9: "cuff", 3: "cuff" },
    Rogue_Body: { 8: "top", 9: "top2", 5: "top2", 6: "belt", 3: "metal", 15: "belt" }, Rogue_Arm: { 8: "top", 9: "top", 0: "skin", 5: "cuff", 23: "cuff", 3: "cuff" },
    RogueHooded_Body: { 8: "top", 9: "top2", 5: "top2", 6: "belt", 3: "metal" },
    Knight_Body: { 3: "top", 7: "top", 10: "top", 6: "belt", 8: "accent", 9: "accent", 15: "topdark" }, Knight_Arm: { 3: "top", 7: "top", 6: "cuff", 4: "cuff" },
    Barbarian_Body: { 0: "skin", 25: "skin" }, Barbarian_Arm: { 0: "skin", 6: "cuff", 13: "cuff" },
    Leg: { 19: "pants", 15: "pants" }, Knight_Leg: { 3: "pants", 7: "pants", 6: "shoes", 15: "shoes" }, Barbarian_Leg: { 19: "pants", 15: "shoes", 14: "shoes" }
  };
  const rolesFor = (name) => {
    if (R[name]) return R[name];
    const fam = name.replace(/(Left|Right)$/, "").replace("RogueHooded_Arm", "Rogue_Arm");
    if (R[fam]) return R[fam];
    if (/_Head$/.test(name)) return R.head;
    if (/_Leg/.test(name)) return R.Leg;
    return {};
  };

  /* ---------- A plain torso made in code ----------
     The pack's bodies are fantasy tunics with belts, buckles, pouches, and ragged hems. Careers use this instead:
     a smooth clay body with clean color bands (top, pants, an optional belt and stripe) and a straight hem.
     t: { hem, coat, belt, stripe: [y0, y1, color], grow }
       hem    height where the top ends and the pants begin (0.6 is tucked in at the waist, 0.5 is an untucked top)
       coat   true for a long coat: the top flares out past the hips down to hem
       grow   how far the top stands out from the body, so its hem shows as an edge */
  const PROFILE = [[0.4, 0.3, 0.26], [0.46, 0.37, 0.31], [0.56, 0.4, 0.33], [0.68, 0.39, 0.33], [0.82, 0.36, 0.31], [0.96, 0.335, 0.3], [1.08, 0.31, 0.28], [1.18, 0.28, 0.24], [1.25, 0.21, 0.18], [1.3, 0.12, 0.11]];
  const profileAt = (y) => {
    if (y <= PROFILE[0][0]) return [PROFILE[0][1], PROFILE[0][2]];
    for (let k = 1; k < PROFILE.length; k++) if (y <= PROFILE[k][0]) { const a = PROFILE[k - 1], b = PROFILE[k], f = (y - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
    const l = PROFILE[PROFILE.length - 1]; return [l[1], l[2]];
  };
  /* Half-widths of the torso at a height, and the front (or back) surface there. Used to place badges, buttons, and stripes. */
  KIT.kkTorsoAt = (y, t) => {
    t = t || {}; const g = y >= (t.hem == null ? 0.6 : t.hem) ? (t.grow || 0) : 0;
    if (t.coat && y < 0.5) { const f = 0.5 - y, a = profileAt(0.5); return [a[0] + g + f * 0.22, a[1] + g + f * 0.22]; }
    const a = profileAt(y); return [a[0] + g, a[1] + g];
  };
  KIT.kkTorsoZ = (y, x, t, back) => { const [rx, rz] = KIT.kkTorsoAt(y, t); return (back ? -1 : 1) * rz * Math.sqrt(Math.max(0, 1 - (x * x) / (rx * rx))); };
  /* How much each height of the torso follows the hips, spine, and chest */
  /* The skirt of a long coat also follows the thighs, more toward its hem and its sides, so it swings with a walk instead of letting the legs pass through it. */
  const weigher = (joints, coat) => { const jH = joints.indexOf("hips"), jS = joints.indexOf("spine"), jC = joints.indexOf("chest"), jL = joints.indexOf("upperleg.l"), jR = joints.indexOf("upperleg.r"); return (y, x) => {
    if (coat && y < 0.5) { const f = Math.round(255 * 0.75 * Math.min(1, (0.5 - y) / 0.2) * Math.min(1, Math.abs(x || 0) / 0.14)); return [jH, 255 - f, x > 0 ? jL : jR, f]; }
    if (y <= 0.5) return [jH, 255, jS, 0]; if (y < 0.75) { const f = Math.round(((y - 0.5) / 0.25) * 255); return [jH, 255 - f, jS, f]; } if (y < 1.0) { const f = Math.round(((y - 0.75) / 0.25) * 255); return [jS, 255 - f, jC, f]; } return [jC, 255, jS, 0]; }; };
  function torso(T, t, colors, joints) {
    const SEG = 22, hem = t.hem == null ? 0.6 : t.hem, bottom = t.coat ? Math.min(hem, 0.4) : 0.4, col = new T.Color();
    const ys = new Set(PROFILE.map((p) => p[0]).filter((y) => y >= bottom)); ys.add(bottom); ys.add(Math.max(hem, bottom)); ys.add(0.5);
    if (t.belt) { ys.add(hem); ys.add(hem + 0.06); }
    if (t.stripe) { ys.add(t.stripe[0]); ys.add(t.stripe[1]); }
    const Y = [...ys].filter((y) => y >= bottom - 1e-6).sort((a, b) => a - b);
    const P = [], N = [], C = [], W = [], J = [], I = [];
    const weigh = weigher(joints, t.coat);
    const vert = (x, y, z, nx, ny, nz, c, sh) => { const w = weigh(y, x); P.push(x, y, z); N.push(nx, ny, nz); C.push(Math.min(1, c.r * sh), Math.min(1, c.g * sh), Math.min(1, c.b * sh)); W.push(w[1], w[3], 0, 0); J.push(w[0], w[2], 0, 0); return P.length / 3 - 1; };
    const colorOf = (ym) => {
      if (t.stripe && ym > t.stripe[0] && ym < t.stripe[1]) return t.stripe[2];
      if (t.belt && ym > hem && ym < hem + 0.06) return t.belt;
      return ym < hem ? colors.pants : colors.top;
    };
    const ring = (y, grow, c, sh, ny) => {
      const ids = [], tt = Object.assign({}, t, { grow });
      const [rx, rz] = KIT.kkTorsoAt(Math.max(y, hem + 1e-4) === y ? y : y, { coat: t.coat, hem: -1, grow });
      for (let k = 0; k <= SEG; k++) { const a = (k / SEG) * Math.PI * 2, cx = Math.sin(a), cz = Math.cos(a); let nx = cx / rx, nz = cz / rz; const l = Math.hypot(nx, ny || 0, nz); ids.push(vert(cx * rx, y, cz * rz, nx / l, (ny || 0) / l, nz / l, c, sh)); }
      return ids;
    };
    const strip = (a, b) => { for (let k = 0; k < SEG; k++) I.push(a[k], a[k + 1], b[k], a[k + 1], b[k + 1], b[k]); };
    let prevGrow = null, prevY = null;
    for (let k = 0; k < Y.length - 1; k++) {
      const y0 = Y[k], y1 = Y[k + 1], ym = (y0 + y1) / 2, isTop = ym >= hem, grow = isTop ? (t.grow || 0) : 0;
      col.set(colorOf(ym));
      const lo = ring(y0, grow, col, 0.93 + 0.1 * (y0 - 0.4), 0), hi = ring(y1, grow, col, 0.93 + 0.1 * (y1 - 0.4), y1 > 1.2 ? 0.8 : 0);
      strip(lo, hi);
      /* Where the top stands out past the pants, close the gap under its hem */
      if (prevGrow !== null && grow > prevGrow) { col.set(colors.top).multiplyScalar(0.8); const outer = ring(y0, grow, col, 1, -3), inner = ring(y0, prevGrow, col, 1, -3); strip(inner, outer); }
      prevGrow = grow; prevY = y1;
    }
    /* Underside */
    col.set(t.coat ? colors.pants : colorOf(bottom + 0.01)).multiplyScalar(t.coat ? 0.7 : 0.9);
    const capY = t.coat ? bottom + 0.03 : bottom, rim = ring(capY, t.coat ? (t.grow || 0) - 0.01 : 0, col, 1, -3), mid = vert(0, capY - (t.coat ? 0 : 0.04), 0, 0, -1, 0, col, 1);
    for (let k = 0; k < SEG; k++) I.push(mid, rim[k + 1], rim[k]);
    /* Shoulder cap */
    col.set(colors.top); const topRing = ring(1.3, t.grow || 0, col, 1.02, 3), tip = vert(0, 1.31, 0, 0, 1, 0, col, 1.02);
    for (let k = 0; k < SEG; k++) I.push(tip, topRing[k], topRing[k + 1]);
    return { cnt: P.length / 3, P: new Float32Array(P), N: new Float32Array(N), C: new Float32Array(C), w: new Uint8Array(W), j: new Uint8Array(J), i: new Uint16Array(I) };
  }

  /* o: { parts: [part names], colors: { skin, hair, top, ... }, split: { pantsFrom } } */
  KIT.kkPerson = function (T, o, mat) {
    const g = new T.Group(), col = new T.Color(), items = [], colors = o.colors || {};
    if (o.torso) {
      const q = torso(T, o.torso, colors, KIT.kkData.joints), geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.BufferAttribute(new Float32Array(q.P), 3)); geo.setAttribute("normal", new T.BufferAttribute(new Float32Array(q.N), 3)); geo.setAttribute("color", new T.BufferAttribute(q.C, 3));
      geo.setIndex(new T.BufferAttribute(q.i, 1));
      const m = new T.Mesh(geo, mat); m.name = "torso"; m.frustumCulled = false; g.add(m); items.push({ q, geo, P: q.P, N: q.N });
    }
    (o.parts || []).forEach((name) => {
      if (o.torso && /_Body$/.test(name)) return;
      const q = o.round ? rounder(name) : part(name), roles = Object.assign({}, rolesFor(name), (o.roles || {})[name] || {});
      const C = new Float32Array(q.cnt * 3), isArm = /_Arm/.test(name), isBody = /_Body$/.test(name), isKnightArm = /Knight_Arm/.test(name);
      /* Under a hat, the top of the head and hair is drawn in a little so nothing pokes through */
      let P = q.P, faceN = null;
      const own = () => { if (P === q.P) P = new Float32Array(q.P); };
      /* A friendlier face. The pack's eyebrows slant down toward the nose, which reads as stern.
         Each brow is turned so its inner end sits higher, lifted a little, and made a bit slimmer. */
      /* The clay face (kk-gear.js) brings its own eyes and eyebrows, so the pack's are folded away inside the head */
      if (o.clayFace && /_Head$/.test(name)) {
        own();
        for (let v = 0; v < q.cnt; v++) { const a = v * 3, x = Math.abs(P[a]), y = P[a + 1]; if ((q.f && q.f[v]) || (!roles[q.d.cells[q.s[v]]] && x > 0.09 && x < 0.31 && y > 1.5 && y < 1.73 && P[a + 2] > 0.3)) { P[a] = Math.sign(P[a]) * 0.15; P[a + 1] = 1.65; P[a + 2] = 0.1; } }
        /* The pack's heads have a crease where the mouth is. Smooth it over, since the mouth is made separately. A beard or mustache is left alone. */
        const HN = faceN = new Float32Array(q.N);
        for (let v = 0; v < q.cnt; v++) { const a = v * 3, x = P[a], y = P[a + 1]; if (!/^(Ranger|Barbarian)/.test(name) && Math.abs(x) < 0.16 && y > 1.37 && y < 1.452 && P[a + 2] > 0.38) { P[a + 2] = 0.445 - x * x * 1.6 - (1.45 - y) * 0.06; const l = Math.hypot(x * 1.9, -0.3, 1); HN[a] = x * 1.9 / l; HN[a + 1] = -0.3 / l; HN[a + 2] = 1 / l; } }
      } else if (q.f && o.face !== false) {
        own();
        [1, 2].forEach((tag) => {
          let n = 0, cx = 0, cy = 0, sxx = 0, sxy = 0;
          for (let v = 0; v < q.cnt; v++) if (q.f[v] === tag) { n++; cx += P[v * 3]; cy += P[v * 3 + 1]; }
          if (!n) return; cx /= n; cy /= n;
          for (let v = 0; v < q.cnt; v++) if (q.f[v] === tag) { const dx = P[v * 3] - cx, dy = P[v * 3 + 1] - cy; sxx += dx * dx; sxy += dx * dy; }
          const cur = Math.atan(sxy / (sxx || 1)), want = (cx > 0 ? -1 : 1) * (o.brow == null ? 0.2 : o.brow), d = want - cur, co = Math.cos(d), si = Math.sin(d), cw = Math.cos(want), sw = Math.sin(want);
          for (let v = 0; v < q.cnt; v++) if (q.f[v] === tag) {
            const a = v * 3, dx = P[a] - cx, dy = P[a + 1] - cy;
            let x = dx * co - dy * si, y = dx * si + dy * co;
            /* slimmer across its width */
            const along = x * cw + y * sw, across = (-x * sw + y * cw) * 0.72;
            x = along * cw - across * sw; y = along * sw + across * cw;
            P[a] = cx + x; P[a + 1] = cy + y + 0.045;
          }
        });
      }
      /* Plain arms. o.arms is "short" (short sleeve, bare forearm) or "long" (sleeve to the wrist with a soft cuff). */
      let N = faceN || q.N;
      if (o.arms && isArm) {
        own(); N = new Float32Array(q.N);
        const AY = 1.107, end = o.sleeveEnd || 0.5;
        for (let v = 0; v < q.cnt; v++) {
          const a = v * 3, ax = Math.abs(P[a]), dy = P[a + 1] - AY, dz = P[a + 2], r = Math.hypot(dy, dz) || 1e-6; let k = 1, drop = 0;
          if (o.arms === "short") {
            if (ax <= end && ax > 0.2) k = 1.14;
            else if (ax > end && ax < 0.81) {
              /* The bare forearm: the pack's flared cuff is folded flat into one smooth tube that widens a little into the hand */
              const f = Math.min(1, Math.max(0, (ax - 0.6) / 0.18)), e = f * f * (3 - 2 * f), want = 0.1 + 0.021 * e;
              /* The hand sits a touch lower than the arm's center line, so the wrist drifts down to meet it without a lip */
              k = want / r; drop = -0.011 * e; N[a] = 0; N[a + 1] = dy / r; N[a + 2] = dz / r;
              /* Bring the first ring of the forearm up under the sleeve so the sleeve ends in a clean edge, not a long fade */
              if (ax < 0.58) P[a] = Math.sign(P[a]) * (end + 0.016);
            }
          } else if (ax > 0.6 && ax < 0.8) k = Math.min(r, 0.132) / r;
          P[a + 1] = AY + dy * k + drop; P[a + 2] = dz * k;
        }
      }
      /* Plain legs. The pack's boot has a wide folded cuff and the trouser stops above it. Here the trouser leg runs straight down
         to a low shoe (o.legs "shoe"), or to a plain work boot with a round shaft (o.legs "boot"). */
      if (o.legs && /_Leg/.test(name)) {
        own(); N = new Float32Array(q.N);
        const LX = 0.1709, top = o.legs === "boot" ? 0.3 : 0;
        for (let v = 0; v < q.cnt; v++) {
          const a = v * 3, y = P[a + 1]; if (y < 0.155 || y > 0.315) continue;
          const sx = Math.sign(P[a]) * LX, dx = P[a] - sx, dz = P[a + 2], r = Math.hypot(dx, dz) || 1e-6, want = y < top ? 0.126 : 0.106;
          P[a] = sx + (dx / r) * want; P[a + 2] = (dz / r) * want; N[a] = dx / r; N[a + 1] = 0; N[a + 2] = dz / r;
        }
      }
      if (o.tuck && /_Head$/.test(name)) {
        own();
        let maxY = 0; for (let v = 0; v < q.cnt; v++) maxY = Math.max(maxY, P[v * 3 + 1]);
        const y0 = o.tuck.y, ky = Math.min(1, (o.tuck.top - y0) / Math.max(0.01, maxY - y0)), k = o.tuck.k || 0.84;
        for (let v = 0; v < q.cnt; v++) {
          const a = v * 3, y = P[a + 1]; if (y <= y0) continue;
          const sc = 1 - (1 - k) * Math.min(1, (y - y0) / 0.1);
          P[a] *= sc; P[a + 2] *= sc; P[a + 1] = y0 + (y - y0) * ky;
        }
      }
      for (let v = 0; v < q.cnt; v++) {
        const a = v * 3; let role = roles[q.d.cells[q.s[v]]];
        /* Legs are one color cell from hip to toe, so boots and pants are split by height */
        if (role === "pants" && q.P[a + 1] < (o.bootTop == null ? 0.33 : o.bootTop)) role = "shoes";
        /* A shirt tucked in: the part of the tunic below the belt takes the pants color */
        if (isBody && o.waistY && q.P[a + 1] < o.waistY && (role === "top" || role === "topdark" || role === "trim")) role = "pants";
        if (isArm) {
          const ax = Math.abs(q.P[a]);
          /* Knight arms are one sleeve from shoulder to fingertip, so the glove is split off by distance along the arm */
          if (role === "top" && isKnightArm && ax > 0.72) role = "hands";
          /* Shoulder pads and upper-arm straps count as sleeve. Only the forearm wraps are cuffs. */
          if (role === "cuff" && ax < (o.sleeveTo == null ? 0.5 : o.sleeveTo)) role = "top";
          if (o.arms === "short" && (role === "top" || role === "cuff") && ax > (o.sleeveEnd || 0.5)) role = "skin";
          if (o.arms === "long" && role === "cuff" && colors.hands) role = "hands";
          if (role === "skin" && colors.hands && ax > 0.68) role = "hands";
          if (role === "top" && colors.sleeve) role = "sleeve";
        }
        const tint = role && colors[role];
        if (tint) { col.set(tint); let s = q.sh[v] / 128; if (o.clayFace) { if (isArm) s = Math.min(1, s); else if (role === "hair") s = Math.min(1.14, Math.max(0.84, s)); } if (isArm && o.arms === "short" && role === "skin") { const ax = Math.abs(q.P[a]); if (ax > (o.sleeveEnd || 0.5) && ax < 0.81) s = 1; } C[a] = Math.min(1, col.r * s); C[a + 1] = Math.min(1, col.g * s); C[a + 2] = Math.min(1, col.b * s); }
        else { C[a] = q.c[a] / 255; C[a + 1] = q.c[a + 1] / 255; C[a + 2] = q.c[a + 2] / 255; }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute("normal", new T.BufferAttribute(new Float32Array(N), 3)); geo.setAttribute("color", new T.BufferAttribute(C, 3));
      geo.setIndex(new T.BufferAttribute(q.i, 1));
      const m = new T.Mesh(geo, mat); m.name = name; m.frustumCulled = false; g.add(m); items.push({ q, geo, P, N });
      if (/_Head$/.test(name)) g.headP = P;   // the head in the T-pose, so wavy hair (kk-gear.js) can lie on it
    });
    const joints = KIT.kkData.joints, rigid = [];
    /* Fix something made in code (a hat, a tool) to one joint. Build it where it sits in the T-pose. */
    g.attach = (inner, joint) => { const obj = new T.Group(); obj.name = "on " + joint; obj.add(inner); obj.matrixAutoUpdate = false; g.add(obj); rigid.push({ obj, j: joints.indexOf(joint) }); return obj; };
    /* Carry something in a hand but keep it level, like a real person would: it follows the hand's position, not its twist.
       Build it upright around its own center. off is where that center sits relative to the hand. */
    const level = [];
    g.carry = (inner, joint, off) => { const obj = new T.Group(); obj.name = "carried at " + joint; obj.add(inner); g.add(obj); level.push({ obj, joint, off }); return obj; };
    /* Wear something on the torso (a pocket, a collar, an apron). It bends with the body the same way the torso does. Build it on the T-pose.
       For something stiff, such as a badge, give the height of its middle: it then follows the shirt there and keeps its shape. */
    g.wear = (geo, stiffAt) => {
      const P = new Float32Array(geo.attributes.position.array), N = new Float32Array(geo.attributes.normal.array), cnt = P.length / 3, w = new Uint8Array(cnt * 4), j = new Uint8Array(cnt * 4), weigh = weigher(joints, o.torso && o.torso.coat);
      for (let v = 0; v < cnt; v++) { const ww = weigh(stiffAt == null ? P[v * 3 + 1] : stiffAt, P[v * 3]); j[v * 4] = ww[0]; w[v * 4] = ww[1]; j[v * 4 + 1] = ww[2]; w[v * 4 + 1] = ww[3]; }
      const m = new T.Mesh(geo, mat); m.name = "clothes details"; m.frustumCulled = false; g.add(m); items.push({ q: { cnt, w, j }, geo, P, N }); return m;
    };
    const M = new Float32Array(joints.length * 12);
    /* Where a joint is in the current pose */
    g.jpos = (joint) => { const b = joints.indexOf(joint) * 12, p = KIT.kkData.bind[joint]; return new T.Vector3(M[b] * p[0] + M[b + 1] * p[1] + M[b + 2] * p[2] + M[b + 3], M[b + 4] * p[0] + M[b + 5] * p[1] + M[b + 6] * p[2] + M[b + 7], M[b + 8] * p[0] + M[b + 9] * p[1] + M[b + 10] * p[2] + M[b + 11]); };
    /* Turn a limb a little on top of whatever clip is playing, such as arms pushing wheelchair wheels.
       g.bend("upperarm.l", ["upperarm.l", "lowerarm.l", ...]) returns { rx, rz }: set the angles, then call pose again. */
    const bends = [];
    g.bend = (pivot, names) => { const bd = { pivot, ids: names.map((n) => joints.indexOf(n)), rx: 0, rz: 0 }; bends.push(bd); return bd; };
    /* Keep some joints as they are in another clip while the rest of the body plays the current one, such as a hand
       that stays on a cane while the legs walk. g.hold(["upperarm.l", ...], "idle") returns { on }: set on, then pose again. */
    const holds = [];
    g.hold = (names, from, frame) => { const hd = { ids: names.map((n) => joints.indexOf(n)), from, frame: frame || 0, on: false }; holds.push(hd); return hd; };
    /* Copy some joints from a clip, measured from a parent joint, onto the pose being shown. Two uses: someone seated in a
       wheelchair plays a clip's arms and head on their seated body, and someone with a crutch does a clip's hand work with
       the free hand (mirror swaps left and right). g.graft(["upperarm.l", ...], "chest", { src, mirror }) returns
       { on, from, frame }: set on, and from and frame to take the joints from another clip, then pose again. */
    const grafts = [], gm = new Float32Array(joints.length * 12);
    g.graft = (names, parent, opt) => { opt = opt || {}; const gr = { ids: names.map((n) => joints.indexOf(n)), src: (opt.src || names).map((n) => joints.indexOf(n)), parent: joints.indexOf(parent), mirror: !!opt.mirror, from: null, frame: 0, on: false }; grafts.push(gr); return gr; };
    const sample = (name, t, out) => {
      const c = clip(name), n = c.n, sz = joints.length * 12; let f = t || 0;
      if (c.loop) f = ((f % n) + n) % n; else f = Math.max(0, Math.min(n - 1, f));
      const f0 = Math.floor(f), f1 = c.loop ? (f0 + 1) % n : Math.min(n - 1, f0 + 1), a = f - f0;
      for (let k = 0; k < sz; k++) out[k] = c.m[f0 * sz + k] * (1 - a) + c.m[f1 * sz + k] * a;
    };
    /* Rows of a 3 by 4 matrix A (at a) times B (at b), and the inverse of one */
    const mul = (A, a, B, b) => { const o = new Array(12); for (let r = 0; r < 3; r++) { for (let c = 0; c < 4; c++) o[r * 4 + c] = A[a + r * 4] * B[b + c] + A[a + r * 4 + 1] * B[b + 4 + c] + A[a + r * 4 + 2] * B[b + 8 + c]; o[r * 4 + 3] += A[a + r * 4 + 3]; } return o; };
    const inverse = (A, a) => {
      const m = (r, c) => A[a + r * 4 + c], c00 = m(1, 1) * m(2, 2) - m(1, 2) * m(2, 1), c01 = m(1, 2) * m(2, 0) - m(1, 0) * m(2, 2), c02 = m(1, 0) * m(2, 1) - m(1, 1) * m(2, 0), d = 1 / (m(0, 0) * c00 + m(0, 1) * c01 + m(0, 2) * c02);
      const o = [c00 * d, (m(0, 2) * m(2, 1) - m(0, 1) * m(2, 2)) * d, (m(0, 1) * m(1, 2) - m(0, 2) * m(1, 1)) * d, 0, c01 * d, (m(0, 0) * m(2, 2) - m(0, 2) * m(2, 0)) * d, (m(0, 2) * m(1, 0) - m(0, 0) * m(1, 2)) * d, 0, c02 * d, (m(0, 1) * m(2, 0) - m(0, 0) * m(2, 1)) * d, (m(0, 0) * m(1, 1) - m(0, 1) * m(1, 0)) * d, 0];
      for (let r = 0; r < 3; r++) o[r * 4 + 3] = -(o[r * 4] * m(0, 3) + o[r * 4 + 1] * m(1, 3) + o[r * 4 + 2] * m(2, 3));
      return o;
    };
    const FLIP = [1, -1, -1, -1, -1, 1, 1, 1, -1, 1, 1, 1];
    g.pose = (name, t) => {
      /* t is a frame number and may fall between two frames, which are then blended */
      const c = clip(name), n = c.n, sz = joints.length * 12;
      let f = t || 0;
      if (c.loop) f = ((f % n) + n) % n; else f = Math.max(0, Math.min(n - 1, f));
      const f0 = Math.floor(f), f1 = c.loop ? (f0 + 1) % n : Math.min(n - 1, f0 + 1), a = f - f0;
      for (let k = 0; k < sz; k++) M[k] = c.m[f0 * sz + k] * (1 - a) + c.m[f1 * sz + k] * a;
      holds.forEach((hd) => { if (!hd.on) return; const hc = clip(hd.from), at = hd.frame * sz; hd.ids.forEach((j) => { for (let k = j * 12; k < j * 12 + 12; k++) M[k] = hc.m[at + k]; }); });
      grafts.forEach((gr) => {
        if (!gr.on) return;
        sample(gr.from || name, gr.from ? gr.frame : t, gm);
        const inv = inverse(gm, gr.parent * 12), made = gr.ids.map((j, i) => { const d = mul(inv, 0, gm, gr.src[i] * 12); if (gr.mirror) for (let k = 0; k < 12; k++) d[k] *= FLIP[k]; return mul(M, gr.parent * 12, d, 0); });
        gr.ids.forEach((j, i) => { for (let k = 0; k < 12; k++) M[j * 12 + k] = made[i][k]; });
      });
      /* lift: raise the whole person, for someone seated on something taller than the pack's chair */
      if (o.lift) for (let k = 7; k < sz; k += 12) M[k] += o.lift;
      /* Extra turns on top of the clip (see g.bend) */
      bends.forEach((bd) => {
        if (!bd.rx && !bd.rz) return;
        const p = g.jpos(bd.pivot), cx = Math.cos(bd.rx), sx = Math.sin(bd.rx), cz = Math.cos(bd.rz), sn = Math.sin(bd.rz);
        /* R = Rz * Rx */
        const r = [cz, -sn * cx, sn * sx, sn, cz * cx, -cz * sx, 0, sx, cx];
        bd.ids.forEach((j) => {
          const b = j * 12, m = M.slice(b, b + 12); m[3] -= p.x; m[7] -= p.y; m[11] -= p.z;
          for (let row = 0; row < 3; row++) for (let c = 0; c < 4; c++) M[b + row * 4 + c] = r[row * 3] * m[c] + r[row * 3 + 1] * m[4 + c] + r[row * 3 + 2] * m[8 + c];
          M[b + 3] += p.x; M[b + 7] += p.y; M[b + 11] += p.z;
        });
      });
      items.forEach(({ q, geo, P: S, N: SN }) => {
        const P = geo.attributes.position.array, N = geo.attributes.normal.array;
        for (let v = 0; v < q.cnt; v++) {
          const a = v * 3, x = S[a], y = S[a + 1], z = S[a + 2], nx = SN[a], ny = SN[a + 1], nz = SN[a + 2];
          let px = 0, py = 0, pz = 0, ox = 0, oy = 0, oz = 0;
          for (let k = 0; k < 4; k++) {
            const w = q.w[v * 4 + k] / 255; if (!w) continue;
            const b = q.j[v * 4 + k] * 12;
            px += w * (M[b] * x + M[b + 1] * y + M[b + 2] * z + M[b + 3]); py += w * (M[b + 4] * x + M[b + 5] * y + M[b + 6] * z + M[b + 7]); pz += w * (M[b + 8] * x + M[b + 9] * y + M[b + 10] * z + M[b + 11]);
            ox += w * (M[b] * nx + M[b + 1] * ny + M[b + 2] * nz); oy += w * (M[b + 4] * nx + M[b + 5] * ny + M[b + 6] * nz); oz += w * (M[b + 8] * nx + M[b + 9] * ny + M[b + 10] * nz);
          }
          const l = Math.hypot(ox, oy, oz) || 1;
          P[a] = px; P[a + 1] = py; P[a + 2] = pz; N[a] = ox / l; N[a + 1] = oy / l; N[a + 2] = oz / l;
        }
        geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true; if (!o.fast) { geo.computeBoundingBox(); geo.computeBoundingSphere(); }
      });
      rigid.forEach(({ obj, j }) => { const b = j * 12; obj.matrix.set(M[b], M[b + 1], M[b + 2], M[b + 3], M[b + 4], M[b + 5], M[b + 6], M[b + 7], M[b + 8], M[b + 9], M[b + 10], M[b + 11], 0, 0, 0, 1); obj.matrixWorldNeedsUpdate = true; });
      level.forEach(({ obj, joint, off }) => { const p = g.jpos(joint); obj.position.set(p.x + off[0], p.y + off[1], p.z + off[2]); });
      g.updateMatrixWorld(true);
    };
    return g;
  };
  /* Shorthand: head, body, arms, and legs by character name */
  KIT.kkParts = (head, body, arms, legs, more) => [head + "_Head", body + "_Body", arms + "_ArmLeft", arms + "_ArmRight", legs + "_LegLeft", legs + "_LegRight"].concat(more || []);
})();
