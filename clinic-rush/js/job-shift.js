/* Mission 1, Morning Shift: work one shift in a clinic that is built fresh every time.
   Walk to each of the 5 patients, say something caring, then solve their math job.
   Standards: Math 4.MD.A.1, 4.MD.A.2, 4.NBT.B.5, 4.NBT.B.6, 4.OA.A.3.
   This file also holds the setup both missions share (clinic number, 3D stage, map). */
(function () {
  const { h, t, sfx } = KIT;
  KIT.jobs = KIT.jobs || {};
  const ALL = ["4MDA1", "4MDA2", "4NBT5", "4NBT6", "4OAA3"];
  KIT.crNames = ["Mateo", "Sofía", "Mai", "Jamal", "Arjun", "Elena", "Kou", "Lucía", "Diego", "Amara"];
  /* Whether each name is usually a girl's (f) or a boy's (m), so the game can give the patient a matching character.
     A new name must be added here too. */
  KIT.crNameKind = { Mateo: "m", "Sofía": "f", Mai: "f", Jamal: "m", Arjun: "m", Elena: "f", Kou: "m", "Lucía": "f", Diego: "m", Amara: "f" };
  const shuffle = KIT.crShuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* A new clinic number every shift. Add ?clinic=1234 to the address to visit one again. */
  KIT.crClinicNumber = function () {
    const asked = parseInt(new URLSearchParams(location.search).get("clinic"), 10);
    if (asked > 0 && !KIT.crUsedAsked) { KIT.crUsedAsked = true; return asked; }
    return KIT.ri(1000, 9999);
  };

  /* Put the clinic on the stage: 3D view (or the flat map when 3D is not available), clinic number, and the small map */
  KIT.crSetup = function (sh, clinic, handlers) {
    const roomName = (r) => t("room_" + r.type);
    const world = KIT.crWorld(clinic, Object.assign({ roomName, label: t("cr_view"), flat: /[?&]flat=1/.test(location.search) }, handlers));
    const bigMap = world.is3D ? null : KIT.crMap(world, { roomName, full: true });
    if (bigMap) world.el.append(bigMap.el);
    world.el.append(h("div", { class: "cr-badge" }, t("cr_clinic_no", { seed: clinic.seed })));
    sh.stage.replaceChildren(world.el);
    sh.stage.classList.add("cr-stage");
    const map = world.is3D ? KIT.crMap(world, { roomName }) : null;
    world.onTick(() => { if (map) map.update(); if (bigMap) bigMap.update(); });
    KIT.onLeave(() => world.destroy());
    KIT.crNow = { world, clinic };   // handy for testing
    world.start();
    return {
      world, roomName,
      refresh() { if (map) map.refresh(); if (bigMap) bigMap.refresh(); },
      /* Fill the work area for walking: anything extra, then the map and a tip */
      walkWork(tipKey, ...extra) {
        const tip = h("p", { class: "cr-tip" }, t(world.is3D ? tipKey : "cr_tip_flat"));
        sh.setWork(...extra, ...(map ? [map.el] : []), tip);
      }
    };
  };

  KIT.jobs.morning = function (mount) {
    const sh = KIT.JobShell({ id: "morning", title: t("job_morning"), rounds: 5, standards: ALL, allStandards: ALL });
    mount(sh.root);
    const seed = KIT.crClinicNumber();
    const clinic = KIT.crGen(seed);
    const names = shuffle(KIT.crNames.slice());
    clinic.rooms.filter((r) => r.patient).forEach((r, i) => { r.name = names[i]; });
    let helped = 0, solved = 0;
    const stage = KIT.crSetup(sh, clinic, { onArrive: (room) => meet(room) });
    const world = stage.world;
    walk();

    /* Walking: find the next patient */
    function walk() {
      KIT.crShowPicture(sh.stage);
      sh.setRound(helped);
      sh.setStandards(ALL);
      sh.setFeedback("");
      const left = 5 - helped;
      KIT.crFace(sh);
      sh.setPrompt(helped === 0 ? t("cr_walk_first", { seed }) : left === 1 ? t("cr_walk_last") : t("cr_walk", { n: left }));
      stage.refresh();
      stage.walkWork("cr_tip");
      world.release();
    }

    /* Step 1 with a patient: listen to how they feel and choose caring words */
    function meet(room) {
      sfx.door();
      const v = { name: room.name, feel: t("feel_" + room.type) };
      sh.setFeedback("");
      KIT.crFace(sh, room.look);
      sh.setPrompt(t("cr_feel_p", v));
      const kind = h("button", { type: "button", class: "btn cr-say", onclick: () => { sfx.good(); job(room); sh.setFeedback(t("cr_kind_fb", v), "good", { calm: true }); } }, "“" + t("kind_" + room.type) + "”");
      const rude = h("button", { type: "button", class: "btn cr-say", onclick: () => { sfx.bad(); rude.disabled = true; sh.setFeedback(t("cr_rude_fb", v), "hint"); } }, "“" + t("rude_" + room.type) + "”");
      sh.setWork(...(Math.random() < 0.5 ? [kind, rude] : [rude, kind]));
    }

    /* Step 2: the math job for this room, at the student's level for that skill */
    function job(room) {
      const track = KIT.crTasks[room.type](0).track;
      const a = KIT.crAsk(room.type, KIT.crTasks[room.type](Math.min(3, KIT.adapt.level(track))), room.name);
      sh.setStandards(a.std);
      sh.setTrack(a.track);
      KIT.crFace(sh, room.type);
      sh.setPrompt(a.prompt);
      KIT.crShowPicture(sh.stage, a);
      sh.askNumber({
        answer: a.answer, unit: a.unit, track: a.track, hints: a.hints, reveal: a.reveal, good: a.good, example: a.example,
        done: (star) => {
          if (star) solved++;
          [2, 4, 5].forEach((n, i) => sh.star(i, solved >= n));
          helped++;
          world.finish(room); sfx.chart();
          setTimeout(() => sh.nextButton(t(helped === 5 ? "cr_finish" : "cr_next"), helped === 5 ? done : walk), 800);
        }
      });
    }

    function done() {
      sh.finish({
        stars: [2, 4, 5].map((n) => (solved >= n ? 1 : 0)),
        unlocks: KIT.GAME.careers.filter((c) => c.job === "morning").map((c) => c.id),
        msg: t("cr_done_msg", { n: solved, seed })
      });
    }
  };
})();
