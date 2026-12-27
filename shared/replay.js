/* Replay modes shared by every game:
   - Daily Job: 5 new jobs each day. The numbers come from the date, so every
     laptop gets the same jobs on the same day and a class can compare.
   - Endless Shift: keep taking jobs until 3 misses. Personal best saved on this laptop.
   - Rush order: optional timer that gives bonus speed stars. Running out of time
     never ends a game or costs anything.
   Each game provides KIT.gens: [{ id, min, make(R, level) }] (see js/replay-*.js).
   make() returns { std, secs, unit, answer, prompt, hints, reveal, good, example, draw(svg), after(svg, ok, sh) }.
   example() makes a problem like it with other numbers, for the coach's worked example (see askNumber in shared/ui.js).
   sh is the job screen, for a picture that needs sh.clearStage() before it is drawn again. */
(function () {
  const { h, s, t, sfx, store } = KIT;
  const G = KIT.GAME;
  const DAILY_LEVELS = [0, 0, 1, 1, 2];
  const LIVES = 3;

  /* ---------- Seeded random numbers ---------- */
  function rng(seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6D2B79F5) | 0;
      let x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
    return {
      next,
      int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
      pick: (arr) => arr[Math.floor(next() * arr.length)],
      shuffle(arr) { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
    };
  }
  function hash(str) { let x = 2166136261; for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  function today() {
    const d = KIT.replayDate ? new Date(KIT.replayDate + "T12:00:00") : new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function niceDate() {
    const [y, m, d] = today().split("-").map(Number);
    try { return new Date(y, m - 1, d).toLocaleDateString(KIT.lang() === "es" ? "es-US" : "en-US", { weekday: "long", month: "long", day: "numeric" }); }
    catch (e) { return today(); }
  }
  KIT.replay = { rng, hash, today };

  /* Pick the Daily Job's 5 jobs: easy to harder, each job type once when possible */
  function dailyPlan(R) {
    const used = [];
    return DAILY_LEVELS.map((lv) => {
      const fits = KIT.gens.filter((g) => g.min <= lv);
      const fresh = fits.filter((g) => !used.includes(g));
      const pool = fresh.length ? fresh : fits.filter((g) => g !== used[used.length - 1]);
      const gen = R.pick(pool);
      used.push(gen);
      return { gen, level: lv };
    });
  }
  /* Endless Shift difficulty follows the same rule as regular play: up after a streak, down after a miss */
  const SHIFT_STREAK = 3;

  const dailyToday = () => { const d = store.s.replay.daily; return d && d.date === today() ? d : null; };

  /* ---------- Icons ---------- */
  const icons = {
    daily: () => s("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" },
      s("rect", { x: 0, y: 0, width: 64, height: 64, rx: 14, fill: "#E3F2FD" }),
      s("rect", { x: 12, y: 16, width: 40, height: 38, rx: 6, fill: "#fff", stroke: "#2D6CDF", "stroke-width": 3 }),
      s("rect", { x: 12, y: 16, width: 40, height: 11, rx: 5, fill: "#2D6CDF" }),
      s("path", { d: "M22 11v10M42 11v10", stroke: "#1F2A44", "stroke-width": 4, "stroke-linecap": "round" }),
      s("path", { d: "M32 31 L35 38 L42 38 L36.5 42.5 L38.5 49.5 L32 45 L25.5 49.5 L27.5 42.5 L22 38 L29 38 Z", fill: "#FFC83D", stroke: "#E0A100", "stroke-width": 1.5 })),
    shift: () => s("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" },
      s("rect", { x: 0, y: 0, width: 64, height: 64, rx: 14, fill: "#FFF3E0" }),
      s("path", { d: "M32 32 C26 22 12 22 12 32 C12 42 26 42 32 32 C38 22 52 22 52 32 C52 42 38 42 32 32 Z", fill: "none", stroke: "#F28C28", "stroke-width": 6, "stroke-linejoin": "round" })),
    zap: () => s("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", class: "zap-ico" },
      s("path", { d: "M13 2 L4 14 H11 L10 22 L20 9 H13 Z", fill: "#FFC83D", stroke: "#B7791F", "stroke-width": 1.5, "stroke-linejoin": "round" }))
  };
  KIT.replayIcons = icons;

  /* ---------- Strip of extra modes under the job board ---------- */
  KIT.modeStrip = function () {
    if (!KIT.gens) return null;
    const d = dailyToday();
    const best = store.s.replay.best || 0;
    const btn = (mode, status, isNew) => h("button", { type: "button", class: "jb-tile mode " + mode, onclick: () => { sfx.tap(); KIT.go("mode", mode); } },
      h("span", { class: "mode-ico" }, icons[mode]()),
      h("span", { class: "jb-txt" }, h("b", {}, t(mode + "_title")), h("span", {}, status)),
      isNew ? h("span", { class: "badge" }, t("daily_new")) : null);
    return [
      btn("daily", d ? t("daily_status", { n: d.score, total: DAILY_LEVELS.length }) : t("daily_short"), !d),
      btn("shift", best ? t("shift_best", { n: best }) : t("shift_short"), false)];
  };

  /* ---------- Mode intro: rules, Rush order switch, Start ---------- */
  function intro(mount, mode) {
    const rushBtn = h("button", { type: "button", class: "rush-switch", role: "switch" });
    const renderRush = () => {
      const on = !!store.s.settings.rush;
      rushBtn.setAttribute("aria-checked", String(on));
      rushBtn.replaceChildren(h("span", { class: "sw", "aria-hidden": "true" }, h("i")), icons.zap(), h("span", { class: "rush-name" }, t("rush_label")), h("span", { class: "rush-state" }, t(on ? "on" : "off")));
    };
    rushBtn.addEventListener("click", () => { store.s.settings.rush = !store.s.settings.rush; store.save(); sfx.tap(); renderRush(); });
    renderRush();

    const d = dailyToday();
    const best = store.s.replay.best || 0;
    const info = mode === "daily"
      ? [h("p", { class: "mode-date" }, niceDate()),
         d ? h("p", { class: "mode-record" }, t("daily_status", { n: d.score, total: DAILY_LEVELS.length }) + (d.speed ? " · ⚡ " + d.speed : "")) : null]
      : [best ? h("p", { class: "mode-record" }, t("shift_best", { n: best })) : null];
    const rules = t(mode + "_rules", { n: LIVES, lives: t("lives_name") });
    mount(h("section", { class: "mode-intro" },
      h("div", { class: "mode-card" },
        h("div", { class: "mode-head" }, h("span", { class: "mode-ico big" }, icons[mode]()),
          h("div", {}, h("h1", {}, t(mode + "_title")), info)),
        h("div", { class: "mode-rules" },
          h("p", {}, rules),
          KIT.canSpeak ? h("button", { type: "button", class: "speak", "aria-label": t("read_aloud"), onclick: () => KIT.speak(rules + " " + t("rush_desc")) }, KIT.speakerIcon()) : null),
        h("div", { class: "rush-box" }, rushBtn, h("p", {}, t("rush_desc"))),
        h("div", { class: "btn-row" },
          h("button", { type: "button", class: "btn", onclick: () => KIT.go("board") }, t("to_board")),
          h("button", { type: "button", class: "btn primary big", onclick: () => { sfx.good(); KIT.go("replay", mode); } }, t("start"))))));
    if (store.s.settings.autoRead) KIT.speak(t(mode + "_title") + ". " + rules);
  }

  /* ---------- Playing a mode ---------- */
  function play(mount, mode) {
    const daily = mode === "daily";
    const rush = !!store.s.settings.rush;
    const R = daily ? rng(hash(G.id + ":" + today())) : rng((Math.random() * 4294967296) >>> 0);
    const plan = daily ? dailyPlan(R) : null;
    const total = daily ? plan.length : 0;
    let n = 0, right = 0, speed = 0, lives = LIVES, lastGen = null;
    let lv = 0, streak = 0, wrongNow = 0;
    const practiced = new Set(), bestBefore = store.s.replay.best || 0;

    const first = makeNext();
    const sh = KIT.JobShell({ id: mode, title: t(mode + "_title"), rounds: total || 1, standards: first.std, allStandards: [] });
    mount(sh.root);
    sh.root.classList.add("replay");
    const roundsEl = sh.root.querySelector(".rounds");
    const timerEl = rush ? h("div", { class: "rush-bar", "aria-hidden": "true" }, icons.zap(), h("div", { class: "rush-track" }, h("i")), h("span", { class: "rush-txt" })) : null;
    if (timerEl) sh.stage.append(timerEl);
    let timer = null;
    KIT.onLeave(() => timer && timer.stop());
    show(first);

    function makeNext() {
      if (daily) return plan[n].gen.make(R, plan[n].level);
      const pool = KIT.gens.filter((g) => g.min <= lv && g !== lastGen);
      lastGen = R.pick(pool);
      return lastGen.make(R, lv);
    }

    function meta() {
      if (daily) { sh.setRound(n); return; }
      roundsEl.replaceChildren(
        h("span", { class: "lives", "aria-label": t("lives_left", { n: lives, lives: t("lives_name") }) },
          Array.from({ length: LIVES }, (_, i) => h("span", { class: "life" + (i < lives ? "" : " lost") }, G.lifeIcon()))),
        h("span", { class: "round-text" }, t("job_n", { n: n + 1 })));
    }

    function show(p) {
      sh.clearStage(); sh.setFeedback(""); sh.setStandards(p.std);
      p.std.forEach((c) => practiced.add(c));
      wrongNow = 0;
      meta();
      p.draw(sh.svg);
      sh.setPrompt(p.prompt);
      if (rush) timer = startTimer(p.secs + (store.s.settings.autoRead || KIT.lang() !== "en" ? 15 : 0));
      sh.askNumber({
        unit: p.unit, digits: p.digits, answer: p.answer, hints: p.hints, reveal: p.reveal, good: p.good, example: p.example,
        tries: daily ? 3 : 2,
        onWrong: (n) => { if (p.miss) p.miss(n, sh.svg); if (daily) return false; wrongNow++; lives--; meta(); return lives <= 0; },
        done: (ok) => {
          const fast = timer ? timer.stop() : false;
          if (ok) right++;
          /* A new best counts right away, so a student who leaves in the middle of a shift keeps it. The crate waits for the end. */
          if (!daily && right > (store.s.replay.best || 0)) { store.s.replay.best = right; store.save(); }
          let note = "";
          if (!daily) {
            if (ok && wrongNow === 0) { streak++; if (streak >= SHIFT_STREAK && lv < 2) { lv++; streak = 0; note = ` <span class="lvl-msg up">${t("lvl_up_shift")}</span>`; } }
            else { streak = 0; if (!ok && lv > 0) lv--; }
          }
          if (ok && fast) { speed++; sh.setFeedback(p.good + ` <span class="zap-bonus">⚡ ${t("speed_star")}</span>` + note, "good", { again: true }); }
          else if (note) sh.setFeedback(p.good + note, "good", { again: true });
          if (p.after) p.after(sh.svg, ok, sh);
          n++;
          const over = daily ? n >= total : lives <= 0;
          setTimeout(() => sh.nextButton(over ? t("see_results") : t("next"), over ? finish : () => show(makeNext())), 900);
        }
      });
    }

    function startTimer(secs) {
      const fill = timerEl.querySelector(".rush-track i");
      const txt = timerEl.querySelector(".rush-txt");
      timerEl.classList.remove("out");
      fill.style.setProperty("transition", "none", "important"); fill.style.transform = "scaleX(1)";
      void fill.offsetWidth;
      // "important" keeps the clock moving even when reduced motion is on: it's information, not decoration
      fill.style.setProperty("transition", `transform ${secs}s linear`, "important");
      fill.style.transform = "scaleX(0)";
      txt.textContent = t("rush_go");
      const end = Date.now() + secs * 1000;
      let done = false;
      const id = setTimeout(() => { if (!done) { timerEl.classList.add("out"); txt.textContent = t("rush_out"); } }, secs * 1000);
      return {
        stop() {
          if (done) return false;
          done = true; clearTimeout(id);
          const fast = Date.now() < end;
          if (fast) txt.textContent = "⚡ " + t("speed_star");
          const cs = getComputedStyle(fill).transform;
          fill.style.setProperty("transition", "none", "important"); fill.style.transform = cs === "none" ? "scaleX(0)" : cs;
          return fast;
        }
      };
    }

    function finish() {
      const rp = store.s.replay;
      let isBest = false;
      const prev = daily ? dailyToday() : null;
      if (daily) {
        if (!prev) rp.days = (rp.days || 0) + 1;
        rp.daily = { date: today(), score: Math.max(right, prev ? prev.score : 0), speed: Math.max(speed, prev ? prev.speed || 0 : 0) };
      } else {
        isBest = right > bestBefore;
      }
      store.save();
      /* A finished Endless Shift, or the first Daily Job of the day, drops a supply crate into the career mini game */
      const gotCrate = prev ? false : store.crate();
      sfx.win(); KIT.confetti();
      let m;
      const codes = [...practiced];
      const content = h("div", { class: "finish replay-finish" },
        h("h2", {}, t(daily ? "daily_done" : "shift_done")),
        daily ? KIT.starRow(right, total) : h("div", { class: "big-score" }, h("b", {}, right), h("span", {}, t("jobs_done_label"))),
        h("p", { class: "finish-msg" }, daily ? t("daily_result", { n: right, total }) : (isBest ? t("new_best") : t("shift_best", { n: rp.best || right }))),
        rush ? h("p", { class: "speed-line" }, icons.zap(), " " + t("speed_total", { n: speed })) : null,
        h("p", { class: "tip" }, daily ? t("daily_tomorrow") : t("shift_tip")),
        gotCrate ? h("p", { class: "crate-line" }, KIT.crateIcon(), " " + t("crate_note", { game: t("mini_title") })) : null,
        h("p", { class: "finish-std" }, h("b", {}, t("you_practiced") + " "), codes.map((c, i) => [i ? ", " : "", h("span", { class: "nw" }, t("std_" + c + "_code"))])),
        KIT.portraitFor(mode).length ? h("div", { class: "finish-por" }, h("b", {}, t("por_grew")), KIT.portraitPills(KIT.portraitFor(mode))) : null,
        h("div", { class: "btn-row" },
          h("button", { type: "button", class: "btn", onclick: () => { m.close(); KIT.go("replay", mode); } }, t(daily ? "play_again" : "try_again")),
          h("button", { type: "button", class: "btn primary", onclick: () => { m.close(); KIT.go("board"); } }, t("to_board"))));
      m = KIT.modal(content, { cls: "finish-box", noEscape: true });
      KIT.announce(t(daily ? "daily_done" : "shift_done") + " " + (daily ? t("daily_result", { n: right, total }) : t("jobs_done_n", { n: right })));
    }
  }

  KIT.screens = Object.assign(KIT.screens || {}, { mode: intro, replay: play });
})();
