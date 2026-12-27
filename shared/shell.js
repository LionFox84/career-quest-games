/* Shared game shell: router, top bar, title screen, job board, crew cards, teacher info.
   Everything game-specific comes from window.GAME (see each game's game.js). */
(function () {
  const { h, t, sfx, store } = KIT;
  const G = KIT.GAME;
  const screenEl = () => document.getElementById("screen");
  let current = { name: "title", arg: null };

  /* ---------- Router ---------- */
  /* On these screens the student is still choosing, so the theme tune plays and no place is heard (Chris, 2026-12-26) */
  const choosing = (name, arg) => ["title", "board", "crew", "mode", "locked"].includes(name) || (name === "endless" && !arg);
  KIT.go = function (name, arg) {
    KIT.inPlace(!choosing(name, arg));
    KIT.runLeave();
    KIT.stopSpeaking();
    document.querySelectorAll(".confetti").forEach((c) => c.remove());
    current = { name, arg };
    KIT.freeLang();
    document.documentElement.lang = KIT.lang();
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
  const quiet = () => ["title", "board", "crew"].includes(current.name) && !document.querySelector(".modal");
  KIT.midRound = () => !quiet();
  /* Another tab saved (shared/core.js): show the new stars. A round or an open box is left alone. */
  KIT.onSaveChanged = () => {
    if (quiet()) { KIT.buildTopbar(); KIT.rerender(); }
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
      KIT.soundMenu(),
      KIT.canSpeak ? KIT.toggleBtn("autoRead", t("read_auto")) : null
    );
    KIT.updateTopbar();
  };
  KIT.langButton = function () {
    return h("button", { type: "button", class: "tb-btn lang-btn", lang: KIT.lang() === "en" ? "es" : "en", onclick: () => {
      store.s.settings.lang = KIT.lang() === "en" ? "es" : "en";
      KIT.freeLang();
      document.documentElement.lang = store.s.settings.lang;
      store.save(); KIT.buildTopbar(); KIT.rerender();
    } }, t("other_lang"));
  };
  KIT.toggleBtn = function (key, label) {
    const b = h("button", { type: "button", class: "tb-btn toggle", "aria-pressed": String(!!store.s.settings[key]) });
    const render = () => { b.setAttribute("aria-pressed", String(!!store.s.settings[key])); b.textContent = label + ": " + t(store.s.settings[key] ? "on" : "off"); };
    b.addEventListener("click", () => { store.s.settings[key] = !store.s.settings[key]; store.save(); render(); if (key === "sound") sfx.tap(); KIT.soundChanged(); if (key === "autoRead" && !store.s.settings[key]) KIT.stopSpeaking(); });
    render();
    return b;
  };
  /* One Sound button that opens the switches, so the bar stays short. Escape or a choice anywhere else closes it. */
  KIT.soundMenu = function () {
    const rows = [["sound", "sound_fx"], ["background", "sound_bg"], ["music", "sound_music"]].map(([key, word]) => KIT.toggleBtn(key, t(word)));
    const pop = h("div", { class: "sound-pop", id: "soundPop", role: "group", "aria-label": t("sound"), hidden: true }, rows);
    const b = h("button", { type: "button", class: "tb-btn sound-btn", "aria-expanded": "false", "aria-controls": "soundPop", onclick: () => { sfx.tap(); show(pop.hidden); } }, t("sound"));
    const box = h("div", { class: "sound-menu" }, b, pop);
    const away = (e) => { if (!box.isConnected || !box.contains(e.target)) show(false); };
    const esc = (e) => { if (e.key === "Escape") { e.stopPropagation(); show(false); b.focus(); } };
    function show(open) {
      pop.hidden = !open; b.setAttribute("aria-expanded", String(open));
      const on = open ? "addEventListener" : "removeEventListener";
      document[on]("pointerdown", away, true); document[on]("focusin", away); document[on]("keydown", esc, true);
    }
    return box;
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
    if (lang) lang.hidden = current.name === "job" || current.name === "replay" || (current.name === "endless" && !!current.arg);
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
      h("p", {}, t(G.mini ? "reset_confirm" : "reset_confirm_short", { mini: t("mini_title") })),
      h("div", { class: "btn-row" },
        h("button", { type: "button", class: "btn primary", onclick: () => m.close() }, t("reset_keep")),
        h("button", { type: "button", class: "btn", onclick: () => { store.reset(); KIT.updateTopbar(); m.close(); } }, t("reset_erase")))));
  }

  function teacherInfo() {
    let m;
    m = KIT.modal(h("div", { class: "teacher" },
      h("h2", {}, t("teach_title")),
      G.teacherKeys.map((k) => h("p", { html: t(k) })),
      h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn primary", onclick: () => m.close() }, t("close")))));
  }

  /* ---------- Job board ----------
     Students choose by picture and name. Codes, Portrait of a Learner skills, and the level wait behind each card's
     Skills button (Chris, 2026-12-22). */
  function boardScreen(mount) {
    const nMet = store.badges(), total = G.careers.length;
    const fresh = KIT.JOBS.every((j) => store.jobStars(j) === 0);
    const card = (job, i) => {
      const id = job.id, name = t("job_" + id);
      return h("article", { class: "jb-card" },
        h("button", { type: "button", class: "jb-open", onclick: () => { sfx.tap(); KIT.go("job", id); } },
          h("span", { class: "jb-pic" }, KIT.placePic(id) || job.icon()),
          h("span", { class: "jb-name" }, name),
          h("span", { class: "jb-desc" }, t("job_" + id + "_desc"))),
        fresh && i === 0 ? h("span", { class: "badge" }, t("start_here")) : null,
        h("div", { class: "jb-foot" }, KIT.starRow(store.jobStars(id), 3),
          h("button", { type: "button", class: "skills-btn", "aria-label": t("skills_for", { name }), onclick: () => { sfx.tap(); KIT.skillsWindow(name, job.std, job.portrait || [], job.track); } }, t("skills_btn"))));
    };
    mount(h("section", { class: "jb board" },
      h("div", { class: "jb-head board-head" }, h("div", { class: "avatar" }, G.coach()),
        h("div", {}, h("h1", {}, t("board_title")), h("p", {}, t("board_intro")))),
      h("div", { class: "jb-jobs n" + G.jobs.length }, G.jobs.map(card)),
      h("div", { class: "jb-more" },
        h("button", { type: "button", class: "jb-tile team", onclick: () => { sfx.tap(); KIT.go("crew"); } },
          h("span", { class: "jb-faces" }, G.careers.slice(0, 4).map((c) => h("span", { class: "face" + (store.s.careers[c.id] ? "" : " shadow") }, (store.s.careers[c.id] ? KIT.cutout(c.id) : KIT.shadowOf(c.id)) || c.art()))),
          h("span", { class: "jb-txt" }, h("b", {}, t("crew_title")), h("span", {}, t("met_count", { n: nMet, total })))),
        miniCard(),
        KIT.modeStrip ? KIT.modeStrip() : null)));
  }

  /* What a job practices: opened from the Skills button on its card */
  KIT.skillsWindow = function (name, std, portrait, track) {
    let m;
    m = KIT.modal(h("div", { class: "skw" },
      h("h2", {}, t("skills_for", { name })),
      h("div", { class: "skw-cols" }, h("div", {}, h("h3", {}, t("skills_do")),
      h("ul", { class: "skw-list" }, std.map((c) => h("li", {}, h("span", { class: "skw-check", "aria-hidden": "true" }, "✓"), h("span", {}, t("std_" + c), h("small", {}, t("std_" + c + "_code"))))))),
      h("div", {}, portrait.length ? [h("h3", {}, t("por_title")), KIT.portraitItems(portrait)] : null,
      track && KIT.adapt ? h("p", { class: "skw-level" }, t("skills_level"), KIT.adapt.badge(track)) : null)),
      h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn primary", onclick: () => m.close() }, t("close")))), { cls: "skw-box" });
  };

  /* The career mini game's card (GAME.mini). It opens once the student has met their first career person.
     Until then it says how to open it. */
  function miniCard() {
    const M = G.mini;
    if (!M) return null;
    const open = store.miniOpen(), ms = store.s.mini || {};
    const body = [
      h("span", { class: "jb-minipic" }, KIT.placePic("mini") || M.icon()),
      h("span", { class: "jb-txt" },
        h("b", {}, t("mini_title")),
        h("span", {}, open ? t("mini_kicker") : t("jb_mini_locked")),
        open ? h("span", { class: "jb-pills" },
          h("span", { class: "coin-pill" }, KIT.coinIcon(), " " + (ms.coins ?? M.startCoins ?? 0), h("span", { class: "sr-only" }, " " + t("mini_coins_unit"))),
          ms.crates ? h("span", { class: "crate-pill" }, KIT.crateIcon(), " " + ms.crates, h("span", { class: "sr-only" }, " " + t("mini_crates_n", { n: ms.crates }))) : null) : null)
    ];
    return open ? h("a", { class: "jb-tile mini", href: M.url, onclick: () => sfx.tap() }, body, ms.crates ? h("span", { class: "badge" }, t("mini_new_crate")) : null)
      : h("div", { class: "jb-tile mini locked" }, body);
  }

  /* ---------- Career cards ----------
     Everyone stands in their workplace. Someone not unlocked yet shows as a shadow, with how to meet them.
     The words (what they do, skills, schools) are one tap away, in a window with room for them. */
  function crewScreen(mount) {
    const M = G.mini || {}, tools = M.tools || {};
    mount(h("section", { class: "cc" },
      h("div", { class: "cc-head" }, h("h1", {}, t("crew_title")), h("p", {}, t("crew_intro"))),
      h("div", { class: "cc-grid" + (G.careers.length > 4 ? " many" : "") }, G.careers.map((c) => {
        const open = store.s.careers[c.id], met = !!store.s.met[c.id], job = t("job_" + c.job);
        const line = !open ? t("who_how", { job }) : tools[c.id] ? t("gives_you", { tool: t("mini_tool_" + tools[c.id]) }) : t("job_" + c.job);
        return h("article", { class: "cc-card" + (open ? met ? " met" : " unmet" : " locked") },
          h("div", { class: "cc-pic" }, KIT.workplace(c.id, null, !open), met ? h("span", { class: "cc-badge", title: t("meet_met") }, KIT.badgeIcon()) : null),
          h("h2", {}, open ? t("c_" + c.id) : t("who_works")),
          h("p", { class: open ? "extra" : "" }, line),
          !open ? h("button", { type: "button", class: "btn", onclick: () => { sfx.tap(); KIT.go("job", c.job); } }, t("go_job", { job }))
            : met ? h("button", { type: "button", class: "btn", onclick: () => { sfx.tap(); careerWindow(c); } }, t("see_card"))
              : h("button", { type: "button", class: "btn primary", onclick: () => { sfx.tap(); KIT.meetCareer(c.id, () => KIT.rerender()); } }, t("meet_tap")));
      }))));
  }

  function careerWindow(c) {
    let m;
    const stamped = (((store.s.mini || {}).lessons || {})[c.id] || {}).path;
    const say = t("c_" + c.id) + ". " + t("c_" + c.id + "_desc") + " " + t("card_uses") + ": " + t("c_" + c.id + "_math") + ".";
    m = KIT.modal(h("div", { class: "cw" },
      h("div", { class: "cw-pic" }, KIT.workplace(c.id), h("span", { class: "cc-badge" }, KIT.badgeIcon())),
      h("div", { class: "cw-body" },
        h("div", { class: "cw-title" }, h("h2", {}, t("c_" + c.id)),
          KIT.canSpeak ? h("button", { type: "button", class: "speak", "aria-label": t("read_aloud"), title: t("read_aloud"), onclick: () => KIT.speak(say) }, KIT.speakerIcon()) : null),
        stamped ? h("p", { class: "crew-stamp" }, "★ " + t("mini_stamp")) : null,
        h("p", {}, t("c_" + c.id + "_desc")),
        h("h3", {}, t("card_uses")), h("p", {}, t("c_" + c.id + "_math")),
        h("h3", {}, t("card_school")),
        h("ul", {}, c.schools.map(([school, path]) => h("li", {}, h("b", {}, school), " ", path))),
        h("button", { type: "button", class: "btn primary", onclick: () => m.close() }, t("close")))), { cls: "cw-box" });
  }

  /* ---------- Start ---------- */
  KIT.start = function () {
    document.documentElement.lang = store.s.settings.lang;
    document.title = t("app_title");
    KIT.buildTopbar();
    /* The Career Phone's badge cards open a game at one place: #job=tile, #daily, #shift, or #crew. After that the page
       counts as the job board, so a reload goes there and not into a new round. */
    const at = /^#(?:job=(\w+)|(daily|shift|crew))$/.exec(location.hash);
    const open = at && (at[1] ? KIT.JOBS.includes(at[1]) && ["job", at[1]] : at[2] === "crew" ? ["crew"] : KIT.screens && KIT.screens.replay && ["replay", at[2]]);
    if (open) { history.replaceState(null, "", "#board"); KIT.go(...open); }
    else KIT.go(location.hash === "#board" ? "board" : "title");
    if ("speechSynthesis" in window) speechSynthesis.getVoices();
  };
})();
