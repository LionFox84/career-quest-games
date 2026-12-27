/* Core helpers: DOM builders, saving, translation, sound, read-aloud, confetti. */
(function () {
  const KIT = (window.KIT = {});
  const SVGNS = "http://www.w3.org/2000/svg";

  function build(el, attrs, kids) {
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "class") el.setAttribute("class", v);
      else if (k === "html") el.innerHTML = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    kids.flat(Infinity).forEach((c) => {
      if (c == null || c === false) return;
      el.append(c.nodeType ? c : document.createTextNode(String(c)));
    });
    return el;
  }
  KIT.h = (tag, attrs, ...kids) => build(document.createElement(tag), attrs, kids);
  KIT.s = (tag, attrs, ...kids) => build(document.createElementNS(SVGNS, tag), attrs, kids);
  KIT.ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  KIT.reducedMotion = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Saving (this browser only) ----------
     Settings (language, sound, read-aloud) are shared by every game.
     Stars, unlocked careers, and career badges are saved per game under GAME.storageKey. */
  const GAME = window.GAME || { storageKey: null, jobs: [] };
  const SETTINGS_KEY = "cteGames.settings";
  const JOBS = GAME.jobs.map((j) => j.id);
  function defaults() {
    const stars = {};
    JOBS.forEach((j) => (stars[j] = [0, 0, 0]));
    return { stars, careers: {}, met: {}, mini: {}, adapt: {}, replay: { best: 0, daily: null, days: 0 }, settings: { sound: true, background: true, music: true, autoRead: false, rush: false, lang: "en" } };
  }
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || "{}"); } catch (e) { return {}; } };
  /* Returns false when the browser would not save (saving is blocked, or its storage is full) */
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const raw = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  /* Someone who turned sound off before background sound (2026-12-24) or music (2026-12-25) existed wanted quiet, so the new
     switch starts off for them */
  const readSettings = () => { const s = read(SETTINGS_KEY); if (s.sound === false && s.background === undefined) s.background = false; if (s.music === undefined && (s.sound === false || s.background === false)) s.music = false; return s; };
  const state = defaults();
  Object.assign(state.settings, readSettings());
  /* Demo mode (the Demo button in the top corner, see shared/demo.js) plays from a separate save,
     so turning it on or off never changes a student's real stars, crew, or levels. */
  KIT.demo = !!state.settings.demo;
  const saveKey = (k) => (k && KIT.demo ? k + ".demo" : k);
  const KEY = saveKey(GAME.storageKey);
  /* Put what is saved for this game into st */
  function fill(st) {
    if (!KEY) return st;
    const saved = read(KEY);
    if (saved.stars) JOBS.forEach((j) => { if (Array.isArray(saved.stars[j])) st.stars[j] = saved.stars[j]; });
    if (saved.careers) st.careers = saved.careers;
    if (saved.met) st.met = saved.met;
    if (saved.mini) st.mini = saved.mini;
    if (saved.replay) Object.assign(st.replay, saved.replay);
    if (saved.adapt) st.adapt = saved.adapt;
    return st;
  }
  fill(state);
  /* The saved text this page last read or wrote, so it can tell when another page has saved since */
  let seen = {}, stale = false;   // stale: a newer save exists and this page is about to start again, so it must not save
  const markSeen = () => { seen = { set: raw(SETTINGS_KEY), game: KEY ? raw(KEY) : null }; };
  markSeen();
  /* Make a match b without replacing the objects inside a, because a mini game holds on to parts of the save while it runs */
  function patch(a, b) {
    Object.keys(a).forEach((k) => { if (!(k in b)) delete a[k]; });
    if (Array.isArray(a)) a.length = b.length;
    Object.keys(b).forEach((k) => {
      const x = a[k], y = b[k];
      if (x && y && typeof x === "object" && typeof y === "object" && Array.isArray(x) === Array.isArray(y)) patch(x, y);
      else a[k] = y;
    });
  }

  KIT.store = {
    get s() { return state; },
    save() {
      if (stale) return;
      const kept = write(SETTINGS_KEY, state.settings);
      const game = !KEY || write(KEY, { stars: state.stars, careers: state.careers, met: state.met, mini: state.mini, replay: state.replay, adapt: state.adapt });
      markSeen();
      if (!kept || !game) KIT.warnSave();
    },
    reset() { const fresh = defaults(); fresh.settings = state.settings; patch(state, fresh); this.save(); },
    totalStars() { return JOBS.reduce((n, j) => n + state.stars[j].reduce((a, b) => a + b, 0), 0); },
    maxStars() { return JOBS.length * 3; },
    jobStars(j) { return state.stars[j].reduce((a, b) => a + b, 0); },
    recordStars(j, arr) { state.stars[j] = state.stars[j].map((v, i) => Math.max(v, arr[i] || 0)); this.save(); },
    unlock(ids) { ids.forEach((id) => (state.careers[id] = true)); this.save(); },
    /* Meeting an unlocked career person earns their badge (see KIT.meetCareer in shared/ui.js) */
    meet(id) { state.met[id] = true; this.save(); },
    badges() { return Object.keys(state.met).filter((id) => state.met[id] && state.careers[id]).length; },
    /* ---------- Career mini game (GAME.mini, see shared/mini.js) ----------
       Its coins, tools, and rewards are saved in this game's own save, under "mini", so Reset progress clears them
       and demo mode keeps its own copy.
       has(id): the student has met this career person, so their part of the mini game is open (demo mode opens all).
       miniOpen(): the mini game opens with the first career person met.
       crate(): finishing a round of a main job, a Daily Job, or an Endless Shift drops a supply crate into the mini
       game. At most 9 wait unopened. Returns true when the student should be told about it. */
    has(id) { return !!state.careers[id] && (!!state.met[id] || KIT.demo); },
    miniOpen() { return !!GAME.mini && (GAME.careers || []).some((c) => this.has(c.id)); },
    crate() {
      if (!GAME.mini) return false;
      state.mini.crates = Math.min(9, (state.mini.crates || 0) + 1);
      this.save();
      return this.miniOpen();
    },
    /* Read another game's stars (used by the game chooser) */
    peek(key) { const d = read(saveKey(key)); let n = 0; for (const j in d.stars || {}) n += (d.stars[j] || []).reduce((a, b) => a + b, 0); return n; },
    peekReplay(key) { return read(saveKey(key)).replay || {}; }
  };
  KIT.JOBS = JOBS;
  KIT.GAME = GAME;

  /* ---------- Keeping the save safe when the game is open twice ----------
     Every page holds the whole save in memory and writes all of it, so a page that was left behind (another tab, or a
     page the browser kept and shows again after Back) must catch up before it saves, or it would erase newer stars and coins.
     - Another tab saved: take in the new save at once. A mini game that is open in both tabs starts its page again,
       because its screen was drawn from the old save. A round in progress is never interrupted by stars or coins.
     - Shown again after Back: start the page again if anything was saved in the meantime. */
  const restart = () => {
    stale = true;
    if (document.hidden) { document.addEventListener("visibilitychange", restart, { once: true }); return; }   // wait until the student is back on this tab
    const at = document.body && document.body.dataset.screen;
    if (at && at !== "title" && at !== "mini" && at !== "locked" && !/^#scene/.test(location.hash)) history.replaceState(null, "", "#board");
    location.reload();
  };
  /* The language chosen in another tab waits while a round is open here, so one question never mixes two languages.
     KIT.lang() is the language on this page. KIT.freeLang() lets the new one in (the next screen, or the language button). */
  let held = null;
  KIT.lang = () => held || state.settings.lang;
  KIT.freeLang = () => { held = null; };
  window.addEventListener("storage", (e) => {
    if (stale || e.key !== null && e.key !== SETTINGS_KEY && e.key !== KEY) return;
    if (raw(SETTINGS_KEY) === seen.set && (!KEY || raw(KEY) === seen.game)) return;
    const next = fill(Object.assign(defaults(), { settings: Object.assign(defaults().settings, readSettings()) }));
    const onMini = document.body && document.body.classList.contains("mini");
    const played = JSON.stringify(state.mini.game) !== JSON.stringify(next.mini.game);
    if (!!next.settings.demo !== KIT.demo || (onMini && played)) { restart(); return; }
    const lang = KIT.lang();
    patch(state, next);
    if (KIT.midRound && KIT.midRound()) held = lang;
    markSeen();
    KIT.soundChanged();
    if (KIT.onSaveChanged) KIT.onSaveChanged();
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && (!KEY || raw(SETTINGS_KEY) !== seen.set || raw(KEY) !== seen.game)) restart();
  });

  /* ---------- Translation ----------
     {n} puts in the number. {n|row|rows} puts in the first word when the number is 1 and the second one when it is not. */
  KIT.t = function (key, vars) {
    const lang = KIT.lang();
    let str = (STRINGS[lang] && STRINGS[lang][key]) ?? STRINGS.en[key] ?? key;
    if (vars) str = str
      .replace(/\{(\w+)\|([^|{}]*)\|([^|{}]*)\}/g, (m, k, one, many) => (Number(vars[k]) === 1 ? one : many))
      .replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
    return str;
  };

  /* ---------- Sound ----------
     All of it is in shared/sounds.js, which every page loads right after this file. */
  KIT.sfx = {};
  KIT.soundChanged = () => {};      // a sound switch changed
  KIT.duck = () => {};              // quieter while words are read aloud

  /* ---------- Read aloud (browser speech, works offline on ChromeOS) ---------- */
  KIT.canSpeak = "speechSynthesis" in window;
  /* The words being read now, or null. Some browsers never say that reading ended, so a slow check looks too. */
  let saying = null, listen = 0;
  const said = () => { saying = null; clearInterval(listen); KIT.duck(false); };
  KIT.speak = function (text) {
    if (!KIT.canSpeak) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const lang = KIT.lang() === "es" ? "es-US" : "en-US";
    u.lang = lang;
    /* A voice installed on the device comes first. Chrome's own voices work only online, and the words are sent to Google
       to be spoken, so one of those is used only when the device has no voice for the language. */
    const code = (x) => x.lang.replace("_", "-");
    const all = speechSynthesis.getVoices().filter((x) => x.lang.toLowerCase().startsWith(lang.slice(0, 2)));
    const best = (list) => list.find((x) => code(x) === lang) || (lang === "es-US" && list.find((x) => code(x) === "es-MX")) || list[0];
    const v = best(all.filter((x) => x.localService)) || best(all);
    if (v) u.voice = v;
    u.rate = 0.92;
    clearInterval(listen);
    saying = u; u.onend = u.onerror = () => { if (saying === u) said(); };   // words that were cut off by newer ones do not count
    KIT.duck(true);
    listen = setInterval(() => { if (!speechSynthesis.speaking && !speechSynthesis.pending) said(); }, 1000);
    speechSynthesis.speak(u);
  };
  KIT.stopSpeaking = () => { if (KIT.canSpeak) { speechSynthesis.cancel(); said(); } };
  KIT.plain = (html) => { const d = document.createElement("div"); d.innerHTML = html; return d.textContent; };

  /* Screen reader announcements */
  KIT.announce = function (text) {
    const live = document.getElementById("live");
    if (!live) return;
    live.textContent = "";
    setTimeout(() => (live.textContent = KIT.plain(text)), 30);
  };

  /* ---------- Confetti ---------- */
  KIT.confetti = function () {
    if (KIT.reducedMotion()) return;
    const colors = ["#FFC83D", "#F28C28", "#2D6CDF", "#4CAF50", "#E5484D", "#9C6ADE"];
    const layer = KIT.h("div", { class: "confetti", "aria-hidden": "true" });
    for (let i = 0; i < 70; i++) {
      const p = KIT.h("i");
      p.style.left = Math.random() * 100 + "%";
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = Math.random() * 0.5 + "s";
      p.style.animationDuration = 1.6 + Math.random() * 1.2 + "s";
      p.style.setProperty("--drift", (Math.random() * 200 - 100).toFixed(0) + "px");
      p.style.setProperty("--spin", (Math.random() * 720 - 360).toFixed(0) + "deg");
      layer.append(p);
    }
    document.body.append(layer);
    setTimeout(() => layer.remove(), 3400);
  };

  /* ---------- Drag-to-paint for touch, mouse, and pen ----------
     Calls onHit(el) for every element with [data-paint] the pointer passes over. */
  KIT.dragPaint = function (svg, onHit) {
    svg._paintHit = onHit;          // later calls just swap the handler
    if (svg._paintBound) return;
    svg._paintBound = true;
    let painting = false;
    const hit = (e) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const target = el && el.closest && el.closest("[data-paint]");
      if (target && svg.contains(target)) svg._paintHit(target);
    };
    svg.addEventListener("pointerdown", (e) => { painting = true; hit(e); e.preventDefault(); });
    svg.addEventListener("pointermove", (e) => { if (painting) hit(e); });
    const stop = () => (painting = false);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    KIT.onLeave(() => { window.removeEventListener("pointerup", stop); window.removeEventListener("pointercancel", stop); });
  };

  /* Draw part of the screen again without losing the keyboard's place. draw() replaces the buttons inside box, so a
     student who moves with Tab would be sent back to the top of the page. Focus goes to the same button (data-k), or the
     one in the same position, or the nearest one that can be used. */
  KIT.keepFocus = function (box, draw) {
    const a = document.activeElement, stops = () => [...box.querySelectorAll('button, a[href], [tabindex="0"]')];
    const had = !!a && a !== document.body && box.contains(a) && a.matches(":focus-visible"), at = had ? stops().indexOf(a) : -1, key = had && a.getAttribute("data-k");
    draw();
    const now = document.activeElement;
    if (!had || (now && now !== document.body && now !== a) || (a.isConnected && !a.disabled)) return;
    const all = stops(), same = key && all.find((x) => x.getAttribute("data-k") === key), from = same ? all.indexOf(same) : Math.min(at, all.length - 1);
    const next = [...all.slice(from), ...all.slice(0, Math.max(0, from)).reverse()].find((x) => !x.disabled && x.getClientRects().length);
    if (next) next.focus({ preventScroll: true });
  };

  /* ---------- An accidental second click ----------
     One rule for every game (Chris, 2026-12-26): for half a second after a click, another click in the same place counts only
     if the same button is still there. So a double click on Next never answers the question that comes after it, and a double
     click on an X never presses what was under the window. A button drawn again in the same place with the same look, such
     as a + that redraws its row, is the same button. Yellow buttons and Next are always new ones, because they go on.
     Holding Enter down does not press a button that was not there when the key went down either.
     A choice that stays on the screen but changes its meaning (a number pad's Check, a plate in a kitchen) looks at
     KIT.SECOND_CLICK by itself. */
  KIT.SECOND_CLICK = 500;
  (function () {
    const sel = 'button, a[href], [role="button"], input, .ou-spot';
    let last = null, held = null;
    const look = (el) => { const r = el.getBoundingClientRect(); return { el, x: r.left, y: r.top, w: r.width, h: r.height, cls: (el.getAttribute("class") || "").split(" ")[0] }; };
    const same = (a, b) => a.el === b.el || (a.cls === b.cls && !b.el.matches(".primary, .next") && Math.abs(a.x - b.x) < 3 && Math.abs(a.y - b.y) < 3 && Math.abs(a.w - b.w) < 3 && Math.abs(a.h - b.h) < 3);
    document.addEventListener("click", (e) => {
      if (!e.isTrusted) return;
      const el = e.target.closest && e.target.closest(sel), now = performance.now(), keys = e.detail === 0;
      const near = last && now - last.at < KIT.SECOND_CLICK && last.keys === keys && (keys || Math.hypot(e.clientX - last.cx, e.clientY - last.cy) < 24);
      if (near && el && !same(last.look, look(el))) { e.stopImmediatePropagation(); e.preventDefault(); return; }
      if (el) last = { at: now, cx: e.clientX, cy: e.clientY, keys, look: look(el) };
    }, true);
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      if (!e.repeat) { held = document.activeElement; return; }
      if (document.activeElement !== held && document.activeElement && document.activeElement.matches(sel)) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  })();

  /* Make an SVG element act like a button for keyboard users */
  KIT.keyActivate = function (el, label, fn) {
    el.setAttribute("tabindex", "0");
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", label);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); }
    });
  };

  /* ---------- Screen too small ----------
     The games are made for a laptop (1366 by 768). Below 900 wide the top bar runs off the side, so the page would look
     broken. Every page shows this message over everything instead (Chris, 2026-12-13: better unable to play than feeling
     broken). It goes away when the window is big enough.
     The games are laid out at least 600 tall. A shorter window, which is what a student gets by zooming in to 125% or 150%,
     keeps that height and the page scrolls (shared/style.css; Chris, 2026-12-22). Under 400 tall (a phone on its side) the
     message shows. */
  KIT.MIN_SCREEN = { w: 900, h: 400 };
  (function () {
    let box = null;
    const check = () => {
      if (!document.body) return;
      const small = window.innerWidth < KIT.MIN_SCREEN.w || window.innerHeight < KIT.MIN_SCREEN.h;
      if (small && !box) {
        const p = (key, css) => { const e = document.createElement(key === "small_title" ? "h1" : "p"); e.textContent = KIT.t(key); e.style.cssText = css; return e; };
        box = document.createElement("div");
        box.id = "too-small"; box.setAttribute("role", "alertdialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", KIT.t("small_title"));
        box.style.cssText = "position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;background:#FFF3D6;color:#4A2E12;font-family:inherit;overflow:auto";
        box.append(p("small_title", "font-size:26px;line-height:1.2;margin:0;max-width:22em"), p("small_body", "font-size:19px;line-height:1.4;margin:0;max-width:24em"), p("small_tip", "font-size:16px;line-height:1.4;margin:0;max-width:26em;opacity:.85"), p("small_turn", "font-size:19px;line-height:1.4;margin:0;max-width:24em;font-weight:800"));
        document.body.append(box);
      }
      /* A tablet held upright is too narrow but wide enough on its side, so the message also says to turn it (iPad playtest, 2026-12-17).
         A phone is too small either way, so it never sees this line. */
      if (box) box.lastChild.hidden = !((navigator.maxTouchPoints || 0) > 0 && window.innerHeight > window.innerWidth && Math.max(screen.width, screen.height) >= KIT.MIN_SCREEN.w && Math.min(screen.width, screen.height) >= 640);
      /* While the message shows, nothing under it can be tapped or reached with the keyboard */
      if (box) [...document.body.children].forEach((el) => { if (el !== box) { if (small) el.setAttribute("inert", ""); else el.removeAttribute("inert"); } });
      if (box && !small) { box.remove(); box = null; }   // made again next time, in the language chosen by then
      document.body.classList.toggle("too-small", small);
    };
    window.addEventListener("resize", check);
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", check); else check();
    KIT.checkScreen = check;
  })();

  /* ---------- Progress cannot be saved ----------
     Says so once on each page, at the bottom of the screen, as soon as it is known. The student can keep playing. */
  (function () {
    let told = false;
    KIT.warnSave = () => {
      if (told) return;
      if (!document.body) { document.addEventListener("DOMContentLoaded", KIT.warnSave, { once: true }); return; }
      told = true;
      const words = KIT.t("save_blocked");
      const text = document.createElement("p"); text.textContent = words;
      const ok = document.createElement("button"); ok.type = "button"; ok.className = "btn"; ok.textContent = KIT.t("guide_ok");
      const box = document.createElement("div"); box.id = "save-note"; box.setAttribute("role", "alert");
      ok.addEventListener("click", () => box.remove());
      box.append(text);
      if (KIT.canSpeak && KIT.speakerIcon) {
        const say = document.createElement("button"); say.type = "button"; say.className = "speak"; say.setAttribute("aria-label", KIT.t("read_aloud"));
        say.append(KIT.speakerIcon()); say.addEventListener("click", () => KIT.speak(words));
        box.append(say);
      }
      box.append(ok);
      document.body.append(box);
    };
    const probe = () => { const k = "cteGames.check"; if (write(k, 1)) { try { localStorage.removeItem(k); } catch (e) {} } else KIT.warnSave(); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", probe); else probe();
  })();

  /* ---------- Screen cleanup ---------- */
  let leaveFns = [];
  KIT.onLeave = (fn) => leaveFns.push(fn);
  KIT.runLeave = () => { leaveFns.forEach((f) => { try { f(); } catch (e) {} }); leaveFns = []; };
})();
