/* The little career town behind the game chooser (since 2026-12-24): a farm, a building site, a signal tower, a clinic,
   a food truck, and the street that joins them. Choosing a game on the phone makes the town glide to that game's place.
   It is pictures, not live 3D, so the first screen stays light. The street is six wide pictures, and each person, car,
   and bird is a small picture on top (hub/town-pics.js, made by tools/town-pics.js). Only transform and opacity change,
   which the browser moves without drawing the page again.
   Places are in the town's own units: x along the street, y up, z toward the viewer. */
(function () {
  const TOWN = KIT.town; if (!TOWN) return;
  const { h } = KIT, PX = TOWN.px, SIN = Math.sin(TOWN.tilt) * PX, COS = Math.cos(TOWN.tilt) * PX, LONG = TOWN.tile * TOWN.tiles;
  const CURB = 104;   /* how far the near sidewalk's edge is below the front of the buildings */
  const at = (x, y, z) => [(x - TOWN.x0) * PX, TOWN.up + z * SIN - y * COS];
  const rand = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
  let box, world, far, crowd = {}, timer, place = "bic", view, still;

  /* One small picture, standing on its spot. frame(i) shows one picture of its strip. */
  function piece(name, [x, y], order) {
    const p = TOWN.sprites[name], [l, t, r, b] = p.box, n = p.n, img = h("img", { src: p.src, alt: "", style: `width:${n * 100}%` });
    const el = h("div", { class: "town-s", style: `left:${x + l}px;top:${y + t}px;width:${r - l}px;height:${b - t}px;transform-origin:${-l}px ${-t}px;z-index:${order || 1}` }, img);
    const slide = (i) => `translateX(${-i / n * 100}%)`;
    el.frame = (i) => { img.style.transform = slide(i); return el; };
    el.strip = (from, count, ms, times) => img.animate({ transform: [slide(from), slide(from + count)] }, { duration: ms, iterations: times, easing: `steps(${count})` });
    world.append(el); return el;
  }
  const move = (el, frames, ms, o) => still ? null : el.animate(frames, Object.assign({ duration: ms, iterations: Infinity, easing: "linear" }, o));
  /* Goes the whole street, over and over. part: how far along it starts, from 0 to 1. */
  function travel(el, speed, left, part) {
    const x = parseFloat(el.style.left), ends = [`translateX(${-200 - x}px)`, `translateX(${LONG + 200 - x}px)`], ms = LONG / speed * 1000;
    if (still) el.style.transform = `translateX(${(left ? 1 - part : part) * LONG - x}px)`;
    else move(el, { transform: left ? ends.reverse() : ends }, ms, { delay: -part * ms });
    return el;
  }

  function build() {
    still = KIT.reducedMotion(); clearTimeout(timer); if (box) box.remove(); crowd = {};
    world = h("div", { class: "town-world", style: `width:${LONG}px;height:${TOWN.up + TOWN.down}px` });
    const S = TOWN.sprites, wide = S.sierra.box;
    far = h("div", { class: "town-far" }, h("img", { src: S.sierra.src, alt: "", width: wide[2] - wide[0], height: wide[3] - wide[1] }));
    const clouds = [["cloud0", 6, 0.1], ["cloud1", 17, 0.38], ["cloud0", 24, 0.62], ["cloud1", 5, 0.84]].map(([name, top, part], i) => {
      const b = S[name].box, el = h("img", { class: "town-cloud", src: S[name].src, alt: "", style: `top:${top}%;width:${(b[2] - b[0]) * 1.1}px;left:${part * 100}%` });
      if (!still) { el.style.left = "0"; el.animate({ transform: ["translateX(-260px)", "translateX(100vw)"] }, { duration: 150000 + i * 9000, delay: -part * 150000, iterations: Infinity }); }
      return el;
    });
    box = h("div", { class: "town", "aria-hidden": "true" }, h("div", { class: "town-sun" }), clouds, far, world);
    const tiles = TOWN.pics.map((src, i) => h("img", { class: "town-tile", src, alt: "", style: `left:${i * TOWN.tile}px`, width: TOWN.tile + 1, height: TOWN.up + TOWN.down }));
    world.append(...tiles);

    /* The parts of buildings that move */
    const spot = TOWN.spot;
    const sails = piece("sails", at(...spot.sails)); sails.style.transform = `scaleY(${Math.cos(TOWN.tilt)})`; move(sails.firstChild, { transform: ["rotate(0)", "rotate(360deg)"] }, 26000);
    const load = piece("load", at(...spot.jib.from)), reach = (spot.jib.to[0] - spot.jib.from[0]) * PX;
    move(load, { transform: ["none", "none", `translateX(${reach}px)`, `translateX(${reach}px)`], offset: [0, 0.15, 0.85, 1] }, 11000, { direction: "alternate", easing: "ease-in-out" });
    if (!still) {
      [0, 1, 2].forEach((i) => move(piece("puff", at(...spot.smoke)), { transform: ["translate(0,6px) scale(.35)", "translate(16px,-34px) scale(1)", "translate(40px,-74px) scale(1.5)"], opacity: [0, 0.85, 0] }, 5400, { delay: -i * 1800 }));
      [0, 1].forEach((i) => { const [x, y] = at(...spot.tower), el = h("div", { class: "town-ring", style: `left:${x}px;top:${y}px` }); world.append(el); move(el, { transform: ["scale(.15)", "scale(1)"], opacity: [0.9, 0] }, 3200, { delay: -i * 1600, easing: "ease-out" }); });
    }

    /* The people of each game stand at its place and wave when the town arrives */
    TOWN.cast.forEach((c) => { const el = piece(c.id, at(c.x, 0, c.z), 20 + Math.round(c.z * 4)); (crowd[c.g] = crowd[c.g] || []).push(el); });
    /* Neighbors and delivery bots on the sidewalk, each way on its own side */
    TOWN.walkers.forEach((w, i) => [0, 0.5].forEach((half) => { const el = travel(piece(w.id, at(0, 0, w.left ? 3.1 : 4.5), w.left ? 34 : 38), 30, w.left, (half + (i * 0.27 + 0.02)) % 1); if (!still) el.strip(0, TOWN.stride, w.id.includes("WHEEL") ? 1500 : 1050, Infinity); }));
    [0.2, 0.72].forEach((part) => travel(piece("bot", at(0, 0, 4.5), 38), 30, false, part));
    /* Traffic keeps to the right, and everything in one lane goes at one speed, so nothing bumps */
    ["truck", "car1", "tractor", "car0"].forEach((name, i) => travel(piece(name, at(0, 0, 7.4), 50), 62, true, (0.04 + i * 0.25) % 1).frame(1));
    ["bus", "car2", "car1", "car0"].forEach((name, i) => travel(piece(name, at(0, 0, 11.2), 60), 70, false, (0.05 + i * 0.25) % 1));
    /* In the air */
    const drone = piece("drone", at(88, 13, 0), 70); move(drone, { transform: ["translate(0,0)", "translate(150px,-34px)", "translate(330px,-8px)", "translate(180px,-46px)", "translate(0,0)"] }, 24000, { easing: "ease-in-out" });
    if (!still) [[12.6, 0.1], [13.4, 0.105], [14.8, 0.45], [13.9, 0.456], [12.9, 0.8]].forEach(([y, part], i) => travel(piece("bird", at(0, y, 0), 72), 85, i % 5 > 2, part).strip(0, 4, 520 + i * 30, Infinity));

    document.body.prepend(box);
    aim(false); if (!still) chat();
    Promise.all(tiles.map((i) => i.decode().catch(() => {}))).then(() => box.classList.add("on"));
  }

  const wave = (el, times) => { if (!still && el) el.strip(1, TOWN.wave, 1000, times || 2); };
  /* Now and then, someone at this place waves */
  const chat = () => { timer = setTimeout(() => { if (!document.hidden && !document.querySelector(".modal")) wave(pick(crowd[place])); chat(); }, rand(3500, 6500)); };

  /* Put the place in the open part of the page: its street runs along the bottom of that opening */
  function aim(glide) {
    const pic = document.querySelector(".gp-pic"), W = window.innerWidth, H = window.innerHeight;
    if (pic) { const r = pic.getBoundingClientRect(), y = window.scrollY; view = { x: r.left + r.width / 2, bottom: r.bottom + y, w: r.width, h: r.height }; }
    const v = view || { x: W * 0.64, bottom: H * 0.6, w: W * 0.62, h: H * 0.35 };
    const s = Math.min(1.6, Math.max(v.w / 1000, v.h / 400, (H - v.bottom) / (TOWN.down - CURB), W / LONG)), mid = at(TOWN.place[place], 0, 0)[0];
    const x = Math.min(0, Math.max(W - LONG * s, v.x - mid * s)), y = v.bottom - (TOWN.up + CURB) * s;
    [world, far].forEach((el) => { el.style.transitionDuration = glide && !still ? "" : "0s"; });
    world.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(4)})`;
    far.style.transform = `translate(${(x * 0.15).toFixed(1)}px,${(y + (TOWN.up - 405) * s).toFixed(1)}px) scale(${(s * 0.95).toFixed(4)})`;
  }

  /* The chooser calls this each time it draws a page. Badges and Passport keep the town where it was. */
  TOWN.go = (id) => {
    const moved = TOWN.place[id] !== undefined && id !== place; if (moved) place = id;
    aim(moved); if (moved) crowd[place].forEach((el, i) => setTimeout(() => wave(el), 700 + i * 160));
  };
  TOWN.start = (id) => { if (TOWN.place[id] !== undefined) place = id; build(); setTimeout(() => crowd[place].forEach((el, i) => setTimeout(() => wave(el), i * 160)), 600); };
  window.addEventListener("resize", () => aim(false));
  if (window.matchMedia) matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", build);
})();
