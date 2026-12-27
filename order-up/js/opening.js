/* The opening of a shift: the food truck pulls up and parks, and then we go in through its window and turn around to our
   place behind the counter. It shows a new player that the kitchen is inside the truck, without a word (Chris, 2026-12-26).

   KIT.ouOpening(sh, shift, then) plays it on the round's own 3D stage and calls then() to build round 1.
   - It takes about 5 seconds, and only at the start of a shift. It never plays between rounds or groups.
   - A click on the picture, the Skip button, or a key press ends it right away.
   - With reduce motion on it is one still picture of the parked truck for 2.5 seconds, and then the kitchen.
   - Without 3D, and when demo mode starts on round 2 or 3, there is no opening.
   The truck and the place behind it are the ones from My Food Truck (V.foodYard in js/truck-yard.js). */
(function () {
  const { h, t } = KIT, V = KIT.vg3d, T = window.THREE;
  const PARK = 1.7, IN = 2.9, DARK = 4.15, TURN = 1.5, STILL = 2.5;      // seconds: parked, the camera starts in, it is inside, how long it takes to turn around, and the still picture
  const ease = (q) => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
  const OUT = { pos: [1.5, 9.4, 37], look: [0.2, 5, 0], fov: 26 }, WINDOW = { pos: [-2.9, 5.25, 2.1], look: [-2.9, 5.1, -4] };
  const mix = (a, b, q) => a.map((v, i) => v + (b[i] - v) * q);

  KIT.ouOpening = function (sh, shift, then) {
    const st = V && V.stage;
    if (KIT.demoRound || !st || !T || !V.foodYard || !KIT.kkBuild) return then();
    const calm = st.calm, [special, taco, smoothie] = KIT.kitchen.MENUS[shift], FAR = 32;
    const { van, deck } = V.foodYard(st, { place: shift, crew: true, foods: [special, taco, null, null, null, smoothie] }), home = van.position.x;
    deck.visible = false;
    /* Nico is already at the window, and waves when the truck has parked */
    const nico = V.foodPerson(st, "OU-COACH", 0.35, 0.3, { size: 1.5, turn: 0 });
    if (nico) { nico.body.position.y = 2.72; van.add(nico.body); if (calm) nico.k.play("wave", 8); }

    const skip = h("button", { type: "button", class: "btn ou-skip", onclick: (e) => { e.stopPropagation(); inside(true); } }, t("ou_skip")), veil = h("div", { class: "ou-veil", "aria-hidden": "true" });
    sh.stage.append(veil, skip); sh.root.classList.add("ou-opening");
    KIT.background(shift); KIT.onLeave(() => KIT.background()); KIT.announce(t("ou_arrive"));
    setTimeout(() => { if (skip.isConnected) skip.focus({ preventScroll: true }); }, 60);
    const click = () => inside(true);
    const key = (e) => { if (e.key === "Tab" || e.key === "Shift" || e.ctrlKey || e.altKey || e.metaKey || (e.target.closest && e.target.closest("#topbar, .modal"))) return; e.preventDefault(); inside(true); const b = sh.work.querySelector("button:not(:disabled)"); if (b && document.activeElement === document.body) b.focus({ preventScroll: true }); };
    const stop = () => { sh.stage.removeEventListener("click", click); document.removeEventListener("keydown", key, true); };
    sh.stage.addEventListener("click", click); document.addEventListener("keydown", key, true);
    let over = false, at = 0, seen = 0, last = 0, pose = -1;
    KIT.onLeave(() => { over = true; stop(); });

    const place = (q) => { van.position.x = home - FAR * Math.pow(1 - q, 2.4); van.position.y = Math.abs(Math.sin(q * 22)) * 0.07 * (1 - q); van.rotation.z = Math.sin(q * Math.PI) * 0.012; };
    const look = (q) => st.view({ pos: mix(OUT.pos, WINDOW.pos, q), look: mix(OUT.look, WINDOW.look, Math.min(1, q * 1.25)), fov: OUT.fov });
    place(calm ? 1 : 0); look(0);
    /* Real time, so it is not longer on a slow laptop. The first pictures take a moment to get ready, and do not count. */
    st.tick(() => {
      const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000); last = now;
      if (over || ++seen < 4) return;
      at += dt; if (KIT.ouHold) at = Math.min(at, 2.4);   // the reference viewer keeps the truck parked for its page
      if (calm) { if (at > STILL) inside(false); return; }
      place(Math.min(1, at / PARK)); look(ease((at - IN) / (DARK - IN + 0.1)));
      if (nico) { const f = Math.floor((at * 14) % KIT.kkClip(at > PARK ? "wave" : "idle").n); if (f !== pose) { pose = f; nico.k.play(at > PARK ? "wave" : "idle", f); } }
      if (at > DARK - 0.3) veil.classList.add("on");
      if (at > DARK) inside(false);
    });

    /* Build the kitchen while the picture is dark, and then turn around in it */
    function inside(now) {
      if (over) return;
      over = true; stop(); skip.remove();
      if (now || calm) { veil.remove(); sh.root.classList.remove("ou-opening"); return then(); }
      /* One more frame, so the dark is really on the screen while the kitchen is built */
      requestAnimationFrame(() => requestAnimationFrame(() => { if (!sh.root.isConnected) return; sh.root.classList.replace("ou-opening", "ou-turning"); then(); turn(); }));
    }
    function turn() {
      const cam = st.camera, end = { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov }, from = new T.PerspectiveCamera(), z = V.foodWindow || -2;
      from.position.set(-2.4, 3.0, z + 0.9); from.lookAt(4.4, 1.7, z + 1.1);
      let k = 0, n = 0, was = 0, done = false;
      const set = (q) => { cam.position.lerpVectors(from.position, end.p, q); cam.position.y += Math.sin(q * Math.PI) * 0.5; cam.quaternion.copy(from.quaternion).slerp(end.q, Math.min(1, q * 1.15)); cam.fov = 52 + (end.f - 52) * q; cam.updateProjectionMatrix(); };
      const land = () => { if (done) return; done = true; cam.position.copy(end.p); cam.quaternion.copy(end.q); cam.fov = end.f; cam.updateProjectionMatrix(); veil.remove(); sh.root.classList.remove("ou-turning"); };
      set(0);
      st.tick(() => {
        if (done) return;
        const now = performance.now(), dt = Math.min(0.2, (now - was) / 1000); was = now;
        if (++n < 4) return set(0);
        veil.classList.remove("on"); k = Math.min(1, k + dt / TURN); set(ease(k));
        if (k === 1) land();
      });
      KIT.onLeave(() => { done = true; });
      setTimeout(land, 6000);   // the buttons over the picture come back even if the picture has stopped
    }
  };
})();
