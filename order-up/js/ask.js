/* The questions of Order Up!, shared by the rounds, the rushes, and the replay modes:
     KIT.ouAsk.scoops   how many fraction scoops an order takes (Math 4.NF.B.4)
     KIT.ouAsk.cups     which of three same-size cups fits what a fan asks for (Math 4.NF.A.2)
     KIT.ouAsk.prices   which of three prices a customer can pay, or costs the least (Math 4.NF.C.6 and C.7)
   Each has make(level, ...) for the numbers and show(a) for the panel of the rush (js/rush.js).
     KIT.ouPick(sh, o)  asks the same kind of "choose one of three" question in a prep or close-up round
     KIT.ouCheck(...)   the button that checks an answer the student builds
     KIT.ouEx           problems like the student's own, with other numbers, for the coach's worked example

   Choosing one of three: after two wrong choices only the answer is left, so that counts as showing it, as in Clinic Rush. */
(function () {
  const { h, t, ri, sfx } = KIT, K = KIT.kitchen;
  const pick = (a) => a[ri(0, a.length - 1)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), lcm = (a, b) => a * b / gcd(a, b);
  const F = (q) => q[0] + "/" + q[1], val = (q) => q[0] / q[1];
  const nudge = (el) => { el.classList.remove("nudge"); void el.offsetWidth; el.classList.add("nudge"); };
  const cup = (a, b) => t(a > b ? "ou_cups" : "ou_cup", { f: a + "/" + b });

  /* ---------- The button that checks an answer the student builds ----------
     After a miss it stays off until the answer changes, so the same wrong answer never counts twice. For a second after a miss
     or a shown answer it takes no click at all, so quick clicks never lead to the answer or past it (Chris, 2026-12-26).
     off(true or false): there is nothing new to check. rest(then): the second, and what to do after it. */
  KIT.ouCheck = (cls, words, fn) => {
    let off = false, resting = false, timer = 0;
    const el = h("button", { type: "button", class: "btn primary big " + cls, onclick: fn }, words), draw = () => { el.disabled = off || resting; };
    return { el, off(v) { off = !!v; draw(); }, rest(then) { resting = true; draw(); clearTimeout(timer); timer = setTimeout(() => { resting = false; draw(); if (then && el.isConnected) then(); }, 1000); } };
  };

  /* ---------- Scoops: n servings with a/b cup in each, measured with a 1/b cup scoop ----------
     Fractions for each level, and how many servings. Starter is mostly one scoop each, Expert is more than a cup each. */
  const MOST = 12;      // the most scoops any order takes
  const LEVELS = [
    { fr: [[1, 3], [1, 4], [1, 2], [2, 3]], n: [2, 3] },
    { fr: [[2, 3], [3, 4]], n: [2, 4] },
    { fr: [[3, 4], [3, 8], [5, 8]], n: [2, 4] },
    { fr: [[4, 3], [3, 2], [5, 4]], n: [2, 4] }
  ];
  /* not: orders already in this group, so the same numbers are not asked twice in a row. R: the seeded numbers of a replay mode */
  function scoopProblem(level, not, R) {
    const L = LEVELS[level], all = [];
    L.fr.forEach(([a, b]) => { for (let n = L.n[0]; n <= L.n[1]; n++) if (n * a <= MOST && !(not || []).some((x) => x.a === a && x.b === b && x.n === n)) all.push({ n, a, b, ans: n * a }); });
    return R ? R.pick(all) : pick(all);
  }
  /* One row for each serving, with its own scoops, so 3 tacos with 2/3 cup each look like 3 groups of 2/3 (Chris, 2026-12-24).
     Rows fill from the top as scoops go in. A row that is not full yet says nothing about how many it needs. Scoops past the
     last row go in a row of their own. A scoop is the same size in every row, because 1/3 is always 1/3 (Chris, 2026-12-26).
     The scoops are the color of what is in them. */
  function rows(n, q, food) {
    const part = K.FOODS[food].part, scoop = (i) => h("i", { class: part + (i % 2 ? " odd" : "") + (i === n - 1 ? " ou-new" : "") }, "1/" + q.b);
    const row = (from, size, full, cls) => h("div", { class: "ou-row" + (full ? " full" : "") + (cls || "") }, cls ? h("b", { class: "ou-over" }, "+") : KIT.art.food[food](),
      h("span", { class: "ou-row-scoops", style: `--n:${Math.max(4, q.a)}` }, Array.from({ length: Math.max(0, Math.min(size, n - from)) }, (_, k) => scoop(from + k))), h("b", full ? {} : { class: "ou-hold" }, "= " + cup(q.a, q.b)));      // the words keep their room in every row, so they never change the size of a scoop
    const list = Array.from({ length: q.n }, (_, r) => row(r * q.a, q.a, n >= (r + 1) * q.a));
    if (n > q.n * q.a) list.push(row(q.n * q.a, MOST + 2, false, " extra"));
    return list;
  }
  function scoopLike(q) {
    const b = q.b === 4 ? 3 : 4, a = b === 4 ? 3 : 2, n = q.n === 2 ? 3 : 2;
    return { q: t("ou_ex_q", { n, f: cup(a, b), s: cup(1, b) }), steps: t("ou_ex_steps", { n, a, ans: `<b class="ex-ans">${n * a}</b>` }) };
  }
  const scoops = {
    track: "scoops", each: true,      // a combo order asks this for each of its foods
    make: (level, food, taken) => scoopProblem(level, taken),
    show(a) {
      const { sh, q, food } = a, f = cup(q.a, q.b), unit = cup(1, q.b);
      let n = 0, done = a.solved;     // q.on: the scoops so far, kept while the student looks at something else. q.miss: the last wrong number
      const jars = h("div", { class: "ou-jars", role: "img" }), count = h("span", { class: "ou-count", "aria-live": "polite" });
      const less = h("button", { type: "button", class: "step-btn", "aria-label": t("ou_less"), onclick: () => set(n - 1) }, "−");
      const more = h("button", { type: "button", class: "step-btn ou-add", "aria-label": t("ou_more"), onclick: () => set(n + 1) }, "+");
      const cook = KIT.ouCheck("ou-cook", t("ou_cook"), check);
      const set = (v, quiet) => {
        if (done && v !== q.ans) return;
        n = q.on = Math.max(0, Math.min(MOST + 2, v));
        if (!quiet) (v > 0 ? sfx.pop : sfx.tap)();
        count.textContent = KIT.ouMany("ou_scoops", n); cook.off(!n || (!done && n === q.miss)); less.disabled = !n || done; more.disabled = n >= MOST + 2 || done;
        jars.replaceChildren(...rows(n, q, food)); jars.setAttribute("aria-label", t("ou_jars", { n, s: unit }));
        a.lay({ n, a: q.a, b: q.b });
      };
      sh.setPrompt(t("ou_q_" + food, { n: q.n, f, s: unit }));
      sh.setWork(h("div", { class: "ou-scoops" }, jars, h("div", { class: "ou-stepper" }, less, count, more), h("div", { class: "ou-acts" }, a.back(), cook.el)));
      set(done ? q.ans : q.on || 0, true);
      setTimeout(() => { if (a.here() && more.isConnected) more.focus({ preventScroll: true }); }, 30);
      function check() {
        if (!a.here()) return;
        const vars = { n: q.n, f: q.a + "/" + q.b, t: q.ans, b: q.b, s: unit, a: q.a };
        if (n === q.ans) return a.right(t("ou_good", vars));
        nudge(jars); more.focus({ preventScroll: true });      // the keyboard comes back here when the hint closes
        q.miss = n; cook.off(true); cook.rest();
        if (a.wrong({ hints: [t("ou_h1_" + food, { f, s: unit }), t("ou_h2", vars)], example: () => scoopLike(q), reveal: t("ou_reveal", vars) })) { done = true; set(q.ans); cook.rest(() => { if (a.here() && document.activeElement === document.body) cook.el.focus({ preventScroll: true }); }); }
      }
    }
  };

  /* ---------- Cups: which of three same-size cups? ----------
     mode: "big" (the fullest), "small", "half" (more than half full), or "less" (less than half full).
     how: what makes the cups easy or hard to compare. "den": same bottom numbers. "num": same top numbers.
     "half": compare with 1/2. "mix": rename them with one bottom number. */
  const three = (all) => shuffle(all).slice(0, 3);
  const apart = (c) => c.every((x, i) => c.every((y, j) => i === j || Math.abs(val(x) - val(y)) > 0.001));
  const TWELVE = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 6], [5, 6], [5, 12], [7, 12]], TENTHS = [[1, 2], [2, 5], [3, 5], [4, 5], [3, 10], [7, 10], [9, 10], [45, 100], [55, 100], [65, 100], [75, 100], [85, 100]], EIGHTHS = [[1, 2], [1, 4], [3, 4], [3, 8], [5, 8], [7, 8]];
  function cupsProblem(level, mode) {
    const how = mode === "half" || mode === "less" ? "half" : [["den"], ["num"], ["mix"], ["mix"]][level][0];
    mode = mode || "big";
    for (let n = 0; n < 400; n++) {
      let c;
      if (how === "den") { const d = pick([5, 6, 8, 10]); c = three(Array.from({ length: d - 1 }, (_, i) => [i + 1, d])); }
      else if (how === "num") { const a = ri(1, 3); c = three([3, 4, 5, 6, 8, 10].filter((d) => d > a).map((d) => [a, d])); }
      else if (how === "mix") { c = three(level > 2 ? pick([TENTHS, EIGHTHS]) : TWELVE); if (new Set(c.map((q) => q[1])).size < (level > 2 ? 2 : 3)) continue; }
      else {
        /* Exactly one cup passes. From Apprentice up, one of the others may be exactly half full, which is not more than half. */
        const dens = level === 0 ? [4, 6, 8] : level === 1 ? [4, 6, 8, 10, 12] : [3, 5, 6, 8, 10, 12, 100];
        c = [0, 1, 2].map(() => { const d = pick(dens); return d === 100 ? [ri(3, 19) * 5, d] : [ri(1, d - 1), d]; });
        const ok = (q) => (mode === "half" ? 2 * q[0] > q[1] : 2 * q[0] < q[1]), even = c.filter((q) => 2 * q[0] === q[1]).length;
        if (c.filter(ok).length !== 1 || even > (level ? 1 : 0) || new Set(c.map((q) => q[1])).size < 2 || !c.some((q) => q[1] % 2 === 0)) continue;      // the hint finds half of an even bottom number first
      }
      if (!apart(c)) continue;
      const order = c.map((q, i) => i).sort((x, y) => val(c[x]) - val(c[y]));
      const right = how === "half" ? c.findIndex((q) => (mode === "half" ? 2 * q[0] > q[1] : 2 * q[0] < q[1])) : mode === "small" ? order[0] : order[2];
      /* Expert cups are closer together, so it takes more than a look */
      if (level > 2 && how === "mix" && val(c[order[2]]) - val(c[order[0]]) > 0.35) continue;
      return { mode, how, cards: c, right, all: c.map((q) => q[1]).reduce(lcm) };
    }
    return { mode: "big", how: "den", cards: [[1, 4], [3, 4], [2, 4]], right: 1, all: 4 };
  }
  /* The hints and the explanation for a set of cups. missed: the cup that was just chosen. left: in the lineup, the cups that
     are not in line yet, so a hint never sends a student back to one that is */
  function cupsHelp(p, missed, left) {
    const best = p.cards[p.right], list = left || p.cards, q = missed && missed[1] % 2 === 0 ? missed : list.find((x) => x[1] % 2 === 0) || best;
    const v = { d: list[0][1], n: list[0][0], r: F(best), a: best[0], b: best[1], D: p.all, tops: list.map((x) => x[0]).join(", "), lo: Math.min(...list.map((x) => x[1])), hi: Math.max(...list.map((x) => x[1])),
      q: F(q), qb: q[1], qh: q[1] / 2, list: list.map((x) => (x[1] === p.all ? F(x) : F(x) + " = " + x[0] * p.all / x[1] + "/" + p.all)).join(", "), h: KIT.ouHalf(best[1]) };
    if (left) return { hints: [t("cp_" + (p.how === "half" ? "mix" : p.how) + "_left", v)] };
    const end = p.mode === "small" ? "_small" : p.mode === "less" ? "_less" : "";
    return { hints: [t("cp_" + p.how + "_h1" + (p.how === "den" || p.how === "num" ? end : ""), v), t("cp_" + p.how + "_h2" + end, v)], why: t("cp_" + p.how + "_why" + end, v) };
  }
  KIT.ouHalf = (b) => (b % 2 ? Math.floor(b / 2) + " 1/2" : String(b / 2));
  /* Starter shows how full each cup is. After that the cups have lids, and a wrong choice takes the lids off. */
  const cupCards = (p, open) => p.cards.map((q) => ({ el: () => [KIT.art.ouCupIcon(q[0], q[1], open ? "open" : "shut"), h("b", { class: "ou-frac" }, F(q))], say: t("cp_aria", { f: F(q) }) }));
  /* One of the same kind, with none of the student's cups in it */
  const cupsLike = (p) => {
    const mine = p.cards.map(val);
    let q;
    for (let n = 0; n < 200; n++) { q = cupsProblem({ den: 0, num: 1, half: 1, mix: 2 }[p.how], p.mode); if (!q.cards.some((x) => mine.some((m) => Math.abs(m - val(x)) < 0.001))) break; }
    return { q: t("cp_ex_" + p.mode, { list: q.cards.map(F).join(", ") }), steps: cupsHelp(q).why };
  };

  /* ---------- Prices: which of three? No two are ever the same (Chris, 2026-12-26). ----------
     mode: "budget" (the only one the customer can pay) or "low" (the lowest price). All amounts are in cents.
     Prices are compared and never added. how each amount is written: "dec" is $0.75, "frac" is 75/100 or 7/10 of a dollar. */
  const money = KIT.ouMoney = (c) => "$" + Math.floor(c / 100) + "." + String(c % 100).padStart(2, "0");
  const asFrac = (c) => (c % 10 ? c + "/100" : c / 10 + "/10");
  const written = (c, how) => (how === "frac" ? t("pr_of", { f: asFrac(c) }) : money(c));
  function pricesProblem(level, mode) {
    mode = mode || "budget";
    for (let n = 0; n < 400; n++) {
      let have, c, hows = ["dec", "dec", "dec"], paid = "dec";
      if (level === 0) { have = ri(4, 7) * 10; c = [have - ri(1, 3) * 10 + pick([0, 5]), have + ri(1, 2) * 10 + pick([0, 5]), have + ri(1, 2) * 10 + pick([0, 5])]; if (c[0] < 15) continue; }
      else if (level === 1) { have = ri(5, 9) * 10 + pick([0, 5, 5]); c = [have - ri(1, 6), have + ri(1, 4), have + ri(5, 14)]; }
      else { have = ri(3, 9) * 10 + (level > 2 ? ri(1, 8) : 0); c = [have - ri(1, 9), have + ri(1, 9), have + ri(2, 14)]; paid = "frac"; if (level > 2) { hows = shuffle(["dec", "frac", "frac"]); paid = pick(["dec", "frac"]); c[pick([0, 1])] = Math.round(have / 10) * 10 + pick([-10, 0, 10]); } }
      if (c.some((x) => x > 99 || x < 5) || new Set(c).size < 3) continue;
      if (mode === "budget" && c.filter((x) => x <= have).length !== 1) continue;
      const seat = shuffle([0, 1, 2]), cards = seat.map((k) => c[k]), low = Math.min(...c);
      return { mode, level, have, paid, cards, hows, right: mode === "low" ? cards.indexOf(low) : cards.findIndex((x) => x <= have) };
    }
    return { mode, level, have: 90, paid: "dec", cards: [95, 85, 99], hows: ["dec", "dec", "dec"], right: 1 };
  }
  function pricesHelp(p) {
    const r = p.cards[p.right], mix = p.paid !== "dec" || p.hows.includes("frac"), v = { p: money(r), c: r, have: money(p.have), H: p.have, d: Math.floor(p.have / 10), e: p.have % 10, list: p.cards.map((x) => x + "/100").join(", "), said: written(p.have, p.paid) };
    return { hints: [t(mix ? "pr_h1_mix" : "pr_h1"), t(p.mode === "low" ? "pr_h2_low" : mix ? "pr_h2_mix" : "pr_h2", v)], why: t(p.mode === "low" ? "pr_why_low" : r === p.have ? "pr_why_same" : "pr_why", v) };
  }
  const priceCards = (p, pic) => p.cards.map((c, i) => ({ el: () => [pic(i), h("b", { class: "ou-price" + (p.hows[i] === "frac" ? " is-frac" : "") }, p.hows[i] === "frac" ? [asFrac(c), h("small", {}, t("pr_of", { f: "" }).trim())] : money(c))], say: written(c, p.hows[i]) }));
  /* A new one each time, written the same way as the student's own (decimals, or a mix), with none of the student's amounts */
  const pricesLike = (p) => {
    const mine = p.cards.concat(p.have), kind = (x) => x.hows.slice().sort().join() + x.paid;
    let q;
    for (let n = 0; n < 300; n++) { q = pricesProblem(p.level, p.mode); if (kind(q) === kind(p) && !q.cards.concat(q.mode === "low" ? [] : q.have).some((x) => mine.includes(x))) break; }
    return { q: t(q.mode === "low" ? "pr_ex_low" : "pr_ex", { have: written(q.have, q.paid), list: q.cards.map((c, i) => written(c, q.hows[i])).join(", ") }), steps: pricesHelp(q).why };
  };

  /* ---------- Three big cards to choose from ----------
     cards: [{ el(): what is on it, say: its name aloud }]. choose(i, button) is called for each one that is not crossed off. */
  function cardRow(cards, choose) {
    const row = h("div", { class: "ou-cards", role: "group" }, cards.map((c, i) => h("button", { type: "button", class: "ou-card", "aria-label": c.say, onclick: (e) => choose(i, e.currentTarget) }, c.el())));
    const all = () => [...row.children];
    return {
      row, all,
      cross(i) { const b = all()[i]; b.disabled = true; b.classList.add("wrong"); b.append(h("span", { class: "ou-mark", "aria-hidden": "true" }, "✗")); },
      /* The answer stays, with a check mark, and the others are out of play */
      settle(right) { all().forEach((b, i) => { b.disabled = true; if (i === right) { b.classList.add("right"); b.append(h("span", { class: "ou-mark", "aria-hidden": "true" }, "✓")); } }); },
      redraw(next) { all().forEach((b, i) => { const mark = b.querySelector(".ou-mark"); b.replaceChildren(...next[i].el()); if (mark) b.append(mark); }); }
    };
  }
  /* The same question in the rush: choosing the right card starts the order */
  function rushChoice(a, o) {
    const { sh } = a, check = KIT.ouCheck("ou-cook", t("ou_cook"), () => a.right(o.good())), cook = check.el, extra = h("div", { class: "ou-extra" });
    cook.hidden = !a.solved;
    const more = () => { const el = o.extra && o.extra(a.solved || a.q.out.length > 0); extra.replaceChildren(el || ""); extra.hidden = !el; };
    a.q.out = a.q.out || [];      // cards already crossed off, in case the student looks at another order and comes back
    const show = cardRow(o.cards(a.solved || a.q.out.length > 0), (i, b) => {
      if (!a.here()) return;
      if (i === a.q.right) { show.settle(i); return a.right(o.good()); }
      a.q.out.push(i); show.cross(i); nudge(b);
      const end = a.wrong({ hints: o.help(i).hints, example: o.like, reveal: o.good(true) });
      show.redraw(o.cards(true)); more();
      if (end) { show.settle(a.q.right); cook.hidden = false; check.rest(() => { if (a.here() && document.activeElement === document.body) cook.focus({ preventScroll: true }); }); }
    });
    more();
    a.q.out.forEach((i) => show.cross(i));
    if (a.solved) show.settle(a.q.right);
    sh.setPrompt(o.prompt);
    sh.setWork(h("div", { class: "ou-choice" }, extra, show.row, h("div", { class: "ou-acts" + (cook.hidden ? " one" : "") }, a.back(), cook)));
    new MutationObserver(() => { const box = cook.parentNode; if (box) box.classList.toggle("one", cook.hidden); }).observe(cook, { attributes: true, attributeFilter: ["hidden"] });
    setTimeout(() => { const b = a.solved ? cook : show.all().find((x) => !x.disabled); if (a.here() && b && b.isConnected) b.focus({ preventScroll: true }); }, 30);
  }
  const cups = {
    track: "compare", tries: 2, busy: "ou_t_choose",
    /* Every group asks for a bit of each: the fullest, more than half, and so on */
    make(level, food, taken) { const seen = (taken || []).map((x) => x.mode), all = level ? ["big", "half", "small", "less"] : ["big", "half", "small"], left = all.filter((m) => !seen.includes(m)); return cupsProblem(level, pick(left.length ? left : all)); },
    show: (a) => rushChoice(a, {
      prompt: t("bp_want_" + a.q.mode, { order: a.order }), cards: (open) => cupCards(a.q, open || KIT.adapt.level("compare") === 0), help: (i) => cupsHelp(a.q, a.q.cards[i]),
      good: (shown) => (shown ? "" : t("correct") + " ") + cupsHelp(a.q).why + (shown ? " " + t("ou_then_cook") : ""), like: () => cupsLike(a.q) })
  };
  const purse = (c) => { const d = Math.floor(c / 10), p = c % 10; return h("div", { class: "ou-purse", role: "img", "aria-label": t("fr_purse") + " " + t("fr_dimes", { n: d }) + ", " + t("fr_pennies", { n: p }) }, h("b", {}, t("fr_purse")), h("span", { class: "ou-coinline" }, Array.from({ length: d }, () => KIT.art.ouCoinIcon("dime"))), p ? h("span", { class: "ou-coinline" }, Array.from({ length: p }, () => KIT.art.ouCoinIcon("penny"))) : null); };
  const prices = {
    track: "money", tries: 2, busy: "ou_t_choose",
    make: (level, food, taken) => pricesProblem(level, (taken || []).filter((x) => x.mode === "low").length < 1 && ri(1, 3) === 1 ? "low" : "budget"),
    show: (a) => rushChoice(a, {
      prompt: t(a.q.mode === "low" ? "fr_want_low" : "fr_want", { order: a.order, have: written(a.q.have, a.q.paid) }), cards: () => priceCards(a.q, () => a.foods.length > 1 ? h("span", { class: "ou-two" }, a.foods.map((f) => KIT.art.food[f]())) : KIT.art.food[a.food]()),
      /* The customer's money as coins. At Skilled and Expert, reading the amount is part of the problem, so they wait for a miss there. */
      extra: (missed) => (a.q.mode === "budget" && (missed || KIT.adapt.level("money") < 2) ? purse(a.q.have) : null), help: () => pricesHelp(a.q),
      good: (shown) => (shown ? "" : t("correct") + " ") + pricesHelp(a.q).why + (shown ? " " + t("ou_then_cook") : ""), like: () => pricesLike(a.q) })
  };

  /* ---------- Choose one of three in a prep or close-up round ----------
     o: { track, prompt, cards: (open) => cards, right, help(i): { hints, why }, like(): an example, after(i, star), done(star) }
     done runs when the answer is found, or after it was shown. */
  KIT.ouPick = function (sh, o) {
    let wrong = 0, over = false;
    const show = cardRow(o.cards(false), (i, b) => {
      if (over) return;
      if (i === o.right) return end(true, i);
      wrong++; sfx.bad(); show.cross(i); nudge(b);
      if (wrong >= 2) return end(false, o.right);
      const hint = o.help(i).hints[0];
      show.redraw(o.cards(true));
      sh.setFeedback(hint, "hint", { quiet: true });
      sh.guide(hint, { kind: "hint", button: t("guide_try"), more: o.like ? [t("guide_show_ex"), () => { const e = o.like(); sh.guide(`<span class="ex-q">${e.q}</span> <span class="ex-steps">${e.steps}</span>`, { kind: "example", title: t("guide_ex_title"), button: t("guide_try") }); }] : null });
    });
    function end(star) {
      over = true;
      const change = KIT.adapt.record(o.track, star ? wrong : 3);
      show.redraw(o.cards(true)); show.settle(o.right); sh.setTrack(o.track);
      const note = change ? ` <span class="lvl-msg ${change > 0 ? "up" : "down"}">${t(change > 0 ? "lvl_up" : "lvl_down", { name: t("lvl_" + KIT.adapt.level(o.track)) })}</span>` : "";
      if (star) sfx.good();
      sh.setFeedback((star ? t("correct") + " " : "") + o.help(o.right).why + note, star ? "good" : "reveal");
      o.done(star);
    }
    sh.setPrompt(o.prompt);
    sh.setWork(show.row);
    setTimeout(() => { const b = show.all()[0]; if (b && b.isConnected && !document.querySelector(".modal")) b.focus({ preventScroll: true }); }, 40);
    return { row: show.row };
  };

  /* ---------- Problems like the student's own, for number questions (see askNumber in shared/ui.js) ---------- */
  KIT.ouEx = {
    scoops() { const [a, b] = pick([[2, 3], [3, 4], [2, 5], [3, 5]]), n = ri(2, 5); return { answer: n * a, q: t("ou_ex_q", { n, f: cup(a, b), s: cup(1, b) }), steps: (x) => t("ou_ex_steps", { n, a, ans: x }) }; },
    wholes() { const b = pick([3, 4]), c = ri(2 * b + 1, 5 * b - 1), k = Math.ceil(c / b); return { answer: k, q: t("mk_ex_bags_q", { c, b }), steps: (x) => t("mk_ex_bags_steps", { c, b, f: Math.floor(c / b), r: c % b, ans: x }) }; },
    times() { const k = ri(2, 5), s = ri(3, 9); return { answer: k * s, q: t("bp_ex_times_q", { k, s }), steps: (x) => t("bp_ex_times_steps", { k, s, ans: x }) }; },
    share() { const k = ri(2, 5), s = ri(3, 9); return { answer: s, q: t("bp_ex_share_q", { k, m: k * s }), steps: (x) => t("bp_ex_share_steps", { k, m: k * s, ans: x }) }; },
    cents() { const d = ri(1, 7), p = ri(1, 9); return { answer: d * 10 + p, q: t("fr_ex_q", { d, p }), steps: (x) => t("fr_ex_steps", { d, p, e: d * 10, ans: x }) }; },
    tenths() { const d = ri(1, 9); return { answer: d * 10, q: t("fr_ex_ten_q", { d }), steps: (x) => t("fr_ex_ten_steps", { d, ans: x }) }; }
  };

  KIT.ouShuffle = shuffle;
  KIT.ouAsk = { scoops, cups, prices, scoopProblem, cupsProblem, cupsHelp, cupCards, cupsLike, pricesProblem, pricesHelp, priceCards, pricesLike, cup, F, money, asFrac, shuffle, pick, rows };
  KIT.ouProblem = scoopProblem;   // for the tests
})();
