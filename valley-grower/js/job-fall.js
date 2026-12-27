/* Fall: Harvest and Market (Math 4.MD.A.2, 4.OA.A.3, History 4.4.6) */
(function () {
  const { h, s, t, ri, sfx, art } = KIT;
  KIT.jobs = KIT.jobs || {};

  KIT.jobs.fall = function (mount) {
    const sh = KIT.JobShell({ id: "fall", title: t("job_fall"), rounds: 3, standards: ["4MDA2"], allStandards: ["4MDA2", "4OAA3", "HSS446"] });
    mount(sh.root);
    const stars = [0, 0, 0];
    [round1, round2, round3][KIT.demoRound || 0](); KIT.demoRound = 0; // demo mode can start on any round

    /* Round 1: load exactly n crates, then find the price of the order */
    function round1() {
      sh.setRound(0); sh.setFeedback(""); sh.clearStage(); sh.setTrack("money");
      const lv = KIT.adapt.level("money");
      const n = ri(5, 9), c = lv === 0 ? ri(2, 5) : lv === 1 ? [6, 7, 8, 9, 12, 15][ri(0, 5)] : lv === 2 ? ri(12, 25) : ri(25, 99);
      sh.setStandards(c >= 10 ? ["4MDA2", "4NBT5"] : ["4MDA2"]);
      sh.svg.append(art.farmBg({ horizon: 200, ground: "#D7C9A0" }));
      const truck = art.truck();
      sh.svg.append(truck);
      const crateLayer = s("g");
      sh.svg.append(crateLayer);
      const W = 52;
      const crates = Array.from({ length: 12 }, (_, i) => ({ i, where: "pile" }));
      const pilePos = (i) => [60 + (i % 3) * (W + 14), 210 + Math.floor(i / 3) * (W * 0.7 + 22)];
      const truckPos = (j) => [430 + (j % 5) * (W + 2), 292 - Math.floor(j / 5) * (W * 0.7 + 10)];
      const count = h("div", { class: "crate-count" });
      const els = crates.map((cr) => {
        const g = s("g", { class: "crate-btn" });
        g.append(art.crate(0, 0, W));
        const toggle = () => { cr.where = cr.where === "pile" ? "truck" : "pile"; sfx.crate(); layout(); };
        g.addEventListener("click", toggle);
        KIT.keyActivate(g, t("crate"), toggle);
        crateLayer.append(g);
        return g;
      });
      function layout() {
        let p = 0, tr = 0;
        crates.forEach((cr, k) => {
          const [x, y] = cr.where === "pile" ? pilePos(p++) : truckPos(tr++);
          els[k].setAttribute("transform", `translate(${x} ${y})`);
        });
        count.textContent = t("fa1_count", { k: tr });
      }
      layout();
      const ship = h("button", { type: "button", class: "btn primary big", onclick: check }, t("fa1_ship"));
      sh.setPrompt(t("fa1_prompt", { n }));
      sh.setWork(count, ship);

      function check() {
        const k = crates.filter((cr) => cr.where === "truck").length;
        if (k > n) { sfx.bad(); sh.setFeedback(t("fa1_too_many", { k, n }), "hint"); return; }
        if (k < n) { sfx.bad(); sh.setFeedback(t("fa1_too_few", { k, n }), "hint"); return; }
        sfx.good(); sh.setFeedback("");
        els.forEach((g) => { g.style.pointerEvents = "none"; g.removeAttribute("tabindex"); });
        sh.setPrompt(t("fa1_ask", { c, n }));
        sh.askNumber({
          track: "money", unit: t("u_dollars"), answer: n * c,
          hints: [t("fa1_h1"), t("fa1_h2", { n, c })],
          reveal: t("fa1_reveal", { n, c, m: n * c }), example: () => KIT.vgEx.crates(),
          good: t("fa1_good", { n, c, m: n * c }),
          done: (star) => {
            stars[0] = sh.star(0, star);
            const load = s("g", { class: "drive" });
            truck.replaceWith(load); load.append(truck);
            crateLayer.querySelectorAll(".crate-btn").forEach((g, k) => { if (crates[k].where === "truck") load.append(g); });
            setTimeout(() => sh.nextButton(t("next"), round2), 1200);
          }
        });
      }
    }

    /* Round 2: multi-step money problem at the farmers market */
    function round2() {
      sh.setRound(1); sh.setStandards(["4OAA3", "4MDA2"]); sh.setFeedback(""); sh.clearStage(); sh.setTrack("money");
      const [p0, p1, qa, qb] = KIT.adapt.pick("money", [[2, 5, 1, 2], [2, 8, 1, 3], [3, 12, 1, 4], [4, 12, 2, 4]]);
      const kinds = ["almonds", "peaches", "grapes", "raisins"];
      const price = {}; kinds.forEach((k) => (price[k] = ri(p0, p1)));
      const shuffled = kinds.slice().sort(() => Math.random() - 0.5);
      const k1 = shuffled[0], k2 = shuffled[1];
      const q1 = ri(qa, qb), q2 = ri(qa, qb);
      const tot = q1 * price[k1] + q2 * price[k2];
      const pay = tot < 20 ? 20 : tot < 50 ? 50 : 100;
      sh.svg.append(art.farmBg({ horizon: 420, ground: "#CFC3A3" }));
      sh.svg.append(art.stall());
      kinds.forEach((k, i) => {
        const cx = 175 + i * 150;
        const bought = k === k1 || k === k2;
        const g = s("g", { class: bought ? "bought" : "" });
        g.append(art.produce(k, cx, 330));
        g.append(art.label(cx, 420, "$" + price[k] + " " + t("each"), { size: 18, fill: bought ? "#FFF3C4" : "#fff" }));
        g.append(s("text", { x: cx, y: 470, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "#3E2723" }, t("item_" + k + "1")));
        sh.svg.append(g);
      });
      const vars = { q1, q2, item1: t("item_" + k1 + (q1 === 1 ? "_one" : "")), item2: t("item_" + k2 + (q2 === 1 ? "_one" : "")), p1: price[k1], p2: price[k2], a1: q1 * price[k1], a2: q2 * price[k2], tot, pay, ch: pay - tot };
      sh.setPrompt(t("fa2_prompt", vars));
      sh.askNumber({
        track: "money", unit: t("u_dollars"), answer: pay - tot,
        hints: [t("fa2_h1", vars), t("fa2_h2", vars)],
        reveal: t("fa2_reveal", vars), example: () => KIT.vgEx.change(),
        good: t("fa2_good", vars),
        done: (star) => { stars[1] = sh.star(1, star); setTimeout(() => sh.nextButton(t("next"), round3), 800); }
      });
    }

    /* Round 3: season profit, then ship across the Pacific */
    function round3() {
      sh.setRound(2); sh.setStandards(["4OAA3", "HSS446"]); sh.setFeedback(""); sh.clearStage(); sh.setTrack("money");
      const [s0, s1, w0, w1, pp0, pp1] = KIT.adapt.pick("money", [[5, 15, 3, 9, 10, 40], [12, 29, 6, 19, 22, 80], [30, 90, 20, 60, 60, 300], [100, 400, 50, 200, 200, 800]]);
      const sd = ri(s0, s1) * 10, w = ri(w0, w1) * 10, p = ri(pp0, pp1) * 5;
      const e = sd + w + p, c = sd + w;
      const port = art.port();
      KIT.background("port"); KIT.onLeave(() => KIT.background());
      sh.svg.append(port.g, art.label(620, 500, t("pacific"), { size: 20, fill: "#E3F2FD" }));
      sh.setPrompt(t("fa3_prompt", { s: sd, w, e }));
      sh.askNumber({
        track: "money", unit: t("u_dollars"), answer: p,
        hints: [t("fa3_h1"), t("fa3_h2", { s: sd, w, c, e })],
        reveal: t("fa3_reveal", { s: sd, w, c, e, p }), example: () => KIT.vgEx.profit(),
        good: t("fa3_good", { p }),
        done: (star) => {
          stars[2] = sh.star(2, star);
          port.ship.classList.add("sail"); sfx.horn();
          setTimeout(() => sh.nextButton(t("continue"), () => sh.finish({ stars, unlocks: ["agbiz"], msg: t("fa_done_msg") })), 1400);
        }
      });
    }
  };
})();
