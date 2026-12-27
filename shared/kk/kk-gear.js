/* Builds a finished character from a cast entry (cast.js): the KayKit person from lib/kk-rig.js plus its
   details, hat, face, badge, and tools, all made in code. Used by the reference viewer and by the games,
   so a character looks the same everywhere. Needs three.js, kaykit data, kk-rig.js, and KIT.vg3d (the shape builder).
   KIT.kkBuild(THREE, castEntry, material, pose, opt) returns a group with .play(clip, frame).

   The clay look (since 2026-12-22): a person given a material made by the clay kit (V.clay.mat, or st.mats.hard after
   V.clay.scene) gets a face that shows feelings, rounder hats, hair, and sleeves, and gear joined into fewer pieces.
   opt.clay = true or false chooses for them. With any other material a person looks as before. In the clay look:
   - k.play makes the person blink while they stand, and smile wide when they cheer or wave.
   - k.mood(name) holds one feeling: "calm", "happy", "thinking", "kind" (a gentle "nice try"), or "proud".
     Call k.play after it, because the head tilts too. k.mood(null) goes back to choosing by itself. */
(function () {
  const V = KIT.vg3d;
  let T = window.THREE, mat = null, clay = false;
  /* ---------- Gear made in code ----------
     Everything is built where it sits on the T-pose, then fixed to one joint so it follows every pose.
     The hands hang down in most poses, so a tool that should stand upright is built lying along the arm. */
  const shade = (hex, k) => { const c = new T.Color(hex); c.multiplyScalar(k); return "#" + c.getHexString(); };
  const B = () => V.Builder(), mesh = (b) => new T.Mesh(b.geo(), mat);
  /* Add a piece inside a holder that sits at its grip, so turning the holder swings the piece from the hand */
  const atGrip = (g, piece, x, y, z) => { const hold = new T.Group(); hold.position.set(x, y, z); piece.position.set(-x, -y, -z); hold.add(piece); g.add(hold); return hold; };
  const lam = (color) => new T.MeshLambertMaterial({ color });
  const Q = Math.PI / 2;
  /* Measurements of the KayKit bodies in the T-pose */
  const BRIM = 1.88;                               // hat line: above the eyebrows, below the top of the hair
  const EYE = { y: 1.605, x: 0.25, z: 0.47 };
  const RS = [-0.883, 1.049, 0], LS = [0.883, 1.049, 0];   // the hand slots. A held tool points forward (+z) from here, like the pack's own props.
  /* The front (or back) of the torso at a height and a distance from the center line */
  const zf = (c, y, x) => KIT.kkTorsoZ(y == null ? 1.0 : y, x || 0, c.kk.torso), zb = (c, y, x) => KIT.kkTorsoZ(y == null ? 1.0 : y, x || 0, c.kk.torso, true);
  /* ---------- Details drawn on the torso ----------
     A Cloth collects flat pieces that lie on the torso's surface (pockets, collars, zippers, stripes, an apron).
     They are worn, not attached, so they bend with the body. Sizes are in T-pose units; x is across, y is height. */
  function Cloth(c) {
    const P = [], N = [], C = [], col = new T.Color(), t = c.kk.torso;
    const at = (x, y, off, back) => {
      const [rx, rz] = KIT.kkTorsoAt(y, t), xx = Math.max(-rx * 0.985, Math.min(rx * 0.985, x)), z = rz * Math.sqrt(1 - (xx * xx) / (rx * rx));
      let nx = xx / (rx * rx), nz = z / (rz * rz); const l = Math.hypot(nx, nz); nx /= l; nz /= l; const s = back ? -1 : 1;
      return [xx + nx * off, y, s * (z + nz * off), nx, 0, s * nz];
    };
    const me = {
      /* a flat piece with straight edges. pts go around its outline. off is how far it stands off the body. */
      patch(pts, color, off, back) {
        let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; });
        if ((area > 0) === !!back) pts = pts.slice().reverse();
        const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length, n = 5;
        col.set(color);
        const put = (x, y) => { const v = at(x, y, off == null ? 0.008 : off, back); P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); C.push(col.r, col.g, col.b); };
        pts.forEach((p, i) => {
          const q = pts[(i + 1) % pts.length], pt = (u, v) => [cx + (p[0] - cx) * u + (q[0] - cx) * v, cy + (p[1] - cy) * u + (q[1] - cy) * v];
          for (let a = 0; a < n; a++) for (let b = 0; b < n - a; b++) {
            const A = pt(a / n, b / n), B2 = pt((a + 1) / n, b / n), D = pt(a / n, (b + 1) / n);
            put(A[0], A[1]); put(B2[0], B2[1]); put(D[0], D[1]);
            if (a + b < n - 1) { const E = pt((a + 1) / n, (b + 1) / n); put(B2[0], B2[1]); put(E[0], E[1]); put(D[0], D[1]); }
          }
        });
        return me;
      },
      rect(x0, x1, y0, y1, color, off, back) { return me.patch([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], color, off, back); },
      dot(x, y, r, color, off, back) { const pts = []; for (let k = 0; k < 8; k++) pts.push([x + Math.cos(k * Math.PI / 4) * r, y + Math.sin(k * Math.PI / 4) * r]); return me.patch(pts, color, off == null ? 0.014 : off, back); },
      done(g) { if (!P.length) return; const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute("normal", new T.BufferAttribute(new Float32Array(N), 3)); geo.setAttribute("color", new T.BufferAttribute(new Float32Array(C), 3)); g.wear(geo); }
    };
    return me;
  }
  const DETAILS = {
    /* Necklines sit just below the chin. The skin or shirt inside a neckline runs on up the neck (to y 1.29), so no band
       of the top's color shows between it and the chin (Chris, 2026-12-13). */
    vneck(w, c) { const o = c.kk.colors; w.patch([[-0.15, 1.16], [0.15, 1.16], [0, 0.93]], shade(o.top, 0.84), 0.006).patch([[-0.1, 1.29], [0.1, 1.29], [0.115, 1.16], [0, 0.975], [-0.115, 1.16]], o.skin, 0.01); },
    crew(w, c) { const o = c.kk.colors; w.patch([[-0.14, 1.16], [0.14, 1.16], [0.1, 1.04], [0, 1.0], [-0.1, 1.04]], shade(o.top, 0.84), 0.006).patch([[-0.1, 1.29], [0.1, 1.29], [0.11, 1.16], [0.075, 1.065], [0, 1.035], [-0.075, 1.065], [-0.11, 1.16]], o.skin, 0.01); },
    hippockets(w, c) { const d = shade(c.kk.colors.top, 0.88); [-1, 1].forEach((s) => w.rect(s * 0.09, s * 0.25, 0.54, 0.68, d, 0.006)); },
    lapels(w, c) {
      const o = c.kk.colors, d = shade(o.top, 0.88), hem = c.kk.torso.hem;
      w.patch([[-0.1, 1.29], [0.1, 1.29], [0.12, 1.16], [0, 0.88], [-0.12, 1.16]], o.trim, 0.006);
      [-1, 1].forEach((s) => w.patch([[s * 0.12, 1.16], [s * 0.23, 1.16], [s * 0.2, 1.02], [0, 0.86]], d, 0.012));
      w.rect(-0.01, 0.01, hem + 0.01, 0.87, shade(o.top, 0.74), 0.006);
    },
    buttons(w, c) { const o = c.kk.colors, hem = c.kk.torso.hem, n = hem < 0.4 ? 3 : 2; for (let k = 0; k < n; k++) w.dot(0.05, 0.8 - k * 0.13, 0.024, shade(o.top, 0.62)); },
    coatpockets(w, c) { const d = shade(c.kk.colors.top, 0.88), hem = c.kk.torso.hem, y = Math.max(hem + 0.05, 0.45); [-1, 1].forEach((s) => w.rect(s * 0.12, s * 0.27, y, y + 0.03, d, 0.01)); },
    collar(w, c) { const o = c.kk.colors; [-1, 1].forEach((s) => w.patch([[s * 0.005, 1.0], [s * 0.19, 1.07], [s * 0.19, 1.17], [s * 0.005, 1.17]], o.trim, 0.012)); },
    placket(w, c) { const o = c.kk.colors, d = shade(o.top, 0.84); w.rect(-0.03, 0.03, 0.84, 1.02, d, 0.005).dot(0, 0.95, 0.017, o.trim).dot(0, 0.88, 0.017, o.trim); },
    zip(w, c) { const o = c.kk.colors, t = c.kk.torso; w.rect(-0.014, 0.014, t.hem + 0.005, 1.16, shade(o.top, 0.62), 0.006).rect(-0.022, 0.022, 1.02, 1.06, "#C9D2DA", 0.012); },
    patch(w, c) { const o = c.kk.colors; w.rect(-0.25, -0.1, 0.94, 1.03, o.accent, 0.008); },
    /* ----- For everyday clothes (neighbors and patients), so two people in the same cut of shirt still differ ----- */
    /* pocket: one chest pocket on the wearer's left */
    pocket(w, c) { const d = shade(c.kk.colors.top, 0.84); w.rect(0.1, 0.25, 0.86, 1.0, d, 0.006).rect(0.1, 0.25, 0.985, 1.005, shade(c.kk.colors.top, 0.7), 0.009); },
    /* print: a round badge printed on the chest, in the accent color */
    print(w, c) { const o = c.kk.colors; w.dot(0, 0.86, 0.11, o.accent || "#FFFFFF", 0.006).dot(0, 0.86, 0.065, shade(o.top, 0.8), 0.009); },
    /* cardigan: open down the front over a shirt of the trim color, with a row of buttons */
    cardigan(w, c) { const o = c.kk.colors, hem = c.kk.torso.hem; w.patch([[-0.1, 1.29], [0.1, 1.29], [0.13, 1.16], [0.07, hem + 0.01], [-0.07, hem + 0.01], [-0.13, 1.16]], o.trim, 0.006); [0.62, 0.76, 0.9].forEach((y) => w.dot(0.105, y, 0.02, shade(o.top, 0.62))); },
    legpockets(w, c) { const d = shade(c.kk.colors.top, 0.86); [-1, 1].forEach((s) => w.rect(s * 0.1, s * 0.25, 0.42, 0.54, d, 0.006)); }
  };
  /* Half a ball, flat side down: the crown of a hat */
  const dome = (color, w, hgt, d, y, z) => { const m = new T.Mesh(new T.SphereGeometry(0.5, 20, 10, 0, Math.PI * 2, 0, Q), lam(color)); m.scale.set(w, hgt * 2, d); m.position.set(0, y, z || 0); return m; };
  const group = (...kids) => { const o = new T.Group(); kids.forEach((k) => o.add(k)); return o; };
  const KKX = {
    /* ----- Head ----- */
    sunhat(g) { g.attach(group(dome("#EDCB82", 1.16, 0.4, 1.2, BRIM + 0.02), mesh(B().p("cyl", "#E8C170", 2.05, 0.07, 2.05, 0, BRIM, 0, 0, -0.06).p("cyl", "#C9503F", 1.26, 0.11, 1.3, 0, BRIM + 0.08, 0))), "head"); },
    cap(g, c) { const col = c.cap || "#2F8F92"; g.attach(group(dome(col, 1.16, 0.4, 1.2, BRIM), mesh(B().p("cyl", col, 1.18, 0.06, 1.22, 0, BRIM, 0).p("cyl", shade(col, 0.9), 0.92, 0.06, 0.72, 0, BRIM - 0.01, 0.56, 0, 0.1).p("ball", shade(col, 0.85), 0.12, 0.08, 0.12, 0, BRIM + 0.4, 0))), "head"); },
    hardhat(g, c) {
      const col = c.hat || "#FFC83D";
      g.attach(group(dome(col, 1.2, 0.42, 1.26, BRIM), mesh(B().p("cyl", col, 1.36, 0.06, 1.42, 0, BRIM, 0).p("cyl", col, 0.96, 0.06, 0.66, 0, BRIM - 0.01, 0.5, 0, 0.12).p("box", shade(col, 0.88), 0.16, 0.1, 0.78, 0, BRIM + 0.4, 0))), "head");
    },
    /* A welding helmet flipped up: a curved shield that hinges at the temples, with a headband */
    weldmask(g) {
      const shell = lam("#546E7A"); shell.side = T.DoubleSide;
      const visor = new T.Group(), sh = new T.Mesh(new T.CylinderGeometry(0.64, 0.56, 0.8, 18, 1, true, -1.25, 2.5), shell); sh.position.set(0, -0.14, 0); visor.add(sh);
      const win = new T.Mesh(new T.CylinderGeometry(0.66, 0.65, 0.2, 10, 1, true, -0.42, 0.84), lam("#1B2327")); win.position.set(0, 0.0, 0); visor.add(win);
      visor.position.set(0, EYE.y + 0.12, 0); visor.rotation.x = -1.0;
      g.attach(group(visor, mesh(B().p("cyl", "#37474F", 1.2, 0.1, 1.24, 0, BRIM + 0.02, 0).p("cyl", "#263238", 0.12, 0.14, 0.12, 0.6, EYE.y + 0.12, 0, 0, 0, Q).p("cyl", "#263238", 0.12, 0.14, 0.12, -0.6, EYE.y + 0.12, 0, 0, 0, Q))), "head");
    },
    goggles(g) { const b = B().p("cyl", "#3A3F4A", 1.11, 0.06, 1.09, 0, EYE.y + 0.02, -0.02).p("box", "#3A3F4A", 0.16, 0.06, 0.05, 0, EYE.y, EYE.z + 0.05); [-1, 1].forEach((sd) => b.p("cyl", "#3A3F4A", 0.28, 0.1, 0.28, sd * EYE.x, EYE.y, EYE.z + 0.03, 0, Q).p("cyl", "#BFE6F7", 0.2, 0.05, 0.2, sd * EYE.x, EYE.y, EYE.z + 0.07, 0, Q)); g.attach(mesh(b), "head"); },
    glasses(g) {
      const o = new T.Group(), dark = lam("#3A3F4A");
      [-1, 1].forEach((sd) => {
        const r = new T.Mesh(new T.TorusGeometry(0.14, 0.026, 8, 20), dark); r.position.set(sd * EYE.x, EYE.y, EYE.z + 0.06); o.add(r);
        const arm = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.5, 6), dark); arm.rotation.x = Q; arm.position.set(sd * 0.47, EYE.y + 0.03, EYE.z - 0.2); arm.rotation.y = 0; o.add(arm);
        const hinge = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.1, 6), dark); hinge.rotation.z = Q; hinge.position.set(sd * 0.43, EYE.y + 0.03, EYE.z + 0.05); o.add(hinge);
      });
      const br = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 0.24, 6), dark); br.rotation.z = Q; br.position.set(0, EYE.y + 0.03, EYE.z + 0.07); o.add(br);
      g.attach(o, "head");
    },
    /* ----- Hair and head pieces for everyday people. The pack has five heads, so these are what make two people
       with the same head look different. Hair pieces take the person's hair color. The others take a color from
       the entry's "tint" list, for example tint: { beanie: "#C0607B" }. Each is one mesh on the shared material. ----- */
    /* bun: a round bun on the crown */
    bun(g, c) { const h = c.kk.colors.hair; g.attach(mesh(B().p("ball", h, 0.4, 0.36, 0.4, 0, 2.2, -0.2).p("cyl", shade(h, 0.8), 0.3, 0.05, 0.3, 0, 2.07, -0.17, 0, -0.5)), "head"); },
    /* ponytail: tied at the back of the head, hanging to the shoulders */
    ponytail(g, c) { const h = c.kk.colors.hair, tie = (c.tint && c.tint.tie) || "#D9604F"; g.attach(mesh(B().p("ball", tie, 0.22, 0.17, 0.2, 0, 2.0, -0.5).seg(h, [0, 2.0, -0.56], [0, 1.74, -0.66], 0.26, "ball").seg(h, [0, 1.76, -0.66], [0, 1.4, -0.58], 0.19, "ball")), "head"); },
    /* puffs: two round puffs high on the sides */
    puffs(g, c) { const h = c.kk.colors.hair, b = B(); [-1, 1].forEach((s) => b.p("ball", h, 0.42, 0.42, 0.42, s * 0.44, 2.14, -0.08)); g.attach(mesh(b), "head"); },
    /* braids: two braids from behind the ears to the shoulders, each tied at the end */
    braids(g, c) { const h = c.kk.colors.hair, tie = (c.tint && c.tint.tie) || "#EDB84A", b = B(); [-1, 1].forEach((s) => { for (let k = 0; k < 4; k++) b.p("ball", h, 0.17, 0.2, 0.17, s * (0.5 + k * 0.012), 1.62 - k * 0.14, -0.2 + k * 0.02); b.p("ball", tie, 0.13, 0.08, 0.13, s * 0.54, 1.1, -0.13).p("ball", h, 0.12, 0.14, 0.12, s * 0.545, 1.02, -0.125); }); g.attach(mesh(b), "head"); },
    /* shorthair: short hair for the bald head (the Barbarian), so the bearded face can have hair too.
       It is one cap that follows the shape of the head. Its edge is the hairline: level across the forehead above
       the eyebrows, down to the tops of the ears at the sides, and down to the nape at the back. */
    shorthair(g, c) {
      const h = new T.Color(c.kk.colors.hair), AROUND = 28, UP = 6, P = [], C = [], I = [];
      const ease = (lo, hi, t) => { t = Math.min(1, Math.max(0, (t - lo) / (hi - lo))); return t * t * (3 - 2 * t); };
      const edge = (a) => { const t = Math.abs(a > Math.PI ? a - 2 * Math.PI : a); return 1.93 - 0.26 * ease(0.6, 1.4, t) - 0.21 * ease(1.75, 2.8, t); };   // the hairline at each turn around the head (0 is the front): level across the forehead, down to the ears, then down to the nape
      const out = (y) => y < 1.75 ? 0.505 : 0.505 * Math.pow(Math.max(0, 1 - Math.pow((y - 1.75) / 0.49, 2.4)), 1 / 2.4);   // the head at each height, plus the thickness of the hair
      const put = (a, r, y) => { P.push(Math.sin(a) * r, y, 0.015 + Math.cos(a) * r); C.push(h.r, h.g, h.b); };
      for (let i = 0; i < AROUND; i++) {
        const a = (i / AROUND) * Math.PI * 2, y0 = edge(a);
        put(a, out(y0) - 0.1, y0 + 0.01); put(a, out(y0) - 0.03, y0);                               // a rounded edge that tucks in to the head
        for (let k = 0; k <= UP; k++) { const y = y0 + 0.04 + (2.24 - y0 - 0.04) * Math.sin((k / UP) * Q); put(a, out(y), y); }
      }
      const N = UP + 3;
      for (let i = 0; i < AROUND; i++) for (let k = 0; k < N - 1; k++) { const p = i * N + k, q = ((i + 1) % AROUND) * N + k; I.push(p, q, p + 1, q, q + 1, p + 1); }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(P, 3)); geo.setAttribute("color", new T.Float32BufferAttribute(C, 3)); geo.setIndex(I); geo.computeVertexNormals();
      g.attach(new T.Mesh(geo, mat), "head");
    },
    /* wavyshort and wavylong: wavy hair, made for Austin and Emma. They have one look, in SOFT below. */
    wavyshort(g, c) { if (V.clay) SOFT.wavyshort(g, c); },
    wavylong(g, c) { if (V.clay) SOFT.wavylong(g, c); },
    /* mustache: for the clean-shaven heads */
    mustache(g, c) { const h = c.kk.colors.hair, b = B(); [-1, 1].forEach((s) => b.p("ball", h, 0.19, 0.075, 0.08, s * 0.072, 1.437, 0.452, 0, s * 0.2, s * -0.24)); g.attach(mesh(b), "head"); },
    /* beanie: a knit cap with a folded cuff and a pom-pom */
    beanie(g, c) { const col = (c.tint && c.tint.beanie) || "#C0607B"; g.attach(group(dome(col, 1.16, 0.5, 1.2, BRIM), mesh(B().p("cyl", shade(col, 0.82), 1.27, 0.17, 1.31, 0, BRIM + 0.04, 0).p("ball", shade(col, 1.25), 0.22, 0.22, 0.22, 0, BRIM + 0.52, 0))), "head"); },
    /* ----- Chest ----- */
    /* hood: the hood of a hooded sweatshirt, lying on the back of the shoulders */
    hood(g, c) { const col = c.kk.colors.top, b = B(); b.p("ball", shade(col, 0.92), 0.62, 0.34, 0.4, 0, 1.2, -0.3, 0, -0.35).p("ball", shade(col, 0.74), 0.4, 0.2, 0.22, 0, 1.27, -0.27, 0, -0.35); [-1, 1].forEach((s) => b.seg("#F4F1EA", [s * 0.07, 1.14, zf(c, 1.14, 0.07) + 0.005], [s * 0.08, 0.95, zf(c, 0.95, 0.08) + 0.012], 0.03)); g.attach(mesh(b), "chest"); },
    steth(g, c) {
      const o = new T.Group(), dark = lam("#3A3F4A"), gold = lam("#FFC83D"), z = zf(c, 0.88);
      const tube = new T.Mesh(new T.TorusGeometry(0.25, 0.032, 8, 28), dark); tube.scale.set(1, 1.35, 1); tube.rotation.x = -1.0; tube.position.set(0, 1.19, 0.06); o.add(tube);
      const drop = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.2, 8), dark); drop.position.set(0, 0.96, z + 0.015); o.add(drop);
      const disc = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.05, 14), gold); disc.rotation.x = Q; disc.position.set(0, 0.86, z + 0.035); o.add(disc);
      g.attach(o, "chest");
    },
    badge(g, c) { const z = zf(c, 0.99, 0.17) + 0.012; g.attach(mesh(B().p("box", "#FFFFFF", 0.15, 0.19, 0.04, 0.17, 0.99, z, 0.3).p("box", "#2D6CDF", 0.15, 0.06, 0.045, 0.17, 1.055, z + 0.001, 0.3).p("box", "#3A3F4A", 0.05, 0.05, 0.05, 0.17, 1.1, z - 0.005, 0.3)), "chest"); },
    /* Bib overalls: a bib and pocket in the pants color, with straps over the shoulders that cross down the back */
    bib(g, c) {
      const w = g.cloth, col = c.kk.colors.pants, d = shade(col, 0.86);
      w.rect(-0.21, 0.21, 0.6, 1.05, col, 0.014).rect(-0.1, 0.1, 0.82, 0.95, d, 0.02).rect(-0.24, 0.24, 0.6, 0.76, col, 0.014, true);
      [-1, 1].forEach((sd) => { w.rect(sd * 0.12, sd * 0.2, 1.03, 1.24, d, 0.018).patch([[sd * 0.12, 1.24], [sd * 0.2, 1.24], [sd * 0.12, 0.74], [sd * 0.04, 0.74]], d, 0.018, true).dot(sd * 0.16, 1.02, 0.03, "#C9A227", 0.024); });
    },
    /* A leather apron from the chest to the knees, with a pocket and a tie across the back */
    apron(g) { g.cloth.rect(-0.25, 0.25, 0.32, 1.07, "#8D6E63", 0.022).rect(-0.13, 0.13, 0.58, 0.72, "#7B5E54", 0.028).rect(-0.4, 0.4, 0.68, 0.73, "#6D4C41", 0.012, true); },
    /* Reflective stripes over each shoulder, front and back. The band around the middle is part of the torso. */
    hivis(g, c) { const col = c.band || "#FFF59D", top = c.kk.torso.stripe ? c.kk.torso.stripe[1] : 0.8; [-1, 1].forEach((sd) => g.cloth.rect(sd * 0.13, sd * 0.21, top, 1.22, col, 0.009).rect(sd * 0.13, sd * 0.21, top, 1.22, col, 0.009, true)); },
    /* Leather pouches on the belt, one at each hip */
    toolbelt(g) { const b = B(); [-1, 1].forEach((sd) => b.p("box", "#8A5A3C", 0.17, 0.2, 0.1, sd * 0.25, 0.53, 0.29, sd * 0.5).p("box", "#6B4226", 0.18, 0.07, 0.11, sd * 0.25, 0.61, 0.29, sd * 0.5)); b.p("box", "#C9A227", 0.08, 0.07, 0.03, 0, 0.63, 0.345); g.attach(mesh(b), "hips"); },
    /* ----- Right hand: tools point forward from the fist, like the pack's own props ----- */
    hammer(g) { g.attach(mesh(B().p("cyl", "#A1673A", 0.085, 0.62, 0.085, RS[0], RS[1], 0.14, 0, Q).p("box", "#607D8B", 0.32, 0.15, 0.15, RS[0], RS[1], 0.44).p("box", "#4E6672", 0.1, 0.17, 0.17, RS[0] + 0.15, RS[1], 0.44)), "handslot.r"); },
    wrench(g) { g.attach(mesh(B().p("box", "#9AA7B0", 0.09, 0.06, 0.5, RS[0], RS[1], 0.14).p("box", "#9AA7B0", 0.22, 0.06, 0.17, RS[0], RS[1], 0.42).p("box", "#3A3F4A", 0.09, 0.08, 0.11, RS[0], RS[1], 0.48).p("cyl", "#9AA7B0", 0.15, 0.06, 0.15, RS[0], RS[1], -0.12)), "handslot.r"); },
    trowel(g) { g.attach(mesh(B().p("cyl", "#A1673A", 0.11, 0.34, 0.11, RS[0], RS[1], 0.0, 0, Q).p("cyl", "#9AA7B0", 0.05, 0.2, 0.05, RS[0], RS[1], 0.24, 0, Q).p("box", "#9AA7B0", 0.18, 0.04, 0.26, RS[0], RS[1] - 0.02, 0.44).p("box", "#9AA7B0", 0.1, 0.04, 0.14, RS[0], RS[1] - 0.02, 0.6)), "handslot.r"); },
    plans(g) { g.attach(mesh(B().p("cyl", "#90CAF9", 0.17, 0.95, 0.17, RS[0], RS[1], 0.12, 0, Q).p("cyl", "#1E5AA8", 0.19, 0.07, 0.19, RS[0], RS[1], 0.12, 0, Q).p("cyl", "#FFFFFF", 0.1, 0.97, 0.1, RS[0], RS[1], 0.12, 0, Q)), "handslot.r"); },
    /* ----- Carried things. They follow the hand but stay level, so a flask never tips over in an animation. ----- */
    pillbottle(g) { g.carry(mesh(B().p("cyl", "#F28C28", 0.2, 0.26, 0.2, 0, 0, 0).p("cyl", "#FBF4E6", 0.22, 0.09, 0.22, 0, 0.17, 0).p("box", "#FBF4E6", 0.14, 0.15, 0.03, 0, -0.01, 0.095)), "handslot.r", [0, 0.04, 0.17]); },
    flask(g) { g.carry(mesh(B().p("ball", "#7FD1C7", 0.3, 0.3, 0.3, 0, 0, 0).p("cyl", "#CFEFEA", 0.12, 0.3, 0.12, 0, 0.22, 0).p("cyl", "#CFEFEA", 0.16, 0.05, 0.16, 0, 0.36, 0)), "handslot.r", [0, 0.0, 0.2]); },
    medbag(g) { g.carry(mesh(B().p("box", "#D9433F", 0.3, 0.4, 0.6, 0, 0, 0).p("box", "#FFFFFF", 0.04, 0.22, 0.08, -0.15, 0, 0).p("box", "#FFFFFF", 0.04, 0.08, 0.22, -0.15, 0, 0).p("box", "#3A3F4A", 0.06, 0.14, 0.26, 0, 0.24, 0)), "handslot.r", [0, -0.3, 0]); },
    /* A briefcase held by its handle at the side, like the one in the Career Quest logo */
    briefcase(g) { g.carry(mesh(B().p("box", "#8A5A34", 0.12, 0.34, 0.5, 0, 0, 0).p("box", "#6E4526", 0.13, 0.08, 0.52, 0, 0.1, 0).p("box", "#E8C170", 0.14, 0.07, 0.08, 0, 0.08, 0).p("box", "#4A2F1B", 0.05, 0.05, 0.2, 0, 0.2, 0)), "handslot.r", [0, -0.3, 0]); },
    clipboard(g) { g.carry(mesh(B().p("box", "#A1887F", 0.4, 0.54, 0.05, 0, 0, 0).p("box", "#FFFFFF", 0.32, 0.42, 0.04, 0, -0.02, 0.022).p("box", "#78909C", 0.18, 0.07, 0.07, 0, 0.25, 0.02).p("box", "#B0BEC5", 0.22, 0.03, 0.02, 0, 0.06, 0.045).p("box", "#B0BEC5", 0.22, 0.03, 0.02, 0, -0.04, 0.045).p("box", "#B0BEC5", 0.16, 0.03, 0.02, -0.03, -0.14, 0.045)), "handslot.l", [0.02, 0.06, 0.17]); },
    tablet(g) { g.carry(mesh(B().p("box", "#2A2F3A", 0.4, 0.54, 0.05, 0, 0, 0).p("box", "#6FB7F0", 0.32, 0.46, 0.03, 0, 0, 0.02).p("box", "#FFC83D", 0.06, 0.16, 0.02, -0.08, -0.08, 0.038).p("box", "#FFFFFF", 0.06, 0.24, 0.02, 0.0, -0.04, 0.038).p("box", "#43C59E", 0.06, 0.32, 0.02, 0.08, 0.0, 0.038)), "handslot.l", [0.02, 0.06, 0.17]); },
    /* Signal Squad's gear */
    headset(g) {
      const o = new T.Group(), dark = lam("#37474F");
      const band = new T.Mesh(new T.TorusGeometry(0.6, 0.035, 8, 24, Math.PI), dark); band.position.set(0, EYE.y + 0.02, -0.02); o.add(band);
      [-1, 1].forEach((sd) => { const cup = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.1, 14), dark); cup.rotation.z = Q; cup.position.set(sd * 0.6, EYE.y, -0.02); o.add(cup); });
      o.add(mesh(B().seg("#37474F", [0.6, EYE.y - 0.06, 0], [0.42, 1.38, 0.42], 0.035).p("ball", "#FFD23F", 0.09, 0.09, 0.09, 0.4, 1.38, 0.44)));
      g.attach(o, "head");
    },
    laptop(g) { g.carry(mesh(B().p("box", "#90A4AE", 0.6, 0.04, 0.42, 0, 0, 0).p("box", "#263238", 0.5, 0.01, 0.3, 0, 0.022, 0).p("box", "#90A4AE", 0.6, 0.42, 0.04, 0, 0.2, -0.22, 0, -0.25).p("box", "#0F1730", 0.52, 0.34, 0.01, 0, 0.2, -0.196, 0, -0.25).p("box", "#7CF3D0", 0.3, 0.03, 0.01, -0.06, 0.27, -0.172, 0, -0.25).p("box", "#7CF3D0", 0.2, 0.03, 0.01, -0.02, 0.2, -0.189, 0, -0.25).p("box", "#FFD23F", 0.26, 0.03, 0.01, -0.08, 0.13, -0.206, 0, -0.25)), "handslot.l", [-0.08, 0.1, 0.3]); },
    pixelpad(g) { const b = B().p("box", "#2A2F3A", 0.44, 0.44, 0.05, 0, 0, 0).p("box", "#FBF4E6", 0.36, 0.36, 0.03, 0, 0, 0.02); ["#E5484D", "#FFD23F", "#43C59E", "#2D6CDF", "#FFFFFF", "#7E57C2", "#43C59E", "#E5484D", "#FFD23F"].forEach((c, i) => b.p("box", c, 0.1, 0.1, 0.02, ((i % 3) - 1) * 0.11, (1 - Math.floor(i / 3)) * 0.11, 0.038)); g.carry(mesh(b), "handslot.l", [0.02, 0.06, 0.17]); },
    phone(g) { g.carry(mesh(B().p("box", "#263238", 0.24, 0.42, 0.04, 0, 0, 0).p("box", "#FFFFFF", 0.2, 0.36, 0.02, 0, 0, 0.016).p("box", "#5C6BC0", 0.16, 0.07, 0.02, 0, 0.12, 0.024).p("box", "#FFD23F", 0.07, 0.07, 0.02, -0.045, 0.02, 0.024).p("box", "#43C59E", 0.07, 0.07, 0.02, 0.045, 0.02, 0.024).p("box", "#F28C28", 0.16, 0.06, 0.02, 0, -0.1, 0.024)), "handslot.l", [0.02, 0.1, 0.15]); },
    robot(g) { g.carry(mesh(B().p("box", "#43C59E", 0.34, 0.26, 0.28, 0, 0, 0).p("box", "#E0F7F1", 0.26, 0.2, 0.22, 0, 0.23, 0).p("ball", "#1F2A44", 0.06, 0.06, 0.04, -0.06, 0.24, 0.11).p("ball", "#1F2A44", 0.06, 0.06, 0.04, 0.06, 0.24, 0.11).p("cyl", "#90A4AE", 0.03, 0.12, 0.03, 0, 0.38, 0).p("ball", "#FFD23F", 0.08, 0.08, 0.08, 0, 0.46, 0).p("cyl", "#37474F", 0.16, 0.08, 0.16, -0.19, -0.1, 0, 0, 0, Q).p("cyl", "#37474F", 0.16, 0.08, 0.16, 0.19, -0.1, 0, 0, 0, Q)), "handslot.l", [0.02, 0.08, 0.22]); },
    band(g) { const o = new T.Mesh(new T.TorusGeometry(0.15, 0.04, 8, 22), lam("#2F8F92")); o.scale.set(1, 1.3, 1); o.rotation.y = Q; g.carry(o, "handslot.l", [0, -0.17, 0]); },
    /* ----- Mobility aids. They stand on the floor and do not follow the animation. A cane or crutch hangs from its
       grip (g.aid), so a game can swing its tip in step with a walk (clinic-rush/js/kk-people.js). ----- */
    /* A wheelchair made in code and sized to the seated pose: the hips rest on the seat and the feet on the footrests */
    wheelchair(g) {
      const hip = g.jpos("hips"), fl = g.jpos("foot.l"), kn = g.jpos("lowerleg.l");
      const sy = hip.y - 0.2, zc = hip.z + 0.12, zBack = hip.z - 0.36, zFront = kn.z + 0.08, fy = fl.y - 0.14, fz = fl.z + 0.1;
      const frame = "#8E97A3", cloth = "#4F6FA8", tire = "#3A3F4A", hub = "#D5DCE2", b = B(); const wheels = new T.Group();
      /* The seat is a thick cushion. Its top comes up to the underside of the body, which is a little below the hip joint,
         so the person rests on it. (It was 0.17 lower until 2026-12-15, and the person floated.) */
      const top = hip.y - 0.03, under = sy - 0.1;
      b.p("box", cloth, 0.96, top - under, zFront - zBack, 0, (top + under) / 2, (zFront + zBack) / 2);         // seat
      b.p("box", cloth, 0.92, 0.86, 0.1, 0, sy + 0.45, zBack - 0.02, 0, -0.06);                              // backrest
      [-1, 1].forEach((sd) => {
        const x = sd * 0.52, wx = sd * 0.66, wz = hip.z - 0.12, R = 0.58;
/* Each big wheel is its own piece around its axle, so the games can turn it when the chair rolls (g.wheels) */
        const wheel = new T.Group(), wb = B(); wheel.position.set(wx, R, wz); wheels.add(wheel);
        const tyre = new T.Mesh(new T.TorusGeometry(R - 0.06, 0.06, 8, 26), lam(tire)); tyre.rotation.y = Q; wheel.add(tyre);
        const rim = new T.Mesh(new T.TorusGeometry(R - 0.14, 0.025, 6, 26), lam(hub)); rim.rotation.y = Q; rim.position.set(sd * 0.1, 0, 0); wheel.add(rim);   // push rim
        wb.p("cyl", frame, 0.2, 0.2, 0.2, 0, 0, 0, 0, 0, Q);
        for (let k = 0; k < 4; k++) { const an = k * Math.PI / 4, dy = Math.sin(an) * (R - 0.08), dz = Math.cos(an) * (R - 0.08); wb.seg(hub, [0, -dy, -dz], [0, dy, dz], 0.035); }
        wheel.add(mesh(wb));
        b.seg(frame, [x, sy - 0.1, zBack], [x, sy + 0.98, zBack - 0.06], 0.08).seg(frame, [x, sy + 0.96, zBack - 0.04], [x, sy + 0.96, zBack - 0.34], 0.08).p("ball", tire, 0.13, 0.13, 0.2, x, sy + 0.96, zBack - 0.34);   // back post and push handle
        b.seg(frame, [x, sy + 0.3, zBack], [x, sy + 0.3, zFront - 0.12], 0.07).seg(frame, [x, sy + 0.3, zFront - 0.14], [x, sy - 0.08, zFront - 0.1], 0.07).p("box", tire, 0.12, 0.06, 0.42, x, sy + 0.34, zc - 0.05);       // armrest
        b.seg(frame, [x, sy - 0.1, zBack], [x, sy - 0.1, zFront], 0.08).seg(frame, [x, sy - 0.1, zFront], [sd * 0.42, 0.2, fz + 0.12], 0.08);                                                                              // side rail and front leg
        b.p("cyl", tire, 0.3, 0.1, 0.3, sd * 0.42, 0.15, fz + 0.14, 0, 0, Q).p("cyl", hub, 0.14, 0.12, 0.14, sd * 0.42, 0.15, fz + 0.14, 0, 0, Q);                                                                         // front caster
        b.seg(frame, [sd * 0.42, fy + 0.02, fz + 0.06], [sd * 0.2, fy, fz], 0.06).p("box", tire, 0.3, 0.05, 0.36, sd * 0.19, fy, fz, 0, 0.12);                                                                               // footrest
        b.seg(frame, [x, sy - 0.1, zc - 0.1], [wx - sd * 0.06, R, wz], 0.08);                                                                                                                                                // axle strut
      });
      g.add(mesh(b)); g.add(wheels); g.wheels = wheels.children.slice();
    },
    cane(g) {
      const p = g.jpos("handslot.l"), x = p.x + 0.1, z = p.z + 0.08, y = p.y + 0.04;
      g.aidHand = "l";
      g.aid = atGrip(g, mesh(B().seg("#8A5A3C", [x, y, z], [x + 0.08, 0.04, z + 0.08], 0.1).seg("#6B4226", [x, y + 0.02, z - 0.2], [x, y + 0.02, z + 0.12], 0.12).p("ball", "#3A3F4A", 0.14, 0.09, 0.14, x + 0.08, 0.045, z + 0.08)), x, y, z);
    },
    /* An underarm crutch on the right side. The arm lifts out from the body so the pad fits under the armpit, then the
       forearm comes back in so the hand rests on the grip. The crutch leans out a little to its tip on the floor. */
    crutch(g) {
      const arm = ["upperarm.r", "lowerarm.r", "wrist.r", "hand.r", "handslot.r"];
      g.bend("upperarm.r", arm).rz = -0.28; g.bend("lowerarm.r", arm.slice(1)).rz = 0.34; g.pose("idle", 0);
      const e = g.jpos("lowerarm.r"), w = g.jpos("hand.r"), h = g.jpos("handslot.r");
      const px = e.x + 0.02, py = e.y - 0.11, z = (e.z + h.z) / 2 + 0.02, gy = h.y + 0.04, gx = (w.x + h.x) / 2 + 0.03, jy = 0.34;
      const t = (py - gy) / (py - jy), jx = px + (gx - px) / t, fx = jx + (jx - px) * (jy - 0.04) / (py - jy) * 0.8;
      const b = B(), gray = "#AEB8BF", blue = "#3F78BE";
      b.seg(blue, [px, py, z - 0.17], [px, py, z + 0.17], 0.14);                                                                        // underarm pad
      b.seg(gray, [px, py - 0.02, z - 0.13], [jx, jy, z], 0.075).seg(gray, [px, py - 0.02, z + 0.13], [jx, jy, z], 0.075).seg(gray, [jx, jy + 0.03, z], [fx, 0.04, z], 0.09);   // two uprights that meet, then one leg
      b.seg(blue, [gx, gy, z - 0.13 * (1 - t) - 0.02], [gx, gy, z + 0.13 * (1 - t) + 0.02], 0.09).p("ball", "#3A3F4A", 0.14, 0.09, 0.14, fx, 0.045, z);   // hand grip and rubber tip
      g.aidHand = "r";
      g.aid = atGrip(g, mesh(b), gx, gy, z);
    }
  };
  const HATS = { sunhat: 1, cap: 1, hardhat: 1, beanie: 1 };

  /* ---------- The clay look: rounder gear ----------
     These stand in for the pieces of the same name above. Everything else in KKX is used as it is, with rounder balls
     and boxes from the clay kit. */
  const TAU = Math.PI * 2;
  const clayMesh = (fill) => { const b = V.Clay(); fill(b); return new T.Mesh(b.geo(), mat); };
  /* How far forward the face is at a point */
  const faceZ = (x, y) => Math.sqrt(Math.max(0.02, 0.2155 - x * x * 0.86 - Math.pow(y - 1.6, 2) * 0.55));
  /* A closed ring around one eye, for glasses and goggles. pow 2 is round, and more is squarer. */
  const eyeRing = (K, x, w, hgt, pow, off, r) => K.surf(7, 32, (u, v) => {
    const a = v * TAU, c = Math.cos(a), s = Math.sin(a), px = x + Math.sign(c) * Math.pow(Math.abs(c), 2 / pow) * w, t = u * TAU, out = Math.cos(t) * r;
    return [px + c * out, EYE.y + Math.sign(s) * Math.pow(Math.abs(s), 2 / pow) * hgt + s * out, off - 0.75 * Math.pow(Math.abs(px) - 0.05, 2) + Math.sin(t) * r];
  }, true);
  /* Every closed hat has a lining that runs in to the head, so there is no gap over short hair or a bald head */
  const LINING = 0.4;
  /* Wavy hair is one soft shell that lies on the head's own hair, pressed into locks. The creases between the locks bend
     from side to side on the way down, and that bend is what reads as a wave.
     onHead(g) measures the head: far(turn, height) is how far out it goes from its middle. turn 0 is the front, and a
     height of a quarter turn is straight up. */
  const HEAD = [0, 1.66, -0.02], DEG = Math.PI / 180;
  function onHead(g) {
    const P = g.headP, near = Math.cos(0.22), NA = 24, NE = 10, low = -45 * DEG, tall = 135 * DEG;
    let grid = [];
    for (let i = 0; i < NA; i++) for (let j = 0; j <= NE; j++) {
      const a = i / NA * TAU, e = low + j / NE * tall, x = Math.sin(a) * Math.cos(e), y = Math.sin(e), z = Math.cos(a) * Math.cos(e); let most = 0;
      for (let v = 0; v < P.length; v += 3) { const px = P[v] - HEAD[0], py = P[v + 1] - HEAD[1], pz = P[v + 2] - HEAD[2], l = Math.hypot(px, py, pz); if (l > most && px * x + py * y + pz * z > near * l) most = l; }
      grid.push(most || 0.5);
    }
    const at = (i, j) => grid[((i % NA) + NA) % NA * (NE + 1) + Math.max(0, Math.min(NE, j))];
    grid = grid.map((v, n) => { const i = Math.floor(n / (NE + 1)), j = n % (NE + 1); return Math.max(v, (at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1) + v * 2) / 6); });
    return (a, e) => {
      const x = a / TAU * NA, y = Math.max(0, Math.min(NE, (e - low) / tall * NE)), i = Math.floor(x), j = Math.floor(y), ease = (t) => t * t * (3 - 2 * t), u = ease(x - i), w = ease(y - j);
      return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w;
    };
  }
  /* Gear that lies on the torso. It is worn, not attached, so it follows the shirt when the chest bends and does not sink in.
     onBody(c, turn, y, off): a point that far off the torso, where turn 0 is the front, and which way the torso faces there.
     lay(g, c, x, y, fill): fill builds the piece flat (x across, y up, z out from the shirt), and it is wrapped onto the
     torso with its middle at x, y. It keeps its shape when the chest bends. */
  const onBody = (c, a, y, off) => {
    const t = c.kk.torso, [rx, rz] = KIT.kkTorsoAt(y, t), up = KIT.kkTorsoAt(y + 0.01, t), dn = KIT.kkTorsoAt(y - 0.01, t), s = Math.sin(a), k = Math.cos(a);
    let n = [s / rx, 0, k / rz]; const l = Math.hypot(n[0], n[2]); n = [n[0] / l, Math.max(0, (dn[1] - up[1]) / 0.02), n[2] / l]; const m = Math.hypot(1, n[1]); n = n.map((q) => q / m);
    return [s * rx + n[0] * off, y + n[1] * off, k * rz + n[2] * off, n];
  };
  const wearGeo = (g, geo, stiffAt) => { g.wear(geo, stiffAt).name = ""; };
  function lay(g, c, x, y, fill) {
    const b = V.Clay(); fill(b); const geo = b.geo(), P = geo.attributes.position.array, N = geo.attributes.normal.array;
    for (let v = 0; v < P.length; v += 3) {
      const yy = y + P[v + 1], a = Math.asin(Math.max(-1, Math.min(1, (x + P[v]) / KIT.kkTorsoAt(yy, c.kk.torso)[0]))), q = onBody(c, a, yy, P[v + 2]), n = q[3], h = Math.hypot(n[0], n[2]);
      const nx = N[v], ny = N[v + 1], nz = N[v + 2], r = [n[2] / h, 0, -n[0] / h], u = [-n[0] * n[1] / h, h, -n[2] * n[1] / h];
      for (let k = 0; k < 3; k++) { P[v + k] = q[k]; N[v + k] = r[k] * nx + u[k] * ny + n[k] * nz; }
    }
    wearGeo(g, geo, y);
  }
  /* Read a value from a short list of [turn in degrees, value], the same on both sides of the head */
  const along = (list, a) => { let d = Math.abs(a / DEG % 360); if (d > 180) d = 360 - d; for (let i = 1; i < list.length; i++) if (d <= list[i][0]) { const [d0, v0] = list[i - 1], [d1, v1] = list[i], t = (d - d0) / (d1 - d0); return v0 + (v1 - v0) * t * t * (3 - 2 * t); } return list[list.length - 1][1]; };
  /* The shell. o.from: how far around the front it starts (0 covers the whole head). o.path(turn, v) gives the middle of the
     shell for v from 0 (the crown) to 1 (the ends). o.locks: how many locks go around. o.bend(turn, v): how far the creases
     have moved around the head. o.deep: how far a lock stands out. o.thick: half of the shell's thickness at the ends.
     o.tuck(v): how far the front edge turns in to meet the head. */
  function wavyHair(color, o) {
    const K = V.clay, NU = o.nu, NV = o.nv, IN = Math.round(o.nv * o.inside), base = K.rgb(color), wide = TAU - 2 * o.from;
    const lock = (a, v) => Math.abs(Math.cos((a + o.bend(a, v)) * o.locks / 2));
    const row = (v) => { const j = Math.round(v * (NV + IN)); return j <= NV ? [j / NV, 1] : [1 - (j - NV) / NV, -1]; };
    return K.surf(NU, NV + IN, (u, v) => {
      const a = o.from + u * wide, [t, side] = row(v), l = lock(a, t), edge = o.from ? Math.min(1, Math.sqrt(Math.min(u, 1 - u) / 0.045)) : 1;
      const p = o.path(a, t, l), grow = Math.min(1, t * 3), end = side > 0 && t === 1 ? 0.35 : 1, out = (side > 0 ? (o.thick + o.deep * (Math.pow(l, 0.7) - 0.35) * grow) * edge * end : -o.thick * edge) - (1 - edge) * (o.tuck ? o.tuck(t) : 0);
      return [p[0] + p[3] * out, p[1] + p[4] * out, p[2] + p[5] * out];
    }, !o.from, (u, v) => { const [t, side] = row(v), l = lock(o.from + u * wide, t); return K.times(base, side < 0 ? 0.7 : 1.04 - Math.min(1, t * 3) * 0.26 * Math.pow(1 - l, 2)); });
  }
  const SOFT = {
    /* ----- Order Up!'s career people ----- */
    /* A small open cash box: a tray of coins with the lid standing up behind it */
    cashbox(g) {
      const K = V.clay;
      g.carry(clayMesh((b) => {
        b.box("#2F8F92", 0.52, 0.2, 0.36, 0, 0, 0, 0, 0, 0, 0.05).box("#1F6B6E", 0.44, 0.03, 0.28, 0, 0.095, 0, 0, 0, 0, 0.012).box("#2F8F92", 0.52, 0.3, 0.06, 0, 0.22, -0.2, 0, -0.18, 0, 0.03).box("#FFC83D", 0.1, 0.08, 0.04, 0, 0.03, 0.185, 0, 0, 0, 0.015);
        [[-0.14, 0.04], [0, 0.07], [0.14, 0.03], [-0.07, -0.06], [0.08, -0.07]].forEach(([x, z], i) => b.put(K.turn([[0, 0.03], [0.06, 0.03], [0.07, 0.015], [0.06, 0], [0, 0]], 14), i % 3 ? "#FFC83D" : "#E59550", x, 0.105 + (i % 2) * 0.012, z, 0, 0.12 * (i % 3 - 1)));
      }), "handslot.l", [-0.02, 0.06, 0.24]);
    },
    /* A megaphone: a wide bell, a round back, and a grip under it. It points out to the side, so its cone shows from the front */
    megaphone(g) {
      const K = V.clay;
      const horn = clayMesh((b) => {
        b.put(K.turn([[0.215, 0.3], [0.24, 0.31], [0.25, 0.28], [0.09, -0.12], [0.1, -0.16], [0.09, -0.27], [0, -0.27]], 24), "#FBF4E6", 0, 0, 0.1, 0, Q).put(K.turn([[0.256, 0.32], [0.268, 0.295], [0.252, 0.262]], 24), "#D9604F", 0, 0, 0.1, 0, Q);
        b.put(K.turn([[0, 0.16], [0.13, 0.17], [0.222, 0.304]], 22), "#B9493C", 0, 0, 0.1, 0, Q).put(K.turn([[0.104, 0], [0.114, -0.03], [0.114, -0.09], [0.104, -0.12]], 20), "#D9604F", 0, 0, -0.04, 0, Q).box("#3A3F4A", 0.07, 0.2, 0.09, 0, -0.15, -0.02, 0, 0.12, 0, 0.03);
      });
      horn.rotation.y = -1.05;
      g.carry(horn, "handslot.r", [-0.07, 0.16, 0.08]);
    },
    /* A thick ledger with a green cover, open to two pages of rows */
    ledger(g) {
      g.carry(clayMesh((b) => {
        [-1, 1].forEach((sd) => {
          b.box("#3F7F4E", 0.3, 0.44, 0.035, sd * 0.145, 0, 0, -sd * 0.22, 0, 0, 0.014).box("#FFFEF8", 0.265, 0.4, 0.05, sd * 0.138, 0, 0.03, -sd * 0.22, 0, 0, 0.014);
          for (let i = 0; i < 5; i++) b.at(sd * 0.138, 0.13 - i * 0.065, 0.058, -sd * 0.22, 1, () => b.box("#9DB4A2", 0.12, 0.016, 0.008, -0.045, 0, 0, 0, 0, 0, 0.003).box(i % 2 ? "#D9604F" : "#5FA052", 0.055, 0.022, 0.008, 0.075, 0, 0, 0, 0, 0, 0.003));
        });
      }), "handslot.l", [0.02, 0.08, 0.2]);
    },
    /* The stethoscope hangs around the neck, comes to a point below the collar, and ends in a gold disc */
    steth(g, c) {
      const dark = "#3A3F4A", r = 0.027, b = V.Clay(), pts = [];
      for (let i = 0; i <= 48; i++) { const a = (i / 48 - 0.5) * TAU, front = Math.pow((1 + Math.cos(a)) / 2, 7); pts.push(onBody(c, a, 1.27 - 0.22 * front, r * 0.8 + 0.012).slice(0, 3)); }
      b.put(V.clay.tube(pts, r, 8), dark); wearGeo(g, b.geo());
      lay(g, c, 0, 0.9, (q) => q.put(V.clay.tube([[0, 0.15, 0.034], [0, 0.11, 0.032], [0, 0.065, 0.03]], 0.025, 8), dark).put(V.clay.turn([[0, 0.056], [0.06, 0.056], [0.074, 0.048], [0.08, 0.026], [0.074, 0.004], [0, 0.004]], 24), "#FFC83D", 0, 0, 0, 0, Q));
    },
    /* The ID badge clips to the left side of the chest, low enough that a raised arm's sleeve stays off it. With a
       stethoscope it sits lower still, clear of the tube. */
    badge(g, c) {
      const low = (c.extras || []).includes("steth"), K = V.clay;
      lay(g, c, low ? 0.168 : 0.146, low ? 0.905 : 0.985, (b) => b.put(K.rbox(0.134, 0.17, 0.03, 0.012), "#FFFFFF", 0, 0, 0.026).put(K.rbox(0.136, 0.054, 0.036, 0.012), "#2D6CDF", 0, 0.059, 0.027).put(K.rbox(0.05, 0.04, 0.034, 0.012), "#3A3F4A", 0, 0.094, 0.026));
    },
    /* wavyshort: short wavy hair, brushed to each side from the middle, over the tops of the ears and down to the neck */
    wavyshort(g, c) {
      const far = onHead(g), HEM = [[0, 36], [20, 31], [42, 13], [62, -5], [84, -5], [104, -10], [128, -24], [180, -27]];
      g.attach(clayMesh((b) => b.put(wavyHair(c.kk.colors.hair, {
        from: 0, locks: 13, nu: 104, nv: 16, deep: 0.1, thick: 0.035, inside: 0.3,
        bend: (a, v) => 0.2 * Math.sin(v * 8 + 1) + 0.55 * Math.sin(a) * (1 - v) * Math.max(0, Math.cos(a)),
        path: (a, v, l) => { const e = (90 + (along(HEM, a) - 7 * l - 90) * v) * DEG, r = far(a, e) + 0.012 * Math.sin(v * 8 + a * 2) * v + 0.02 * Math.max(0, Math.cos(a)) * (1 - 2.6 * Math.pow(v, 6)), x = Math.sin(a) * Math.cos(e), y = Math.sin(e), z = Math.cos(a) * Math.cos(e); return [HEAD[0] + x * r, HEAD[1] + y * r, HEAD[2] + z * r, x, y, z]; }
      }), null)), "head");
    },
    /* wavylong: long wavy hair that falls past the shoulders, in front of them on each side and down the back */
    wavylong(g, c) {
      const far = onHead(g), DOWN = 0.42;
      g.attach(clayMesh((b) => b.put(wavyHair(c.kk.colors.hair, {
        from: 58 * DEG, locks: 17, nu: 96, nv: 24, deep: 0.075, thick: 0.045, inside: 0.55,
        bend: (a, v) => 0.17 * Math.sin(v * 13), tuck: (v) => 0.2 * (1 - Math.min(1, Math.max(0, (v - 0.36) / 0.2))),
        path: (a, v, l) => {
          const sa = Math.sin(a), ca = Math.cos(a), e = 90 * DEG * (1 - Math.min(1, v / DOWN)), r = far(a, e) + 0.01;
          if (v <= DOWN) { const x = sa * Math.cos(e), y = Math.sin(e), z = ca * Math.cos(e); return [HEAD[0] + x * r, HEAD[1] + y * r, HEAD[2] + z * r, x, y, z]; }
          /* Below the ears it hangs: a little fuller at the shoulders, then in toward the ends */
          const k = (v - DOWN) / (1 - DOWN), q = Math.min(1, k * 1.6), s = q * q * (3 - 2 * q), hem = along([[56, 0.86], [95, 0.94], [130, 0.86], [180, 0.8]], a) - 0.06 * l;
          const R = r + (along([[56, 0.52], [95, 0.6], [180, 0.6]], a) - r) * s - 0.07 * Math.pow(k, 3) + 0.022 * Math.sin(k * 11 + a * 2);
          return [HEAD[0] + sa * R, HEAD[1] + (hem - HEAD[1]) * k, HEAD[2] + ca * R, sa, 0, ca];
        }
      }), null)), "head");
    },
    /* A headset whose band runs over the hair, so thick hair does not swallow it */
    headset(g) {
      const K = V.clay, far = onHead(g), dark = "#37474F";
      const band = K.surf(8, 28, (u, v) => {
        const t = v * Math.PI, up = Math.sin(t), over = Math.min(1, Math.max(0, (up - 0.12) / 0.4)), r = 0.6 + Math.max(0, far(Math.cos(t) >= 0 ? Q : -Q, Math.asin(Math.min(1, up))) + 0.125 - 0.6) * over * over * (3 - 2 * over) + Math.cos(u * TAU) * 0.036;
        return [Math.cos(t) * r, EYE.y + 0.02 + up * r, -0.02 + Math.sin(u * TAU) * 0.036];
      }, true);
      g.attach(clayMesh((b) => { b.put(band, dark); [-1, 1].forEach((sd) => b.put(K.turn([[0, 0.055], [0.1, 0.055], [0.128, 0.035], [0.132, 0], [0.128, -0.035], [0.1, -0.055], [0, -0.055]], 20), dark, sd * 0.6, EYE.y, -0.02, 0, 0, Q)); b.put(K.tube([[0.6, EYE.y - 0.06, 0], [0.53, 1.46, 0.24], [0.42, 1.38, 0.42]], 0.018, 7), dark).put(K.bit(), "#FFD23F", 0.4, 1.38, 0.44, 0, 0, 0, 0.045, 0.045, 0.045); }), "head");
    },
    /* A mustache in one piece. It lies on the curve of the face between the nose and the mouth: full on each side,
       a little thinner under the nose, and down to a soft point past the corners of the mouth. */
    mustache(g, c) {
      const K = V.clay, W = 0.158, pts = [];
      for (let i = 0; i <= 16; i++) { const u = i / 8 - 1, x = u * W, y = 1.452 + 0.012 * Math.sin(Math.min(1, Math.abs(u) * 2) * Q) - 0.036 * Math.pow(Math.abs(u), 2.2); pts.push([x, y, faceZ(x, y) + 0.004]); }
      g.attach(clayMesh((b) => b.put(K.tube(pts, (v) => { const a = Math.abs(v * 2 - 1); return a < 0.35 ? 0.023 + 0.012 * Math.sin(a / 0.35 * Q) : 0.013 + 0.022 * Math.cos((a - 0.35) / 0.65 * Q); }, 10), c.kk.colors.hair)), "head");
    },
    /* A hard hat turned as one smooth shell: a round dome, a rolled brim that is longer in front, and three ribs. It sits level. */
    hardhat(g, c) {
      const K = V.clay, color = c.hat || "#FFC83D", R = 0.6, H = 0.46, prof = [];
      for (let i = 0; i <= 9; i++) { const t = i / 9 * Q; prof.push([Math.sin(t) * R, Math.cos(t) * H, 0]); }
      prof.push([R + 0.012, -0.012, 0.18], [R + 0.05, -0.03, 0.75], [R + 0.078, -0.04, 1], [R + 0.082, -0.058, 1], [R + 0.05, -0.07, 0.9], [R - 0.04, -0.066, 0.2], [R - 0.08, -0.045, 0], [LINING, -0.03, 0]);
      g.attach(clayMesh((b) => b.at(0, BRIM + 0.055, 0, 0, 1, () => {
        b.put(K.surf(36, prof.length - 1, (u, v) => {
          const [r, y, out] = prof[Math.round(v * (prof.length - 1))], a = u * TAU, x = Math.cos(a), z = -Math.sin(a), front = Math.pow(Math.max(0, z), 1.6), reach = r + out * front * 0.17;
          return [x * reach, y - out * front * 0.03, z * (reach * 1.045)];
        }, true), color);
        [-0.17, 0, 0.17].forEach((x, i) => { const pts = []; for (let j = 0; j <= 10; j++) { const t = -1.12 + j / 10 * 2.24, q = Math.sqrt(1 - Math.pow(x / R, 2)); pts.push([x, Math.cos(t) * H * q - 0.012, Math.sin(t) * R * 1.03 * q]); } b.put(K.tube(pts, (v) => (i === 1 ? 0.045 : 0.03) * Math.pow(Math.sin(Math.PI * (0.08 + v * 0.84)), 0.5), 8), i === 1 ? color : shade(color, 0.86)); });
      })), "head");
    },
    /* A ball cap: a round crown and a bill that curves down at its sides */
    cap(g, c) {
      const K = V.clay, col = c.cap || "#2F8F92", R = 0.585, H = 0.43, prof = [[LINING, -0.015], [R - 0.05, -0.03], [R - 0.004, -0.04], [R + 0.006, -0.02], [R + 0.004, 0.02]];
      for (let i = 1; i <= 8; i++) { const t = i / 8 * Q; prof.push([Math.cos(t) * R, 0.02 + Math.pow(Math.sin(t), 0.9) * H]); }
      const lip = [[0, 0.02], [0.45, 0.018], [0.93, 0.016], [1, 0], [0.93, -0.018], [0.45, -0.016], [0, -0.016]];
      g.attach(clayMesh((b) => b.at(0, BRIM + 0.012, 0, 0, 1, () => {
        b.put(K.surf(32, prof.length - 1, (u, v) => { const [r, y] = prof[prof.length - 1 - Math.round(v * (prof.length - 1))], a = u * TAU; return [Math.cos(a) * r, y, -Math.sin(a) * r * 1.035]; }, true), col);
        b.put(K.surf(18, lip.length - 1, (u, v) => {
          const [out, y] = lip[Math.round(v * (lip.length - 1))], a = (u - 0.5) * 2.1, long = 0.42 * Math.pow(Math.max(0, Math.cos(a * 1.49)), 0.6), x = Math.sin(a) * (R - 0.03 + long * out * 0.25), z = Math.cos(a) * (R - 0.02) * 1.035 + long * out;
          return [x, y - 0.012 - Math.pow(x / 0.5, 2) * 0.05 * out - 0.04 * out, z];
        }), shade(col, 0.88));
        b.put(K.bit(), shade(col, 0.85), 0, H + 0.02, 0, 0, 0, 0, 0.055, 0.035, 0.055);
      })), "head");
    },
    /* A straw sun hat. Its crown stays a separate ball at BRIM, because the farm finds the hat by it to push the hat back (V.hatBack). */
    sunhat(g) {
      const K = V.clay, straw = K.rgb("#EDCB82"), rows = [[0.52, 0.07], [0.61, 0.035], [0.7, 0.022], [0.8, 0.014], [0.9, 0.0], [0.98, -0.018], [1.03, -0.04], [1.035, -0.056], [1.0, -0.062], [0.85, -0.03], [0.62, -0.012], [0.5, 0]];
      const brim = clayMesh((b) => b.put(K.surf(44, rows.length - 1, (u, v) => { const [r, y] = rows[Math.round(v * (rows.length - 1))], a = u * TAU, wave = Math.pow(Math.max(0, r - 0.6) / 0.43, 2) * 0.022 * Math.sin(a * 3 + 0.7); return [Math.cos(a) * r, BRIM + 0.01 + y + wave, -Math.sin(a) * r]; }, true, (u, v) => K.times(straw, Math.round(v * (rows.length - 1)) % 2 ? 0.93 : 1.0)), null)
        .put(K.turn([[0.565, 0.12], [0.6, 0.115], [0.612, 0.09], [0.612, 0.05], [0.6, 0.02], [0.56, 0.01]], 36), "#C9503F", 0, BRIM + 0.02, 0, 0, 0, 0, 1, 1, 1.035)
        /* The inside of the crown, in shaded straw. Without it, anyone looking up under the brim sees straight through the hat. */
        .put(K.surf(36, 8, (u, v) => { const t = v * Q, a = u * TAU, r = Math.cos(t) * 0.555; return [Math.cos(a) * r, BRIM + 0.02 + Math.sin(t) * 0.385, -Math.sin(a) * r * 1.035]; }, true, (u, v) => K.times(straw, 0.62 - 0.1 * v)), null));
      g.attach(group(dome("#EDCB82", 1.17, 0.42, 1.21, BRIM + 0.02), brim), "head");
    },
    /* A knit cap: soft ribs, a rolled cuff, and a pom-pom */
    beanie(g, c) {
      const K = V.clay, col = (c.tint && c.tint.beanie) || "#C0607B", R = 0.585, H = 0.5, N = 7;
      g.attach(clayMesh((b) => b.at(0, BRIM, 0, 0, 1, () => {
        b.put(K.surf(48, N, (u, v) => { const t = v * Q, a = u * TAU, r = Math.sin(t) * R * (1 + 0.016 * Math.cos(a * 16)); return [Math.cos(a) * r, 0.06 + Math.cos(t) * H, -Math.sin(a) * r * 1.035]; }, true), col);
        const cuff = [[0.55, 0.13], [0.6, 0.145], [0.633, 0.115], [0.642, 0.04], [0.63, -0.03], [0.595, -0.055], [0.54, -0.035], [LINING, -0.02]];
        b.put(K.surf(48, cuff.length - 1, (u, v) => { const [r0, y] = cuff[Math.round(v * (cuff.length - 1))], a = u * TAU, r = r0 * (1 + 0.012 * Math.cos(a * 24)); return [Math.cos(a) * r, y, -Math.sin(a) * r * 1.035]; }, true), shade(col, 0.82));
        const pom = [[0, 0, 0, 0.1]]; for (let i = 0; i < 6; i++) pom.push([Math.cos(i * 1.047) * 0.05, (i % 2) * 0.05 - 0.02, Math.sin(i * 1.047) * 0.05, 0.075]);
        b.put(K.blob(pom, shade(col, 1.05), shade(col, 1.35), 14, 9), null, 0, 0.06 + H + 0.07, 0);
      })), "head");
    },
    /* Round glasses that sit on the nose, thin enough that the eyes still show the feeling */
    glasses(g) {
      const K = V.clay, dark = "#3A3F4A";
      g.attach(clayMesh((b) => {
        [-1, 1].forEach((sd) => b.put(eyeRing(K, sd * 0.207, 0.148, 0.148, 2, 0.527, 0.017), dark).put(K.tube([[sd * 0.352, EYE.y + 0.03, 0.458], [sd * 0.425, EYE.y + 0.045, 0.34], [sd * 0.495, EYE.y + 0.045, 0.16], [sd * 0.505, EYE.y + 0.03, 0]], 0.016, 6), dark));
        b.put(K.tube([[-0.066, EYE.y + 0.045, 0.527], [0, EYE.y + 0.068, 0.55], [0.066, EYE.y + 0.045, 0.527]], 0.016, 6), dark);
      }), "head");
    },
    /* Safety goggles: a thick soft frame around clear lenses, so the eyes still show, and a strap around the head */
    goggles(g, c) {
      const K = V.clay, dark = "#3A3F4A", strap = [], bald = /^Barbarian/.test(c.kk.parts[0]) ? 0.045 : 0;
      for (let i = 0; i <= 20; i++) { const a = 0.72 + i / 20 * (TAU - 1.44); strap.push([Math.sin(a) * (0.55 - bald), EYE.y + 0.02, Math.cos(a) * (0.55 - bald) - 0.01]); }
      g.attach(clayMesh((b) => {
        [-1, 1].forEach((sd) => b.put(eyeRing(K, sd * 0.212, 0.168, 0.15, 3, 0.54, 0.031), dark).put(eyeRing(K, sd * 0.212, 0.146, 0.128, 3, 0.552, 0.012), "#9FD8F0"));
        b.put(K.tube(strap, 0.03, 6), "#4E5564").put(K.tube([[-0.06, EYE.y + 0.05, 0.545], [0, EYE.y + 0.066, 0.565], [0.06, EYE.y + 0.05, 0.545]], 0.03, 7), dark);
      }), "head");
    }
  };
  /* A short sleeve with a rounded hem, over the pack's arm */
  function sleeve(g, sd, color) {
    const K = V.clay, rows = [[0.135, 0.255], [0.158, 0.3], [0.168, 0.38], [0.172, 0.47], [0.176, 0.505], [0.172, 0.525], [0.158, 0.53], [0.13, 0.52], [0.115, 0.49]], base = K.rgb(color);
    g.attach(clayMesh((b) => b.put(K.surf(16, rows.length - 1, (u, v) => { const [r, x] = rows[Math.round(v * (rows.length - 1))], a = u * TAU * sd; return [sd * x, 1.107 + Math.sin(a) * r, Math.cos(a) * r]; }, true, (u, v) => K.times(base, v > 0.45 && v < 0.9 ? 0.93 : 1)), null)), "upperarm." + (sd > 0 ? "l" : "r")).name = "sleeve";
  }
  /* Join the parts of one piece of gear into one mesh on the shared material, so it is one thing to draw and takes the
     clay light like the rest of the person. A sun hat keeps its two parts (see SOFT.sunhat). */
  function joinGear(k) {
    const paint = (m) => { const n = m.geometry.attributes.position.count, C = new Float32Array(n * 3), c = m.material.color; for (let i = 0; i < n; i++) { C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; } m.geometry.setAttribute("color", new T.BufferAttribute(C, 3)); };
    const join = (box) => {
      const parts = []; box.updateMatrixWorld(true);
      const home = new T.Matrix4().copy(box.matrixWorld).invert();
      box.traverse((m) => { if (m.isMesh) parts.push(m); });
      if (parts.length === 1 && parts[0].material === mat) return;
      const b = V.Clay(), flip = (geo) => { const q = geo.clone(), I = q.index.array, N = q.attributes.normal.array; for (let i = 0; i < I.length; i += 3) { const a = I[i]; I[i] = I[i + 1]; I[i + 1] = a; } for (let i = 0; i < N.length; i++) N[i] = -N[i]; return q; };
      parts.forEach((m) => {
        const both = m.material.side === T.DoubleSide; if (m.material !== mat) { paint(m); m.material.dispose(); }
        b.under(new T.Matrix4().multiplyMatrices(home, m.matrixWorld), () => { b.put(m.geometry, null); if (both) b.put(flip(m.geometry), null); });
      });
      box.clear(); box.add(new T.Mesh(b.geo(), mat));
    };
    k.children.forEach((kid) => {
      if (kid.isMesh) return;
      if (/^sunhat/.test(kid.name)) { kid.traverse((m) => { if (m.isMesh && m.material !== mat) { paint(m); m.material.dispose(); m.material = mat; } }); return; }
      if (k.wheels && k.wheels.length && k.wheels[0].parent === kid) kid.children.forEach(join); else join(kid);
    });
  }

  /* ---------- The clay look: a face that shows feelings ----------
     eyes: how open, and where they look. brows: [height, tilt] for each side. mouth: which shape. tilt: the head. */
  const MOODS = {
    calm: { open: 1, look: [0, 0], brows: [[0, 0.1], [0, 0.1]], mouth: "smile" },
    happy: { open: 1, look: [0, 0.01], brows: [[0.028, 0.06], [0.028, 0.06]], mouth: "laugh", tilt: 0.06 },
    thinking: { open: 0.92, look: [0.024, 0.032], brows: [[0.004, -0.08], [0.045, 0.2]], mouth: "hmm", tilt: -0.12 },
    kind: { open: 1.04, look: [0, 0], brows: [[0.03, 0.34], [0.03, 0.34]], mouth: "warm", tilt: 0.1 },
    proud: { open: 0, look: [0, 0], brows: [[0.035, 0.05], [0.035, 0.05]], mouth: "laugh", tilt: 0.04 }
  };
  KIT.kkMoods = Object.keys(MOODS);
  /* Each head's mouth: how high it is, how big, and how far it stands off the face. The bearded heads have less room. */
  const MOUTH = { Knight: [1.436, 1, 0], Mage: [1.446, 1, 0], Rogue: [1.446, 1, 0], Ranger: [1.394, 0.76, 0.014], Barbarian: [1.4, 0.86, 0.042] };
  /* Under a mustache the mouth sits a little lower and smaller, so the smile and teeth show below it */
  const UNDER = { low: 0.036, wide: 0.9 };
  /* One feeling on one kind of head is one shape, made the first time it is needed and shared by everyone who has it */
  const faces = {};
  function faceShape(head, hair, name, shut, fine, stache) {
    const id = [head, hair, name, shut ? 1 : 0, fine ? 1 : 0, stache ? 1 : 0].join("/");
    if (faces[id]) return faces[id];
    const K = V.clay, mood = MOODS[name], lash = head === "Mage" || head === "Rogue", b = V.Clay(), DARK = "#231A18", LIP = head === "Barbarian" ? "#C98374" : "#7A3A30", closed = shut || mood.open < 0.25, n = fine ? 8 : 5;
    const ball = (nu, nv) => K.surf(nu, nv, (u, v) => { const a = u * TAU, p = v * Math.PI; return [Math.cos(a) * Math.sin(p), Math.cos(p), -Math.sin(a) * Math.sin(p)]; }, true);
    const big = ball(fine ? 20 : 12, fine ? 12 : 6), small = ball(fine ? 14 : 7, fine ? 8 : 4);
    const put = (x, y, z, ry, rx, rz, sx, sy, fill) => b.under(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")), new T.Vector3(sx, sy, 1)), fill);
    /* Eyes: a tall dark oval with a warm brown lower half and two glints, set on the curve of the face */
    [-1, 1].forEach((sd, i) => {
      const x = sd * 0.196, y = 1.602, z = faceZ(x, y) - 0.012;
      if (closed) {
        /* Shut eyes curve down in a blink and up when they are squeezed shut by a big smile */
        const up = mood.open < 0.25 ? -1.25 : 1;
        put(x, y + (up < 0 ? 0 : -0.01), z, sd * 0.34, 0, 0, 1, 1, () => b.put(K.tube([[-0.07, 0.012, 0.012], [-0.035, -0.012, 0.024], [0, -0.02, 0.028], [0.035, -0.012, 0.024], [0.07, 0.012, 0.012]].map((p) => [p[0], p[1] * up, p[2]]), 0.0125, n), "#2A1E1A"));
      } else {
        const lx = mood.look[0] * 0.7, ly = mood.look[1] * 0.7;
        put(x + lx * Math.cos(sd * 0.34), y + ly, z - lx * Math.sin(sd * 0.34), sd * 0.34, 0, 0, 1, mood.open, () => {
          b.put(big, DARK, 0, 0, 0, 0, 0, 0, 0.066, 0.092, 0.03).put(big, "#6A4128", 0, -0.026, 0.0085, 0, 0, 0, 0.047, 0.054, 0.024).put(big, DARK, 0, -0.008, 0.0125, 0, 0, 0, 0.034, 0.047, 0.0225);
          b.put(small, "#FFFFFF", 0.02, 0.036, 0.031, 0, 0, 0, 0.0225, 0.0255, 0.009).put(small, "#FFFFFF", -0.021, -0.036, 0.032, 0, 0, 0, 0.011, 0.012, 0.006);
          if (lash) b.put(K.tube([[-0.03, 0.078, 0.01], [0.012, 0.09, 0.016], [0.048, 0.076, 0.014], [0.074, 0.062, 0.006], [0.1, 0.07, -0.006]].map((p) => [p[0] * sd, p[1], p[2]]), (v) => 0.013 * (1 - Math.pow(Math.abs(v * 2 - 1), 3) * 0.55), n), DARK);
        });
      }
      /* Eyebrows, thick in the middle and round at the ends. A hat's brim sits just above them. */
      const [up, tilt] = mood.brows[i], bx = sd * 0.2, by = 1.757;
      put(bx, by + up, faceZ(bx, by) + 0.004, sd * 0.36, 0, -sd * tilt, 1, 1, () => b.put(K.tube([[-0.092, -0.016, -0.012], [-0.055, 0.006, 0.004], [0, 0.017, 0.012], [0.055, 0.006, 0.004], [0.092, -0.016, -0.014]], (v) => 0.01 + (lash ? 0.0165 : 0.021) * Math.sin(Math.PI * (0.12 + v * 0.76)), n), hair));
    });
    const [low0, wide0, off] = MOUTH[head] || MOUTH.Knight, low = low0 - (stache ? UNDER.low : 0), wide = wide0 * (stache ? UNDER.wide : 1), shape = mood.mouth, laugh = shape === "laugh", y = low + (shape === "smile" || shape === "hmm" ? 0.012 : 0.022) * wide, k = wide * (laugh ? 1.16 : 1);
    put(shape === "hmm" ? 0.02 : 0, y, faceZ(0, y) + 0.005 + off, 0, 0.12, 0, k, k, () => {
      const line = (pts, r) => b.put(K.tube(pts, (v) => r * (0.55 + 0.45 * Math.sin(Math.PI * v)), n), LIP);
      const curve = (w, d, m) => Array.from({ length: m }, (_, i) => { const u = i / (m - 1) * 2 - 1; return [u * w, u * u * d - d, -Math.abs(u) * u * u * w * 0.2]; });
      if (shape === "smile") line(curve(0.088, 0.036, 9), 0.0145);
      if (shape === "warm") line(curve(0.112, 0.052, 11), 0.0155);
      if (shape === "hmm") line([[-0.045, -0.02, 0], [-0.015, -0.012, 0.004], [0.02, -0.012, 0.004], [0.056, 0.004, 0]], 0.0145);
      if (laugh) {
        /* An open smile: round below, nearly flat on top, with teeth and a tongue */
        const dee = (w, h, z, top) => K.surf(fine ? 22 : 14, 3, (u, v) => { const a = u * TAU, x = Math.cos(a), q = 1 - v, s = Math.sin(a); return [x * w * v, (s > 0 ? s * h * top : s * h) * v, z + 0.012 * q * (1 + q) - x * x * v * v * 0.022]; }, true);
        b.put(dee(0.116, 0.092, 0, 0.17), LIP).put(dee(0.103, 0.079, 0.005, 0.1), "#5B1F24").put(K.rbox(0.158, 0.026, 0.014, 0.008), "#FFFDF8", 0, -0.009, 0.0245).put(small, "#E77D7D", 0, -0.055, 0.0165, 0, 0, 0, 0.05, 0.02, 0.009);
      }
    });
    return (faces[id] = b.geo());
  }
  function clayFace(k, c, fine) {
    const head = c.kk.parts[0].split("_")[0], hair = c.kk.colors.hair || "#3A2A20", stache = (c.extras || []).includes("mustache"), m = new T.Mesh(faceShape(head, hair, "calm", false, fine, stache), mat), nod = k.bend("head", ["head"]), level = (c.extras || []).includes("hardhat");
    let held = null, now = "calm", shut = false, last = 0, turns = 0;
    const seed = Array.from(c.id + hair + c.kk.colors.top).reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 997, 7), REST = { idle: 1, sit: 1 };
    m.userData.face = m.userData.noCast = true;   // small and close to the skin, so it makes no shadow of its own
    k.attach(m, "head").name = "face, on head";
    const show = (name, eyes) => { if (name === now && eyes === shut) return; now = name; shut = eyes; m.geometry = faceShape(head, hair, name, eyes, fine, stache); };
    const tilt = () => { nod.rz = level ? 0 : MOODS[now].tilt || 0; };   // a hard hat sits level, so that person's head stays straight
    k.mood = (name) => { held = MOODS[name] ? name : null; show(held || "calm", false); tilt(); };
    /* Called by k.play. A blink is one frame long, once in every two or three times through the clip. It never falls on
       frame 0, so a still picture and a person under reduce motion have open eyes. */
    k.feel = (clip, f) => {
      const n = KIT.kkClip(clip).n; f = f || 0;
      if (f < last) turns++;
      last = f;
      const turn = turns + Math.floor(f / n) + seed;
      show(held || (clip === "cheer" || clip === "wave" ? "happy" : "calm"), !!REST[clip] && Math.floor(f % n) === 5 && turn % 5 % 2 === 1);
      tilt();
    };
  }

  /* A small smile and a glint in each eye. Heads with a mustache or beard get the glint only. */
  const SMILE = { Knight: 1.4, Mage: 1.41, Rogue: 1.41 };
  function face(g, c) {
    const headName = c.kk.parts[0].split("_")[0], o = new T.Group(), white = lam("#FFFFFF");
    [-1, 1].forEach((sd) => { const s = new T.Mesh(new T.SphereGeometry(0.026, 8, 6), white); s.scale.z = 0.5; s.position.set(sd * 0.19 + 0.022, 1.632, 0.452); o.add(s); });
    if (SMILE[headName]) {
      const m = new T.Mesh(new T.TorusGeometry(0.105, 0.017, 6, 14, Math.PI * 0.62), lam("#4A2418"));
      m.rotation.z = Math.PI + Math.PI * 0.19; m.scale.z = 0.6; m.position.set(0, SMILE[headName] + 0.085, 0.452); o.add(m);
    }
    g.attach(o, "head").name = "face, on head";
  }
  /* A wide sun hat worn level hides the whole face from a camera that looks down, so games push it back (Chris, 2026-12-13).
     It turns around the middle of the head, so it stays on the hair all the way round, front and back (2026-12-24).
     Caps and hard hats are small enough to show the face, so they sit level (Chris, 2026-12-16). */
  KIT.kkHatBack = function (k) {
    const TIP = -0.62, Y = 1.72, Z = 0;
    k.children.forEach((holder) => {
      if ((holder.name || "").indexOf("sunhat") !== 0 || !holder.children[0]) return;
      const hat = holder.children[0]; hat.rotation.x = TIP;
      hat.position.set(0, Y - (Y * Math.cos(TIP) - Z * Math.sin(TIP)), Z - (Y * Math.sin(TIP) + Z * Math.cos(TIP)));
    });
  };
  /* opt.skip: names of extras to leave off (for example hand tools in a head-and-shoulders picture). opt.fast: see kk-rig.js. */
  function build(c, pose, opt) {
    opt = opt || {};
    /* The clay kit's materials name themselves, so a person fits the scene they are put in */
    clay = !!V.clay && (opt.clay === undefined ? !!mat.customProgramCacheKey && /^clay/.test(mat.customProgramCacheKey()) : !!opt.clay) && c.kk.face !== false;
    const was = V.fine;
    if (clay && V.clay.fine) V.fine = V.clay.fine;
    try { return make(c, pose, opt); } finally { V.fine = was; }
  }
  function make(c, pose, opt) {
    const skip = opt.skip || {}, ex = (c.extras || []).filter((e) => !skip[e]);
    /* Under a welding mask the hair is drawn in harder, since the flipped-up shield sits close over the forehead */
    let o = ex.includes("weldmask") ? Object.assign({ tuck: { y: BRIM - 0.03, top: BRIM + 0.3, k: 0.74 } }, c.kk) : ex.some((e) => HATS[e]) ? Object.assign({ tuck: { y: BRIM, top: BRIM + 0.33, k: 0.84 } }, c.kk) : c.kk;
    if (opt.fast) o = Object.assign({ fast: true }, o);
    if (clay) { o = Object.assign({}, o, { clayFace: true, round: !opt.fast }); if (o.tuck && !ex.includes("weldmask")) o.tuck = { y: BRIM, top: BRIM + 0.27, k: 0.8 }; }
    const k = KIT.kkPerson(T, o, mat), p = pose || c.pose || "idle";
    k.clay = clay;
    k.pose(p, 0);
    if (clay) clayFace(k, c, !opt.fast); else if (c.kk.face !== false) face(k, c);
    if (clay && c.kk.arms === "short") [1, -1].forEach((sd) => sleeve(k, sd, c.kk.colors.sleeve || c.kk.colors.top));
    if (c.kk.torso) { const w = Cloth(c); (c.kk.details || []).forEach((d) => DETAILS[d](w, c)); k.cloth = w; }
    /* Each piece of gear is named after what it is, for tools/model-check.js */
    ex.forEach((e) => { const had = k.children.length; (clay && SOFT[e] || KKX[e] || SOFT[e])(k, c); k.children.slice(had).forEach((x) => { x.name = e + (x.name ? ", " + x.name : ""); }); });
    if (k.cloth) k.cloth.done(k);
    if (clay) joinGear(k);
    /* k.play(clip, frame, o) is how every game and the reference viewer show a clip, so a person moves the same way
       everywhere and there is one copy to change (Chris, 2026-12-15). Call it in place of k.pose. For most people it is
       the clip as recorded. People with a mobility aid get the differences below.
       o is optional and lets a game ease things in: { up: how far the free hand is raised, 0 to 1, wag: seconds, for the
       wave of that hand, roll: how far the wheels have turned }.
       A crutch or cane: that hand stays on the grip in every clip, and the tip swings in step with a walk. The arm
       keeps its standing pose measured from the chest, so it stays joined to the body when a clip bends or lowers it
       (sit, dig, pick up). The aid goes where the hand goes and tips forward to keep its foot on the floor. To celebrate
       (cheer or wave) both feet stay down and only the free hand waves (Chris, 2026-12-13). The pack's clips do their
       hand work with the right hand, so with a crutch, which is on the right, the free left hand does it instead. */
    const ARM = (sd) => ["upperarm.", "lowerarm.", "wrist.", "hand.", "handslot."].map((n) => n + sd);
    k.play = (name, f) => k.pose(name, f);
    if (k.aid && k.aidHand) {
      const side = k.aidHand, other = side === "r" ? "l" : "r";
      const grip = k.graft(ARM(side), "chest"), swap = side === "r" ? k.graft(ARM(other), "chest", { src: ARM(side), mirror: true }) : null, free = k.bend("upperarm." + other, ARM(other));
      grip.from = "idle";
      k.pose("idle", 0);
      const rest = k.jpos("handslot." + side), home = k.aid.position.clone(), tall = home.y - 0.02;
      k.play = (name, f, o) => {
        o = o || {};
        const glad = name === "cheer" || name === "wave", stride = name === "walk" || name === "run", still = name === "idle" || name === "tpose";
        const up = o.up != null ? o.up : glad ? 1 : 0;
        grip.on = !glad && !still;
        if (swap) swap.on = !glad && !still && !stride;
        free.rz = (other === "l" ? 1 : -1) * (1.95 + Math.sin(o.wag != null ? o.wag * 7 : f * 0.45) * 0.2) * up;
        k.pose(glad ? "idle" : name, f);
        const at = grip.on ? k.jpos("handslot." + side).sub(rest) : null, high = at ? home.y + at.y : home.y;
        if (at) k.aid.position.copy(home).add(at); else k.aid.position.copy(home);
        k.aid.rotation.x = (stride ? Math.sin((f / KIT.kkClip(name).n) * Math.PI * 2) * 0.24 : 0) - (high < tall ? Math.acos(Math.max(0.2, high / tall)) : 0);
      };
    }
    /* A wheelchair: the person stays seated in every clip. Walk and Run roll the wheels while the arms push the rims,
       one push for every third of a wheel turn: the hands go forward along the rim, then lift back. Any other clip
       plays its arms and head on the seated body, so a cheer raises both arms without a hop. */
    if (k.wheels) {
      const push = [k.bend("upperarm.l", ARM("l")), k.bend("upperarm.r", ARM("r"))], upper = k.graft(ARM("l").concat(ARM("r"), ["head"]), "chest");
      k.play = (name, f, o) => {
        o = o || {};
        const stride = name === "walk" || name === "run", seated = name === "idle" || name === "sit" || name === "sitfloor" || name === "pushups";
        if (stride) {
          const roll = o.roll != null ? o.roll : (f / KIT.kkClip(name).fps) * (name === "run" ? 14 : 9), a = Math.sin(roll * 1.5);
          k.wheels.forEach((w) => { w.rotation.x = roll; });
          push[0].rx = push[1].rx = 0.8 - 0.3 * a; push[0].rz = 0.22; push[1].rz = -0.22;
        } else push.forEach((b) => { b.rx = 0; b.rz = 0; });
        upper.on = !stride && !seated; upper.from = name; upper.frame = f;
        k.pose("sit", 0);
      };
    }
    if (k.feel) { const act = k.play; k.play = (name, f, o) => { k.feel(name, f); act(name, f, o); }; }
    k.pose(p, 0);
    return k;
  }

  KIT.kkBuild = (three, c, material, pose, opt) => { T = three; mat = material; return build(c, pose, opt); };
  /* Every piece of gear this file can make, for tools/model-check.js and tools/viewer-coverage.js */
  KIT.kkGearNames = Object.keys(KKX).reduce((o, k) => { o[k] = 1; return o; }, {});
  KIT.kkHandItems = { hammer: 1, wrench: 1, trowel: 1, plans: 1, pillbottle: 1, flask: 1, medbag: 1, clipboard: 1, tablet: 1, briefcase: 1, band: 1, laptop: 1, pixelpad: 1, phone: 1, robot: 1 };
})();
