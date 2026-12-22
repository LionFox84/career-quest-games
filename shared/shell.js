/* Shared game shell: router, top bar, title screen, job board, crew cards, teacher info.
   Everything game-specific comes from window.GAME (see each game's game.js). */
(function () {
  const { h, t, sfx, store } = KIT;
  const G = KIT.GAME;
  const screenEl = () => document.getElementById("screen");
  let current = { name: "title", arg: null };
  const shortCode = (c) => t("std_" + c + "_code").replace(/^\S+\s/, "");

  /* ---------- Router ---------- */
  KIT.go = function (name, arg) {
    KIT.runLeave();
    KIT.stopSpeaking();
    document.querySelectorAll(".confetti").forEach((c) => c.remove());
    current = { name, arg };
    const el = screenEl();
    el.replaceChildren();
    el.scrollTop = 0;
    window.scrollTo(0, 0);   // the page itself scrolls when a student zooms in
    document.body.dataset.screen = name;
    const mount = (node) => el.append(node);
    if (name === "title") titleScreen(mount);
    else if (name === "board") boardScreen(mount);
    else if (name === "crew") crewScreen(mount);
    else if (name === "job") KIT.jobs[arg](mount);
    else if (KIT.screens && KIT.screens[name]) KIT.screens[name](mount, arg);
    KIT.updateTopbar();
    const heading = el.querySelector("h1, h2");
    if (heading) { heading.setAttribute("tabindex", "-1"); heading.focus({ preventScroll: true }); }
  };
  KIT.rerender = () => KIT.go(current.name, current.arg);
  /* Another tab saved (shared/core.js): show the new stars. A round or an open box is left alone. */
  KIT.onSaveChanged = () => {
    if (["title", "board", "crew"].includes(current.name) && !document.querySelector(".modal")) { KIT.buildTopbar(); KIT.rerender(); }
    else KIT.updateTopbar();
  };

  /* ---------- Top bar ---------- */
  KIT.buildTopbar = function () {
    const bar = document.getElementById("topbar");
    bar.replaceChildren(
      G.hubUrl ? h("a", { class: "tb-btn hub-btn", href: G.hubUrl }, "‹ " + t("all_games")) : "",
      h("button", { type: "button", class: "brand", onclick: () => KIT.go("title") },
        h("span", { class: "brand-hat" }, G.brandIcon()), h("span", { class: "brand-name" }, t("app_title"))),
      h("button", { type: "button", class: "tb-btn board-btn", onclick: () => { sfx.tap(); KIT.go("board"); } }, "‹ " + t("job_board")),
      h("div", { class: "tb-spacer" }),
      h("div", { class: "tb-stars", id: "tbStars" }),
      KIT.langButton(),
      KIT.toggleBtn("sound", t("sound")),
      KIT.canSpeak ? KIT.toggleBtn("autoRead", t("read_auto")) : null
    );
    KIT.updateTopbar();
  };
  KIT.langButton = function () {
    return h("button", { type: "button", class: "tb-btn lang-btn", lang: store.s.settings.lang === "en" ? "es" : "en", onclick: () => {
      store.s.settings.lang = store.s.settings.lang === "en" ? "es" : "en";
      document.documentElement.lang = store.s.settings.lang;
      store.save(); KIT.buildTopbar(); KIT.rerender();
    } }, t("other_lang"));
  };
  KIT.toggleBtn = function (key, label) {
    const b = h("button", { type: "button", class: "tb-btn toggle", "aria-pressed": String(!!store.s.settings[key]) });
    const render = () => { b.setAttribute("aria-pressed", String(!!store.s.settings[key])); b.textContent = label + ": " + t(store.s.settings[key] ? "on" : "off"); };
    b.addEventListener("click", () => { store.s.settings[key] = !store.s.settings[key]; store.save(); render(); if (key === "sound") sfx.tap(); if (key === "autoRead" && !store.s.settings[key]) KIT.stopSpeaking(); });
    render();
    return b;
  };
  KIT.updateTopbar = function () {
    const st = document.getElementById("tbStars");
    if (st) st.textContent = "★ " + t("stars_total", { n: store.totalStars(), total: store.maxStars() });
    const board = document.querySelector(".board-btn");
    const inside = current.name !== "title" && current.name !== "board";
    if (board) board.hidden = !inside;
    const hub = document.querySelector(".hub-btn");
    if (hub) hub.hidden = inside;
    const lang = document.querySelector(".lang-btn");
    if (lang) lang.hidden = current.name === "job" || current.name === "replay";
  };

  /* ---------- Title ---------- */
  function titleScreen(mount) {
    mount(h("section", { class: "title" },
      G.titleScene(),
      h("div", { class: "title-card" },
        h("h1", {}, t("app_title")),
        h("p", { class: "tag" }, t("app_tag")),
        h("button", { type: "button", class: "btn primary huge", onclick: () => { sfx.good(); KIT.go("board"); } }, t("play")),
        h("div", { class: "title-links" },
          h("button", { type: "button", class: "link", onclick: teacherInfo }, t("for_teachers")),
          h("button", { type: "button", class: "link", onclick: confirmReset }, t("reset_progress"))),
        h("p", { class: "proto" }, t("prototype_note")))));
  }

  function confirmReset() {
    let m;
    m = KIT.modal(h("div", { class: "teacher" },
      h("h2", {}, t("reset_progress")),
      h("p", {}, t("reset_confirm")),
      h("div", { class: "btn-row" },
        h("button", { type: "button", class: "btn", onclick: () => m.close() }, t("close")),
        h("button", { type: "button", class: "btn primary", onclick: () => { store.reset(); KIT.updateTopbar(); m.close(); } }, t("reset_progress")))));
  }

  function teacherInfo() {
    let m;
    m = KIT.modal(h("div", { class: "teacher" },
      h("h2", {}, t("teach_title")),
      G.teacherKeys.map((k) => h("p", { html: t(k) })),
      h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn primary", onclick: () => m.close() }, t("close")))));
  }

  /* ---------- Job board ---------- */
  function boardScreen(mount) {
    const nCrew = G.careers.filter((c) => store.s.careers[c.id]).length;
    const card = (job, i) => {
      const id = job.id;
      const fresh = KIT.JOBS.every((j) => store.jobStars(j) === 0) && i === 0;
      return h("button", { type: "button", class: "job-card", onclick: () => { sfx.tap(); KIT.go("job", id); } },
        fresh ? h("span", { class: "badge" }, t("start_here")) : null,
        h("span", { class: "ticket-no" }, "#" + (i + 1)),
        h("span", { class: "job-ico" }, job.icon()),
        h("span", { class: "job-name" }, t("job_" + id)),
        h("span", { class: "job-desc" }, t("job_" + id + "_desc")),
        h("span", { class: "job-std" }, t("practice") + " " + job.std.map(shortCode).join(" · ")),
        job.portrait ? KIT.portraitPills(job.portrait) : null,
        KIT.starRow(store.jobStars(id), 3),
        job.track && KIT.adapt ? h("span", { class: "job-lvl" }, KIT.adapt.badge(job.track)) : null);
    };
    mount(h("section", { class: "board" },
      h("div", { class: "board-head" }, h("div", { class: "avatar big" }, G.coach()),
        h("div", {}, h("h1", {}, t("board_title")), h("p", {}, t("board_intro")))),
      h("div", { class: "cards" },
        G.jobs.map(card),
        h("button", { type: "button", class: "job-card crew-card", onclick: () => { sfx.tap(); KIT.go("crew"); } },
          h("span", { class: "job-ico" }, G.crewIcon()),
          h("span", { class: "job-name" }, t("crew_title")),
          h("span", { class: "job-desc" }, t("crew_count", { n: nCrew, total: G.careers.length })),
          h("span", { class: "job-std badge-count" }, KIT.badgeIcon(), t("badge_count", { n: store.badges(), total: G.careers.length })),
          h("span", { class: "crew-faces" }, G.careers.map((c) => h("span", { class: "face" + (store.s.careers[c.id] ? "" : " locked") }, c.art()))))),
      miniCard(),
      KIT.modeStrip ? KIT.modeStrip() : null));
  }

  /* ---------- The career mini game's card (GAME.mini) ----------
     It opens once the student has met their first career person. Until then it says how to open it.
     Each career's tool is listed, so the student can see what the next season adds. */
  function miniCard() {
    const M = G.mini;
    if (!M) return null;
    const open = store.miniOpen(), ms = store.s.mini || {}, tools = M.tools || {};
    const parts = G.careers.filter((c) => tools[c.id]).map((c) => {
      const got = store.has(c.id);
      return h("span", { class: "mini-part" + (got ? " got" : "") },
        h("span", { class: "face" + (store.s.careers[c.id] ? "" : " locked") }, c.art()),
        h("span", {}, h("b", {}, t("mini_tool_" + tools[c.id])),
          h("span", { class: "mini-part-how" }, got ? t("mini_part_got") : store.s.careers[c.id] ? t("mini_part_meet", { name: t("c_" + c.id) }) : t("locked_hint", { job: t("job_" + c.job) }))));
    });
    const body = [
      h("span", { class: "mini-ico" }, M.icon()),
      h("span", { class: "mini-txt" },
        h("span", { class: "mini-kicker" }, t("mini_kicker")),
        h("span", { class: "mini-name" }, t("mini_title")),
        h("span", { class: "mini-desc" }, open ? t("mini_desc") : t("mini_locked")),
        open ? h("span", { class: "mini-status" },
          h("span", { class: "coin-pill" }, KIT.coinIcon(), " " + t("mini_coins_n", { n: ms.coins || 0 })),
          ms.crates ? h("span", { class: "crate-pill" }, KIT.crateIcon(), " " + t("mini_crates_n", { n: ms.crates })) : null) : null),
      parts.length ? h("span", { class: "mini-parts" }, parts) : null,
      open ? h("span", { class: "mini-go" }, t("play") + " ›") : null
    ];
    return h("div", { class: "modes mini-wrap" },
      open ? h("a", { class: "mini-card", href: M.url, onclick: () => sfx.tap() }, body, ms.crates ? h("span", { class: "badge" }, t("mini_new_crate")) : null)
           : h("div", { class: "mini-card locked" }, body));
  }

  /* ---------- Crew cards ---------- */
  function crewScreen(mount) {
    mount(h("section", { class: "crew" },
      h("h1", {}, t("crew_title")),
      h("p", { class: "crew-intro" }, t("crew_intro")),
      h("div", { class: "crew-grid" }, G.careers.map((c) => {
        const open = store.s.careers[c.id];
        if (!open) {
          return h("article", { class: "crew-tile locked" },
            h("div", { class: "crew-pic" }, c.art()),
            h("h2", {}, t("locked")),
            h("p", {}, t("locked_hint", { job: t("job_" + c.job) })),
            h("button", { type: "button", class: "btn", onclick: () => KIT.go("job", c.job) }, t("job_" + c.job)));
        }
        const met = !!store.s.met[c.id];
        return h("article", { class: "crew-tile" + (met ? " met" : " unmet") },
          h("div", { class: "crew-pic" }, c.art(), met ? h("span", { class: "crew-badge", title: t("meet_met") }, KIT.badgeIcon()) : null),
          h("h2", {}, t("c_" + c.id)),
          /* The stamp from the "My path" lesson in the career mini game: the school the student liked best */
          ((store.s.mini || {}).lessons || {})[c.id] && store.s.mini.lessons[c.id].path ? h("p", { class: "crew-stamp" }, h("span", { "aria-hidden": "true" }, "★ "), t("mini_stamp")) : null,
          met ? null : h("button", { type: "button", class: "btn primary meet-now", onclick: () => { sfx.tap(); KIT.meetCareer(c.id, () => KIT.rerender()); } }, t("meet_tap")),
          h("p", {}, t("c_" + c.id + "_desc")),
          h("p", { class: "crew-math" }, h("b", {}, t("math_use") + " "), t("c_" + c.id + "_math")),
          h("div", { class: "crew-schools" }, h("b", {}, t("learn_at")),
            h("ul", {}, c.schools.map(([school, path]) => h("li", {}, h("span", { class: "school" }, school), " · ", path)))));
      }))));
  }

  /* ---------- Start ---------- */
  KIT.start = function () {
    document.documentElement.lang = store.s.settings.lang;
    document.title = t("app_title");
    KIT.buildTopbar();
    KIT.go(location.hash === "#board" ? "board" : "title");
    if ("speechSynthesis" in window) speechSynthesis.getVoices();
  };
})();
