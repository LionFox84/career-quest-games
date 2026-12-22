/* The places behind Signal Squad's three missions, drawn as pixel art in code (no image files):
   a radio room (Light Code), a game studio (Sprite Studio), and a robot lab (Robot Run).

   KIT.ssRoom(svg, place, b) does two things for one round:
   - It frames the picture so the board fills the scene. b is the board { x, y, w, h }, in the units it is drawn in, and it is
     made as large as it can be with room left for the coach's speech bubble above it. When the window changes
     size, or a longer question needs a taller bubble, the frame is worked out again.
   - It paints the room around the board, right to the edges, at the same pixel size on every screen.
   The room is one still picture under everything else. Nothing in it moves, is tapped, or is read aloud, and its
   colors are softer than the board's so the board is the first thing to see. Everything stands on something. */
(function () {
  const { s } = KIT;

  /* ---------- A small pixel painter ---------- */
  const memo = {};
  const rgb = (c) => memo[c] || (memo[c] = [1, 3, 5].map((i) => parseInt(c.substr(i, 2), 16)));
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  function Painter(W, H) {
    W = Math.max(1, Math.round(W)); H = Math.max(1, Math.round(H));
    const d = new Uint8ClampedArray(W * H * 4);
    const dot = (x, y, c, a) => {
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      const i = (y * W + x) * 4, k = a === undefined ? 1 : a;
      d[i] += (c[0] - d[i]) * k; d[i + 1] += (c[1] - d[i + 1]) * k; d[i + 2] += (c[2] - d[i + 2]) * k; d[i + 3] = 255;
    };
    const P = {
      W, H,
      /* A filled box. a is how strong the color is, 0 to 1. */
      r(x, y, w, h, c, a) { c = rgb(c); x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) dot(i, j, c, a); return P; },
      /* A box with an outline and its four corner pixels left out */
      o(x, y, w, h, c, line, lite) { P.r(x + 1, y, w - 2, h, line).r(x, y + 1, w, h - 2, line).r(x + 1, y + 1, w - 2, h - 2, c); if (lite) P.r(x + 1, y + 1, w - 2, 1, lite); return P; },
      disc(cx, cy, r, c, a) { c = rgb(c); for (let j = Math.floor(cy - r); j <= cy + r; j++) for (let i = Math.floor(cx - r); i <= cx + r; i++) if ((i - cx) * (i - cx) + (j - cy) * (j - cy) <= r * r + 0.3) dot(i, j, c, a); return P; },
      line(x0, y0, x1, y1, c, w) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) P.r(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w || 1, w || 1, c); return P; },
      /* Colors that change from top to bottom, mixed with a dot pattern the way old games did */
      grad(x, y, w, h, stops) { const cs = stops.map(rgb); for (let j = 0; j < h; j++) { const t = (j / Math.max(1, h - 1)) * (cs.length - 1), n = Math.min(cs.length - 2, Math.floor(t)); for (let i = 0; i < w; i++) dot(x + i, y + j, t - n > BAYER[((y + j) & 3) * 4 + ((x + i) & 3)] ? cs[n + 1] : cs[n]); } return P; },
      /* Soft light in steps */
      glow(cx, cy, r, c, a, flat) { c = rgb(c); for (let j = Math.floor(cy - r); j <= cy + r; j++) for (let i = Math.floor(cx - r); i <= cx + r; i++) { const q = 1 - Math.hypot(i - cx, (j - cy) * (flat || 1)) / r; if (q > 0) { const k = Math.floor(q * 4 + BAYER[(j & 3) * 4 + (i & 3)]) / 4; if (k > 0) dot(i, j, c, Math.min(1, k) * a); } } return P; },
      /* A little picture from rows of letters. pal names each letter's color. A space or a dot is see-through. */
      spr(x, y, rows, pal, flip) { x = Math.round(x); y = Math.round(y); rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = pal[row[flip ? row.length - 1 - i : i]]; if (c) dot(x + i, y + j, rgb(c)); } }); return P; },
      url() { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), im = g.createImageData(W, H); im.data.set(d); g.putImageData(im, 0, 0); return c.toDataURL(); }
    };
    return P;
  }
  const rnd = (seed) => { let r = seed; return () => { r = (r * 16807) % 2147483647; return r / 2147483647; }; };

  /* ---------- Things that stand in the rooms. x is the left edge and y the row they stand on. ---------- */
  const LINE = "#2B2438";
  const T = {
    mug(P, x, y, c) { P.o(x, y - 8, 8, 8, c, LINE).r(x + 1, y - 7, 6, 1, "#5A3B2C").r(x + 2, y - 5, 1, 4, "#FFFFFF", 0.35).r(x + 8, y - 6, 2, 1, LINE).r(x + 9, y - 6, 1, 4, LINE).r(x + 8, y - 3, 2, 1, LINE); },
    plant(P, x, y, pot) {
      P.spr(x, y - 22, ["......g......g...", "..g..gG..g..gG...", ".gG..gG.gG..gG.g.", ".gGg.gGggG.gG.gG.", "..gG.gGgGggG.gG..", "...gGgGgGgGggG...", "g..gGGgGgGGgG..g.", "gGg.gGGgGGgGggGG.", ".gGGggGGGGgGGGg..", "...gGGgGGgGGg....", ".....gGGGGg......", "......gGGg......."], { g: "#6FA872", G: "#3F7A58" });
      P.o(x + 2, y - 11, 13, 4, pot, LINE).o(x + 3, y - 8, 11, 8, pot, LINE).r(x + 4, y - 7, 2, 6, "#FFFFFF", 0.22);
    },
    cactus(P, x, y) { P.spr(x, y - 17, ["....gg....", "...gGGg...", "...gGGgg..", ".g.gGGgGg.", "gGggGGgGg.", "gGggGGGg..", ".gGGGGg...", "...gGGg...", "...gGGg..."], { g: "#79B07A", G: "#4C8A62" }); P.o(x + 1, y - 8, 8, 8, "#C9785A", LINE, "#DD9374"); },
    books(P, x, y, list) { let i = x; list.forEach(([w, h, c]) => { P.r(i, y - h, w, h, c).r(i, y - h, 1, h, "#FFFFFF", 0.22).r(i, y - h + 2, w, 1, "#FFFFFF", 0.4).r(i + w - 1, y - h, 1, h, "#1B1630", 0.3); i += w; }); return i; },
    lamp(P, x, y, c, flip) {
      const X = (v, w) => flip ? x + 18 - v - (w || 1) : x + v;
      P.o(X(2, 12), y - 3, 12, 3, c, LINE); P.line(X(8), y - 4, X(4), y - 14, LINE, 2).line(X(4), y - 14, X(11), y - 23, LINE, 2);
      P.spr(flip ? x : x + 7, y - 27, ["...ccc.....", "..ccccc....", ".cccccccc..", "ccccccccccc", ".yyyyyyyyy."], { c, y: "#FFE9A6" }, flip);
    },
    /* An old table radio with a dial */
    radio(P, x, y, c) {
      P.line(x + 22, y - 17, x + 29, y - 32, "#B9C0D0", 1).r(x + 28, y - 34, 3, 3, "#E9746B");
      P.o(x, y - 17, 27, 16, c, LINE, "#FFFFFF").r(x + 1, y - 16, 25, 1, "#FFFFFF", 0.2).r(x + 3, y - 1, 3, 1, LINE).r(x + 21, y - 1, 3, 1, LINE);
      for (let i = 0; i < 5; i++) P.r(x + 3, y - 14 + i * 2, 11, 1, "#2B2438", 0.55);
      P.o(x + 16, y - 14, 9, 5, "#F6E3AE", LINE).r(x + 20, y - 13, 1, 3, "#D9534F").disc(x + 18, y - 5, 1.5, "#F6E3AE").disc(x + 23, y - 5, 1.5, "#F6E3AE");
    },
    mic(P, x, y) {
      P.o(x + 1, y - 3, 13, 3, "#6C7690", LINE).r(x + 7, y - 13, 2, 10, "#8791AB");
      P.o(x + 3, y - 27, 10, 15, "#C3CADB", LINE); for (let i = 0; i < 5; i++) P.r(x + 4, y - 25 + i * 2, 8, 1, "#7C86A2"); P.r(x + 4, y - 16, 8, 3, "#E0A24A").r(x + 5, y - 26, 1, 9, "#FFFFFF", 0.4);
    },
    headphones(P, x, y) { P.spr(x, y - 15, ["....kkkkkkk....", "..kkaaaaaaakk..", ".kaakkkkkkkaak.", ".kak.......kak.", "kaak.......kaak", "kak.........kak", "kak.........kak", "krrk.......krrk", "krRk.......kRrk", "krRk.......kRrk", "krRk.......kRrk", "krRk.......kRrk", "krrk.......krrk", ".kk.........kk."], { k: LINE, a: "#59627E", r: "#D0675B", R: "#E88C7C" }); },
    key(P, x, y) { P.o(x, y - 4, 22, 4, "#8D6242", LINE, "#B08257").r(x + 5, y - 7, 3, 3, "#D9B45B").r(x + 3, y - 8, 14, 2, "#E6C877").disc(x + 17.5, y - 10, 2, LINE); },
    clock(P, cx, cy) { P.disc(cx, cy, 9, LINE).disc(cx, cy, 8, "#E8B65A").disc(cx, cy, 6.5, "#FFF6DE").line(cx, cy, cx, cy - 4, LINE).line(cx, cy, cx + 3, cy + 1, "#D0675B"); [[0, -6], [6, 0], [0, 6], [-6, 0]].forEach(([a, b]) => P.r(cx + a, cy + b, 1, 1, LINE)); },
    /* A window onto the night, with the signal tower on the hill */
    window(P, x, y, w, h) {
      P.r(x - 3, y - 3, w + 6, h + 6, LINE).r(x - 2, y - 2, w + 4, h + 4, "#C9A983").r(x - 2, y - 2, w + 4, 1, "#E3C9A4").grad(x, y, w, h, ["#232A5C", "#3B3F82", "#6E5AA0", "#C47E96"]);
      const r = rnd(77); for (let i = 0; i < w * h / 90; i++) P.r(x + Math.floor(r() * w), y + Math.floor(r() * h * 0.55), 1, 1, i % 4 ? "#C9D0F2" : "#FFE9A6");
      P.disc(x + w * 0.24, y + h * 0.2, 5, "#FFF3CF").disc(x + w * 0.24 + 2, y + h * 0.2 - 1, 4, "#2E3570");
      for (let i = 0; i < w; i++) { const k = Math.round(h * 0.72 - Math.sin(i / 9 + 1) * 3 - Math.sin(i / 4) * 1), q = Math.round(h * 0.84 + Math.sin(i / 7) * 2); P.r(x + i, y + k, 1, h - k, "#4B3F7A").r(x + i, y + q, 1, h - q, "#33305F"); }
      const tx = x + Math.round(w * 0.68), ty = y + Math.round(h * 0.26), tb = y + Math.round(h * 0.82), n = tb - ty;
      for (let j = 0; j < n; j++) { const q = Math.round(1 + j / n * 5); P.r(tx - q, ty + j, 1, 1, "#D7DCF0").r(tx + q, ty + j, 1, 1, "#D7DCF0"); if (j % 6 === 5) P.r(tx - q, ty + j, q * 2, 1, "#A9B1D6"); }
      P.r(tx, ty - 5, 1, 5, "#D7DCF0").glow(tx, ty - 6, 7, "#FF8E7A", 0.5).r(tx - 1, ty - 7, 2, 2, "#FF8E7A");
      for (let i = 0; i < w / 5; i++) if (r() < 0.6) P.r(x + 1 + i * 5, y + h - 3 - Math.floor(r() * 4), 1, 1, "#FFD88A");
      P.r(x + Math.floor(w / 2) - 1, y, 2, h, "#C9A983").r(x, y + Math.floor(h * 0.5), w, 2, "#C9A983").r(x - 5, y + h + 2, w + 10, 3, "#E3C9A4").r(x - 5, y + h + 5, w + 10, 1, LINE);
    },
    shelf(P, x, y, w) { P.r(x, y, w, 3, "#A87650").r(x, y, w, 1, "#C79568").r(x, y + 3, w, 1, "#4C3040"); [x + 4, x + w - 7].forEach((q) => P.r(q, y + 4, 3, 3, "#6E4A3A").r(q, y + 4, 1, 5, "#6E4A3A")); },
    /* A map of the world with pins joined by signals */
    map(P, x, y, w, h) {
      P.o(x, y, w, h, "#EAD7AC", "#6A4B3C").r(x + 2, y + 2, w - 4, h - 4, "#8FB6BE");
      const land = [[0.08, 0.2, 0.26, 0.22], [0.15, 0.42, 0.13, 0.12], [0.24, 0.54, 0.13, 0.3], [0.45, 0.2, 0.14, 0.18], [0.45, 0.42, 0.18, 0.34], [0.58, 0.18, 0.32, 0.26], [0.68, 0.44, 0.1, 0.14], [0.78, 0.66, 0.14, 0.14]];
      land.forEach(([a, b, c, e]) => P.o(x + 2 + (w - 4) * a, y + 2 + (h - 4) * b, Math.max(4, (w - 4) * c), Math.max(3, (h - 4) * e), "#C8C98A", "#A9AF77"));
      const pin = [[0.16, 0.36], [0.5, 0.3], [0.8, 0.36]].map(([a, b]) => [Math.round(x + w * a), Math.round(y + h * b)]);
      P.line(pin[0][0], pin[0][1], pin[1][0], pin[1][1], "#D0675B").line(pin[1][0], pin[1][1], pin[2][0], pin[2][1], "#D0675B"); pin.forEach(([a, b]) => P.r(a - 1, b - 1, 2, 2, "#B5432E"));
      P.r(x + w / 2 - 1, y - 1, 2, 2, "#D9B45B");
    },
    poster(P, x, y, w, h, bg, c, map) { P.r(x + 1, y + 1, w, h, "#1B1630", 0.3).r(x, y, w, h, "#EFE7F5").r(x + 1, y + 1, w - 2, h - 2, bg); const u = Math.max(1, Math.floor((w - 5) / map[0].length)), ox = x + Math.floor((w - u * map[0].length) / 2), oy = y + Math.floor((h - 5 - u * map.length) / 2) + 1; map.forEach((row, j) => [...row].forEach((q, i) => { if (q === "1") P.r(ox + i * u, oy + j * u, u, u, c); })); P.r(x + 4, y + h - 5, w - 8, 2, c, 0.7); },
    pad(P, x, y, c) { P.spr(x, y - 11, ["...kkkk.....kkkk...", "..kcccckkkkkcccck..", ".kccwcccccccccrcck.", ".kcwwwccccccbccgck.", ".kccwccckkkccycckk.", "kcccccccccccccccck.", "kcccckkkkkkkkkcccck", "kccck.........kccck", "kcck...........kcck", ".kk.............kk."], { k: LINE, c, w: "#F3EFFF", r: "#E9746B", b: "#7CB6EC", g: "#7ED0A2", y: "#FFD88A" }); },
    cart(P, x, y, c) { P.o(x, y - 11, 9, 11, "#8E86AC", LINE).r(x + 2, y - 9, 5, 5, c).r(x + 2, y - 2, 5, 1, "#5B5480"); },
    trophy(P, x, y) { P.spr(x, y - 13, ["kkkkkkkkkkk", "kyykyyykyyk", "k.kyyyyyk.k", "k.kyyyyyk.k", ".kkyyyyykk.", "...kyyyk...", "....kyk....", "....kyk....", "...kyyyk...", "..kbbbbbk..", "..kbbbbbk..", "..kkkkkkk.."], { k: LINE, y: "#EFC158", b: "#7A5340" }); },
    plush(P, x, y, c, dark) { P.spr(x, y - 14, ["..k..........k..", "..kc........ck..", "...kcckkkkcck...", "..kcccccccccck..", ".kcccccccccccck.", ".kccwwccccwwcck.", ".kccwkccccwkcck.", ".kcccccccccccck.", ".kccccdddccccck.", "kkcccccccccccckk", "kdkcccccccccckdk", ".kkcckkkkkkcckk.", "..kddk....kddk..", "...kk......kk..."], { k: LINE, c, d: dark, w: "#FFFFFF" }); },
    speaker(P, x, y) { P.o(x, y - 30, 15, 30, "#51497C", LINE, "#6C63A0").disc(x + 7, y - 22, 4, LINE).disc(x + 7, y - 22, 3, "#8C83BE").disc(x + 7, y - 10, 6, LINE).disc(x + 7, y - 10, 5, "#8C83BE").disc(x + 7, y - 10, 2, LINE); },
    tablet(P, x, y) { P.o(x, y - 6, 30, 6, "#D8D2EE", LINE, "#FFFFFF").r(x + 3, y - 4, 24, 2, "#6C63A0").line(x + 20, y - 7, x + 27, y - 15, "#EFC158", 2).r(x + 19, y - 7, 2, 2, LINE); },
    keyboard(P, x, y, w) { P.o(x, y - 6, w, 6, "#CFC8EA", LINE, "#F3EFFF"); for (let j = 0; j < 2; j++) for (let i = 2; i < w - 3; i += 3) P.r(x + i, y - 5 + j * 2, 2, 1, (i + j) % 7 === 0 ? "#E9A06B" : "#7D74AE"); },
    crate(P, x, y, w, h) { P.o(x, y - h, w, h, "#A77B55", LINE, "#C99C70").r(x + 2, y - h + 3, w - 4, h - 5, "#8E6446"); P.line(x + 2, y - h + 3, x + w - 4, y - 4, "#A77B55", 2).r(x + 2, y - h + 3, 2, h - 5, "#A77B55").r(x + w - 4, y - h + 3, 2, h - 5, "#A77B55"); },
    cone(P, x, y) { P.spr(x, y - 15, [".....kk.....", "....kook....", "....kook....", "...koOOok...", "...kwwwwk...", "..kwwwwwwk..", "..kooOOook..", "..koOOOOok..", ".kwwwwwwwwk.", ".kooooooook.", "kkkkkkkkkkkk", "koooooooooOk", "kkkkkkkkkkkk"], { k: LINE, o: "#E08A4C", O: "#EFA566", w: "#F6EFE2" }); },
    /* A small robot that watches */
    bot(P, x, y, c, lite) { P.spr(x, y - 21, [".......yy.......", ".......yy.......", ".......kk.......", ".......kk.......", "..kkkkkkkkkkkk..", ".kllllllllllcck.", ".klcccccccccck.", ".kcnnnnnnnnnnck.", ".kcnnmnnnnmnnck.", ".kcnnmnnnnmnnck.", ".kcnnnnnnnnnnck.", ".kcccccccccccck.", ".kcccccccccccck.", ".kccccyycccccck.", "..kkkkkkkkkkkk..", "...kddk..kddk...", "...kddk..kddk...", "...kddk..kddk...", "....kk....kk...."], { k: LINE, c, l: lite, y: "#EFC158", n: "#232A4C", m: "#8FE6D2", d: "#5B6580" }); },
    wheel(P, cx, cy, r) { P.disc(cx, cy, r, LINE).disc(cx, cy, r - 1, "#5B6580").disc(cx, cy, r - 3, "#C3CADB").disc(cx, cy, 1, LINE); },
    gear(P, cx, cy, r, c) { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; P.r(cx + Math.cos(a) * r - 1, cy + Math.sin(a) * r - 1, 3, 3, c); } P.disc(cx, cy, r - 0.5, c).disc(cx, cy, r * 0.42, "#2C3A52"); }
  };

  /* ---------- The rooms. B is the board in the painter's pixels: { x0, y0, x1, y1 }. ---------- */
  const ROOM = {
    /* A cozy radio room at night. The board is the front of a big wooden radio on the desk. */
    radio(P, B) {
      const W = P.W, H = P.H, D = B.y1 - 1, mid = (B.x0 + B.x1) / 2;
      for (let x = 0, n = 0; x < W; x += 13, n++) { const q = ((x - Math.floor(mid)) % 26 + 26) % 26 < 13; P.r(x, 0, 13, D, q ? "#4A6880" : "#46637A").r(x, 0, 1, D, "#3A5468").r(x + 1, 0, 1, D, "#577790"); }
      P.r(0, D - 12, W, 12, "#3A5468").r(0, D - 13, W, 1, "#6B8AA0").r(0, D - 14, W, 1, "#334A5D");
      P.glow(mid, (B.y0 + B.y1) / 2, (B.x1 - B.x0) * 0.86, "#FFD08A", 0.34, 1.35);
      /* left of the radio: the window, then the microphone and headphones on the desk */
      const L = B.x0 - 7, R = B.x1 + 7, up = Math.max(6, Math.min(B.y0, D - 100));
      const ww = Math.max(34, Math.min(54, L - 14)), wh = Math.min(66, D - 56 - up), wx = Math.round(L - 8 - ww);
      T.window(P, wx, up + 8, ww, wh);
      /* right: the map, a shelf, and an old radio */
      const mw = Math.max(40, Math.min(66, W - R - 14));
      T.map(P, R + 8, up + 8, mw, Math.min(40, Math.round(mw * 0.66)));
      const sy = Math.min(D - 40, up + 8 + Math.min(40, Math.round(mw * 0.66)) + 27);
      if (D - sy > 38) { T.shelf(P, R + 6, sy, mw + 6); T.books(P, R + 9, sy, [[4, 14, "#B8695C"], [5, 16, "#5B7FA6"], [3, 13, "#D9AE62"], [5, 15, "#7A9C74"]]); T.cactus(P, R + 32, sy); if (mw > 54) T.clock(P, R + 56, sy - 10); }
      const desk = (y) => { P.r(0, y, W, H - y, "#74472F").r(0, y, W, 8, "#A5714A").r(0, y, W, 1, "#C48F62").r(0, y + 8, W, 2, "#583323"); for (let x = 6; x < W; x += 31) P.r(x, y + 3, 12, 1, "#96643F"); for (let x = ((mid | 0) % 62) - 62; x < W; x += 62) { P.o(x + 4, y + 13, 54, 26, "#80502F", "#583323", "#936240").r(x + 27, y + 24, 8, 3, "#D9B45B"); } };
      desk(D);
      T.mic(P, L - 22, D + 5); if (L > 44) T.headphones(P, L - 42, D + 5); if (L > 64) T.mug(P, L - 58, D + 5, "#5FA08C"); if (L > 92) T.books(P, L - 86, D + 4, [[5, 20, "#B8695C"], [4, 17, "#D9AE62"], [6, 22, "#5B7FA6"], [4, 18, "#7A9C74"]]);
      T.radio(P, R + 6, D + 5, "#B8695C"); if (W - R > 60) T.key(P, R + 40, D + 6);
      /* the big radio: a wooden case with two feet and an aerial on top */
      const x = B.x0 - 6, y = B.y0 - 6, w = B.x1 - B.x0 + 12, h = B.y1 - B.y0 + 9;
      P.r(x + 2, D + 4, w - 2, 3, "#3A2018", 0.45);
      P.o(x, y, w, h, "#B27A4C", LINE).r(x + 1, y + 1, w - 2, 2, "#D9A673").r(x + 1, y + 1, 2, h - 2, "#C68F5E").r(x + w - 3, y + 2, 2, h - 3, "#8E5B38").r(x + 1, y + h - 3, w - 2, 2, "#8E5B38");
      P.r(x + 10, y + h - 1, 12, 3, LINE).r(x + w - 22, y + h - 1, 12, 3, LINE);
    },

    /* A game studio in the evening. The board is a big monitor on the desk. */
    studio(P, B) {
      const W = P.W, H = P.H, D = B.y1 + 5, mid = (B.x0 + B.x1) / 2;
      P.grad(0, 0, W, D, ["#4D4581", "#5A5092", "#665A9C"]);
      for (let y = 5; y < D; y += 12) for (let x = (Math.floor(y / 12) % 2) * 12; x < W; x += 24) P.r(x, y, 2, 2, "#4A427C");
      P.glow(mid, (B.y0 + B.y1) / 2, (B.x1 - B.x0) * 0.9 + 30, "#8FD9E8", 0.32, 1.2);
      const L = B.x0 - 6, R = B.x1 + 6, up = Math.max(6, Math.min(B.y0, D - 104));
      const heart = ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"], bug = ["0100010", "0011100", "0111110", "1101011", "1111111", "0100010", "1000001"], ghost = ["0111110", "1111111", "1001001", "1111111", "1111111", "1010101"];
      T.poster(P, L - 34, up + 6, 27, 33, "#39336A", "#E8A05C", bug); if (L > 66) T.poster(P, L - 66, up + 12, 25, 30, "#2F6470", "#9FDDC5", ghost); if (L > 98) T.poster(P, L - 98, up + 6, 27, 33, "#74406A", "#F2B4C2", heart);
      /* right: two shelves of games and a trophy */
      const sw = Math.max(44, Math.min(78, W - R - 10)), s1 = up + 24, s2 = up + 52;
      T.shelf(P, R + 6, s1, sw); ["#E9746B", "#7CB6EC", "#7ED0A2", "#EFC158"].forEach((c, i) => T.cart(P, R + 9 + i * 10, s1, c)); if (sw > 60) T.trophy(P, R + 54, s1);
      if (D - s2 > 36) { T.shelf(P, R + 6, s2, sw); T.plush(P, R + 10, s2, "#8FC7B0", "#5B957F"); T.books(P, R + 30, s2, [[4, 15, "#B8695C"], [5, 17, "#EFC158"], [4, 14, "#7CB6EC"]]); if (sw > 60) T.cactus(P, R + 50, s2); }
      /* the desk */
      P.r(0, D, W, H - D, "#8A6A9A").r(0, D, W, 8, "#D9C3D8").r(0, D, W, 1, "#EFE0EC").r(0, D + 8, W, 2, "#5E4774"); for (let x = ((mid | 0) % 70) - 70; x < W; x += 70) P.o(x + 5, D + 13, 60, 28, "#957AA6", "#5E4774", "#AE94BC").r(x + 31, D + 25, 8, 3, "#EFC158");
      T.speaker(P, L - 17, D + 5); if (L > 42) T.pad(P, L - 40, D + 6, "#A79DDB"); if (L > 66) T.lamp(P, L - 62, D + 4, "#E08A6C"); if (L > 92) T.plant(P, L - 86, D + 4, "#C9785A");
      T.speaker(P, R + 2, D + 5); if (W - R > 52) T.tablet(P, R + 21, D + 6); if (W - R > 72) T.mug(P, R + 56, D + 5, "#E9A06B"); if (W - R > 92) T.plant(P, R + 72, D + 4, "#7C9CC9");
      /* the monitor's stand and case */
      P.r(mid - 26, D + 2, 54, 4, "#5E4774", 0.4).o(mid - 24, D - 1, 48, 5, "#BDB4E0", LINE, "#E9E4FF").r(mid - 9, B.y1 + 1, 18, D - B.y1 - 1, "#8E84BC");
      P.o(B.x0 - 4, B.y0 - 4, B.x1 - B.x0 + 8, B.y1 - B.y0 + 7, "#CFC7F0", LINE).r(B.x0 - 3, B.y0 - 3, B.x1 - B.x0 + 6, 1, "#F3EFFF").r(B.x0 - 3, B.y1 + 1, B.x1 - B.x0 + 6, 1, "#A79DDB").r(B.x1 - 3, B.y1 + 0, 3, 1, "#7ED0A2");
    },

    /* A robot lab seen from above. The board is a test floor with a steel frame, between two workbenches. */
    lab(P, B) {
      const W = P.W, H = P.H, mid = Math.round((B.x0 + B.x1) / 2), WALL = Math.max(8, B.y0 - 9);
      for (let y = WALL, j = 0; y < H; y += 14, j++) for (let x = mid % 14 - 14, i = 0; x < W; x += 14, i++) { P.r(x, y, 14, 14, (i + j) % 2 ? "#5E8089" : "#587982").r(x, y, 14, 1, "#6A8D95").r(x, y, 1, 14, "#6A8D95"); }
      P.r(0, 0, W, WALL, "#3E5870").r(0, WALL - 3, W, 3, "#2F4459").r(0, WALL - 4, W, 1, "#57748C").r(0, WALL, W, 3, "#1F3040", 0.35);
      P.glow(mid, (B.y0 + B.y1) / 2, (B.x1 - B.x0) * 0.85 + 26, "#D9F3EC", 0.26, 1.15);
      const L = B.x0 - 8, R = B.x1 + 8, up = Math.max(WALL + 4, 4);
      const bench = (x, y, w, h, legs) => { P.r(x + 2, y + h + legs, w, 3, "#1F3040", 0.3); P.r(x + 3, y + h, w - 6, legs, "#4B3A3E").o(x, y, w, h, "#C99A6B", LINE, "#E3B98A").r(x + 1, y + h - 3, w - 2, 2, "#A5764C"); };
      /* left: a workbench with tools and a half-built robot, then a charging dock */
      const bw = Math.max(44, Math.min(72, L - 6)), bx = L - 6 - bw;
      bench(bx, up + 22, bw, 22, 9);
      T.bot(P, bx + bw - 21, up + 39, "#9AA5BC", "#C3CADB"); T.gear(P, bx + bw - 28, up + 33, 5, "#E0A24A"); T.wheel(P, bx + bw - 39, up + 35, 5); if (bw > 62) P.line(bx + 8, up + 38, bx + 18, up + 28, "#7C86A2", 3).r(bx + 5, up + 36, 6, 6, "#D0675B");
      const dy = Math.min(H - 6, up + 98);
      if (dy - up > 78) {
        P.r(L - 35, dy - 1, 30, 4, "#1F3040", 0.3).o(L - 34, dy - 34, 27, 34, "#4C6C86", LINE, "#6F92AC").r(L - 31, dy - 31, 21, 5, "#232A4C").r(L - 30, dy - 30, 4, 3, "#7ED0A2").r(L - 25, dy - 30, 4, 3, "#7ED0A2").r(L - 20, dy - 30, 4, 3, "#7ED0A2").r(L - 15, dy - 30, 4, 3, "#4C6C86");
        T.bot(P, L - 28, dy - 2, "#E0A24A", "#F2C67E"); if (L > 62) T.crate(P, L - 60, dy, 22, 20); if (L > 86) T.cone(P, L - 78, dy + 1);
      }
      /* right: a bench with the screen that shows the code, then wheels, crates, and a cone */
      const cw = Math.max(44, Math.min(72, W - R - 6));
      bench(R + 6, up + 22, cw, 22, 9);
      P.o(R + 11, up + 9, 30, 22, "#D7DDEA", LINE, "#FFFFFF").r(R + 13, up + 11, 26, 16, "#232A4C"); [[0, 9, "#7ED0A2"], [3, 13, "#EFC158"], [3, 8, "#8FE6D2"], [0, 11, "#7ED0A2"], [0, 5, "#E9746B"]].forEach(([a, w, c], i) => P.r(R + 15 + a, up + 13 + i * 3, w, 1, c)); P.r(R + 22, up + 31, 8, 3, "#8791AB").r(R + 17, up + 34, 18, 2, "#C3CADB");
      if (cw > 58) T.mug(P, R + 48, up + 40, "#D0675B");
      if (dy - up > 78) { T.crate(P, R + 8, dy, 26, 24); T.wheel(P, R + 15, dy - 30, 6); T.wheel(P, R + 27, dy - 30, 6); if (W - R > 52) T.cone(P, R + 38, dy + 1); if (W - R > 84) T.bot(P, R + 58, dy, "#8C83BE", "#B3ABDF"); }
      if (H - B.y1 > 60) { T.crate(P, mid - 50, H - 12, 26, 22); T.cone(P, mid + 30, H - 12); }
      /* the test floor: a steel frame that stands a little above the lab floor, with striped corners */
      const x = B.x0 - 6, y = B.y0 - 6, w = B.x1 - B.x0 + 12, h = B.y1 - B.y0 + 12;
      P.r(x + 3, y + h, w, 6, "#1F3040", 0.4).o(x, y + 4, w, h, "#5B6F86", LINE).o(x, y, w, h, "#C9D3E2", LINE).r(x + 1, y + 1, w - 2, 1, "#F1F5FB").r(x + 1, y + h - 2, w - 2, 1, "#9AA8BE");
      [[x + 1, y + 1], [x + w - 17, y + 1], [x + 1, y + h - 5], [x + w - 17, y + h - 5]].forEach(([a, b]) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) P.r(a + i, b + j, 1, 1, (i + j) % 6 < 3 ? "#EFC158" : "#3A3550"); });
    }
  };

  /* ---------- Parts of the boards (drawn in SVG, over the room) ---------- */
  /* A box with a square step cut from each corner */
  const step = (x, y, w, h, n) => `M${x + n} ${y}H${x + w - n}V${y + n}H${x + w}V${y + h - n}H${x + w - n}V${y + h}H${x + n}V${y + h - n}H${x}V${y + n}H${x + n}Z`;
  const box = (x, y, w, h, fill, more) => s("path", Object.assign({ d: step(x, y, w, h, 6), fill }, more));
  const say = (x, y, text, o) => s("text", Object.assign({ x, y, "text-anchor": "middle", "font-size": 28, "font-weight": 900, fill: "#F4F6FF" }, o), text);
  const L = KIT.ssBoard = {
    box, say,
    /* The front of the radio: a cream plate with a dark window across the top for words. b is the whole board. */
    plate(b, strip) {
      const g = s("g", { "shape-rendering": "crispEdges" }, box(b.x, b.y, b.w, b.h, "#FBEFD0"), s("path", { d: `M${b.x + 6} ${b.y + b.h - 8}H${b.x + b.w - 6}V${b.y + b.h}H${b.x + 6}Z`, fill: "#DDBF8B" }));
      if (strip) g.append(L.strip(b.x + 22, b.y + 18, b.w - 44, strip));
      return g;
    },
    /* A dark window for words */
    strip: (x, y, w, h) => s("g", { "shape-rendering": "crispEdges" }, box(x, y, w, h, "#1D2447"), s("path", { d: `M${x + 6} ${y + 4}H${x + w - 6}`, stroke: "#39447A", "stroke-width": 4 })),
    /* A dark screen: the inside of the monitor and of the test floor */
    screen: (b, fill) => s("g", { "shape-rendering": "crispEdges" }, s("rect", { x: b.x, y: b.y, width: b.w, height: b.h, fill: fill || "#1D2147" }))
  };

  /* ---------- Framing ---------- */
  const wide = window.matchMedia ? matchMedia("(min-width: 1181px)") : { matches: false };
  /* How much of the scene's top the coach's bubble covers, in screen pixels */
  function covered(stage) {
    const job = stage.closest(".job"), was = +stage.dataset.head || 0;
    if (!job || !wide.matches || !document.body.classList.contains("warm") || document.body.classList.contains("mini")) return 0;
    const b = job.querySelector(".coach .bubble");
    if (!b || job.classList.contains("has-guide")) return Math.max(was, 46);
    return Math.max(was, 46, Math.min(130, b.getBoundingClientRect().bottom - stage.getBoundingClientRect().top + 4));
  }
  /* In a narrow window the coach's help sits along the bottom. The board moves up above it, so help never covers the
     numbers it talks about. Help with a picture of its own is a card on top of the scene and moves nothing. */
  function under(stage) {
    const job = stage.closest(".job"), g = job && !wide.matches && job.querySelector(":scope > .guide:not(.example):not(.together) .guide-bubble");
    if (!g) return 0;
    const n = stage.getBoundingClientRect().bottom - g.getBoundingClientRect().top;
    return n > 0 && n < stage.clientHeight * 0.45 ? Math.round(n) : 0;
  }
  KIT.ssRoom = function (svg, place, b) {
    const stage = svg.closest && svg.closest(".stage"), img = s("image", { class: "room", preserveAspectRatio: "none", "aria-hidden": "true" });
    svg.prepend(img);
    if (stage) stage.dataset.head = 0;
    let last = "";
    function fit() {
      if (!img.isConnected && last) return;
      const w = (stage && stage.clientWidth) || 800, h = (stage && stage.clientHeight) || 560, head = stage ? covered(stage) : 0, low = stage ? under(stage) : 0, key = [w, h, head, low].join();
      if (key === last) return;
      last = key; if (stage) stage.dataset.head = head;
      const px = Math.max(2, Math.round(h / 155)), top = head + px * 7 + 3, foot = low ? low + px * 7 + 8 : px * 9 + 4 + (stage && stage.querySelector(".rush-bar") ? 44 : 0), side = px * 7;
      /* While a long example is open the frame can be a thin strip. The board then stays big enough to read and shows its top. */
      const k = Math.max(h < w * 0.4 ? 0.58 : 0, Math.min((w - 2 * side) / b.w, (h - top - foot) / b.h, 2.2)), spare = Math.max(0, h - top - foot - b.h * k), a = px / k;
      const x0 = b.x + b.w / 2 - w / 2 / k, y0 = b.y - (top + spare * 0.5) / k;
      svg.setAttribute("viewBox", [x0, y0, w / k, h / k].map((v) => v.toFixed(2)).join(" "));
      const P = Painter(Math.ceil(w / px), Math.ceil(h / px)), at = (v) => Math.round(v / a);
      ROOM[place](P, { x0: at(b.x - x0), y0: at(b.y - y0), x1: at(b.x + b.w - x0), y1: at(b.y + b.h - y0) });
      img.setAttribute("href", P.url());
      img.setAttribute("x", x0); img.setAttribute("y", y0); img.setAttribute("width", P.W * a); img.setAttribute("height", P.H * a);
    }
    fit();
    /* One watcher for each scene. It follows the newest round. */
    if (stage && window.ResizeObserver) {
      stage._fit = fit;
      if (!stage._watch) {
        stage._watch = new ResizeObserver(() => stage._fit());
        stage._watch.observe(stage);
        const job = stage.closest(".job"), bub = job && job.querySelector(".coach .bubble"); if (bub) stage._watch.observe(bub);
        /* Help is added to the job and taken away again */
        const help = new MutationObserver(() => stage._fit()); if (job) help.observe(job, { childList: true });
        KIT.onLeave(() => { stage._watch.disconnect(); help.disconnect(); });
      }
    }
  };
})();
