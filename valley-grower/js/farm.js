/* My Farm: Valley Grower's career mini game. The player runs a small Central Valley farm one season at a time:
   buy seeds, plant, water, harvest, sell at market, and put the coins back into the farm.

   It is built on the shared mini game kit (../shared/mini.js): coins, ledger, shop, loan, crates, career lessons,
   and the closet come from there. This file holds the farm's own rules and its screen. The 3D farm is
   js/farm-scene.js. Without 3D (or with ?flat=1) the same farm is drawn flat, right here, and plays the same way.

   Rules kept from docs/GAMEPLAY.md section 12: turns, never a timer. The farm cannot fail: thirsty crops wait,
   and a seed loan is always there. Whole coins and 4th grade number sizes. The numbers a choice depends on stay
   on screen. Every career adds a part: this pilot has the Agriscientist's (the soil test kit, two new seeds, and
   the seed test lesson). The other three careers' parts are not built yet. */
(function () {
  const { h, s, t, sfx, store } = KIT, A = KIT.art, MK = KIT.mini, G = KIT.GAME, M = G.mini;

  /* ---------- The farm's numbers (thread defaults, to tune after a playtest) ---------- */
  const DAYS = 6, START_PLOTS = 6, MAX_PLOTS = 9, PLOT_PRICE = [30, 40, 50], TRUCK_PRICE = 45, TRUCK_HOLDS = [4, 8];
  const LOAN = 10, GUESS_BONUS = 3, GLUT = 2;
  /* seed: price of a packet. days: watered days until it is ripe. water: coins of water a day.
     market and packing: coins for one crate at the farmers market and at the packing house.
     tree: seasons a tree takes to grow up before it bears. It then bears every season. from: the career that opens it. */
  const CROPS = {
    tomatoes: { seed: 2, days: 3, water: 1, market: 9, packing: 7 },
    pumpkins: { seed: 3, days: 4, water: 2, market: 18, packing: 14 },
    grapes: { seed: 5, days: 5, water: 1, market: 20, packing: 16 },
    almonds: { seed: 20, days: 5, water: 1, market: 26, packing: 21, tree: 2 },
    peppers: { seed: 3, days: 3, water: 1, market: 12, packing: 9, from: "farmer" },
    oranges: { seed: 14, days: 4, water: 1, market: 19, packing: 15, tree: 1, from: "farmer" }
  };
  const KINDS = Object.keys(CROPS);

  /* ---------- The player's looks and the closet ---------- */
  const LOOKS = [
    { head: "Knight", skin: "#C68642", hair: "#2B1B12", shirt: "#E59550" },
    { head: "Mage", skin: "#F1C27D", hair: "#5D4037", shirt: "#6FA8DC" },
    { head: "Rogue", skin: "#8D5524", hair: "#1B1B1B", shirt: "#8E6FC0" },
    { head: "Ranger", skin: "#F6D5B8", hair: "#B5793C", shirt: "#5FA052" },
    { head: "Barbarian", skin: "#5E3A22", hair: "#1B1B1B", shirt: "#D9604F" },
    { head: "Mage", skin: "#E0AC69", hair: "#6D4C41", shirt: "#EDB84A" }
  ];
  const COAT = "#F4F1EA";
  M.closet = {
    looks: LOOKS,
    slots: [
      { id: "hat", items: [{ id: "nohat" }, { id: "sunhat", from: "farmer" }] },
      { id: "outfit", items: [{ id: "tee" }, { id: "labcoat", from: "farmer" }] }
    ],
    /* The closet shows the 3D character (a picture taken by the farm scene). The flat version shows a flat face. */
    preview(i, wear, small) {
      const L = LOOKS[i] || LOOKS[0];
      const pic = view && view.portrait ? view.portrait(entryFor(i, wear), small) : null;
      if (pic) { pic.setAttribute("class", "closet-3d"); pic.setAttribute("aria-hidden", "true"); return pic; }
      return A.person({ skin: L.skin, hair: L.hair, hatStyle: wear.hat === "sunhat" ? "sun" : "none", hat: "#E8C170", shirt: wear.outfit === "labcoat" ? COAT : L.shirt, stripes: false, bg: "#E8F5E9" });
    }
  };
  /* The same look as a 3D person, built from the shared KayKit parts like every other character */
  function entryFor(look, wear) {
    const R = KIT.kkRecipes, L = LOOKS[look || 0] || LOOKS[0];
    if (!R) return null;
    const clothes = wear.outfit === "labcoat" ? R.coat(COAT, L.shirt) : R.tee(L.shirt);
    return { id: "farm-player", extras: wear.hat === "sunhat" ? ["sunhat"] : [], kk: R.kk(L.head, "Ranger", R.person(L.skin, L.hair, "#4E6A8A", "#6B4A32"), clothes, { boots: true }) };
  }
  const playerEntry = () => entryFor(MK.S().look, MK.S().wear);
  const castEntry = (id) => (window.CAST || []).find((c) => c.id === id) || null;

  /* ---------- Pictures of crops for buttons and the flat farm ---------- */
  function cropArt(kind, cx, cy, r) {
    if (kind !== "pumpkins") return A.crop(kind, cx, cy, r);
    return s("g", { class: "crop", "aria-hidden": "true" },
      s("ellipse", { cx: cx - r * 0.45, cy: cy + r * 0.25, rx: r * 0.45, ry: r * 0.22, fill: "#5F9A44" }),
      s("ellipse", { cx: cx + r * 0.45, cy: cy + r * 0.3, rx: r * 0.42, ry: r * 0.2, fill: "#6DA94E" }),
      s("ellipse", { cx, cy: cy + r * 0.05, rx: r * 0.62, ry: r * 0.5, fill: "#F28C28" }),
      s("ellipse", { cx, cy: cy + r * 0.05, rx: r * 0.28, ry: r * 0.5, fill: "#F6A94B" }),
      s("rect", { x: cx - r * 0.07, y: cy - r * 0.62, width: r * 0.14, height: r * 0.24, rx: 2, fill: "#5F7A34" }));
  }
  const cropIcon = (kind) => s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true", class: "crop-ico" }, cropArt(kind, 20, 20, 15));
  const dropIcon = () => s("svg", { viewBox: "0 0 24 24", class: "drop-ico", "aria-hidden": "true" }, s("path", { d: "M12 2.5 C8 8.5 5.5 11.5 5.5 15 a6.5 6.5 0 0 0 13 0 C18.5 11.5 16 8.5 12 2.5 Z", fill: "#4FB0E0", stroke: "#1F2A44", "stroke-width": 2 }));
  const sunIcon = () => s("svg", { viewBox: "0 0 24 24", class: "day-ico", "aria-hidden": "true" }, s("circle", { cx: 12, cy: 12, r: 6, fill: "#FFC83D", stroke: "#1F2A44", "stroke-width": 2 }),
    s("path", { d: "M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1", stroke: "#1F2A44", "stroke-width": 2, "stroke-linecap": "round" }));
  const kitIcon = (gold) => s("svg", { viewBox: "0 0 40 40", class: "kit-ico", "aria-hidden": "true" },
    s("rect", { x: 5, y: 15, width: 30, height: 20, rx: 4, fill: gold ? "#FFC83D" : "#7FB7B0", stroke: "#1F2A44", "stroke-width": 2.5 }),
    s("path", { d: "M14 15 V10 a6 6 0 0 1 12 0 V15", fill: "none", stroke: "#1F2A44", "stroke-width": 2.5 }),
    s("rect", { x: 11, y: 20, width: 5, height: 11, rx: 2, fill: "#8A5E3C", stroke: "#1F2A44", "stroke-width": 1.5 }),
    s("rect", { x: 18, y: 20, width: 5, height: 11, rx: 2, fill: "#C99A6A", stroke: "#1F2A44", "stroke-width": 1.5 }),
    s("rect", { x: 25, y: 20, width: 5, height: 11, rx: 2, fill: "#6FA850", stroke: "#1F2A44", "stroke-width": 1.5 }));
  const hatIcon = () => s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" }, s("ellipse", { cx: 20, cy: 26, rx: 17, ry: 5, fill: "#E8C170", stroke: "#1F2A44", "stroke-width": 2 }),
    s("path", { d: "M10 26 C10 10 30 10 30 26 Z", fill: "#EDCB82", stroke: "#1F2A44", "stroke-width": 2 }), s("path", { d: "M10.5 22 H29.5", stroke: "#C9503F", "stroke-width": 4 }));
  const shopIcon = () => s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" }, s("path", { d: "M5 17 L20 6 L35 17 Z", fill: "#D9604F", stroke: "#1F2A44", "stroke-width": 2.5, "stroke-linejoin": "round" }),
    s("rect", { x: 8, y: 17, width: 24, height: 17, fill: "#F3E6D0", stroke: "#1F2A44", "stroke-width": 2.5 }), s("rect", { x: 16, y: 23, width: 8, height: 11, fill: "#A9794F", stroke: "#1F2A44", "stroke-width": 2 }));
  M.icons = { kit: kitIcon };

  /* ---------- The farm's saved state ---------- */
  const SOILS = ["tomatoes", "grapes", "pumpkins", "almonds", "peppers", "oranges"];
  function newPlot(i, seed) { return { crop: null, stage: 0, wet: false, soil: SOILS[(i * 5 + seed + Math.floor(i / 3)) % SOILS.length], known: false }; }
  function farm() {
    const g = MK.S().game;
    if (!g.plots) {
      g.seed = KIT.ri(0, 5);
      g.plots = Array.from({ length: START_PLOTS }, (_, i) => newPlot(i, g.seed));
      g.season = 1; g.day = 1; g.over = false; g.seeds = {}; g.bin = {}; g.truck = 0; g.event = null; g.pick = "tomatoes";
    }
    return g;
  }
  const F = () => farm();
  const cropName = (k) => t("crop_" + k);
  const canGrow = (k) => !CROPS[k].from || MK.has(CROPS[k].from);
  const ripe = (p) => !!p.crop && !p.young && !p.rest && p.stage >= CROPS[p.crop].days;
  const todayIs = (kind) => { const e = F().event; return !!e && e.kind === kind && e.day === F().day && !F().over; };
  const waterPrice = () => (todayIs("dry") ? 2 : 1);
  const thirsty = (p) => !!p.crop && !p.wet && !p.young && !p.rest && !ripe(p) && !todayIs("rain") && !F().over;
  const waterCost = (p) => CROPS[p.crop].water * waterPrice();
  const binTotal = () => KINDS.reduce((n, k) => n + (F().bin[k] || 0), 0);
  const once = (key) => { const m = MK.S(); if (m.seen[key]) return false; m.seen[key] = true; MK.save(); return true; };

  /* ---------- The screen ---------- */
  let view = null, sky = null, spots = [], svg = null, plotEls = [], ui = {}, soilMode = false, helperBtn = null;

  function screen(mount) {
    const stage = h("div", { class: "stage farm-stage" });
    svg = s("svg", { viewBox: "0 0 800 560", class: "stage-svg farm-svg", role: "group", "aria-label": t("farm_scene") });
    stage.append(svg);
    ui.news = h("div", { class: "farm-news", role: "status" });
    ui.hud = h("div", { class: "farm-hud" });
    ui.mode = h("div", { class: "farm-mode", role: "status", hidden: true });
    stage.append(ui.news, ui.hud, ui.mode);
    ui.head = h("div", { class: "panel-head" });
    ui.seeds = h("div", { class: "seed-grid", role: "group", "aria-label": t("seed_pick") });
    ui.info = h("p", { class: "seed-info" });
    ui.bin = h("div", { class: "bin" });
    ui.acts = h("div", { class: "farm-acts" });
    const panel = h("aside", { class: "panel farm-panel" }, ui.head, h("p", { class: "pick-label" }, t("seed_pick")), ui.seeds, ui.info, ui.bin, ui.acts);
    mount(h("section", { class: "job farm" }, stage, panel));
    MK.stage = stage;
    view = KIT.farmScene ? KIT.farmScene(stage) : null;
    if (!view) stage.classList.add("flat");
    sky = KIT.farmWeather(stage, view ? svg : ui.news, view ? () => [] : puddles);        // over the 3D farm and under its tags, or over the flat farm
    KIT.onLeave(() => { MK.hush(true); if (view) view.destroy(); view = null; sky.destroy(); MK.stage = null; MK.onChange = null; });
    MK.onChange = panelDraw;
    MK.onLook = people;
    MK.onMeet = () => { rebuild(); hello("farmer"); };
    MK.onReward = () => { people(); draw(); };
    rebuild();
    const m = MK.S();
    if (m.look === undefined) MK.closet(welcome); else welcome();
  }

  /* Lay out the plots. In 3D the scene says where each bed is on the picture. Flat, it is a plain grid. */
  function rebuild() {
    const f = F(), n = f.plots.length;
    if (view) spots = view.build(n);
    else {
      const W = 150, H = 104, GX = 16, GY = 14, X0 = 60, Y0 = 150, ROW = [1, 1, 1, 2, 2, 2, 0, 0, 0];
      spots = Array.from({ length: n }, (_, i) => { const x = X0 + (i % 3) * (W + GX), y = Y0 + ROW[i] * (H + GY); return { pts: [[x, y], [x + W, y], [x + W, y + H], [x, y + H]], mid: [x + W / 2, y + H / 2], top: [x + W / 2, y + 16], flat: { x, y, w: W, h: H } }; });
    }
    svg.replaceChildren();
    if (!view) svg.append(flatBack());
    plotEls = spots.map((sp, i) => {
      const g = s("g", { class: "plot", "data-i": i });
      g.addEventListener("click", () => tapPlot(i));
      KIT.keyActivate(g, "", () => tapPlot(i));
      svg.append(g);
      return g;
    });
    people();
    draw();
  }
  function flatBack() {
    const g = s("g", { "aria-hidden": "true" });
    g.append(s("rect", { x: -600, y: -400, width: 2000, height: 1360, fill: "#A5D46A" }), s("rect", { x: -600, y: -400, width: 2000, height: 500, fill: "#BFE3F2" }),
      s("path", { d: "M-600 100 Q-200 40 200 100 T1000 90 T1400 100 V140 H-600 Z", fill: "#86B266" }));
    /* The truck that takes the crates to market */
    g.append(s("g", { transform: "translate(590,250)" },
      s("rect", { x: 0, y: 40, width: 110, height: 14, rx: 3, fill: "#B98A5C", stroke: "#1F2A44", "stroke-width": 3 }),
      s("path", { d: "M110 54 V10 h34 l22 22 v22 Z", fill: "#D9604F", stroke: "#1F2A44", "stroke-width": 3, "stroke-linejoin": "round" }),
      s("path", { d: "M120 18 h20 l12 13 h-32 Z", fill: "#BFE0EA", stroke: "#1F2A44", "stroke-width": 2 }),
      s("circle", { cx: 28, cy: 60, r: 13, fill: "#4A3F3A", stroke: "#1F2A44", "stroke-width": 3 }), s("circle", { cx: 138, cy: 60, r: 13, fill: "#4A3F3A", stroke: "#1F2A44", "stroke-width": 3 })));
    return g;
  }

  /* The player and the career helper, in 3D. Flat, the helper is a picture button only. */
  function people() {
    const show = !!store.s.careers.farmer, gift = MK.gifts("farmer") > 0;
    if (view) {
      const e = playerEntry();
      if (e) view.player(e);
      view.helper(show ? castEntry("VG-FARMER") : null, gift);
    }
    if (helperBtn) helperBtn.remove();
    helperBtn = null;
    if (!show) return;
    /* The career helper is a button on the picture: over the 3D person, or a face when the farm is flat */
    const sp = view ? view.spots() : { helper: [700, 452], helperTop: [700, 396] }, x = sp.helper[0], y = sp.helper[1];
    const open = () => { sfx.tap(); MK.hush(true); MK.lessonMenu("farmer", () => { people(); draw(); }); };
    const g = s("g", { class: "helper" + (gift ? " gift" : "") });
    if (!view) { const face = A.growers.farmer(); ["x", "y", "width", "height"].forEach((k, n) => face.setAttribute(k, [x - 42, y - 42, 84, 84][n])); g.append(face); }
    g.append(s("rect", { class: "plot-hit", x: x - 34, y: y - 58, width: 68, height: 104, rx: 14 }));
    if (gift) {
      const words = t(store.has("farmer") ? "helper_gift_short" : "meet_tap"), w = words.length * 8.6 + 40, tx = sp.helperTop[0] - w / 2, ty = sp.helperTop[1] - 30;
      g.append(s("g", { class: "gift-tag", "aria-hidden": "true" }, s("rect", { x: tx, y: ty, width: w, height: 28, rx: 14 }),
        s("rect", { x: tx + 8, y: ty + 9, width: 16, height: 13, rx: 2, fill: "#D93A3F", stroke: "#1F2A44", "stroke-width": 1.5 }), s("path", { d: `M${tx + 16} ${ty + 9} v13 M${tx + 16} ${ty + 9} c-7 -7 -9 2 0 0 c9 2 7 -7 0 0`, fill: "none", stroke: "#1F2A44", "stroke-width": 1.5 }),
        s("text", { x: tx + 30, y: ty + 19.5 }, words)));
    }
    g.addEventListener("click", open);
    KIT.keyActivate(g, t(gift ? "helper_gift" : "helper_talk", { name: t("c_farmer") }), open);
    svg.append(g);
    helperBtn = g;
  }

  /* ---------- Drawing ---------- */
  /* On the flat farm, puddles form on the paths between the beds, never on a crop. The 3D farm has its own (farm-scene.js). */
  function puddles() {
    const low = (i) => { const [, , a, b] = spots[i].pts; return [(a[0] + b[0]) / 2, a[1]]; }, high = (i) => (spots[i].pts[0][1]);
    return [0, 1, 2].map((i) => [low(i)[0] + [26, -34, 20][i], (low(i)[1] + high(i + 3)) / 2, [34, 42, 30][i]]).concat([3, 5].map((i) => [low(i)[0] - 30, low(i)[1] + 20, 38]));
  }
  function draw() {
    const f = F();
    sky.set(todayIs("rain") ? "rain" : todayIs("dry") ? "dry" : null);
    if (view) { view.sync(f, CROPS); view.rain(todayIs("rain")); }
    plotEls.forEach((g, i) => {
      const p = f.plots[i], sp = spots[i], c = p.crop ? CROPS[p.crop] : null;
      const state = !p.crop ? "empty" : ripe(p) ? "ripe" : thirsty(p) ? "thirsty" : p.young ? "young" : p.rest ? "rest" : "wet";
      g.setAttribute("class", "plot " + state + (soilMode ? " testing" : ""));
      g.replaceChildren(s("polygon", { class: "plot-hit", points: sp.pts.map((q) => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" ") }));
      if (sp.flat) {
        const b = sp.flat;
        g.append(s("rect", { class: "plot-soil" + (p.wet && p.crop ? " wet" : ""), x: b.x, y: b.y, width: b.w, height: b.h, rx: 12 }));
        if (p.crop) {
          const k = c.tree ? (p.young ? 0.6 : 1) : p.stage === 0 ? 0 : ripe(p) ? 1 : 0.45 + 0.4 * p.stage / c.days;
          if (c.tree) g.append(cropArt(k < 1 || !ripe(p) ? (p.young ? "sprout" : p.crop) : p.crop, b.x + b.w / 2, b.y + b.h / 2 + 6, 34 * k));
          else [[0.3, 0.38], [0.7, 0.38], [0.3, 0.78], [0.7, 0.78]].forEach(([dx, dy]) => g.append(cropArt(k === 0 ? "sprout" : p.crop, b.x + b.w * dx, b.y + b.h * dy - 6, k === 0 ? 14 : 20 * k)));
        }
      }
      /* What the plot needs, in words and a shape, never color alone */
      let label = t("plot_n", { n: i + 1 }) + ": ";
      const tag = (cls, text, icon) => {
        const w = text.length * 8.4 + (icon ? 30 : 16), x = sp.top[0] - w / 2, y = sp.top[1] - 13;
        const tg = s("g", { class: "plot-tag " + cls, "aria-hidden": "true" }, s("rect", { x, y, width: w, height: 26, rx: 13 }), icon ? s("g", { transform: `translate(${x + 5},${y + 3}) scale(.83)` }, icon) : null,
          s("text", { x: x + (icon ? 27 : 8), y: y + 18 }, text));
        g.append(tg);
      };
      if (state === "empty") label += t("plot_empty");
      else {
        label += cropName(p.crop) + ". ";
        if (state === "ripe") { tag("ripe", t("tag_ripe"), s("path", { d: "M12 2 L15 9 L22 9.6 L16.6 14.4 L18.4 22 L12 17.8 L5.6 22 L7.4 14.4 L2 9.6 L9 9 Z", fill: "#FFC83D", stroke: "#1F2A44", "stroke-width": 1.6 })); label += t("tag_ripe"); }
        else if (state === "thirsty") { tag("thirsty", t("tag_thirsty", { n: waterCost(p) }), dropIcon().firstChild.cloneNode(true)); label += t("plot_thirsty", { n: waterCost(p) }); }
        else if (state === "young") label += t("plot_young", { n: p.young });
        else if (state === "rest") label += t("plot_rest");
        else label += t("plot_days", { n: Math.max(0, c.days - p.stage) });
      }
      if (p.known) {
        const q = sp.pts[3], good = p.crop === p.soil;
        g.append(s("g", { class: "soil-tag" + (good ? " match" : ""), transform: `translate(${q[0] + 4},${q[1] - 30})`, "aria-hidden": "true" },
          s("rect", { x: 0, y: 0, width: 44, height: 30, rx: 8 }), s("g", { transform: "translate(8,1) scale(.7)" }, cropArt(p.soil, 20, 20, 15)), good ? s("text", { x: 33, y: 13, class: "soil-yes" }, "✓") : null));
        label += " " + t("plot_soil", { crop: cropName(p.soil) });
      }
      g.setAttribute("aria-label", label);
    });
    hudDraw();
    panelDraw();
  }

  function hudDraw() {
    const m = MK.S(), f = F(), e = f.event, kitOn = MK.has("farmer"), gold = !!MK.lessonDone("farmer").path;
    const btn = (cls, icon, label, fn, extra) => h("button", { type: "button", class: "hud-btn " + cls, onclick: () => { sfx.tap(); fn(); } }, h("span", { class: "hud-ico" }, icon), h("span", {}, label), extra || null);
    ui.hud.replaceChildren(...[
      btn("shop", shopIcon(), t("farm_shop"), farmShop),
      btn("closet", hatIcon(), t("closet_title"), () => MK.closet(() => draw())),
      kitOn ? h("button", { type: "button", class: "hud-btn kit" + (gold ? " gold" : ""), "aria-pressed": String(soilMode), onclick: () => { sfx.tap(); setSoilMode(!soilMode); } }, h("span", { class: "hud-ico" }, kitIcon(gold)), h("span", {}, t("mini_tool_soil"))) : null,
      m.crates ? btn("crate", KIT.crateIcon(), t("crate_open"), openCrate, h("b", { class: "hud-n" }, m.crates)) : null].filter(Boolean));
    /* The news: this season's surprise, told a day ahead */
    let news = "";
    if (e && !f.over) {
      if (e.kind === "glut") news = t("news_glut", { n: GLUT });
      else if (e.day === f.day) news = t("news_" + e.kind + "_now");
      else if (e.day === f.day + 1) news = t("news_" + e.kind + "_next");
    }
    ui.news.hidden = !news;
    if (ui.news.textContent !== news) ui.news.textContent = news;
    ui.mode.hidden = !soilMode;
    ui.mode.textContent = soilMode ? t("soil_mode") : "";
  }

  function panelDraw() {
    if (!ui.head || !ui.head.isConnected) return;
    KIT.keepFocus(ui.head.parentNode, panelParts);
  }
  function panelParts() {
    const f = F(), m = MK.S();
    ui.head.replaceChildren(
      h("h2", {}, t("season_n", { n: f.season })),
      h("div", { class: "panel-meta" },
        h("div", { class: "rounds" }, h("div", { class: "dots", "aria-hidden": "true" }, Array.from({ length: DAYS }, (_, k) => h("i", { class: f.over || k < f.day - 1 ? "done" : k === f.day - 1 ? "now" : "" }))),
          h("span", { class: "round-text" }, f.over ? t("season_over") : t("day_of", { n: f.day, total: DAYS })))));
    ui.seeds.replaceChildren(...KINDS.filter(canGrow).map((k) => {
      const c = CROPS[k], free = f.seeds[k] || 0;
      return h("button", { type: "button", class: "seed-btn", "data-k": "seed-" + k, "aria-pressed": String(f.pick === k), "aria-label": seedWords(k),
        onclick: () => { sfx.tap(); f.pick = k; MK.save(); if (soilMode) setSoilMode(false); else panelDraw(); } },
        cropIcon(k), h("span", { class: "seed-name" }, cropName(k)),
        free ? h("span", { class: "seed-free" }, t("seed_free", { n: free })) : MK.price(c.seed));
    }));
    ui.info.replaceChildren(h("b", {}, cropName(f.pick) + ": "), seedWords(f.pick, true));
    const total = binTotal();
    ui.bin.replaceChildren(h("span", { class: "bin-title" }, KIT.crateIcon(), " " + t("bin_title", { n: total })),
      ...KINDS.filter((k) => f.bin[k]).map((k) => h("span", { class: "bin-item", "aria-label": cropName(k) + " " + f.bin[k] }, cropIcon(k), h("b", {}, "×" + f.bin[k]))));
    const dry = f.plots.filter(thirsty), cost = dry.reduce((n, p) => n + waterCost(p), 0);
    const acts = [];
    if (m.loan) acts.push(h("p", { class: "loan-line" }, t("loan_owed", { n: m.loan })));
    if (f.over) {
      const ready = f.plots.filter(ripe).length;
      if (ready) acts.push(h("p", { class: "farm-tip" }, t(ready === 1 ? "over_pick_1" : "over_pick", { n: ready })));
      acts.push(h("button", { type: "button", class: "btn primary big", "data-k": "go", onclick: () => { sfx.tap(); market(); } }, total ? t("go_market") : t("end_season")));
    } else {
      acts.push(h("button", { type: "button", class: "btn water-all", "data-k": "water", disabled: !dry.length, onclick: waterAll }, dropIcon(), " " + t("water_all"), dry.length ? [" ", MK.price(cost)] : null));
      if (dry.length) acts.push(h("p", { class: "farm-tip" }, t(dry.length === 1 ? "thirsty_1" : "thirsty_n", { n: dry.length })));
      acts.push(h("button", { type: "button", class: "btn primary big", "data-k": "go", onclick: nextDay }, sunIcon(), " " + (f.day >= DAYS ? t("end_day_last") : t("next_day"))));
    }
    ui.acts.replaceChildren(...acts);
  }
  function seedWords(k, short) {
    const c = CROPS[k];
    return (short ? "" : cropName(k) + ". ") + t(c.tree ? "seed_words_tree" : "seed_words", { seed: c.seed, days: c.days, water: c.water, market: c.market, packing: c.packing, seasons: c.tree || 0 });
  }

  /* ---------- Playing ---------- */
  function setSoilMode(on) { soilMode = on; draw(); }

  function tapPlot(i) {
    const f = F(), p = f.plots[i];
    MK.hush(true);
    if (view) view.walk(i);
    if (soilMode) return testSoil(i);
    if (!p.crop) return plant(i);
    if (ripe(p)) return harvest(i);
    if (f.over) return MK.toast(t("over_wait"));
    if (thirsty(p)) return water(i);
    sfx.tap();
    MK.toast(p.young ? t("plot_young", { n: p.young }) : p.rest ? t("plot_rest") : todayIs("rain") ? t("news_rain_now") : t("plot_watered"));
  }

  /* Out of coins is never the end: the coach offers a seed loan, paid back from the next sale */
  function broke(need) {
    sfx.bad();
    const n = MK.loanFor(need, LOAN);
    MK.say(t("broke", { n: need, loan: n }), { more: [t("loan_take", { n }), () => { MK.loan(n); sfx.good(); MK.toast(t("loan_got", { n }), "good"); draw(); }], button: t("mini_later") });
  }

  function plant(i) {
    const f = F(), p = f.plots[i], k = f.pick, c = CROPS[k];
    if (f.over) return MK.toast(t("over_wait"));
    if (f.seeds[k]) f.seeds[k]--;
    else if (!MK.spend(c.seed, "seeds")) return broke(c.seed);
    p.crop = k; p.stage = 0; p.wet = false; p.rest = false;
    if (c.tree) p.young = c.tree; else delete p.young;
    sfx.plant(); MK.save(); draw();
    /* A young tree needs no water yet, so the water lesson waits for the first crop */
    if (c.tree) { if (once("tree")) MK.say(t("tut_tree")); }
    else if (once("planted")) MK.say(t("tut_water"));
  }

  function water(i) {
    const p = F().plots[i], cost = waterCost(p);
    if (!MK.spend(cost, "water")) return broke(cost);
    p.wet = true;
    sfx.water(0.7); MK.save(); draw();
    if (once("watered")) MK.say(t("tut_next"));
  }
  function waterAll() {
    const f = F();
    let done = 0, stuck = 0;
    f.plots.forEach((p) => { if (!thirsty(p)) return; if (MK.spend(waterCost(p), "water")) { p.wet = true; done++; } else stuck = stuck || waterCost(p); });
    if (done) sfx.water(1.4);
    MK.save(); draw();
    if (stuck) broke(stuck);
  }

  function harvest(i) {
    const f = F(), p = f.plots[i], k = p.crop, c = CROPS[k], match = p.soil === k, n = match ? 2 : 1;
    f.bin[k] = (f.bin[k] || 0) + n;
    if (c.tree) { p.rest = true; p.stage = 0; p.wet = false; } else { p.crop = null; p.stage = 0; p.wet = false; }
    if (match) p.known = true;
    sfx.good(); MK.save(); draw();
    MK.toast(match ? t("harvest_match", { crop: cropName(k) }) : t("harvest_one", { crop: cropName(k) }), "good");
    if (once("harvested")) MK.say(t("tut_crate"));
  }

  function testSoil(i) {
    const p = F().plots[i];
    p.known = true;
    sfx.pop(); MK.save();
    if (F().plots.every((q) => q.known)) soilMode = false;
    draw();
    MK.toast(t("soil_result", { crop: cropName(p.soil) }), "good");
  }

  function nextDay() {
    const f = F(), rain = todayIs("rain");
    sfx.tap(); MK.hush(true);
    f.plots.forEach((p) => {
      if (p.crop && !p.young && !p.rest && !ripe(p) && (p.wet || rain)) p.stage++;
      p.wet = false;
    });
    if (f.day >= DAYS) f.over = true; else f.day++;
    MK.save(); draw();
    const ready = f.plots.some(ripe);
    if (f.over) MK.say(t(binTotal() || ready ? "tut_over" : "tut_over_none"));
    else if (ready && once("ripe")) MK.say(t("tut_ripe"));
    else if (f.event && f.event.day === f.day + 1 && f.event.kind !== "glut") MK.say(t("news_" + f.event.kind + "_next"), { title: t("news_title") });
    else if (f.event && f.event.day === f.day && f.event.kind !== "glut") MK.toast(t("news_" + f.event.kind + "_now"));
  }

  /* ---------- Selling: the farmers market pays more but the truck only holds a few crates ---------- */
  function market() {
    const f = F(), kinds = KINDS.filter((k) => f.bin[k]), holds = TRUCK_HOLDS[f.truck || 0];
    MK.hush(true);
    if (!kinds.length) return endSeason(0, 0);
    const glut = f.event && f.event.kind === "glut" ? GLUT : 0;
    const mPrice = (k) => CROPS[k].market - (k === "tomatoes" ? glut : 0), pPrice = (k) => CROPS[k].packing - (k === "tomatoes" ? glut : 0);
    const toMarket = {};
    kinds.forEach((k) => (toMarket[k] = 0));
    const used = () => kinds.reduce((n, k) => n + toMarket[k], 0);
    const sumM = () => kinds.reduce((n, k) => n + toMarket[k] * mPrice(k), 0), sumP = () => kinds.reduce((n, k) => n + (f.bin[k] - toMarket[k]) * pPrice(k), 0);
    const rows = h("div", { class: "sell-rows" }), totals = h("div", { class: "sell-totals", role: "status" });
    let m;
    const drawSell = () => KIT.keepFocus(rows, sellRows);
    const sellRows = () => {
      rows.replaceChildren(h("div", { class: "sell-row head" }, h("span", {}, t("sell_crop")), h("span", {}, t("sell_market")), h("span", {}, t("sell_packing"))),
        ...kinds.map((k) => h("div", { class: "sell-row" },
          h("span", { class: "sell-crop" }, cropIcon(k), h("b", {}, cropName(k)), h("span", {}, t("sell_have", { n: f.bin[k] }))),
          h("span", { class: "sell-step" },
            h("button", { type: "button", class: "step", "data-k": "less-" + k, "aria-label": t("sell_less", { crop: cropName(k) }), disabled: toMarket[k] <= 0, onclick: () => { sfx.tap(); toMarket[k]--; drawSell(); } }, "−"),
            h("b", { class: "sell-n" }, toMarket[k]),
            h("button", { type: "button", class: "step", "data-k": "more-" + k, "aria-label": t("sell_more", { crop: cropName(k) }), disabled: toMarket[k] >= f.bin[k] || used() >= holds, onclick: () => { sfx.tap(); toMarket[k]++; drawSell(); } }, "+"),
            h("span", { class: "sell-each" }, t("sell_each"), " ", MK.price(mPrice(k)))),
          h("span", { class: "sell-pack" }, h("b", { class: "sell-n" }, f.bin[k] - toMarket[k]), h("span", { class: "sell-each" }, t("sell_each"), " ", MK.price(pPrice(k)))))));
      totals.replaceChildren(
        h("span", {}, t("sell_truck", { n: used(), total: holds })),
        h("span", {}, t("sell_market") + ": ", MK.price(sumM())), h("span", {}, t("sell_packing") + ": ", MK.price(sumP())),
        h("b", {}, t("sell_total") + " ", MK.price(sumM() + sumP())));
    };
    drawSell();
    const intro = t("sell_intro", { n: holds });
    m = KIT.modal(h("div", { class: "sell" },
      h("h2", {}, t("sell_title")),
      h("p", { class: "shop-intro" }, intro, KIT.canSpeak ? h("button", { type: "button", class: "speak inline", "aria-label": t("read_aloud"), onclick: () => KIT.speak(intro) }, KIT.speakerIcon()) : null),
      glut ? h("p", { class: "sell-news" }, t("news_glut", { n: GLUT })) : null,
      rows, totals,
      h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn primary big", onclick: () => { m.close(); endSeason(sumM(), sumP()); } }, t("sell_go")))), { cls: "mini-box sell-box", noEscape: true });
    if (store.s.settings.autoRead) KIT.speak(intro);
  }

  function endSeason(m$, p$) {
    const f = F();
    MK.earn(m$, "market"); MK.earn(p$, "packing");
    f.bin = {};
    if (m$ + p$) { sfx.win(); MK.repay(m$ + p$); }
    MK.save(); draw();
    MK.ledger({ title: t("led_title", { n: f.season }), bonus: GUESS_BONUS, next: t("next_season"), onClose: nextSeason });
  }

  function nextSeason() {
    const f = F(), last = f.event ? f.event.kind : "none";
    f.season++; f.day = 1; f.over = false;
    f.plots.forEach((p) => { p.wet = false; if (p.young) p.young--; if (p.rest) { p.rest = false; p.stage = 0; } });
    /* One surprise a season at most, never the same one twice running, and none in the first season */
    const pool = ["rain", "dry", "glut", "none"].filter((k) => k !== last);
    const kind = pool[KIT.ri(0, pool.length - 1)];
    f.event = kind === "none" ? null : { kind, day: kind === "glut" ? 0 : KIT.ri(3, 5) };
    MK.newLedger();
    MK.save(); draw();
    MK.say(f.event && f.event.kind === "glut" ? t("news_glut", { n: GLUT }) + " " + t("season_start", { n: f.season }) : t("season_start", { n: f.season }), f.event && f.event.kind === "glut" ? { title: t("news_title") } : null);
  }

  /* ---------- Shop, crates, hello ---------- */
  function farmShop() {
    const f = F();
    MK.hush(true);
    MK.shop({ title: t("farm_shop"), intro: t("shop_intro"), onClose: () => draw(), items: () => {
      const extra = f.plots.length - START_PLOTS, full = f.plots.length >= MAX_PLOTS;
      return [
        { icon: () => s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" }, s("rect", { x: 4, y: 10, width: 32, height: 22, rx: 5, fill: "#9F6B42", stroke: "#1F2A44", "stroke-width": 2.5 }), s("path", { d: "M12 10 V32 M20 10 V32 M28 10 V32", stroke: "#7C5539", "stroke-width": 2 })),
          name: t("shop_plot"), desc: t("shop_plot_desc", { n: f.plots.length, total: MAX_PLOTS }), price: PLOT_PRICE[Math.min(extra, PLOT_PRICE.length - 1)], owned: full,
          buy: () => { f.plots.push(newPlot(f.plots.length, f.seed)); rebuild(); } },
        { icon: () => KIT.crateIcon(), name: t("shop_truck"), desc: t("shop_truck_desc", { a: TRUCK_HOLDS[0], b: TRUCK_HOLDS[1] }), price: TRUCK_PRICE, owned: !!f.truck, buy: () => { f.truck = 1; } }
      ];
    } });
  }

  /* A supply crate from the main game: a few coins or seed packets */
  function openCrate() {
    const m = MK.S(), f = F();
    if (!m.crates) return;
    m.crates--;
    let words;
    if (Math.random() < 0.55) { const n = KIT.ri(4, 8); MK.earn(n, "crate"); words = t("crate_coins", { n }); }
    else { const pool = KINDS.filter((k) => canGrow(k) && !CROPS[k].tree), k = pool[KIT.ri(0, pool.length - 1)]; f.seeds[k] = (f.seeds[k] || 0) + 2; words = t("crate_seeds", { n: 2, crop: cropName(k) }); }
    MK.save(); draw();
    MK.reward(t("crate_title"), words, KIT.crateIcon());
  }

  function welcome() {
    people();
    const m = MK.S();
    if (once("welcome")) MK.say(t("tut_welcome"), { title: t("mini_title") });
    else if (MK.has("farmer") && !m.seen.kit) hello("farmer");
    else if (m.crates && once("crate")) MK.say(t("tut_supply"));
  }
  /* The first visit after meeting a career person: one screen that says what their tool does */
  function hello(id) {
    if (id !== "farmer" || !MK.has("farmer") || !once("kit")) return;
    draw();
    MK.say(t("tut_kit"), { who: A.growers.farmer, title: t("mini_tool_soil"), more: [t("tut_kit_try"), () => setSoilMode(true)], button: t("mini_later") });
  }

  /* ---------- The Agriscientist's "Try my job": a seed test ----------
     Measure three plants from each of two kinds of seed, read the table, and say which seed grew taller.
     No wrong-answer penalty. Career facts in the words need the CTE reviewers' check before students see them. */
  function seedTest(done) {
    const mk = () => [KIT.ri(5, 9), KIT.ri(5, 9), KIT.ri(5, 9)];
    let a = mk(), b = mk();
    const sum = (x) => x[0] + x[1] + x[2];
    while (Math.abs(sum(a) - sum(b)) < 3) b = mk().map((v) => v + 2);
    const rowsData = [a, b], names = [t("try_seed_a"), t("try_seed_b")], seen = [[0, 0, 0], [0, 0, 0]];
    let m, measured = 0;
    const pic = s("svg", { viewBox: "0 0 420 250", class: "try-svg", role: "group", "aria-label": t("try_scene") });
    const table = h("table", { class: "try-table" });
    const msg = h("p", { class: "try-msg", role: "status" });
    const foot = h("div", { class: "btn-row" });
    const sayMsg = (html) => { msg.innerHTML = html; KIT.announce(html); if (store.s.settings.autoRead) KIT.speak(KIT.plain(html)); };
    const drawTable = (totals) => table.replaceChildren(h("tbody", {}, rowsData.map((r, ri) => h("tr", {},
      h("th", { scope: "row" }, names[ri]), r.map((v, i) => h("td", {}, seen[ri][i] ? t("try_in", { n: v }) : "?")),
      h("td", { class: "try-total" }, totals ? "= " + t("try_in", { n: sum(r) }) : "")))));
    const U = 11;   // picture units for one inch
    pic.append(s("rect", { x: 0, y: 0, width: 420, height: 250, rx: 14, fill: "#E8F5E9" }));
    rowsData.forEach((r, ri) => {
      const base = 112 + ri * 122;
      pic.append(s("rect", { x: 8, y: base, width: 404, height: 12, rx: 5, fill: "#9F6B42" }), s("text", { x: 14, y: base - 86, class: "try-row" }, names[ri]));
      r.forEach((v, i) => {
        const x = 96 + i * 112, g = s("g", { class: "try-plant" });
        g.append(s("rect", { x: x - 40, y: base - 104, width: 80, height: 108, fill: "transparent" }),
          s("path", { d: `M${x} ${base} V${base - v * U}`, stroke: "#4C8A45", "stroke-width": 6, "stroke-linecap": "round" }),
          s("ellipse", { cx: x - 12, cy: base - v * U * 0.55, rx: 13, ry: 6, fill: "#7DB65C" }), s("ellipse", { cx: x + 12, cy: base - v * U * 0.8, rx: 13, ry: 6, fill: "#6FA850" }),
          s("circle", { cx: x, cy: base - v * U, r: 7, fill: ri ? "#DE4B3C" : "#F0C544" }));
        const measure = () => {
          if (seen[ri][i]) return;
          seen[ri][i] = 1; measured++; sfx.pop();
          g.classList.add("done");
          /* The ruler: a tick for every inch, and the height in words */
          const ruler = s("g", { "aria-hidden": "true" }, s("rect", { x: x + 22, y: base - 100, width: 13, height: 100, fill: "#FFF3C4", stroke: "#1F2A44", "stroke-width": 1.5 }));
          for (let k = 1; k < 9; k++) ruler.append(s("path", { d: `M${x + 22} ${base - k * U} h${k % 2 ? 5 : 8}`, stroke: "#1F2A44", "stroke-width": 1 }));
          ruler.append(s("path", { d: `M${x - 6} ${base - v * U} H${x + 35}`, stroke: "#D93A3F", "stroke-width": 2, "stroke-dasharray": "4 3" }),
            s("text", { x: x + 40, y: base - v * U + 5, class: "try-h" }, t("try_in", { n: v })));
          g.append(ruler);
          g.setAttribute("aria-label", t("try_plant_done", { seed: names[ri], n: i + 1, h: v }));
          drawTable(false);
          if (measured === 6) ask(); else sayMsg(t("try_more", { n: 6 - measured }));
        };
        g.addEventListener("click", measure);
        KIT.keyActivate(g, t("try_plant", { seed: names[ri], n: i + 1 }), measure);
        pic.append(g);
      });
    });
    function ask() {
      drawTable(true);
      const best = sum(a) > sum(b) ? 0 : 1;
      sayMsg(t("try_ask"));
      foot.replaceChildren(...[0, 1].map((ri) => h("button", { type: "button", class: "btn primary", onclick: () => {
        const ok = ri === best;
        if (ok) sfx.good(); else sfx.tap();
        sayMsg((ok ? t("try_yes") : t("try_no")) + " " + t("try_why", { win: names[best], a: sum(rowsData[best]), b: sum(rowsData[1 - best]) }) + " " + t("try_job"));
        foot.replaceChildren(h("button", { type: "button", class: "btn primary big", onclick: () => { KIT.stopSpeaking(); m.close(); done(); } }, t("try_finish")));
      } }, names[ri])));
    }
    drawTable(false);
    m = KIT.modal(h("div", { class: "lesson try" },
      h("div", { class: "lesson-head" }, h("span", { class: "lesson-pic" }, A.growers.farmer()), h("div", {}, h("h2", {}, t("try_title")), h("p", {}, t("try_intro")))),
      h("div", { class: "try-cols" }, pic, h("div", { class: "try-side" }, table, msg)),
      foot), { cls: "mini-box try-box", noEscape: true });
    foot.replaceChildren(h("button", { type: "button", class: "btn", onclick: () => { KIT.stopSpeaking(); m.close(); } }, t("mini_later")));
    sayMsg(t("try_start"));
  }
  M.lessons = { farmer: { try: seedTest, pack: "agsci", packIcon: hatIcon } };

  KIT.screens = Object.assign(KIT.screens || {}, { mini: screen });
  /* For the checks and the reference viewer */
  KIT.farm = { CROPS, F, draw: () => draw(), stats: () => (view ? view.stats() : null), is3d: () => !!view };
})();
