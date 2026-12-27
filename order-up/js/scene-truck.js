/* The food truck in 3D clay: we stand in the kitchen and look out over the counter at the farmers market, the ballpark, or
   the fair. The customers stand at the window and face us. The stations are on the counter in front.

   KIT.truckScene(st, o) builds it on a round's 3D stage.
     o.AT        where the stations are on the 800 by 560 picture, so the buttons of js/rush.js sit right on top
     o.stations  the kind of each one: "grill", "oven", "pan", or "blender". [] leaves the counter clear for prep and close-up
     o.coachX    where Nico stands on the picture. o.cook: a cast entry who stands there instead (My Food Truck)
     o.shift     "market", "ballpark", or "fair". o.paint: the truck's colors [light, dark]. o.lights: string lights on the window
     o.look      the player's own look, 0 to 5 (My Food Truck), so nobody outside has it too. o.busy: Endless Rush, where a line waits outside
     o.time      "early" (before the game), "day", "late" (closing time), or "night". o.jar: a tip jar on the counter
   It returns:
     people(who, xs, still)  new customers walk up. who: neighbor numbers (0 to 9), xs: where each stands on the picture. still: they are there already
     stations(list)      what is on each station: null, or { food, n, cooking, held, done }. done: how far it has cooked, 0 to 1.
                         { food, n, lay: { n, a, b } } is an order being measured: n scoops so far, with a scoops of 1/b cup for each one
     items(list)         things on a clear counter: [{ k: a kind from ITEM, x, y, ...its own settings }]. Call it again to change them
     serve(stations, i)  the food goes from its stations to customer i, who cheers and walks off behind the line with a paper bag
     queue(who, still)   Endless Rush: people waiting behind the line. arrive(i, who, x, queue): the first of them steps up to place i
     gone(i)             customer i has left already. jar(coins): how many coins are in the tip jar
     cheer()             Nico and everyone still here cheer
   KIT.vg3d.food holds the makers of every piece, so the reference viewer builds its pages from the same ones.
   With reduced motion, everything is simply in its new place. */
(function () {
  const V = KIT.vg3d, T = window.THREE, K = V && V.clay;
  if (!V || !T || !K) return;
  const PI = Math.PI, TAU = PI * 2;
  const C = { teal: "#2F8F92", tealDark: "#256F73", cream: "#FBF4E6", red: "#D9604F", steel: "#C9D3D8", steel2: "#93A1A9", iron: "#3A3F48", iron2: "#565D68", wood: "#C99A62", wood2: "#A9743E" };
  const HOLD = ["MINI-LEE", "MINI-GARCIA", "MINI-SINGH", "MINI-VANG", "MINI-JOHNSON", "MINI-MOUA", "MINI-YANG", "MINI-ANA", "MINI-LEO", "MINI-MAYA"];

  /* ---------- The pieces. b is a V.Clay(), and each piece stands with its bottom at 0. ---------- */
  /* A tortilla folded into a U: two sides that lean out a little, joined by a round bottom. It is one closed sheet, so
     nothing shows through (Chris, 2026-12-26). It is 0.64 long, and its bottom is at 0. */
  const shell = () => K.surf(14, 18, (u, v) => {
    const R = 0.32, thick = 0.022, ACROSS = [0, 0.2, 0.36, 0.43, 0.5, 0.57, 0.64, 0.8, 1], k = Math.round(v * 18) % 18, inside = k > 8, q = ACROSS[inside ? 17 - k : k], e = Math.sin(u * PI), h = R * Math.pow(Math.max(0, e), 0.8) * 0.86, r = 0.052 * (0.55 + 0.45 * e), w = r + (inside ? 0 : thick);
    const side = q < 0.36 ? 1 : q > 0.64 ? -1 : 0, up = side > 0 ? 1 - q / 0.36 : side < 0 ? (q - 0.64) / 0.36 : 0, a = -(q - 0.36) / 0.28 * PI;
    return side ? [-Math.cos(u * PI) * R, thick + r + h * up, side * (w + h * up * 0.2)] : [-Math.cos(u * PI) * R, thick + r + Math.sin(a) * w, Math.cos(a) * w];
  }, false);
  const bit = () => K.sphere(8, 6);
  /* A color between raw and done. done: 0 is just put on, 1 is ready. */
  const bake = (raw, ready, done) => "#" + new T.Color(raw).lerp(new T.Color(ready), typeof done === "number" ? done : 1).getHexString();
  const PIECE = {
    /* A taco standing in the pan, 0.64 long. It cooks with only beans in it, and the shell turns from pale to golden.
       The lettuce and tomato go on when it is ready. */
    taco(b, done) {
      const raw = typeof done === "number" && done < 1;
      b.put(shell(), bake("#F3E2B6", "#F2AE3C", done));
      [[0, 0.21, 0.17], [-0.14, 0.18, 0.15], [0.14, 0.18, 0.15], [-0.07, 0.15, 0.14], [0.07, 0.15, 0.14], [-0.22, 0.12, 0.1], [0.22, 0.12, 0.1]].forEach(([x, y, k]) => b.put(bit(), "#6E4329", x, y, 0, 0, 0, 0, k, k * 0.85, k * 0.95));
      if (!raw) [["#77B84C", -0.07, 0.3, 0.14], ["#77B84C", 0.09, 0.29, 0.14], ["#8CC65B", -0.19, 0.24, 0.12], ["#8CC65B", 0.2, 0.23, 0.12], ["#E2503F", 0.0, 0.34, 0.1], ["#E2503F", 0.16, 0.29, 0.09], ["#E2503F", -0.14, 0.29, 0.09]].forEach(([c, x, y, k]) => b.put(bit(), c, x, y, 0, 0, 0, 0, k, k * 0.85, k * 1.1));
      return b;
    },
    /* A folded quesadilla lying flat, 0.62 across, with cheese at the edge. It turns from pale to golden as it cooks, and the grill marks come in. */
    quesadilla(b, done) {
      const top = bake("#FBF5E6", "#F3C26B", done), under = bake("#F0E6CF", "#E3A84F", done), mark = bake("#EFE2C6", "#8F4F22", done);
      const slab = (r, h) => K.surf(18, 5, (u, v) => { const a = u * PI, k = [0, 0.96, 1, 0.96, 0, 0][Math.round(v * 5)], y = [h, h, h / 2, 0, 0, 0][Math.round(v * 5)]; return [Math.cos(a) * r * k, y, 0.13 - Math.sin(a) * r * k]; }, false), lid = K.rbox(0.62, 0.07, 0.05, 0.02);
      b.put(slab(0.335, 0.05), "#FFB92E", 0, 0.03, 0).put(slab(0.315, 0.05), under, 0, 0, 0).put(slab(0.315, 0.05), top, 0, 0.065, 0).put(lid, under, 0, 0.05, 0.125);
      [-0.13, 0.0, 0.13].forEach((x, i) => b.box(mark, 0.034, 0.014, [0.2, 0.26, 0.2][i], x, 0.118, 0.0, 0.5, 0, 0, 0.006));
      return b;
    },
    /* A cup of smoothie, 0.62 tall with its straw */
    smoothie(b) {
      b.put(K.turn([[0, 0.4], [0.155, 0.4], [0.15, 0.36], [0.11, 0.03], [0.1, 0], [0, 0]], 16), "#F07F9C").put(K.turn([[0, 0.51], [0.07, 0.5], [0.13, 0.46], [0.158, 0.4], [0.17, 0.4], [0.17, 0.37], [0.15, 0.37]], 16), "#FFE9EE");
      b.put(K.tube([[0.02, 0.44, 0], [0.06, 0.66, 0], [0.15, 0.7, 0]], 0.022, 7), C.teal).box(C.cream, 0.17, 0.1, 0.03, 0, 0.19, 0.125, 0, 0.14, 0, 0.012);
      return b;
    },
    /* The grill: a flat steel plate on a low box with two knobs */
    grill(b) {
      b.box(C.steel, 1.9, 0.26, 1.16, 0, 0.13, 0, 0, 0, 0, 0.06).box(C.iron, 1.74, 0.06, 0.92, 0, 0.27, -0.05, 0, 0, 0, 0.025).box(C.steel2, 1.78, 0.16, 0.06, 0, 0.35, -0.53, 0, 0, 0, 0.02);
      [-0.55, 0.55].forEach((x) => b.put(K.turn([[0, 0.05], [0.07, 0.05], [0.08, 0], [0.08, -0.03]], 12), C.red, x, 0.14, 0.59, 0, PI / 2).box(C.cream, 0.02, 0.09, 0.02, x, 0.15, 0.645));
      return b;
    },
    /* A wide pan on a burner */
    pan(b) {
      b.box(C.steel, 1.9, 0.18, 1.16, 0, 0.09, 0, 0, 0, 0, 0.05);
      for (let i = 0; i < 6; i++) b.at(0, 0.2, 0, i / 6 * TAU, 1, () => b.box(C.iron2, 0.5, 0.035, 0.06, 0.38, 0, 0, 0, 0, 0, 0.015));
      b.put(K.turn([[0, 0.25], [0.63, 0.25], [0.72, 0.355]], 26), C.iron, 0, 0, 0, 0, 0, 0, 1.08, 1, 0.72).put(K.turn([[0.72, 0.355], [0.76, 0.365], [0.775, 0.33], [0.66, 0.22], [0, 0.22]], 26), C.iron2, 0, 0, 0, 0, 0, 0, 1.08, 1, 0.72);
      b.box(C.wood2, 0.5, 0.075, 0.13, 1.02, 0.34, 0.16, -0.22, 0, 0.06, 0.03);
      return b;
    },
    /* The blender: a base, a collar that holds the jar, a lid that caps it, and a handle on the jar's side.
       The handle is one smooth curve.
       All of them turn around one center line. The jar itself is see-through, so it is a mesh of its own, made from JAR. */
    blender(b) {
      b.put(K.turn([[0, 0.25], [0.19, 0.25], [0.22, 0.21], [0.285, 0.04], [0.285, 0], [0, 0]], 20), C.red).put(K.turn([[0, 0.05], [0.05, 0.05], [0.055, 0]], 10), C.cream, 0, 0.12, 0.245, 0, PI / 2 - 0.25);
      b.put(K.turn([[0, 0.3], [0.17, 0.3], [0.2, 0.295], [0.205, 0.25], [0.19, 0.235], [0, 0.235]], 20), C.iron);
      b.put(K.turn([[0, 1.02], [0.065, 1.02], [0.075, 0.95], [0.25, 0.945], [0.275, 0.92], [0.275, 0.875], [0.25, 0.86], [0, 0.86]], 20), C.iron);
      b.at(0, 0, 0, -0.5, 1, () => b.put(K.tube(GRIP, 0.034, 10), C.iron));
      return b;
    },
    /* A wood tray for the smoothies */
    tray(b) { b.box(C.wood, 1.16, 0.05, 0.66, 0, 0.03, 0, 0, 0, 0, 0.02).box(C.wood2, 1.2, 0.09, 0.05, 0, 0.05, 0.33, 0, 0, 0, 0.02).box(C.wood2, 1.2, 0.09, 0.05, 0, 0.05, -0.33, 0, 0, 0, 0.02); return b; },
    /* Sauce bottles, napkins, and a jar of straws, for the ends of the counter */
    sauces(b) {
      [["#D9433F", -0.2], ["#77B84C", 0], ["#EDB84A", 0.2]].forEach(([c, x]) => b.put(K.turn([[0, 0.5], [0.025, 0.5], [0.035, 0.4], [0.1, 0.33], [0.11, 0.05], [0.1, 0], [0, 0]], 12), c, x, 0, 0));
      b.box(C.steel, 0.34, 0.2, 0.26, 0.02, 0.1, 0.34, 0, 0, 0, 0.03).box("#FFFFFF", 0.26, 0.06, 0.18, 0.02, 0.21, 0.34, 0, 0, 0, 0.015);
      return b;
    },
    /* One market stall: a table of crates under a striped roof on four posts. c is the stripe color. 3 wide. */
    stall(b, c) {
      b.box(C.wood, 2.7, 0.12, 1.1, 0, 0.9, 0, 0, 0, 0, 0.04).box("#E9CFA2", 2.6, 0.84, 0.95, 0, 0.42, 0, 0, 0, 0, 0.04);
      [-1.35, 1.35].forEach((x) => [-0.7, 0.7].forEach((z) => b.put(K.turn([[0, 2.5], [0.06, 2.5], [0.07, 0]], 8), C.wood2, x, 0, z)));
      for (let i = 0; i < 8; i++) { const x = -1.4 + (i + 0.5) * 0.35, q = i % 2 ? C.cream : c; b.box(q, 0.352, 0.07, 1.05, x, 2.62, 0.5, 0, 0.36, 0, 0.02).box(q, 0.352, 0.07, 1.05, x, 2.62, -0.5, 0, -0.36, 0, 0.02).put(K.sphere(10, 6), q, x, 2.4, 1.0, 0, 0, 0, 0.35, 0.3, 0.09); }
      [["#E2503F", -0.85], ["#77B84C", 0], ["#F28C28", 0.85]].forEach(([q, x], k) => { b.at(x, 0.96, 0.1, 0, 1, () => { K.woodCrate(b, 0.3, 0.72, 0.6); for (let i = 0; i < 9; i++) b.put(K.sphere(9, 6), q, -0.22 + (i % 3) * 0.22, 0.32 + (i % 2) * 0.03, -0.17 + Math.floor(i / 3) * 0.17, k, 0, 0, 0.21, 0.19, 0.21); }); });
      return b;
    },
    /* A hamburger, 0.56 across: bun, lettuce, tomato, patty, bun. Only the patty is on the grill while it cooks,
       and it turns from pink to brown. The bun and everything else go on when it is ready. */
    burger(b, done) {
      const meat = bake("#D98C7C", "#6E3F28", done);
      if (typeof done === "number" && done < 1) return b.put(K.turn([[0, 0.085], [0.25, 0.085], [0.285, 0.05], [0.27, 0.005], [0, 0]], 22), meat);
      b.put(K.turn([[0, 0.09], [0.25, 0.09], [0.275, 0.05], [0.25, 0], [0, 0]], 20), "#E2A04A");
      b.put(K.surf(28, 2, (u, v) => { const a = u * TAU, r = [0.12, 0.29 + 0.022 * Math.sin(u * TAU * 7), 0.12][Math.round(v * 2)]; return [Math.cos(a) * r, 0.12 - v * 0.02 + 0.014 * Math.sin(u * TAU * 7), -Math.sin(a) * r]; }, true), "#7CBF4E");
      b.put(K.turn([[0, 0.2], [0.26, 0.2], [0.28, 0.16], [0.26, 0.115], [0, 0.115]], 20), meat).put(K.turn([[0, 0.232], [0.235, 0.232], [0.245, 0.215], [0.235, 0.2], [0, 0.2]], 18), "#E2503F");
      b.put(K.turn([[0, 0.43], [0.1, 0.42], [0.19, 0.375], [0.26, 0.3], [0.278, 0.255], [0.26, 0.23], [0, 0.23]], 20), "#EBAE55");
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 + (i % 3) * 0.055; b.put(bit(), "#FFF3D2", Math.cos(a) * r, 0.425 - r * r * 1.5, Math.sin(a) * r, a, 0, 0, 0.045, 0.028, 0.03); }
      return b;
    },
    /* A whole small cheese pizza, 0.64 across. The crust and cheese turn golden as it cooks. */
    pizza(b, done) {
      const crust = bake("#F1DDB2", "#D9964A", done), cheese = bake("#FFF0C2", "#FFC947", done);
      b.put(K.turn([[0, 0.05], [0.265, 0.05], [0.28, 0.095], [0.315, 0.09], [0.325, 0.045], [0.3, 0], [0, 0]], 24), crust).put(K.turn([[0, 0.066], [0.268, 0.06], [0.272, 0.045]], 24), "#D9503A").put(K.turn([[0, 0.082], [0.2, 0.08], [0.25, 0.062]], 22), cheese);
      [[0.12, 0.05], [-0.1, 0.12], [-0.12, -0.09], [0.06, -0.15], [0.0, 0.0], [0.17, -0.06]].forEach(([x, z], i) => b.put(bit(), i % 2 ? "#5FA052" : bake("#FFF8E0", "#F2A93A", done), x, 0.084, z, i, 0, 0, i % 2 ? 0.075 : 0.1, 0.02, i % 2 ? 0.05 : 0.09));
      [0, PI / 3, -PI / 3].forEach((a) => b.box(bake("#E9D39F", "#C07F35", done), 0.5, 0.008, 0.012, 0, 0.09, 0, a, 0, 0, 0.003));
      return b;
    },
    /* The pizza oven: a deep brick arch over a stone. Pizzas bake under the arch and slide out to the front when they are ready. */
    oven(b) {
      b.box(C.steel, 1.9, 0.16, 1.16, 0, 0.08, 0, 0, 0, 0, 0.05).box("#E8D9BE", 1.8, 0.07, 1.06, 0, 0.19, 0.02, 0, 0, 0, 0.03);
      b.put(K.sphere(24, 14), "#5A3527", 0, 0.2, -0.5, 0, 0, 0, 1.7, 1.56, 0.12);
      for (let i = 0; i < 11; i++) { const a = (i + 0.5) / 11 * PI; b.box(i % 2 ? "#C8694A" : "#D67C5A", 0.25, 0.17, 0.56, Math.cos(a) * 0.86, 0.22 + Math.sin(a) * 0.79, -0.27, 0, 0, a - PI / 2, 0.03); }
      return b;
    },
    /* ---------- Things for prep and close-up ---------- */
    /* A flat tortilla with 0 or more scoops of cheese on it, 0.9 across. o.n: scoops on it so far, o.of: how many it should have.
       o.b: a scoop is 1/b of a cup. The amount of cheese matches the size of the scoop, so 1/2 cup is 4 times as much as 1/8.
       o.beans: beans in place of the cheese, for a taco before it is folded. */
    tortilla(b, o) {
      b.put(K.turn([[0, 0.035], [0.42, 0.035], [0.45, 0.02], [0.44, 0], [0, 0]], 26), "#F6E7C4");
      [[0.1, 0.2], [-0.2, 0.1], [0.2, -0.16], [-0.1, -0.24], [0.02, 0]].forEach(([x, z], i) => b.put(bit(), "#E9CF9A", x, 0.034, z, i, 0, 0, 0.11, 0.012, 0.08));
      const r = V.rnd(7), den = o.b || 4, one = Math.max(4, Math.round(48 / den)), wide = 0.34 * Math.sqrt(3 / den);
      for (let i = 0; i < o.n; i++) { const a = (i + 0.5) / o.of * TAU + 0.6, q = o.of === 1 ? 0 : 0.21; for (let j = 0; j < one; j++) { let x = Math.cos(a) * q + (r() - 0.5) * wide, z = Math.sin(a) * q + (r() - 0.5) * wide; const d = Math.hypot(x, z); if (d > 0.37) { x *= 0.37 / d; z *= 0.37 / d; } const y = 0.05 + r() * 0.05 + (i >= o.of ? 0.05 : 0); if (o.beans) { if (j % 2) b.put(bit(), j % 3 ? "#6E4329" : "#8A5636", x, y, z, r() * 6, 0, 0, 0.13, 0.085, 0.1); } else b.box(j % 3 ? "#FFC93C" : "#FFB02E", 0.12, 0.025, 0.028, x, y, z, r() * 6, (r() - 0.5) * 0.5, 0, 0.008); } }
      return b;
    },
    /* A cup with a fill line, 0.62 tall. The cup itself is see-through, so CUP is a mesh of its own. o.f: how full, 0 to 1. o.shut: a yellow paper cup with a lemon on it, a lid, and a straw, so the inside does not show. o.marks: lines that split it into that many equal parts */
    cupfill(b, o) {
      const R = (y) => 0.15 + 0.07 * y / 0.62;
      if (o.shut) {
        b.put(K.turn([[0, 0.6], [0.215, 0.6], [R(0.6), 0.56], [0.15, 0], [0, 0]], 22), "#FFCF33").put(K.turn([[0, 0.68], [0.15, 0.68], [0.18, 0.65], [0.235, 0.64], [0.245, 0.6], [0.23, 0.57], [0, 0.57]], 22), "#FFFDF4");
        b.put(K.tube([[0.03, 0.6, 0], [0.05, 0.92, 0], [0.13, 1.0, 0]], 0.022, 7), C.red);
        /* The lemon: a round slice on the front of the cup, with a green leaf */
        return b.at(0, 0.31, 0.178, 0, 1, () => b.put(K.sphere(14, 8), "#FFFDF4", 0, 0, 0, 0, -0.11, 0, 0.25, 0.25, 0.05).put(K.sphere(14, 8), "#FFE14D", 0, 0, 0.012, 0, -0.11, 0, 0.2, 0.2, 0.05).put(bit(), "#5FA052", 0.1, 0.12, 0.012, 0, 0, 0.6, 0.12, 0.06, 0.04));
      }
      for (let i = 1; i < (o.marks || 0); i++) { const y = i / o.marks * 0.58, r = 0.152 + 0.074 * y / 0.63 + 0.004; b.put(K.turn([[r, y + 0.006], [r, y - 0.006]], 24), "#5A6B78"); }
      if (!o.f) return b.put(K.turn([[0, 0.02], [0.14, 0.02], [0.14, 0.004], [0, 0.004]], 20), "#D5E8EE");
      const y = o.f * 0.58;
      return b.put(K.turn([[0, y + 0.012], [R(y) - 0.02, y + 0.01], [R(0) - 0.012, 0.012], [0, 0.012]], 22), o.color || "#F07F9C");
    },
    /* Dimes and pennies, bigger than life so they are easy to count. A dime is the smaller one, as in real life. A dime is silver with ridges, a penny is copper and smooth. */
    dime(b) { b.put(K.turn([[0, 0.05], [0.15, 0.05], [0.16, 0.062], [0.185, 0.062], [0.195, 0.05], [0.195, 0.012], [0.185, 0], [0, 0]], 26, (u) => { const c = new T.Color(Math.floor(u * 26) % 2 ? "#8E9AA4" : "#A9B4BD"); return [c.r, c.g, c.b]; }), null); return b.put(K.turn([[0, 0.06], [0.1, 0.058], [0.115, 0.048]], 20), "#C3CDD4"); },
    penny(b) { b.put(K.turn([[0, 0.05], [0.17, 0.05], [0.18, 0.062], [0.205, 0.062], [0.215, 0.05], [0.215, 0.012], [0.205, 0], [0, 0]], 26), "#C97842"); return b.put(K.turn([[0, 0.06], [0.115, 0.058], [0.13, 0.048]], 20), "#E19A63"); },
    /* A bag of supplies, 0.7 tall. o.kind: "fruit", "cheese", "flour", or "napkins". o.open: the top is cut open. o.left: how full an open bag still is, 0 to 1 */
    bag(b, o) {
      const c = { fruit: ["#F7B5C4", "#E8637F"], cheese: ["#FFE09A", "#F2A92B"], flour: ["#F4EAD6", "#A9743E"], napkins: ["#CFE6EC", "#2F8F92"] }[o.kind || "fruit"], full = o.open ? 0.55 + 0.45 * (o.left === undefined ? 1 : o.left) : 1, H = 0.62 * (o.open ? 0.9 : 1);
      b.put(K.surf(20, 6, (u, w) => { const v = 1 - w, a = u * TAU, fat = Math.sin(Math.min(1, v * 1.15) * PI * 0.62 + 0.55) * full + (1 - full) * 0.5, x = Math.cos(a), z = -Math.sin(a), k = 1 - 0.1 * v; return [Math.sign(x) * Math.pow(Math.abs(x), 0.6) * 0.27 * k, v * H, Math.sign(z) * Math.pow(Math.abs(z), 0.7) * 0.17 * Math.max(0.12, fat * (1 - v * 0.55))]; }, true), c[0]);
      if (o.open) { if (o.left > 0) for (let i = 0; i < 7; i++) b.put(bit(), i % 2 ? c[1] : "#F9A9BD", -0.15 + i * 0.05, H - 0.03, (i % 3 - 1) * 0.03, i, 0, 0, 0.1); }
      else b.box(c[1], 0.5, 0.1, 0.07, 0, H + 0.03, 0, 0, 0, 0, 0.03);
      return b.box("#FFFEF8", 0.34, 0.26, 0.02, 0, 0.27, 0.165 * full, 0, -0.06, 0, 0.02).put(bit(), c[1], 0, 0.28, 0.18 * full, 0, 0, 0, 0.15, 0.15, 0.03);
    },
    /* ---------- The ballpark and the fair ---------- */
    /* One section of the stands, w wide, with rows of fans. Its front bottom edge is at 0. The fans are tiny simple shapes,
       smaller than life on purpose, so the stands look far away. busy: how many of the seats are taken, 0 to 1 */
    bleachers(b, seed, w, rows, busy) {
      w = w || 4; rows = rows || 6;
      const r = V.rnd(seed), pick = (l) => l[Math.floor(r() * l.length)], COL = ["#D9604F", "#D9604F", "#3F78B5", "#3F78B5", "#FBF4E6", "#FBF4E6", "#EDB84A", "#5FA052", "#8E6FC0"], SKIN = ["#F1C27D", "#C68642", "#8D5524", "#5E3A22", "#E8B98A"], HAIR = ["#2E211B", "#4A2F20", "#8A5A33", "#D9604F", "#3F78B5", "#C9C3BB"];
      const UP = 0.3, BACK = 0.4, n = Math.max(1, Math.floor((w - 0.36) / 0.31)), tiny = K.sphere(6, 4), dot = K.sphere(5, 3);
      for (let k = 0; k < rows; k++) {
        const y = UP * (k + 1), z = -BACK * (k + 0.5);
        b.box(k % 2 ? "#A3AFB9" : "#B7C2CA", w, UP, BACK, 0, y - UP / 2, z, 0, 0, 0, 0.02).box("#4F7F9E", w - 0.34, 0.07, 0.13, 0.17, y + 0.045, z - 0.1, 0, 0, 0, 0.02);
        b.box("#DDE3E6", 0.26, 0.05, BACK * 0.8, -w / 2 + 0.15, y + 0.03, z, 0, 0, 0, 0.01);   // the stairs
        for (let i = 0; i < n; i++) {
          if (r() > (busy === undefined ? 0.86 : busy)) continue;
          const x = -w / 2 + 0.46 + i * 0.31 + (r() - 0.5) * 0.06, c = pick(COL), skin = pick(SKIN), up = r() < 0.14 ? 0.07 : 0, h = y + 0.05 + up;
          b.put(dot, c, x, h + 0.13, z, 0, 0, 0, 0.23, 0.3, 0.19).put(tiny, skin, x, h + 0.33, z + 0.01, 0, 0, 0, 0.17, 0.17, 0.17).put(dot, pick(HAIR), x, h + 0.372, z - 0.012, 0, 0, 0, 0.185, 0.12, 0.185);
          if (up) [-1, 1].forEach((sd) => b.box(c, 0.05, 0.2, 0.05, x + sd * 0.13, h + 0.33, z + 0.02, 0, 0, -sd * 0.35, 0.015));
        }
      }
      return b;
    },
    /* A ball player, 0.62 tall, seen from far off. c: the team's color. o.bat: holds a bat. o.low: crouches, like the catcher */
    player(b, c, o) {
      o = o || {};
      const low = o.low ? 0.13 : 0, ball = K.sphere(8, 6);
      b.box("#F6F1E4", 0.085, 0.24 - low, 0.1, -0.06, 0.12 - low / 2, 0, 0, 0, 0, 0.025).box("#F6F1E4", 0.085, 0.24 - low, 0.1, 0.06, 0.12 - low / 2, 0, 0, 0, 0, 0.025);
      b.put(ball, c, 0, 0.32 - low, 0, 0, 0, 0, 0.26, 0.26, 0.19).put(ball, o.skin || "#C68642", 0, 0.51 - low, 0, 0, 0, 0, 0.18, 0.18, 0.18).put(ball, c, 0, 0.555 - low, -0.005, 0, 0, 0, 0.2, 0.13, 0.2);
      [-1, 1].forEach((sd) => b.box(c, 0.06, 0.19, 0.07, sd * 0.15, 0.31 - low, 0.02, 0, 0, sd * 0.5, 0.02));
      if (o.bat) b.box(C.wood, 0.035, 0.38, 0.035, 0.2, 0.52, 0, 0, 0, -0.5, 0.012);
      return b;
    },
    /* The scoreboard past the outfield, 3.6 wide and 2.5 tall. It shows lit lamps and no numbers, so nobody reads them as part of the math. */
    scoreboard(b) {
      [-1.3, 1.3].forEach((x) => b.box("#5D6A74", 0.14, 1.0, 0.14, x, 0.5, -0.1, 0, 0, 0, 0.03));
      b.box("#1F4D3A", 3.6, 1.6, 0.22, 0, 1.45, 0, 0, 0, 0, 0.06).box("#EDB84A", 3.7, 0.09, 0.28, 0, 2.27, 0, 0, 0, 0, 0.03).box("#EDB84A", 3.7, 0.07, 0.28, 0, 0.66, 0, 0, 0, 0, 0.03);
      [["#D9604F", 1.62], ["#5A9BD8", 1.18]].forEach(([c, y], k) => { b.box(c, 0.5, 0.26, 0.05, -1.4, y, 0.12, 0, 0, 0, 0.03); for (let i = 0; i < 7; i++) b.box("#12352A", 0.27, 0.27, 0.04, -0.88 + i * 0.35, y, 0.115, 0, 0, 0, 0.02).box((i + k) % 3 ? "#FFE08A" : "#5E7F64", 0.1, 0.15, 0.04, -0.88 + i * 0.35, y, 0.14, 0, 0, 0, 0.02); });
      for (let i = 0; i < 7; i++) b.put(K.sphere(8, 6), i < 2 ? "#7BD16A" : i === 4 ? "#FF7A5C" : "#3E6B55", -0.9 + i * 0.3, 0.86, 0.13, 0, 0, 0, 0.13, 0.13, 0.06);
      b.box("#FBF4E6", 1.5, 0.16, 0.05, 0, 2.03, 0.12, 0, 0, 0, 0.03);
      [-1.65, 0, 1.65].forEach((x, i) => b.box("#7E8B96", 0.04, 0.5, 0.04, x, 2.5, 0).box([C.red, "#FBF4E6", "#3F78B5"][i], 0.34, 0.2, 0.02, x + 0.18, 2.64, 0, 0, 0, 0, 0.008));
      return b;
    },
    /* A light tower: a pole with a bank of lamps, 6.7 tall */
    lamp(b) {
      b.put(K.turn([[0, 6], [0.09, 6], [0.14, 0]], 10), "#7E8B96").box("#5D6A74", 1.7, 0.95, 0.16, 0, 6.2, 0, 0, 0.25, 0, 0.05);
      for (let i = 0; i < 8; i++) b.put(K.sphere(10, 6), "#FFF6C8", -0.6 + (i % 4) * 0.4, 6.4 - Math.floor(i / 4) * 0.42, 0.12, 0, 0, 0, 0.32, 0.32, 0.12);
      return b;
    },
    /* A round fair tent with striped sides, 3.5 across and 4 tall. c: the stripe color. The way in is open, with its two flaps tied
       back and a mat in front. The flag on top waves, so it is not part of the tent (js/life-ou.js). flag: add a still one */
    tent(b, c, flag) {
      const two = (u) => { const q = new T.Color(Math.floor(u * 16) % 2 ? c : C.cream); return [q.r, q.g, q.b]; };
      b.put(K.turn([[1.45, 2.0], [1.4, 0]], 32, two), null).put(K.turn([[0, 3.55], [0.12, 3.4], [0.9, 2.6], [1.72, 2.05], [1.74, 1.8]], 32, two), null);
      b.box("#46362B", 1.02, 1.72, 0.1, 0, 0.86, 1.4, 0, 0, 0, 0.05);
      [-1, 1].forEach((sd) => b.put(K.surf(8, 8, (u, v) => { const w = 0.44 - 0.27 * Math.sin(Math.min(1, v * 1.35) * PI / 2), x = sd * (0.62 - w * (sd > 0 ? 1 - u : u)); return [x, 1.76 * (1 - v), 1.47 + Math.sin(u * PI * 3) * 0.035]; }), c).put(K.sphere(8, 6), "#EDB84A", sd * 0.53, 0.46, 1.5, 0, 0, 0, 0.2, 0.09, 0.1));
      b.box(c, 1.3, 0.16, 0.12, 0, 1.76, 1.47, 0, 0, 0, 0.05).box("#C98F5E", 0.95, 0.035, 0.62, 0, 0.02, 1.86, 0, 0, 0, 0.015).box(C.cream, 0.95, 0.04, 0.08, 0, 0.022, 1.7, 0, 0, 0, 0.015).box(C.cream, 0.95, 0.04, 0.08, 0, 0.022, 2.02, 0, 0, 0, 0.015);
      b.put(K.turn([[0, 0.85], [0.03, 0.85], [0.035, 0]], 8), C.wood2, 0, 3.4, 0);
      if (flag) b.at(0, 1.65, 0, 0, 1, () => PIECE.flag(b, "#EDB84A"));
      return b;
    },
    /* The carousel: a round floor, a striped roof, and six horses on poles, 4.6 across and 4 tall. It turns, and every other
       horse is up while the rest are down, so it comes in parts: "still" (the floor), "turn" (the roof and the poles), and 0 or 1
       (half of the horses). Nothing: all of it. riders: children on some of the horses */
    carousel(b, part, riders) {
      const two = (p, q) => (u) => { const c = new T.Color(Math.floor(u * 16) % 2 ? p : q); return [c.r, c.g, c.b]; }, all = part === undefined, at = (i) => { const a = i / 6 * TAU + 0.5; return [Math.cos(a) * 1.55, 0, Math.sin(a) * 1.55, -a - PI / 2, 1]; };
      if (all || part === "still") b.put(K.turn([[0, 0.34], [2.2, 0.34], [2.3, 0.28], [2.3, 0], [0, 0]], 32), "#EDB84A").put(K.turn([[0, 0.38], [2.08, 0.38], [2.1, 0.33]], 32), "#F6E3B5");
      if (all || part === "turn") {
        b.put(K.turn([[0.42, 2.9], [0.36, 2.6], [0.36, 0.7], [0.5, 0.36]], 16, two("#F9A9BD", C.cream)), null);
        b.put(K.turn([[0, 4.0], [0.1, 3.95], [1.2, 3.35], [2.35, 2.85], [2.4, 2.8]], 32, two(C.red, C.cream)), null).put(K.turn([[2.4, 2.8], [2.36, 2.45], [2.2, 2.45], [2.2, 2.75], [0, 2.75]], 32, two("#EDB84A", "#2F8F92")), null).put(K.sphere(10, 8), "#EDB84A", 0, 4.05, 0, 0, 0, 0, 0.28);
        for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; b.put(bit(), "#FFF3B8", Math.cos(a) * 2.39, 2.62, Math.sin(a) * 2.39, 0, 0, 0, 0.15); }
        for (let i = 0; i < 6; i++) b.at(...at(i), () => b.put(K.turn([[0.045, 2.5], [0.045, 0.36]], 8), "#EDB84A"));
      }
      for (let i = 0; i < 6; i++) {
        if (!all && part !== i % 2) continue;
        const coat = ["#FFFDF5", "#C98F5E", "#8E6FC0", "#FFFDF5", "#6FA8DC", "#D98C7C"][i], y = 1.26 + (all ? (i % 2 - 0.5) * 0.22 : 0);
        b.at(...at(i), () => {
          b.put(K.sphere(12, 8), coat, 0, y, 0, 0, 0, 0, 0.92, 0.42, 0.36).put(K.tube([[0.34, y + 0.05, 0], [0.5, y + 0.3, 0], [0.54, y + 0.46, 0]], 0.115, 8), coat).put(K.sphere(10, 7), coat, 0.64, y + 0.47, 0, 0, 0, -0.45, 0.4, 0.2, 0.19);
          b.box("#4A2F1B", 0.07, 0.36, 0.06, 0.4, y + 0.36, 0, 0, 0, -0.35, 0.02).put(K.tube([[-0.42, y + 0.06, 0], [-0.58, y - 0.02, 0], [-0.6, y - 0.24, 0]], 0.05, 6), "#4A2F1B").box([C.red, "#2F8F92"][i % 2], 0.34, 0.1, 0.4, -0.04, y + 0.19, 0, 0, 0, 0, 0.04);
          [[0.3, 0.5], [0.24, -0.2], [-0.28, 0.35], [-0.34, -0.45]].forEach(([x, lean], k) => b.box(coat, 0.1, 0.46, 0.1, x + lean * 0.16, y - 0.33, k % 2 ? 0.1 : -0.1, 0, 0, lean, 0.03));
          if (!riders || i % 3 === 2) return;
          /* A child who holds on to the pole */
          const skin = ["#C68642", "#8D5524", 0, "#F1C27D", "#E0AC69"][i], top = ["#5FA052", "#EDB84A", 0, "#4E8AC9", "#D9604F"][i], ball = K.sphere(10, 7), x = -0.14;
          b.put(ball, top, x, y + 0.42, 0, 0, 0, 0, 0.3, 0.42, 0.32).put(ball, skin, x, y + 0.75, 0, 0, 0, 0, 0.32, 0.31, 0.32).put(ball, ["#2B1B12", "#1B1B1B", 0, "#5D4037", "#1B1B1B"][i], x - 0.03, y + 0.81, 0, 0, 0, 0, 0.34, 0.26, 0.35);
          [-1, 1].forEach((sd) => b.box(top, 0.25, 0.08, 0.08, x + 0.13, y + 0.45, sd * 0.11, sd * 0.4, 0, 0, 0.03).box("#4E6A8A", 0.13, 0.34, 0.11, x + 0.07, y + 0.12, sd * 0.2, 0, 0, 0.3, 0.04));
        });
      }
      return b;
    },
    /* A low wooden deck with a step, so people outside can reach the window. 9.4 wide, 3.4 deep, and its top is at 1.2. Its back edge is at 0. */
    deck(b) {
      for (let i = 0; i < 6; i++) b.box(i % 2 ? "#C99A62" : "#D3A870", 9.4, 0.14, 0.54, 0, 1.13, 0.29 + i * 0.565, 0, 0, 0, 0.04);
      for (let i = 0; i < 2; i++) b.box(i ? "#B98550" : "#C08D57", 9.2, 0.48, 0.12, 0, 0.27 + i * 0.52, 3.3, 0, 0, 0, 0.03);
      [-4.55, 4.55].forEach((x) => b.box("#B98550", 0.12, 1.02, 3.3, x, 0.53, 1.68, 0, 0, 0, 0.03));
      return b.box("#C99A62", 2.6, 0.6, 0.8, 2.6, 0.3, 3.75, 0, 0, 0, 0.05);
    },
    /* A paper bag to go, 0.44 tall */
    paperbag(b) {
      return b.box("#C99A62", 0.36, 0.42, 0.22, 0, 0.21, 0, 0, 0, 0, 0.03).box("#B58448", 0.37, 0.09, 0.1, 0, 0.44, 0, 0, 0.12, 0, 0.02).put(K.sphere(12, 6), "#FFF6DC", 0, 0.21, 0.11, 0, 0, 0, 0.2, 0.2, 0.03).put(K.sphere(10, 6), "#D9604F", 0, 0.21, 0.118, 0, 0, 0, 0.12, 0.12, 0.03);
    },
    /* The food truck from outside, side on, 16 wide and 7.3 tall. The middle of its front side is at 0, 0, and it reaches back.
       o.paint: [light, dark]. o.foods: what is on its counter. My Food Truck adds o.sign (the bright
       sign on the roof), o.grill (a second chimney), and o.party (balloons).
       The string lights glow, so they are a piece of their own: V.stringLights with VAN_LIGHTS. */
    van(b, o) {
      o = o || {};
      const [LITE, DARK] = o.paint || [C.teal, C.tealDark], D = 5;
      b.box(LITE, 12.6, 3.1, D, 0, 2.5, -D / 2, 0, 0, 0, 0.3).box(C.cream, 12.6, 3.0, D, 0, 5.5, -D / 2, 0, 0, 0, 0.35).box(DARK, 12.8, 0.24, D + 0.2, 0, 4.02, -D / 2, 0, 0, 0, 0.08).box(LITE, 12.9, 0.4, D + 0.3, 0, 7.1, -D / 2, 0, 0, 0, 0.14);
      /* The cab on the right, with its windshield and headlight */
      b.box(LITE, 3.2, 2.4, D - 0.3, 7.6, 2.15, -D / 2, 0, 0, 0, 0.45).box(C.cream, 2.1, 2.3, D - 0.3, 7.15, 4.25, -D / 2, 0, 0, 0, 0.35).box("#8FC9D6", 1.25, 1.25, 0.14, 7.2, 4.35, -0.12, 0, 0, 0, 0.08).box("#8FC9D6", 0.14, 1.3, D - 1.3, 8.18, 4.35, -D / 2, 0, 0, 0, 0.08).box(C.steel, 0.4, 0.5, D - 0.2, 9.2, 1.25, -D / 2, 0, 0, 0, 0.12).put(K.sphere(12, 8), "#FFE9A8", 9.1, 2.2, -0.7, 0, 0, 0, 0.5, 0.5, 0.5);
      [-4, 6.4].forEach((x) => b.put(K.turn([[0, 0.3], [0.45, 0.3], [0.5, 0.24], [0.95, 0.26], [1.12, 0.1], [1.12, -0.3], [0, -0.3]], 26), "#3A3F48", x, 1.12, 0.05, 0, PI / 2).put(K.turn([[0, 0.36], [0.44, 0.34], [0.5, 0.26]], 20), C.steel, x, 1.12, 0.08, 0, PI / 2));
      /* The window, its counter, and a striped awning */
      b.box("#4A3B33", 8.4, 2.3, 0.2, -1.2, 5.25, -0.02, 0, 0, 0, 0.08).box(C.wood, 9.2, 0.24, 1.5, -1.2, 4.0, 0.55, 0, 0, 0, 0.08);
      for (let i = 0; i < 10; i++) { const x = -5.7 + (i + 0.5) * 0.9, q = i % 2 ? C.cream : LITE === "#D9604F" ? C.teal : C.red; b.box(q, 0.905, 0.12, 2.6, x, 6.45, 1.05, 0, 0.42, 0, 0.04).put(K.sphere(12, 6), q, x, 5.92, 2.2, 0, 0, 0, 0.9, 0.6, 0.16); }
      const foods = o.foods || ["taco", "taco", "smoothie", "smoothie", "quesadilla", "quesadilla"], at = [-4.9, -3.6, -2.05, -0.75, 0.8, 2.1];
      /* o.crew: the truck of a shift, with room for Nico to stand behind the counter (js/opening.js) */
      if (o.crew) b.box(LITE, 8.7, 1.5, 1.0, -1.2, 3.2, 0.42, 0, 0, 0, 0.12).box(DARK, 8.74, 0.14, 1.04, -1.2, 2.55, 0.42, 0, 0, 0, 0.05);
      foods.forEach((k, i) => k && b.at(at[i], 4.12, 0.75, k === "taco" ? 0.35 : 0, 1.55, () => PIECE[k](b)));
      const pipe = (x) => b.put(K.turn([[0, 1.25], [0.42, 1.2], [0.42, 1.05], [0.24, 1.0], [0.24, 0]], 14), C.steel2, x, 7.2, -3.4);
      pipe(-4.6); if (o.grill) pipe(-3.3);
      /* The bright sign: a big taco on a board with bulbs around it */
      if (o.sign) {
        b.box(C.wood2, 0.2, 1.2, 0.2, 0.2, 7.7, -1.2).box(C.wood2, 0.2, 1.2, 0.2, 3.0, 7.7, -1.2).box(DARK, 4.6, 2.5, 0.3, 1.6, 9.2, -1.2, 0, 0, 0, 0.2).box("#FFE9A8", 4.1, 2.0, 0.16, 1.6, 9.2, -1.05, 0, 0, 0, 0.12);
        b.at(1.6, 8.5, -0.72, 0, 3.4, () => PIECE.taco(b));
        for (let i = 0; i < 9; i++) [7.95, 10.45].forEach((y) => b.put(bit(), "#FFC83D", -0.55 + i * 0.54, y, -1.0, 0, 0, 0, 0.24));
      }
      if (o.party) [["#D9604F", -5.6, 9.2], ["#FFC83D", -6.3, 8.6], ["#8E6FC0", -4.9, 8.7]].forEach(([c, x, y]) => b.put(K.sphere(16, 12), c, x, y, 0.3, 0, 0, 0, 0.95, 1.12, 0.95).put(K.tube([[x, y - 0.5, 0.3], [(x - 5.6) / 2, (y + 6.4) / 2, 0.36], [-5.6, 6.2, 0.4]], 0.025, 5), C.cream));
      return b;
    },
    /* The truck around us: the window's wall and posts, the counter, the order rail, and a wall with shelves at each end.
       The counter stops at x = end, and the open floor from there to the wall is where Nico stands. */
    truck(b, front, back, end, paint) {
      const [LITE, DARK] = paint || [C.teal, C.tealDark];
      const deep = front - back, mid = (front + back) / 2, W = HALF_W + end, cx = (end - HALF_W) / 2;
      b.box(LITE, W, TOP - 0.1, deep, cx, (TOP - 0.1) / 2, mid, 0, 0, 0, 0.05).box("#CBD5D9", W + 0.1, 0.12, deep + 0.14, cx, TOP - 0.06, mid, 0, 0, 0, 0.05);
      for (let i = 0; i < 9; i++) { const x = -4.8 + i * 1.2; if (x < end - 0.1) b.box(DARK, 0.05, TOP - 0.34, 0.03, x, TOP / 2 - 0.05, front + 0.012, 0, 0, 0, 0.01); }
      /* The low wall under the window, behind Nico */
      b.box(C.cream, HALF_W * 2, TOP - 0.08, 0.14, 0, (TOP - 0.08) / 2, back + 0.02, 0, 0, 0, 0.03);
      /* The kitchen floor on our side of the counter */
      b.box("#B98B5C", HALF_W * 2, 0.12, 5, 0, -0.04, front + 2.4, 0, 0, 0, 0.03).box("#B98B5C", HALF_W - end, 0.12, deep, (HALF_W + end) / 2, -0.04, mid, 0, 0, 0, 0.03);
      for (let i = 0; i < 6; i++) b.box("#A97B4D", HALF_W * 2, 0.02, 0.04, 0, 0.025, front + 0.4 + i * 0.5, 0, 0, 0, 0.005);
      for (let i = 0; i < 4; i++) b.box("#A97B4D", HALF_W - end - 0.1, 0.02, 0.04, (HALF_W + end) / 2, 0.025, front - 0.1 - i * 0.5, 0, 0, 0, 0.005);
      /* The shelf where plates are handed over, outside the window */
      b.box(C.wood, HALF_W * 2 - 0.3, 0.1, 0.5, 0, TOP - 0.02, back - 0.24, 0, 0, 0, 0.04);
      [-1, 1].forEach((sd) => {
        const x = sd * HALF_W;
        b.box(C.cream, 0.2, 4.0, deep + 1.6, x, 2.0, mid + 0.5, 0, 0, 0, 0.06).box(LITE, 0.3, 4.1, 0.3, x, 2.05, back - 0.02, 0, 0, 0, 0.07);
        [1.65, 2.4].forEach((y, k) => { b.box(C.wood, 0.5, 0.07, 1.5, x - sd * 0.3, y, mid + 0.35); [-0.45, -0.1, 0.25, 0.6].forEach((z, i) => b.put(K.turn([[0, 0.34], [0.11, 0.34], [0.13, 0.3], [0.13, 0.03], [0.12, 0], [0, 0]], 12), [C.red, "#EDB84A", "#77B84C", C.cream, "#F28C28"][(i + k * 2) % 5], x - sd * 0.32, y + 0.035, mid + 0.35 + z)); });
      });
      b.put(K.tube([[-HALF_W, 3.98, back], [0, 3.98, back], [HALF_W, 3.98, back]], 0.05, 8), C.steel2);
      b.at(-4.65, TOP, back + 0.45, 0.2, 1, () => PIECE.sauces(b));
      /* The wall on the right goes on behind us, with the fridge against it. Both are out of sight while we work, and show when
         the camera comes in and turns around at the start of a shift (js/opening.js). */
      b.box(C.cream, 0.2, 5.6, 10, HALF_W + 0.02, 2.8, back + 5, 0, 0, 0, 0.05);
      b.at(HALF_W - 0.62, 0.02, front + 3.0, -PI / 2, 1, () => { b.box(C.steel, 1.5, 3.1, 1.0, 0, 1.55, 0, 0, 0, 0, 0.09).box("#DDE5E8", 1.36, 1.02, 0.08, 0, 2.48, 0.5, 0, 0, 0, 0.05).box("#DDE5E8", 1.36, 1.72, 0.08, 0, 1.04, 0.5, 0, 0, 0, 0.05); [[2.3, 0.5], [1.4, 0.7]].forEach(([y, h]) => b.box(C.steel2, 0.07, h, 0.08, -0.52, y, 0.58, 0, 0, 0, 0.03)); });
    },
    /* The window is a hole in the truck's side, so it has a painted frame, with wall behind Nico, a shelf, and a few
       tools on hooks. It makes it plain that we are inside the truck (Chris, 2026-12-26). It is a mesh of its own that makes no
       shadow, so the counter stays bright. */
    truckwall(b, back, paint) {
      const [LITE, DARK] = paint || [C.teal, C.tealDark];
      const x0 = WALL, w = HALF_W - x0, wx = (HALF_W + x0) / 2;
      b.box(C.cream, w, 3.8, 0.14, wx, 2.8, back + 0.02, 0, 0, 0, 0.03);
      [x0, -HALF_W + 0.42].forEach((x) => b.box(LITE, 0.26, 4.0, 0.26, x, 2.75, back + 0.03, 0, 0, 0, 0.08));
      b.box(LITE, HALF_W * 2, 0.3, 0.26, 0, 4.83, back, 0, 0, 0, 0.1).box(DARK, HALF_W * 2, 0.06, 0.3, 0, 4.67, back, 0, 0, 0, 0.03);
      b.box(C.wood, w - 0.3, 0.07, 0.42, wx + 0.08, 3.12, back + 0.26, 0, 0, 0, 0.02);
      [[0.36, C.red], [0.68, "#EDB84A"], [1.0, "#77B84C"]].forEach(([dx, c]) => b.put(K.turn([[0, 0.36], [0.1, 0.36], [0.12, 0.32], [0.13, 0.04], [0.11, 0], [0, 0]], 12), c, x0 + dx, 3.155, back + 0.26).put(K.turn([[0, 0.42], [0.1, 0.42], [0.11, 0.35]], 12), C.cream, x0 + dx, 3.155, back + 0.26));
      b.box(C.steel2, w - 0.4, 0.04, 0.05, wx + 0.08, 2.86, back + 0.13, 0, 0, 0, 0.01);
      b.box(C.steel2, 0.05, 0.62, 0.03, x0 + 0.36, 2.52, back + 0.15, 0, 0, 0, 0.01).box(C.steel, 0.19, 0.26, 0.03, x0 + 0.36, 2.12, back + 0.15, 0, 0, 0, 0.015);
      b.box(C.steel2, 0.045, 0.6, 0.03, x0 + 0.74, 2.53, back + 0.15, 0, 0, 0, 0.01).put(K.sphere(10, 7), C.steel, x0 + 0.74, 2.17, back + 0.2, 0, 0, 0, 0.24, 0.2, 0.18);
      return b;
    },
    /* The wall over the window. It is see-through, so the tents, flags, and trees behind it still show (Chris, 2026-12-26) */
    truckpanel: (b, back) => b.box(C.cream, HALF_W * 2, 1.8, 0.14, 0, 5.75, back + 0.02, 0, 0, 0, 0.03)
  };
  const HALF_W = 5.6, TOP = 1.0, WALL = 3.95;      // half the truck's width, how high the counter is, and where the wall behind Nico starts
  /* The jar's outline, from its rim down to the collar, and the fruit in it. Both share the blender's center line. */
  PIECE.JAR = [[0.255, 0.87], [0.178, 0.3], [0, 0.3]]; PIECE.FRUIT = [[0, 0.7], [0.13, 0.68], [0.222, 0.7], [0.165, 0.32], [0, 0.32]];
  V.food = PIECE;
  /* The blender's handle: out from the jar near its rim, around a soft corner, down, and back to the jar */
  const GRIP = (() => { const at = [[0.2, 0.775], [0.29, 0.79], [0.36, 0.775], [0.378, 0.7], [0.366, 0.6], [0.352, 0.51], [0.318, 0.45], [0.25, 0.436], [0.16, 0.44]].map(([x, y]) => new T.Vector3(x, y, 0)); return new T.CatmullRomCurve3(at).getPoints(30).map((q) => [q.x, q.y, 0]); })();

  /* A soft round spot, for steam and for things that glow */
  const spot = (stops) => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([q, a]) => r.addColorStop(q, `rgba(255,255,255,${a})`)); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); };
  /* A glow around each place in pts, [x, y, z, color] */
  V.glow = function (st, pts, size, how) {
    const map = st.keep(spot([[0, 0.9], [0.3, 0.4], [1, 0]])), mats = {};
    pts.forEach(([x, y, z, c]) => { const m = new T.Sprite(mats[c] || (mats[c] = st.keep(new T.SpriteMaterial({ map, color: c, transparent: true, opacity: how || 0.75, depthWrite: false, fog: false })))); m.userData.plain = true; m.position.set(x, y, z); m.scale.setScalar(size); st.add(m); });
  };
  /* String lights: a dark wire that hangs in loops between hooks, with a bulb at the low point of each loop and two beside it.
     The bulbs shine by themselves and make no shadows. o: { from, to: [x, y, z], loops, dip, size } */
  V.stringLights = function (st, o) {
    const at = (q) => { const k = q * o.loops, f = k - Math.floor(k); return [0, 1, 2].map((i) => o.from[i] + (o.to[i] - o.from[i]) * q - (i === 1 ? Math.sin(f * PI) * o.dip : 0)); }, n = o.loops * 8, b = V.Clay(), bulbs = [], w = V.Clay();
    w.put(K.tube(Array.from({ length: n + 1 }, (_, i) => at(i / n)), o.size * 0.09, 5), "#3A3F48");
    for (let i = 0; i < o.loops; i++) [0.2, 0.5, 0.8].forEach((f, k) => { const [x, y, z] = at((i + f) / o.loops), c = ["#FFD257", "#FF9DB4", "#8FE3DC"][(i + k) % 3]; b.put(K.sphere(10, 7), c, x, y - o.size * 0.62, z, 0, 0, 0, o.size, o.size * 1.2, o.size); w.box("#3A3F48", o.size * 0.4, o.size * 0.35, o.size * 0.4, x, y - o.size * 0.08, z); bulbs.push([x, y - o.size * 0.62, z + o.size * 0.3, c]); });
    st.mesh(w, "hard").userData.noCast = true;
    const lit = new T.Mesh(st.keep(b.geo()), st.keep(new T.MeshBasicMaterial({ vertexColors: true, fog: false }))); lit.userData.plain = true; st.add(lit);
    V.glow(st, bulbs, o.size * 3.4, 0.6);
  };
  /* Under the front edge of the awning on the truck outside, and along the top of the window inside */
  V.VAN_LIGHTS = { from: [-5.6, 5.72, 2.3], to: [3.2, 5.72, 2.3], loops: 5, dip: 0.3, size: 0.28 };

  const SMALL = { 3: 0.9, 4: 0.68 };  // the stations' size, so all of them and Nico fit side by side

  /* ---------- The place outside the window ----------
     Each one builds what is behind the customers. line: where the customers stand. K.scene has already set the light. */
  const LIGHT = {
    market: { sky: "#CBE6F2", sun: 1.12, fill: 0.62 },
    ballpark: { sky: "#F6D9B8", sun: 1.02, fill: 0.6, sunColor: "#FFDDB0", near: 19, far: 66 },
    fair: { sky: "#CFE3F4", sun: 1.12, fill: 0.62, sunColor: "#FFF0D2" }
  };
  /* What another time of day changes. The kitchen itself stays bright enough to count things in (Chris, 2026-12-26). */
  const TIMES = {
    early: { sky: "#DCEBF0", sun: 1.12, sunColor: "#FFF3DC" },
    late: { sky: "#F6DDB4", sun: 1.08, fill: 0.56, sunColor: "#FFC27A", from: [-10, 7.5, 6.5] },
    night: { sky: "#6C6291", sun: 0.86, fill: 0.56, sunColor: "#FFE6C8" }
  };
  /* The mowed field at the ballpark: stripes, the dirt of the infield, and white lines. Flat shapes just above the grass. */
  const plate = (b, c, pts, y) => { if (pts.reduce((q, [x, z], i) => { const [x2, z2] = pts[(i + 1) % pts.length]; return q + x * z2 - x2 * z; }, 0) > 0) pts = pts.slice().reverse(); const n = pts.length, g = new T.BufferGeometry(), P = [], I = []; pts.forEach(([x, z]) => P.push(x, y, z)); for (let i = 1; i < n - 1; i++) I.push(0, i, i + 1); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); b.put(g, c); };
  /* The sky for a place where the land would fill the picture: a tall painted sheet at z, with far hills along the bottom
     and a few puffy clouds in front of it. We look down from the truck, so the real edge of the land is above the picture. */
  function skyline(st, z, time) {
    const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = 1024; c.height = 256;
    const sky = g.createLinearGradient(0, 0, 0, 256); ({ early: [[0, "#5FA9E0"], [0.6, "#8CC8EC"], [0.8, "#BFE2F2"], [0.92, "#E6F2EE"]], night: [[0, "#23264F"], [0.5, "#34356A"], [0.7, "#544A82"], [0.82, "#8A6496"], [0.92, "#CF8D93"]] }[time] || [[0, "#5FA3D8"], [0.5, "#7FBCE3"], [0.68, "#A6D2EA"], [0.77, "#D9E6E2"], [0.84, "#FBE3BB"], [0.92, "#F8BE8C"]]).forEach(([q, k]) => sky.addColorStop(q, k)); g.fillStyle = sky; g.fillRect(0, 0, 1024, 256);
    const night = time === "night", r = V.rnd(3);
    if (night) for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,250,225,${0.4 + r() * 0.6})`; g.fillRect(r() * 1024, r() * 190, 1.6, 1.6); }
    (night ? [["#5B4A78", 219, 4, 0.011], ["#3F3862", 225, 3, 0.019]] : time === "early" ? [["#A9C4D6", 219, 4, 0.011], ["#8FAFC0", 225, 3, 0.019]] : [["#D3AEB0", 219, 4, 0.011], ["#AD97AC", 225, 3, 0.019]]).forEach(([k, y, h, q]) => { g.fillStyle = k; g.beginPath(); g.moveTo(0, 256); for (let x = 0; x <= 1024; x += 8) g.lineTo(x, y - Math.sin(x * q) * h - Math.sin(x * q * 2.7 + 1) * h * 0.5); g.lineTo(1024, 256); g.fill(); });
    const map = st.keep(new T.CanvasTexture(c)); map.encoding = T.sRGBEncoding;
    const m = new T.Mesh(st.keep(new T.PlaneGeometry(60, 9)), st.keep(new T.MeshBasicMaterial({ map, fog: false }))); m.position.set(0, 4.4, z); m.userData.plain = true; st.add(m);
    if (night) return;
    const puff = st.keep(K.cloud()), mat = K.cloudMat(st);
    [[-9.6, 3.0, 0.7], [-5.2, 3.7, 0.9], [-0.6, 3.1, 0.6], [3.9, 3.9, 0.95], [8.4, 3.0, 0.75], [12.6, 3.7, 0.9], [-13.6, 3.8, 0.9], [-10.9, 2.35, 0.5], [9.9, 2.4, 0.55], [2.0, 2.75, 0.4]].forEach(([x, y, k]) => { const q = new T.Mesh(puff, mat); q.position.set(x, y, z + 0.8); q.scale.set(k * 1.25, k * 0.7, k * 0.6); q.userData.plain = true; st.add(q); });
  }
  const PLACE = {
    market(st, b, line, time, o) {
      [[-6.4, C.red, 0.12], [0.2, "#2F8F92", 0], [6.8, "#EDB84A", -0.12]].forEach(([x, c, ry]) => b.at(x, 0, line - 6.6, ry, 1.05, () => PIECE.stall(b, c)));
      [[-3.3, -5.7, 0.36], [-2.8, -6.2, 0.28], [3.5, -5.8, 0.34]].forEach(([x, z, k], i) => b.at(x, 0, line + z, i, k, () => K.pumpkin(b)));
      const L = V.life(st, o), FLAGS = [C.red, "#EDB84A", "#2F8F92", C.cream];
      L.rope(b, [-4.85, 2.55, line - 6.0], [-1.3, 2.55, line - 5.8], 0.42, 7, FLAGS); L.rope(b, [1.7, 2.55, line - 5.8], [5.25, 2.55, line - 6.0], 0.42, 7, FLAGS);
      L.pinwheels(b, [[-3.9, line - 5.9, 1], [3.05, line - 6.2, 1], [4.2, line - 5.9, 0.82]]);
      L.birds([[-4.6, line - 4.9], [-3.9, line - 5.15], [1.9, line - 5.0], [2.7, line - 4.85], [3.2, line - 5.2]]);
      L.keeper(2.15, line - 6.4, { size: 0.95, turn: -0.15 });
      L.walkers({ lanes: [line - 3.5, line - 4.35], stops: [[0, -5.4, "look"], [0, 5.6, "look"], [1, -1.0, "look"], [1, 1.2, "look"]], carry: ["bag", "dog"] });
      L.done();
      return { dirt: K.patch(-14, line - 5.2, 14, line + 1.6, 1), rub: [-6.4, 0.2, 6.8].map((x) => [x, line - 6.6, 2.4, 0.8]), wood: line - 11.5 };
    },
    /* We look out from behind home plate, over a low padded wall. The field is drawn close to its real shape, and everything on
       it is smaller than life, so it looks much farther off than it is. The whole park is built around home plate at 0, 0, and then
       made SIZE times as big. The stands are low, so the sky shows over them. wallR: from home plate to the outfield wall. */
    ballpark(st, b, line, time) {
      const LAMPS = [[-9.4, -8.2], [-3.9, -12.4], [3.9, -12.4], [9.4, -8.2]], home = line - 4.45, SIZE = 0.67, hz = 0, S = 2.25, wallR = (a) => 9.5 + 1.0 * Math.cos(a * 2), ray = (a, r) => [Math.sin(a) * r, hz - Math.cos(a) * r], Q = PI / 4;
      const ring = (x, z, rx, rz, n) => Array.from({ length: n || 22 }, (_, i) => { const a = i / (n || 22) * TAU; return [x + Math.cos(a) * rx, z - Math.sin(a) * rz]; });
      const DIRT = "#C98F5E", LAWN = "#86BC60";
      /* The outfield, mowed in stripes that spread out from home plate, and the dirt track in front of the wall */
      plate(b, "#7FB65A", [[-15, line - 3.1], [15, line - 3.1], [15, home - 5], [-15, home - 5]], 0.01);
      b.at(0, 0, home, 0, SIZE, () => {
      for (let i = 0; i < 12; i++) { const a = -Q + i / 12 * Q * 2, a2 = a + Q / 6; plate(b, i % 2 ? "#9ACD72" : "#74AC50", [ray(a, 0.5), ray(a, wallR(a)), ray((a + a2) / 2, wallR((a + a2) / 2)), ray(a2, wallR(a2)), ray(a2, 0.5)], 0.02); }
      for (let i = 0; i < 16; i++) { const a = -Q + i / 16 * Q * 2, a2 = a + Q / 8; plate(b, DIRT, [ray(a, wallR(a) - 0.75), ray(a, wallR(a) + 0.1), ray(a2, wallR(a2) + 0.1), ray(a2, wallR(a2) - 0.75)], 0.032); }
      /* The infield: a round apron of dirt, the grass square, the mound, and the dirt around home plate */
      const base = (i) => [[0, hz], [S * 0.93, hz - S * 0.93], [0, hz - S * 1.86], [-S * 0.93, hz - S * 0.93]][i], arc = [[0, hz + 0.2]]; for (let i = 0; i <= 14; i++) { const a = -0.86 + i / 14 * 1.72; arc.push(ray(a, 3.1 + 1.5 * Math.cos(a * 1.6))); }
      plate(b, DIRT, arc, 0.044); plate(b, LAWN, [[0, hz - 0.55], [S * 0.72, hz - S * 0.93], [0, hz - S * 1.6], [-S * 0.72, hz - S * 0.93]], 0.056);
      plate(b, DIRT, ring(0, hz - 0.05, 0.82, 0.72), 0.066); plate(b, "#D6A172", ring(0, hz - S * 0.9, 0.42, 0.34), 0.068);
      [-1.75, 1.75].forEach((x) => plate(b, DIRT, ring(x, hz + 0.45, 0.28, 0.22, 14), 0.03));
      /* White lines, the batter's boxes, and the bases */
      [-1, 1].forEach((sd) => { const [x, z] = ray(sd * Q, wallR(Q)), w = 0.05; plate(b, "#FFFFFF", [[w, hz], [x + w, z], [x - w, z], [-w, hz]], 0.078);
        [[0.17, 0, 0.03, 0.5], [0.43, 0, 0.03, 0.5], [0.3, 0.25, 0.29, 0.03], [0.3, -0.25, 0.29, 0.03]].forEach(([dx, dz, w2, d]) => b.box("#FFFFFF", w2, 0.01, d, sd * dx, 0.08, hz + dz, 0, 0, 0, 0.002));
        /* The yellow foul pole */
        b.box("#F4C531", 0.1, 2.6, 0.1, x + sd * 0.05, 1.3, z - 0.12, 0, 0, 0, 0.03);
      });
      [1, 2, 3].forEach((i) => b.box("#FFFFFF", 0.22, 0.07, 0.22, base(i)[0], 0.09, base(i)[1], PI / 4, 0, 0, 0.02)); b.box("#FFFFFF", 0.17, 0.05, 0.17, 0, 0.09, hz, PI / 4, 0, 0, 0.01);
      /* Before the game the field is empty. The players: one team in the field, and the other team at bat, with a runner on first */
      const RED = "#D9604F", BLUE = "#3F78B5", put = (x, z, ry, c, o) => { plate(b, "#5F8A48", ring(x + 0.1, z - 0.03, 0.2, 0.11, 10), 0.086); b.at(x, 0.05, z, ry, 0.95, () => PIECE.player(b, c, o)); };
      if (time !== "early") {
      put(0, hz - S * 0.9, 0, RED, { skin: "#8D5524" }); put(-0.32, hz, 1.3, BLUE, { bat: true, skin: "#F1C27D" }); put(0, hz + 0.42, PI, RED, { low: true }); put(0.1, hz + 0.78, PI, "#3A3F48", { skin: "#E8B98A" });
      [[2.5, -S * 1.25], [1.15, -S * 1.85], [-1.3, -S * 1.85], [-2.45, -S * 1.2]].forEach(([x, z], i) => put(x, hz + z, -x * 0.2, RED, { skin: ["#F1C27D", "#5E3A22", "#C68642", "#E8B98A"][i] }));
      [[-4.2, -6.3], [0.4, -7.9], [4.3, -6.4]].forEach(([x, z], i) => put(x, hz + z, -x * 0.1, RED, { skin: ["#C68642", "#F1C27D", "#8D5524"][i] })); put(S * 0.93 - 0.35, hz - S * 0.93 - 0.3, -0.7, BLUE, { skin: "#5E3A22" });
      }
      });
      /* The outfield wall with its yellow line and painted panels, then the stands behind it, all the way around */
      const turns = [[-20, 1.4], [-14, -3.4], ray(-Q - 0.1, wallR(Q) + 0.25)]; for (let i = 0; i <= 7; i++) { const a = -Q + 0.06 + i / 7 * (Q * 2 - 0.12); turns.push(ray(a, wallR(a) + 0.1)); } turns.push(ray(Q + 0.1, wallR(Q) + 0.25), [14, -3.4], [20, 1.4]);
      const far = V.Clay();   // a mesh of its own that makes no shadows, because it is past the sun's shadow picture
      const PAINT = ["#2F6B4F", "#2F6B4F", "#3F78B5", "#2F6B4F", "#D9604F", "#2F6B4F", "#EDB84A", "#2F6B4F", "#2F8F92", "#2F6B4F", "#2F6B4F"];
      far.at(0, 0, home, 0, SIZE, () => {
      for (let i = 0; i < turns.length - 1; i++) {
        const [x, z] = turns[i], [x2, z2] = turns[i + 1], w = Math.hypot(x2 - x, z2 - z), ry = -Math.atan2(z2 - z, x2 - x);
        far.at((x + x2) / 2, 0, (z + z2) / 2, ry, 1, () => {
          far.box("#2F6B4F", w + 0.08, 0.62, 0.16, 0, 0.31, 0, 0, 0, 0, 0.03).box("#F4C531", w + 0.08, 0.07, 0.19, 0, 0.64, 0, 0, 0, 0, 0.02);
          if (w > 1.2) far.box(PAINT[i % PAINT.length], w * 0.62, 0.36, 0.05, 0, 0.32, 0.08, 0, 0, 0, 0.03);
          if (i === 6) far.at(0, 0.42, -0.35, 0, 0.8, () => PIECE.scoreboard(far)); else far.at(0, 0.32, -0.2, 0, 1, () => PIECE.bleachers(far, i + 5, w + 0.5, 4, time === "early" ? 0.16 : undefined));
        });
      }
      LAMPS.forEach(([x, z]) => far.at(x, 0, z, -x * 0.03, 0.5, () => PIECE.lamp(far)));
      });
      st.mesh(far, "hard").userData.noCast = true;
      /* The low padded wall between our path and the field */
      b.box("#2F6B4F", 30, 0.38, 0.2, 0, 0.19, line - 3.0, 0, 0, 0, 0.06).box("#EDB84A", 30, 0.08, 0.26, 0, 0.4, line - 3.0, 0, 0, 0, 0.03);
      skyline(st, home - 9.8, time);
      if (time === "night") V.glow(st, LAMPS.map(([x, z]) => [x * SIZE, 6.2 * 0.5 * SIZE, home + z * SIZE + 0.15, "#FFF3C4"]), 2.3, 0.85);
      return { dirt: K.patch(-14, line - 2.7, 14, line + 1.6, 1), rub: [], wood: home - 8.8, small: 0.32, deep: 0.7 };
    },
    /* Two tents with open doors, the carnival game with its prize wheel, the bell tower, and the carousel */
    fair(st, b, line, time, o) {
      const L = V.life(st, o), FLAGS = [C.red, "#EDB84A", "#2F8F92", C.cream];
      [[-7.0, C.red, -7.3], [7.3, "#2F8F92", -7.3]].forEach(([x, c, z], i) => { b.at(x, 0, line + z, -x * 0.045, 1.12, () => PIECE.tent(b, c)); L.cloth([{ x: x + 0.03, y: 4.7, z: line + z, w: 1.0, h: 0.56, c: i ? C.red : "#EDB84A" }]); });
      L.booth(b, -3.0, line - 7.2, 0.95); L.tower(b, -0.35, line - 6.9, 0.95);
      L.carousel(b, 3.0, line - 7.7, 0.66, true);
      [[0.75, -6.0, 0.4, 1.4], [5.15, -5.9, -0.5, 1.4]].forEach(([x, z, ry, k]) => b.at(x, 0, line + z, ry, k, () => K.bale(b)));
      /* A string of pennants between two poles, with a flag on each pole. The poles stand clear of the tent doors. */
      [[-5.0, C.red], [5.6, "#2F8F92"]].forEach(([x, c], i) => { b.put(K.turn([[0, 3.3], [0.06, 3.3], [0.08, 0]], 8), C.wood2, x, 0, line - 5.4); L.cloth([{ x: x + 0.06, y: 2.6, z: line - 5.4, w: 0.85, h: 0.52, c }]); });
      L.rope(b, [-5.0, 3.25, line - 5.4], [5.6, 3.25, line - 5.4], 0.5, 17, FLAGS);
      L.keeper(-3.95, line - 7.15, { size: 0.92, turn: 0.15 });
      L.walkers({ lanes: [line - 3.5, line - 4.35], stops: [[0, -2.3, "wheel"], [0, 5.9, "look"], [1, -0.35, "tower"], [1, 2.8, "look"]], carry: ["bag", "balloon"] });
      L.done();
      return { dirt: K.patch(-14, line - 5.6, 14, line + 1.6, 1), rub: [[-7.0, line - 7.2, 2.7, 0.8], [7.3, line - 7.2, 2.7, 0.8], [3.0, line - 7.7, 2, 0.8], [-3.0, line - 7.2, 1.9, 0.8], [-0.35, line - 6.9, 0.7, 0.7]], wood: line - 13.5 };
    }
  };
  V.foodLight = LIGHT;

  /* The letters on the name board: the truck's dark color, a little darker still, so they are easy to read in the shade */
  V.signInk = (dark) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(dark.substr(i, 2), 16) * 0.72).toString(16).padStart(2, "0")).join("");
  /* The truck's side under the window outside: its name on a board, with stickers around it (My Food Truck).
     The frame and the letters match the truck's paint, and the board matches its cream top.
     o: { words, blank, stickers, paint: [light, dark] }. blank: the truck has no name yet, so the board asks for one. The middle of the board is at x, y, z. */
  V.vanName = function (st, o, x, y, z) {
    const [, DARK] = o.paint || [C.teal, C.tealDark], INK = V.signInk(DARK), W = 10.4, H = 2.1, k = 100, board = new T.Group(), c = document.createElement("canvas"), g = c.getContext("2d"), map = st.keep(new T.CanvasTexture(c)); c.width = W * k; c.height = H * k; map.anisotropy = 4;
    const DRAW = {
      stars: (r) => { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - PI / 2, q = i % 2 ? r * 0.5 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); },
      hearts: (r) => { g.moveTo(0, r * 0.9); g.bezierCurveTo(-r * 1.7, -r * 0.3, -r * 0.7, -r * 1.35, 0, -r * 0.45); g.bezierCurveTo(r * 0.7, -r * 1.35, r * 1.7, -r * 0.3, 0, r * 0.9); },
      flowers: (r) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - PI / 2; g.moveTo(Math.cos(a) * r * 0.58 + r * 0.42, Math.sin(a) * r * 0.58); g.arc(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.42, 0, TAU); } }
    };
    const paint = () => {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
      let size = 96; const font = () => { g.font = `900 ${size}px Nunito, sans-serif`; return g.measureText(o.words).width; }; while (font() > 640 && size > 40) size -= 2;
      const w = Math.max(440, g.measureText(o.words).width + 76), h = 150, x0 = (c.width - w) / 2, y0 = (c.height - h) / 2;
      /* The board is a real one, so the sun and the shadows fall on it as they do on the truck */
      board.children.slice().forEach((m) => { board.remove(m); m.geometry.dispose(); });
      const b = V.Clay(), bw = w / k, bh = h / k;
      if (!o.blank) b.box(DARK, bw + 0.1, bh + 0.1, 0.16, 0, 0, 0.06, 0, 0, 0, 0.06);
      b.box(C.cream, bw - 0.12, bh - 0.12, 0.16, 0, 0, o.blank ? 0.06 : 0.1, 0, 0, 0, 0.05); board.add(new T.Mesh(st.keep(b.geo()), st.mats.hard));
      if (o.blank) { g.lineWidth = 7; g.strokeStyle = INK; g.setLineDash([26, 16]); g.strokeRect(x0 + 18, y0 + 18, w - 36, h - 36); g.setLineDash([]); }
      g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.words, c.width / 2, c.height / 2 + 5);
      const one = DRAW[o.stickers]; if (o.blank || !one) return;
      const room = (c.width - w) / 2; [[-1, 0.3, -26, 44, "#FFC83D", -0.2], [-1, 0.74, 30, 34, "#F9A9BD", 0.25], [1, 0.3, 28, 44, "#F9A9BD", 0.2], [1, 0.74, -30, 34, "#FFC83D", -0.15]].forEach(([sd, q, dy, r, tint, turn]) => {
        r = Math.min(r, room * 0.3); g.setTransform(1, 0, 0, 1, c.width / 2 + sd * (w / 2 + room * q), c.height / 2 + dy); g.rotate(turn); g.beginPath(); one(r); g.fillStyle = tint; g.lineJoin = "round"; g.lineWidth = 12; g.strokeStyle = "#FFFDF5"; g.stroke(); g.fill();
        if (o.stickers === "flowers") { g.beginPath(); g.arc(0, 0, r * 0.4, 0, TAU); g.fillStyle = "#FFFDF5"; g.fill(); }
      });
    };
    board.position.set(x, y, z); st.add(board);
    const draw = () => { paint(); map.needsUpdate = true; }; draw();
    if (document.fonts && document.fonts.load && !document.fonts.check("900 90px Nunito")) document.fonts.load("900 90px Nunito").then(draw, () => {});
    const m = new T.Mesh(st.keep(new T.PlaneGeometry(W, H)), st.skin(map)); m.position.set(x, y, z + 0.19); m.userData.noCast = true; st.add(m);
    return board;
  };
  V.foodPlaces = PLACE;

  /* One person from the cast, standing at x, z. who: an entry or its ID. o: { size, turn, lean } */
  /* Put something in a person's hand: it follows the hand and stays level. side: "l" or "r". make: a maker from PIECE.
     grip: how high on the thing the fingers hold it. size: its size, for a person of size 1 */
  V.inHand = function (st, k, side, make, grip, size) {
    const m = new T.Mesh(st.keep(make(V.Clay()).geo()), st.mats.hard); m.scale.setScalar(size); m.position.y = -grip * size; m.frustumCulled = false;
    return k.carry(m, "handslot." + side, [0, 0, 0]);
  };
  V.foodPerson = function (st, who, x, z, o) {
    const entry = typeof who === "string" ? (window.CAST || []).find((c) => c.id === who) : who;
    if (!entry || !KIT.kkBuild) return null;
    const k = KIT.kkBuild(T, entry, st.mats.hard, "idle", { fast: true });
    K.tone(st, k); k.scale.setScalar(o.size); k.rotation.x = -(o.lean || 0);
    k.traverse((q) => { q.frustumCulled = false; if (q.geometry) st.keep(q.geometry); if (q.material && q.material !== st.mats.hard) st.keep(q.material); });
    const body = new T.Group(); body.add(k); body.position.set(x, 0, z); body.rotation.y = o.turn || 0; st.add(body); k.play("idle", 0);
    if (k.mood) k.mood("happy");
    return { k, body };
  };

  KIT.truckScene = function (st, o) {
    const calm = st.calm, AT = o.AT, kinds = o.stations || [], shift = PLACE[o.shift] ? o.shift : "market", lit = Object.assign({}, LIGHT[shift], TIMES[o.time]), size = SMALL[Math.max(3, kinds.length)];
    st.view({ pos: [0, 6.3, 11.6], look: [0, 1.32, -0.6], fov: 30, sky: lit.sky });
    K.scene(st, { from: lit.from || [-6.5, 11, 7.5], at: [0, 0.6, -1], box: [-11, 11, -7, 8], sun: lit.sun, fill: lit.fill, sunColor: lit.sunColor, air: lit.sky, near: lit.near || 24, far: lit.far || 70 });
    const spots = AT.map(([x, y]) => st.ground(x, y, TOP)), z0 = spots[0].z, front = z0 + (kinds.length ? 0.95 : 1.8), back = z0 - 0.95, line = back - 1.25, nicoX = st.ground(o.coachX, AT[0][1], TOP).x, end = nicoX - 0.86;
    V.foodWindow = back;   // where the window is, for the camera in js/opening.js

    /* ---------- What never moves ---------- */
    const b = V.Clay();
    PIECE.truck(b, front, back, end, o.paint);
    /* A blender takes the left part of its station, and the tray for the cups takes the right */
    const jars = [];
    kinds.forEach((k, i) => {
      if (k !== "blender") { b.at(spots[i].x, TOP, z0, 0, size, () => PIECE[k](b)); return; }
      const j = { i, x: spots[i].x - 0.62 * size, z: z0 - 0.06, k: 1.2 * size }; jars.push(j);
      b.at(j.x, TOP, j.z, 0, j.k, () => PIECE.blender(b)); b.at(spots[i].x + 0.42 * size, TOP, z0 + 0.05, 0, 1.13 * size, () => PIECE.tray(b));
    });
    st.mesh(PIECE.truckwall(V.Clay(), back, o.paint), "hard").userData.noCast = true;
    const thin = K.mat(st, {}); thin.transparent = true; thin.opacity = 0.5; thin.depthWrite = false;
    const over = new T.Mesh(st.keep(PIECE.truckpanel(V.Clay(), back).geo()), thin); over.userData.plain = true; over.renderOrder = 2; st.add(over);
    const place = PLACE[shift](st, b, line, o.time, { skip: o.look, busy: o.busy });
    st.mesh(b, "hard");
    K.land(st, { dirt: place.dirt, rub: place.rub });
    /* A soft light inside the truck, on our side of the counter, so faces under a cap are not dark (Chris, 2026-12-26) */
    const lamp = new T.PointLight(0xffe7c8, 0.42, 9, 1); lamp.position.set(1.2, 2.3, front + 1.4); st.add(lamp);
    if (o.lights) V.stringLights(st, { from: [-HALF_W + 0.2, 3.98, back + 0.08], to: [HALF_W - 0.2, 3.98, back + 0.08], loops: 6, dip: 0.2, size: 0.15 });
    const leaf = st.mats.soft, r = V.rnd(8), oaks = [], bushes = [], tall = place.small || 1;
    for (let i = 0; i < 13; i++) oaks.push([-19 + i * 3.2 + r(), 0, place.wood - r() * (place.deep || 5), (4 + r() * 1.8) * tall, r() * 6, r()]);
    if (!place.deep) for (let i = 0; i < 12; i++) bushes.push([-13 + i * 2.4 + r(), 0, place.wood + 2.5 - r(), (1.5 + r() * 0.8) * tall, r() * 6, r()]);
    K.many(st, K.oak(3).geo(), leaf, oaks, ["#E6EBCB", "#FFFFF0"]); if (bushes.length) K.many(st, K.bush(4).geo(), leaf, bushes, ["#DCE8C8", "#FFFFFF"]);
    const blank = st.keep(new T.BufferGeometry());
    /* The blender's glass jar, and the fruit that shows in it while it is running */
    const glass = st.keep(new T.MeshLambertMaterial({ color: 0xdff2f6, transparent: true, opacity: 0.42, depthWrite: false }));
    jars.forEach((q) => {
      q.fruit = new T.Mesh(blank, st.mats.hard); q.fruit.position.set(q.x, TOP, q.z); q.fruit.scale.setScalar(q.k); q.fruit.visible = false; st.add(q.fruit);
      const jar = new T.Mesh(st.keep(K.turn(PIECE.JAR, 20)), glass); jar.position.set(q.x, TOP, q.z); jar.scale.setScalar(q.k); jar.userData.plain = true; jar.renderOrder = 3; st.add(jar);
      q.mix = st.mesh(V.Clay().put(K.turn(PIECE.FRUIT, 18), "#F07F9C"), "hard"); q.mix.position.copy(jar.position); q.mix.scale.setScalar(q.k); q.mix.visible = false;
    });

    /* ---------- Food on the stations ----------
       Each station can hold 5 of its food. The same meshes are used all through the rush. */
    /* How high the food sits: the top of the grill is at 0.3, the stone at 0.225, and the pan at 0.25. A folded taco has a round
       bottom that sits a little into the pan, so a flat tortilla there needs FLAT more, or a small one sinks out of sight. */
    const FLAT = 0.017, UP = { quesadilla: 0.302, burger: 0.302, pizza: 0.225, taco: 0.235, smoothie: 0.055 };
    /* Each piece has its own space: 1 or 2 are big, and 3 or more get smaller, with a gap between them (Chris, 2026-12-26) */
    const BIG = { quesadilla: [1.12, 1.12, 0.86, 0.76, 0.76], burger: [1.12, 1.12, 0.92, 0.8, 0.78], pizza: [1.1, 1.1, 0.82, 0.68, 0.68], taco: [1.22, 1.22, 1.1, 0.94, 0.84], smoothie: [1, 1, 1, 1, 0.86] }, sizeOf = (food, n) => BIG[food][Math.min(5, n) - 1];
    const onPlate = (n, k) => n < 3 ? [(k - (n - 1) / 2) * 0.86, -0.02] : n < 4 ? [(k - 1) * 0.6, -0.02] : n < 5 ? [(k % 2 - 0.5) * 0.9, k < 2 ? -0.27 : 0.2] : k < 3 ? [(k - 1) * 0.58, -0.27] : [(k - 3.5) * 0.66, 0.2];
    const SEAT = {
      quesadilla: onPlate, burger: onPlate,
      /* Under the arch while it bakes, and out on the front of the stone when it is ready */
      pizza: (n, k, cooking) => { const [x, z] = onPlate(n, k); return [x * (cooking ? 0.86 : 1), cooking ? z * 0.62 - 0.17 : z * (n > 3 ? 0.9 : 1) + 0.2]; },
      taco: (n, k) => [(k - (n - 1) / 2) * [0, 0.42, 0.42, 0.36, 0.3, 0.245][Math.min(5, n)], 0],
      smoothie: (n, k) => [0.42 + (n < 4 ? (k - (n - 1) / 2) * 0.38 : (k % 2 - 0.5) * 0.44), n < 4 ? 0.06 : k < 2 ? -0.1 : 0.22]
    };
    const inPan = (n, k) => n < 4 ? [(k - (n - 1) / 2) * (n < 3 ? 0.62 : 0.46), 0] : [(k % 2 - 0.5) * 0.52 + (n > 4 && k > 3 ? 0.26 : 0), k < 2 ? -0.19 : 0.17];
    /* One shape for each look: just put on, partly cooked, and ready */
    const LOOKS = [0, 0.45, 1], geos = {};
    const geo = (food, look) => { const g = geos[food] || (geos[food] = food === "smoothie" ? [st.keep(PIECE[food](V.Clay()).geo())] : LOOKS.map((q) => st.keep(PIECE[food](V.Clay(), q).geo()))); return g[Math.min(look, g.length - 1)]; };
    /* An order being measured: flat tortillas with the scoops on them so far, filled one after another. A scoop past
       the last one goes on top of it, so too many looks like too many. */
    const laid = (o, k) => {
      const q = o.lay, n = k === o.n - 1 ? Math.max(0, q.n - k * q.a) : Math.max(0, Math.min(q.a, q.n - k * q.a)), key = [o.food, n, q.a, q.b].join();
      return geos[key] || (geos[key] = st.keep(PIECE.tortilla(V.Clay(), { n, of: q.a, b: q.b, beans: o.food === "taco" }).geo()));
    };
    /* Fruit in the blender's jar: 8 pieces for each cup, up from the bottom */
    const fruit = (q) => { const n = Math.min(44, Math.round(q.n * 8 / q.b)), key = "fruit" + n, r = V.rnd(4); if (!n) return blank; if (geos[key]) return geos[key]; const b = V.Clay(); for (let i = 0; i < n; i++) { const y = 0.36 + Math.floor(i / 8) * 0.085, a = i * 2.4, w = (i % 8 ? 0.12 : 0) * (0.8 + y * 0.35); b.put(bit(), ["#E8637F", "#F7A8B8", "#5B6BC0"][i % 3], Math.cos(a) * w, y + r() * 0.02, Math.sin(a) * w, r() * 6, 0, 0, 0.1, 0.09, 0.1); } return (geos[key] = st.keep(b.geo())); };
    const lookOf = (o) => geo(o.food, !o.cooking ? 2 : o.done > 0 ? 1 : 0);
    const sets = kinds.map((_, i) => { const g = new T.Group(); g.position.set(spots[i].x, TOP, z0); g.scale.setScalar(size); for (let k = 0; k < 5; k++) { const m = new T.Mesh(blank, st.mats.hard); m.visible = false; g.add(m); } st.add(g); return { g, now: null, lift: 0, hop: 0, up: 0 }; });
    /* A plate that carries the food across to the customer */
    const plates = [];
    /* Puffs of steam over food that is cooking or ready */
    const puffT = st.keep(spot([[0, 1], [0.45, 0.55], [1, 0]])), steam = [];
    kinds.forEach((kind, i) => { for (let k = 0; k < 4; k++) { const m = new T.Sprite(st.keep(new T.SpriteMaterial({ map: puffT, transparent: true, opacity: 0, depthWrite: false }))), jar = kind === "blender"; m.userData.plain = true; m.visible = false; m.renderOrder = 4; st.add(m); steam.push({ m, i, k, x: spots[i].x + (jar ? -0.62 : (k - 1.5) * 0.35) * size, y: TOP + (jar ? 1.1 : 0.55) * size }); } });

    /* ---------- People ---------- */
    const SPEED = { idle: 8, walk: 21, wave: 14, cheer: 16 }, all = [];
    function person(who, x, z, o) {
      const made = V.foodPerson(st, who, x, z, o); if (!made) return null;
      const { k, body } = made;
      const p = { k, body, clip: "idle", t: Math.random() * 3, shown: -1, to: null, then: [], face: o.turn || 0, wave: 0, cheer: 0, late: o.late || 0 };
      all.push(p);
      return p;
    }
    const drop = (p) => { if (!p) return; st.root.remove(p.body); const i = all.indexOf(p); if (i >= 0) all.splice(i, 1); p.k.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); };
    function move(p, dt) {
      if (p.late > 0) { p.late -= dt; return; }
      if (p.bag && p.cheer <= 0) p.bag.visible = true;
      let want = p.cheer > 0 ? "cheer" : p.wave > 0 ? "wave" : "idle";
      p.cheer -= dt; p.wave -= dt;
      if (p.to && p.cheer <= 0) {
        const dx = p.to[0] - p.body.position.x, dz = p.to[1] - p.body.position.z, d = Math.hypot(dx, dz);
        if (d < 0.05) { p.to = p.then.shift() || null; if (!p.to) { if (p.gone) return drop(p); if (!p.shy) p.wave = 1.3; } else want = "walk"; }
        else { const go = Math.min(d, dt * 5.4); p.body.position.x += dx / d * go; p.body.position.z += dz / d * go; p.body.rotation.y = Math.atan2(dx, dz); want = "walk"; }
      }
      if (!p.to) { const turn = p.face - p.body.rotation.y; p.body.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 9); }
      if (want !== p.clip) { p.clip = want; p.t = 0; p.shown = -1; }
      p.t += dt;
      const n = KIT.kkClip(p.clip).n, by = p.clip === "idle" ? 1 : 0.5, f = Math.floor(((p.t * SPEED[p.clip]) % n) / by) * by;
      if (f !== p.shown) { p.shown = f; p.k.play(p.clip, f); }
    }
    const BACK = line - 1.25, WAIT = line - 2.3;      // where people walk behind the line, and where the next ones wait
    const FRONT = -0.42, nico = person(o.cook || "OU-COACH", nicoX, z0 + 0.1, { size: 1.05, turn: FRONT, lean: 0.12 });
    let guests = [], waiting = [], looking = 0;
    /* Nico turns to a station whose food just got ready, waves, and then turns back to the student */
    function look(i) { if (!nico || calm) return; nico.face = -1.0 - (nicoX - spots[i].x) * 0.045; nico.wave = 1.2; looking = 2.4; }

    /* ---------- The tip jar: a plain glass jar at the end of the counter, with a coin for each coin earned until it is full ---------- */
    const COINS = 40, coins = { n: 0, drop: [], mesh: null };
    if (o.jar) {
      const p = st.ground(kinds.length > 3 ? 636 : 638, kinds.length > 3 ? 376 : 380, TOP), g = new T.Group(), r = V.rnd(9);
      g.position.set(p.x, TOP, p.z); g.scale.setScalar(kinds.length > 3 ? 0.85 : 1); st.add(g);
      const one = st.keep(V.Clay().put(K.turn([[0, 0.034], [0.066, 0.034], [0.074, 0.024], [0.074, 0.008], [0.066, 0], [0, 0]], 14), "#FFC83D").geo());
      coins.mesh = new T.InstancedMesh(one, st.mats.hard, COINS); coins.mesh.count = 0; coins.mesh.frustumCulled = false; g.add(coins.mesh);
      coins.at = Array.from({ length: COINS }, (_, i) => { const a = i * 2.2 + r(), d = i % 4 ? 0.105 : 0.02; return [Math.cos(a) * d, 0.02 + Math.floor(i / 4) * 0.046, Math.sin(a) * d, (r() - 0.5) * 0.5, (r() - 0.5) * 0.5]; });
      const jar = new T.Mesh(st.keep(K.turn([[0.15, 0.6], [0.15, 0.54], [0.2, 0.47], [0.21, 0.4], [0.21, 0.04], [0.19, 0], [0, 0]], 22)), glass); jar.userData.plain = true; jar.renderOrder = 3;
      const lip = new T.Mesh(st.keep(V.Clay().put(K.turn([[0.14, 0.62], [0.168, 0.62], [0.168, 0.58], [0.145, 0.58]], 22), "#FFFFFF").put(K.sphere(14, 8), "#FFFDF4", 0, 0.24, 0.2, 0, 0, 0, 0.24, 0.17, 0.03).put(bit(), C.red, -0.026, 0.255, 0.217, 0, 0, 0.6, 0.075, 0.06, 0.02).put(bit(), C.red, 0.026, 0.255, 0.217, 0, 0, -0.6, 0.075, 0.06, 0.02).put(bit(), C.red, 0, 0.228, 0.217, 0, 0, 0.785, 0.062, 0.062, 0.02).geo()), st.mats.hard); lip.userData.plain = true; g.add(jar, lip);
    }
    const dummy = new T.Object3D();
    function setCoins() { for (let i = 0; i < coins.n; i++) { const [x, y, z, a, c] = coins.at[i], d = coins.drop[i] || 0; dummy.position.set(x * (1 - Math.min(1, d) * 0.6), y + d * d * 1.1, z * (1 - Math.min(1, d) * 0.6)); dummy.rotation.set(a + d * 5, 0, c); dummy.updateMatrix(); coins.mesh.setMatrixAt(i, dummy.matrix); } coins.mesh.count = coins.n; coins.mesh.instanceMatrix.needsUpdate = true; }

    /* ---------- Things on a clear counter (prep and close-up) ----------
       items(list) makes each one, or keeps it when nothing about it changed. One that changed gives a little hop. */
    const things = [], cupGlass = st.keep(K.turn([[0.226, 0.63], [0.152, 0], [0, 0]], 24)), rim = st.keep(V.Clay().put(K.turn([[0.21, 0.645], [0.236, 0.645], [0.236, 0.61], [0.216, 0.61]], 24), "#FFFFFF").geo());
    const clear = st.keep(new T.MeshLambertMaterial({ color: 0xbfe0ea, transparent: true, opacity: 0.42, depthWrite: false }));
    function items(list) {
      list.forEach((q, i) => {
        const was = things[i], key = JSON.stringify(Object.assign({}, q, { x: 0, y: 0 })), p = st.ground(q.x, q.y, TOP);
        if (was && was.key === key) { was.to = [p.x, p.z]; if (calm) was.g.position.set(p.x, TOP, p.z); return; }
        const g = new T.Group(), made = PIECE[q.k](V.Clay(), q).geo(), m = new T.Mesh(made, st.mats.hard);
        g.add(m); const own = [made];
        if (q.k === "cupfill" && !q.shut) { const c = new T.Mesh(cupGlass, clear); c.userData.plain = true; c.renderOrder = 3; const r = new T.Mesh(rim, st.mats.hard); r.userData.plain = true; g.add(c, r); }
        g.scale.setScalar(q.s || 1);
        const from = was ? was.g.position : null;
        g.position.set(from ? from.x : p.x, TOP, from ? from.z : p.z); if (calm) g.position.set(p.x, TOP, p.z);
        st.add(g);
        if (was) { st.root.remove(was.g); was.own.forEach((x) => x.dispose()); }
        things[i] = { key, g, own, to: [p.x, p.z], hop: was || q.drop ? 1 : 0, high: q.drop && !was ? 1.1 : 0.22 };
      });
      while (things.length > list.length) { const q = things.pop(); st.root.remove(q.g); q.own.forEach((x) => x.dispose()); }
    }
    KIT.onLeave(() => things.splice(0).forEach((q) => q.own.forEach((x) => x.dispose())));

    /* ---------- Every frame ---------- */
    st.tick((dt, now) => {
      if (calm) return;
      if (looking > 0 && (looking -= dt) <= 0) nico.face = FRONT;
      all.slice().forEach((p) => move(p, dt));
      sets.forEach((q) => {
        const o = q.now; if (!o) return;
        q.lift += ((o.held ? 0.55 : 0) - q.lift) * Math.min(1, dt * 12); q.hop = Math.max(0, q.hop - dt * 2.6);
        q.g.position.y = TOP + q.up + q.lift + Math.sin(q.hop * PI) * 0.22 + (o.held ? Math.sin(now * 5) * 0.03 : 0);
        q.g.children.forEach((m) => { if (m.userData.hop > 0) { m.userData.hop = Math.max(0, m.userData.hop - dt * 4.5); m.position.y = m.userData.y + Math.sin(m.userData.hop * PI) * 0.14; } });
      });
      if (coins.drop.some((d) => d > 0)) { coins.drop = coins.drop.map((d) => Math.max(0, d - dt * 1.8)); setCoins(); }
      things.forEach((q) => {
        const p = q.g.position, e = Math.min(1, dt * 9);
        p.x += (q.to[0] - p.x) * e; p.z += (q.to[1] - p.z) * e;
        q.hop = Math.max(0, q.hop - dt * 3); p.y = TOP + (q.high > 1 ? q.hop * q.hop * q.high : Math.sin(q.hop * PI) * q.high);
      });
      jars.forEach((q) => { if (q.mix.visible) { q.mix.rotation.y = now * 14; q.mix.position.x = q.x + Math.sin(now * 60) * 0.008; } });
      steam.forEach((q) => { const o = sets[q.i].now, on = o && !o.held && !o.lay; q.m.visible = !!on; if (!on) return; const a = (now * (o.cooking ? 0.75 : 0.45) + q.k * 0.25) % 1; q.m.position.set(q.x + Math.sin(a * 6 + q.k) * 0.06, q.y + a * 0.75, z0 - 0.05); q.m.scale.setScalar(0.3 + a * 0.5); q.m.material.opacity = Math.sin(a * PI) * (o.cooking ? 0.6 : 0.4); });
      for (let i = plates.length - 1; i >= 0; i--) {
        const p = plates[i]; p.a = Math.min(1, p.a + dt * 2.4);
        const e = p.a * p.a * (3 - 2 * p.a); p.g.position.lerpVectors(p.from, p.to, e); p.g.position.y += Math.sin(e * PI) * 0.7;
        if (p.a === 1 && (p.wait -= dt) < 0) { st.root.remove(p.g); plates.splice(i, 1); }
      }
    });

    /* Where to stand so that a person shows at x on the picture */
    const SIZE_P = 1.2;
    const spotX = (x, z) => { const a = st.project(0, 1.7, z || line)[0], c = st.project(1, 1.7, z || line)[0]; return (x - a) / (c - a); }, QUEUE = [214, 420, 628].map((x) => spotX(x, WAIT));

    return {
      items, calm,
      people(who, xs, still) {
        const set = calm || still;
        guests.forEach((p) => p && all.includes(p) && drop(p));
        guests = who.map((n, i) => {
          const x = spotX(xs[i]), p = person(HOLD[n], set ? x : x + 9 + i * 1.1, line, { size: SIZE_P, turn: set ? 0 : -PI / 2, lean: 0.16, late: set ? 0 : i * 0.12 });
          if (p && !set) { p.to = [x, line]; }
          if (p) p.face = -x * 0.05;
          return p;
        });
      },
      gone(i) { drop(guests[i]); guests[i] = null; },
      queue(who, still) {
        waiting.forEach(drop);
        waiting = who.map((n, i) => { const p = person(HOLD[n], calm || still ? QUEUE[i] : QUEUE[i] + 9 + i * 1.1, WAIT, { size: SIZE_P, turn: calm || still ? 0 : -PI / 2, lean: 0.1, late: calm || still ? 0 : 0.3 + i * 0.12 }); if (p) { p.shy = true; if (!calm && !still) p.to = [QUEUE[i], WAIT]; } return p; });
      },
      arrive(i, n, x, who) {
        const at = spotX(x), last = who.length - 1;
        if (calm) { drop(guests[i]); guests[i] = person(HOLD[n], at, line, { size: SIZE_P, lean: 0.16 }); this.queue(who, true); return; }
        const p = waiting.shift();
        if (p) { p.shy = false; p.face = -at * 0.05; p.late = 0; p.then = [[at, BACK], [at, line]]; p.to = p.then.shift(); }
        guests[i] = p;
        waiting.forEach((q, k) => { if (q) { q.to = [QUEUE[k], WAIT]; q.late = 0.2 + k * 0.15; } });
        const next = person(HOLD[who[last]], QUEUE[last] + 8, WAIT, { size: SIZE_P, turn: -PI / 2, lean: 0.1, late: 0.5 });
        if (next) { next.shy = true; next.to = [QUEUE[last], WAIT]; }
        waiting.push(next);
      },
      jar(n) {
        if (!coins.mesh) return;
        const was = coins.n; coins.n = Math.min(COINS, n);
        for (let i = was; i < coins.n; i++) coins.drop[i] = calm ? 0 : 1 + (i - was) * 0.16;
        coins.drop.length = coins.n; setCoins();
      },
      stations(list) {
        list.forEach((o, i) => {
          const q = sets[i], was = q.now;
          q.now = o;
          if (o && o.lay) q.hop = 0;
          else if (o && (!was || was.cooking !== o.cooking)) q.hop = 1;
          else if (o && was && o.cooking) q.hop = 0.6;
          if (o && was && was.cooking && !o.cooking) look(i);
          if (!o) q.lift = 0; else q.up = UP[o.food] * size;
          q.g.children.forEach((m, k) => {
            m.visible = !!o && k < o.n && !(kinds[i] === "blender" && (o.cooking || o.lay));
            if (!m.visible) return;
            const g = o.lay ? laid(o, k) : lookOf(o), flat = o.lay && o.food === "taco", [x, z] = flat ? inPan(o.n, k) : SEAT[o.food](o.n, k, o.cooking);
            m.userData.hop = o.lay && was && was.lay && m.geometry !== g && !calm ? 1 : 0;
            m.geometry = g; m.userData.y = flat ? FLAT : 0; m.position.set(x, m.userData.y, z); m.rotation.y = o.food === "taco" && !flat ? 1.25 : 0; m.scale.setScalar(flat ? [0.8, 0.66, 0.5, 0.45, 0.4][Math.min(5, o.n) - 1] : sizeOf(o.food, o.n) * (o.lay ? 0.66 : 1));
          });
          if (calm) q.g.position.y = TOP + q.up + (o && o.held ? 0.55 : 0);
        });
        jars.forEach((q) => { const o = list[q.i]; q.mix.visible = !!(o && o.cooking); q.fruit.visible = !!(o && o.lay); if (q.fruit.visible) q.fruit.geometry = fruit(o.lay); });
      },
      serve(ats, i) {
        const p = guests[i];
        if (!p) return;
        if (calm) { drop(p); guests[i] = null; return; }
        ats.forEach((station, j) => {
          const q = sets[station], n = q.now ? q.now.n : 0, g = new T.Group();
          for (let k = 0; k < n; k++) { const m = new T.Mesh(q.g.children[k].geometry, st.mats.hard); m.position.copy(q.g.children[k].position); m.rotation.copy(q.g.children[k].rotation); m.scale.copy(q.g.children[k].scale); g.add(m); }
          g.position.copy(q.g.position); g.scale.copy(q.g.scale); st.add(g);
          plates.push({ g, a: 0, wait: 0.6, from: g.position.clone(), to: new T.Vector3(p.body.position.x + (j - (ats.length - 1) / 2) * 1.1, TOP + 0.08, back - 0.2) });
        });
        /* The food goes into a paper bag, and the customer steps back and walks off behind the others */
        p.bag = V.inHand(st, p.k, "l", PIECE.paperbag, 0.44, 1.15); p.bag.visible = false;
        const x = p.body.position.x;
        p.cheer = 1.0; p.wave = 0; p.gone = true; p.then = [[x - 0.5, BACK], [Math.min(x, 0) - 9, BACK]]; p.to = p.then.shift();
      },
      cheer() { if (nico && !calm) nico.cheer = 2.2; }
    };
  };
})();
