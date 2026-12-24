/* Clinic Rush jobs for Daily Job and Endless Shift. Same skills as the two missions,
   with new numbers every time. R is a seeded random source; level is 0 (easy) to 2 (hard).
   These modes are quick practice, so they show one 3D clay room with the patient in it and do not build the whole clinic.
   Without 3D (or with ?flat=1 in the address) they show the flat picture. */
(function () {
  const { s, t, art } = KIT;
  const LV = [0, 1, 3];                       // replay level 0-2 mapped onto the tasks' four levels
  const TYPES = ["checkin", "exam", "pharmacy", "lab", "rehab", "derm", "pulmo", "neuro", "dent"];
  const SECS = { checkin: 50, exam: 50, pharmacy: 70, lab: 45, rehab: 60, derm: 50, pulmo: 60, neuro: 45, dent: 60 };
  const SKIN = ["#F1C27D", "#E0AC69", "#C68642", "#A0674B", "#8D5524"], SHIRT = ["#E5484D", "#43C59E", "#F28C28", "#7E57C2", "#00897B", "#EC6FA8"], HAIR = ["#1B1B1B", "#2B1B12", "#3E2723", "#6D4C41"];

  /* The door sign with the room's name, and the patient's name tag */
  function signs(svg, type, name, at) {
    const st = KIT.crRoomStyle(type), sign = t("room_" + type), w = Math.max(220, sign.length * 24 + 70);
    svg.append(
      s("g", { class: "top-sign" },
        s("rect", { x: 400 - w / 2, y: 30, width: w, height: 70, rx: 35, fill: st.tag, stroke: "#1F2A44", "stroke-width": 5 }),
        s("text", { x: 400, y: 78, "text-anchor": "middle", "font-size": 38, "font-weight": 900, fill: st.ink }, sign)),
      art.label(at[0], at[1], name, { size: 30 }));
  }

  /* The flat picture (no 3D, or ?flat=1): floor in the room's color, the door sign, and the patient */
  function flatPicture(svg, type, name, look) {
    const st = KIT.crRoomStyle(type);
    svg.append(s("rect", { x: -600, y: -400, width: 2000, height: 1360, fill: st.floor }));
    for (let x = -600; x < 1400; x += 80) svg.append(s("line", { x1: x, y1: -400, x2: x, y2: 960, stroke: "rgba(31,42,68,.1)", "stroke-width": 3 }));
    for (let y = -400; y < 960; y += 80) svg.append(s("line", { x1: -600, y1: y, x2: 1400, y2: y, stroke: "rgba(31,42,68,.1)", "stroke-width": 3 }));
    svg.append(s("ellipse", { cx: 490, cy: 430, rx: 130, ry: 22, fill: "rgba(31,42,68,.15)" }));
    const p = art.crPerson({ skin: SKIN[look % 5], shirt: SHIRT[look % 6], hair: HAIR[look % 4], style: (KIT.crNameKind || {})[name] === "f" ? [1, 4, 2][look % 3] : 0, hatStyle: "none", stripes: false, bg: "#FFFFFF" });
    p.setAttribute("x", 360); p.setAttribute("y", 160); p.setAttribute("width", 260); p.setAttribute("height", 260);
    svg.append(p);
    signs(svg, type, name, [490, 470]);
  }

  /* ---------- The 3D clay room ----------
     One room of the clinic on the small stage engine (../shared/vg3d.js): the same walls, floor colors, furniture
     (rooms-cr.js), light (clay-cr.js), and KayKit patients (kk-people.js) as the two shifts, without building a whole
     clinic. The room is 8 tiles wide and 6 deep, open at the front, with the patient a
     little right of the middle, clear of the picture of the problem (problem-pics.js). */
  const V = KIT.vg3d, T3 = window.THREE;
  const CAM = { pos: [0, 7.9, 10.6], look: [0, 0.8, -0.8], fov: 30, sky: "#E4EAE6" };
  const HALFW = 4, BACK = -3.5, FRONT = 1.5;
  function room3d(st, type, name, look) {
    const T = st.T, C = KIT.crClay, rs = KIT.crRoomStyle(type), L = KIT.crLooks, LOOKS = KIT.crLook;
    st.view(CAM);
    C.scene(st, { at: [0, 0, -0.8], box: [-9, 9, -7, 7] });
    /* Floor: the room's color, in the clinic's soft checks */
    st.patch(-HALFW, BACK, HALFW, FRONT + 1, 40, (g, w, h, ppu) => {
      g.fillStyle = rs.floor; g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(255,255,255,.2)"; for (let z = 0; z <= FRONT - BACK + 1; z++) for (let x = z % 2; x < HALFW * 2; x += 2) g.fillRect(x * ppu, z * ppu, ppu, ppu);
      g.strokeStyle = "rgba(70,90,100,.07)"; g.lineWidth = 2;
      for (let x = 1; x < HALFW * 2; x++) { g.beginPath(); g.moveTo(x * ppu, 0); g.lineTo(x * ppu, h); g.stroke(); }
      for (let z = 1; z <= FRONT - BACK + 1; z++) { g.beginPath(); g.moveTo(0, z * ppu); g.lineTo(w, z * ppu); g.stroke(); }
    });
    /* Walls: soft white with a teal rail, like the clinic's (world.js), at the back and the sides. The front is open so the whole room shows. */
    const b = V.Clay(), WALL = 1.15, TH = 0.66, long = FRONT + 1.05 - BACK;
    const wall = (w, d, x, z) => b.box(LOOKS.wall, w, WALL, d, x, WALL / 2, z, 0, 0, 0, 0.09).box(LOOKS.rail, w + 0.07, 0.15, d + 0.07, x, 0.7, z, 0, 0, 0, 0.05);
    wall(HALFW * 2 + TH * 2, TH, 0, BACK - TH / 2); [-1, 1].forEach((k) => wall(TH, long, k * (HALFW + TH / 2), BACK + long / 2 - 0.05));
    /* Furniture along the back wall */
    const items = FURNITURE[type] || [], total = items.reduce((n, it) => n + it[1], 0), gap = (HALFW * 2 - total) / (items.length + 1), stood = [];
    let x = -HALFW + gap;
    items.forEach(([kind, len], i) => {
      b.at(x + len / 2, 0, BACK + 0.5, 0, 1, () => C.furnish(b, kind, type, { n: i, out: 1 }));
      stood.push({ kind, wall: "N", x0: x, x1: x + len - 1, y0: BACK }); x += len + gap;
    });
    /* The pieces a room gets besides its furniture, along the two sides, and its mats. The middle is the patient's. */
    const full = new Set(), sq = (tx, ty) => tx + "," + ty, px = 0.9, pz = 0.5;
    for (let tx = -HALFW; tx < HALFW; tx++) full.add(sq(tx, BACK));
    const solid = (tx, ty) => full.has(sq(tx, ty)), take = (tx, ty) => (solid(tx, ty) || Math.abs(tx + 0.5) < 3 ? false : !!full.add(sq(tx, ty)));
    C.extras(b, { type, x0: -HALFW, x1: HALFW - 1, y0: BACK, y1: FRONT, doorSide: "S", door: { x0: 99, x1: 99 }, furniture: stood }, { solid, take });
    /* A poster on the back wall, beside the room's sign, on the side with the lower furniture */
    if (C.hasPoster(type) && type !== "pharmacy") {   // the Pharmacy's shelves reach across both ends
      const at = C.stand(b, "poster", type === "lab" || type === "neuro" ? 3.3 : -3.3, WALL, BACK - TH / 2), c = document.createElement("canvas"); c.width = 384; c.height = 256; C.poster(type, c.getContext("2d"), 384, 256, true);
      const p = new T.Mesh(st.keep(new T.PlaneGeometry(1.2, 0.8)), st.keep(new T.MeshBasicMaterial({ map: C.picture(st.keep(new T.CanvasTexture(c))), transparent: true }))); p.applyMatrix4(at); st.add(p);
    }
    st.mesh(b, "hard");
    /* For a tall, narrow stage: more of the clinic floor in front of the room and behind it, with plants, chairs, and
       benches, fading out in the distance. The engine keeps all of it out of the 800 by 560 picture. */
    { const out = st.outside(), front = [Math.max(out.front + 0.6, FRONT + 2.2), out.near], behind = [out.back - 1, out.back - 26];
      const sow = (piece, tall, z, n, more) => st.scatter(Object.assign({ piece: () => { const pb = V.Clay(); piece(pb); return pb; }, z, n, seed: look + n + tall * 10, tall }, more));
      sow((pb) => C.DRAW.plant(pb, { n: 1 }), 1.15, front, 30, { gap: 0.8, edge: 0.4, size: [0.9, 1.2] });
      sow((pb) => C.DRAW.plant(pb, { n: 2 }), 1.15, behind, 14, { gap: 1, size: [1, 1.7] });
      sow((pb) => C.THING.stool(pb, rs.tag), 0.6, front, 16, { gap: 1.6, edge: 0.25 });
      sow((pb) => C.OUTDOOR.parkbench(pb), 0.9, behind, 7, { gap: 2.2, size: [1, 1.5], still: true });
    }
    /* The patient, picked the way the shifts pick theirs: a head that fits the name, and sometimes a wheelchair, cane, crutch, or glasses */
    const kinds = KIT.crPeopleKinds[(KIT.crNameKind || {})[name]] || KIT.crPeopleNames();
    const aid = type === "rehab" ? (look % 2 ? "crutch" : "wheelchair") : [null, "glasses", "wheelchair", null, "cane", "glasses", null][look % 7];
    const o = { skin: L.SKIN[(look * 3) % L.SKIN.length], shirt: L.SHIRT[look % L.SHIRT.length], pants: L.PANTS[look % L.PANTS.length], hair: L.HAIR[look % L.HAIR.length], style: (look * 7 + 1) % 5, aid };
    const rig = KIT.crPersonRig(T, kinds[(look * 3 + 1) % kinds.length], o, st.mats.hard, st.keep);
    const g = new T.Group(), SIZE = 1.46;
    g.add(rig.body); g.scale.setScalar(SIZE); g.position.set(px, 0, pz);
    st.add(g);
    if (!st.calm) st.tick((dt) => rig.tick(dt));
    return { foot: st.project(px, 0, pz + 0.9), cheer() { if (!rig.seated) { rig.arms[0].rotation.z = -2.5; rig.arms[1].rotation.z = 2.5; } } };
  }
  /* The furniture each kind of room shows: [kind, tiles along the wall] (the same lists as gen.js) */
  const FURNITURE = {
    checkin: [["desk", 3], ["chairs", 2], ["plant", 1]],
    exam: [["bed", 2], ["cabinet", 1], ["scale", 1], ["sink", 1]],
    pharmacy: [["shelf", 2], ["counter", 2], ["shelf", 2]],
    lab: [["bench", 3], ["fridge", 1], ["shelf", 2], ["sink", 1]],
    rehab: [["bars", 3], ["weights", 1], ["ball", 1], ["bike", 1], ["ball", 1]],
    derm: [["bed", 2], ["sink", 1], ["cabinet", 1], ["plant", 1]],
    pulmo: [["bed", 2], ["machine", 1], ["chairs", 2], ["sink", 1]],
    neuro: [["desk", 3], ["bed", 2], ["cabinet", 1], ["plant", 1]],
    dent: [["bed", 2], ["sink", 1], ["machine", 1], ["cabinet", 1]]
  };

  /* A patient waiting in the room. Returns what after() needs. */
  function picture(svg, type, name, look) {
    const st = V && V.stage;
    if (st && T3 && KIT.crClay && KIT.crClay.furnish && KIT.crPersonRig) {
      try { const r = room3d(st, type, name, look); signs(svg, type, name, [r.foot[0], Math.min(520, r.foot[1] + 26)]); return r; }
      catch (e) { st.reset(); svg.replaceChildren(); }
    }
    flatPicture(svg, type, name, look);
    return null;
  }

  KIT.gens = TYPES.map((type) => ({
    id: type, min: 0,
    make(R, L) {
      const q = KIT.crTasks[type](LV[Math.max(0, Math.min(2, L))], R);
      const name = R.pick(KIT.crNames), look = R.int(0, 59);
      const a = KIT.crAsk(type, q, name);
      let scene = null;
      return { std: a.std, secs: SECS[type], unit: a.unit, answer: a.answer, prompt: a.prompt, hints: a.hints, reveal: a.reveal, good: a.good, example: a.example,
        draw(svg) { scene = picture(svg, type, name, look); KIT.crShowPicture(svg.closest(".stage"), a); },
        /* A patient who is standing cheers for a right answer */
        after(svg, ok) { if (ok && scene) scene.cheer(); } };
    }
  }));
})();
