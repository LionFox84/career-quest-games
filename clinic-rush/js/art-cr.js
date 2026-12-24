/* Clinic Rush icons, career portraits, and title picture. Each is a picture of the 3D clay pieces and characters when
   js/portraits.js is loaded (made by tools/kk-pics.js), and a flat SVG drawing when it is not. */
(function () {
  const { s } = KIT;
  const A = KIT.art;
  const INK = "#1F2A44";
  A.icon = A.icon || {};
  const tile = (fill, ...kids) => s("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" }, s("rect", { x: 0, y: 0, width: 64, height: 64, rx: 14, fill }), ...kids);
  const cross = (x, y, r, fill) => s("path", { d: `M${x - r / 3} ${y - r} h${r * 2 / 3} v${r * 2 / 3} h${r * 2 / 3} v${r * 2 / 3} h${-r * 2 / 3} v${r * 2 / 3} h${-r * 2 / 3} v${-r * 2 / 3} h${-r * 2 / 3} v${-r * 2 / 3} h${r * 2 / 3} Z`, fill });
  const heartLine = (x, y, w, color, sw) => s("path", { d: `M${x} ${y} h${w * 0.28} l${w * 0.08} ${-w * 0.2} l${w * 0.1} ${w * 0.36} l${w * 0.08} ${-w * 0.16} h${w * 0.46}`, stroke: color, "stroke-width": sw || 3, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" });

  A.icon.cr = () => tile("#2D6CDF", cross(32, 32, 20, "#FFC83D"));
  /* Waiting Room, the career mini game: two waiting chairs under a clinic cross */
  A.icon.wait = () => tile("#DFF1EE", cross(32, 17, 9, "#E5484D"),
    s("rect", { x: 10, y: 30, width: 19, height: 13, rx: 3, fill: "#3AA5A8", stroke: "#1F2A44", "stroke-width": 2.5 }), s("rect", { x: 10, y: 42, width: 19, height: 9, rx: 2, fill: "#2F8F92", stroke: "#1F2A44", "stroke-width": 2.5 }),
    s("rect", { x: 35, y: 30, width: 19, height: 13, rx: 3, fill: "#3AA5A8", stroke: "#1F2A44", "stroke-width": 2.5 }), s("rect", { x: 35, y: 42, width: 19, height: 9, rx: 2, fill: "#2F8F92", stroke: "#1F2A44", "stroke-width": 2.5 }));
  A.icon.shift = () => tile("#DCEBFF",
    s("rect", { x: 10, y: 22, width: 44, height: 32, rx: 4, fill: "#fff", stroke: INK, "stroke-width": 2.5 }),
    s("path", { d: "M6 24 L32 8 L58 24 Z", fill: "#2D6CDF", stroke: INK, "stroke-width": 2.5, "stroke-linejoin": "round" }),
    cross(32, 34, 9, "#E5484D"),
    s("rect", { x: 26, y: 44, width: 12, height: 10, fill: "#FFC83D", stroke: INK, "stroke-width": 2 }));
  A.icon.team = () => tile("#FFF1C9",
    s("circle", { cx: 22, cy: 26, r: 9, fill: "#2D6CDF" }), s("path", { d: "M8 54 C8 40 36 40 36 54 Z", fill: "#2D6CDF" }),
    s("circle", { cx: 43, cy: 28, r: 8, fill: "#2E9E5B" }), s("path", { d: "M30 54 C30 42 56 42 56 54 Z", fill: "#2E9E5B" }),
    cross(50, 14, 7, "#E5484D"));

  /* ---------- People ---------- */
  /* With the 3D pictures, the stethoscope is part of the picture (around the neck), so nothing is drawn here */
  const steth = () => KIT.crPics ? s("g", {}) : s("g", {},
    s("path", { d: "M40 68 C38 84 62 84 60 68", stroke: "#37474F", "stroke-width": 3, fill: "none", "stroke-linecap": "round" }),
    s("path", { d: "M50 81 V90", stroke: "#37474F", "stroke-width": 3 }), s("circle", { cx: 50, cy: 92, r: 4.5, fill: "#FFC83D", stroke: "#37474F", "stroke-width": 2 }));
  /* Clay-style portrait that matches the 3D characters: big round head, soft shading, no outlines */
  let cuid = 0;
  const SOFT = { "#2D6CDF": "#3F78BE", "#1E4FA8": "#2B5A99", "#FFFFFF": "#FBF4E6", "#E0A800": "#EDB84A", "#2E9E5B": "#5FA052", "#F28C28": "#E59550",
    "#FFF1C9": "#F6E3B4", "#FFD3D3": "#F4D0C8", "#DCEBFF": "#CBDDEB", "#DDF5E5": "#D2E4C2", "#EDE4FB": "#DED1EC", "#FFE3D1": "#F5CFB2",
    "#E5484D": "#D9604F", "#43C59E": "#86BE6B", "#7E57C2": "#8E6FC0", "#00897B": "#2F8F92", "#EC6FA8": "#E58FB0" };
  A.crPerson = function (o) {
    o = Object.assign({ skin: "#C68642", shirt: "#3F78BE", hair: "#2B1B12", bg: "#F6E3B4", prop: null }, o);
    const soft = (c) => SOFT[c] || c;
    const n = ++cuid, clip = "crc" + n, lite = "crl" + n, dark = "crd" + n;
    const shade = (shape) => s("g", {}, shape(null), shape(`url(#${dark})`), shape(`url(#${lite})`));
    const head = (fill) => s("rect", { x: 25, y: 17, width: 50, height: 46, rx: 17, fill: fill || o.skin });
    const body = (fill) => s("path", { d: "M17 106 C17 76 32 63 50 63 C68 63 83 76 83 106 Z", fill: fill || soft(o.shirt) });
    const top = o.hatStyle === "cap" ? soft(o.hat) : o.hair;
    /* Hair styles match the 3D characters: 0 short, 1 bob, 2 bun, 3 two puffs, 4 long */
    const st = o.hatStyle === "cap" ? 0 : (o.style || 0);
    const cap = "M23 36 C21 20 32 11 50 11 C68 11 79 20 77 36 C70 30 62 28 50 28 C38 28 30 30 23 36 Z";
    const bob = "M22 52 C19 22 30 11 50 11 C70 11 81 22 78 52 L73 52 C74 38 68 29 50 29 C32 29 26 38 27 52 Z";
    const long = "M21 70 C17 24 30 11 50 11 C70 11 83 24 79 70 L72 70 C74 40 68 29 50 29 C32 29 26 40 28 70 Z";
    const hair = (fill) => s("g", {},
      s("path", { d: st === 1 ? bob : st === 4 ? long : cap, fill: fill || top }),
      st === 2 ? s("circle", { cx: 50, cy: 9, r: 9, fill: fill || top }) : null,
      st === 3 ? [20, 80].map((x) => s("circle", { cx: x, cy: 22, r: 10, fill: fill || top })) : null);
    const g = s("g", { "clip-path": `url(#${clip})` },
      s("circle", { cx: 50, cy: 50, r: 48, fill: soft(o.bg) }),
      s("ellipse", { cx: 50, cy: 67, rx: 20, ry: 5, fill: "rgba(90,50,20,.22)" }),
      shade(body), shade(head), shade(hair),
      o.hatStyle === "cap" ? s("path", { d: "M23 36 C34 28 66 28 77 36 C66 33 34 33 23 36 Z", fill: "rgba(0,0,0,.22)" }) : null,
      [40, 60].map((x) => s("g", {}, s("ellipse", { cx: x, cy: 44, rx: 3.4, ry: 4.8, fill: "#2E211B" }), s("circle", { cx: x + 1, cy: 42.2, r: 1.2, fill: "#fff" }))),
      s("path", { d: "M45 53 Q50 57 55 53", stroke: "#33241C", "stroke-width": 2.2, fill: "none", "stroke-linecap": "round" }),
      o.prop);
    return s("svg", { viewBox: "0 0 100 100", class: "person", "aria-hidden": "true" },
      s("defs", {},
        s("clipPath", { id: clip }, s("circle", { cx: 50, cy: 50, r: 48 })),
        s("radialGradient", { id: lite, cx: 0.34, cy: 0.26, r: 0.6 }, s("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0.38 }), s("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 })),
        s("radialGradient", { id: dark, cx: 0.4, cy: 0.3, r: 0.85 }, s("stop", { offset: 0.55, "stop-color": "#5a3214", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#5a3214", "stop-opacity": 0.34 }))),
      g);
  };
  const base = { hatStyle: "none", stripes: false };
  /* The lead nurse who guides the student (teal scrubs, so they are not mistaken for the player) */
  A.crCoach = () => A.crPerson(Object.assign({}, base, { style: 2, skin: "#A0674B", hair: "#1B1B1B", shirt: "#2F8F92", bg: "#F6E3B4", prop: steth() }));
  /* Who is talking: the picture beside the speech bubble */
  const WHO = { checkin: "medassist", exam: "nurse", pharmacy: "pharmtech", lab: "labsci", rehab: "pt" };
  /* In the 3D game the picture is drawn from the speaker's own 3D model. Staff have a fixed look. */
  KIT.crFace = function (sh, who) {
    const slot = sh.root.querySelector(".coach .avatar");
    if (!slot) return;
    const key = !who ? "coach" : typeof who === "string" ? (WHO[who] || "doctor") : null;
    const world = KIT.crNow && KIT.crNow.world;
    const pic = !key && world && world.portrait ? world.portrait(who, [who.model, who.skin, who.hair, who.shirt, who.aid].join("")) : null;
    /* The bubble's name tab follows the speaker: Emma the lead nurse, a patient's own name, or no tab for other staff */
    const tab = sh.root.querySelector(".coach-name");
    if (tab) { const name = key === "coach" ? KIT.GAME.coachName : key ? "" : (who.name || ""); tab.textContent = name || ""; tab.hidden = !name; }
    slot.replaceChildren(pic || (key === "coach" ? A.crCoach() : key ? A.clinic[key]() : A.crPerson(Object.assign({}, base, who, { bg: "#FBF4E6" }))));
  };
  /* Afternoon Shift icon: a signpost pointing to departments */
  A.icon.guide = () => tile("#FFF1C9",
    s("rect", { x: 29, y: 10, width: 6, height: 46, rx: 2, fill: "#455A64" }),
    s("path", { d: "M12 14 H44 L52 21 L44 28 H12 Z", fill: "#D93A3F", stroke: INK, "stroke-width": 2.5, "stroke-linejoin": "round" }),
    s("path", { d: "M52 32 H20 L12 39 L20 46 H52 Z", fill: "#2E9E5B", stroke: INK, "stroke-width": 2.5, "stroke-linejoin": "round" }),
    s("path", { d: "M18 21 H38 M26 39 H46", stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round" }));
  A.clinic = {
    doctor: () => A.crPerson(Object.assign({}, base, { style: 1, skin: "#E0AC69", hair: "#2B1B12", shirt: "#FFFFFF", bg: "#FFD3D3", prop: s("g", {}, steth(),
      s("g", { transform: "translate(63 60)" }, s("rect", { x: 0, y: 0, width: 24, height: 24, rx: 5, fill: "#fff", stroke: INK, "stroke-width": 2 }), cross(12, 12, 8, "#D93A3F"))) })),
    emt: () => A.crPerson(Object.assign({}, base, { skin: "#8D5524", hair: "#1B1B1B", shirt: "#1E4FA8", bg: "#DCEBFF", hatStyle: "cap", hat: "#1E4FA8",
      prop: s("g", { transform: "translate(58 66)" }, s("rect", { x: 0, y: 4, width: 32, height: 22, rx: 4, fill: "#E5484D", stroke: INK, "stroke-width": 2 }), s("rect", { x: 10, y: 0, width: 12, height: 6, rx: 2, fill: "none", stroke: INK, "stroke-width": 2 }), cross(16, 15, 7, "#fff")) })),
    medassist: () => A.crPerson(Object.assign({}, base, { style: 2, skin: "#E0AC69", hair: "#1B1B1B", shirt: "#E0A800", bg: "#FFF1C9",
      prop: s("g", { transform: "translate(60 62) rotate(6)" }, s("rect", { x: 0, y: 0, width: 24, height: 30, rx: 3, fill: "#fff", stroke: INK, "stroke-width": 2 }), s("rect", { x: 7, y: -3, width: 10, height: 6, rx: 2, fill: "#90A4AE" }),
        s("path", { d: "M5 10 H19 M5 16 H19 M5 22 H14", stroke: "#2D6CDF", "stroke-width": 2, "stroke-linecap": "round" })) })),
    nurse: () => A.crPerson(Object.assign({}, base, { style: 3, skin: "#8D5524", hair: "#1B1B1B", shirt: "#2D6CDF", bg: "#DCEBFF", prop: s("g", {}, steth(), s("g", { transform: "translate(62 60)" }, s("rect", { x: 0, y: 0, width: 26, height: 20, rx: 4, fill: "#fff", stroke: INK, "stroke-width": 2 }), heartLine(3, 11, 20, "#E5484D", 2.2))) })),
    pharmtech: () => A.crPerson(Object.assign({}, base, { style: 0, skin: "#F1C27D", hair: "#3E2723", shirt: "#2E9E5B", bg: "#DDF5E5",
      prop: s("g", { transform: "translate(64 60)" }, s("rect", { x: 3, y: 0, width: 14, height: 6, rx: 2, fill: "#fff", stroke: INK, "stroke-width": 2 }), s("rect", { x: 0, y: 6, width: 20, height: 26, rx: 4, fill: "#F28C28", stroke: INK, "stroke-width": 2 }), s("rect", { x: 3, y: 13, width: 14, height: 11, fill: "#fff" }), cross(10, 18.5, 4.5, "#2E9E5B")) })),
    labsci: () => A.crPerson(Object.assign({}, base, { style: 4, skin: "#A0674B", hair: "#2B1B12", shirt: "#FFFFFF", bg: "#EDE4FB",
      prop: s("g", { transform: "translate(64 58)" }, s("path", { d: "M6 0 H16 M8 0 V12 L0 30 Q-1 34 3 34 H19 Q23 34 22 30 L14 12 V0", fill: "#fff", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }), s("path", { d: "M4.5 22 L1.5 30 Q1 32 3 32 H19 Q21 32 20.5 30 L17.5 22 Z", fill: "#7E57C2" }), s("circle", { cx: 9, cy: 27, r: 1.6, fill: "#fff" })) })),
    pt: () => A.crPerson(Object.assign({}, base, { style: 0, skin: "#C68642", hair: "#6D4C41", shirt: "#F28C28", bg: "#FFE3D1",
      prop: s("g", { transform: "translate(56 72)" }, s("rect", { x: 6, y: 5, width: 26, height: 5, rx: 2, fill: "#90A4AE" }), s("rect", { x: 0, y: 0, width: 8, height: 15, rx: 3, fill: "#37474F" }), s("rect", { x: 30, y: 0, width: 8, height: 15, rx: 3, fill: "#37474F" })) }))
  };

  /* Staff pictures: the pre-drawn 3D character (portraits.js) in a soft circle. The character already holds the job's tool.
     If portraits.js is not loaded, the drawn portraits above are used instead. */
  const BG = { coach: "#F6E3B4", doctor: "#F4D0C8", emt: "#CBDDEB", medassist: "#F6E3B4", nurse: "#CBDDEB", pharmtech: "#D2E4C2", labsci: "#DED1EC", pt: "#F5CFB2" };
  const withPic = (key, drawn) => () => {
    const url = (KIT.crPics || {})[key], old = drawn();
    if (!url) return old;
    const id = "crp" + ++cuid;
    return s("svg", { viewBox: "0 0 100 100", class: "person", "aria-hidden": "true" },
      s("defs", {}, s("clipPath", { id }, s("circle", { cx: 50, cy: 50, r: 48 }))),
      s("g", { "clip-path": `url(#${id})` }, s("circle", { cx: 50, cy: 50, r: 48, fill: BG[key] }), s("image", { href: url, x: 2, y: 6, width: 96, height: 96 })));
  };
  A.crCoach = withPic("coach", A.crCoach);
  Object.keys(A.clinic).forEach((k) => { A.clinic[k] = withPic(k, A.clinic[k]); });

  /* ---------- Title picture: a clinic in a garden. This is the flat drawing, used when portraits.js is not loaded. ---------- */
  A.crTitle = function () {
    const sh = "url(#crtShade)";
    /* Every clay piece is a rounded shape with a soft light-to-dark wash on top */
    const clay = (x, y, w, hgt, r, fill) => s("g", {}, s("rect", { x, y, width: w, height: hgt, rx: r, fill }), s("rect", { x, y, width: w, height: hgt, rx: r, fill: sh }));
    const ball = (cx, cy, rx, ry, fill) => s("g", {}, s("ellipse", { cx, cy, rx, ry, fill }), s("ellipse", { cx, cy, rx, ry, fill: sh }));
    const shadow = (cx, cy, rx, ry) => s("ellipse", { cx, cy, rx, ry: ry || rx * 0.22, fill: "rgba(70,45,20,.22)" });
    const win = (x, y) => s("g", {}, clay(x - 5, y - 5, 54, 50, 12, "#C98B4B"), clay(x, y, 44, 40, 8, "#9DD3D0"), s("path", { d: `M${x + 22} ${y + 2} V${y + 38} M${x + 2} ${y + 20} H${x + 42}`, stroke: "#C98B4B", "stroke-width": 5, "stroke-linecap": "round" }));
    const roof = (x, y, w, n) => { const step = w / n, out = [clay(x, y, w, 40, 20, "#CF6B4E")]; for (let i = 0; i < n; i++) out.push(clay(x + i * step + 1, y + 22, step - 2, 34, 15, i % 2 ? "#D97A5B" : "#CF6B4E")); return s("g", {}, out); };
    const tree = (x, y, k) => s("g", { transform: `translate(${x} ${y}) scale(${k})` }, shadow(0, 2, 44), clay(-11, -50, 22, 54, 9, "#9A6B43"), clay(-46, -120, 92, 84, 26, "#4F8F45"), clay(-34, -164, 68, 62, 22, "#6BA656"));
    const bush = (x, y, k) => s("g", { transform: `translate(${x} ${y}) scale(${k || 1})` }, shadow(0, 2, 40), ball(-16, -16, 26, 22, "#5C9A4C"), ball(16, -13, 24, 19, "#79B062"));
    const flower = (x, y, c) => s("g", { transform: `translate(${x} ${y})` }, [0, 1, 2, 3, 4].map((i) => s("circle", { cx: Math.cos(i * 1.257) * 7, cy: Math.sin(i * 1.257) * 7, r: 5.5, fill: c })), s("circle", { cx: 0, cy: 0, r: 4.5, fill: "#EDB84A" }));
    const person = (x, y, k, o) => s("g", { transform: `translate(${x} ${y}) scale(${k})` },
      shadow(0, 1, 22),
      clay(-13, -22, 11, 22, 5, o.pants), clay(2, -22, 11, 22, 5, o.pants),
      clay(-17, -50, 34, 34, 13, o.shirt),
      clay(-24, -46, 9, 24, 4.5, o.shirt), clay(15, -46, 9, 24, 4.5, o.shirt),
      clay(-23, -90, 46, 42, 15, o.skin),
      s("path", { d: "M-25 -72 C-27 -88 -16 -96 0 -96 C16 -96 27 -88 25 -72 C18 -78 10 -80 0 -80 C-10 -80 -18 -78 -25 -72 Z", fill: o.hair }),
      [-8.5, 8.5].map((ex) => s("g", {}, s("ellipse", { cx: ex, cy: -66, rx: 3, ry: 4, fill: "#33241C" }), s("circle", { cx: ex + 1, cy: -67.5, r: 1.1, fill: "#fff" }))),
      s("path", { d: "M-4.5 -57 Q0 -53.5 4.5 -57", stroke: "#33241C", "stroke-width": 2, fill: "none", "stroke-linecap": "round" }),
      o.badge ? s("rect", { x: 4, y: -42, width: 8, height: 9, rx: 2.5, fill: "#FFC83D" }) : null);
    return s("svg", { viewBox: "0 0 800 420", class: "title-scene", preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" },
      s("defs", {}, s("linearGradient", { id: "crtShade", x1: 0.2, y1: 0, x2: 0.8, y2: 1 },
        s("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0.34 }), s("stop", { offset: 0.45, "stop-color": "#fff", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#5a3214", "stop-opacity": 0.3 }))),
      s("rect", { x: 0, y: 0, width: 800, height: 420, fill: "#CFE7E1" }),
      ball(690, 78, 42, 42, "#F6D98A"),
      ball(150, 70, 60, 20, "#F4F7F2"), ball(560, 46, 46, 15, "#F4F7F2"),
      s("path", { d: "M0 292 C160 262 300 284 420 272 S700 262 800 284 V420 H0 Z", fill: "#8DB56F" }),
      tree(26, 300, 0.9), tree(420, 286, 0.75), tree(500, 292, 0.95), tree(782, 300, 1),
      s("path", { d: "M0 330 C200 316 600 316 800 330 V420 H0 Z", fill: "#7FA863" }),
      /* Main clinic */
      s("g", {},
        shadow(196, 354, 150, 12),
        clay(66, 176, 260, 180, 22, "#F3E6D0"),
        win(88, 214), win(150, 214), win(262, 214), win(88, 286), win(262, 286),
        clay(166, 268, 60, 88, 26, "#A9794F"), clay(175, 278, 42, 78, 20, "#C98B4B"), s("circle", { cx: 208, cy: 320, r: 4, fill: "#EDB84A" }),
        roof(48, 138, 296, 8),
        clay(160, 82, 72, 62, 18, "#FFC83D"), cross(196, 113, 20, "#3F78BE")),
      /* Small building */
      s("g", {},
        shadow(660, 354, 110, 10),
        clay(566, 232, 190, 124, 20, "#F3E6D0"),
        win(586, 264), win(690, 264),
        clay(640, 286, 44, 70, 20, "#A9794F"),
        roof(552, 198, 218, 6)),
      /* Stepping stones to the door */
      [[240, 348, 26], [292, 360, 24], [346, 370, 26], [404, 378, 26], [462, 372, 24], [520, 360, 26], [574, 348, 24]].map(([x, y, r]) => ball(x, y, r, r * 0.34, "#E3D2B4")),
      bush(40, 358, 1), bush(338, 348, 0.8), bush(540, 352, 0.8), bush(770, 364, 1.1),
      flower(110, 358, "#FBF4E6"), flower(136, 372, "#F4B8C6"), flower(620, 370, "#FBF4E6"), flower(700, 362, "#F6D365"), flower(724, 378, "#F4B8C6"), flower(64, 378, "#F6D365"),
      s("g", {},
        person(356, 366, 0.8, { shirt: "#E59550", pants: "#6B5E57", skin: "#E0AC69", hair: "#3E2723" }),
      person(404, 378, 1.05, { shirt: "#3F78BE", pants: "#2B5A99", skin: "#C68642", hair: "#2B1B12", badge: true }),
      person(452, 368, 0.75, { shirt: "#5FA052", pants: "#6B5E57", skin: "#8D5524", hair: "#1B1B1B" })));
  };

  /* The title picture, the shift icons, the care team icon, and the top-bar cross as pictures of 3D clay pieces.
     portraits.js loads after this file in the game, so each one looks for its picture when it is asked for. */
  const pic = (k) => (KIT.crPics || {})[k];
  { const drawn = A.crTitle; A.crTitle = () => A.picTitle(pic("title"), drawn)(); }
  [["cr", "icoCr", "#2D6CDF"], ["shift", "icoShift", "#DCEBFF"], ["guide", "icoGuide", "#FFF1C9"], ["team", "icoTeam", "#FFF1C9"]].forEach(([k, name, bg]) => { const drawn = A.icon[k]; A.icon[k] = () => A.picIcon(pic(name), bg, drawn)(); });
  /* Endless Shift "lives": hearts */
  A.life = () => A.picLife(pic("life"), () => s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" },
    s("path", { d: "M20 35 C4 23 5 9 13 8 C17 7.500 19.500 10 20 13 C20.500 10 23 7.500 27 8 C35 9 36 23 20 35 Z", fill: "#E5484D", stroke: "#1F2A44", "stroke-width": 2.5, "stroke-linejoin": "round" })))();
})();

/* ---------- Waiting Room (the career mini game, wait.html): its small flat pictures ---------- */
(function () {
  const s = KIT.s, A = KIT.art, INK = "#1F2A44";
  const ico = (...kids) => s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" }, ...kids);
  const cross = (x, y, r, c) => s("path", { d: `M${x - r / 3} ${y - r} h${r * 2 / 3} v${r * 2 / 3} h${r * 2 / 3} v${r * 2 / 3} h${-r * 2 / 3} v${r * 2 / 3} h${-r * 2 / 3} v${-r * 2 / 3} h${-r * 2 / 3} v${-r * 2 / 3} h${r * 2 / 3} Z`, fill: c });
  /* The triage tags: a shape and a word as well as a color */
  const TAGC = { 1: "#E5484D", 2: "#F2B233", 3: "#3FA66B" };
  function tagShape(n, x, y, r) {
    if (n === 1) return s("path", { d: `M${x} ${y - r} L${x + r} ${y + r * 0.8} H${x - r} Z`, fill: TAGC[1], stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" });
    if (n === 2) return s("circle", { cx: x, cy: y, r: r * 0.9, fill: TAGC[2], stroke: INK, "stroke-width": 2 });
    if (n === 3) return s("rect", { x: x - r * 0.85, y: y - r * 0.85, width: r * 1.7, height: r * 1.7, rx: 3, fill: TAGC[3], stroke: INK, "stroke-width": 2 });
    return s("g", {}, s("circle", { cx: x, cy: y, r: r * 0.9, fill: "#fff", stroke: INK, "stroke-width": 2, "stroke-dasharray": "3 3" }), s("text", { x, y: y + r * 0.4, "text-anchor": "middle", "font-size": r * 1.2, "font-weight": 900, fill: INK }, "?"));
  }
  /* Comfort as a face: 3 or more is a smile, 2 is flat, 1 is a frown, 0 is a bigger frown */
  function comfortFace(c, x, y, r) {
    const lvl = Math.max(0, Math.min(3, c)), col = ["#F28C8C", "#F7B267", "#FFE08A", "#BFE8A8"][lvl];
    const mouth = lvl === 3 ? `M${x - r * 0.45} ${y + r * 0.2} Q${x} ${y + r * 0.7} ${x + r * 0.45} ${y + r * 0.2}` : lvl === 2 ? `M${x - r * 0.4} ${y + r * 0.4} H${x + r * 0.4}` : `M${x - r * 0.45} ${y + r * 0.55} Q${x} ${y + (lvl ? r * 0.15 : 0)} ${x + r * 0.45} ${y + r * 0.55}`;
    return s("g", {}, s("circle", { cx: x, cy: y, r, fill: col, stroke: INK, "stroke-width": 2 }), s("circle", { cx: x - r * 0.35, cy: y - r * 0.2, r: r * 0.12, fill: INK }), s("circle", { cx: x + r * 0.35, cy: y - r * 0.2, r: r * 0.12, fill: INK }), s("path", { d: mouth, fill: "none", stroke: INK, "stroke-width": 2, "stroke-linecap": "round" }));
  }
  const ROOMC = { exam: "#7FB7E6", pharm: "#8BC98A", lab: "#B79BE0", rehab: "#F2B36B", spec: "#F29C8C" };
  const roomIcon = (type) => ico(s("rect", { x: 3, y: 3, width: 34, height: 34, rx: 8, fill: ROOMC[type], stroke: INK, "stroke-width": 2.5 }),
    type === "exam" ? cross(20, 20, 11, "#fff") :
      type === "pharm" ? s("g", {}, s("rect", { x: 13, y: 14, width: 14, height: 17, rx: 3, fill: "#fff", stroke: INK, "stroke-width": 2 }), s("rect", { x: 15, y: 9, width: 10, height: 5, rx: 1.5, fill: INK })) :
        type === "lab" ? s("path", { d: "M16 8 h8 M17 8 v9 l-6 12 a2 2 0 0 0 2 3 h14 a2 2 0 0 0 2 -3 l-6 -12 v-9", fill: "#fff", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }) :
          type === "rehab" ? s("g", {}, s("rect", { x: 8, y: 17, width: 24, height: 6, rx: 2, fill: "#fff", stroke: INK, "stroke-width": 2 }), s("rect", { x: 6, y: 12, width: 5, height: 16, rx: 2, fill: INK }), s("rect", { x: 29, y: 12, width: 5, height: 16, rx: 2, fill: INK })) :
            s("path", { d: "M20 9 l3.2 6.8 l7.3 0.9 l-5.4 5 l1.5 7.3 l-6.6 -3.7 l-6.6 3.7 l1.5 -7.3 l-5.4 -5 l7.3 -0.9 Z", fill: "#fff", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }));
  const toolIcon = {
    desk: (gold) => ico(s("rect", { x: 9, y: 6, width: 22, height: 29, rx: 3, fill: gold ? "#FFD23F" : "#fff", stroke: INK, "stroke-width": 2.5 }), s("rect", { x: 15, y: 3, width: 10, height: 6, rx: 2, fill: INK }), s("path", { d: "M14 16 h12 M14 22 h12 M14 28 h8", stroke: INK, "stroke-width": 2.5, "stroke-linecap": "round" })),
    vitals: (gold) => ico(s("path", { d: "M20 33 C4 22 8 8 20 14 C32 8 36 22 20 33 Z", fill: gold ? "#FFD23F" : "#F28C8C", stroke: INK, "stroke-width": 2.5, "stroke-linejoin": "round" }), s("path", { d: "M9 21 h7 l2 -5 l3 9 l2 -4 h8", fill: "none", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" })),
    pharm: () => roomIcon("pharm"), lab: () => roomIcon("lab"), rehab: () => roomIcon("rehab"), spec: () => roomIcon("spec"),
    amb: (gold) => ico(s("rect", { x: 3, y: 12, width: 24, height: 16, rx: 3, fill: "#fff", stroke: INK, "stroke-width": 2.5 }), s("path", { d: "M27 17 h6 l4 5 v6 h-10 Z", fill: gold ? "#FFD23F" : "#DDE3E8", stroke: INK, "stroke-width": 2.5, "stroke-linejoin": "round" }), cross(15, 20, 6, "#E5484D"), s("circle", { cx: 11, cy: 30, r: 4, fill: INK }), s("circle", { cx: 30, cy: 30, r: 4, fill: INK }))
  };
  const shopIcon = () => ico(s("rect", { x: 5, y: 12, width: 30, height: 22, rx: 4, fill: "#fff", stroke: INK, "stroke-width": 2.5 }), s("path", { d: "M14 12 v-4 h12 v4", fill: "none", stroke: INK, "stroke-width": 2.5 }), cross(20, 23, 8, "#E5484D"));
  const hatIcon = () => ico(s("path", { d: "M8 12 h24 l-3 22 h-18 Z", fill: "#2F8F92", stroke: INK, "stroke-width": 2.5, "stroke-linejoin": "round" }), s("path", { d: "M15 12 l5 7 l5 -7", fill: "none", stroke: INK, "stroke-width": 2.5 }));
  /* The pictures of what the shop sells */
  const itemIcon = {
    cooler: () => ico(s("rect", { x: 12, y: 4, width: 16, height: 14, rx: 5, fill: "#BFE3F2", stroke: INK, "stroke-width": 2.5 }), s("rect", { x: 10, y: 18, width: 20, height: 18, rx: 3, fill: "#fff", stroke: INK, "stroke-width": 2.5 }), s("circle", { cx: 20, cy: 26, r: 2.5, fill: "#3F78BE" })),
    bp: () => toolIcon.vitals(false),
    chairs: () => ico(s("rect", { x: 5, y: 20, width: 12, height: 9, rx: 2, fill: "#2F8F92", stroke: INK, "stroke-width": 2 }), s("rect", { x: 5, y: 9, width: 12, height: 12, rx: 2, fill: "#3AA5A8", stroke: INK, "stroke-width": 2 }), s("rect", { x: 23, y: 20, width: 12, height: 9, rx: 2, fill: "#2F8F92", stroke: INK, "stroke-width": 2 }), s("rect", { x: 23, y: 9, width: 12, height: 12, rx: 2, fill: "#3AA5A8", stroke: INK, "stroke-width": 2 })),
    exam2: () => roomIcon("exam")
  };
  /* The closet: what each outfit and piece of gear is made of, as options for A.lookEntry (shared/art.js) */
  const FIT = { scrubs: "#2F8F92", navy: "#3F78BE", coat: "#F4F1EA", polo: "#E59550", jacket: "#23497D" };
  function wear(w) {
    w = w || {};
    const fit = w.outfit || "scrubs", extra = w.extra || "badge";
    return { extras: extra === "badge" ? ["badge"] : [extra, "badge"], pants: fit === "polo" ? "#3F4652" : fit === "jacket" ? "#23497D" : FIT[fit === "coat" ? "scrubs" : fit], shoes: "#F4F1EA",
      clothes: (R) => fit === "coat" ? R.coat(FIT.coat, "#4E8FBF") : fit === "polo" ? R.polo(FIT.polo, "#F4F1EA") : fit === "jacket" ? R.jacket(FIT.jacket, "#7EC8E3", "#F4F1EA") : R.scrubs(FIT[fit]) };
  }
  A.waitRoom = { FIT, wear, itemIcon, cross, TAGC, tagShape, comfortFace, ROOMC, roomIcon, toolIcon, shopIcon, hatIcon };

  /* A picture for each word root: heart, hand, lungs, brain, and tooth. The same picture is on the word root chart and over
     that department's door (world.js). Each part is [path, fill, line color], 48 by 48. */
  const ROOT = {
    cardio: [["M24 42C6 29 5 18 9 12.5C13 7 21 8.5 24 15C27 8.5 35 7 39 12.5C43 18 42 29 24 42Z", "#E0483B"], ["M8 25H17L20 18L25 32L28 25H40", null, "#fff"]],
    derm: [["M14 44V29L9 21C7.5 18 11 16 13 18.5L16 22.5V9C16 5.5 20.5 5.5 20.5 9V7C20.5 3.5 25 3.5 25 7V9C25 6 29.5 6 29.5 9V13C29.5 10.5 34 10.5 34 14V31C34 38 32 40 31 44Z", "#D99A6C"], ["M20.5 9V20M25 9V20M29.5 13V21", null, "#8A5A34"]],
    pulmo: [["M24 5V20", null, "#2F6F78"], ["M21 17C15 15 7 24 6 36C5.7 42 10 43 15 40C19 38 21 36 21 31Z", "#EE8FA0"], ["M27 17C33 15 41 24 42 36C42.3 42 38 43 33 40C29 38 27 36 27 31Z", "#EE8FA0"]],
    neuro: [["M23 8C17 4 10 8 10.5 14C5 16 4 23 8 27C5 33 10 39 16 38C18 42 23 42 23.5 38Z", "#E79BB8"], ["M25 8C31 4 38 8 37.5 14C43 16 44 23 40 27C43 33 38 39 32 38C30 42 25 42 24.5 38Z", "#E79BB8"], ["M12 20C16 18 18 22 16 26M36 20C32 18 30 22 32 26", null, "#8E3F62"]],
    dent: [["M24 11C19 6 8 6 8 17C8 25 12 27 13 35C14 43 18 44 19.5 37C20.5 32 22 30 24 30C26 30 27.5 32 28.5 37C30 44 34 43 35 35C36 27 40 25 40 17C40 6 29 6 24 11Z", "#FFFFFF"], ["M14 15C15 12 17 11 19 11.5", null, "#9CC7D6"]]
  };
  KIT.crRootPic = {
    has: (type) => !!ROOT[type],
    icon: (type) => s("svg", { viewBox: "0 0 48 48", class: "root-ico", "aria-hidden": "true" }, ...ROOT[type].map(([d, fill, line]) => s("path", { d, fill: fill || "none", stroke: line || "#3B2A20", "stroke-width": line ? 3 : 2.5, "stroke-linejoin": "round", "stroke-linecap": "round" }))),
    paint(g, type) { ROOT[type].forEach(([d, fill, line]) => { const q = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(q); } g.lineWidth = line ? 3 : 2.5; g.lineJoin = g.lineCap = "round"; g.strokeStyle = line || "#3B2A20"; g.stroke(q); }); }
  };
})();
