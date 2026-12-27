/* Spring: Plan the Field (fractions, Math 4.NF.A.1 and 4.NF.B.3) */
(function () {
  const { h, s, t, ri, sfx, art } = KIT;
  KIT.jobs = KIT.jobs || {};
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  /* Problems like the ones in this game, with small numbers. The coach shows one as a worked example after a wrong
     answer, and does one together with the student after a second (see askNumber in shared/ui.js).
     Most reuse the words of the real problems. The ones that need a picture have their own words (ex_ in strings.js). */
  const frac = (d) => t("u_frac", { d });
  /* A friendly first guess for the division hint: a number of rows the water is really enough for, never the answer */
  KIT.vgTry = (e, r) => { const g = r > 10 ? 10 : r > 5 ? 5 : 2; return { g, eg: e * g }; };
  const EX = KIT.vgEx = {
    rest() { const d = pick([4, 6, 8]), a = ri(1, d - 3), b = ri(1, d - a - 2); return KIT.example(t("rv_rest_prompt", { a, b, d }), "sp1_reveal", { a, b, d }, "g", d - a - b, { unit: frac(d) }); },
    add(three) {
      const d = pick([6, 8, 10]), p = ri(1, 2), q = ri(1, 2), r = three ? 1 : 0, k = three ? "sp2c" : "sp2";
      return KIT.example(t(k + "_prompt", { p, q, r, d }), k + "_reveal", { p, q, r, d }, "s", p + q + r, { unit: frac(d) });
    },
    sub() { const d = pick([6, 8, 10]), n = ri(3, d - 1), k = ri(1, n - 1); return KIT.example(t("rv_sub_prompt", { n, k, d }), "rv_sub_reveal", { n, k, d }, "r", n - k, { unit: frac(d) }); },
    reduce() { const [n, d, k] = pick([[2, 4, 2], [2, 6, 2], [3, 6, 3], [2, 8, 2], [4, 8, 4]]); return KIT.example(t("ex_dyk_q", { n, d, rd: d / k }), "ex_dyk_steps", { n, d, k, rd: d / k }, "rn", n / k, { unit: frac(d / k) }); },
    equiv() { const [n, m, d] = pick([[1, 2, 4], [1, 2, 6], [1, 3, 6], [1, 2, 8], [2, 3, 6]]), per = d / m; return KIT.example(t("ex_equiv_q", { n, m, d, per }), "sp3_reveal", { n, m, d, per }, "k", n * per, { unit: frac(d) }); },
    share() { const e = ri(2, 5), r = ri(3, 6); return KIT.example(t("su3_prompt", { t: e * r, e }), "su3_reveal", { t: e * r, e }, "r", r, { unit: t("u_rows") }); },
    crates() { const n = ri(3, 5), c = ri(2, 5); return KIT.example(t("fa1_ask", { n, c }), "fa1_reveal", { n, c }, "m", n * c, { unit: t("u_dollars") }); },
    change() {
      const k1 = pick(["almonds", "peaches"]), k2 = pick(["grapes", "raisins"]), q1 = ri(1, 2), q2 = ri(1, 2), p1 = ri(2, 4), p2 = ri(2, 4), tot = q1 * p1 + q2 * p2;
      const v = { q1, q2, p1, p2, a1: q1 * p1, a2: q2 * p2, tot, pay: 20, item1: t("item_" + k1 + (q1 === 1 ? "_one" : "")), item2: t("item_" + k2 + (q2 === 1 ? "_one" : "")) };
      return KIT.example(t("ex_fa2_q", v), "fa2_reveal", v, "ch", 20 - tot, { unit: t("u_dollars") });
    },
    profit() { const s = ri(2, 6) * 10, w = ri(1, 4) * 10, p = ri(2, 9) * 10, e = s + w + p; return KIT.example(t("fa3_prompt", { s, w, e }), "fa3_reveal", { s, w, c: s + w, e }, "p", p, { unit: t("u_dollars") }); }
  };

  KIT.jobs.spring = function (mount) {
    const STD = ["4NFB3", "4NFA1"];
    const sh = KIT.JobShell({ id: "spring", title: t("job_spring"), rounds: 3, standards: STD, allStandards: STD });
    mount(sh.root);
    const stars = [0, 0, 0];
    [round1, round2, round3][KIT.demoRound || 0](); KIT.demoRound = 0; // demo mode can start on any round

    function setup(d) {
      sh.clearStage();
      const f = art.fit(d, 5, { x: 90, y: 150, w: 620, h: 300 });
      sh.svg.append(art.farmBg({ horizon: 120 }));
      const field = art.field(f, d);
      sh.svg.append(field.g);
      return { f, field };
    }

    /* Let the student tap or drag across rows. decide(row, i) is called per row hit. */
    function paintable(field, decide) {
      let mode = null;
      sh.svg.addEventListener("pointerdown", () => (mode = null));
      field.rows.forEach((row, i) => {
        row.g.setAttribute("data-paint", "1");
        row.g._hit = () => { mode = decide(row, i, mode); };
        KIT.keyActivate(row.g, t("strip_label", { n: i + 1 }), () => { mode = null; row.g._hit(); });
      });
      KIT.dragPaint(sh.svg, (el) => el._hit && el._hit());
    }

    function cropPicker(crops, onPick) {
      let current = crops[0];
      const btns = crops.map((c) => {
        const b = h("button", { type: "button", class: "crop-btn", "aria-pressed": String(c === current), onclick: () => {
          current = c; sfx.tap(); btns.forEach((x, k) => x.setAttribute("aria-pressed", String(crops[k] === c))); onPick && onPick(c);
        } }, art.cropIcon(c), h("span", {}, t("crop_" + c)));
        return b;
      });
      return { el: h("div", { class: "crop-pick" }, h("p", { class: "pick-label" }, t("pick_crop")), h("div", { class: "crop-row" }, btns)), get: () => current };
    }

    /* Round 1: plant a plan, then name the leftover fraction */
    function round1() {
      sh.setRound(0); sh.setFeedback(""); sh.setTrack("frac");
      const d = pick(KIT.adapt.pick("frac", [[4, 6], [6, 8, 10], [8, 10, 12], [10, 12]]));
      const a = ri(1, d - 3), b = ri(1, d - a - 2), g = d - a - b;
      const { f, field } = setup(d);
      const picker = cropPicker(["almonds", "tomatoes", "grapes"]);
      paintable(field, (row, i) => {
        if (row.crop !== picker.get()) { field.plant(i, picker.get()); sfx.plant(); }
      });
      const done = h("button", { type: "button", class: "btn primary big", onclick: check }, t("done_planting"));
      sh.setPrompt(t("sp1_prompt", { a, b, d }));
      sh.setWork(picker.el, done);
      let misses = 0;

      function check() {
        const count = (c) => field.rows.filter((r) => r.crop === c).length;
        if (field.rows.some((r) => !r.crop)) { sfx.bad(); sh.setFeedback(t("sp1_fill_all"), "hint"); return; }
        const pa = count("almonds"), pb = count("tomatoes");
        const planned = pa === a && pb === b;
        if (!planned && ++misses < 3) { sfx.bad(); sh.setFeedback(t("sp1_wrong", { a, b, d, pa, pb }), "hint"); return; }
        /* A third miss: Rosa plants the plan, so nobody is stuck here. The star comes from the question after it. */
        if (planned) { sfx.good(); sh.setFeedback(""); }
        else { sfx.tap(); for (let i = 0; i < d; i++) field.plant(i, i < a ? "almonds" : i < a + b ? "tomatoes" : "grapes"); sh.setFeedback(t("sp1_shown", { a, b, d }), "reveal"); }
        field.rows.forEach((r) => { r.g.removeAttribute("data-paint"); r.g.removeAttribute("tabindex"); });
        sh.setPrompt(t(planned ? "sp1_ask" : "sp1_ask_shown"));
        sh.askNumber({
          unit: t("u_frac", { d }), answer: g, track: "frac",
          hints: [t("sp1_h1", { d }), t("sp1_h2", { d, a, b })],
          reveal: t("sp1_reveal", { d, a, b, g }), example: () => EX.rest(),
          good: t("sp1_good", { g, d }),
          done: (star) => {
            stars[0] = sh.star(0, star);
            // Line rows up (almonds, tomatoes, grapes) so equal groups line up with the grapes
            const arrange = () => { for (let i = 0; i < d; i++) field.plant(i, i < a ? "almonds" : i < a + b ? "tomatoes" : "grapes"); };
            setTimeout(() => offerReduce({ f, n: g, d, what: t("what_grapes"), arrange, next: round2 }), 700);
          }
        });
      }
    }

    /* Round 2: add two fractions with the same denominator */
    function round2() {
      sh.setRound(1); sh.setFeedback(""); sh.setTrack("frac");
      const lv = KIT.adapt.level("frac");
      const d = pick([[4, 6], [8, 10, 12], [10, 12], [12]][lv]);
      const [q0, q1] = [[1, 2], [1, 3], [2, 4], [2, 4]][lv];
      // Expert level adds a third crop: three fractions at once
      const p = ri(q0, q1), q = ri(q0, q1), r = lv === 3 ? ri(1, 3) : 0, sum = p + q + r;
      const { f, field } = setup(d);
      for (let i = 0; i < d; i++) field.plant(i, i < p ? "tomatoes" : i < p + q ? "peppers" : i < sum ? "squash" : "almonds");
      const tag = (i0, i1, crop) => ({ i0, i1, crop, text: i1 - i0 + "/" + d });
      const tags = art.cropTags(f, [tag(0, p, "tomatoes"), tag(p, p + q, "peppers")].concat(r ? [tag(p + q, sum, "squash")] : []));
      sh.svg.append(tags);
      const v = { p, q, r, d, s: sum };
      const k3 = r ? "sp2c" : "sp2";
      sh.setPrompt(t(k3 + "_prompt", v));
      sh.askNumber({
        unit: t("u_frac", { d }), answer: sum, track: "frac",
        hints: [t("sp2_h1"), t(k3 + "_h2", v)],
        reveal: t(k3 + "_reveal", v), example: () => EX.add(!!r),
        good: t(k3 + "_good", v),
        done: (star) => {
          stars[1] = sh.star(1, star);
          tags.remove();
          sh.svg.append(art.fracBracket(f, 0, sum, sum + "/" + d, "#2E7D32"));
          setTimeout(() => offerReduce({ f, n: sum, d, what: t(r ? "what_veg3" : "what_veg"), next: round3 }), 800);
        }
      });
    }

    /* Did you know? + optional bonus: when n/d can be written with a smaller
       denominator, offer a bonus question, or just show the equivalent fraction. */
    function offerReduce(o) {
      const k = gcd(o.n, o.d);
      const rn = o.n / k, rd = o.d / k;
      if (k === 1 || rd === 1) { sh.nextButton(t("next"), o.next); return; }   // nothing to reduce, or the whole field (4/4)
      const vars = { n: o.n, d: o.d, rn, rd, k, what: o.what };
      const extras = [];
      const showVisual = () => {
        if (o.arrange) o.arrange();
        extras.push(art.partLines(o.f, o.d, rd));
        sh.svg.append(extras[extras.length - 1]);
      };
      const explain = () => {
        sh.svg.append(art.label(o.f.X(o.d / 2), o.f.Y(0) - 50, o.n + "/" + o.d + " = " + rn + "/" + rd, { size: 22, fill: "#C8F7C5" }));
        sh.nextButton(t("next"), o.next);
      };
      sh.setWork(h("div", { class: "dyk" },
        h("div", { class: "dyk-title" }, t("dyk_title")),
        h("p", {}, t("dyk_q", vars)),
        h("div", { class: "btn-row" },
          h("button", { type: "button", class: "btn primary", onclick: bonus }, "★ " + t("dyk_bonus")),
          h("button", { type: "button", class: "btn", onclick: show }, t("dyk_show")))));

      function show() {
        sfx.tap(); showVisual();
        sh.setFeedback(t("dyk_explain", vars), "reveal", { told: true });
        explain();
      }
      function bonus() {
        sfx.tap(); showVisual();
        sh.setFeedback("");
        sh.setPrompt(t("dyk_bonus_prompt", vars));
        sh.askNumber({
          unit: t("u_frac", { d: rd }), answer: rn,
          hints: [t("dyk_h1", vars), t("dyk_h2", vars)],
          reveal: t("dyk_explain", vars), example: () => EX.reduce(),
          good: t("dyk_bonus_good") + " " + t("dyk_explain", vars),
          done: () => setTimeout(explain, 700)
        });
      }
    }
    function gcd(x, y) { return y ? gcd(y, x % y) : x; }

    /* Round 3: plant n/m of a field split into d rows, then write it as ?/d */
    function round3() {
      sh.setRound(2); sh.setFeedback(""); sh.setTrack("frac");
      const [n, m, d] = pick(KIT.adapt.pick("frac", [
        [[1, 2, 4], [1, 2, 6], [1, 3, 6], [1, 2, 8]],
        [[1, 2, 8], [1, 2, 6], [1, 2, 10], [1, 4, 8], [3, 4, 8], [1, 3, 6], [2, 3, 6], [3, 4, 12], [2, 3, 12], [2, 5, 10], [3, 5, 10]],
        [[3, 4, 12], [2, 3, 12], [3, 5, 10], [4, 5, 10], [5, 6, 12], [3, 4, 8]],
        [[5, 6, 12], [4, 5, 10], [3, 4, 12], [2, 3, 12]]]));
      const per = d / m, k = n * per;
      const { f, field } = setup(d);
      sh.svg.append(art.partLines(f, d, m));
      paintable(field, (row, i, mode) => {
        const m2 = mode || (row.crop ? "remove" : "add");
        if (m2 === "add" && !row.crop) { field.plant(i, "oranges"); sfx.plant(); }
        if (m2 === "remove" && row.crop) { field.plant(i, null); sfx.tap(); }
        return m2;
      });
      const done = h("button", { type: "button", class: "btn primary big", onclick: check }, t("done_planting"));
      sh.setPrompt(t("sp3_prompt", { n, m }));
      sh.setWork(h("div", { class: "crop-pick single" }, art.cropIcon("oranges"), h("span", {}, t("crop_oranges"))), done);
      let misses = 0;

      function check() {
        const have = field.rows.filter((r) => r.crop).length;
        const planned = have === k;
        if (!planned && ++misses < 3) { sfx.bad(); sh.setFeedback(t("sp3_wrong", { n, m, k: have }), "hint"); return; }
        if (planned) { sfx.good(); sh.setFeedback(""); }
        else { sfx.tap(); for (let i = 0; i < d; i++) field.plant(i, i < k ? "oranges" : null); sh.setFeedback(t("sp3_shown", { n, m }), "reveal"); }
        field.rows.forEach((r) => { r.g.removeAttribute("data-paint"); r.g.removeAttribute("tabindex"); });
        sh.setPrompt(t("sp3_ask", { n, m, d }));
        sh.askNumber({
          unit: t("u_frac", { d }), answer: k, track: "frac",
          hints: [t("sp3_h1"), t("sp3_h2", { m, per, n })],
          reveal: t("sp3_reveal", { n, per, k, m, d }), example: () => EX.equiv(),
          good: t("sp3_good", { n, m, k, d }),
          done: (star) => {
            stars[2] = sh.star(2, star);
            setTimeout(() => sh.nextButton(t("continue"), () => sh.finish({ stars, unlocks: ["farmer"], msg: t("sp_done_msg") })), 800);
          }
        });
      }
    }
  };
})();
