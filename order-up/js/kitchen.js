/* The kitchen's rules, with nothing drawn: what each food takes, when a step passes, what a tip is worth, and the fewest
   steps a set of orders can take. js/rush.js draws it and js/scene-truck.js shows it in 3D.

   THE KITCHEN HAS NO CLOCK. It moves only when the student does something:
     start(i, k)  put food k of order i on its station   1 step
     serve(i)     hand order i to its customer           1 step
     wait()       let the food cook                      1 step
   Food that was already cooking moves forward one step each time. The food just put on does not. Looking, reading,
   measuring scoops, picking up a plate, and trying the wrong customer take no steps.

   Each food cooks on one kind of station, and a station stays full until its food is served. Food never burns.
   Most orders are one food. A combo order is two foods for one customer: each is started by itself, and they go out together,
   when both are ready, in one step (Chris, 2026-12-26).
   Every number that decides how the rush feels is in FOODS and TIP below, so they can be tuned in one place. */
(function () {
  /* cook: steps on the station. station: where. part: what is measured in scoops. */
  const FOODS = {
    quesadilla: { cook: 3, station: "grill", part: "cheese" },
    burger: { cook: 3, station: "grill", part: "lettuce" },
    pizza: { cook: 3, station: "oven", part: "cheese" },
    taco: { cook: 2, station: "pan", part: "beans" },
    smoothie: { cook: 1, station: "blender", part: "fruit" }
  };
  /* Each shift has one special of its own, plus tacos and smoothies. The special always takes the longest. */
  const MENUS = { market: ["quesadilla", "taco", "smoothie"], ballpark: ["burger", "taco", "smoothie"], fair: ["pizza", "taco", "smoothie"] };
  /* full: coins in a full tip. least: the smallest tip, so every order earns something. grace: extra steps past the
     fewest before tips start to drop. After that each order still waiting loses 1 coin a step.
     combo: the most bonus coins for serving orders one right after another. */
  const TIP = { full: 5, least: 1, grace: 1, combo: 3 };
  /* Endless Rush has no group to finish, so each customer has steps of their own before their tip drops */
  const PATIENCE = 11;
  const stationsFor = (menu) => menu.map((f) => FOODS[f].station);

  /* The quickest way to serve every order on the list, found by trying every order of moves, nearest first.
     orders: a food, or a list of foods for a combo order. stations: the kinds of station there are, such as
     ["grill", "pan", "blender"]. Two of a kind cook two orders at once. cook(food): the steps a food takes, if it is not
     the usual number (a hotter burner in My Food Truck).
     Gives { steps, parts: [{ i: the order, food, start: the step it went on, cook, serve: the step it went out }] } */
  function quickest(orders, stations, cook) {
    const parts = [].concat(...orders.map((o, i) => [].concat(o).map((food) => ({ i, food })))), foods = parts.map((p) => p.food);
    stations = stations || stationsFor(foods.filter((f, i) => foods.indexOf(f) === i));
    cook = cook || ((f) => FOODS[f].cook);
    const room = (kind) => stations.filter((q) => q === kind).length;
    /* One number for each food: -1 not started, 1 or more steps left, 0 ready, -2 served */
    const first = { s: parts.map(() => -1), from: null, did: null }, seen = new Set([first.s.join()]);
    const pass = (s) => s.map((v) => (v > 0 ? v - 1 : v));
    for (let edge = [first]; edge.length;) {
      const next = [];
      for (const at of edge) {
        const s = at.s;
        if (s.every((v) => v === -2)) return plan(at);
        const moves = [];
        orders.forEach((_, i) => { if (parts.every((p, k) => p.i !== i || s[k] === 0)) { const c = pass(s); parts.forEach((p, k) => { if (p.i === i) c[k] = -2; }); moves.push([c, { serve: i }]); } });
        s.forEach((v, k) => {
          const kind = FOODS[foods[k]].station;
          if (v === -1 && s.filter((w, j) => w >= 0 && FOODS[foods[j]].station === kind).length < room(kind)) { const c = pass(s); c[k] = cook(foods[k]); moves.push([c, { start: k }]); }
        });
        moves.push([pass(s), null]);
        moves.forEach(([m, did]) => { const key = m.join(); if (!seen.has(key)) { seen.add(key); next.push({ s: m, from: at, did }); } });
      }
      edge = next;
    }
    function plan(end) {
      const did = [];
      for (let q = end; q.from; q = q.from) did.unshift(q.did);
      const out = parts.map((p) => ({ i: p.i, food: p.food, start: 0, cook: cook(p.food), serve: 0 }));
      did.forEach((d, n) => { if (!d) return; if (d.start !== undefined) out[d.start].start = n + 1; else out.forEach((p) => { if (p.i === d.serve) p.serve = n + 1; }); });
      return { steps: did.length, parts: out };
    }
    return { steps: 0, parts: [] };
  }
  const fewest = (orders, stations, cook) => quickest(orders, stations, cook).steps;

  /* One group of orders. list: ["taco", ["burger", "smoothie"], ...]. Each food goes "waiting", "cooking", "ready", "served",
     and so does its order: a combo is "ready" when both foods are.
     o: { stations: the kinds of station on the counter, left to right, cook(food): steps, if not the usual number,
          endless: true when new customers keep coming (Endless Rush), so there is no quickest way } */
  function wave(list, o) {
    o = o || {};
    const stations = o.stations || MENUS.market.map((f) => FOODS[f].station), cook = o.cook || ((f) => FOODS[f].cook);
    const plan = o.endless ? null : quickest(list, stations, cook), best = plan ? plan.steps : 0;
    /* A second grill, a helper, or a hotter burner makes a rush quicker, but the time for full tips stays as long as without them */
    const full = plan ? Math.max(best, o.cook || o.stations ? fewest(list) : 0) + TIP.grace : PATIENCE;
    const make = (foods, i) => { foods = [].concat(foods); return { i, food: foods[0], parts: foods.map((food, k) => ({ i, k, food, state: "waiting", left: 0, at: -1, start: 0, cook: cook(food), serve: 0 })), state: "waiting", tip: 0, born: 0 }; };
    const W = {
      best, full, plan, stations, cook, steps: 0, tips: 0, combo: 0,
      orders: list.map(make),
      /* What customer i would tip if served on the next step */
      tipNow: (i) => Math.max(TIP.least, TIP.full - Math.max(0, W.steps + 1 - (o.endless && i !== undefined ? W.orders[i].born : 0) - full)),
      /* Steps left before tips start to drop. In Endless Rush, for the customer who has waited longest */
      fullFor: () => { const w = W.orders.filter((x) => x.state !== "served"); return Math.max(0, full - W.steps + (o.endless ? Math.min(...(w.length ? w.map((x) => x.born) : [W.steps])) : 0)); },
      /* The food on a station now, cooking or ready. at: which station, counted from the left */
      on: (at) => { for (const x of W.orders) for (const p of x.parts) if ((p.state === "cooking" || p.state === "ready") && p.at === at) return p; return null; },
      /* An empty station for this food, or -1. home: where it cooks, empty or not */
      free: (food) => stations.findIndex((q, k) => q === FOODS[food].station && !W.on(k)),
      home: (food) => stations.indexOf(FOODS[food].station),
      /* The food of order i to start now: the one that cooks longest of those with an empty station. -1 when there is none */
      next: (i) => W.orders[i].parts.filter((p) => p.state === "waiting" && W.free(p.food) >= 0).sort((a, b) => b.cook - a.cook).map((p) => p.k).concat(-1)[0],
      cooking: () => W.orders.some((x) => x.parts.some((p) => p.state === "cooking")),
      done: () => W.orders.every((x) => x.state === "served"),
      start(i, k) {
        const p = W.orders[i].parts[k || 0], at = W.free(p.food);
        if (p.state !== "waiting" || at < 0) return false;
        pass(); W.combo = 0;
        Object.assign(p, { state: "cooking", left: p.cook, at, start: W.steps }); sum(W.orders[i]);
        return true;
      },
      wait() { if (!W.cooking()) return false; pass(); W.combo = 0; return true; },
      /* Returns { tip, bonus } or null when that order is not ready */
      serve(i) {
        const x = W.orders[i];
        if (x.state !== "ready") return null;
        const tip = W.tipNow(i), bonus = Math.min(TIP.combo, W.combo);
        pass();
        x.parts.forEach((p) => { p.state = "served"; p.serve = W.steps; });
        x.state = "served"; x.tip = tip + bonus;
        W.combo++; W.tips += x.tip;
        return { tip, bonus };
      },
      /* Endless Rush: the next customer takes the place of one who was served */
      arrive(i, foods) { W.orders[i] = make(foods, i); W.orders[i].born = W.steps; },
      /* When each food went on and out, for the chart after a group */
      parts: () => [].concat(...W.orders.map((x) => x.parts))
    };
    function sum(x) { const s = x.parts.map((p) => p.state); x.state = s.every((q) => q === "waiting") ? "waiting" : s.every((q) => q === "ready") ? "ready" : "cooking"; }
    function pass() {
      W.steps++;
      W.orders.forEach((x) => { if (x.state === "served") return; x.parts.forEach((p) => { if (p.state === "cooking" && --p.left === 0) p.state = "ready"; }); sum(x); });
    }
    return W;
  }

  KIT.kitchen = { FOODS, MENUS, TIP, stationsFor, quickest, fewest, wave };
})();
