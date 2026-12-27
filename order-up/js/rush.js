/* The rush, shared by the three shifts, Endless Rush, and My Food Truck: tickets over the customers, buttons on the stations,
   and the panel beside them. The kitchen's rules are in js/kitchen.js, and the 3D scene is in js/scene-truck.js.

   KIT.ouTruck(sh, o) puts the food truck behind a round and returns { view, flat }: the 3D scene, or the flat picture.
   KIT.rush(sh, o) plays one rush on it:
     o.shift     "market", "ballpark", or "fair": the place outside the window. o.time: the time of day there (js/scene-truck.js)
     o.menu      the foods customers can order, one for each kind of station
     o.waves     customers in each group, such as [1, 3, 4]
     o.words     prompts for each group, already in words
     o.ask       the question each order asks before it can cook, or null for none (My Food Truck):
                   { track, make(level, food, taken): the numbers for one order, never the same as the orders in taken,
                     each: true when a combo order asks it for each food and not once for the order,
                     tries: wrong answers before the answer is shown, show(a): draw the question in the panel }
     o.stations, o.cook    for My Food Truck's second grill and hotter burner (see js/kitchen.js)
     o.count(food)         how many of the food one customer orders, when the question does not say
     o.combo     true: one customer in the last group wants two foods together
     o.helper    true: before the last group the student picks a helper, a second pan or a hotter grill
     o.endless   Endless Rush: { lives, served(n), miss(left), over({ served, tips }) }. The line never ends, and it stops after that many wrong answers
     o.keep      an object this rush keeps its state in. Give it back to go on after the screen was drawn again (a new language)
     o.done(r)   called from the last button. r: { clean, tips, log: [{ steps, best, tips }], sales: { food: how many } }
   A rush is one round, so it earns one star: every order's answer has to be found before it is shown. Steps, tips, the helper,
   and trying a group again never change the star. */
(function () {
  const { h, t, ri, sfx, store } = KIT, K = KIT.kitchen;
  /* Where things are on the 800 by 560 picture. Everything stays inside it, because a narrow window shows no more than that.
     Nico has the right end to themselves, clear of the counter, the customers, and the tickets. */
  const PEOPLE = { 1: [338], 2: [204, 472], 3: [116, 338, 560], 4: [86, 260, 434, 608] }, HEAD = 236, TICKET = 74, COACH = 722;
  const STATION = { 3: [[106, 402], [312, 402], [518, 402]], 4: [[84, 402], [238, 402], [392, 402], [546, 402]] };
  const ORDER = ["#B83A2A", "#2D6CDF", "#7A4A9E", "#1F7F5C"];      // each order's color, always shown with its number
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[ri(0, a.length - 1)];
  const many = KIT.ouMany = (key, n) => t(key + (n === 1 ? "_1" : "_n"), { n });
  const name = KIT.ouFood = (food, n) => t("food_" + food + (n === 1 ? "_1" : ""));

  /* ---------- The truck behind a round ----------
     o: { shift, time, stations: kinds of station (or [] for a clear counter), person: a cast entry to stand where Nico does, look: its number, face: the same person's flat picture } */
  KIT.ouTruck = function (sh, o) {
    KIT.background(o.shift); KIT.onLeave(() => KIT.background());      // each place has its own quiet sound
    const st = KIT.vg3d && KIT.vg3d.stage, at = STATION[Math.max(3, o.stations.length)];
    const view = st && KIT.truckScene ? KIT.truckScene(st, { AT: at, coachX: COACH, shift: o.shift, time: o.time, stations: o.stations, cook: o.person, look: o.look, busy: !!o.endless, paint: o.paint, lights: o.lights, jar: o.jar }) : null;
    if (view) return { view, flat: null, at };
    sh.clearStage();
    return { view: null, at, flat: KIT.art.ouKitchen(sh.svg, { shift: o.shift, time: o.time, kinds: o.stations, stations: at, coach: COACH, cook: o.face, paint: o.paint }) };
  };

  KIT.rush = function (sh, o) {
    const WAVES = o.waves, ask = o.ask || null, END = o.endless || null, menu = o.menu, baseCook = o.cook || ((f) => K.FOODS[f].cook), count = o.count || (() => ri(1, 4));
    /* Everything that has to last when the screen is drawn again in another language.
       phase: "play", "helper" (choosing one), or "over" (a group is done). said: the words Nico said last */
    const fresh = !o.keep || !o.keep.phase, S = o.keep || {};
    if (fresh) Object.assign(S, { phase: "play", wave: 0, W: null, foods: [], orders: [], who: [], queue: [], folks: shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), log: [], held: null, open: null, clean: true, taught: {}, moved: 0, helper: null, said: null, teach: !!o.teach, lives: END ? END.lives : 0, served: 0, sales: {} });
    let alive = true, home = null, people = [], stations = [], heldAt = 0, lay = null, kinds, wide, view, flat, AT, xs = [];
    KIT.onLeave(() => { alive = false; });
    sh.root.classList.add("ou-job");
    const cook = (f) => baseCook(f) - (S.helper && S.helper.hot === f ? 1 : 0);
    const special = menu.slice().sort((a, b) => K.FOODS[b].cook - K.FOODS[a].cook)[0];
    const layer = h("div", { class: "ou-layer" });

    /* The tickets and buttons are ordinary buttons laid over the picture, moved to fit whenever the picture changes size */
    const placed = [];
    const put = (el, x, y, w, hh) => { placed.push([el, x, y, w, hh]); fitOne(placed[placed.length - 1]); };
    const fitOne = ([el, x, y, w, hh]) => {
      const bw = sh.stage.clientWidth, bh = sh.stage.clientHeight, k = Math.min(bw / 800, bh / 560);
      el.style.left = bw / 2 + (x - 400) * k + "px"; el.style.top = bh / 2 + (y - 280) * k + "px"; el.style.width = w * k + "px"; el.style.height = hh * k + "px";
    };
    const ro = new ResizeObserver(fitAll);
    /* On a narrow picture a ticket is too small for the food and its name side by side (.tight in game.css) */
    function fitAll() { placed.forEach(fitOne); const p = placed.find((q) => q[0].classList.contains("ou-person")); layer.classList.toggle("tight", !!p && p[0].clientWidth < (people.length === 4 ? 162 : 188)); layer.classList.toggle("tiny", stations[0].el.clientWidth < 118); }

    /* ---------- The truck and its stations. Built again when a helper brings a second pan. ---------- */
    const foodAt = (kind) => menu.find((f) => K.FOODS[f].station === kind);
    function setup(again) {
      const own = o.stations || K.stationsFor(menu);
      kinds = S.helper && S.helper.pan ? own.concat("pan").sort((a, b) => own.indexOf(a) - own.indexOf(b)) : own; wide = kinds.length > 3 ? 152 : 204;
      if (again) { sh.clearStage(); const st = KIT.vg3d && KIT.vg3d.stage; if (st) st.reset(); }
      placed.length = 0; people = []; layer.replaceChildren(); layer.classList.toggle("more", kinds.length > 3);
      ({ view, flat, at: AT } = KIT.ouTruck(sh, Object.assign({}, o, { stations: kinds, jar: true })));
      sh.stage.append(layer);
      stations = kinds.map((kind, i) => {
        const label = h("span", { class: "ou-st-name" }), state = h("span", { class: "ou-st-state" }), pips = h("span", { class: "ou-pips", "aria-hidden": "true" }), num = h("span", { class: "ou-num", "aria-hidden": "true", hidden: true }), flag = h("span", { class: "ou-flag at-" + kind, "aria-hidden": "true", hidden: true }, t("ou_flag"));
        const el = h("button", { type: "button", class: "ou-station", onclick: () => tapStation(i) }, flag, h("span", { class: "ou-tag" }, num, h("span", { class: "ou-tag-top" }, label, pips), state));
        layer.append(el); put(el, AT[i][0] - wide / 2, 318, wide, 236);
        return { i, kind, el, label, state, pips, num, flag };
      });
      if (view) view.jar(coins());
    }
    ro.observe(sh.stage); KIT.onLeave(() => ro.disconnect());

    /* ---------- Orders ----------
       S.foods: what each customer wants, a list of one food or two. S.orders[i].items: [{ food, n: how many, a: its question }] */
    /* One of each food first, then some foods twice. The first group of the farmers market is one order that cooks for 2 steps. */
    const line = (n) => n === 1 ? [menu[1] || menu[0]] : shuffle(shuffle(menu).slice(0, n).concat(Array.from({ length: Math.max(0, n - menu.length) }, () => pick(menu))));
    const two = () => shuffle(menu).slice(0, 2).sort((a, b) => K.FOODS[b].cook - K.FOODS[a].cook);
    /* A combo takes the place of the customer whose food someone else is having too */
    function withCombo(list) { const i = list.findIndex((f, k) => list.indexOf(f) !== k); if (i >= 0) list[i] = two(); return list; }
    /* Orders get their numbers right away, so a ticket can say how many. Two orders for the same food never have the same
       number, so each plate has one right customer. */
    function makeOrder(foods, others) {
      const items = [], asked = others.flatMap((x) => x.items.map((y) => y.a.q));
      let shared = null;
      foods.forEach((food) => {
        const taken = others.flatMap((x) => x.items).filter((y) => y.food === food).map((y) => y.n), now = asked.concat(items.map((y) => y.a.q));
        let a = shared, n = 0;
        for (let x = 0; x < 80; x++) {
          if (!shared) a = { q: ask ? ask.make(KIT.adapt.level(ask.track), food, now) : {}, wrong: 0, solved: !ask };
          n = a.q.n && (!ask || ask.each) ? a.q.n : count(food);
          if (!taken.includes(n)) break;
        }
        if (taken.includes(n)) { n = [2, 3, 4, 1, 5].find((v) => !taken.includes(v)); if (a.q.a) { a.q.n = n; a.q.ans = n * a.q.a; } }
        if (ask && !ask.each) shared = a;
        items.push({ food, n, a });
      });
      return { items };
    }
    const words = (items) => items.map((x) => t("ou_order", { n: x.n, food: name(x.food, x.n) })).join(" " + t("and") + " ");
    const order = (i) => words(S.orders[i].items);
    const newWho = () => { if (!S.folks.length) S.folks = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).filter((x) => !S.who.includes(x) && !S.queue.includes(x)); return S.folks.shift(); };

    /* ---------- Groups of customers ---------- */
    function prepare(i) {
      S.wave = i; S.phase = "play"; S.held = S.open = null; S.moved = 0;
      const n = WAVES[i], last = i === WAVES.length - 1, list = o.line ? o.line(i, n) : line(n);
      S.foods = (o.combo && last ? withCombo(list) : list).map((f) => [].concat(f));
      S.orders = []; S.foods.forEach((f) => S.orders.push(makeOrder(f, S.orders)));
      S.who = []; if (S.folks.length < n) { S.folks = []; } S.who = Array.from({ length: n }, newWho);
      if (END) S.queue = Array.from({ length: 3 }, newWho);
      if (o.helper && last && !S.helper) { S.phase = "helper"; return pickHelper(); }
      open();
    }
    /* The same orders and the same people, from the first step. Answers already found stay found. */
    function open() {
      S.phase = "play"; S.held = S.open = null; S.said = null;
      S.W = K.wave(S.foods, { stations: kinds, cook, endless: !!END });
      if (ask) sh.setTrack(ask.track);
      sh.setFeedback("");
      crowd(false); sh.setPrompt(o.words[S.wave]);
      panelHome(); draw();
      const at = S.wave;
      setTimeout(() => { if (alive && S.wave === at && S.phase === "play" && !document.querySelector(".modal") && !document.querySelector(".mini-say")) people[0].el.focus({ preventScroll: true }); }, 60);   // the keyboard starts on the first customer
    }
    /* A ticket for each customer, and the people themselves. still: they are already standing there */
    function crowd(still) {
      const n = S.who.length;
      xs = PEOPLE[n];
      people.forEach((p) => { p.el.remove(); placed.splice(placed.findIndex((q) => q[0] === p.el), 1); });
      const w = n === 4 ? 182 : 218, tx = (k) => n === 4 ? 92 + k * 184 : xs[k];   // four tickets are a little wider apart than the people under them, so their words fit
      people = S.orders.map((x, k) => {
        const status = h("span", { class: "ou-t-state" }), coin = h("span", { class: "ou-coins", "aria-hidden": "true" }), what = h("span", { class: "ou-t-order" });
        const el = h("button", { type: "button", class: "ou-person", style: `--oc:${ORDER[k]}`, onclick: () => tapPerson(k) }, h("span", { class: "ou-ticket" }, h("span", { class: "ou-num", "aria-hidden": "true" }, k + 1), what, coin, status));
        layer.insertBefore(el, stations[0].el); put(el, tx(k) - w / 2, TICKET, w, 312 - TICKET);
        return { el, status, coin, what };
      });
      people.forEach((_, k) => ticket(k));
      layer.classList.toggle("four", n === 4); fitAll();
      if (view) { view.people(S.who, xs, still); if (END) view.queue(S.queue, still); } else flat.at(xs.map((x) => [x, HEAD]));
    }
    function ticket(k) {
      const items = S.orders[k].items, p = people[k];
      p.what.classList.toggle("two", items.length > 1);
      p.what.replaceChildren(...(items.length > 1 ? items.flatMap((x, j) => [j ? h("span", { class: "ou-plus" }, "+") : "", h("b", {}, x.n), KIT.art.food[x.food]()]) : [KIT.art.food[items[0].food](), h("span", { class: "ou-t-words" }, order(k))]));
    }

    /* ---------- A helper for the last group (Chris, 2026-12-26) ----------
       A choice about the plan, not a new problem. Full tips stay as long as without the helper, so either one is a help. */
    function pickHelper() {
      sh.setFeedback(""); home = null; lay = null;
      people.forEach((p) => p.el.remove()); placed.splice(0, placed.length, ...placed.filter((q) => q[0].classList.contains("ou-station"))); people = [];
      stations.forEach((q) => { q.el.disabled = true; });
      sh.setPrompt(t("hp_pick", { n: S.orders.length }));
      const steps = baseCook(special), hot = K.FOODS[special].station;
      const card = (cls, icon, title, text, give) => h("button", { type: "button", class: "ou-helper " + cls, onclick: () => { sfx.place(); S.helper = give; setup(true); open(); } }, h("span", { class: "ou-help-pic" }, icon), h("b", {}, title), h("span", {}, text));
      const first = card("pan", [KIT.art.food.taco(), KIT.art.food.taco()], t("hp_pan"), t("hp_pan_text"), { pan: true });
      sh.setWork(h("div", { class: "ou-help" },
        h("div", { class: "ou-coming" }, h("b", {}, t("hp_coming")), h("ul", {}, S.orders.map((x, i) => h("li", {}, h("span", { class: "ou-num", style: `--oc:${ORDER[i]}`, "aria-hidden": "true" }, i + 1), x.items.map((y) => KIT.art.food[y.food]()), h("span", {}, order(i)))))),
        h("div", { class: "ou-help-row" }, first, card("hot", KIT.art.food[special](), t("hp_hot_" + hot), t("hp_hot_text", { food: name(special), a: steps - 1, b: steps }), { hot: special }))));
      setTimeout(() => { if (alive && first.isConnected) first.focus({ preventScroll: true }); }, 60);
    }

    /* ---------- Show the state of everything: tickets, stations, and the picture ---------- */
    const coins = () => S.log.reduce((n, x) => n + x.tips, 0) + (S.phase === "over" || !S.W ? 0 : S.W.tips);
    const state = (x) => S.W.orders[x.i].state;
    function draw() {
      const W = S.W, held = S.held, over = S.phase !== "play";
      KIT.ouNow = { orders: W.orders, held, asked: S.orders.map((x, i) => (x.items[S.open === i ? S.part : 0]).a), W };   // for the playtest bot
      W.orders.forEach((x, i) => {
        const p = people[i], up = x.state === "served", tip = W.tipNow(i), rest = x.parts.filter((q) => q.state === "waiting");
        const key = up ? "ou_t_served" : held !== null ? "ou_t_give" : S.open === i ? (ask && ask.busy) || "ou_t_measure" : x.state === "cooking" && rest.length ? "ou_t_next" : { waiting: "ou_t_wait", cooking: "ou_t_cook", ready: "ou_t_ready" }[x.state];
        const said = t(key, { food: rest.length ? name(rest[0].food, S.orders[i].items[rest[0].k].n) : "" });
        p.status.textContent = said + (up ? " +" + x.tip : "");
        p.coin.replaceChildren(...(up ? [KIT.coinIcon()] : [h("span", { class: "ou-tip" }, t("ou_tip")), h("span", { class: "ou-dots" }, Array.from({ length: K.TIP.full }, (_, k) => h("i", { class: k < tip ? "on" : "" })))]));
        p.el.className = "ou-person is-" + x.state + (held !== null && !up ? " is-asking" : "") + (S.open === i ? " is-open" : "");
        p.el.disabled = up || over;
        p.el.setAttribute("aria-label", t("ou_aria_customer", { i: i + 1, order: order(i), state: said.replace(/[¿?¡!]/g, ""), tip: up ? x.tip : tip }));
      });
      drawStations(); meter();
    }
    function drawStations() {
      const W = S.W, over = S.phase !== "play";
      const shown = stations.map((q) => {
        const x = W.on(q.i), food = x ? x.food : foodAt(q.kind), steps = x ? x.cook : food ? cook(food) : 0, mine = x && S.held === x.i, up = x && state(x) === "ready", warm = x && x.state === "ready" && !up, n = x ? S.orders[x.i].items[x.k].n : 0;
        const says = !x ? many("ou_steps", steps) : mine ? t("ou_picked") : up ? t("ou_ready") : warm ? t("ou_warm") : many("ou_left", x.left);
        q.label.textContent = t("st_" + q.kind); q.state.textContent = says;
        q.pips.replaceChildren(...Array.from({ length: steps }, (_, k) => h("i", { class: x && k < steps - x.left ? "on" : "" })));
        /* The order's color and number go with it to the station, and food that is done gets a big marker over it */
        q.num.textContent = x ? x.i + 1 : ""; q.num.hidden = !x; q.flag.hidden = !(up && !mine);
        if (x) q.el.style.setProperty("--oc", ORDER[x.i]);
        q.el.className = "ou-station" + (x ? " has-order" : "") + (!x ? "" : mine ? " is-held" : up ? " is-ready" : warm ? " is-warm" : " is-cooking");
        q.el.disabled = over;
        q.el.setAttribute("aria-label", t("ou_aria_station", { station: t("st_" + q.kind), state: (x ? t("ou_order_n", { n: x.i + 1 }) + ", " + words([S.orders[x.i].items[x.k]]) + ", " : t("ou_empty") + ", ") + says }));
        return x ? { food: x.food, n, cooking: x.state === "cooking", held: mine, done: 1 - x.left / Math.max(1, steps) } : lay && lay.at === q.i ? lay : null;
      });
      if (view) view.stations(shown); else flat.set({ people: W.orders.map((x, i) => ({ who: S.who[i], gone: x.state === "served" })), stations: shown });
    }

    /* ---------- The panel between orders: steps, tips, and Wait ---------- */
    function panelHome() {
      const steps = h("b", { class: "ou-m-steps" }), full = h("span", { class: "ou-m-full" }), track = h("div", { class: "ou-track", "aria-hidden": "true" }), jar = h("b"), side = h("span", { class: "ou-group" });
      const wait = h("button", { type: "button", class: "btn primary big ou-wait", onclick: tapWait }, t("ou_wait"));
      home = { steps, full, track, jar, wait, side };
      /* How long each food cooks. Short windows leave it out (game.css), because the station signs say it too. */
      const times = h("div", { class: "ou-times" }, h("div", { class: "ou-times-top" }, h("b", {}, t("ou_times")), side), h("div", { class: "ou-times-row" }, menu.map((f) => {
        const n = cook(f);
        return h("div", { class: "ou-time" }, KIT.art.food[f](), h("span", { class: "ou-pips", "aria-hidden": "true" }, Array.from({ length: n }, () => h("i", { class: "on" }))), h("span", { "aria-label": name(f) + ": " + many("ou_steps", n) }, many("ou_steps", n)));
      })));
      sh.setWork(h("div", { class: "ou-home" }, times,
        h("div", { class: "ou-meter" }, h("div", { class: "ou-m-row" }, steps, h("span", { class: "ou-jar" }, KIT.coinIcon(), h("span", {}, t("ou_tips") + " "), jar)), track, full),
        wait));
      meter();
    }
    function meter() {
      if (!home) return;
      const W = S.W, left = W.fullFor(), used = Math.min(W.full, W.full - left);
      home.side.textContent = END ? many("er_served", S.served) : WAVES.length > 1 ? t("ou_group", { n: S.wave + 1, total: WAVES.length }) : "";
      home.steps.textContent = t("ou_meter", { n: W.steps });
      home.full.textContent = !END && W.done() ? t("ou_full_done") : left ? many("ou_full", left) : t("ou_full_0");
      home.track.replaceChildren(...Array.from({ length: W.full }, (_, k) => h("i", { class: k < used ? "used" : "" })));
      home.track.classList.toggle("over", !left);
      home.jar.textContent = coins();
    }

    /* ---------- What choosing something does ---------- */
    /* fn gives the words, so they can be said again in another language */
    const say = (fn) => { S.said = fn; sh.setPrompt(fn()); };
    const nudge = (el) => { el.classList.remove("nudge"); void el.offsetWidth; el.classList.add("nudge"); };
    const item = (p) => S.orders[p.i].items[p.k];
    /* Food in a sentence: "The smoothie is", "The tacos are". Two foods together are always "are". */
    const foods = (list) => ({ food: list.map((p) => name(p.food, item(p).n)).join(" " + t("and") + " "), n: list.length > 1 ? 2 : item(list[0]).n });
    const rest = (i) => S.W.orders[i].parts.filter((p) => p.state !== "ready");

    function tapPerson(i) {
      const W = S.W, x = W.orders[i];
      if (S.phase !== "play" || x.state === "served") return;
      if (S.held !== null) return give(i);
      if (x.state === "ready") { sfx.tap(); close(); nudge(stations[x.parts[0].at].el); return say(() => t("ou_say_pickfirst", foods(x.parts))); }
      const k = W.next(i);
      if (k < 0) {
        const wants = x.parts.find((p) => p.state === "waiting");
        sfx.tap(); close();
        if (!wants) return say(() => t("ou_say_notyet", foods(x.parts.filter((p) => p.state === "cooking"))));
        const at = W.home(wants.food), kind = kinds[at];
        nudge(stations[at].el); return say(() => t("ou_say_busy", { station: t("st_" + kind) }));
      }
      if (S.open === i) return;
      sfx.tap();
      if (ask && !S.orders[i].items[k].a.solved) question(i, k); else cookIt(i, k);
    }

    function tapStation(at) {
      const W = S.W, x = W.on(at);
      if (S.phase !== "play") return;
      if (x && S.held === x.i && performance.now() - heldAt < KIT.SECOND_CLICK) return;     // the second half of a double click: the food stays in hand
      sfx.tap(); close();
      const kind = kinds[at];
      if (!x) { const i = S.held; return i !== null ? say(() => t("ou_say_hold", { order: order(i) })) : say(() => t("ou_say_empty", { station: t("st_" + kind) })); }
      if (x.state === "cooking") return say(() => t("ou_say_notyet", foods([x])));
      if (state(x) !== "ready") return say(() => t("ou_say_part", Object.assign(foods([x]), { rest: words(rest(x.i).map(item)) })));
      const parts = W.orders[x.i].parts;
      if (S.held === x.i) { S.held = null; draw(); return say(() => t("ou_say_putdown", foods(parts))); }
      S.held = x.i; heldAt = performance.now(); draw();
      say(() => t("ou_say_hold", { order: order(x.i) }));
    }

    function give(i) {
      if (i !== S.held) { sfx.tap(); nudge(people[i].el); return say(() => t("ou_say_wrong", { order: order(i) })); }
      const W = S.W, x = W.orders[i], before = ready(), at = x.parts.map((p) => p.at), got = W.serve(i);
      S.held = null;
      sfx.pop(); setTimeout(() => { if (alive) sfx.good(); }, 120);
      if (view) { view.serve(at, i); view.jar(coins(), got.tip + got.bonus); }
      if (END) { S.served++; END.served(S.served); }
      draw();
      if (W.done() && !END) return waveDone();
      stepped(before, () => (got.bonus ? t("ou_say_combo", got) : t("ou_say_served", got)));
      if (END) setTimeout(() => { if (alive && S.phase === "play") arrive(i); }, view && !view.calm ? 1500 : 700);
      moveOn();
    }
    /* Keep the keyboard's place: food that is ready, or else the next customer who is waiting, or else Wait */
    function moveOn() {
      const W = S.W, up = W.orders.find((x) => x.state === "ready"), next = W.orders.find((x) => x.parts.some((p) => p.state === "waiting" && W.free(p.food) >= 0));
      const el = up ? stations[up.parts[0].at].el : next ? people[next.i].el : home && home.wait;
      if (el) el.focus({ preventScroll: true });
    }
    /* Endless Rush: the first person in line steps up with a new order */
    function arrive(i) {
      const others = S.orders.filter((_, k) => k !== i && S.W.orders[k].state !== "served"), have = S.W.orders.filter((x) => x.i !== i && x.state !== "served").flatMap((x) => x.parts.map((p) => p.food));
      /* Every sixth customer or so wants two foods. A food nobody is waiting for comes first, so the stations stay busy. */
      const free = menu.filter((f) => !have.includes(f)), next = S.served > 4 && ri(1, 6) === 1 ? two() : [free.length && ri(1, 3) > 1 ? pick(free) : pick(menu)];
      S.foods[i] = next; S.orders[i] = makeOrder(next, others); S.moved = 0;
      S.W.arrive(i, next);
      S.who[i] = S.queue.shift(); S.queue.push(newWho());
      ticket(i);
      if (view) view.arrive(i, S.who[i], xs[i], S.queue);
      draw();
    }

    function tapWait() {
      const W = S.W;
      if (S.phase !== "play") return;
      /* Food in hand stays in hand while a step goes by */
      const before = ready();
      if (!W.wait()) {
        sfx.tap();
        const i = S.held;
        if (i !== null) return say(() => t("ou_say_hold", { order: order(i) }));
        return before.length ? say(() => t("ou_say_nowait_ready", foods(before))) : say(() => t("ou_say_nowait"));
      }
      sfx.place(); draw();
      stepped(before, () => t("ou_say_waited"), true);
    }

    const ready = () => S.W.orders.flatMap((x) => x.parts.filter((p) => p.state === "ready"));
    /* After a step: say what changed. Food that just got ready matters most, then the first small tip.
       plain: the words only say that a step went by, so they give way to news */
    function stepped(before, said, plain) {
      const now = ready().filter((p) => !before.includes(p)), up = now.filter((p) => state(p) === "ready"), kept = () => (plain ? "" : said() + " ");
      if (now.length) sfx.orderup();
      if (up.length) {
        /* A combo's first food may have been done for a while, so name the whole order */
        const all = [...new Set(up.map((p) => p.i))].flatMap((i) => S.W.orders[i].parts);
        if (!S.taught.ready && S.teach) { S.taught.ready = true; say(() => t("ou_teach_ready")); }
        else say(() => kept() + t("ou_say_ready", foods(all)));
      } else if (now.length) { const p = now[0], left = rest(p.i).map(item); say(() => kept() + t("ou_say_part", Object.assign(foods([p]), { rest: words(left) }))); }
      else if (!S.W.fullFor() && !S.taught.drop) { S.taught.drop = true; say(() => kept() + t("ou_say_tipdrop")); }
      else say(said);
    }

    /* ---------- An order's question ---------- */
    function close() { if (S.open === null) return; S.open = null; lay = null; sh.closeGuide(true); sh.setFeedback(""); panelHome(); draw(); }
    function cookIt(i, k) {
      const before = ready(), p = S.W.orders[i].parts[k];
      S.open = null; lay = null; S.W.start(i, k); sfx.place(); (p.food === "smoothie" ? sfx.whirr : p.food === "pizza" ? sfx.oven : sfx.sizzle)(); panelHome(); draw();
      const more = S.W.orders[i].parts.find((q) => q.state === "waiting");
      if (!S.taught.wait && S.teach) { S.taught.wait = true; say(() => t("ou_teach_wait")); }
      else if (more) stepped(before, () => t("ou_say_two", { food: name(more.food, item(more).n), n: item(more).n }));
      else stepped(before, () => t("ou_say_cooking", foods([p])));
      home.wait.focus({ preventScroll: true });
    }
    function question(i, k) {
      S.open = i; S.part = k; home = null;
      const items = S.orders[i].items, it = items[k], x = it.a, tries = END ? 99 : ask.tries || 3, food = it.food, at = S.W.free(food);
      sh.setFeedback("");
      const here = () => alive && S.open === i && S.part === k;
      ask.show({
        sh, q: x.q, food, foods: items.map((y) => y.food), n: it.n, order: order(i), solved: x.solved, here, nudge,
        /* Scoops land on the food at its station as they are added: s is { n: scoops so far, a and b: the fraction for one } */
        lay(s) { if (!here()) return; lay = { at, food, n: it.n, lay: s, cooking: false, held: false, done: 0 }; drawStations(); },
        back: () => h("button", { type: "button", class: "btn ou-back", onclick: () => { sfx.tap(); close(); S.said = null; sh.setPrompt(o.words[S.wave]); if (people[i]) people[i].el.focus({ preventScroll: true }); } }, t("ou_back")),
        /* A wrong answer. m: { hints: [first, second], example: () => ({ q, steps }), reveal }. True when the answer was just shown. */
        wrong(m) {
          x.wrong++; sfx.bad();
          const out = END && --S.lives <= 0;
          if (END) END.miss(S.lives);
          if (x.wrong >= tries || out || (ask.tries && x.wrong >= ask.tries)) {
            S.clean = false; x.solved = true;
            /* The last ticket is gone, so there is nothing more to cook: leave out "Now choose Cook it." */
            sh.setFeedback(out ? m.reveal.replace(new RegExp(" [^.]*<b>" + t("ou_cook") + "</b>\\.$"), "") : m.reveal + level(3), "reveal");
            if (out) { S.phase = "over"; setTimeout(() => { if (alive) END.over({ served: S.served, tips: coins() }); }, 0); }
            return true;
          }
          const hint = m.hints[Math.min(x.wrong - 1, m.hints.length - 1)];
          sh.setFeedback(hint, "hint", { quiet: true });
          sh.guide(hint, { kind: "hint", button: t("guide_try"), more: m.example ? [t("guide_show_ex"), () => { const e = m.example(); sh.guide(`<span class="ex-q">${e.q}</span> <span class="ex-steps">${e.steps}</span>`, { kind: "example", title: t("guide_ex_title"), button: t("guide_try") }); }] : null });
          return false;
        },
        /* The right answer: the food goes on, which takes one step */
        right(good) {
          if (!here()) return;
          const first = !x.solved;
          x.solved = true;
          if (first) sh.setFeedback(good + level(x.wrong), "good"); else { sh.closeGuide(true); sh.setFeedback(""); }
          cookIt(i, k);
        }
      });
      draw();
    }
    /* Record the answer for the level, and say so when the level changes */
    function level(wrong) {
      /* The orders in a group are all made when it starts, so the level moves one step in a group at most, and the
         words say that the next customers bring the new numbers */
      if (S.moved) return "";
      const change = S.moved = KIT.adapt.record(ask.track, wrong);
      sh.setTrack(ask.track);
      return change ? ` <span class="lvl-msg ${change > 0 ? "up" : "down"}">${t(change > 0 ? (END || S.wave < WAVES.length - 1 ? "ou_lvl_up" : "ou_lvl_up_last") : "lvl_down", { name: t("lvl_" + KIT.adapt.level(ask.track)) })}</span>` : "";
    }

    /* ---------- The end of a group, and of the rush ---------- */
    function waveDone() {
      const W = S.W, was = S.log[S.wave], now = { steps: W.steps, best: W.best, tips: W.tips, parts: W.parts(), plan: W.plan, sales: {} };
      S.orders.forEach((x) => x.items.forEach((y) => { now.sales[y.food] = (now.sales[y.food] || 0) + y.n; }));
      /* After "Try again" the better try counts, so trying again never costs anything */
      now.kept = !!was && was.tips > now.tips;
      S.last = now; S.log[S.wave] = now.kept ? was : now; S.phase = "over";
      draw();
      if (view) { view.jar(coins()); view.cheer(); }
      showEnd();
    }
    /* How the kitchen ran: what each food did on every step. Brown: it went on. Orange: cooking. A check: it went out. */
    function chart(parts, steps, wide, title, cls) {
      return h("div", { class: "ou-chart " + cls }, h("div", { class: "ou-chart-top" }, h("b", {}, title), h("span", {}, many("ou_steps", steps))),
        h("div", { class: "ou-chart-rows" }, parts.map((p) => h("div", { class: "ou-chart-row", role: "img", "aria-label": t("ch_row", { food: name(p.food), a: p.start, b: p.start + p.cook, c: p.serve }) }, h("span", { class: "ou-chart-food", style: `--oc:${ORDER[p.i]}` }, h("i", { class: "ou-num" }, p.i + 1), KIT.art.food[p.food]()),
          h("span", { class: "ou-chart-line" }, Array.from({ length: wide }, (_, k) => { const s = k + 1; return h("i", { class: s === p.start ? "go" : s > p.start && s <= p.start + p.cook ? "hot" : s === p.serve ? "out" : s > p.start && s < p.serve ? "warm" : s > steps ? "none" : "" }, s === p.serve ? "✓" : ""); }))))));
    }
    function showEnd() {
      const x = S.last, last = S.wave === WAVES.length - 1, extra = x.steps - x.best, tips = coins();
      home = null;
      const more = extra === 0 ? t("ou_wave_best") : t(extra <= 2 ? "ou_wave_close" : "ou_wave_tip", { best: many("ou_steps", x.best) });
      sh.setPrompt((last ? t("ou_rush_done", { tips }) : t("ou_wave_done", { n: x.steps, tips: x.tips })) + (S.orders.length > 1 ? " " + more : "") + (x.kept ? " " + t("ou_try_kept", { n: S.log[S.wave].tips }) : ""));
      const total = Math.max(x.steps, x.best), box = [];
      if (last) {
        /* The best tips for each shift are kept, and nothing else: playing again pays nothing */
        const key = o.best, all = store.s.mini.rushBest && typeof store.s.mini.rushBest === "object" ? store.s.mini.rushBest : {};
        if (S.was === undefined) S.was = all[key] || 0;
        if (key && tips > (all[key] || 0)) { all[key] = tips; store.s.mini.rushBest = all; store.save(); }
        if (key) box.push(h("p", { class: "ou-best" }, KIT.coinIcon(), " " + t(S.was && tips > S.was ? "ou_done_newbest" : "ou_done_best", { n: Math.max(tips, S.was) })));
      }
      if (S.orders.length > 1) {
        const charts = h("div", { class: "ou-charts show-yours" }, chart(x.parts, x.steps, total, t("ch_yours"), "yours"), chart(x.plan.parts, x.best, total, t("ch_best"), "best"));
        /* A short window shows one chart at a time (game.css) */
        const swap = h("button", { type: "button", class: "btn ou-swap", onclick: () => { sfx.tap(); const y = charts.classList.toggle("show-yours"); charts.classList.toggle("show-best", !y); swap.textContent = t(y ? "ch_see_best" : "ch_see_yours"); } }, t("ch_see_best"));
        box.push(h("div", { class: "ou-ran" }, charts, h("div", { class: "ou-key", "aria-hidden": "true" }, [["go", "ch_start"], ["hot", "ou_t_cook"], ["warm", "ch_wait"], ["out", "ch_out"]].map(([c, k]) => h("span", {}, h("i", { class: c }), t(k)))), swap));
      }
      sh.setFeedback("");      // the last answer was read already, and the charts need the room
      const go = h("button", { type: "button", class: "btn primary big next", onclick: () => {
        if (go.disabled) return; go.disabled = true; sfx.tap(); sh.closeGuide(true);
        if (!last) return prepare(S.wave + 1);
        const sales = {}; S.log.forEach((y) => Object.keys(y.sales).forEach((f) => { sales[f] = (sales[f] || 0) + y.sales[f]; }));
        o.done({ clean: S.clean, tips, log: S.log, sales });
      } }, last ? o.next || t("next") : t("ou_next_wave"));
      const again = S.orders.length > 1 ? h("button", { type: "button", class: "btn ou-again", onclick: () => { sfx.tap(); sh.closeGuide(true); open(); } }, t("try_again")) : null;
      sh.setWork(h("div", { class: "ou-end" }, box, h("div", { class: "ou-acts" + (again ? "" : " one") }, again, go)));
      setTimeout(() => { if (alive && go.isConnected) go.focus({ preventScroll: true }); }, 50);
    }

    /* ---------- Start, or go on after the words changed ---------- */
    setup();
    if (fresh) prepare(Math.min(o.from || 0, WAVES.length - 1));
    else if (S.phase === "helper") pickHelper();
    else {
      if (ask) sh.setTrack(ask.track);
      crowd(true); S.W.orders.forEach((x, i) => { if (x.state === "served" && view) view.gone(i); });
      if (S.phase === "over") { draw(); showEnd(); }
      else {
        panelHome(); draw(); sh.setPrompt(S.said ? S.said() : o.words[S.wave]);
        if (S.open !== null) question(S.open, S.part);
      }
    }
    return { start: (i) => prepare(i) };
  };
})();
