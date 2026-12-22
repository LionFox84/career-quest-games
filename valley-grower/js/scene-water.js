/* Summer round 2, the water's trip, built with the clay kit (clay-kit.js): one piece of land that really runs downhill.
   Snow on the Sierra Nevada melts into a river, the river fills the lake behind the dam, the dam feeds a canal, and the
   canal waters the farm.
   Chris approved this look, with its real shadow, on 2026-12-22 (docs/DECISIONS.md). V.waterPieces holds the models the
   reference viewer shows one at a time. */
(function () {
  const { s } = KIT, V = KIT.vg3d;
  if (!V || !V.swap || !V.clay) return;
  const T = window.THREE, K = V.clay, { smooth } = V.util, { clamp, mix, step, noise, fbm, rgb, blend, times } = K, TAU = Math.PI * 2;

  /* ---------- The lay of the land. Every height comes from land.at(x, z), so things can be set down on it. ---------- */
  const DAM = { x: 0.62, z: 0.42, ax: 0.835, az: 0.55, half: 1.78, bow: 0.34, crest: 1.72 }, LEVEL = 1.34, GAP = 0.315, LAKE = { s: 0.95, a: 1.8, n: 1.5, bed: 0.5 };
  /* across: how far along the dam's line. up: how far upstream of it. */
  const across = (x, z) => (x - DAM.x) * DAM.ax + (z - DAM.z) * DAM.az, up = (x, z) => (x - DAM.x) * DAM.az - (z - DAM.z) * DAM.ax;
  const FIELD = { x0: -5.42, x1: -2.42, z0: 1.9, z1: 4.16 }, HOUSE = { x: 2.8, z: 3.3, ry: -0.42, k: 0.92 }, MILL = { x: -4.55, z: -0.35 };
  /* The peaks: x, z, height above the high ground, and width */
  const PEAKS = [[6.35, -2.25, 2.2, 2.45], [3.1, -4.7, 1.95, 2.3], [8.5, -3.5, 2.7, 2.8], [0.7, -5.7, 1.45, 2.1], [11.2, -1.9, 2.1, 2.5], [-1.9, -7.2, 1.3, 2.2], [4.7, -2.75, 1.0, 1.25], [8.1, -0.9, 0.9, 1.4], [6.2, -7.4, 3.3, 3.2], [2.4, -8.8, 2.7, 3], [10.6, -7.2, 3.4, 3.4], [-4.6, -10.5, 1.8, 3], [-9, -12, 2.1, 3.4], [14.5, -5, 3, 3.4], [-1, -12, 3, 3.6], [6, -13, 4, 4], [14, -12, 4, 4.4], [-14, -14, 3, 4.5], [-6, -17, 3.6, 5], [2, -19, 4.4, 5], [11, -20, 5, 6], [20, -11, 4, 5], [22, -20, 6, 7], [-20, -20, 4.6, 7], [-12, -26, 6, 8], [0, -29, 6.5, 8], [14, -31, 7, 9], [-28, -30, 7, 10], [30, -31, 8, 10]];
  function wild(x, z) {
    const sUp = up(x, z), t = Math.abs(across(x, z)) / DAM.half, inside = 1 - step(0.86, 1.03, t), wob = noise(x * 0.8 + 5, z * 0.8) - 0.5;
    const hug = 1 - step(1.15, 1.75, t), e0 = mix(mix(-1.15 + wob * 0.7 - Math.min(1.6, Math.max(0, t - 1) * 0.55), -1.3 + wob * 0.3, hug), -0.3, inside), e1 = mix(mix(0.0 + wob * 0.2, -0.62, hug), 0.2, inside), k = step(e0, e1, sUp);
    let h = 0.05 + (fbm(x * 0.35, z * 0.35) - 0.4) * 0.22 * step(0.2, 1.6, Math.max(FIELD.z0 - z, x - FIELD.x1));
    const high = 1.5 + Math.max(0, sUp) * 0.035 + (fbm(x * 0.55 + 3, z * 0.55) - 0.45) * 0.42;
    h = mix(h, high, k);
    let m = 0;
    if (z < 1.5) for (let i = 0; i < PEAKS.length; i++) {
      const p = PEAKS[i], dx = x - p[0], dz = z - p[1], R = p[3];
      if (Math.abs(dx) > R * 1.35 || Math.abs(dz) > R * 1.35) continue;
      const a = Math.atan2(dz, dx), d = Math.sqrt(dx * dx + dz * dz + 0.012 * R), wr = (noise(x * 1.1 + i * 9, z * 1.1) - 0.5) * 1.1;
      const spur = 1 + 0.17 * Math.cos(a * 3 + i * 1.9 + wr) + 0.11 * Math.cos(a * 5 + i * 3.1 - wr * 1.6), q = 1 - d / (R * spur);
      if (q <= 0) continue;
      /* steep near the top, easing out at the foot, with gullies down the sides */
      const gully = Math.abs(Math.sin(a * 6.5 + i * 2 + wr * 2.4 + d * 0.7)), v = p[2] * (Math.pow(q, 1.32) * 1.08) - gully * q * (1 - q) * 0.62 * Math.min(1, p[2] / 2);
      const k2 = 0.3, hh = Math.max(k2 - Math.abs(m - v), 0) / k2; m = Math.max(m, v) + hh * hh * k2 * 0.25;
    }
    if (m > 0.05) { const f = Math.min(1, m * 1.4), c = 1 - Math.abs(noise(x * 1.9 + 4, z * 1.9 + m * 1.2) * 2 - 1); m += f * ((c * c - 0.35) * 0.34 + (noise(x * 4.3, z * 4.3) - 0.5) * 0.13); }
    return h + m;
  }
  /* The river, from the snow to the lake. y only ever goes down. */
  const spline = (list, n) => new T.CatmullRomCurve3(list.map((p) => new T.Vector3(p[0], p[2] || 0, p[1])), false, "centripetal").getPoints(n);
  const RIVER = spline([[6.12, -1.98], [5.9, -1.62], [5.66, -1.2], [5.3, -0.75], [5.22, -0.25], [5.4, 0.4], [4.9, 0.85], [4.2, 0.72], [3.75, 0.2], [3.25, -0.3], [2.6, -0.62], [2.0, -0.7]], 88);
  (function () {
    let y = 99; const n = RIVER.length - 1;
    RIVER.forEach((p, i) => { const k = i / n, want = wild(p.x, p.z) - 0.05; y = Math.min(y, Math.max(want, LEVEL + 0.02)); p.y = y; });
    /* Smooth it, then ease the end down to the lake */
    for (let r = 0; r < 5; r++) for (let i = 1; i < n; i++) RIVER[i].y = (RIVER[i - 1].y + RIVER[i].y * 2 + RIVER[i + 1].y) / 4;
    const a = RIVER.findIndex((p) => p.z > -0.72), ya = RIVER[a].y; for (let i = a; i <= n; i++) RIVER[i].y = Math.min(RIVER[i].y, mix(ya, LEVEL - 0.02, Math.pow((i - a) / (n - a - 8), 0.7)) || LEVEL), RIVER[i].y = Math.max(RIVER[i].y, i > n - 9 ? LEVEL - 0.05 : LEVEL);
  })();
  const FOOT = RIVER.findIndex((p) => p.z > -0.72), wideAt = (i) => i < FOOT ? mix(0.05, 0.26, Math.pow(i / FOOT, 0.6)) : mix(0.27, 0.4, Math.min(1, (i - FOOT) / 40));
  const CANAL = spline([[0.03, 1.33], [-0.16, 1.62], [-0.45, 1.93], [-0.95, 2.12], [-1.5, 2.02], [-1.92, 2.18], [-2.08, 2.7], [-2.08, 3.4], [-2.08, 4.2]], 60), CW = 0.2, CY = 0.1;
  const nearest = (list, x, z) => { let b = 1e9, n = 0; for (let i = 0; i < list.length; i++) { const d = (list[i].x - x) * (list[i].x - x) + (list[i].z - z) * (list[i].z - z); if (d < b) { b = d; n = i; } } return [Math.sqrt(b), n]; };
  const lakeE = (x, z) => { const a = across(x, z), n = up(x, z) - LAKE.s, t = Math.atan2(n, a); return Math.hypot(a / LAKE.a, n / LAKE.n) / (1 + 0.07 * Math.sin(t * 3 + 1) + 0.05 * Math.sin(t * 5)); };
  const land = {
    at(x, z) {
      let h = wild(x, z);
      if (x > -1 && x < 4.5 && z > -3.4 && z < 3) {
        const e = lakeE(x, z), u = up(x, z);
        if (e < 1.4 && u > -0.05) { const bed = LAKE.bed + 0.12 * noise(x * 2, z * 2) + Math.pow(clamp(e, 0, 1), 3) * 0.3; h = mix(h, Math.max(LEVEL + 0.1, Math.min(h, LEVEL + 0.24)), 1 - step(1.05, 1.4, e)); h = mix(bed, h, step(0.72, 1.06, e)); }
      }
      if (x > 1.6 && x < 6.8 && z > -3.2 && z < 2.2) {
        const [d, i] = nearest(RIVER, x, z), w = wideAt(i), k = 1 - step(w * 0.95, w + 0.42, d);
        if (k > 0 && !(i > RIVER.length - 12 && lakeE(x, z) < 0.95)) h = mix(h, RIVER[i].y - 0.13 + 0.2 * Math.pow(Math.min(1.25, d / w), 2), k);
      }
      if (x > FIELD.x0 - 0.05 && x < FIELD.x1 + 0.05 && z > FIELD.z0 - 0.02 && z < FIELD.z1 + 0.02) h = -0.12;
      if (x > -3 && x < 0.7 && z > 0.8 && z < 4.2) { const d = nearest(CANAL, x, z)[0]; h = mix(h, -0.35, 1 - step(CW + 0.06, CW + 0.17, d)); if (d < 0.7) h = Math.min(h, mix(0.09, h, step(0.4, 0.7, d))); }
      if (Math.abs(across(x, z)) < GAP * DAM.half + 0.02 && up(x, z) < -0.35 && up(x, z) > -1.12) h = Math.min(h, -0.1);
      const yd = Math.hypot(x - HOUSE.x, z - HOUSE.z); if (yd < 2) h = mix(0.1, h, step(1.15, 2, yd));
      return h;
    }
  };

  /* ---------- The ground: one sheet, painted in the shader as snow, rock, grass, sand, and path ---------- */
  function ground(st, rub, wet) {
    /* fine squares in the picture, wide ones far away */
    const lane = (a, b, fine, out0, out1) => { const l = []; let v = a, g = fine; while (v > out0) { g *= 1.17; v -= g; l.unshift(v); } for (v = a; v <= b + 1e-6; v += fine) l.push(v); g = fine; v = l[l.length - 1]; while (v < out1) { g *= 1.17; v += g; l.push(v); } return l; };
    const X = lane(-7.4, 8.6, 0.112, -52, 52), Z = lane(-6.4, 4.9, 0.112, -62, 12), nx = X.length, nz = Z.length, N = nx * nz;
    const P = new Float32Array(N * 3), H = new Float32Array(N), kind = new Float32Array(N * 4), tone = new Float32Array(N * 3), I = new Uint32Array((nx - 1) * (nz - 1) * 6);
    for (let j = 0, o = 0; j < nz; j++) for (let i = 0; i < nx; i++, o++) { H[o] = land.at(X[i], Z[j]); P[o * 3] = X[i]; P[o * 3 + 1] = H[o]; P[o * 3 + 2] = Z[j]; }
    for (let j = 0, q = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; if ((i + j) & 1) { I[q++] = a; I[q++] = c; I[q++] = b; I[q++] = b; I[q++] = c; I[q++] = d; } else { I[q++] = a; I[q++] = c; I[q++] = d; I[q++] = a; I[q++] = d; I[q++] = b; } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeVertexNormals();
    const ny = g.attributes.normal;
    /* How sunken each point is next to the ground around it: hollows go darker, ridges lighter */
    const R = 3, dip = (i, j) => { let s2 = 0, n = 0; for (let b = -R; b <= R; b += R) for (let a = -R; a <= R; a += R) { const p = clamp(i + a, 0, nx - 1), q = clamp(j + b, 0, nz - 1); s2 += H[q * nx + p]; n++; } return s2 / n - H[j * nx + i]; };
    const PATH = spline([[3.3, 4.3], [2.9, 4.62], [1.9, 4.72], [0.6, 4.72], [-0.5, 4.6], [-1.3, 4.75], [-3, 4.85], [-5.6, 4.85], [-9, 5.4]], 50), LANE = spline([[-1.35, 4.7], [-1.5, 3.7], [-1.45, 2.75], [-2.3, 1.35], [-3.4, 0.85], [-4.1, 0.65]], 40);
    for (let j = 0, o = 0; j < nz; j++) for (let i = 0; i < nx; i++, o++) {
      const x = X[i], z = Z[j], h = H[o], sl = 1 - ny.getY(o), n = fbm(x * 1.3, z * 1.3), high = h - 1.5;
      const inn = Math.abs(z) < 7 && Math.abs(x) < 9;
      let snow = step(0.95, 1.35, high + (n - 0.5) * 0.7 - sl * 0.35 + step(1.6, 2.3, high) * 0.5), rock = clamp(step(0.3, 0.95, high + (n - 0.5) * 0.5) + step(0.2, 0.42, sl) * step(0.12, 0.4, h) * (high > 0.1 ? 1 : 0.85), 0, 1), sand = 0, path = 0;
      if (inn) {
        const e = up(x, z) > -0.1 ? lakeE(x, z) : 9; sand = Math.max(sand, 1 - step(0.98, 1.14, e));
        const [d, k] = nearest(RIVER, x, z); if (d < 1.2) { const w = wideAt(k); sand = Math.max(sand, (1 - step(w + 0.02, w + 0.24, d)) * (k < FOOT ? 0.5 : 1)); }
        if (h < 0.6 && z > 0.6) { path = Math.max(path, 1 - step(0.15, 0.32, nearest(PATH, x, z)[0]), 1 - step(0.11, 0.26, nearest(LANE, x, z)[0])); const dc = nearest(CANAL, x, z)[0]; if (dc < 0.5) path = Math.max(path, 1 - step(0.27, 0.42, dc)); }
        if (up(x, z) < 0.05 && up(x, z) > -1.5 && Math.abs(across(x, z)) < 1.2) sand = Math.max(sand, 1 - step(0.75, 1.15, Math.abs(across(x, z)) + Math.max(0, -up(x, z) - 0.9)));
      }
      kind.set([snow, rock, sand, path], o * 4);
      let dark = clamp(dip(i, j) * (inn ? 2.3 : 0.35), -0.22, 0.55);
      if (inn) for (const [rx, rz, rr, k] of rub) { const d2 = ((x - rx) * (x - rx) + (z - rz) * (z - rz)) / (rr * rr); if (d2 < 1) dark = Math.max(dark, 0) + k * (1 - d2) * (1 - d2) * 0.6; }
      tone[o * 3] = clamp(1 - dark, 0.45, 1.25); tone[o * 3 + 1] = step(0.35, 0.75, fbm(x * 0.32 + 20, z * 0.32) + (h > 0.7 ? 0.2 : -0.12)); tone[o * 3 + 2] = h;
    }
    g.setAttribute("kind", new T.BufferAttribute(kind, 4)); g.setAttribute("tone", new T.BufferAttribute(tone, 3));
    const m = K.mat(st, { plain: true, key: "land", uniforms: { ckLevel: wet.level, ckRun: wet.run }, wrap: "0.1", rim: "0.12",
      vertPars: "attribute vec4 kind;\nattribute vec3 tone;\nvarying vec4 vKind;\nvarying vec3 vTone;\nvarying float vUp;\n", vert: "vKind = kind; vTone = tone; vUp = normal.y;\n",
      fragPars: "varying vec4 vKind;\nvarying vec3 vTone;\nvarying float vUp;\nuniform float ckLevel;\nuniform float ckRun;\n",
      frag: `
        vec3 a = texture2D( ckNoise, vCk.xz * .23 ).rgb, b = texture2D( ckNoise, vCk.xz * .071 + .3 ).rgb, e = texture2D( ckNoise, vec2( vCk.x + vCk.z, vCk.y * 2.2 ) * .16 ).rgb;
        float n = a.g - .5, y = vCk.y;
        vec3 grass = mix( vec3( .47, .69, .31 ), vec3( .60, .78, .37 ), smoothstep( .25, .75, b.r + n * .25 ) );
        grass = mix( grass, vec3( .83, .77, .45 ), vTone.y * ( .5 + .3 * smoothstep( .25, .75, a.r ) ) );
        grass *= .97 + .07 * smoothstep( .35, .75, a.b );
        grass *= .965 + .07 * smoothstep( .3, .7, texture2D( ckNoise, vCk.xz * .37 ).r );
        vec3 rock = mix( vec3( .50, .47, .55 ), vec3( .81, .75, .71 ), smoothstep( .32, .82, vUp + ( e.r - .5 ) * .35 ) );
        float band = sin( y * 17.0 + e.r * 7.0 + a.r * 3.0 ); rock *= 1. - .10 * smoothstep( .55, .95, band ) * ( 1. - smoothstep( .75, .95, vUp ) ); rock = mix( rock, vec3( .80, .65, .53 ), smoothstep( .35, .8, b.g ) * .35 );
        vec3 sand = mix( vec3( .80, .70, .53 ), vec3( .90, .82, .66 ), a.r ); float pebble = smoothstep( .66, .74, texture2D( ckNoise, vCk.xz * .5 + .17 ).g ); sand = mix( sand, vec3( .72, .67, .64 ), pebble * .7 );
        float under = smoothstep( 1.36, .75, y ) * step( .4, y ) * step( .5, vKind.z ); sand = mix( sand, vec3( .66, .53, .39 ), under * .75 );
        sand *= 1. - .16 * under * smoothstep( .035, .0, abs( fract( y * 6.5 + n * .5 ) - .5 ) );
        float damp = max( smoothstep( .09, .0, y - ckLevel ) * step( .55, ckLevel ), ckRun * .55 ); sand *= 1. - .3 * damp;
        vec3 path = mix( vec3( .78, .63, .44 ), vec3( .88, .74, .54 ), a.r ) * ( .94 + .1 * a.b );
        vec3 snow = mix( vec3( .90, .94, 1. ), vec3( 1., 1., .99 ), smoothstep( .3, .6, a.r ) );
        float kr = smoothstep( .42, .58, vKind.y + n * .75 ), ks = smoothstep( .44, .52, vKind.x + n * .5 ), kd = smoothstep( .4, .56, vKind.z + n * .55 ), kp = smoothstep( .4, .6, vKind.w + n * .6 );
        vec3 c = mix( grass, rock, kr ); c = mix( c, path, kp ); c = mix( c, sand, kd );
        c = mix( c, c * .8, smoothstep( .34, .44, vKind.x + n * .5 ) * ( 1. - ks ) ); c = mix( c, snow, ks );
        diffuseColor.rgb = c * mix( vTone.x, 1. - ( 1. - vTone.x ) * .55, ks );
      ` });
    const mesh = K.add(st, g, m);
    mesh.frustumCulled = false; mesh.renderOrder = 1;   // drawn after the trees and buildings, so the ground they hide costs nothing
    return mesh;
  }

  /* ---------- The dam: a tall curved wall set into the canyon, with three gates and a spillway ----------
     t runs from -1 to 1 along the wall. out is how far toward the farm, y is the height. */
  const wall = (t, out, y) => { const a = t * DAM.half, o = out - DAM.bow * (1 - t * t); return [DAM.x + DAM.ax * a - DAM.az * o, y, DAM.z + DAM.az * a + DAM.ax * o]; };
  const FACE = [[0.17, 1], [0.2, 0.86], [0.27, 0.66], [0.4, 0.42], [0.58, 0.2], [0.74, 0.04], [0.84, -0.12]], SILL = 1.22;
  const faceOut = (y) => { const k = y / DAM.crest; for (let i = 1; i < FACE.length; i++) if (k >= FACE[i][1]) return mix(FACE[i][0], FACE[i - 1][0], (k - FACE[i][1]) / (FACE[i - 1][1] - FACE[i][1])); return FACE[FACE.length - 1][0]; };
  const turnAt = (t) => { const a = wall(t - 0.01, 0, 0), b = wall(t + 0.01, 0, 0); return Math.atan2(-(b[2] - a[2]), b[0] - a[0]); };
  function dam(b) {
    const PALE = rgb("#EFE6D6"), DEEP = rgb("#BDB0A0"), CREAM = "#FFF6E6", TRIM = "#D9CDBB";
    /* A strip of wall from t0 to t1. prof lists [out, y] from the lake side, over the top, and down the face. */
    const strip = (t0, t1, prof, n, tint, col) => b.put(K.surf(n, prof.length - 1, (u, v) => { const q = prof[Math.round(v * (prof.length - 1))]; return wall(mix(t0, t1, u), q[0], q[1]); }, false, tint || ((u, v, p) => { const k = clamp(p[1] / DAM.crest, 0, 1), t = mix(t0, t1, u); return times(blend(DEEP, PALE, 0.25 + k * 0.75), 0.86 + 0.13 * noise(t * 17, p[1] * 0.9) + 0.07 * noise(t * 40, p[1] * 1.7)); })), col || null);
    const face = (top, extra) => { const l = []; for (let i = 0; i <= 14; i++) { const y = mix(top, -0.2, i / 14); l.push([faceOut(y) + (extra || 0), y]); } return l; };
    const body = (top) => [[-0.19, -0.1], [-0.19, 0.6], [-0.18, top - 0.03], [-0.15, top], [-0.15, top], [0.1, top], [0.1, top]].concat(face(top - 0.02));
    strip(-1.12, -GAP, body(DAM.crest - 0.06), 16); strip(GAP, 1.12, body(DAM.crest - 0.06), 16);
    strip(-GAP, GAP, [[-0.19, 0], [-0.17, SILL - 0.08], [-0.1, SILL], [0.05, SILL]].concat(face(SILL - 0.05)), 10);
    /* Lines where each layer of concrete was poured, and ribs down the face */
    [0.32, 0.62, 0.92, 1.2, 1.44].forEach((y) => [[-1.08, -GAP], [GAP, 1.08]].forEach(([p, q]) => strip(p, q, [[faceOut(y + 0.02) - 0.01, y + 0.022], [faceOut(y) + 0.018, y + 0.008], [faceOut(y) + 0.018, y - 0.008], [faceOut(y - 0.02) - 0.01, y - 0.022]], 14, null, "#D3C6B4")));
    [-0.98, -0.8, -0.62, 0.62, 0.8, 0.98].forEach((t) => { const w = 0.024, o = 0.075, tp = 1.42, f = face(tp, o); strip(t - w, t + w, [[faceOut(tp) - 0.02, tp + 0.05]].concat(f), 1, null, "#F4ECDD"); [-1, 1].forEach((sd) => b.put(K.surf(1, f.length - 1, (u, v) => { const q = f[Math.round(v * (f.length - 1))]; return wall(t + sd * w, q[0] - (sd > 0 ? u : 1 - u) * (o + 0.02), q[1]); }), "#CFC2B0")); });
    /* Walls that guide the water down, and the pool at the foot */
    [-1, 1].forEach((sd) => { const t = sd * GAP, f = face(SILL + 0.3, 0.17); strip(t - 0.03, t + 0.03, [[0, SILL + 0.44], [0.16, SILL + 0.44]].concat(f), 1, null, CREAM); [-1, 1].forEach((q) => b.put(K.surf(2, f.length - 1, (u, v) => { const p = f[Math.round(v * (f.length - 1))]; return wall(t + q * 0.03, p[0] - (q > 0 ? u : 1 - u) * 0.24, p[1]); }), TRIM)); });
    [-1, 1].forEach((sd) => { const l = [0.72, 1.0, 1.25, 1.45].map((o, i) => { const p = wall(sd * mix(GAP + 0.01, 0.17, step(0.95, 1.5, o)), o, 0.1); return p; }); for (let i = 0; i < 3; i++) { const p = l[i], q = l[i + 1], L = Math.hypot(q[0] - p[0], q[2] - p[2]); b.box(i % 2 ? TRIM : CREAM, L + 0.08, 0.34, 0.11, (p[0] + q[0]) / 2, 0.08, (p[2] + q[2]) / 2, Math.atan2(-(q[2] - p[2]), q[0] - p[0]), 0, 0, 0.035); } });
    b.put(K.surf(4, 4, (u, v) => { const o = mix(0.7, 1.5, v), k = mix(GAP + 0.01, 0.17, step(0.95, 1.5, o)); return wall(mix(-k, k, u), o, 0.015); }), "#B9AD9C");
    /* Piers between the gates carry the road across */
    [-GAP, -GAP / 3, GAP / 3, GAP].forEach((t, i) => { const p = wall(t, 0.0, 0), edge = i % 3 === 0; b.box(edge ? CREAM : TRIM, 0.1, DAM.crest - SILL + 0.14, 0.42, p[0], (DAM.crest + SILL) / 2 - 0.05, p[2], turnAt(t), 0, 0, 0.035); });
    /* The road along the top, with a low wall on each side and lamps */
    strip(-1.14, 1.14, [[-0.24, DAM.crest - 0.09], [-0.25, DAM.crest], [-0.25, DAM.crest], [0.25, DAM.crest], [0.25, DAM.crest], [0.24, DAM.crest - 0.09], [0.1, DAM.crest - 0.14]], 30, (u, v, p) => { const k = Math.round(v * 6); return k > 1 && k < 4 ? rgb("#CFC4B6") : rgb(CREAM); });
    [-1, 1].forEach((sd) => { const c = sd * 0.225; strip(-1.14, 1.14, [[c - 0.028, DAM.crest], [c - 0.028, DAM.crest + 0.1], [c - 0.015, DAM.crest + 0.115], [c + 0.015, DAM.crest + 0.115], [c + 0.028, DAM.crest + 0.1], [c + 0.028, DAM.crest]], 30, null, CREAM);
      strip(-1.14, 1.14, [[c - 0.04, DAM.crest + 0.105], [c - 0.036, DAM.crest + 0.135], [c + 0.036, DAM.crest + 0.135], [c + 0.04, DAM.crest + 0.105]], 30, null, "#D9CDBB"); });
    [-0.86, 0.86].forEach((t) => { const p = wall(t, 0.2, 0), q = wall(t, 0.1, 0); b.put(K.tube([[p[0], DAM.crest, p[2]], [p[0], DAM.crest + 0.34, p[2]], [mix(p[0], q[0], 0.6), DAM.crest + 0.42, mix(p[2], q[2], 0.6)], [q[0], DAM.crest + 0.41, q[2]]], 0.018, 6), "#4E6470").put(K.bit(), "#FFE08A", q[0], DAM.crest + 0.39, q[2], 0, 0, 0, 0.045); });
    /* Two control houses, one on each side of the gates */
    [-0.45, 0.45].forEach((t) => {
      const p = wall(t, -0.12, 0);
      b.at(p[0], DAM.crest, p[2], turnAt(t), 1, () => {
        b.box(TRIM, 0.5, 0.9, 0.42, 0, -0.42, 0, 0, 0, 0, 0.05).box("#FFF4E0", 0.42, 0.36, 0.34, 0, 0.18, 0, 0, 0, 0, 0.05);
        b.box("#2E8C8A", 0.54, 0.07, 0.46, 0, 0.385, 0, 0, 0, 0, 0.03).box("#47A6A0", 0.42, 0.05, 0.34, 0, 0.43, 0, 0, 0, 0, 0.024);
        b.box("#3E5F70", 0.31, 0.15, 0.36, 0, 0.215, 0, 0, 0, 0, 0.02).box("#3E5F70", 0.44, 0.15, 0.2, 0, 0.215, 0, 0, 0, 0, 0.02);
        [-0.055, 0.055].forEach((x) => b.box("#FFF4E0", 0.024, 0.16, 0.375, x, 0.215, 0, 0, 0, 0, 0.008));
        [-0.09, 0.02].forEach((x) => b.box("#A9DCEB", 0.045, 0.07, 0.366, x, 0.235, 0, 0, 0, 0, 0.01));
      });
    });
    /* The power house at the foot of the wall */
    const h = wall(0.74, 0.98, 0);
    b.at(h[0], 0.0, h[2], turnAt(0.74), 1, () => {
      b.box("#C7BBAD", 0.86, 0.2, 0.5, 0, 0.08, 0, 0, 0, 0, 0.04).box("#FFF1D8", 0.76, 0.42, 0.4, 0, 0.32, 0, 0, 0, 0, 0.035).box("#D2503F", 0.88, 0.08, 0.52, 0, 0.55, 0, 0, 0, 0, 0.035).box("#E0604A", 0.72, 0.07, 0.36, 0, 0.61, 0, 0, 0, 0, 0.03);
      [-0.24, 0, 0.24].forEach((x) => b.box("#FFFDF5", 0.17, 0.24, 0.03, x, 0.34, 0.2, 0, 0, 0, 0.012).box("#5B9DB5", 0.12, 0.19, 0.035, x, 0.34, 0.205, 0, 0, 0, 0.012));
      [-0.2, 0.2].forEach((x) => b.put(K.tube([[x, 0.5, -0.16], [x, 0.62, -0.34], [x, 0.78, -0.52]], 0.055, 8), "#2E8C8A"));
    });
    return b;
  }
  /* The red gates between the piers. They lift when the canal opens. */
  const gates = (b) => { for (let i = 0; i < 3; i++) { const t = (i - 1) * GAP * 2 / 3, p = wall(t, 0.04, 0), ry = turnAt(t); b.box("#D9583F", GAP * 2 / 3 * DAM.half - 0.09, 0.4, 0.05, p[0], SILL + 0.18, p[2], ry, 0, 0, 0.02); [-0.09, 0.05].forEach((y) => b.box("#B9432F", GAP * 2 / 3 * DAM.half - 0.09, 0.035, 0.08, p[0], SILL + 0.2 + y, p[2], ry, 0, 0, 0.012)); } return b; };

  /* ---------- Sheets of water ---------- */
  function flowGeo(g, flow, deep, steep) { g.setAttribute("flow", new T.Float32BufferAttribute(flow, 2)); g.setAttribute("deep", new T.Float32BufferAttribute(deep, 1)); g.setAttribute("steep", new T.Float32BufferAttribute(steep, 1)); return g; }
  /* A ribbon of water along pts, half(i) wide on each side */
  function stream(pts, half, lift, sag) {
    const flow = [], deep = [], steep = [], n = pts.length - 1, M = 6; let run = 0; const at = pts.map((p, i) => (run += i ? p.distanceTo(pts[i - 1]) : 0));
    const g = K.surf(M, n, (u, v) => {
      const i = Math.round(v * n), a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, k = u * 2 - 1, w = half(i) * k;
      flow.push(at[i], k); deep.push(1); steep.push(clamp((a.y - b.y) / Math.hypot(L, a.y - b.y) * 1.5 - 0.12, 0, 1));
      return [pts[i].x + dz / L * w, pts[i].y + lift + (sag || 0) * (1 - k * k), pts[i].z - dx / L * w];
    });
    return { g: flowGeo(g, flow, deep, steep), total: run };
  }

  /* ---------- Small pieces: hay, a crate of tomatoes, the foot bridge, a tomato plant, a sprinkler, and a duck ---------- */
  const berry = () => K.surf(6, 3, (u, v) => { const a = u * TAU, p = v * Math.PI; return [Math.cos(a) * Math.sin(p), Math.cos(p), -Math.sin(a) * Math.sin(p)]; }, true);
  const { bale, crate } = K;   // clay-farm.js
  const bridge = (b) => { for (let i = 0; i < 9; i++) { const k = (i - 4) / 4; b.box(i % 2 ? "#B57F50" : "#C99462", 0.42, 0.04, 0.115, 0, 0.09 - k * k * 0.09, k * 0.44, 0, k * 0.25, 0, 0.012); } [-1, 1].forEach((sd) => { [-1, 0, 1].forEach((k) => b.box("#8A5A3A", 0.045, 0.26, 0.045, sd * 0.2, 0.18 - Math.abs(k) * 0.09, k * 0.42, 0, 0, 0, 0.014)); b.put(K.tube([-1, -0.5, 0, 0.5, 1].map((k) => [sd * 0.2, 0.3 - k * k * 0.09, k * 0.44]), 0.02, 5), "#A9724A"); }); };
  const tomato = (b) => {
    const red = berry();
    b.put(K.tube([[0, 0, -0.02], [0, 0.4, -0.02]], 0.013, 5), "#C99A62").put(K.blob([[0, 0, 0, 0.085], [0.1, -0.05, 0.06, 0.062], [-0.1, -0.05, 0.06, 0.062], [0.03, -0.06, -0.11, 0.062], [0.0, -0.03, 0.12, 0.055], [-0.09, -0.02, -0.07, 0.055], [0.11, 0.0, -0.05, 0.055], [0.0, 0.15, 0.0, 0.06], [-0.06, 0.08, 0.05, 0.05], [0.065, 0.09, 0.02, 0.05]], "#24602F", "#93CF57", 20, 12), null, 0, 0.17, 0);
    [[-0.07, 0.17, 0.13], [0.08, 0.2, 0.11], [0.05, 0.09, 0.15], [0.09, 0.29, 0.05], [-0.09, 0.27, 0.07], [0.0, 0.24, 0.1], [-0.13, 0.1, 0.1]].forEach(([x, y, z], i) => b.put(red, i % 3 ? "#E5412F" : "#F2653F", x, y, z, 0, 0, 0, 0.037));
  };
  const sprinkler = (b) => b.put(K.tube([[0, 0, 0], [0, 0.56, 0]], 0.022, 6), "#8E9AA3").put(K.turn([[0, 0.05], [0.04, 0.04], [0.05, 0], [0.03, -0.04]], 8), "#E0A93A", 0, 0.58, 0);
  const swimmer = (b) => { const white = "#FFFDF6"; b.put(K.blob([[0, 0, 0, 0.1], [0, 0.0, -0.08, 0.085], [0, 0.02, 0.06, 0.085], [0, 0.06, -0.16, 0.04]], "#D9D2C6", white, 14, 9, -0.05), null, 0, 0.05, 0).put(K.bit(), white, 0, 0.19, 0.1, 0, 0, 0, 0.062).put(K.bit(), "#F39A2E", 0, 0.18, 0.17, 0, 0, 0, 0.032, 0.014, 0.042); [-1, 1].forEach((sd) => b.put(K.bit(), "#EFE8DB", sd * 0.088, 0.07, -0.03, 0, 0, 0, 0.026, 0.05, 0.1).put(K.bit(), "#3A2A20", sd * 0.047, 0.21, 0.13, 0, 0, 0, 0.011)); };
  /* Every model in this scene, for the reference viewer. Each one fills the builder it is given, or hands back its own. */
  V.waterPieces = {
    dam: (b) => b.at(0, 0, 0, Math.atan2(DAM.az, DAM.ax), 1, (q) => gates(dam(q))),   // turned to face front
    windmill: (b) => { K.mill(b); b.at(...K.mill.hub, 0, 1, K.sails); },
    farmhouse: (b) => K.house(b),
    pine: () => K.pine(),
    oak: () => K.oak(3),
    bush: () => K.bush(4),
    boulder: (b) => b.put(K.rock(3), null),
    tomato, sprinkler, bale, crate, bridge,
    barrel: (b) => K.barrel(b),
    duck: swimmer,
    drop: (b) => b.put(berry(), "#9EE0FA")
  };

  V.swap("waterMap", build);
  function build(st) {
    st.view({ pos: [0, 13.5, 12.5], look: [0, 0, -0.8], fov: 30, sky: "#BFE3F2" });
    K.light(st);
    st.scene.background.set("#BFE3F2").convertSRGBToLinear(); st.scene.fog = new T.Fog(st.scene.background.clone(), 26, 95);
    const r = V.rnd(12), clay = K.mat(st), leaf = K.mat(st, { sway: 0.022, rim: "0.7", wrap: "0.3", key: "leaf" }), tinted = K.mat(st, { sway: 0.03, rim: "0.7", wrap: "0.3", key: "leaft" });
    const rub = [...Array.from({ length: 13 }, (_, i) => { const p = wall(-1 + i / 6, 0.95, 0); return [p[0], p[2], 0.55, 0.6]; }), [MILL.x + 0.05, MILL.z + 0.1, 1.5, 0.75], [HOUSE.x, HOUSE.z, 1.7, 0.8]];   // soft dark places where things meet the ground

    /* ---------- Where the trees, bushes, rocks, and flowers go ---------- */
    const FX = FIELD, taken = [], free = (x, z, gap) => !taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < t[2] + gap);
    const open = (x, z, gap) => {
      if (x > FX.x0 - 0.5 - gap && x < FX.x1 + 0.7 + gap && z > FX.z0 - 0.35 - gap && z < FX.z1 + 1.0 + gap) return false;
      if (Math.hypot(x - MILL.x, z - MILL.z) < 1.35 + gap || Math.hypot(x - HOUSE.x, z - HOUSE.z) < 1.75 + gap) return false;
      if (Math.abs(across(x, z)) < DAM.half + 0.25 + gap && up(x, z) < 0.6 && up(x, z) > -2.1 - gap) return false;
      if (up(x, z) > -0.2 && lakeE(x, z) < 1.12 + gap * 0.5) return false;
      if (Math.abs(x) < 9 && Math.abs(z) < 6) { const [d, i] = nearest(RIVER, x, z); if (d < wideAt(i) + 0.12 + gap) return false; if (nearest(CANAL, x, z)[0] < 0.45 + gap) return false; }
      if (z > 4.3 - gap && x > -9 && x < 3.6 && z < 5.2 + gap) return false;
      return true;
    };
    const slope = (x, z) => { const e = 0.12; return Math.hypot(land.at(x + e, z) - land.at(x - e, z), land.at(x, z + e) - land.at(x, z - e)) / (2 * e); };
    const pines = [[], [], []], oaks = [[], []], bushes = [[], []], rocks = [[], []], posies = [[], [], []], tufts = [];
    /* size(h) picks how big the next one is, and wide is how far its leaves reach at size 1. Nothing is set down where its leaves would touch another's. */
    const plant = (n, box, wide, size, fn) => { for (let i = 0; i < n; i++) { const x = mix(box[0], box[1], r()), z = mix(box[2], box[3], r()), roll = r(); if (!open(x, z, 0.1)) continue; const h = land.at(x, z), k = size(h, roll), room = wide * k; if (!open(x, z, room) || !free(x, z, room)) continue; if (fn(x, z, h, slope(x, z), k, i) !== false) taken.push([x, z, room]); } };
    const PINE = 0.35, OAK = 0.41, BUSH = 0.42;
    /* Oaks on the valley floor go first, in chosen places, then the pines around them */
    [[-7.0, 0.7, 1.55], [-6.6, 2.9, 1.3], [5.05, 2.75, 1.45], [5.0, 4.35, 1.15], [-2.55, -0.9, 1.35], [-1.55, -0.35, 1.1], [0.55, 2.95, 0.95], [-7.8, 4.3, 1.5], [7.4, 4.0, 1.5]].forEach(([x, z, k], i) => { taken.push([x, z, k * OAK]); oaks[i % 2].push([x, land.at(x, z) - 0.03, z, k, i * 1.3, r()]); rub.push([x, z, k * 0.55, 0.65]); });
    /* Pines in groves on the high ground and up the lower slopes */
    const pine = (x, z, h, k) => { pines[Math.floor(r() * 2)].push([x, h - 0.05, z, k, r() * 6, r(), 0.94 + r() * 0.22]); rub.push([x, z, k * 0.42, 0.6]); };
    [[-6.9, -2.6, 1.7], [-6.0, -3.4, 1.45], [-7.7, -1.5, 1.4], [6.7, 1.5, 1.6], [7.7, 0.8, 1.4], [7.6, 2.3, 1.35]].forEach(([x, z, k]) => { if (free(x, z, k * PINE)) { taken.push([x, z, k * PINE]); pine(x, z, land.at(x, z), k); } });
    plant(2600, [-9, 10, -8, 3.6], PINE, (h, q) => (0.9 + q * 0.62) * mix(1, 0.62, step(1.9, 2.7, h)), (x, z, h, sl, k) => { const grove = fbm(x * 0.6 + 40, z * 0.6); if (h < 1.05 || h > 2.75 || sl > 1.35 || grove < (z > 0.6 ? 0.56 : 0.45)) return false; pine(x, z, h, k); });
    plant(120, [-13, -7.2, -4, 6], OAK, (h, q) => 1.2 + q * 0.5, (x, z, h, sl, k, i) => { oaks[i % 2].push([x, h - 0.03, z, k, r() * 6, r()]); });
    plant(420, [-9, 9.5, -5, 6.2], BUSH, (h, q) => 0.42 + q * 0.5, (x, z, h, sl, k) => { if (h > 2.1 || sl > 0.9 || r() < 0.62) return false; bushes[Math.floor(r() * 2)].push([x, h - 0.02, z, k, r() * 6, r()]); rub.push([x, z, k * 0.55, 0.5]); });
    plant(260, [-8.5, 9.5, -5.5, 5.6], 1.05, (h, q) => 0.08 + q * q * q * 0.3, (x, z, h, sl, k) => { if (h > 2.6 || r() < (sl > 0.45 ? 0.2 : 0.75)) return false; rocks[Math.floor(r() * 2)].push([x, h + k * 0.2, z, k, r() * 6, r(), 0.75]); rub.push([x, z, k * 1.7, 0.5]); });
    /* Boulders along the river, and holding the ends of the dam */
    for (let i = FOOT; i < RIVER.length - 12; i += 2) [-1, 1].forEach((sd) => { if (r() < 0.35) return; const p = RIVER[i], q = RIVER[i + 1], L = Math.hypot(q.x - p.x, q.z - p.z) || 1, w = wideAt(i) + 0.05 + r() * 0.16, x = p.x - (q.z - p.z) / L * w * sd, z = p.z + (q.x - p.x) / L * w * sd, k = 0.06 + r() * 0.12; rocks[i % 2].push([x, land.at(x, z) + k * 0.25, z, k, r() * 6, r(), 0.8]); });
    [[-1.08, 0.45, 0.36], [-1.2, 0.15, 0.42], [-1.02, 0.85, 0.24], [1.1, 0.55, 0.3], [1.12, 0.3, 0.34], [1.22, 0.2, 0.4], [1.16, 0.95, 0.24], [-1.14, -0.35, 0.28], [1.16, -0.35, 0.3]].forEach(([t, o, k], i) => { const p = wall(t, o, 0); rocks[i % 2].push([p[0], land.at(p[0], p[2]) + k * 0.15, p[2], k, i, r(), 1.0]); });
    /* The meadow in front, which only a tall window shows */
    plant(70, [-7, 7, 5.5, 9.5], BUSH, (h, q) => 0.5 + q * 0.5, (x, z, h, sl, k) => { bushes[Math.floor(r() * 2)].push([x, h - 0.02, z, k, r() * 6, r()]); rub.push([x, z, k * 0.55, 0.5]); if (r() < 0.5) posies[Math.floor(r() * 2.99)].push([x + k * 0.6, h, z + 0.2, 1, r() * 6]); });
    /* Flowers and grass in drifts */
    plant(900, [-8.6, 9, -3, 6], 0.1, () => 1, (x, z, h, sl) => { if (h > 1.9 || sl > 0.7 || fbm(x * 0.9 + 9, z * 0.9) < 0.53) return false; if (r() < 0.45) posies[Math.floor(noise(x * 0.7, z * 0.7) * 2.99)].push([x, h, z, 0.75 + r() * 0.5, r() * 6]); else tufts.push([x, h, z, 0.7 + r() * 0.7, r() * 6, r()]); });

    /* ---------- The land and everything that stands on it ---------- */
    const wet = { level: { value: 0 }, run: { value: 0 } };
    ground(st, rub, wet);
    K.many(st, K.pine().geo(), tinted, pines[0], ["#C9DFC4", "#FFFFE4"]);
    K.many(st, K.pine({ tiers: 5, dark: "#1C5145", lite: "#4F9A62", tip: "#7DBB72" }).geo(), tinted, pines[1], ["#CFE3D2", "#FFFFFF"]);
    K.many(st, K.oak(3).geo(), tinted, oaks[0], ["#E6EBCB", "#FFFFF0"]); K.many(st, K.oak(8, "#3E6F34", "#A9C95A").geo(), tinted, oaks[1], ["#EDE8C4", "#FFFFFF"]);
    K.many(st, K.bush(4).geo(), tinted, bushes[0], ["#DCE8C8", "#FFFFFF"]); K.many(st, K.bush(9, "#5B8A3E", "#B6CF66").geo(), tinted, bushes[1], ["#E6E0B8", "#FFFFFF"]);
    const stone = K.mat(st, { key: "stone" }); K.many(st, K.rock(3), stone, rocks[0], ["#DCD6DA", "#FFFFFF"]); K.many(st, K.rock(14, "#8F8580", "#DACDBC"), stone, rocks[1], ["#E0D9D2", "#FFFFFF"]);
    const flower = (c, mid) => { const b = V.Clay(); [[0, 0, 0.12], [0.13, 0.07, 0.09], [-0.09, 0.11, 0.1]].forEach(([x, z, y]) => { b.put(K.tube([[x, -0.02, z], [x, y, z]], 0.011, 3), "#5D9C48"); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.put(leafy, c, x + Math.cos(a) * 0.036, y + 0.005, z + Math.sin(a) * 0.036, -a, 0, 0.2, 0.034, 0.014, 0.027); } b.put(leafy, mid, x, y + 0.014, z, 0, 0, 0, 0.022, 0.018, 0.022); }); return b.geo(); };
    const leafy = K.surf(5, 2, (u, v) => { const a = u * TAU, p = v * Math.PI; return [Math.cos(a) * Math.sin(p), Math.cos(p), -Math.sin(a) * Math.sin(p)]; }, true);
    const petal = berry();
    [["#FFF7EA", "#F6C445"], ["#F58BA4", "#FFE9A0"], ["#FFB43C", "#E97A28"]].forEach(([c, m], i) => K.many(st, flower(c, m), leaf, posies[i], null, false));
    const tuft = V.Clay(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, d = 0.03 + (i % 2) * 0.02; tuft.put(K.surf(2, 2, (u, v) => { const w = (u - 0.5) * 0.045 * v, k = 1 - v; return [Math.cos(a) * (d + k * k * 0.07) - Math.sin(a) * w, k * (0.15 + (i % 3) * 0.03), Math.sin(a) * (d + k * k * 0.07) + Math.cos(a) * w]; }, false, (u, v) => blend(rgb("#B9D873"), rgb("#6FA148"), v)), null); }
    K.many(st, tuft.geo(), K.mat(st, { sway: 0.12, side: T.DoubleSide, key: "tuft", rim: "0.2" }), tufts, null, false);

    const solid = V.Clay();
    dam(solid);
    solid.at(HOUSE.x, land.at(HOUSE.x, HOUSE.z) - 0.02, HOUSE.z, HOUSE.ry, HOUSE.k, K.house);
    const my = land.at(MILL.x, MILL.z) - 0.02, MR = 0.52;
    solid.at(MILL.x, my, MILL.z, MR, 1, K.mill);
    /* Farm bits: hay, crates of tomatoes, a barrel, a picket fence, and a foot bridge over the canal */
    solid.at(-3.15, 0.04, 0.7, 0.5, 1, bale).at(-2.75, 0.04, 0.95, -0.3, 1, bale).at(-2.93, 0.36, 0.83, 0.2, 0.95, bale);
    solid.at(0.55, 0.05, 4.25, 0.3, 1, crate).at(0.18, 0.05, 4.12, -0.2, 1, crate).at(0.38, 0.25, 4.2, 0.05, 1, crate);
    const hs = Math.sin(HOUSE.ry), hc = Math.cos(HOUSE.ry), yard = (x, z) => [HOUSE.x + x * hc + z * hs, HOUSE.z - x * hs + z * hc];
    { const p = yard(1.2, 0.55); solid.at(p[0], land.at(p[0], p[1]), p[1], 0, 0.95, K.barrel); }
    [[-1.35, 1.15, -0.5, 1.15], [0.95, 1.15, 1.6, 1.15]].forEach(([x0, z0, x1, z1]) => { const n = 5; for (let i = 0; i < n; i++) { const p = yard(mix(x0, x1, i / (n - 1)), mix(z0, z1, i / (n - 1))), y = land.at(p[0], p[1]); solid.box("#FFFDF5", 0.085, 0.34, 0.035, p[0], y + 0.16, p[1], HOUSE.ry, 0, 0, 0.016); } [0.1, 0.23].forEach((y) => { const p = yard((x0 + x1) / 2, z0); solid.box("#EFE6D6", Math.abs(x1 - x0) + 0.1, 0.035, 0.025, p[0], land.at(p[0], p[1]) + y, p[1], HOUSE.ry, 0, 0, 0.01); }); });
    { const p = CANAL[24], q = CANAL[25], ry = Math.atan2(-(q.z - p.z), q.x - p.x); solid.at(p.x, 0.12, p.z, ry, 1, bridge); }
    /* The canal's concrete lining, like the big canals in the Central Valley */
    { const prof = [[-1, 0.02, 0.17], [-1, 0.115, 0.15], [-1, 0.125, 0.12], [-1, 0.115, 0.05], [-1, -0.1, -0.09], [1, -0.1, -0.09], [1, 0.115, 0.05], [1, 0.125, 0.12], [1, 0.115, 0.15], [1, 0.02, 0.17]], n = CANAL.length - 1;
      solid.put(K.surf(prof.length - 1, n, (u, v) => { const i = Math.round(v * n), q = prof[Math.round(u * (prof.length - 1))], a = CANAL[Math.max(0, i - 1)], b = CANAL[Math.min(n, i + 1)], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), w = q[0] * (CW + q[2]); return [CANAL[i].x + dz / L * w, q[1], CANAL[i].z - dx / L * w]; }, false, (u, v) => { const k = Math.round(u * 9), lip = k < 4 || k > 5; return times(rgb(lip ? "#EFE6D6" : "#CBBFAF"), Math.round(v * n) % 6 ? 1 : 0.9); }), null);
      const e = CANAL[n]; solid.box("#D9CDBB", 0.62, 0.22, 0.12, e.x, 0.04, e.z + 0.05, 0, 0, 0, 0.03); }

    /* ---------- The field: mounded rows, drip lines from the canal, and tomato plants ---------- */
    const ROWS = 5, EACH = 6, fw = FX.x1 - FX.x0, fd = (FX.z1 - FX.z0) / ROWS, soak = { value: 0 };
    const rowY = (z) => 0.1 + 0.075 * Math.cos((z - FX.z0) / fd * TAU + Math.PI);
    const soil = K.surf(46, ROWS * 10, (u, v) => { const x = mix(FX.x0 - 0.16, FX.x1 + 0.16, u), z = mix(FX.z0 - 0.12, FX.z1 + 0.12, v), edge = step(0, 0.13, Math.min(x - FX.x0 + 0.16, FX.x1 + 0.16 - x, z - FX.z0 + 0.12, FX.z1 + 0.12 - z)); return [x, mix(-0.03, rowY(clamp(z, FX.z0, FX.z1)) + (noise(x * 5, z * 5) - 0.5) * 0.035, edge), z]; });
    K.add(st, soil, K.mat(st, { plain: true, key: "soil", uniforms: { ckSoak: soak }, vertPars: "varying float vH;\n", vert: "vH = transformed.y;\n", fragPars: "varying float vH;\nuniform float ckSoak;\n", frag: `
      vec3 a = texture2D( ckNoise, vCk.xz * .45 ).rgb; float ridge = smoothstep( .04, .17, vH );
      vec3 dry = mix( vec3( .50, .33, .21 ), vec3( .73, .53, .35 ), ridge ) * ( .88 + .24 * a.g ), damp = mix( vec3( .27, .17, .12 ), vec3( .42, .27, .18 ), ridge ) * ( .9 + .2 * a.g );
      float reach = smoothstep( -.1, .1, ckSoak * 1.25 - ( ${FX.x1.toFixed(2)} - vCk.x ) / ${fw.toFixed(2)} + ( a.r - .5 ) * .25 );
      diffuseColor.rgb = mix( dry, damp, reach * ( .55 + .45 * smoothstep( .05, .15, vH + a.r * .06 ) ) );` }), false);
    const plants = V.Clay();
    tomato(plants);
    const spots = []; for (let j = 0; j < ROWS; j++) for (let i = 0; i < EACH; i++) spots.push([FX.x0 + (i + 0.5) / EACH * fw, FX.z0 + (j + 0.5) * fd, r()]);
    const crop = K.many(st, plants.geo(), K.mat(st, { sway: 0.06, rim: "0.6", wrap: "0.3", key: "crop" }), spots.map(([x, z, k]) => [x, 0.15, z, 1, k * 6, 0]), ["#D8CF9A", "#FFFFFF"]);
    const drip = V.Clay();
    for (let j = 0; j < ROWS; j++) { const z = FX.z0 + (j + 0.5) * fd + 0.13; drip.put(K.tube([[FX.x1 + 0.3, 0.13, z], [FX.x1 + 0.1, 0.17, z], [FX.x1 - 0.1, 0.165, z], [FX.x0 + 0.1, 0.165, z]], 0.021, 6), "#3B4650").box("#2E8C8A", 0.09, 0.1, 0.09, FX.x1 + 0.12, 0.19, z, 0, 0, 0, 0.025); }
    const HEADS = [[FX.x0 + fw * 0.215, FX.z0 + fd], [FX.x0 + fw * 0.215, FX.z0 + fd * 4], [FX.x0 + fw * 0.785, FX.z0 + fd], [FX.x0 + fw * 0.785, FX.z0 + fd * 4]];
    HEADS.forEach(([x, z]) => drip.at(x, 0, z, 0, 1, sprinkler));
    K.add(st, solid.geo(), clay); K.add(st, drip.geo(), clay);
    const gate = K.add(st, gates(V.Clay()).geo(), clay);
    /* Windmill sails */
    const turn = new T.Group(), sails = new T.Mesh(st.keep(K.sails(V.Clay()).geo()), K.mat(st, { side: T.DoubleSide, key: "sail" }));
    sails.castShadow = sails.receiveShadow = true; turn.position.set(MILL.x, my, MILL.z); turn.rotation.y = MR; sails.position.set(...K.mill.hub); sails.rotation.z = 0.35; turn.add(sails); st.add(turn);

    /* ---------- Water. Each piece waits until the mission shows that step. ---------- */
    const melt = stream(RIVER.slice(0, FOOT + 3), (i) => wideAt(i) + 0.03, 0.02, 0.03), mouth = RIVER.slice(FOOT).map((p) => { const q = p.clone(); if (up(p.x, p.z) > 0 && lakeE(p.x, p.z) < 0.97) q.y = Math.min(q.y, land.at(p.x, p.z) + 0.02); q.y = Math.min(q.y, p.y - 0.06 * (1 - step(LEVEL, LEVEL + 0.2, p.y))); return q; }), main = stream(mouth, (i) => wideAt(i + FOOT) + 0.08, 0.02, 0.012), run = stream(CANAL.map((p) => new T.Vector3(p.x, CY - 0.045, p.z)), () => CW + 0.02, 0, 0);
    const pour = (o, kind) => { const m = K.water(st, kind, o.total), mesh = K.add(st, o.g, m, false, true); mesh.visible = false; return { m: mesh, u: m.u }; };
    const wMelt = pour(melt, "fall"), wRiver = pour(main, "stream"), wCanal = pour(run, "stream");
    /* The lake: a round sheet that rises. deep holds the height of the bed, so the shore finds itself. */
    const lakeFlow = [], lakeDeep = [], lakeSteep = [], lakeGeo = K.surf(56, 16, (u, v) => { const a = u * TAU, k = v * 1.24, x = DAM.x + DAM.ax * Math.cos(a) * LAKE.a * k + DAM.az * (Math.sin(a) * LAKE.n * k + LAKE.s), z = DAM.z + DAM.az * Math.cos(a) * LAKE.a * k - DAM.ax * (Math.sin(a) * LAKE.n * k + LAKE.s), t = across(x, z) / DAM.half; lakeFlow.push(1 - step(0.92, 1, v), up(x, z) - DAM.bow * (1 - t * t) + 0.03); { const [rd, ri] = nearest(RIVER, x, z); lakeDeep.push(Math.min(land.at(x, z), rd < wideAt(ri) + 0.3 ? LEVEL - 0.3 : 9)); } lakeSteep.push(0); return [x, 0, z]; }, true);
    const LN = lakeGeo.attributes.normal; for (let i = 0; i < LN.count; i++) LN.setXYZ(i, 0, 1, 0);
    const wLake = pour({ g: flowGeo(lakeGeo, lakeFlow, lakeDeep, lakeSteep), total: 1 }, "lake");
    /* Three sheets of water down the spillway, then the pool */
    const fallFlow = [], fallDeep = [], fallSteep = [], sheets = [];
    for (let k = 0; k < 3; k++) { const t0 = (k - 1.5) * GAP * 2 / 3 + 0.024, t1 = t0 + GAP * 2 / 3 - 0.048, N = 16; sheets.push(K.surf(4, N, (u, v) => { const y = mix(SILL + 0.06, 0.1, Math.pow(v, 0.9)), o = v < 0.08 ? mix(-0.16, 0.12, v / 0.08) : faceOut(Math.min(y, SILL)) + 0.05 + 0.03 * Math.sin(v * 3); fallFlow.push(v * 1.6, (u * 2 - 1) * 0.92); fallDeep.push(1); fallSteep.push(v < 0.1 ? 0.1 : 0.85); return wall(mix(t0 - 0.02 * v, t1 + 0.02 * v, u), o, y); })); }
    const joined = V.Clay(); sheets.forEach((g) => joined.put(g, "#FFFFFF"));
    const wFall = pour({ g: flowGeo(joined.geo(), fallFlow, fallDeep, fallSteep), total: 1.6 }, "fall");
    const poolFlow = [], poolDeep = [], poolSteep = [], pool = K.surf(6, 8, (u, v) => { const o = mix(0.62, 1.56, v), k = mix(GAP, 0.16, step(0.95, 1.5, o)); poolFlow.push(v, (u * 2 - 1) * 0.8); poolDeep.push(1); poolSteep.push(0.7 * (1 - v)); return wall(mix(-k, k, u), o, mix(0.12, CY - 0.045, v)); });
    const wPool = pour({ g: flowGeo(pool, poolFlow, poolDeep, poolSteep), total: 1 }, "stream");
    /* Foam at the foot of the spillway and where the snowmelt lands */
    const foamMat = K.mat(st, { key: "foam", rim: "0.4", wrap: "0.6" }), puff = K.blob([[0, 0, 0, 0.7], [0.4, -0.1, 0.1, 0.5], [-0.35, -0.1, 0.2, 0.55], [0.05, 0, -0.4, 0.5]], "#D9F1FB", "#FFFFFF", 12, 8);
    const foam = K.many(st, puff, foamMat, Array.from({ length: 15 }, () => [0, -5, 0, 0.01]), null, false), fm = new T.Matrix4(), fq = new T.Quaternion(), fp = new T.Vector3(), fs = new T.Vector3();
    /* Drops from the sprinklers */
    const DROPS = 26, drops = K.many(st, petal, K.mat(st, { key: "drop", rim: "1.4", frag: "diffuseColor.rgb = vec3( .62, .88, .98 );\n" }), Array.from({ length: HEADS.length * DROPS }, () => [0, -5, 0, 0.01]), null, false);
    drops.geometry.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(petal.attributes.position.count * 3).fill(1), 3));

    /* ---------- Life: chimney smoke, three ducks that arrive when the lake is full, and slow clouds ---------- */
    const smokeAt = (() => { const c = K.house.chimney, p = yard(c[0] * HOUSE.k, c[2] * HOUSE.k); return [p[0], land.at(HOUSE.x, HOUSE.z) + c[1] * HOUSE.k, p[1]]; })();
    const smoke = K.many(st, puff, foamMat, Array.from({ length: 5 }, () => [0, -5, 0, 0.01]), null, false);
    const duck = V.Clay(); swimmer(duck);
    const ducks = [0, 1, 2].map((i) => { const m = K.add(st, duck.geo(), foamMat, false); m.scale.setScalar(i ? 0.72 : 1.05); m.visible = false; return m; });

    /* The ducks' loop, along the dam (a) and upstream of it (s, n). It stays clear of the wall and its two control houses, which reach about 0.75 upstream. */
    const SWIM = { a: 0.72, n: 0.3, s: 1.5 };
    const water = [0, 1, 2, 3, 4].map(() => s("g", { class: "w" })), shown = [0, 0, 0, 0, 0], RATE = [0.75, 0.6, 0.42, 0.5, 0.6], tintC = new T.Color(), dryC = rgb("#DDD3A0"), wetC = rgb("#FFFFFF");
    const sheet = (w, k) => { w.u.grow.value = k; w.m.visible = k > 0.002; };
    let frame = 0, cropAt = -1;
    st.tick((dt, now) => {
      const t = st.calm ? 2 : now;
      water.forEach((el, i) => { const on = el.classList.contains("show") ? 1 : 0; shown[i] = st.calm ? on : !on ? 0 : i && shown[i - 1] < 0.8 ? shown[i] : Math.min(1, shown[i] + dt * RATE[i]); });   // each step waits for the water to get there
      sheet(wMelt, shown[0]); sheet(wRiver, shown[1]); wet.run.value = smooth(shown[1]);
      wet.level.value = shown[2] ? mix(LAKE.bed + 0.02, LEVEL, smooth(shown[2])) : 0; wLake.m.material.u.level.value = wet.level.value; wLake.m.visible = shown[2] > 0; wLake.m.position.y = wet.level.value + (st.calm ? 0 : Math.sin(t * 1.3) * 0.004);
      const lift = smooth(shown[3] * 3), gy = lift * 0.2; if (Math.abs(gate.position.y - gy) > 1e-4) { gate.position.y = gy; st.shadeNow(); }
      sheet(wFall, clamp(shown[3] * 3 - 0.4, 0, 1)); sheet(wPool, clamp(shown[3] * 3 - 1.2, 0, 1)); sheet(wCanal, clamp((shown[3] - 0.45) / 0.55, 0, 1));
      const boil = clamp(shown[3] * 3 - 1, 0, 1);
      for (let i = 0; i < 15; i++) { const k = (t * 0.55 + i * 0.381) % 1, p = wall((((i * 7) % 15) / 14 * 2 - 1) * GAP * 0.86, 0.74 + k * 0.26, 0.1 + Math.sin(k * Math.PI) * 0.06), z = boil * Math.sin(k * Math.PI) * (0.075 + (i % 3) * 0.02); foam.setMatrixAt(i, fm.compose(fp.set(p[0], p[1], p[2]), fq, fs.setScalar(Math.max(1e-4, z)))); }
      foam.instanceMatrix.needsUpdate = true; foam.visible = boil > 0;
      /* The field: wet soil spreads from the canal, sprinklers spray, and the plants perk up */
      soak.value = smooth(shown[4]); drops.visible = shown[4] > 0.02;
      if (drops.visible) { HEADS.forEach(([x, z], h) => { for (let i = 0; i < DROPS; i++) { const k = ((t * 0.95 + i * 0.6180 + h * 0.21) % 1), arm = i % 2 ? Math.PI : 0, a = t * 1.1 + h + arm - k * 0.75 + ((i * 37) % 10) * 0.045, far = (0.35 + ((i * 53) % 11) / 11 * 0.6) * shown[4], y = 0.6 + 0.95 * k - 1.38 * k * k; drops.setMatrixAt(h * DROPS + i, fm.compose(fp.set(x + Math.cos(a) * far * k, y, z + Math.sin(a) * far * k), fq, fs.setScalar(0.041 * (1 - k * 0.35)))); } }); drops.instanceMatrix.needsUpdate = true; }
      if (cropAt !== soak.value) { cropAt = soak.value; spots.forEach(([x, z, q], i) => { const k = smooth(clamp(cropAt * 1.9 - (FX.x1 - x) / fw * 0.9, 0, 1)), c = blend(dryC, wetC, k), size = 0.84 + q * 0.12 + 0.24 * k + 0.12 * Math.sin(k * Math.PI); crop.setMatrixAt(i, fm.compose(fp.set(x, 0.14, z), fq.setFromAxisAngle(UP, q * 6), fs.set(size, size * (0.86 + 0.14 * k), size))); crop.setColorAt(i, tintC.setRGB(c[0], c[1], c[2])); }); fq.identity(); crop.instanceMatrix.needsUpdate = true; crop.instanceColor.needsUpdate = true; if (frame % 4 === 0 || cropAt === 1) st.shadeNow(); }
      for (let i = 0; i < 5; i++) { const k = (t * 0.13 + i / 5) % 1; smoke.setMatrixAt(i, fm.compose(fp.set(smokeAt[0] + Math.sin(k * 3 + i) * 0.06 + k * k * 0.4, smokeAt[1] + k * 0.95, smokeAt[2] - k * 0.1), fq, fs.setScalar(Math.max(1e-4, (0.06 + k * 0.15) * Math.min(1, (1 - k) * 3))))); } smoke.instanceMatrix.needsUpdate = true;
      const swim = shown[2] >= 1; ducks.forEach((m, i) => { m.visible = swim; if (!swim) return; const a = t * 0.2 - i * 0.5 + 1.1, da = Math.cos(a) * SWIM.a, dn = Math.sin(a) * SWIM.n + SWIM.s, va = -Math.sin(a) * SWIM.a, vn = Math.cos(a) * SWIM.n; m.position.set(DAM.x + DAM.ax * da + DAM.az * dn, LEVEL - 0.015 + Math.sin(t * 2 + i) * 0.008, DAM.z + DAM.az * da - DAM.ax * dn); m.rotation.y = Math.atan2(DAM.ax * va + DAM.az * vn, DAM.az * va - DAM.ax * vn); });
      if (!st.calm) { sails.rotation.z -= dt * 0.45; if (++frame % 3 === 0) st.shadeNow(); }
    });
    const g = s("g", { class: "water-map" }); g.append(...water);
    const at = (p, y) => st.project(p[0], y, p[1]), mid = (l, k) => { const p = l[Math.floor((l.length - 1) * k)]; return st.project(p.x, p.y + 0.1, p.z); };
    return { g, water, spots: [at([6.5, -1.95], land.at(6.5, -1.95)), mid(RIVER, 0.66), at([DAM.x + DAM.az * 1.3 + 0.5, DAM.z - DAM.ax * 1.3 + 0.1], LEVEL), mid(CANAL, 0.6), at([(FX.x0 + FX.x1) / 2, (FX.z0 + FX.z1) / 2], 0.4)] };
  }
  const UP = new T.Vector3(0, 1, 0);
})();
