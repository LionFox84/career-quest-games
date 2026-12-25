/* Bot Delivery: Signal Squad's career mini game. The player runs a delivery robot in a small city: read the
   order, write arrow code, run it, fix it, and deliver. It grows out of Robot Run (js/job-robot.js).

   The city is a 3D clay scene (js/bot-scene.js), the one part of Signal Squad that is 3D (Chris, 2026-12-15).
   Without 3D, or with ?flat=1 in the address, the same city is drawn here as flat pixel art and plays the same.

   It is built on the shared mini game kit (../shared/mini.js and mini-more.js): coins, ledger, shop, loan, crates,
   career lessons, and the closet come from there. This file holds the delivery rules and the screen.

   Rules kept from docs/GAMEPLAY.md section 12: one delivery day is one sitting (three orders), nothing is timed, and
   the player cannot get stuck: a loan is always there for a charge. Battery, coins, and the cost of a step stay on
   screen. Every career adds a part:
     Software Developer   the Repeat block: "go right 4 times" is one block
     Game Designer        the city builder: make a level of your own and play it
     UX Designer          the customer screen: a customer says what was confusing, and you pick the fix
     Robotics Engineer    the bump sensor: a block that drives until a wall */
(function () {
  const { h, s, t, sfx, store, ri } = KIT, A = KIT.art, MK = KIT.mini, G = KIT.GAME, M = G.mini;
  const INK = "#1F2A44";
  const DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }, ARROW = { U: "↑", D: "↓", L: "←", R: "→" }, ORDER = ["U", "L", "R", "D"];
  const key = (x, y) => x + "," + y, same = (a, b) => a[0] === b[0] && a[1] === b[1];

  /* ---------- The numbers (thread defaults, to tune after a playtest) ---------- */
  const LOAN = 10, CHARGE = 2, DAY = 3, BASE = 2, SHORT = 1, PER = 10, TIP = 1, OWN_PAY = 3, GUESS = 2, MAXREP = 6, MAXBLOCKS = 16;
  const PRICE = { battery: 40, wheels: 50, rack: 45, pad: 25 };
  /* The city grows: a bigger map, more buildings, and longer routes */
  const CITY = [
    { W: 5, H: 4, walls: 3, min: 3, max: 5 },
    { W: 6, H: 4, walls: 5, min: 5, max: 7 },
    { W: 6, H: 5, walls: 7, min: 7, max: 10 },
    { W: 7, H: 5, walls: 9, min: 9, max: 13 }
  ];
  const SHOPS = 4, FIXES = 6;

  /* ---------- Saved state ---------- */
  function B() {
    const g = MK.S().game;
    if (!g.up) { g.up = {}; g.day = 1; g.n = 0; g.done = 0; g.happy = 0; g.fix = 0; g.order = null; g.saved = null; g.own = null; g.ownDay = 0; g.open = false; }
    return g;
  }
  const cap = () => (B().up.battery ? 30 : 20);
  const stepCost = () => (B().up.wheels ? 1 : 2);
  const range = () => Math.floor(cap() / stepCost());
  /* New city blocks open every three deliveries. The last two need more range: a bigger battery or faster wheels. */
  const level = () => Math.min(B().up.battery || B().up.wheels ? 3 : 1, Math.floor(B().done / 3));

  /* ---------- Maps and routes ---------- */
  function bfs(m, from, to) {
    const seen = { [key(...from)]: true }, q = [[from[0], from[1], []]];
    while (q.length) {
      const [x, y, path] = q.shift();
      if (x === to[0] && y === to[1]) return path;
      for (const d of ORDER) {
        const nx = x + DIRS[d][0], ny = y + DIRS[d][1], k = key(nx, ny);
        if (nx < 0 || ny < 0 || nx >= m.W || ny >= m.H || m.walls[k] || seen[k]) continue;
        seen[k] = true; q.push([nx, ny, path.concat(d)]);
      }
    }
    return null;
  }
  /* The shortest route from the shop to every house. With two houses, either one may come first. */
  function route(m) {
    if (!m.goals.length) return null;
    if (m.goals.length === 1) return bfs(m, m.start, m.goals[0]);
    const [a, b] = m.goals, ab = bfs(m, a, b), sa = bfs(m, m.start, a), sb = bfs(m, m.start, b);
    if (!ab || !sa || !sb) return null;
    const ba = bfs(m, b, a), one = sa.concat(ab), two = sb.concat(ba);
    return one.length <= two.length ? one : two;
  }
  const turns = (p) => p.reduce((n, d, i) => n + (i && d !== p[i - 1] ? 1 : 0), 0);
  const blocksFor = (p) => (MK.has("coder") ? turns(p) + 1 : p.length);     // the fewest blocks a plain route needs
  const copy = (m) => JSON.parse(JSON.stringify(m));

  function makeOrder() {
    const g = B(), c = CITY[level()], two = !!g.up.rack && Math.random() < 0.5, far = Math.min(c.max + (two ? 2 : 0), range() - 1);
    let best = null;
    for (let i = 0; i < 600; i++) {
      const cells = [];
      for (let y = 0; y < c.H; y++) for (let x = 0; x < c.W; x++) cells.push([x, y]);
      for (let k = cells.length - 1; k > 0; k--) { const j = ri(0, k); [cells[k], cells[j]] = [cells[j], cells[k]]; }
      const m = { W: c.W, H: c.H, walls: {}, start: cells[0], goals: two ? [cells[1], cells[2]] : [cells[1]], pads: g.up.pad ? [cells[3], cells[4]] : [cells[3]] };
      cells.slice(5, 5 + c.walls).forEach(([x, y]) => { m.walls[key(x, y)] = true; });
      const p = route(m);
      if (!p || p.length > far) continue;
      if (!best || Math.abs(p.length - c.min) < Math.abs(best.p.length - c.min)) best = { m, p };
      if (p.length >= c.min && turns(p) >= 1) { best = { m, p }; break; }
    }
    if (!best) { const m = { W: 5, H: 4, walls: {}, start: [0, 3], goals: [[3, 1]], pads: [[4, 3]] }; best = { m, p: route(m) }; }
    return { m: best.m, len: best.p.length, par: blocksFor(best.p), shop: ri(0, SHOPS - 1), prog: [], tries: 0, battery: cap(), pay: BASE + best.p.length };
  }

  /* Run a program without drawing it. Each frame is one step the bot takes. Ends: goal, crash, empty (no power), or short. */
  function simulate(o) {
    const m = o.m, cost = stepCost(), frames = [], got = {};
    let [x, y] = m.start, bat = o.battery;
    for (let i = 0; i < o.prog.length; i++) {
      const b = o.prog[i], d = DIRS[b.d];
      let n = b.n === "w" ? 99 : b.n;
      while (n-- > 0) {
        const nx = x + d[0], ny = y + d[1];
        if (nx < 0 || ny < 0 || nx >= m.W || ny >= m.H || m.walls[key(nx, ny)]) {
          if (b.n === "w") break;                                      // the bump sensor stops the bot in time
          frames.push({ i, bump: d });
          return { frames, end: "crash", at: i, bat };
        }
        if (bat < cost) return { frames, end: "empty", at: i, bat };
        bat -= cost; x = nx; y = ny;
        let ev = null;
        if (m.pads.some((p) => p[0] === x && p[1] === y)) { bat = cap(); ev = "pad"; }
        const gi = m.goals.findIndex((p) => p[0] === x && p[1] === y);
        if (gi >= 0 && !got[gi]) { got[gi] = true; ev = "drop"; }
        frames.push({ i, at: [x, y], bat, ev, gi });
        if (Object.keys(got).length === m.goals.length) return { frames, end: "goal", at: i, bat };
      }
    }
    return { frames, end: "short", at: o.prog.length - 1, bat };
  }

  /* ---------- Pictures: all flat, drawn in code ---------- */
  const ico = (...kids) => s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" }, ...kids);
  /* The bot, the city squares, and the tool pictures are in art-ss.js (A.botDel), so the reference viewer can show them */
  const { LOOKS, botArt, box, bolt, cellArt, toolIcon, shopIcon, itemIcon } = A.botDel;
  const myBot = (u) => botArt(u, MK.S().look || 0, MK.S().wear || {});
  const kindAt = (m, x, y) => (m.walls[key(x, y)] ? "wall" : same(m.start, [x, y]) ? "shop" : m.goals.some((p) => same(p, [x, y])) ? "house" : m.pads.some((p) => same(p, [x, y])) ? "pad" : "road");

  M.icons = toolIcon;
  const benchIcon = () => s("svg", { viewBox: "-50 -50 100 100", "aria-hidden": "true" }, myBot(86));
  const crewIcon = () => MK.crewIcon("#5C6BC0");

  /* ---------- The bot bench (the kit's closet): the bot's color and parts ---------- */
  M.closet = {
    looks: LOOKS,
    slots: [
      { id: "top", items: [{ id: "antenna" }, { id: "prop", from: "coder" }, { id: "crown", from: "gameart" }] },
      { id: "face", items: [{ id: "eyes" }, { id: "heart", from: "ux" }, { id: "visor", from: "robotics" }] }
    ],
    /* The bot bench shows the 3D bot (a picture taken by the city scene). The flat version shows the flat bot. */
    preview(i, wear) {
      const pic = scene && scene.botPicture ? scene.botPicture(i, wear) : null;
      if (pic) { pic.setAttribute("class", "closet-3d"); pic.setAttribute("aria-hidden", "true"); return pic; }
      return s("svg", { viewBox: "-50 -52 100 100", "aria-hidden": "true" }, s("rect", { x: -50, y: -52, width: 100, height: 100, rx: 16, fill: "#1B2440" }), botArt(84, i, wear));
    }
  };

  /* ---------- The screen ---------- */
  let svg = null, ui = {}, view = null, scene = null, helperBtn = null, sel = -1, running = false, timer = null, ed = null;
  /* The 3D people: the career helper is a cast character, and customers and passers-by are the ten neighbors */
  const CAST = { coder: "SS-CODER", gameart: "SS-GAMEART", ux: "SS-UX", robotics: "SS-ROBOTICS" };
  const castEntry = (id) => (window.CAST || []).find((c) => c.id === id) || null;
  /* The neighbor who is waiting for this order. The customer screen (UX Designer) shows the same neighbor after. */
  const customer = () => ((B().fix + 1) * 3) % MK.NEIGHBORS.length;
  const BOX = { x: 118, y: 92, w: 650, h: 430 };

  function screen(mount) {
    const stage = h("div", { class: "stage bot-stage" });
    svg = s("svg", { viewBox: "0 0 800 560", class: "stage-svg bot-svg", role: "group", "aria-label": t("bot_scene") });
    ui.hud = h("div", { class: "farm-hud" });
    stage.append(svg, ui.hud);
    ui.head = h("div", { class: "panel-head" });
    ui.body = h("div", { class: "bot-body" });
    ui.acts = h("div", { class: "farm-acts" });
    mount(h("section", { class: "job botgame" }, stage, h("aside", { class: "panel bot-panel" }, ui.head, ui.body, ui.acts)));
    MK.stage = stage;
    scene = KIT.botScene ? KIT.botScene(stage) : null;
    if (!scene) stage.classList.add("flat");
    document.addEventListener("keydown", keys);
    KIT.onLeave(() => { MK.hush(true); clearTimeout(timer); running = false; ed = null; document.removeEventListener("keydown", keys); if (scene) scene.destroy(); scene = null; view = null; MK.stage = null; MK.onChange = null; });
    MK.onChange = hud;
    MK.onLook = () => { show(); };
    MK.onMeet = (id) => { show(); hello(id); };
    MK.onReward = () => { show(); };
    catchUp();
    show();
    if (MK.S().look === undefined) MK.closet(welcome); else welcome();
  }

  /* The city in 3D. The scene draws everything. This lays see-through shapes over the squares for the city builder,
     so taps, the keyboard, and screen readers work as they do flat. */
  function draw3d(m, edit) {
    if (edit && view && view.edit && scene.same(m)) scene.cells(m);
    else {
      const o = B().order, hid = helperId(), c0 = customer(), N = MK.NEIGHBORS.length, nb = (n) => MK.neighborEntry(n % N);
      scene.begin(m, { look: MK.S().look || 0, wear: MK.S().wear || {}, shop: edit || !o || o.own ? 0 : o.shop, edit: !!edit,
        customers: [nb(c0), nb(c0 + 5)], walkers: [nb(c0 + 2), nb(c0 + 7)], helper: hid ? castEntry(CAST[hid]) : null, gift: MK.allGifts() > 0 });
    }
    const f = scene.grid();
    svg.replaceChildren();
    if (edit) {
      const g = s("g", {});
      for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) {
        const a = f.P(x, y), b = f.P(x + 1, y), c = f.P(x + 1, y + 1), d = f.P(x, y + 1), mx = (a[0] + b[0] + c[0] + d[0]) / 4, my = (a[1] + b[1] + c[1] + d[1]) / 4;
        const hit = s("polygon", { class: "cell-hit", points: [a, b, c, d].map((p) => (p[0] + (mx - p[0]) * 0.05).toFixed(1) + "," + (p[1] + (my - p[1]) * 0.05).toFixed(1)).join(" ") });
        hit.addEventListener("click", () => edit(x, y));
        KIT.keyActivate(hit, t("own_cell", { x: x + 1, y: y + 1, what: t("own_" + kindAt(m, x, y)) }), () => edit(x, y));
        g.append(hit);
      }
      svg.append(g);
    }
    view = { f, center: f.center, edit: !!edit, place: scene.place, bonk: scene.bonk, carry: scene.carry, drop: scene.drop, line: scene.line, charge: scene.charge, win: scene.win, reset: scene.reset };
    view.place(m.start, true); view.carry(edit ? 0 : m.goals.length);
  }

  /* Draw the city for one map. With "edit", every square can be tapped (the city builder). */
  function draw(m, edit) {
    if (scene) return draw3d(m, edit);
    const f = A.fit(m.W, m.H, BOX), g = s("g", {});
    svg.replaceChildren(A.techBg ? A.techBg() : s("rect", { width: 800, height: 560, fill: "#1B2440" }));
    g.append(s("rect", { x: f.X(0) - 10, y: f.Y(0) - 10, width: m.W * f.u + 20, height: m.H * f.u + 20, rx: 16, fill: "#0F1730", stroke: "#5C6BC0", "stroke-width": 4 }));
    const goals = {};
    for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) {
      const kind = kindAt(m, x, y), c = cellArt(kind, f.X(x), f.Y(y), f.u, x * 3 + y * 5);
      if (kind === "house") { c.setAttribute("class", "goal-house"); goals[m.goals.findIndex((p) => same(p, [x, y]))] = c; }
      g.append(c);
      if (edit) {
        const hit = s("rect", { class: "cell-hit", x: f.X(x) + 2, y: f.Y(y) + 2, width: f.u - 4, height: f.u - 4, rx: 10 });
        hit.addEventListener("click", () => edit(x, y));
        KIT.keyActivate(hit, t("own_cell", { x: x + 1, y: y + 1, what: t("own_" + kind) }), () => edit(x, y));
        g.append(hit);
      }
    }
    const center = (p) => [f.X(p[0]) + f.u / 2, f.Y(p[1]) + f.u / 2];
    const trail = s("polyline", { class: "bot-trail", fill: "none", points: center(m.start).join(",") });
    const load = s("g", { class: "bot-load" });
    const inner = s("g", { class: "bot-in" }, myBot(f.u * 0.62), load);
    const bot = s("g", { class: "bot-move" }, inner);
    g.append(trail, bot);
    svg.append(g);
    view = {
      f, center,
      place(p, instant) { bot.classList.toggle("instant", !!instant); bot.setAttribute("transform", `translate(${center(p).join(" ")})`); },
      bonk(v) { inner.style.setProperty("--bx", v[0] * 14 + "px"); inner.style.setProperty("--by", v[1] * 14 + "px"); inner.classList.remove("bonk"); void inner.getBBox(); inner.classList.add("bonk"); },
      carry(n) { load.replaceChildren(); for (let i = 0; i < n; i++) load.append(box(f.u * (0.2 - i * 0.16), -f.u * 0.3, f.u * 0.16)); },
      drop(i) { if (goals[i]) { goals[i].classList.add("got"); const [cx, cy] = center(m.goals[i]); g.insertBefore(box(cx - f.u * 0.24, cy + f.u * 0.2, f.u * 0.2), trail); } },
      line(p) { trail.setAttribute("points", trail.getAttribute("points") + " " + center(p).join(",")); },
      reset() { trail.setAttribute("points", center(m.start).join(",")); Object.keys(goals).forEach((i) => goals[i].classList.remove("got")); this.place(m.start, true); this.carry(m.goals.length); }
    };
    if (edit) bot.style.pointerEvents = "none";
    view.place(m.start, true); view.carry(edit ? 0 : m.goals.length);
  }

  function show() {
    const g = B();
    MK.hush(true); clearTimeout(timer); running = false;
    helperBtn = null;
    if (ed) { draw(ed.m, editCell); builderPanel(); }
    else {
      if (!g.order) { if (g.n === 0 && !g.open) { MK.newLedger(); g.open = true; } g.order = makeOrder(); sel = -1; MK.save(); }
      draw(g.order.m);
      codePanel();
    }
    helper();
    hud();
  }

  /* The career person stands in the corner. Tap them for their steps. */
  const helperId = () => {
    const open = G.careers.filter((c) => store.s.careers[c.id] || KIT.demo);
    return (open.find((c) => MK.gifts(c.id) > 0) || open[0] || {}).id || null;
  };
  function helper() {
    if (helperBtn) helperBtn.remove();
    helperBtn = null;
    const hid = helperId(), gift = MK.allGifts() > 0;
    if (!hid) return;
    const sp = scene && scene.spots(), x = sp ? sp.helper[0] : 56, y = sp ? sp.helper[1] : 478, many = G.careers.filter((c) => store.s.careers[c.id] || KIT.demo).length > 1;
    const open = () => { if (running) return; sfx.tap(); MK.hush(true); const after = () => show(); if (many) MK.crew(after); else MK.lessonMenu(hid, after); };
    const g = s("g", { class: "helper" + (gift ? " gift" : "") });
    if (sp) {
      /* In 3D the helper is a person standing in the park, so only the see-through tap target goes on top */
      const hw = Math.max(26, sp.size * 0.75), hh = Math.max(52, sp.size * 2.3);
      g.append(s("rect", { class: "plot-hit", x: x - hw, y: y - hh * 0.62, width: hw * 2, height: hh, rx: 14 }));
    } else {
      const face = G.careers.find((c) => c.id === hid).art();
      ["x", "y", "width", "height"].forEach((k, n) => face.setAttribute(k, [x - 40, y - 40, 80, 80][n]));
      g.append(face, s("rect", { class: "plot-hit", x: x - 44, y: y - 44, width: 88, height: 88, rx: 14 }));
    }
    if (gift) {
      const words = t(MK.has(hid) ? "helper_gift_short" : "meet_tap"), w = words.length * 8.6 + 40, tx = sp ? Math.max(6, sp.helperTop[0] - w / 2) : 8, ty = sp ? sp.helperTop[1] - 46 : y - 78;
      g.append(s("g", { class: "gift-tag", "aria-hidden": "true" }, s("rect", { x: tx, y: ty, width: w, height: 28, rx: 14 }),
        s("rect", { x: tx + 8, y: ty + 9, width: 16, height: 13, rx: 2, fill: "#D93A3F", stroke: INK, "stroke-width": 1.5 }), s("path", { d: `M${tx + 16} ${ty + 9} v13 M${tx + 16} ${ty + 9} c-7 -7 -9 2 0 0 c9 2 7 -7 0 0`, fill: "none", stroke: INK, "stroke-width": 1.5 }),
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
    const btn = (cls, icon, label, fn, extra) => h("button", { type: "button", class: "hud-btn " + cls, onclick: () => { if (running) return; sfx.tap(); fn(); } }, h("span", { class: "hud-ico" }, icon), h("span", {}, label), extra || null);
    ui.hud.replaceChildren(...[
      btn("shop", shopIcon(), t("bot_shop"), shop),
      btn("closet", benchIcon(), t("closet_title"), () => MK.closet(() => show())),
      G.careers.some((c) => store.s.careers[c.id] || KIT.demo) ? btn("crewb", crewIcon(), t("careers_title"), () => MK.crew(() => show()), MK.allGifts() ? h("b", { class: "hud-n" }, MK.allGifts()) : null) : null,
      MK.has("gameart") && !ed ? btn("own", toolIcon.builder(false), t("own_btn"), openBuilder) : null,
      m.crates ? btn("crate", KIT.crateIcon(), t("crate_open"), openCrate, h("b", { class: "hud-n" }, m.crates)) : null].filter(Boolean));
  }
  const head = (title, sub) => ui.head.replaceChildren(h("h2", {}, title), h("div", { class: "panel-meta" }, h("span", { class: "round-text" }, sub),
    MK.has("ux") ? h("span", { class: "happy-pill", title: t("happy_title") }, "★ " + t("happy_n", { n: B().happy })) : null));
  const loanLine = () => (MK.S().loan ? h("p", { class: "loan-line" }, t("loan_owed", { n: MK.S().loan })) : null);

  /* ---------- 1. Write the code ---------- */
  const blockWords = (b) => (b.n === "w" ? t("blk_wall", { dir: t("dir_" + b.d) }) : b.n > 1 ? t("blk_rep", { dir: t("dir_" + b.d), n: b.n }) : t("dir_" + b.d));
  /* The keyboard stays on the button that was used (data-k), and the newest block stays in view */
  function codePanel(mark) {
    KIT.keepFocus(ui.acts.parentNode, () => writePanel(mark));
    const at = ui.prog.querySelector(".cmd.sel, .cmd.bad") || ui.prog.lastElementChild;
    if (at && at.scrollIntoView) at.scrollIntoView({ block: "nearest" });
  }
  function writePanel(mark) {
    const g = B(), o = g.order, cost = stepCost(), full = cap();
    head(o.own ? t("own_play_title") : t("day_n", { n: g.day }), o.own ? t("own_play_sub") : t("order_n", { n: g.n + 1, of: DAY }));
    const words = o.own ? t("order_own") : t(o.m.goals.length > 1 ? "order_two" : "order_one", { shop: t("shop_" + o.shop) });
    const meter = h("div", { class: "bat" + (o.battery < cost ? " low" : "") },
      h("div", { class: "bat-top" }, h("b", {}, t("bat_line", { n: o.battery, cap: full })), h("span", {}, t("bat_step", { n: cost }))),
      h("div", { class: "bat-row" }, h("div", { class: "bat-bar", "aria-hidden": "true" }, h("i", { style: `width:${Math.round(100 * o.battery / full)}%` })),
        o.battery < full ? h("button", { type: "button", class: "btn bat-btn", onclick: charge }, t("charge_btn"), " ", MK.price(CHARGE)) : null));
    ui.meter = meter;
    const prog = h("div", { class: "prog", role: "list" });
    if (!o.prog.length) prog.append(h("span", { class: "prog-empty" }, t("prog_empty")));
    o.prog.forEach((b, i) => prog.append(h("button", { type: "button", role: "listitem", "data-k": "b" + i, class: "cmd" + (b.n !== 1 ? " wide" : "") + (i === sel ? " sel" : "") + (mark && mark.i === i ? " " + mark.cls : ""), "aria-pressed": String(i === sel),
      "aria-label": t("blk_n", { n: i + 1, what: blockWords(b) }), onclick: () => { if (running) return; sfx.tap(); sel = sel === i ? -1 : i; codePanel(); } },
      h("i", {}, i + 1), ARROW[b.d], b.n === "w" ? h("small", {}, "▮") : b.n > 1 ? h("small", {}, "×" + b.n) : null)));
    ui.prog = prog;
    const dir = (d) => h("button", { type: "button", class: "dir-btn", "data-k": "dir" + d, "aria-label": t("dir_" + d), onclick: () => add(d) }, ARROW[d]);
    const pad = h("div", { class: "dpad" }, dir("L"), dir("U"), dir("D"), dir("R"), h("button", { type: "button", class: "dir-btn del", "data-k": "del", "aria-label": t("blk_erase"), onclick: erase }, "⌫"));
    const extra = [];
    if (MK.has("coder")) extra.push(h("button", { type: "button", class: "btn blk-btn", "data-k": "less", onclick: () => rep(-1) }, t("rep_less")), h("button", { type: "button", class: "btn blk-btn", "data-k": "more", onclick: () => rep(1) }, t("rep_more")));
    if (MK.has("robotics")) extra.push(h("button", { type: "button", class: "btn blk-btn", "data-k": "wall", onclick: wall }, t("blk_wall_btn")));
    ui.body.replaceChildren(
      h("div", { class: "sheet with-speak" }, h("span", {}, words), MK.speakBtn(() => words)),
      meter,
      h("div", { class: "prog-box" }, h("div", { class: "prog-head" }, h("b", {}, t("prog_title")), h("span", { class: "prog-count" }, t("prog_count", { n: o.prog.length }))), prog));
    const runBtn = h("button", { type: "button", class: "btn primary big", "data-k": "run", disabled: !o.prog.length, onclick: run }, t("run_btn"));
    /* The code buttons sit with Run, below the part that scrolls, so a long order or program never hides them */
    ui.acts.replaceChildren(...[pad, extra.length ? h("div", { class: "blk-row" }, extra) : null, loanLine(), runBtn,
      o.own ? h("button", { type: "button", class: "btn", onclick: () => { if (running) return; sfx.tap(); g.order = g.saved; g.saved = null; MK.save(); show(); } }, t("own_back")) : null].filter(Boolean));
  }
  const target = () => { const o = B().order; return sel >= 0 && sel < o.prog.length ? sel : o.prog.length - 1; };
  function add(d) {
    const o = B().order;
    if (running || ed) return;
    if (o.prog.length >= MAXBLOCKS) { MK.toast(t("prog_full", { n: MAXBLOCKS })); return; }
    sfx.tap(); MK.hush(true);
    if (sel >= 0 && sel < o.prog.length) { o.prog.splice(sel + 1, 0, { d, n: 1 }); sel++; } else o.prog.push({ d, n: 1 });
    MK.save(); codePanel(); KIT.announce(t("blk_added", { what: t("dir_" + d), n: o.prog.length }));
  }
  function erase() {
    const o = B().order;
    if (running || ed || !o.prog.length) return;
    sfx.tap(); o.prog.splice(target(), 1); sel = -1; MK.save(); codePanel();
  }
  function rep(by) {
    const o = B().order, i = target();
    if (running || i < 0) return;
    const b = o.prog[i];
    sfx.tap(); b.n = Math.max(1, Math.min(MAXREP, (b.n === "w" ? 1 : b.n) + by)); MK.save(); codePanel(); KIT.announce(blockWords(b));
  }
  function wall() {
    const o = B().order, i = target();
    if (running || i < 0) return;
    const b = o.prog[i];
    sfx.tap(); b.n = b.n === "w" ? 1 : "w"; MK.save(); codePanel(); KIT.announce(blockWords(b));
  }
  /* Arrow keys write code, Backspace erases, and Enter runs it, as in Robot Run */
  function keys(e) {
    if (ed || running || document.querySelector(".modal") || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const d = { ArrowUp: "U", ArrowDown: "D", ArrowLeft: "L", ArrowRight: "R" }[e.key];
    if (d) { e.preventDefault(); add(d); }
    else if (e.key === "Backspace") { e.preventDefault(); erase(); }
    else if (e.key === "Enter" && e.target.tagName !== "BUTTON" && B().order && B().order.prog.length) { e.preventDefault(); run(); }
  }

  /* ---------- 2. Run it ---------- */
  function run() {
    const g = B(), o = g.order;
    if (running || !o.prog.length) return;
    if (o.battery < stepCost()) return noPower();
    MK.hush(true); sfx.tap();
    running = true; sel = -1;
    const res = simulate(o), cmds = () => [...ui.prog.querySelectorAll(".cmd")];
    codePanel(); view.reset();
    ui.acts.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    ui.meter.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    let n = 0, left = o.m.goals.length;
    const setMeter = (bat) => { ui.meter.querySelector("b").textContent = t("bat_line", { n: bat, cap: cap() }); ui.meter.querySelector("i").style.width = Math.round(100 * bat / cap()) + "%"; };
    const tick = () => {
      const fr = res.frames[n++];
      if (!fr) { timer = setTimeout(() => finish(res), 350); return; }
      cmds().forEach((c, i) => c.classList.toggle("now", i === fr.i));
      if (fr.bump) { view.bonk(fr.bump); sfx.bump(); }
      else {
        view.place(fr.at); view.line(fr.at); setMeter(fr.bat); sfx.step();
        if (fr.ev === "pad") { sfx.pop(); if (view.charge) view.charge(fr.at); }
        if (fr.ev === "drop") { left--; view.carry(left); view.drop(fr.gi); sfx.place(); }
      }
      timer = setTimeout(tick, 300);
    };
    timer = setTimeout(tick, 150);
  }
  function finish(res) {
    const g = B(), o = g.order;
    running = false;
    o.battery = res.bat;
    if (res.end === "goal") { MK.save(); return delivered(res); }
    o.tries++; MK.save();
    codePanel({ i: res.at, cls: "bad" });
    KIT.announce(t("run_" + res.end));
    if (res.end === "empty" || o.battery < stepCost()) noPower();
    else MK.say(t("run_" + res.end, { n: res.at + 1 }) + " " + t("run_again", { n: o.battery }));
    timer = setTimeout(() => { if (view && !running) view.reset(); }, 900);
  }
  function noPower() {
    MK.say(t("run_empty", { n: CHARGE }), { more: [t("charge_now"), charge] });
  }
  function charge() {
    const o = B().order;
    if (running || !o || o.battery >= cap()) return;
    if (!MK.spend(CHARGE, "charge")) {
      const n = MK.loanFor(CHARGE, LOAN);
      return MK.say(t("broke", { n: CHARGE, loan: n }), { more: [t("loan_take", { n }), () => { MK.loan(n); sfx.good(); MK.toast(t("loan_got", { n }), "good"); charge(); }] });
    }
    sfx.good(); o.battery = cap(); MK.save(); MK.hush(true); codePanel(); hud(); MK.toast(t("charge_done"), "good");
  }

  /* ---------- 3. Deliver and get paid ---------- */
  /* Put a paid order away: the next one is made by show() */
  function putAway() {
    const g = B(), o = g.order;
    if (o.own) { g.order = g.saved; g.saved = null; }
    else { g.n++; g.done++; g.order = null; }
  }
  /* The page was closed or refreshed after the pay but before Next. The order is done, so it cannot be delivered again.
     If it was the last one, the day is over, and the new day starts without the ledger. */
  function catchUp() {
    const g = B();
    if (g.order && g.order.paid) putAway();
    if (!g.order && g.n >= DAY) { g.day++; g.n = 0; g.open = false; }
  }
  function delivered(res) {
    const g = B(), o = g.order, blocks = o.prog.length, lines = [];
    sfx.win();
    if (view && view.win) view.win();
    let m;
    o.paid = true;       // saved together with the pay
    if (o.own) {
      const pay = g.ownDay !== g.day;
      if (pay) { MK.earn(OWN_PAY, "own"); g.ownDay = g.day; }
      lines.push(h("li", { class: "good" }, t("own_done")), pay ? h("li", {}, t("own_pay"), " ", MK.price(OWN_PAY)) : h("li", {}, t("own_pay_done")));
    } else {
      /* The coins add up like a receipt, from what the student had to what they have now, so the sum can be checked (Chris, 2026-12-24) */
      const short = blocks <= o.par, power = Math.floor(res.bat / PER), had = MK.S().coins;
      const row = (sign, words, n, cls) => lines.push(h("li", { class: "sum" + (cls ? " " + cls : "") }, h("span", {}, words), h("b", {}, sign ? sign + " " : null, MK.price(n))));
      MK.earn(o.pay, "delivery");
      if (short) MK.earn(SHORT, "short");
      if (power) MK.earn(power, "power");
      const back = MK.repay(o.pay);
      row("", t("del_had"), had);
      row("+", t("del_pay"), o.pay);
      if (short) row("+", t("del_short", { n: blocks }), SHORT);
      row("+", t("del_power", { n: res.bat, per: PER }), power);
      if (back) row("−", t("del_loan"), back);
      row("=", t("del_now"), MK.S().coins, "total");
      if (!short) lines.push(h("li", {}, t("del_long", { n: blocks, par: o.par })));
      if (!o.tries) lines.push(h("li", { class: "good" }, "★ " + t("del_first")));
    }
    MK.save(); hud();
    const words = t(o.own ? "del_say_own" : "del_say");
    m = KIT.modal(h("div", { class: "lesson walk" },
      h("div", { class: "lesson-head" }, h("span", { class: "lesson-pic" }, benchIcon()), h("div", {}, h("h2", {}, t("del_title")), h("p", { class: "with-speak" }, h("span", {}, words), MK.speakBtn(() => words)))),
      h("ul", { class: "walk-list" }, lines),
      h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn primary big", onclick: () => { m.close(); if (!o.own && MK.has("ux")) feedback(); else next(); } }, t("next")))), { cls: "mini-box", noEscape: true });
    KIT.announce(t("del_title") + " " + words); MK.speakIf(words);
  }
  /* The customer screen (UX Designer): a customer says what was confusing about the delivery app, and the player picks the fix */
  function feedback() {
    const g = B(), i = g.fix % FIXES;
    g.fix++; MK.save();
    const nb = (g.fix * 3) % MK.NEIGHBORS.length;      // the customer is one of the ten neighbors the mini games share
    MK.steps({ who: () => MK.neighborPic(nb), title: t("ux_title") + ": " + t("nb_" + nb), intro: t("ux_intro"), later: next,
      steps: [{ type: "pick", ask: t("ux_q_" + i), opts: [[t("ux_a_" + i), true, t("ux_why_" + i)], [t("ux_b_" + i), false, t("ux_no")], [t("ux_c_" + i), false, t("ux_no")]] }],
      job: t("ux_tip", { n: TIP }), done: () => { MK.earn(TIP, "tip"); g.happy++; MK.save(); next(); } });
  }
  function next() {
    const g = B(), o = g.order, was = level();
    sel = -1;
    putAway();
    MK.save();
    if (o.own) return show();
    const up = () => { if (level() > was) MK.say(t("level_up")); else if (level() === 1 && g.done >= 6 && !g.up.battery && !g.up.wheels && MK.once("range")) MK.say(t("tut_range")); };
    if (g.n < DAY) { show(); return up(); }
    MK.ledger({ title: t("led_title", { n: g.day }), bonus: GUESS, next: t("next_day"), onClose: () => { g.day++; g.n = 0; g.open = false; MK.save(); show(); up(); } });
  }

  /* ---------- The city builder (Game Designer) ---------- */
  const TOOLS = ["wall", "road", "shop", "house", "pad"];
  function openBuilder() {
    if (running) return;
    MK.hush(true);
    ed = { m: copy(B().own || { W: 6, H: 5, walls: {}, start: [0, 4], goals: [[5, 0]], pads: [] }), tool: "wall" };
    show();
    if (MK.once("builder")) MK.say(t("tut_builder"), { who: G.careers.find((c) => c.id === "gameart").art, title: t("mini_tool_builder") });
  }
  function editCell(x, y) {
    const m = ed.m, k = key(x, y), at = [x, y], isStart = same(m.start, at);
    const clear = () => { delete m.walls[k]; m.goals = m.goals.filter((p) => !same(p, at)); m.pads = m.pads.filter((p) => !same(p, at)); };
    const was = kindAt(m, x, y);
    MK.hush(true);
    if (isStart && ed.tool !== "shop") { MK.toast(t("own_shop_stays")); return; }
    sfx.tap();
    if (ed.tool === "road" || was === ed.tool) clear();
    else if (ed.tool === "wall") { clear(); m.walls[k] = true; }
    else if (ed.tool === "shop") { clear(); m.start = at; }
    else if (ed.tool === "house") { clear(); if (m.goals.length >= 2) m.goals.shift(); m.goals.push(at); }
    else if (ed.tool === "pad") { clear(); if (m.pads.length >= 2) m.pads.shift(); m.pads.push(at); }
    draw(m, editCell); helper();
    KIT.announce(t("own_cell", { x: x + 1, y: y + 1, what: t("own_" + kindAt(m, x, y)) }));
  }
  function toolPic(k) { const v = s("svg", { viewBox: "0 0 44 44", "aria-hidden": "true" }); v.append(cellArt(k, 0, 0, 44, 1)); return v; }
  function builderPanel() {
    head(t("own_title"), t("own_sub"));
    const row = h("div", { class: "tool-row", role: "group", "aria-label": t("own_tools") }, TOOLS.map((k) => h("button", { type: "button", class: "tool-btn", "aria-pressed": String(ed.tool === k),
      onclick: () => { sfx.tap(); ed.tool = k; builderPanel(); } }, toolPic(k), h("span", {}, t("own_" + k)))));
    const words = t("own_intro");
    ui.body.replaceChildren(h("div", { class: "sheet with-speak" }, h("span", {}, words), MK.speakBtn(() => words)), row, h("p", { class: "own-note" }, t("own_note")));
    ui.acts.replaceChildren(
      h("button", { type: "button", class: "btn primary big", onclick: playOwn }, t("own_play")),
      h("button", { type: "button", class: "btn", onclick: () => { sfx.tap(); B().own = copy(ed.m); MK.save(); ed = null; show(); } }, t("own_back")));
  }
  function playOwn() {
    const g = B(), m = ed.m;
    if (!m.goals.length) return MK.say(t("own_nohouse"));
    const p = route(m);
    if (!p) return MK.say(t("own_nopath"));
    if (p.length > range()) return MK.say(t("own_far", { n: p.length * stepCost(), cap: cap() }));
    sfx.good();
    g.own = copy(m);
    if (!g.order || !g.order.own) g.saved = g.order;
    g.order = { m: copy(m), len: p.length, par: blocksFor(p), shop: 0, prog: [], tries: 0, battery: cap(), pay: 0, own: true };
    ed = null; sel = -1; MK.save(); show();
  }

  /* ---------- Shop, crates, hello ---------- */
  function shop() {
    const g = B();
    MK.hush(true);
    MK.shop({ title: t("bot_shop"), intro: t("shop_intro"), onClose: () => { if (g.order && !ed) { g.order.battery = Math.min(cap(), g.order.battery); codePanel(); } hud(); }, items: () => [
      { icon: itemIcon.battery,
        name: t("shop_battery"), desc: t("shop_battery_desc"), price: PRICE.battery, owned: !!g.up.battery, buy: () => { g.up.battery = 1; if (g.order) g.order.battery = cap(); } },
      { icon: itemIcon.wheels,
        name: t("shop_wheels"), desc: t("shop_wheels_desc"), price: PRICE.wheels, owned: !!g.up.wheels, buy: () => { g.up.wheels = 1; } },
      { icon: itemIcon.rack,
        name: t("shop_rack"), desc: t("shop_rack_desc"), price: PRICE.rack, owned: !!g.up.rack, buy: () => { g.up.rack = 1; } },
      { icon: itemIcon.pad,
        name: t("shop_pad"), desc: t("shop_pad_desc"), price: PRICE.pad, owned: !!g.up.pad, buy: () => { g.up.pad = 1; } }
    ] });
  }
  function openCrate() {
    const m = MK.S();
    if (!m.crates) return;
    m.crates--;
    const n = ri(4, 7);
    MK.earn(n, "crate"); MK.save(); hud();
    MK.reward(t("crate_title"), t("crate_coins", { n }), KIT.crateIcon());
  }
  function welcome() {
    if (MK.once("welcome")) return MK.say(t("tut_welcome"), { title: t("mini_title") });
    const fresh = G.careers.find((c) => MK.has(c.id) && !MK.S().seen["hello_" + c.id]);
    if (fresh) hello(fresh.id);
    else if (MK.S().crates && MK.once("crate")) MK.say(t("tut_supply"));
  }
  /* The first visit after meeting a career person: one screen that says what their part of the game is */
  function hello(id) {
    if (!MK.has(id) || !MK.once("hello_" + id)) return;
    MK.say(t("tut_tool_" + id), { who: G.careers.find((c) => c.id === id).art, title: t("mini_tool_" + M.tools[id]) });
  }

  /* ---------- "Try my job": a short task from each career person's day ----------
     Career facts in these words need the CTE reviewers' check before students see them. */
  const LESSONS = {
    coder() { const a = ri(2, 5), b = ri(2, 4); return { steps: [
      { type: "order", ask: t("tryc_1"), items: [t("tryc_1a"), t("tryc_1b"), t("tryc_1c"), t("tryc_1d")], why: t("tryc_1_why") },
      { type: "count", ask: t("tryc_2", { a, b }), answer: a + b, unit: t("u_steps"), hint: t("tryc_2_hint"), why: t("tryc_2_why", { a, b, n: a + b }) },
      { type: "pick", ask: t("tryc_3"), opts: [[t("tryc_3a"), true, t("tryc_3_why")], [t("tryc_3b"), false, t("tryc_3b_why")], [t("tryc_3c"), false, t("tryc_3b_why")]] }] }; },
    gameart() { const w = ri(4, 7), d = ri(3, 5); return { steps: [
      { type: "pick", ask: t("tryg_1"), opts: [[t("tryg_1a"), true, t("tryg_1_why")], [t("tryg_1b"), false, t("tryg_1b_why")], [t("tryg_1c"), false, t("tryg_1b_why")]] },
      { type: "order", ask: t("tryg_2"), items: [t("tryg_2a"), t("tryg_2b"), t("tryg_2c"), t("tryg_2d")], why: t("tryg_2_why") },
      { type: "count", ask: t("tryg_3", { w, d }), answer: w * d, unit: t("u_squares"), hint: t("tryg_3_hint"), why: t("tryg_3_why", { w, d, n: w * d }) }] }; },
    ux() { const n = ri(6, 10), k = ri(2, 4); return { steps: [
      { type: "pick", ask: t("tryu_1"), opts: [[t("tryu_1a"), true, t("tryu_1_why")], [t("tryu_1b"), false, t("tryu_1b_why")], [t("tryu_1c"), false, t("tryu_1b_why")]] },
      { type: "order", ask: t("tryu_2"), items: [t("tryu_2a"), t("tryu_2b"), t("tryu_2c"), t("tryu_2d")], why: t("tryu_2_why") },
      { type: "count", ask: t("tryu_3", { n, k }), answer: n - k, unit: t("u_people"), hint: t("tryu_3_hint"), why: t("tryu_3_why", { n, k, left: n - k }) }] }; },
    robotics() { const n = ri(3, 6), e = ri(2, 5); return { steps: [
      { type: "order", ask: t("tryr_1"), items: [t("tryr_1a"), t("tryr_1b"), t("tryr_1c"), t("tryr_1d")], why: t("tryr_1_why") },
      { type: "count", ask: t("tryr_2", { n, e }), answer: n * e, unit: t("u_power"), hint: t("tryr_2_hint"), why: t("tryr_2_why", { n, e, p: n * e }) },
      { type: "pick", ask: t("tryr_3"), opts: [[t("tryr_3a"), true, t("tryr_3_why")], [t("tryr_3b"), false, t("tryr_3b_why")], [t("tryr_3c"), false, t("tryr_3b_why")]] }] }; }
  };
  M.lessons = {};
  Object.keys(LESSONS).forEach((id) => {
    M.lessons[id] = { pack: id, packIcon: () => toolIcon[M.tools[id]](false),
      try: (done) => MK.steps(Object.assign({ who: G.careers.find((c) => c.id === id).art, title: t("try_title_" + id), intro: t("try_intro_" + id), job: t("try_job_" + id), done }, LESSONS[id]())) };
  });

  KIT.screens = Object.assign(KIT.screens || {}, { mini: screen });
  /* For the checks and the reference viewer */
  KIT.botGame = { B, show: () => show(), simulate, route, makeOrder, level, cap, stepCost, stats: () => (scene ? scene.stats() : null), is3d: () => !!scene, scene: () => scene };
})();
