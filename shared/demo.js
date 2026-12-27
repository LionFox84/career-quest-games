/* Demo mode, for presenting and playtesting (not for students).
   The Demo button sits in the top corner of the game chooser and every game. One tap switches
   demo mode on or off for every game, and the page reloads in the new mode.
   While demo mode is on:
   - every game plays from a separate demo save (see shared/core.js), so a student's real
     stars, crew, and levels are never changed, and turning demo mode off brings them back
   - every crew card is unlocked, even after Reset progress
   - each job board gets a "Demo controls" panel: start any round, and set skill levels
   - a Scenes button in the top corner lists every scene by name and jumps straight to it, from any screen.
     On the game chooser it lists every game. A jump is also an address, such as
     valley-grower/index.html#scene=fall.3 (the port), so reloading the page comes back to the same scene.
     To add a scene to the list: a job that can start on a later round goes in ROUND_JUMP, and each round
     gets a name (demo_s_<job>_<round>) in the words below.
   Loaded after shared/shell.js in each game, and after hub/hub.js on the game chooser. */
(function () {
  const { h, t, store } = KIT;
  const G = window.GAME || null;
  /* Jobs that can start on round 2 or 3 (KIT.demoRound). The others start at the beginning. */
  const ROUND_JUMP = { fence: 3, tile: 3, house: 2, spring: 3, summer: 3, fall: 3, code: 3, sprite: 3, robot: 3, market: 3, ballpark: 3, fair: 3, align: 3, rig: 3, crash: 3 };
  /* The short names the game chooser's words use for each game folder (g_bic, g_vg, ...) */
  const SHORT = { "build-it-crew": "bic", "valley-grower": "vg", "signal-squad": "ss", "clinic-rush": "cr", "order-up": "ou" };

  KIT_addStrings({
    en: {
      demo_btn: "Demo: {state}",
      demo_tip_on: "Turn on demo mode: unlock everything, with a separate save.",
      demo_tip_off: "Turn off demo mode and go back to the real saved progress.",
      demo_switching: "Switching…",
      demo_title: "Demo controls",
      demo_note: "Demo mode is on: every crew card is unlocked and progress is saved separately, so students' real progress is safe. Start any round, or set a skill's level before you play.",
      demo_round: "Round {n}",
      demo_play: "Play",
      demo_level: "Level:",
      demo_level_set: "{job} level set to {name}.",
      demo_all: "All skills",
      demo_all_hint: "Sets every math and word skill at once.",
      demo_scenes: "Scenes",
      demo_scenes_title: "Jump to a scene",
      demo_scenes_note: "Choose a scene to go straight to it. To set a skill's level first, use Demo controls on the job board.",
      demo_scenes_all: "Scenes in every game",
      demo_s_start: "From the start",
      demo_s_more: "More screens",
      demo_s_title: "Title screen", demo_s_board: "Job board", demo_s_crew: "Career cards", demo_s_mini: "Career mini game",
      demo_s_fence_1: "Build the fence", demo_s_fence_2: "Side lengths", demo_s_fence_3: "Missing side",
      demo_s_tile_1: "Tile the floor", demo_s_tile_2: "Rows and columns", demo_s_tile_3: "Missing side",
      demo_s_house_1: "Design the house", demo_s_house_2: "Braces and shake test",
      demo_s_spring_1: "Plant the field", demo_s_spring_2: "Add fractions", demo_s_spring_3: "Equivalent fractions",
      demo_s_summer_1: "Plant parts", demo_s_summer_2: "The water's trip", demo_s_summer_3: "Share the canal water",
      demo_s_fall_1: "Load the truck", demo_s_fall_2: "Farmers market", demo_s_fall_3: "The port",
      demo_s_code_1: "Read the light code", demo_s_code_2: "Send a number", demo_s_code_3: "Code to picture",
      demo_s_sprite_1: "Mirror the sprite", demo_s_sprite_2: "Lines of symmetry", demo_s_sprite_3: "Animation pattern",
      demo_s_robot_1: "Write the code", demo_s_robot_2: "Fix the bug", demo_s_robot_3: "Battery problem"
    },
    es: {
      demo_btn: "Demo: {state}",
      demo_tip_on: "Activar el modo de demostración: todo desbloqueado, con progreso aparte.",
      demo_tip_off: "Desactivar el modo de demostración y volver al progreso real.",
      demo_switching: "Cambiando…",
      demo_title: "Controles de demostración",
      demo_note: "El modo de demostración está activado: todas las tarjetas del equipo están desbloqueadas y el progreso se guarda aparte, así que el progreso real de los estudiantes está a salvo. Empieza cualquier ronda o escoge el nivel de una destreza antes de jugar.",
      demo_round: "Ronda {n}",
      demo_play: "Jugar",
      demo_level: "Nivel:",
      demo_level_set: "Nivel de {job}: {name}.",
      demo_all: "Todas las destrezas",
      demo_all_hint: "Cambia todas las destrezas de matemáticas y palabras a la vez.",
      demo_scenes: "Escenas",
      demo_scenes_title: "Ir a una escena",
      demo_scenes_note: "Elige una escena para ir directo a ella. Para escoger antes el nivel de una destreza, usa los Controles de demostración en la lista de trabajos.",
      demo_scenes_all: "Escenas de todos los juegos",
      demo_s_start: "Desde el principio",
      demo_s_more: "Más pantallas",
      demo_s_title: "Pantalla de inicio", demo_s_board: "Lista de trabajos", demo_s_crew: "Tarjetas de carreras", demo_s_mini: "Minijuego de carreras",
      demo_s_fence_1: "Arma la cerca", demo_s_fence_2: "Medidas de los lados", demo_s_fence_3: "El lado que falta",
      demo_s_tile_1: "Cubre el piso", demo_s_tile_2: "Filas y columnas", demo_s_tile_3: "El lado que falta",
      demo_s_house_1: "Diseña la casa", demo_s_house_2: "Refuerzos y prueba de temblor",
      demo_s_spring_1: "Siembra el campo", demo_s_spring_2: "Suma fracciones", demo_s_spring_3: "Fracciones equivalentes",
      demo_s_summer_1: "Partes de la planta", demo_s_summer_2: "El viaje del agua", demo_s_summer_3: "Reparte el agua del canal",
      demo_s_fall_1: "Carga el camión", demo_s_fall_2: "Mercado de agricultores", demo_s_fall_3: "El puerto",
      demo_s_code_1: "Lee el código de luces", demo_s_code_2: "Envía un número", demo_s_code_3: "Del código al dibujo",
      demo_s_sprite_1: "Refleja el sprite", demo_s_sprite_2: "Líneas de simetría", demo_s_sprite_3: "Patrón de animación",
      demo_s_robot_1: "Escribe el código", demo_s_robot_2: "Corrige el error", demo_s_robot_3: "Problema de la batería"
    }
  });

  /* ---------- The Demo button (one tap switches; the page reloads in the new mode) ---------- */
  function demoButton() {
    const on = KIT.demo;
    return h("button", {
      type: "button", class: "tb-btn demo-btn-tb" + (on ? " is-on" : ""), "aria-pressed": String(on), title: t(on ? "demo_tip_off" : "demo_tip_on"),
      onclick: (e) => {
        e.currentTarget.textContent = t("demo_switching");
        store.s.settings.demo = !on;
        store.save();
        location.reload();
      }
    }, "🎬 " + t("demo_btn", { state: t(on ? "on" : "off") }));
  }
  function addButton() {
    const bar = document.getElementById("topbar");
    if (!bar || !bar.children.length || bar.querySelector(".demo-btn-tb")) return;
    if (KIT.demo) bar.append(h("button", { type: "button", class: "tb-btn demo-scenes-tb", onclick: () => { KIT.sfx.tap(); scenesMenu(); } }, "📍 " + t("demo_scenes")));
    bar.append(demoButton());
  }

  /* ---------- Scenes: jump straight to any scene (demo mode only) ----------
     A scene is named "fall.3" (a job and a round), "morning" (a job from its start), "daily", "shift",
     "title", "board", or "crew". On a game's own page the jump happens in place. From the game chooser,
     a mini game, or another game it opens that game's page with #scene=<name>, which KIT.start reads below. */
  const onMini = document.body.classList.contains("mini");
  const inGame = !!(G && KIT.jobs && !onMini);
  let jumped = null;   // the scene a jump just asked for, so the address can remember it
  const setHash = (hash) => { try { history.replaceState(null, "", location.pathname + location.search + hash); } catch (e) {} };
  function runScene(id) {
    const [a, r] = String(id).split(".");
    jumped = id;
    if (a === "title" || a === "board" || a === "crew") KIT.go(a);
    else if ((a === "daily" || a === "shift") && KIT.screens && KIT.screens.replay) KIT.go("replay", a);
    else if (KIT.jobs[a]) { KIT.demoRound = Math.min(ROUND_JUMP[a] || 1, Math.max(1, parseInt(r, 10) || 1)) - 1; KIT.go("job", a); }
    else KIT.go("board");
    jumped = null;
  }
  function scenesMenu() {
    let m;
    const games = G ? [G] : (window.CQ_GAMES || []).filter((g) => g && g.jobs && SHORT[g.id]);
    const jump = (g, id) => () => {
      KIT.sfx.tap();
      if (G && G.id === g.id && inGame) { m.close(); runScene(id); }
      else location.href = (G ? "" : g.id + "/") + "index.html#scene=" + id;
    };
    const btn = (g, id, label) => h("button", { type: "button", class: "btn demo-btn", onclick: jump(g, id) }, label);
    const icon = (job) => { try { return job.icon(); } catch (e) { return ""; } };
    const section = (g) => [
      G ? null : h("h3", { class: "demo-game" }, t("g_" + SHORT[g.id])),
      g.jobs.map((job) => h("div", { class: "demo-job demo-scene" },
        h("span", { class: "demo-ico" }, icon(job)),
        h("span", { class: "demo-name" }, t((G ? "job_" : "hb_job_") + job.id)),
        h("div", { class: "demo-btns" }, ROUND_JUMP[job.id]
          ? Array.from({ length: ROUND_JUMP[job.id] }, (_, r) => btn(g, job.id + "." + (r + 1), (r + 1) + " · " + t("demo_s_" + job.id + "_" + (r + 1))))
          : btn(g, job.id, t("demo_s_start"))))),
      h("div", { class: "demo-job demo-scene" },
        h("span", { class: "demo-ico" }, "🎬"),
        h("span", { class: "demo-name" }, t("demo_s_more")),
        h("div", { class: "demo-btns" },
          btn(g, "title", t("demo_s_title")), btn(g, "board", t("demo_s_board")), btn(g, "crew", t("demo_s_crew")),
          btn(g, "daily", t("daily_title")), btn(g, "shift", t("shift_title")),
          g.mini ? h("a", { class: "btn demo-btn", href: (G ? "" : g.id + "/") + g.mini.url, onclick: () => KIT.sfx.tap() }, t("demo_s_mini")) : null))
    ];
    m = KIT.modal(h("div", { class: "demo-scenes" },
      h("h2", {}, "📍 " + t("demo_scenes_title")),
      h("p", { class: "demo-note" }, t("demo_scenes_note")),
      games.map(section),
      h("div", { class: "btn-row" },
        G ? h("a", { class: "btn", href: (G.hubUrl || "../index.html") + "#scenes", onclick: () => KIT.sfx.tap() }, t("demo_scenes_all")) : null,
        h("button", { type: "button", class: "btn primary", onclick: () => m.close() }, t("close")))), { cls: "demo-scenes-box" });
  }
  if (KIT.demo) {
    /* A game opened with #scene=<name> starts on that scene */
    const start = KIT.start;
    if (start && inGame) KIT.start = function () {
      const at = /^#scene=([\w.]+)$/.exec(location.hash);
      start.apply(this, arguments);
      if (at) runScene(at[1]);
    };
    /* The game chooser opened with #scenes (the "Scenes in every game" button) shows the list right away */
    if (!G && location.hash === "#scenes") { setHash(""); scenesMenu(); }
  }
  const build = KIT.buildTopbar;
  if (build) KIT.buildTopbar = function () { build.apply(this, arguments); addButton(); };
  addButton();
  if (KIT.demo) document.body.classList.add("demo-on");

  /* ---------- Everything below runs only in demo mode, inside a game ---------- */
  if (KIT.demo && G && G.careers) {
    const unlockAll = () => store.unlock(G.careers.map((c) => c.id));
    unlockAll();
    const reset = store.reset.bind(store);
    store.reset = function () { reset(); unlockAll(); };

    const lvlBtns = (tracks, lv, label) => [0, 1, 2, 3].map((l) => h("button", {
      type: "button", class: "demo-lvl" + (l === lv ? " on" : ""), "aria-pressed": String(l === lv),
      onclick: () => {
        tracks.forEach((tr) => (store.s.adapt[tr] = { level: l, streak: 0 }));
        store.save(); KIT.sfx.tap();
        KIT.rerender();
        KIT.announce(t("demo_level_set", { job: label, name: t("lvl_" + l) }));
      }
    }, t("lvl_" + l)));

    const panel = () => {
      const row = (job) => {
        const n = ROUND_JUMP[job.id];
        const play = (r) => () => { KIT.sfx.tap(); KIT.demoRound = r; KIT.go("job", job.id); };
        return h("div", { class: "demo-job" },
          h("span", { class: "demo-ico" }, job.icon()),
          h("span", { class: "demo-name" }, t("job_" + job.id)),
          h("div", { class: "demo-btns" }, n
            ? Array.from({ length: n }, (_, r) => h("button", { type: "button", class: "btn demo-btn", title: t("demo_s_" + job.id + "_" + (r + 1)), onclick: play(r) }, t("demo_round", { n: r + 1 })))
            : h("button", { type: "button", class: "btn demo-btn", onclick: play(0) }, t("demo_play"))),
          job.track ? h("div", { class: "demo-lvls", role: "group", "aria-label": t("demo_level") + " " + t("job_" + job.id) },
            h("span", { class: "demo-lbl" }, t("demo_level")), lvlBtns([job.track], KIT.adapt.level(job.track), t("job_" + job.id))) : null);
      };
      /* Games with many small skills (Clinic Rush) list them in GAME.demoTracks and get one row that sets them all */
      let all = null;
      if (G.demoTracks) {
        const lvs = G.demoTracks.map((tr) => KIT.adapt.level(tr));
        const same = lvs.every((v) => v === lvs[0]) ? lvs[0] : null;
        all = h("div", { class: "demo-job demo-all" },
          h("span", { class: "demo-ico" }, "🎚️"),
          h("span", { class: "demo-name" }, t("demo_all")),
          h("span", { class: "demo-hint" }, t("demo_all_hint")),
          h("div", { class: "demo-lvls", role: "group", "aria-label": t("demo_level") + " " + t("demo_all") },
            h("span", { class: "demo-lbl" }, t("demo_level")), lvlBtns(G.demoTracks, same, t("demo_all"))));
      }
      return h("section", { class: "demo-panel", id: "demoPanel", "aria-label": t("demo_title") },
        h("h2", { class: "modes-title" }, "🎬 " + t("demo_title")),
        h("p", { class: "demo-note" }, t("demo_note")),
        G.jobs.map(row), all);
    };

    const go = KIT.go;
    KIT.go = function (name, arg) {
      go(name, arg);
      /* The address remembers a scene jump, so reloading the page comes back to it. Moving on clears it. */
      if (inGame) setHash(jumped && jumped !== "title" ? "#scene=" + jumped : name === "board" ? "#board" : "");
      if (name !== "board") return;
      const board = document.querySelector("#screen .board");
      if (!board) return;
      const pn = panel();
      board.append(pn);
      const head = board.querySelector(".board-head");
      if (head) head.append(h("button", { type: "button", class: "btn demo-jump", onclick: () => { KIT.sfx.tap(); pn.scrollIntoView({ behavior: "smooth", block: "start" }); } }, "🎬 " + t("demo_title") + " ↓"));
    };
  }

  const css = `
.demo-btn-tb, .demo-scenes-tb { white-space: nowrap; }
/* The game chooser's corner holds two rows of buttons, so they are a little smaller while demo mode adds two more.
   Sized so the Spanish labels (the longest) still fit in two rows and stay off the game panel. */
body.demo-on.hub-page #topbar { gap: 6px; }
body.demo-on.hub-page .tb-btn { padding: 6px 7px; font-size: 13px; white-space: nowrap; }
.modal-box.demo-scenes-box { max-width: 900px; }
.demo-scenes h2 { margin: 0 0 6px; font-size: 26px; }
.demo-scenes .demo-game { margin: 16px 0 2px; font-size: 21px; }
.demo-scenes .demo-scene { grid-template-columns: 44px 210px 1fr; }
.demo-scenes .btn-row { margin-top: 14px; }
.demo-scenes a.btn { color: inherit; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; }
.demo-btn-tb.is-on { background: #FFD54F; color: #1F2A44; border-color: #FFD54F; font-weight: 900; }
body.demo-on #topbar { box-shadow: inset 0 -5px 0 #FFD54F; }
.board-head .demo-jump { margin-left: auto; align-self: center; white-space: nowrap; }
.demo-panel { margin-top: 18px; padding: 14px 18px; border: 3px dashed #B8860B; border-radius: 16px; background: #FFFDF0; }
.demo-note { margin: 0 0 10px; color: var(--ink-soft); font-size: 16px; }
.demo-job { display: grid; grid-template-columns: 44px 190px auto 1fr; align-items: center; gap: 12px; padding: 8px 0; border-top: 1px solid #E8DCC8; }
.demo-ico svg { width: 40px; height: 40px; display: block; }
.demo-ico { font-size: 28px; text-align: center; }
.demo-name { font-weight: 900; font-size: 18px; }
.demo-hint { color: var(--ink-soft); font-size: 15px; }
.demo-btns { display: flex; gap: 8px; flex-wrap: wrap; }
.demo-btn { min-height: 44px; padding: 6px 14px; font-size: 16px; }
.demo-lvls { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; justify-content: flex-end; }
.demo-lbl { font-weight: 700; color: var(--ink-soft); margin-right: 2px; }
.demo-lvl { min-height: 40px; padding: 4px 12px; border-radius: 999px; border: 2px solid #B0A08A; background: #fff; font: inherit; font-size: 15px; cursor: pointer; }
.demo-lvl.on { background: #2E7D32; border-color: #2E7D32; color: #fff; font-weight: 800; }
@media (max-width: 1100px) { .demo-job { grid-template-columns: 44px 1fr; } .demo-btns, .demo-lvls, .demo-hint { grid-column: 1 / -1; justify-content: flex-start; } }`;
  document.head.append(h("style", {}, css));
})();
