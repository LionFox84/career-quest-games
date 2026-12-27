/* Shared pieces: number pad, standards chip, job layout, modal, finish screen. */
(function () {
  const { h, s, t, sfx, store } = KIT;

  /* ---------- On-screen number pad (also takes keyboard digits) ---------- */
  /* o.digits: how many digits can be typed, 4 unless a game asks for more. Then the number also gets its commas. */
  KIT.Numpad = function (o) {
    let val = "";
    let disabled = false, locked = false, lockedAt = 0;
    const out = h("output", { class: "np-value", "aria-label": t("np_label") });
    const unit = h("span", { class: "np-unit" }, o.unit || "");
    const display = h("div", { class: "np-display" }, out, unit);
    const pad = h("div", { class: "np-keys" });
    const render = () => { out.textContent = val.replace(/\B(?=(\d{3})+$)/g, o.digits ? "," : "") || "?"; display.classList.toggle("empty", !val); };
    const press = (k) => {
      if (disabled) return;
      /* The coach is talking: the first tap sends the coach away. A number still counts, so typing 24 gives 24. */
      if (locked) {
        if (k === "ok" && performance.now() - lockedAt < KIT.SECOND_CLICK) return;   // the second half of a double click on Check
        if (o.onLocked) o.onLocked();
        if (locked || k === "del" || k === "ok") return;
      }
      if (k === "del") val = val.slice(0, -1);
      else if (k === "ok") { if (val) o.onSubmit(parseInt(val, 10)); return; }
      else if (val.length < (o.digits || 4)) val = (val === "0" ? "" : val) + k;
      sfx.tap(); calm(); render();
    };
    const calm = () => display.classList.remove("shake");   // the red box is for the last answer, not the next one
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "del", "0", "ok"].forEach((k) => {
      const label = k === "del" ? "⌫" : k === "ok" ? t("np_check") : k;
      pad.append(h("button", { type: "button", class: "np-key" + (k === "ok" ? " ok" : k === "del" ? " del" : ""), "aria-label": k === "del" ? t("np_erase") : null, onclick: () => press(k) }, label));
    });
    /* Enter means Check after a number is clicked or typed. A button that was clicked keeps the keyboard's attention and would
       take the Enter for itself, so let go of it. A student who moves with Tab can still press the button they are on. */
    const letGo = () => { const a = document.activeElement; if (a && a.tagName === "BUTTON") a.blur(); };
    pad.addEventListener("mousedown", (e) => { e.preventDefault(); letGo(); });
    const onKey = (e) => {
      if (disabled || e.target.closest && e.target.closest("input,textarea")) return;
      if (/^[0-9]$/.test(e.key)) { letGo(); press(e.key); }
      else if (e.key === "Backspace") { e.preventDefault(); press("del"); }
      else if (e.key === "Enter" && !(e.target.tagName === "BUTTON")) press("ok");
    };
    document.addEventListener("keydown", onKey);
    KIT.onLeave(() => document.removeEventListener("keydown", onKey));
    render();
    const tag = h("div", { class: "np-tag", hidden: true }, t("guide_practice"));
    const el = h("div", { class: "numpad" }, tag, display, pad);
    return {
      el,
      clear() { val = ""; render(); },
      shake() { calm(); void display.offsetWidth; display.classList.add("shake"); },
      disable() { disabled = true; el.classList.add("done"); document.removeEventListener("keydown", onKey); },
      setValue(v) { val = String(v); render(); },
      /* Pause the pad while the coach is talking over the scene */
      lock(on) { if (on && !locked) lockedAt = performance.now(); locked = !!on; el.classList.toggle("locked", locked); },
      setUnit(u) { unit.textContent = u || ""; },
      /* Mark the pad as answering the coach's practice question, not the real one */
      practice(on) { el.classList.toggle("practice", !!on); tag.hidden = !on; }
    };
  };

  /* ---------- Standards chip: small, tap to open, never blocks play ---------- */
  KIT.standardsChip = function (codes, portrait) {
    portrait = portrait || [];
    const wrap = h("div", { class: "std" });
    const btn = h("button", { type: "button", class: "std-btn", "aria-expanded": "false" },
      h("span", { class: "std-ico", "aria-hidden": "true" }, "✓"),
      h("span", {}, t("std_btn")),
      h("span", { class: "std-codes" }, t("std_" + codes[0] + "_code").replace(/^\S+\s/, "") + (codes.length > 1 ? " +" + (codes.length - 1) : "")),
      portrait.length ? h("span", { class: "std-por", "aria-hidden": "true" }, portrait.map((id) => h("i", { style: `background:${KIT.PORTRAIT[id].color}` }))) : null);
    const pop = h("div", { class: "std-pop", hidden: true, role: "region", "aria-label": t("std_title") },
      h("div", { class: "std-pop-title" }, t("std_title")),
      codes.map((c) => h("div", { class: "std-item" }, h("b", {}, t("std_" + c + "_code")), h("span", {}, t("std_" + c)))),
      portrait.length ? [h("div", { class: "std-pop-title por-title" }, t("por_title")), KIT.portraitItems(portrait)] : null);
    /* The note opens beside the panel, so the number pad always stays in full view (shared/screens.css) */
    pop.prepend(h("button", { type: "button", class: "std-close", "aria-label": t("close_note"), onclick: () => { toggle(false); btn.focus(); } }, xIcon()));
    const toggle = (open) => {
      const isOpen = open ?? pop.hidden;
      pop.hidden = !isOpen;
      const job = wrap.closest(".job");
      if (isOpen && job) job.append(pop); else if (!isOpen && pop.parentNode !== wrap) wrap.append(pop);
      btn.setAttribute("aria-expanded", String(isOpen));
      wrap.classList.toggle("open", isOpen);
    };
    btn.addEventListener("click", (e) => { e.stopPropagation(); toggle(); });
    const close = (e) => { if (!wrap.contains(e.target) && !pop.contains(e.target)) toggle(false); };
    document.addEventListener("pointerdown", close);
    KIT.onLeave(() => document.removeEventListener("pointerdown", close));
    /* The first standard in kid-friendly words, always in view under the chip. It shows only in the warm look on a
       wide window, where the coach's bubble has left the panel and there is room (shared/warm.css). */
    const line = h("p", { class: "std-line" }, t("std_" + codes[0]));
    wrap.append(btn, line, pop);
    return { el: wrap, set(newCodes) { toggle(false); const n = KIT.standardsChip(newCodes, portrait); wrap.replaceWith(n.el); return n; } };
  };

  /* ---------- Right answers in a row ----------
     Counts answers that were right with no help since the last one. Any hint or shown answer starts it over.
     It only makes the cheer bigger. It never changes stars or levels. Kept while the page is open, not saved. */
  KIT.bigStreak = (n) => n >= 3 && (n === 3 || n % 5 === 0);   // these get the big cheer, and bells in the chime
  KIT.onStreak = KIT.onStreak || (() => {});                   // shared/sounds.js: the chime climbs with the count
  KIT.streak = (function () {
    let n = 0, helped = false, last = -1;
    return {
      get n() { return n; },
      miss() { n = 0; helped = true; },
      right() { if (helped) helped = false; else n++; KIT.onStreak(n); return n; },
      /* A praise line that is never the same twice in a row */
      praise(big) {
        const count = big ? 3 : 8;
        let i; do { i = Math.floor(Math.random() * count); } while (!big && i === last);
        if (!big) last = i;
        return t((big ? "praise_big_" : "praise_") + (i + 1));
      }
    };
  })();

  /* A problem like the one on screen, with other numbers, for the coach's worked example and "try one together".
     q: the problem in words (or "" when the steps say it all). key: the words for the worked steps, where the
     placeholder named by slot gets the answer. */
  KIT.example = (q, key, vars, slot, answer, more) => Object.assign({
    q, answer, steps: (a) => t(key, Object.assign({}, vars, { [slot]: a }))
  }, more);

  /* ---------- Job layout: stage on the left, coach panel on the right ---------- */
  KIT.JobShell = function (o) {
    const svg = s("svg", { viewBox: "0 0 800 560", class: "stage-svg", role: "img", "aria-label": o.title });
    const stage = h("div", { class: "stage" }, svg);
    const dots = h("div", { class: "dots", "aria-hidden": "true" });
    const roundText = h("span", { class: "round-text" });
    const lvlEl = h("span", { class: "lvl-slot" });
    let track = null;
    const portrait = o.portrait || KIT.portraitFor(o.id);
    let chip = KIT.standardsChip(o.standards, portrait);
    const head = h("div", { class: "panel-head" }, h("h2", {}, o.title), h("div", { class: "panel-meta" }, h("div", { class: "rounds" }, dots, roundText, lvlEl), chip.el));
    const prompt = h("p", { class: "prompt" });
    const speakBtn = h("button", { type: "button", class: "speak", "aria-label": t("read_aloud"), title: t("read_aloud"), onclick: () => KIT.speak(KIT.plain(prompt.innerHTML)) }, speakerIcon());
    if (!KIT.canSpeak) speakBtn.hidden = true;
    const coach = h("div", { class: "coach" }, h("div", { class: "avatar" }, KIT.GAME.coach ? KIT.GAME.coach() : KIT.art.jo()), h("div", { class: "bubble" },
      /* The coach's name on a tab. It shows only in the warm look (shared/warm.css). */
      KIT.GAME.coachName ? h("span", { class: "coach-name", "aria-hidden": "true" }, KIT.GAME.coachName) : null, prompt, speakBtn));
    const work = h("div", { class: "work" });
    const fb = h("div", { class: "feedback", role: "status", "aria-live": "polite" });
    const panel = h("aside", { class: "panel" }, head, coach, fb, work);
    const root = h("section", { class: "job" }, stage, panel);
    /* When a long question, a hint, or Spanish makes the panel too tall, close it up a step at a time (fit1 to fit3 in
       shared/screens.css), so every button and number key stays in view. */
    const fitPanel = () => {
      root.classList.remove("fit1", "fit2", "fit3");
      if (!panel.isConnected) return;
      const over = () => work.scrollHeight > work.clientHeight + 1 ||
        work.getBoundingClientRect().bottom > panel.getBoundingClientRect().bottom - parseFloat(getComputedStyle(panel).paddingBottom);
      for (let n = 1; n <= 3 && over(); n++) root.classList.add("fit" + n);
    };
    new MutationObserver(fitPanel).observe(panel, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class", "hidden"] });
    new MutationObserver(fitPanel).observe(root, { childList: true });   // help opened or closed
    if ("ResizeObserver" in window) new ResizeObserver(fitPanel).observe(panel);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPanel);

    const isJob = KIT.JOBS.indexOf(o.id) >= 0;

    /* The coach's face shows how it is going: "calm" (a question), "kind" (a wrong answer), "thinking" (working out an
       example), or "happy" (a right answer). The pictures are KIT.coachFaces[name], made with the coach's cheer
       (js/coach-cheer.js). Without them, or while a patient is the one talking, the picture stays as it is. */
    let mood = "calm";
    const nameTab = coach.querySelector(".coach-name"), coachTalks = () => !nameTab || (!nameTab.hidden && nameTab.textContent === KIT.GAME.coachName);
    KIT.coachMood = (name) => {
      mood = name;
      const faces = KIT.coachFaces || {}, slot = coach.querySelector(".avatar"), now = slot.firstElementChild;
      if (!faces[name] || !now || !coachTalks()) return;
      if (now.dataset.mood === name) return;
      const face = KIT.art.withPic(faces, name, faces.bg || "#FBE9B7")();   // cropped like the coach's other pictures
      face.dataset.mood = name;
      slot.replaceChildren(face);
    };
    KIT.coachMood("calm");

    /* ---------- The coach over the scene ----------
       Students look at the scene, not the side panel, so help and praise show up there.
       guide(): the coach pops up with a hint, an example, or the answer, and reads it aloud when Sound is on.
       cheer(): the coach cheers after a right answer, with a new praise line each time and a count of answers in a row. */
    let guideEl = null, guideDone = null, guideFrom = null, guideAt = 0;
    const closeGuide = (silent) => {
      if (!guideEl) return;
      /* The keyboard goes back to where the student was working */
      if (guideEl.contains(document.activeElement) && guideFrom && guideFrom.isConnected) setTimeout(((el) => () => { if (guideEl || document.activeElement !== document.body) return; const to = el.disabled ? work.querySelector(".btn.primary:not(:disabled)") || work.querySelector("button:not(:disabled)") : el; if (to) to.focus({ preventScroll: true }); })(guideFrom), 0);
      guideEl.remove(); guideEl = null; root.classList.remove("has-guide");
      stage.removeEventListener("pointerdown", outside, true);
      const fn = guideDone; guideDone = null;
      if (mood !== "happy") KIT.coachMood("calm");
      if (!silent) KIT.stopSpeaking();
      if (fn && !silent) fn();
    };
    function outside(e) { if (guideEl && performance.now() - guideAt > KIT.SECOND_CLICK && !guideEl.contains(e.target) && !guideEl.classList.contains("sticky")) closeGuide(); }
    /* o: { kind: "hint" | "reveal" | "example" | "together", title, button, onClose, sticky (stays until told to close), more: [label, fn] } */
    function guide(html, o) {
      o = o || {};
      const from = document.activeElement;
      if (!(guideEl && guideEl.contains(from))) guideFrom = from && from !== document.body ? from : null;
      closeGuide(true);
      KIT.coachMood(o.kind === "example" || o.kind === "together" ? "thinking" : "kind");
      const face = coach.querySelector(".avatar");
      const text = h("div", { class: "guide-text", html });
      const say = () => KIT.speak((o.title ? o.title + ". " : "") + KIT.plain(text.innerHTML));
      /* When there is an example to show, that is the yellow button, so it is the one most students tap */
      const ok = o.sticky ? null : h("button", { type: "button", class: "btn guide-ok" + (o.more ? "" : " primary"), onclick: () => { sfx.tap(); closeGuide(); } }, o.button || t("guide_ok"));
      const more = o.more ? h("button", { type: "button", class: "btn primary guide-more", onclick: () => { sfx.tap(); o.more[1](); } }, o.more[0]) : null;
      guideEl = h("div", { class: "guide " + (o.kind || "hint") + (o.sticky ? " sticky" : ""), role: "group", "aria-label": t("guide_label") },
        h("div", { class: "guide-pic", "aria-hidden": "true" }, face ? face.cloneNode(true) : null),
        h("div", { class: "guide-bubble" },
          o.title ? h("div", { class: "guide-title" }, o.title) : null,
          text,
          h("div", { class: "guide-btns" },
            KIT.canSpeak ? h("button", { type: "button", class: "speak", "aria-label": t("read_aloud"), title: t("read_aloud"), onclick: say }, speakerIcon()) : null,
            ok, more)));
      guideDone = o.onClose || null; guideAt = performance.now();
      /* In the warm look the help takes the place of the coach's large bubble, which lies across the scene and the
         strip below it, so it hangs from the whole job and not from the scene alone (shared/warm.css) */
      endCheer(); if (document.body.classList.contains("warm")) { root.append(guideEl); root.classList.add("has-guide"); } else stage.append(guideEl);
      root.style.setProperty("--guide-h", guideEl.offsetHeight + "px");   // in a narrow window the scene shrinks to make room (shared/screens.css)
      if (!o.sticky) { stage.addEventListener("pointerdown", outside, true); setTimeout(() => { const b = more || ok; if (b.isConnected) b.focus({ preventScroll: true }); }, 60); }
      /* Zoomed in, the page scrolls and the help can start below the bottom edge, so bring it into view */
      const under = guideEl.getBoundingClientRect().bottom + 8 - innerHeight;
      if (under > 0) window.scrollBy(0, under);
      /* Read aloud only when the player turned Auto read on. The speaker button reads it any time. */
      if (store.s.settings.autoRead) say();
      return guideEl;
    }
    KIT.onLeave(() => closeGuide(true));

    /* The cheer takes over the coach's speech bubble, so it never covers the scene. A new question ends it. */
    let cheerEl = null, cheerTimer = 0, cheerAt = 0;
    const endCheer = () => { clearTimeout(cheerTimer); if (!cheerEl) return; cheerEl.remove(); if (cheerEl._body) cheerEl._body.remove(); cheerEl = null; coach.classList.remove("cheering"); };
    function cheer() {
      const n = KIT.streak.right();
      KIT.coachMood("happy");
      const big = KIT.bigStreak(n);
      endCheer();
      const pic = KIT.cheerPic, k = pic ? 104 / pic.h : 1, px = (v) => (v * k).toFixed(1) + "px";
      const body = pic
        ? h("div", { class: "cheer-sprite", style: `width:${px(pic.w)};height:${px(pic.h)};background-size:${px(pic.n * pic.w)} ${px(pic.h)};background-image:url(${pic.src});--frames:${pic.n};--strip:-${px(pic.n * pic.w)};--rest:-${px(4 * pic.w)}` })
        : h("div", { class: "cheer-face" }, KIT.GAME.coach ? KIT.GAME.coach() : null);
      /* On a big streak, the crew members met so far join in */
      const friends = big ? KIT.GAME.careers.filter((c) => store.s.careers[c.id]).slice(0, 3).map((c, i) => h("div", { class: "cheer-friend", style: `animation-delay:${0.12 + i * 0.1}s` }, c.art())) : [];
      cheerEl = h("div", { class: "cheer" + (big ? " big" : ""), "aria-hidden": "true" },
        h("div", { class: "cheer-words" },
          h("div", { class: "cheer-praise" }, KIT.streak.praise(big)),
          n >= 2 ? h("div", { class: "cheer-streak" }, KIT.replayIcons ? KIT.replayIcons.zap() : "⚡", " " + t("streak_n", { n })) : null),
        friends.length ? h("div", { class: "cheer-crew" }, friends) : null);
      cheerEl._body = h("div", { class: "cheer-body", "aria-hidden": "true" }, body);
      coach.querySelector(".bubble").append(cheerEl);
      coach.append(cheerEl._body);
      coach.classList.add("cheering");
      if (big) KIT.announce(t("streak_n", { n }));
      cheerAt = performance.now();
      cheerTimer = setTimeout(endCheer, big ? 3000 : 2200);
    }
    KIT.onLeave(endCheer);
    /* The next question is here: stop cheering. If it came with the cheer itself, keep the cheer up for a moment. */
    const questionIn = () => { if (!cheerEl) return; if (performance.now() - cheerAt > 200) endCheer(); else { clearTimeout(cheerTimer); cheerTimer = setTimeout(endCheer, 1100); } };

    /* ---------- Supply crates for the career mini game ----------
       Finishing a round of a main job drops a crate into the mini game (KIT.store.crate in shared/core.js).
       A small note over the scene says so once the mini game is open. It never stops play. */
    let roundAt = KIT.demoRound || 0, crateEl = null, crateTimer = 0;
    function crate() {
      if (!isJob || !store.crate()) return;
      clearTimeout(crateTimer);
      if (crateEl) crateEl.remove();
      crateEl = h("div", { class: "crate-note", role: "status" }, KIT.crateIcon(), h("span", {}, t("crate_note", { game: t("mini_title") })));
      (document.querySelector("#topbar .tb-spacer") || stage).append(crateEl);   // in the top bar, never over the scene
      KIT.announce(t("crate_note", { game: t("mini_title") }));
      const el = crateEl;
      crateTimer = setTimeout(() => el.remove(), 3600);
    }
    KIT.onLeave(() => { clearTimeout(crateTimer); if (crateEl) crateEl.remove(); });

    const api = {
      root, svg, work, stage,
      setRound(i) {
        if (i > roundAt) crate();
        roundAt = i;
        dots.replaceChildren(...Array.from({ length: o.rounds }, (_, k) => h("i", { class: k < i ? "done" : k === i ? "now" : "" })));
        roundText.textContent = t("round_of", { n: i + 1, total: o.rounds });
        api.setTrack(null);
        closeGuide(true);
      },
      /* A round ended, and won says if it earned its star. The star is saved right away, so a student who leaves early
         keeps it (Chris, 2026-12-26). Every job calls this when a round's last answer is in. Gives 1 or 0. */
      star(i, won) {
        if (won && isJob) { store.recordStars(o.id, [0, 1, 2].map((k) => (k === i ? 1 : 0))); KIT.updateTopbar(); }
        return won ? 1 : 0;
      },
      /* Adaptive difficulty: show the level for the skill this round practices (see shared/adapt.js) */
      setTrack(tr) { track = tr; lvlEl.replaceChildren(tr ? KIT.adapt.badge(tr) : ""); },
      setStandards(codes) { chip = chip.set(codes); },
      clearStage() { svg.replaceChildren(); stage.querySelectorAll(".stage-sign").forEach((x) => x.remove()); },
      /* A fact about the scene ("Fence bought: 30 ft"), pinned to the bottom corner where no label or grid is */
      sign(text, icon) { stage.append(h("div", { class: "stage-sign" }, icon || null, h("span", {}, text))); },
      setPrompt(html) {
        questionIn();
        KIT.coachMood("calm");
        prompt.innerHTML = html;
        prompt.classList.remove("pop"); void prompt.offsetWidth; prompt.classList.add("pop");
        if (store.s.settings.autoRead) KIT.speak(KIT.plain(html));
      },
      /* o.quiet keeps the words in the side panel only (askNumber shows its own help over the scene).
         o.calm: kind words that are not an answer to a problem, so no cheer over the question and no count in a row.
         "reveal" means the answer was shown. It gets its own look and an "Answer shown" label, so nobody takes it for a right
         answer (Chris, 2026-12-24). o.told leaves the label off, for an explanation that shows no answer.
         o.again adds words about an answer that was already cheered, so it is not counted a second time. */
      setFeedback(html, kind, o) {
        fb.className = "feedback" + (kind ? " " + kind : "");
        fb.innerHTML = (html && kind === "reveal" && !(o && o.told) ? `<b class="shown-tag">${t("answer_shown")}</b> ` : "") + (html || "");
        root.classList.toggle("has-fb", !!html);
        if (html) KIT.announce(fb.innerHTML);
        if (!(o && o.quiet)) closeGuide(true);
        if (!html) return;
        if (kind === "hint" || kind === "reveal") {
          KIT.streak.miss();
          if (!(o && o.quiet)) guide(html, { kind, title: kind === "reveal" ? t("guide_reveal_title") : null });
        } else if (kind === "good" && o && o.calm) KIT.coachMood("happy");
        else if (kind === "good" && !(o && o.again)) { if (o && o.quiet) { KIT.streak.right(); KIT.coachMood("happy"); } else cheer(); }
      },
      guide, closeGuide, cheer,
      setWork(...els) { work.replaceChildren(...els); },
      nextButton(label, fn) {
        const b = h("button", { type: "button", class: "btn primary big next", onclick: () => { sfx.tap(); closeGuide(true); fn(); } }, label);
        work.replaceChildren(b);
        setTimeout(() => b.focus(), 50);
        return b;
      },
      /* Ask for a number with up to 2 hints, then show the answer. done(earnedStar)
         Options: q.tries = wrong answers allowed before the answer is shown (default 3);
         q.onWrong(count) runs on each wrong answer and can return true to show the answer now. */
      askNumber(q) {
        let wrong = 0, practice = null;
        const tries = q.tries || 3;
        const ansHtml = (v) => `<b class="ex-ans">${v}</b>`;
        const exHtml = (ex, v) => (ex.q ? `<span class="ex-q">${ex.q}</span> ` : "") + `<span class="ex-steps">${ex.steps(ansHtml(v))}</span>`;
        /* q.example() makes a problem like this one with other numbers:
           { q: the problem in words, steps(answer): the worked steps with the answer put in, answer, shown (answer as written), unit } */
        /* The example never has the student's own answer, so it cannot give it away. A few skills have so few answers that
           none is left (then ex is the last try, and only its own words are checked). */
        const mine = KIT.plain(prompt.innerHTML);
        const example = () => {
          let ex = null;
          try {
            for (let n = 0; q.example && n < 40; n++) {
              const e = q.example(), own = !!e.q && mine.includes(KIT.plain(e.q));
              if (!own) ex = e;
              if (!own && e.answer !== q.answer) break;
            }
          } catch (e) {}
          if (ex && ex.shown === undefined) ex.shown = ex.answer;
          return ex;
        };
        const back = () => { np.lock(false); };
        /* First miss: the hint, then a worked example with other numbers */
        function firstMiss(hint) {
          const ex = example();
          np.lock(true);
          guide(hint, { kind: "hint", onClose: back, button: t("guide_try"),
            more: ex ? [t("guide_show_ex"), () => guide(exHtml(ex, ex.shown), { kind: "example", title: t("guide_ex_title"), onClose: back, button: t("guide_try") })] : null });
        }
        /* Second miss: answer one like it together, on the number pad, then come back to the real one */
        function secondMiss(hint) {
          const ex = example();
          if (!ex) { np.lock(true); guide(hint, { kind: "hint", onClose: back, button: t("guide_try") }); return; }
          practice = ex;
          np.clear(); np.setUnit(ex.unit !== undefined ? ex.unit : q.unit); np.practice(true);
          guide(exHtml(ex, "?") + `<span class="guide-ask">${t("guide_tg_ask")}</span>`, { kind: "together", title: t("guide_tg_title"), sticky: true });
        }
        function practiceAnswer(n) {
          const ex = practice, ok = n === ex.answer;
          practice = null;
          np.clear(); np.setUnit(q.unit); np.practice(false); np.lock(true);
          if (ok) sfx.good(); else sfx.tap();
          guide(`<span class="ex-steps">${t(ok ? "guide_tg_yes" : "guide_tg_no")} ${ex.steps(ansHtml(ex.shown))}</span><span class="guide-ask">${t("guide_now_yours")} ${q.hints[Math.min(1, q.hints.length - 1)]}</span>`,
            { kind: "example", title: t("guide_tg_title"), onClose: back, button: t("guide_try_yours") });
        }
        const np = KIT.Numpad({
          unit: q.unit, digits: q.digits,
          onLocked: () => closeGuide(),
          onSubmit: (n) => {
            if (practice) { practiceAnswer(n); return; }
            if (n === q.answer) {
              sfx.good(); np.disable();
              api.setFeedback((q.good || t("correct")) + levelNote(wrong), "good");
              q.done(true);
            } else {
              wrong++; sfx.bad(); np.shake(); np.clear();
              const stop = q.onWrong ? q.onWrong(wrong) : false;
              if (wrong >= tries || stop) {
                np.disable(); np.setValue(q.answer); np.el.classList.add("shown");
                api.setFeedback(q.reveal + levelNote(wrong), "reveal");
                q.done(false);
              } else {
                const hint = q.hints[Math.min(wrong - 1, q.hints.length - 1)];
                api.setFeedback(hint, "hint", { quiet: true });
                if (wrong === 1) firstMiss(hint); else secondMiss(hint);
              }
            }
          }
        });
        /* Record the result for adaptive difficulty and say so when the level changes */
        function levelNote(w) {
          if (!q.track) return "";
          const change = KIT.adapt.record(q.track, w >= tries ? 3 : w);
          if (track === q.track) lvlEl.replaceChildren(KIT.adapt.badge(q.track, change));
          return change ? ` <span class="lvl-msg ${change > 0 ? "up" : "down"}">${t(change > 0 ? "lvl_up" : "lvl_down", { name: t("lvl_" + KIT.adapt.level(q.track)) })}</span>` : "";
        }
        work.replaceChildren(np.el);
        return np;
      },
      finish(f) {
        if (isJob) store.crate();
        store.recordStars(o.id, f.stars);
        store.unlock(f.unlocks || []);
        KIT.updateTopbar();
        showFinish(o, f);
      }
    };
    return api;
  };

  function speakerIcon() {
    return s("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", width: 26, height: 26 },
      s("path", { d: "M4 9h4l5-4v14l-5-4H4z", fill: "currentColor" }),
      s("path", { d: "M16 8.5c1.2 1 1.8 2.2 1.8 3.5s-.6 2.5-1.8 3.5M18.5 6c2 1.6 3 3.6 3 6s-1 4.4-3 6", stroke: "currentColor", "stroke-width": 2, fill: "none", "stroke-linecap": "round" }));
  }
  KIT.speakerIcon = speakerIcon;

  function xIcon() {
    return s("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, s("path", { d: "M6 6 18 18M18 6 6 18", fill: "none", stroke: "currentColor", "stroke-width": 3.6, "stroke-linecap": "round" }));
  }

  /* ---------- Modal ----------
     A window a student can leave has a round X at the top right, which stays there while the window scrolls
     (Chris, 2026-12-23). The X and the Escape key do the same thing: opts.exit, or just close.
     opts.noEscape: the student has to finish or choose here, so there is no X and Escape does nothing.
     opts.noX: Escape closes it but there is no X, for a moment with one button that matters (claiming a badge). */
  KIT.modal = function (content, opts) {
    opts = opts || {};
    const prevFocus = document.activeElement;
    const leave = () => { if (opts.exit) opts.exit(); else close(); };
    const x = opts.noEscape || opts.noX ? null : h("button", { type: "button", class: "modal-x", "aria-label": t("close"), title: t("close"), onclick: () => { sfx.tap(); leave(); } }, xIcon());
    const box = h("div", { class: "modal-box " + (x ? "has-x " : "") + (opts.cls || ""), role: "dialog", "aria-modal": "true" }, x ? h("div", { class: "modal-x-row" }, x) : null, content);
    if (x) box.addEventListener("scroll", () => box.classList.toggle("scrolled", box.scrollTop > 6), { passive: true });
    const back = h("div", { class: "modal" }, box);
    const close = () => { back.remove(); document.removeEventListener("keydown", onKey); if (prevFocus && prevFocus.focus) prevFocus.focus(); };
    /* Keys belong to the window on top. Tab goes around inside it and never reaches the page behind. */
    const onKey = (e) => {
      const all = document.querySelectorAll(".modal");
      if (all[all.length - 1] !== back) return;
      if (e.key === "Escape" && !opts.noEscape) { leave(); return; }
      if (e.key !== "Tab") return;
      const stops = [...box.querySelectorAll("button, a[href], input, select, textarea, [tabindex]")].filter((x) => x.tabIndex >= 0 && !x.disabled && x.getClientRects().length);
      const at = stops.indexOf(document.activeElement), inside = box.contains(document.activeElement);
      if (!stops.length) e.preventDefault();
      else if (e.shiftKey ? at === 0 || !inside : at === stops.length - 1 || !inside) { e.preventDefault(); stops[e.shiftKey ? stops.length - 1 : 0].focus(); }
    };
    document.addEventListener("keydown", onKey);
    document.body.append(back);
    KIT.onLeave(close);
    /* Start on the first button of the window itself (not a speaker, so Enter never just reads the words again), or on the X when that button is too far down to see */
    const first = [...box.querySelectorAll("button")].find((b) => b !== x && !b.classList.contains("speak")) || x;
    if (first) setTimeout(() => {
      const low = x && first.getBoundingClientRect().bottom > box.getBoundingClientRect().bottom;
      (low ? x : first).focus({ preventScroll: true }); box.scrollTop = 0;
    }, 30);
    return { close, box };
  };

  function starRow(n, total) {
    return h("div", { class: "star-row", "aria-label": t("stars_earned", { n, total }) },
      Array.from({ length: total }, (_, i) => h("span", { class: "star" + (i < n ? " on" : ""), style: `animation-delay:${0.25 + i * 0.25}s` }, "★")));
  }
  KIT.starRow = starRow;

  /* A gold badge: the reward for meeting a career person */
  function badgeIcon() {
    return s("svg", { viewBox: "0 0 48 56", class: "badge-ico", role: "img", "aria-label": t("badge_alt") },
      s("path", { d: "M14 30 L8 54 L18 48 L24 55 L30 48 L40 54 L34 30 Z", fill: "#2D6CDF", stroke: "#1F2A44", "stroke-width": 2.5, "stroke-linejoin": "round" }),
      s("circle", { cx: 24, cy: 21, r: 18, fill: "#FFC83D", stroke: "#1F2A44", "stroke-width": 3 }),
      s("circle", { cx: 24, cy: 21, r: 12.5, fill: "none", stroke: "#E0A800", "stroke-width": 2 }),
      s("path", { d: "M24 11 L27 17.6 L34 18.3 L28.8 23 L30.4 30 L24 26.4 L17.6 30 L19.2 23 L14 18.3 L21 17.6 Z", fill: "#FFFDF7", stroke: "#E0A800", "stroke-width": 1.2, "stroke-linejoin": "round" }));
  }
  KIT.badgeIcon = badgeIcon;

  /* A coin and a supply crate, for the career mini games (shared/mini.js) and their notes in the main game */
  KIT.coinIcon = () => s("svg", { viewBox: "0 0 24 24", class: "coin-ico", "aria-hidden": "true" },
    s("circle", { cx: 12, cy: 12, r: 10, fill: "#FFC83D", stroke: "#1F2A44", "stroke-width": 2 }),
    s("circle", { cx: 12, cy: 12, r: 6.2, fill: "none", stroke: "#E0A800", "stroke-width": 1.6 }),
    s("path", { d: "M12 7.6 L13.3 10.4 L16.3 10.7 L14.1 12.7 L14.8 15.7 L12 14.1 L9.2 15.7 L9.9 12.7 L7.7 10.7 L10.7 10.4 Z", fill: "#FFFDF7" }));
  KIT.crateIcon = () => s("svg", { viewBox: "0 0 24 24", class: "crate-ico", "aria-hidden": "true" },
    s("rect", { x: 3, y: 6, width: 18, height: 14, rx: 2, fill: "#D9A566", stroke: "#1F2A44", "stroke-width": 2 }),
    s("path", { d: "M3 10.5 H21 M3 15.5 H21", stroke: "#8A5A36", "stroke-width": 1.6 }),
    s("path", { d: "M8 6 V20 M16 6 V20", stroke: "#8A5A36", "stroke-width": 1.6 }),
    s("path", { d: "M9 6 C9 2.5 15 2.5 15 6", fill: "none", stroke: "#2E9E5B", "stroke-width": 2.2, "stroke-linecap": "round" }));

  /* ---------- Meet a career person ----------
     A short moment, about 20 seconds: the person says hello, what they do, the skills they use, and where to learn
     the job in high school. Each part is read aloud when Sound is on, and the student taps Next to go on.
     At the end the student collects that person's badge. done() runs when it closes. */
  KIT.meetCareer = function (id, done) {
    const c = KIT.GAME.careers.find((x) => x.id === id);
    const name = t("c_" + id);
    /* In a game with a career mini game, this person hands over their tool for it, and the first person met opens it */
    const M = KIT.GAME.mini, tool = M && M.tools && M.tools[id];
    const miniLine = !M || store.s.met[id] ? "" :
      (tool ? " " + t("mini_tool_line", { tool: t("mini_tool_" + tool), game: t("mini_title") }) : "") +
      (!store.miniOpen() ? " " + t("mini_open_line", { game: t("mini_title"), board: t("job_board") }) : "");
    const schools = h("ul", { class: "meet-schools" }, c.schools.map(([school, path]) => h("li", {}, h("span", { class: "school" }, school), " · ", path)));
    const steps = [
      { html: t("meet_hi", { name }) + " " + t("c_" + id + "_desc") },
      { html: t("meet_skills", { math: t("c_" + id + "_math") }) },
      { html: t("meet_school"), extra: schools, say: t("meet_school") + " " + c.schools.map((x) => x[0]).filter((x, i, a) => a.indexOf(x) === i).join(", ") + "." },
      { html: t("meet_badge", { name }) + miniLine, badge: true }
    ];
    let i = 0, m;
    const text = h("div", { class: "meet-text" });
    const dots = h("div", { class: "dots meet-dots", "aria-hidden": "true" });
    const next = h("button", { type: "button", class: "btn primary big" });
    const award = h("div", { class: "meet-award", hidden: true }, badgeIcon());
    const pic = h("div", { class: "meet-pic" }, c.art());
    const show = () => {
      const st = steps[i];
      text.replaceChildren(h("p", { html: st.html }), st.extra || "");
      text.classList.remove("pop"); void text.offsetWidth; text.classList.add("pop");
      dots.replaceChildren(...steps.map((_, k) => h("i", { class: k < i ? "done" : k === i ? "now" : "" })));
      next.textContent = t(st.badge ? "meet_collect" : "meet_next");
      award.hidden = !st.badge;
      if (st.badge) { sfx.win(); KIT.confetti(); }
      const words = st.say || KIT.plain(st.html);
      KIT.announce(words);
      if (store.s.settings.autoRead) KIT.speak(words);
    };
    next.addEventListener("click", () => {
      sfx.tap();
      if (i < steps.length - 1) { i++; show(); return; }
      store.meet(id);
      KIT.stopSpeaking();
      m.close();
      if (done) done();
    });
    m = KIT.modal(h("div", { class: "meet" },
      h("div", { class: "meet-who" }, pic, award, h("h2", {}, name)),
      h("div", { class: "meet-talk" },
        h("div", { class: "bubble meet-bubble" }, text,
          KIT.canSpeak ? h("button", { type: "button", class: "speak", "aria-label": t("read_aloud"), title: t("read_aloud"), onclick: () => KIT.speak(steps[i].say || KIT.plain(steps[i].html)) }, speakerIcon()) : null),
        h("div", { class: "meet-foot" }, dots, next))), { cls: "meet-box", noEscape: true });
    show();
  };

  function showFinish(o, f) {
    sfx.win(); KIT.confetti();
    const earned = f.stars.reduce((a, b) => a + b, 0);
    const unlocks = f.unlocks || [];
    let m;
    const unlockBox = h("div", { class: "unlock" });
    const buttons = h("div", { class: "btn-row" },
      h("button", { type: "button", class: "btn", onclick: () => { m.close(); KIT.go("job", o.id); } }, t("play_again")),
      unlocks.length ? h("button", { type: "button", class: "btn", onclick: () => { m.close(); KIT.go("crew"); } }, t("see_crew")) : null,
      h("button", { type: "button", class: "btn primary", onclick: () => { m.close(); KIT.go("board"); } }, t("to_board")));
    /* Once the career mini game is open, the finish screen offers it, with the crates this job just earned */
    const miniBtn = KIT.GAME.mini ? h("a", { class: "btn mini-btn", href: KIT.GAME.mini.url, hidden: true }, KIT.crateIcon(), " " + t("mini_play", { game: t("mini_title") })) : null;
    const showMini = () => { if (miniBtn) miniBtn.hidden = !store.miniOpen(); };
    if (miniBtn) { buttons.insertBefore(miniBtn, buttons.lastChild); showMini(); }
    /* The people this job unlocked. Anyone not met yet is a big button: tap to meet them and earn their badge.
       The other buttons wait until one new person has been met, so the meeting is not skipped. */
    function crewRow() {
      const fresh = unlocks.filter((id) => !store.s.met[id]);
      const waiting = fresh.length === unlocks.length && fresh.length > 0;
      unlockBox.classList.toggle("fresh", fresh.length > 0);
      unlockBox.replaceChildren(
        h("div", { class: "unlock-title" }, fresh.length ? t(unlocks.length > 1 ? "meet_new_n" : "meet_new") : t("unlocked")),
        fresh.length ? h("p", { class: "unlock-tip" }, t("meet_pick")) : "",
        h("div", { class: "unlock-row" + (unlocks.length > 3 ? " many" : "") }, unlocks.map((id) => {
          const c = KIT.GAME.careers.find((x) => x.id === id), met = !!store.s.met[id];
          if (met) return h("div", { class: "mini-crew met" }, c.art(), h("span", {}, t("c_" + id)), h("span", { class: "met-tag" }, badgeIcon(), t("meet_met")));
          return h("button", { type: "button", class: "mini-crew meet-btn", "aria-label": t("meet_tap_who", { name: t("c_" + id) }),
            onclick: () => { sfx.tap(); KIT.meetCareer(id, () => { crewRow(); KIT.updateTopbar(); }); } },
            c.art(), h("span", {}, t("c_" + id)), h("span", { class: "meet-cta" }, t("meet_tap")));
        })));
      buttons.hidden = waiting;
      showMini();
      const focusOn = waiting ? unlockBox.querySelector(".meet-btn") : buttons.querySelector(".primary");
      if (focusOn) setTimeout(() => focusOn.focus({ preventScroll: true }), 60);
    }
    const content = h("div", { class: "finish" },
      h("h2", {}, t("job_done")),
      starRow(earned, f.stars.length),
      h("p", { class: "finish-msg", html: f.msg }),
      unlocks.length ? unlockBox : null,
      h("p", { class: "finish-std" }, h("b", {}, t("you_practiced") + " "), o.allStandards.map((c, i) => [i ? ", " : "", h("span", { class: "nw" }, t("std_" + c + "_code"))])),
      KIT.portraitFor(o.id).length ? h("div", { class: "finish-por" }, h("b", {}, t("por_grew")), KIT.portraitPills(KIT.portraitFor(o.id))) : null,
      earned < f.stars.length ? h("p", { class: "tip" }, t("star_tip")) : null,
      buttons);
    m = KIT.modal(content, { cls: "finish-box", noEscape: true });
    if (unlocks.length) crewRow();
    KIT.announce(t("job_done") + " " + t("stars_earned", { n: earned, total: f.stars.length }) + (unlocks.some((id) => !store.s.met[id]) ? " " + t(unlocks.length > 1 ? "meet_new_n" : "meet_new") + " " + t("meet_pick") : ""));
  }
})();
