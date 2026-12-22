/* Clinic Rush's clay look: the light, the materials, and what stands outside, made with the shared clay kit
   (../shared/clay-kit.js and clay-farm.js). The furniture and what else is in each room are in rooms-cr.js.

   What is here:
   - C.begin(o) turns on a gentle light for the whole clinic, with one soft shadow. The building never moves, so its
     shadow is drawn once and kept. People have a soft shadow of their own (C.under) that leans the same way.
   - C.mat(...) is the clay material. C.grass(), C.garden() make the ground, trees, bushes, and flowers.
   - C.OUTDOOR holds the ambulance, the fountain, and the other pieces outside the rooms.
   - C.stand(...) is what holds a clock, a screen, or a poster up on a wall. */
(function () {
  const V = KIT.vg3d, T = window.THREE, K = V && V.clay;
  if (!K || !K.fine) return;
  const C = KIT.crClay = {}, TAU = Math.PI * 2;
  const SLATE = "#5F7884", TEAL = "#6FBFB6", WOOD = "#D3A06B", WOOD2 = "#BC8752";

  /* ---------- Light ---------- */
  const FROM = [-9, 15, 6.5];
  let blot = null;   // the soft shadow under a person (C.under)
  C.begin = function (o) {
    const st = C.st = { renderer: o.renderer, scene: o.scene, sun: o.sun, keep: o.keep, wind: { value: 0 }, calm: o.calm, skin: true, add: (m) => o.scene.add(m) };
    const far = Math.hypot(o.W, o.H) / 2 + 3;
    K.light(st, { sun: 0.8, fill: 0.55, sunColor: "#FFEBD0", sky: "#D3E4FA", ground: "#CDBBA0", from: FROM.map((v) => v * 2.2), at: [o.W / 2, 0, o.H / 2], box: [-far, far, -far * 0.92, far * 0.92], map: 2048, soft: 1.5 });
    const cam = st.sun.shadow.camera; cam.near = 1; cam.far = 90; cam.updateProjectionMatrix();
    st.sun.shadow.bias = -0.0009; st.sun.shadow.normalBias = 0.09;
    const sky = new T.Color("#7FB565"); o.scene.background = sky;
    return st;
  };
  /* The same light for one scene on the small stage engine (../shared/vg3d.js): Daily Job, Endless Shift, and Waiting Room.
     Call it after st.view(). o.at is the middle of the scene, and o.box is how far its shadows reach: [left, right, bottom, top].
     It also puts down the hallway's checked floor. */
  C.scene = function (st, o) {
    blot = null; C.st = st;
    K.scene(st, { sun: 0.8, fill: 0.55, sunColor: "#FFEBD0", sky: "#D3E4FA", ground: "#CDBBA0", from: FROM, at: o.at, box: o.box, soft: 1.8, air: "#E4EAE6", near: o.near || 24, far: o.far || 78 });
    /* Painted walls and floors are cleaner than the farm's clay, as they are in the shifts */
    st.mats.hard = C.mat({});
    st.skin = (tex) => { const m = C.mat({ plain: true, map: tex, key: "clinicmat" }); m.transparent = true; m.depthWrite = false; return m; };
    const g = st.keep(new T.PlaneGeometry(120, 120)); g.rotateX(-Math.PI / 2);
    const m = new T.Mesh(g, K.mat(st, { plain: true, key: "clinichall", rim: "0.0", frag: "float ckT = mod( floor( vCk.x ) + floor( vCk.z ), 2.0 ); diffuseColor.rgb = vec3( .90, .925, .905 ) + .03 * ckT;\n" }));
    m.position.y = -0.02; m.userData.noCast = true; m.renderOrder = 2; st.add(m);
  };
  C.mat = (o) => K.mat(C.st, Object.assign({ rim: "0.16", wrap: "0.22", key: "clinic", frag: "diffuseColor.rgb *= 0.975 + 0.05 * texture2D( ckNoise, vCk.xz * 0.35 + vCk.y * 0.21 ).g;\n" }, o));
  C.floor = (map) => K.ground(C.st, { map, wrap: 0.22, key: "clinicmap", frag: "if ( diffuseColor.a < .5 ) discard;\n" });
  C.shade = (W, H) => K.shade(C.st, [-13, W + 13, -12, H + 12]);
  /* Pictures drawn on a canvas (signs, screens) keep their own colors under the new light */
  C.picture = (tex) => { tex.encoding = T.sRGBEncoding; return tex; };
  C.flat = (m) => { m.color.convertSRGBToLinear(); return m; };

  /* A soft shadow under a person, stretched away from the sun */
  C.under = function (keep) {
    if (!blot || blot.owner !== C.st) {
      const c = document.createElement("canvas"); c.width = 128; c.height = 64;
      const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, "rgba(38,34,56,.62)"); r.addColorStop(0.45, "rgba(38,34,56,.42)"); r.addColorStop(1, "rgba(38,34,56,0)");
      g.setTransform(1.72, 0, 0, 0.86, 4, 4.5); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
      const geo = keep(new T.PlaneGeometry(1.5, 0.78)); geo.translate(0.36, 0, 0);
      blot = { owner: C.st, geo, mat: keep(new T.MeshBasicMaterial({ map: C.picture(keep(new T.CanvasTexture(c))), transparent: true, depthWrite: false })) };
    }
    const turn = new T.Group(), m = new T.Mesh(blot.geo, blot.mat);
    m.rotation.x = -Math.PI / 2; turn.add(m); turn.position.y = 0.045; turn.renderOrder = 1;
    turn.lean = Math.atan2(-FROM[2], -FROM[0]);   // the way shadows fall
    turn.rotation.y = -turn.lean;
    return turn;
  };

  /* ---------- Outside ---------- */
  C.grass = function (W, H) {
    const g = C.st.keep(new T.PlaneGeometry(W + 120, H + 120)); g.rotateX(-Math.PI / 2);
    const m = new T.Mesh(g, K.ground(C.st, { key: "clinicgrass", wrap: 0.1, frag: `
      vec3 a = texture2D( ckNoise, vCk.xz * .13 ).rgb, b = texture2D( ckNoise, vCk.xz * .045 + .3 ).rgb;
      vec3 c = mix( vec3( .47, .67, .33 ), vec3( .60, .77, .39 ), smoothstep( .25, .75, b.r + ( a.g - .5 ) * .25 ) );
      diffuseColor.rgb = c * ( .985 + .03 * smoothstep( .35, .7, a.b ) );
    ` }));
    m.position.set(W / 2, -0.03, H / 2); m.renderOrder = 3;
    return m;
  };
  /* list: [kind, x, z, size, turn (0 to 1)] with kind "tree", "bush", or "flower". The trees and bushes sway, so they are one
     mesh of their own, which spread() cuts into squares. The flowers go on mold with the rest of the clinic. */
  C.garden = function (list, mold, spread) {
    const trees = [["#2F7340", "#93C95E"], ["#3B7D3E", "#A9D266"], ["#2C6B4B", "#7FBF6B"]].map(([a, b], i) => tree(i + 3, a, b));
    const bushes = [["#3A7A3C", "#92C85C"], ["#35764A", "#86C274"]].map(([a, b], i) => K.bush(4 + i * 5, a, b).geo());
    const flowers = [["#FFF6E4", 0], ["#F79DB4", 1], ["#FFD45E", 2]].map(([c, i]) => posy(c, i)), KIND = { tree: trees, bush: bushes, flower: flowers }, green = V.Clay(), n = {};
    list.forEach(([kind, x, z, size, turn]) => { const set = KIND[kind], i = (n[kind] = (n[kind] || 0) + 1) % set.length; (kind === "flower" ? mold : green).put(set[i], null, x, 0, z, turn * TAU, 0, 0, size); });
    spread(green.geo(), C.mat({ key: "clinicleaf", rim: "0.4", wrap: "0.3", sway: 0.012 }), 9);
  };
  /* A round shade tree about 1 tall. Lighter to draw than the farm's oak, because a clinic has many. */
  const tree = (seed, dark, lite) => {
    const r = V.rnd(seed), b = V.Clay(), l = [[0, 0.02, 0, 0.27]];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r() * 0.5; l.push([Math.cos(a) * 0.22, -0.05 + r() * 0.1, Math.sin(a) * 0.22, 0.16 + r() * 0.05]); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + r(); l.push([Math.cos(a) * 0.12, 0.17 + r() * 0.04, Math.sin(a) * 0.12, 0.16 + r() * 0.03]); }
    b.put(K.turn([[0.05, 0.4], [0.06, 0.16], [0.1, 0]], 7), "#8A5F40").put(K.blob(l, dark, lite, 20, 12), null, 0, 0.6, 0);
    return b.geo();
  };
  const posy = (color, seed) => {
    const b = V.Clay(), r = V.rnd(seed + 2), petal = K.surf(6, 3, (u, v) => { const a = u * TAU, p = v * Math.PI; return [Math.cos(a) * Math.sin(p), Math.cos(p), -Math.sin(a) * Math.sin(p)]; }, true);
    b.put(petal, "#5E9E4A", 0, 0.02, 0, 0, 0, 0, 0.36, 0.06, 0.36);
    for (let f = 0; f < 3; f++) { const a = f / 3 * TAU + r(), d = f ? 0.22 : 0.08, x = Math.cos(a) * d, z = Math.sin(a) * d; for (let i = 0; i < 4; i++) { const t = i / 4 * TAU; b.put(petal, color, x + Math.cos(t) * 0.075, 0.13, z + Math.sin(t) * 0.075, 0, 0, 0, 0.066, 0.03, 0.066); } b.put(petal, "#F2A93B", x, 0.15, z, 0, 0, 0, 0.04, 0.035, 0.04); }
    return b.geo();
  };

  /* ---------- Shapes the rooms and the garden share ---------- */
  C.cyl = (r, h, n) => K.turn([[0, h], [r * 0.8, h], [r, h - Math.min(0.02, h * 0.2)], [r, Math.min(0.02, h * 0.2)], [r * 0.8, 0], [0, 0]], n || 12);
  let ballG; C.round = () => ballG || (ballG = K.surf(14, 9, (u, v) => { const a = u * TAU, p = v * Math.PI; return [Math.cos(a) * Math.sin(p), Math.cos(p), -Math.sin(a) * Math.sin(p)]; }, true));
  const { cyl, round } = C;

  /* ---------- Pieces outside the rooms. Each stands on y = 0. ---------- */
  const STONE = "#DAD6CC", WATER = "#7EC4D6", RED = "#D9483F", CREAM = "#FBF7EE", GLASS = "#8FCBE0", TIRE = "#4A4F57";
  C.OUTDOOR = {
    /* The garden fountain. In the game, water drops fall from its bowl. */
    fountain(b) {
      b.put(K.turn([[0, 0.5], [1.06, 0.5], [1.08, 0.58], [1.16, 0.62], [1.25, 0.57], [1.27, 0.48], [1.2, 0.4], [1.2, 0.12], [1.3, 0.06], [1.3, 0]], 32, (u, v) => (v < 0.17 ? K.rgb(WATER) : K.rgb(STONE))), null);
      b.put(K.turn([[0.13, 1.3], [0.15, 1.1], [0.22, 0.95], [0.16, 0.8], [0.24, 0.6], [0.3, 0.48]], 16), STONE).put(K.turn([[0, 1.42], [0.44, 1.42], [0.47, 1.47], [0.55, 1.46], [0.52, 1.36], [0.3, 1.25], [0.12, 1.22]], 24, (u, v) => (v < 0.2 ? K.rgb(WATER) : K.rgb(STONE))), null).put(round(), "#BFE6EE", 0, 1.48, 0, 0, 0, 0, 0.13, 0.12, 0.13);
    },
    /* The ambulance. Its nose points to -z. */
    ambulance(b) {
      b.box("#8C959B", 1.5, 0.2, 3.5, 0, 0.36, -0.05, 0, 0, 0, 0.06);
      b.box(CREAM, 1.72, 1.42, 2.5, 0, 1.08, 0.5, 0, 0, 0, 0.2).box(CREAM, 1.62, 0.62, 1.4, 0, 0.7, -1.2, 0, 0, 0, 0.2).box(CREAM, 1.54, 0.72, 0.95, 0, 1.2, -0.98, 0, 0, 0, 0.24);
      b.box(GLASS, 1.32, 0.42, 0.1, 0, 1.22, -1.43, 0, 0.14, 0, 0.045); [-1, 1].forEach((k) => b.box(GLASS, 0.06, 0.38, 0.5, k * 0.76, 1.24, -1.0, 0, 0, 0, 0.028).box(GLASS, 0.05, 0.36, 0.8, k * 0.85, 1.42, 0.55, 0, 0, 0, 0.024));
      b.box(RED, 1.76, 0.2, 2.36, 0, 0.78, 0.5, 0, 0, 0, 0.03).box(RED, 1.65, 0.17, 1.2, 0, 0.78, -1.14, 0, 0, 0, 0.03);
      [[RED, -0.36], ["#3F78BE", 0.36]].forEach(([c, x]) => b.box(c, 0.6, 0.17, 0.28, x, 1.64, -0.92, 0, 0, 0, 0.07)); b.box("#8C959B", 1.4, 0.07, 0.32, 0, 1.55, -0.92, 0, 0, 0, 0.02);
      b.box(RED, 0.24, 0.05, 0.8, 0, 1.79, 0.55, 0, 0, 0, 0.02).box(RED, 0.8, 0.05, 0.24, 0, 1.79, 0.55, 0, 0, 0, 0.02);
      [-1, 1].forEach((k) => [-1.18, 1.1].forEach((z) => b.put(cyl(0.34, 0.24, 18), TIRE, k > 0 ? 0.64 : -0.88, 0.34, z, 0, 0, -Math.PI / 2).put(cyl(0.17, 0.26, 12), "#DCE3E6", k > 0 ? 0.65 : -0.91, 0.34, z, 0, 0, -Math.PI / 2)));
      [-0.58, 0.58].forEach((x) => b.put(round(), "#FFE38A", x, 0.68, -1.88, 0, 0, 0, 0.13, 0.13, 0.06).put(round(), RED, x, 0.95, 1.74, 0, 0, 0, 0.09, 0.09, 0.05));
      b.box(TIRE, 1.6, 0.15, 0.2, 0, 0.4, -1.88, 0, 0, 0, 0.06).box(TIRE, 1.6, 0.15, 0.2, 0, 0.4, 1.74, 0, 0, 0, 0.06).box("#D5DADC", 0.03, 1.0, 0.04, 0, 1.14, 1.745, 0, 0, 0, 0.01);
    },
    /* The hand-cleaning station that hangs on a hallway wall. Its front faces +z. */
    handClean(b) { b.box("#FFFFFF", 0.32, 0.42, 0.18, 0, 0.96, 0, 0, 0, 0, 0.06).box(TEAL, 0.22, 0.11, 0.15, 0, 0.73, 0.03, 0, 0, 0, 0.04).put(round(), "#3F78BE", 0, 1.03, 0.085, 0, 0, 0, 0.07, 0.07, 0.03); },
    /* A garden bench, facing +z */
    parkbench(b) {
      [-0.72, 0.72].forEach((x) => b.box(SLATE, 0.09, 0.4, 0.5, x, 0.22, 0, 0, 0, 0, 0.03).box(SLATE, 0.09, 0.56, 0.09, x, 0.62, -0.24, 0, -0.18, 0, 0.03));
      [-0.16, 0.0, 0.16].forEach((z) => b.box(WOOD, 1.72, 0.07, 0.13, 0, 0.44, z + 0.02, 0, 0, 0, 0.025)); [0.62, 0.8].forEach((y, i) => b.box(WOOD, 1.72, 0.13, 0.06, 0, y, -0.22 - i * 0.035, 0, -0.18, 0, 0.025));
    },
    /* A round stone bed of flowers. n turns the colors. */
    flowerbed(b, n) {
      b.put(K.turn([[0, 0.27], [0.49, 0.27], [0.5, 0.31], [0.57, 0.3], [0.59, 0.24], [0.55, 0]], 24, (u, v) => (v < 0.2 ? K.rgb("#6B4A36") : K.rgb("#C48D64"))), null).put(K.blob([[0, 0, 0, 0.3], [0.2, -0.04, 0.1, 0.2], [-0.16, -0.04, 0.16, 0.2], [0.02, -0.05, -0.22, 0.2]], "#3F8245", "#86C25E", 14, 7), null, 0, 0.33, 0);
      for (let f = 0; f < 6; f++) { const a = f / 6 * TAU + n, x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.3; b.put(K.bit(), ["#F4A6BC", "#F6D365", "#FFF6E4", "#E58FB0"][(f + n) % 4], x, 0.5, z, 0, 0, 0, 0.12, 0.075, 0.12).put(K.bit(), "#F2A93B", x, 0.565, z, 0, 0, 0, 0.045, 0.03, 0.045); }
    }
  };

  /* What holds a clock, a screen, or a poster up: a thick frame on a base that rests on top of the wall, tipped back to face
     the camera. Everything on a wall uses this, so nothing floats. Gives back where the picture goes. */
  const HOLD = { clock: [1.0, 1.0, "#3E8F88", 0.56], screen: [1.5, 0.66, "#33454B", 0.8], poster: [1.2, 0.8, WOOD2, 0.86] }, TIP = 0.62;
  C.stand = function (b, kind, x, y, z) {
    const [w, h, c, wide] = HOLD[kind], up = 0.16, mid = up + h / 2 * Math.cos(TIP), back = 0.24 - h / 2 * Math.sin(TIP);
    const at = new T.Matrix4().makeRotationX(-TIP).setPosition(x, y + mid, z + back);
    b.at(x, y, z, 0, 1, () => b.box(c, wide, 0.12, 0.62, 0, 0.04, 0.02, 0, 0, 0, 0.045).box(c, wide * 0.4, mid * 0.8, 0.14, 0, mid * 0.4, back - 0.17, 0, 0, 0, 0.04));
    b.under(at, () => {
      if (kind === "clock") b.put(K.turn([[0, 0], [0.44, 0], [0.5, -0.05], [0.5, -0.13], [0.44, -0.18], [0, -0.18]], 28), c, 0, 0, -0.01, 0, Math.PI / 2);
      else b.box(kind === "poster" ? WOOD : c, w + 0.1, h + 0.1, 0.12, 0, 0, -0.065, 0, 0, 0, 0.045);
    });
    return at;
  };
})();
