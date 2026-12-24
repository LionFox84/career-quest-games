/* Waiting Room: Clinic Rush's career mini game. The player runs the clinic's front of house: decide who is seen
   first (triage), and send each patient to the right room. It plays in turns, so it keeps the "rush" feeling
   without a clock.

   It is built on the shared mini game kit (../shared/mini.js and mini-more.js): funds, ledger, shop, crates, career
   lessons, and the closet come from there. This file holds the clinic's own rules and its screen. The 3D clinic
   is js/wait-scene.js. Without 3D (or with ?flat=1) the same clinic is drawn flat, right here, and plays the same.

   Rules kept from docs/GAMEPLAY.md section 12: one shift is one sitting, nothing is timed, and nothing bad happens
   to a patient who waits: they get less comfortable, and the shift report says so. The clinic earns clinic funds
   from the community for good care. Patients never pay. Every career adds a part:
     Medical Assistant         the front desk and the patient cards (opens the mini game)
     Nurse                     vitals: shows how urgent a patient really is
     Pharmacy Technician       the pharmacy window, and the Pharmacy Counter where the player fills an order
     Biomedical Lab Scientist  the lab: some patients need a test after the exam room
     Physical Therapist        the rehab gym: sprains and sore muscles go straight there
     Doctor                    a specialist room, with the department word roots on its sign
     Emergency Medical Tech.   the ambulance bay: an urgent patient arrives already tagged and must be placed first

   The patient cards, the triage order, and the pharmacy words need the health reviewers' check (the game brief). */
(function () {
  const { h, s, t, sfx, store, ri } = KIT, A = KIT.art, MK = KIT.mini, G = KIT.GAME, M = G.mini;
  const INK = "#1F2A44";

  /* ---------- The clinic's numbers (thread defaults, to tune after a playtest) ---------- */
  const CARE = 2, TRIAGE = 1, RX = 2, GUESS = 2, FIRST = 5, NORMAL = 8, MORE = 10;
  const PRICE = { cooler: 30, bp: 40, chairs: 50, exam2: 60 };
  /* urg: 1 see now, 2 see soon, 3 can wait. kind: the room that fits best. from: the career that brings this patient. */
  const CONDS = {
    cut: { urg: 1, kind: "exam" }, fever: { urg: 1, kind: "exam" },
    sting: { urg: 2, kind: "exam" }, cough: { urg: 2, kind: "exam" }, ear: { urg: 2, kind: "exam" },
    knee: { urg: 3, kind: "exam" }, checkup: { urg: 3, kind: "exam" },
    throat: { urg: 2, kind: "exam", lab: true, from: "labsci" },
    ankle: { urg: 2, kind: "rehab", from: "pt" }, back: { urg: 3, kind: "rehab", from: "pt" },
    refill: { urg: 3, kind: "pharm", from: "pharmtech" },
    rash: { urg: 3, kind: "spec", dept: "derm", from: "doctor" }, tooth: { urg: 2, kind: "spec", dept: "dent", from: "doctor" },
    fall: { urg: 1, kind: "exam", from: "emt", amb: true }
  };
  const NAMES = MK.NEIGHBORS.length;                      // the patients are the ten neighbors the mini games share (p.nm)
  const ROOM_OF = { pharmtech: "pharm", labsci: "lab", pt: "rehab", doctor: "spec" };
  const RATE = { 1: 1, 2: 2, 3: 3 };                      // turns of waiting before comfort drops one step

  /* ---------- Saved state ---------- */
  function C() {
    const g = MK.S().game;
    if (!g.up) { g.up = {}; g.shift = 1; g.turn = 0; g.pts = []; g.coming = []; g.helped = 0; g.tally = [0, 0, 0, 0]; g.right = 0; g.asked = 0; g.must = null; g.next = 1; g.rx = 0; g.live = false; }
    return g;
  }
  const rooms = () => {
    const list = [{ id: "exam1", type: "exam" }];
    if (C().up.exam2) list.push({ id: "exam2", type: "exam" });
    Object.keys(ROOM_OF).forEach((id) => { if (MK.has(id)) list.push({ id: ROOM_OF[id], type: ROOM_OF[id], career: id }); });
    return list;
  };
  const chairs = () => (C().up.chairs ? 6 : 4);
  const waiting = () => C().pts.filter((p) => p.at === "chair");
  const inRoom = (id) => C().pts.find((p) => p.at === "room" && p.room === id) || null;
  const byId = (id) => C().pts.find((p) => p.id === id) || null;
  const kindNow = (p) => (p.lab === 2 ? "lab" : CONDS[p.cond].kind);
  /* A refill patient's order: which medicine (their words say it, and the Pharmacy Counter asks for the same one), how many
     tablets a day, and for how many days. It is set once, so leaving the counter and coming back keeps the order. */
  const rxOf = (p) => p.rx || (p.rx = { med: p.id % 2 ? 1 : 2, a: ri(1, 3), d: ri(3, 7) });
  const cardOf = (p) => t(p.cond === "refill" && rxOf(p).med === 2 ? "card_refill_2" : "card_" + p.cond);
  const rate = (p) => RATE[p.urg] + (C().up.cooler ? 1 : 0);

  function newShift() {
    const g = C(), n = g.shift === 1 ? FIRST : g.up.chairs ? MORE : NORMAL;
    const pool = Object.keys(CONDS).filter((k) => !CONDS[k].amb && (!CONDS[k].from || MK.has(CONDS[k].from)));
    const fresh = pool.filter((k) => CONDS[k].from && !MK.S().seen["cond_" + k]);
    /* One patient of each kind of urgency, then the patients of careers met since the last shift. A short shift may not
       have room for all of them, so only the ones who came are marked, and the others come next time. */
    const amb = MK.has("emt") ? 1 : 0, picks = ["fever", "checkup", "cough"].concat(fresh).slice(0, n - amb);
    fresh.filter((k) => picks.includes(k)).forEach((k) => { MK.S().seen["cond_" + k] = true; });
    while (picks.length < n - amb) picks.push(pool[ri(0, pool.length - 1)]);
    for (let i = picks.length - 1; i > 0; i--) { const j = ri(0, i); [picks[i], picks[j]] = [picks[j], picks[i]]; }
    if (amb) picks.splice(Math.min(picks.length, 3), 0, "fall");
    const names = []; for (let i = 0; i < NAMES; i++) names.push(i);
    names.sort(() => Math.random() - 0.5);
    g.coming = picks.map((cond, i) => ({ id: g.next++, cond, urg: CONDS[cond].urg, nm: names[i % NAMES], lab: CONDS[cond].lab && MK.has("labsci") ? 1 : 0 }));
    g.pts = []; g.turn = 0; g.helped = 0; g.tally = [0, 0, 0, 0]; g.right = 0; g.asked = 0; g.must = null; g.rx = 0; g.live = true; g.over = false;
    MK.newLedger();
    arrive(3);
    MK.save();
  }
  function arrive(n) {
    const g = C(), taken = waiting().map((p) => p.seat);
    for (let seat = 0; seat < chairs() && n > 0 && g.coming.length; seat++) {
      if (taken.includes(seat)) continue;
      const p = g.coming.shift(), amb = !!CONDS[p.cond].amb;
      Object.assign(p, { at: "chair", seat, room: null, left: 0, w: 0, comfort: g.up.bp ? 4 : 3, tag: amb ? 1 : 0, tried: amb, vit: false, amb });
      if (amb) g.must = p.id;
      g.pts.push(p); n--;
    }
  }

  /* ---------- Pictures ---------- */
  const ico = (...kids) => s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" }, ...kids);
  /* The tag, comfort, room, and tool pictures are in art-cr.js (A.waitRoom), so the reference viewer can show them */
  const { cross, tagShape, comfortFace, ROOMC, roomIcon, toolIcon, shopIcon, hatIcon, itemIcon } = A.waitRoom;
  const tagIcon = (n) => { const v = s("svg", { viewBox: "0 0 24 24", class: "tag-ico", "aria-hidden": "true" }); v.append(tagShape(n, 12, 12, 9)); return v; };
  const comfortIcon = (c) => { const v = s("svg", { viewBox: "0 0 24 24", class: "tag-ico", role: "img", "aria-label": t("comfort_" + Math.max(0, Math.min(3, c))) }); v.append(comfortFace(c, 12, 12, 10)); return v; };
  const face = (p, box) => MK.neighborPic(p.nm, box);
  M.icons = toolIcon;
  const crewIcon = () => MK.crewIcon("#2F8F92");

  /* ---------- The player's look and the closet ---------- */
  const FIT = A.waitRoom.FIT;
  M.closet = {
    looks: MK.LOOKS,
    slots: [
      { id: "outfit", items: [{ id: "scrubs" }, { id: "navy", from: "nurse" }, { id: "coat", from: "doctor" }, { id: "polo", from: "pt" }, { id: "jacket", from: "emt" }] },
      { id: "extra", items: [{ id: "badge" }, { id: "clipboard", from: "medassist" }, { id: "steth", from: "nurse" }, { id: "pillbottle", from: "pharmtech" }, { id: "goggles", from: "labsci" }] }
    ],
    preview(i, wear, small) {
      const pic = view && view.portrait ? view.portrait(entryFor(i, wear), small) : null;
      if (pic) { pic.setAttribute("class", "closet-3d"); pic.setAttribute("aria-hidden", "true"); return pic; }
      return MK.lookFace(i, { shirt: FIT[wear.outfit || "scrubs"] });
    }
  };
  const entryFor = (look, wear) => MK.lookEntry(look, A.waitRoom.wear(wear));      // what each closet item is made of is in art-cr.js
  const castEntry = (id) => (window.CAST || []).find((c) => c.id === "CR-" + id.toUpperCase()) || null;
  const ptEntries = {};
  const ptEntry = (p) => ptEntries[p.id] || (ptEntries[p.id] = MK.neighborEntry(p.nm));

  /* ---------- The screen ---------- */
  let view = null, svg = null, ui = {}, sel = null, built = "";
  const fill = (el, ...kids) => el.replaceChildren(...kids.filter(Boolean));

  function screen(mount) {
    const stage = h("div", { class: "stage wait-stage" });
    svg = s("svg", { viewBox: "0 0 800 560", class: "stage-svg wait-svg", role: "group", "aria-label": t("wait_scene") });
    ui.hud = h("div", { class: "farm-hud" });
    stage.append(svg, ui.hud);
    ui.head = h("div", { class: "panel-head" });
    ui.body = h("div", { class: "wait-body" });
    ui.acts = h("div", { class: "farm-acts" });
    mount(h("section", { class: "job wait" }, stage, h("aside", { class: "panel wait-panel" }, ui.head, ui.body, ui.acts)));
    MK.stage = stage;
    view = KIT.waitScene ? KIT.waitScene(stage) : null;
    if (!view) stage.classList.add("flat");
    built = "";
    KIT.onLeave(() => { MK.hush(true); if (view) view.destroy(); view = null; MK.stage = null; MK.onChange = null; });
    MK.onChange = hud;
    MK.onLook = () => { show(); };
    MK.onMeet = (id) => { show(); hello(id); };
    MK.onReward = () => { show(); };
    if (!C().live) { if (C().over) C().shift++; newShift(); }   // over: the page was closed on the shift report
    show(true);
    if (MK.S().look === undefined) MK.closet(welcome); else welcome();
  }

  /* Where things are on the 800 by 560 picture. The 3D scene says where its rooms and chairs landed. */
  function spot(kind, i) {
    if (view) return view.spot(kind, i);
    const n = kind === "room" ? rooms().length : chairs();
    return kind === "room" ? [400 + (i - (n - 1) / 2) * 126, 150] : kind === "chair" ? [400 + (i - (n - 1) / 2) * 100, 360] : [{ desk: 150, nurse: 690, emt: 720, player: 80 }[kind], { desk: 490, nurse: 380, emt: 490, player: 480 }[kind]];
  }
  const staffList = () => {
    const rs = rooms(), list = [];
    G.careers.forEach((c) => {
      if (!MK.has(c.id)) return;
      const ri2 = rs.findIndex((r) => r.career === c.id), wave = MK.gifts(c.id) > 0;
      if (ri2 >= 0) list.push({ key: c.id, entry: castEntry(c.id), room: ri2, wave });
      else list.push({ key: c.id, entry: castEntry(c.id), post: c.id === "medassist" ? "desk" : c.id === "nurse" ? "nurse" : "emt", wave });
    });
    return list;
  };

  /* Draw the clinic as it stands now */
  function show(quiet) {
    const g = C(), rs = rooms();
    MK.hush(true);
    if (sel && !byId(sel)) sel = null;
    if (view) {
      const sig = rs.map((r) => r.id).join() + "|" + chairs();
      if (sig !== built) { view.build(rs, chairs()); built = sig; quiet = true; }
      view.sync({ quiet: !!quiet, player: playerEntry(), staff: staffList().filter((x) => x.entry),
        patients: g.pts.map((p) => ({ id: p.id, entry: ptEntry(p), chair: p.at === "chair" ? p.seat : null, room: p.at === "room" ? rs.findIndex((r) => r.id === p.room) : null })) });
    }
    overlay();
    hud();
    panel();
  }
  let lastPlayer = null, lastKey = "";
  function playerEntry() {
    const m = MK.S(), k = (m.look || 0) + JSON.stringify(m.wear || {});
    if (k !== lastKey) { lastKey = k; lastPlayer = entryFor(m.look || 0, m.wear || {}); }
    return lastPlayer;
  }

  /* The labels, tags, and tap targets over the clinic. Flat: the rooms, chairs, and people too. */
  function overlay() {
    const g = C(), rs = rooms(), flat = !view;
    svg.replaceChildren();
    if (flat) {
      svg.append(s("rect", { width: 800, height: 560, fill: "#E9DFCC" }), s("rect", { x: 30, y: 60, width: 740, height: 190, rx: 18, fill: "#D9CDB6" }), s("rect", { x: 400 - chairs() * 50 - 20, y: 300, width: chairs() * 100 + 40, height: 130, rx: 18, fill: "#BFD8D2" }));
      staffList().forEach((x) => {
        const c = G.careers.find((k) => k.id === x.key), pic = c.art(), at = x.room !== undefined ? [spot("room", x.room)[0] + 36, 196] : spot(x.post);
        ["x", "y", "width", "height"].forEach((k, n) => pic.setAttribute(k, [at[0] - 22, at[1] - 22, 44, 44][n]));
        svg.append(pic);
      });
    }
    rs.forEach((r, i) => {
      const [x, y] = spot("room", i), p = inRoom(r.id), free = !p, name = r.type === "spec" && p && CONDS[p.cond].dept ? t("dept_" + CONDS[p.cond].dept) : t("room_" + r.type) + (r.type === "exam" && rs.filter((q) => q.type === "exam").length > 1 ? " " + r.id.slice(-1) : "");
      const grp = s("g", { class: "room" + (free ? " free" : "") + (p && sel === p.id ? " sel" : "") });
      if (flat) {
        grp.append(s("rect", { x: x - 56, y: y - 70, width: 112, height: 150, rx: 14, fill: ROOMC[r.type], stroke: INK, "stroke-width": 3 }));
        const ic = roomIcon(r.type); ["x", "y", "width", "height"].forEach((k, n) => ic.setAttribute(k, [x - 50, y - 64, 34, 34][n])); grp.append(ic);
        if (p) grp.append(face(p, [x - 30, y - 22, 60, 60]));
      }
      const w = Math.max(84, name.length * 8.4 + 22), ly = flat ? y + 52 : y + 50;
      grp.append(s("rect", { class: "room-hit", x: x - 58, y: y - 72, width: 116, height: flat ? 154 : 176, rx: 14 }),
        s("rect", { class: "lbl-bg", x: x - w / 2, y: ly, width: w, height: 24, rx: 12 }), s("text", { class: "lbl", x, y: ly + 17, "text-anchor": "middle" }, name));
      if (p) {
        const words = t(p.left === 1 ? "care_left_1" : "care_left", { n: p.left });
        grp.append(s("rect", { class: "lbl-bg care", x: x - 50, y: y + (flat ? -48 : 77), width: 100, height: 22, rx: 11 }), s("text", { class: "lbl small", x, y: y + (flat ? -32 : 93), "text-anchor": "middle" }, words));
      }
      const tap = () => roomTap(r, i);
      grp.addEventListener("click", tap);
      KIT.keyActivate(grp, name + ". " + (p ? t("room_busy", { name: t("nb_" + p.nm) }) : t("room_free")), tap);
      svg.append(grp);
    });
    for (let i = 0; i < chairs(); i++) {
      const [x, y] = spot("chair", i), p = waiting().find((q) => q.seat === i);
      if (flat) svg.append(s("rect", { x: x - 34, y: y + 6, width: 68, height: 40, rx: 8, fill: "#2F8F92", stroke: INK, "stroke-width": 2.5 }), s("rect", { x: x - 34, y: y - 40, width: 68, height: 50, rx: 8, fill: "#3AA5A8", stroke: INK, "stroke-width": 2.5 }));
      if (!p) continue;
      const grp = s("g", { class: "seat" + (sel === p.id ? " sel" : "") + (g.must === p.id ? " must" : "") });
      if (flat) grp.append(face(p, [x - 30, y - 36, 60, 60]));
      const nm = t("nb_" + p.nm), w = nm.length * 7.6 + 18;
      grp.append(s("rect", { class: "seat-hit", x: x - 50, y: y - 94, width: 100, height: 156, rx: 14 }),
        s("rect", { class: "seat-tag", x: x - 45, y: y - 92, width: 90, height: 46, rx: 23 }), tagShape(p.tag, x + 21, y - 69, 18), comfortFace(p.comfort, x - 21, y - 69, 17),
        s("rect", { class: "lbl-bg", x: x - w / 2, y: y + 40, width: w, height: 22, rx: 11 }), s("text", { class: "lbl small", x, y: y + 56, "text-anchor": "middle" }, nm));
      if (p.amb) grp.append(s("text", { class: "lbl amb", x, y: y - 98, "text-anchor": "middle" }, t("amb_tag")));
      const tap = () => { sfx.tap(); MK.hush(true); sel = sel === p.id ? null : p.id; overlay(); panel(); };
      grp.addEventListener("click", tap);
      KIT.keyActivate(grp, t("seat_label", { name: nm, what: cardOf(p), tag: t("tag_" + p.tag), comfort: t("comfort_" + Math.max(0, Math.min(3, p.comfort))) }), tap);
      svg.append(grp);
    }
  }

  function hud() {
    if (!ui.hud || !ui.hud.isConnected) return;
    const m = MK.S();
    const btn = (cls, icon, label, fn, extra) => h("button", { type: "button", class: "hud-btn " + cls, onclick: () => { sfx.tap(); fn(); } }, h("span", { class: "hud-ico" }, icon), h("span", {}, label), extra || null);
    ui.hud.replaceChildren(...[
      btn("shop", shopIcon(), t("wait_shop"), shop),
      btn("closet", hatIcon(), t("closet_title"), () => MK.closet(() => show())),
      btn("crewb", crewIcon(), t("careers_title"), () => MK.crew(() => show()), MK.allGifts() ? h("b", { class: "hud-n" }, MK.allGifts()) : null),
      m.crates ? btn("crate", KIT.crateIcon(), t("crate_open"), openCrate, h("b", { class: "hud-n" }, m.crates)) : null].filter(Boolean));
  }

  /* ---------- The side panel: everyone waiting, or one patient's card ---------- */
  const head = () => { const g = C(); ui.head.replaceChildren(h("h2", {}, t("shift_n", { n: g.shift })), h("div", { class: "panel-meta" }, h("span", { class: "round-text" }, t("turn_n", { n: g.turn + 1 })), h("span", { class: "happy-pill" }, t("helped_n", { n: g.helped })))); };
  const tagBtn = (p, n) => h("button", { type: "button", class: "tag-btn", onclick: () => tag(p, n) }, tagIcon(n), h("span", {}, t("tag_" + n)));
  function panel() {
    const g = C(), p = sel ? byId(sel) : null, rs = rooms();
    head();
    if (!p) {
      const list = waiting().sort((a, b) => a.seat - b.seat);
      ui.body.replaceChildren(h("p", { class: "pick-label" }, t(list.length ? "list_intro" : g.pts.length ? "list_care" : "list_none")),
        ...list.map((q) => h("button", { type: "button", class: "pt-row", onclick: () => { sfx.tap(); sel = q.id; overlay(); panel(); } },
          h("span", { class: "pt-pic" }, face(q)), h("span", { class: "pt-txt" }, h("b", {}, t("nb_" + q.nm)), h("span", {}, t("short_" + q.cond))), comfortIcon(q.comfort), tagIcon(q.tag))));
    } else if (p.at === "room") {
      const r = rs.find((x) => x.id === p.room), words = cardOf(p);
      fill(ui.body,
        h("div", { class: "pt-card" }, h("span", { class: "pt-pic big" }, face(p)), h("div", {}, h("b", {}, t("nb_" + p.nm)), h("p", {}, words))),
        h("p", { class: "pick-label" }, t(p.left === 1 ? "in_care_1" : "in_care", { room: t("room_" + r.type), n: p.left })),
        r.type === "pharm" ? h("button", { type: "button", class: "btn primary", onclick: () => counter(p) }, t("rx_btn")) : null,
        r.type === "pharm" ? h("p", { class: "pick-label" }, t("rx_note")) : null,
        h("button", { type: "button", class: "btn", onclick: () => { sfx.tap(); sel = null; overlay(); panel(); } }, t("list_back")));
    } else {
      const words = cardOf(p), cond = CONDS[p.cond];
      const sendRow = rs.map((r, i) => { const busy = !!inRoom(r.id); return h("button", { type: "button", class: "send-btn", disabled: busy, onclick: () => send(p, r) }, h("span", { class: "send-ico" }, roomIcon(r.type)), h("span", {}, t("room_" + r.type) + (r.id === "exam2" ? " 2" : r.id === "exam1" && g.up.exam2 ? " 1" : "")), busy ? h("small", {}, t("room_busy_short")) : null); });
      const back = h("button", { type: "button", class: "btn back-btn", onclick: () => { sfx.tap(); sel = null; overlay(); panel(); } }, t("list_back"));
      fill(ui.body,
        h("div", { class: "pt-card" }, h("span", { class: "pt-pic big" }, face(p)), h("div", { class: "with-speak" }, h("span", {}, h("b", {}, t("nb_" + p.nm)), h("p", {}, words)), MK.speakBtn(() => t("nb_" + p.nm) + ". " + words))),
        /* How they feel, and their tag once it is right. A right tag stays, so the three choices close up and every room fits below. */
        h("div", { class: "pt-line" }, h("div", { class: "pt-facts" }, h("span", {}, comfortIcon(p.comfort), t("comfort_" + Math.max(0, Math.min(3, p.comfort)))), p.tag ? h("span", {}, tagIcon(p.tag), h("b", {}, t("tag_" + p.tag))) : null), back),
        p.lab === 2 ? h("b", { class: "need" }, t("need_lab")) : cond.dept ? h("b", { class: "need" }, t("need_" + cond.dept)) : null,
        p.vit ? h("p", { class: "vit" }, h("b", {}, t("vit_title") + " "), t("vit_" + p.cond) + " ", h("b", {}, t("vit_says", { tag: t("tag_" + p.urg) }))) : null,
        p.amb ? h("p", { class: "pick-label" }, t("tri_amb")) : p.tag ? null : h("p", { class: "pick-label" }, t("tri_ask")),
        p.tag ? null : h("div", { class: "tag-row", role: "group", "aria-label": t("tri_ask") }, tagBtn(p, 1), tagBtn(p, 2), tagBtn(p, 3)),
        MK.has("nurse") && !p.vit && !p.tag ? h("button", { type: "button", class: "btn vit-btn", onclick: () => { sfx.tap(); p.vit = true; MK.save(); panel(); KIT.announce(t("vit_" + p.cond)); } }, h("span", { class: "btn-ico" }, toolIcon.vitals(false)), t("vit_btn")) : null,
        p.tag ? h("p", { class: "pick-label" }, t("send_ask")) : null,
        p.tag ? h("div", { class: "send-row" }, sendRow) : null);
    }
    const left = g.coming.length;
    fill(ui.acts, h("p", { class: "loan-line" }, t(left ? "coming_n" : "coming_0", { n: left })),
      h("button", { type: "button", class: "btn primary big", onclick: nextTurn }, t("turn_btn")));
  }

  /* ---------- Triage, sending, and turns ---------- */
  function tag(p, n) {
    const g = C();
    MK.hush(true);
    if (p.amb || p.tag === n) return;
    if (!p.tried) g.asked++;
    if (n !== p.urg) { sfx.bad(); p.tried = true; MK.save(); MK.say(t("tri_no") + " " + t("why_" + p.cond)); return; }
    sfx.good();
    p.tag = n;
    if (!p.tried) { g.right++; MK.earn(TRIAGE, "triage"); MK.toast(t("tri_yes_fund", { n: TRIAGE }), "good"); } else MK.toast(t("tri_yes"), "good");
    p.tried = true;
    MK.save(); overlay(); panel(); hud();
    if (MK.once("sent")) MK.say(t("tut_send"));
  }
  const fits = (p, r) => (kindNow(p) === "lab" ? r.type === "lab" : r.type === "exam" || r.type === kindNow(p));
  function roomTap(r) {
    const p = sel ? byId(sel) : null, here = inRoom(r.id);
    MK.hush(true);
    if (p && p.at === "chair" && !here) return send(p, r);
    sfx.tap();
    if (here) { sel = here.id; overlay(); panel(); }
    else MK.toast(t("room_pick_first"));
  }
  function send(p, r, sure) {
    const g = C();
    MK.hush(true);
    if (inRoom(r.id)) return;
    if (!p.tag) { sfx.tap(); return MK.say(t("send_wait")); }
    /* A patient who came by ambulance gets the next room that fits them. Rooms that do not fit them stay open to others. */
    if (g.must && g.must !== p.id && fits(byId(g.must), r)) { sfx.tap(); return MK.say(t("must_first", { name: t("nb_" + byId(g.must).nm) })); }
    if (!fits(p, r)) { sfx.bad(); return MK.say(t(kindNow(p) === "lab" ? "fit_lab" : "fit_" + r.type)); }
    const ahead = waiting().find((q) => q.id !== p.id && q.tag === 1 && p.tag !== 1 && fits(q, r));
    if (ahead && !sure) { sfx.tap(); return MK.say(t("order_nudge", { name: t("nb_" + ahead.nm) }), { more: [t("send_anyway"), () => send(p, r, true)] }); }
    sfx.place();
    p.at = "room"; p.room = r.id; p.seat = null;
    p.left = r.type === "exam" ? (kindNow(p) === "exam" ? 2 : 3) : 1;
    if (g.must === p.id) g.must = null;
    sel = null;
    MK.save(); show();
    if (r.type !== "exam" && MK.once("match")) MK.say(t("tut_match"));
    else if (r.type === "pharm" && MK.once("rx")) MK.say(t("tut_rx"));
  }
  function done(p) {
    const g = C();
    if (p.lab === 1 && rooms().some((r) => r.type === "lab")) {
      const taken = waiting().map((q) => q.seat);
      let seat = -1;
      for (let i = 0; i < chairs(); i++) if (!taken.includes(i)) { seat = i; break; }
      if (seat < 0) { p.left = 1; return; }                 // no free chair: one more turn in the room
      p.lab = 2; p.at = "chair"; p.seat = seat; p.room = null; p.w = 0;
      return;
    }
    const c = Math.max(0, Math.min(3, p.comfort));
    g.helped++; g.tally[c]++;
    MK.earn(CARE + c, "care");
    g.pts.splice(g.pts.indexOf(p), 1);
    if (sel === p.id) sel = null;
  }
  function nextTurn() {
    const g = C();
    MK.hush(true);
    if (g.must && rooms().some((r) => !inRoom(r.id) && fits(byId(g.must), r))) { sfx.tap(); return MK.say(t("must_first", { name: t("nb_" + byId(g.must).nm) })); }
    const idle = waiting().some((p) => p.tag && rooms().some((r) => !inRoom(r.id) && fits(p, r)));
    if (idle && MK.once("idle")) { sfx.tap(); return MK.say(t("tut_idle")); }
    sfx.tap();
    g.pts.filter((p) => p.at === "room").forEach((p) => { p.left--; if (p.left <= 0) done(p); });
    waiting().forEach((p) => { p.w++; if (p.w % rate(p) === 0) p.comfort = Math.max(0, p.comfort - 1); });
    arrive(ri(1, 2));
    g.turn++;
    MK.save();
    if (!g.pts.length && !g.coming.length) { show(); return report(); }
    show();
    if (waiting().some((p) => p.lab === 2) && MK.once("lab")) MK.say(t("tut_lab"));
    else if (g.must && MK.once("amb")) MK.say(t("tut_amb"));
  }
  function report() {
    const g = C();
    sfx.win(); if (view) view.cheer();
    g.live = false; g.over = true; MK.save();
    const words = t("rep_say");
    let m;
    m = KIT.modal(h("div", { class: "lesson walk" },
      h("div", { class: "lesson-head" }, h("span", { class: "lesson-pic" }, G.coach()), h("div", {}, h("h2", {}, t("rep_title", { n: g.shift })), h("p", { class: "with-speak" }, h("span", {}, words), MK.speakBtn(() => words)))),
      h("ul", { class: "walk-list" },
        h("li", { class: "good" }, t("rep_helped", { n: g.helped })),
        h("li", {}, t("rep_comfort"), " ", comfortIcon(3), " " + (g.tally[3] || 0) + " ", comfortIcon(2), " " + (g.tally[2] || 0) + " ", comfortIcon(1), " " + ((g.tally[1] || 0) + (g.tally[0] || 0))),
        h("li", {}, t("rep_triage", { n: g.right, of: g.asked })),
        g.rx ? h("li", {}, t("rep_rx", { n: g.rx })) : null),
      h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn primary big", onclick: () => { m.close(); MK.ledger({ title: t("led_title", { n: g.shift }), bonus: GUESS, next: t("next_shift"), onClose: () => { g.shift++; newShift(); show(true); if (g.shift === 2) MK.say(t("tut_shift2")); } }); } }, t("rep_ledger")))), { cls: "mini-box", noEscape: true });
    KIT.announce(t("rep_title", { n: g.shift }) + " " + words); MK.speakIf(words);
  }

  /* ---------- The Pharmacy Counter (Pharmacy Technician): fill one order exactly right ---------- */
  function counter(p) {
    const g = C(), { med, a, d } = rxOf(p), unit = t("u_tablets"), name = t("rx_m" + med);
    sfx.tap(); MK.hush(true);
    MK.steps({ who: G.careers.find((c) => c.id === "pharmtech").art, title: t("rx_title"), intro: t("rx_intro", { name: t("nb_" + p.nm), med: name, a, d, unit }),
      steps: [
        { type: "pick", ask: t("rx_1", { med: name }), opts: [[name, true, t("rx_1_why")], [t("rx_m" + med + "x"), false, t("rx_1_no")], [t("rx_m" + med + "y"), false, t("rx_1_no")]] },
        { type: "count", ask: t("rx_2", { a, d, unit }), answer: a * d, unit, hint: t("rx_2_hint", { a, d }), why: t("rx_2_why", { a, d, n: a * d, unit }) },
        { type: "pick", ask: t("rx_3"), opts: [[t("rx_lbl", { med: name, a, d, unit }), true, t("rx_3_why")], [t("rx_lbl", { med: name, a: d, d: a, unit }), false, t("rx_3_no")], [t("rx_lbl", { med: t("rx_m" + med + "x"), a, d, unit }), false, t("rx_3_no")]] },
        { type: "pick", ask: t("rx_4"), opts: [[t("rx_4a", { a, unit }), true, t("rx_4_why")], [t("rx_4b"), false, t("rx_4_no")], [t("rx_4c"), false, t("rx_4_no")]] }
      ],
      job: t("rx_job", { n: RX }),
      done: () => { if (!byId(p.id)) return; MK.earn(RX, "rx"); g.rx++; p.left = 0; done(p); MK.save(); show(); if (!g.pts.length && !g.coming.length) report(); } });
  }

  /* ---------- Shop, crates, hello ---------- */
  function shop() {
    const g = C();
    MK.hush(true);
    MK.shop({ title: t("wait_shop"), intro: t("shop_intro"), onClose: () => show(), items: () => [
      { icon: itemIcon.cooler,
        name: t("shop_cooler"), desc: t("shop_cooler_desc"), price: PRICE.cooler, owned: !!g.up.cooler, buy: () => { g.up.cooler = 1; } },
      { icon: itemIcon.bp,
        name: t("shop_bp"), desc: t("shop_bp_desc"), price: PRICE.bp, owned: !!g.up.bp, buy: () => { g.up.bp = 1; } },
      { icon: itemIcon.chairs,
        name: t("shop_chairs"), desc: t("shop_chairs_desc"), price: PRICE.chairs, owned: !!g.up.chairs, buy: () => { g.up.chairs = 1; } },
      { icon: itemIcon.exam2,
        name: t("shop_exam2"), desc: t("shop_exam2_desc"), price: PRICE.exam2, owned: !!g.up.exam2, buy: () => { g.up.exam2 = 1; } }
    ] });
  }
  function openCrate() {
    const m = MK.S();
    if (!m.crates) return;
    m.crates--;
    const n = ri(3, 6);
    MK.earn(n, "crate"); MK.save(); hud();
    MK.reward(t("crate_title"), t("crate_coins", { n }), KIT.crateIcon());
  }
  function welcome() {
    if (MK.once("welcome")) return MK.say(t("tut_welcome"), { title: t("mini_title") });
    const fresh = G.careers.find((c) => MK.has(c.id) && !MK.S().seen["hello_" + c.id]);
    if (fresh) hello(fresh.id);
    else if (MK.S().crates && MK.once("crate")) MK.say(t("tut_supply"));
  }
  function hello(id) {
    if (!MK.has(id) || !MK.once("hello_" + id)) return;
    MK.say(t("tut_tool_" + id), { who: G.careers.find((c) => c.id === id).art, title: t("mini_tool_" + M.tools[id]) });
  }

  /* ---------- "Try my job": a short task from each career person's day ----------
     Career and health facts in these words need the CTE health reviewers' check before students see them. */
  const pick = (k) => ({ type: "pick", ask: t(k), opts: [[t(k + "a"), true, t(k + "_why")], [t(k + "b"), false, t(k + "_no")], [t(k + "c"), false, t(k + "_no")]] });
  const order = (k) => ({ type: "order", ask: t(k), items: [t(k + "a"), t(k + "b"), t(k + "c"), t(k + "d")], why: t(k + "_why") });
  const count = (k, vars, answer, unit) => ({ type: "count", ask: t(k, vars), answer, unit: t(unit), hint: t(k + "_hint", vars), why: t(k + "_why", Object.assign({ ans: answer }, vars)) });
  const LESSONS = {
    medassist() { const n = ri(3, 6), hrs = ri(2, 4); return [order("trym_1"), count("trym_2", { n, h: hrs }, n * hrs, "u_patients"), pick("trym_3")]; },
    nurse() { const b = ri(18, 25); return [pick("tryn_1"), count("tryn_2", { b }, b * 4, "u_beats"), order("tryn_3")]; },
    pharmtech() { const d = ri(3, 7); return [order("tryp_1"), count("tryp_2", { d }, d * 2, "u_tablets"), pick("tryp_3")]; },
    labsci() { const r = ri(3, 5), c = ri(4, 8); return [order("tryl_1"), pick("tryl_2"), count("tryl_3", { r, c }, r * c, "u_tubes")]; },
    pt() { const a = ri(2, 4), b = ri(5, 9); return [pick("tryt_1"), count("tryt_2", { a, b }, a * b, "u_stretches"), order("tryt_3")]; },
    doctor() { const m = [10, 15, 20, 30][ri(0, 3)]; return [pick("tryd_1"), order("tryd_2"), count("tryd_3", { m }, 60 / m, "u_visits")]; },
    emt() { const b = ri(12, 20), u = ri(3, 8); return [pick("trye_1"), order("trye_2"), count("trye_3", { b, u }, b - u, "u_rolls")]; }
  };
  M.lessons = {};
  Object.keys(LESSONS).forEach((id) => {
    M.lessons[id] = { pack: id, packIcon: () => toolIcon[M.tools[id]](false),
      try: (done2) => MK.steps({ who: G.careers.find((c) => c.id === id).art, title: t("try_title_" + id), intro: t("try_intro_" + id), job: t("try_job_" + id), done: done2, steps: LESSONS[id]() }) };
  });

  KIT.screens = Object.assign(KIT.screens || {}, { mini: screen });
  /* For the checks and the reference viewer */
  KIT.waitGame = { C, show: () => show(true), rooms, waiting, tag, send, byId, CONDS, fits, nextTurn, newShift, stats: () => (view ? view.stats() : null), is3d: () => !!view };
})();
