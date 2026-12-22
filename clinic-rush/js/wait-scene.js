/* Waiting Room in 3D: the clay clinic behind the mini game (js/wait.js). It uses the same stage engine, light, and
   clay materials as the other 3D scenes (../valley-grower/js/vg3d.js) and the shared KayKit people (../shared/kk/,
   ../shared/mini-more.js). The furniture is simple clay blocks made here in code, so the page loads no model file.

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
  const V = KIT.vg3d, T = window.THREE;
  const ROOM = { exam: "#7FB7E6", pharm: "#8BC98A", lab: "#B79BE0", rehab: "#F2B36B", spec: "#F29C8C" };
  /* ---------- The clay pieces of the clinic, each made from blocks. The reference viewer shows them too (KIT.waitRef). ---------- */
  function furnish(b, type, x, z) {
    const W = "#FBF7EE", wood = "#C99A5B";
    if (type === "exam") b.p("box", W, 0.8, 0.42, 1.5, x + 0.55, 0.3, z - 0.2).p("box", "#DDE7F0", 0.6, 0.12, 0.36, x + 0.55, 0.57, z - 0.75).p("box", "#5E6A72", 0.7, 0.1, 1.3, x + 0.55, 0.06, z - 0.2);
    else if (type === "pharm") { b.p("box", wood, 1.9, 0.75, 0.42, x, 0.38, z + 0.2).p("box", W, 1.9, 0.06, 0.5, x, 0.78, z + 0.2); [-0.6, -0.2, 0.2, 0.6].forEach((dx, n) => b.p("box", ["#E5484D", "#3F78BE", "#EDB84A", "#5FA052"][n], 0.2, 0.34, 0.2, x + dx, 1.2, z - 0.95)); b.p("box", wood, 1.8, 0.08, 0.34, x, 1.0, z - 0.95); }
    else if (type === "lab") { b.p("box", "#DDE3E8", 1.8, 0.7, 0.5, x, 0.35, z - 0.7).p("box", "#7EC8E3", 0.16, 0.3, 0.16, x - 0.5, 0.86, z - 0.7).p("box", "#B79BE0", 0.16, 0.22, 0.16, x - 0.2, 0.82, z - 0.7).p("box", "#3F4652", 0.4, 0.36, 0.3, x + 0.45, 0.88, z - 0.7); }
    else if (type === "rehab") b.p("box", "#5FA052", 1.7, 0.08, 1.2, x, 0.07, z + 0.1).p("box", "#3F78BE", 0.5, 0.5, 0.5, x + 0.6, 0.3, z - 0.75, 0.6).p("box", "#DDE3E8", 0.1, 0.9, 0.1, x - 0.75, 0.45, z - 0.8).p("box", "#DDE3E8", 0.1, 0.9, 0.1, x - 0.1, 0.45, z - 0.8).p("box", "#C99A5B", 0.8, 0.08, 0.1, x - 0.42, 0.9, z - 0.8);
    else b.p("box", wood, 1.2, 0.6, 0.5, x + 0.3, 0.3, z - 0.6).p("box", "#3F4652", 0.5, 0.4, 0.06, x + 0.3, 0.84, z - 0.7).p("box", "#F29C8C", 0.5, 0.45, 0.5, x - 0.65, 0.24, z - 0.3);
  }
  /* One room: a colored floor, a back wall with a colored sign band, two low side walls, and its furniture */
  function room(b, type, x, z) {
    const c = ROOM[type] || ROOM.exam;
    b.p("box", c, 2.3, 0.06, 2.5, x, 0.03, z).p("box", "#FBF7EE", 2.3, 1.5, 0.16, x, 0.75, z - 1.3).p("box", c, 2.3, 0.24, 0.18, x, 1.56, z - 1.3)
      .p("box", "#FBF7EE", 0.12, 1.1, 2.4, x - 1.2, 0.55, z - 0.05).p("box", "#FBF7EE", 0.12, 1.1, 2.4, x + 1.2, 0.55, z - 0.05);
    furnish(b, type, x, z);
  }
  const chair = (b, x, z) => b.p("box", "#2F8F92", 0.82, 0.12, 0.8, x, 0.36, z).p("box", "#2F8F92", 0.82, 0.62, 0.12, x, 0.7, z - 0.36).p("box", "#3F4652", 0.7, 0.3, 0.66, x, 0.15, z);
  const desk = (b, x, z) => b.p("box", "#C99A5B", 2.6, 0.8, 0.7, x, 0.4, z).p("box", "#FBF7EE", 2.7, 0.07, 0.8, x, 0.83, z).p("box", "#3F4652", 0.5, 0.36, 0.08, x - 0.5, 1.05, z - 0.05);
  const plant = (b, x, z) => b.p("box", "#B5651D", 0.5, 0.5, 0.5, x, 0.25, z).p("box", "#5FA052", 0.8, 0.9, 0.8, x, 0.95, z, 0.5);
  const ambMat = (b, x, z) => b.p("box", "#D9604F", 1.6, 0.06, 1.2, x, 0.03, z).p("box", "#FBF7EE", 0.5, 0.14, 0.14, x, 0.08, z).p("box", "#FBF7EE", 0.14, 0.14, 0.5, x, 0.08, z);
  KIT.waitRef = { room, chair, desk, plant, ambMat, ROOM };

  KIT.waitScene = function (stageEl) {
    if (!V || !T || !V.makeStage || !KIT.kkBuild || /[?&]flat=1/.test(location.search)) return null;
    let st = null;
    try { st = V.makeStage({ stage: stageEl }); } catch (e) { return null; }
    st.job = "wait";
    const CAM = { pos: [0, 19.6, 17.1], look: [0, 0, 0.1], fov: 22, sky: "#E9DFCC" };
    const POST = { desk: [-4.2, 4.3], nurse: [5.6, 2.4], emt: [5.6, 4.6], player: [-5.6, 3.8] }, DOOR = [0, 7.6], SIT = 0.2, RZ = -2.6, CZ = 2.2;
    let rooms = [], chairs = 0, ppl = null, who = {}, staff = {}, me = null;
    const roomX = (i) => (i - (rooms.length - 1) / 2) * 2.55, chairX = (i) => (i - (chairs - 1) / 2) * 1.75;
    const roomAt = (i) => [roomX(i) - 0.35, RZ + 0.4], staffAt = (i) => [roomX(i) + 0.62, RZ - 0.15], chairAt = (i) => [chairX(i), CZ];

    const api = {
      is3d: true,
      build(list, nChairs) {
        st.reset();
        rooms = list.slice(); chairs = nChairs; who = {}; staff = {}; me = null;
        ppl = KIT.mini.people3d(st, { size: 0.6, tipHats: false });
        st.view(CAM);
        st.grass("#E9DFCC");
        const b = V.Builder(), shade = [];
        /* The floor, a rug under the chairs, and the front door mat */
        b.p("box", "#D9CDB6", 60, 0.04, 60, 0, 0.0, 0).p("box", "#BFD8D2", chairs * 1.75 + 1.0, 0.05, 2.6, 0, 0.02, CZ + 0.15).p("box", "#8E7B62", 2.4, 0.05, 1.0, DOOR[0], 0.02, 6.3);
        rooms.forEach((r, i) => {
          room(b, r.type, roomX(i), RZ);
        });
        for (let i = 0; i < chairs; i++) {
          const x = chairX(i), z = CZ;
          chair(b, x, z);
          shade.push([x, z + 0.1, 0.6]);
        }
        /* The front desk, a plant, the water cooler corner, and the ambulance door */
        desk(b, -5.4, 4.8); plant(b, -7.2, 0.6); ambMat(b, 6.4, 4.9);
        shade.push([-5.4, 4.9, 1.5, 0.6], [-7.2, 0.7, 0.6]);
        st.mesh(b, "hard");
        st.shadows(shade);
        st.tick((dt) => ppl.tick(dt));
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
          if (!p) { p = who[q.id] = ppl.make(q.entry, o.quiet ? to : DOOR, o.quiet ? 0 : Math.PI, {}); if (!p) return; p.spot = null; }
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
          p.to = DOOR; p.onArrive = () => { ppl.drop(p); delete who[id]; };
        });
        (o.staff || []).forEach((q) => {
          let p = staff[q.key];
          const at = q.room !== undefined ? staffAt(q.room) : POST[q.post];
          if (!p) { p = staff[q.key] = ppl.make(q.entry, at, q.room !== undefined ? -0.3 : q.post === "desk" ? 0.3 : -0.6, { size: 1.04 }); if (!p) return; }
          p.wave = !!q.wave;
        });
        if (o.player && (!me || me.entry !== o.player)) {
          if (me) ppl.drop(me);
          me = ppl.make(o.player, POST.player, 0.4, { size: 1.04 });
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
