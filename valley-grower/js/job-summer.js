/* Summer: Water the Crops (Science 4-LS1-1, History 4.4.7, Math 4.NBT.B.6) */
(function () {
  const { h, s, t, ri, sfx, art } = KIT;
  KIT.jobs = KIT.jobs || {};

  KIT.jobs.summer = function (mount) {
    const sh = KIT.JobShell({ id: "summer", title: t("job_summer"), rounds: 3, standards: ["LS1_1"], allStandards: ["LS1_1", "HSS447", "4NBT6"] });
    mount(sh.root);
    const stars = [0, 0, 0];
    [round1, round2, round3][KIT.demoRound || 0](); KIT.demoRound = 0; // demo mode can start on any round

    /* Round 1: find plant parts by what they do */
    function round1() {
      sh.setRound(0); sh.setStandards(["LS1_1"]); sh.setFeedback(""); sh.clearStage();
      sh.svg.append(art.farmBg({ horizon: 380, ground: "#8D5A33" }));
      const pd = art.plantDiagram();
      sh.svg.append(pd.g);
      const order = ["roots", "stem", "leaves", "flower", "fruit"];
      let step = 0, mistakes = 0;
      const labels = s("g");
      sh.svg.append(labels);
      order.forEach((name, i) => {
        const el = pd.parts[name];
        const choose = () => {
          if (step >= order.length || el.classList.contains("found")) return;
          if (name === order[step]) {
            el.classList.add("found"); sfx.good();
            labels.append(art.partName(name));
            sh.setFeedback(t("su1_good", { part: t("su1_is_" + name) }), "good");
            step++;
            /* A student who taps the next part before the words change may already be past the last one */
            if (step < order.length) setTimeout(() => { if (step < order.length) ask(); }, 700);
            else finishRound();
          } else {
            mistakes++; sfx.bad();
            el.classList.remove("nope"); void el.getBoundingClientRect(); el.classList.add("nope");
            sh.setFeedback(t("su1_try", { part: t("su1_is_" + name) }), "hint");
          }
        };
        el.addEventListener("click", choose);
        KIT.keyActivate(el, t("part_n", { n: i + 1 }), choose);
      });
      ask();
      sh.setWork();

      function ask() { sh.setPrompt(t("su1_prompt_intro") + t("su1_q_" + order[step])); }
      function finishRound() {
        stars[0] = sh.star(0, mistakes <= 2);
        sh.setPrompt(t("su1_done"));
        setTimeout(() => sh.nextButton(t("next"), round2), 600);
      }
    }

    /* Round 2: put the water's trip in order */
    function round2() {
      sh.setRound(1); sh.setStandards(["HSS447"]); sh.setFeedback(""); sh.clearStage();
      const map = art.waterMap();
      sh.svg.append(map.g);
      const badges = s("g");
      sh.svg.append(badges);
      let next = 0, mistakes = 0;
      const steps = [1, 2, 3, 4, 5];
      const shuffled = steps.slice().sort(() => Math.random() - 0.5);
      if (shuffled.join() === steps.join()) shuffled.reverse();
      const list = h("div", { class: "step-list" });
      shuffled.forEach((n) => {
        const b = h("button", { type: "button", class: "step-card", onclick: () => choose(n, b) }, h("span", { class: "step-num" }, ""), h("span", {}, t("su2_s" + n)));
        list.append(b);
      });
      sh.setPrompt(t("su2_prompt"));
      sh.setWork(list);

      function choose(n, b) {
        if (b.classList.contains("done")) return;
        if (n === next + 1) {
          sfx.good();
          const onIt = document.activeElement === b;
          b.classList.add("done"); b.disabled = true;
          if (onIt) { const left = list.querySelector("button:not(:disabled)"); if (left) left.focus({ preventScroll: true }); }   // keep the keyboard's place
          b.querySelector(".step-num").textContent = n;
          map.water[next].classList.add("show");
          const [x, y] = map.spots[next];
          badges.append(s("g", { class: "badge-pop" }, s("circle", { cx: x, cy: y, r: 17, fill: "#1E4FA8", stroke: "#fff", "stroke-width": 3 }), s("text", { x, y: y + 6, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#fff" }, n)));
          sh.setFeedback("");
          next++;
          if (next === 5) {
            stars[1] = sh.star(1, mistakes <= 2);
            sh.setFeedback(t("su2_good"), "good");
            setTimeout(() => sh.nextButton(t("next"), round3), 900);
          }
        } else {
          mistakes++; sfx.bad();
          b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake");
          sh.setFeedback(t("su2_try"), "hint");
        }
      }
    }

    /* Round 3: share water among rows (division) */
    function round3() {
      sh.setRound(2); sh.setStandards(["4NBT6"]); sh.setFeedback(""); sh.clearStage(); sh.setTrack("div");
      const [e0, e1, r0, r1] = KIT.adapt.pick("div", [[2, 5, 4, 9], [3, 9, 6, 14], [4, 9, 12, 30], [6, 9, 25, 99]]);
      const e = ri(e0, e1), r = ri(r0, r1), total = e * r;
      sh.svg.append(art.farmBg({ horizon: 60, ground: "#B8D98A" }));
      const wr = art.waterRows(15);
      sh.svg.append(wr.g);
      sh.svg.append(sign(t("water_today", { t: total })));
      sh.setPrompt(t("su3_prompt", { t: total, e }));
      sh.askNumber({
        unit: t("u_rows"), answer: r, track: "div",
        hints: [t("su3_h1", { t: total, e }), t("su3_h2", { e, t: total, ...KIT.vgTry(e, r) })],
        reveal: t("su3_reveal", { t: total, e, r }), example: () => KIT.vgEx.share(),
        good: t("su3_good", { t: total, e, r }),
        done: (star) => {
          stars[2] = sh.star(2, star);
          const fast = KIT.reducedMotion();
          wr.rows.slice(0, r).forEach((row, i) => setTimeout(() => { row.classList.add("wet"); }, fast ? 0 : i * 90));
          setTimeout(() => sfx.water(Math.max(1.2, r * 0.09 + 0.5)), 450);   // after the right-answer chime
          setTimeout(() => sh.nextButton(t("continue"), () => sh.finish({ stars, unlocks: ["envsci", "agmech"], msg: t("su_done_msg") })), 1400);
        }
      });
    }

    function sign(text) {
      const g = s("g", { class: "top-sign", transform: "translate(400 64)" });
      g.append(
        s("rect", { x: -140, y: -26, width: 280, height: 50, rx: 12, fill: "#E1F5FE", stroke: "#0277BD", "stroke-width": 3 }),
        s("path", { d: "M-118 -14 C-118 -14 -130 2 -130 8 a12 12 0 0 0 24 0 C-106 2 -118 -14 -118 -14 Z", fill: "#29B6F6" }),
        s("text", { x: 14, y: 8, "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: "#1F2A44" }, text));
      return g;
    }
  };
})();
