/* Waiting Room in 3D: the clay clinic behind the mini game (js/wait.js). It uses the same stage engine as the other
   3D scenes (../shared/vg3d.js), the clinic's own light and furniture (clay-cr.js and rooms-cr.js), so a Lab here is the
   same Lab as in the shifts, and the shared KayKit people (../shared/kk/, ../shared/mini-more.js).

   KIT.waitScene(stageEl) returns null when 3D is not available, and js/wait.js then draws everything flat.
   Otherwise it returns:
     build(rooms, chairs)   clear the scene and build the rooms (a list of { id, type }) and the row of chairs
     spot(kind, i)          where a room or a chair is on the picture: [x, y]
     sync(o)                put the people where the game says they are:
                            { patients: [{ id, entry, chair or room }], staff: [{ key, entry, room or post, wave }], player }
     portrait(entry, small), stats(), destroy()

   Budget (docs/ENGINEERING.md section 4): the rooms and chairs are one mesh. Each person is one skeleton: at most
   10 patients, 7 staff, and the player. */
(function () {
  const V = KIT.vg3d, T = window.THREE, C = KIT.crClay;
  const ROOM = { exam: "#7FB7E6", pharm: "#8BC98A", lab: "#B79BE0", rehab: "#F2B36B", spec: "#F29C8C" };
  /* ---------- The clay pieces of the clinic. The reference viewer shows them too (KIT.waitRef). b is a V.Clay(). ----------
     What stands along the back wall of each room: [piece in rooms-cr.js, kind of clinic room, x, size] */
  const IN = {
    exam: [["bed", "exam", 0, 1]], pharm: [["medicine", "pharmacy", 0, 1]], lab: [["minibench", "lab", 0, 1]],
    rehab: [["weights", "rehab", -0.52, 1], ["ball", "rehab", 0.62, 0.9]], spec: [["machine", "derm", -0.52, 1], ["cabinet", "derm", 0.5, 0.95]]
  };
  /* One room: a colored floor, a back wall with a colored sign band, two low side walls, and its furniture */
  function room(b, type, x, z) {
    const c = ROOM[type] || ROOM.exam, W = "#FFFFFF", TEAL = "#6FBFB6";
    b.box(c, 2.4, 0.06, 2.5, x, 0.03, z, 0, 0, 0, 0.02).box(W, 2.48, 1.5, 0.2, x, 0.75, z - 1.32, 0, 0, 0, 0.07).box(c, 2.5, 0.26, 0.24, x, 1.5, z - 1.32, 0, 0, 0, 0.07);
    [-1.2, 1.2].forEach((dx) => b.box(W, 0.14, 0.95, 2.42, x + dx, 0.475, z - 0.06, 0, 0, 0, 0.06).box(TEAL, 0.17, 0.1, 2.44, x + dx, 0.66, z - 0.06, 0, 0, 0, 0.03));
    (IN[type] || IN.exam).forEach(([kind, as, dx, k], i) => b.at(x + dx, 0.06, z - 0.72, 0, k, () => C.DRAW[kind](b, { n: i, c: as === "exam" ? "#6FA6DC" : as === "derm" ? "#E08A80" : undefined })));
  }
  const chair = (b, x, z) => b.at(x, 0, z + 0.06, 0, 0.94, () => C.DRAW.chair(b));
  const desk = (b, x, z) => b.at(x, 0, z, 0, 0.94, () => C.DRAW.desk(b));
  const plant = (b, x, z) => b.at(x, 0, z, 0, 1.15, () => C.DRAW.plant(b, { n: 1 }));
  const ambMat = (b, x, z) => { C.rug(b, x, z, 1.7, 1.25, "#B8473D", "#D9604F"); b.box("#FBF7EE", 0.56, 0.02, 0.17, x, 0.02, z, 0, 0, 0, 0.004).box("#FBF7EE", 0.17, 0.02, 0.56, x, 0.021, z, 0, 0, 0, 0.004); };
  KIT.waitRef = { room, chair, desk, plant, ambMat, ROOM };

  KIT.waitScene = function (stageEl) {
    if (!V || !T || !V.makeStage || !KIT.kkBuild || !C || !C.furnish || /[?&]flat=1/.test(location.search)) return null;
    let st = null;
    try { st = V.makeStage({ stage: stageEl }); } catch (e) { return null; }
    st.job = "wait";
    const CAM = { pos: [0, 19.6, 17.1], look: [0, 0, 0.1], fov: 22, sky: "#E4EAE6" };
    const POST = { desk: [-4.2, 4.3], nurse: [5.6, 2.4], emt: [5.6, 4.6], player: [-5.6, 3.8] }, DOOR = [0, 7.6], SIT = 0.2, RZ = -2.6, CZ = 2.2;
    let rooms = [], chairs = 0, ppl = null, who = {}, staff = {}, me = null, leans = [];
    const roomX = (i) => (i - (rooms.length - 1) / 2) * 2.55, chairX = (i) => (i - (chairs - 1) / 2) * 1.75;
    const roomAt = (i) => [roomX(i) - 0.35, RZ + 0.4], staffAt = (i) => [roomX(i) + 0.62, RZ - 0.15], chairAt = (i) => [chairX(i), CZ];

    /* A person with the clinic's soft shadow. The shadow keeps pointing away from the sun however they turn. */
    const add = (entry, at, turn, opt) => {
      const p = ppl.make(entry, at, turn, Object.assign({ noShade: true }, opt)); if (!p) return null;
      p.body.traverse((x) => { x.userData.noCast = true; });
      const sh = C.under(st.keep); p.body.add(sh); leans.push([sh, p.body]);
      return p;
    };
    const lean = () => leans.forEach(([sh, body]) => { sh.rotation.y = -sh.lean - body.rotation.y; sh.position.y = 0.05 - body.position.y; });

    const api = {
      is3d: true,
      build(list, nChairs) {
        st.reset();
        rooms = list.slice(); chairs = nChairs; who = {}; staff = {}; me = null; leans = [];
        ppl = KIT.mini.people3d(st, { size: 0.6, tipHats: false });
        st.view(CAM);
        C.scene(st, { at: [0, 0, 1], box: [-11, 11, -9, 9], near: 40, far: 90 });
        const b = V.Clay();
        /* A rug under the chairs, and the front door mat */
        C.rug(b, 0, CZ + 0.15, chairs * 1.75 + 1.0, 2.5, "#7FB8B2", "#BFDCD7"); C.rug(b, DOOR[0], 6.3, 2.4, 1.0, "#7C6B52", "#9A8767");
        rooms.forEach((r, i) => {
          room(b, r.type, roomX(i), RZ);
        });
        for (let i = 0; i < chairs; i++) chair(b, chairX(i), CZ);
        /* The front desk, plants, and the ambulance door */
        desk(b, -5.4, 4.8); plant(b, -7.2, 0.6); ambMat(b, 6.4, 4.9);
        st.mesh(b, "hard");
        st.tick((dt) => { ppl.tick(dt); lean(); });
      },
      spot(kind, i) {
        if (kind === "room") return st.project(roomX(i), 0.7, RZ + 0.1);
        if (kind === "chair") return st.project(chairX(i), 0.9, CZ);
        return st.project(POST[kind][0], 1.0, POST[kind][1]);
      },
      sync(o) {
        const seen = {};
        (o.patients || []).forEach((q) => {
          seen[q.id] = true;
          let p = who[q.id];
          const sit = q.chair !== undefined && q.chair !== null, to = sit ? chairAt(q.chair) : roomAt(q.room), key = (sit ? "c" : "r") + (sit ? q.chair : q.room);
          if (!p) { p = who[q.id] = add(q.entry, o.quiet ? to : DOOR, o.quiet ? 0 : Math.PI, {}); if (!p) return; p.spot = null; }
          if (p.spot === key) return;
          p.spot = key; p.base = "idle"; p.body.position.y = 0;
          p.to = to; p.face = sit ? 0 : 0.5;
          p.onArrive = sit ? () => { p.base = "sit"; p.body.position.y = SIT; } : null;
          if (o.quiet) { p.body.position.x = to[0]; p.body.position.z = to[1]; }
        });
        Object.keys(who).forEach((id) => {
          const p = who[id];
          if (seen[id] || !p || p.gone) return;
          p.gone = true; p.base = "idle"; p.body.position.y = 0; p.cheer = 1.2;
          p.to = DOOR; p.onArrive = () => { leans = leans.filter((l) => l[1] !== p.body); ppl.drop(p); delete who[id]; };
        });
        (o.staff || []).forEach((q) => {
          let p = staff[q.key];
          const at = q.room !== undefined ? staffAt(q.room) : POST[q.post];
          if (!p) { p = staff[q.key] = add(q.entry, at, q.room !== undefined ? -0.3 : q.post === "desk" ? 0.3 : -0.6, { size: 1.04 }); if (!p) return; }
          p.wave = !!q.wave;
        });
        if (o.player && (!me || me.entry !== o.player)) {
          if (me) { const old = me.body; leans = leans.filter((l) => l[1] !== old); ppl.drop(me); }
          me = add(o.player, POST.player, 0.4, { size: 1.04 });
          if (me) me.entry = o.player;
        }
      },
      cheer() { if (me) me.cheer = 2; Object.keys(staff).forEach((k) => { if (staff[k]) staff[k].cheer = 2; }); },
      portrait: (entry, small) => (ppl ? ppl.portrait(entry, small, "#FFF3D6") : null),
      stats: () => st.stats(),
      destroy() { st.destroy(); }
    };
    return api;
  };
})();
