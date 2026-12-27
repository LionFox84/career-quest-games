/* Mission 2, Afternoon Shift: meet each patient at the entrance, work out which department
   they need from a medical word root, walk them there, then help with a math job.
   Standards: ELA L.4.4.b (Greek and Latin roots), Math 4.NF.B.3, 4.NBT.B.4, 4.OA.C.5, 4.NBT.B.5, 4.OA.A.3.

   Word root levels (the "roots" skill, see shared/adapt.js):
   0 Starter: the patient says what hurts, and the chart shows 3 roots.
   1 Apprentice: the patient says what hurts, and the chart shows all 5 roots.
   2 Skilled: a doctor's note uses a related word, like "cardiac". The chart shows all 5 roots.
   3 Expert: a doctor's note, and the chart stays hidden until a wrong door. */
(function () {
  const { h, t, sfx } = KIT;
  KIT.jobs = KIT.jobs || {};
  const ALL = ["L44b", "4NFB3", "4NBT4", "4OAC5", "4NBT5", "4OAA3"];

  KIT.jobs.guide = function (mount) {
    const sh = KIT.JobShell({ id: "guide", title: t("job_guide"), rounds: 5, standards: ALL, allStandards: ALL });
    mount(sh.root);
    const seed = KIT.crClinicNumber();
    const clinic = KIT.crGen(seed, "afternoon");
    const DEPTS = KIT.crGen.DEPARTMENTS;
    const order = KIT.crShuffle(DEPTS.slice());
    const names = KIT.crShuffle(KIT.crNames.slice());
    let helped = 0, solved = 0, firstTry = 0, cur = null;
    const stage = KIT.crSetup(sh, clinic, { onArrive() {}, onMeet: () => meet(), onEnter: (room) => enter(room) });
    const world = stage.world;
    KIT.crNow = { world, clinic, depts: DEPTS };   // handy for testing (tools/playtest.js leads patients with it)
    const slot = () => sh.root.querySelector(".lvl-slot");
    next();

    /* The word root chart: each root with its meaning, in the color of that department's door */
    function chart(types) {
      return h("div", { class: "cr-roots" },
        h("div", { class: "cr-roots-title" }, t("af_roots")),
        h("div", { class: "cr-roots-list" }, types.map((d) =>
          h("span", { class: "cr-root", style: `--c:${KIT.crRoomStyle(d).tag}` }, KIT.crRootPic.icon(d), h("b", {}, t("root_" + d)), " = " + t("mean_" + d)))));
    }
    const chartFor = () => {
      const hidden = cur.level === 3 && cur.wrong === 0;
      world.rootPics(!hidden);
      if (cur.level === 0) return chart(DEPTS.filter((d) => cur.three.includes(d)));
      if (hidden) return h("p", { class: "cr-tip" }, t("af_roots_hidden"));
      return chart(DEPTS);
    };

    /* A new patient arrives at the entrance */
    function next() {
      KIT.crShowPicture(sh.stage);
      sh.setRound(helped);
      sh.setStandards(ALL);
      sh.setTrack("roots");
      sh.setFeedback("");
      world.rootPics(KIT.adapt.level("roots") < 3);
      world.spawnGuest(helped, names[helped]);
      const left = 5 - helped;
      KIT.crFace(sh);
      sh.setPrompt(helped === 0 ? t("af_start", { seed }) : left === 1 ? t("af_next_last") : t("af_next", { n: left }));
      stage.refresh();
      stage.walkWork("af_tip");
      world.release();
    }

    /* Meet the patient: read the clue, then lead the way */
    function meet() {
      sfx.pop();
      const dept = order[helped], level = Math.min(3, KIT.adapt.level("roots"));
      const others = KIT.crShuffle(DEPTS.filter((d) => d !== dept)).slice(0, 2);
      cur = { dept, level, name: names[helped], wrong: 0, tried: {}, three: [dept].concat(others) };
      const v = { name: cur.name, say: t((level >= 2 ? "note_" : "say_") + dept) };
      sh.setStandards(["L44b"]);
      sh.setTrack("roots");
      sh.setFeedback("");
      KIT.crFace(sh, world.guest.look);
      sh.setPrompt(t(level >= 2 ? "af_note_p" : "af_say_p", v));
      cur.clue = sh.root.querySelector(".prompt").innerHTML;
      sh.setWork(chartFor(), h("button", { type: "button", class: "btn primary big", onclick: () => { sfx.tap(); lead(); } }, t("af_go", v)));
    }
    /* Walking needs the map, so in 3D the word roots move to the bottom of the scene and the map gets the panel */
    let onScene = null;
    function clearRoots() { if (onScene) onScene.remove(); onScene = null; }
    function walkWith() {
      const c = chartFor(), up = world.is3D && c.classList.contains("cr-roots");
      clearRoots();
      if (up) { c.classList.add("on-scene"); sh.stage.append(c); onScene = c; stage.walkWork("af_tip"); } else stage.walkWork("af_tip", c);
    }
    function lead() {
      walkWith();
      world.follow();
    }

    /* Walked into a department with the patient */
    function enter(room) {
      const v = { name: cur.name, room: stage.roomName(room), root: t("root_" + room.type), mean: t("mean_" + room.type) };
      if (room.type !== cur.dept) {
        /* Walking into the same wrong department again is not a second mistake */
        if (!cur.tried[room.type]) { cur.tried[room.type] = true; cur.wrong++; }
        sfx.bad();
        let msg = t("af_wrong", v);
        if (cur.wrong >= 2) { world.beacon(clinic.rooms.find((r) => r.type === cur.dept)); msg += " " + t("af_star"); }
        sh.setFeedback(msg, "hint");
        walkWith();
        return;
      }
      sfx.good(); sfx.door();
      clearRoots();
      if (cur.wrong === 0) firstTry++;
      /* Record the word root result for adaptive difficulty (2 wrong doors counts as "shown") */
      const change = KIT.adapt.record("roots", cur.wrong >= 2 ? 3 : cur.wrong);
      const note = change ? ` <span class="lvl-msg ${change > 0 ? "up" : "down"}">${t(change > 0 ? "lvl_up" : "lvl_down", { name: t("lvl_" + KIT.adapt.level("roots")) })}</span>` : "";
      slot().replaceChildren(KIT.adapt.badge("roots", change));
      sh.setPrompt(cur.clue);
      sh.setFeedback(t("af_right", v) + note, "good");
      /* Walk to the middle of the room first. The button to start the job shows when they get there. */
      world.walkIn(room, () => sh.nextButton(t("af_care"), () => job(room)));
    }

    /* The math job for this department, at the student's level for that skill */
    function job(room) {
      const track = KIT.crTasks[room.type](0).track;
      const a = KIT.crAsk(room.type, KIT.crTasks[room.type](Math.min(3, KIT.adapt.level(track))), cur.name);
      sh.setStandards(a.std);
      sh.setTrack(a.track);
      sh.setFeedback("");
      KIT.crFace(sh, room.type);
      sh.setPrompt(a.prompt);
      KIT.crShowPicture(sh.stage, a);
      sh.askNumber({
        answer: a.answer, unit: a.unit, track: a.track, hints: a.hints, reveal: a.reveal, good: a.good, example: a.example,
        done: (star) => {
          if (star) solved++;
          [2, 4, 5].forEach((n, i) => sh.star(i, solved >= n));
          helped++;
          world.seat(room); sfx.chart();
          setTimeout(() => sh.nextButton(t(helped === 5 ? "cr_finish" : "cr_next"), helped === 5 ? done : next), 800);
        }
      });
    }

    function done() {
      sh.finish({
        stars: [2, 4, 5].map((n) => (solved >= n ? 1 : 0)),
        unlocks: KIT.GAME.careers.filter((c) => c.job === "guide").map((c) => c.id),
        msg: t("af_done_msg", { n: solved, r: firstTry, seed })
      });
    }
  };
})();
