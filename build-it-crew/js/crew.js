/* Crew Boss: Build-It Crew's career mini game. The player runs a small building company one job at a time:
   pick a customer, order the materials, set a fair price, build it, and get paid. Every finished job stays on
   the street.

   It is built on the shared mini game kit (../shared/mini.js and mini-more.js): coins, ledger, shop, loan, crates,
   career lessons, and the closet come from there. This file holds the company's own rules and its screen. The 3D
   lot is js/crew-scene.js. Without 3D (or with ?flat=1) the same lot is drawn flat, right here, and plays the same.

   Rules kept from docs/GAMEPLAY.md section 12: one job is one sitting, nothing is timed, and the company cannot
   fail: a materials loan is always there. One piece is one foot, as in the main jobs. The numbers a choice depends
   on stay on screen. Every career adds a part:
     Carpenter              wood decks, and the tape measure that checks an order
     Architectural Designer L-shaped patios drawn on a blueprint
     Engineer               sheds that must pass an inspection
     Welder                 steel porch railings */
(function () {
  const { h, s, t, sfx, store, ri } = KIT, A = KIT.art, MK = KIT.mini, G = KIT.GAME, M = G.mini;

  /* ---------- The company's numbers (thread defaults, to tune after a playtest) ---------- */
  const LOAN = 15, GUESS_BONUS = 3, TIP = 4, PASS_BONUS = 6, TRIP = 3, CREW_PAY = 6, STREET = 7;
  const MAT = { wood: 2, tile: 3, steel: 4, brace: 5 };                  // coins for one piece
  const PRICE = { saw: 30, rack: 25, truck: 45 };
  /* mat: what it is built from. shape: where the pieces go. from: the career that opens it. */
  const KINDS = {
    fence: { mat: "wood", shape: "ring" },
    patio: { mat: "tile", shape: "fill" },
    deck: { mat: "wood", shape: "fill", from: "carpenter" },
    lpatio: { mat: "tile", shape: "fill", cut: true, from: "designer" },
    shed: { mat: "wood", shape: "ring", piece: "wall", brace: true, from: "engineer" },
    rail: { mat: "steel", shape: "three", from: "welder" }
  };
  /* How big jobs are at each level: [W from, W to, H from, H to] in feet. Levels 2 and 3 need the bigger truck. */
  const SIZE = [[3, 5, 2, 3], [4, 6, 3, 4], [6, 8, 3, 5], [7, 9, 4, 6]];
  const NEIGHBORS = MK.NEIGHBORS;                                       // the customers: ten 3D people shared by the mini games
  const CAST = { carpenter: "BIC-CARPENTER", designer: "BIC-DESIGNER", engineer: "BIC-ENGINEER", welder: "BIC-WELDER" };

  /* ---------- The player's look and the closet ---------- */
  const HATS = A.crewBoss.HATS;
  M.closet = {
    looks: MK.LOOKS,
    slots: [
      { id: "hat", items: [{ id: "hardhat" }, { id: "nohat" }, { id: "whitehat", from: "designer" }, { id: "bluehat", from: "engineer" }, { id: "weldmask", from: "welder" }] },
      { id: "outfit", items: [{ id: "tee" }, { id: "toolbelt", from: "carpenter" }, { id: "blazer", from: "designer" }, { id: "vest", from: "engineer" }, { id: "leathers", from: "welder" }] }
    ],
    preview(i, wear, small) {
      const pic = view && view.portrait ? view.portrait(entryFor(i, wear), small) : null;
      if (pic) { pic.setAttribute("class", "closet-3d"); pic.setAttribute("aria-hidden", "true"); return pic; }
      const hat = wear.hat || "hardhat", fit = wear.outfit || "tee";
      return MK.lookFace(i, Object.assign({ hatStyle: hat === "nohat" ? "none" : hat === "weldmask" ? "mask" : undefined, hat: HATS[hat] || "#FFC83D" },
        fit === "tee" ? {} : { shirt: { toolbelt: "#43A047", blazer: "#5C6BC0", vest: "#C6DC3A", leathers: "#37474F" }[fit], stripes: fit === "vest" }));
    }
  };
  const entryFor = (look, wear) => MK.lookEntry(look, A.crewBoss.wear(wear));      // what each closet item is made of is in art-bic.js
  const playerEntry = () => entryFor(MK.S().look, MK.S().wear);
  const castEntry = (id) => (window.CAST || []).find((c) => c.id === id) || null;
  const neighborEntry = (n) => MK.neighborEntry(n);
  const custEntries = {};
  const neighborFace = (n) => MK.neighborPic(n);

  /* ---------- Small pictures ---------- */
  const ico = (...kids) => s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" }, ...kids);
  const INK = "#4A2F1B";
  /* The job, material, tool, shop, and hard hat pictures are in art-bic.js (A.crewBoss), so the reference viewer can show them */
  const { kindIcon, matIcon, toolIcon, shopIcon, hatIcon, itemIcon } = A.crewBoss;
  const moreIcon = () => ico(s("g", { fill: "#8A5A34" }, ...[10, 20, 30].map((x) => s("circle", { cx: x, cy: 20, r: 4.2 }))));
  const crewIcon = () => MK.crewIcon("#F28C28");
  M.icons = toolIcon;

  /* ---------- Saved state ---------- */
  function boss() {
    const g = MK.S().game;
    if (!g.street) { g.street = []; g.done = 0; g.happy = 0; g.up = {}; g.stock = {}; g.job = null; g.offers = null; }
    return g;
  }
  const B = () => boss();
  const level = () => Math.min(B().up.truck ? 3 : 1, Math.floor(B().happy / 2));
  const kindsOpen = () => Object.keys(KINDS).filter((k) => !KINDS[k].from || MK.has(KINDS[k].from));
  const pieceOf = (j) => KINDS[j.kind].piece || KINDS[j.kind].mat;

  /* ---------- Jobs ---------- */
  function need(j) {
    const K = KINDS[j.kind], n = {};
    n[K.mat] = K.shape === "ring" ? 2 * (j.W + j.H) : K.shape === "three" ? j.W + 2 * j.H : j.W * j.H - (j.cw || 0) * (j.ch || 0);
    if (K.brace) n.brace = 2 * (Math.ceil(j.W / 4) + Math.ceil(j.H / 4));
    return n;
  }
  /* Pieces to buy: what the job needs, less what is already on the rack */
  const toBuy = (j, m) => Math.max(0, need(j)[m] - (B().stock[m] || 0));
  const matCost = (count) => Object.keys(count).reduce((a, m) => a + count[m] * MAT[m], 0);
  function makeJob(kind, who) {
    const K = KINDS[kind], [w0, w1, h0, h1] = SIZE[level()];
    const j = { kind, who, W: ri(w0, w1), H: 0 };
    j.H = ri(h0, Math.min(h1, j.W));
    if (K.cut) { j.H = Math.max(3, j.H); j.cw = ri(1, j.W - 2); j.ch = ri(1, j.H - 2); }
    const cost = matCost(need(j)) + CREW_PAY;
    j.max = Math.ceil(cost * (1.5 + Math.random() * 0.3) / 5) * 5;
    return j;
  }
  function offers() {
    const g = B();
    if (!g.offers) {
      const kinds = kindsOpen(), who = NEIGHBORS.map((x, i) => i).sort(() => Math.random() - 0.5), pick = kinds.slice().sort(() => Math.random() - 0.5);
      /* A newly opened kind of job always shows up in the next set of offers */
      const fresh = kinds.filter((k) => KINDS[k].from && !MK.S().seen["job_" + k]);
      fresh.forEach((k) => { pick.splice(pick.indexOf(k), 1); pick.unshift(k); MK.S().seen["job_" + k] = true; });
      g.offers = [0, 1, 2].map((i) => makeJob(pick[i % pick.length], who[i]));
      MK.save();
    }
    return g.offers;
  }
  /* Where every piece of a job goes. cap is how many of that kind there are (the 3D scene sizes its batch by it). */
  function spotsOf(j) {
    const K = KINDS[j.kind], out = [], piece = pieceOf(j);
    if (K.shape === "fill") {
      for (let y = 0; y < j.H; y++) for (let x = 0; x < j.W; x++) if (!(j.cw && x >= j.W - j.cw && y < j.ch)) out.push({ type: "cell", i: x, j: y, mat: K.mat, piece, line: "r" + y });
    } else {
      for (let i = 0; i < j.W; i++) { if (K.shape === "ring") out.push({ type: "edge", a: i, b: 0, c: i + 1, d: 0, mat: K.mat, piece, line: "t" }); out.push({ type: "edge", a: i, b: j.H, c: i + 1, d: j.H, mat: K.mat, piece, line: "b" }); }
      for (let y = 0; y < j.H; y++) { out.push({ type: "edge", a: 0, b: y, c: 0, d: y + 1, mat: K.mat, piece, line: "l" }); out.push({ type: "edge", a: j.W, b: y, c: j.W, d: y + 1, mat: K.mat, piece, line: "rt" }); }
    }
    if (K.brace) {
      const nx = Math.ceil(j.W / 4), ny = Math.ceil(j.H / 4);
      for (let k = 0; k < nx; k++) [0, j.H].forEach((y) => out.push({ type: "brace", x: (k + 0.5) * j.W / nx, y, mat: "brace", piece: "brace", line: "x" + y }));
      for (let k = 0; k < ny; k++) [0, j.W].forEach((x) => out.push({ type: "brace", x, y: (k + 0.5) * j.H / ny, mat: "brace", piece: "brace", line: "y" + x }));
    }
    const caps = {};
    out.forEach((sp) => { const key = sp.type === "brace" ? "brace" : sp.type; caps[key] = (caps[key] || 0) + 1; });
    out.forEach((sp, n) => { sp.n = n; sp.cap = caps[sp.type === "brace" ? "brace" : sp.type]; });
    return out;
  }

  /* ---------- The screen ---------- */
  let view = null, svg = null, f = null, ui = {}, spots = [], spotEls = [], helperBtn = null, flatPieces = null, hudOpen = false, walking = false;

  function screen(mount) {
    const stage = h("div", { class: "stage crew-stage" });
    svg = s("svg", { viewBox: "0 0 800 560", class: "stage-svg crew-svg", role: "group", "aria-label": t("crew_scene") });
    ui.hud = h("div", { class: "farm-hud" });
    stage.append(svg, ui.hud);
    ui.head = h("div", { class: "panel-head" });
    ui.body = h("div", { class: "crew-body" });
    ui.acts = h("div", { class: "farm-acts" });
    mount(h("section", { class: "job crew" }, stage, h("aside", { class: "panel crew-panel" }, ui.head, ui.body, ui.acts)));
    MK.stage = stage;
    view = KIT.crewScene ? KIT.crewScene(stage) : null;
    if (!view) stage.classList.add("flat");
    KIT.onLeave(() => { MK.hush(true); if (view) view.destroy(); view = null; MK.stage = null; MK.onChange = null; });
    MK.onChange = hud;
    MK.onLook = people;
    MK.onMeet = (id) => { B().offers = B().job ? B().offers : null; MK.save(); show(); hello(id); };
    MK.onReward = () => { people(); hud(); };
    show();
    if (MK.S().look === undefined) MK.closet(welcome); else welcome();
  }

  /* Draw whatever the company is doing now: picking a customer, ordering, pricing, or building */
  function show() {
    const g = B(), j = g.job;
    MK.hush(true);
    walking = false;
    svg.replaceChildren();
    flatPieces = null; spots = []; spotEls = []; helperBtn = null;
    f = view ? view.begin(j, g.street) : j ? A.fit(j.W, j.H, { x: 170, y: 176, w: 460, h: 300 }) : null;
    if (!view) flatScene(j);
    if (j) lot(j);
    people();
    hud();
    if (!j) pickPanel(); else if (j.phase === "order") orderPanel(); else if (j.phase === "price") pricePanel(); else buildPanel();
  }

  function flatScene(j) {
    svg.append(A.grass());
    /* The street of finished jobs, along the top */
    const list = B().street.slice(-STREET);
    list.forEach((kind, i) => {
      const x = 96 + (608 / STREET) * (i + 0.5), icon = kindIcon(kind);
      ["x", "y", "width", "height"].forEach((k, n) => icon.setAttribute(k, [x - 30, 56, 60, 60][n]));
      svg.append(s("rect", { x: x - 36, y: 50, width: 72, height: 72, rx: 14, fill: "#B4D488", stroke: "#7CB342", "stroke-width": 3 }), icon);
    });
    if (j) { svg.append(A.lot(f)); flatPieces = s("g"); svg.append(flatPieces); }
  }

  /* The lot: its measurements, and (while building) a spot for every piece */
  function lot(j) {
    const K = KINDS[j.kind], ft = (n) => n + " " + t("u_ft"), lbl = (i, y, dx, dy, text, o) => { const p = f.P(i, y); return A.label(p[0] + dx, p[1] + dy, text, Object.assign({ size: 19 }, o)); };
    if (j.cw) {
      /* The blueprint: the L is two rectangles, with a dashed line where they meet */
      const a = f.P(0, j.ch), b = f.P(j.W - j.cw, j.ch);
      svg.append(s("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: "blue-line" }),
        lbl((j.W - j.cw) / 2, 0, 0, -30, ft(j.W - j.cw)), lbl(0, j.ch / 2, -44, 0, ft(j.ch)),
        lbl(j.W / 2, j.H, 0, 26, ft(j.W)), lbl(j.W, (j.ch + j.H) / 2, 46, 0, ft(j.H - j.ch)),
        lbl(0, (j.ch + j.H) / 2, -44, 0, ft(j.H - j.ch)));
    } else svg.append(lbl(j.W / 2, j.H, 0, 28, ft(j.W)), lbl(j.W, j.H / 2, 50, 0, ft(j.H)));
    if (K.shape === "three") { const a = f.P(0, 0), b = f.P(j.W, 0); svg.append(s("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: "house-side" }), A.label((a[0] + b[0]) / 2, a[1] - 20, t("rail_house"), { size: 16, fill: "#F4E6CC" })); }
    if (j.phase !== "build") {
      /* Before building, the outline shows where the work will go */
      const pts = j.cw ? [[0, 0], [j.W - j.cw, 0], [j.W - j.cw, j.ch], [j.W, j.ch], [j.W, j.H], [0, j.H]] : [[0, 0], [j.W, 0], [j.W, j.H], [0, j.H]];
      svg.append(s("polygon", { class: "plan-line" + (K.shape === "fill" ? " fill" : ""), points: pts.map(([x, y]) => f.P(x, y).map((v) => v.toFixed(1)).join(",")).join(" ") }));
      return;
    }
    spots = spotsOf(j);
    const done = new Set(j.placed || []), holder = s("g", { class: "spots" });
    svg.append(holder);
    spots.forEach((sp) => {
      let g;
      if (sp.type === "edge") { const [x1, y1] = f.P(sp.a, sp.b), [x2, y2] = f.P(sp.c, sp.d); g = s("g", { class: "spot", "data-paint": "1" }, s("line", { x1, y1, x2, y2, class: "spot-guide" }), s("line", { x1, y1, x2, y2, class: "spot-hit" })); }
      else if (sp.type === "cell") g = s("polygon", { class: "cell spot-cell", "data-paint": "1", points: [[sp.i, sp.j], [sp.i + 1, sp.j], [sp.i + 1, sp.j + 1], [sp.i, sp.j + 1]].map(([x, y]) => f.P(x, y).map((v) => v.toFixed(1)).join(",")).join(" ") });
      else { const [cx, cy] = f.P(sp.x, sp.y, true); g = s("g", { class: "slot", "data-paint": "1" }, s("circle", { cx, cy, r: 22, class: "slot-hit" }), A.braceSpot(cx, cy, 14)); }
      g._place = () => place(sp.n);
      KIT.keyActivate(g, t("spot_" + sp.mat), g._place);
      g.addEventListener("click", g._place);
      holder.append(g);
      spotEls[sp.n] = g;
      if (done.has(sp.n)) { fill(sp); used(g); }
    });
    KIT.dragPaint(svg, (el) => el._place && el._place());
  }
  const used = (g) => { g.classList.add("used", "on"); g.removeAttribute("tabindex"); g.removeAttribute("data-paint"); g.style.pointerEvents = "none"; };
  /* Show one placed piece: in 3D the scene builds it, flat it is drawn here */
  function fill(sp) {
    if (view) return view.place(sp);
    let el;
    if (sp.type === "edge") {
      el = A.fencePiece(f, sp.a, sp.b, sp.c, sp.d);
      if (sp.piece !== "wood") { const col = sp.piece === "steel" ? ["#5E6A72", "#B8C2C8"] : ["#B98A5C", "#F4E6CC"]; el.querySelectorAll("line").forEach((ln, n) => ln.setAttribute("stroke", col[n])); el.querySelectorAll("circle").forEach((c) => c.setAttribute("fill", col[0])); }
    } else if (sp.type === "cell") {
      if (sp.piece === "tile") el = A.tile(f, sp.i, sp.j);
      else { const x = f.X(sp.i), y = f.Y(sp.j), u = f.u; el = s("g", { class: "tile" }, s("rect", { x: x + 2, y: y + 2, width: u - 4, height: u / 2 - 3, rx: 3, fill: "#DDB07A", stroke: "#9A6B43", "stroke-width": 1.5 }), s("rect", { x: x + 2, y: y + u / 2 + 1, width: u - 4, height: u / 2 - 3, rx: 3, fill: "#C99A6A", stroke: "#9A6B43", "stroke-width": 1.5 })); }
    } else el = A.brace(f, sp.x, sp.y, 12);
    flatPieces.append(el);
  }

  /* The player, the customer, and a career helper. In 3D they stand by the lot. Flat, they are faces. */
  function helperId() {
    const open = G.careers.filter((c) => store.s.careers[c.id] || KIT.demo);
    return (open.find((c) => MK.gifts(c.id) > 0) || open[0] || {}).id || null;
  }
  function people() {
    const j = B().job, hid = helperId(), gift = MK.allGifts() > 0;
    if (view) view.people({ player: playerEntry(), customer: j ? (custEntries[j.who] || (custEntries[j.who] = neighborEntry(j.who))) : null, helper: hid ? castEntry(CAST[hid]) : null, gift });
    if (helperBtn) helperBtn.remove();
    helperBtn = null;
    if (!hid) return;
    const sp = view ? view.spots() : { helper: [736, 300], helperTop: [736, 246] }, x = sp.helper[0], y = sp.helper[1];
    const many = G.careers.filter((c) => store.s.careers[c.id] || KIT.demo).length > 1;
    const open = () => { sfx.tap(); MK.hush(true); const after = () => { people(); hud(); }; if (many) MK.crew(after); else MK.lessonMenu(hid, after); };
    const g = s("g", { class: "helper" + (gift ? " gift" : "") });
    if (!view) { const face = G.careers.find((c) => c.id === hid).art(); ["x", "y", "width", "height"].forEach((k, n) => face.setAttribute(k, [x - 40, y - 40, 80, 80][n])); g.append(face); }
    g.append(s("rect", { class: "plot-hit", x: x - 34, y: y - 58, width: 68, height: 104, rx: 14 }));
    if (gift) {
      const words = t(MK.has(hid) ? "helper_gift_short" : "meet_tap"), w = words.length * 8.6 + 40, tx = Math.min(sp.helperTop[0] - w / 2, 796 - w), ty = sp.helperTop[1] - 30;
      g.append(s("g", { class: "gift-tag", "aria-hidden": "true" }, s("rect", { x: tx, y: ty, width: w, height: 28, rx: 14 }),
        s("rect", { x: tx + 8, y: ty + 9, width: 16, height: 13, rx: 2, fill: "#D93A3F", stroke: "#1F2A44", "stroke-width": 1.5 }), s("path", { d: `M${tx + 16} ${ty + 9} v13 M${tx + 16} ${ty + 9} c-7 -7 -9 2 0 0 c9 2 7 -7 0 0`, fill: "none", stroke: "#1F2A44", "stroke-width": 1.5 }),
        s("text", { x: tx + 30, y: ty + 19.5 }, words)));
    }
    g.addEventListener("click", open);
    KIT.keyActivate(g, t(gift ? "helper_gift" : "helper_talk", { name: t("c_" + hid) }), open);
    svg.append(g);
    helperBtn = g;
  }

  function hud() {
    if (!ui.hud || !ui.hud.isConnected) return;
    const m = MK.S();
    const btn = (cls, icon, label, fn, extra) => h("button", { type: "button", class: "hud-btn " + cls, onclick: () => { sfx.tap(); fn(); } }, h("span", { class: "hud-ico" }, icon), h("span", {}, label), extra || null);
    ui.hud.hidden = walking;
    /* While a job is open the lot fills the picture, so the buttons fold into one. Its number adds up the gifts and crates inside. */
    const busy = !!B().job, waiting = MK.allGifts() + (m.crates || 0);
    if (!busy) hudOpen = false;
    const more = busy ? btn("more", moreIcon(), t(hudOpen ? "hud_less" : "hud_more"), () => { hudOpen = !hudOpen; hud(); ui.hud.querySelector(".more").focus(); }, waiting && !hudOpen ? h("b", { class: "hud-n" }, waiting) : null) : null;
    if (more) more.setAttribute("aria-expanded", String(hudOpen));
    if (busy && !hudOpen) { ui.hud.replaceChildren(more); return; }
    ui.hud.replaceChildren(...[more,
      btn("shop", shopIcon(), t("crew_shop"), shop),
      btn("closet", hatIcon(), t("closet_title"), () => MK.closet(() => hud())),
      G.careers.some((c) => store.s.careers[c.id] || KIT.demo) ? btn("crewb", crewIcon(), t("careers_title"), () => MK.crew(() => { people(); hud(); }), MK.allGifts() ? h("b", { class: "hud-n" }, MK.allGifts()) : null) : null,
      m.crates ? btn("crate", KIT.crateIcon(), t("crate_open"), openCrate, h("b", { class: "hud-n" }, m.crates)) : null].filter(Boolean));
  }
  const head = (title, sub) => ui.head.replaceChildren(h("h2", {}, title), h("div", { class: "panel-meta" }, h("span", { class: "round-text" }, sub || t("jobs_done", { n: B().done })), h("span", { class: "happy-pill", title: t("happy_title") }, "★ " + t("happy_n", { n: B().happy }))));
  const loanLine = () => (MK.S().loan ? h("p", { class: "loan-line" }, t("loan_owed", { n: MK.S().loan })) : null);

  /* ---------- 1. Pick a customer ---------- */
  const what = (j) => t("want_" + j.kind, { w: j.W, h: j.H });
  function pickPanel() {
    head(t("pick_title"));
    ui.body.replaceChildren(h("p", { class: "pick-label" }, t("pick_intro")), ...offers().map((j, i) => h("button", { type: "button", class: "offer", onclick: () => { sfx.tap(); take(i); } },
      h("span", { class: "offer-pic" }, neighborFace(j.who)),
      h("span", { class: "offer-txt" }, h("b", {}, t("nb_" + j.who)), h("span", {}, what(j)), h("span", { class: "offer-pay" }, t("offer_pay"), " ", MK.price(j.max))),
      h("span", { class: "offer-ico" }, kindIcon(j.kind)))));
    ui.acts.replaceChildren(...[loanLine()].filter(Boolean));
  }
  function take(i) {
    const g = B(), j = g.offers[i];
    g.job = Object.assign({ phase: "order", order: {}, placed: [], trips: 0 }, j);
    Object.keys(need(j)).forEach((m) => { g.job.order[m] = 0; });
    MK.newLedger(); MK.save();
    show();
    if (MK.once("order")) MK.say(t("tut_order"));
    else if (KINDS[j.kind].from && MK.once("sheet_" + j.kind)) MK.say(t("tut_" + j.kind), { who: G.careers.find((c) => c.id === KINDS[j.kind].from).art, title: t("job_kind_" + j.kind) });
  }

  /* ---------- 2. Order the materials ---------- */
  function orderPanel() {
    const g = B(), j = g.job, nd = need(j), mats = Object.keys(nd), tape = MK.has("carpenter");
    head(t("order_title"), t("nb_" + j.who));
    const total = h("div", { class: "receipt" }), msg = h("p", { class: "farm-tip", role: "status" });
    const draw = () => {
      total.replaceChildren(...mats.map((m) => h("div", { class: "r-row" }, h("span", {}, t("mat_" + m) + " × " + j.order[m]), h("span", {}, String(j.order[m] * MAT[m])))),
        h("div", { class: "r-row total" }, h("span", {}, t("order_total")), MK.price(matCost(j.order))));
    };
    const rows = mats.map((m) => {
      const val = h("b", { class: "step-val" }, j.order[m]);
      const bump = (d) => h("button", { type: "button", class: "step-btn" + (Math.abs(d) > 1 ? " ten" : ""), "aria-label": t(d > 0 ? "order_more" : "order_less", { n: Math.abs(d), mat: t("mat_" + m) }),
        onclick: () => { sfx.tap(); j.order[m] = Math.max(0, Math.min(99, j.order[m] + d)); val.textContent = j.order[m]; msg.textContent = ""; MK.save(); draw(); } }, (d > 0 ? "+" : "−") + (Math.abs(d) > 1 ? Math.abs(d) : ""));
      return h("div", { class: "order-row" },
        h("div", { class: "order-name" }, h("span", { class: "order-ico" }, matIcon(m)), h("b", {}, t("mat_" + m)), h("span", { class: "order-each" }, MK.price(MAT[m]), " " + t("each")), g.stock[m] ? h("span", { class: "order-rack" }, t("rack_has", { n: g.stock[m] })) : null),
        h("div", { class: "order-step" }, bump(-10), bump(-1), val, bump(1), bump(10)));
    });
    const sheet = t("sheet_" + j.kind, { w: j.W, h: j.H });
    ui.body.replaceChildren(h("div", { class: "sheet with-speak" }, h("span", {}, h("b", {}, t("sheet_title") + " "), sheet), MK.speakBtn(() => sheet)), ...rows, total, msg);
    draw();
    const check = () => {
      sfx.tap();
      const bad = mats.find((m) => j.order[m] !== toBuy(j, m));
      msg.textContent = !bad ? t("tape_ok") : t(j.order[bad] < toBuy(j, bad) ? "tape_few" : "tape_many", { mat: t("mat_" + bad) }) + " " + t(bad === "brace" ? "tape_tip_brace" : "tape_tip_" + KINDS[j.kind].shape);
      KIT.announce(msg.textContent); MK.speakIf(msg.textContent);
    };
    ui.acts.replaceChildren(...[
      tape ? h("button", { type: "button", class: "btn tape-btn", onclick: check }, h("span", { class: "btn-ico" }, toolIcon.tape(!!MK.lessonDone("carpenter").path)), " " + t("tape_check")) : null,
      h("button", { type: "button", class: "btn primary big", onclick: () => {
        if (!mats.some((m) => j.order[m] + (g.stock[m] || 0) > 0)) { sfx.bad(); msg.textContent = t("order_none"); KIT.announce(msg.textContent); return; }
        sfx.tap(); j.phase = "price"; j.price = Math.ceil((matCost(j.order) + CREW_PAY) / 5) * 5; MK.save(); show();
        if (MK.once("price")) MK.say(t("tut_price"));
      } }, t("order_next")),
      h("button", { type: "button", class: "btn", onclick: () => { sfx.tap(); g.job = null; MK.save(); show(); } }, t("order_back"))].filter(Boolean));
  }

  /* ---------- 3. Set the price ---------- */
  function pricePanel() {
    const g = B(), j = g.job, cost = matCost(j.order) + CREW_PAY, fair = Math.ceil(cost * 1.3 / 5) * 5;
    head(t("price_title"), t("nb_" + j.who));
    const val = h("b", { class: "step-val price-val" }), rec = h("div", { class: "receipt" }), face = h("div", { class: "cust", role: "status" });
    const go = h("button", { type: "button", class: "btn primary big" }, t("price_go"), " ", MK.price(matCost(j.order)));
    const mood = () => (j.price > j.max ? "high" : j.price < cost ? "low" : j.price <= Math.min(fair, j.max) ? "great" : "ok");
    const draw = () => {
      const md = mood(), profit = j.price - cost;
      val.replaceChildren(KIT.coinIcon(), " " + j.price);
      rec.className = "receipt" + (profit < 0 ? " over" : "");
      rec.replaceChildren(
        h("div", { class: "r-row" }, h("span", {}, t("price_mats")), h("span", {}, "− " + matCost(j.order))),
        h("div", { class: "r-row" }, h("span", {}, t("price_crew")), h("span", {}, "− " + CREW_PAY)),
        h("div", { class: "r-row" }, h("span", {}, t("price_yours")), h("span", {}, "+ " + j.price)),
        h("div", { class: "r-row total" }, h("span", {}, t(profit < 0 ? "price_loss" : "price_profit")), h("span", {}, String(Math.abs(profit)))));
      face.className = "cust " + md;
      face.replaceChildren(h("span", { class: "cust-pic" }, neighborFace(j.who)), h("span", { class: "cust-say" }, h("b", {}, { great: "🙂 ", ok: "😐 ", low: "🤔 ", high: "🙁 " }[md]), t("mood_" + md, { name: t("nb_" + j.who) })));
      go.disabled = md === "high";
    };
    const bump = (d) => h("button", { type: "button", class: "step-btn" + (Math.abs(d) > 1 ? " ten" : ""), "aria-label": t(d > 0 ? "price_more" : "price_less", { n: Math.abs(d) }),
      onclick: () => { sfx.tap(); j.price = Math.max(5, Math.min(995, j.price + d)); MK.save(); draw(); KIT.announce(t("mood_" + mood(), { name: t("nb_" + j.who) })); } }, (d > 0 ? "+" : "−") + Math.abs(d));
    go.addEventListener("click", () => {
      const pay = matCost(j.order);
      if (!MK.spend(pay, "mats")) return broke(pay);
      j.exact = Object.keys(j.order).every((m) => j.order[m] === toBuy(j, m));   // before the order joins the rack
      Object.keys(j.order).forEach((m) => { g.stock[m] = (g.stock[m] || 0) + j.order[m]; });
      j.phase = "build"; j.mood = mood(); MK.save(); sfx.good(); show();
      if (MK.once("build")) MK.say(t("tut_build"));
    });
    ui.body.replaceChildren(h("p", { class: "sheet" }, t("price_intro")), h("div", { class: "order-step price-step" }, bump(-5), bump(-1), val, bump(1), bump(5)), rec, face);
    ui.acts.replaceChildren(...[loanLine(), go, h("button", { type: "button", class: "btn", onclick: () => { sfx.tap(); j.phase = "order"; MK.save(); show(); } }, t("price_back"))].filter(Boolean));
    draw();
  }
  /* Out of coins is never the end: the coach offers a materials loan, paid back when the customer pays */
  function broke(needs) {
    sfx.bad();
    const n = MK.loanFor(needs, LOAN);
    MK.say(t("broke", { n: needs, loan: n }), { more: [t("loan_take", { n }), () => { MK.loan(n); sfx.good(); MK.toast(t("loan_got", { n }), "good"); if (B().job && B().job.phase === "price") pricePanel(); else if (B().job) buildPanel(); }], button: t("mini_later") });
  }

  /* ---------- 4. Build ---------- */
  const left = (j) => spots.filter((sp) => !(j.placed || []).includes(sp.n));
  function buildPanel() {
    const g = B(), j = g.job, todo = left(j), mats = Object.keys(need(j));
    head(t("build_title"), t("nb_" + j.who));
    const saw = g.up.saw;
    ui.body.replaceChildren(
      h("p", { class: "sheet" }, t(saw ? "build_intro_saw" : "build_intro")),
      h("div", { class: "stock" }, ...mats.map((m) => h("div", { class: "stock-row" + (!g.stock[m] && todo.some((sp) => sp.mat === m) ? " out" : "") }, h("span", { class: "order-ico" }, matIcon(m)), h("b", {}, t("mat_" + m)), h("span", { class: "stock-n" }, t("stock_n", { n: g.stock[m] || 0 }))))),
      h("p", { class: "farm-tip", role: "status" }, todo.length ? t("build_left", { n: todo.length }) : t("build_done")));
    const short = mats.find((m) => !g.stock[m] && todo.some((sp) => sp.mat === m));
    ui.acts.replaceChildren(...[loanLine(),
      short ? h("button", { type: "button", class: "btn primary big", onclick: () => trip(short) }, t("trip_btn", { mat: t("mat_" + short) })) : null,
      !todo.length ? h("button", { type: "button", class: "btn primary big", onclick: walkThrough }, t("build_show")) : null].filter(Boolean));
  }
  function place(n) {
    const g = B(), j = g.job, sp = spots[n];
    if (!j || j.phase !== "build" || j.placed.includes(n)) return;
    MK.hush(true);
    if (!g.stock[sp.mat]) return trip(sp.mat);
    /* With the power saw, one tap builds the whole side or row */
    const group = g.up.saw ? left(j).filter((q) => q.line === sp.line && q.mat === sp.mat) : [sp];
    const built = group.slice(0, g.stock[sp.mat]);
    built.forEach((q) => { g.stock[q.mat]--; j.placed.push(q.n); used(spotEls[q.n]); });
    /* In 3D the builder walks over and builds, and the pieces appear then. Flat, they appear at once. */
    const after = () => { if (B().job === j && !left(j).length) { sfx.good(); if (view) view.cheer(); MK.toast(t("build_done"), "good"); } };
    if (view) view.build(built, after); else built.forEach(fill);
    (sp.type === "brace" ? sfx.zip : sp.mat === "wood" ? sfx.hammer : sfx.place)(); MK.save(); buildPanel();
    if (!view) after();
  }
  /* Ran out before the job was done: a trip back to the store costs coins */
  function trip(mat) {
    const g = B(), j = g.job, n = left(j).filter((sp) => sp.mat === mat).length, cost = n * MAT[mat];
    sfx.bad();
    MK.say(t("trip_ask", { mat: t("mat_" + mat), n, cost, trip: TRIP }), { button: t("mini_later"), more: [t("trip_go", { n: cost + TRIP }), () => {
      if (MK.S().coins < cost + TRIP) return broke(cost + TRIP);
      MK.spend(cost, "mats"); MK.spend(TRIP, "trip");
      g.stock[mat] = (g.stock[mat] || 0) + n; j.trips++; MK.save(); sfx.good(); buildPanel();
      MK.toast(t("trip_done", { n, mat: t("mat_" + mat) }), "good");
    }] });
  }

  /* ---------- 5. The walk-through, the pay, and the ledger ---------- */
  /* It fills the side panel, so the finished build stays in view (Chris, 2026-12-24) */
  function walkThrough() {
    const g = B(), j = g.job, K = KINDS[j.kind], extra = Object.keys(g.stock).reduce((a, m) => a + (g.stock[m] || 0), 0);
    /* Leftovers from an earlier job do not count against this order. A job saved before 2026-12-22 has no j.exact. */
    const exact = (j.exact === undefined ? !extra : j.exact) && !j.trips, pass = K.brace && !j.trips;
    MK.hush(true); sfx.win();
    if (view) view.cheer();
    const lines = [h("li", {}, t("walk_paid"), " ", MK.price(j.price))];
    if (exact) lines.push(h("li", { class: "good" }, t("walk_exact"), " ", MK.price(TIP)));
    if (j.trips) lines.push(h("li", {}, t(j.trips === 1 ? "walk_trip_1" : "walk_trips", { n: j.trips })));
    if (extra) lines.push(h("li", {}, t(g.up.rack ? "walk_extra_rack" : "walk_extra", { n: extra })));
    if (K.brace) lines.push(h("li", { class: pass ? "good" : "" }, t(pass ? "walk_pass" : "walk_pass_late"), pass ? [" ", MK.price(PASS_BONUS)] : null));
    if (j.mood === "great") lines.push(h("li", { class: "good" }, "★ " + t("walk_happy", { name: t("nb_" + j.who) })));
    if (j.mood === "low") lines.push(h("li", {}, t("walk_low")));
    const words = t("walk_say_" + j.kind);
    const next = h("button", { type: "button", class: "btn primary big", onclick: () => { sfx.tap(); next.disabled = true; getPaid(exact, pass); } }, t("walk_ledger"));
    walking = true; hud();
    head(t("walk_title"), t("nb_" + j.who));
    ui.body.replaceChildren(
      h("div", { class: "walk-say with-speak" }, h("span", { class: "cust-pic" }, neighborFace(j.who)), h("span", {}, words), MK.speakBtn(() => words)),
      h("ul", { class: "walk-list" }, lines));
    ui.acts.replaceChildren(next);
    ui.body.scrollTop = 0;
    setTimeout(() => next.focus({ preventScroll: true }), 50);
    KIT.announce(t("walk_title") + " " + words); MK.speakIf(words);
  }
  function getPaid(exact, pass) {
    const g = B(), j = g.job, was = level();
    MK.earn(j.price, "job");
    if (exact) MK.earn(TIP, "tip");
    if (pass) MK.earn(PASS_BONUS, "pass");
    MK.spend(Math.min(CREW_PAY, MK.S().coins), "crew");
    MK.repay(j.price);
    if (j.mood === "great") g.happy++;
    if (!g.up.rack) g.stock = {};
    g.street.push(j.kind); g.done++; g.job = null; g.offers = null;
    MK.save();
    MK.ledger({ title: t("led_title", { n: g.done }), bonus: GUESS_BONUS, next: t("next_job"), onClose: () => {
      show();
      if (level() > was) MK.say(t("level_up"));
      else if (MK.once("street")) MK.say(t("tut_street"));
    } });
  }

  /* ---------- Shop, crates, hello ---------- */
  function shop() {
    const g = B();
    MK.hush(true);
    MK.shop({ title: t("crew_shop"), intro: t("shop_intro"), onClose: () => { hud(); if (!g.job) show(); else if (g.job.phase === "build") buildPanel(); }, items: () => [
      { icon: itemIcon.saw,
        name: t("shop_saw"), desc: t("shop_saw_desc"), price: PRICE.saw, owned: !!g.up.saw, buy: () => { g.up.saw = 1; } },
      { icon: itemIcon.rack,
        name: t("shop_rack"), desc: t("shop_rack_desc"), price: PRICE.rack, owned: !!g.up.rack, buy: () => { g.up.rack = 1; } },
      { icon: itemIcon.truck,
        name: t("shop_truck"), desc: t("shop_truck_desc"), price: PRICE.truck, owned: !!g.up.truck, buy: () => { g.up.truck = 1; if (!g.job) g.offers = null; } }
    ] });
  }
  function openCrate() {
    const m = MK.S();
    if (!m.crates) return;
    m.crates--;
    const n = ri(5, 9);
    MK.earn(n, "crate"); MK.save(); hud();
    MK.reward(t("crate_title"), t("crate_coins", { n }), KIT.crateIcon());
  }
  function welcome() {
    people();
    if (MK.once("welcome")) return MK.say(t("tut_welcome"), { title: t("mini_title") });
    const fresh = G.careers.find((c) => MK.has(c.id) && !MK.S().seen["hello_" + c.id]);
    if (fresh) hello(fresh.id);
    else if (MK.S().crates && MK.once("crate")) MK.say(t("tut_supply"));
  }
  /* The first visit after meeting a career person: one screen that says what their part of the company is */
  function hello(id) {
    if (!MK.has(id) || !MK.once("hello_" + id)) return;
    MK.say(t("tut_tool_" + id), { who: G.careers.find((c) => c.id === id).art, title: t("mini_tool_" + M.tools[id]) });
  }

  /* ---------- "Try my job": a short task from each career person's day ----------
     Career facts in these words need the CTE reviewers' check before students see them. */
  /* The two lesson drawings are in art-bic.js */
  const board = (len, cut) => () => A.crewBoss.board(len, cut, t("tryc_pic", { len, cut }), t("u_ft"));
  const plan = (w, d) => () => A.crewBoss.plan(w, d, t("tryd_pic", { w, d }));
  const LESSONS = {
    carpenter() { const cut = 2, n = ri(3, 6), len = cut * n; return { steps: [
      { type: "count", ask: t("tryc_1", { len, cut }), answer: n, unit: t("u_pieces"), hint: t("tryc_1_hint", { cut }), why: t("tryc_1_why", { len, cut, n }), pic: board(len, cut) },
      { type: "order", ask: t("tryc_2"), items: [t("tryc_2a"), t("tryc_2b"), t("tryc_2c"), t("tryc_2d")], why: t("tryc_2_why") },
      { type: "pick", ask: t("tryc_3"), opts: [[t("tryc_3a"), true, t("tryc_3_why")], [t("tryc_3b"), false, t("tryc_3b_why")], [t("tryc_3c"), false, t("tryc_3c_why")]] }] }; },
    designer() { const w = ri(3, 6), d = ri(2, 4); return { steps: [
      { type: "count", ask: t("tryd_1", { w, d }), answer: w * d, unit: t("u_sqft"), hint: t("tryd_1_hint"), why: t("tryd_1_why", { w, d, a: w * d }), pic: plan(w, d) },
      { type: "order", ask: t("tryd_2"), items: [t("tryd_2a"), t("tryd_2b"), t("tryd_2c"), t("tryd_2d")], why: t("tryd_2_why") },
      { type: "pick", ask: t("tryd_3"), opts: [[t("tryd_3a"), true, t("tryd_3_why")], [t("tryd_3b"), false, t("tryd_3b_why")], [t("tryd_3c"), false, t("tryd_3b_why")]] }] }; },
    engineer() { const n = ri(2, 4), len = n * 4; return { steps: [
      { type: "order", ask: t("trye_1"), items: [t("trye_1a"), t("trye_1b"), t("trye_1c"), t("trye_1d")], why: t("trye_1_why") },
      { type: "count", ask: t("trye_2", { len }), answer: n, unit: t("u_braces"), hint: t("trye_2_hint"), why: t("trye_2_why", { len, n }) },
      { type: "pick", ask: t("trye_3"), opts: [[t("trye_3a"), true, t("trye_3_why")], [t("trye_3b"), false, t("trye_3b_why")], [t("trye_3c"), false, t("trye_3b_why")]] }] }; },
    welder() { const a = ri(2, 3), b = ri(4, 7); return { steps: [
      { type: "pick", ask: t("tryw_1"), opts: [[t("tryw_1a"), true, t("tryw_1_why")], [t("tryw_1b"), false, t("tryw_1b_why")], [t("tryw_1c"), false, t("tryw_1b_why")]] },
      { type: "order", ask: t("tryw_2"), items: [t("tryw_2a"), t("tryw_2b"), t("tryw_2c"), t("tryw_2d")], why: t("tryw_2_why") },
      { type: "count", ask: t("tryw_3", { a, b }), answer: a + b, unit: t("u_pieces"), hint: t("tryw_3_hint"), why: t("tryw_3_why", { a, b, n: a + b }) }] }; }
  };
  M.lessons = {};
  Object.keys(LESSONS).forEach((id) => {
    M.lessons[id] = { pack: id, packIcon: () => toolIcon[M.tools[id]](false),
      try: (done) => MK.steps(Object.assign({ who: G.careers.find((c) => c.id === id).art, title: t("try_title_" + id), intro: t("try_intro_" + id), job: t("try_job_" + id), done }, LESSONS[id]())) };
  });

  KIT.screens = Object.assign(KIT.screens || {}, { mini: screen });
  /* For the checks and the reference viewer */
  KIT.crew = { B, show: () => show(), need, spotsOf, makeJob, stats: () => (view ? view.stats() : null), is3d: () => !!view };
})();
