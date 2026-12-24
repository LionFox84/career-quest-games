/* The career mini game kit. One mini game per game (GAME.mini in the game's js/game.js), on its own page, so the
   main game's page does not grow. This file is loaded only by mini game pages, after shared/shell.js.

   What the kit gives every mini game:
   - coins:    KIT.mini.earn(n, key), spend(n, key), with every amount written to the season's ledger
   - ledger:   KIT.mini.ledger(o): start, earned, spent, and coins now, with an optional guess for bonus coins
   - shop:     KIT.mini.shop(o): a list of things to buy with coins
   - loan:     KIT.mini.loan(n): a player can never be stuck without coins. It is paid back from the next sale
   - crates:   supply crates dropped by the main game's rounds (KIT.store.crate in shared/core.js)
   - lessons:  KIT.mini.lessonMenu(id): each career person's three steps. Meet (in the main game) gives a tool,
               "Try my job" (the game supplies it) gives a cosmetic pack, "My path" (here) gives a gold tool and a stamp
   - closet:   KIT.mini.closet(): the player's look (4 to 6 preset looks) and the cosmetics earned so far
   - coach:    KIT.mini.say(html, o): the coach or a career person talks over the scene, read aloud like the main game
   - the page: KIT.mini.start(): top bar with the way back and the coin count, and the "not open yet" screen

   Rules the kit keeps (docs/GAMEPLAY.md section 12): no timers, a player cannot lose, coins never buy stars or
   career rewards, every word is in the strings files, and everything is saved in the game's own save under "mini". */
(function () {
  const { h, t, sfx, store } = KIT;
  const G = KIT.GAME, M = G.mini || {};

  /* ---------- Saved state ---------- */
  function S() {
    const m = store.s.mini || (store.s.mini = {});
    if (m.coins === undefined) m.coins = M.startCoins || 0;
    m.crates = m.crates || 0; m.loan = m.loan || 0;
    m.wear = m.wear || {}; m.lessons = m.lessons || {}; m.seen = m.seen || {}; m.game = m.game || {};
    if (!m.ledger) m.ledger = { start: m.coins, in: {}, out: {} };
    return m;
  }
  const save = () => store.save();
  const career = (id) => G.careers.find((c) => c.id === id);
  const speakIf = (text) => { if (store.s.settings.autoRead) KIT.speak(KIT.plain(text)); };

  /* ---------- Coins ---------- */
  let guessing = false;   // the ledger is asking how many coins there are, so no count on the page may show it
  const shown = () => (guessing ? "?" : S().coins);
  function refresh() {
    document.querySelectorAll(".coin-count").forEach((el) => { el.textContent = shown(); });
    document.querySelectorAll(".coin-pill[role=status]").forEach((el) => { el.setAttribute("aria-label", t("mini_coins_n", { n: shown() })); });
    if (mini.onChange) mini.onChange();
  }
  function bump() {
    document.querySelectorAll(".coin-pill.live").forEach((el) => { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); });
  }
  function earn(n, key) {
    if (!n) return;
    const m = S();
    m.coins += n; m.ledger.in[key] = (m.ledger.in[key] || 0) + n;
    save(); refresh(); bump();
  }
  function spend(n, key) {
    const m = S();
    if (n > m.coins) return false;
    if (n) { m.coins -= n; m.ledger.out[key] = (m.ledger.out[key] || 0) + n; save(); refresh(); }
    return true;
  }
  const coinPill = (live) => h("span", { class: "coin-pill" + (live ? " live" : ""), role: "status", "aria-label": t("mini_coins_n", { n: shown() }) },
    KIT.coinIcon(), h("b", { class: "coin-count" }, shown()));
  /* "5 coins" with the coin picture, for prices */
  const price = (n) => h("span", { class: "price" }, KIT.coinIcon(), h("b", {}, n));

  /* ---------- The coach (or a career person) talks over the scene ----------
     o: { who: a picture maker, title, button, onClose, more: [label, fn], quiet: do not read aloud, keep: stay open } */
  let sayEl = null, sayDone = null, sayFrom = null;
  function hush(silent) {
    if (!sayEl) return;
    const had = sayEl.contains(document.activeElement), back = sayFrom;
    sayEl.remove(); sayEl = null; sayFrom = null;
    if (had && back && back.isConnected) back.focus({ preventScroll: true });
    const fn = sayDone; sayDone = null;
    KIT.stopSpeaking();
    if (fn && !silent) fn();
  }
  function say(html, o) {
    o = o || {};
    hush(true);
    const stage = mini.stage;
    if (!stage) return;
    const text = h("div", { class: "guide-text", html });
    const words = () => KIT.speak((o.title ? o.title + ". " : "") + KIT.plain(text.innerHTML));
    const ok = h("button", { type: "button", class: "btn guide-ok" + (o.more ? "" : " primary"), onclick: () => { sfx.tap(); hush(); } }, o.button || t("guide_ok"));
    const more = o.more ? h("button", { type: "button", class: "btn primary guide-more", onclick: () => { sfx.tap(); const fn = o.more[1]; hush(true); fn(); } }, o.more[0]) : null;
    sayEl = h("div", { class: "guide mini-say", role: "group", "aria-label": t("guide_label") },
      h("div", { class: "guide-pic", "aria-hidden": "true" }, h("div", { class: "avatar" }, (o.who || G.coach)())),
      h("div", { class: "guide-bubble" },
        o.title ? h("div", { class: "guide-title" }, o.title) : null,
        text,
        h("div", { class: "guide-btns" },
          KIT.canSpeak ? h("button", { type: "button", class: "speak", "aria-label": t("read_aloud"), title: t("read_aloud"), onclick: words }, KIT.speakerIcon()) : null,
          ok, more)));
    sayDone = o.onClose || null;
    stage.append(sayEl);
    /* The keyboard goes to the message's own button, so a student who uses Tab does not have to go through the whole
       scene to reach it, and back to where it was afterward. Not while a window is open on top. */
    const el = sayEl, from = document.activeElement;
    sayFrom = from && from !== document.body ? from : null;
    setTimeout(() => { if (sayEl === el && !document.querySelector(".modal")) (more || ok).focus({ preventScroll: true }); }, 60);
    KIT.announce(text.innerHTML);
    if (!o.quiet && store.s.settings.autoRead) words();
    return sayEl;
  }
  /* A short note at the top of the scene that goes away by itself. Never the only sign of anything. */
  let toastEl = null, toastTimer = 0;
  function toast(html, kind) {
    const stage = mini.stage;
    if (!stage) return;
    clearTimeout(toastTimer);
    if (toastEl) toastEl.remove();
    toastEl = h("div", { class: "mini-toast " + (kind || ""), role: "status", html });
    stage.append(toastEl);
    KIT.announce(html);
    const el = toastEl;
    toastTimer = setTimeout(() => el.remove(), 2600);
  }

  /* ---------- Shop ----------
     o: { title, intro, who, items: () => [{ icon, name, desc, price, owned, locked (words saying how to unlock), buy() }] }
     The list is drawn again after every purchase, so prices and "owned" stay true. */
  function shop(o) {
    let m;
    const list = h("div", { class: "shop-list" });
    const draw = () => {
      list.replaceChildren(...o.items().map((it) => {
        const short = it.price - S().coins;
        const act = it.owned ? h("span", { class: "shop-tag owned" }, "✓ " + t("mini_owned"))
          : it.locked ? h("span", { class: "shop-tag locked" }, it.locked)
          : h("button", { type: "button", class: "btn primary shop-buy", disabled: short > 0, onclick: () => {
              if (!spend(it.price, it.key || "equip")) return;
              sfx.good(); it.buy(); save(); draw();
              KIT.announce(t("mini_bought", { name: it.name }));
            } }, t("mini_buy"), " ", price(it.price));
        return h("div", { class: "shop-item" + (it.locked ? " is-locked" : "") + (it.owned ? " is-owned" : "") },
          h("span", { class: "shop-ico" }, it.icon()),
          h("span", { class: "shop-txt" }, h("b", {}, it.name), h("span", {}, it.desc),
            !it.owned && !it.locked && short > 0 ? h("span", { class: "shop-short" }, t("mini_short", { n: short })) : null),
          act);
      }));
    };
    draw();
    const leave = () => { m.close(); if (o.onClose) o.onClose(); };
    m = KIT.modal(h("div", { class: "shop" },
      h("div", { class: "shop-head" }, h("h2", {}, o.title), coinPill(true)),
      o.intro ? h("p", { class: "shop-intro" }, o.intro) : null,
      list,
      h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn primary", onclick: leave }, t("mini_done")))), { cls: "mini-box", exit: leave });
    return m;
  }

  /* ---------- Loan: a player can never be stuck ----------
     No interest. It is paid back from what the next sales bring in (repay). */
  /* How much to lend: enough for what they are buying, in steps of the game's usual loan, so one loan is always enough */
  const loanFor = (need, step) => Math.max(1, Math.ceil((need - S().coins) / step)) * step;
  function loan(n) {
    const m = S();
    m.loan += n;
    earn(n, "loan");
  }
  function repay(income) {
    const m = S(), pay = Math.min(m.loan, income, m.coins);
    if (pay > 0) { m.loan -= pay; spend(pay, "loan_back"); }
    return pay;
  }

  /* ---------- Ledger: earned, spent, left ----------
     o: { title, bonus: coins for a right guess, onClose }. Shows every amount since newLedger() was last called.
     The player may guess the coins they have now (start + earned - spent) before looking. It is never required.
     While they can still guess, every coin count on the page shows "?". One ledger gives one guess: opening the
     same ledger again (after a refresh, when the count was in view) has no guess, so the bonus is paid once at most. */
  function newLedger() { const m = S(); m.ledger = { start: m.coins, in: {}, out: {} }; save(); }
  function ledger(o) {
    const m = S(), L = m.ledger, now = m.coins, bonus = L.asked ? 0 : o.bonus || 0;
    L.asked = true; save();
    const sum = (x) => Object.keys(x).reduce((a, k) => a + x[k], 0);
    const rows = (x, sign) => Object.keys(x).filter((k) => x[k]).map((k) => h("tr", { class: sign > 0 ? "in" : "out" }, h("th", { scope: "row" }, t("led_" + k)), h("td", {}, (sign > 0 ? "+ " : "− ") + x[k])));
    const total = h("td", { class: "led-now" }, "?");
    const work = h("div", { class: "led-work" });
    const msg = h("p", { class: "led-msg", role: "status" });
    let m2, np = null, tries = 0;
    const close = () => { if (np) np.disable(); m2.close(); if (o.onClose) o.onClose(); };
    const reveal = (won) => {
      guessing = false;
      total.textContent = now; total.classList.add("shown");
      if (np) { np.disable(); np = null; }
      const steps = t("led_steps", { start: L.start, earned: sum(L.in), spent: sum(L.out), now });
      msg.innerHTML = (won ? `<b>${t("led_right", { n: bonus })}</b> ` : "") + steps;
      if (won) { sfx.win(); earn(bonus, "bonus"); } else { sfx.tap(); refresh(); }
      KIT.announce(msg.innerHTML);
      work.replaceChildren(h("button", { type: "button", class: "btn primary big", onclick: close }, o.next || t("continue")));
      setTimeout(() => { const b = work.querySelector("button"); if (b) b.focus({ preventScroll: true }); }, 40);
    };
    const guess = () => {
      np = KIT.Numpad({ unit: t("mini_coins_unit"), onSubmit: (n) => {
        if (n === now) { reveal(true); return; }
        tries++; sfx.bad(); np.shake(); np.clear();
        if (tries >= 2) { reveal(false); return; }
        msg.textContent = t("led_hint");
        KIT.announce(msg.textContent);
      } });
      msg.textContent = t("led_ask");
      work.replaceChildren(np.el);
    };
    work.append(
      bonus ? h("button", { type: "button", class: "btn primary", onclick: () => { sfx.tap(); guess(); } }, t("led_guess"), " ", h("span", { class: "price" }, "+", KIT.coinIcon(), h("b", {}, bonus))) : null,
      h("button", { type: "button", class: "btn", onclick: () => reveal(false) }, t("led_show")));
    m2 = KIT.modal(h("div", { class: "ledger" },
      h("h2", {}, o.title),
      h("div", { class: "led-cols" },
        h("table", { class: "led-table" },
          h("tbody", {},
            h("tr", { class: "start" }, h("th", { scope: "row" }, t("led_start")), h("td", {}, L.start)),
            rows(L.in, 1), rows(L.out, -1),
            h("tr", { class: "now" }, h("th", { scope: "row" }, t("led_now")), total))),
        h("div", { class: "led-side" }, msg, work))), { cls: "mini-box ledger-box", noEscape: true });
    if (!bonus) reveal(false);
    else { guessing = true; refresh(); KIT.onLeave(() => { guessing = false; }); }
    return m2;
  }

  /* ---------- Career lessons ----------
     M.lessons[id] = { try(done): the game's hands-on task, pack: the cosmetic pack it gives }
     Step 1 (Meet) happens in the main game or by tapping the person here (KIT.meetCareer). */
  const lessonOf = (id) => (M.lessons || {})[id] || null;
  const done = (id) => S().lessons[id] || {};
  const has = (id) => store.has(id);
  /* How many gifts this person still has to give */
  function gifts(id) {
    if (!lessonOf(id)) return 0;
    if (!has(id)) return store.s.careers[id] ? 1 : 0;
    const d = done(id);
    return (d.try ? 0 : 1) + (d.path ? 0 : 1);
  }
  function reward(title, html, icon, after) {
    sfx.win(); KIT.confetti();
    let m;
    m = KIT.modal(h("div", { class: "reward" },
      h("div", { class: "reward-ico" }, icon),
      h("h2", {}, title),
      h("p", { html }),
      h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn primary big", onclick: () => { m.close(); if (after) after(); } }, t("mini_yay")))), { cls: "mini-box reward-box", noEscape: true });
    KIT.announce(title + " " + html);
    speakIf(title + ". " + html);
  }
  /* Step 3, "My path": every school and program that teaches this career, shown side by side.
     Students do not pick one school over another (Chris, 2026-12-13). */
  function myPath(id, after) {
    const c = career(id), name = t("c_" + id);
    let m;
    const next = h("button", { type: "button", class: "btn primary big" }, t("path_pick_btn"));
    const opts = h("ul", { class: "path-opts" }, c.schools.map(([school, program]) => h("li", { class: "path-opt" }, h("b", {}, school), h("span", {}, program))));
    next.addEventListener("click", () => {
      const d = S().lessons[id] = S().lessons[id] || {};
      d.path = true; save();
      m.close();
      const tool = (M.tools || {})[id];
      reward(t("path_done_title"), t("path_done", { name }) + (tool ? " " + t("path_gold", { tool: t("mini_tool_" + tool) }) : ""), h("span", { class: "gold-star" }, "★"), after);
    });
    const intro = t("path_intro", { name });
    m = KIT.modal(h("div", { class: "lesson path" },
      h("div", { class: "lesson-head" }, h("span", { class: "lesson-pic" }, c.art()), h("div", {}, h("h2", {}, t("path_title")), h("p", {}, intro))),
      h("p", { class: "path-ask" }, t("path_ask")),
      opts,
      h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn", onclick: () => m.close() }, t("mini_later")), next)), { cls: "mini-box" });
    speakIf(intro + " " + t("path_ask") + " " + c.schools.map((x) => x[0] + ", " + x[1]).join(". "));
  }
  /* The person's three steps, with what each one gives */
  function lessonMenu(id, after) {
    const c = career(id), L = lessonOf(id), name = t("c_" + id), tool = (M.tools || {})[id];
    if (!has(id)) { KIT.meetCareer(id, () => { if (mini.onMeet) mini.onMeet(id); if (after) after(); }); return; }
    let m;
    const d = done(id);
    const row = (n, title, gives, isDone, go) => h("div", { class: "step-row" + (isDone ? " done" : "") },
      h("span", { class: "step-n" }, isDone ? "✓" : n),
      h("span", { class: "step-txt" }, h("b", {}, title), h("span", {}, gives)),
      isDone ? h("span", { class: "shop-tag owned" }, t("mini_step_done"))
             : go ? h("button", { type: "button", class: "btn primary", onclick: () => { sfx.tap(); m.close(); go(); } }, t("start")) : null);
    const hello = t("lesson_hello", { name });
    m = KIT.modal(h("div", { class: "lesson" },
      h("div", { class: "lesson-head" }, h("span", { class: "lesson-pic" }, c.art()), h("div", {}, h("h2", {}, name), h("p", {}, hello))),
      row(1, t("lesson_meet"), tool ? t("lesson_gives", { what: t("mini_tool_" + tool) }) : "", true),
      L && L.try ? row(2, t("lesson_try"), t("lesson_gives", { what: t("pack_" + L.pack) }), !!d.try, () => L.try(() => {
        (S().lessons[id] = S().lessons[id] || {}).try = true; save();
        reward(t("lesson_try_done"), t("lesson_pack", { pack: t("pack_" + L.pack) }), L.packIcon ? L.packIcon() : c.art(), () => { if (mini.onReward) mini.onReward(id); if (after) after(); });
      })) : null,
      row(3, t("lesson_path"), t("lesson_gives", { what: t("lesson_gold") }), !!d.path, () => myPath(id, () => { if (mini.onReward) mini.onReward(id); if (after) after(); })),
      h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn", onclick: () => m.close() }, t("close")))), { cls: "mini-box" });
    speakIf(hello);
  }

  /* ---------- The closet: the player's look and cosmetics ----------
     M.closet = { looks: [..], slots: [{ id, items: [{ id, from: career id or null }] }], preview(look, wear, small) }
     An item with "from" is in that career's cosmetic pack, earned by their "Try my job" lesson. */
  const owns = (it) => !it.from || !!done(it.from).try || KIT.demo;
  function closet(after) {
    const C = M.closet, m0 = S();
    let m;
    const pic = h("div", { class: "closet-pic" });
    const draw = () => pic.replaceChildren(C.preview(m0.look || 0, m0.wear));
    const changed = () => { save(); draw(); if (mini.onLook) mini.onLook(); };
    const looks = h("div", { class: "closet-row looks", role: "group", "aria-label": t("closet_look") }, C.looks.map((lk, i) => h("button", {
      type: "button", class: "closet-opt", "aria-pressed": String((m0.look || 0) === i), "aria-label": t("closet_look_n", { n: i + 1 }),
      onclick: (e) => { sfx.tap(); m0.look = i; [...looks.children].forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); changed(); } }, C.preview(i, {}, true))));
    const slots = C.slots.map((sl) => {
      const rowEl = h("div", { class: "closet-row", role: "group", "aria-label": t("closet_" + sl.id) });
      sl.items.forEach((it) => {
        const mine = owns(it), on = (m0.wear[sl.id] || sl.items[0].id) === it.id;
        rowEl.append(h("button", { type: "button", class: "closet-opt item" + (mine ? "" : " is-locked"), "aria-pressed": String(on), disabled: !mine,
          onclick: (e) => { sfx.tap(); m0.wear[sl.id] = it.id; [...rowEl.children].forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); changed(); } },
          h("b", {}, t("wear_" + it.id)),
          mine ? null : h("span", { class: "closet-lock" }, t("closet_from", { name: t("c_" + it.from) }))));
      });
      return h("div", { class: "closet-slot" }, h("h3", {}, t("closet_" + sl.id)), rowEl);
    });
    draw();
    const leave = () => { m.close(); if (after) after(); };
    m = KIT.modal(h("div", { class: "closet" },
      h("h2", {}, t("closet_title")),
      h("div", { class: "closet-cols" },
        pic,
        h("div", { class: "closet-side" }, h("div", { class: "closet-slot" }, h("h3", {}, t("closet_look")), looks), slots)),
      h("div", { class: "btn-row" }, h("button", { type: "button", class: "btn primary", onclick: leave }, t("mini_done")))), { cls: "mini-box closet-box", exit: leave, noEscape: !!(after && m0.look === undefined) });
    if (m0.look === undefined) { m0.look = 0; changed(); }
    return m;
  }

  /* ---------- The page ---------- */
  function topbar() {
    const bar = document.getElementById("topbar");
    bar.replaceChildren(...[
      h("a", { class: "tb-btn hub-btn", href: M.back || "index.html#board" }, "‹ " + t("job_board")),
      h("span", { class: "brand" }, h("span", { class: "brand-hat" }, M.icon ? M.icon() : G.brandIcon()), h("span", { class: "brand-name" }, t("mini_title"))),
      h("div", { class: "tb-spacer" }),
      store.miniOpen() ? coinPill(true) : null,
      KIT.langButton(),
      KIT.toggleBtn("sound", t("sound")),
      KIT.canSpeak ? KIT.toggleBtn("autoRead", t("read_auto")) : null].filter(Boolean));
  }
  /* Opened before any career person has been met: say how to open it */
  function lockedScreen(mount) {
    mount(h("section", { class: "mode-intro" },
      h("div", { class: "mode-card mini-locked" },
        h("div", { class: "mode-head" }, h("span", { class: "mode-ico big" }, M.icon ? M.icon() : null), h("div", {}, h("h1", {}, t("mini_title")), h("p", { class: "mode-record" }, t("locked")))),
        h("div", { class: "mode-rules" }, h("p", {}, t("mini_locked"))),
        h("div", { class: "btn-row" }, h("a", { class: "btn primary big", href: M.back || "index.html#board" }, t("job_board"))))));
  }
  function start() {
    document.documentElement.lang = store.s.settings.lang;
    document.title = t("mini_title") + " · " + t("app_title");
    KIT.buildTopbar = topbar;
    KIT.updateTopbar = () => {};
    KIT.midRound = () => true;
    KIT.onSaveChanged = refresh;   // another tab saved (shared/core.js): show the new coins and crates
    KIT.screens = Object.assign(KIT.screens || {}, { locked: lockedScreen });
    S();
    topbar();
    KIT.go(store.miniOpen() ? "mini" : "locked");
    if ("speechSynthesis" in window) speechSynthesis.getVoices();
  }

  const mini = KIT.mini = {
    cfg: M, S, save, stage: null,
    earn, spend, refresh, coinPill, price,
    say, hush, toast,
    shop, loan, loanFor, repay, ledger, newLedger,
    has, gifts, lessonMenu, lessonDone: done, owns, closet,
    reward, start
  };
})();
