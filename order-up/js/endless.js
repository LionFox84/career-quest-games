/* Endless Rush: the food truck rush with a line that never ends (Chris, 2026-12-26). It is the fifth tile on the job board,
   beside Endless Shift.
   The student picks the place, which picks the menu and the kind of question. Three customers stand at the window with more
   behind them, and the next one steps up when one is served. There is no clock. A wrong answer costs one of three order
   tickets, and the rush is over when they are gone. The best number of orders is kept in store.s.replay.rush.
   The rush itself is js/rush.js with o.endless. */
(function () {
  const { h, t, sfx, store } = KIT, LIVES = 3, PLACES = ["market", "ballpark", "fair"];
  const best = () => store.s.replay.rush || 0;
  const icon = () => h("span", { class: "er-ico", "aria-hidden": "true" }, KIT.art.food.taco(), KIT.art.food.burger(), KIT.art.food.smoothie());

  /* ---------- The tile on the job board ---------- */
  const strip = KIT.modeStrip;
  KIT.modeStrip = () => (strip() || []).concat(h("button", { type: "button", class: "jb-tile mode endless", onclick: () => { sfx.tap(); KIT.go("endless"); } },
    icon(), h("span", { class: "jb-txt" }, h("b", {}, t("er_title")), h("span", {}, best() ? t("er_best", { n: best() }) : t("er_short")))));

  /* ---------- The rules, and where to park ---------- */
  function intro(mount) {
    const rules = t("er_rules", { n: LIVES, lives: t("lives_name") });
    mount(h("section", { class: "mode-intro" }, h("div", { class: "mode-card er-card" },
      h("div", { class: "mode-head" }, icon(), h("div", {}, h("h1", {}, t("er_title")), best() ? h("p", { class: "mode-record" }, t("er_best", { n: best() })) : null)),
      h("div", { class: "mode-rules" }, h("p", {}, rules), KIT.canSpeak ? h("button", { type: "button", class: "speak", "aria-label": t("read_aloud"), onclick: () => KIT.speak(rules + " " + t("er_where")) }, KIT.speakerIcon()) : null),
      h("h2", { class: "er-where" }, t("er_where")),
      h("div", { class: "er-places" }, PLACES.map((id) => h("button", { type: "button", class: "er-place", onclick: () => { sfx.good(); KIT.go("endless", id); } }, h("span", { class: "er-pic" }, KIT.placePic(id) || KIT.art.food[KIT.kitchen.MENUS[id][0]]()), h("b", {}, t("er_at_" + id)), h("span", {}, t("er_do_" + id))))),
      h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn", onclick: () => KIT.go("board") }, t("to_board"))))));
    if (store.s.settings.autoRead) KIT.speak(t("er_title") + ". " + rules);
  }

  /* ---------- The rush ---------- */
  function play(mount, id) {
    const std = { market: ["4NFB4"], ballpark: ["4NFA2"], fair: ["4NFC7", "4NFC6"] }[id], before = best();
    const sh = KIT.JobShell({ id: "endless", title: t("er_title"), rounds: 1, standards: std, allStandards: [] });
    mount(sh.root); sh.root.classList.add("replay");
    const meta = (left, n) => sh.root.querySelector(".rounds").replaceChildren(
      h("span", { class: "lives", "aria-label": t("lives_left", { n: left, lives: t("lives_name") }) }, Array.from({ length: LIVES }, (_, i) => h("span", { class: "life" + (i < left ? "" : " lost") }, KIT.GAME.lifeIcon()))),
      h("span", { class: "round-text" }, KIT.ouMany("er_served", n)));
    let left = LIVES, served = 0;
    meta(left, served);
    KIT.rush(sh, {
      shift: id, menu: KIT.kitchen.MENUS[id], waves: [3], words: [t("er_go")], ask: { market: KIT.ouAsk.scoops, ballpark: KIT.ouAsk.cups, fair: KIT.ouAsk.prices }[id],
      endless: {
        lives: LIVES,
        /* A new best counts right away, so a student who leaves keeps it, the same as Endless Shift */
        served(n) { served = n; meta(left, n); if (n > best()) { store.s.replay.rush = n; store.save(); } },
        miss(n) { left = n; meta(n, served); },
        over: () => setTimeout(() => { if (sh.root.isConnected) sh.nextButton(t("see_results"), finish); }, 1000)
      }
    });

    function finish() {
      const crate = store.crate(), top = served > before;
      sfx.win(); KIT.confetti();
      let m;
      m = KIT.modal(h("div", { class: "finish replay-finish" },
        h("h2", {}, t("er_done")),
        h("div", { class: "big-score" }, h("b", {}, served), h("span", {}, t("er_done_label"))),
        h("p", { class: "finish-msg" }, top ? t("new_best") : t("er_best", { n: best() })),
        h("p", { class: "tip" }, t("er_tip")),
        crate ? h("p", { class: "crate-line" }, KIT.crateIcon(), " " + t("crate_note", { game: t("mini_title") })) : null,
        h("p", { class: "finish-std" }, h("b", {}, t("you_practiced") + " "), std.map((c, i) => [i ? ", " : "", h("span", { class: "nw" }, t("std_" + c + "_code"))])),
        KIT.portraitFor("endless").length ? h("div", { class: "finish-por" }, h("b", {}, t("por_grew")), KIT.portraitPills(KIT.portraitFor("endless"))) : null,
        h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn", onclick: () => { m.close(); KIT.go("endless", id); } }, t("try_again")), h("button", { type: "button", class: "btn primary", onclick: () => { m.close(); KIT.go("board"); } }, t("to_board")))), { cls: "finish-box", noEscape: true });
      KIT.announce(t("er_done") + " " + t("er_done_n", { n: served }));
    }
  }
  KIT.screens = Object.assign(KIT.screens || {}, { endless: (mount, id) => (id ? play(mount, id) : intro(mount)) });
})();
