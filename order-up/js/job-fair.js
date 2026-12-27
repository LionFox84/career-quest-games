/* The Fair (Math 4.NF.C.5, C.6, and C.7: tenths and hundredths, as fractions and as decimals). Three rounds, one star each:
   1. Prep: build a price from dimes and pennies, and name it in hundredths of a dollar
   2. The rush: customers have a certain amount of money. Which of three plates can they buy?
   3. Close up: three stores sell the same bag. Choose the lowest price
   Prices are compared and never added. */
(function () {
  const { h, t, ri, sfx } = KIT, ASK = KIT.ouAsk, pick = ASK.pick, money = ASK.money;
  KIT.jobs = KIT.jobs || {};

  /* Dimes on the left in rows of 5, pennies on the right in rows of 5. A dime is always smaller than a penny, as in real life. */
  KIT.ouCoins = (d, p) => Array.from({ length: d }, (_, i) => ({ k: "dime", x: 74 + (i % 5) * 52, y: 396 + Math.floor(i / 5) * 54, s: p > 10 ? 0.96 : 1.15, drop: true, i }))
    .concat(Array.from({ length: p }, (_, i) => ({ k: "penny", x: 366 + (i % 5) * 52, y: (p > 10 ? 384 : 396) + Math.floor(i / 5) * (p > 10 ? 23 : 54), s: p > 10 ? 0.98 : 1.2, drop: true, i })));
  KIT.ouTagNumbers = (level, R) => { const int = R ? R.int : ri; return level === 0 ? [int(2, 5), int(1, 9)] : level === 1 ? [int(3, 9), int(2, 9)] : level === 2 ? [int(2, 7), int(11, 19)] : [int(3, 7), int(12, 25)]; };

  KIT.jobs.fair = function (mount) {
    const sh = KIT.JobShell({ id: "fair", title: t("job_fair"), rounds: 3, standards: ["4NFC5"], allStandards: ["4NFC5", "4NFC6", "4NFC7"] });
    mount(sh.root);
    const stars = [0, 0, 0];
    let alive = true;
    KIT.onLeave(() => { alive = false; });
    KIT.ouOpening(sh, "fair", () => { [prep, rush, closeUp][KIT.demoRound || 0](); KIT.demoRound = 0; });

    /* Round 1: two price tags. The first is built with coins and then named. The second is named first, and the coins follow. */
    function prep() {
      KIT.ouRound(sh, 0, ["4NFC5", "4NFC6"], "money");
      const T = KIT.ouTable(sh, "fair"), [d, p] = KIT.ouTagNumbers(KIT.adapt.level("money")), food = pick(["pizza", "taco", "smoothie"]);
      let have = [0, 0], missed = 0, done = false;
      const v = { d, p, e: d * 10, c: d * 10 + p, m: money(d * 10 + p), food: KIT.ouFood(food, 1) };
      const show = () => { T.items(KIT.ouCoins(have[0], have[1])); T.signs([[178, 524, t("fr_dimes", { n: have[0] }), { size: 20 }], [472, 524, t("fr_pennies", { n: have[1] }), { size: 20 }]]); };
      const tag = (words) => T.top.replaceChildren(KIT.art.label(330, 262, words, { size: 28, fill: "#FFE9A8", stroke: "#8A5A34" }));
      const step = (i, by) => () => { if (done) return; const n = have[i] + by; if (n < 0 || n > (i ? 25 : 10)) { sfx.tap(); return; } have[i] = n; (by > 0 ? sfx.pop : sfx.tap)(); sh.setFeedback(""); show(); vals[i].textContent = n; check.off(!(have[0] + have[1]) || have.join() === last); };
      const check = KIT.ouCheck("", t("fr_check"), test);
      let last = "";
      const vals = [h("b", { class: "step-val" }, 0), h("b", { class: "step-val" }, 0)];
      const row = (i, key) => h("div", { class: "ou-coinrow" }, KIT.art.ouCoinIcon(key), h("span", {}, h("b", {}, t("fr_" + key)), h("small", {}, t("fr_" + key + "_is"))),
        h("button", { type: "button", class: "step-btn", "aria-label": t("fr_less_" + key), onclick: step(i, -1) }, "−"), vals[i], h("button", { type: "button", class: "step-btn ou-add", "aria-label": t("fr_more_" + key), onclick: step(i, 1) }, "+"));
      show(); tag(t("fr_tag", v)); check.off(true);
      sh.setPrompt(t("fr_prep", v));
      sh.setWork(row(0, "dime"), row(1, "penny"), check.el);
      function test() {
        if (done) return;
        const clean = have[0] === d && have[1] === p, same = have[0] * 10 + have[1] === v.c;
        /* Another way to make the same amount is good thinking, not a miss */
        if (!clean && same) { sfx.good(); have = [d, p]; show(); }
        if (!clean && !same) {
          missed++; sfx.bad(); last = have.join(); check.off(true); check.rest();
          if (missed < 3) return sh.setFeedback(t(missed === 1 ? "fr_prep_h1" : "fr_prep_h2", v), "hint");
          have = [d, p]; show();
        } else sfx.good();
        done = true;
        const shown = missed >= 3;
        sh.setFeedback(shown ? t("fr_prep_shown", v) : same && !clean ? t("fr_prep_same", v) : "", shown ? "reveal" : same && !clean ? "good" : "");
        if (shown || !clean) setTimeout(() => { if (alive) sh.nextButton(t("next"), () => { sh.setFeedback(""); name(!shown); }); }, shown ? 1000 : 0); else name(true);
      }
      function name(ok) {
        sh.setPrompt(t("fr_name", v));
        sh.askNumber({ track: "money", unit: t("u_hundredths"), answer: v.c, hints: [t("fr_name_h1", v), t("fr_name_h2", v)], reveal: t("fr_name_why", v), good: t("correct") + " " + t("fr_name_why", v), example: () => KIT.ouEx.cents(),
          done: (star) => { tag(v.m); sh.nextButton(t("fr_next_tag"), () => second(ok && star)); } });
      }
      function second(ok) {
        let q; for (let i = 0; i < 40; i++) { q = KIT.ouTagNumbers(KIT.adapt.level("money")); if (q[0] !== d && q[1] !== p) break; }
        const w = { d: q[0], p: q[1], e: q[0] * 10, c: q[0] * 10 + q[1], m: money(q[0] * 10 + q[1]) };
        sh.setFeedback(""); have = [0, 0]; show(); T.signs([]); tag(t("fr_tag", w));
        sh.setPrompt(t("fr_name2", w));
        sh.askNumber({ track: "money", unit: t("u_hundredths"), answer: w.c, hints: [t("fr_name_h1", w), t("fr_name_h2", w)], reveal: t("fr_name_why", w), good: t("correct") + " " + t("fr_name_why", w), example: () => KIT.ouEx.cents(),
          done: (star) => { stars[0] = sh.star(0, ok && star); have = q; show(); tag(w.m); T.cheer(); sh.nextButton(t("ou_open"), rush); } });
      }
    }

    /* Round 2: two groups of customers */
    function rush() {
      KIT.ouRound(sh, 1, ["4NFC7", "4NFC6"], "money");
      KIT.rush(sh, { shift: "fair", combo: true, helper: true, best: "fair", menu: KIT.kitchen.MENUS.fair, waves: [3, 4], words: [t("fr_wave1"), t("fr_wave2")], ask: ASK.prices,
        done: (r) => { stars[1] = sh.star(1, r.clean); closeUp(); } });
    }

    /* Round 3: the shopping list for tomorrow. Two bags, each at three stores, and then the price in hundredths. */
    function closeUp() {
      KIT.ouRound(sh, 2, ["4NFC7", "4NFC5"], "money");
      const T = KIT.ouTable(sh, "fair", "late"), list = ASK.shuffle(["cheese", "flour", "napkins", "fruit"]);
      let all = true;
      buy(0);
      function buy(i) {
        const p = ASK.pricesProblem(KIT.adapt.level("money"), "low"), kind = list[i];
        const show = (won) => {
          T.items(p.cards.map((_, k) => ({ k: "bag", kind, x: 124 + k * 200, y: 456, s: won && k === p.right ? 1.65 : 1.4 })));
          T.signs(p.cards.map((c, k) => [124 + k * 200, 512, p.hows[k] === "frac" ? t("pr_of", { f: ASK.asFrac(c) }) : money(c), { size: p.hows[k] === "frac" ? 18 : 25, fill: won && k === p.right ? "#CDEBC2" : "#FFFEF8" }]));
        };
        show(false); sh.setFeedback("");
        KIT.ouPick(sh, { track: "money", right: p.right, prompt: t("fr_buy" + (i + 1), { bag: t("bag_" + kind) }), help: () => ASK.pricesHelp(p), like: () => ASK.pricesLike(p),
          cards: () => ASK.priceCards(p, (k) => h("span", { class: "ou-store" }, t("fr_store", { n: k + 1 }))),
          done: (star) => { all = all && star; show(true); setTimeout(() => sh.nextButton(t("next"), () => (i ? tenths(p) : buy(1))), 700); } });
      }
      /* A price like $0.70 is 7/10 and 70/100 of a dollar */
      function tenths(p) {
        const d = ri(2, 9), v = { d, c: d * 10, m: money(d * 10), bag: t("bag_" + list[2]) };
        sh.setFeedback("");
        T.items([{ k: "bag", kind: list[2], x: 320, y: 460, s: 1.8 }]); T.signs([[320, 510, t("pr_of", { f: d + "/10" }), { size: 25 }]]);
        sh.setPrompt(t("fr_ten", v));
        sh.askNumber({ track: "money", unit: t("u_hundredths"), answer: v.c, hints: [t("fr_ten_h1"), t("fr_ten_h2", v)], reveal: t("fr_ten_why", v), good: t("correct") + " " + t("fr_ten_why", v), example: () => KIT.ouEx.tenths(),
          done: (star) => { stars[2] = sh.star(2, all && star); T.signs([[320, 510, v.m, { size: 28, fill: "#CDEBC2" }]]); T.cheer(); sh.nextButton(t("continue"), () => sh.finish({ stars, unlocks: ["bookkeeper"], msg: t("fr_done_msg") })); } });
      }
    }
  };
})();
