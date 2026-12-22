/* Art drawn in code as SVG: small download, crisp on any screen.
   These can be swapped for generated art later without changing game logic. */
(function () {
  const { s } = KIT;
  const A = (KIT.art = {});
  let uid = 0;

  /* Fit a W x H grid inside a box on the 800 x 560 stage */
  A.fit = function (W, H, box) {
    box = box || { x: 70, y: 70, w: 660, h: 420 };
    const u = Math.min(box.w / W, box.h / H, 100);
    const x0 = box.x + (box.w - W * u) / 2;
    const y0 = box.y + (box.h - H * u) / 2;
    /* P(i, j) is the stage point of a grid corner. Build-It Crew's 3D scenes swap in a tilted grid with its own P. */
    return { u, x0, y0, X: (i) => x0 + i * u, Y: (j) => y0 + j * u, P: (i, j) => [x0 + i * u, y0 + j * u], W, H };
  };

  A.grass = function () {
    const g = s("g", { "aria-hidden": "true" });
    g.append(s("rect", { x: -600, y: -400, width: 2000, height: 1360, fill: "#A5D46A" }));
    for (let i = 0; i < 90; i++) {
      const x = ((i * 97) % 1400) - 300, y = (i * 61) % 560;
      g.append(s("path", { d: `M${x} ${y} l4 -10 l3 9 l4 -12 l3 13`, stroke: "#8BC34A", "stroke-width": 2.5, fill: "none", "stroke-linecap": "round" }));
    }
    return g;
  };

  A.floorBg = function () {
    const g = s("g", { "aria-hidden": "true" });
    g.append(s("rect", { x: -600, y: -400, width: 2000, height: 1360, fill: "#F3EBDD" }));
    for (let x = -600; x < 1400; x += 40) g.append(s("line", { x1: x, y1: -400, x2: x, y2: 960, stroke: "#EADFCC", "stroke-width": 1 }));
    for (let y = -400; y < 960; y += 40) g.append(s("line", { x1: -600, y1: y, x2: 1400, y2: y, stroke: "#EADFCC", "stroke-width": 1 }));
    return g;
  };

  A.label = function (x, y, text, o) {
    o = o || {};
    const fs = o.size || 22;
    const w = String(text).length * fs * 0.56 + 22;
    const g = s("g", { class: "lbl " + (o.cls || ""), transform: `translate(${x},${y})` });
    g.append(
      s("rect", { x: -w / 2, y: -fs * 0.8, width: w, height: fs * 1.6, rx: fs * 0.45, fill: o.fill || "#fff", stroke: o.stroke || "#1F2A44", "stroke-width": 2 }),
      s("text", { x: 0, y: fs * 0.36, "text-anchor": "middle", "font-size": fs, "font-weight": 800, fill: o.color || "#1F2A44" }, text)
    );
    return g;
  };

  /* Garden plot with sprouts; grid lines optional */
  A.gridLines = function (f, color, wpx) {
    const g = s("g", { "aria-hidden": "true" });
    for (let i = 1; i < f.W; i++) g.append(s("line", { x1: f.X(i), y1: f.Y(0), x2: f.X(i), y2: f.Y(f.H), stroke: color, "stroke-width": wpx || 1.5 }));
    for (let j = 1; j < f.H; j++) g.append(s("line", { x1: f.X(0), y1: f.Y(j), x2: f.X(f.W), y2: f.Y(j), stroke: color, "stroke-width": wpx || 1.5 }));
    return g;
  };

  /* A fence piece from (x1,y1) to (x2,y2), drawn from above */
  /* Hats: hard (default), mask (welder), sun (wide brim), cap, none */
  function hat(o) {
    const style = o.mask ? "mask" : (o.hatStyle || "hard");
    if (style === "none") return null;
    if (style === "mask") return s("g", {}, s("path", { d: "M31 38 C31 22 69 22 69 38 Z", fill: "#455A64" }), s("rect", { x: 38, y: 27, width: 24, height: 7, rx: 2, fill: "#263238" }));
    if (style === "sun") return s("g", {}, s("ellipse", { cx: 50, cy: 37, rx: 30, ry: 6, fill: o.hat }), s("path", { d: "M36 37 C36 24 64 24 64 37 Z", fill: o.hat }), s("rect", { x: 36, y: 32, width: 28, height: 4, fill: o.band || "#C0392B" }));
    if (style === "cap") return s("g", {}, s("path", { d: "M32 39 C32 24 68 24 68 39 Z", fill: o.hat }), s("path", { d: "M60 37 C70 36 78 38 80 41 L60 41 Z", fill: o.hat }), s("circle", { cx: 50, cy: 26, r: 2, fill: "rgba(0,0,0,.2)" }));
    return s("g", {}, s("path", { d: "M31 39 C31 22 69 22 69 39 Z", fill: o.hat }), s("rect", { x: 27, y: 37, width: 46, height: 6, rx: 3, fill: o.hat }), s("rect", { x: 47, y: 23, width: 6, height: 15, rx: 2, fill: "rgba(0,0,0,0.12)" }));
  }

  A.person = function (o) {
    o = Object.assign({ skin: "#A0674B", hat: "#FFC83D", shirt: "#F28C28", hair: "#2B1B12", stripes: true, bg: "#E3F2FD", prop: null, mask: false }, o);
    const id = "clip" + ++uid;
    const g = s("g", { "clip-path": `url(#${id})` },
      s("circle", { cx: 50, cy: 50, r: 48, fill: o.bg }),
      s("path", { d: "M16 104 C18 76 33 67 50 67 C67 67 82 76 84 104 Z", fill: o.shirt }),
      o.stripes ? s("path", { d: "M36 72 L36 104 M64 72 L64 104", stroke: "#FFF59D", "stroke-width": 5 }) : null,
      s("rect", { x: 43, y: 56, width: 14, height: 13, fill: o.skin }),
      s("path", { d: "M31 46 C30 34 36 28 50 28 C64 28 70 34 69 46 L67 50 L33 50 Z", fill: o.hair }),
      s("circle", { cx: 50, cy: 46, r: 17, fill: o.skin }),
      s("circle", { cx: 44, cy: 46, r: 2.3, fill: "#1F2A44" }),
      s("circle", { cx: 56, cy: 46, r: 2.3, fill: "#1F2A44" }),
      s("path", { d: "M43.5 53 Q50 58.5 56.5 53", stroke: "#1F2A44", "stroke-width": 2.3, fill: "none", "stroke-linecap": "round" }),
      hat(o),
      o.prop
    );
    return s("svg", { viewBox: "0 0 100 100", class: "person", "aria-hidden": "true" },
      s("defs", {}, s("clipPath", { id }, s("circle", { cx: 50, cy: 50, r: 48 }))), g);
  };

  A.jo = () => A.person({});

  /* A person shown as a ready-made picture of their 3D character (made by tools/kk-pics.js) in a soft circle.
     drawn is the older flat picture, used when the picture file is not loaded. */
  let picId = 0;
  A.withPic = (pics, key, bg, drawn) => () => {
    const url = (pics || {})[key];
    if (!url) return drawn();
    const id = "kkp" + ++picId;
    return s("svg", { viewBox: "0 0 100 100", class: "person", "aria-hidden": "true" },
      s("defs", {}, s("clipPath", { id }, s("circle", { cx: 50, cy: 50, r: 48 }))),
      s("g", { "clip-path": `url(#${id})` }, s("circle", { cx: 50, cy: 50, r: 48, fill: bg }), s("image", { href: url, x: 2, y: 6, width: 96, height: 96 })));
  };

  /* The same idea for the small icons and title pictures of the 3D clay games: a ready-made picture of the 3D clay
     pieces (made by tools/kk-pics.js), or the older flat drawing when the picture file is not loaded.
     An icon is the clay picture on a rounded tile of color bg. */
  A.picIcon = (url, bg, drawn) => () => url ? s("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" },
    s("rect", { x: 0, y: 0, width: 64, height: 64, rx: 14, fill: bg }), s("image", { href: url, x: 3, y: 3, width: 58, height: 58 })) : drawn();
  /* A life in Endless Shift: the clay picture alone */
  A.picLife = (url, drawn) => () => url ? s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" }, s("image", { href: url, x: 0, y: 0, width: 40, height: 40 })) : drawn();
  /* A title picture. It is laid out on a 1280 by 660 frame. The picture itself is 1920 by 990 since 2026-12-17, so it stays sharp on a full HD screen. */
  A.picTitle = (url, drawn) => () => url ? s("svg", { viewBox: "0 0 1280 660", class: "title-scene", preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" },
    s("image", { href: url, x: 0, y: 0, width: 1280, height: 660 })) : drawn();
  /* The "career team" button in the career mini games: two people side by side, heads resting on their shoulders */
  A.teamIcon = (shirt) => s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" },
    s("path", { d: "M2.5 35 C2.5 17 20.5 17 20.5 35 Z M19.5 35 C19.5 17 37.5 17 37.5 35 Z", fill: shirt, stroke: "#1F2A44", "stroke-width": 2, "stroke-linejoin": "round" }),
    s("circle", { cx: 11.5, cy: 14, r: 7, fill: "#E0AC69", stroke: "#1F2A44", "stroke-width": 2 }), s("circle", { cx: 28.5, cy: 14, r: 7, fill: "#A0674B", stroke: "#1F2A44", "stroke-width": 2 }));
  /* The six looks a player picks from in the career mini games (Crew Boss, Waiting Room), and a look as a 3D person.
     o: { clothes(R, L): a clothing recipe, extras, pants, shoes, legs, more: passed to the builder, and hat, cap, band
     colors }. The reference viewer builds its closet pages with this too. */
  A.miniLooks = [
    { head: "Knight", skin: "#C68642", hair: "#2B1B12", shirt: "#E59550" },
    { head: "Mage", skin: "#F1C27D", hair: "#5D4037", shirt: "#6FA8DC" },
    { head: "Rogue", skin: "#8D5524", hair: "#1B1B1B", shirt: "#8E6FC0" },
    { head: "Ranger", skin: "#F6D5B8", hair: "#B5793C", shirt: "#5FA052" },
    { head: "Barbarian", skin: "#5E3A22", hair: "#1B1B1B", shirt: "#D9604F" },
    { head: "Mage", skin: "#E0AC69", hair: "#6D4C41", shirt: "#EDB84A" }
  ];
  A.lookEntry = function (i, o) {
    const R = KIT.kkRecipes, L = typeof i === "object" ? i : A.miniLooks[i || 0] || A.miniLooks[0];
    if (!R) return null;
    o = o || {};
    const e = { id: "mini-person", extras: o.extras || [], kk: R.kk(L.head, o.legs || "Rogue", R.person(L.skin, L.hair, o.pants || "#4E6A8A", o.shoes || "#6B4A32"), o.clothes ? o.clothes(R, L) : R.tee(L.shirt), o.more || {}) };
    ["hat", "cap", "band"].forEach((k) => { if (o[k]) e[k] = o[k]; });
    return e;
  };
})();
