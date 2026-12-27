/* Job 3: Tiny House Challenge
   Math 4.MD.A.3, Science 3-5-ETS1-1, 3-5-ETS1-3, 4-ESS3-2 */
(function () {
  const { h, s, t, sfx, art } = KIT;
  KIT.jobs = KIT.jobs || {};

  const BUDGET = 600, WALL = 10, FLOOR = 5, BRACE = 15, MIN_AREA = 40;
  const LOT_W = 14, LOT_H = 10;
  /* What it takes to pass the shake test: every wall has 1 brace for each 4 ft of its length, rounded up (up to 4 ft: 1,
     up to 8 ft: 2, up to 12 ft: 3), anywhere on that wall, and the total cost is $600 or less. Students are told up front that
     every wall needs braces and longer walls need more. The exact numbers show on the wall tags after the first test. */
  const needFor = (len) => Math.ceil(len / 4);

  KIT.jobs.house = function (mount) {
    const sh = KIT.JobShell({ id: "house", title: t("job_house"), rounds: 3, standards: ["4MDA3", "ETS1_1"], allStandards: ["4MDA3", "ETS1_1", "ETS1_3", "ESS3_2"] });
    mount(sh.root);
    const f = art.fit(LOT_W, LOT_H, { x: 60, y: 64, w: 680, h: 440 });
    let L = 5, W = 5;
    let areaStar = 1, tests = 0, strengthFails = 0;
    let tested = false; // a shake test has run on this size, so the wall tags can say exactly what each wall needs
    let braces = {}; // key "wall:i" -> true
    let houseG, slotsG, bracesG, overlayG, tagsG;

    /* ---------- Phase 1: pick a size ---------- */
    function design() {
      sh.setRound(0); sh.setStandards(["4MDA3", "ETS1_1"]); sh.setFeedback("");
      braces = {}; tested = false;
      drawLot(); drawHouse(false);
      sh.setPrompt(t("h_intro"));
      const lenStep = stepper(t("h_length"), () => L, (v) => { L = v; drawHouse(false); }, 3, 12);
      const widStep = stepper(t("h_width"), () => W, (v) => { W = v; drawHouse(false); }, 3, 8);
      const build = h("button", { type: "button", class: "btn primary big", onclick: () => { sfx.tap(); checkArea(); } }, t("h_build"));
      sh.setWork(h("div", { class: "design" }, lenStep, widStep, build));
    }

    function stepper(label, get, set, min, max) {
      const val = h("output", { class: "step-val" });
      const render = () => { val.textContent = get() + " " + t("u_ft"); minus.disabled = get() <= min; plus.disabled = get() >= max; };
      const minus = h("button", { type: "button", class: "step-btn", "aria-label": label + " −", onclick: () => { set(get() - 1); sfx.tap(); render(); } }, "−");
      const plus = h("button", { type: "button", class: "step-btn", "aria-label": label + " +", onclick: () => { set(get() + 1); sfx.tap(); render(); } }, "+");
      render();
      return h("div", { class: "stepper" }, h("span", { class: "step-label" }, label), minus, val, plus);
    }

    function checkArea() {
      const A = L * W, P = 2 * (L + W);
      sh.setPrompt(t("h_area_ask", { l: L, w: W }));
      sh.setFeedback("");
      sh.askNumber({
        unit: t("u_sqft"), answer: A,
        hints: [t("h_area_h1"), t("h_area_h2", { l: L, w: W })],
        reveal: t("h_area_reveal", { l: L, w: W, a: A }),
        example: () => { const l = KIT.ri(3, 6), w = KIT.ri(2, 4); return KIT.example(t("rb_area_prompt", { w: l, h: w }), "h_area_reveal", { l, w }, "a", l * w, { unit: t("u_sqft") }); },
        done: (star) => {
          areaStar = sh.star(0, star);
          const go = () => {
            if (A < MIN_AREA) { sfx.bad(); design(); sh.setFeedback(t("h_too_small", { a: A }), "hint"); return; }
            const base = P * WALL + A * FLOOR;
            if (base > BUDGET) { sfx.bad(); design(); sh.setFeedback(t("h_over_design", { t: base }), "hint"); return; }
            braceStep();
          };
          /* After a shown answer the student reads it for as long as they like. A right answer goes on by itself. */
          if (star) setTimeout(go, 900); else setTimeout(() => sh.nextButton(t("next"), go), 700);
        }
      });
    }

    /* ---------- Phase 2: add braces and shake-test ---------- */
    function braceStep() {
      sh.setRound(1); sh.setStandards(["ETS1_3", "ESS3_2"]); sh.setFeedback("");
      drawHouse(true);
      sh.setPrompt(t("h_brace_prompt"));
      renderWork();
    }

    function walls() {
      const hx = Math.floor((LOT_W - L) / 2), hy = Math.floor((LOT_H - W) / 2);
      return [
        { id: "top", len: L, at: (i) => [hx + i + 0.5, hy] },
        { id: "bottom", len: L, at: (i) => [hx + i + 0.5, hy + W] },
        { id: "left", len: W, at: (i) => [hx, hy + i + 0.5] },
        { id: "right", len: W, at: (i) => [hx + L, hy + i + 0.5] }
      ];
    }
    const braceCount = () => Object.keys(braces).length;
    const haveOn = (w) => { let n = 0; for (let i = 0; i < w.len; i++) if (braces[w.id + ":" + i]) n++; return n; };
    const shortBy = (w) => Math.max(0, needFor(w.len) - haveOn(w));

    /* A tag beside each wall: how many braces it has, and after a test, how many more it needs or that it is strong.
       Walls that cracked keep their red line until they have enough braces. */
    function drawTags(fresh) {
      if (!tagsG) return;
      tagsG.replaceChildren();
      overlayG.replaceChildren();
      const hx = Math.floor((LOT_W - L) / 2), hy = Math.floor((LOT_H - W) / 2);
      const mid = { top: [hx + L / 2, hy, 0, -38], bottom: [hx + L / 2, hy + W, 0, 40], left: [hx, hy + W / 2, -1, 0], right: [hx + L, hy + W / 2, 1, 0] };
      walls().forEach((w) => {
        const have = haveOn(w), more = shortBy(w);
        let text, o;
        if (tested && more) { text = t("tag_more", { n: more }); o = { cls: "wall-tag short", fill: "#FDE3E3", stroke: "#D93A3F", color: "#8E1B1F" }; }
        else if (tested) { text = t("tag_ok"); o = { cls: "wall-tag strong", fill: "#DDF5E5", stroke: "#2E9E5B", color: "#145C34" }; }
        else if (!have) { text = t("tag_none"); o = { cls: "wall-tag none", fill: "#FFF3C4", stroke: "#F28C28", color: "#6B4B00" }; }
        else { text = t(have === 1 ? "tag_n1" : "tag_n", { n: have }); o = { cls: "wall-tag" }; }
        /* One tag holds the wall's length and its braces: on one line above and below the house, on two lines at the sides.
           A tag at the side stands clear of its wall by half its own width, and stays on the picture. */
        const m = mid[w.id], [x, y] = f.P(m[0], m[1], true), tag = wallTag(w.len + " " + t("u_ft"), text, !!m[2], o), half = tag._half;
        tag.setAttribute("transform", `translate(${Math.max(half + 6, Math.min(794 - half, x + m[2] * (half + 22)))},${y + m[3]})`);
        tag.setAttribute("aria-hidden", "true");
        tagsG.append(tag);
        if (tested && more) drawCrack(w, fresh);   // the red line shows right after a test, the crack stays until the wall has enough braces
      });
    }
    function wallTag(len, state, tall, o) {
      if (!tall) { const text = len + ": " + state.charAt(0).toLowerCase() + state.slice(1), g = art.label(0, 0, text, Object.assign({ size: 20 }, o)); g._half = text.length * 5.6 + 11; return g; }
      const half = Math.max(len.length * 6.2, state.length * 4.9) + 12, word = (y, size, fill, text) => s("text", { x: 0, y, "text-anchor": "middle", "font-size": size, "font-weight": 900, fill }, text);
      const g = s("g", { class: "lbl " + o.cls }, s("rect", { x: -half, y: -29, width: 2 * half, height: 58, rx: 11, fill: o.fill || "#fff", stroke: o.stroke || "#1F2A44", "stroke-width": 2 }), word(-5, 22, "#1F2A44", len), word(18, 17, o.color || "#1F2A44", state));
      g._half = half;
      return g;
    }
    const spotLabel = (w) => {
      const more = shortBy(w), have = haveOn(w);
      const state = tested ? (more ? t("tag_more", { n: more }) : t("tag_ok")) : !have ? t("tag_none") : t(have === 1 ? "tag_n1" : "tag_n", { n: have });
      return t("brace_spot", { wall: t("wall_" + w.id, { n: w.len }) }) + ". " + state;
    };
    const relabel = () => slotsG.querySelectorAll(".slot").forEach((el) => el.setAttribute("aria-label", spotLabel(el._wall)));
    const totals = () => {
      const A = L * W, P = 2 * (L + W), n = braceCount();
      return { A, P, n, wc: P * WALL, fc: A * FLOOR, bc: n * BRACE, total: P * WALL + A * FLOOR + n * BRACE };
    };

    function renderWork() {
      const c = totals();
      const over = c.total > BUDGET;
      const row = (label, val, cls) => h("div", { class: "r-row " + (cls || "") }, h("span", {}, label), h("b", {}, "$" + val));
      const receipt = h("div", { class: "receipt" + (over ? " over" : "") },
        row(t("h_r_walls", { p: c.P }), c.wc),
        row(t("h_r_floor", { a: c.A }), c.fc),
        row(t("h_r_braces", { n: c.n }), c.bc),
        row(t("h_r_total"), c.total, "total"),
        row(t("h_r_budget"), BUDGET, "budget"));
      const shake = h("button", { type: "button", class: "btn primary big", onclick: runTest }, t("h_shake"));
      const redo = h("button", { type: "button", class: "btn", onclick: () => { sfx.tap(); design(); } }, t("h_redesign"));
      sh.setWork(h("div", { class: "brace-work" }, h("div", { class: "btn-row" }, redo, shake), receipt));   // buttons first, so a long message never pushes them off a short screen
    }

    function runTest() {
      if (!braceCount()) { sfx.bad(); sh.setFeedback(t("h_need_brace"), "hint"); return; }
      tests++;
      sh.setFeedback(t("h_test_n", { n: tests }));
      sh.work.querySelectorAll("button").forEach((b) => (b.disabled = true));
      slotsG.classList.add("locked");
      const dur = KIT.reducedMotion() ? 600 : 1700;
      sfx.rumble(dur / 1000);
      houseG.classList.add("quake");
      sh.stage.classList.add("quake-stage");
      setTimeout(() => {
        houseG.classList.remove("quake");
        sh.stage.classList.remove("quake-stage");
        slotsG.classList.remove("locked");
        evaluate();
      }, dur);
    }

    function evaluate() {
      const weak = walls().filter(shortBy);
      const c = totals();
      tested = true;
      renderWork();
      drawTags(true);
      relabel();
      if (weak.length) {
        strengthFails++;
        sfx.crack();
        /* Say why it failed: which walls cracked and how many more braces each one needs. The same numbers are on the red tags. */
        const names = weak.map((w) => t("h_weak_item", { wall: t("wall_" + w.id, { n: w.len }), n: shortBy(w) }));
        sh.setPrompt(t("h_brace_retry"));
        const said = t("h_test_n", { n: tests }) + ": " + t(weak.length === 1 ? "h_weak1" : "h_weak", { n: weak.length });
        sh.setFeedback(said + "<br><b>" + t("h_rule_hint") + "</b>", "hint");
        KIT.announce(said + " " + names.join(". ") + ". " + t("h_rule_hint"));   // screen readers also hear which walls, since the tags are pictures
        return;
      }
      if (c.total > BUDGET) {
        sfx.bad();
        sh.setPrompt(t("h_brace_prompt"));
        /* Extra braces to take off, or a size that costs too much even with just enough braces */
        const extra = c.n > walls().reduce((n, w) => n + needFor(w.len), 0);
        sh.setFeedback(t(extra ? "h_strong_over" : "h_strong_size", { t: c.total, o: c.total - BUDGET }), "hint");
        return;
      }
      sfx.good();
      sh.setRound(2);
      houseG.classList.add("passed");
      slotsG.classList.add("locked");
      sh.setPrompt(t("h_pass_coach"));
      /* In 3D the crew cheers beside the house (cheer-bic.js), so the coach's cheer over the scene is skipped */
      sh.setFeedback(t("h_pass"), "good", { quiet: !!(KIT.vg3d && KIT.vg3d.stage) });
      const starTests = sh.star(1, tests <= 3);
      sh.star(2, true);
      sh.nextButton(t("continue"), () => sh.finish({
        stars: [areaStar, starTests, 1],
        unlocks: ["engineer", "welder"],
        msg: t("h_done_msg", { l: L, w: W, t: c.total })
      }));
    }

    /* ---------- Drawing ---------- */
    function drawLot() {
      sh.clearStage();
      sh.svg.append(art.grass(), art.lot(f));
      houseG = s("g", { class: "house" });
      sh.svg.append(houseG);
    }

    function drawHouse(withSlots) {
      houseG.replaceChildren();
      houseG.classList.remove("passed");
      const hx = Math.floor((LOT_W - L) / 2), hy = Math.floor((LOT_H - W) / 2);
      houseG.append(art.house(f, { hx, hy, L, W }, houseG));
      const top = f.P(hx + L / 2, hy, true), side = f.P(hx, hy + W / 2, true);
      overlayG = s("g", { class: "overlays" });
      bracesG = s("g", { class: "braces" });
      slotsG = s("g", { class: "slots" });
      tagsG = withSlots ? s("g", { class: "wall-tags" }) : null;
      houseG.append(overlayG, bracesG, slotsG);
      if (!withSlots) houseG.append(   // once there are braces, the wall tags say the lengths
        art.label(top[0], top[1] - 36, L + " " + t("u_ft"), { size: 20 }),
        art.label(side[0] - 50, side[1], W + " " + t("u_ft"), { size: 20 }));
      if (!withSlots) return;
      houseG.append(tagsG);
      walls().forEach((wl) => {
        for (let i = 0; i < wl.len; i++) {
          const [gx, gy] = wl.at(i);
          const [cx, cy] = f.P(gx, gy, true), key = wl.id + ":" + i;
          const r = Math.max(11, f.u * 0.3);
          const slot = s("g", { class: "slot" },
            s("circle", { cx, cy, r: Math.max(r + 4, f.u * 0.48), class: "slot-hit" }),   // as big a tap target as fits between neighbors
            art.braceSpot(cx, cy, r * 1.12));
          const toggle = () => {
            if (slotsG.classList.contains("locked")) return;
            if (braces[key]) { delete braces[key]; if (slot._brace._off) slot._brace._off(); slot._brace.remove(); slot.classList.remove("on"); sfx.tap(); }
            else { braces[key] = true; slot._brace = art.brace(f, gx, gy, r); bracesG.append(slot._brace); slot.classList.add("on"); sfx.drill(); }
            slot.setAttribute("aria-pressed", String(!!braces[key]));
            renderWork();
            drawTags(false);
            relabel();
          };
          slot.addEventListener("click", toggle);
          slot._wall = wl;
          KIT.keyActivate(slot, spotLabel(wl), toggle);
          slot.setAttribute("aria-pressed", "false");
          slotsG.append(slot);
        }
      });
      drawTags(false);
    }

    function drawCrack(wl, fresh) {
      const [ax, ay] = wl.at(0), [bx, by] = wl.at(wl.len - 1);
      const horiz = wl.id === "top" || wl.id === "bottom";
      const [x1, y1] = f.P(ax - (horiz ? 0.5 : 0), ay - (horiz ? 0 : 0.5), true);
      const [x2, y2] = f.P(bx + (horiz ? 0.5 : 0), by + (horiz ? 0 : 0.5), true);
      if (fresh) overlayG.append(s("line", { x1, y1, x2, y2, class: "weak-wall" }));
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      const d = horiz
        ? `M${mx - 24} ${my - 14} l10 10 l-6 6 l12 4 l-4 8 l14 6`
        : `M${mx - 14} ${my - 24} l10 10 l6 -6 l4 12 l8 -4 l6 14`;
      overlayG.append(s("path", { d, class: "crack" }));
    }

    /* ---------- Start ----------
       Down here so everything above exists first. Demo mode can start on round 2 (KIT.demoRound), with a house
       that fits the lot and the budget already designed. */
    if (KIT.demoRound === 1) { L = 8; W = 5; drawLot(); braceStep(); } else design();
    KIT.demoRound = 0;
  };
})();
