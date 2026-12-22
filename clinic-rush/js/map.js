/* Flat map of the clinic. It sits beside the 3D view so students can find their way,
   and it becomes the whole game board when a device cannot draw 3D.
   Morning Shift: tap a room with a waiting patient to walk there.
   Afternoon Shift: tap the waiting patient, or tap any department to walk in. */
(function () {
  const { s, t } = KIT;

  KIT.crMap = function (world, opts) {
    const c = world.clinic, st = KIT.crRoomStyle;
    const svg = s("svg", { viewBox: `0 0 ${c.W} ${c.H}`, class: "cr-map", role: "group", "aria-label": t("cr_map") });
    let walls = "";
    for (let y = 0; y < c.H; y++) for (let x = 0; x < c.W; x++) if (c.tiles[y * c.W + x] === 2) walls += `M${x} ${y}h1v1h-1z`;
    svg.append(s("path", { d: walls, fill: KIT.crLook.mapWall }));
    c.halls.forEach((q) => svg.append(s("rect", { x: q.x0, y: q.y0, width: q.x1 - q.x0 + 1, height: q.y1 - q.y0 + 1, fill: KIT.crLook.hall })));
    const dots = [];
    const mark = (x, y, fill, ch, ink) => s("g", { transform: `translate(${x} ${y})` },
      s("circle", { r: 0.85, fill, stroke: "#1F2A44", "stroke-width": 0.18 }),
      s("text", { y: 0.42, "text-anchor": "middle", "font-size": 1.2, "font-weight": 900, fill: ink }, ch));
    c.rooms.forEach((r) => {
      const w = r.x1 - r.x0 + 1, hgt = r.y1 - r.y0 + 1, name = opts.roomName(r);
      const active = r.patient || r.dept;
      const g = s("g", { class: "cr-room" + (active ? " has-patient" : "") },
        s("rect", { x: r.x0, y: r.y0, width: w, height: hgt, fill: st(r.type).floor, class: "cr-room-floor" }),
        s("rect", { x: r.door.x0, y: r.door.y0, width: r.door.x1 - r.door.x0 + 1, height: 1, fill: st(r.type).tag }));
      /* The room's shape on its door, the same one as on its floor line and sign */
      if (KIT.crMark(r.type)) g.append(s("path", { d: KIT.crMark(r.type), fill: "#FFFFFF", transform: `translate(${(r.door.x0 + r.door.x1 + 1) / 2} ${r.door.y0 + 0.5}) scale(0.36)` }));
      if (active) {
        /* The name goes above or below the dot, as big as fits, on one line or two. It may reach a little over the walls. */
        const dotY = r.patient ? r.spot.y + 0.5 : r.y0 + hgt / 2 + 0.6, low = dotY - r.y0 < hgt / 2, room = (low ? r.y1 + 1 - dotY : dotY - r.y0) - 0.85;
        const words = name.split(" "), ways = [[name]];
        for (let i = 1; i < words.length; i++) ways.push([words.slice(0, i).join(" "), words.slice(i).join(" ")]);
        const size = (lines) => Math.min(1.7, (w + 0.45) / (Math.max(...lines.map((l) => l.length)) * 0.58), (room + 0.1) / (lines.length * 0.95));
        const best = ways.reduce((a, b) => size(b) > size(a) * 1.08 ? b : a), fs = size(best);
        const top = low ? r.y1 + 1 - 0.3 - (best.length - 1) * fs * 0.95 : r.y0 + fs * 0.88;
        best.forEach((l, i) => g.append(s("text", { x: r.x0 + w / 2, y: (top + i * fs * 0.95).toFixed(2), "text-anchor": "middle", "font-size": fs.toFixed(2), "font-weight": 900, fill: "#1F2A44", stroke: st(r.type).floor, "stroke-width": 0.3, "stroke-linejoin": "round", "paint-order": "stroke" }, l)));
        const dot = r.patient ? mark(r.spot.x + 0.5, r.spot.y + 0.5, "#FFC83D", "!", "#1F2A44") : mark(r.x0 + w / 2, r.y0 + hgt / 2 + 0.6, "#2E9E5B", "✓", "#fff");
        if (r.dept) dot.setAttribute("visibility", "hidden");
        g.append(dot);
        dots.push({ r, dot, g, name });
        const go = () => { if (r.done) return; if (r.patient ? world.goTo(r) : world.goInto(r)) KIT.sfx.tap(); };
        g.addEventListener("click", go);
        KIT.keyActivate(g, t("cr_go_to", { room: name }), go);
      }
      svg.append(g);
    });
    svg.append(s("rect", { x: c.start.x, y: c.start.y - 1, width: 1, height: 3, fill: "#FFC83D" }));
    /* Afternoon Shift: the patient you are guiding, and a star on the right door when help is needed */
    const star = mark(0, 0, "#FFC83D", "★", "#1F2A44");
    star.setAttribute("visibility", "hidden");
    const guestDot = mark(0, 0, "#FFC83D", "!", "#1F2A44");
    guestDot.setAttribute("visibility", "hidden");
    guestDot.setAttribute("class", "cr-guest");
    const goGuest = () => { if (world.goToGuest()) KIT.sfx.tap(); };
    guestDot.addEventListener("click", (e) => { e.stopPropagation(); goGuest(); });
    if (c.plan === "afternoon") KIT.keyActivate(guestDot, t("cr_go_patient"), goGuest);
    const me = s("g", {}, s("circle", { r: 0.8, fill: "#2D6CDF", stroke: "#FFFFFF", "stroke-width": 0.22 }), s("path", { d: "M0 -0.45 L0.4 0.3 L-0.4 0.3 Z", fill: "#FFC83D" }));
    svg.append(star, guestDot, me);
    /* On the full-size map (no 3D), tapping any floor walks there */
    if (opts.full) svg.addEventListener("click", (e) => {
      if (e.target.closest(".has-patient")) return;
      const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
      const q = p.matrixTransform(svg.getScreenCTM().inverse());
      if (world.walkTo(q.x, q.y)) KIT.sfx.tap();
    });
    const update = () => {
      me.setAttribute("transform", `translate(${world.player.x.toFixed(2)} ${world.player.z.toFixed(2)}) rotate(${(180 - world.player.face * 180 / Math.PI).toFixed(0)})`);
      const g = world.guest;
      guestDot.setAttribute("visibility", g ? "visible" : "hidden");
      if (g) {
        guestDot.setAttribute("transform", `translate(${g.x.toFixed(2)} ${g.z.toFixed(2)}) scale(${g.state === "wait" ? 1 : 0.6})`);
        guestDot.style.pointerEvents = g.state === "wait" ? "auto" : "none";
      }
      const b = world.beaconRoom;
      star.setAttribute("visibility", b ? "visible" : "hidden");
      if (b) star.setAttribute("transform", `translate(${(b.door.x0 + b.door.x1 + 1) / 2} ${b.door.y0 + 0.5})`);
    };
    const refresh = () => dots.forEach(({ r, dot, g, name }) => {
      if (!r.done) return;
      g.classList.add("done"); g.removeAttribute("tabindex"); g.setAttribute("aria-label", t("cr_helped", { room: name }));
      dot.setAttribute("visibility", "visible");
      dot.firstChild.setAttribute("fill", "#2E9E5B"); dot.lastChild.textContent = "✓"; dot.lastChild.setAttribute("fill", "#fff");
    });
    update(); refresh();
    return { el: svg, update, refresh };
  };
})();
