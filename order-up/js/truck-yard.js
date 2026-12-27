/* My Food Truck in 3D: the player's truck from outside (js/truck.js has the rules and the words). It is parked under the oaks
   until the player picks a spot. Then it drives there, and the market, the ballpark, or the fair is behind it.
   It uses the same stage engine as the other 3D scenes (../shared/vg3d.js), the clay kit, and the truck in scene-truck.js,
   so everything bought for the truck shows on it.

   KIT.yardScene(stageEl) returns null when 3D is not available, and js/truck.js then draws the truck flat.
   Otherwise it returns:
     build(o)          { paint, lights, sign, grill, party, foods, name, place }: the truck, with what has been bought.
                       name: { words, blank, stickers } for the board on its side. place: market, ballpark, fair, or nothing
     drive(o, then)    the truck drives off and arrives at o.place, and then() is called. With less motion it is just there
     people(o)         { player, helper }: cast entries. The player is on the deck, and a career person stands by the cab
     spots()           where the helper and the truck are on the picture: { helper, helperTop, truck and name: [x, y, width, height] }
     cheer(), portrait(entry, small), stats(), destroy() */
(function () {
  const V = KIT.vg3d, T = window.THREE, K = V && V.clay;
  /* What is behind the truck at each place: the same pieces as outside the kitchen's window (js/scene-truck.js), at the size of
     the people here */
  const SIZE = 1.62, FLAGS = ["#D9604F", "#EDB84A", "#2F8F92", "#FBF4E6"];
  const PLACES = {
    market(b, st, o) {
      [[-15.5, -7.5, 0.16, "#D9604F"], [12.6, -8.5, -0.1, "#2F8F92"], [21, -7, -0.2, "#EDB84A"]].forEach(([x, z, ry, c]) => b.at(x, 0, z, ry, 2.7, () => V.food.stall(b, c)));
      [[-10.6, -4.6, 1.1], [16.6, -4.4, 1], [17.9, -4.9, 0.8]].forEach(([x, z, k], i) => b.at(x, 0, z, i, k, () => K.pumpkin(b)));
      const L = V.life(st, o);
      L.pinwheels(b, [[-9.7, -5.2, 2], [18.6, -4.4, 1.9]]);
      L.rope(b, [-11.6, 6.6, -6.6], [-7.4, 7.0, -6.4], 0.8, 5, FLAGS, 1.9); L.rope(b, [8.2, 6.6, -6.6], [9.4, 6.6, -6.6], 0.3, 2, FLAGS, 1.9);
      L.walkers({ lanes: [-5.9], edge: 21, size: SIZE * 0.95, stops: [[0, -14, "look"], [0, 13, "look"]], carry: ["dog"] });
      L.done();
    },
    ballpark(b) {
      b.box("#2F6B4F", 60, 2.2, 0.4, 0, 1.1, -8.4, 0, 0, 0, 0.1).box("#F4C531", 60, 0.24, 0.5, 0, 2.25, -8.4, 0, 0, 0, 0.06);
      [-20, -10, 0, 10, 20].forEach((x, i) => b.at(x, 1.1, -9.2, 0, 2.6, () => V.food.bleachers(b, i + 5, 3.8, 4)));
      b.at(-12.6, 2.2, -8.9, 0, 2.3, () => V.food.scoreboard(b)); [-19, 13.5].forEach((x) => b.at(x, 0, -14, -x * 0.01, 2.3, () => V.food.lamp(b)));
    },
    fair(b, st, o) {
      const L = V.life(st, o);
      [[-22.5, -12.5, 0.2, "#D9604F"], [21.6, -10.6, -0.12, "#2F8F92"]].forEach(([x, z, ry, c]) => { b.at(x, 0, z, ry, 2.6, () => V.food.tent(b, c)); L.cloth([{ x, y: 10.8, z, w: 2.4, h: 1.4, c: "#EDB84A" }]); });
      L.booth(b, -12.6, -10.2, 2.4); L.keeper(-14.9, -10, { size: SIZE * 1.3, turn: 0.2 });
      L.carousel(b, 12.2, -11, 1.7, true);
      [[-9.4, -4.2, 0.4], [16.8, -4.6, -0.3]].forEach(([x, z, ry]) => b.at(x, 0, z, ry, 3, () => K.bale(b)));
      [[-17.6, "#2F8F92"], [7.9, "#D9604F"]].forEach(([x, c]) => { b.at(x, 0, -6.8, 0, 2.9, () => V.food.flag(b, c, true)); L.cloth([{ x: x + 0.1, y: 7.4, z: -6.8, w: 2.5, h: 1.5, c }]); });
      L.walkers({ lanes: [-6.1], edge: 21, size: SIZE * 0.95, stops: [[0, -11.6, "wheel"]], carry: ["balloon"] });
      L.done();
    }
  };
  const VAN = -1.2;
  /* The truck parked at a place, on any stage: My Food Truck uses it, and so does the opening shot of a shift (js/opening.js).
     o: { paint, lights, sign, grill, party, foods, name, place, look: the player's own look, crew: a place for Nico behind the
     counter }. Gives { van: the truck, a group that can drive, deck } */
  if (V && K) V.foodYard = function (st, o) {
    const L = V.foodLight[o.place] || { sky: "#CBE6F2", sun: 1.12, fill: 0.62 };
    st.view({ pos: [0, 10, 35], look: [0, 4.75, 0], fov: 26, sky: L.sky });
    K.scene(st, { from: [-15, 22, 21], at: [0, 1, 0], box: [-17, 17, -11, 13], sun: L.sun, fill: L.fill, sunColor: L.sunColor, air: L.sky, near: 60, far: 170 });
    /* The truck is a group of its own, so it can drive. The deck is set out only when it is parked. */
    const van = new T.Group(); van.position.x = VAN; st.add(van);
    const own = Object.assign(Object.create(st), { add(m) { van.add(m); return m; }, mesh(c, kind) { return own.add(st.mesh(c, kind)); } });
    own.mesh(V.food.van(V.Clay(), o), "hard");
    if (o.lights) V.stringLights(own, V.VAN_LIGHTS);
    if (o.name) V.vanName(own, Object.assign({ paint: o.paint }, o.name), 0.45, 2.5, 0);
    const deck = st.mesh(V.food.deck(V.Clay()), "hard"); deck.position.set(VAN - 1.2, 0, 0.42);
    const b = V.Clay();
    if (PLACES[o.place]) PLACES[o.place](b, st, { skip: o.look });
    /* A picnic table and a pumpkin or two, so the lot feels lived in */
    b.at(-11.6, 0, 4.4, 0.25, 1, () => { b.box("#C99A62", 4, 0.22, 1.5, 0, 1.55, 0, 0, 0, 0, 0.06); [-1.35, 1.35].forEach((z) => b.box("#C99A62", 4, 0.2, 0.7, 0, 0.95, z, 0, 0, 0, 0.06)); [-1.4, 1.4].forEach((x) => b.box("#A9743E", 0.22, 1.5, 0.3, x, 0.78, 0).box("#A9743E", 0.22, 0.2, 3, x, 0.8, 0)); });
    if (o.place !== "ballpark") [[-9.6, 0.4, 0.9], [11.8, 2.2, 1]].forEach(([x, z, k], i) => b.at(x, 0, z, i, k, () => K.pumpkin(b)));
    st.mesh(b, "hard");
    K.land(st, { z: [-60, 30], fine: [-9, 16], dirt: K.patch(-20, -5.8, 20, 7.8, 1), rub: (o.crew ? [] : [[-1.2, -1.8, 7.6, 0.8]]).concat([[-11.6, 4.4, 2.4, 0.6]]) });
    const r = V.rnd(12), oaks = [], bushes = [];
    for (let i = 0; i < 16; i++) oaks.push([-30 + i * 4 + r() * 1.5, 0, (o.place ? -19 : -10) - r() * 9, 6.6 + r() * 2.6, r() * 6, r()]);
    if (!o.place) for (let i = 0; i < 14; i++) bushes.push([-24 + i * 3.6 + r(), 0, -7.6 - r() * 1.4, 2 + r(), r() * 6, r()]);
    K.many(st, K.oak(3).geo(), st.mats.soft, oaks, ["#E6EBCB", "#FFFFF0"]); K.many(st, K.bush(4).geo(), st.mats.soft, bushes, ["#DCE8C8", "#FFFFFF"]);
    return { van, deck };
  };
  KIT.yardScene = function (stageEl) {
    if (!V || !T || !K || !V.makeStage || !V.food || !KIT.kkBuild || /[?&]flat=1/.test(location.search)) return null;
    let st = null;
    try { st = V.makeStage({ stage: stageEl }); } catch (e) { return null; }
    st.job = "yard";
    const ME = [-6.35, 2.3], DECK = 1.2, HELP = [7.2, 5.6];
    let ppl = null, me = null, help = null, was = "", van = null, deck = null, trip = null;
    const put = (old, entry, at, turn, y) => {
      if (old && old.entry === entry) return old;
      if (old) ppl.drop(old);
      if (!entry) return null;
      const p = ppl.make(entry, at, turn, { noShade: true, y }); if (p) p.entry = entry;
      return p;
    };
    const api = {
      is3d: true,
      build(o) {
        const key = JSON.stringify(o); if (key === was) return; was = key; trip = null;
        st.reset(); me = help = null;
        ({ van, deck } = V.foodYard(st, o));
        ppl = KIT.mini.people3d(st, { size: SIZE, tipHats: false });
        st.tick((dt) => { ppl.tick(dt); if (trip) trip(dt); });
      },
      /* Off to the right, and in from the left at the new place. The wheels leave a little bounce. */
      drive(o, then) {
        const FAR = 34, roll = (from, to, secs, ease, next) => { let q = 0; trip = (dt) => { q = Math.min(1, q + Math.min(dt, 0.05) / secs); van.position.x = from + (to - from) * ease(q); van.position.y = Math.abs(Math.sin(q * 22)) * 0.07 * (1 - q); van.rotation.z = Math.sin(q * 3.1416) * 0.012; if (q === 1) { trip = null; van.position.set(to, 0, 0); van.rotation.z = 0; next(); } }; };
        const arrive = () => { api.build(o); if (st.calm) return then(); deck.visible = false; van.position.x = VAN - FAR; roll(VAN - FAR, VAN, 1.5, (q) => 1 - Math.pow(1 - q, 2.4), () => { deck.visible = true; then(); }); };
        if (st.calm || !van) return arrive();
        [me, help].forEach((p) => { if (p) ppl.drop(p); }); me = help = null; deck.visible = false;
        roll(VAN, VAN + FAR, 1, (q) => q * q, arrive);
      },
      people(o) { me = put(me, o.player, ME, 0.2, DECK); help = put(help, o.helper, HELP, -0.35); if (help) help.wave = !!o.gift; },
      spots() { const n = st.project(VAN - 3.35, 3.28, 0), m = st.project(VAN + 4.25, 1.73, 0), a = st.project(HELP[0], 1.8, HELP[1]), b = st.project(HELP[0], 4.3, HELP[1]), c = st.project(-7.4, 7.2, 0), d = st.project(7.6, 0.4, 0); return { helper: a, helperTop: b, truck: [c[0], c[1], d[0] - c[0], d[1] - c[1]], name: [n[0], n[1], m[0] - n[0], m[1] - n[1]] }; },
      cheer() { [me, help].forEach((p) => { if (p) p.cheer = 2; }); },
      portrait: (entry, small) => (ppl ? ppl.portrait(entry, small, "#FFF3D6") : null),
      stats: () => st.stats(),
      destroy() { st.destroy(); }
    };
    return api;
  };
})();
