/* My Food Truck: Order Up!'s career mini game. The player runs a food truck one day at a time: pick a spot, choose the menu,
   serve the rush, and see what the day earned.

   It is built on the shared mini game kit (../shared/mini.js and mini-more.js): coins, ledger, shop, loan, crates, career
   lessons, and the closet come from there. The rush is the same one the shifts play (js/rush.js), without a question on each
   order. This file holds the business's own rules and its screens. The truck outside is js/truck-yard.js.

   Rules kept from docs/GAMEPLAY.md section 12: one day is one sitting, nothing is timed, and the business cannot fail: one
   spot is always free, and a loan is there for the others. The numbers a choice depends on stay on screen. A day is paid
   once: the trip is marked as finished before the coins go in. Every career adds a part:
     Small Business Owner    the menu board: new dishes, and choosing what to sell
     Marketing Specialist    a bright sign: one more customer in each group
     Event Planner           party bookings, which pay a set amount on top
     Bookkeeper              the sales chart: what each dish has earned */
(function () {
  const { h, s, t, sfx, store, ri } = KIT, A = KIT.art, Y = A.ouYard, MK = KIT.mini, G = KIT.GAME, M = G.mini, KI = KIT.kitchen;

  /* ---------- The business's numbers (thread defaults, to tune after a playtest) ---------- */
  const SELL = { smoothie: 2, taco: 3, quesadilla: 4, burger: 5, pizza: 6 };       // coins for one plate
  const SUPPLY = 1, FAN = 1, GUESS_BONUS = 3, LOAN = 10, PARTY = [10, 16];         // supplies for a plate, the crowd favorite's extra, and what a party adds
  const PRICE = { burger: 40, pizza: 60, burner: 50, grill: 80, lights: 25, paint: 20 };
  const START = ["quesadilla", "taco", "smoothie"];
  /* Each spot's fee and the customers in its two groups */
  const SPOTS = { market: { fee: [0, 0], line: [2, 3] }, ballpark: { fee: [3, 5], line: [3, 3] }, fair: { fee: [6, 9], line: [3, 4] } };
  const CAST = { owner: "OU-OWNER", marketing: "OU-MARKETING", planner: "OU-PLANNER", bookkeeper: "OU-BOOKKEEPER" };
  const pick = (a) => a[ri(0, a.length - 1)], shuffle = KIT.ouShuffle;

  /* ---------- The truck's name ----------
     Students choose the words, because typing could let in a real name or an unkind word. Each word and each pair was checked
     for a second meaning in English and in Spanish as it is spoken in Mexico and Central America (Chris, 2026-12-26). Check a new
     word with every partner in both languages: "chile," "cuchara," and "spoon" were left out for theirs. */
  const NAME = { a: ["golden", "happy", "rolling", "sunny", "turbo"], b: ["taco", "whisk", "skillet", "pepper", "kitchen"], s: ["stars", "hearts", "flowers", "none"] };
  const firstWord = (n) => t("tn_a_" + n.a + (n.b === "kitchen" ? "_f" : ""));      // Spanish: "La Cocina Dorada," but "El Taco Dorado"
  const truckName = (n) => t("tn_full", { a: firstWord(n), b: t("tn_b_" + n.b) });

  /* ---------- The player's look and the closet ---------- */
  M.closet = {
    looks: MK.LOOKS,
    slots: [
      { id: "hat", items: [{ id: "cap" }, { id: "nohat" }, { id: "sunhat" }, { id: "headset", from: "planner" }, { id: "glasses", from: "bookkeeper" }] },
      { id: "outfit", items: [{ id: "apron" }, { id: "goldcard", from: "owner" }, { id: "coral", from: "marketing" }, { id: "violet", from: "planner" }, { id: "greencard", from: "bookkeeper" }] }
    ],
    preview(i, wear, small) {
      const pic = view && view.portrait ? view.portrait(entryFor(i, wear), small) : null;
      if (pic) { pic.setAttribute("class", "closet-3d"); pic.setAttribute("aria-hidden", "true"); return pic; }
      return flatFace(i, wear);
    }
  };
  const flatFace = (i, wear) => MK.lookFace(i, Object.assign({}, { goldcard: { shirt: "#EDB84A" }, coral: { shirt: "#D9604F" }, violet: { shirt: "#8E6FC0" }, greencard: { shirt: "#5FA052" } }[(wear || {}).outfit] || {}));
  const entryFor = (look, wear) => MK.lookEntry(look, Y.wear(wear));
  const playerEntry = () => entryFor(MK.S().look, MK.S().wear);
  const castEntry = (id) => (window.CAST || []).find((c) => c.id === id) || null;
  M.icons = Y.toolIcon;

  /* ---------- Saved state ---------- */
  function truck() {
    const g = MK.S().game;
    if (!g.known) { g.known = START.slice(); g.menu = START.slice(); g.up = {}; g.paint = "teal"; g.paints = { teal: 1 }; g.days = 0; g.sold = {}; g.offers = null; g.trip = null; g.best = 0; }
    return g;
  }
  const B = truck;
  const paint = () => Y.PAINT[B().paint] || Y.PAINT.teal;
  /* The kinds of station a menu needs, one of each, and the second grill when something on the menu is grilled */
  const stationsOf = (menu) => { const k = KI.stationsFor(menu).filter((x, i, a) => a.indexOf(x) === i); return B().up.grill && k.includes("grill") ? ["grill"].concat(k) : k; };
  const cook = (f) => KI.FOODS[f].cook - (B().up.burner && f === "taco" ? 1 : 0);

  function offers() {
    const g = B();
    if (!g.offers) {
      const sign = MK.has("marketing") ? 1 : 0, likes = shuffle(g.known);
      g.offers = Object.keys(SPOTS).map((at, i) => { const q = SPOTS[at]; return { at, fee: ri(q.fee[0], q.fee[1]), line: q.line.map((n) => Math.min(4, n + sign)), like: likes[i % likes.length] }; });
      /* The party takes the place of nothing: it is a fourth choice, with a menu the host picked */
      if (MK.has("planner")) { const menu = shuffle(g.known).slice(0, 3); g.offers.push({ at: pick(Object.keys(SPOTS)), party: true, who: ri(0, MK.NEIGHBORS.length - 1), fee: 0, pay: ri(PARTY[0], PARTY[1]), line: [4, 4], menu, like: menu[0] }); }
      MK.save();
    }
    return g.offers;
  }

  /* ---------- The yard: the truck, the player, and what to do next ---------- */
  let view = null, svg = null, ui = {}, helperBtn = null;
  function screen(mount) {
    const stage = h("div", { class: "stage crew-stage yard-stage" });
    svg = s("svg", { viewBox: "0 0 800 560", class: "stage-svg crew-svg", role: "group", "aria-label": t("tr_scene") });
    ui = { hud: h("div", { class: "farm-hud" }), head: h("div", { class: "panel-head" }), body: h("div", { class: "crew-body" }), acts: h("div", { class: "farm-acts" }) };
    stage.append(svg, ui.hud);
    mount(h("section", { class: "job crew yard" }, stage, h("aside", { class: "panel crew-panel" }, ui.head, ui.body, ui.acts)));
    MK.stage = stage;
    view = KIT.yardScene ? KIT.yardScene(stage) : null;
    if (!view) stage.classList.add("flat");
    KIT.onLeave(() => { MK.hush(true); if (view) view.destroy(); view = null; MK.stage = null; MK.onChange = null; });
    MK.onChange = hud;
    MK.onLook = people;
    MK.onMeet = (id) => { if (!B().trip) B().offers = null; MK.save(); show(); hello(id); };
    MK.onReward = () => { people(); hud(); };
    show();
    if (MK.S().look === undefined) MK.closet(welcome); else if (!payday()) welcome();
  }
  function show(driving) {
    MK.hush(true);
    svg.replaceChildren(); helperBtn = null;
    if (driving && view) view.drive(looks(), () => { outside(); people(); }); else { outside(); people(); }
    hud();
    const g = B();
    if (g.trip) readyPanel(); else spotPanel();
  }
  /* The truck, with everything that has been bought for it */
  const looks = () => { const g = B(); return { paint: paint(), look: MK.S().look, lights: !!g.up.lights, sign: MK.has("marketing"), grill: !!g.up.grill, party: !!(g.trip && g.trip.party), foods: [0, 0, 1, 1, 2, 2].map((i) => ((g.trip && g.trip.menu) || g.menu)[i] || "taco"), place: g.trip ? g.trip.at : null, name: { words: g.name ? truckName(g.name) : t("tn_title"), blank: !g.name, stickers: g.name ? g.name.s : "none" } }; };
  function outside() {
    const g = B(), o = looks();
    if (view) view.build(o);
    else { const pic = A.ouTruckIcon(o.paint); ["x", "y", "width", "height"].forEach((k, i) => pic.setAttribute(k, [190, 90, 420, 420][i])); svg.append(s("rect", { width: 800, height: 560, fill: "#CBE6F2" }), s("rect", { y: 380, width: 800, height: 180, fill: "#A5D46A" }), pic); }
    /* More than one color: choosing the truck changes it */
    const mine = Object.keys(Y.PAINT).filter((k) => g.paints[k]);
    if (mine.length > 1) {
    const [x, y, w, hh] = view ? view.spots().truck : [200, 150, 400, 280], go = () => { g.paint = mine[(mine.indexOf(g.paint) + 1) % mine.length]; MK.save(); sfx.place(); show(); const el = svg.querySelector(".truck-hit"); if (el) el.focus({ preventScroll: true }); MK.toast(t("tr_painted", { color: t("paint_" + g.paint) }), "good"); };
    const hit = s("rect", { class: "plot-hit truck-hit", x, y, width: w, height: hh, rx: 18 }); hit.addEventListener("click", go); KIT.keyActivate(hit, t("tr_repaint"), go);
    svg.append(hit);
    }
    /* The board on the truck's side: choose it to name the truck, or to change the name */
    const [nx, ny, nw, nh] = view ? view.spots().name : [214, 306, 250, 64], label = g.name ? t("tn_change", { name: o.name.words }) : t("tn_title"), tag = s("g", { class: "name-hit" });
    if (!view) tag.append(s("rect", { x: nx, y: ny, width: nw, height: nh, rx: 12, fill: "#FBF4E6", stroke: o.paint[1], "stroke-width": 4, "stroke-dasharray": g.name ? null : "10 7" }), s("text", { x: nx + nw / 2, y: ny + nh / 2 + 8, "text-anchor": "middle", "font-size": 23, "font-weight": 900, fill: o.paint[1] }, o.name.words));
    tag.append(s("rect", { class: "plot-hit", x: nx, y: ny, width: nw, height: nh, rx: 14 }), s("g", { class: "name-pen", "aria-hidden": "true", transform: `translate(${nx + nw - 6} ${ny + 6})` }, s("circle", { r: 15 }), s("path", { d: "M-6 6 L-5 1 L3 -7 L7 -3 L-1 5 Z" })));
    const naming = () => { sfx.tap(); namer(); };
    tag.addEventListener("click", naming); KIT.keyActivate(tag, label, naming); svg.append(tag);
  }
  function namer() {
    const g = B(), n = Object.assign({ a: "golden", b: "taco", s: "stars" }, g.name), mark = { stars: "★", hearts: "♥", flowers: "✿", none: "" }, es = KIT.lang() === "es";
    MK.hush(true);
    const shown = h("p", { class: "tn-shown", role: "status", style: `--paint: ${paint()[1]}` }), rows = h("div", { class: "tn-rows" });
    const draw = (at) => {
      const m = h("span", { class: "tn-mark", "aria-hidden": "true" }, mark[n.s]);
      shown.replaceChildren(m, h("b", {}, truckName(n)), m.cloneNode(true));
      const row = (k, title) => h("div", { class: "tn-row", role: "group", "aria-label": t(title) }, h("b", {}, t(title)), h("div", { class: "tn-opts" }, NAME[k].map((id) => h("button", { type: "button", class: "tn-opt", dataset: { at: k + id }, "aria-pressed": String(n[k] === id), onclick: () => { n[k] = id; sfx.tap(); draw(k + id); } },
        k === "s" && mark[id] ? h("span", { "aria-hidden": "true" }, mark[id] + " ") : null, k === "a" ? firstWord({ a: id, b: n.b }) : k === "b" ? t("tn_b_" + id).replace(/^(El|La) /, "") : t("tn_s_" + id)))));
      /* The describing word comes second in Spanish */
      rows.replaceChildren(...(es ? [row("b", "tn_first"), row("a", "tn_second")] : [row("a", "tn_first"), row("b", "tn_second")]), row("s", "tn_stickers"));
      if (at) { const el = rows.querySelector(`[data-at="${at}"]`); if (el) el.focus({ preventScroll: true }); }
    };
    draw();
    const m = KIT.modal(h("div", { class: "shop namer" }, h("h2", {}, t("tn_title")), shown, rows, h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn primary big", onclick: () => {
      g.name = Object.assign({}, n); MK.save(); m.close(); sfx.good(); svg.replaceChildren(); helperBtn = null; outside(); people(); if (view) view.cheer();
      MK.toast(t("tn_done", { name: truckName(n) }), "good"); const el = svg.querySelector(".name-hit"); if (el) el.focus({ preventScroll: true });
    } }, t("tn_go")))), { cls: "mini-box" });
  }

  /* The player, and a career person who has something to show */
  function helperId() {
    const open = G.careers.filter((c) => store.s.careers[c.id] || KIT.demo);
    return (open.find((c) => MK.gifts(c.id) > 0) || open[0] || {}).id || null;
  }
  function people() {
    const hid = helperId(), gift = MK.allGifts() > 0;
    if (view) view.people({ player: playerEntry(), helper: hid ? castEntry(CAST[hid]) : null, gift });
    if (helperBtn) helperBtn.remove();
    helperBtn = null;
    if (!hid) return;
    const sp = view ? view.spots() : { helper: [720, 400], helperTop: [720, 344] }, [x, y] = sp.helper;
    const many = G.careers.filter((c) => store.s.careers[c.id] || KIT.demo).length > 1;
    const open = () => { sfx.tap(); MK.hush(true); const after = () => { people(); hud(); }; if (many) MK.crew(after); else MK.lessonMenu(hid, after); };
    const g = s("g", { class: "helper" + (gift ? " gift" : "") });
    if (!view) { const face = G.careers.find((c) => c.id === hid).art(); ["x", "y", "width", "height"].forEach((k, n) => face.setAttribute(k, [x - 50, y - 50, 100, 100][n])); const me = flatFace(MK.S().look, MK.S().wear); ["x", "y", "width", "height"].forEach((k, n) => me.setAttribute(k, [70, 350, 100, 100][n])); g.append(face); svg.append(me); }
    g.append(s("rect", { class: "plot-hit", x: x - 48, y: y - 66, width: 96, height: 134, rx: 14 }));
    if (gift) {
      const words = t(MK.has(hid) ? "helper_gift_short" : "meet_tap"), w = words.length * 8.6 + 40, tx = Math.min(sp.helperTop[0] - w / 2, 796 - w), ty = sp.helperTop[1] - 30;
      g.append(s("g", { class: "gift-tag", "aria-hidden": "true" }, s("rect", { x: tx, y: ty, width: w, height: 28, rx: 14 }),
        s("rect", { x: tx + 8, y: ty + 9, width: 16, height: 13, rx: 2, fill: "#D93A3F", stroke: "#1F2A44", "stroke-width": 1.5 }), s("path", { d: `M${tx + 16} ${ty + 9} v13 M${tx + 16} ${ty + 9} c-7 -7 -9 2 0 0 c9 2 7 -7 0 0`, fill: "none", stroke: "#1F2A44", "stroke-width": 1.5 }),
        s("text", { x: tx + 30, y: ty + 19.5 }, words)));
    }
    g.addEventListener("click", open);
    KIT.keyActivate(g, t(gift ? "helper_gift" : "helper_talk", { name: t("c_" + hid) }), open);
    svg.append(g); helperBtn = g;
  }
  function hud() {
    if (!ui.hud || !ui.hud.isConnected) return;
    const m = MK.S();
    const btn = (cls, icon, label, fn, extra) => h("button", { type: "button", class: "hud-btn " + cls, onclick: () => { sfx.tap(); fn(); } }, h("span", { class: "hud-ico" }, icon), h("span", {}, label), extra || null);
    ui.hud.replaceChildren(...[
      btn("shop", Y.itemIcon.grill(), t("tr_shop"), shop),
      btn("closet", A.ouCrew && MK.crewIcon("#D9604F"), t("closet_title"), () => MK.closet(() => hud())),
      G.careers.some((c) => store.s.careers[c.id] || KIT.demo) ? btn("crewb", MK.crewIcon("#F28C28"), t("careers_title"), () => MK.crew(() => { people(); hud(); }), MK.allGifts() ? h("b", { class: "hud-n" }, MK.allGifts()) : null) : null,
      MK.has("bookkeeper") ? btn("book", Y.toolIcon.book(!!MK.lessonDone("bookkeeper").path), t("mini_tool_book"), chart) : null,
      m.crates ? btn("crate", KIT.crateIcon(), t("crate_open"), openCrate, h("b", { class: "hud-n" }, m.crates)) : null].filter(Boolean));
  }
  const head = (title) => ui.head.replaceChildren(h("h2", {}, title), h("div", { class: "panel-meta" }, h("span", { class: "round-text" }, t("tr_days", { n: B().days })), B().best ? h("span", { class: "happy-pill" }, "★ " + t("tr_best", { n: B().best })) : null));
  const loanLine = () => (MK.S().loan ? h("p", { class: "loan-line" }, t("loan_owed", { n: MK.S().loan })) : null);
  const people2 = (o) => o.line.reduce((a, b) => a + b, 0);

  /* ---------- 1. Pick a spot ---------- */
  function spotPanel() {
    head(t("tr_pick"));
    ui.body.replaceChildren(...offers().map((o, i) => h("button", { type: "button", class: "offer spot-offer" + (o.party ? " party" : ""), onclick: () => { sfx.tap(); go(i); } },
      h("span", { class: "offer-pic" }, o.party ? MK.neighborPic(o.who) : A.food[o.like]()),
      h("span", { class: "offer-txt" }, h("b", {}, o.party ? t("tr_party", { name: t("nb_" + o.who) }) : t("spot_" + o.at)),
        h("span", {}, t("tr_line", { n: people2(o) })),
        o.party ? h("span", { class: "offer-pay" }, t("tr_pays"), " ", MK.price(o.pay)) : h("span", {}, t("tr_like", { food: KIT.ouFood(o.like) })),
        o.party ? null : h("span", { class: "offer-pay" }, o.fee ? [t("tr_fee"), " ", MK.price(o.fee)] : t("tr_free"))))));
    ui.acts.replaceChildren(...[loanLine()].filter(Boolean));
  }
  /* The fee is paid when the player picks the spot, and the trip is saved, so a refresh never charges twice */
  function go(i) {
    const g = B(), o = g.offers[i];
    if (o.fee > MK.S().coins) {
      const n = MK.loanFor(o.fee, LOAN); sfx.bad();
      return MK.say(t("tr_broke", { n: o.fee, loan: n }), { button: t("mini_later"), more: [t("loan_take", { n }), () => { MK.loan(n); sfx.good(); MK.toast(t("loan_got", { n }), "good"); spotPanel(); }] });
    }
    MK.newLedger();
    g.trip = Object.assign({}, o); g.offers = null;
    if (o.menu) g.trip.menu = o.menu.slice();
    MK.spend(o.fee, "fee"); MK.save(); keep = {};
    if (view) sfx.drive();
    show(true);
    if (MK.has("owner") && !o.party && g.known.length > 3 && MK.once("board")) MK.say(t("tut_board"));
  }

  /* ---------- 2. Choose the menu, and open the window ---------- */
  function readyPanel() {
    const g = B(), o = g.trip, open = MK.has("owner") && !o.party && g.known.length > 3, menu = o.menu || g.menu;
    head(o.party ? t("tr_party", { name: t("nb_" + o.who) }) : t("spot_" + o.at));
    const start = h("button", { type: "button", class: "btn primary big", disabled: menu.length !== 3, onclick: () => { keep = {}; sfx.good(); KIT.go("drive"); } }, t("ou_open"));
    const row = (f) => {
      const on = menu.includes(f), n = cook(f);
      const words = [h("span", { class: "dish-pic" }, A.food[f]()), h("span", { class: "dish-txt" }, h("b", {}, KIT.ouFood(f), f === o.like && !o.party ? h("span", { class: "dish-like" }, " ♥ " + t("tr_fan", { n: FAN })) : null), h("span", {}, KIT.ouMany("ou_steps", n), " · ", t("tr_each"), " ", MK.price(SELL[f])))];
      if (!open) return h("div", { class: "dish on" }, words);
      return h("button", { type: "button", class: "dish" + (on ? " on" : ""), "aria-pressed": String(on), onclick: () => {
        if (on) g.menu = g.menu.filter((x) => x !== f); else if (g.menu.length < 3) g.menu = g.menu.concat([f]); else { sfx.bad(); MK.toast(t("tr_three")); return; }
        sfx.tap(); MK.save(); outsideAgain(); readyPanel(); const el = [...ui.body.querySelectorAll(".dish")][g.known.indexOf(f)]; if (el) el.focus({ preventScroll: true });
      } }, words, h("span", { class: "dish-mark", "aria-hidden": "true" }, on ? "✓" : "+"));
    };
    ui.body.replaceChildren(h("p", { class: "sheet" }, open ? t("tr_choose", { n: menu.length }) : t(o.party ? "tr_party_menu" : "tr_menu")), ...(open ? g.known : menu).map(row),
      h("p", { class: "farm-tip" }, t("tr_supply", { n: SUPPLY })));
    ui.acts.replaceChildren(start);
  }
  const outsideAgain = () => { svg.replaceChildren(); helperBtn = null; outside(); people(); };

  /* ---------- 3. The rush ---------- */
  let keep = {};      // the rush under way, so the language button changes its words and not its place (js/rush.js)
  function drive(mount) {
    const g = B(), o = g.trip;
    if (!o) { setTimeout(() => KIT.go("mini"), 0); return; }
    const menu = o.menu || g.menu.slice();
    const sh = KIT.JobShell({ id: "truck", title: o.party ? t("tr_party", { name: t("nb_" + o.who) }) : t("spot_" + o.at), rounds: 1, standards: ["4NFB4"], allStandards: ["4NFB4"] });
    sh.root.classList.add("ou-truck");
    mount(sh.root);
    KIT.rush(sh, {
      shift: o.at, menu, waves: o.line, ask: null, stations: stationsOf(menu), cook, teach: MK.once("rush"),
      paint: paint(), lights: !!g.up.lights, person: playerEntry(), look: MK.S().look, face: () => flatFace(MK.S().look, MK.S().wear),
      words: o.line.map((n, i) => t(i ? "tr_wave2" : o.party ? "tr_wave_party" : "tr_wave1", { n })),
      count: (food) => ri(1, food === "smoothie" ? 4 : 3),
      /* The crowd's favorite is ordered most, when it is on the menu */
      line: (i, n) => { const first = menu.includes(o.like) ? [o.like] : [], rest = shuffle(menu.filter((f) => !first.includes(f))); const all = first.concat(rest).slice(0, n); while (all.length < n) all.push(first.length && ri(0, 1) ? o.like : pick(menu)); return shuffle(tooMany(all, menu)); },
      keep, next: t("tr_count"),
      done: (r) => {
        if (!g.trip) return;   // a second click on the last button: this trip is already counted
        /* Mark the trip as finished and put the day's numbers in the save together, then show them in the yard */
        keep = {}; g.trip = null; g.today = { sales: r.sales, tips: r.tips, like: o.party ? null : o.like, pay: o.pay || 0 }; MK.save();
        KIT.go("mini");
      }
    });
  }
  /* No dish more than twice in one group, so nobody waits long behind the same station */
  const tooMany = (all, menu) => { const n = {}; return all.map((f) => { n[f] = (n[f] || 0) + 1; if (n[f] <= 2) return f; const other = menu.find((x) => (n[x] || 0) < 2 && x !== f); if (!other) return f; n[other] = (n[other] || 0) + 1; return other; }); };

  /* ---------- 4. Count the day's coins ---------- */
  function payday() {
    const g = B(), d = g.today;
    if (!d) return false;
    const plates = Object.keys(d.sales).reduce((a, f) => a + d.sales[f], 0), sold = Object.keys(d.sales).reduce((a, f) => a + d.sales[f] * SELL[f], 0), fan = d.like ? (d.sales[d.like] || 0) * FAN : 0;
    g.today = null; g.days++;
    Object.keys(d.sales).forEach((f) => { g.sold[f] = (g.sold[f] || 0) + d.sales[f] * (SELL[f] + (f === d.like ? FAN : 0)); });
    MK.earn(sold, "sales"); MK.earn(d.tips, "tips"); if (fan) MK.earn(fan, "fan"); if (d.pay) MK.earn(d.pay, "party");
    MK.spend(plates * SUPPLY, "supplies"); MK.repay(sold);
    const all = sold + d.tips + fan + d.pay - plates * SUPPLY;
    MK.save(); hud(); spotPanel();
    g.best = Math.max(g.best || 0, all); MK.save();   // after the panel is drawn, so it does not give the ledger's answer away
    if (view) view.cheer();
    MK.ledger({ title: t("tr_ledger", { n: g.days }), bonus: GUESS_BONUS, next: t("tr_next_day"), onClose: () => {
      show();
      if (MK.once("shop")) MK.say(t("tut_shop"));
    } });
    return true;
  }

  /* ---------- Shop, chart, crates, hello ---------- */
  function shop() {
    const g = B(), owner = MK.has("owner"), locked = t("tr_meet_owner", { name: t("c_owner") });
    MK.hush(true);
    const dish = (f) => ({ icon: A.food[f], name: t("shop_" + f), desc: t("shop_dish_desc", { n: SELL[f] }), price: PRICE[f], locked: owner ? null : locked, owned: g.known.includes(f), buy: () => { g.known.push(f); } });
    const color = (k) => ({ icon: () => A.ouTruckIcon(Y.PAINT[k]), name: t("shop_paint", { color: t("paint_" + k) }), desc: t("shop_paint_desc"), price: PRICE.paint, owned: !!g.paints[k], buy: () => { g.paints[k] = 1; g.paint = k; } });
    MK.shop({ title: t("tr_shop"), intro: t("tr_shop_intro"), onClose: () => show(), items: () => [
      dish("burger"), dish("pizza"),
      { icon: Y.itemIcon.burner, name: t("shop_burner"), desc: t("shop_burner_desc"), price: PRICE.burner, owned: !!g.up.burner, buy: () => { g.up.burner = 1; } },
      { icon: Y.itemIcon.grill, name: t("shop_grill"), desc: t("shop_grill_desc"), price: PRICE.grill, owned: !!g.up.grill, buy: () => { g.up.grill = 1; } },
      { icon: Y.itemIcon.lights, name: t("shop_lights"), desc: t("shop_lights_desc"), price: PRICE.lights, owned: !!g.up.lights, buy: () => { g.up.lights = 1; } },
      color("red"), color("purple"), color("blue")
    ] });
  }
  /* The bookkeeper's chart: every coin each dish has brought in, as bars with their numbers */
  function chart() {
    const g = B(), list = g.known.slice().sort((a, b) => (g.sold[b] || 0) - (g.sold[a] || 0)), most = Math.max(1, ...list.map((f) => g.sold[f] || 0));
    let m;
    MK.hush(true);
    m = KIT.modal(h("div", { class: "shop sales" }, h("div", { class: "shop-head" }, h("h2", {}, t("mini_tool_book"))), h("p", { class: "shop-intro" }, t(g.sold[list[0]] ? "tr_chart" : "tr_chart_none", { food: KIT.ouFood(list[0]) })),
      h("ul", { class: "sales-list" }, list.map((f) => h("li", {}, h("span", { class: "dish-pic" }, A.food[f]()), h("b", {}, KIT.ouFood(f)), h("span", { class: "sales-track", "aria-hidden": "true" }, h("i", { style: `width:${(100 * (g.sold[f] || 0)) / most}%` })), MK.price(g.sold[f] || 0)))),
      h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn primary", onclick: () => m.close() }, t("mini_done")))), { cls: "mini-box" });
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
    if (MK.once("welcome")) return MK.say(t("tut_truck"), { title: t("mini_title") });
    const fresh = G.careers.find((c) => MK.has(c.id) && !MK.S().seen["hello_" + c.id]);
    if (fresh) hello(fresh.id);
    else if (MK.S().crates && MK.once("crate")) MK.say(t("tut_crate"));
  }
  /* The first visit after meeting a career person: what their part of the business is */
  function hello(id) {
    if (!MK.has(id) || !MK.once("hello_" + id)) return;
    MK.say(t("tut_tool_" + id), { who: G.careers.find((c) => c.id === id).art, title: t("mini_tool_" + M.tools[id]) });
  }

  /* ---------- "Try my job": a short task from each career person's day ----------
     Career facts in these words need the CTE reviewers' check before students see them. */
  const order = (k) => ({ type: "order", ask: t(k), items: ["a", "b", "c", "d"].map((x) => t(k + x)), why: t(k + "_why") });
  const choose = (k) => ({ type: "pick", ask: t(k), opts: [[t(k + "a"), true, t(k + "_why")], [t(k + "b"), false, t(k + "b_why")], [t(k + "c"), false, t(k + "c_why")]] });
  const LESSONS = {
    owner() { const cost = ri(8, 14), keep = ri(4, 9), v = { cost, price: cost + keep, keep }; return { steps: [order("tro_1"), choose("tro_2"),
      { type: "count", ask: t("tro_3", v), answer: keep, unit: t("mini_coins_unit"), hint: t("tro_3_hint"), why: t("tro_3_why", v) }] }; },
    marketing() { const n = ri(3, 8), v = { all: n * 10, n }; return { steps: [choose("trm_1"), order("trm_2"),
      { type: "count", ask: t("trm_3", v), answer: n, unit: t("u_people"), hint: t("trm_3_hint"), why: t("trm_3_why", v) }] }; },
    planner() { const n = ri(4, 6), each = ri(2, 3), v = { n, each, all: n * each }; return { steps: [order("trp_1"),
      { type: "count", ask: t("trp_2", v), answer: n * each, unit: t("food_taco"), hint: t("trp_2_hint"), why: t("trp_2_why", v), pic: () => Y.plates(n, each, t("trp_pic", v)) }, choose("trp_3")] }; },
    bookkeeper() { const a = ri(30, 60), b = ri(12, 25), v = { a, b, c: a - b }; return { steps: [
      { type: "count", ask: t("trb_1", v), answer: a - b, unit: t("mini_coins_unit"), hint: t("trb_1_hint"), why: t("trb_1_why", v) }, choose("trb_2"), order("trb_3")] }; }
  };
  M.lessons = {};
  Object.keys(LESSONS).forEach((id) => {
    M.lessons[id] = { pack: id, packIcon: () => Y.toolIcon[M.tools[id]](false),
      try: (done) => MK.steps(Object.assign({ who: G.careers.find((c) => c.id === id).art, title: t("try_title_" + id), intro: t("try_intro_" + id), job: t("try_job_" + id), done }, LESSONS[id]())) };
  });

  KIT.screens = Object.assign(KIT.screens || {}, { mini: screen, drive });
  /* For the checks and the reference viewer */
  KIT.truck = { B, offers, show: () => show(), go, chart, shop, stats: () => (view ? view.stats() : null), is3d: () => !!view };
})();
