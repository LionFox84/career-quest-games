/* Game chooser: the Career Phone (since 2026-12-13).
   A phone with one app for each game, with open spots for the next games. Badges, Passport, and Teachers sit on the
   dock along the bottom (since 2026-12-22).
   Tapping an app opens its page beside the phone. Kristen talks in one speech bubble at the top. She is a nod to the
   CTE director for Fresno Unified (cast ID HUB-KRISTEN, picture in hub/pics-hub.js).
   The game apps show an object in the style of the logo (hard hat, tractor, robot, clinic, food truck), not a person.

   Every app is one entry in APPS, and every game is open from the start.

   Each game's jobs, careers, and schools come from that game's own js/game.js (see hub/collect.js).
   Stars, careers met, and replay records are read from each game's save. The phone keeps one small save of its own
   (HUB_KEY): which badges were claimed and which app was open last. Demo mode uses separate saves, as in the games. */
(function () {
  const { h, s, t, sfx, store, art } = KIT;
  const code = (c) => t("std_" + c + "_code").replace(/^\S+\s/, "");
  const CFG = {};
  (window.CQ_GAMES || []).forEach((g) => { if (g) CFG[g.storageKey] = g; });

  const GAMES = [
    { id: "bic", url: "build-it-crew/index.html", key: "buildItCrew.v1", path: "path_construction", tile: "#EC7F5B", ring: "#E08A00", scene: () => art.titleScene(), portrait: ["think", "comm", "empathy", "adapt"],
      skills: [["sk_perimeter", ["4MDA3"]], ["sk_area", ["4MDA3"]], ["sk_design", ["ETS1_1", "ETS1_3"]], ["sk_quake", ["ESS3_2"]]],
      careers: [["carpenter", () => art.crew.carpenter()], ["designer", () => art.crew.designer()], ["engineer", () => art.crew.engineer()], ["welder", () => art.crew.welder()]] },
    { id: "vg", url: "valley-grower/index.html", key: "valleyGrower.v1", path: "path_ag", tile: "#FFD466", ring: "#3F8F3A", scene: () => art.vgTitle(), portrait: ["think", "comm", "adapt"], is3D: true,
      skills: [["sk_fractions", ["4NFA1", "4NFB3"]], ["sk_plants", ["LS1_1"]], ["sk_water", ["HSS447"]], ["sk_money", ["4NBT6", "4MDA2", "4OAA3"]], ["sk_trade", ["HSS446"]]],
      careers: [["farmer", () => art.growers.farmer()], ["envsci", () => art.growers.envsci()], ["agmech", () => art.growers.agmech()], ["agbiz", () => art.growers.agbiz()]] },
    { id: "ss", url: "signal-squad/index.html", key: "signalSquad.v1", path: "path_cs", tile: "#8E9BEA", ring: "#5B5BD6", scene: () => art.ssTitle(true), portrait: ["think", "comm", "digital", "adapt"],
      skills: [["sk_patterns", ["PS4_3"]], ["sk_symmetry", ["4GA3"]], ["sk_rules", ["4OAC5"]], ["sk_debug", ["ETS1_3"]], ["sk_multistep", ["4OAA3"]]],
      careers: [["coder", () => art.squad.coder()], ["gameart", () => art.squad.gameart()], ["ux", () => art.squad.ux()], ["robotics", () => art.squad.robotics()]] },
    /* Clinic Rush is the 3D prototype: two missions in a clinic that is rebuilt every play */
    { id: "cr", url: "clinic-rush/index.html", key: "clinicRush.v1", path: "path_health", tile: "#6FC9BD", ring: "#0E8A9A", scene: () => art.crTitle(), portrait: ["think", "comm", "empathy", "adapt"], is3D: true,
      skills: [["sk_roots", ["L44b"]], ["sk_units", ["4MDA1"]], ["sk_measure", ["4MDA2"]], ["sk_fracadd", ["4NFB3"]], ["sk_muldiv", ["4NBT4", "4NBT5", "4NBT6"]], ["sk_rules", ["4OAC5"]], ["sk_multistep", ["4OAA3"]]],
      careers: [["medassist", () => art.clinic.medassist()], ["nurse", () => art.clinic.nurse()], ["pharmtech", () => art.clinic.pharmtech()], ["labsci", () => art.clinic.labsci()], ["pt", () => art.clinic.pt()], ["doctor", () => art.clinic.doctor()], ["emt", () => art.clinic.emt()]] },
    { id: "ou", url: "order-up/index.html", key: "orderUp.v2", path: "path_business", tile: "#F4A3B8", ring: "#C0436A", portrait: ["think", "comm", "adapt"], is3D: true,
      skills: [["sk_scoops", ["4NFB4"]], ["sk_compfrac", ["4NFA2"]], ["sk_times", ["4OAA2"]], ["sk_decimals", ["4NFC5", "4NFC6", "4NFC7"]]],
      careers: [["owner", () => art.ouCrew.owner()], ["marketing", () => art.ouCrew.marketing()], ["planner", () => art.ouCrew.planner()], ["bookkeeper", () => art.ouCrew.bookkeeper()]] },
    /* Shutter Scouts is on hold (2026-12-06): its app is off the phone, its files stay in shutter-scouts/. See docs/DECISIONS.md. */
  ];

  /* ---------- Saves ---------- */
  const HUB_KEY = "careerQuest.hub.v1";
  const demoKey = (k) => k + (KIT.demo ? ".demo" : "");
  const load = (k) => { try { return JSON.parse(localStorage.getItem(demoKey(k)) || "{}") || {}; } catch (e) { return {}; } };
  const hub = Object.assign({ claimed: {}, app: "bic" }, load(HUB_KEY));
  const saveHub = () => { try { localStorage.setItem(demoKey(HUB_KEY), JSON.stringify(hub)); } catch (e) {} };
  const sum = (a) => (a || []).reduce((x, y) => x + (y || 0), 0);

  /* What the student has done in one game, from that game's save */
  function progress(g) {
    const cfg = CFG[g.key] || { jobs: [], careers: [] }, d = load(g.key);
    const jobs = cfg.jobs.map((j) => ({ id: j.id, stars: Math.min(3, sum((d.stars || {})[j.id])) }));
    const met = (id) => !!((d.met || {})[id] && (d.careers || {})[id]);
    return { jobs, stars: sum(jobs.map((j) => j.stars)), total: jobs.length * 3,
      careers: g.careers.map(([id, pic]) => ({ id, pic, met: met(id), open: !!(d.careers || {})[id], job: ((cfg.careers || []).find((c) => c.id === id) || {}).job, schools: ((cfg.careers || []).find((c) => c.id === id) || {}).schools || [] })),
      best: (d.replay || {}).best || 0, days: (d.replay || {}).days || 0 };
  }

  /* ---------- Badges: a ring to fill, then a badge to claim ----------
     One for each job (all 3 stars), one for each game's careers (meet them all), one for Daily Jobs, one for Endless Shift. */
  const DAILY_GOAL = 5, SHIFT_GOAL = 10;
  function badgeList(all) {
    const out = [];
    GAMES.forEach((g, i) => {
      const p = all[i], game = t("g_" + g.id);
      p.jobs.forEach((j, k) => out.push({ order: k, pic: (((CFG[g.key] || {}).jobs || []).find((x) => x.id === j.id) || {}).icon, game: g, job: j.id, id: g.id + ".job." + j.id, name: t("hb_job_" + j.id), where: game, n: j.stars, total: 3, color: g.ring, why: t("hp_why_job", { name: t("hb_job_" + j.id) }) }));
      out.push({ order: 9, kind: "crew", pic: () => KIT[p.careers.every((c) => c.met) ? "cutout" : "shadowOf"](g.careers[g.id === "cr" ? 1 : 0][0], g.id), game: g, next: p.careers.find((c) => !c.met), id: g.id + ".crew", name: t("hp_b_crew"), where: game, n: p.careers.filter((c) => c.met).length, total: p.careers.length, color: g.ring, why: t("hp_why_crew", { game }) });
    });
    out.push({ kind: "mode", id: "daily", name: t("hp_b_daily", { n: DAILY_GOAL }), where: t("hub_daily"), n: Math.min(DAILY_GOAL, sum(all.map((p) => p.days))), total: DAILY_GOAL, color: "#2D7FC4", why: t("hp_why_daily", { n: DAILY_GOAL }) });
    out.push({ kind: "mode", id: "shift", name: t("hp_b_shift", { n: SHIFT_GOAL }), where: t("hub_shift"), n: Math.min(SHIFT_GOAL, Math.max(0, ...all.map((p) => p.best))), total: SHIFT_GOAL, color: "#8A5BC9", why: t("hp_why_shift", { n: SHIFT_GOAL }) });
    out.forEach((b) => { b.full = b.total > 0 && b.n >= b.total; b.claimed = b.full && !!hub.claimed[b.id]; b.ready = b.full && !b.claimed; });
    /* Ready to claim first, then the closest to full, then not started, then the ones already claimed */
    const rank = (b) => (b.ready ? 0 : b.claimed ? 3 : b.n > 0 ? 1 : 2);
    return out.map((b, i) => [b, i]).sort((x, y) => rank(x[0]) - rank(y[0]) || y[0].n / y[0].total - x[0].n / x[0].total || x[1] - y[1]).map((x) => x[0]);
  }

  /* ---------- Small drawings ---------- */
  const R = 42, CIRC = 2 * Math.PI * R;
  const STAR = "M52 33l5.6 11.5 12.6 1.7-9.2 8.8 2.3 12.5L52 61.5 40.7 67.5l2.3-12.5-9.2-8.8 12.6-1.7z";
  function ring(n, total, color, inside) {
    return s("svg", { viewBox: "0 0 104 104", class: "cq-ring", role: "img", "aria-label": t("hp_n_of", { n, total }) },
      s("circle", { cx: 52, cy: 52, r: R, fill: "none", stroke: "#EBDDB8", "stroke-width": 13 }),
      n > 0 ? s("circle", { cx: 52, cy: 52, r: R, fill: "none", stroke: color, "stroke-width": 13, "stroke-linecap": "round", "stroke-dasharray": (CIRC * n / total).toFixed(1) + " " + CIRC.toFixed(1), transform: "rotate(-90 52 52)" }) : null,
      inside === "star" ? s("path", { d: STAR, fill: "#FFC83D", stroke: "#4A2F1B", "stroke-width": 2.5, "stroke-linejoin": "round" })
        : s("text", { x: 52, y: 60, "text-anchor": "middle", class: "cq-ring-n" }, n + "/" + total));
  }
  const glyph = (kids, o) => s("svg", Object.assign({ viewBox: "0 0 24 24", fill: "#FFF6DC", stroke: "#4A2F1B", "stroke-width": 1.6, "stroke-linejoin": "round", "stroke-linecap": "round", "aria-hidden": "true" }, o || {}), kids);
  const ICON = {
    badges: () => glyph(s("path", { d: "M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" })),
    passport: () => glyph([s("rect", { x: 5, y: 2.5, width: 14, height: 19, rx: 2.5 }), s("circle", { cx: 12, cy: 10, r: 3.2, fill: "none" }), s("path", { d: "M8.5 17h7", fill: "none" })]),
    teach: () => glyph([s("path", { d: "M12 4L2 9l10 5 10-5z" }), s("path", { d: "M6 11.5V16c1.5 1.5 3.6 2.2 6 2.2s4.5-.7 6-2.2v-4.5", fill: "none" })]),
    check: () => s("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 3.5, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", width: 18, height: 18 }, s("path", { d: "M4 12.5l5 5L20 6.5" }))
  };

  /* The game apps: one chunky object each, outlined in the logo's dark brown. The hard hat, tractor, and clinic are the
     ones on the logo. Signal Squad and Order Up! are not on the logo, so they get a robot and a food truck drawn the same way. */
  const obj = (kids) => s("svg", { viewBox: "0 0 64 64", class: "cq-ico", stroke: "#4A2F1B", "stroke-width": 2.5, "stroke-linejoin": "round", "stroke-linecap": "round", "aria-hidden": "true" }, kids);
  const GAME_ICON = {
    bic: () => obj([
      s("path", { d: "M10 41C10 23 21 12 32 12s22 11 22 29z", fill: "#FFC83D" }),
      s("rect", { x: 27.5, y: 8, width: 9, height: 31, rx: 4.5, fill: "#FFDD75" }),
      s("path", { d: "M8 40h48a4.5 4.5 0 0 1 0 9H8a4.5 4.5 0 0 1 0-9z", fill: "#F2A91C" }),
      s("path", { d: "M16.5 31c1-6 4-10 8-12.5", fill: "none", stroke: "#FFF3B8", "stroke-width": 3 })]),
    vg: () => obj([
      s("rect", { x: 13, y: 15, width: 5, height: 15, rx: 2.5, fill: "#6B5E57" }),
      s("path", { d: "M8 28h23v17H8a3 3 0 0 1-3-3V31a3 3 0 0 1 3-3z", fill: "#5FA052" }),
      s("path", { d: "M28 11h21a3 3 0 0 1 3 3v29H28z", fill: "#6DB35E" }),
      s("rect", { x: 32.5, y: 15.5, width: 15, height: 12, rx: 2.5, fill: "#CDE9F2", "stroke-width": 2 }),
      s("circle", { cx: 44, cy: 43, r: 14, fill: "#3A3F4A" }), s("circle", { cx: 44, cy: 43, r: 6, fill: "#FFC83D", "stroke-width": 2 }),
      s("circle", { cx: 16, cy: 48, r: 8.5, fill: "#3A3F4A" }), s("circle", { cx: 16, cy: 48, r: 3.5, fill: "#FFC83D", "stroke-width": 2 })]),
    ss: () => obj([
      s("path", { d: "M32 8v8", fill: "none" }), s("circle", { cx: 32, cy: 7, r: 4, fill: "#FFC83D" }),
      s("rect", { x: 22, y: 46, width: 20, height: 11, rx: 3.5, fill: "#B9C2D4" }),
      s("rect", { x: 4, y: 25, width: 8, height: 13, rx: 3, fill: "#7CF3D0" }), s("rect", { x: 52, y: 25, width: 8, height: 13, rx: 3, fill: "#7CF3D0" }),
      s("rect", { x: 9, y: 14, width: 46, height: 35, rx: 11, fill: "#F1F3F8" }),
      s("rect", { x: 15, y: 20, width: 34, height: 22, rx: 7, fill: "#26325A", "stroke-width": 2 }),
      s("circle", { cx: 25, cy: 29, r: 3.6, fill: "#7CF3D0", stroke: "none" }), s("circle", { cx: 39, cy: 29, r: 3.6, fill: "#7CF3D0", stroke: "none" }),
      s("path", { d: "M26.5 35.5q5.5 3.5 11 0", fill: "none", stroke: "#7CF3D0", "stroke-width": 2.2 })]),
    cr: () => obj([
      s("rect", { x: 8, y: 26, width: 48, height: 30, rx: 3, fill: "#FBF4E6" }),
      s("rect", { x: 4.5, y: 21, width: 55, height: 9, rx: 3.5, fill: "#4E8FBF" }),
      s("rect", { x: 22, y: 4.5, width: 20, height: 18, rx: 3.5, fill: "#FFFFFF" }),
      s("path", { d: "M29.5 7.5h5v3.5H38v5h-3.5v3.5h-5V16H26v-5h3.5z", fill: "#D9433F", stroke: "none" }),
      s("rect", { x: 26, y: 37, width: 12, height: 19, rx: 2, fill: "#6FB7F0", "stroke-width": 2 }),
      s("rect", { x: 12.5, y: 35, width: 9, height: 9, rx: 2, fill: "#CDE9F2", "stroke-width": 2 }), s("rect", { x: 42.5, y: 35, width: 9, height: 9, rx: 2, fill: "#CDE9F2", "stroke-width": 2 })]),
    ou: () => obj([
      s("path", { d: "M43 25h8.5a4 4 0 0 1 3.6 2.3L60 37v12H43z", fill: "#38A3A5" }),
      s("path", { d: "M47.5 29h4.2l3.6 7.5h-7.8z", fill: "#CDE9F2", "stroke-width": 2 }),
      s("rect", { x: 4, y: 11, width: 41, height: 38, rx: 4, fill: "#38A3A5" }),
      s("rect", { x: 9, y: 22, width: 30, height: 14, rx: 2, fill: "#5B3A26", "stroke-width": 2 }),
      s("path", { d: "M17 35.5c0-9 13-9 13 0z", fill: "#FFC83D", "stroke-width": 2 }),
      s("path", { d: "M7 16h34v7a4.25 4.25 0 0 1-8.5 0 4.25 4.25 0 0 1-8.5 0 4.25 4.25 0 0 1-8.5 0 4.25 4.25 0 0 1-8.5 0z", fill: "#FFFDF4" }),
      s("path", { d: "M15.5 16H24v7a4.25 4.25 0 0 1-8.5 0zM32.5 16H41v7a4.25 4.25 0 0 1-8.5 0z", fill: "#D9433F", "stroke-width": 2 }),
      s("rect", { x: 6.5, y: 35.5, width: 35, height: 4.5, rx: 2, fill: "#E9B872", "stroke-width": 2 }),
      s("circle", { cx: 16, cy: 50, r: 7, fill: "#3A3F4A" }), s("circle", { cx: 16, cy: 50, r: 2.6, fill: "#FFF6DC", "stroke-width": 1.5 }),
      s("circle", { cx: 48, cy: 50, r: 7, fill: "#3A3F4A" }), s("circle", { cx: 48, cy: 50, r: 2.6, fill: "#FFF6DC", "stroke-width": 1.5 })])
  };
  /* Kristen's picture is taken of her 3D character. The flat drawing is only for when the picture file is missing. */
  const kristen = art.withPic(KIT.hubPics, "kristen", "#FBE9B7", () => art.person({ hatStyle: "none", skin: "#C68642", hair: "#3E2723", shirt: "#2F3E5C", stripes: false, bg: "#FBE9B7" }));

  /* ---------- The apps on the phone ---------- */
  const APPS = GAMES.map((g) => ({ id: g.id, game: g, name: () => t("g_" + g.id), tile: g.tile, icon: GAME_ICON[g.id] }))
    .concat([
      { id: "badges", name: () => t("hp_badges"), tile: "#F7943A", icon: ICON.badges },
      { id: "passport", name: () => t("hp_passport"), tile: "#6DAE5A", icon: ICON.passport },
      { id: "teach", name: () => t("hp_teach"), tile: "#C9B7F0", icon: ICON.teach, run: teacherInfo }
    ]);
  /* The apps that are not games sit on the phone's dock, like the apps that stay put on a real phone. The space above it
     holds six games. A spot with no game yet is an empty outline, and it fills in when a game is added to GAMES. */
  const GAME_SPOTS = 6;
  let sel = APPS.some((a) => a.id === hub.app && !a.run) ? hub.app : "bic";

  KIT.inPlace(false);   // the theme tune plays here (shared/sounds.js)

  /* The top corner: language, sound, and read-aloud (the Demo button adds itself, see shared/demo.js) */
  KIT.buildTopbar = function () {
    document.getElementById("topbar").replaceChildren(
      KIT.langButton(),
      KIT.soundMenu(),
      KIT.canSpeak ? KIT.toggleBtn("autoRead", t("read_auto")) : "");
  };
  KIT.rerender = () => render();
  KIT.hubPlace = () => sel;

  /* ---------- A game's page: an open view of its place in the career town (hub/town.js), and a card with one line,
     stars so far, and Play. The view is a link to the game too. ---------- */
  function gamePage(g, p) {
    const name = t("g_" + g.id), metN = p.careers.filter((c) => c.met).length;
    return h("div", { class: "gp" },
      h("a", { class: "gp-pic", href: g.url, tabindex: "-1", "aria-hidden": "true" }),
      h("div", { class: "gp-card" },
      h("span", { class: "cq-tag" }, t(g.path)),
      h("div", { class: "gp-body" },
        h("div", { class: "gp-words" },
          h("h2", {}, name),
          h("p", { class: "cq-desc" }, t("g_" + g.id + "_desc")),
          h("ul", { class: "gp-jobs" }, p.jobs.map((j) => h("li", {}, h("span", {}, t("hb_job_" + j.id)), pips(j.stars, 3), h("span", { class: "sr-only" }, t("progress", { n: j.stars, total: 3 })))))),
        h("div", { class: "gp-side" },
          h("div", { class: "gp-stars" }, h("span", { class: "gp-star", "aria-hidden": "true" }, "★"), h("b", {}, t("progress", { n: p.stars, total: p.total }))),
          h("div", { class: "gp-met" },
            h("span", { class: "cq-faces", "aria-hidden": "true" }, p.careers.map((c) => h("span", { class: "cq-face" + (c.met ? " met" : " shadow") }, c.met ? KIT.cutout(c.id, g.id) : KIT.shadowOf(c.id, g.id)))),
            h("span", {}, t("met_count", { n: metN, total: p.careers.length }))))),
      h("div", { class: "cq-actions" },
        h("button", { type: "button", class: "cq-btn", onclick: () => skillsInfo(g) }, t("hp_skills_btn")),
        h("a", { class: "cq-btn primary cq-play", href: g.url, onclick: () => sfx.good() }, t("play_game") + " " + name))));
  }

  /* Skills, standards, and Portrait of a Learner for one game. One tap away so the page stays short. */
  function skillsInfo(g) {
    let m;
    m = KIT.modal(h("div", { class: "cq-skills" },
      h("h2", {}, t("g_" + g.id)),
      h("p", { class: "game-modes" },
        h("span", { class: "mode-pill adapt" }, t("hub_adapt")),
        g.is3D ? h("span", { class: "mode-pill" }, t("hub_3d")) : null,
        h("span", { class: "mode-pill" }, t("hub_daily")), h("span", { class: "mode-pill" }, t("hub_shift"))),
      h("h3", {}, t("skills_label")),
      h("ul", { class: "skills" }, g.skills.map(([k, codes]) =>
        h("li", {}, h("span", { class: "sk-check", "aria-hidden": "true" }, "✓"), h("span", { class: "sk-name" }, t(k)),
          h("span", { class: "sk-codes", title: codes.map((c) => t("std_" + c + "_code") + ": " + t("std_" + c)).join("\n") }, codes.map(code).join(" · "))))),
      h("h3", {}, t("por_title")),
      KIT.portraitPills(g.portrait),
      h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn primary", onclick: () => m.close() }, t("close")))));
  }

  /* ---------- Badges: sewn patches, one row of cloth for each game ----------
     A patch not earned yet keeps its picture and color on pale cloth with an open stitch line, and shows how many
     stars it still needs. An earned one is full color with a gold edge and says so in words. */
  const SHAPE = {
    job: (() => { let d = ""; const n = 12; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI, P = (x) => (60 + 50 * Math.sin(x)).toFixed(1) + " " + (60 - 50 * Math.cos(x)).toFixed(1); d += (i ? "" : "M" + P(a)) + "A14 14 0 0 1 " + P(b); } return d + "Z"; })(),
    crew: "M60 5C76 15 94 18 109 17C113 62 98 97 60 115C22 97 7 62 11 17C26 18 44 15 60 5Z",
    mode: "M34 6H86L114 34V86L86 114H34L6 86V34Z"
  };
  const MODE_ICON = {
    daily: () => s("g", {}, s("rect", { x: 36, y: 40, width: 48, height: 44, rx: 8, fill: "#FFFDF4", stroke: "#4A2F1B", "stroke-width": 4 }), s("path", { d: "M36 48a8 8 0 0 1 8-8h32a8 8 0 0 1 8 8v6H36z", fill: "#D9433F", stroke: "#4A2F1B", "stroke-width": 4 }), s("path", { d: "M48 34v10M72 34v10", stroke: "#4A2F1B", "stroke-width": 5, "stroke-linecap": "round" }), s("path", { d: "M50 69l7 7 13-14", fill: "none", stroke: "#2E9E5B", "stroke-width": 6, "stroke-linecap": "round", "stroke-linejoin": "round" })),
    shift: () => s("g", { fill: "none", stroke: "#4A2F1B", "stroke-width": 6, "stroke-linecap": "round", "stroke-linejoin": "round" }, s("path", { d: "M60 60C52 47 34 45 34 60S52 73 60 60S86 47 86 60S68 73 60 60Z", stroke: "#4A2F1B", "stroke-width": 15 }), s("path", { d: "M60 60C52 47 34 45 34 60S52 73 60 60S86 47 86 60S68 73 60 60Z", stroke: "#FFC83D", "stroke-width": 7 }))
  };
  function patch(b, big) {
    const kind = b.kind || "job", d = SHAPE[kind];
    return h("span", { class: "patch p-" + kind + (b.full ? " full" : "") + (big ? " big" : ""), style: "--c:" + b.color, role: "img", "aria-label": b.name + ": " + (b.claimed ? t("hp_claimed") : t("hp_n_of", { n: b.n, total: b.total })) },
      s("svg", { viewBox: "0 0 120 120", "aria-hidden": "true" }, s("path", { d, class: "cloth" }), s("path", { d, class: "stitch", transform: "translate(60 60) scale(.86) translate(-60 -60)" }), kind === "mode" ? MODE_ICON[b.id]() : null),
      kind === "mode" ? null : h("span", { class: "patch-pic" }, b.pic()));
  }
  const pips = (n, total, big) => h("span", { class: "pips" + (big ? " big" : ""), "aria-hidden": "true" }, Array.from({ length: total }, (_, i) => h("i", { class: i < n ? "on" : "" }, i < n ? "★" : "☆")));
  function badgesPage(list) {
    const rows = GAMES.map((g) => ({ name: t("g_" + g.id), color: g.ring, items: list.filter((b) => b.id.startsWith(g.id + ".")).sort((a, b) => a.order - b.order) }));
    rows.push({ name: t("hp_every"), color: "#2D7FC4", items: list.filter((b) => b.kind === "mode") });
    /* A row with a badge to claim comes first */
    rows.sort((a, b) => b.items.some((x) => x.ready) - a.items.some((x) => x.ready));
    const count = (b) => b.job ? pips(b.n, b.total) : h("span", { class: "patch-n", "aria-hidden": "true" }, t("hp_n_of", { n: b.n, total: b.total }));
    return h("div", { class: "bd" },
      h("div", { class: "cq-head" }, h("h2", {}, t("hp_badges")), h("p", {}, t("hp_badges_sub"))),
      h("div", { class: "bd-rows" }, rows.map((r) => h("section", { class: "bd-row", style: "--c:" + r.color },
        h("h3", {}, r.name),
        h("div", { class: "bd-items" }, r.items.map((b) => h(b.full ? "div" : "button", Object.assign({ class: "bd-item" + (b.ready ? " ready" : ""), "data-badge": b.id },
          b.full ? { tabindex: "-1" } : { type: "button", "aria-haspopup": "dialog", onclick: () => { sfx.tap(); howTo(b); } }),
          patch(b), h("span", { class: "bd-name" }, b.name),
          b.ready ? h("button", { type: "button", class: "cq-btn primary small", "aria-label": t("hp_claim") + ": " + b.name, onclick: () => claim(b) }, t("hp_claim"))
            : b.claimed ? h("span", { class: "bd-got" }, ICON.check(), t("hp_claimed")) : count(b))))))));
  }

  /* A badge that is not earned yet: how far along it is, what is left, and a way straight to the job (Chris, 2026-12-24) */
  function howTo(b) {
    let m;
    const left = b.total - b.n, next = b.next;
    const how = b.job ? t("hp_how_job", { name: b.name, n: left })
      : b.kind === "crew" ? t(next.open ? "hp_how_meet" : "hp_how_crew", { n: left, who: t("c_" + next.id), job: t("hb_job_" + next.job) })
        : t("hp_how_" + b.id, { n: b.id === "shift" ? b.total : left, best: b.n });
    const go = (g, hash, label, cls) => h("a", { class: cls || "cq-btn primary", href: g.url + "#" + hash, onclick: () => sfx.good() }, label);
    m = KIT.modal(h("div", { class: "cq-claim cq-how" },
      patch(b, true),
      h("h2", {}, b.name),
      b.game ? h("p", { class: "cq-claim-name" }, b.where) : null,
      b.job ? pips(b.n, b.total, true) : null,
      h("p", { class: "cq-how-n" }, b.job ? t("progress", { n: b.n, total: b.total }) : b.id === "shift" ? t("hub_best", { n: b.n }) : t("hp_n_of", { n: b.n, total: b.total })),
      h("p", { class: "cq-claim-why" }, how),
      b.kind === "mode" ? h("div", { class: "cq-how-games" }, GAMES.map((g) => go(g, b.id, [GAME_ICON[g.id](), h("span", {}, t("g_" + g.id))], "cq-how-game"))) : null,
      h("div", { class: "cq-how-row" },
        h("button", { type: "button", class: "cq-btn", onclick: () => m.close() }, t("hp_not_now")),
        b.job ? go(b.game, "job=" + b.job, t("play_game") + " " + b.name)
          : b.kind === "crew" ? go(b.game, next.open ? "crew" : "job=" + next.job, next.open ? t("hp_go_meet") : t("play_game") + " " + t("hb_job_" + next.job)) : null)), { cls: "cq-claim-box" });
    if (store.s.settings.autoRead) KIT.speak(b.name + ". " + how);
  }

  /* The claim moment */
  function claim(b) {
    let m;
    const add = () => { hub.claimed[b.id] = true; saveHub(); m.close();
      /* The list stays where it was, and the keyboard goes to the badge that was just claimed */
      const at = document.querySelector(".cq-panel").scrollTop, y = window.scrollY;
      render(null, true);
      document.querySelector(".cq-panel").scrollTop = at; window.scrollTo(0, y);
      const mine = document.querySelector(`[data-badge="${b.id}"]`);
      if (mine) { mine.focus({ preventScroll: true }); mine.scrollIntoView({ block: "nearest" }); }
      KIT.announce(t("hp_claimed") + ": " + b.name); };
    sfx.win(); KIT.confetti();
    m = KIT.modal(h("div", { class: "cq-claim" },
      patch(b, true),
      h("h2", {}, t("hp_earned")),
      h("p", { class: "cq-claim-name" }, t("hp_badge_named", { name: b.name })),
      h("p", { class: "cq-claim-why" }, b.why),
      h("button", { type: "button", class: "cq-btn primary", onclick: add }, t("hp_add"))), { cls: "cq-claim-box", noX: true });
    if (store.s.settings.autoRead) KIT.speak(t("hp_earned") + " " + t("hp_badge_named", { name: b.name }) + ". " + b.why);
  }

  /* ---------- Passport: an open booklet. Left page: each game's stars, the student's totals, and the badges
     they earned. Right page: a stamp for every high school. ---------- */
  const INK = ["#B5432E", "#1F6B8F", "#3F7A35", "#7A4A9E", "#A8600A", "#0B7484"];
  function passportPage(all, list) {
    const careers = [].concat(...all.map((p) => p.careers)), met = careers.filter((c) => c.met);
    /* Every school a career person names. The games write a few with and without "High", so those count as one.
       Meeting someone who names a school stamps it. */
    const schools = [], at = {};
    careers.forEach((c) => c.schools.forEach(([name]) => {
      const k = name.replace(/ High$/, "");
      if (at[k] === undefined) { at[k] = schools.length; schools.push({ name, on: false }); }
      const x = schools[at[k]]; if (name.length > x.name.length) x.name = name; x.on = x.on || c.met;
    }));
    const got = schools.filter((x) => x.on).length, mine = list.filter((b) => b.claimed);
    const row = (cls, label, n, total) => h("div", { class: "pp-row" }, h("span", { class: "pp-ico " + cls, "aria-hidden": "true" }), h("span", {}, label), h("b", {}, t("hp_n_of", { n, total })));
    return h("div", { class: "pp" },
      h("div", { class: "pp-page" },
        h("h2", {}, t("hp_pass_title")),
        h("div", { class: "pp-games" }, GAMES.map((g, i) => h("div", { class: "pp-game" }, h("span", { class: "pp-seal", style: `--c:${g.ring};--p:${all[i].total ? all[i].stars / all[i].total : 0}` }, GAME_ICON[g.id]()), h("span", {}, t("g_" + g.id)),
          h("span", { class: "pp-n" }, h("i", { "aria-hidden": "true" }, "★"), t("hp_n_of", { n: all[i].stars, total: all[i].total }), h("span", { class: "sr-only" }, " " + t("hp_stars")))))),
        row("s", t("hp_stars"), sum(all.map((p) => p.stars)), sum(all.map((p) => p.total))),
        row("c", t("hp_met"), met.length, careers.length),
        row("b", t("hp_badges"), mine.length, list.length),
        /* The badges the student has claimed (Chris, 2026-12-24). Up to 4 show their names. More than that are smaller, so all of them fit. */
        h("div", { class: "pp-badges" + (mine.length > 8 ? " many" : mine.length > 4 ? " some" : "") }, mine.length
          ? mine.map((b) => h("span", { class: "pp-badge", title: b.name }, patch(b), mine.length > 4 ? null : h("span", { "aria-hidden": "true" }, b.name)))
          : h("p", {}, t("hp_pass_empty")))),
      h("div", { class: "pp-page" },
        h("h3", {}, t("hp_schools")),
        h("p", {}, t(got ? "hp_schools_hint" : "hp_schools_none")),
        h("div", { class: "pp-stamps" }, schools.map((x, i) => h("span", { class: "pp-stamp s" + (i % 3) + (x.on ? " on" : ""), style: `--c:${INK[i % 6]};--r:${[-3, 2, -1, 3, -2, 1][i % 6]}deg` },
          h("b", {}, x.name), x.on ? h("i", { "aria-hidden": "true" }, "★") : null, x.on ? h("span", { class: "sr-only" }, " " + t("hp_stamped")) : null)))));
  }

  function teacherInfo() {
    let m;
    const rows = [
      ["g_bic", ["4MDA3", "4MDA2", "4OAA3", "ETS1_1", "ETS1_3", "ESS3_2"], GAMES[0].portrait],
      ["g_vg", ["4NFA1", "4NFB3", "4NBT5", "4NBT6", "4MDA2", "4OAA3", "LS1_1", "HSS446", "HSS447"], GAMES[1].portrait],
      ["g_ss", ["PS4_3", "ETS1_3", "4GA3", "4OAC5", "4OAA3"], GAMES[2].portrait],
      ["g_cr", ["L44b", "4MDA1", "4MDA2", "4NFB3", "4NBT4", "4NBT5", "4NBT6", "4OAC5", "4OAA3"], GAMES[3].portrait],
      ["g_ou", ["4NFB4", "4NFA2", "4OAA2", "4NFC5", "4NFC6", "4NFC7"], GAMES[4].portrait]
    ];
    m = KIT.modal(h("div", { class: "teacher" },
      h("h2", {}, t("teach_title")),
      h("p", {}, t("hub_teach_intro")),
      h("table", { class: "std-table" },
        h("thead", {}, h("tr", {}, h("th", {}, t("hub_teach_game")), h("th", {}, t("hub_teach_std")), h("th", {}, t("por_title")))),
        h("tbody", {}, rows.map(([g, codes, por]) => h("tr", {}, h("td", { class: "nw" }, h("b", {}, t(g))),
          h("td", {}, h("ul", {}, codes.map((c) => h("li", {}, h("b", {}, t("std_" + c + "_code")), " ", t("std_" + c))))),
          h("td", {}, KIT.portraitPills(por)))))),
      h("p", { html: t("hub_teach_portrait") }),
      KIT.portraitTeacherList(),
      h("p", { html: t("teach_adapt") }),
      h("p", { html: t("teach_modes") }),
      h("p", {}, t("hub_tag") + ". " + t("hub_privacy")),
      h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn primary", onclick: () => m.close() }, t("close")))), { cls: "wide" });
  }

  /* What Kristen says on a game's page: the game, its next job, and the stars left there (Chris, 2026-12-24) */
  function gameLine(g, p, all) {
    const next = p.jobs.find((j) => j.stars < 3), game = t("g_" + g.id);
    if (!next) return t("hp_line_done", { game, n: p.total });
    const v = { game, job: t("hb_job_" + next.id), n: 3 - next.stars };
    return (all.some((x) => x.stars) ? "" : t("hp_line_hi") + " ") + t(p.stars ? "hp_line_next" : "hp_line_start", v);
  }

  /* ---------- The whole screen ---------- */
  function render(keepFocus, quiet) {
    KIT.runLeave();
    document.documentElement.lang = store.s.settings.lang;
    document.title = t("app_title");
    const all = GAMES.map(progress), list = badgeList(all), ready = list.filter((b) => b.ready).length;
    const app = APPS.find((a) => a.id === sel) || APPS[0];
    const line = app.game ? gameLine(app.game, all[GAMES.indexOf(app.game)], all) : t(sel === "passport" ? "hp_line_passport" : ready ? "hp_line_ready" : "hp_line_badges");
    const open = (a) => () => {
      sfx.tap();
      if (a.run) return a.run();
      sel = a.id; hub.app = a.id; saveHub(); render(a.id);
    };
    const appBtn = (a) =>
      h("button", { type: "button", class: "cq-app" + (a.id === sel ? " on" : ""), "data-app": a.id, "aria-current": a.id === sel ? "page" : null, onclick: open(a) },
        h("span", { class: "cq-tile", style: "background:" + a.tile }, a.icon(),
          a.id === "badges" && ready ? h("span", { class: "cq-dot", "aria-label": t("hp_ready_n", { n: ready }) }, ready) : null),
        h("span", { class: "cq-lbl" }, a.name()));
    const el = document.getElementById("screen");
    /* Badges is a long list, so its page may use the whole window. Every other page stops growing (see hub.css). */
    el.replaceChildren(h("section", { class: "cq" + (sel === "badges" ? " tall" : "") },
      h("div", { class: "cq-left" },
        h("h1", { class: "cq-logo" }, window.KIT_HUB_LOGO ? h("img", { src: window.KIT_HUB_LOGO, alt: t("app_title"), width: 520, height: 372 }) : t("app_title")),
        h("nav", { class: "cq-phone", "aria-label": t("hp_phone") },
          h("span", { class: "cq-ph-btn vol up", "aria-hidden": "true" }), h("span", { class: "cq-ph-btn vol down", "aria-hidden": "true" }), h("span", { class: "cq-ph-btn power", "aria-hidden": "true" }),
          h("div", { class: "cq-ph-screen" },
            h("div", { class: "cq-ph-bar", "aria-hidden": "true" },
              h("span", { class: "cq-ph-cam" }),
              s("svg", { viewBox: "0 0 46 14", class: "cq-ph-stat" },
                [0, 1, 2, 3].map((i) => s("rect", { x: i * 5, y: 10 - i * 3, width: 3.4, height: 4 + i * 3, rx: 1 })),
                s("rect", { x: 25, y: 2.5, width: 17, height: 10, rx: 3, fill: "none", "stroke-width": 1.6, stroke: "currentColor" }), s("rect", { x: 27.3, y: 4.8, width: 10, height: 5.4, rx: 1.2 }), s("rect", { x: 43.2, y: 5.5, width: 2, height: 4, rx: 1 }))),
            h("div", { class: "cq-ph-label" }, t("hp_phone")),
            h("div", { class: "cq-ph-name" }, app.name()),
            h("div", { class: "cq-apps" }, APPS.filter((a) => a.game).map(appBtn),
              Array.from({ length: Math.max(0, GAME_SPOTS - GAMES.length) }, () => h("span", { class: "cq-spot", "aria-hidden": "true" }))),
            h("div", { class: "cq-apps cq-dock" }, APPS.filter((a) => !a.game).map(appBtn)),
            h("span", { class: "cq-ph-home", "aria-hidden": "true" })))),
      h("div", { class: "cq-right" },
        h("div", { class: "cq-top" },
          h("div", { class: "cq-guide", "aria-hidden": "true" }, kristen()),
          h("div", { class: "cq-bubble" },
            h("span", { class: "cq-who" }, t("hp_guide")),
            h("p", { html: line }),
            KIT.canSpeak ? h("button", { type: "button", class: "cq-speak", "aria-label": t("read_aloud"), title: t("read_aloud"), onclick: () => KIT.speak(KIT.plain(line)) }, KIT.speakerIcon()) : null)),
        h("div", { class: "cq-panel" + (app.game ? " open" : ""), role: "region", "aria-label": app.name() },
          app.game ? gamePage(app.game, all[GAMES.indexOf(app.game)]) : sel === "badges" ? badgesPage(list) : passportPage(all, list)))));
    if (KIT.town && KIT.town.go) KIT.town.go(sel);
    if (typeof keepFocus === "string") { const b = el.querySelector(`[data-app="${keepFocus}"]`); if (b) b.focus({ preventScroll: true }); }
    if (store.s.settings.autoRead && !quiet) KIT.speak(app.name() + ". " + KIT.plain(line));
  }
  /* Another tab saved (see shared/core.js): show the new stars and badges, without reading the page aloud again */
  const caughtUp = () => { Object.assign(hub, load(HUB_KEY)); if (!document.querySelector(".modal")) { KIT.buildTopbar(); render(null, true); } };
  KIT.onSaveChanged = caughtUp;
  window.addEventListener("storage", (e) => { if (e.key === null || e.key === demoKey(HUB_KEY) || GAMES.some((g) => demoKey(g.key) === e.key)) caughtUp(); });

  KIT.buildTopbar();
  render();
})();
